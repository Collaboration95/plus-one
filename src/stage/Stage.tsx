import { useCallback, useEffect, useRef, useState } from 'react';
import { isCleanMode, readQueryFlag } from '../store';
import { STAGE_MSG_SOURCE, type StageFriendMessage } from './FriendChat';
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
const PHONE_H = 618;
const BEZEL_BORDER = 4; // 4px each side -> +8px total
const RATINGS_KEY = 'plus-one-ratings-v1';

const BEAT_CAPTIONS: Record<number, string> = {
  0: 'Send one friend a +1 Pass',
  1: 'Send one friend a +1 Pass',
  2: 'They can say yes, or no, freely',
  3: 'Her friend replies in chat.',
  4: 'Her friend waits outside.',
  5: 'Drop the plate',
  6: 'Fictional example: 8 → 3',
};

function parseBeatParam(): number | null {
  const raw = readQueryFlag('beat');
  if (!raw) return null;
  const parsed = Number.parseInt(raw, 10);
  if (parsed >= 1 && parsed <= 6) return parsed;
  return null;
}

function isAutoplayParam(): boolean {
  return readQueryFlag('autoplay') === '1';
}

function computePhoneScale(): number {
  if (typeof window === 'undefined') return 1.5;
  // Reserve space for: top pad (10) + plain role label (24) + col gap (5)
  // + bezel border (8) + shadow (6) + phones-to-caption gap (10)
  // + 40px caption (46) + bottom edge margin (44) = 153px
  const availH = Math.max(320, window.innerHeight - 145 - BEZEL_BORDER * 2);
  const gap = Math.max(44, Math.min(110, Math.round(window.innerWidth * 0.055)));
  const availW = Math.max(320, window.innerWidth - 64 - gap - BEZEL_BORDER * 4);
  const scaleH = availH / PHONE_H;
  const scaleW = availW / (PHONE_W * 2);
  return Math.max(0.45, Math.min(1.5, scaleH, scaleW));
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

function isElementVisible(el: Element): boolean {
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  const style = el.ownerDocument.defaultView?.getComputedStyle(el);
  if (!style) return true;
  return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
}

function isClangLandedInDoc(doc: Document): boolean {
  if (doc.querySelector('[data-clang-phase="landed"]')) {
    return true;
  }
  const clangWord = doc.querySelector('[data-testid="clang-word"]');
  if (clangWord && isElementVisible(clangWord)) {
    return true;
  }
  return false;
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
  const [soundOn, setSoundOn] = useState<boolean>(() => readQueryFlag('sound') === '1');
  const [openingReady, setOpeningReady] = useState(false);
  const [beat, setBeat] = useState<number>(initialBeat ?? 1);
  const [beatDone, setBeatDone] = useState<number>(0);
  const [playing, setPlaying] = useState(false);
  const [hasStarted, setHasStarted] = useState<boolean>(() => autoplay || initialBeat !== null);
  const [phoneScale, setPhoneScale] = useState<number>(() => computePhoneScale());

  const leftRef = useRef<HTMLIFrameElement | null>(null);
  const rightRef = useRef<HTMLIFrameElement | null>(null);
  const soundOnRef = useRef(soundOn);
  soundOnRef.current = soundOn;
  const runTokenRef = useRef(0);
  const hasStartedRunRef = useRef(false);
  const syncFlagsRef = useRef({ doorwaySent: false, clangSent: false });

  useEffect(() => {
    clearStageStorage();
  }, []);

  useEffect(() => {
    const onResize = () => setPhoneScale(computePhoneScale());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const postToFriend = useCallback((type: StageFriendMessage['type']) => {
    try {
      const win = rightRef.current?.contentWindow;
      if (!win) return;
      const msg: StageFriendMessage = { source: STAGE_MSG_SOURCE, type };
      win.postMessage(msg, window.location.origin);
    } catch {
      // Ignore transient iframe reload errors
    }
  }, []);

  // Continuous lightweight sync so manual clicks in the requester phone also drive
  // the friend phone's doorway waiting scene and ON-impact clang reveal.
  useEffect(() => {
    syncFlagsRef.current = { doorwaySent: false, clangSent: false };
    const timer = window.setInterval(() => {
      try {
        const leftDoc = leftRef.current?.contentDocument;
        if (!leftDoc || leftDoc.readyState !== 'complete') return;

        if (leftDoc.querySelector('[data-testid="send-whatsapp"]')) {
          syncFlagsRef.current = { doorwaySent: false, clangSent: false };
          return;
        }

        if (!syncFlagsRef.current.doorwaySent && leftDoc.querySelector('[data-testid="walked-in"]')) {
          syncFlagsRef.current.doorwaySent = true;
          postToFriend('doorway-wait');
        }

        if (!syncFlagsRef.current.clangSent && isClangLandedInDoc(leftDoc)) {
          syncFlagsRef.current.clangSent = true;
          postToFriend('clang-landed');
        }
      } catch {
        // Ignore transient iframe load errors
      }
    }, 50);

    return () => window.clearInterval(timer);
  }, [postToFriend, resetCount]);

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
        }, 40);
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
        requireVisible?: boolean;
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
              if (
                found &&
                (!t.requireEnabled || isElementInteractive(found)) &&
                (!t.requireVisible || isElementVisible(found))
              ) {
                return { el: found, selector: t.selector };
              }
            }
          } catch {
            // Ignore transient cross-navigation access while iframe reloads
          }
        }
        const ok = await waitMs(30, token);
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
      requireVisible = false,
    ): Promise<T | null> => {
      const hit = await waitForAny(
        [{ ref, selector, requireEnabled, requireVisible }],
        token,
        timeoutMs,
      );
      return hit ? (hit.el as T) : null;
    },
    [waitForAny],
  );

  const waitForClangImpact = useCallback(
    async (token: number, timeoutMs = 6000): Promise<boolean> => {
      const deadline = performance.now() + timeoutMs;
      while (performance.now() < deadline) {
        if (!isActive(token)) return false;
        try {
          const leftDoc = leftRef.current?.contentDocument;
          if (leftDoc && leftDoc.readyState === 'complete' && isClangLandedInDoc(leftDoc)) {
            syncFlagsRef.current.clangSent = true;
            postToFriend('clang-landed');
            return true;
          }
        } catch {
          // Ignore transient errors
        }
        await nextFrame();
      }
      return false;
    },
    [isActive, postToFriend],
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

  const ensureElementVisibleInScroll = useCallback((el: Element) => {
    try {
      const container = el.closest('.screen-body');
      if (!container) return;
      const elRect = el.getBoundingClientRect();
      const boxRect = container.getBoundingClientRect();
      if (elRect.bottom > boxRect.bottom - 6) {
        container.scrollTop += elRect.bottom - boxRect.bottom + 14;
      }
    } catch {
      // Ignore scroll adjustment errors
    }
  }, []);

  const ensureVisibleAboveFooter = useCallback((el: Element, minGap = 12) => {
    try {
      const doc = el.ownerDocument;
      const container = el.closest('.screen-body');
      if (!container) return;
      const footer = doc.querySelector('.phone-footer');
      const elRect = el.getBoundingClientRect();
      const limitBottom = footer
        ? footer.getBoundingClientRect().top
        : container.getBoundingClientRect().bottom;
      const needed = elRect.bottom + minGap - limitBottom;
      if (needed > 0) {
        container.scrollTop += Math.ceil(needed);
      }
    } catch {
      // Ignore scroll adjustment errors
    }
  }, []);

  const isCleanInitialOrPrepared = useCallback((): boolean => {
    try {
      const leftDoc = leftRef.current?.contentDocument;
      const rightDoc = rightRef.current?.contentDocument;
      if (!leftDoc || !rightDoc) return false;
      if (leftDoc.readyState !== 'complete' || rightDoc.readyState !== 'complete') return false;
      const leftReady =
        Boolean(leftDoc.querySelector('[data-testid="rung-teacher"]')) ||
        Boolean(leftDoc.querySelector('[data-testid="send-whatsapp"]'));
      const hasFriendChat = Boolean(rightDoc.querySelector('[data-testid="friend-chat"]'));
      const hasLeftoverPass = Boolean(rightDoc.querySelector('[data-testid="friend-incoming-pass"]'));
      const hasLeftoverReply = Boolean(rightDoc.querySelector('[data-testid="friend-outgoing-reply"]'));
      const hasLeftoverWait = Boolean(rightDoc.querySelector('[data-testid="friend-wait-scene"]'));
      const hasLeftoverMilo = Boolean(rightDoc.querySelector('[data-testid="friend-milo-moment"]'));
      return (
        leftReady &&
        hasFriendChat &&
        !hasLeftoverPass &&
        !hasLeftoverReply &&
        !hasLeftoverWait &&
        !hasLeftoverMilo
      );
    } catch {
      return false;
    }
  }, []);

  const waitIframesReady = useCallback(
    async (token: number): Promise<boolean> => {
      const [leftReady, rightReady] = await Promise.all([
        waitForAny(
          [
            { ref: leftRef, selector: '[data-testid="rung-teacher"]' },
            { ref: leftRef, selector: '[data-testid="send-whatsapp"]' },
          ],
          token,
          15000,
        ),
        waitForSelector(rightRef, '[data-testid="friend-chat"]', token, 15000),
      ]);
      if (!leftReady || !rightReady || !isActive(token)) return false;
      return waitMs(120, token);
    },
    [isActive, waitForAny, waitForSelector, waitMs],
  );

  // Advance requester phone from Screen 1 -> Screen 2 (already filled pass builder)
  const ensureBuiltPass = useCallback(
    async (token: number): Promise<boolean> => {
      const leftDoc = leftRef.current?.contentDocument;
      let sendBtn = leftDoc?.querySelector<HTMLElement>('[data-testid="send-whatsapp"]') ?? null;
      if (!sendBtn) {
        if (!(await clickTestId(leftRef, 'rung-teacher', token))) return false;
        if (!(await setSliderValue(leftRef, 'awkward-slider', 8, token))) return false;
        if (!(await clickTestId(leftRef, 'build-pass', token))) return false;
        sendBtn = await waitForSelector<HTMLElement>(leftRef, '[data-testid="send-whatsapp"]', token);
      }
      if (!sendBtn || !isActive(token)) return false;
      await nextFrame();
      if (!isActive(token)) return false;
      ensureVisibleAboveFooter(sendBtn, 16);
      setOpeningReady(true);
      return isActive(token);
    },
    [clickTestId, ensureVisibleAboveFooter, isActive, setSliderValue, waitForSelector],
  );

  const waitForLeftSwap = useCallback(
    async (prevLeft: HTMLIFrameElement | null, token: number): Promise<boolean> => {
      const deadline = performance.now() + 5000;
      while (performance.now() < deadline) {
        if (!isActive(token)) return false;
        if (leftRef.current && leftRef.current !== prevLeft) {
          return true;
        }
        await nextFrame();
      }
      return isActive(token);
    },
    [isActive],
  );

  const remountIframes = useCallback(
    async (token: number): Promise<boolean> => {
      const prevLeft = leftRef.current;
      const prevRight = rightRef.current;
      clearStageStorage();
      syncFlagsRef.current = { doorwaySent: false, clangSent: false };
      setOpeningReady(false);
      setBeat(1);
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

  const unlockRequesterAudio = useCallback(() => {
    const unlockInWindow = (win: Window | null | undefined) => {
      if (!win) return;
      const audioWin = win as Window & {
        AudioContext?: typeof AudioContext;
        webkitAudioContext?: typeof AudioContext;
      };
      const AudioCtor = audioWin.AudioContext ?? audioWin.webkitAudioContext;
      if (!AudioCtor) return;
      const ctx = new AudioCtor();
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      try {
        const buf = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        src.start(0);
      } catch {
        // Ignore silent buffer playback errors
      }
    };

    try {
      unlockInWindow(window);
      const leftWin = leftRef.current?.contentWindow;
      unlockInWindow(leftWin);

      try {
        leftWin?.document.body?.click();
      } catch {
        // Ignore click dispatch errors
      }
    } catch {
      // Ignore audio unlock errors
    }
  }, []);

  const reset = useCallback(() => {
    runTokenRef.current += 1;
    hasStartedRunRef.current = false;
    syncFlagsRef.current = { doorwaySent: false, clangSent: false };
    clearStageStorage();
    setPlaying(false);
    setHasStarted(autoplay);
    setSoundOn(readQueryFlag('sound') === '1');
    setOpeningReady(false);
    setBeat(1);
    setBeatDone(0);
    setResetCount((c) => c + 1);
  }, [autoplay]);

  // Confirm pass send (supports sent-confirm AND immediate pass-sent fallback)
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
      if (needsFreshIframes && !isCleanInitialOrPrepared()) {
        if (!(await remountIframes(token))) return;
      }

      if (!(await waitIframesReady(token))) return;
      if (!(await ensureBuiltPass(token))) return;
      hasStartedRunRef.current = true;

      // Beat 1: Built pass -> send -> invitation on friend phone
      setBeat(1);
      if (!(await clickTestId(leftRef, 'send-whatsapp', token))) return;
      if (!(await confirmSendAndWaitPass(token))) return;
      if (targetBeat === 1) {
        setBeatDone(1);
        return;
      }

      // Beat 2: Friend opens Wingman card (both equal choices visible)
      setBeat(2);
      if (!(await clickTestId(rightRef, 'open-pass-tile', token))) return;
      const [yesBtn, noBtn] = await Promise.all([
        waitForSelector(rightRef, '[data-testid="friend-yes"]', token, 10000, true, true),
        waitForSelector(rightRef, '[data-testid="friend-no"]', token, 10000, true, true),
      ]);
      if (!yesBtn || !noBtn || !isActive(token)) return;
      if (targetBeat === 2) {
        setBeatDone(2);
        return;
      }

      // Beat 3: Friend selects "I can come" -> sends in chat -> reply visible on BOTH phones
      if (!(await clickTestId(rightRef, 'friend-yes', token))) return;
      if (!(await clickTestId(rightRef, 'send-in-chat', token))) return;
      setBeat(3);
      const [friendReplyEl, requesterReplyEl] = await Promise.all([
        waitForSelector(rightRef, '[data-testid="friend-outgoing-reply"]', token, 10000, false, true),
        waitForSelector(leftRef, '[data-testid="requester-friend-reply"]', token, 10000, false, true),
      ]);
      if (!friendReplyEl || !requesterReplyEl || !isActive(token)) return;
      const comingHit = await waitForAny(
        [
          { ref: leftRef, selector: '[data-testid="friend-coming"]', requireEnabled: true, requireVisible: true },
          { ref: leftRef, selector: '[data-testid="next-door"]', requireEnabled: true, requireVisible: true },
        ],
        token,
        10000,
      );
      if (!comingHit || !isActive(token)) return;
      ensureVisibleAboveFooter(comingHit.el, 12);
      if (targetBeat === 3) {
        setBeatDone(3);
        return;
      }

      // Beat 4: Requester taps "My friend is coming" -> Doorway + friend waits outside 4B
      if (!(await clickFirstTestId(leftRef, ['friend-coming', 'next-door'], token))) return;
      if (!(await waitForSelector(leftRef, '[data-testid="walked-in"]', token))) return;
      setBeat(4);
      syncFlagsRef.current.doorwaySent = true;
      postToFriend('doorway-wait');
      const [waitSceneEl, waitBubbleEl] = await Promise.all([
        waitForSelector(rightRef, '[data-testid="friend-wait-scene"]', token, 10000, false, true),
        waitForSelector(rightRef, '[data-testid="friend-wait-bubble"]', token, 10000, false, true),
      ]);
      if (!waitSceneEl || !waitBubbleEl || !isActive(token)) return;
      if (targetBeat === 4) {
        setBeatDone(4);
        return;
      }

      // Beat 5: Requester taps completion -> clang lands -> friend reveals Done + Milos ON impact
      setBeat(5);
      if (!(await clickTestId(leftRef, 'walked-in', token))) return;
      if (!(await waitForClangImpact(token))) return;
      if (!(await waitForSelector(rightRef, '[data-testid="friend-milo-moment"]', token))) return;
      if (targetBeat === 5) {
        setBeatDone(5);
        return;
      }

      // Beat 6: Requester taps rating-3 -> caption switches immediately -> big "8 -> 3"
      const ratingEl = await waitForSelector<HTMLElement>(
        leftRef,
        '[data-testid="rating-3"]',
        token,
        10000,
        true,
      );
      if (!ratingEl || !isActive(token)) return;
      ratingEl.click();
      setBeat(6);
      const resultShown = await waitForAny(
        [
          { ref: leftRef, selector: '[data-testid="big-result"]' },
          { ref: leftRef, selector: '[data-testid="fictional-bars"]' },
        ],
        token,
      );
      if (!resultShown || !isActive(token)) return;
      ensureElementVisibleInScroll(resultShown.el);
      setBeatDone(6);
    },
    [
      clickFirstTestId,
      clickTestId,
      confirmSendAndWaitPass,
      ensureBuiltPass,
      ensureElementVisibleInScroll,
      ensureVisibleAboveFooter,
      isActive,
      isCleanInitialOrPrepared,
      postToFriend,
      remountIframes,
      waitForAny,
      waitForClangImpact,
      waitForSelector,
      waitIframesReady,
    ],
  );

  const play = useCallback(
    async (options?: { waitForLeftSwapFrom?: HTMLIFrameElement | null }): Promise<void> => {
      const token = ++runTokenRef.current;
      clearStageStorage();

      if (options?.waitForLeftSwapFrom !== undefined) {
        setOpeningReady(false);
        if (!(await waitForLeftSwap(options.waitForLeftSwapFrom, token))) return;
      } else if (hasStartedRunRef.current && !isCleanInitialOrPrepared()) {
        if (!(await remountIframes(token))) return;
      }

      setPlaying(true);
      setHasStarted(true);
      setBeatDone(0);

      if (!(await waitIframesReady(token))) {
        if (isActive(token)) setPlaying(false);
        return;
      }

      if (soundOnRef.current) {
        unlockRequesterAudio();
      }

      // Start the 20-second cut ALREADY on the built pass (already filled)
      if (!(await ensureBuiltPass(token))) {
        if (isActive(token)) setPlaying(false);
        return;
      }
      hasStartedRunRef.current = true;

      const startTime = performance.now();
      const waitUntil = (elapsedMs: number) =>
        waitMs(Math.max(0, startTime + elapsedMs - performance.now()), token);

      // Beat 1 (0.0–3.0 s): Built pass -> send -> invitation lands on friend phone by 2.5 s
      setBeat(1);
      if (!(await waitUntil(900))) return;
      if (!(await clickTestId(leftRef, 'send-whatsapp', token))) return;
      if (!(await confirmSendAndWaitPass(token, () => waitUntil(1650)))) return;
      // Invitation has landed on friend phone (~1.8 s <= 2.5 s)

      if (!(await waitUntil(2350))) return;
      setBeatDone(1);
      if (!(await waitUntil(3000))) return;

      // Beat 2 (3.0–6.2 s): Friend opens card; both choices sit >= 2.0 s before "I can come"
      setBeat(2);
      if (!(await clickTestId(rightRef, 'open-pass-tile', token))) return;
      const [yesBtn, noBtn] = await Promise.all([
        waitForSelector(rightRef, '[data-testid="friend-yes"]', token, 10000, true, true),
        waitForSelector(rightRef, '[data-testid="friend-no"]', token, 10000, true, true),
      ]);
      if (!yesBtn || !noBtn || !isActive(token)) return;
      const choicesVisibleAt = performance.now();

      if (!(await waitUntil(3900))) return;
      setBeatDone(2);

      // Hold both choices visible for at least 2.0 s before tapping "I can come"
      const choicesHoldDone = Math.max(startTime + 5200, choicesVisibleAt + 2050);
      if (!(await waitMs(Math.max(0, choicesHoldDone - performance.now()), token))) return;
      if (!(await clickTestId(rightRef, 'friend-yes', token))) return;

      if (!(await waitUntil(6200))) return;
      if (!(await clickTestId(rightRef, 'send-in-chat', token))) return;

      // Beat 3 (6.2–8.4 s): "Her friend replies in chat." — reply lands on BOTH phones; hold >= 2.0 s
      setBeat(3);
      const [friendReplyEl, requesterReplyEl] = await Promise.all([
        waitForSelector(rightRef, '[data-testid="friend-outgoing-reply"]', token, 10000, false, true),
        waitForSelector(leftRef, '[data-testid="requester-friend-reply"]', token, 10000, false, true),
      ]);
      if (!friendReplyEl || !requesterReplyEl || !isActive(token)) return;
      const comingHit = await waitForAny(
        [
          { ref: leftRef, selector: '[data-testid="friend-coming"]', requireEnabled: true, requireVisible: true },
          { ref: leftRef, selector: '[data-testid="next-door"]', requireEnabled: true, requireVisible: true },
        ],
        token,
        10000,
      );
      if (!comingHit || !isActive(token)) return;
      ensureVisibleAboveFooter(comingHit.el, 12);
      const replyBothVisibleAt = performance.now();

      if (!(await waitMs(600, token))) return;
      setBeatDone(3);

      // Hold reply visible on BOTH phones for >= 2.0 s BEFORE tapping "My friend is coming"
      const replyHoldDone = Math.max(startTime + 8350, replyBothVisibleAt + 2050);
      if (!(await waitMs(Math.max(0, replyHoldDone - performance.now()), token))) return;

      // Beat 4 (8.4–13.0 s): Walk / doorway beat — requester at 4B, friend waits outside 4B
      if (!(await clickFirstTestId(leftRef, ['friend-coming', 'next-door'], token))) return;
      if (!(await waitForSelector(leftRef, '[data-testid="walked-in"]', token))) return;
      setBeat(4);
      syncFlagsRef.current.doorwaySent = true;
      postToFriend('doorway-wait');

      const [waitSceneEl, waitBubbleEl] = await Promise.all([
        waitForSelector(rightRef, '[data-testid="friend-wait-scene"]', token, 10000, false, true),
        waitForSelector(rightRef, '[data-testid="friend-wait-bubble"]', token, 10000, false, true),
      ]);
      if (!waitSceneEl || !waitBubbleEl || !isActive(token)) return;

      if (!(await waitUntil(10600))) return;
      setBeatDone(4);
      if (!(await waitUntil(13000))) return;

      // Beat 5 (13.0–16.2 s): Drop the plate — reveal friend's Done + Milos ON impact
      setBeat(5);
      if (!(await clickTestId(leftRef, 'walked-in', token))) return;
      if (!(await waitForClangImpact(token))) return;
      if (!(await waitForSelector(rightRef, '[data-testid="friend-milo-moment"]', token))) return;

      // Capture right after impact while CLANG! + cracked plate + Milos are all up
      if (!(await waitMs(150, token))) return;
      setBeatDone(5);
      if (!(await waitUntil(16200))) return;

      // Beat 6 (16.2–20.0 s): Tap rating-3 -> switch caption to "Fictional example: 8 → 3" ON tap
      const ratingEl = await waitForSelector<HTMLElement>(
        leftRef,
        '[data-testid="rating-3"]',
        token,
        10000,
        true,
      );
      if (!ratingEl || !isActive(token)) return;
      ratingEl.click();
      setBeat(6);

      const resultShown = await waitForAny(
        [
          { ref: leftRef, selector: '[data-testid="big-result"]' },
          { ref: leftRef, selector: '[data-testid="fictional-bars"]' },
        ],
        token,
      );
      if (!resultShown || !isActive(token)) return;
      ensureElementVisibleInScroll(resultShown.el);

      if (!(await waitUntil(17300))) return;
      setBeatDone(6);
      if (!(await waitUntil(20000))) return;

      if (isActive(token)) {
        setPlaying(false);
      }
    },
    [
      clickFirstTestId,
      clickTestId,
      confirmSendAndWaitPass,
      ensureBuiltPass,
      ensureElementVisibleInScroll,
      ensureVisibleAboveFooter,
      isActive,
      isCleanInitialOrPrepared,
      postToFriend,
      remountIframes,
      unlockRequesterAudio,
      waitForAny,
      waitForClangImpact,
      waitForLeftSwap,
      waitForSelector,
      waitIframesReady,
      waitMs,
    ],
  );

  const handleStartWithSound = useCallback(() => {
    unlockRequesterAudio();
    const prevLeft = leftRef.current;
    const needsSoundReload = !soundOnRef.current;
    if (needsSoundReload) {
      setSoundOn(true);
    }
    setHasStarted(true);
    void play(needsSoundReload ? { waitForLeftSwapFrom: prevLeft } : undefined);
  }, [play, unlockRequesterAudio]);

  useEffect(() => {
    window.__stage = { play: () => play(), reset };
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
      }, 350);
      return () => {
        window.clearTimeout(timer);
        runTokenRef.current += 1;
      };
    }

    return () => {
      runTokenRef.current += 1;
    };
  }, [autoplay, hashKey, initialBeat, jumpToBeat, play]);

  // Interactive mode (no ?autoplay=1): pre-position requester phone on the built pass
  // whenever fresh iframes mount while waiting for "Start demo with sound".
  useEffect(() => {
    if (autoplay || initialBeat !== null || hasStarted || playing) return;
    const token = ++runTokenRef.current;
    void (async () => {
      if (!(await waitIframesReady(token))) return;
      await ensureBuiltPass(token);
    })();
    return () => {
      if (runTokenRef.current === token) {
        runTokenRef.current += 1;
      }
    };
  }, [autoplay, ensureBuiltPass, hasStarted, initialBeat, playing, resetCount, waitIframesReady]);

  const caption = BEAT_CAPTIONS[beat] ?? BEAT_CAPTIONS[1];
  const innerW = Math.round(PHONE_W * phoneScale);
  const innerH = Math.round(PHONE_H * phoneScale);
  const bezelW = innerW + BEZEL_BORDER * 2;
  const bezelH = innerH + BEZEL_BORDER * 2;
  const leftSrc = `/?demo=1&clean=1&stage=1${soundOn ? '&sound=1' : ''}&run=${resetCount}#/`;
  const rightSrc = `/?demo=1&clean=1&stage=1&run=${resetCount}#/friend`;

  const showStartButton = !autoplay && initialBeat === null && !hasStarted && !playing;
  const showResetButton = !clean && hasStarted;

  return (
    <div
      className="stage-page"
      data-stage-root=""
      data-opening-ready={openingReady ? '1' : '0'}
      data-beat={beat}
      data-beat-done={beatDone}
    >
      <span className="stage-demo-label">Dramatised demo</span>

      {showStartButton && (
        <button
          type="button"
          className="stage-play-btn"
          data-testid="stage-play"
          onClick={handleStartWithSound}
        >
          Start demo with sound
        </button>
      )}

      <div className="stage-phones">
        <div className="stage-phone-col">
          <span className="stage-role-label">Requester</span>
          <div
            className="stage-bezel"
            style={{ width: `${bezelW}px`, height: `${bezelH}px` }}
          >
            <div
              className="stage-iframe-scale"
              style={{ transform: `scale(${phoneScale})` }}
            >
              <iframe
                key={`left-${resetCount}-${soundOn ? 1 : 0}`}
                ref={leftRef}
                className="stage-iframe"
                title="Requester phone"
                src={leftSrc}
              />
            </div>
          </div>
        </div>

        <div className="stage-phone-col">
          <span className="stage-role-label">Friend</span>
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

      {showResetButton && (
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
