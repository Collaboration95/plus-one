import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const __filename = fileURLToPath(import.meta.url);
export const TOOLS_DIR = path.dirname(__filename);
export const MEDIA_DIR = path.resolve(TOOLS_DIR, '..');
export const ROOT_DIR = path.resolve(MEDIA_DIR, '..');
export const RAW_DIR = path.join(MEDIA_DIR, 'raw');
export const CLANG_WAV = path.join(TOOLS_DIR, 'clang.wav');

export const CHROME_PATH =
  process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

export const FFMPEG_BIN =
  process.env.FFMPEG_BIN ||
  (existsSync('/opt/homebrew/bin/ffmpeg') ? '/opt/homebrew/bin/ffmpeg' : 'ffmpeg');

export const FFPROBE_BIN =
  process.env.FFPROBE_BIN ||
  (existsSync('/opt/homebrew/bin/ffprobe') ? '/opt/homebrew/bin/ffprobe' : 'ffprobe');

export const DEFAULT_PORT = Number(process.env.PORT || 5199);
export const BASE_URL = (process.env.BASE_URL || `http://localhost:${DEFAULT_PORT}`).replace(
  /\/+$/,
  '',
);

export const VIEWPORT = { width: 1920, height: 1080 };

export async function isServerUp(url) {
  try {
    const res = await fetch(url);
    return res.ok;
  } catch {
    return false;
  }
}

export async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await isServerUp(url)) return;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Timed out waiting for server at ${url}`);
}

export async function ensureServer() {
  if (await isServerUp(BASE_URL)) {
    return { child: null, started: false };
  }

  const distIndex = path.join(ROOT_DIR, 'dist', 'index.html');
  if (!existsSync(distIndex)) {
    throw new Error(
      `No server running at ${BASE_URL} and dist/index.html not found. Run "npm run build" first.`,
    );
  }

  const parsed = new URL(BASE_URL);
  const port = parsed.port || String(DEFAULT_PORT);

  const child = spawn(process.execPath, [path.join(ROOT_DIR, 'server', 'index.mjs')], {
    cwd: ROOT_DIR,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, PORT: String(port) },
  });

  child.stderr.on('data', (chunk) => {
    process.stderr.write(chunk);
  });

  await waitForServer(`${BASE_URL}/healthz`);
  return { child, started: true };
}

export async function launchBrowser() {
  if (existsSync(CHROME_PATH)) {
    return chromium.launch({
      executablePath: CHROME_PATH,
      headless: true,
    });
  }
  return chromium.launch({ headless: true });
}

export async function settleFonts(page, timeoutMs = 2500) {
  for (const frame of page.frames()) {
    try {
      await frame.evaluate(async (limit) => {
        if (document.fonts && document.fonts.ready) {
          await Promise.race([
            document.fonts.ready,
            new Promise((r) => setTimeout(r, limit)),
          ]);
        }
      }, timeoutMs);
    } catch {
      // Frame may be navigating or detached
    }
  }
}

export function runProc(bin, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, {
      stdio: ['ignore', 'pipe', 'pipe'],
      ...opts,
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => {
      stdout += d.toString();
    });
    child.stderr.on('data', (d) => {
      stderr += d.toString();
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) {
        resolve({ stdout, stderr });
      } else {
        const err = new Error(
          `${path.basename(bin)} exited with code ${code}\nArgs: ${args.join(' ')}\n${stderr.slice(-2000)}`,
        );
        err.code = code;
        err.stdout = stdout;
        err.stderr = stderr;
        reject(err);
      }
    });
  });
}

export async function probeMedia(filePath) {
  const { stdout } = await runProc(FFPROBE_BIN, [
    '-v',
    'error',
    '-print_format',
    'json',
    '-show_format',
    '-show_streams',
    filePath,
  ]);
  const info = JSON.parse(stdout);
  const vStream = (info.streams || []).find((s) => s.codec_type === 'video');
  const aStream = (info.streams || []).find((s) => s.codec_type === 'audio');
  const stat = await fs.stat(filePath);
  const duration = Number(info.format?.duration || vStream?.duration || 0);
  return {
    duration,
    width: vStream?.width || 0,
    height: vStream?.height || 0,
    fps: vStream?.avg_frame_rate || vStream?.r_frame_rate || '',
    hasAudio: Boolean(aStream),
    sizeBytes: stat.size,
  };
}

export async function moveFile(src, dest) {
  await fs.mkdir(path.dirname(dest), { recursive: true });
  try {
    await fs.rename(src, dest);
  } catch (err) {
    if (err && err.code === 'EXDEV') {
      await fs.copyFile(src, dest);
      await fs.unlink(src);
    } else {
      throw err;
    }
  }
}

export function roundSec(val) {
  return Math.round(val * 1000) / 1000;
}
