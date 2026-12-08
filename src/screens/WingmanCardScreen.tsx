import { useState } from 'react';
import { Pango } from '../pango/Pango';
import { FRIEND_MOVES, FRIEND_REPLIES } from '../script';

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

export function WingmanCardScreen({
  demo,
  incomingPass,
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
  const [replySent, setReplySent] = useState(false);

  const handleChoose = (picked: 'yes' | 'no') => {
    setChoice(picked);
    setReplySent(false);
    if (!stageMode || !onSendInChat) {
      onReply(picked === 'yes');
    }
  };

  const replyText = choice ? FRIEND_REPLIES[choice] : '';
  const waReplyUrl = `https://wa.me/?text=${encodeURIComponent(replyText)}`;

  const handleSendInChat = () => {
    if (stageMode && onSendInChat && choice) {
      setReplySent(true);
      onSendInChat(choice === 'yes');
      return;
    }
    if (!demo) {
      window.open(waReplyUrl, '_blank', 'noopener,noreferrer');
    }
    setReplySent(true);
  };

  return (
    <section className="screen-body is-spaced" aria-label="Friend's Wingman card">
      <div className="screen-head">
        <button type="button" className="urgent-link" onClick={onOpenSafety}>
          Need urgent help now?
        </button>
        {stageMode && onBackToChat ? (
          <button
            type="button"
            className="text-link"
            style={{ fontSize: '12.5px', padding: '1px 6px' }}
            onClick={onBackToChat}
          >
            &larr; Back to chat
          </button>
        ) : (
          <span className="role-label">Friend&apos;s phone</span>
        )}
        <h1 className="screen-title">Your 3 wingman moves</h1>
      </div>

      <div className="screen-center">
        <div className="pango-slot">
          <Pango pose="wingman" size={96} />
        </div>

        {incomingPass && !stageMode && (
          <div className="incoming-banner" aria-live="polite">
            New +1 Pass in your chat
          </div>
        )}

        <div className="card">
          <ol className="moves-list">
            {FRIEND_MOVES.map((move, index) => (
              <li key={move} className="move-row">
                <span className="move-num">{index + 1}</span>
                <span>{move}</span>
              </li>
            ))}
          </ol>
          <p className="friend-guard">You&apos;re a friend, not their counsellor.</p>
        </div>
      </div>

      <div className="actions-stack">
        <div className="btn-row">
          <button
            type="button"
            className="btn btn-mint"
            data-testid="friend-yes"
            aria-pressed={choice === 'yes'}
            onClick={() => handleChoose('yes')}
          >
            I can come
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            data-testid="friend-no"
            aria-pressed={choice === 'no'}
            onClick={() => handleChoose('no')}
          >
            I can&apos;t today
          </button>
        </div>

        <p className="equal-note">No explanation needed.</p>

        {choice && (
          <div className="reply-ready-card" aria-live="polite">
            <p className="reply-ready-text">&ldquo;{replyText}&rdquo;</p>
            {replySent ? (
              <p className="status-pill" style={{ alignSelf: 'center' }}>
                Reply ready
              </p>
            ) : (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                data-testid="send-in-chat"
                onClick={handleSendInChat}
              >
                Send in chat
              </button>
            )}
          </div>
        )}

        {inAppPreview && (
          <div className="link-row">
            {onBackToPass && (
              <button type="button" className="text-link" onClick={onBackToPass}>
                Back to pass
              </button>
            )}
            {onNextDoor && (
              <button
                type="button"
                className="text-link"
                data-testid="next-door"
                onClick={onNextDoor}
              >
                Next: the door
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
