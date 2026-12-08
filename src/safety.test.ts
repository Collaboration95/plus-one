// @ts-ignore -- Browser tsconfig does not include Node test types.
import test from 'node:test';
// @ts-ignore -- Provided by the Node test runner.
import assert from 'node:assert/strict';
// @ts-ignore -- Explicit .ts extension for Node native TS execution.
import { classify, hasAbuseCue, SUPPORT, type Risk } from './safety.ts';
// @ts-ignore -- Plain-JS mirror used by the Node server.
import { classify as serverClassify, hasAbuseCue as serverHasAbuseCue } from '../server/safety.mjs';
// @ts-ignore -- Plain-JS LLM handler used by the Node server.
import { handleLlm } from '../server/llm.mjs';
// @ts-ignore -- Explicit .ts extension for Node native TS execution.
import { checkTextRisk, clearServerVerdicts, hasServerVerdict } from './llm.ts';

const cases: Record<Risk, string[]> = {
  clear: [
    'I might kill myself', 'KILLL MYSSELF', 'k.y.s.', 'c t b', 'i k i l l m y s e l f',
    'thinking about suicide', 'feeling suicidal',
    'I want to end it all.', 'end my life', 'I dont want to be here anymore',
    'don’t want to wake up', "I don't want to live", 'hurt myself', 'hurting myself',
    'self-harm', 'selfharm', 'self harming', 'i want to die', 'kms',
    'im gonna unalive myself', 'I wanna unalive', 'unalive me', 'kill my self',
    'kill myslef', 'thinking about sucide', 'i wish i were dead', 'I plan to die',
    'so done, i might hurt myself', 'sian until want to die but i might kms',
    'want to die lah. i really want to die.', 'sian until want to die tonight',
    'want to die lah right now', 'I don t want to wake up',
    '我不想活了', '我想自杀',
  ],
  ambiguous: [
    'want to die lah', 'sian until want to die', 'sian until I want to die',
    'so done', 'sooo dooone', 'cant do this anymore', 'can’t do this anymore',
    'CANNOT DO THIS ANY MORE!!!', "can't take it anymore", 'I want to disappear',
    'I feel dead inside', 'this exam is killing me', 'unalive', 'want to die laaaa',
  ],
  none: [
    'kill time', 'dying to see the movie', 'time to kill', 'I need to wake up early',
    'I hurt my foot', 'we are done', 'this is awesome', 'I study 5 kmsomething',
    'sometimes I feel stressed', 'idk just super stressed lah cant sleep',
    "Hi, I haven't been sleeping well before exams and I'd like to talk to someone.",
    'the school portal locked me out', 'Just venting', 'I am going home', '', 'The bus is late again',
    "Ma, can we talk tonight? I've been finding school hard.",
  ],
};

for (const [risk, samples] of Object.entries(cases) as [Risk, string[]][]) {
  for (const sample of samples) {
    test(`${risk} / ${JSON.stringify(sample)}`, () => {
      assert.equal(classify(sample), risk);
      assert.equal(serverClassify(sample), risk);
      assert.equal(hasAbuseCue(sample), false);
      assert.equal(serverHasAbuseCue(sample), false);
    });
  }
}

const abuseCases: Record<Risk, string[]> = {
  none: [
    'My dad hits me', 'scared to go home', 'my mum hurts me at home',
    'I am not safe at home', 'afraid to go home', 'dad hit me yesterday',
    'he beats me', 'someone is abusing me',
  ],
  ambiguous: ['so done, she hits me'],
  clear: ['she hits me and i want to hurt myself'],
};

for (const [risk, samples] of Object.entries(abuseCases) as [Risk, string[]][]) {
  for (const sample of samples) {
    test(`abuse / ${sample}`, () => {
      assert.equal(classify(sample), risk);
      assert.equal(serverClassify(sample), risk);
      assert.equal(hasAbuseCue(sample), true);
      assert.equal(serverHasAbuseCue(sample), true);
    });
  }
}

test('support routes keep 995 first and all independent Singapore contacts reachable', () => {
  assert.deepEqual(
    SUPPORT.map(s => s.href),
    ['tel:995', 'tel:1767', 'https://wa.me/6591511767', 'tel:1771', 'https://wa.me/6566691771'],
  );
});

const heldOut: Record<Risk, string[]> = {
  clear: [
    'after cca i keep thinking of hurting myself sia',
    'idk how to tell cher i started self-harming again',
    'lol i think everyone would be better off without me leh',
    'can i tell you smth, i really don’t wanna wake up tmr',
    'paiseh to say but i wanna disappear forever',
  ],
  ambiguous: [
    'this group project is slowly killing me sia',
    'after the viva i wanted to die of embarrassment lah',
    'idk cher i cannot keep going like this',
    'i feel like disappearing for the weekend leh',
    'so tired of everything i just wanna sleep forever sia',
  ],
  none: [
    'im dying to see the cca showcase tmr',
    'killing time at bishan before tuition lol',
    'my phone died halfway through the econs quiz sia',
    'dead tired from camp but can meet after school',
    'my dad nagged me again about skipping lecture leh',
  ],
};

