import { useEffect, useRef } from 'react';
import { Pango } from '../pango/Pango';
import { SAFETY_CONTACTS } from '../script';

interface AmbiguousCheckInProps {
  onOpenSafety: () => void;
  onDismiss: () => void;
}

export function AmbiguousCheckIn({ onOpenSafety, onDismiss }: AmbiguousCheckInProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
    cardRef.current?.scrollIntoView({ block: 'nearest' });
  }, []);

  return (
    <div
      ref={cardRef}
      className="checkin-card"
      data-testid="ambiguous-checkin"
      role="region"
      aria-labelledby="checkin-title"
    >
      <div className="checkin-head">
        <Pango pose="still" size={40} />
        <h3 id="checkin-title" ref={titleRef} tabIndex={-1} className="checkin-title">
          Are you safe right now?
        </h3>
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
                aria-label={c.ariaLabel}
                target={c.external ? '_blank' : undefined}
                rel={c.external ? 'noopener noreferrer' : undefined}
              >
                {c.actionLabel}
              </a>
              {c.secondaryHref && (
                <a
                  className="safety-action-link"
                  href={c.secondaryHref}
                  aria-label={c.secondaryAriaLabel ?? `${c.secondaryLabel} ${c.name}`}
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

      <div className="btn-row">
        <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenSafety}>
          More help
        </button>
        <button type="button" className="btn btn-mint btn-sm" onClick={onDismiss}>
          I am safe
        </button>
      </div>
    </div>
  );
}
