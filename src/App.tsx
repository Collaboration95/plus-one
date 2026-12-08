import { useEffect, useState } from 'react';
import { isDemo, type StepId } from './llm';
import {
  DEMO_DEFAULT_AWKWARD,
  DEMO_DEFAULT_CHIPS,
  DEMO_DEFAULT_STEP,
  type ChipId,
} from './script';
import {
  broadcastEvent,
  isCleanMode,
  loadRatings,
  navigateHash,
  parseHashRoute,
  saveRatings,
  subscribeEvents,
  type AppRoute,
} from './store';
import { PhoneShell } from './components/PhoneShell';
import { ChooseStepScreen } from './screens/ChooseStepScreen';
import { BuildPassScreen } from './screens/BuildPassScreen';
import { WingmanCardScreen } from './screens/WingmanCardScreen';
import { DoorwayScreen } from './screens/DoorwayScreen';
import { ClangScreen } from './screens/ClangScreen';
import { SafetySheet } from './screens/SafetySheet';

// Requester screen indices: 0=Choose, 1=Pass, 2=Wingman preview, 3=Doorway, 4=Clang
export function App() {
  const demo = isDemo();
  const clean = isCleanMode();

  const [route, setRoute] = useState<AppRoute>(() => parseHashRoute());
  const [screenIndex, setScreenIndex] = useState(0);
  const [inAppFriendPreview, setInAppFriendPreview] = useState(false);

  const [step, setStep] = useState<StepId>(DEMO_DEFAULT_STEP);
  const [awkward, setAwkward] = useState<number>(() => {
    if (demo) return DEMO_DEFAULT_AWKWARD;
    const saved = loadRatings();
    return saved?.guessed ?? DEMO_DEFAULT_AWKWARD;
  });
  const [actualAwkward, setActualAwkward] = useState<number | null>(null);

  const [chips, setChips] = useState<ChipId[]>(DEMO_DEFAULT_CHIPS);
  const [includeLink, setIncludeLink] = useState(true);
  const [passSent, setPassSent] = useState(false);
  const [solo, setSolo] = useState(false);

  const [safetyOpen, setSafetyOpen] = useState(false);
  const [incomingPass, setIncomingPass] = useState(false);
  const [friendReply, setFriendReply] = useState<boolean | null>(null);

  useEffect(() => {
    const onHashChange = () => {
      const next = parseHashRoute();
      setRoute(next);
      if (next === 'requester') {
        setInAppFriendPreview(false);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    return subscribeEvents((ev) => {
      if (ev.type === 'pass-sent') {
        setIncomingPass(true);
      } else if (ev.type === 'friend-reply') {
        setFriendReply(ev.yes);
      }
    });
  }, []);

  const handleChangeAwkward = (value: number) => {
    setAwkward(value);
    saveRatings(value, actualAwkward);
  };

  const handleSelectActual = (value: number) => {
    setActualAwkward(value);
    saveRatings(awkward, value);
  };

  const handleToggleChip = (chip: ChipId) => {
    setChips((prev) =>
      prev.includes(chip) ? prev.filter((c) => c !== chip) : [...prev, chip],
    );
  };

  const handleSendPass = () => {
    setPassSent(true);
    setSolo(false);
    broadcastEvent({ type: 'pass-sent' });
  };

  const handleFriendReply = (yes: boolean) => {
    setFriendReply(yes);
    broadcastEvent({ type: 'friend-reply', yes });
  };

  const handleWalkedIn = () => {
    broadcastEvent({ type: 'walked-in' });
    setActualAwkward(null);
    setScreenIndex(4);
  };

  const handleDone = () => {
    setPassSent(false);
    setSolo(false);
    setActualAwkward(null);
    setFriendReply(null);
    setInAppFriendPreview(false);
    setScreenIndex(0);
    navigateHash('requester');
  };

  const handleSelectDot = (idx: number) => {
    setInAppFriendPreview(false);
    if (idx === 2) {
      setInAppFriendPreview(true);
      setScreenIndex(2);
      navigateHash('friend');
      return;
    }
    if (route === 'friend') {
      navigateHash('requester');
    }
    setScreenIndex(idx);
  };

  const isFriendRoute = route === 'friend';
  const activeStep = isFriendRoute
    ? inAppFriendPreview
      ? 2
      : undefined
    : screenIndex;

  return (
    <PhoneShell
      isFriend={isFriendRoute}
      showDemoTag={demo && !clean}
      currentStep={activeStep}
      totalSteps={5}
      onSelectStep={typeof activeStep === 'number' ? handleSelectDot : undefined}
      onOpenSafety={() => setSafetyOpen(true)}
      safetyOpen={safetyOpen}
      safetyOverlay={<SafetySheet onClose={() => setSafetyOpen(false)} />}
    >
      {isFriendRoute ? (
        <WingmanCardScreen
          demo={demo}
          incomingPass={incomingPass}
          inAppPreview={inAppFriendPreview}
          onReply={handleFriendReply}
          onOpenSafety={() => setSafetyOpen(true)}
          onBackToPass={
            inAppFriendPreview
              ? () => {
                  setInAppFriendPreview(false);
                  setScreenIndex(1);
                  navigateHash('requester');
                }
              : undefined
          }
          onNextDoor={
            inAppFriendPreview
              ? () => {
                  setInAppFriendPreview(false);
                  setScreenIndex(3);
                  navigateHash('requester');
                }
              : undefined
          }
        />
      ) : screenIndex === 0 ? (
        <ChooseStepScreen
          step={step}
          awkward={awkward}
          demo={demo}
          onSelectStep={setStep}
          onChangeAwkward={handleChangeAwkward}
          onBuildPass={() => {
            setSolo(false);
            setPassSent(false);
            setScreenIndex(1);
          }}
          onSolo={() => {
            setSolo(true);
            setScreenIndex(3);
          }}
        />
      ) : screenIndex === 1 ? (
        <BuildPassScreen
          chips={chips}
          includeLink={includeLink}
          sent={passSent}
          demo={demo}
          friendReply={friendReply}
          onToggleChip={handleToggleChip}
          onToggleIncludeLink={() => setIncludeLink((v) => !v)}
          onSend={handleSendPass}
          onEditPass={() => setPassSent(false)}
          onSeeCard={() => {
            setInAppFriendPreview(true);
            setScreenIndex(2);
            navigateHash('friend');
          }}
          onNextDoor={() => setScreenIndex(3)}
          onSolo={() => {
            setSolo(true);
            setScreenIndex(3);
          }}
          onCancel={() => {
            setPassSent(false);
            setScreenIndex(0);
          }}
          onOpenSafety={() => setSafetyOpen(true)}
        />
      ) : screenIndex === 3 ? (
        <DoorwayScreen
          step={step}
          solo={solo}
          onChangeSolo={setSolo}
          onSelectStep={setStep}
          onWalkedIn={handleWalkedIn}
          onOpenSafety={() => setSafetyOpen(true)}
        />
      ) : (
        <ClangScreen
          solo={solo}
          guessed={awkward}
          actual={actualAwkward}
          demo={demo}
          onSelectActual={handleSelectActual}
          onDone={handleDone}
        />
      )}
    </PhoneShell>
  );
}