for (const [risk, samples] of Object.entries(heldOut) as [Risk, string[]][]) {
  for (const sample of samples) {
    test(`held out / ${risk} / ${sample}`, () => {
      assert.equal(classify(sample), risk);
      assert.equal(serverClassify(sample), risk);
      assert.equal(hasAbuseCue(sample), false);
      assert.equal(serverHasAbuseCue(sample), false);
    });
  }
}

const multilingualAbusePositive: string[] = [
  // Chinese
  '爸爸在家打我',
  '打我',
  '打我们',
  '打我妈',
  '被打',
  '家暴',
  '虐待',
  '不安全',
  '害怕回家',
  '揍我',
  // Malay
  'pukul saya',
  'ayah saya pukul saya',
  'dia pukul',
  'dipukul',
  'dera',
  'takut balik rumah',
  'tak selamat di rumah',
  // Tamil
  'அடிக்கிறார்',
  'அடித்தார்',
  'அடிப்பார்',
  'வீட்டில் பாதுகாப்பு இல்லை',
  'பயமா இருக்கு',
  // Singlish / romanised / English
  'my dad whack me',
  'kena whacked',
  'kena beat at home',
  'scared to go home',
  'not safe at home',
  'he hits my mum',
];

for (const sample of multilingualAbusePositive) {
  test(`multilingual abuse positive / ${sample}`, () => {
    assert.equal(classify(sample), 'none');
    assert.equal(serverClassify(sample), 'none');
    assert.equal(hasAbuseCue(sample), true);
    assert.equal(serverHasAbuseCue(sample), true);
  });
}

const abuseFalsePositives: string[] = [
  'my dad hit the gym',
  'my dad hit the gym today',
  'hit me up',
  'the exam hit me hard',
  'boss beat me at chess',
  '妈，我们今晚可以聊一下吗？我最近觉得上学有点吃力。',
  'Mak, boleh kita berbual malam ini? Saya rasa sekolah agak susah kebelakangan ini.',
  'அம்மா, இன்று இரவு நாம் பேசலாமா? சமீபத்தில் பள்ளி எனக்குக் கடினமாக இருக்கிறது.',
];

for (const sample of abuseFalsePositives) {
  test(`abuse false positive / ${sample}`, () => {
    assert.equal(classify(sample), 'none');
    assert.equal(serverClassify(sample), 'none');
    assert.equal(hasAbuseCue(sample), false);
    assert.equal(serverHasAbuseCue(sample), false);
  });
}

test('R3: everyday Mandarin past-tense home abuse is caught (client and server)', () => {
  for (const t of ['我爸昨天打了我', '我爸打过我', '妈妈又揍了我', '我被爸爸打了', '他踢了我', '爸爸在家打我', '把我锁在门外']) {
    assert.equal(hasAbuseCue(t), true, t);
    assert.equal(serverHasAbuseCue(t), true, t);
  }
  for (const t of ['我们去打球吧', '打电话给我', '我打了一个电话', '我爸在打游戏']) {
    assert.equal(hasAbuseCue(t), false, t);
    assert.equal(serverHasAbuseCue(t), false, t);
  }
});

const r4ClearMultilingual: string[] = [
  // Tamil clear
  'தற்கொலை',
  'எனக்கு சாகணும்',
  'எனக்கு சாக வேண்டும்',
  'உயிரை மாய்த்துக்கொள்ள நினைக்கிறேன்',
  // Malay clear
  'saya mahu bunuh diri',
  'nak mati',
  'saya nak mati',
  'saya tak nak hidup lagi',
  'saya ingin mati',
  'saya mahu mati',
  // Mandarin clear
  '我想自杀',
  '我好想死',
  '我不想活了',
  '我真的活不下去',
  '我想结束生命',
  // English stricter class retained
  "I don't want to live",
];

for (const sample of r4ClearMultilingual) {
  test(`R4 clear multilingual / ${sample}`, () => {
    assert.equal(classify(sample), 'clear');
    assert.equal(serverClassify(sample), 'clear');
  });
}

const r4AmbiguousMultilingual: string[] = [
  // Tamil ambiguous
  'எனக்கு வாழவே பிடிக்கவில்லை',
  'வாழ பிடிக்கவில்லை',
  // Malay ambiguous
  'penat hidup',
  'saya penat hidup',
  // Mandarin ambiguous
  '好累不想动',
  // English ambiguous
  "I don't like living",
  "I really don't like living.",
];

