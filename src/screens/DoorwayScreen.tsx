import { useEffect, useState } from 'react';
import { isDemo, parentLine, rehearseReply, type ParentLang, type StepId } from '../llm';
import { DoorScene } from '../pango/DoorScene';
import { Pango } from '../pango/Pango';
import { classify, hasAbuseCue } from '../safety';
import { DOORWAY_CONFIG, SAFETY_CONTACTS } from '../script';
import { AmbiguousCheckIn } from '../components/AmbiguousCheckIn';
import { unlockAudio } from '../sound';
import './door.css';

export interface DoorwayScreenProps {
  step: StepId;
  solo: boolean;
  demo?: boolean;
  onChangeSolo: (solo: boolean) => void;
  onSelectStep: (step: StepId) => void;
  onBackToSteps?: () => void;
  onWalkedIn: () => void;
  onOpenSafety: () => void;
}

type ParentSafety = 'yes' | 'no' | 'unsure' | null;

interface Turn {
  user: string;
  reply: string;
}

interface StepCopy {
  title: string;
  kicker: string;
  firstLine: string;
  completionLabel: string;
  rehearsePlaceholder: string;
  actionUrl?: string;
  actionLabel?: string;
  copyLabel?: string;
  copyTestId?: string;
}

const STEP_COPY: Record<StepId, StepCopy> = {
  friend: {
    title: 'Talk to your friend',
    kicker: 'Your first line',
    firstLine: DOORWAY_CONFIG.friend.firstLine,
    completionLabel: 'I spoke to my friend',
    rehearsePlaceholder: DOORWAY_CONFIG.friend.rehearsePlaceholder,
  },
  teacher: {
    title: "Form teacher's door",
    kicker: 'Your first line',
    firstLine: 'Cher, got a minute?',
    completionLabel: 'I spoke to my teacher',
    rehearsePlaceholder: DOORWAY_CONFIG.teacher.rehearsePlaceholder,
  },
  counsellor: {
    title: 'School counsellor',
    kicker: 'Your message',
    firstLine: 'Hi, can I book a time to talk this week?',
    completionLabel: 'I asked for a slot',
    rehearsePlaceholder: DOORWAY_CONFIG.counsellor.rehearsePlaceholder,
    copyLabel: 'Copy message',
    copyTestId: 'copy-message',
  },
  mindline: {
    title: 'mindline 1771',
    kicker: 'Your first line',
    firstLine: DOORWAY_CONFIG.mindline.firstLine,
    completionLabel: 'I messaged mindline',
    rehearsePlaceholder: DOORWAY_CONFIG.mindline.rehearsePlaceholder,
    actionUrl: 'https://wa.me/6566691771',
    actionLabel: 'Open WhatsApp',
    copyLabel: 'Copy first line',
  },
  chat: {
    title: 'CHAT',
    kicker: 'Youth check-in',
    firstLine: DOORWAY_CONFIG.chat.firstLine,
    completionLabel: 'I contacted CHAT',
    rehearsePlaceholder: DOORWAY_CONFIG.chat.rehearsePlaceholder,
    actionUrl: 'https://www.chat.mentalhealth.sg/',
    actionLabel: 'Open CHAT',
    copyLabel: 'Copy first line',
  },
  parent: {
    title: 'Tell a parent',
    kicker: 'Tell a parent',
    firstLine: "Ma, can we talk tonight? I've been finding school hard.",
    completionLabel: 'I spoke to my parent',
    rehearsePlaceholder: DOORWAY_CONFIG.parent.rehearsePlaceholder,
  },
};

const ABUSE_COPY = {
  title: 'That sounds unsafe at home.',
  body: "You don't have to tell them. A school counsellor can help you plan what to do.",
} as const;

interface ParentSample {
  id: number;
  en: string;
  translations: Record<ParentLang, { line: string; back: string }>;
}

