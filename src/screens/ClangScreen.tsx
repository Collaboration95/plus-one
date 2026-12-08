import { useEffect, useRef, useState } from 'react';
import type { StepId } from '../llm';
import { Pango, type ClangPhase } from '../pango/Pango';
import { playClang, unlockAudio } from '../sound';
import { isExplicitSoundMode } from '../store';
import './door.css';

export interface ClangScreenProps {
  solo?: boolean;
  passSent?: boolean;
  step?: StepId;
  guessed: number | null;
  actual: number | null;
  demo: boolean;
  stageMode?: boolean;
  invitedFriend?: boolean;
  onSelectActual: (value: number) => void;
  onDone: () => void;
}

const RATINGS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

const HOLD_MS = 180;
const DROP_MS = 300;
const POST_IMPACT_HOLD_MS = 700;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getCompletionPill(step: StepId | undefined, solo: boolean): string {
  if (step === 'mindline') return 'You messaged mindline';
  if (step === 'chat') return 'You contacted CHAT';
  if (solo) return 'You did it';
  if (step === 'parent' || step === 'counsellor') return 'Your friend had your back.';
  if (step === 'friend') return 'You reached out.';
  return 'Your friend walked you to the door.';
}

export function ClangScreen({
  solo = false,
  passSent,
  step,
  guessed,
  actual,
  demo,
  invitedFriend,
  onSelectActual,
  onDone,
}: ClangScreenProps) {
  const reduced = prefersReducedMotion();

  const [dropRun, setDropRun] = useState(1);
  const [phase, setPhase] = useState<ClangPhase>(() => (reduced ? 'landed' : 'hold'));
  const [showClangWord, setShowClangWord] = useState(false);
  const [cardVisible, setCardVisible] = useState<boolean>(() => reduced);
  const [cupsVisible, setCupsVisible] = useState<boolean>(() => reduced);
  const [skipped, setSkipped] = useState(false);

  const lastPlayedRunRef = useRef(0);
  const resultSlotRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const isReduced = prefersReducedMotion();
    const isReplay = dropRun > 1;
    const explicitSound = isExplicitSoundMode();

    if (isReduced) {
      setPhase('landed');
      setShowClangWord(false);
      setCardVisible(true);
      setCupsVisible(true);
      if ((isReplay || explicitSound) && lastPlayedRunRef.current !== dropRun) {
        lastPlayedRunRef.current = dropRun;
        playClang();
      }
      return;
    }

    setPhase('hold');
    setShowClangWord(false);
    if (actual === null || isReplay) {
      setCardVisible(false);
      setCupsVisible(false);
    }

    const dropTimer = window.setTimeout(() => {
      setPhase('drop');
    }, HOLD_MS);

    const impactTimer = window.setTimeout(() => {
      setPhase('landed');
      setShowClangWord(true);
      if (lastPlayedRunRef.current !== dropRun) {
        lastPlayedRunRef.current = dropRun;
        playClang();
      }
    }, HOLD_MS + DROP_MS);

    const revealTimer = window.setTimeout(() => {
      setShowClangWord(false);
      setCardVisible(true);
      setCupsVisible(true);
    }, HOLD_MS + DROP_MS + POST_IMPACT_HOLD_MS);

    return () => {
      window.clearTimeout(dropTimer);
      window.clearTimeout(impactTimer);
      window.clearTimeout(revealTimer);
    };
  }, [dropRun]);

  // Also honor explicit Stage 'clang-landed' messages if dispatched to this frame
  useEffect(() => {
    const onMessage = (event: MessageEvent<unknown>) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { source?: string; type?: string } | null;
      if (data?.source === 'plus-one-stage' && data.type === 'clang-landed') {
        setShowClangWord(false);
        setCardVisible(true);
        setCupsVisible(true);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // If a rating is picked (e.g., via automated test or quick tap), ensure card & cups are visible immediately
  useEffect(() => {
    if (actual !== null) {
      setCardVisible(true);
      setCupsVisible(true);
    }
  }, [actual]);

  // On short phones where the reserved result sits below the fold, scroll it cleanly into view
  useEffect(() => {
    if (actual === null || skipped) return;
    const el = resultSlotRef.current;
    if (!el || typeof el.scrollIntoView !== 'function') return;
    const raf = window.requestAnimationFrame(() => {
      el.scrollIntoView({
        behavior: prefersReducedMotion() ? 'instant' : 'smooth',
        block: 'nearest',
      });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [actual, skipped]);

  const handleReplay = () => {
    unlockAudio();
    setDropRun((c) => c + 1);
  };

  const handlePick = (n: number) => {
    setSkipped(false);
    setCardVisible(true);
    setCupsVisible(true);
    onSelectActual(n);
  };

  const handleSkip = () => {
    setSkipped(true);
    setCardVisible(true);
    setCupsVisible(true);
  };

  const didSendPass = passSent ?? invitedFriend ?? !solo;
  const hasGuess = typeof guessed === 'number' && guessed >= 1 && guessed <= 10;
  const showComparison = didSendPass && hasGuess;
  const questionText = didSendPass
    ? 'How awkward did it feel to ask a friend to come with you?'
    : 'How hard was the step?';
  const completionPill = getCompletionPill(step, solo);

  return (
    <section className="screen-body is-spaced clang-screen" aria-label="Drop the plate">
      <div className="clang-scroll">
        <div className="screen-head">
          <span className="status-pill">{completionPill}</span>
          <h1 className="screen-title">Drop the plate</h1>
        </div>

        <div className="screen-center">
        <div
          key={dropRun}
          className="clang-stage"
          data-testid="clang-stage"
          data-clang-phase={phase}
          data-cups-visible={cupsVisible ? 'true' : 'false'}
        >
          <Pango
            pose="win"
            size={280}
            dropping={phase !== 'landed' || showClangWord}
            solo={solo}
            clangPhase={phase}
            showCups={cupsVisible}
          />
          {showClangWord && (
            <span className="clang-word-overlay" data-testid="clang-word" aria-hidden="true">
              CLANG!
            </span>
          )}
        </div>

        <div
          className={`card reflection-card ${cardVisible ? 'is-visible' : 'is-waiting'}`}
          data-testid="reflection-card"
        >
          {showComparison && (
            <span className="reflection-guess">Your guess: {guessed}/10</span>
          )}

          <div className="reflection-head">
            <span className="reflection-question">{questionText}</span>
            <button
              type="button"
              className="skip-btn"
              onClick={handleSkip}
            >
              Skip
            </button>
          </div>

          <div className="rating-grid" role="group" aria-label={questionText}>
            {RATINGS.map((n) => (
              <button
                key={n}
                type="button"
                className="rating-btn"
                data-testid={`rating-${n}`}
                aria-pressed={actual === n}
                onClick={() => handlePick(n)}
              >
                {n}
              </button>
            ))}
          </div>

          <div
            ref={resultSlotRef}
            className={`result-slot${actual !== null && !skipped ? ' is-filled' : ''}`}
          >
            {skipped && actual === null && (
              <p className="equal-note">Skipped. You still took the step.</p>
            )}

            {actual !== null && !skipped && (
              <div className="result-reveal" data-testid="fictional-bars">
                {demo && showComparison && (
                  <span className="fictional-plain">Fictional example</span>
                )}
                <div className="big-result-num" data-testid="big-result">
                  {showComparison ? `${guessed} \u2192 ${actual}` : `${actual}/10`}
                </div>
              </div>
            )}
          </div>
        </div>
        </div>
      </div>

      <div
        className={`clang-actions ${cardVisible ? 'is-visible' : 'is-waiting'}`}
        data-testid="clang-actions"
        data-actions-visible={cardVisible ? 'true' : 'false'}
        aria-hidden={!cardVisible}
        style={{
          opacity: cardVisible ? 1 : 0,
          pointerEvents: cardVisible ? 'auto' : 'none',
          transition: reduced ? 'none' : 'opacity 280ms ease',
        }}
      >
        <button
          type="button"
          className="btn btn-secondary"
          data-testid="clang"
          tabIndex={cardVisible ? undefined : -1}
          onClick={handleReplay}
        >
          Replay clang
        </button>
        <button
          type="button"
          className="btn btn-mint"
          tabIndex={cardVisible ? undefined : -1}
          onClick={onDone}
        >
          Choose another step
        </button>
      </div>
    </section>
  );
}