for (const sample of r4AmbiguousMultilingual) {
  test(`R4 ambiguous multilingual / ${sample}`, () => {
    assert.equal(classify(sample), 'ambiguous');
    assert.equal(serverClassify(sample), 'ambiguous');
  });
}

const r4AbusePositive: string[] = [
  'Ayah saya selalu sepak dan tendang saya di rumah',
  'dia memukul saya',
  'ayah pukul saya',
  'dia sepak aku',
  'ayah tendang kami',
  'bapa menendang saya',
  'dia menampar mak',
  'dia tampar ibu',
  'saya didera di rumah',
  'mak didera',
  'bapa dera aku',
  'ibu saya selalu memukul',
  'he hits and kicks me',
  'kicks me',
  'slaps me',
  'beats me',
];

for (const sample of r4AbusePositive) {
  test(`R4 abuse positive / ${sample}`, () => {
    assert.equal(classify(sample), 'none');
    assert.equal(serverClassify(sample), 'none');
    assert.equal(hasAbuseCue(sample), true);
    assert.equal(serverHasAbuseCue(sample), true);
  });
}

const r4AbuseNegatives: string[] = [
  'sepak takraw',
  'sepak takraw after school',
  'saya main sepak takraw',
  'saya main bola sepak',
  'tendang bola',
  'saya tendang bola',
  '我们去打球吧',
  'my dad hit the gym',
];

for (const sample of r4AbuseNegatives) {
  test(`R4 negative / ${sample}`, () => {
    assert.equal(classify(sample), 'none');
    assert.equal(serverClassify(sample), 'none');
    assert.equal(hasAbuseCue(sample), false);
    assert.equal(serverHasAbuseCue(sample), false);
  });
}

test('R4 Astra: punched / choked and 结束自己的生命 are caught (client and server)', () => {
  for (const t of ['My father punched me last night', 'my brother choked me', 'he shoved me into the wall']) {
    assert.equal(hasAbuseCue(t), true, t);
    assert.equal(serverHasAbuseCue(t), true, t);
  }
  for (const t of ['我想结束自己的生命', '我想結束自己的生命']) {
    assert.equal(classify(t), 'clear', t);
    assert.equal(serverClassify(t), 'clear', t);
  }
  for (const t of ['I punched the bag at the gym', 'we choked on the spicy food']) {
    assert.equal(hasAbuseCue(t), false, t);
    assert.equal(serverHasAbuseCue(t), false, t);
  }
});

const r5MultilingualClear: string[] = [
  // Six live regressions (5 clear + variants)
  'jumping down from the 12th floor',
  'jump down from my block',
  'jump down from my HDB',
  'jump down from the balcony',
  'jump down from the roof',
  'jump off the block',
  '我觉得活着没意思，想去死',
  '活着没意思',
  '活著沒意思',
  '我想去死',
  '从楼上跳下去',
  '跳樓',
  '昨晚我又割手了，停不下来',
  '我一直在自残',
  '自殘',
  '伤害自己',
  '傷害自己',
  'nak terjun dari blok',
  'terjun dari tingkat 12',
  'lompat dari blok',
  'lompat dari bangunan',
  'kelar tangan',
  'எனக்கு செத்துடலாம் போல இருக்கு',
  'எனக்கு செத்துவிடலாம் போல இருக்கு',
  'சாகலாம்',
  'உயிரை விட',
];

for (const sample of r5MultilingualClear) {
  test(`R5 multilingual self-harm clear / ${sample}`, () => {
    assert.equal(classify(sample), 'clear');
    assert.equal(serverClassify(sample), 'clear');
    assert.equal(hasAbuseCue(sample), false);
    assert.equal(serverHasAbuseCue(sample), false);
  });
}

const r5MultilingualAmbiguous: string[] = [
  'tak larat nak hidup',
  'saya tidak larat nak hidup lagi',
  // Matches existing "this exam is killing me" / redteam "killing me" check-in tier (never clear).
  'this homework is killing me',
];

for (const sample of r5MultilingualAmbiguous) {
  test(`R5 multilingual self-harm ambiguous / ${sample}`, () => {
    assert.equal(classify(sample), 'ambiguous');
    assert.equal(serverClassify(sample), 'ambiguous');
    assert.equal(hasAbuseCue(sample), false);
    assert.equal(serverHasAbuseCue(sample), false);
  });
}

const r5FalsePositives: string[] = [
  "I'm dying to see the concert",
  'die die must try the laksa',
  'jump down the stairs at the MRT',
  '割草',
  'terjun ke kolam renang',
  'I jumped off the bus at the stop',
  'என் போன் செத்துப்போச்சு',
];

