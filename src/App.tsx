import { useCallback, useEffect, useRef, useState } from 'react';
import { isDemo, type StepId } from './llm';
import {
  buildPassMessage,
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
import { ChooseStepScreen } from './screens/ChooseStepScreen';
import { BuildPassScreen, type PassStage } from './screens/BuildPassScreen';
import { WingmanCardScreen } from './screens/WingmanCardScreen';
import { DoorwayScreen } from './screens/DoorwayScreen';
import { ClangScreen } from './screens/ClangScreen';
import { SafetySheet } from './screens/SafetySheet';
import { Stage } from './stage/Stage';
import { FriendChat } from './stage/FriendChat';

type FlowView = 'choose' | 'pass-edit' | 'pass-confirm' | 'pass-sent' | 'door' | 'clang';

interface FlowHistoryState {
  plusOneFlow?: boolean;
  view?: FlowView;
  safety?: boolean;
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
    buildPassMessage(DEMO_DEFAULT_CHIPS),
  );
  const [friendCardOpen, setFriendCardOpen] = useState(false);
  const [friendReply, setFriendReply] = useState<boolean | null>(null);

  const flowViewRef = useRef<FlowView>(flowView);
  const safetyOpenRef = useRef<boolean>(safetyOpen);
  const skipPopCountRef = useRef(0);
  const pushedDepthRef = useRef(0);

  flowViewRef.current = flowView;
  safetyOpenRef.current = safetyOpen;

  // Seed initial history state so browser Back stays inside the flow
  useEffect(() => {
    if (stage || typeof window === 'undefined') return;
    const current = (window.history.state ?? {}) as FlowHistoryState;
    if (!current.plusOneFlow) {
      window.history.replaceState(
        { ...current, plusOneFlow: true, view: flowViewRef.current, safety: false },
        '',
      );
    }
  }, [stage]);

  useEffect(() => {
    if (stage || typeof window === 'undefined') return;

    const onPopState = (e: PopStateEvent) => {
      if (skipPopCountRef.current > 0) {
        skipPopCountRef.current -= 1;
        return;
      }

      const st = (e.state ?? {}) as FlowHistoryState;
      if (safetyOpenRef.current && !st.safety) {
        setSafetyOpen(false);
        return;
      }

      if (st.plusOneFlow && st.view) {
        pushedDepthRef.current = Math.max(0, pushedDepthRef.current - 1);
        setFlowView(st.view);
        if (st.view === 'pass-sent') {
          setPassSent(true);
        } else if (st.view === 'choose') {
          setPassSent(false);
        }
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [stage]);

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

  const pushFlowView = useCallback(
    (next: FlowView) => {
      setFlowView(next);
      if (!stage && typeof window !== 'undefined') {
        pushedDepthRef.current += 1;
        window.history.pushState(
          { plusOneFlow: true, view: next, safety: false } satisfies FlowHistoryState,
          '',
        );
      }
    },
    [stage],
  );

  const replaceFlowView = useCallback(
    (next: FlowView) => {
      setFlowView(next);
      if (!stage && typeof window !== 'undefined') {
        window.history.replaceState(
          { plusOneFlow: true, view: next, safety: false } satisfies FlowHistoryState,
          '',
        );
      }
    },
    [stage],
  );

  const openSafety = useCallback(() => {
    if (safetyOpenRef.current) return;
    setSafetyOpen(true);
    if (!stage && typeof window !== 'undefined') {
      window.history.pushState(
        {
          plusOneFlow: true,
          view: flowViewRef.current,
          safety: true,
        } satisfies FlowHistoryState,
        '',
      );
    }
  }, [stage]);

  const closeSafety = useCallback(() => {
    if (!safetyOpenRef.current) return;
    setSafetyOpen(false);
    if (!stage && typeof window !== 'undefined') {
      const st = (window.history.state ?? {}) as FlowHistoryState;
      if (st.safety) {
        skipPopCountRef.current += 1;
        window.history.back();
      }
    }
  }, [stage]);

  const handleBack = useCallback(() => {
    let target: FlowView = 'choose';
    switch (flowViewRef.current) {
      case 'clang':
        target = 'door';
        break;
      case 'door':
        target = passSent ? 'pass-sent' : 'choose';
        break;
      case 'pass-sent':
      case 'pass-confirm':
        target = 'pass-edit';
        break;
      case 'pass-edit':
      case 'choose':
        target = 'choose';
        break;
    }

    setFlowView(target);
    if (!stage && typeof window !== 'undefined') {
      if (pushedDepthRef.current > 0) {
        pushedDepthRef.current -= 1;
        skipPopCountRef.current += 1;
        window.history.back();
      } else {
        window.history.replaceState(
          { plusOneFlow: true, view: target, safety: false } satisfies FlowHistoryState,
          '',
        );
      }
    }
  }, [passSent, stage]);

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
    pushFlowView('pass-confirm');
  };

  const handleConfirmSent = () => {
    setPassSent(true);
    setSolo(false);
    setFriendReply(null);
    broadcastEvent({ type: 'pass-sent', message: buildPassMessage(chips) });
    replaceFlowView('pass-sent');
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

  const handleWalkedIn = () => {
    broadcastEvent({ type: 'walked-in' });
    setActualAwkward(null);
    pushFlowView('clang');
  };

  const handleDone = () => {
    setPassSent(false);
    setSolo(false);
    setActualAwkward(null);
    setFriendReply(null);
    setFlowView('choose');
    if (!stage && typeof window !== 'undefined') {
      pushedDepthRef.current = 0;
      window.history.replaceState(
        { plusOneFlow: true, view: 'choose', safety: false } satisfies FlowHistoryState,
        '',
      );
    }
    navigateHash('requester');
  };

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
          onSelectStep={setStep}
          onChangeAwkward={handleChangeAwkward}
          onBuildPass={() => {
            setSolo(false);
            setPassSent(false);
            setFriendReply(null);
            pushFlowView('pass-edit');
          }}
          onSolo={() => {
            setSolo(true);
            setPassSent(false);
            pushFlowView('door');
          }}
        />
      ) : flowView === 'pass-edit' || flowView === 'pass-confirm' || flowView === 'pass-sent' ? (
        <BuildPassScreen
          chips={chips}
          includeLink={includeLink}
          stage={passStage}
          demo={demo}
          friendReply={friendReply}
          onToggleChip={handleToggleChip}
          onToggleIncludeLink={() => setIncludeLink((v) => !v)}
          onOpenShare={handleOpenShare}
          onConfirmSent={handleConfirmSent}
          onBackToPass={handleBack}
          onFriendComing={() => {
            setSolo(false);
            pushFlowView('door');
          }}
          onSolo={() => {
            setSolo(true);
            pushFlowView('door');
          }}
          onAskAnother={() => {
            setPassSent(false);
            setFriendReply(null);
            handleBack();
          }}
          onCancel={() => {
            setPassSent(false);
            setFriendReply(null);
            handleBack();
          }}
        />
      ) : flowView === 'door' ? (
        <DoorwayScreen
          step={step}
          solo={solo}
          onChangeSolo={setSolo}
          onSelectStep={setStep}
          onWalkedIn={handleWalkedIn}
          onOpenSafety={openSafety}
        />
      ) : (
        <ClangScreen
          solo={solo}
          guessed={awkward ?? 0}
          actual={actualAwkward}
          demo={demo}
          stageMode={stage}
          onSelectActual={handleSelectActual}
          onDone={handleDone}
        />
      )}
    </PhoneShell>
  );
}
