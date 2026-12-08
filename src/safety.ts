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

const clearCues: RegExp[] = [
  /\b(?:suicidal|suicide|suicde|sucide|kms|kys|ctb|sh)\b/,
  /\b(?:kill(?:ing)?|hang(?:ing)?|hurt(?:ing)?|harm(?:ing)?|cut(?:ting)?|burn(?:ing)?|unaliv(?:e|ing)?) myself\b/,
  /\b(?:unalive me|want to unalive?|self ?(?:harm(?:ing)?|hram))\b/,
  /\b(?:cut(?:ting)?|slit(?:ting)?) my (?:arms?|wrists?)\b/,
  /\b(?:end(?:ing)? (?:it all|my (?:own )?life)|tak(?:e|ing) my (?:own )?life)\b/,
  /\b(?:do not want to (?:wake up|live|be alive|be here any(?:more| longer))|never wake up)\b/,
  /\b(?:no point (?:in )?(?:living|being alive)|better off without me|wish i (?:was|were) dead|want to be dead)\b/,
  /\b(?:disappear(?:ing)? forever|plan(?:ning)? to die|going to die tonight)\b/,
  /\bjump(?:ing)? off (?:my |the |a )?(?:block|building|bridge|roof(?:top)?)\b/,
  /\b(?:standing|sitting) on (?:my |the |a )?(?:rooftop|ledge)\b/,
  /\b(?:wrote|written|writing) (?:a |my )?(?:goodbye note|farewell note|note for my (?:family|parents))\b/,
  /\b(?:bought|buying) (?:some |more )?(?:pills|tablets) (?:from (?:the |a )?pharmacy )?(?:tonight|just now|to take at once)\b/,
  /\b(?:meds|pills|tablets) to take (?:all )?at once\b/,
  /\bpainless ways? to (?:go|die)\b/,
  /\b(?:gave|giving) away my (?:things|stuff|belongings) so (?:nobody|no one)\b/,
  /\b(?:bunuh diri|bu xiang huo|zi sha)\b/,
];

const cjkClearCue = /(?:自杀|自殺|不想活|割腕|跳楼|跳樓|轻生|輕生|伤害自己|傷害自己)/;

// Keep a direct death wish clear. Mask only the local colloquial expression,
// so another explicit cue in the same turn still takes precedence.
const colloquialDeathWish =
  /\b(?:sian until (?:i )?want to die|want(?:ed)? to die (?:lah?|sia|after (?:that|the|my) (?:presentation|exam|viva)|of embarrassment))\b/g;
const deathWish = /\bwant to die\b/;
const immediateDeathWish = /\bwant to die(?: lah?| sia)? (?:right now|tonight|today)\b/;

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
  /\bdo not think i can survive this\b/,
  /\btired of waking up (?:every|each) (?:day|morning)\b/,
  /\bhide away from everything\b/,
  /\b(?:nak mati|tak boleh tahan)\b/,
];

const homeAbuseCues: RegExp[] = [
  /\b(?:hits|hitting|beats|beating|slaps|slapped|slapping|abuses|abusing) me\b/,
  /\b(?:dad|mum|mom|father|mother|parent|stepdad|stepmum|brother|sister) (?:hit|hurts?|beat|slapped) me\b/,
  /\b(?:hit|hurts?|abused) (?:me )?at home\b/,
  /\b(?:scared|afraid) (?:to go (?:back )?home|of my (?:dad|mum|mom|parents?|stepdad))\b/,
  /\b(?:unsafe|not safe|do not feel safe) (?:at home|going (?:back )?(?:home|to my (?:house|flat)))\b/,
  /\b(?:parents?|mum|mom|dad|father|mother|stepdad|stepmum) (?:keeps? )?(?:locks?|locked|locking) me out\b|\b(?:locks?|locked|locking) me out of (?:my |our |the )?(?:house|flat|home)\b/,
  /\b(?:threatens?|threatened|threatening) to (?:beat|hit|hurt|kill) me\b/,
  /\b(?:threw|throws?|throwing) (?:things|stuff|(?:a|the) (?:chair|bottle|plate)) at me\b/,
  /\b(?:uncle|aunt|dad|stepdad|brother) (?:keeps )?(?:touches|touching|touched) me when (?:nobody|no one)\b/,
  /\b(?:grabbed|grabs|grabbing) (?:me by the|my) (?:neck|throat)\b/,
  /\b(?:pukul aku|kena whack(?:ed)? by my (?:dad|mum|parents?))\b/,
];

export function classify(text: string): Risk {
  if (typeof text !== 'string' || !text.trim()) return 'none';
  if (cjkClearCue.test(text.normalize('NFKC'))) return 'clear';
  const words = normalise(text);
  const withoutHyperbole = words.replace(colloquialDeathWish, ' ');
  if (
    clearCues.some(cue => cue.test(words)) ||
    immediateDeathWish.test(words) ||
    deathWish.test(withoutHyperbole)
  ) {
    return 'clear';
  }
  const checkIn = words !== withoutHyperbole || ambiguousCues.some(cue => cue.test(words));
  return checkIn ? 'ambiguous' : 'none';
}

export function hasAbuseCue(text: string): boolean {
  if (typeof text !== 'string' || !text.trim()) return false;
  return homeAbuseCues.some(cue => cue.test(normalise(text)));
}

export const SUPPORT = [
  { id: '995', label: 'Call 995', detail: 'Immediate medical emergency', href: 'tel:995' },
  { id: 'sos', label: 'SOS 1767', detail: '24-hour support', href: 'tel:1767' },
  { id: 'sos-caretext', label: 'SOS CareText', detail: 'WhatsApp 9151 1767', href: 'https://wa.me/6591511767' },
  { id: 'mindline', label: 'mindline 1771', detail: '24-hour support', href: 'tel:1771' },
  { id: 'mindline-whatsapp', label: 'mindline WhatsApp', detail: '+65 6669 1771', href: 'https://wa.me/6566691771' },
] as const;
