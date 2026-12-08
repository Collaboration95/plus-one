import type { StepId } from '../llm';
import { Pango } from '../pango/Pango';
import { CheckIcon } from '../components/CheckIcon';
import {
  buildPassMessage,
  buildTelegramShareUrl,
  buildWhatsAppShareUrl,
  CHIPS,
  FRIEND_REPLIES,
  isRemoteRung,
  type ChipId,
} from '../script';

export type PassStage = 'edit' | 'confirm' | 'sent';

interface BuildPassScreenProps {
  step: StepId;
  chips: ChipId[];
  includeLink: boolean;
  stage: PassStage;
  demo: boolean;
  stageMode?: boolean;
  friendReply: boolean | null;
  onToggleChip: (chip: ChipId) => void;
  onToggleIncludeLink: () => void;
  onOpenShare: () => void;
  onOpenSafety: () => void;
  onConfirmSent: () => void;
  onBackToPass: () => void;
  onFriendComing: () => void;
  onSolo: () => void;
  onAskAnother: () => void;
  onCancel: () => void;
}

export function BuildPassScreen({
  step,
  chips,
  includeLink,
  stage,
  demo,
  stageMode = false,
  friendReply,
  onToggleChip,
  onToggleIncludeLink,
  onOpenShare,
  onOpenSafety,
  onConfirmSent,
  onBackToPass,
  onFriendComing,
  onSolo,
  onAskAnother,
  onCancel,
}: BuildPassScreenProps) {
  const message = buildPassMessage(chips, step);
  const visibleChips = isRemoteRung(step)
    ? CHIPS.filter((chip) => chip.id !== 'door')
    : CHIPS;
  const waUrl = buildWhatsAppShareUrl(message, includeLink);
  const tgUrl = buildTelegramShareUrl(message, includeLink);

  const handleShare = (url: string) => {
    if (!demo) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
    onOpenShare();
  };

  if (stage === 'confirm') {
    return (
      <section className="screen-body is-spaced" aria-label="Did you send it?">
        <div className="screen-head">
          <h1 className="screen-title">Did you send it?</h1>
        </div>

        <div className="screen-center">
          <div className="pango-slot is-confirm">
            <Pango pose="wingman" size={210} />
          </div>

          <div className="card">
            <p className="preview-quote">&ldquo;{message}&rdquo;</p>
          </div>
        </div>

        <div className="actions-stack pass-sent-actions">
          <button
            type="button"
            className="btn btn-primary"
            data-testid="sent-confirm"
            onClick={onConfirmSent}
          >
            I sent it
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            data-testid="sent-back"
            onClick={onBackToPass}
          >
            Back to my pass
          </button>
        </div>
      </section>
    );
  }

  if (stage === 'sent') {
    const declined = friendReply === false;
    const waitingForReply = stageMode && friendReply === null;

    return (
      <section className="screen-body is-spaced" aria-label="Pass sent">
        <div className="screen-head">
          <h1 className="screen-title">Pass sent</h1>
        </div>

        <div className="screen-center">
          <div className="pango-slot is-wingman">
            <Pango pose="wingman" size={260} />
          </div>

          <div className="card">
            <p className="preview-quote">Their reply comes in your chat.</p>
            {friendReply !== null && (
              <div
                className={`chat-bubble${friendReply ? '' : ' is-declined'}`}
                data-testid="requester-friend-reply"
                aria-live="polite"
              >
                <span className="chat-bubble-from">Friend</span>
                <span className="chat-bubble-text">
                  {friendReply ? FRIEND_REPLIES.yes : FRIEND_REPLIES.no}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="actions-stack pass-sent-actions">
          {declined ? (
            <>
              <button
                type="button"
                className="btn btn-primary"
                data-testid="go-solo"
                onClick={onSolo}
              >
                Continue on my own
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                data-testid="ask-another"
                onClick={onAskAnother}
              >
                Ask another friend
              </button>
            </>
          ) : waitingForReply ? (
            <>
              <div
                className="waiting-reply-row"
                data-testid="waiting-for-reply"
                role="status"
                aria-live="polite"
              >
                Waiting for a reply…
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                data-testid="go-solo"
                onClick={onSolo}
              >
                Continue on my own
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-primary"
                data-testid="friend-coming"
                onClick={onFriendComing}
              >
                My friend is coming
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                data-testid="go-solo"
                onClick={onSolo}
              >
                Continue on my own
              </button>
            </>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="screen-body is-spaced pass-edit-screen" aria-label="Your +1 Pass">
      <div className="pass-edit-scroll">
        <div className="screen-head pass-edit-head">
          <button
            type="button"
            className="urgent-link"
            data-testid="urgent-help"
            onClick={onOpenSafety}
          >
            Need urgent help now?
          </button>
          <h1 className="screen-title">Your +1 Pass</h1>
        </div>

        <div className="pass-group">
          <div className="section-caption">
            <span>Message</span>
          </div>
          <div className="card" data-testid="pass-preview" aria-live="polite">
            <p className="pass-message-quote">&ldquo;{message}&rdquo;</p>
          </div>
        </div>

        <div className="chip-group" role="group" aria-label="Boundary chips">
          {visibleChips.map((chip) => {
            const active = chips.includes(chip.id);
            return (
              <button
                key={chip.id}
                type="button"
                className="chip"
                data-testid={chip.testId}
                aria-pressed={active}
                onClick={() => onToggleChip(chip.id)}
              >
                {active && <CheckIcon size={15} />}
                <span>{chip.label}</span>
              </button>
            );
          })}
        </div>

        <div className="link-tile-card">
          <div className="toggle-row">
            <span className="toggle-label" id="include-link-label">
              Add card link
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={includeLink}
              aria-labelledby="include-link-label"
              className="switch-btn"
              onClick={onToggleIncludeLink}
            >
              <span className="switch-track">
                <span className="switch-knob" />
              </span>
            </button>
          </div>

          {includeLink && (
            <div className="link-preview-tile">
              <span className="link-preview-mark" aria-hidden="true">
                +1
              </span>
              <div>
                <div className="link-preview-title">+1 Pass</div>
                <div className="link-preview-sub">An invitation for you</div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="actions-stack pass-edit-actions">
        <button
          type="button"
          className="btn btn-primary"
          data-testid="send-whatsapp"
          onClick={() => handleShare(waUrl)}
        >
          Open WhatsApp
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          data-testid="send-telegram"
          onClick={() => handleShare(tgUrl)}
        >
          Open Telegram
        </button>
        <div className="link-row">
          <button type="button" className="text-link" onClick={onSolo}>
            Continue on my own
          </button>
          <button type="button" className="text-link" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </section>
  );
}
