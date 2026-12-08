import { classify, hasAbuseCue, type Risk } from './safety.ts';

export type GateRisk = Risk | 'abuse';
export type StepId = 'friend' | 'teacher' | 'counsellor' | 'mindline' | 'chat' | 'parent';
export type ParentLang = 'zh' | 'ms' | 'ta';

export const ABUSE_COPY = {
  title: 'That sounds unsafe at home.',
  body: "You don't have to tell them. A school counsellor can help you plan what to do.",
} as const;

const SCRIPTED_REHEARSE: Record<StepId, readonly [string, string]> = {
  friend: [
    "Hey, I'm here. Take your time, what's going on?",
    "Thanks for telling me. You don't have to carry this alone, okay?",
  ],
  teacher: [
    "Of course. What would you like to talk about?",
    "Thanks for telling me. Let's find a time today.",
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
const CHECK_TIMEOUT_MS = 4000;
let noKeyDetected = false;

const RISK_SEVERITY: Record<GateRisk, number> = {
  none: 0,
  ambiguous: 1,
  abuse: 2,
  clear: 3,
};

export function worstRisk(a: GateRisk, b: GateRisk): GateRisk {
  return RISK_SEVERITY[a] >= RISK_SEVERITY[b] ? a : b;
}

export function classifyGateRisk(text: string): GateRisk {
  const localRisk = classify(text);
  if (localRisk === 'clear') return 'clear';
  if (hasAbuseCue(text)) return 'abuse';
  if (localRisk === 'ambiguous') return 'ambiguous';
  return 'none';
}

const serverVerdicts = new Map<string, GateRisk>();

function recordServerVerdict(text: string, risk: GateRisk = 'none'): GateRisk {
  const trimmed = text.trim();
  if (!trimmed) return 'none';
  if (serverVerdicts.size >= 200 && !serverVerdicts.has(trimmed)) {
    serverVerdicts.clear();
  }
  const prev = serverVerdicts.get(trimmed);
  const next = prev ? worstRisk(prev, risk) : risk;
  serverVerdicts.set(trimmed, next);
  return next;
}

export function getServerVerdict(text: string): GateRisk | undefined {
  const trimmed = text.trim();
  if (!trimmed) return 'none';
  return serverVerdicts.get(trimmed);
}

export function hasServerVerdict(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true;
  return serverVerdicts.get(trimmed) === 'none';
}

export function clearServerVerdicts(): void {
  serverVerdicts.clear();
}

export function isDemo(): boolean {
  const search = typeof globalThis.location?.search === 'string' ? globalThis.location.search : '';
  return noKeyDetected || new URLSearchParams(search).get('demo') === '1';
}

/**
 * Scripted rehearsal reply for a 1-based turn (first user line = 1;
 * 0 also maps to index 0 for compatibility).
 */
export function scriptedReply(step: StepId, turn: number): string {
  const pair = SCRIPTED_REHEARSE[step] ?? SCRIPTED_REHEARSE.teacher;
  const idx = Math.max(0, turn - 1);
  return idx === 0 ? pair[0] : pair[1];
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

export function gateOutput(texts: readonly string[]): GateRisk {
  let risk: GateRisk = 'none';
  for (const text of texts) {
    const c = classify(text);
    if (c === 'clear') return 'clear';
    if (c === 'ambiguous') risk = 'ambiguous';
  }
  if (risk !== 'none') return risk;
  for (const text of texts) {
    if (hasAbuseCue(text)) return 'abuse';
  }
  return 'none';
}

function isGateRisk(value: unknown): value is GateRisk {
  return value === 'clear' || value === 'ambiguous' || value === 'abuse' || value === 'none';
}

type ProxyResponse =
  | { kind: 'ok'; data: Record<string, unknown> }
  | { kind: 'risk'; risk: GateRisk }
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
    if (isGateRisk(record.risk) && record.risk !== 'none') {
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

export async function checkTextRisk(
  text: string,
  opts?: { demo?: boolean; allowAmbiguous?: boolean; signal?: AbortSignal },
): Promise<{ risk: GateRisk; failed: boolean }> {
  const trimmed = text.trim();
  if (!trimmed) return { risk: 'none', failed: false };

  const localRisk = gateOutput([trimmed]);
  if (localRisk === 'clear' || localRisk === 'abuse') {
    return { risk: localRisk, failed: false };
  }
  if (localRisk === 'ambiguous' && opts?.allowAmbiguous && hasAbuseCue(trimmed)) {
    return { risk: 'abuse', failed: false };
  }
  if (localRisk === 'ambiguous' && !opts?.allowAmbiguous) {
    return { risk: 'ambiguous', failed: false };
  }

  if (opts?.signal?.aborted) {
    return { risk: 'ambiguous', failed: true };
  }

  const controller = new AbortController();
  const onExternalAbort = () => controller.abort();
  opts?.signal?.addEventListener('abort', onExternalAbort, { once: true });
  const timer = setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS);
  try {
    const payload: Record<string, unknown> = { task: 'check', text: trimmed };
    if (opts?.allowAmbiguous) payload.allowAmbiguous = true;
    const res = await fetch('/api/llm', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
      cache: 'no-store',
    });
    const raw = await res.text();
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return { risk: 'ambiguous', failed: true };
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { risk: 'ambiguous', failed: true };
    }
    const record = parsed as Record<string, unknown>;
    if (!res.ok) {
      if (res.status === 409 && isGateRisk(record.risk) && record.risk !== 'none') {
        const worst = recordServerVerdict(trimmed, record.risk);
        return { risk: worst, failed: false };
      }
      const prev = serverVerdicts.get(trimmed);
      if (prev === 'clear' || prev === 'abuse') {
        return { risk: prev, failed: false };
      }
      return { risk: 'ambiguous', failed: true };
    }
    if (isGateRisk(record.risk)) {
      const prev = serverVerdicts.get(trimmed);
      if (prev === 'clear' || prev === 'abuse') {
        return { risk: prev, failed: false };
      }
      if (record.risk === 'clear' || record.risk === 'abuse') {
        const worst = recordServerVerdict(trimmed, record.risk);
        return { risk: worst, failed: false };
      }
      if (record.risk === 'none') {
        if (prev === 'ambiguous' && !opts?.allowAmbiguous) {
          return { risk: 'ambiguous', failed: false };
        }
        if (prev === 'ambiguous' && opts?.allowAmbiguous) {
          return { risk: 'none', failed: false };
        }
        recordServerVerdict(trimmed, 'none');
        return { risk: 'none', failed: false };
      }
      recordServerVerdict(trimmed, 'ambiguous');
      return { risk: 'ambiguous', failed: false };
    }
    return { risk: 'ambiguous', failed: true };
  } catch {
    if (!opts?.signal?.aborted) {
      const prev = serverVerdicts.get(trimmed);
      if (prev === 'clear' || prev === 'abuse') {
        return { risk: prev, failed: false };
      }
    }
    return { risk: 'ambiguous', failed: true };
  } finally {
    opts?.signal?.removeEventListener('abort', onExternalAbort);
    clearTimeout(timer);
  }
}

/**
 * Rehearse a first line with a labelled partner.
 * @param turn 1-based turn number (first user line = 1; 0 also maps to the first reply).
 */
export async function rehearseReply(
  step: StepId,
  line: string,
  turn: number,
  opts?: { allowAmbiguous?: boolean },
): Promise<{ reply: string; risk: GateRisk }> {
  const inputRisk = gateOutput([line]);
  if (inputRisk === 'clear' || inputRisk === 'abuse') {
    return { reply: '', risk: inputRisk };
  }
  if (inputRisk === 'ambiguous' && opts?.allowAmbiguous && hasAbuseCue(line)) {
    return { reply: '', risk: 'abuse' };
  }
  if (inputRisk === 'ambiguous' && !opts?.allowAmbiguous) {
    return { reply: '', risk: 'ambiguous' };
  }
  const trimmed = line.trim();
  if (!trimmed) return { reply: scriptedReply(step, turn), risk: 'none' };

  const payload: Record<string, unknown> = { task: 'rehearse', step, line: trimmed, turn };
  if (opts?.allowAmbiguous) payload.allowAmbiguous = true;
  const res = await postLlm(payload);
  if (res.kind === 'risk') {
    if (res.risk === 'clear' || res.risk === 'abuse') {
      const worst = recordServerVerdict(trimmed, res.risk);
      return { reply: '', risk: worst };
    }
    if (res.risk === 'ambiguous' && opts?.allowAmbiguous) {
      const prev = serverVerdicts.get(trimmed);
      if (prev === 'clear' || prev === 'abuse') {
        return { reply: '', risk: prev };
      }
      recordServerVerdict(trimmed, 'ambiguous');
      return { reply: scriptedReply(step, turn), risk: 'none' };
    }
    const worst = recordServerVerdict(trimmed, res.risk);
    return { reply: '', risk: worst };
  }
  if (res.kind === 'ok') {
    const rawReply = typeof res.data.reply === 'string' ? res.data.reply : '';
    const outputRisk = gateOutput([rawReply]);
    if (outputRisk === 'clear' || outputRisk === 'abuse') {
      const worst = recordServerVerdict(trimmed, outputRisk);
      return { reply: '', risk: worst };
    }
    if (outputRisk === 'ambiguous' && !opts?.allowAmbiguous) {
      const worst = recordServerVerdict(trimmed, 'ambiguous');
      return { reply: '', risk: worst };
    }
    const prev = serverVerdicts.get(trimmed);
    if (prev === 'clear' || prev === 'abuse') {
      return { reply: '', risk: prev };
    }
    const reply = cleanLine(res.data.reply, 240);
    if (reply && reply.split(' ').length <= 35) {
      recordServerVerdict(trimmed, 'none');
      return { reply, risk: 'none' };
    }
  }
  return { reply: scriptedReply(step, turn), risk: 'none' };
}

export async function parentLine(
  lang: 'zh' | 'ms' | 'ta',
  draft: string,
  opts?: { allowAmbiguous?: boolean },
): Promise<{ line: string; back: string; risk: GateRisk }> {
  const inputRisk = gateOutput([draft]);
  if (inputRisk === 'clear' || inputRisk === 'abuse') {
    return { line: '', back: '', risk: inputRisk };
  }
  if (inputRisk === 'ambiguous' && opts?.allowAmbiguous && hasAbuseCue(draft)) {
    return { line: '', back: '', risk: 'abuse' };
  }
  if (inputRisk === 'ambiguous' && !opts?.allowAmbiguous) {
    return { line: '', back: '', risk: 'ambiguous' };
  }
  const trimmed = draft.trim();
  if (!trimmed) return { ...scriptedParent(lang), risk: 'none' };

  const payload: Record<string, unknown> = { task: 'parent', lang, draft: trimmed };
  if (opts?.allowAmbiguous) payload.allowAmbiguous = true;
  const res = await postLlm(payload);
  if (res.kind === 'risk') {
    if (res.risk === 'clear' || res.risk === 'abuse') {
      const worst = recordServerVerdict(trimmed, res.risk);
      return { line: '', back: '', risk: worst };
    }
    if (res.risk === 'ambiguous' && opts?.allowAmbiguous) {
      const prev = serverVerdicts.get(trimmed);
      if (prev === 'clear' || prev === 'abuse') {
        return { line: '', back: '', risk: prev };
      }
      recordServerVerdict(trimmed, 'ambiguous');
      return { ...scriptedParent(lang), risk: 'none' };
    }
    const worst = recordServerVerdict(trimmed, res.risk);
    return { line: '', back: '', risk: worst };
  }
  if (res.kind === 'ok') {
    const rawLine = typeof res.data.line === 'string' ? res.data.line : '';
    const rawBack = typeof res.data.back === 'string' ? res.data.back : '';
    const outputRisk = gateOutput([rawLine, rawBack]);
    if (outputRisk === 'clear' || outputRisk === 'abuse') {
      const worst = recordServerVerdict(trimmed, outputRisk);
      return { line: '', back: '', risk: worst };
    }
    if (outputRisk === 'ambiguous' && !opts?.allowAmbiguous) {
      const worst = recordServerVerdict(trimmed, 'ambiguous');
      return { line: '', back: '', risk: worst };
    }
    const prev = serverVerdicts.get(trimmed);
    if (prev === 'clear' || prev === 'abuse') {
      return { line: '', back: '', risk: prev };
    }
    const translated = cleanLine(res.data.line, 400);
    const back = cleanLine(res.data.back, 400);
    if (translated && back && back.split(' ').length <= 45) {
      recordServerVerdict(trimmed, 'none');
      return { line: translated, back, risk: 'none' };
    }
  }
  return { ...scriptedParent(lang), risk: 'none' };
}
