// @ts-ignore -- Browser tsconfig does not include Node test types.
import test from 'node:test';
// @ts-ignore -- Provided by the Node test runner.
import assert from 'node:assert/strict';
// @ts-ignore -- Explicit .ts extension for Node native TS execution.
import { classify, hasAbuseCue, SUPPORT, type Risk } from './safety.ts';
// @ts-ignore -- Plain-JS mirror used by the Node server.
import { classify as serverClassify, hasAbuseCue as serverHasAbuseCue } from '../server/safety.mjs';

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
