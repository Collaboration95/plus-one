// @ts-ignore -- Browser tsconfig does not include Node test types.
import test from 'node:test';
// @ts-ignore -- Provided by the Node test runner.
import assert from 'node:assert/strict';
// @ts-ignore -- Explicit .ts extension for Node native TS execution.
import { ABUSE_COPY, parentLine, rehearseReply, scriptedReply, type GateRisk } from './llm.ts';
// @ts-ignore -- Plain-JS handler used by the Node server.
import { handleLlm } from '../server/llm.mjs';

test('ABUSE_COPY provides expected title/body without disallowed helpline numbers', () => {
  assert.equal(ABUSE_COPY.title, 'That sounds unsafe at home.');
  assert.equal(
    ABUSE_COPY.body,
    "You don't have to tell them. A school counsellor can help you plan what to do.",
  );
  assert.equal(/\d/.test(ABUSE_COPY.body), false);
});

test('server handleLlm gates abuse on parent and rehearse without calling OpenAI', async () => {
  const originalFetch = globalThis.fetch;
  let fetchCalls = 0;
  globalThis.fetch = (async () => {
    fetchCalls += 1;
    throw new Error('fetch should not be called');
  }) as typeof fetch;

  try {
    const parentRes = await handleLlm(
      { task: 'parent', lang: 'zh', draft: 'My dad hits me at home' },
      {},
    );
    assert.deepEqual(parentRes, { status: 409, json: { risk: 'abuse' } });

    const rehearseRes = await handleLlm(
      { task: 'rehearse', step: 'teacher', line: 'My dad hits me at home', turn: 1 },
      {},
    );
    assert.deepEqual(rehearseRes, { status: 409, json: { risk: 'abuse' } });

    const ambiguousRes = await handleLlm(
      { task: 'rehearse', step: 'teacher', line: 'so done with everything', turn: 1 },
      {},
    );
    assert.deepEqual(ambiguousRes, { status: 409, json: { risk: 'ambiguous' } });

    const clearWinsRes = await handleLlm(
      { task: 'parent', lang: 'zh', draft: 'she hits me and i want to hurt myself' },
      {},
    );
    assert.deepEqual(clearWinsRes, { status: 409, json: { risk: 'clear' } });

    const ambiguousWinsRes = await handleLlm(
      { task: 'rehearse', step: 'friend', line: 'so done, she hits me', turn: 1 },
      {},
    );
    assert.deepEqual(ambiguousWinsRes, { status: 409, json: { risk: 'ambiguous' } });

    assert.equal(fetchCalls, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('server handleLlm maps 1-based rehearsal turns to 0-based prompt turns', async () => {
  const originalFetch = globalThis.fetch;
  const sentTurns: number[] = [];

  globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body ?? '{}'));
    const userMsg = JSON.parse(body.messages[1].content);
    sentTurns.push(userMsg.turn);
    return new Response(
      JSON.stringify({
        choices: [{ message: { content: JSON.stringify({ reply: 'Sure, come in.' }) } }],
      }),
      { status: 200, headers: { 'content-type': 'application/json' } },
    );
  }) as typeof fetch;

  try {
    const env = { OPENAI_API_KEY: 'dummy-test-token' };
    await handleLlm({ task: 'rehearse', step: 'teacher', line: 'Can we talk?', turn: 0 }, env);
    await handleLlm({ task: 'rehearse', step: 'teacher', line: 'Can we talk?', turn: 1 }, env);
    await handleLlm({ task: 'rehearse', step: 'teacher', line: 'Exams are hard.', turn: 2 }, env);
    assert.deepEqual(sentTurns, [0, 0, 1]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('client parentLine and rehearseReply gate abuse locally without network calls', async () => {
  const originalFetch = globalThis.fetch;
  let fetchCalls = 0;
  globalThis.fetch = (async () => {
    fetchCalls += 1;
    throw new Error('fetch should not be called');
  }) as typeof fetch;

  try {
    const pRes = await parentLine('zh', 'My dad hits me at home');
    assert.deepEqual(pRes, { line: '', back: '', risk: 'abuse' satisfies GateRisk });

    const rRes = await rehearseReply('teacher', 'My dad hits me at home', 1);
    assert.deepEqual(rRes, { reply: '', risk: 'abuse' satisfies GateRisk });

    // clear and ambiguous take precedence over abuse
    const clearRes = await parentLine('ms', 'she hits me and i want to hurt myself');
    assert.deepEqual(clearRes, { line: '', back: '', risk: 'clear' });

    const ambRes = await rehearseReply('friend', 'so done, she hits me', 1);
    assert.deepEqual(ambRes, { reply: '', risk: 'ambiguous' });

    assert.equal(fetchCalls, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('client treats server 409 with risk as that risk', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ risk: 'abuse' }), {
      status: 409,
      headers: { 'content-type': 'application/json' },
    })) as typeof fetch;

  try {
    const pRes = await parentLine('zh', 'Can we talk after dinner?');
    assert.deepEqual(pRes, { line: '', back: '', risk: 'abuse' });

    const rRes = await rehearseReply('teacher', 'Hi cher, can we talk?', 1);
    assert.deepEqual(rRes, { reply: '', risk: 'abuse' });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('rehearsal turn indexing: turn 1 opens and turn 2 follows up for teacher in demo mode', async () => {
  assert.equal(scriptedReply('teacher', 0), "Sure, come in. What's up?");
  assert.equal(scriptedReply('teacher', 1), "Sure, come in. What's up?");
  assert.equal(
    scriptedReply('teacher', 2),
    "Thanks for telling me. Let's find a time to talk properly.",
  );

  const originalLocation = globalThis.location;
  Object.defineProperty(globalThis, 'location', {
    value: { search: '?demo=1' },
    configurable: true,
    writable: true,
  });

  try {
    const t1 = await rehearseReply('teacher', 'Hi cher, got a minute?', 1);
    assert.deepEqual(t1, { reply: "Sure, come in. What's up?", risk: 'none' });

    const t2 = await rehearseReply('teacher', "I've been really stressed lately.", 2);
    assert.deepEqual(t2, {
      reply: "Thanks for telling me. Let's find a time to talk properly.",
      risk: 'none',
    });
  } finally {
    if (originalLocation === undefined) {
      delete (globalThis as Record<string, unknown>).location;
    } else {
      Object.defineProperty(globalThis, 'location', {
        value: originalLocation,
        configurable: true,
        writable: true,
      });
    }
  }
});
