import type { ReactNode } from 'react';

interface PhoneShellProps {
  isFriend?: boolean;
  stageMode?: boolean;
  showDemoTag: boolean;
  currentStep?: number;
  totalSteps?: number;
  onSelectStep?: (stepIndex: number) => void;
  onOpenSafety: () => void;
  safetyOpen: boolean;
  safetyOverlay?: ReactNode;
  children: ReactNode;
}

export function PhoneShell({
  isFriend = false,
  stageMode = false,
  showDemoTag,
  currentStep,
  totalSteps = 5,
  onSelectStep,
  onOpenSafety,
  safetyOpen,
  safetyOverlay,
  children,
}: PhoneShellProps) {
  return (
    <div className={`page${stageMode ? ' is-stage' : ''}`}>
      <main
        className={`phone-frame${isFriend ? ' is-friend' : ''}${stageMode ? ' is-stage' : ''}`}
      >
        {showDemoTag && !safetyOpen && (
          <span className="demo-corner-tag" aria-label="Demo mode">
            demo
          </span>
        )}

        {children}

        <footer className="phone-footer">
          {typeof currentStep === 'number' && onSelectStep ? (
            <nav className="step-dots" aria-label="Steps">
              {Array.from({ length: totalSteps }, (_, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="step-dot"
                  aria-label={`Step ${idx + 1}`}
                  aria-current={currentStep === idx ? 'step' : undefined}
                  onClick={() => onSelectStep(idx)}
                />
              ))}
            </nav>
          ) : (
            <span className="door-kicker">+1 Pass</span>
          )}

          <button
            type="button"
            className="footer-safety-btn"
            data-testid="safety-open"
            onClick={onOpenSafety}
          >
            talk to a person now
          </button>
        </footer>

        {safetyOpen && safetyOverlay}
      </main>
    </div>
  );
}
