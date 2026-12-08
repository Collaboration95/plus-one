import { useEffect, useRef, useState } from 'react';
import { subscribeEvents } from '../store';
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
  | { source: typeof STAGE_MSG_SOURCE; type: 'doorway-wait' }
  | { source: typeof STAGE_MSG_SOURCE; type: 'clang-landed' }
  | { source: typeof STAGE_MSG_SOURCE; type: 'reset-stage' };

// Persist across card open/close within a single iframe load; reset on iframe reload or new pass
let sessionWaitingOutside = false;
let sessionClangLanded = false;

interface FriendChatProps {
  incomingPass: boolean;
  passMessage: string;
  replyChoice: boolean | null;
  walkedIn?: boolean;
  onOpenCard: () => void;
}

export function FriendChat({
  incomingPass,
  passMessage,
  replyChoice,
  walkedIn: walkedInProp,
  onOpenCard,
}: FriendChatProps) {
  const [waitingOutside, setWaitingOutside] = useState<boolean>(() => sessionWaitingOutside);
  const [clangLanded, setClangLanded] = useState<boolean>(() => sessionClangLanded);
  const threadRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const inIframe = typeof window !== 'undefined' && window.parent !== window;
    let fallbackTimer: number | null = null;

    const unsub = subscribeEvents((ev) => {
      if (ev.type === 'pass-sent') {
        if (fallbackTimer !== null) {
          window.clearTimeout(fallbackTimer);
          fallbackTimer = null;
        }
        sessionWaitingOutside = false;
        sessionClangLanded = false;
        setWaitingOutside(false);
        setClangLanded(false);
      } else if (ev.type === 'walked-in' && !inIframe) {
        // Standalone non-stage fallback: match ClangScreen HOLD_MS + DROP_MS (480ms)
        fallbackTimer = window.setTimeout(() => {
          sessionClangLanded = true;
          setClangLanded(true);
        }, 480);
      }
    });

    const onMessage = (event: MessageEvent<unknown>) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as Partial<StageFriendMessage> | null;
      if (!data || data.source !== STAGE_MSG_SOURCE) return;

      if (data.type === 'doorway-wait') {
        sessionWaitingOutside = true;
        setWaitingOutside(true);
      } else if (data.type === 'clang-landed') {
        sessionWaitingOutside = true;
        sessionClangLanded = true;
        setWaitingOutside(true);
        setClangLanded(true);
      } else if (data.type === 'reset-stage') {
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

  const showWaitMoment = waitingOutside && replyChoice !== false;
  const showClangMoment = (walkedInProp ?? clangLanded) && replyChoice !== false;

  useEffect(() => {
    const el = threadRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [incomingPass, replyChoice, showWaitMoment, showClangMoment]);

  return (
    <div className="friend-chat" data-testid="friend-chat">
      <header className="friend-chat-header">
        <span className="friend-chat-avatar" aria-hidden="true">
          M
        </span>
        <span className="friend-chat-name">Mei</span>
      </header>

      <div className="friend-chat-thread" ref={threadRef} aria-live="polite">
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

        {replyChoice !== null && (
          <div
            className={`friend-chat-bubble is-outgoing${replyChoice ? ' is-yes' : ''}`}
            data-testid="friend-outgoing-reply"
          >
            <p className="friend-chat-text">
              {replyChoice ? CHAT_REPLIES.yes : CHAT_REPLIES.no}
            </p>
          </div>
        )}

        {showWaitMoment && (
          <>
            <div
              className="friend-wait-card friend-chat-pop"
              data-testid="friend-wait-scene"
            >
              <FriendWaitScene />
            </div>

            <div
              className="friend-chat-bubble is-outgoing is-yes friend-chat-pop"
              data-testid="friend-wait-bubble"
            >
              <p className="friend-chat-text">I&apos;ll wait here.</p>
            </div>
          </>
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

      <div className="friend-chat-composer" aria-hidden="true">
        <div className="friend-chat-input-pill">Message</div>
      </div>
    </div>
  );
}
