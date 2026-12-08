import { useEffect, useRef, useState } from 'react';
import {
  ABUSE_COPY,
  checkTextRisk,
  getServerVerdict,
  hasServerVerdict,
  parentLine,
  rehearseReply,
  worstRisk,
  type GateRisk,
  type ParentLang,
  type StepId,
} from '../llm';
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
  const localRisk = classify(text);
  if (localRisk === 'clear') return 'clear';
  if (hasAbuseCue(text)) return 'abuse';
  if (localRisk === 'ambiguous') return 'ambiguous';
  return 'none';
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
  const [checkInSource, setCheckInSource] = useState<'rehearse' | 'parent' | null>(null);
  const [checkInText, setCheckInText] = useState<string | null>(null);
  const [safeDraftAck, setSafeDraftAck] = useState<string | null>(null);
  const [safeParentDraftAck, setSafeParentDraftAck] = useState<string | null>(null);
  const [checkingWalkedIn, setCheckingWalkedIn] = useState(false);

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
  const parentReqIdRef = useRef(0);
  const rehearseReqIdRef = useRef(0);
  const walkedInReqIdRef = useRef(0);
  const walkedInAbortRef = useRef<AbortController | null>(null);
  const textRevisionRef = useRef(0);
  const draftRef = useRef(draft);
  const parentDraftValRef = useRef(parentDraft);
  const busyRef = useRef(busy);
  const parentBusyRef = useRef(parentBusy);
  const rehearseInFlightRef = useRef<{
    reqId: number;
    text: string;
    promise: Promise<GateRisk>;
  } | null>(null);
  const parentInFlightRef = useRef<{
    reqId: number;
    text: string;
    promise: Promise<GateRisk>;
  } | null>(null);
  const draftVerdictsRef = useRef<Map<string, GateRisk>>(new Map());
  const safeTurnsAckRef = useRef<Set<string>>(new Set());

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

  const recordDraftVerdict = (text: string, risk: GateRisk): GateRisk => {
    const trimmed = text.trim();
    if (!trimmed) return 'none';
    const prev = draftVerdictsRef.current.get(trimmed);
    const next = prev ? worstRisk(prev, risk) : risk;
    draftVerdictsRef.current.set(trimmed, next);
    return next;
  };

  const cancelWalkedIn = (updateState = true) => {
    walkedInReqIdRef.current += 1;
    if (walkedInAbortRef.current) {
      walkedInAbortRef.current.abort();
      walkedInAbortRef.current = null;
    }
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
    setCheckInSource(null);
    setCheckInText(null);
    setSafeDraftAck(null);
    setSafeParentDraftAck(null);
    setCheckingWalkedIn(false);
  }

  const activeLine = customLine?.step === step ? customLine.text : copy.firstLine;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      parentReqIdRef.current += 1;
      rehearseReqIdRef.current += 1;
      walkedInReqIdRef.current += 1;
      busyRef.current = false;
      parentBusyRef.current = false;
      rehearseInFlightRef.current = null;
      parentInFlightRef.current = null;
      if (walkedInAbortRef.current) {
        walkedInAbortRef.current.abort();
        walkedInAbortRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    parentReqIdRef.current += 1;
    rehearseReqIdRef.current += 1;
    walkedInReqIdRef.current += 1;
    busyRef.current = false;
    parentBusyRef.current = false;
    rehearseInFlightRef.current = null;
    parentInFlightRef.current = null;
    draftVerdictsRef.current.clear();
    if (walkedInAbortRef.current) {
      walkedInAbortRef.current.abort();
      walkedInAbortRef.current = null;
    }
    textRevisionRef.current += 1;
    safeTurnsAckRef.current.clear();
    pendingFocusRef.current = null;
  }, [step]);

  const showAbuseCard = !showCheckIn && (parentAbuse || rehearseAbuse);

  useEffect(() => {
    if (safetyOpen) {
      cancelWalkedIn();
    }
  }, [safetyOpen]);

  useEffect(() => {
    if (showAbuseCard || showCheckIn) {
      cancelWalkedIn();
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

  const openCheckIn = (source: 'rehearse' | 'parent', text: string) => {
    showCheckInRef.current = true;
    cancelWalkedIn();
    setCheckInSource(source);
    setCheckInText(text);
    setShowCheckIn(true);
  };

  const triggerSafetySheet = (source: 'rehearse' | 'parent') => {
    cancelWalkedIn();
    if (source === 'parent') {
      parentReqIdRef.current += 1;
      parentInFlightRef.current = null;
      parentBusyRef.current = false;
      parentClearRiskRef.current = true;
      setParentBusy(false);
      setParentClearRisk(true);
      setParentResult(null);
      setParentLang(null);
      setCopied(false);
    } else {
      rehearseReqIdRef.current += 1;
      rehearseInFlightRef.current = null;
      busyRef.current = false;
      rehearseClearRiskRef.current = true;
      setBusy(false);
      setRehearseClearRisk(true);
    }
    onOpenSafety();
  };

  const triggerRehearseAbuse = () => {
    rehearseReqIdRef.current += 1;
    rehearseInFlightRef.current = null;
    busyRef.current = false;
    rehearseAbuseRef.current = true;
    showCheckInRef.current = false;
    cancelWalkedIn();
    setBusy(false);
    setRehearseAbuse(true);
    setRehearseClearRisk(false);
    setShowCheckIn(false);
    setCheckInSource(null);
    setCheckInText(null);
  };

  const handleRehearsePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const rawPasted = e.clipboardData.getData('text');
    if (!rawPasted) return;
    const pasted = rawPasted.replace(/[\r\n]+/g, '');
    const el = e.currentTarget;
    const start = el.selectionStart ?? draft.length;
    const end = el.selectionEnd ?? draft.length;
    const nextValue = draft.slice(0, start) + pasted + draft.slice(end);
    if (nextValue.length > MAX_DRAFT_CHARS) {
      e.preventDefault();
      setRehearseTooLong(true);
    }
  };

  const handleRehearseChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    if (next.length > MAX_DRAFT_CHARS) {
      const prev = draftRef.current;
      const singleAtLimit = isSingleCharAtLimit(prev, next);
      const sel = Math.max(0, (e.currentTarget.selectionStart ?? prev.length) - (next.length - prev.length));
      e.currentTarget.value = prev;
      try {
        e.currentTarget.setSelectionRange(sel, sel);
      } catch {
        // Ignore selection errors on unsupported input states
      }
      if (!singleAtLimit) {
        setRehearseTooLong(true);
      }
      return;
    }
    textRevisionRef.current += 1;
    cancelWalkedIn();
    setRehearseTooLong(false);
    setDraft(next);
    setRehearseClearRisk(false);
    setSafeDraftAck(null);
    onDraftChange?.();
  };

  const handleRehearseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const submittedDraft = draft;
    const trimmed = submittedDraft.trim();
    if (!trimmed || busyRef.current || turns.length >= 2) return;

    // Starting Try immediately cancels any pending completion attempt.
    cancelWalkedIn();
    onDraftChange?.();
    setRehearseTooLong(false);

    const isAckSafe = safeDraftAck === trimmed;

    const localRisk = classify(trimmed);
    if (localRisk === 'clear') {
      recordDraftVerdict(trimmed, 'clear');
      triggerSafetySheet('rehearse');
      return;
    }
    if (localRisk === 'ambiguous' && !isAckSafe) {
      recordDraftVerdict(trimmed, 'ambiguous');
      openCheckIn('rehearse', trimmed);
      return;
    }
    if (hasAbuseCue(trimmed)) {
      recordDraftVerdict(trimmed, 'abuse');
      triggerRehearseAbuse();
      return;
    }

    const reqId = ++rehearseReqIdRef.current;
    busyRef.current = true;
    setBusy(true);
    let resolveInFlight!: (risk: GateRisk) => void;
    const inFlightPromise = new Promise<GateRisk>((resolve) => {
      resolveInFlight = resolve;
    });
    const inFlightEntry = { reqId, text: trimmed, promise: inFlightPromise };
    rehearseInFlightRef.current = inFlightEntry;
    let settledRisk: GateRisk = 'none';
    try {
      const nextTurn = turns.length + 1;
      const res = await rehearseReply(step, trimmed, nextTurn, { allowAmbiguous: isAckSafe });
      settledRisk = res.risk;
      if (!mountedRef.current || reqId !== rehearseReqIdRef.current) return;
      const worst = recordDraftVerdict(trimmed, res.risk);
      settledRisk = worst;
      if (worst === 'clear') {
        triggerSafetySheet('rehearse');
        return;
      }
      if (worst === 'abuse') {
        triggerRehearseAbuse();
        return;
      }
      if (worst === 'ambiguous' && !isAckSafe) {
        openCheckIn('rehearse', trimmed);
        return;
      }
      if (isAckSafe) {
        safeTurnsAckRef.current.add(trimmed);
      }
      setRehearseClearRisk(false);
      setRehearseAbuse(false);
      setTurns((prev) => [...prev, { user: trimmed, reply: res.reply }]);
      const unchanged = draftRef.current === submittedDraft;
      setDraft((current) => (current === submittedDraft ? '' : current));
      if (unchanged) {
        setSafeDraftAck(null);
      }
    } finally {
      if (rehearseInFlightRef.current === inFlightEntry) {
        rehearseInFlightRef.current = null;
      }
      if (mountedRef.current && (reqId === rehearseReqIdRef.current || !rehearseInFlightRef.current)) {
        busyRef.current = false;
        setBusy(false);
      }
      resolveInFlight(settledRisk);
    }
  };

  const triggerParentAbuse = () => {
    parentReqIdRef.current += 1;
    parentInFlightRef.current = null;
    parentBusyRef.current = false;
    parentAbuseRef.current = true;
    showCheckInRef.current = false;
    cancelWalkedIn();
    setParentAbuse(true);
    setParentResult(null);
    setParentLang(null);
    setParentBusy(false);
    setParentClearRisk(false);
    setShowCheckIn(false);
    setCheckInSource(null);
    setCheckInText(null);
    setCopied(false);
  };

  const handleParentSafeChange = (next: ParentSafety) => {
    parentSafeRef.current = next;
    parentReqIdRef.current += 1;
    parentInFlightRef.current = null;
    parentBusyRef.current = false;
    cancelWalkedIn();
    setParentSafe(next);
    setParentAbuse(false);
    setParentBusy(false);
    setParentTooLong(false);
    onDraftChange?.();
  };

  const handleParentPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const rawPasted = e.clipboardData.getData('text');
    if (!rawPasted) return;
    const pasted = rawPasted.replace(/\r\n/g, '\n');
    const el = e.currentTarget;
    const start = el.selectionStart ?? parentDraft.length;
    const end = el.selectionEnd ?? parentDraft.length;
    const nextValue = parentDraft.slice(0, start) + pasted + parentDraft.slice(end);
    if (nextValue.length > MAX_DRAFT_CHARS) {
      e.preventDefault();
      setParentTooLong(true);
    }
  };

  const handleParentDraftChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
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
      if (!singleAtLimit) {
        setParentTooLong(true);
      }
      return;
    }
    parentReqIdRef.current += 1;
    parentInFlightRef.current = null;
    parentBusyRef.current = false;
    textRevisionRef.current += 1;
    cancelWalkedIn();
    setParentTooLong(false);
    setParentDraft(nextDraft);
    setParentResult(null);
    setParentLang(null);
    setParentBusy(false);
    setParentClearRisk(false);
    setSafeParentDraftAck(null);
    setCopied(false);
    onDraftChange?.();
  };

  const runParentTranslation = async (lang: ParentLang, draftText: string, pickedSampleIdx: number) => {
    const trimmed = demoMode
      ? (draftText.trim() || PARENT_SAMPLES[pickedSampleIdx].en)
      : draftText.trim();
    if (!trimmed) return;

    // Starting a translation immediately cancels any pending completion attempt.
    cancelWalkedIn();
    onDraftChange?.();
    setParentTooLong(false);

    const isAckSafe = safeParentDraftAck === trimmed;

    const draftRisk = checkParentDraftRisk(trimmed);
    if (draftRisk === 'clear') {
      recordDraftVerdict(trimmed, 'clear');
      triggerSafetySheet('parent');
      return;
    }
    if (draftRisk === 'abuse') {
      recordDraftVerdict(trimmed, 'abuse');
      triggerParentAbuse();
      return;
    }
    if (draftRisk === 'ambiguous' && !isAckSafe) {
      recordDraftVerdict(trimmed, 'ambiguous');
      parentReqIdRef.current += 1;
      parentInFlightRef.current = null;
      parentBusyRef.current = false;
      setParentBusy(false);
      setParentResult(null);
      setParentLang(null);
      setCopied(false);
      openCheckIn('parent', trimmed);
      return;
    }

    const reqId = ++parentReqIdRef.current;
    parentBusyRef.current = true;
    setParentAbuse(false);
    setParentClearRisk(false);
    setParentLang(lang);
    setParentBusy(true);
    let resolveInFlight!: (risk: GateRisk) => void;
    const inFlightPromise = new Promise<GateRisk>((resolve) => {
      resolveInFlight = resolve;
    });
    const inFlightEntry = { reqId, text: trimmed, promise: inFlightPromise };
    parentInFlightRef.current = inFlightEntry;
    let settledRisk: GateRisk = 'none';
    try {
      const res = await parentLine(lang, trimmed, { allowAmbiguous: isAckSafe });
      settledRisk = res.risk;
      if (!mountedRef.current) return;

      const sameActiveParentDraft =
        stepRef.current === 'parent' &&
        (demoMode || parentDraftValRef.current.trim() === trimmed);
      if (reqId !== parentReqIdRef.current) {
        if (sameActiveParentDraft && (res.risk === 'clear' || res.risk === 'abuse')) {
          recordDraftVerdict(trimmed, res.risk);
          if (res.risk === 'clear') {
            triggerSafetySheet('parent');
          } else {
            triggerParentAbuse();
          }
        }
        return;
      }

      const worst = recordDraftVerdict(trimmed, res.risk);
      settledRisk = worst;
      if (worst === 'clear') {
        triggerSafetySheet('parent');
        return;
      }
      if (worst === 'abuse') {
        triggerParentAbuse();
        return;
      }
      if (worst === 'ambiguous' && !isAckSafe) {
        setParentResult(null);
        setParentLang(null);
        openCheckIn('parent', trimmed);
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
      if (parentInFlightRef.current === inFlightEntry) {
        parentInFlightRef.current = null;
      }
      if (mountedRef.current && (reqId === parentReqIdRef.current || !parentInFlightRef.current)) {
        parentBusyRef.current = false;
        setParentBusy(false);
      }
      resolveInFlight(settledRisk);
    }
  };

  const handleSelectSample = (idx: number) => {
    textRevisionRef.current += 1;
    cancelWalkedIn();
    setParentTooLong(false);
    setSampleIndex(idx);
    const text = PARENT_SAMPLES[idx].en;
    setParentDraft(text);
    setSafeParentDraftAck(null);
    setCopied(false);
    onDraftChange?.();
    if (parentLang) {
      void runParentTranslation(parentLang, text, idx);
    }
  };

  const handleDismissCheckIn = () => {
    if (checkInText) {
      if (checkInSource === 'parent') {
        setSafeParentDraftAck(checkInText);
      } else if (checkInSource === 'rehearse') {
        setSafeDraftAck(checkInText);
        if (
          turns.some((t) => t.user.trim() === checkInText) ||
          (customLine && customLine.step === step && customLine.text.trim() === checkInText)
        ) {
          safeTurnsAckRef.current.add(checkInText);
        }
      }
    }
    showCheckInRef.current = false;
    pendingFocusRef.current = checkInSource;
    setShowCheckIn(false);
    setCheckInSource(null);
    setCheckInText(null);
  };

  const handleWalkedInClick = async () => {
    // Never celebrate while a completion check is already running or any safety UI is open.
    if (
      safetyOpenRef.current ||
      showCheckInRef.current ||
      rehearseAbuseRef.current ||
      parentAbuseRef.current ||
      rehearseClearRiskRef.current ||
      parentClearRiskRef.current ||
      checkingWalkedIn
    ) {
      return;
    }
    if (step === 'parent' && parentSafe !== 'yes') {
      return;
    }

    const attemptStep = step;
    const attemptRev = textRevisionRef.current;
    const attemptRehearseReqId = rehearseReqIdRef.current;
    const attemptParentReqId = parentReqIdRef.current;
    const attemptReqId = ++walkedInReqIdRef.current;
    if (walkedInAbortRef.current) {
      walkedInAbortRef.current.abort();
    }
    const abortController = new AbortController();
    walkedInAbortRef.current = abortController;
    const appToken = onBeginCompletion?.();

    const isStillCurrent = (allowInFlight = false): boolean =>
      mountedRef.current &&
      !abortController.signal.aborted &&
      walkedInReqIdRef.current === attemptReqId &&
      stepRef.current === attemptStep &&
      textRevisionRef.current === attemptRev &&
      rehearseReqIdRef.current === attemptRehearseReqId &&
      parentReqIdRef.current === attemptParentReqId &&
      (allowInFlight ||
        (!busyRef.current &&
          !parentBusyRef.current &&
          !rehearseInFlightRef.current &&
          !parentInFlightRef.current)) &&
      !safetyOpenRef.current &&
      !showCheckInRef.current &&
      !rehearseAbuseRef.current &&
      !parentAbuseRef.current &&
      !rehearseClearRiskRef.current &&
      !parentClearRiskRef.current &&
      (attemptStep !== 'parent' || parentSafeRef.current === 'yes');

    let setBusyFlag = false;
    const markChecking = () => {
      if (!setBusyFlag) {
        setBusyFlag = true;
        setCheckingWalkedIn(true);
      }
    };

    try {
      // Wait for any in-flight Try or translation for this screen before running completion checks.
      let waitedRisk: GateRisk = 'none';
      let waitedText: string | null = null;
      const waitedSource: 'rehearse' | 'parent' = attemptStep === 'parent' ? 'parent' : 'rehearse';
      while (
        (attemptStep === 'parent' ? parentInFlightRef.current : rehearseInFlightRef.current) !== null
      ) {
        const inFlight =
          attemptStep === 'parent' ? parentInFlightRef.current : rehearseInFlightRef.current;
        if (!inFlight) break;
        markChecking();
        const settledRisk = await inFlight.promise;
        const nextWorst = worstRisk(waitedRisk, settledRisk);
        if (nextWorst !== waitedRisk) {
          waitedRisk = nextWorst;
          waitedText = inFlight.text;
        }
        if (!isStillCurrent(true)) {
          return;
        }
      }

      if (!isStillCurrent(false)) {
        return;
      }

      if (waitedRisk === 'clear') {
        triggerSafetySheet(waitedSource);
        return;
      }
      if (waitedRisk === 'abuse') {
        if (waitedSource === 'parent') triggerParentAbuse();
        else triggerRehearseAbuse();
        return;
      }
      if (waitedRisk === 'ambiguous' && waitedText) {
        const ack =
          waitedSource === 'parent'
            ? safeParentDraftAck === waitedText
            : waitedText === safeDraftAck || safeTurnsAckRef.current.has(waitedText);
        if (!ack) {
          if (waitedSource === 'parent') {
            setParentResult(null);
            setParentLang(null);
            setCopied(false);
          }
          openCheckIn(waitedSource, waitedText);
          return;
        }
      }

      // Parent draft (any mode once the student said it is safe to tell them).
      if (attemptStep === 'parent') {
        const currentText = parentDraft.trim();
        const isPresetSample = PARENT_SAMPLES.some((s) => s.en === currentText);
        if (currentText && !isPresetSample) {
          const isAckSafe = safeParentDraftAck === currentText;
          const localRisk = checkParentDraftRisk(currentText);
          const known = worstRisk(
            draftVerdictsRef.current.get(currentText) ?? 'none',
            getServerVerdict(currentText) ?? 'none',
          );
          let worst = worstRisk(localRisk, known);
          if (worst === 'clear') {
            triggerSafetySheet('parent');
            return;
          }
          if (worst === 'abuse') {
            triggerParentAbuse();
            return;
          }
          if (worst === 'ambiguous' && !isAckSafe) {
            setParentResult(null);
            setParentLang(null);
            setCopied(false);
            openCheckIn('parent', currentText);
            return;
          }

          if (!hasServerVerdict(currentText)) {
            markChecking();
            const res = await checkTextRisk(currentText, {
              demo: demoMode,
              allowAmbiguous: isAckSafe,
              signal: abortController.signal,
            });
            if (!isStillCurrent(false)) {
              return;
            }
            worst = worstRisk(
              worst,
              worstRisk(res.risk, getServerVerdict(currentText) ?? 'none'),
            );
            if (worst === 'clear') {
              recordDraftVerdict(currentText, 'clear');
              triggerSafetySheet('parent');
              return;
            }
            if (worst === 'abuse') {
              recordDraftVerdict(currentText, 'abuse');
              triggerParentAbuse();
              return;
            }
            if (worst === 'ambiguous' && !isAckSafe) {
              if (!res.failed) recordDraftVerdict(currentText, 'ambiguous');
              setParentResult(null);
              setParentLang(null);
              setCopied(false);
              openCheckIn('parent', currentText);
              return;
            }
          }
        }
      }

      // Everything the student typed on this screen: the unsent rehearsal line,
      // earlier rehearsal turns, and their own opening line.
      const typed = Array.from(
        new Set(
          [
            draft,
            ...turns.map((t) => t.user),
            customLine && customLine.step === attemptStep ? customLine.text : '',
          ]
            .map((t) => t.trim())
            .filter(Boolean),
        ),
      );

      const isRehearseAckSafe = (text: string) =>
        text === safeDraftAck || safeTurnsAckRef.current.has(text);

      for (const text of typed) {
        const known = worstRisk(
          classify(text),
          worstRisk(
            draftVerdictsRef.current.get(text) ?? 'none',
            getServerVerdict(text) ?? 'none',
          ),
        );
        if (known === 'clear') {
          triggerSafetySheet('rehearse');
          return;
        }
      }
      for (const text of typed) {
        const known = worstRisk(
          hasAbuseCue(text) ? 'abuse' : 'none',
          worstRisk(
            draftVerdictsRef.current.get(text) ?? 'none',
            getServerVerdict(text) ?? 'none',
          ),
        );
        if (known === 'abuse') {
          triggerRehearseAbuse();
          return;
        }
      }
      for (const text of typed) {
        const known = worstRisk(
          classify(text),
          worstRisk(
            draftVerdictsRef.current.get(text) ?? 'none',
            getServerVerdict(text) ?? 'none',
          ),
        );
        if (known === 'ambiguous' && !isRehearseAckSafe(text)) {
          openCheckIn('rehearse', text);
          return;
        }
      }

      const unverified = typed.filter((t) => !hasServerVerdict(t));
      if (unverified.length > 0) {
        markChecking();
        for (const text of unverified) {
          const isAckSafe = isRehearseAckSafe(text);
          const res = await checkTextRisk(text, {
            demo: demoMode,
            allowAmbiguous: isAckSafe,
            signal: abortController.signal,
          });
          if (!isStillCurrent(false)) {
            return;
          }
          const worst = worstRisk(res.risk, getServerVerdict(text) ?? 'none');
          if (worst === 'clear') {
            recordDraftVerdict(text, 'clear');
            triggerSafetySheet('rehearse');
            return;
          }
          if (worst === 'abuse') {
            recordDraftVerdict(text, 'abuse');
            triggerRehearseAbuse();
            return;
          }
          if (worst === 'ambiguous' && !isAckSafe) {
            if (!res.failed) recordDraftVerdict(text, 'ambiguous');
            openCheckIn('rehearse', text);
            return;
          }
        }
      }

      if (!isStillCurrent(false)) {
        return;
      }
      if (walkedInAbortRef.current === abortController) {
        walkedInAbortRef.current = null;
      }
      unlockAudio();
      onWalkedIn({ token: appToken, step: attemptStep });
    } finally {
      if (walkedInReqIdRef.current === attemptReqId && mountedRef.current) {
        if (walkedInAbortRef.current === abortController) {
          walkedInAbortRef.current = null;
        }
        if (setBusyFlag) {
          setCheckingWalkedIn(false);
        }
      }
    }
  };

  const completionBusy = checkingWalkedIn;

  const showCompletionButton =
    !showCheckIn &&
    !rehearseClearRisk &&
    !rehearseAbuse &&
    (step !== 'parent' || (parentSafe === 'yes' && !parentAbuse && !parentClearRisk));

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
              onOpenSafety={onOpenSafety}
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
                          onPaste={handleParentPaste}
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

                    {turns.length < 2 ? (
                      <>
                        <form className="input-row" onSubmit={handleRehearseSubmit}>
                          <input
                            ref={rehearseInputRef}
                            type="text"
                            className="text-input"
                            placeholder={copy.rehearsePlaceholder}
                            value={draft}
                            onPaste={handleRehearsePaste}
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
                    ) : (
                      <button
                        type="button"
                        className="btn btn-mint btn-sm"
                        onClick={() => {
                          textRevisionRef.current += 1;
                          cancelWalkedIn();
                          const opening = turns[0];
                          if (opening) setCustomLine({ step, text: opening.user });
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
