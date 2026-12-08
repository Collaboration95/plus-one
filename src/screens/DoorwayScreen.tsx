import { useEffect, useState } from 'react';
import { parentLine, rehearseReply, type StepId } from '../llm';
import { Pango } from '../pango/Pango';
import { classify } from '../safety';
import { DOORWAY_CONFIG } from '../script';
import { AmbiguousCheckIn } from '../components/AmbiguousCheckIn';

interface DoorwayScreenProps {
  step: StepId;
  solo: boolean;
  onChangeSolo: (solo: boolean) => void;
  onSelectStep: (step: StepId) => void;
  onWalkedIn: () => void;
  onOpenSafety: () => void;
}

type ParentSafety = 'yes' | 'no' | 'unsure' | null;
type ParentLang = 'zh' | 'ms' | 'ta';

interface Turn {
  user: string;
  reply: string;
}

export function DoorwayScreen({
  step,
  solo,
  onChangeSolo,
  onSelectStep,
  onWalkedIn,
  onOpenSafety,
}: DoorwayScreenProps) {
  const cfg = DOORWAY_CONFIG[step];
  const [activeLine, setActiveLine] = useState(cfg.firstLine);
  const [copied, setCopied] = useState(false);

  // Rehearsal drawer state (2 turns)
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);

  // Parent rung state
  const [parentSafe, setParentSafe] = useState<ParentSafety>(null);
  const [parentLang, setParentLang] = useState<ParentLang | null>(null);
  const [parentDraft, setParentDraft] = useState(DOORWAY_CONFIG.parent.firstLine);
  const [parentResult, setParentResult] = useState<{ line: string; back: string } | null>(null);
  const [parentBusy, setParentBusy] = useState(false);

  // Ambiguous safety check-in
  const [showCheckIn, setShowCheckIn] = useState(false);

  useEffect(() => {
    setActiveLine(DOORWAY_CONFIG[step].firstLine);
    setCopied(false);
    setDrawerOpen(false);
    setDraft('');
    setTurns([]);
    setParentSafe(null);
    setParentLang(null);
    setParentResult(null);
    setShowCheckIn(false);
  }, [step]);

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard may be unavailable in headless contexts
    }
    setCopied(true);
  };

  const handleRehearseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || busy || turns.length >= 2) return;

    const localRisk = classify(trimmed);
    if (localRisk === 'clear') {
      onOpenSafety();
      return;
    }
    if (localRisk === 'ambiguous') {
      setShowCheckIn(true);
      return;
    }

    setBusy(true);
    try {
      const nextTurn = turns.length + 1;
      const res = await rehearseReply(step, trimmed, nextTurn);
      if (res.risk === 'clear') {
        onOpenSafety();
        return;
      }
      if (res.risk === 'ambiguous') {
        setShowCheckIn(true);
        return;
      }
      setTurns((prev) => [...prev, { user: trimmed, reply: res.reply }]);
      setDraft('');
    } finally {
      setBusy(false);
    }
  };

  const handlePickLang = async (lang: ParentLang) => {
    const trimmed = parentDraft.trim() || DOORWAY_CONFIG.parent.firstLine;
    const localRisk = classify(trimmed);
    if (localRisk === 'clear') {
      onOpenSafety();
      return;
    }
    if (localRisk === 'ambiguous') {
      setShowCheckIn(true);
      return;
    }

    setParentLang(lang);
    setParentBusy(true);
    try {
      const res = await parentLine(lang, trimmed);
      if (res.risk === 'clear') {
        onOpenSafety();
        return;
      }
      if (res.risk === 'ambiguous') {
        setShowCheckIn(true);
        return;
      }
      setParentResult({ line: res.line, back: res.back });
      setCopied(false);
    } finally {
      setParentBusy(false);
    }
  };

  return (
    <section className="screen-body is-spaced" aria-label="At the door">
      <div className="screen-head">
        <div className="mode-toggle" role="group" aria-label="Company mode">
          <button
            type="button"
            className="mode-btn"
            aria-pressed={!solo}
            onClick={() => onChangeSolo(false)}
          >
            Together
          </button>
          <button
            type="button"
            className="mode-btn"
            aria-pressed={solo}
            onClick={() => onChangeSolo(true)}
          >
            On my own
          </button>
        </div>
        <h1 className="screen-title">At the door</h1>
      </div>

      <div className="screen-center">
        <div className="pango-slot">
          <Pango pose="wingman" size={96} />
        </div>

        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {showCheckIn && (
          <AmbiguousCheckIn
            onOpenSafety={onOpenSafety}
            onDismiss={() => setShowCheckIn(false)}
          />
        )}

        {step === 'parent' ? (
          <div className="card">
            <span className="door-kicker">Tell a parent</span>
            <p className="door-line">Is it safe to tell them?</p>

            <div className="parent-choice-row" role="group" aria-label="Parent safety check">
              <button
                type="button"
                className={`btn btn-sm ${parentSafe === 'yes' ? 'btn-mint' : 'btn-secondary'}`}
                aria-pressed={parentSafe === 'yes'}
                onClick={() => setParentSafe('yes')}
              >
                Yes
              </button>
              <button
                type="button"
                className={`btn btn-sm ${parentSafe === 'no' ? 'btn-primary' : 'btn-secondary'}`}
                aria-pressed={parentSafe === 'no'}
                onClick={() => setParentSafe('no')}
              >
                No
              </button>
              <button
                type="button"
                className={`btn btn-sm ${parentSafe === 'unsure' ? 'btn-primary' : 'btn-secondary'}`}
                aria-pressed={parentSafe === 'unsure'}
                onClick={() => setParentSafe('unsure')}
              >
                Not sure
              </button>
            </div>

            {(parentSafe === 'no' || parentSafe === 'unsure') && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '4px' }}>
                <span className="door-kicker">Try one of these instead</span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onSelectStep('counsellor')}
                >
                  School counsellor
                </button>
                <a
                  className="btn btn-mint btn-sm"
                  href="https://wa.me/6566691771"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  mindline 1771 (WhatsApp)
                </a>
              </div>
            )}

            {parentSafe === 'yes' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '9px', paddingTop: '4px' }}>
                <input
                  type="text"
                  className="text-input"
                  aria-label="What you want to say"
                  value={parentDraft}
                  onChange={(e) => setParentDraft(e.target.value)}
                />
                <div className="lang-chip-row" role="group" aria-label="Language">
                  {(
                    [
                      ['zh', '中文'],
                      ['ms', 'Melayu'],
                      ['ta', 'தமிழ்'],
                    ] as const
                  ).map(([code, label]) => (
                    <button
                      key={code}
                      type="button"
                      className="chip"
                      aria-pressed={parentLang === code}
                      onClick={() => handlePickLang(code)}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {parentBusy && <p className="door-kicker">Preparing line...</p>}

                {parentResult && !parentBusy && (
                  <>
                    <p className="door-line">&ldquo;{parentResult.line}&rdquo;</p>
                    <div className="back-translation">
                      <strong>English check</strong>
                      {parentResult.back}
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleCopy(parentResult.line)}
                    >
                      {copied ? 'Copied' : 'Copy line'}
                    </button>
                    <p className="clipboard-note">Your clipboard may keep this.</p>
                  </>
                )}
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="card">
              <span className="door-kicker">{cfg.label}</span>
              <p className="door-line">&ldquo;{activeLine}&rdquo;</p>

              {cfg.actionUrl && cfg.actionLabel && (
                <a
                  className="btn btn-lavender btn-sm"
                  href={cfg.actionUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {cfg.actionLabel}
                </a>
              )}

              {cfg.showCopy && (
                <>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleCopy(activeLine)}
                  >
                    {copied ? 'Copied' : 'Copy first line'}
                  </button>
                  <p className="clipboard-note">Your clipboard may keep this.</p>
                </>
              )}
            </div>

            <div className="drawer-card">
              <button
                type="button"
                className="drawer-trigger"
                aria-expanded={drawerOpen}
                onClick={() => setDrawerOpen((prev) => !prev)}
              >
                <span>Practise first line</span>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 20 20"
                  aria-hidden="true"
                  style={{
                    transform: drawerOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 0.15s ease',
                  }}
                >
                  <path
                    d="M5 8l5 5 5-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              {drawerOpen && (
                <div className="drawer-content">
                  {turns.length > 0 && (
                    <div className="chat-log" aria-live="polite">
                      {turns.map((t, i) => (
                        <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <div className="msg-user">{t.user}</div>
                          <div className="msg-reply">{t.reply}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  {turns.length < 2 ? (
                    <form className="input-row" onSubmit={handleRehearseSubmit}>
                      <input
                        type="text"
                        className="text-input"
                        placeholder={cfg.rehearsePlaceholder}
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        aria-label="Try your first line"
                      />
                      <button
                        type="submit"
                        className="btn btn-primary btn-sm"
                        disabled={busy}
                      >
                        {busy ? '...' : 'Try'}
                      </button>
                    </form>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-mint btn-sm"
                      onClick={() => {
                        const last = turns[turns.length - 1];
                        if (last) setActiveLine(last.user);
                        setDrawerOpen(false);
                      }}
                    >
                      Use my line
                    </button>
                  )}
                </div>
              )}
            </div>
          </>
        )}
        </div>
      </div>

      <button
        type="button"
        className="btn btn-primary"
        data-testid="walked-in"
        onClick={onWalkedIn}
      >
        Sent / walked in
      </button>
    </section>
  );
}
