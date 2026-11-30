import { useState } from 'react';
import { DeckBattle } from './components/DeckBattle/DeckBattle';
import { MissionScreen } from './components/MissionScreen/MissionScreen';
import { TitleScreen } from './components/TitleScreen/TitleScreen';
import { readRunCheckpoint } from './game/deckbattle/runCheckpoint';
import { RunHistory } from './components/DeckBattle/OperationReport';

type Screen = 'title' | 'mission' | 'deckbattle';

function App() {
  const [screen, setScreen] = useState<Screen>(() => readRunCheckpoint() ? 'deckbattle' : 'title');
  const [historyOpen, setHistoryOpen] = useState(false);

  if (screen === 'title') {
    return <>
      <TitleScreen onStart={() => setScreen('mission')} onHistory={() => setHistoryOpen(true)} />
      {historyOpen && <RunHistory onClose={() => setHistoryOpen(false)} />}
    </>;
  }

  if (screen === 'mission') {
    return (
      <MissionScreen
        onSelectMission={() => setScreen('deckbattle')}
        onBack={() => setScreen('title')}
      />
    );
  }

  return <DeckBattle onBackToMissions={() => setScreen('mission')} onBackToTitle={() => setScreen('title')} />;
}

export default App;
