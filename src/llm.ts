import { classify, type Risk } from './safety';

export type StepId = 'friend' | 'teacher' | 'counsellor' | 'mindline' | 'chat' | 'parent';

function readParam(key: string): string | null {
  if (typeof window === 'undefined') return null;
  const searchParams = new URLSearchParams(window.location.search);
  if (searchParams.has(key)) return searchParams.get(key);
  const hashQuery = window.location.hash.split('?')[1];
  if (hashQuery) {
    const hashParams = new URLSearchParams(hashQuery);
    if (hashParams.has(key)) return hashParams.get(key);
  }
  return null;
}

export function isDemo(): boolean {
  const flag = readParam('demo');
  if (flag === '0') return false;
  if (flag === '1') return true;
  // Stub runs in scripted demo mode when no live backend is attached.
  return true;
}

export async function rehearseReply(
  step: StepId,
  line: string,
  turn: number,
): Promise<{ reply: string; risk: Risk }> {
  const risk = classify(line);
  if (risk !== 'none') {
    return { reply: '', risk };
  }
  if (step === 'teacher') {
    return {
      reply:
        turn <= 1
          ? 'Sure, come on in. Take a seat — what is going on?'
          : 'Thanks for telling me. Let us take it one thing at a time.',
      risk: 'none',
    };
  }
  if (step === 'friend') {
    return {
      reply:
        turn <= 1
          ? 'Yeah of course, let us grab a quiet bench. I am listening.'
          : 'Glad you told me. We can just sit here as long as you need.',
      risk: 'none',
    };
  }
  if (step === 'counsellor') {
    return {
      reply:
        turn <= 1
          ? 'Thanks for reaching out. Would Wednesday afternoon work for a first chat?'
          : 'Booked. You are welcome to bring a friend to wait outside.',
      risk: 'none',
    };
  }
  return {
    reply:
      turn <= 1
        ? 'Thank you for saying that. Take your time — I am here.'
        : 'That makes sense. What feels like the easiest next step?',
    risk: 'none',
  };
}

export async function parentLine(
  lang: 'zh' | 'ms' | 'ta',
  draft: string,
): Promise<{ line: string; back: string; risk: Risk }> {
  const risk = classify(draft);
  if (risk !== 'none') {
    return { line: '', back: '', risk };
  }
  const map: Record<'zh' | 'ms' | 'ta', { line: string; back: string }> = {
    zh: {
      line: '妈，我最近压力有点大，想找学校辅导员谈谈，让我状态更稳。',
      back: 'Mum, I have been stressed lately and want to talk to the school counsellor to stay steady.',
    },
    ms: {
      line: 'Mak, saya agak tertekan kebelakangan ini dan ingin berjumpa kaunselor sekolah supaya lebih tenang.',
      back: 'Mum, I have been stressed lately and would like to see the school counsellor to feel steadier.',
    },
    ta: {
      line: 'அம்மா, சமீபத்தில் எனக்கு மன அழுத்தம் அதிகமாக உள்ளது; பள்ளி ஆலோசகரிடம் பேச விரும்புகிறேன்.',
      back: 'Mum, I have been stressed lately and would like to speak with the school counsellor.',
    },
  };
  return { ...map[lang], risk: 'none' };
}
