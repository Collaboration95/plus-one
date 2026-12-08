import type { ReactNode } from 'react';

interface PhoneShellProps {
  isFriend?: boolean;
  stageMode?: boolean;
  showDemoTag: boolean;
  currentStep?: number;
  totalSteps?: number;
  onBack?: () => void;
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
  onBack,
  onOpenSafety,
  safetyOpen,
  safetyOverlay,
  children,
}: PhoneShellProps) {
  // The Demo tag floats when there is no Back button, so it never takes a layout row.
  const showTopBar = Boolean(onBack);
  const floatDemoTag = !onBack && showDemoTag && !safetyOpen;

  return (
    <div className={`page${stageMode ? ' is-stage' : ''}`}>
      <main
        className={`phone-frame${isFriend ? ' is-friend' : ''}${stageMode ? ' is-stage' : ''}`}
      >
        <div className="phone-content" aria-hidden={safetyOpen || undefined}>
          {floatDemoTag && (
            <span className="demo-corner-tag is-floating" aria-label="Demo mode">
              Demo
            </span>
          )}
          {showTopBar && (
            <header className="phone-topbar">
              {onBack ? (
                <button
                  type="button"
                  className="back-btn"
                  data-testid="back"
                  onClick={onBack}
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 20 20"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M12.5 4.5L7 10L12.5 15.5"
                      stroke="currentColor"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span>Back</span>
                </button>
              ) : (
                <span aria-hidden="true" />
              )}

              {showDemoTag && !safetyOpen && (
                <span className="demo-corner-tag" aria-label="Demo mode">
                  Demo
                </span>
              )}
            </header>
          )}

          {children}

          <footer className="phone-footer">
            {typeof currentStep === 'number' ? (
              <div
                className="step-dots"
                role="status"
                aria-label={`Step ${currentStep + 1} of ${totalSteps}`}
              >
                {Array.from({ length: totalSteps }, (_, idx) => (
                  <span
                    key={idx}
                    className={`step-dot${currentStep === idx ? ' is-active' : ''}`}
                    aria-hidden="true"
                  />
                ))}
              </div>
            ) : (
              <span className="door-kicker">+1 Pass</span>
            )}

            <button
              type="button"
              className="footer-safety-btn"
              data-testid="safety-open"
              onClick={onOpenSafety}
            >
              Talk to a person now
            </button>
          </footer>
        </div>

        {safetyOpen && safetyOverlay}
      </main>
    </div>
  );
}
