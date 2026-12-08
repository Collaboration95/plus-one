import { useCallback, useEffect, useRef, useState } from 'react';
import { isDemo, type StepId } from './llm';
import {
  buildPassMessage,
  defaultChipsForStep,
  DEMO_DEFAULT_AWKWARD,
  DEMO_DEFAULT_CHIPS,
  DEMO_DEFAULT_STEP,
  type ChipId,
} from './script';
import {
  broadcastEvent,
  isCleanMode,
  isStageMode,
  navigateHash,
  parseHashRoute,
  saveRatings,
  subscribeEvents,
  type AppRoute,
} from './store';
import { PhoneShell } from './components/PhoneShell';
import { unlockAudio } from './sound';
import { ChooseStepScreen } from './screens/ChooseStepScreen';
import { BuildPassScreen, type PassStage } from './screens/BuildPassScreen';
import { WingmanCardScreen } from './screens/WingmanCardScreen';
import { DoorwayScreen } from './screens/DoorwayScreen';
import { ClangScreen, type ClangScreenProps } from './screens/ClangScreen';
import { SafetySheet } from './screens/SafetySheet';
import { Stage } from './stage/Stage';
import { FriendChat } from './stage/FriendChat';

type FlowView = 'choose' | 'pass-edit' | 'pass-confirm' | 'pass-sent' | 'door' | 'clang';

interface FlowHistoryState {
  plusOneFlow: true;
  view: FlowView;
  passSent: boolean;
  solo: boolean;
  safety: boolean;
  depth: number;
  completionId?: number;
}

function viewToStepIndex(view: FlowView): number {
  switch (view) {
    case 'choose':
      return 0;
    case 'pass-edit':
    case 'pass-confirm':
      return 1;
    case 'pass-sent':
      return 2;
    case 'door':
      return 3;
    case 'clang':
      return 4;
  }
}

export function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseHashRoute());

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  if (route === 'stage') {
    return <Stage />;
  }

  return <PhoneApp route={route} />;
}

