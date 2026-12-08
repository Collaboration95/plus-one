import { handleLlm } from './llm.mjs';

const MAX_BODY_BYTES = 8 * 1024;

function sendJson(res, status, data) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  res.end(JSON.stringify(data));
}

async function readJsonBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      return { error: 413 };
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  try {
    return { body: JSON.parse(raw) };
  } catch {
    return { error: 400 };
  }
}

/**
 * Vite plugin exposing POST /api/llm via handleLlm.
 * Pass `loadEnv(mode, process.cwd(), '')` from vite.config.ts.
 *
 * @param {Record<string, string | undefined>} [env]
 */
export function llmPlugin(env) {
  const runtimeEnv = env ?? process.env;

  const middleware = async (req, res, next) => {
    const pathname = (req.url || '').split('?')[0];
    if (pathname !== '/api/llm') return next();

    if (req.method !== 'POST') {
      return sendJson(res, 405, { error: 'method' });
    }

    const origin = req.headers.origin;
    const host = req.headers.host;
    if (origin && host && origin !== `http://${host}` && origin !== `https://${host}`) {
      return sendJson(res, 403, { error: 'origin' });
    }

    const parsed = await readJsonBody(req);
    if (parsed.error === 413) {
      return sendJson(res, 413, { error: 'payload-too-large' });
    }
    if (parsed.error === 400) {
      return sendJson(res, 400, { error: 'invalid-json' });
    }

    const { status, json } = await handleLlm(parsed.body, runtimeEnv);
    return sendJson(res, status, json);
  };

  return {
    name: 'plus-one-llm',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}
