import type { StepId } from '../llm';
import { Pango } from '../pango/Pango';
import { RUNGS } from '../script';

interface ChooseStepScreenProps {
  step: StepId;
  awkward: number;
  demo: boolean;
  onSelectStep: (step: StepId) => void;
  onChangeAwkward: (value: number) => void;
  onBuildPass: () => void;
  onSolo: () => void;
}

export function ChooseStepScreen({
  step,
  awkward,
  demo,
  onSelectStep,
  onChangeAwkward,
  onBuildPass,
  onSolo,
}: ChooseStepScreenProps) {
  return (
    <section className="screen-body is-spaced" aria-label="Choose a step">
      <div className="screen-head">
        <h1 className="screen-title">Want company for the first step?</h1>
      </div>

      <div className="pango-slot">
        <Pango pose="armoured" size={86} />
      </div>

      <div className="ladder" role="group" aria-label="Help-seeking ladder">
        {RUNGS.map((rung) => (
          <button
            key={rung.id}
            type="button"
            className="rung"
            data-testid={rung.testId}
            aria-pressed={step === rung.id}
            onClick={() => onSelectStep(rung.id)}
          >
            <span className="rung-num">{rung.num}</span>
            <span>{rung.label}</span>
          </button>
        ))}
      </div>

      <div className="meter-card">
        <div className="meter-head">
          <label className="meter-label" htmlFor="awkward-slider">
            How awkward will asking feel?
          </label>
          <div className="meter-val-group">
            {demo && <span className="fictional-tag">Fictional example</span>}
            <span className="meter-val">{awkward}/10</span>
          </div>
        </div>
        <input
          id="awkward-slider"
          className="slider-input"
          data-testid="awkward-slider"
          type="range"
          min={1}
          max={10}
          value={awkward}
          onChange={(e) => onChangeAwkward(Number(e.target.value))}
        />
        <div className="meter-ends">
          <span>1 chill</span>
          <span>10 awkward</span>
        </div>
      </div>

      <div className="actions-stack">
        <button
          type="button"
          className="btn btn-primary"
          data-testid="build-pass"
          onClick={onBuildPass}
        >
          Build my +1 Pass
        </button>
        <button type="button" className="text-link" onClick={onSolo}>
          Continue on my own
        </button>
      </div>
    </section>
  );
}
