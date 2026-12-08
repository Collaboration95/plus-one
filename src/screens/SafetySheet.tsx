import { Pango } from '../pango/Pango';
import { SAFETY_CONTACTS } from '../script';

interface SafetySheetProps {
  onClose: () => void;
}

export function SafetySheet({ onClose }: SafetySheetProps) {
  return (
    <section
      className="safety-overlay"
      data-testid="safety-sheet"
      role="dialog"
      aria-modal="true"
      aria-label="Talk to a person now"
    >
      <div className="screen-head">
        <div className="pango-slot">
          <Pango pose="still" size={104} />
        </div>
        <h2 className="screen-title">Talk to a person now</h2>
      </div>

      <div className="safety-list">
        {SAFETY_CONTACTS.map((c) => (
          <div key={c.id} className={`safety-row${c.urgent ? ' is-urgent' : ''}`}>
            <div className="safety-row-main">
              <span className="safety-name">{c.name}</span>
              <span className="safety-meta">{c.meta}</span>
            </div>
            <div className="safety-actions">
              <a
                className="safety-action-link"
                href={c.href}
                target={c.external ? '_blank' : undefined}
                rel={c.external ? 'noopener noreferrer' : undefined}
              >
                {c.external ? 'WhatsApp' : 'Call'}
              </a>
              {c.secondaryHref && (
                <a
                  className="safety-action-link"
                  href={c.secondaryHref}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {c.secondaryLabel}
                </a>
              )}
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        className="btn btn-secondary"
        data-testid="safety-back"
        onClick={onClose}
      >
        Back
      </button>
    </section>
  );
}
