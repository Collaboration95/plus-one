import { Pango } from '../pango/Pango';
import {
  buildPassMessage,
  buildTelegramShareUrl,
  buildWhatsAppShareUrl,
  CHIPS,
  FRIEND_REPLIES,
  type ChipId,
} from '../script';

interface BuildPassScreenProps {
  chips: ChipId[];
  includeLink: boolean;
  sent: boolean;
  demo: boolean;
  friendReply: boolean | null;
  onToggleChip: (chip: ChipId) => void;
  onToggleIncludeLink: () => void;
  onSend: () => void;
  onEditPass: () => void;
  onSeeCard: () => void;
  onNextDoor: () => void;
  onSolo: () => void;
  onCancel: () => void;
  onOpenSafety: () => void;
}

export function BuildPassScreen({
  chips,
  includeLink,
  sent,
  demo,
  friendReply,
  onToggleChip,
  onToggleIncludeLink,
  onSend,
  onEditPass,
  onSeeCard,
  onNextDoor,
  onSolo,
  onCancel,
  onOpenSafety,
}: BuildPassScreenProps) {
  const message = buildPassMessage(chips);
  const waUrl = buildWhatsAppShareUrl(message, includeLink);
  const tgUrl = buildTelegramShareUrl(message, includeLink);

  const handleShare = (url: string) => {
    if (!demo) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
    onSend();
  };

  if (sent) {
    return (
      <section className="screen-body is-spaced" aria-label="Pass sent">
        <div className="screen-head">
          <button type="button" className="urgent-link" onClick={onOpenSafety}>
            Need urgent help now?
          </button>
          <h1 className="screen-title">Pass sent</h1>
        </div>

        <div className="screen-center">
          <div className="pango-slot">
            <Pango pose="wingman" size={124} />
          </div>

          <div className="card">
            <p className="preview-quote">Sent. Their reply comes in your chat.</p>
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

        <div className="actions-stack">
          <button
            type="button"
            className="btn btn-lavender"
            data-testid="see-card"
            onClick={onSeeCard}
          >
            See their card
          </button>
          <button
            type="button"
            className="btn btn-primary"
            data-testid="next-door"
            onClick={onNextDoor}
          >
            Next: the door
          </button>
          <div className="link-row">
            <button type="button" className="text-link" onClick={onEditPass}>
              Edit pass
            </button>
            <button type="button" className="text-link" onClick={onSolo}>
              Continue on my own
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="screen-body is-spaced" aria-label="Build your +1 Pass">
      <div className="screen-head">
        <button type="button" className="urgent-link" onClick={onOpenSafety}>
          Need urgent help now?
        </button>
        <h1 className="screen-title">Build your +1 Pass</h1>
      </div>

      <div className="pango-slot">
        <Pango pose="armoured" size={76} />
      </div>

      <div className="chip-group" role="group" aria-label="Boundary chips">
        {CHIPS.map((chip) => {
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
              {chip.label}
            </button>
          );
        })}
      </div>

      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <div className="section-caption">
          <span>What your friend sees</span>
        </div>
        <div className="card" data-testid="pass-preview" aria-live="polite">
          <p className="preview-quote">&ldquo;{message}&rdquo;</p>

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

          <div className="toggle-row">
            <span className="toggle-label" id="include-link-label">
              Include card link
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={includeLink}
              aria-labelledby="include-link-label"
              className="switch-btn"
              onClick={onToggleIncludeLink}
            >
              <span className="switch-knob" />
            </button>
          </div>
        </div>
      </div>

      <div className="actions-stack">
        <button
          type="button"
          className="btn btn-primary"
          data-testid="send-whatsapp"
          onClick={() => handleShare(waUrl)}
        >
          Send on WhatsApp
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => handleShare(tgUrl)}
        >
          Send on Telegram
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