const PARENT_SAMPLES: readonly ParentSample[] = [
  {
    id: 0,
    en: "Ma, can we talk tonight? I've been finding school hard.",
    translations: {
      zh: {
        line: '妈，我们今晚可以聊一下吗？我最近觉得上学有点吃力。',
        back: "Ma, can we talk a bit tonight? Lately I've been finding school quite hard.",
      },
      ms: {
        line: 'Mak, boleh kita berbual malam ini? Saya rasa sekolah agak susah kebelakangan ini.',
        back: "Mum, can we talk tonight? I've been finding school quite hard lately.",
      },
      ta: {
        line: 'அம்மா, இன்று இரவு நாம் பேசலாமா? சமீபத்தில் பள்ளி எனக்குக் கடினமாக இருக்கிறது.',
        back: 'Amma, can we talk tonight? Lately school has been hard for me.',
      },
    },
  },
  {
    id: 1,
    en: "Could we talk for a minute? I've been quite stressed lately.",
    translations: {
      zh: {
        line: '我们可以聊一分钟吗？我最近压力有点大。',
        back: "Could we talk for a minute? I've been quite stressed lately.",
      },
      ms: {
        line: 'Boleh kita bercakap sekejap? Saya rasa agak tertekan kebelakangan ini.',
        back: "Could we talk for a moment? I've been feeling quite stressed lately.",
      },
      ta: {
        line: 'நாம் ஒரு நிமிடம் பேசலாமா? சமீபத்தில் எனக்கு மன அழுத்தம் அதிகமாக உள்ளது.',
        back: "Could we talk for a minute? Lately I've been feeling quite stressed.",
      },
    },
  },
  {
    id: 2,
    en: 'I want to talk to the school counsellor so I can cope better.',
    translations: {
      zh: {
        line: '我想找学校辅导员聊一聊，让自己状态好一点。',
        back: 'I want to talk to the school counsellor so I can feel steadier.',
      },
      ms: {
        line: 'Saya mahu bercakap dengan kaunselor sekolah supaya saya boleh urus diri dengan lebih baik.',
        back: 'I want to talk to the school counsellor so I can cope better.',
      },
      ta: {
        line: 'நான் நன்றாகச் சமாளிக்க பள்ளி ஆலோசகரிடம் பேச விரும்புகிறேன்.',
        back: 'I want to talk to the school counsellor so I can cope better.',
      },
    },
  },
];

const LANG_OPTIONS: readonly [ParentLang, string][] = [
  ['zh', '中文'],
  ['ms', 'Melayu'],
  ['ta', 'தமிழ்'],
];

