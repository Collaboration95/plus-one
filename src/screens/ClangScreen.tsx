import { useState } from 'react';
import { Pango } from '../pango/Pango';

interface ClangScreenProps {
  solo: boolean;
  guessed: number;
  actual: number | null;
  demo: boolean;
  stageMode?: boolean;
  onSelectActual: (value: number) => void;
  onDone: () => void;
}

const RATINGS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export function ClangScreen({
  solo,
  guessed,
  actual,
  demo,
  stageMode = false,
  onSelectActual,
  onDone,
}: ClangScreenProps) {
  const [dropRun, setDropRun] = useState(1);
  const [skipped, setSkipped] = useState(false);

  const handleReplay = () => {
    setDropRun((c) => c + 1);
  };

  const handlePick = (n: number) => {
    setSkipped(false);
    onSelectActual(n);
  };

  const showBars = stageMode ? actual !== null : demo || actual !== null;
  const barActualValue = actual ?? (demo ? 3 : null);

  return (
    <section className="screen-body is-spaced" aria-label="Drop the plate">
      <div className="screen-head">
        <span className="status-pill">
          {solo ? 'You did it solo' : 'Walked in with your +1'}
        </span>
        <h1 className="screen-title">Drop the plate</h1>
      </div>

      <div className="screen-center">
        <div
          key={dropRun}
          className="clang-stage is-dropping"
          data-testid="clang"
        >
          <Pango pose="win" size={120} dropping={true} />
        </div>

        <div className="card">
        <div className="meter-head">
          <span className="meter-label">How awkward was asking, really?</span>
          <button
            type="button"
            className="text-link"
            style={{ padding: '2px 4px', fontSize: '13px' }}
            onClick={() => setSkipped(true)}
          >
            Skip
          </button>
        </div>

        <div className="rating-grid" role="group" aria-label="Actual awkwardness rating">
          {RATINGS.map((n) => (
            <button
              key={n}
              type="button"
              className="rating-btn"
              data-testid={`rating-${n}`}
              aria-pressed={actual === n}
              onClick={() => handlePick(n)}
            >
              {n}
            </button>
          ))}
        </div>

        {skipped && actual === null && (
          <p className="equal-note">Skipped. You still took the step.</p>
        )}

        {showBars && !skipped && (
          <div className="bars-box" data-testid="fictional-bars">
            {demo && (
              <div className="meter-head">
                <span className="fictional-tag">
                  Fictional example: {guessed} &rarr; {actual ?? 3}
                </span>
              </div>
            )}
            <div className="bar-row">
              <span className="bar-lbl">Guessed</span>
              <div className="bar-track">
                <div className="bar-fill-guess" style={{ width: `${guessed * 10}%` }} />
              </div>
              <span className="bar-num">{guessed}/10</span>
            </div>
            <div className="bar-row">
              <span className="bar-lbl">Actual</span>
              <div className="bar-track">
                <div
                  className="bar-fill-actual"
                  style={{ width: barActualValue ? `${barActualValue * 10}%` : '0%' }}
                />
              </div>
              <span className="bar-num">
                {barActualValue ? `${barActualValue}/10` : '—'}
              </span>
            </div>
          </div>
        )}
        </div>
      </div>

      <div className="btn-row">
        <button type="button" className="btn btn-secondary" onClick={handleReplay}>
          Replay clang
        </button>
        <button type="button" className="btn btn-mint" onClick={onDone}>
          Done
        </button>
      </div>
    </section>
  );
}