function PhoneApp({ route }: { route: 'requester' | 'friend' }) {
  const demo = isDemo();
  const clean = isCleanMode();
  const stage = isStageMode();

  const [flowView, setFlowView] = useState<FlowView>('choose');

  const [step, setStep] = useState<StepId>(DEMO_DEFAULT_STEP);
  // Each new step starts unrated; past ratings stay in local history only.
  const [awkward, setAwkward] = useState<number | null>(() => (demo ? DEMO_DEFAULT_AWKWARD : null));
  const [actualAwkward, setActualAwkward] = useState<number | null>(null);

  const [chips, setChips] = useState<ChipId[]>(DEMO_DEFAULT_CHIPS);
  const [includeLink, setIncludeLink] = useState(true);
  const [passSent, setPassSent] = useState(false);
  const [solo, setSolo] = useState(false);

  const [safetyOpen, setSafetyOpen] = useState(false);
  const [incomingPass, setIncomingPass] = useState(false);
  const [incomingPassMessage, setIncomingPassMessage] = useState<string>(() =>
    buildPassMessage(DEMO_DEFAULT_CHIPS, DEMO_DEFAULT_STEP),
  );
  const [friendCardOpen, setFriendCardOpen] = useState(false);
  const [friendReply, setFriendReply] = useState<boolean | null>(null);

  const flowViewRef = useRef<FlowView>(flowView);
  const stepRef = useRef<StepId>(step);
  const passSentRef = useRef<boolean>(passSent);
  const soloRef = useRef<boolean>(solo);
  const safetyOpenRef = useRef<boolean>(safetyOpen);
  const completionCounterRef = useRef<number>(0);
  const validCompletionIdRef = useRef<number | null>(null);
  const activeCompletionTokenRef = useRef<number>(0);
  const flowStackRef = useRef<FlowHistoryState[]>([
    {
      plusOneFlow: true,
      view: 'choose',
      passSent: false,
      solo: false,
      safety: false,
      depth: 0,
    },
  ]);

  flowViewRef.current = flowView;
  stepRef.current = step;
  passSentRef.current = passSent;
  soloRef.current = solo;
  safetyOpenRef.current = safetyOpen;

  // Seed initial history state so browser Back and labelled Back traverse the same screens
  useEffect(() => {
    if (stage || route !== 'requester' || typeof window === 'undefined') return;
    const rootEntry: FlowHistoryState = {
      plusOneFlow: true,
      view: flowViewRef.current,
      passSent: passSentRef.current,
      solo: soloRef.current,
      safety: safetyOpenRef.current,
      depth: 0,
    };
    flowStackRef.current = [rootEntry];
    window.history.replaceState(rootEntry, '');
  }, [stage, route]);

  useEffect(() => {
    if (stage || typeof window === 'undefined') return;

    const onPopState = (e: PopStateEvent) => {
      const st = e.state as Partial<FlowHistoryState> | null;

      if (route === 'friend') {
        if (safetyOpenRef.current && !st?.safety) {
          setSafetyOpen(false);
        }
        return;
      }

      if (st?.plusOneFlow && st.view) {
        activeCompletionTokenRef.current += 1;
        const nextEntry: FlowHistoryState = {
          plusOneFlow: true,
          view: st.view,
          passSent: Boolean(st.passSent),
          solo: Boolean(st.solo),
          safety: Boolean(st.safety),
          depth: typeof st.depth === 'number' ? st.depth : 0,
          ...(typeof st.completionId === 'number' ? { completionId: st.completionId } : {}),
        };

        // Block browser Forward into a previously invalidated celebration.
        if (nextEntry.view === 'clang') {
          const isValidClang =
            typeof nextEntry.completionId === 'number' &&
            nextEntry.completionId === validCompletionIdRef.current;
          if (!isValidClang) {
            const doorEntry: FlowHistoryState = {
              plusOneFlow: true,
              view: 'door',
              passSent: nextEntry.passSent,
              solo: nextEntry.solo,
              safety: false,
              depth: nextEntry.depth,
            };
            const trimmed = flowStackRef.current.slice(0, doorEntry.depth);
            trimmed[doorEntry.depth] = doorEntry;
            flowStackRef.current = trimmed;
            window.history.replaceState(doorEntry, '');

            safetyOpenRef.current = false;
            flowViewRef.current = 'door';
            setSafetyOpen(false);
            setFlowView('door');
            setPassSent(doorEntry.passSent);
            setSolo(doorEntry.solo);
            if (!doorEntry.passSent) {
              setFriendReply(null);
            }
            return;
          }
        } else {
          // Returning to doorway (or any non-clang screen) invalidates prior completion.
          validCompletionIdRef.current = null;
        }

        const trimmed = flowStackRef.current.slice(0, nextEntry.depth);
        trimmed[nextEntry.depth] = nextEntry;
        flowStackRef.current = trimmed;

        safetyOpenRef.current = nextEntry.safety;
        flowViewRef.current = nextEntry.view;
        setSafetyOpen(nextEntry.safety);
        setFlowView(nextEntry.view);
        setPassSent(nextEntry.passSent);
        setSolo(nextEntry.solo);
        if (!nextEntry.passSent) {
          setFriendReply(null);
        }
        return;
      }

      if (safetyOpenRef.current && !st?.safety) {
        activeCompletionTokenRef.current += 1;
        safetyOpenRef.current = false;
        setSafetyOpen(false);
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [stage, route]);

  useEffect(() => {
    return subscribeEvents((ev) => {
      if (ev.type === 'pass-sent') {
        setIncomingPass(true);
        if (ev.message) {
          setIncomingPassMessage(ev.message);
        }
      } else if (ev.type === 'friend-reply') {
        setFriendReply(ev.yes);
      }
    });
  }, []);

  const invalidateCompletion = useCallback(() => {
    validCompletionIdRef.current = null;
    activeCompletionTokenRef.current += 1;
  }, []);

  const beginCompletionAttempt = useCallback(() => {
    return ++activeCompletionTokenRef.current;
  }, []);

  const pushFlowView = useCallback(
    (next: FlowView, opts?: { passSent?: boolean; solo?: boolean; completionId?: number }) => {
      activeCompletionTokenRef.current += 1;
      const nextPassSent = opts?.passSent ?? passSentRef.current;
      const nextSolo = opts?.solo ?? soloRef.current;
      const stack = flowStackRef.current;
      const current = stack[stack.length - 1];

      if (next !== 'clang') {
        validCompletionIdRef.current = null;
      }

      flowViewRef.current = next;
      setFlowView(next);
      setPassSent(nextPassSent);
      setSolo(nextSolo);

      // Avoid pushing a duplicate history entry for the same distinct screen
      if (current && current.view === next && !current.safety) {
        const updated: FlowHistoryState = {
          plusOneFlow: true,
          view: next,
          passSent: nextPassSent,
          solo: nextSolo,
          safety: false,
          depth: current.depth,
          ...(typeof opts?.completionId === 'number' ? { completionId: opts.completionId } : {}),
        };
        flowStackRef.current = [...stack.slice(0, -1), updated];
        if (!stage && route === 'requester' && typeof window !== 'undefined') {
          window.history.replaceState(updated, '');
        }
        return;
      }

      const nextDepth = current ? current.depth + 1 : 1;
      const entry: FlowHistoryState = {
        plusOneFlow: true,
        view: next,
        passSent: nextPassSent,
        solo: nextSolo,
        safety: false,
        depth: nextDepth,
        ...(typeof opts?.completionId === 'number' ? { completionId: opts.completionId } : {}),
      };
      flowStackRef.current = [...stack, entry];
      if (!stage && route === 'requester' && typeof window !== 'undefined') {
        window.history.pushState(entry, '');
      }
    },
    [stage, route],
  );

  const replaceFlowView = useCallback(
    (next: FlowView, opts?: { passSent?: boolean; solo?: boolean }) => {
      activeCompletionTokenRef.current += 1;
      const nextPassSent = opts?.passSent ?? passSentRef.current;
      const nextSolo = opts?.solo ?? soloRef.current;
      const stack = flowStackRef.current;
      const current = stack[stack.length - 1];
      const depth = current ? current.depth : 0;

      if (next !== 'clang') {
        validCompletionIdRef.current = null;
      }

      const entry: FlowHistoryState = {
        plusOneFlow: true,
        view: next,
        passSent: nextPassSent,
        solo: nextSolo,
        safety: false,
        depth,
      };
      flowStackRef.current =
        stack.length > 0 ? [...stack.slice(0, -1), entry] : [entry];

      flowViewRef.current = next;
      setFlowView(next);
      setPassSent(nextPassSent);
      setSolo(nextSolo);

      if (!stage && route === 'requester' && typeof window !== 'undefined') {
        window.history.replaceState(entry, '');
      }
    },
    [stage, route],
  );

  const openSafety = useCallback(() => {
    activeCompletionTokenRef.current += 1;
    if (safetyOpenRef.current) return;
    safetyOpenRef.current = true;
    setSafetyOpen(true);
    if (!stage && typeof window !== 'undefined') {
      const stack = flowStackRef.current;
      const current = stack[stack.length - 1];
      const entry: FlowHistoryState = {
        plusOneFlow: true,
        view: flowViewRef.current,
        passSent: passSentRef.current,
        solo: soloRef.current,
        safety: true,
        depth: current ? current.depth + 1 : 1,
        ...(typeof current?.completionId === 'number'
          ? { completionId: current.completionId }
          : {}),
      };
      flowStackRef.current = [...stack, entry];
      window.history.pushState(entry, '');
    }
  }, [stage]);

  const closeSafety = useCallback(() => {
    if (!safetyOpenRef.current) return;
    safetyOpenRef.current = false;
    setSafetyOpen(false);
    if (!stage && typeof window !== 'undefined') {
      const st = window.history.state as Partial<FlowHistoryState> | null;
      if (st?.safety) {
        window.history.back();
      }
    }
  }, [stage]);

  const handleBack = useCallback(() => {
    activeCompletionTokenRef.current += 1;
    if (!stage && route === 'requester' && typeof window !== 'undefined') {
      const st = window.history.state as Partial<FlowHistoryState> | null;
      if (st?.plusOneFlow && typeof st.depth === 'number' && st.depth > 0) {
        window.history.back();
        return;
      }
    }

    const stack = flowStackRef.current;
    if (stack.length > 1) {
      const nextStack = stack.slice(0, -1);
      const prev = nextStack[nextStack.length - 1];
      if (prev.view !== 'clang') {
        validCompletionIdRef.current = null;
      }
      flowStackRef.current = nextStack;
      flowViewRef.current = prev.view;
      safetyOpenRef.current = prev.safety;
      setFlowView(prev.view);
      setPassSent(prev.passSent);
      setSolo(prev.solo);
      setSafetyOpen(prev.safety);
      if (!prev.passSent) {
        setFriendReply(null);
      }
      return;
    }

    validCompletionIdRef.current = null;
    flowViewRef.current = 'choose';
    setFlowView('choose');
    setPassSent(false);
    setSolo(false);
    setFriendReply(null);
  }, [stage, route]);

  const handleSelectStep = useCallback((nextStep: StepId) => {
    activeCompletionTokenRef.current += 1;
    stepRef.current = nextStep;
    setStep((prev) => {
      if (prev !== nextStep) {
        setChips(defaultChipsForStep(nextStep));
      }
      return nextStep;
    });
  }, []);

  const handleChangeSolo = useCallback(
    (nextSolo: boolean) => {
      setSolo(nextSolo);
      const stack = flowStackRef.current;
      const current = stack[stack.length - 1];
      if (current) {
        const updated: FlowHistoryState = { ...current, solo: nextSolo };
        flowStackRef.current = [...stack.slice(0, -1), updated];
        if (!stage && route === 'requester' && typeof window !== 'undefined') {
          window.history.replaceState(updated, '');
        }
      }
    },
    [stage, route],
  );

  const handleChangeAwkward = (value: number) => {
    setAwkward(value);
    if (!demo) saveRatings(value, actualAwkward);
  };

  const handleSelectActual = (value: number) => {
    setActualAwkward(value);
    if (!demo) saveRatings(awkward, value);
  };

  const handleToggleChip = (chip: ChipId) => {
    setChips((prev) =>
      prev.includes(chip) ? prev.filter((c) => c !== chip) : [...prev, chip],
    );
  };

  const handleOpenShare = () => {
    pushFlowView('pass-confirm', { passSent: false, solo: false });
  };

  const handleConfirmSent = () => {
    setFriendReply(null);
    broadcastEvent({ type: 'pass-sent', message: buildPassMessage(chips, step) });
    replaceFlowView('pass-sent', { passSent: true, solo: false });
  };

  const handleFriendReply = (yes: boolean) => {
    setFriendReply(yes);
    broadcastEvent({ type: 'friend-reply', yes });
  };

  const handleFriendSendInChat = (yes: boolean) => {
    setFriendReply(yes);
    setFriendCardOpen(false);
    broadcastEvent({ type: 'friend-reply', yes });
  };

  const handleWalkedIn = useCallback(
    (attempt?: { token?: number; step?: StepId }) => {
      if (flowViewRef.current !== 'door' || safetyOpenRef.current) return;
      if (attempt?.step !== undefined && attempt.step !== stepRef.current) return;
      if (attempt?.token !== undefined && attempt.token !== activeCompletionTokenRef.current) {
        return;
      }
      activeCompletionTokenRef.current += 1;
      unlockAudio();
      broadcastEvent({ type: 'walked-in' });
      setActualAwkward(null);
      const completionId = ++completionCounterRef.current;
      validCompletionIdRef.current = completionId;
      pushFlowView('clang', { completionId });
    },
    [pushFlowView],
  );

  const handleDone = useCallback(() => {
    activeCompletionTokenRef.current += 1;
    validCompletionIdRef.current = null;
    setActualAwkward(null);
    setFriendReply(null);

    if (!stage && route === 'requester' && typeof window !== 'undefined') {
      const st = window.history.state as Partial<FlowHistoryState> | null;
      if (st?.plusOneFlow && typeof st.depth === 'number' && st.depth > 0) {
        window.history.go(-st.depth);
        return;
      }
    }

    const rootEntry: FlowHistoryState = {
      plusOneFlow: true,
      view: 'choose',
      passSent: false,
      solo: false,
      safety: false,
      depth: 0,
    };
    flowStackRef.current = [rootEntry];
    setPassSent(false);
    setSolo(false);
    setFlowView('choose');
    if (parseHashRoute() !== 'requester') {
      navigateHash('requester');
    }
  }, [stage, route]);

  const isFriendRoute = route === 'friend';

  if (isFriendRoute && stage && !friendCardOpen) {
    return (
      <FriendChat
        incomingPass={incomingPass}
        passMessage={incomingPassMessage}
        replyChoice={friendReply}
        onOpenCard={() => setFriendCardOpen(true)}
      />
    );
  }

  const activeStep = isFriendRoute ? undefined : viewToStepIndex(flowView);
  const showBack = !isFriendRoute && flowView !== 'choose';

  const passStage: PassStage =
    flowView === 'pass-confirm'
      ? 'confirm'
      : flowView === 'pass-sent'
        ? 'sent'
        : 'edit';

  const clangExtraProps = {
    passSent,
    step,
  } as Partial<ClangScreenProps>;

  return (
    <PhoneShell
      isFriend={isFriendRoute}
      stageMode={stage}
      showDemoTag={demo && !clean}
      currentStep={activeStep}
      totalSteps={5}
      onBack={showBack ? handleBack : undefined}
      onOpenSafety={openSafety}
      safetyOpen={safetyOpen}
      safetyOverlay={<SafetySheet onClose={closeSafety} />}
    >
      {isFriendRoute ? (
        <WingmanCardScreen
          demo={demo}
          incomingPass={incomingPass}
          inAppPreview={false}
          stageMode={stage}
          onReply={handleFriendReply}
          onSendInChat={stage ? handleFriendSendInChat : undefined}
          onBackToChat={stage ? () => setFriendCardOpen(false) : undefined}
          onOpenSafety={openSafety}
        />
      ) : flowView === 'choose' ? (
        <ChooseStepScreen
          step={step}
          awkward={awkward}
          demo={demo}
          onSelectStep={handleSelectStep}
          onChangeAwkward={handleChangeAwkward}
          onBuildPass={() => {
            setFriendReply(null);
            pushFlowView('pass-edit', { passSent: false, solo: false });
          }}
          onSolo={() => {
            pushFlowView('door', { passSent: false, solo: true });
          }}
        />
      ) : flowView === 'pass-edit' || flowView === 'pass-confirm' || flowView === 'pass-sent' ? (
        <BuildPassScreen
          step={step}
          chips={chips}
          includeLink={includeLink}
          stage={passStage}
          demo={demo}
          stageMode={stage}
          friendReply={friendReply}
          onToggleChip={handleToggleChip}
          onToggleIncludeLink={() => setIncludeLink((v) => !v)}
          onOpenShare={handleOpenShare}
          onOpenSafety={openSafety}
          onConfirmSent={handleConfirmSent}
          onBackToPass={handleBack}
          onFriendComing={() => {
            pushFlowView('door', { passSent: true, solo: false });
          }}
          onSolo={() => {
            pushFlowView('door', { passSent: flowView === 'pass-sent', solo: true });
          }}
          onAskAnother={() => {
            setFriendReply(null);
            handleBack();
          }}
          onCancel={() => {
            setFriendReply(null);
            handleBack();
          }}
        />
      ) : flowView === 'door' ? (
        <DoorwayScreen
          step={step}
          solo={solo}
          safetyOpen={safetyOpen}
          onChangeSolo={handleChangeSolo}
          onSelectStep={handleSelectStep}
          onBackToSteps={handleDone}
          onBeginCompletion={beginCompletionAttempt}
          onWalkedIn={handleWalkedIn}
          onOpenSafety={openSafety}
          onDraftChange={invalidateCompletion}
        />
      ) : (
        <ClangScreen
          solo={solo}
          guessed={awkward}
          actual={actualAwkward}
          demo={demo}
          stageMode={stage}
          invitedFriend={passSent}
          onSelectActual={handleSelectActual}
          onDone={handleDone}
          {...clangExtraProps}
        />
      )}
    </PhoneShell>
  );
}
