import { useCallback, useEffect, useRef, useState } from 'react';
import { isCleanMode, readQueryFlag } from '../store';
import './stage.css';

declare global {
  interface Window {
    __stage?: {
      play: () => Promise<void>;
      reset: () => void;
    };
  }
}

const LEFT_SRC = '/?demo=1&clean=1&stage=1#/';
const RIGHT_SRC = '/?demo=1&clean=1&stage=1#/friend';

const STAGE_NATURAL_W = 940;
const STAGE_NATURAL_H = 874;

const BEAT_CAPTIONS: Record<number, string> = {
  0: 'Send one friend a +1 Pass',
  1: 'Send one friend a +1 Pass',
  2: 'They can say yes, or no, freely',
  3: 'Meet at the canteen · walk to the door',
  4: 'Drop the plate',
  5: 'Fictional example: 8 → 3',
};

function parseBeatParam(): number | null {
  const raw = readQueryFlag('beat');
  if (!raw) return null;
  const parsed = Number.parseInt(raw, 10);
  if (parsed >= 1 && parsed <= 5) return parsed;
  return null;
}

function isAutoplayParam(): boolean {
  return readQueryFlag('autoplay') === '1';
}

function computeStageScale(): number {
  if (typeof window === 'undefined') return 1;
  const availW = Math.max(320, window.innerWidth - 64);
  const availH = Math.max(320, window.innerHeight - 136);
  return Math.min(1, availW / STAGE_NATURAL_W, availH / STAGE_NATURAL_H);
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => resolve());
  });
}

