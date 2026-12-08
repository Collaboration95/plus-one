import { useEffect, useRef } from 'react';
import { Pango } from '../pango/Pango';
import { SAFETY_CONTACTS } from '../script';

interface SafetySheetProps {
  onClose: () => void;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function SafetySheet({ onClose }: SafetySheetProps) {
  const sheetRef = useRef<HTMLElement | null>(null);
  const firstActionRef = useRef<HTMLAnchorElement | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    openerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    firstActionRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && sheetRef.current) {
        const focusables = Array.from(
          sheetRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;

        if (e.shiftKey) {
          if (active === first || !sheetRef.current.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else if (active === last || !sheetRef.current.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      openerRef.current?.focus();
    };
  }, [onClose]);

  return (
    <section
      ref={sheetRef}
      className="safety-overlay"
      data-testid="safety-sheet"
      role="dialog"
      aria-modal="true"
      aria-labelledby="safety-sheet-title"
    >
      <div className="safety-head">
        <Pango pose="still" size={56} />
        <h2 id="safety-sheet-title" className="safety-title">
          Talk to a person now
        </h2>
      </div>

      <div className="safety-list">
        {SAFETY_CONTACTS.map((c, index) => (
          <div key={c.id} className={`safety-row${c.urgent ? ' is-urgent' : ''}`}>
            <div className="safety-row-main">
              <span className="safety-name">{c.name}</span>
              <span className="safety-meta">{c.meta}</span>
            </div>
            <div className="safety-actions">
              <a
                ref={index === 0 ? firstActionRef : undefined}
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

      <button
        type="button"
        className="btn btn-secondary safety-back-btn"
        data-testid="safety-back"
        onClick={onClose}
      >
        Back
      </button>
    </section>
  );
}