export function DoorwayScreen({
  step,
  solo,
  demo,
  onChangeSolo,
  onSelectStep,
  onBackToSteps,
  onWalkedIn,
  onOpenSafety,
}: DoorwayScreenProps) {
  const demoMode = demo ?? isDemo();
  const copy = STEP_COPY[step];

  const [activeLine, setActiveLine] = useState(copy.firstLine);
  const [copied, setCopied] = useState(false);

  // Rehearsal drawer state (2 turns)
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);

  // Parent rung state
  const [parentSafe, setParentSafe] = useState<ParentSafety>(null);
  const [sampleIndex, setSampleIndex] = useState<number>(0);
  const [parentDraft, setParentDraft] = useState<string>(PARENT_SAMPLES[0].en);
  const [parentLang, setParentLang] = useState<ParentLang | null>(null);
  const [parentResult, setParentResult] = useState<{ line: string; back: string } | null>(null);
  const [parentBusy, setParentBusy] = useState(false);
  const [parentAbuse, setParentAbuse] = useState(false);

  // Ambiguous safety check-in
  const [showCheckIn, setShowCheckIn] = useState(false);

  useEffect(() => {
    setActiveLine(STEP_COPY[step].firstLine);
    setCopied(false);
    setDrawerOpen(false);
    setDraft('');
    setTurns([]);
    setParentSafe(null);
    setSampleIndex(0);
    setParentDraft(PARENT_SAMPLES[0].en);
    setParentLang(null);
    setParentResult(null);
    setParentAbuse(false);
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

  const handleBackToSteps = () => {
    if (onBackToSteps) {
      onBackToSteps();
      return;
    }
    const stepOneBtn = document.querySelector<HTMLButtonElement>('[aria-label="Step 1"]');
    if (stepOneBtn) {
      stepOneBtn.click();
      return;
    }
    const backBtn = document.querySelector<HTMLButtonElement>('[data-testid="back"]');
    if (backBtn) {
      backBtn.click();
    }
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
      const riskStr = res.risk as string;
      if (riskStr === 'clear') {
        onOpenSafety();
        return;
      }
      if (riskStr === 'ambiguous') {
        setShowCheckIn(true);
        return;
      }
      if (riskStr === 'abuse') {
        onOpenSafety();
        return;
      }
      setTurns((prev) => [...prev, { user: trimmed, reply: res.reply }]);
      setDraft('');
    } finally {
      setBusy(false);
    }
  };

  const runParentTranslation = async (lang: ParentLang, draftText: string, pickedSampleIdx: number) => {
    const trimmed = draftText.trim() || PARENT_SAMPLES[pickedSampleIdx].en;

    const localRisk = classify(trimmed);
    if (localRisk === 'clear') {
      onOpenSafety();
      return;
    }
    if (localRisk === 'ambiguous') {
      setShowCheckIn(true);
      return;
    }
    if (hasAbuseCue(trimmed)) {
      setParentAbuse(true);
      setParentResult(null);
      return;
    }

    setParentAbuse(false);
    setParentLang(lang);
    setParentBusy(true);
    try {
      const res = await parentLine(lang, trimmed);
      const riskStr = res.risk as string;
      if (riskStr === 'clear') {
        onOpenSafety();
        return;
      }
      if (riskStr === 'ambiguous') {
        setShowCheckIn(true);
        return;
      }
      if (riskStr === 'abuse') {
        setParentAbuse(true);
        setParentResult(null);
        return;
      }

      if (demoMode) {
        const sample = PARENT_SAMPLES[pickedSampleIdx] ?? PARENT_SAMPLES[0];
        setParentResult(sample.translations[lang]);
      } else {
        setParentResult({ line: res.line, back: res.back });
      }
      setCopied(false);
    } finally {
      setParentBusy(false);
    }
  };

  const handleSelectSample = (idx: number) => {
    setSampleIndex(idx);
    const text = PARENT_SAMPLES[idx].en;
    setParentDraft(text);
    setCopied(false);
    if (parentLang) {
      void runParentTranslation(parentLang, text, idx);
    }
  };

  const handleWalkedInClick = () => {
    unlockAudio();
    onWalkedIn();
  };

  const showCompletionButton =
    step !== 'parent' || (parentSafe === 'yes' && !parentAbuse);

  return (
    <section className="screen-body is-spaced door-screen" aria-label={copy.title}>
      <div className="screen-head">
        <div className="mode-toggle" role="group" aria-label="Company mode">
          <button
            type="button"
            className="mode-btn"
            aria-pressed={!solo}
            onClick={() => onChangeSolo(false)}
          >
            {!solo && <span className="check-glyph" aria-hidden="true">&#10003;</span>}
            Together
          </button>
          <button
            type="button"
            className="mode-btn"
            aria-pressed={solo}
            onClick={() => onChangeSolo(true)}
          >
            {solo && <span className="check-glyph" aria-hidden="true">&#10003;</span>}
            On my own
          </button>
        </div>
        <h1 className="screen-title">{copy.title}</h1>
      </div>

      <div className="screen-center">
        {step === 'teacher' ? (
          <div className="door-art-slot">
            <DoorScene solo={solo} size={272} />
          </div>
        ) : step === 'parent' ? (
          parentAbuse || parentSafe === 'yes' ? null : (
            <div className="door-art-slot is-pango-trim">
              <Pango pose={solo ? 'armoured' : 'wingman'} size={136} />
            </div>
          )
        ) : (
          <div className="door-art-slot is-pango-trim">
            <Pango pose={solo ? 'armoured' : 'wingman'} size={solo ? 156 : 188} />
          </div>
        )}

        <div className="door-content-stack">
          {showCheckIn && (
            <AmbiguousCheckIn
              onOpenSafety={onOpenSafety}
              onDismiss={() => setShowCheckIn(false)}
            />
          )}

          {step === 'parent' ? (
            parentAbuse ? (
              <div className="abuse-card" data-testid="abuse-card">
                <div className="abuse-head">
                  <Pango pose="still" size={56} />
                  <h2 className="abuse-title">{ABUSE_COPY.title}</h2>
                </div>
                <p className="abuse-body">{ABUSE_COPY.body}</p>
                <button
                  type="button"
                  className="btn btn-mint"
                  onClick={() => onSelectStep('counsellor')}
                >
                  School counsellor
                </button>
                <div className="abuse-support-list" role="list" aria-label="Support contacts">
                  {SAFETY_CONTACTS.map((c) => (
                    <div
                      key={c.id}
                      role="listitem"
                      className={`abuse-support-row${c.urgent ? ' is-urgent' : ''}`}
                    >
                      <div className="safety-row-main">
                        <span className="safety-name">{c.name}</span>
                        <span className="safety-meta">{c.meta}</span>
                      </div>
                      <div className="safety-actions">
                        <a
                          className="abuse-support-link"
                          href={c.href}
                          aria-label={c.external ? `Message ${c.name}` : `Call ${c.name}`}
                          {...(c.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                        >
                          {c.external ? 'Chat' : 'Call'}
                        </a>
                        {c.secondaryHref && c.secondaryLabel && (
                          <a
                            className="abuse-support-link"
                            href={c.secondaryHref}
                            aria-label={`${c.secondaryLabel} ${c.name}`}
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
              </div>
            ) : (
              <div className="card">
                <p className="door-line-teacher">Is it safe to tell them?</p>

                <div className="parent-choice-row" role="group" aria-label="Parent safety check">
                  <button
                    type="button"
                    className={`btn btn-sm parent-choice-btn ${parentSafe === 'yes' ? 'btn-mint' : 'btn-secondary'}`}
                    data-testid="parent-yes"
                    aria-pressed={parentSafe === 'yes'}
                    onClick={() => {
                      setParentSafe('yes');
                      setParentAbuse(false);
                    }}
                  >
                    {parentSafe === 'yes' && <span className="check-glyph" aria-hidden="true">&#10003;</span>}
                    Yes
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm parent-choice-btn ${parentSafe === 'no' ? 'btn-primary' : 'btn-secondary'}`}
                    data-testid="parent-no"
                    aria-pressed={parentSafe === 'no'}
                    onClick={() => {
                      setParentSafe('no');
                      setParentAbuse(false);
                    }}
                  >
                    {parentSafe === 'no' && <span className="check-glyph" aria-hidden="true">&#10003;</span>}
                    No
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm parent-choice-btn ${parentSafe === 'unsure' ? 'btn-primary' : 'btn-secondary'}`}
                    data-testid="parent-unsure"
                    aria-pressed={parentSafe === 'unsure'}
                    onClick={() => {
                      setParentSafe('unsure');
                      setParentAbuse(false);
                    }}
                  >
                    {parentSafe === 'unsure' && <span className="check-glyph" aria-hidden="true">&#10003;</span>}
                    Not sure
                  </button>
                </div>

                {(parentSafe === 'no' || parentSafe === 'unsure') && (
                  <div className="parent-alt-stack">
                    <p className="parent-alt-title">Who would you feel safer talking to?</p>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => onSelectStep('counsellor')}
                    >
                      School counsellor
                    </button>
                    <a
                      className="btn btn-mint"
                      href="https://wa.me/6566691771"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Message mindline
                    </a>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={handleBackToSteps}
                    >
                      Back to my steps
                    </button>
                  </div>
                )}

                {parentSafe === 'yes' && (
                  <div className="parent-yes-stack">
                    {demoMode ? (
                      <>
                        <span className="door-kicker">Choose a sample opening line</span>
                        <div className="sample-chips-col" role="group" aria-label="Sample opening lines">
                          {PARENT_SAMPLES.map((sample) => (
                            <button
                              key={sample.id}
                              type="button"
                              className="sample-chip"
                              data-testid={`sample-line-${sample.id}`}
                              aria-pressed={sampleIndex === sample.id}
                              onClick={() => handleSelectSample(sample.id)}
                            >
                              {sampleIndex === sample.id && (
                                <span className="check-glyph" aria-hidden="true">&#10003;</span>
                              )}
                              <span>{sample.en}</span>
                            </button>
                          ))}
                        </div>
                      </>
                    ) : (
                      <>
                        <label className="door-kicker" htmlFor="parent-draft-area">
                          What you want to say
                        </label>
                        <textarea
                          id="parent-draft-area"
                          className="text-area"
                          rows={3}
                          value={parentDraft}
                          onChange={(e) => setParentDraft(e.target.value)}
                        />
                      </>
                    )}

                    <div className="lang-chip-row" role="group" aria-label="Language">
                      {LANG_OPTIONS.map(([code, label]) => (
                        <button
                          key={code}
                          type="button"
                          className="lang-chip"
                          data-testid={`lang-${code}`}
                          aria-pressed={parentLang === code}
                          onClick={() =>
                            void runParentTranslation(
                              code,
                              demoMode ? PARENT_SAMPLES[sampleIndex].en : parentDraft,
                              sampleIndex,
                            )
                          }
                        >
                          {parentLang === code && (
                            <span className="check-glyph" aria-hidden="true">&#10003;</span>
                          )}
                          {label}
                        </button>
                      ))}
                    </div>

                    {parentBusy && <p className="door-kicker">Preparing line...</p>}

                    {parentResult && !parentBusy && (
                      <>
                        <p className="door-line-wrap">&ldquo;{parentResult.line}&rdquo;</p>
                        <div className="back-translation">
                          <strong>English check</strong>
                          {parentResult.back}
                        </div>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => void handleCopy(parentResult.line)}
                        >
                          {copied ? 'Copied' : 'Copy line'}
                        </button>
                        <p className="clipboard-note">Your clipboard may keep this.</p>
                      </>
                    )}
                  </div>
                )}
              </div>
            )
          ) : (
            <>
              <div className="card">
                <span className="door-kicker">{copy.kicker}</span>
                <p className={step === 'teacher' ? 'door-line-teacher' : 'door-line-wrap'}>
                  &ldquo;{activeLine}&rdquo;
                </p>

                {copy.actionUrl && copy.actionLabel && (
                  <a
                    className="btn btn-mint btn-sm"
                    href={copy.actionUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {copy.actionLabel}
                  </a>
                )}

                {copy.copyLabel && (
                  <>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      data-testid={copy.copyTestId}
                      onClick={() => void handleCopy(activeLine)}
                    >
                      {copied ? 'Copied' : copy.copyLabel}
                    </button>
                    <p className="clipboard-note">Your clipboard may keep this.</p>
                  </>
                )}

                {step === 'counsellor' && demoMode && (
                  <div className="booking-preview" aria-label="Example booking page preview">
                    <div className="booking-preview-head">
                      <span className="booking-preview-label">Example booking page</span>
                    </div>
                    <p className="booking-preview-title">Campus Wellness · 30-min check-in</p>
                    <div className="booking-preview-slots" aria-hidden="true">
                      <span className="booking-slot-pill">Tue 2:30 pm</span>
                      <span className="booking-slot-pill">Thu 11:00 am</span>
                    </div>
                  </div>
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
                          placeholder={copy.rehearsePlaceholder}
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
                          const opening = turns[0];
                          if (opening) setActiveLine(opening.user);
                          setDrawerOpen(false);
                        }}
                      >
                        Use my opening line
                      </button>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {showCompletionButton && (
        <button
          type="button"
          className="btn btn-primary"
          data-testid="walked-in"
          onClick={handleWalkedInClick}
        >
          {copy.completionLabel}
        </button>
      )}
    </section>
  );
}
