import type { StepId } from './llm';

export type ChipId = 'zero' | 'screen' | 'kopi' | 'door';

export interface RungItem {
  id: StepId;
  num: number;
  label: string;
  testId: string;
}

export const RUNGS: RungItem[] = [
  { id: 'friend', num: 1, label: 'Ask a friend for a proper talk', testId: 'rung-friend' },
  { id: 'teacher', num: 2, label: 'Tell my tutor / form teacher', testId: 'rung-teacher' },
  { id: 'counsellor', num: 3, label: 'School counsellor', testId: 'rung-counsellor' },
  { id: 'mindline', num: 4, label: 'mindline 1771 (WhatsApp)', testId: 'rung-mindline' },
  { id: 'chat', num: 5, label: 'CHAT', testId: 'rung-chat' },
  { id: 'parent', num: 6, label: 'Tell a parent', testId: 'rung-parent' },
];

export interface ChipItem {
  id: ChipId;
  label: string;
  phrase: string;
  testId: string;
}

export const CHIPS: ChipItem[] = [
  { id: 'zero', label: 'Zero questions', phrase: 'Zero questions.', testId: 'chip-zero' },
  { id: 'screen', label: "Don't read my screen", phrase: "Don't read my screen.", testId: 'chip-screen' },
  { id: 'kopi', label: 'Kopi after', phrase: 'Kopi after.', testId: 'chip-kopi' },
  { id: 'door', label: 'Just walk me to the door', phrase: 'Just walk me to the door.', testId: 'chip-door' },
];

export const DEMO_DEFAULT_STEP: StepId = 'teacher';
export const DEMO_DEFAULT_CHIPS: ChipId[] = ['zero', 'door'];
export const DEMO_DEFAULT_AWKWARD = 8;

const PHRASE_ORDER: ChipId[] = ['zero', 'screen', 'door', 'kopi'];

export function buildPassMessage(selected: ChipId[]): string {
  const ordered = PHRASE_ORDER.filter((id) => selected.includes(id));
  const phrases = ordered
    .map((id) => CHIPS.find((c) => c.id === id)?.phrase)
    .filter((p): p is string => Boolean(p));
  if (phrases.length === 0) {
    return 'Can you come with me somewhere?';
  }
  return `Can you come with me somewhere? ${phrases.join(' ')}`;
}

export function getFriendCardUrl(): string {
  if (typeof window === 'undefined') return '#/friend';
  return `${window.location.origin}${window.location.pathname}#/friend`;
}

export function buildWhatsAppShareUrl(message: string, includeLink: boolean): string {
  const text = includeLink ? `${message}\n${getFriendCardUrl()}` : message;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function buildTelegramShareUrl(message: string, includeLink: boolean): string {
  if (includeLink) {
    return `https://t.me/share/url?url=${encodeURIComponent(getFriendCardUrl())}&text=${encodeURIComponent(message)}`;
  }
  return `https://t.me/share/url?text=${encodeURIComponent(message)}`;
}

export const FRIEND_MOVES: string[] = [
  'Sit beside or walk to the door.',
  "Don't peek or quiz.",
  'Mark the win, then kopi.',
];

export const FRIEND_REPLIES = {
  yes: 'I can come. Meet where?',
  no: "Can't today, sorry. Rain check?",
} as const;

export interface DoorwayConfig {
  label: string;
  firstLine: string;
  rehearsePlaceholder: string;
  // TODO: replace placeholder counselling booking URL with real campus URL
  actionUrl?: string;
  actionLabel?: string;
  showCopy?: boolean;
}

export const DOORWAY_CONFIG: Record<StepId, DoorwayConfig> = {
  friend: {
    label: 'Your first line',
    firstLine: 'Got 15 mins? Need a proper talk.',
    rehearsePlaceholder: "Hey, haven't been okay lately. Can we talk?",
  },
  teacher: {
    label: 'Your first line',
    firstLine: 'Cher, got a minute?',
    rehearsePlaceholder: "Cher, I've been struggling lately. Got a minute?",
  },
  counsellor: {
    label: 'School counsellor',
    firstLine: 'Hi, can I book a slot this week?',
    rehearsePlaceholder: "Hi, I haven't been sleeping well. Can I book a slot?",
    // TODO: replace with campus counselling booking page URL
    actionUrl: 'https://example.edu.sg/counselling',
    actionLabel: 'Open booking page',
    showCopy: true,
  },
  mindline: {
    label: 'mindline 1771',
    firstLine: "Hi, haven't been okay lately. Can we chat?",
    rehearsePlaceholder: "Hi, I'm overwhelmed with school and need to talk.",
    actionUrl: 'https://wa.me/6566691771',
    actionLabel: 'Open WhatsApp',
    showCopy: true,
  },
  chat: {
    label: 'CHAT youth check-in',
    firstLine: "Hi, I'd like to book a free youth check-in.",
    rehearsePlaceholder: "Hi, I'd like a free check-in to talk things through.",
    actionUrl: 'https://www.chat.mentalhealth.sg/',
    actionLabel: 'Open CHAT',
    showCopy: true,
  },
  parent: {
    label: 'Tell a parent',
    firstLine: 'I want to talk to the school counsellor so I can cope better.',
    rehearsePlaceholder: 'I want to see the school counsellor to stay steady.',
  },
};

export interface SafetyContact {
  id: string;
  name: string;
  meta: string;
  href: string;
  external?: boolean;
  urgent?: boolean;
  secondaryHref?: string;
  secondaryLabel?: string;
}

export const SAFETY_CONTACTS: SafetyContact[] = [
  {
    id: '995',
    name: '995',
    meta: 'Emergency · call first',
    href: 'tel:995',
    urgent: true,
  },
  {
    id: 'sos-1767',
    name: 'SOS 1767',
    meta: '24h call',
    href: 'tel:1767',
  },
  {
    id: 'sos-caretext',
    name: 'SOS CareText',
    meta: 'WhatsApp 9151 1767',
    href: 'https://wa.me/6591511767',
    external: true,
  },
  {
    id: 'mindline-1771',
    name: 'mindline 1771',
    meta: '24/7 call or WhatsApp',
    href: 'tel:1771',
    secondaryHref: 'https://wa.me/6566691771',
    secondaryLabel: 'WhatsApp',
  },
];
