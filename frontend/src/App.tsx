import { useState } from 'react';
import { DeckBattle } from './components/DeckBattle/DeckBattle';
import { MissionScreen } from './components/MissionScreen/MissionScreen';
import { MobileLandscapeGuard } from './components/MobileLandscapeGuard/MobileLandscapeGuard';
import { TitleScreen } from './components/TitleScreen/TitleScreen';
import { readRunCheckpoint } from './game/deckbattle/runCheckpoint';
import { RunHistory } from './components/DeckBattle/OperationReport';

type Screen = 'title' | 'mission' | 'deckbattle';

function App() {
  const [screen, setScreen] = useState<Screen>(() => readRunCheckpoint() ? 'deckbattle' : 'title');
  const [historyOpen, setHistoryOpen] = useState(false);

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
    return (
      <>
        <TitleScreen onStart={() => setScreen('mission')} onHistory={() => setHistoryOpen(true)} />
        {historyOpen && <RunHistory onClose={() => setHistoryOpen(false)} />}
        <MobileLandscapeGuard />
      </>
    );
  }

  if (screen === 'mission') {
    return (
      <>
        <MissionScreen
          onSelectMission={() => setScreen('deckbattle')}
          onBack={() => setScreen('title')}
        />
        <MobileLandscapeGuard />
      </>
    );
  }

  return (
    <>
      <DeckBattle onBackToMissions={() => setScreen('mission')} onBackToTitle={() => setScreen('title')} />
      <MobileLandscapeGuard />
    </>
  );
}

export default App;
