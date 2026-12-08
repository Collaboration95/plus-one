const RATINGS_KEY = 'plus-one-ratings-v1';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const CHANNEL_NAME = 'plus-one';

export type AppRoute = 'requester' | 'friend' | 'stage';

export type SyncEvent =
  | { type: 'pass-sent'; message?: string; runId?: string }
  | { type: 'friend-reply'; yes: boolean; runId?: string }
  | { type: 'walked-in'; runId?: string };

export interface StoredRatings {
  guessed: number | null;
  actual: number | null;
  expiresAt: number;
}

export function readQueryFlag(key: string): string | null {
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

export function isCleanMode(): boolean {
  return readQueryFlag('clean') === '1';
}

export function isStageMode(): boolean {
  return readQueryFlag('stage') === '1';
}

export function isExplicitSoundMode(): boolean {
  return readQueryFlag('sound') === '1';
}

export function parseHashRoute(): AppRoute {
  if (typeof window === 'undefined') return 'requester';
  const rawHash = window.location.hash.split('?')[0];
  if (rawHash === '#/stage' || rawHash === '#/stage/') {
    return 'stage';
  }
  if (rawHash === '#/friend' || rawHash === '#/friend/') {
    return 'friend';
  }
  return 'requester';
}

export function navigateHash(route: AppRoute): void {
  if (typeof window === 'undefined') return;
  const target = route === 'stage' ? '#/stage' : route === 'friend' ? '#/friend' : '#/';
  if (window.location.hash.split('?')[0] !== target) {
    window.location.hash = target;
  }
}

export function loadRatings(): StoredRatings | null {
  try {
    const raw = window.localStorage.getItem(RATINGS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredRatings;
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      typeof parsed.expiresAt !== 'number' ||
      Date.now() > parsed.expiresAt
    ) {
      window.localStorage.removeItem(RATINGS_KEY);
      return null;
    }
    if (typeof parsed.guessed !== 'number' && parsed.guessed !== null) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveRatings(guessed: number | null, actual: number | null): void {
  try {
    const payload: StoredRatings = {
      guessed,
      actual,
      expiresAt: Date.now() + SEVEN_DAYS_MS,
    };
    window.localStorage.setItem(RATINGS_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage errors (private mode, quota, etc.)
  }
}

const passSentByRun = new Set<string>();

function normalizeRunId(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function currentChannelRunId(): string | null {
  return normalizeRunId(readQueryFlag('run'));
}

export function broadcastEvent(event: SyncEvent): void {
  try {
    const runId = normalizeRunId(event.runId) ?? currentChannelRunId();
    if (event.type === 'pass-sent') {
      passSentByRun.add(runId ?? '');
    }
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(CHANNEL_NAME);
    const payload: SyncEvent = runId ? { ...event, runId } : { ...event };
    ch.postMessage(payload);
    ch.close();
  } catch {
    // Ignore when BroadcastChannel is unavailable
  }
}

export function subscribeEvents(handler: (event: SyncEvent) => void): () => void {
  try {
    if (typeof BroadcastChannel === 'undefined') return () => {};
    const ch = new BroadcastChannel(CHANNEL_NAME);
    const onMessage = (e: MessageEvent<SyncEvent>) => {
      const data = e.data;
      if (!data || typeof data.type !== 'string') return;
      const localRunId = currentChannelRunId();
      const msgRunId = normalizeRunId(data.runId);
      if (localRunId !== msgRunId) {
        return;
      }
      const runKey = localRunId ?? '';
      if (data.type === 'pass-sent') {
        passSentByRun.add(runKey);
      } else if (data.type === 'friend-reply' && !passSentByRun.has(runKey)) {
        return;
      }
      handler(data);
    };
    ch.addEventListener('message', onMessage);
    return () => {
      ch.removeEventListener('message', onMessage);
      ch.close();
    };
  } catch {
    return () => {};
  }
}
