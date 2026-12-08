import { useState } from 'react';
import { Pango } from '../pango/Pango';
import './friend.css';

const MOVES = [
  'Sit beside them or walk them to the door',
  "Don't peek or quiz",
  'Mark the win, then kopi',
] as const;

const REPLIES = {
  yes: 'I can come. Where should we meet?',
  no: "I can't come today.",
} as const;

interface WingmanCardScreenProps {
  demo: boolean;
  incomingPass: boolean;
  inAppPreview: boolean;
  stageMode?: boolean;
  onReply: (yes: boolean) => void;
  onSendInChat?: (yes: boolean) => void;
  onBackToChat?: () => void;
  onOpenSafety: () => void;
  onBackToPass?: () => void;
  onNextDoor?: () => void;
}

function CheckIcon() {
  return (
    <svg
      className="friend-check-icon"
      width="17"
      height="17"
      viewBox="0 0 20 20"
      aria-hidden="true"
    >
      <path
        d="M4 10.5l4 4 8-9"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function WingmanCardScreen({
  demo,
  incomingPass: _incomingPass,
  inAppPreview,
  stageMode = false,
  onReply,
  onSendInChat,
  onBackToChat,
  onOpenSafety,
  onBackToPass,
  onNextDoor,
}: WingmanCardScreenProps) {
  const [choice, setChoice] = useState<'yes' | 'no' | null>(null);
  const [copied, setCopied] = useState(false);

  const handleChoose = (picked: 'yes' | 'no') => {
    setChoice(picked);
    setCopied(false);
    if (!stageMode || !onSendInChat) {
      onReply(picked === 'yes');
    }
  };

  const replyText = choice ? REPLIES[choice] : '';
  const waReplyUrl = `https://wa.me/?text=${encodeURIComponent(replyText)}`;
  const tgReplyUrl = `https://t.me/share/url?text=${encodeURIComponent(replyText)}`;

  const handleCopyReply = () => {
    if (!replyText) return;
    setCopied(true);
    try {
      void navigator.clipboard?.writeText(replyText).catch(() => {
        // Clipboard may be unavailable in headless or restricted contexts
      });
    } catch {
      // Ignore synchronous clipboard errors
    }
  };

  const handleSendInChat = () => {
    if (stageMode && onSendInChat && choice) {
      onSendInChat(choice === 'yes');
    }
  };

  const showBackToChat = Boolean(stageMode && onBackToChat);

  return (
    <section className="friend-screen" aria-label="Friend's +1 Pass card">
      <div className={`friend-topbar${showBackToChat ? ' has-back' : ''}`}>
        {showBackToChat && (
          <button
            type="button"
            className="friend-back-btn"
            data-testid="back"
            onClick={onBackToChat}
          >
            &larr; Chat
          </button>
        )}
        <button
          type="button"
          className="friend-urgent-btn"
          onClick={onOpenSafety}
        >
          Need urgent help now?
        </button>
      </div>

      <div className="friend-head">
        <span className="friend-kicker">+1 Pass</span>
        <h1 className="friend-title">A friend asked for company</h1>
      </div>

      <div className="friend-pango-wrap">
        <Pango pose="wingman" size={240} />
      </div>

      <div className="friend-moves-card">
        <ol className="friend-moves-list">
          {MOVES.map((move, index) => (
            <li key={move} className="friend-move-row">
              <span className="friend-move-num">{index + 1}</span>
              <span>{move}</span>
            </li>
          ))}
        </ol>
        <p className="friend-guard-line">You&apos;re a friend, not their counsellor.</p>
      </div>

      <div className="friend-choice-block">
        <div className="friend-choice-row" role="group" aria-label="Your reply">
          <button
            type="button"
            className="friend-choice-btn"
            data-testid="friend-yes"
            aria-pressed={choice === 'yes'}
            onClick={() => handleChoose('yes')}
          >
            {choice === 'yes' && <CheckIcon />}
            <span>I can come</span>
          </button>
          <button
            type="button"
            className="friend-choice-btn"
            data-testid="friend-no"
            aria-pressed={choice === 'no'}
            onClick={() => handleChoose('no')}
          >
            {choice === 'no' && <CheckIcon />}
            <span>I can&apos;t today</span>
          </button>
        </div>
        <p className="friend-equal-note">No explanation needed.</p>
      </div>

      <div className="friend-reply-slot" aria-live="polite">
        {choice && (
          <div className="friend-reply-card" data-testid="friend-reply-card">
            <p className="friend-reply-text">&ldquo;{replyText}&rdquo;</p>

            {stageMode && onSendInChat ? (
              <button
                type="button"
                className="friend-action-primary"
                data-testid="send-in-chat"
                onClick={handleSendInChat}
              >
                Send in chat
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className={`friend-action-primary${copied ? ' is-copied' : ''}`}
                  data-testid="copy-reply"
                  onClick={handleCopyReply}
                >
                  {copied ? 'Copied. Paste it in your chat.' : 'Copy reply'}
                </button>
                <div className="friend-share-row">
                  <a
                    className="friend-share-link"
                    href={waReplyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={demo ? (e) => e.preventDefault() : undefined}
                  >
                    Open WhatsApp
                  </a>
                  <a
                    className="friend-share-link"
                    href={tgReplyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={demo ? (e) => e.preventDefault() : undefined}
                  >
                    Open Telegram
                  </a>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {inAppPreview && (onBackToPass || onNextDoor) && (
        <div className="friend-preview-nav">
          {onBackToPass && (
            <button
              type="button"
              className="friend-preview-link"
              onClick={onBackToPass}
            >
              Back to pass
            </button>
          )}
          {onNextDoor && (
            <button
              type="button"
              className="friend-preview-link"
              data-testid="next-door"
              onClick={onNextDoor}
            >
              Next: the door
            </button>
          )}
        </div>
      )}
    </section>
  );
}
