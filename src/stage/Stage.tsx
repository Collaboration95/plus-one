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

const PHONE_W = 390;
const PHONE_H = 800;
const BEZEL_BORDER = 4; // 4px each side -> +8px total
const RATINGS_KEY = 'plus-one-ratings-v1';

const BEAT_CAPTIONS: Record<number, string> = {
  0: 'Send one friend a +1 Pass',
  1: 'Send one friend a +1 Pass',
  2: 'They can say yes, or no, freely',
  3: 'Walk to the door together',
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

function computePhoneScale(): number {
  if (typeof window === 'undefined') return 1.16;
  // Reserve space for page padding (32), role pill + gap (46), bezel border + shadow (15), caption + gap (62)
  const availH = Math.max(320, window.innerHeight - 144 - BEZEL_BORDER * 2);
  // Two phones + gap + horizontal page padding
  const gap = Math.max(48, Math.min(120, Math.round(window.innerWidth * 0.06)));
  const availW = Math.max(320, window.innerWidth - 64 - gap - BEZEL_BORDER * 4);
  const scaleH = availH / PHONE_H;
  const scaleW = availW / (PHONE_W * 2);
  return Math.max(0.45, Math.min(1.25, scaleH, scaleW));
}

function clearStageStorage(): void {
  try {
    window.localStorage.removeItem(RATINGS_KEY);
  } catch {
    // Ignore storage access errors
  }
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => resolve());
  });
}

