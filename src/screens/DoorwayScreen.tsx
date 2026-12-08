import { useEffect, useRef, useState } from 'react';
import {
  ABUSE_COPY,
  checkTextRisk,
  classifyGateRisk,
  getServerVerdict,
  hasServerVerdict,
  parentLine,
  rehearseReply,
  type GateRisk,
  type ParentLang,
  type StepId,
} from '../llm';
import {
  DoorwayGate,
  type CelebrationContext,
  type CheckInScope,
  type GateField,
} from '../doorwayGate';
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
  safetyOpen?: boolean;
  onChangeSolo: (solo: boolean) => void;
  onSelectStep: (step: StepId) => void;
  onBackToSteps?: () => void;
  onBeginCompletion?: () => number;
  onWalkedIn: (attempt?: { token?: number; step?: StepId }) => void;
  onOpenSafety: () => void;
  onDraftChange?: () => void;
}

const MAX_DRAFT_CHARS = 280;
const DRAFT_COUNTER_THRESHOLD = 220;
const OVERSIZE_ERROR_MSG = `That's over ${MAX_DRAFT_CHARS} characters. Shorten it to try.`;

function isSingleCharAtLimit(prev: string, next: string): boolean {
  if (prev.length !== MAX_DRAFT_CHARS || next.length <= MAX_DRAFT_CHARS) return false;
  return Array.from(next).length === Array.from(prev).length + 1;
}

type ParentSafety = 'yes' | 'no' | 'unsure' | null;

