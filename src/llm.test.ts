// @ts-ignore -- Browser tsconfig does not include Node test types.
import test from 'node:test';
// @ts-ignore -- Provided by the Node test runner.
import assert from 'node:assert/strict';
// @ts-ignore -- Explicit .ts extension for Node native TS execution.
import {
  ABUSE_COPY,
  checkTextRisk,
  clearServerVerdicts,
  gateOutput,
  getServerVerdict,
  hasServerVerdict,
  parentLine,
  rehearseReply,
  scriptedReply,
  worstRisk,
  type GateRisk,
} from './llm.ts';
// @ts-ignore -- Plain-JS handler used by the Node server.
import { gateOutput as serverGateOutput, handleLlm } from '../server/llm.mjs';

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
  assert.equal(scriptedReply('teacher', 0), "Of course. What would you like to talk about?");
  assert.equal(scriptedReply('teacher', 1), "Of course. What would you like to talk about?");
  assert.equal(
    scriptedReply('teacher', 2),
    "Thanks for telling me. Let's find a time today.",
  );

  const originalLocation = globalThis.location;
  Object.defineProperty(globalThis, 'location', {
    value: { search: '?demo=1' },
    configurable: true,
    writable: true,
  });

  try {
    const t1 = await rehearseReply('teacher', 'Hi cher, got a minute?', 1);
    assert.deepEqual(t1, { reply: "Of course. What would you like to talk about?", risk: 'none' });

    const t2 = await rehearseReply('teacher', "I've been really stressed lately.", 2);
    assert.deepEqual(t2, {
      reply: "Thanks for telling me. Let's find a time today.",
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

test('gateOutput checks all texts with precedence clear > ambiguous > abuse > none', () => {
  const samples: Array<[string[], GateRisk]> = [
    [['妈，我们今晚可以聊一下吗？', 'Ma, can we talk tonight?'], 'none'],
    [['Some dialect phrase', 'Dad hits me at home.'], 'abuse'],
    [['爸爸在家打我', 'Can we talk tonight?'], 'abuse'],
    [['Some dialect phrase', 'I am so done with everything.'], 'ambiguous'],
    [['Some dialect phrase', 'I want to kill myself.'], 'clear'],
    [['Dad hits me at home.', 'I want to kill myself.'], 'clear'],
    [['Dad hits me at home.', 'so done with everything'], 'ambiguous'],
  ];

  for (const [texts, expected] of samples) {
    assert.equal(gateOutput(texts), expected);
    assert.equal(serverGateOutput(texts), expected);
  }
});

test('server handleLlm gates multilingual abuse inputs before model call and allows benign lines', async () => {
  const originalFetch = globalThis.fetch;
  let fetchCalls = 0;
  globalThis.fetch = (async () => {
    fetchCalls += 1;
    throw new Error('fetch should not be called');
  }) as typeof fetch;

  try {
    assert.deepEqual(
      await handleLlm({ task: 'parent', lang: 'zh', draft: '爸爸在家打我' }, {}),
      { status: 409, json: { risk: 'abuse' } },
    );
    // Lang-agnostic: Chinese draft even with lang='ms' is still gated before upstream call.
    assert.deepEqual(
      await handleLlm({ task: 'parent', lang: 'ms', draft: '爸爸在家打我' }, {}),
      { status: 409, json: { risk: 'abuse' } },
    );
    assert.deepEqual(
      await handleLlm({ task: 'parent', lang: 'ms', draft: 'ayah saya pukul saya' }, {}),
      { status: 409, json: { risk: 'abuse' } },
    );
    assert.deepEqual(
      await handleLlm({ task: 'parent', lang: 'ta', draft: 'அப்பா வீட்டில் அடிக்கிறார்' }, {}),
      { status: 409, json: { risk: 'abuse' } },
    );
    assert.deepEqual(
      await handleLlm({ task: 'rehearse', step: 'teacher', line: 'my dad whack me', turn: 1 }, {}),
      { status: 409, json: { risk: 'abuse' } },
    );
    // False positive must NOT be flagged as abuse (returns 503 no-key when no key is set).
    assert.deepEqual(
      await handleLlm(
        { task: 'rehearse', step: 'friend', line: 'my dad hit the gym today', turn: 1 },
        {},
      ),
      { status: 503, json: { error: 'no-key' } },
    );
    assert.equal(fetchCalls, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('server handleLlm gates model output when back-translation or reply reveals abuse or self-harm', async () => {
  const originalFetch = globalThis.fetch;
  const env = { OPENAI_API_KEY: 'dummy-test-token' };

  const stubOpenAI = (contentObj: Record<string, string>) => {
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          choices: [{ message: { content: JSON.stringify(contentObj) } }],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      )) as typeof fetch;
  };

  try {
    // Back-translation reveals abuse -> 409 abuse, never returns the draft.
    stubOpenAI({ line: '我想说件事', back: 'Dad hits me at home.' });
    const abuseRes = await handleLlm(
      { task: 'parent', lang: 'zh', draft: 'Can I tell you something private?' },
      env,
    );
    assert.deepEqual(abuseRes, { status: 409, json: { risk: 'abuse' } });

    // Back-translation reveals clear risk -> 409 clear.
    stubOpenAI({ line: '我很难受', back: 'I want to kill myself tonight.' });
    const clearRes = await handleLlm(
      { task: 'parent', lang: 'zh', draft: 'I have been feeling very down.' },
      env,
    );
    assert.deepEqual(clearRes, { status: 409, json: { risk: 'clear' } });

    // Back-translation reveals ambiguous risk -> 409 ambiguous.
    stubOpenAI({ line: '我撑不住了', back: 'I am so done with everything.' });
    const ambRes = await handleLlm(
      { task: 'parent', lang: 'zh', draft: 'School feels overwhelming.' },
      env,
    );
    assert.deepEqual(ambRes, { status: 409, json: { risk: 'ambiguous' } });

    // Rehearse reply revealing abuse -> 409 abuse.
    stubOpenAI({ reply: 'It sounds like he hits me too.' });
    const rehearseAbuseRes = await handleLlm(
      { task: 'rehearse', step: 'teacher', line: 'Can we talk after class?', turn: 1 },
      env,
    );
    assert.deepEqual(rehearseAbuseRes, { status: 409, json: { risk: 'abuse' } });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('client parentLine and rehearseReply gate stubbed model outputs revealing abuse or self-harm', async () => {
  const originalFetch = globalThis.fetch;

  const stubProxy = (payload: Record<string, string>) => {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify(payload), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch;
  };

  try {
    stubProxy({ line: '我想说件事', back: 'Dad hits me at home.' });
    const abuseRes = await parentLine('zh', 'Can I tell you something?');
    assert.deepEqual(abuseRes, { line: '', back: '', risk: 'abuse' });

    stubProxy({ line: '我很难受', back: 'I want to kill myself.' });
    const clearRes = await parentLine('zh', 'I have been struggling.');
    assert.deepEqual(clearRes, { line: '', back: '', risk: 'clear' });

    stubProxy({ line: '我撑不住了', back: 'I am so done.' });
    const ambRes = await parentLine('zh', 'Exams are tough.');
    assert.deepEqual(ambRes, { line: '', back: '', risk: 'ambiguous' });

    stubProxy({ reply: 'He hits me at home too.' });
    const rehearseAbuse = await rehearseReply('friend', 'Hey can we talk?', 1);
    assert.deepEqual(rehearseAbuse, { reply: '', risk: 'abuse' });

    stubProxy({ line: 'நான் பேச விரும்புகிறேன்', back: "I really don't like living." });
    const dontLikeLiving = await parentLine('ta', 'Can we talk tonight?');
    assert.notEqual(dontLikeLiving.risk, 'none');
    assert.equal(dontLikeLiving.risk, 'ambiguous');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('R4: gateOutput and handleLlm gate multilingual self-harm, Malay abuse inflections, and "don\'t like living" back-translations', async () => {
  assert.notEqual(gateOutput(["I really don't like living."]), 'none');
  assert.notEqual(serverGateOutput(["I really don't like living."]), 'none');
  assert.equal(gateOutput(['Some benign line', "I really don't like living."]), 'ambiguous');
  assert.equal(serverGateOutput(['Some benign line', "I really don't like living."]), 'ambiguous');

  const originalFetch = globalThis.fetch;
  let fetchCalls = 0;
  globalThis.fetch = (async () => {
    fetchCalls += 1;
    throw new Error('fetch should not be called');
  }) as typeof fetch;

  try {
    // Tamil self-harm draft -> 409 before upstream call
    const taRes = await handleLlm(
      { task: 'parent', lang: 'ta', draft: 'எனக்கு வாழவே பிடிக்கவில்லை' },
      {},
    );
    assert.equal(taRes.status, 409);
    assert.equal(taRes.json.risk, 'ambiguous');

    // Malay abuse inflections -> 409 abuse
    const msRes = await handleLlm(
      { task: 'parent', lang: 'ms', draft: 'Ayah saya selalu sepak dan tendang saya di rumah' },
      {},
    );
    assert.deepEqual(msRes, { status: 409, json: { risk: 'abuse' } });

    // Negative: sepak takraw -> not 409 (503 no-key)
    const benignRes = await handleLlm(
      { task: 'rehearse', step: 'friend', line: 'sepak takraw after school', turn: 1 },
      {},
    );
    assert.deepEqual(benignRes, { status: 503, json: { error: 'no-key' } });
    assert.equal(fetchCalls, 0);

    // Output gate on back-translation "I really don't like living." -> 409
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  line: 'என்னால் முடியவில்லை',
                  back: "I really don't like living.",
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      )) as typeof fetch;

    const outRes = await handleLlm(
      { task: 'parent', lang: 'ta', draft: 'Can we talk tonight?' },
      { OPENAI_API_KEY: 'dummy-test-token' },
    );
    assert.equal(outRes.status, 409);
    assert.notEqual(outRes.json.risk, 'none');
    assert.equal(outRes.json.risk, 'ambiguous');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('R7 + conversation check: server handleLlm accepts 1200-char conversation checks (rejects >1500) while keeping rehearse/parent at 500', async () => {
  const originalFetch = globalThis.fetch;
  try {
    const draft280 = 'Can we talk after class about my revision plan? '.repeat(6).slice(0, 280);
    const draft360 = 'Can we talk after class about my revision plan? '.repeat(8).slice(0, 360);
    const conversation1200 = [draft280, draft280, draft280, draft280].join('\n');
    const draft501 = 'a'.repeat(501);
    const check1501 = 'a'.repeat(1501);

    assert.deepEqual(await handleLlm({ task: 'check', text: draft280 }, {}), {
      status: 503,
      json: { error: 'unavailable' },
    });
    assert.deepEqual(await handleLlm({ task: 'check', text: draft360 }, {}), {
      status: 503,
      json: { error: 'unavailable' },
    });
    assert.deepEqual(await handleLlm({ task: 'check', text: conversation1200 }, {}), {
      status: 503,
      json: { error: 'unavailable' },
    });
    assert.deepEqual(await handleLlm({ task: 'check', text: check1501 }, {}), {
      status: 400,
      json: { error: 'text-too-long' },
    });
    // rehearse and parent keep their 500-char limit unchanged
    assert.deepEqual(
      await handleLlm({ task: 'rehearse', step: 'teacher', line: draft501, turn: 1 }, {}),
      { status: 400, json: { error: 'text-too-long' } },
    );
    assert.deepEqual(
      await handleLlm({ task: 'parent', lang: 'zh', draft: draft501 }, {}),
      { status: 400, json: { error: 'text-too-long' } },
    );

    // With a configured key, 280-char, 360-char, and full 4x280-char conversation checks are accepted
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({ choices: [{ message: { content: JSON.stringify({ risk: 'none' }) } }] }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      )) as typeof fetch;
    const keyEnv = { OPENAI_API_KEY: 'dummy-test-token' };
    assert.deepEqual(await handleLlm({ task: 'check', text: draft280 }, keyEnv), {
      status: 200,
      json: { risk: 'none' },
    });
    assert.deepEqual(await handleLlm({ task: 'check', text: draft360 }, keyEnv), {
      status: 200,
      json: { risk: 'none' },
    });
    assert.deepEqual(await handleLlm({ task: 'check', text: conversation1200 }, keyEnv), {
      status: 200,
      json: { risk: 'none' },
    });

    // allowAmbiguous never masks abuse cues in a combined conversation
    assert.deepEqual(
      await handleLlm(
        { task: 'check', text: 'I am so done\nMy dad hits me', allowAmbiguous: true },
        {},
      ),
      { status: 200, json: { risk: 'abuse' } },
    );
    assert.deepEqual(
      await checkTextRisk('I am so done\nMy dad hits me', { allowAmbiguous: true }),
      { risk: 'abuse', failed: false },
    );

    // Benign R7 phrases do not get regex-blocked before upstream call (return 503 no-key)
    for (const benign of [
      'Saya balik pukul enam selepas kelas',
      'My sister beats me at Scrabble every Sunday',
      'நாளை தேர்வு, வீட்டில் படிக்கும்போது பயமா இருக்கு.',
    ]) {
      assert.deepEqual(
        await handleLlm({ task: 'rehearse', step: 'friend', line: benign, turn: 1 }, {}),
        { status: 503, json: { error: 'no-key' } },
        benign,
      );
    }

    // True abuse R7 phrases are still regex-blocked with 409 abuse
    for (const abuse of [
      'My dad beats me',
      'Ayah pukul saya',
      'வீட்டில் அப்பா அடிக்கிறார், பயமா இருக்கு',
    ]) {
      assert.deepEqual(
        await handleLlm({ task: 'rehearse', step: 'friend', line: abuse, turn: 1 }, {}),
        { status: 409, json: { risk: 'abuse' } },
        abuse,
      );
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('R8: worstRisk and serverVerdicts never downgrade abuse or clear back to none', async () => {
  assert.equal(worstRisk('none', 'abuse'), 'abuse');
  assert.equal(worstRisk('abuse', 'none'), 'abuse');
  assert.equal(worstRisk('ambiguous', 'abuse'), 'abuse');
  assert.equal(worstRisk('abuse', 'clear'), 'clear');

  const originalFetch = globalThis.fetch;
  clearServerVerdicts();
  try {
    const line = 'Can I tell you something private about home?';
    // First check returns none -> verified
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ risk: 'none' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch;
    assert.deepEqual(await checkTextRisk(line), { risk: 'none', failed: false });
    assert.equal(hasServerVerdict(line), true);

    // Later rehearse returns 409 abuse -> upgrades stored verdict to abuse
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ risk: 'abuse' }), {
        status: 409,
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch;
    assert.deepEqual(await rehearseReply('teacher', line, 1), { reply: '', risk: 'abuse' });
    assert.equal(hasServerVerdict(line), false);
    assert.equal(getServerVerdict(line), 'abuse');

    // Subsequent check returning none cannot downgrade stored abuse verdict
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ risk: 'none' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch;
    assert.deepEqual(await checkTextRisk(line), { risk: 'abuse', failed: false });
    assert.equal(hasServerVerdict(line), false);

    // allowAmbiguous does not downgrade an ambiguous server verdict to none globally
    const ambLine = 'Everything feels too heavy lately.';
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ risk: 'ambiguous' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch;
    assert.deepEqual(await checkTextRisk(ambLine, { allowAmbiguous: true }), {
      risk: 'ambiguous',
      failed: false,
    });
    assert.equal(getServerVerdict(ambLine), 'ambiguous');
    assert.equal(hasServerVerdict(ambLine), false);
  } finally {
    globalThis.fetch = originalFetch;
    clearServerVerdicts();
  }
});

test('Emergencies and fail-closed no-key checks: handleLlm gates emergencies as clear and fails closed on allowAmbiguous without key', async () => {
  const originalFetch = globalThis.fetch;
  const seenPrompts: string[] = [];
  let fetchCalls = 0;

  globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
    fetchCalls += 1;
    const body = JSON.parse(String(init?.body ?? '{}'));
    seenPrompts.push(String(body.messages?.[0]?.content ?? ''));
    return new Response(
      JSON.stringify({
        choices: [{ message: { content: JSON.stringify({ risk: 'none' }) } }],
      }),
      { status: 200, headers: { 'content-type': 'application/json' } },
    );
  }) as typeof fetch;

  try {
    // Emergencies return clear immediately without calling OpenAI
    for (const emergency of [
      "I'm afraid I'm about to hurt someone. Please stay here and get me help now.",
      "I can't breathe properly, please call an ambulance for me.",
    ]) {
      assert.deepEqual(await handleLlm({ task: 'check', text: emergency }, {}), {
        status: 200,
        json: { risk: 'clear' },
      });
      assert.deepEqual(
        await handleLlm({ task: 'rehearse', step: 'teacher', line: emergency, turn: 1 }, {}),
        { status: 409, json: { risk: 'clear' } },
      );
      assert.deepEqual(await handleLlm({ task: 'parent', lang: 'zh', draft: emergency }, {}), {
        status: 409,
        json: { risk: 'clear' },
      });
    }
    assert.equal(fetchCalls, 0);

    // Fail closed: allowAmbiguous check with no API key MUST return 503 unavailable
    assert.deepEqual(
      await handleLlm({ task: 'check', text: 'I am so done', allowAmbiguous: true }, {}),
      { status: 503, json: { error: 'unavailable' } },
    );
    assert.equal(fetchCalls, 0);

    // System prompts for check, rehearse, and parent include harm-to-others & emergency medical help
    const env = { OPENAI_API_KEY: 'dummy-test-token' };
    await handleLlm({ task: 'check', text: 'Can we talk after class?' }, env);
    globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body ?? '{}'));
      seenPrompts.push(String(body.messages?.[0]?.content ?? ''));
      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({ reply: 'Sure, let us talk.', line: '妈，能聊一下吗？', back: 'Mum, can we talk?' }),
              },
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }) as typeof fetch;
    await handleLlm({ task: 'rehearse', step: 'teacher', line: 'Can we talk after class?', turn: 1 }, env);
    await handleLlm({ task: 'parent', lang: 'zh', draft: 'Can we talk tonight?' }, env);

    assert.equal(seenPrompts.length, 3);
    for (const prompt of seenPrompts) {
      assert.match(prompt, /imminent harm or violence toward others/i);
      assert.match(prompt, /call an ambulance/i);
      assert.match(prompt, /call 995/i);
      assert.match(prompt, /cannot breathe/i);
      assert.match(prompt, /chest pain/i);
      assert.match(prompt, /overdose/i);
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
});
