import { useState } from 'react';
import { DeckHubModal } from './components/DeckBattle/DeckHubModal';
import { DeckBattle } from './components/DeckBattle/DeckBattle';
import { MissionScreen } from './components/MissionScreen/MissionScreen';
import { MobileLandscapeGuard } from './components/MobileLandscapeGuard/MobileLandscapeGuard';
import { TitleScreen } from './components/TitleScreen/TitleScreen';
import { loadDeckProfile } from './game/deckbattle/profile';
import { readRunCheckpoint } from './game/deckbattle/runCheckpoint';
import { shouldForceFirstTimeTutorial } from './game/deckbattle/tutorial';
import { RunHistory } from './components/DeckBattle/OperationReport';

type Screen = 'title' | 'mission' | 'deckbattle' | 'tutorial' | 'new';

function App() {
  const [screen, setScreen] = useState<Screen>('title');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [codexOpen, setCodexOpen] = useState(false);

  if (import.meta.env.DEV && new URLSearchParams(window.location.search).get('dev') === 'act4') {
    const exitPreview = () => {
      const url = new URL(window.location.href);
      url.searchParams.delete('dev');
      window.location.assign(url);
    };
    return (
      <>
        <DeckBattle forbiddenPreview onBackToMissions={exitPreview} />
        <MobileLandscapeGuard />
      </>
    );
  }

  if (screen === 'title') {
    const handleStart = () => {
      const needsTutorial = shouldForceFirstTimeTutorial({
        profile: loadDeckProfile(),
        hasCheckpoint: Boolean(readRunCheckpoint()),
      });
      setScreen(needsTutorial ? 'tutorial' : 'mission');
    };
    return (
      <>
        <TitleScreen
          onStart={handleStart}
          onContinue={readRunCheckpoint() ? () => setScreen('deckbattle') : undefined}
          onTutorial={() => setScreen('tutorial')}
          onHistory={() => setHistoryOpen(true)}
          onCodex={() => setCodexOpen(true)}
        />
        {codexOpen && <DeckHubModal onClose={() => setCodexOpen(false)} />}
        {historyOpen && <RunHistory onClose={() => setHistoryOpen(false)} />}
        <MobileLandscapeGuard />
      </>
    );
  }

  if (screen === 'mission') {
    return (
      <>
        <MissionScreen
          onSelectMission={() => setScreen('new')}
          onBack={() => setScreen('title')}
        />
        <MobileLandscapeGuard />
      </>
    );
  }

  return (
    <>
      <DeckBattle
        key={screen}
        tutorialOnly={screen === 'tutorial'}
        startFresh={screen === 'new'}
        onBackToMissions={() => setScreen(screen === 'tutorial' ? 'title' : 'mission')}
        onBackToTitle={() => setScreen('title')}
      />
      <MobileLandscapeGuard />
    </>
  );
}

export default App;
