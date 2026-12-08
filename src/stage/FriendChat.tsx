import { useEffect, useState } from 'react';
import { subscribeEvents } from '../store';
import { MiloMoment } from './MiloMoment';
import './stage.css';

const CHAT_REPLIES = {
  yes: 'I can come. Where should we meet?',
  no: "I can't come today.",
} as const;

// Persists across card open/close within a single iframe load; resets on iframe reload or new pass
let sessionWalkedIn = false;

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
  const [walkedInState, setWalkedInState] = useState<boolean>(() => sessionWalkedIn);

  useEffect(() => {
    return subscribeEvents((ev) => {
      if (ev.type === 'walked-in') {
        sessionWalkedIn = true;
        setWalkedInState(true);
      } else if (ev.type === 'pass-sent') {
        sessionWalkedIn = false;
        setWalkedInState(false);
      }
    });
  }, []);

  const showClangMoment = (walkedInProp ?? walkedInState) && replyChoice !== false;

  return (
    <div className="friend-chat" data-testid="friend-chat">
      <header className="friend-chat-header">
        <span className="friend-chat-avatar" aria-hidden="true">
          M
        </span>
        <span className="friend-chat-name">Mei</span>
      </header>

      <div className="friend-chat-thread" aria-live="polite">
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
