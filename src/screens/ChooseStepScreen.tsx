import type { StepId } from '../llm';
import { Pango } from '../pango/Pango';
import { RUNGS } from '../script';
import { CheckIcon } from '../components/CheckIcon';

interface ChooseStepScreenProps {
  step: StepId;
  awkward: number | null;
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
    <section
      className="screen-body is-spaced choose-screen"
      aria-label="Choose your first step"
    >
      <div className="choose-scroll">
        <div className="screen-head">
          <h1 className="screen-title">Choose your first step</h1>
        </div>

        <div className="pango-slot is-armoured">
          <Pango pose="armoured" size={140} />
        </div>

        <div className="ladder" role="group" aria-label="First step options">
          {RUNGS.map((rung) => {
            const selected = step === rung.id;
            return (
              <button
                key={rung.id}
                type="button"
                className="rung"
                data-testid={rung.testId}
                aria-pressed={selected}
                onClick={() => onSelectStep(rung.id)}
              >
                <span>{rung.label}</span>
                {selected && <CheckIcon size={18} />}
              </button>
            );
          })}
        </div>

        <div className="meter-card">
          <div className="meter-head">
            <label className="meter-label" htmlFor="awkward-slider">
              How awkward will it feel to ask a friend to come with you?
            </label>
            <div className="meter-val-group">
              {demo && <span className="fictional-note">Fictional example</span>}
              <span className="meter-val">
                {awkward === null ? '–' : `${awkward}/10`}
              </span>
            </div>
          </div>
          <input
            id="awkward-slider"
            className={`slider-input${awkward === null ? ' is-unset' : ''}`}
            data-testid="awkward-slider"
            type="range"
            min={1}
            max={10}
            value={awkward ?? 5}
            aria-valuetext={awkward === null ? 'Not rated' : `${awkward} out of 10`}
            onChange={(e) => onChangeAwkward(Number(e.target.value))}
            onClick={(e) => {
              if (awkward === null) {
                onChangeAwkward(Number(e.currentTarget.value));
              }
            }}
          />
          <div className="meter-ends">
            <span>1 chill</span>
            <span>10 awkward</span>
          </div>
        </div>
      </div>

      <div className="actions-stack choose-actions">
        <button
          type="button"
          className="btn btn-primary"
          data-testid="build-pass"
          onClick={onBuildPass}
        >
          Make a +1 Pass
        </button>
        <button type="button" className="text-link" onClick={onSolo}>
          Continue on my own
        </button>
      </div>
    </section>
  );
}