function isElementInteractive(el: Element): boolean {
  if (el instanceof HTMLButtonElement && el.disabled) return false;
  if (el.getAttribute('aria-disabled') === 'true') return false;
  return true;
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
  const [phoneScale, setPhoneScale] = useState<number>(() => computePhoneScale());

  const leftRef = useRef<HTMLIFrameElement | null>(null);
  const rightRef = useRef<HTMLIFrameElement | null>(null);
  const runTokenRef = useRef(0);
  const hasStartedRunRef = useRef(false);

  useEffect(() => {
    clearStageStorage();
  }, []);

  useEffect(() => {
    const onResize = () => setPhoneScale(computePhoneScale());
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

  const waitForAny = useCallback(
    async (
      targets: Array<{
        ref: React.RefObject<HTMLIFrameElement | null>;
        selector: string;
        requireEnabled?: boolean;
      }>,
      token: number,
      timeoutMs = 10000,
    ): Promise<{ el: Element; selector: string } | null> => {
      const deadline = performance.now() + timeoutMs;
      while (performance.now() < deadline) {
        if (!isActive(token)) return null;
        for (const t of targets) {
          try {
            const doc = t.ref.current?.contentDocument;
            if (doc && doc.readyState === 'complete') {
              const found = doc.querySelector(t.selector);
              if (found && (!t.requireEnabled || isElementInteractive(found))) {
                return { el: found, selector: t.selector };
              }
            }
          } catch {
            // Ignore transient cross-navigation access while iframe reloads
          }
        }
        const ok = await waitMs(35, token);
        if (!ok) return null;
      }
      return null;
    },
    [isActive, waitMs],
  );

  const waitForSelector = useCallback(
    async <T extends Element = HTMLElement>(
      ref: React.RefObject<HTMLIFrameElement | null>,
      selector: string,
      token: number,
      timeoutMs = 10000,
      requireEnabled = false,
    ): Promise<T | null> => {
      const hit = await waitForAny([{ ref, selector, requireEnabled }], token, timeoutMs);
      return hit ? (hit.el as T) : null;
    },
    [waitForAny],
  );

  const clickTestId = useCallback(
    async (
      ref: React.RefObject<HTMLIFrameElement | null>,
      testId: string,
      token: number,
    ): Promise<boolean> => {
      const el = await waitForSelector<HTMLElement>(
        ref,
        `[data-testid="${testId}"]`,
        token,
        10000,
        true,
      );
      if (!el || !isActive(token)) return false;
      el.click();
      return true;
    },
    [isActive, waitForSelector],
  );

  const clickFirstTestId = useCallback(
    async (
      ref: React.RefObject<HTMLIFrameElement | null>,
      testIds: string[],
      token: number,
    ): Promise<string | null> => {
      const hit = await waitForAny(
        testIds.map((id) => ({
          ref,
          selector: `[data-testid="${id}"]`,
          requireEnabled: true,
        })),
        token,
      );
      if (!hit || !isActive(token)) return null;
      (hit.el as HTMLElement).click();
      return hit.selector;
    },
    [isActive, waitForAny],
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

  const isCleanInitialState = useCallback((): boolean => {
    try {
      const leftDoc = leftRef.current?.contentDocument;
      const rightDoc = rightRef.current?.contentDocument;
      if (!leftDoc || !rightDoc) return false;
      if (leftDoc.readyState !== 'complete' || rightDoc.readyState !== 'complete') return false;
      const hasRung = Boolean(leftDoc.querySelector('[data-testid="rung-teacher"]'));
      const hasFriendChat = Boolean(rightDoc.querySelector('[data-testid="friend-chat"]'));
      const hasLeftoverPass = Boolean(rightDoc.querySelector('[data-testid="friend-incoming-pass"]'));
      const hasLeftoverReply = Boolean(rightDoc.querySelector('[data-testid="friend-outgoing-reply"]'));
      const hasLeftoverMilo = Boolean(rightDoc.querySelector('[data-testid="friend-milo-moment"]'));
      return hasRung && hasFriendChat && !hasLeftoverPass && !hasLeftoverReply && !hasLeftoverMilo;
    } catch {
      return false;
    }
  }, []);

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
      clearStageStorage();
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
    clearStageStorage();
    setPlaying(false);
    setBeat(0);
    setBeatDone(0);
    setResetCount((c) => c + 1);
  }, []);

  // Confirm pass send (supports R2 sent-confirm AND R1 immediate pass-sent fallback)
  const confirmSendAndWaitPass = useCallback(
    async (
      token: number,
      pauseBeforeConfirm?: () => Promise<boolean>,
    ): Promise<boolean> => {
      const hit = await waitForAny(
        [
          { ref: leftRef, selector: '[data-testid="sent-confirm"]', requireEnabled: true },
          { ref: rightRef, selector: '[data-testid="open-pass-tile"]' },
        ],
        token,
      );
      if (!hit || !isActive(token)) return false;

      if (hit.selector === '[data-testid="sent-confirm"]') {
        if (pauseBeforeConfirm && !(await pauseBeforeConfirm())) return false;
        const confirmBtn = leftRef.current?.contentDocument?.querySelector<HTMLElement>(
          '[data-testid="sent-confirm"]',
        );
        (confirmBtn ?? (hit.el as HTMLElement)).click();
        const tile = await waitForSelector(rightRef, '[data-testid="open-pass-tile"]', token);
        return Boolean(tile && isActive(token));
      }

      // If open-pass-tile appeared immediately while sent-confirm also exists, still confirm
      const maybeConfirm = leftRef.current?.contentDocument?.querySelector<HTMLElement>(
        '[data-testid="sent-confirm"]',
      );
      if (maybeConfirm && isElementInteractive(maybeConfirm)) {
        if (pauseBeforeConfirm && !(await pauseBeforeConfirm())) return false;
        maybeConfirm.click();
      }
      return isActive(token);
    },
    [isActive, waitForAny, waitForSelector],
  );

  const jumpToBeat = useCallback(
    async (targetBeat: number, token: number, needsFreshIframes: boolean): Promise<void> => {
      clearStageStorage();
      if (needsFreshIframes || !isCleanInitialState()) {
        if (!(await remountIframes(token))) return;
      }

      if (!(await waitIframesReady(token))) return;
      hasStartedRunRef.current = true;

      // Beat 1: Build Pass (teacher, awkward 8, default chips) -> Open WhatsApp -> I sent it -> friend bubble
      setBeat(1);
      if (!(await clickTestId(leftRef, 'rung-teacher', token))) return;
      if (!(await setSliderValue(leftRef, 'awkward-slider', 8, token))) return;
      if (!(await clickTestId(leftRef, 'build-pass', token))) return;
      if (!(await clickTestId(leftRef, 'send-whatsapp', token))) return;
      if (!(await confirmSendAndWaitPass(token))) return;
      if (targetBeat === 1) {
        setBeatDone(1);
        return;
      }

      // Beat 2: Friend opens card -> "I can come" -> reply bubble on both phones
      setBeat(2);
      if (!(await clickTestId(rightRef, 'open-pass-tile', token))) return;
      if (!(await clickTestId(rightRef, 'friend-yes', token))) return;
      if (!(await clickTestId(rightRef, 'send-in-chat', token))) return;
      if (!(await waitForSelector(rightRef, '[data-testid="friend-outgoing-reply"]', token))) {
        return;
      }
      await waitForAny(
        [
          { ref: leftRef, selector: '[data-testid="requester-friend-reply"]' },
          { ref: leftRef, selector: '[data-testid="friend-coming"]', requireEnabled: true },
        ],
        token,
        2500,
      );
      if (targetBeat === 2) {
        setBeatDone(2);
        return;
      }

      // Beat 3: Requester taps "My friend is coming" (fallback: next-door) -> Door scene
      setBeat(3);
      if (!(await clickFirstTestId(leftRef, ['friend-coming', 'next-door'], token))) return;
      if (!(await waitForSelector(leftRef, '[data-testid="walked-in"]', token))) return;
      if (targetBeat === 3) {
        setBeatDone(3);
        return;
      }

      // Beat 4: Requester taps completion (walked-in) -> clang + friend Milo moment
      setBeat(4);
      if (!(await clickTestId(leftRef, 'walked-in', token))) return;
      const [clangReady, miloReady] = await Promise.all([
        waitForSelector(leftRef, '[data-testid="clang"]', token),
        waitForSelector(rightRef, '[data-testid="friend-milo-moment"]', token),
      ]);
      if (!clangReady || !miloReady || !isActive(token)) return;
      if (targetBeat === 4) {
        setBeatDone(4);
        return;
      }

      // Beat 5: Requester taps rating 3 -> big "8 -> 3" (fallback: fictional-bars)
      setBeat(5);
      if (!(await clickTestId(leftRef, 'rating-3', token))) return;
      const resultShown = await waitForAny(
        [
          { ref: leftRef, selector: '[data-testid="big-result"]' },
          { ref: leftRef, selector: '[data-testid="fictional-bars"]' },
        ],
        token,
      );
      if (!resultShown || !isActive(token)) return;
      setBeatDone(5);
    },
    [
      clickFirstTestId,
      clickTestId,
      confirmSendAndWaitPass,
      isActive,
      isCleanInitialState,
      remountIframes,
      setSliderValue,
      waitForAny,
      waitForSelector,
      waitIframesReady,
    ],
  );

  const play = useCallback(async (): Promise<void> => {
    const token = ++runTokenRef.current;
    clearStageStorage();

    if (hasStartedRunRef.current || !isCleanInitialState()) {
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

    // Beat 1 (0–4 s): Build Pass -> Open WhatsApp -> I sent it -> friend bubble
    setBeat(1);
    if (!(await clickTestId(leftRef, 'rung-teacher', token))) return;
    if (!(await setSliderValue(leftRef, 'awkward-slider', 8, token))) return;
    if (!(await clickTestId(leftRef, 'build-pass', token))) return;
    if (!(await waitForSelector(leftRef, '[data-testid="send-whatsapp"]', token))) return;

    if (!(await waitUntil(1800))) return;
    if (!(await clickTestId(leftRef, 'send-whatsapp', token))) return;
    if (!(await confirmSendAndWaitPass(token, () => waitUntil(2600)))) return;

    if (!(await waitUntil(3300))) return;
    setBeatDone(1);
    if (!(await waitUntil(4000))) return;

    // Beat 2 (4–9 s): Friend bubble -> card -> "I can come" -> reply bubble on both phones
    setBeat(2);
    if (!(await waitUntil(4600))) return;
    if (!(await clickTestId(rightRef, 'open-pass-tile', token))) return;

    if (!(await waitUntil(6400))) return;
    if (!(await clickTestId(rightRef, 'friend-yes', token))) return;

    if (!(await waitUntil(7600))) return;
    if (!(await clickTestId(rightRef, 'send-in-chat', token))) return;
    if (!(await waitForSelector(rightRef, '[data-testid="friend-outgoing-reply"]', token))) {
      return;
    }
    await waitForAny(
      [
        { ref: leftRef, selector: '[data-testid="requester-friend-reply"]' },
        { ref: leftRef, selector: '[data-testid="friend-coming"]', requireEnabled: true },
      ],
      token,
      2500,
    );

    if (!(await waitUntil(8300))) return;
    setBeatDone(2);
    if (!(await waitUntil(9000))) return;

    // Beat 3 (9–13 s): "My friend is coming" (fallback: next-door) -> Door scene
    setBeat(3);
    if (!(await waitUntil(9500))) return;
    if (!(await clickFirstTestId(leftRef, ['friend-coming', 'next-door'], token))) return;
    if (!(await waitForSelector(leftRef, '[data-testid="walked-in"]', token))) return;

    if (!(await waitUntil(12100))) return;
    setBeatDone(3);
    if (!(await waitUntil(13000))) return;

    // Beat 4 (13–16 s): Completion (walked-in) -> clang + friend Milo moment
    setBeat(4);
    if (!(await waitUntil(13400))) return;
    if (!(await clickTestId(leftRef, 'walked-in', token))) return;
    const [clangReady, miloReady] = await Promise.all([
      waitForSelector(leftRef, '[data-testid="clang"]', token),
      waitForSelector(rightRef, '[data-testid="friend-milo-moment"]', token),
    ]);
    if (!clangReady || !miloReady || !isActive(token)) return;

    if (!(await waitUntil(15200))) return;
    setBeatDone(4);
    if (!(await waitUntil(16000))) return;

    // Beat 5 (16–20 s): Rating 3 -> big "8 -> 3" (fallback: fictional-bars)
    setBeat(5);
    if (!(await waitUntil(16500))) return;
    if (!(await clickTestId(leftRef, 'rating-3', token))) return;
    const resultShown = await waitForAny(
      [
        { ref: leftRef, selector: '[data-testid="big-result"]' },
        { ref: leftRef, selector: '[data-testid="fictional-bars"]' },
      ],
      token,
    );
    if (!resultShown || !isActive(token)) return;

    if (!(await waitUntil(19000))) return;
    setBeatDone(5);
    if (!(await waitUntil(20000))) return;

    if (isActive(token)) {
      setPlaying(false);
    }
  }, [
    clickFirstTestId,
    clickTestId,
    confirmSendAndWaitPass,
    isActive,
    isCleanInitialState,
    remountIframes,
    setSliderValue,
    waitForAny,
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
      }, 600);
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
  const innerW = Math.round(PHONE_W * phoneScale);
  const innerH = Math.round(PHONE_H * phoneScale);
  const bezelW = innerW + BEZEL_BORDER * 2;
  const bezelH = innerH + BEZEL_BORDER * 2;
  const leftSrc = `/?demo=1&clean=1&stage=1&run=${resetCount}#/`;
  const rightSrc = `/?demo=1&clean=1&stage=1&run=${resetCount}#/friend`;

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

      <div className="stage-phones">
        <div className="stage-phone-col">
          <span className="stage-role-pill is-requester">Requester</span>
          <div
            className="stage-bezel"
            style={{ width: `${bezelW}px`, height: `${bezelH}px` }}
          >
            <div
              className="stage-iframe-scale"
              style={{ transform: `scale(${phoneScale})` }}
            >
              <iframe
                key={`left-${resetCount}`}
                ref={leftRef}
                className="stage-iframe"
                title="Requester phone"
                src={leftSrc}
              />
            </div>
          </div>
        </div>

        <div className="stage-phone-col">
          <span className="stage-role-pill is-friend">Friend</span>
          <div
            className="stage-bezel"
            style={{ width: `${bezelW}px`, height: `${bezelH}px` }}
          >
            <div
              className="stage-iframe-scale"
              style={{ transform: `scale(${phoneScale})` }}
            >
              <iframe
                key={`right-${resetCount}`}
                ref={rightRef}
                className="stage-iframe"
                title="Friend phone"
                src={rightSrc}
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
