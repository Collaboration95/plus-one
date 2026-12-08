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
const CLANG_FRIEND_DELAY_MS = 700;

const BEAT_CAPTIONS: Record<number, string> = {
  0: 'Send one friend a +1 Pass',
  1: 'Send one friend a +1 Pass',
  2: 'They can say yes, or no, freely',
  3: 'Her friend replies in chat.',
  4: 'Her friend waits outside.',
  5: 'Drop the plate',
  6: 'Fictional example: 8 → 3',
};

function createStageNonce(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID().replace(/-/g, '').slice(0, 10);
    }
  } catch {
    // Fallback below
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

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

function computePhoneScale(reserveTopBar: boolean): number {
  if (typeof window === 'undefined') return 1.5;
  // Without top bar: top pad (10) + role label (24) + col gap (5) + bezel border (8)
  // + shadow (6) + phones-to-caption gap (10) + 40px caption (46) + bottom pad (44) = 153px
  // With slim top bar: top pad (10) + top bar (54) + 2*gap (16) + role label (24)
  // + col gap (5) + bezel border (8) + shadow (6) + caption (46) + bottom pad (16) + safety (5) = 190px
  const verticalReserve = reserveTopBar ? 182 : 145;
  const availH = Math.max(320, window.innerHeight - verticalReserve - BEZEL_BORDER * 2);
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

function iframeMatchesRun(iframe: HTMLIFrameElement | null, expectedRunId: string): boolean {
  try {
    const doc = iframe?.contentDocument;
    if (!doc || doc.readyState !== 'complete') return false;
    const search = doc.location?.search ?? '';
    if (!search) return false;
    return new URLSearchParams(search).get('run') === expectedRunId;
  } catch {
    return false;
  }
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
  const reserveTopBar = !autoplay && initialBeat === null;

  const stageNonceRef = useRef<string>(createStageNonce());
  const runSeqRef = useRef<number>(0);
  const [runId, setRunId] = useState<string>(() => `${stageNonceRef.current}-0`);
  const runIdRef = useRef<string>(runId);
  runIdRef.current = runId;

  const [soundOn, setSoundOn] = useState<boolean>(() => readQueryFlag('sound') === '1');
  const [openingReady, setOpeningReady] = useState(false);
  const openingReadyRef = useRef(openingReady);
  openingReadyRef.current = openingReady;
  const [beat, setBeat] = useState<number>(initialBeat ?? 1);
  const [beatDone, setBeatDone] = useState<number>(0);
  const [playing, setPlaying] = useState(false);
  const [hasStarted, setHasStarted] = useState<boolean>(() => autoplay || initialBeat !== null);
  const [phoneScale, setPhoneScale] = useState<number>(() => computePhoneScale(reserveTopBar));

  const leftRef = useRef<HTMLIFrameElement | null>(null);
  const rightRef = useRef<HTMLIFrameElement | null>(null);
  const soundOnRef = useRef(soundOn);
  soundOnRef.current = soundOn;
  const runTokenRef = useRef(0);
  const hasStartedRunRef = useRef(false);
  const syncFlagsRef = useRef({
    doorwaySent: false,
    clangScheduled: false,
    clangSent: false,
  });
  const clangDelayTimerRef = useRef<number | null>(null);

  const clearPendingClangTimer = useCallback(() => {
    if (clangDelayTimerRef.current !== null) {
      window.clearTimeout(clangDelayTimerRef.current);
      clangDelayTimerRef.current = null;
    }
  }, []);

  const mintRunId = useCallback((): string => {
    const next = `${stageNonceRef.current}-${++runSeqRef.current}`;
    runIdRef.current = next;
    return next;
  }, []);

  useEffect(() => {
    clearStageStorage();
    return () => {
      clearPendingClangTimer();
    };
  }, [clearPendingClangTimer]);

  useEffect(() => {
    const onResize = () => setPhoneScale(computePhoneScale(reserveTopBar));
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [reserveTopBar]);

  const postToFriend = useCallback(
    (type: StageFriendMessage['type'], targetRunId = runIdRef.current) => {
      try {
        const win = rightRef.current?.contentWindow;
        if (!win) return;
        const msg: StageFriendMessage = {
          source: STAGE_MSG_SOURCE,
          type,
          runId: targetRunId,
        };
        win.postMessage(msg, window.location.origin);
      } catch {
        // Ignore transient iframe reload errors
      }
    },
    [],
  );

  const scheduleFriendClang = useCallback(
    (expectedRunId: string, delayMs = CLANG_FRIEND_DELAY_MS) => {
      if (syncFlagsRef.current.clangScheduled) return;
      syncFlagsRef.current.clangScheduled = true;
      clearPendingClangTimer();
      clangDelayTimerRef.current = window.setTimeout(() => {
        clangDelayTimerRef.current = null;
        if (runIdRef.current !== expectedRunId) return;
        syncFlagsRef.current.clangSent = true;
        postToFriend('clang-landed', expectedRunId);
      }, Math.max(0, delayMs));
    },
    [clearPendingClangTimer, postToFriend],
  );

  // Continuous lightweight sync so manual clicks in the requester phone also drive
  // the friend phone's doorway waiting scene and impact + 700ms clang reveal.
  useEffect(() => {
    clearPendingClangTimer();
    syncFlagsRef.current = { doorwaySent: false, clangScheduled: false, clangSent: false };
    const expectedRunId = runId;
    const timer = window.setInterval(() => {
      try {
        if (!iframeMatchesRun(leftRef.current, expectedRunId)) return;
        const leftDoc = leftRef.current?.contentDocument;
        if (!leftDoc || leftDoc.readyState !== 'complete') return;

        if (leftDoc.querySelector('[data-testid="send-whatsapp"]')) {
          clearPendingClangTimer();
          syncFlagsRef.current = { doorwaySent: false, clangScheduled: false, clangSent: false };
          return;
        }

        if (!syncFlagsRef.current.doorwaySent && leftDoc.querySelector('[data-testid="walked-in"]')) {
          syncFlagsRef.current.doorwaySent = true;
          postToFriend('doorway-wait', expectedRunId);
        }

        if (!syncFlagsRef.current.clangScheduled && isClangLandedInDoc(leftDoc)) {
          scheduleFriendClang(expectedRunId, CLANG_FRIEND_DELAY_MS);
        }
      } catch {
        // Ignore transient iframe load errors
      }
    }, 50);

    return () => {
      window.clearInterval(timer);
      clearPendingClangTimer();
    };
  }, [clearPendingClangTimer, postToFriend, runId, scheduleFriendClang]);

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
        expectedRunId?: string;
      }>,
      token: number,
      timeoutMs = 10000,
    ): Promise<{ el: Element; selector: string } | null> => {
      const deadline = performance.now() + timeoutMs;
      while (performance.now() < deadline) {
        if (!isActive(token)) return null;
        for (const t of targets) {
          try {
            if (t.expectedRunId && !iframeMatchesRun(t.ref.current, t.expectedRunId)) {
              continue;
            }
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
      expectedRunId?: string,
    ): Promise<T | null> => {
      const hit = await waitForAny(
        [{ ref, selector, requireEnabled, requireVisible, expectedRunId }],
        token,
        timeoutMs,
      );
      return hit ? (hit.el as T) : null;
    },
    [waitForAny],
  );

  const waitForClangImpact = useCallback(
    async (token: number, expectedRunId: string, timeoutMs = 6000): Promise<number | null> => {
      const deadline = performance.now() + timeoutMs;
      while (performance.now() < deadline) {
        if (!isActive(token)) return null;
        try {
          if (iframeMatchesRun(leftRef.current, expectedRunId)) {
            const leftDoc = leftRef.current?.contentDocument;
            if (leftDoc && leftDoc.readyState === 'complete' && isClangLandedInDoc(leftDoc)) {
              const impactAt = performance.now();
              scheduleFriendClang(expectedRunId, CLANG_FRIEND_DELAY_MS);
              return impactAt;
            }
          }
        } catch {
          // Ignore transient errors
        }
        await nextFrame();
      }
      return null;
    },
    [isActive, scheduleFriendClang],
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

  const waitIframesReady = useCallback(
    async (token: number, expectedRunId: string): Promise<boolean> => {
      const [leftReady, rightReady] = await Promise.all([
        waitForAny(
          [
            { ref: leftRef, selector: '[data-testid="rung-teacher"]', expectedRunId },
            { ref: leftRef, selector: '[data-testid="send-whatsapp"]', expectedRunId },
          ],
          token,
          15000,
        ),
        waitForSelector(
          rightRef,
          '[data-testid="friend-chat"]',
          token,
          15000,
          false,
          false,
          expectedRunId,
        ),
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
      await nextFrame();
      if (!isActive(token)) return false;
      openingReadyRef.current = true;
      setOpeningReady(true);
      return isActive(token);
    },
    [clickTestId, ensureVisibleAboveFooter, isActive, setSliderValue, waitForSelector],
  );

  const remountForRun = useCallback(
    async (
      token: number,
      nextRunId: string,
      options?: { enableSound?: boolean },
    ): Promise<boolean> => {
      const prevLeft = leftRef.current;
      const prevRight = rightRef.current;
      clearStageStorage();
      clearPendingClangTimer();
      syncFlagsRef.current = { doorwaySent: false, clangScheduled: false, clangSent: false };
      if (options?.enableSound) {
        soundOnRef.current = true;
        setSoundOn(true);
      }
      openingReadyRef.current = false;
      setOpeningReady(false);
      setBeat(1);
      setBeatDone(0);
      setRunId(nextRunId);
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
    [clearPendingClangTimer, isActive],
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
    clearPendingClangTimer();
    syncFlagsRef.current = { doorwaySent: false, clangScheduled: false, clangSent: false };
    clearStageStorage();
    const nextRunId = mintRunId();
    setPlaying(false);
    setHasStarted(autoplay);
    setSoundOn(readQueryFlag('sound') === '1');
    openingReadyRef.current = false;
    setOpeningReady(false);
    setBeat(1);
    setBeatDone(0);
    setRunId(nextRunId);
  }, [autoplay, clearPendingClangTimer, mintRunId]);

  // Confirm pass send (supports sent-confirm AND immediate pass-sent fallback)
  const confirmSendAndWaitPass = useCallback(
    async (
      token: number,
      pauseBeforeConfirm?: (shownAt: number) => Promise<boolean>,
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
        const shownAt = performance.now();
        if (pauseBeforeConfirm && !(await pauseBeforeConfirm(shownAt))) return false;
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
        const shownAt = performance.now();
        if (pauseBeforeConfirm && !(await pauseBeforeConfirm(shownAt))) return false;
        maybeConfirm.click();
      }
      return isActive(token);
    },
    [isActive, waitForAny, waitForSelector],
  );

  const jumpToBeat = useCallback(
    async (targetBeat: number, token: number): Promise<void> => {
      clearStageStorage();
      const activeRunId = mintRunId();
      if (!(await remountForRun(token, activeRunId))) return;

      if (!(await waitIframesReady(token, activeRunId))) return;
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
      postToFriend('doorway-wait', activeRunId);
      const [waitSceneEl, waitBubbleEl] = await Promise.all([
        waitForSelector(rightRef, '[data-testid="friend-wait-scene"]', token, 10000, false, true),
        waitForSelector(rightRef, '[data-testid="friend-wait-bubble"]', token, 10000, false, true),
      ]);
      if (!waitSceneEl || !waitBubbleEl || !isActive(token)) return;
      if (targetBeat === 4) {
        if (!(await waitMs(450, token))) return;
        setBeatDone(4);
        return;
      }

      // Beat 5: Requester taps completion -> plate impact + CLANG! own first 700ms;
      // friend's thank-you + Milo moment reveal at impact + 700ms.
      setBeat(5);
      if (!(await clickTestId(leftRef, 'walked-in', token))) return;
      const impactAt = await waitForClangImpact(token, activeRunId);
      if (impactAt === null) return;
      if (targetBeat === 5) {
        if (!(await waitMs(120, token))) return;
        setBeatDone(5);
        return;
      }

      const postImpactRemaining = Math.max(0, impactAt + CLANG_FRIEND_DELAY_MS - performance.now());
      if (!(await waitMs(postImpactRemaining, token))) return;
      if (!(await waitForSelector(rightRef, '[data-testid="friend-milo-moment"]', token))) return;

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
      mintRunId,
      postToFriend,
      remountForRun,
      waitForAny,
      waitForClangImpact,
      waitForSelector,
      waitIframesReady,
      waitMs,
    ],
  );

  const canReusePositionedIframes = useCallback((): boolean => {
    if (!openingReadyRef.current || hasStartedRunRef.current) return false;
    const currentRunId = runIdRef.current;
    if (!iframeMatchesRun(leftRef.current, currentRunId)) return false;
    if (!iframeMatchesRun(rightRef.current, currentRunId)) return false;
    try {
      const leftDoc = leftRef.current?.contentDocument;
      const rightDoc = rightRef.current?.contentDocument;
      if (!leftDoc || !rightDoc) return false;
      const hasSendBtn = Boolean(leftDoc.querySelector('[data-testid="send-whatsapp"]'));
      const hasChat = Boolean(rightDoc.querySelector('[data-testid="friend-chat"]'));
      const hasIncoming = Boolean(rightDoc.querySelector('[data-testid="friend-incoming-pass"]'));
      return hasSendBtn && hasChat && !hasIncoming;
    } catch {
      return false;
    }
  }, []);

  const enableSoundInLiveRequester = useCallback(() => {
    try {
      const leftWin = leftRef.current?.contentWindow;
      if (!leftWin) return;
      const url = new URL(leftWin.location.href);
      if (url.searchParams.get('sound') !== '1') {
        url.searchParams.set('sound', '1');
        leftWin.history.replaceState(leftWin.history.state, '', url.toString());
      }
    } catch {
      // Ignore history update errors
    }
  }, []);

  const play = useCallback(
    async (options?: { enableSound?: boolean }): Promise<void> => {
      const token = ++runTokenRef.current;
      clearStageStorage();

      setPlaying(true);
      setHasStarted(true);
      setBeatDone(0);

      let activeRunId = runIdRef.current;
      if (canReusePositionedIframes()) {
        clearPendingClangTimer();
        syncFlagsRef.current = { doorwaySent: false, clangScheduled: false, clangSent: false };
        if (options?.enableSound) {
          soundOnRef.current = true;
          enableSoundInLiveRequester();
          unlockRequesterAudio();
        }
      } else {
        activeRunId = mintRunId();
        if (!(await remountForRun(token, activeRunId, options))) {
          if (isActive(token)) setPlaying(false);
          return;
        }

        if (!(await waitIframesReady(token, activeRunId))) {
          if (isActive(token)) setPlaying(false);
          return;
        }

        if (soundOnRef.current) {
          unlockRequesterAudio();
        }

        // Start ALREADY on the built pass (iframe stays hidden until settled)
        if (!(await ensureBuiltPass(token))) {
          if (isActive(token)) setPlaying(false);
          return;
        }
      }
      hasStartedRunRef.current = true;

      const startTime = performance.now();
      const waitUntil = (elapsedMs: number) =>
        waitMs(Math.max(0, startTime + elapsedMs - performance.now()), token);

      // Beat 1 (0–7800 ms): Built pass hold 3.5 s -> "Did you send it?" hold >= 1.9 s -> pass lands in chat
      setBeat(1);
      if (!(await waitUntil(3500))) return;
      if (!(await clickTestId(leftRef, 'send-whatsapp', token))) return;
      if (
        !(await confirmSendAndWaitPass(token, (shownAt) => {
          const confirmDone = Math.max(startTime + 5500, shownAt + 1900);
          return waitMs(Math.max(0, confirmDone - performance.now()), token);
        }))
      ) {
        return;
      }

      if (!(await waitUntil(6600))) return;
      setBeatDone(1);
      if (!(await waitUntil(7800))) return;

      // Beat 2 (7800–14500 ms): Friend opens Wingman card -> choices hold 3.5 s -> accept + guidance hold >= 2.8 s
      setBeat(2);
      if (!(await clickTestId(rightRef, 'open-pass-tile', token))) return;
      const [yesBtn, noBtn] = await Promise.all([
        waitForSelector(rightRef, '[data-testid="friend-yes"]', token, 10000, true, true),
        waitForSelector(rightRef, '[data-testid="friend-no"]', token, 10000, true, true),
      ]);
      if (!yesBtn || !noBtn || !isActive(token)) return;
      const choicesVisibleAt = performance.now();

      if (!(await waitUntil(9200))) return;
      setBeatDone(2);

      // Hold both equal choices visible >= 3.3 s before tapping "I can come"
      const choicesHoldDone = Math.max(startTime + 11300, choicesVisibleAt + 3300);
      if (!(await waitMs(Math.max(0, choicesHoldDone - performance.now()), token))) return;
      if (!(await clickTestId(rightRef, 'friend-yes', token))) return;

      const [guidanceEl, sendChatEl] = await Promise.all([
        waitForSelector(rightRef, '[data-testid="friend-guidance"]', token, 10000, false, true),
        waitForSelector(rightRef, '[data-testid="send-in-chat"]', token, 10000, true, true),
      ]);
      if (!guidanceEl || !sendChatEl || !isActive(token)) return;
      const guidanceVisibleAt = performance.now();

      // Hold selected reply + two-line guidance >= 2.8 s before chat replaces it
      const guidanceHoldDone = Math.max(startTime + 14500, guidanceVisibleAt + 2800);
      if (!(await waitMs(Math.max(0, guidanceHoldDone - performance.now()), token))) return;
      if (!(await clickTestId(rightRef, 'send-in-chat', token))) return;

      // Beat 3 (14500–18300 ms): "Her friend replies in chat." — reply lands on BOTH phones; hold >= 3.5 s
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

      if (!(await waitMs(700, token))) return;
      setBeatDone(3);

      // Hold reply visible on BOTH phones >= 3.5 s BEFORE tapping "My friend is coming"
      const replyHoldDone = Math.max(startTime + 18300, replyBothVisibleAt + 3500);
      if (!(await waitMs(Math.max(0, replyHoldDone - performance.now()), token))) return;

      // Beat 4 (18300–23800 ms): Doorway beat — hold "Cher, got a minute?" + friend waiting outside 4B (5.5 s)
      if (!(await clickFirstTestId(leftRef, ['friend-coming', 'next-door'], token))) return;
      if (!(await waitForSelector(leftRef, '[data-testid="walked-in"]', token))) return;
      setBeat(4);
      syncFlagsRef.current.doorwaySent = true;
      postToFriend('doorway-wait', activeRunId);

      const [waitSceneEl, waitBubbleEl] = await Promise.all([
        waitForSelector(rightRef, '[data-testid="friend-wait-scene"]', token, 10000, false, true),
        waitForSelector(rightRef, '[data-testid="friend-wait-bubble"]', token, 10000, false, true),
      ]);
      if (!waitSceneEl || !waitBubbleEl || !isActive(token)) return;
      const doorwayShownAt = performance.now();

      // Wait for smooth chat collapse (380ms) to finish before signalling beatDone(4)
      const beat4Settle = Math.max(startTime + 20500, doorwayShownAt + 500);
      if (!(await waitMs(Math.max(0, beat4Settle - performance.now()), token))) return;
      setBeatDone(4);
      if (!(await waitUntil(23800))) return;

      // Beat 5 (23800–28600 ms): Drop the plate — impact + CLANG! own first 700ms;
      // reflection, secondary actions, friend's thank-you + Two iced Milos reveal at impact + 700ms.
      setBeat(5);
      if (!(await clickTestId(leftRef, 'walked-in', token))) return;
      const impactAt = await waitForClangImpact(token, activeRunId);
      if (impactAt === null) return;

      // Capture right after impact while CLANG! + cracked plate own the beat (before reveal at +700ms)
      if (!(await waitMs(120, token))) return;
      setBeatDone(5);

      // Wait until impact + 700ms for friend's thank-you + Milo moment to arrive
      const postImpactRemaining = Math.max(0, impactAt + CLANG_FRIEND_DELAY_MS - performance.now());
      if (!(await waitMs(postImpactRemaining, token))) return;
      if (!(await waitForSelector(rightRef, '[data-testid="friend-milo-moment"]', token))) return;

      if (!(await waitUntil(28600))) return;

      // Beat 6 (28600–34500 ms): Tap rating-3 -> switch caption to "Fictional example: 8 → 3" ON tap; hold ~5.9 s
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

      if (!(await waitUntil(29800))) return;
      setBeatDone(6);
      if (!(await waitUntil(34500))) return;

      if (isActive(token)) {
        setPlaying(false);
      }
    },
    [
      canReusePositionedIframes,
      clearPendingClangTimer,
      clickFirstTestId,
      clickTestId,
      confirmSendAndWaitPass,
      enableSoundInLiveRequester,
      ensureBuiltPass,
      ensureElementVisibleInScroll,
      ensureVisibleAboveFooter,
      isActive,
      mintRunId,
      postToFriend,
      remountForRun,
      unlockRequesterAudio,
      waitForAny,
      waitForClangImpact,
      waitForSelector,
      waitIframesReady,
      waitMs,
    ],
  );

  const handleStartWithSound = useCallback(() => {
    unlockRequesterAudio();
    void play({ enableSound: true });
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
      void jumpToBeat(initialBeat, token);
      return () => {
        runTokenRef.current += 1;
      };
    }

    if (autoplay) {
      const timer = window.setTimeout(() => {
        void play();
      }, 200);
      return () => {
        window.clearTimeout(timer);
        runTokenRef.current += 1;
      };
    }

    if (hasStartedRunRef.current) {
      reset();
    }

    return () => {
      runTokenRef.current += 1;
    };
  }, [autoplay, hashKey, initialBeat, jumpToBeat, play, reset]);

  // Interactive mode (no ?autoplay=1): pre-position requester phone on the built pass
  // whenever fresh iframes mount while waiting for "Start demo with sound".
  useEffect(() => {
    if (autoplay || initialBeat !== null || hasStarted || playing) return;
    const token = ++runTokenRef.current;
    const expectedRunId = runId;
    void (async () => {
      if (!(await waitIframesReady(token, expectedRunId))) return;
      await ensureBuiltPass(token);
    })();
    return () => {
      if (runTokenRef.current === token) {
        runTokenRef.current += 1;
      }
    };
  }, [autoplay, ensureBuiltPass, hasStarted, initialBeat, playing, runId, waitIframesReady]);

  const caption = BEAT_CAPTIONS[beat] ?? BEAT_CAPTIONS[1];
  const innerW = Math.round(PHONE_W * phoneScale);
  const innerH = Math.round(PHONE_H * phoneScale);
  const bezelW = innerW + BEZEL_BORDER * 2;
  const bezelH = innerH + BEZEL_BORDER * 2;
  const encodedRun = encodeURIComponent(runId);
  const leftSrc = `/?demo=1&clean=1&stage=1${soundOn ? '&sound=1' : ''}&run=${encodedRun}#/`;
  const rightSrc = `/?demo=1&clean=1&stage=1&run=${encodedRun}#/friend`;

  const showStartButton = reserveTopBar && !hasStarted && !playing;
  const showResetButton = !clean && hasStarted;

  return (
    <div
      className={`stage-page${reserveTopBar ? ' has-topbar' : ''}`}
      data-stage-root=""
      data-run-id={runId}
      data-opening-ready={openingReady ? '1' : '0'}
      data-beat={beat}
      data-beat-done={beatDone}
    >
      {reserveTopBar ? (
        <header className="stage-topbar">
          <span className="stage-demo-label is-inline">Dramatised demo</span>
          <div className="stage-topbar-center">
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
          </div>
          <span className="stage-topbar-spacer" aria-hidden="true" />
        </header>
      ) : (
        <span className="stage-demo-label">Dramatised demo</span>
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
                key={`left-${runId}`}
                ref={leftRef}
                className={`stage-iframe${openingReady ? '' : ' is-preparing'}`}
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
                key={`right-${runId}`}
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
