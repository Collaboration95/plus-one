import { classify, type Risk } from './safety';

export type StepId = 'friend' | 'teacher' | 'counsellor' | 'mindline' | 'chat' | 'parent';
export type ParentLang = 'zh' | 'ms' | 'ta';

const SCRIPTED_REHEARSE: Record<StepId, readonly [string, string]> = {
  friend: [
    "Hey, I'm here. Take your time, what's going on?",
    "Thanks for telling me. You don't have to carry this alone, okay?",
  ],
  teacher: [
    "Sure, come in. What's up?",
    "Thanks for telling me. Let's find a time to talk properly.",
  ],
  counsellor: [
    "Hi, thanks for reaching out. What's been on your mind lately?",
    "I'm glad you shared that. Would you like to book a quiet slot to talk more?",
  ],
  mindline: [
    "Hi, you've reached mindline 1771. You can share at your own pace.",
    'Thanks for opening up. We can talk through what feels hardest right now.',
  ],
  chat: [
    'Hi, welcome to CHAT. What made you decide to reach out today?',
    'Thanks for sharing that. We can walk through your options together, step by step.',
  ],
  parent: [
    "Okay, let's sit down. Is everything alright?",
    "Thanks for telling me. Let's talk tonight and see how we can help.",
  ],
};

// Scripted demo translations for: "Ma, can we talk tonight? I've been finding school hard."
const SCRIPTED_PARENT: Record<ParentLang, { line: string; back: string }> = {
  zh: {
    line: '妈，我们今晚可以聊一下吗？我最近觉得上学有点吃力。',
    back: "Ma, can we talk a bit tonight? Lately I've been finding school quite hard.",
  },
  ms: {
    line: 'Mak, boleh kita berbual malam ini? Saya rasa sekolah agak susah kebelakangan ini.',
    back: "Mum, can we talk tonight? I've been finding school quite hard lately.",
  },
  ta: {
    line: 'அம்மா, இன்று இரவு நாம் பேசலாமா? சமீபத்தில் பள்ளி எனக்குக் கடினமாக இருக்கிறது.',
    back: 'Amma, can we talk tonight? Lately school has been hard for me.',
  },
};

const TIMEOUT_MS = 6000;
let noKeyDetected = false;

export function isDemo(): boolean {
  const search = typeof globalThis.location?.search === 'string' ? globalThis.location.search : '';
  return noKeyDetected || new URLSearchParams(search).get('demo') === '1';
}

function scriptedReply(step: StepId, turn: number): string {
  const pair = SCRIPTED_REHEARSE[step] ?? SCRIPTED_REHEARSE.teacher;
  return turn <= 0 ? pair[0] : pair[1];
}

function scriptedParent(lang: ParentLang): { line: string; back: string } {
  return SCRIPTED_PARENT[lang] ?? SCRIPTED_PARENT.zh;
}

function cleanLine(value: unknown, maxChars: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const cleaned = value.replace(/\s+/g, ' ').trim();
  if (!cleaned || cleaned.length > maxChars) return undefined;
  return cleaned;
}

function isRiskValue(value: unknown): value is Risk {
  return value === 'clear' || value === 'ambiguous' || value === 'none';
}

type ProxyResponse =
  | { kind: 'ok'; data: Record<string, unknown> }
  | { kind: 'risk'; risk: Risk }
  | { kind: 'fallback' };

async function postLlm(payload: Record<string, unknown>): Promise<ProxyResponse> {
  if (isDemo()) return { kind: 'fallback' };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch('/api/llm', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
      cache: 'no-store',
    });
    if (res.status === 503) {
      noKeyDetected = true;
      return { kind: 'fallback' };
    }
    const text = await res.text();
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      return { kind: 'fallback' };
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { kind: 'fallback' };
    }
    const record = parsed as Record<string, unknown>;
    if (isRiskValue(record.risk) && record.risk !== 'none') {
      return { kind: 'risk', risk: record.risk };
    }
    if (!res.ok) return { kind: 'fallback' };
    return { kind: 'ok', data: record };
  } catch {
    return { kind: 'fallback' };
  } finally {
    clearTimeout(timer);
  }
}

export async function rehearseReply(
  step: StepId,
  line: string,
  turn: number,
): Promise<{ reply: string; risk: Risk }> {
  const risk = classify(line);
  if (risk !== 'none') return { reply: '', risk };
  const trimmed = line.trim();
  if (!trimmed) return { reply: scriptedReply(step, turn), risk: 'none' };

  const res = await postLlm({ task: 'rehearse', step, line: trimmed, turn });
  if (res.kind === 'risk') return { reply: '', risk: res.risk };
  if (res.kind === 'ok') {
    const reply = cleanLine(res.data.reply, 240);
    if (reply && reply.split(' ').length <= 35 && classify(reply) === 'none') {
      return { reply, risk: 'none' };
    }
  }
  return { reply: scriptedReply(step, turn), risk: 'none' };
}

export async function parentLine(
  lang: 'zh' | 'ms' | 'ta',
  draft: string,
): Promise<{ line: string; back: string; risk: Risk }> {
  const risk = classify(draft);
  if (risk !== 'none') return { line: '', back: '', risk };
  const trimmed = draft.trim();
  if (!trimmed) return { ...scriptedParent(lang), risk: 'none' };

  const res = await postLlm({ task: 'parent', lang, draft: trimmed });
  if (res.kind === 'risk') return { line: '', back: '', risk: res.risk };
  if (res.kind === 'ok') {
    const translated = cleanLine(res.data.line, 300);
    const back = cleanLine(res.data.back, 300);
    if (
      translated &&
      back &&
      back.split(' ').length <= 45 &&
      classify(translated) === 'none' &&
      classify(back) === 'none'
    ) {
      return { line: translated, back, risk: 'none' };
    }
  }
  return { ...scriptedParent(lang), risk: 'none' };
}