export function Stage() {
  const [hashKey, setHashKey] = useState<string>(() =>
    typeof window === 'undefined' ? '' : `${window.location.search}${window.location.hash}`,
  );

  useEffect(() => {
    const onHashChange = () => {
      setHashKey(`${window.location.search}${window.location.hash}`);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const autoplay = isAutoplayParam();
  const clean = isCleanMode();
  const initialBeat = parseBeatParam();

  const [resetCount, setResetCount] = useState(0);
  const [beat, setBeat] = useState<number>(initialBeat ?? 0);
  const [beatDone, setBeatDone] = useState<number>(0);
  const [playing, setPlaying] = useState(false);
  const [scale, setScale] = useState<number>(() => computeStageScale());

  const leftRef = useRef<HTMLIFrameElement | null>(null);
  const rightRef = useRef<HTMLIFrameElement | null>(null);
  const runTokenRef = useRef(0);
  const hasStartedRunRef = useRef(false);

  useEffect(() => {
    const onResize = () => setScale(computeStageScale());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const isActive = useCallback((token: number) => runTokenRef.current === token, []);

  const waitMs = useCallback(
    (ms: number, token: number): Promise<boolean> => {
      if (ms <= 0) return Promise.resolve(isActive(token));
      return new Promise((resolve) => {
        const timer = window.setTimeout(() => {
          resolve(isActive(token));
        }, ms);
        const poll = window.setInterval(() => {
          if (!isActive(token)) {
            window.clearTimeout(timer);
            window.clearInterval(poll);
            resolve(false);
          }
        }, 50);
        window.setTimeout(() => window.clearInterval(poll), ms + 60);
      });
    },
    [isActive],
  );

  const waitForSelector = useCallback(
    async <T extends Element = HTMLElement>(
      ref: React.RefObject<HTMLIFrameElement | null>,
      selector: string,
      token: number,
      timeoutMs = 10000,
    ): Promise<T | null> => {
      const deadline = performance.now() + timeoutMs;
      while (performance.now() < deadline) {
        if (!isActive(token)) return null;
        try {
          const doc = ref.current?.contentDocument;
          if (doc && doc.readyState === 'complete') {
            const found = doc.querySelector<T>(selector);
            if (found) return found;
          }
        } catch {
          // Ignore transient cross-navigation access while iframe reloads
        }
        const ok = await waitMs(35, token);
        if (!ok) return null;
      }
      return null;
    },
    [isActive, waitMs],
  );

  const clickTestId = useCallback(
    async (
      ref: React.RefObject<HTMLIFrameElement | null>,
      testId: string,
      token: number,
    ): Promise<boolean> => {
      const el = await waitForSelector<HTMLElement>(ref, `[data-testid="${testId}"]`, token);
      if (!el || !isActive(token)) return false;
      el.click();
      return true;
    },
    [isActive, waitForSelector],
  );

  const setSliderValue = useCallback(
    async (
      ref: React.RefObject<HTMLIFrameElement | null>,
      testId: string,
      value: number,
      token: number,
    ): Promise<boolean> => {
      const el = await waitForSelector<HTMLInputElement>(
        ref,
        `[data-testid="${testId}"]`,
        token,
      );
      if (!el || !isActive(token)) return false;
      const win = el.ownerDocument.defaultView;
      const proto = win?.HTMLInputElement.prototype ?? HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
      if (setter) {
        setter.call(el, String(value));
      } else {
        el.value = String(value);
      }
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    },
    [isActive, waitForSelector],
  );

  const waitIframesReady = useCallback(
    async (token: number): Promise<boolean> => {
      const [leftReady, rightReady] = await Promise.all([
        waitForSelector(leftRef, '[data-testid="rung-teacher"]', token, 15000),
        waitForSelector(rightRef, '[data-testid="friend-chat"]', token, 15000),
      ]);
      if (!leftReady || !rightReady || !isActive(token)) return false;
      // Allow iframe React effects (BroadcastChannel subscriptions) to settle
      return waitMs(150, token);
    },
    [isActive, waitForSelector, waitMs],
  );

  const remountIframes = useCallback(
    async (token: number): Promise<boolean> => {
      const prevLeft = leftRef.current;
      const prevRight = rightRef.current;
      setBeat(0);
      setBeatDone(0);
      setResetCount((c) => c + 1);
      const deadline = performance.now() + 5000;
      while (performance.now() < deadline) {
        if (!isActive(token)) return false;
        if (
          leftRef.current &&
          rightRef.current &&
          leftRef.current !== prevLeft &&
          rightRef.current !== prevRight
        ) {
          return true;
        }
        await nextFrame();
      }
      return isActive(token);
    },
    [isActive],
  );

  const reset = useCallback(() => {
    runTokenRef.current += 1;
    hasStartedRunRef.current = false;
    setPlaying(false);
    setBeat(0);
    setBeatDone(0);
    setResetCount((c) => c + 1);
  }, []);

  const jumpToBeat = useCallback(
    async (targetBeat: number, token: number, needsFreshIframes: boolean): Promise<void> => {
      if (needsFreshIframes) {
        if (!(await remountIframes(token))) return;
      }

      if (!(await waitIframesReady(token))) return;
      hasStartedRunRef.current = true;

      // Beat 1: Build Pass (teacher, awkward 8, default chips) -> send
      setBeat(1);
      if (!(await clickTestId(leftRef, 'rung-teacher', token))) return;
      if (!(await setSliderValue(leftRef, 'awkward-slider', 8, token))) return;
      if (!(await clickTestId(leftRef, 'build-pass', token))) return;
      if (!(await waitForSelector(leftRef, '[data-testid="send-whatsapp"]', token))) return;
      if (!(await clickTestId(leftRef, 'send-whatsapp', token))) return;
      if (!(await waitForSelector(rightRef, '[data-testid="open-pass-tile"]', token))) return;
      if (targetBeat === 1) {
        setBeatDone(1);
        return;
      }

      // Beat 2: Friend opens card -> taps "I can come" -> sends reply in chat
      setBeat(2);
      if (!(await clickTestId(rightRef, 'open-pass-tile', token))) return;
      if (!(await clickTestId(rightRef, 'friend-yes', token))) return;
      if (!(await clickTestId(rightRef, 'send-in-chat', token))) return;
      if (!(await waitForSelector(rightRef, '[data-testid="friend-outgoing-reply"]', token))) {
        return;
      }
      if (!(await waitForSelector(leftRef, '[data-testid="requester-friend-reply"]', token))) {
        return;
      }
      if (targetBeat === 2) {
        setBeatDone(2);
        return;
      }

      // Beat 3: Requester goes to Doorway (teacher, Together)
      setBeat(3);
      if (!(await clickTestId(leftRef, 'next-door', token))) return;
      if (!(await waitForSelector(leftRef, '[data-testid="walked-in"]', token))) return;
      if (targetBeat === 3) {
        setBeatDone(3);
        return;
      }

      // Beat 4: Requester taps "Sent / walked in" -> clang
      setBeat(4);
      if (!(await clickTestId(leftRef, 'walked-in', token))) return;
      if (!(await waitForSelector(leftRef, '[data-testid="clang"]', token))) return;
      if (targetBeat === 4) {
        setBeatDone(4);
        return;
      }

      // Beat 5: Requester taps rating 3 -> Fictional example: 8 -> 3 bars
      setBeat(5);
      if (!(await clickTestId(leftRef, 'rating-3', token))) return;
      if (!(await waitForSelector(leftRef, '[data-testid="fictional-bars"]', token))) return;
      setBeatDone(5);
    },
    [clickTestId, remountIframes, setSliderValue, waitForSelector, waitIframesReady],
  );

  const play = useCallback(async (): Promise<void> => {
    const token = ++runTokenRef.current;

    if (hasStartedRunRef.current) {
      if (!(await remountIframes(token))) return;
    }

    setPlaying(true);
    setBeatDone(0);

    if (!(await waitIframesReady(token))) {
      if (isActive(token)) setPlaying(false);
      return;
    }
    hasStartedRunRef.current = true;

    const startTime = performance.now();
    const waitUntil = (elapsedMs: number) =>
      waitMs(Math.max(0, startTime + elapsedMs - performance.now()), token);

    // Beat 1 (0–4 s): Build Pass (teacher, awkward 8, default chips) -> send
    setBeat(1);
    if (!(await clickTestId(leftRef, 'rung-teacher', token))) return;
    if (!(await setSliderValue(leftRef, 'awkward-slider', 8, token))) return;
    if (!(await clickTestId(leftRef, 'build-pass', token))) return;
    if (!(await waitForSelector(leftRef, '[data-testid="send-whatsapp"]', token))) return;

    if (!(await waitUntil(2800))) return;
    if (!(await clickTestId(leftRef, 'send-whatsapp', token))) return;
    if (!(await waitForSelector(rightRef, '[data-testid="open-pass-tile"]', token))) return;

    if (!(await waitUntil(3200))) return;
    setBeatDone(1);
    if (!(await waitUntil(4000))) return;

    // Beat 2 (4–9 s): Friend sees bubble -> opens card -> "I can come" -> reply bubble
    setBeat(2);
    if (!(await waitUntil(4700))) return;
    if (!(await clickTestId(rightRef, 'open-pass-tile', token))) return;

    if (!(await waitUntil(6700))) return;
    if (!(await clickTestId(rightRef, 'friend-yes', token))) return;

    if (!(await waitUntil(7700))) return;
    if (!(await clickTestId(rightRef, 'send-in-chat', token))) return;
    if (!(await waitForSelector(rightRef, '[data-testid="friend-outgoing-reply"]', token))) {
      return;
    }
    if (!(await waitForSelector(leftRef, '[data-testid="requester-friend-reply"]', token))) {
      return;
    }

    if (!(await waitUntil(8200))) return;
    setBeatDone(2);
    if (!(await waitUntil(9000))) return;

    // Beat 3 (9–13 s): Requester goes to Doorway (teacher, Together)
    setBeat(3);
    if (!(await waitUntil(9500))) return;
    if (!(await clickTestId(leftRef, 'next-door', token))) return;
    if (!(await waitForSelector(leftRef, '[data-testid="walked-in"]', token))) return;

    if (!(await waitUntil(12100))) return;
    setBeatDone(3);
    if (!(await waitUntil(13000))) return;

    // Beat 4 (13–16 s): Requester taps "Sent / walked in" -> clang
    setBeat(4);
    if (!(await waitUntil(13400))) return;
    if (!(await clickTestId(leftRef, 'walked-in', token))) return;
    if (!(await waitForSelector(leftRef, '[data-testid="clang"]', token))) return;

    if (!(await waitUntil(15100))) return;
    setBeatDone(4);
    if (!(await waitUntil(16000))) return;

    // Beat 5 (16–20 s): Requester taps rating 3 -> Fictional example: 8 -> 3 bars
    setBeat(5);
    if (!(await waitUntil(16500))) return;
    if (!(await clickTestId(leftRef, 'rating-3', token))) return;
    if (!(await waitForSelector(leftRef, '[data-testid="fictional-bars"]', token))) return;

    if (!(await waitUntil(19100))) return;
    setBeatDone(5);
    if (!(await waitUntil(20000))) return;

    if (isActive(token)) {
      setPlaying(false);
    }
  }, [
    clickTestId,
    isActive,
    remountIframes,
    setSliderValue,
    waitForSelector,
    waitIframesReady,
    waitMs,
  ]);

  useEffect(() => {
    window.__stage = { play, reset };
    return () => {
      delete window.__stage;
    };
  }, [play, reset]);

  useEffect(() => {
    if (initialBeat !== null) {
      const token = ++runTokenRef.current;
      const needsFresh = hasStartedRunRef.current;
      void jumpToBeat(initialBeat, token, needsFresh);
      return () => {
        runTokenRef.current += 1;
      };
    }

    if (autoplay) {
      const timer = window.setTimeout(() => {
        void play();
      }, 1000);
      return () => {
        window.clearTimeout(timer);
        runTokenRef.current += 1;
      };
    }

    return () => {
      runTokenRef.current += 1;
    };
  }, [autoplay, hashKey, initialBeat, jumpToBeat, play]);

  const caption = BEAT_CAPTIONS[beat] ?? BEAT_CAPTIONS[0];
  const scaledW = Math.round(STAGE_NATURAL_W * scale);
  const scaledH = Math.round(STAGE_NATURAL_H * scale);
  const applyTransform = scale < 0.999;

  return (
    <div
      className="stage-page"
      data-stage-root=""
      data-beat={beat}
      data-beat-done={beatDone}
    >
      <span className="stage-demo-pill">Dramatised demo</span>

      {!autoplay && (
        <button
          type="button"
          className="stage-play-btn"
          data-testid="stage-play"
          disabled={playing}
          onClick={() => void play()}
        >
          {playing ? 'Playing' : 'Play'}
        </button>
      )}

      <div
        className="stage-scaler"
        style={{ width: `${scaledW}px`, height: `${scaledH}px` }}
      >
        <div
          className="stage-phones"
          style={applyTransform ? { transform: `scale(${scale})` } : undefined}
        >
          <div className="stage-phone-col">
            <span className="stage-role-pill is-requester">Requester</span>
            <div className="stage-bezel">
              <iframe
                key={`left-${resetCount}`}
                ref={leftRef}
                className="stage-iframe"
                title="Requester phone"
                src={LEFT_SRC}
              />
            </div>
          </div>

          <div className="stage-phone-col">
            <span className="stage-role-pill is-friend">Friend</span>
            <div className="stage-bezel">
              <iframe
                key={`right-${resetCount}`}
                ref={rightRef}
                className="stage-iframe"
                title="Friend phone"
                src={RIGHT_SRC}
              />
            </div>
          </div>
        </div>
      </div>

      <p className="stage-caption" data-testid="stage-caption" aria-live="polite">
        {caption}
      </p>

      {!clean && (
        <button
          type="button"
          className="stage-reset-btn"
          data-testid="stage-reset"
          onClick={reset}
        >
          Reset
        </button>
      )}
    </div>
  );
}