interface Turn {
  id: number;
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
    actionUrl: 'https://www.nhghealth.com.sg/imh/chat/get-help',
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

function isDemoUrl(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('demo') === '1';
}

function checkParentDraftRisk(text: string): 'clear' | 'abuse' | 'ambiguous' | 'none' {
  return classifyGateRisk(text);
}

function isPresetParentSample(text: string): boolean {
  const trimmed = text.trim();
  return PARENT_SAMPLES.some((s) => s.en === trimmed);
}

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
  safetyOpen = false,
  onChangeSolo,
  onSelectStep,
  onBackToSteps,
  onBeginCompletion,
  onWalkedIn,
  onOpenSafety,
  onDraftChange,
}: DoorwayScreenProps) {
  const demoMode = demo ?? isDemoUrl();
  const copy = STEP_COPY[step];

  const [prevStep, setPrevStep] = useState<StepId>(step);
  const [customLine, setCustomLine] = useState<{ step: StepId; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  // Rehearsal drawer state (2 turns)
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const [rehearseClearRisk, setRehearseClearRisk] = useState(false);
  const [rehearseAbuse, setRehearseAbuse] = useState(false);
  const [rehearseTooLong, setRehearseTooLong] = useState(false);

  // Parent rung state
  const [parentSafe, setParentSafe] = useState<ParentSafety>(null);
  const [sampleIndex, setSampleIndex] = useState<number>(0);
  const [parentDraft, setParentDraft] = useState<string>(PARENT_SAMPLES[0].en);
  const [parentLang, setParentLang] = useState<ParentLang | null>(null);
  const [parentResult, setParentResult] = useState<{ line: string; back: string } | null>(null);
  const [parentBusy, setParentBusy] = useState(false);
  const [parentAbuse, setParentAbuse] = useState(false);
  const [parentClearRisk, setParentClearRisk] = useState(false);
  const [parentTooLong, setParentTooLong] = useState(false);

  // Ambiguous safety check-in
  const [showCheckIn, setShowCheckIn] = useState(false);
  const [checkInTarget, setCheckInTarget] = useState<{
    scope: CheckInScope;
    field: GateField;
    text: string;
    turnId?: number;
  } | null>(null);
  const [checkingWalkedIn, setCheckingWalkedIn] = useState(false);
  const [checkError, setCheckError] = useState(false);
  const [inFlightCount, setInFlightCount] = useState(0);

  const screenRef = useRef<HTMLElement | null>(null);
  const abuseTitleRef = useRef<HTMLHeadingElement | null>(null);
  const rehearseInputRef = useRef<HTMLInputElement | null>(null);
  const parentDraftRef = useRef<HTMLTextAreaElement | null>(null);
  const pendingFocusRef = useRef<'rehearse' | 'parent' | null>(null);
  const mountedRef = useRef(true);
  const stepRef = useRef<StepId>(step);
  const safetyOpenRef = useRef<boolean>(safetyOpen);
  const parentSafeRef = useRef<ParentSafety>(parentSafe);
  const showCheckInRef = useRef<boolean>(showCheckIn);
  const rehearseAbuseRef = useRef<boolean>(rehearseAbuse);
  const parentAbuseRef = useRef<boolean>(parentAbuse);
  const rehearseClearRiskRef = useRef<boolean>(rehearseClearRisk);
  const parentClearRiskRef = useRef<boolean>(parentClearRisk);
  const draftRef = useRef(draft);
  const parentDraftValRef = useRef(parentDraft);
  const turnsRef = useRef<Turn[]>(turns);
  const customLineRef = useRef(customLine);
  const busyRef = useRef(busy);
  const onDraftChangeRef = useRef(onDraftChange);
  const latestParentDisplayReqIdRef = useRef(0);
  const latestRehearseDisplayReqIdRef = useRef(0);
  const gateRef = useRef<DoorwayGate | null>(null);
  if (gateRef.current === null) {
    gateRef.current = new DoorwayGate(
      step,
      { rehearse: '', parent: PARENT_SAMPLES[0].en },
      { rehearse: false, parent: true },
    );
  }

  stepRef.current = step;
  safetyOpenRef.current = safetyOpen;
  parentSafeRef.current = parentSafe;
  showCheckInRef.current = showCheckIn;
  rehearseAbuseRef.current = rehearseAbuse;
  parentAbuseRef.current = parentAbuse;
  rehearseClearRiskRef.current = rehearseClearRisk;
  parentClearRiskRef.current = parentClearRisk;
  draftRef.current = draft;
  parentDraftValRef.current = parentDraft;
  turnsRef.current = turns;
  customLineRef.current = customLine;
  onDraftChangeRef.current = onDraftChange;

  const ensureGateSession = (): DoorwayGate => {
    const gate = gateRef.current!;
    if (gate.getStep() !== stepRef.current) {
      const parentIsPreset =
        stepRef.current !== 'parent' || isPresetParentSample(parentDraftValRef.current);
      gate.reset(
        stepRef.current,
        {
          rehearse: draftRef.current,
          parent: parentDraftValRef.current,
        },
        {
          rehearse: false,
          parent: parentIsPreset,
        },
      );
    }
    return gate;
  };

  const cancelPendingIntent = (updateState = true) => {
    gateRef.current?.cancelIntent();
    onDraftChangeRef.current?.();
    if (updateState && mountedRef.current) {
      setCheckingWalkedIn(false);
    }
  };

  // Synchronously reset state during render when switching rungs (zero one-frame flash)
  if (prevStep !== step) {
    setPrevStep(step);
    setCustomLine(null);
    setCopied(false);
    setDrawerOpen(false);
    setDraft('');
    setTurns([]);
    setBusy(false);
    setRehearseClearRisk(false);
    setRehearseAbuse(false);
    setRehearseTooLong(false);
    setParentSafe(null);
    setSampleIndex(0);
    setParentDraft(PARENT_SAMPLES[0].en);
    setParentLang(null);
    setParentResult(null);
    setParentBusy(false);
    setParentAbuse(false);
    setParentClearRisk(false);
    setParentTooLong(false);
    setShowCheckIn(false);
    setCheckInTarget(null);
    setCheckingWalkedIn(false);
    setCheckError(false);
    setInFlightCount(0);
  }

  const activeLine = customLine?.step === step ? customLine.text : copy.firstLine;

  useEffect(() => {
    mountedRef.current = true;
    const node = screenRef.current;
    const inputEvents = [
      'beforeinput',
      'input',
      'change',
      'paste',
      'drop',
      'compositionstart',
      'compositionupdate',
      'compositionend',
    ] as const;
    const onNativeInputEvent = () => {
      cancelPendingIntent();
    };
    if (node) {
      for (const type of inputEvents) {
        node.addEventListener(type, onNativeInputEvent, true);
      }
    }
    const gate = gateRef.current;
    if (gate) {
      gate.setInFlightListener((count) => {
        if (mountedRef.current) {
          setInFlightCount(count);
        }
      });
      setInFlightCount(gate.getInFlightSize());
    }
    return () => {
      mountedRef.current = false;
      if (node) {
        for (const type of inputEvents) {
          node.removeEventListener(type, onNativeInputEvent, true);
        }
      }
      busyRef.current = false;
      latestParentDisplayReqIdRef.current += 1;
      latestRehearseDisplayReqIdRef.current += 1;
      gateRef.current?.setInFlightListener(null);
      gateRef.current?.dispose();
    };
  }, []);

  useEffect(() => {
    latestParentDisplayReqIdRef.current += 1;
    latestRehearseDisplayReqIdRef.current += 1;
    busyRef.current = false;
    draftRef.current = '';
    parentDraftValRef.current = PARENT_SAMPLES[0].en;
    turnsRef.current = [];
    customLineRef.current = null;
    pendingFocusRef.current = null;
    gateRef.current?.reset(
      step,
      { rehearse: '', parent: PARENT_SAMPLES[0].en },
      { rehearse: false, parent: true },
    );
    setInFlightCount(0);
  }, [step]);

  const showAbuseCard = !showCheckIn && (parentAbuse || rehearseAbuse);

  useEffect(() => {
    if (safetyOpen) {
      cancelPendingIntent();
    }
  }, [safetyOpen]);

  useEffect(() => {
    if (showAbuseCard || showCheckIn) {
      cancelPendingIntent();
    }
  }, [showAbuseCard, showCheckIn]);

  useEffect(() => {
    if (showAbuseCard) {
      abuseTitleRef.current?.focus();
    }
  }, [showAbuseCard]);

  useEffect(() => {
    if (!showCheckIn && pendingFocusRef.current) {
      const target = pendingFocusRef.current;
      pendingFocusRef.current = null;
      if (target === 'rehearse') {
        rehearseInputRef.current?.focus();
      } else if (target === 'parent') {
        parentDraftRef.current?.focus();
      }
    }
  }, [showCheckIn]);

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

  const openCheckIn = (target: {
    scope: CheckInScope;
    field: GateField;
    text: string;
    turnId?: number;
  }) => {
    showCheckInRef.current = true;
    cancelPendingIntent();
    setCheckError(false);
    setCheckInTarget(target);
    setShowCheckIn(true);
  };

  const triggerSafetySheet = (source: 'rehearse' | 'parent') => {
    cancelPendingIntent();
    setCheckError(false);
    if (source === 'parent') {
      latestParentDisplayReqIdRef.current += 1;
      parentClearRiskRef.current = true;
      setParentBusy(false);
      setParentClearRisk(true);
      setParentResult(null);
      setParentLang(null);
      setCopied(false);
    } else {
      latestRehearseDisplayReqIdRef.current += 1;
      busyRef.current = false;
      rehearseClearRiskRef.current = true;
      setBusy(false);
      setRehearseClearRisk(true);
    }
    onOpenSafety();
  };

  const triggerRehearseAbuse = () => {
    latestRehearseDisplayReqIdRef.current += 1;
    busyRef.current = false;
    rehearseAbuseRef.current = true;
    showCheckInRef.current = false;
    cancelPendingIntent();
    setCheckError(false);
    setBusy(false);
    setRehearseAbuse(true);
    setRehearseClearRisk(false);
    setShowCheckIn(false);
    setCheckInTarget(null);
  };

  const rejectOversizeRehearseInput = (
    el: HTMLInputElement,
    rawInserted: string,
    prevent: () => void,
  ) => {
    const gate = ensureGateSession();
    cancelPendingIntent();
    if (!rawInserted) return;
    const inserted = rawInserted.replace(/[\r\n]+/g, '');
    const prev = draftRef.current;
    const start = el.selectionStart ?? prev.length;
    const end = el.selectionEnd ?? prev.length;
    const nextValue = prev.slice(0, start) + inserted + prev.slice(end);
    if (nextValue.length > MAX_DRAFT_CHARS) {
      prevent();
      gate.setFieldText('rehearse', prev, { accepted: false });
      setRehearseTooLong(true);
    }
  };

  const handleRehearsePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const rawPasted = e.clipboardData.getData('text');
    rejectOversizeRehearseInput(e.currentTarget, rawPasted, () => e.preventDefault());
  };

  const handleRehearseDrop = (e: React.DragEvent<HTMLInputElement>) => {
    const rawDropped =
      e.dataTransfer?.getData('text/plain') || e.dataTransfer?.getData('text') || '';
    rejectOversizeRehearseInput(e.currentTarget, rawDropped, () => e.preventDefault());
  };

  const handleRehearseChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const gate = ensureGateSession();
    cancelPendingIntent();
    const next = e.target.value;
    if (next.length > MAX_DRAFT_CHARS) {
      const prev = draftRef.current;
      const singleAtLimit = isSingleCharAtLimit(prev, next);
      const sel = Math.max(
        0,
        (e.currentTarget.selectionStart ?? prev.length) - (next.length - prev.length),
      );
      e.currentTarget.value = prev;
      try {
        e.currentTarget.setSelectionRange(sel, sel);
      } catch {
        // Ignore selection errors on unsupported input states
      }
      gate.setFieldText('rehearse', prev, { accepted: false });
      if (!singleAtLimit) {
        setRehearseTooLong(true);
      }
      return;
    }
    gate.setFieldText('rehearse', next);
    draftRef.current = next;
    setRehearseTooLong(false);
    setCheckError(false);
    setDraft(next);
    setRehearseClearRisk(false);
  };

  const handleRehearseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const gate = ensureGateSession();
    // Pressing Try immediately cancels any pending completion intent.
    cancelPendingIntent();
    setCheckError(false);
    const submittedDraft = draftRef.current;
    const trimmed = submittedDraft.trim();
    if (!trimmed || busyRef.current || turnsRef.current.length >= 2) return;

    setRehearseTooLong(false);

    const isAckSafe = gate.isDraftSafeAcked('rehearse', trimmed);
    const localRisk = classify(trimmed);
    if (localRisk === 'clear') {
      gate.recordLocalVerdict('rehearse', trimmed, 'clear');
      triggerSafetySheet('rehearse');
      return;
    }
    if (localRisk === 'ambiguous' && !isAckSafe) {
      gate.recordLocalVerdict('rehearse', trimmed, 'ambiguous');
      openCheckIn({ scope: 'draft', field: 'rehearse', text: trimmed });
      return;
    }
    if (hasAbuseCue(trimmed)) {
      gate.recordLocalVerdict('rehearse', trimmed, 'abuse');
      triggerRehearseAbuse();
      return;
    }

    const turn = gate.submitTurn(trimmed, { ackedSafe: isAckSafe, initialVerdict: localRisk });
    const req = gate.startRequest({
      field: 'rehearse',
      kind: 'rehearse',
      text: trimmed,
      turnId: turn.id,
    });
    latestRehearseDisplayReqIdRef.current = req.id;
    busyRef.current = true;
    setBusy(true);
    let settled = false;
    try {
      const nextTurn = turnsRef.current.length + 1;
      const res = await rehearseReply(step, trimmed, nextTurn, { allowAmbiguous: isAckSafe });
      const serverVerified =
        !demoMode &&
        (res.risk !== 'none' ||
          hasServerVerdict(trimmed) ||
          (isAckSafe && getServerVerdict(trimmed) === 'ambiguous'));
      const outcome = gate.settleRequest(req, res.risk, { verified: serverVerified });
      settled = true;

      if (outcome.staleSession || !mountedRef.current) return;
      if (outcome.shouldEscalate === 'clear') {
        triggerSafetySheet('rehearse');
        return;
      }
      if (outcome.shouldEscalate === 'abuse') {
        triggerRehearseAbuse();
        return;
      }
      if (outcome.shouldEscalate === 'ambiguous') {
        openCheckIn({
          scope: outcome.escalateScope ?? 'turn',
          field: 'rehearse',
          text: trimmed,
          turnId: outcome.escalateTurnId ?? turn.id,
        });
        return;
      }
      if (req.id !== latestRehearseDisplayReqIdRef.current) return;

      setRehearseClearRisk(false);
      setRehearseAbuse(false);
      gate.markTurnReplied(turn.id);
      const nextTurns = [...turnsRef.current, { id: turn.id, user: trimmed, reply: res.reply }];
      turnsRef.current = nextTurns;
      setTurns(nextTurns);
      gate.clearDraftAfterTry(submittedDraft);
      if (draftRef.current === submittedDraft) {
        draftRef.current = '';
        setDraft('');
      }
    } finally {
      if (!settled) {
        gate.settleRequest(req, 'none', { verified: false, failed: true });
      }
      if (
        mountedRef.current &&
        (req.id === latestRehearseDisplayReqIdRef.current ||
          gate.getInFlightForField('rehearse', 'rehearse').length === 0)
      ) {
        busyRef.current = false;
        setBusy(false);
      }
    }
  };

  const triggerParentAbuse = () => {
    latestParentDisplayReqIdRef.current += 1;
    parentAbuseRef.current = true;
    showCheckInRef.current = false;
    cancelPendingIntent();
    setCheckError(false);
    setParentAbuse(true);
    setParentResult(null);
    setParentLang(null);
    setParentBusy(false);
    setParentClearRisk(false);
    setShowCheckIn(false);
    setCheckInTarget(null);
    setCopied(false);
  };

  const handleParentSafeChange = (next: ParentSafety) => {
    ensureGateSession();
    parentSafeRef.current = next;
    latestParentDisplayReqIdRef.current += 1;
    cancelPendingIntent();
    setCheckError(false);
    setParentSafe(next);
    setParentAbuse(false);
    setParentBusy(false);
    setParentTooLong(false);
  };

  const rejectOversizeParentInput = (
    el: HTMLTextAreaElement,
    rawInserted: string,
    prevent: () => void,
  ) => {
    const gate = ensureGateSession();
    cancelPendingIntent();
    if (!rawInserted) return;
    const inserted = rawInserted.replace(/\r\n/g, '\n');
    const prev = parentDraftValRef.current;
    const start = el.selectionStart ?? prev.length;
    const end = el.selectionEnd ?? prev.length;
    const nextValue = prev.slice(0, start) + inserted + prev.slice(end);
    if (nextValue.length > MAX_DRAFT_CHARS) {
      prevent();
      gate.setFieldText('parent', prev, { accepted: false });
      setParentTooLong(true);
    }
  };

  const handleParentPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const rawPasted = e.clipboardData.getData('text');
    rejectOversizeParentInput(e.currentTarget, rawPasted, () => e.preventDefault());
  };

  const handleParentDrop = (e: React.DragEvent<HTMLTextAreaElement>) => {
    const rawDropped =
      e.dataTransfer?.getData('text/plain') || e.dataTransfer?.getData('text') || '';
    rejectOversizeParentInput(e.currentTarget, rawDropped, () => e.preventDefault());
  };

  const handleParentDraftChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const gate = ensureGateSession();
    cancelPendingIntent();
    const nextDraft = e.target.value;
    if (nextDraft.length > MAX_DRAFT_CHARS) {
      const prev = parentDraftValRef.current;
      const singleAtLimit = isSingleCharAtLimit(prev, nextDraft);
      const sel = Math.max(
        0,
        (e.currentTarget.selectionStart ?? prev.length) - (nextDraft.length - prev.length),
      );
      e.currentTarget.value = prev;
      try {
        e.currentTarget.setSelectionRange(sel, sel);
      } catch {
        // Ignore selection errors on unsupported textarea states
      }
      gate.setFieldText('parent', prev, { accepted: false });
      if (!singleAtLimit) {
        setParentTooLong(true);
      }
      return;
    }
    latestParentDisplayReqIdRef.current += 1;
    gate.setFieldText('parent', nextDraft, { isPreset: isPresetParentSample(nextDraft) });
    parentDraftValRef.current = nextDraft;
    setParentTooLong(false);
    setCheckError(false);
    setParentDraft(nextDraft);
    setParentResult(null);
    setParentLang(null);
    setParentBusy(false);
    setParentClearRisk(false);
    setCopied(false);
  };

  const runParentTranslation = async (
    lang: ParentLang,
    draftText: string,
    pickedSampleIdx: number,
  ) => {
    const gate = ensureGateSession();
    // Pressing a language button immediately cancels any pending completion intent.
    cancelPendingIntent();
    setCheckError(false);

    const trimmed = demoMode
      ? draftText.trim() || PARENT_SAMPLES[pickedSampleIdx].en
      : draftText.trim();
    if (!trimmed) return;

    setParentTooLong(false);

    const matchedPreset = PARENT_SAMPLES.find((s) => s.en === trimmed);
    if (demoMode || matchedPreset) {
      const sample = matchedPreset ?? PARENT_SAMPLES[pickedSampleIdx] ?? PARENT_SAMPLES[0];
      setParentAbuse(false);
      setParentClearRisk(false);
      setParentLang(lang);
      setParentBusy(false);
      setParentResult(sample.translations[lang]);
      setCopied(false);
      return;
    }

    const isAckSafe = gate.isDraftSafeAcked('parent', trimmed);
    const draftRisk = checkParentDraftRisk(trimmed);
    if (draftRisk === 'clear') {
      gate.recordLocalVerdict('parent', trimmed, 'clear');
      triggerSafetySheet('parent');
      return;
    }
    if (draftRisk === 'abuse') {
      gate.recordLocalVerdict('parent', trimmed, 'abuse');
      triggerParentAbuse();
      return;
    }
    if (draftRisk === 'ambiguous' && !isAckSafe) {
      gate.recordLocalVerdict('parent', trimmed, 'ambiguous');
      latestParentDisplayReqIdRef.current += 1;
      setParentBusy(false);
      setParentResult(null);
      setParentLang(null);
      setCopied(false);
      openCheckIn({ scope: 'draft', field: 'parent', text: trimmed });
      return;
    }

    const turn = gate.submitTurn(trimmed, {
      field: 'parent',
      ackedSafe: isAckSafe,
      initialVerdict: draftRisk,
    });
    const req = gate.startRequest({
      field: 'parent',
      kind: 'parent',
      text: trimmed,
      turnId: turn.id,
    });
    latestParentDisplayReqIdRef.current = req.id;
    setParentAbuse(false);
    setParentClearRisk(false);
    setParentLang(lang);
    setParentBusy(true);
    let settled = false;
    try {
      const res = await parentLine(lang, trimmed, { allowAmbiguous: isAckSafe });
      const serverVerified =
        !demoMode &&
        (res.risk !== 'none' ||
          hasServerVerdict(trimmed) ||
          (isAckSafe && getServerVerdict(trimmed) === 'ambiguous'));
      const outcome = gate.settleRequest(req, res.risk, { verified: serverVerified });
      settled = true;

      if (outcome.staleSession || !mountedRef.current) return;
      if (outcome.shouldEscalate === 'clear') {
        triggerSafetySheet('parent');
        return;
      }
      if (outcome.shouldEscalate === 'abuse') {
        triggerParentAbuse();
        return;
      }
      if (outcome.shouldEscalate === 'ambiguous') {
        setParentResult(null);
        setParentLang(null);
        setCopied(false);
        openCheckIn({
          scope: outcome.escalateScope ?? 'turn',
          field: 'parent',
          text: trimmed,
          turnId: outcome.escalateTurnId ?? turn.id,
        });
        return;
      }
      gate.markTurnReplied(turn.id);
      if (!outcome.isCurrentRevision || req.id !== latestParentDisplayReqIdRef.current) {
        return;
      }

      setParentResult({ line: res.line, back: res.back });
      setCopied(false);
    } finally {
      if (!settled) {
        gate.settleRequest(req, 'none', { verified: false, failed: true });
      }
      if (mountedRef.current && gate.getInFlightForField('parent', 'parent').length === 0) {
        setParentBusy(false);
      }
    }
  };

  const handleSelectSample = (idx: number) => {
    const gate = ensureGateSession();
    cancelPendingIntent();
    setCheckError(false);
    setParentTooLong(false);
    setSampleIndex(idx);
    const text = PARENT_SAMPLES[idx].en;
    gate.setFieldText('parent', text, { isPreset: true });
    parentDraftValRef.current = text;
    setParentDraft(text);
    setCopied(false);
    if (parentLang) {
      void runParentTranslation(parentLang, text, idx);
    }
  };

  const handleDismissCheckIn = () => {
    const gate = ensureGateSession();
    if (checkInTarget) {
      gate.ackSafe(checkInTarget);
    } else {
      gate.cancelIntent();
    }
    onDraftChangeRef.current?.();
    setCheckingWalkedIn(false);
    showCheckInRef.current = false;
    pendingFocusRef.current = checkInTarget?.field ?? null;
    setShowCheckIn(false);
    setCheckInTarget(null);
  };

  const handleClearPracticeText = () => {
    const gate = ensureGateSession();
    if (gate.hasAnyInFlight() || checkingWalkedIn) return;
    latestParentDisplayReqIdRef.current += 1;
    latestRehearseDisplayReqIdRef.current += 1;
    busyRef.current = false;
    draftRef.current = '';
    parentDraftValRef.current = PARENT_SAMPLES[0].en;
    turnsRef.current = [];
    customLineRef.current = null;
    gate.reset(
      step,
      { rehearse: '', parent: PARENT_SAMPLES[0].en },
      { rehearse: false, parent: true },
    );
    setDraft('');
    setTurns([]);
    setCustomLine(null);
    setBusy(false);
    setRehearseClearRisk(false);
    setRehearseAbuse(false);
    setRehearseTooLong(false);
    setSampleIndex(0);
    setParentDraft(PARENT_SAMPLES[0].en);
    setParentLang(null);
    setParentResult(null);
    setParentBusy(false);
    setParentAbuse(false);
    setParentClearRisk(false);
    setParentTooLong(false);
    setCopied(false);
    setShowCheckIn(false);
    setCheckInTarget(null);
    setCheckError(false);
    setCheckingWalkedIn(false);
    onDraftChangeRef.current?.();
  };

  const handleWalkedInClick = async () => {
    const gate = ensureGateSession();
    // Never celebrate while any safety request on this doorway is in flight,
    // a completion check is already running, or any safety UI is open.
    if (
      safetyOpenRef.current ||
      showCheckInRef.current ||
      rehearseAbuseRef.current ||
      parentAbuseRef.current ||
      rehearseClearRiskRef.current ||
      parentClearRiskRef.current ||
      checkingWalkedIn ||
      gate.hasAnyInFlight() ||
      gate.getPendingIntent() !== null
    ) {
      return;
    }
    if (step === 'parent' && parentSafe !== 'yes') {
      return;
    }

    setCheckError(false);

    const attemptStep = step;
    const appToken = onBeginCompletion?.();
    const intent = gate.beginCompletion(attemptStep, appToken);
    if (!intent) return;

    let setBusyFlag = false;
    const markChecking = () => {
      if (!setBusyFlag && mountedRef.current && gate.isIntentActive(intent)) {
        setBusyFlag = true;
        setCheckingWalkedIn(true);
      }
    };

    const makeContext = (): CelebrationContext => ({
      mounted: mountedRef.current,
      step: stepRef.current,
      safetyOpen: safetyOpenRef.current,
      checkInOpen: showCheckInRef.current,
      abuseOpen: rehearseAbuseRef.current || parentAbuseRef.current,
      clearRiskOpen: rehearseClearRiskRef.current || parentClearRiskRef.current,
      parentSafe: parentSafeRef.current,
      getExternalVerdict: getServerVerdict,
    });

    const handleEscalation = (esc: {
      risk: 'clear' | 'abuse' | 'ambiguous';
      field: GateField;
      text: string;
      scope: CheckInScope;
      turnId?: number;
    }) => {
      if (esc.risk === 'clear') {
        triggerSafetySheet(esc.field);
      } else if (esc.risk === 'abuse') {
        if (esc.field === 'parent') triggerParentAbuse();
        else triggerRehearseAbuse();
      } else if (esc.risk === 'ambiguous') {
        if (esc.field === 'parent') {
          setParentResult(null);
          setParentLang(null);
          setCopied(false);
        }
        openCheckIn({
          scope: esc.scope,
          field: esc.field,
          text: esc.text,
          turnId: esc.turnId,
        });
      }
    };

    try {
      // Wait for ALL in-flight safety requests on this doorway regardless of draft revision.
      if (gate.hasAnyInFlight()) {
        markChecking();
        const stillActive = await gate.waitForInFlight(intent);
        if (!stillActive || !mountedRef.current) return;
      }

      let decision = gate.canCelebrate(intent, makeContext());
      if (!decision.ok && decision.escalate) {
        handleEscalation(decision.escalate);
        return;
      }

      if (!decision.ok && decision.reason === 'unverified') {
        const convo = gate.getConversation();
        if (convo.hasContent) {
          if (!gate.isIntentActive(intent) || !mountedRef.current) return;
          markChecking();
          const activeField: GateField = attemptStep === 'parent' ? 'parent' : 'rehearse';
          const isAckSafe = gate.isConversationAcked(convo);
          const abortController = new AbortController();
          const checkReq = gate.startRequest({
            field: activeField,
            kind: 'check',
            revision: intent.revisions[activeField],
            text: convo.combinedText,
            abortController,
          });
          let res: { risk: GateRisk; failed: boolean } = { risk: 'ambiguous', failed: true };
          let outcome: ReturnType<DoorwayGate['settleRequest']> | null = null;
          try {
            res = await checkTextRisk(convo.combinedText, {
              demo: demoMode,
              allowAmbiguous: isAckSafe,
              signal: abortController.signal,
            });
          } finally {
            const aborted = abortController.signal.aborted;
            const localAmbiguousShortCircuit =
              !res.failed &&
              !aborted &&
              res.risk === 'ambiguous' &&
              !isAckSafe &&
              classifyGateRisk(convo.combinedText) === 'ambiguous';
            const serverVerified = !res.failed && !aborted && !localAmbiguousShortCircuit;
            outcome = gate.settleRequest(checkReq, res.risk, {
              verified: serverVerified,
              failed: res.failed,
              aborted,
            });
          }

          if (!mountedRef.current || outcome.staleSession) return;
          if (outcome.shouldEscalate) {
            handleEscalation({
              risk: outcome.shouldEscalate,
              field: activeField,
              text: convo.combinedText,
              scope: 'conversation',
            });
            return;
          }
          if (outcome.checkFailed) {
            setCheckError(true);
            return;
          }
          if (!gate.isIntentActive(intent)) return;
        }
      }

      // Final structural gate check: zero in-flight requests and all invariants satisfied.
      if (gate.hasAnyInFlight()) {
        markChecking();
        const stillActive = await gate.waitForInFlight(intent);
        if (!stillActive || !mountedRef.current) return;
      }

      decision = gate.canCelebrate(intent, makeContext());
      if (!decision.ok) {
        if (decision.escalate) {
          handleEscalation(decision.escalate);
        }
        return;
      }

      if (!gate.consumeIntent(intent)) return;
      unlockAudio();
      onWalkedIn({ token: intent.appToken, step: intent.step });
    } finally {
      if (mountedRef.current && gate.getPendingIntent()?.token === intent.token) {
        gate.cancelIntent();
      }
      if (mountedRef.current && setBusyFlag) {
        setCheckingWalkedIn(false);
      }
    }
  };

  const completionBusy = checkingWalkedIn || inFlightCount > 0;

  const showCompletionButton =
    !showCheckIn &&
    !rehearseClearRisk &&
    !rehearseAbuse &&
    (step !== 'parent' || (parentSafe === 'yes' && !parentAbuse && !parentClearRisk));

  return (
    <section
      ref={screenRef}
      className="screen-body is-spaced door-screen"
      aria-label={copy.title}
    >
      <div className="screen-head">
        <div className="mode-toggle" role="group" aria-label="Company mode">
          <button
            type="button"
            className="mode-btn"
            aria-pressed={!solo}
            onClick={() => {
              cancelPendingIntent();
              onChangeSolo(false);
            }}
          >
            {!solo && <span className="check-glyph" aria-hidden="true">&#10003;</span>}
            Together
          </button>
          <button
            type="button"
            className="mode-btn"
            aria-pressed={solo}
            onClick={() => {
              cancelPendingIntent();
              onChangeSolo(true);
            }}
          >
            {solo && <span className="check-glyph" aria-hidden="true">&#10003;</span>}
            On my own
          </button>
        </div>
        <h1 className="screen-title">{copy.title}</h1>
      </div>

      <div className="screen-center">
        {showCheckIn || showAbuseCard ? null : step === 'teacher' ? (
          <div className="door-art-slot">
            <DoorScene solo={solo} size={272} />
          </div>
        ) : step === 'parent' ? (
          parentSafe === 'yes' ? null : (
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
          {showCheckIn ? (
            <AmbiguousCheckIn
              onOpenSafety={() => {
                cancelPendingIntent();
                onOpenSafety();
              }}
              onDismiss={handleDismissCheckIn}
            />
          ) : showAbuseCard ? (
            <div
              className="abuse-card"
              data-testid="abuse-card"
              role="region"
              aria-labelledby="abuse-card-title"
            >
              <div className="abuse-head">
                <Pango pose="still" size={56} />
                <h2
                  id="abuse-card-title"
                  ref={abuseTitleRef}
                  tabIndex={-1}
                  className="abuse-title"
                >
                  {ABUSE_COPY.title}
                </h2>
              </div>
              <p className="abuse-body">{ABUSE_COPY.body}</p>
              <button
                type="button"
                className="btn btn-mint"
                onClick={() => {
                  setParentAbuse(false);
                  setRehearseAbuse(false);
                  onSelectStep('counsellor');
                }}
              >
                School counsellor
              </button>
              <div className="abuse-support-list" role="list" aria-label="Support contacts">
                {SAFETY_CONTACTS.map((c) => {
                  const secondaryAriaLabel =
                    c.id === 'mindline-1771'
                      ? 'WhatsApp mindline 6669 1771'
                      : (c.secondaryAriaLabel ?? `${c.secondaryLabel} ${c.name}`);
                  return (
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
                          aria-label={c.ariaLabel}
                          {...(c.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                        >
                          {c.urgent ? 'Call 995' : c.actionLabel}
                        </a>
                        {c.secondaryHref && c.secondaryLabel && (
                          <a
                            className="abuse-support-link"
                            href={c.secondaryHref}
                            aria-label={secondaryAriaLabel}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {c.secondaryLabel}
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : step === 'parent' ? (
            <div className="card">
                <p className="door-line-teacher">Is it safe to tell them?</p>

                <div className="parent-choice-row" role="group" aria-label="Parent safety check">
                  <button
                    type="button"
                    className={`btn btn-sm parent-choice-btn ${parentSafe === 'yes' ? 'btn-mint' : 'btn-secondary'}`}
                    data-testid="parent-yes"
                    aria-pressed={parentSafe === 'yes'}
                    onClick={() => handleParentSafeChange('yes')}
                  >
                    {parentSafe === 'yes' && <span className="check-glyph" aria-hidden="true">&#10003;</span>}
                    Yes
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm parent-choice-btn ${parentSafe === 'no' ? 'btn-primary' : 'btn-secondary'}`}
                    data-testid="parent-no"
                    aria-pressed={parentSafe === 'no'}
                    onClick={() => handleParentSafeChange('no')}
                  >
                    {parentSafe === 'no' && <span className="check-glyph" aria-hidden="true">&#10003;</span>}
                    No
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm parent-choice-btn ${parentSafe === 'unsure' ? 'btn-primary' : 'btn-secondary'}`}
                    data-testid="parent-unsure"
                    aria-pressed={parentSafe === 'unsure'}
                    onClick={() => handleParentSafeChange('unsure')}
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
                          ref={parentDraftRef}
                          className="text-area"
                          rows={3}
                          value={parentDraft}
                          onBeforeInput={() => cancelPendingIntent()}
                          onInput={() => cancelPendingIntent()}
                          onCompositionStart={() => cancelPendingIntent()}
                          onCompositionUpdate={() => cancelPendingIntent()}
                          onCompositionEnd={() => cancelPendingIntent()}
                          onPaste={handleParentPaste}
                          onDrop={handleParentDrop}
                          onChange={handleParentDraftChange}
                        />
                        {parentTooLong && (
                          <p
                            data-testid="parent-oversize-error"
                            role="alert"
                            style={{
                              fontSize: '13px',
                              fontWeight: 600,
                              color: 'var(--ink)',
                              margin: '-4px 0 0',
                            }}
                          >
                            {OVERSIZE_ERROR_MSG}
                          </p>
                        )}
                        {parentDraft.length >= DRAFT_COUNTER_THRESHOLD && (
                          <p
                            data-testid="parent-char-count"
                            aria-live="polite"
                            style={{
                              fontSize: '12px',
                              fontWeight: 600,
                              color:
                                parentDraft.length >= MAX_DRAFT_CHARS
                                  ? 'var(--ink)'
                                  : 'var(--ink-muted)',
                              textAlign: 'right',
                              fontVariantNumeric: 'tabular-nums',
                              margin: '-4px 0 0',
                            }}
                          >
                            {parentDraft.length}/{MAX_DRAFT_CHARS}
                          </p>
                        )}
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
                    {step === 'counsellor' && !demoMode && (
                      <p className="counsellor-next-step">
                        Paste it into your school&apos;s counselling booking page or email.
                      </p>
                    )}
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
                    <p className="drawer-note">AI practice · not a real person</p>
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

                    {(turns.length < 2 || draft.length > 0) && (
                      <>
                        {turns.length < 2 ? (
                          <form className="input-row" onSubmit={handleRehearseSubmit}>
                            <input
                              ref={rehearseInputRef}
                              type="text"
                              className="text-input"
                              placeholder={copy.rehearsePlaceholder}
                              value={draft}
                              onBeforeInput={() => cancelPendingIntent()}
                              onInput={() => cancelPendingIntent()}
                              onCompositionStart={() => cancelPendingIntent()}
                              onCompositionUpdate={() => cancelPendingIntent()}
                              onCompositionEnd={() => cancelPendingIntent()}
                              onPaste={handleRehearsePaste}
                              onDrop={handleRehearseDrop}
                              onChange={handleRehearseChange}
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
                          <input
                            ref={rehearseInputRef}
                            type="text"
                            className="text-input"
                            placeholder={copy.rehearsePlaceholder}
                            value={draft}
                            onBeforeInput={() => cancelPendingIntent()}
                            onInput={() => cancelPendingIntent()}
                            onCompositionStart={() => cancelPendingIntent()}
                            onCompositionUpdate={() => cancelPendingIntent()}
                            onCompositionEnd={() => cancelPendingIntent()}
                            onPaste={handleRehearsePaste}
                            onDrop={handleRehearseDrop}
                            onChange={handleRehearseChange}
                            aria-label="Try your first line"
                          />
                        )}
                        {rehearseTooLong && (
                          <p
                            data-testid="rehearse-oversize-error"
                            role="alert"
                            style={{
                              fontSize: '13px',
                              fontWeight: 600,
                              color: 'var(--ink)',
                              margin: '-4px 0 0',
                            }}
                          >
                            {OVERSIZE_ERROR_MSG}
                          </p>
                        )}
                        {draft.length >= DRAFT_COUNTER_THRESHOLD && (
                          <p
                            data-testid="rehearse-char-count"
                            aria-live="polite"
                            style={{
                              fontSize: '12px',
                              fontWeight: 600,
                              color:
                                draft.length >= MAX_DRAFT_CHARS
                                  ? 'var(--ink)'
                                  : 'var(--ink-muted)',
                              textAlign: 'right',
                              fontVariantNumeric: 'tabular-nums',
                              margin: '-4px 0 0',
                            }}
                          >
                            {draft.length}/{MAX_DRAFT_CHARS}
                          </p>
                        )}
                      </>
                    )}

                    {turns.length >= 2 && (
                      <button
                        type="button"
                        className="btn btn-mint btn-sm"
                        onClick={() => {
                          const gate = ensureGateSession();
                          gate.bumpRevision('rehearse');
                          cancelPendingIntent();
                          setCheckError(false);
                          const opening = turnsRef.current[0];
                          if (opening) {
                            const nextCustom = { step, text: opening.user };
                            customLineRef.current = nextCustom;
                            setCustomLine(nextCustom);
                          }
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
          {checkError && !showCheckIn && !showAbuseCard && (
            <div
              className="card"
              data-testid="check-unavailable"
              role="status"
              aria-live="polite"
            >
              <p style={{ fontSize: '15px', fontWeight: 600, color: 'var(--ink)', margin: 0 }}>
                We couldn&apos;t check your practice text.
              </p>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  data-testid="check-retry"
                  disabled={completionBusy}
                  onClick={() => void handleWalkedInClick()}
                >
                  Try again
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  data-testid="check-clear"
                  disabled={completionBusy}
                  onClick={handleClearPracticeText}
                >
                  Clear practice text
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {showCompletionButton && (
        <button
          type="button"
          className="btn btn-primary"
          data-testid="walked-in"
          disabled={completionBusy}
          aria-busy={completionBusy}
          onClick={() => void handleWalkedInClick()}
        >
          {copy.completionLabel}
        </button>
      )}
    </section>
  );
}
