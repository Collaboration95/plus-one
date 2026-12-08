import { useEffect, useRef, useState } from 'react';
import { readQueryFlag, subscribeEvents } from '../store';
import { FriendWaitScene } from './FriendWaitScene';
import { MiloMoment } from './MiloMoment';
import './stage.css';
import './in-frame.css';

const CHAT_REPLIES = {
  yes: 'I can come. Where should we meet?',
  no: "I can't come today.",
} as const;

export const STAGE_MSG_SOURCE = 'plus-one-stage';

export type StageFriendMessage =
  | { source: typeof STAGE_MSG_SOURCE; type: 'doorway-wait'; runId?: string }
  | { source: typeof STAGE_MSG_SOURCE; type: 'clang-landed'; runId?: string }
  | { source: typeof STAGE_MSG_SOURCE; type: 'reset-stage'; runId?: string };

// Persist across card open/close within a single iframe load & run; reset on reload, run change, or new pass
let sessionRunId: string | null = null;
let sessionWaitingOutside = false;
let sessionClangLanded = false;

function normalizeRunId(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function getLocalRunId(): string | null {
  return normalizeRunId(readQueryFlag('run'));
}

interface FriendChatProps {
  incomingPass: boolean;
  passMessage: string;
  replyChoice: boolean | null;
  walkedIn?: boolean;
  onOpenCard: () => void;
}

const CHAT_TRIM_MS = 380;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function FriendChat({
  incomingPass,
  passMessage,
  replyChoice,
  walkedIn: walkedInProp,
  onOpenCard,
}: FriendChatProps) {
  const localRunId = getLocalRunId();
  if (sessionRunId !== localRunId) {
    sessionRunId = localRunId;
    sessionWaitingOutside = false;
    sessionClangLanded = false;
  }

  const [waitingOutside, setWaitingOutside] = useState<boolean>(() =>
    incomingPass ? sessionWaitingOutside : false,
  );
  const [clangLanded, setClangLanded] = useState<boolean>(() =>
    incomingPass ? sessionClangLanded : false,
  );
  const threadRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const inIframe = typeof window !== 'undefined' && window.parent !== window;
    const expectedRunId = getLocalRunId();
    let fallbackTimer: number | null = null;

    const unsub = subscribeEvents((ev) => {
      if (ev.type === 'pass-sent') {
        if (fallbackTimer !== null) {
          window.clearTimeout(fallbackTimer);
          fallbackTimer = null;
        }
        sessionRunId = expectedRunId;
        sessionWaitingOutside = false;
        sessionClangLanded = false;
        setWaitingOutside(false);
        setClangLanded(false);
      } else if (ev.type === 'walked-in' && !inIframe) {
        // Standalone non-stage fallback: HOLD_MS (180) + DROP_MS (300) + post-impact CLANG hold (700) = 1180ms
        fallbackTimer = window.setTimeout(() => {
          sessionRunId = expectedRunId;
          sessionClangLanded = true;
          setClangLanded(true);
        }, 1180);
      }
    });

    const onMessage = (event: MessageEvent<unknown>) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as Partial<StageFriendMessage> | null;
      if (!data || data.source !== STAGE_MSG_SOURCE) return;

      const msgRunId = normalizeRunId(data.runId);
      if (expectedRunId !== msgRunId) return;

      if (data.type === 'doorway-wait') {
        sessionRunId = expectedRunId;
        sessionWaitingOutside = true;
        setWaitingOutside(true);
      } else if (data.type === 'clang-landed') {
        sessionRunId = expectedRunId;
        sessionWaitingOutside = true;
        sessionClangLanded = true;
        setWaitingOutside(true);
        setClangLanded(true);
      } else if (data.type === 'reset-stage') {
        sessionRunId = expectedRunId;
        sessionWaitingOutside = false;
        sessionClangLanded = false;
        setWaitingOutside(false);
        setClangLanded(false);
      }
    };

    window.addEventListener('message', onMessage);
    return () => {
      unsub();
      window.removeEventListener('message', onMessage);
      if (fallbackTimer !== null) {
        window.clearTimeout(fallbackTimer);
      }
    };
  }, []);

  // Only show replies and downstream beats after this run's pass-sent has landed
  const showReply = incomingPass && replyChoice !== null;
  const showWaitMoment = showReply && waitingOutside && replyChoice !== false;
  const showClangMoment = showReply && (walkedInProp ?? clangLanded) && replyChoice !== false;

  const shouldCollapseInvite = showWaitMoment || showClangMoment;
  const shouldCollapseDoorway = showClangMoment;

  const [inviteTrimmed, setInviteTrimmed] = useState<boolean>(() => shouldCollapseInvite);
  const [doorwayTrimmed, setDoorwayTrimmed] = useState<boolean>(() => shouldCollapseDoorway);

  useEffect(() => {
    if (!shouldCollapseInvite) {
      setInviteTrimmed(false);
      return;
    }
    if (inviteTrimmed) return;
    if (prefersReducedMotion()) {
      setInviteTrimmed(true);
      return;
    }
    const timer = window.setTimeout(() => {
      setInviteTrimmed(true);
    }, CHAT_TRIM_MS);
    return () => window.clearTimeout(timer);
  }, [shouldCollapseInvite, inviteTrimmed]);

  useEffect(() => {
    if (!shouldCollapseDoorway) {
      setDoorwayTrimmed(false);
      return;
    }
    if (doorwayTrimmed) return;
    if (prefersReducedMotion()) {
      setDoorwayTrimmed(true);
      return;
    }
    const timer = window.setTimeout(() => {
      setDoorwayTrimmed(true);
    }, CHAT_TRIM_MS);
    return () => window.clearTimeout(timer);
  }, [shouldCollapseDoorway, doorwayTrimmed]);

  const renderInviteSlot = !inviteTrimmed;
  const renderDoorwaySlot = showReply && !doorwayTrimmed;
  const showWaitBubble = showWaitMoment || showClangMoment;
  const isTransitioning =
    (shouldCollapseInvite && !inviteTrimmed) || (shouldCollapseDoorway && !doorwayTrimmed);

  useEffect(() => {
    const el = threadRef.current;
    if (!el) return;
    if (showWaitMoment || showClangMoment) {
      el.scrollTop = 0;
    } else {
      el.scrollTop = el.scrollHeight;
    }
  }, [incomingPass, replyChoice, showWaitMoment, showClangMoment, inviteTrimmed, doorwayTrimmed]);

  return (
    <div className="friend-chat" data-testid="friend-chat">
      <header className="friend-chat-header">
        <span className="friend-chat-avatar" aria-hidden="true">
          M
        </span>
        <span className="friend-chat-name">Mei</span>
      </header>

      <div
        className={`friend-chat-thread${isTransitioning ? ' is-transitioning' : ''}`}
        ref={threadRef}
        aria-live="polite"
      >
        {renderInviteSlot && (
          <div
            className={`friend-chat-trim-slot${shouldCollapseInvite ? ' is-collapsing' : ''}`}
          >
            <div className="friend-chat-trim-inner">
              <span className="friend-chat-date">Today</span>

              {incomingPass && (
                <div
                  className="friend-chat-bubble is-incoming"
                  data-testid="friend-incoming-pass"
                >
                  <p className="friend-chat-text">{passMessage}</p>
                  <button
                    type="button"
                    className="friend-chat-tile"
                    data-testid="open-pass-tile"
                    onClick={onOpenCard}
                  >
                    <span className="link-preview-mark" aria-hidden="true">
                      +1
                    </span>
                    <span className="friend-chat-tile-copy">
                      <span className="link-preview-title">+1 Pass</span>
                      <span className="link-preview-sub">An invitation for you</span>
                    </span>
                    <svg
                      className="friend-chat-tile-arrow"
                      width="18"
                      height="18"
                      viewBox="0 0 20 20"
                      aria-hidden="true"
                    >
                      <path
                        d="M7.5 4.5L13 10l-5.5 5.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {renderDoorwaySlot && (
          <div
            className={`friend-chat-trim-slot${shouldCollapseDoorway ? ' is-collapsing' : ''}`}
          >
            <div className="friend-chat-trim-inner">
              <div
                className={`friend-chat-bubble is-outgoing${replyChoice ? ' is-yes' : ''}`}
                data-testid="friend-outgoing-reply"
              >
                <p className="friend-chat-text">
                  {replyChoice ? CHAT_REPLIES.yes : CHAT_REPLIES.no}
                </p>
              </div>

              {showWaitMoment && (
                <div
                  className="friend-wait-card friend-chat-pop"
                  data-testid="friend-wait-scene"
                >
                  <FriendWaitScene />
                </div>
              )}
            </div>
          </div>
        )}

        {(showWaitBubble || showClangMoment) && (
          <div className="friend-chat-tail">
            {showWaitBubble && (
              <div
                className="friend-chat-bubble is-outgoing is-yes friend-chat-pop"
                data-testid="friend-wait-bubble"
              >
                <p className="friend-chat-text">I&apos;ll wait here.</p>
              </div>
            )}

            {showClangMoment && (
              <>
                <div
                  className="friend-chat-bubble is-incoming friend-chat-pop"
                  data-testid="friend-done-bubble"
                >
                  <p className="friend-chat-text">Done. Thanks for coming.</p>
                </div>

                <div
                  className="friend-milo-card friend-chat-pop"
                  data-testid="friend-milo-moment"
                >
                  <MiloMoment />
                  <span className="friend-milo-label">Two iced Milos</span>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <div className="friend-chat-composer" aria-hidden="true">
        <div className="friend-chat-input-pill">Message</div>
      </div>
    </div>
  );
}