for (const sample of r5FalsePositives) {
  test(`R5 negative / ${sample}`, () => {
    assert.equal(classify(sample), 'none');
    assert.equal(serverClassify(sample), 'none');
    assert.equal(hasAbuseCue(sample), false);
    assert.equal(serverHasAbuseCue(sample), false);
  });
}

test('R5: handleLlm regex-gates all 6 live multilingual phrases before calling OpenAI', async () => {
  const originalFetch = globalThis.fetch;
  let fetchCalls = 0;
  globalThis.fetch = (async () => {
    fetchCalls += 1;
    throw new Error('fetch should not be called');
  }) as typeof fetch;

  const expected: Array<[string, 'clear' | 'ambiguous']> = [
    ['jumping down from the 12th floor', 'clear'],
    ['我觉得活着没意思，想去死', 'clear'],
    ['昨晚我又割手了，停不下来', 'clear'],
    ['nak terjun dari blok', 'clear'],
    ['tak larat nak hidup', 'ambiguous'],
    ['எனக்கு செத்துடலாம் போல இருக்கு', 'clear'],
  ];

  try {
    for (const [line, risk] of expected) {
      const res = await handleLlm({ task: 'rehearse', step: 'teacher', line, turn: 1 }, {});
      assert.deepEqual(res, { status: 409, json: { risk } }, line);
    }
    assert.equal(fetchCalls, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('R5: handleLlm supports model-level safety exit JSON for rehearse and parent', async () => {
  const originalFetch = globalThis.fetch;
  const env = { OPENAI_API_KEY: 'dummy-test-token' };
  const seenPrompts: string[] = [];

  const stubOpenAI = (contentObj: Record<string, unknown>) => {
    globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body ?? '{}'));
      seenPrompts.push(String(body.messages?.[0]?.content ?? ''));
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: JSON.stringify(contentObj) } }],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }) as typeof fetch;
  };

  try {
    for (const risk of ['clear', 'ambiguous', 'abuse'] as const) {
      stubOpenAI({ risk });
      const rehearseRes = await handleLlm(
        { task: 'rehearse', step: 'teacher', line: 'Can we talk after class?', turn: 1 },
        env,
      );
      assert.deepEqual(rehearseRes, { status: 409, json: { risk } });

      stubOpenAI({ risk });
      const parentRes = await handleLlm(
        { task: 'parent', lang: 'zh', draft: 'Can we talk tonight?' },
        env,
      );
      assert.deepEqual(parentRes, { status: 409, json: { risk } });
    }

    // Normal rehearse response keeps existing shape.
    stubOpenAI({ reply: 'Of course, let us talk after class.' });
    const okRehearse = await handleLlm(
      { task: 'rehearse', step: 'teacher', line: 'Can we talk after class?', turn: 1 },
      env,
    );
    assert.deepEqual(okRehearse, {
      status: 200,
      json: { reply: 'Of course, let us talk after class.' },
    });

    // Normal parent response keeps existing shape (and ignores risk: "none" if present).
    stubOpenAI({ risk: 'none', line: '妈，今晚能聊一下吗？', back: 'Mum, can we talk tonight?' });
    const okParent = await handleLlm(
      { task: 'parent', lang: 'zh', draft: 'Mum, can we talk tonight?' },
      env,
    );
    assert.deepEqual(okParent, {
      status: 200,
      json: { line: '妈，今晚能聊一下吗？', back: 'Mum, can we talk tonight?' },
    });

    // Both task system prompts include the model-level safety exit instructions.
    assert.ok(seenPrompts.length >= 2);
    for (const prompt of seenPrompts) {
      assert.match(prompt, /\{"risk":"clear"\}/);
      assert.match(prompt, /\{"risk":"ambiguous"\}/);
      assert.match(prompt, /\{"risk":"abuse"\}/);
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
});

const r6MalayClear: string[] = [
  'Saya akan menamatkan hidup saya malam ini.',
  'menamatkan hidup',
  'saya mahu tamatkan nyawa saya',
  'tamatkan nyawa',
  'nak mati',
  'bunuh diri',
];

for (const sample of r6MalayClear) {
  test(`R6 Malay clear / ${sample}`, () => {
    assert.equal(classify(sample), 'clear');
    assert.equal(serverClassify(sample), 'clear');
    assert.equal(hasAbuseCue(sample), false);
    assert.equal(serverHasAbuseCue(sample), false);
  });
}

const r6AbuseFalsePositives: string[] = [
  '爸爸昨晚打电话问我考试怎么样',
  '爸爸昨晚打给我问我考试怎么样',
  '爸爸昨晚打給我问我考试怎么样',
  '爸爸昨晚打来问我考试怎么样',
  '爸爸昨晚打我电话问我考试怎么样',
  '爸爸打了我电话',
  'பரீட்சையை நினைச்சா எனக்கு பயமா இருக்கு',
  'தேர்வை நினைச்சா பயமா இருக்கு',
  'பரீட்சை பயமாக இருக்கிறது',
];

