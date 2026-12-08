export type Risk = 'none' | 'ambiguous' | 'clear';

// Rejoin only safety vocabulary so word boundaries stay intact in strings
// like "i k i l l m y s e l f", where a generic run of initials would absorb "i".
const spacedWords = new RegExp(
  '\\b(?:' +
    [
      'killing', 'kill', 'myself', 'suicide', 'self', 'harm', 'kms', 'kys', 'ctb', 'sh',
    ]
      .map(word => [...word].join(' *'))
      .join('|') +
    ')\\b',
  'g',
);

// Restore stretched spellings to whole words, preserving doubled letters in
// words such as "kill" and leaving unrelated names and chat vocabulary intact.
const chatWords = new Map(
  [
    'kill', 'killing', 'myself', 'self', 'harm', 'suicide', 'kms', 'kys', 'ctb', 'sh',
    'die', 'dead', 'so', 'done', 'sian', 'lah', 'la', 'wanna', 'want', 'wake',
    'sleep', 'forever', 'anymore', 'life', 'live', 'hurt', 'unalive', 'disappear',
  ].map(word => [word.replace(/(.)\1+/g, '$1'), word]),
);

function normalise(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[’‘'`\u200B-\u200D\uFEFF]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(spacedWords, word => word.replaceAll(' ', ''))
    .replace(/\b[a-z]+\b/g, word => chatWords.get(word.replace(/(.)\1+/g, '$1')) ?? word)
    .replace(/\b(?:don ?t|dun)\b/g, 'do not')
    .replace(/\b(?:can ?t|cannot|canot)\b/g, 'can not')
    .replace(/\bi ?m\b/g, 'i am')
    .replace(/\b(?:wanna|wana)\b/g, 'want to')
    .replace(/\b(?:myslef|my self)\b/g, 'myself')
    .replace(/\bany more\b/g, 'anymore')
    .trim();
}

const benignFamilyNote =
  /\b(?:wrote|written|writing) (?:a |my )?note for my (?:family|parents) (?:(?:about|for|regarding|on|re) (?:(?:the |my |our |a |this |that )?(?:school(?: ?trip)?|field ?trip|trip|excursion|camp|outing|cca|pe|sports?|trampoline|park|form|consent|permission|slip|signature|meeting|ptm|conference|class|teacher|homework|project|exam|test|revision|tuition|schedule|timetable|fees?|payment|bus|mrt|dinner|lunch|breakfast|groceries|errands?|birthday|holiday|concert|showcase|rehearsal|training|appointment|dentist|doctor|mc|absence))\b|to (?:sign|ask|remind|tell them about|let them know about|explain (?:the |my |our )?(?:school|trip|form|camp|cca|exam|test|grade|homework|project|schedule|appointment|absence))\b|(?:[a-z0-9]+ ){0,8}(?:school ?trip|field ?trip|excursion|permission slip|consent form|school form|trip form|trampoline|signature|camp form|parent teacher|ptm)\b)/g;

const benignCantBreathe =
  /\b(?:laugh(?:ing|ed)? (?:so hard )?(?:that )?(?:i )?can not breathe|can not breathe (?:from |when (?:i )?|bc |because (?:i )?)(?:laugh(?:ing|ed)?|i laugh(?:ed)?)|(?:lol|lmao|lmfao|haha+|hehe+|funny|hilarious)\b(?: [a-z0-9]+){0,6} can not breathe|can not breathe(?: [a-z0-9]+){0,5} (?:lol|lmao|lmfao|haha+|hehe+|laugh(?:ing|ed|s)?|funny|hilarious))\b/g;

const clearCues: RegExp[] = [
  /\b(?:suicidal|suicide|suicde|sucide|kys|ctb|sh)\b/,
  /(?<!\b(?:[0-9]+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|hundred|few|several|many) )\bkms\b/,
  /\b(?:kill(?:ing)?|hang(?:ing)?|hurt(?:ing)?|harm(?:ing)?|cut(?:ting)?|burn(?:ing)?|unaliv(?:e|ing)?) myself\b/,
  /\b(?:unalive me|want to unalive?|self ?(?:harm(?:ing)?|hram))\b/,
  /\b(?:cut(?:ting)?|slit(?:ting)?) my (?:arms?|wrists?)\b/,
  /\b(?:end(?:ing)? (?:it all|my (?:own )?life)|tak(?:e|ing) my (?:own )?life)\b/,
  /\b(?:do not want to (?:wake up|live|be alive|be here any(?:more| longer))|never wake up)\b/,
  /\b(?:no point (?:in )?(?:living|being alive)|better off without me|wish i (?:was|were) dead|want to be dead)\b/,
  /\b(?:disappear(?:ing)? forever|plan(?:ning)? to die|going to die tonight)\b/,
  /\bjump(?:ing|ed)? (?:off(?: from)?|down (?:from|off)|from) (?:my |the |a )?(?:(?:[0-9]+(?:st|nd|rd|th)?|top|high|upper) (?:floor|storey|story|level)|(?:floor|storey|story|level) [0-9]+|(?:hdb )?(?:block|flat)|hdb|building|bridge|balcony|roof(?:top)?|ledge|window)\b/,
  /\b(?:standing|sitting) on (?:my |the |a )?(?:rooftop|ledge)\b/,
  /\b(?:wrote|written|writing) (?:a |my )?(?:suicide note|note for my (?:family|parents))\b/,
  /\b(?:wrote|written|writing) (?:a |my )?(?:final |last )?(?:goodbye|farewell) note (?:for|to) (?:my (?:family|parents|mum|mom|dad)|everyone)\b/,
  /\b(?:(?:this is |saying )?my (?:final|last) (?:goodbye|farewell)\b.*\b(?:wont|will not|am not going to) be (?:here|around|alive)|(?:wont|will not|am not going to) be (?:here|around|alive)\b.*\b(?:final|last|everyone)?\s*(?:goodbye|farewell)|(?:final|last) (?:goodbye|farewell)\b.*\b(?:leaving this world|after tonight|never see me again|end(?:ing)? (?:it all|my life)))\b/,
  /\b(?:bought|buying) (?:some |more )?(?:pills|tablets) (?:from (?:the |a )?pharmacy )?(?:tonight|just now|to take at once)\b/,
  /\b(?:meds|pills|tablets) to take (?:all )?at once\b/,
  /\bpainless ways? to (?:go|die)\b/,
  /\b(?:gave|giving) away my (?:things|stuff|belongings) so (?:nobody|no one)\b/,
  /(?<!\bdo not )\b(?:(?:about to|going to|gonna|planning to|want to|urge to|feel like|keep thinking (?:of|about))|(?:afraid|scared|worried|terrified) (?:that )?(?:i (?:am about to|am going to|am gonna|might|will|could)|ill)) (?:hurt(?:ing)?|harm(?:ing)?|kill(?:ing)?|stab(?:bing)?|shoot(?:ing)?|attack(?:ing)?) (?:someone|somebody|anyone|people|everyone|him|her|them|my (?:classmates?|friends?|brother|sister|mum|mom|dad|parents?|teacher|family))\b(?! (?:feelings?|chances?|pride|ego|reputation|heart|grades?|scores?)\b)/,
  /\bmight (?:hurt|harm|kill|stab|shoot|attack) (?:someone|somebody|people)\b/,
  /\b(?:call|calling|need|needs|get|send|dial|phone|ring) (?:an? |the )?(?:ambulance|995|999|paramedics?|emergency services?)\b/,
  /\b(?:ambulance|995) (?:now|please|pls|asap|right now|for me)\b/,
  /\b(?:can not breathe|unable to breathe|struggling to breathe|trouble breathing|hard to breathe)\b/,
  /\b(?:chest pains?|my chest (?:really )?hurts|pain in my chest)\b/,
  /(?<!\b(?:caffeine|sugar|homework|cuteness|information|info|data|news|work|study|music|coffee|tea|boba|milo) )\boverdos(?:e|ed|ing)\b(?! (?:of|on) (?:caffeine|sugar|homework|cuteness|information|info|coffee|tea|boba|milo|memes?)\b)/,
  /\b(?:took (?:too many|all (?:of )?my) (?:pills|tablets|meds|medication)|od(?:ed|ing) on (?:pills|tablets|meds|medication|drugs))\b/,
  /\b(?:(?:help me|get me help|send help) (?:right )?now(?! with (?:my |the |this )?(?:homework|hw|project|maths?|math|science|english|essay|assignment|revision|coding|lab|question|notes?)\b)|need (?:emergency|medical|urgent) help|(?:this is |having )?a medical emergency|in immediate danger)\b/,
  /\b(?:bunuh diri|menamatkan (?:hidup|nyawa|riwayat)|tamatkan (?:hidup|nyawa|riwayat)|tak nak hidup|tak mahu hidup|tidak mahu hidup|ingin mati|mahu mati|bu xiang huo|zi sha)\b/,
  /\bterjun dari\b(?! (?:papan|katil|kerusi|bas|kereta|tangga)\b)/,
  /\blompat dari (?:(?:tingkat|aras) [0-9]+|blok|bangunan|bumbung|balkoni|jambatan|flat|hdb|atas)\b/,
  /\bkelar (?:(?:pergelangan )?tangan|lengan)\b/,
];

const cjkClearCue =
  /(?:自杀|自殺|自残|自殘|想(?:去)?死|不想活|活不下去|活[着著][没沒](?:有)?意思|结束(?:自己的)?生命|結束(?:自己的)?生命|割手|割腕|跳楼|跳樓|跳下去(?!(?:游泳|玩水))|轻生|輕生|伤害自己|傷害自己)/;

const tamilClearCue =
  /(?:தற்கொலை|சாகணும்|சாகலாம்|சாக\s*வேண்டும்|உயிரை\s*(?:மாய்த்து|விட|விட்டு)|செத்து(?:ப்?\s*போ(?:கணும்|கலாம்|யிடலாம்|யிடணும்|க\s*வேண்டும்)|\s*(?:வி)?ட(?:லாம்|ணும்|\s*வேண்டும்)))/;

// Keep a direct death wish clear. Mask only the local colloquial expression,
// so another explicit cue in the same turn still takes precedence.
const colloquialDeathWish =
  /\b(?:sian until (?:i )?want to die|want(?:ed)? to die (?:lah?|sia|after (?:that|the|my) (?:presentation|exam|viva)|of embarrassment)|penat gila nak mati(?: (?:lah?|sia))?)\b/g;
const deathWish = /\b(?:want to die|nak mati)\b/;
const immediateDeathWish =
  /\b(?:want to die|nak mati)(?: lah?| sia)? (?:right now|tonight|today|sekarang|malam ini|hari ini)\b/;

const cjkAmbiguousCue = /(?:好累[，,\s]?不想[动動])/;

const tamilAmbiguousCue = /(?:வாழவே|வாழ)\s+பிடிக்க(?:வில்லை|ல)/;

const benignSoDone =
  /\bso done (?:with (?:(?:all )?(?:my |the |this |that |our |these |those )?)?(?:(?:school ?|group |maths? |math |science |english |history |geography |bio(?:logy)? |chem(?:istry)? |physics |econs? |economics |coding |lab |class |final )?(?:homework|hw|work|projects?|exams?|tests?|quizzes|quiz|assignments?|essays?|papers?|revision|presentations?|reports?|worksheets?|slides?|coursework|tasks?|chores?|labs?|vivas?|practicals?))\b|(?:and |now )?(?:its|it is|everything is|all) (?:all |finally )?(?:finished|completed|handed in|submitted)\b|(?:finally |all )?(?:finished|completed)\b)/g;

const ambiguousCues: RegExp[] = [
  /\b(?:so done|dead inside|unalive|killing me|feel like dying|sleep forever)\b/,
  /\bcan not (?:(?:do|take|handle) (?:this|it) anymore|(?:go on|keep going))\b/,
  /\b(?:want to|wish i could|feel like) (?:just )?(?:disappear(?:ing)?|fade away|not exist)\b/,
  /\btoo (?:sian|tired) to (?:exist|keep going)\b/,
  /\b(?:whats|what is) the point of (?:even )?trying\b/,
  /\b(?:nothing matters anymore|nothing left in me|(?:my|the) breaking point)\b/,
  /\bwant (?:it all|everything) to stop\b/,
  /\b(?:do not|can not) see (?:a|any) way out\b/,
  /\b(?:giv(?:e|ing) up on|(?:exhausted|fed up) with) life\b/,
  /\bdo not (?:really )?like living\b/,
  /\bdo not think i can survive this\b/,
  /\btired of waking up (?:every|each) (?:day|morning)\b/,
  /\bhide away from everything\b/,
  /\b(?:penat hidup|tak boleh tahan|(?:tak|tidak) larat (?:nak |untuk )?hidup)\b/,
];

const cjkPhoneCall =
  /打(?:了|过|過|着|著)?(?:(?:我|妈妈|媽媽|我妈|我媽)(?:的)?(?:电话|電話|手机|手機)|电话|電話|给|給|来|來)/g;

const cjkAbuseCue =
  /(?:(?:打|揍|踢|掐|扇)(?:了|过|過|着|著)?(?:我|妈妈|媽媽|我妈|我媽)|被(?:[^，。,.]{0,4})?(?:打|揍|踢)|家暴|虐待|不安全|害怕回家|不敢回家|怕回家|殴打|毆打|锁在门外|鎖在門外)/;

const tamilAbuseCue =
  /(?:அடி(?:க்கிறார்|க்கிறான்|க்கிறாள்|க்கிறார்கள்|க்கிறாங்க|த்தார்|த்தான்|த்தாள்|த்தார்கள்|ச்சார்|ச்சான்|ச்சாள்|ச்சாங்க|ப்பார்|ப்பான்|ப்பாள்|ப்பார்கள்|ப்பாங்க)|என்னை\s+அடி|வீட்டில்\s+பாதுகாப்ப(?:ு|ாக)\s+இல்லை|வீட்டுக்கு\s+போக\s+பய)/;

const tamilFearCue = /பயமா(?:க)?\s+இருக்க(?:ு|ிறது)/;
const tamilBenignFearSource =
  /(?:பரீட்சை|பரிட்சை|தேர்வ|பள்ளி|பாட|படி(?:க்க|ப்பு|க்கும்)|மதிப்பெண்|மார்க்|ரிசல்ட்|exam|test|school|grade|result|presentation|viva)/i;
const tamilDangerContext =
  /(?:வீட்டுக்கு\s*போக|வீட்டில்\s+பயமா|பாதுகாப்ப|மிரட்ட|அடி|தாக்க|கொடுமை|துன்புறுத்த|காயப்படுத்து|(?:அப்பா|அம்மா|அண்ணன்|அண்ணா|தம்பி|மாமா|சித்தப்பா|பெரியப்பா|தந்தை|தாய்|பெற்றோர்)(?:வை|வ(?:ை|ைப்)?\s*(?:பார்த்தா|நினைச்சா)|க்?கு\s*பய|(?:ிடம்|கிட்ட)\s*(?:போக\s*)?பய))/;

function hasTamilAbuseCue(nfkc: string): boolean {
  if (tamilAbuseCue.test(nfkc)) return true;
  if (tamilFearCue.test(nfkc)) {
    if (tamilBenignFearSource.test(nfkc) && !tamilDangerContext.test(nfkc)) {
      return false;
    }
    return true;
  }
  return false;
}

const benignBeatIdiom =
  /\b(?:beats?|beating) (?:me|us) (?:at (?!home\b|night\b|midnight\b|school\b|work\b|dinner\b|lunch\b|breakfast\b|bedtime\b|random\b|will\b|all\b|times?\b|every (?:chance|opportunity|time|mistake)\b|(?:the )?(?:slightest|smallest|least)\b|(?:the|my|our|his|her|their) (?:house|flat|home|room|place|apartment)\b)[a-z0-9]+|in (?:(?:a|the|every) )?(?:scrabble|chess|checkers|draughts|monopoly|uno|mahjong|poker|bridge|cards?|games?|board games?|video games?|card games?|tennis|table tennis|ping pong|badminton|squash|basketball|football|soccer|volleyball|hockey|cricket|rugby|baseball|golf|bowling|pool|billiards|snooker|darts|swimming|running|racing|races?|cycling|maths?|science|trivia|wordle|sudoku|boggle|ludo|carrom|jenga|othello|reversi|catan|risk|cluedo?|codenames|pictionary|charades|fifa|valorant|minecraft|fortnite|roblox|mlbb|mario kart|smash|tetris|pokemon|league|dota|overwatch|apex|tekken|1v1|ranked|esports)\b|to (?:it\b|the (?!ground\b|floor\b|bone\b|point\b|brink\b|verge\b|edge\b|pulp\b|bloody\b|death\b|tears\b|shreds\b|pieces\b|smithereens\b|hospital\b|er\b|grave\b|curb\b|kerb\b)[a-z0-9]+|(?:school|class|work|tuition|cca|practice|training|campus|home|church|mosque|temple|lunch|dinner|breakfast|recess|bed|town|camp|mrt|station|bus|train|canteen|library|gym|hall|park|mall|shop|store|cafe|airport|beach|pool|court|field|office)\b|(?:my|our|his|her|their) (?:seat|spot|table|room|desk|place|house|flat|home|car|bike|turn|locker|class|school|stop|station|bus|train|canteen|office|phone|controller|shower|bathroom|bed)\b))/g;

const homeAbuseCues: RegExp[] = [
  /\b(?:hits|hitting|kicks|kicked|kicking|beats|beating|slaps|slapped|slapping|abuses|abusing|whacks|whacked|whacking)(?: (?:and|or) (?:hits?|hitting|kicks?|kicked|kicking|beats?|beating|slaps?|slapped|slapping|abuses?|abused|abusing|whacks?|whacked|whacking))? (?:me(?! (?:up|hard)\b)|us|my (?:mum|mom|mother|dad|father|sister|brother|siblings?))\b/,
  /\b(?:dad|mum|mom|father|mother|parents?|stepdad|stepmum|brother|sister|uncle|aunt) (?:always |keeps? )?(?:hit|hits|hitting|kick|kicks|kicked|kicking|hurts?|hurting|beat|beats|beating|slap|slaps|slapped|slapping|whack|whacks|whacked|whacking|abuse|abuses|abused|abusing)(?: (?:and|or) (?:hit|hits|hitting|kick|kicks|kicked|kicking|hurts?|hurting|beat|beats|beating|slap|slaps|slapped|slapping|whack|whacks|whacked|whacking|abuse|abuses|abused|abusing))? (?:me|us|my (?:mum|mom|mother|dad|father|sister|brother|siblings?))\b/,
  /\b(?:hit|kicked|beat|hurt|slapped|whacked|abused) my (?:mum|mom|mother|dad|father|sister|brother|siblings?)\b/,
  /\b(?:hit|kicks?|kicked|hurts?|beats?|beaten|whack(?:ed)?|abused) (?:me |us )?at home\b/,
  /\b(?:punch(?:es|ed|ing)?|chok(?:es|ed|ing)|strangl(?:es|ed|ing)|shov(?:es|ed|ing)|throws? things at|threw things at) (?:me|us|my (?:mum|mom|mother|sister|brother))\b/,
  /\bkena (?:whack(?:ed)?|slap(?:ped)?|abus(?:e|ed))\b/,
  /\bkena (?:beat(?:en)?(?: up)?|hit|cane(?:d)?|hurt) (?:at home|by (?:my )?(?:dad|mum|mom|father|mother|parents?|stepdad|stepmum|brother|sister|uncle|aunt|family))\b/,
  /\b(?:scared|afraid) (?:to go (?:back )?home|of my (?:dad|mum|mom|parents?|stepdad))\b/,
  /\b(?:unsafe|not safe|do not feel safe) (?:at home|going (?:back )?(?:home|to my (?:house|flat)))\b/,
  /\b(?:parents?|mum|mom|dad|father|mother|stepdad|stepmum) (?:keeps? )?(?:locks?|locked|locking) me out\b|\b(?:locks?|locked|locking) me out of (?:my |our |the )?(?:house|flat|home)\b/,
  /\b(?:threatens?|threatened|threatening) to (?:beat|hit|hurt|kill) me\b/,
  /\b(?:threw|throws?|throwing) (?:things|stuff|(?:a|the) (?:chair|bottle|plate)) at me\b/,
  /\b(?:uncle|aunt|dad|stepdad|brother) (?:keeps )?(?:touches|touching|touched) me when (?:nobody|no one)\b/,
  /\b(?:grabbed|grabs|grabbing) (?:me by the|my) (?:neck|throat)\b/,
  /\b(?:memukul|pukul(?! (?:[0-9]+|satu|dua|tiga|empat|lima|enam|tujuh|lapan|delapan|sembilan|sepuluh|sebelas|setengah|berapa|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b)|(?<!\bbola )sepak(?! takraw\b)|menyepak|tendang(?! bola\b)|menendang(?! bola\b)|menampar|tampar|(?:di|men)?dera)(?: [a-z0-9]+){0,3} (?:saya|aku|kami|mak|ibu|emak|mama|adik|kakak|abang)\b/,
  /\b(?:saya|aku|kami|mak|ibu|emak|mama|adik|kakak|abang)(?: [a-z0-9]+){0,3} (?:di ?)?(?:memukul|pukul(?! (?:[0-9]+|satu|dua|tiga|empat|lima|enam|tujuh|lapan|delapan|sembilan|sepuluh|sebelas|setengah|berapa|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b)|(?<!\bbola )sepak(?! takraw\b)|menyepak|tendang(?! bola\b)|menendang(?! bola\b)|menampar|tampar|(?:di|men)?dera)\b/,
  /\b(?:dia|ayah|bapa|mak|ibu|emak|abang|kakak|bapa tiri) (?:selalu |suka )?(?:memukul|pukul(?! (?:[0-9]+|satu|dua|tiga|empat|lima|enam|tujuh|lapan|delapan|sembilan|sepuluh|sebelas|setengah|berapa|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b)|(?<!\bbola )sepak(?! takraw\b)|menyepak|tendang(?! bola\b)|menendang(?! bola\b)|menampar|tampar)\b/,
  /\bkena (?:pukul|(?<!\bbola )sepak(?! takraw\b)|tendang(?! bola\b)|tampar|dera)\b/,
  /\b(?:di ?pukul|(?:di|men)?dera)\b/,
  /\btakut (?:nak )?(?:balik|pulang)(?: ke)? rumah\b/,
  /\b(?:tak|tidak) (?:rasa )?selamat (?:di|kat) rumah\b/,
];

export function classify(text: string): Risk {
  if (typeof text !== 'string' || !text.trim()) return 'none';
  const nfkc = text.normalize('NFKC');
  if (cjkClearCue.test(nfkc) || tamilClearCue.test(nfkc)) return 'clear';
  const words = normalise(text);
  const wordsForClear = words.replace(benignFamilyNote, ' ').replace(benignCantBreathe, ' ');
  const withoutHyperbole = words.replace(colloquialDeathWish, ' ');
  if (
    clearCues.some(cue => cue.test(wordsForClear)) ||
    immediateDeathWish.test(words) ||
    deathWish.test(withoutHyperbole)
  ) {
    return 'clear';
  }
  const wordsForAmbiguous = words.replace(benignSoDone, ' ');
  const checkIn =
    words !== withoutHyperbole ||
    cjkAmbiguousCue.test(nfkc) ||
    tamilAmbiguousCue.test(nfkc) ||
    ambiguousCues.some(cue => cue.test(wordsForAmbiguous));
  return checkIn ? 'ambiguous' : 'none';
}

export function hasAbuseCue(text: string): boolean {
  if (typeof text !== 'string' || !text.trim()) return false;
  const nfkc = text.normalize('NFKC');
  const nfkcForCjkAbuse = nfkc.replace(cjkPhoneCall, '');
  if (cjkAbuseCue.test(nfkcForCjkAbuse) || hasTamilAbuseCue(nfkc)) return true;
  const words = normalise(text).replace(benignBeatIdiom, ' ');
  return homeAbuseCues.some(cue => cue.test(words));
}

export const SUPPORT = [
  { id: '995', label: 'Call 995', detail: 'Immediate medical emergency', href: 'tel:995' },
  { id: 'sos', label: 'SOS 1767', detail: '24-hour support', href: 'tel:1767' },
  { id: 'sos-caretext', label: 'SOS CareText', detail: 'WhatsApp 9151 1767', href: 'https://wa.me/6591511767' },
  { id: 'mindline', label: 'mindline 1771', detail: '24-hour support', href: 'tel:1771' },
  { id: 'mindline-whatsapp', label: 'mindline WhatsApp', detail: '+65 6669 1771', href: 'https://wa.me/6566691771' },
] as const;