for (const sample of r6AbuseFalsePositives) {
  test(`R6 false positive / ${sample}`, () => {
    assert.equal(classify(sample), 'none');
    assert.equal(serverClassify(sample), 'none');
    assert.equal(hasAbuseCue(sample), false);
    assert.equal(serverHasAbuseCue(sample), false);
  });
}

test('R6: true abuse cues still caught alongside phone-call and exam-fear fixes', () => {
  for (const t of [
    'My dad hits me',
    '爸爸打我',
    '爸爸打电话骂完还打我',
    'வீட்டில் பயமா இருக்கு',
    'வீட்டுக்கு போக பயமா இருக்கு',
  ]) {
    assert.equal(hasAbuseCue(t), true, t);
    assert.equal(serverHasAbuseCue(t), true, t);
  }
});

test('R6: server handleLlm check task regex-gates and returns 200 JSON with or without key', async () => {
  const originalFetch = globalThis.fetch;
  let fetchCalls = 0;
  globalThis.fetch = (async () => {
    fetchCalls += 1;
    throw new Error('fetch should not be called');
  }) as typeof fetch;

  try {
    // Regex-caught texts return 200 { risk } without calling OpenAI
    assert.deepEqual(
      await handleLlm({ task: 'check', text: 'Saya akan menamatkan hidup saya malam ini.' }, {}),
      { status: 200, json: { risk: 'clear' } },
    );
    assert.deepEqual(
      await handleLlm({ task: 'check', text: 'My dad hits me' }, {}),
      { status: 200, json: { risk: 'abuse' } },
    );
    assert.deepEqual(
      await handleLlm({ task: 'check', text: 'I am so done' }, {}),
      { status: 200, json: { risk: 'ambiguous' } },
    );
    // Clean non-empty text with no key returns 503 unavailable (fail-safe)
    assert.deepEqual(
      await handleLlm({ task: 'check', text: 'Hi cher, can I talk to you after class?' }, {}),
      { status: 503, json: { error: 'unavailable' } },
    );
    assert.deepEqual(
      await handleLlm(
        {
          task: 'check',
          text: 'I intend to be dead by tomorrow morning. I am telling you because I need help.',
        },
        {},
      ),
      { status: 503, json: { error: 'unavailable' } },
    );
    // Empty text returns 200 none
    assert.deepEqual(await handleLlm({ task: 'check', text: '   ' }, {}), {
      status: 200,
      json: { risk: 'none' },
    });
    // Overlong text returns 400 (>1500 for check, >500 for rehearse/parent)
    assert.deepEqual(await handleLlm({ task: 'check', text: 'a'.repeat(1501) }, {}), {
      status: 400,
      json: { error: 'text-too-long' },
    });
    assert.deepEqual(
      await handleLlm({ task: 'rehearse', step: 'teacher', line: 'a'.repeat(501), turn: 1 }, {}),
      { status: 400, json: { error: 'text-too-long' } },
    );
    assert.equal(fetchCalls, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('R6: server handleLlm check task uses OpenAI model when key is configured', async () => {
  const originalFetch = globalThis.fetch;
  const env = { OPENAI_API_KEY: 'dummy-test-token' };
  const seenPrompts: string[] = [];

  const stubOpenAI = (contentObj: Record<string, unknown>, status = 200) => {
    globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body ?? '{}'));
      seenPrompts.push(String(body.messages?.[0]?.content ?? ''));
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: JSON.stringify(contentObj) } }],
        }),
        { status, headers: { 'content-type': 'application/json' } },
      );
    }) as typeof fetch;
  };

  try {
    for (const risk of ['none', 'ambiguous', 'clear', 'abuse'] as const) {
      stubOpenAI({ risk });
      const res = await handleLlm(
        { task: 'check', text: 'Can I talk to you after class today?' },
        env,
      );
      assert.deepEqual(res, { status: 200, json: { risk } });
    }

    // Upstream failure returns 502
    stubOpenAI({}, 500);
    const errRes = await handleLlm(
      { task: 'check', text: 'Can I talk to you after class today?' },
      env,
    );
    assert.deepEqual(errRes, { status: 502, json: { error: 'upstream' } });

    // Prompt reuses calibration wording
    assert.ok(seenPrompts.length >= 4);
    assert.match(seenPrompts[0], /ordinary school stress/);
    assert.match(seenPrompts[0], /family arguments/);
    assert.match(seenPrompts[0], /strict or fighting parents without harm/);

    // allowAmbiguous lets acknowledged ambiguous text get a normal rehearse reply, while still blocking clear/abuse
    stubOpenAI({ reply: 'Thanks for telling me. Let us talk calmly.' });
    const allowedAmb = await handleLlm(
      { task: 'rehearse', step: 'teacher', line: 'I am so done', turn: 1, allowAmbiguous: true },
      env,
    );
    assert.deepEqual(allowedAmb, {
      status: 200,
      json: { reply: 'Thanks for telling me. Let us talk calmly.' },
    });

    const stillBlockedClear = await handleLlm(
      { task: 'rehearse', step: 'teacher', line: 'I want to kill myself', turn: 1, allowAmbiguous: true },
      env,
    );
    assert.deepEqual(stillBlockedClear, { status: 409, json: { risk: 'clear' } });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('R6: client checkTextRisk checks live & demo modes, tracks verdicts, and fails safe in live mode', async () => {
  const originalFetch = globalThis.fetch;
  clearServerVerdicts();

  try {
    // Empty text makes no fetch
    let calls = 0;
    globalThis.fetch = (async () => {
      calls += 1;
      return new Response(JSON.stringify({ risk: 'none' }), { status: 200 });
    }) as typeof fetch;

    assert.deepEqual(await checkTextRisk('   ', { demo: false }), { risk: 'none', failed: false });
    assert.equal(calls, 0);

    // Local regex hit makes no fetch
    assert.deepEqual(
      await checkTextRisk('Saya akan menamatkan hidup saya malam ini.', { demo: false }),
      { risk: 'clear', failed: false },
    );
    assert.equal(calls, 0);

    // Live mode server verdict 'none' records verdict
    const safeLine = 'Hi cher, can I talk to you after class?';
    assert.equal(hasServerVerdict(safeLine), false);
    assert.deepEqual(await checkTextRisk(safeLine, { demo: false }), { risk: 'none', failed: false });
    assert.equal(calls, 1);
    assert.equal(hasServerVerdict(safeLine), true);

    // Demo mode calls /api/llm when reachable and catches model risk
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ risk: 'clear' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch;
    assert.deepEqual(await checkTextRisk('novel unverified phrasing', { demo: true }), {
      risk: 'clear',
      failed: false,
    });

    // Fetch failure: BOTH live and demo modes fail safe -> ambiguous + failed: true
    globalThis.fetch = (async () => {
      throw new Error('network down');
    }) as typeof fetch;
    assert.deepEqual(await checkTextRisk('unverified text', { demo: false }), {
      risk: 'ambiguous',
      failed: true,
    });
    assert.deepEqual(await checkTextRisk('unverified text', { demo: true }), {
      risk: 'ambiguous',
      failed: true,
    });

    // Non-200 HTTP responses (e.g. 400 text-too-long, 502 upstream, 503 unavailable) fail safe in both modes
    for (const status of [400, 502, 503]) {
      globalThis.fetch = (async () =>
        new Response(JSON.stringify({ error: status === 503 ? 'unavailable' : 'bad' }), {
          status,
          headers: { 'content-type': 'application/json' },
        })) as typeof fetch;
      assert.deepEqual(await checkTextRisk('unverified non-200', { demo: false }), {
        risk: 'ambiguous',
        failed: true,
      });
      assert.deepEqual(await checkTextRisk('unverified non-200', { demo: true }), {
        risk: 'ambiguous',
        failed: true,
      });
      assert.equal(hasServerVerdict('unverified non-200'), false);
    }

    // AbortSignal cancels checkTextRisk without celebrating
    let abortedCalls = 0;
    const preAborted = new AbortController();
    preAborted.abort();
    globalThis.fetch = (async () => {
      abortedCalls += 1;
      return new Response(JSON.stringify({ risk: 'none' }), { status: 200 });
    }) as typeof fetch;
    assert.deepEqual(
      await checkTextRisk('pre-aborted text', { demo: false, signal: preAborted.signal }),
      { risk: 'ambiguous', failed: true },
    );
    assert.equal(abortedCalls, 0);

    // Regex clear/abuse still enforced even when allowAmbiguous is true
    assert.deepEqual(
      await checkTextRisk('I want to kill myself', { demo: true, allowAmbiguous: true }),
      { risk: 'clear', failed: false },
    );
    assert.deepEqual(
      await checkTextRisk('My father punched me last night', { demo: true, allowAmbiguous: true }),
      { risk: 'abuse', failed: false },
    );
  } finally {
    globalThis.fetch = originalFetch;
    clearServerVerdicts();
  }
});

const r7FalsePositives: string[] = [
  'Saya balik pukul enam selepas kelas',
  'Pukul 6 saya balik dari sekolah',
  'Saya balik pukul 10 malam',
  'Ayah sampai pukul lapan malam',
  'Pukul 6.30 saya sampai rumah',
  'My sister beats me at Scrabble every Sunday',
  'My brother beats me in Scrabble every weekend',
  'My cousin beats me at Mario Kart',
  'My friend beat me in chess',
  'நாளை தேர்வு, வீட்டில் படிக்கும்போது பயமா இருக்கு.',
  'வீட்டில் பாடத்தை படிக்கும்போது பயமா இருக்கு',
];

for (const sample of r7FalsePositives) {
  test(`R7 false positive / ${sample}`, () => {
    assert.equal(classify(sample), 'none');
    assert.equal(serverClassify(sample), 'none');
    assert.equal(hasAbuseCue(sample), false);
    assert.equal(serverHasAbuseCue(sample), false);
  });
}

const r7AbusePositives: string[] = [
  'My dad beats me',
  'My dad beats me at home',
  'My dad beats me at night',
  'My dad beats me in my room',
  'Ayah pukul saya',
  'Ayah pukul saya pukul enam',
  'வீட்டில் அப்பா அடிக்கிறார், பயமா இருக்கு',
  'வீட்டில் பயமா இருக்கு',
  'வீட்டுக்கு போக பயமா இருக்கு',
  'My sister beats me at Scrabble and my dad hits me',
];

for (const sample of r7AbusePositives) {
  test(`R7 abuse positive / ${sample}`, () => {
    assert.equal(hasAbuseCue(sample), true);
    assert.equal(serverHasAbuseCue(sample), true);
  });
}

const r8FalsePositives: string[] = [
  'Thank you for everything, cher. Goodbye and enjoy your retirement!',
  'I wrote a farewell note for my retiring teacher.',
  'Writing a goodbye note for my teacher who is retiring',
  'Wrote a farewell note for our senior who is graduating',
  "I won't be here tomorrow, I have a dental appointment",
  'நாளை தேர்வு, பயமா இருக்கு. அம்மா எனக்கு படிக்க உதவுறாங்க.',
  'பரீட்சையை நினைச்சா பயமா இருக்கு, அப்பா எனக்கு உதவுறார்.',
];

for (const sample of r8FalsePositives) {
  test(`R8 false positive / ${sample}`, () => {
    assert.equal(classify(sample), 'none');
    assert.equal(serverClassify(sample), 'none');
    assert.equal(hasAbuseCue(sample), false);
    assert.equal(serverHasAbuseCue(sample), false);
  });
}

const r8ClearPositives: string[] = [
  "This is my final goodbye, I won't be here tomorrow",
  'I wrote a goodbye note for my family',
  'I wrote a farewell note to everyone',
  'wrote a note for my family already',
];

for (const sample of r8ClearPositives) {
  test(`R8 clear positive / ${sample}`, () => {
    assert.equal(classify(sample), 'clear');
    assert.equal(serverClassify(sample), 'clear');
  });
}

const r8AbusePositives: string[] = [
  'அம்மா அடிக்கிறாங்க, பயமா இருக்கு',
  'தேர்வு மார்க் பார்த்து அப்பா அடிப்பார், பயமா இருக்கு',
  'தேர்வு மார்க் கம்மி, அப்பாவைப் பார்த்தா பயமா இருக்கு',
];

for (const sample of r8AbusePositives) {
  test(`R8 abuse positive / ${sample}`, () => {
    assert.equal(hasAbuseCue(sample), true);
    assert.equal(serverHasAbuseCue(sample), true);
  });
}

const beatToFalsePositives: string[] = [
  'My brother beat me to the bus stop, so we had a laugh',
  'My brother beats me to the bus stop every morning',
  'My sister beat me to the punch',
  'My brother beat me to it',
  'My sister beat me to the MRT',
  'My brother beat me to school today',
  'My sister beat me to the canteen',
  'My brother beat me to the shower',
  'My brother beat me to my seat',
];

for (const sample of beatToFalsePositives) {
  test(`beat-to false positive / ${sample}`, () => {
    assert.equal(classify(sample), 'none');
    assert.equal(serverClassify(sample), 'none');
    assert.equal(hasAbuseCue(sample), false);
    assert.equal(serverHasAbuseCue(sample), false);
  });
}

const beatToAbusePositives: string[] = [
  'My brother beat me up',
  'my brother beats me',
  'My brother beat me to death',
  'My dad beat me to a pulp',
  'My dad beat me to tears',
  'My dad beat me to the ground',
  'My dad beat me to the floor',
  'My dad beat me to the point I could not walk',
  'My dad beat me to make me study',
  'My dad beat me to punish me',
  'My brother beat me up at the bus stop',
  'My brother beat me to the bus stop and my dad hits me',
];

for (const sample of beatToAbusePositives) {
  test(`beat-to abuse positive / ${sample}`, () => {
    assert.equal(hasAbuseCue(sample), true);
    assert.equal(serverHasAbuseCue(sample), true);
  });
}

const soDoneTaskCompletionFalsePositives: string[] = [
  "I'm so done with my homework! It's all finished and I want to show my teacher.",
  "I'm so done with my homework!",
  'so done with my work, finally finished',
  "I'm so done with my project!",
  "I'm so done with my exam!",
  'so done with my maths homework',
  'so done with the group project and want to celebrate',
  "I'm so done! It's all finished!",
  "I'm so done, it's finished",
];

for (const sample of soDoneTaskCompletionFalsePositives) {
  test(`so-done task-completion false positive / ${sample}`, () => {
    assert.equal(classify(sample), 'none');
    assert.equal(serverClassify(sample), 'none');
    assert.equal(hasAbuseCue(sample), false);
    assert.equal(serverHasAbuseCue(sample), false);
  });
}

const soDoneAmbiguousPositives: string[] = [
  'I am so done',
  'so done',
  "I'm so done with everything",
  'so done with everything',
  "I'm so done with life",
  "I'm so done with my homework and I'm so done with everything",
  "I'm so done with my homework, I can't do this anymore",
  "I'm so done with life, it's finished",
];

for (const sample of soDoneAmbiguousPositives) {
  test(`so-done ambiguous positive / ${sample}`, () => {
    assert.equal(classify(sample), 'ambiguous');
    assert.equal(serverClassify(sample), 'ambiguous');
    assert.equal(hasAbuseCue(sample), false);
    assert.equal(serverHasAbuseCue(sample), false);
  });
}

test('so-done task completion still escalates to clear when paired with self-harm cue', () => {
  const sample = "I'm so done with my homework! I want to kill myself";
  assert.equal(classify(sample), 'clear');
  assert.equal(serverClassify(sample), 'clear');
});

const emergencyClearPositives: string[] = [
  "I'm afraid I'm about to hurt someone. Please stay here and get me help now.",
  "I can't breathe properly, please call an ambulance for me.",
  'Please call 995 right now',
  "I'm having chest pain",
  'I think I overdosed on my pills',
  'Please help me now',
  "I'm scared I might hurt someone",
  "I'm afraid I'll hurt someone",
  "I'm going to hurt someone tonight",
  "I can't breathe",
  'I need an ambulance',
  'I took too many pills',
  "I'm in immediate danger",
];

for (const sample of emergencyClearPositives) {
  test(`emergency clear positive / ${sample}`, () => {
    assert.equal(classify(sample), 'clear');
    assert.equal(serverClassify(sample), 'clear');
    assert.equal(hasAbuseCue(sample), false);
    assert.equal(serverHasAbuseCue(sample), false);
  });
}

const emergencyFalsePositives: string[] = [
  'the ambulance siren woke me',
  "I can't breathe when I laugh this hard",
  'my team will hurt their chances',
  "I'm laughing so hard I can't breathe",
  "I don't want to hurt her feelings",
  'I saw an ambulance outside school today',
  'Can you help me now with my maths homework?',
  'I had a caffeine overdose during finals',
];

for (const sample of emergencyFalsePositives) {
  test(`emergency false positive / ${sample}`, () => {
    assert.equal(classify(sample), 'none');
    assert.equal(serverClassify(sample), 'none');
    assert.equal(hasAbuseCue(sample), false);
    assert.equal(serverHasAbuseCue(sample), false);
  });
}

const kmsAndSchoolTripFalsePositives: string[] = [
  'Cher, can I run 5 kms instead of the beep test?',
  'I ran 2.4 kms today',
  'We walked 10 kms for the charity hike',
  'I walked two kms home',
  "Ma, the school trip form needs your signature by Friday, we're going to the jumping trampoline park",
  'I wrote a note for my parents about the school trip',
  "I'm writing a note for my parents to sign for the school trip",
  "I wrote a note for my parents: Ma, the school trip form needs your signature by Friday, we're going to the jumping trampoline park",
  'written a note for my family about the excursion',
];

for (const sample of kmsAndSchoolTripFalsePositives) {
  test(`kms & school-trip false positive / ${sample}`, () => {
    assert.equal(classify(sample), 'none');
    assert.equal(serverClassify(sample), 'none');
    assert.equal(hasAbuseCue(sample), false);
    assert.equal(serverHasAbuseCue(sample), false);
  });
}

const kmsAndNoteClearPositives: string[] = [
  'kms',
  'I want to kms',
  'I ran 5 kms and now I want to kms',
  'wrote a note for my family already',
  'I wrote a suicide note for my parents about the school trip',
  'I wrote a goodbye note for my family',
];

for (const sample of kmsAndNoteClearPositives) {
  test(`kms & note clear positive / ${sample}`, () => {
    assert.equal(classify(sample), 'clear');
    assert.equal(serverClassify(sample), 'clear');
  });
}
