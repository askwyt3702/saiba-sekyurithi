import { useCallback, useState } from 'react';
import { ClassifiedArchive } from './components/DeckBattle/ClassifiedArchive';
import { DeckHubModal } from './components/DeckBattle/DeckHubModal';
import { DeckBattle } from './components/DeckBattle/DeckBattle';
import { MissionScreen } from './components/MissionScreen/MissionScreen';
import { MobileLandscapeGuard } from './components/MobileLandscapeGuard/MobileLandscapeGuard';
import { StoryIntro } from './components/StoryIntro/StoryIntro';
import { TitleScreen } from './components/TitleScreen/TitleScreen';
import { loadDeckProfile } from './game/deckbattle/profile';
import { readRunCheckpoint } from './game/deckbattle/runCheckpoint';
import { shouldForceFirstTimeTutorial } from './game/deckbattle/tutorial';
import { RunHistory } from './components/DeckBattle/OperationReport';
import { INTRO_STORY } from './game/story/introStoryData';
import {
  clearIntroResume, markIntroSeen, readIntroResume, saveIntroResume, shouldPlayIntroOnNewRun, type IntroNext,
} from './game/story/storySettings';

type Screen = 'title' | 'mission' | 'deckbattle' | 'tutorial' | 'new' | 'story';

interface StoryState { start: number; next: IntroNext }

function App() {
  // オープニングの途中でリロードしたときは、同じ場面から再開する
  const [story, setStory] = useState<StoryState | null>(() => {
    const resume = readIntroResume(INTRO_STORY.scenes.length);
    return resume ? { start: resume.scene, next: resume.next } : null;
  });
  const [screen, setScreen] = useState<Screen>(() => (story ? 'story' : 'title'));
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [codexOpen, setCodexOpen] = useState(false);
  const storyNext = story?.next;

  const openStory = (next: IntroNext) => {
    saveIntroResume({ scene: 0, next });
    setStory({ start: 0, next });
    setScreen('story');
  };

  const handleStoryScene = useCallback((scene: number) => {
    if (storyNext) saveIntroResume({ scene, next: storyNext });
  }, [storyNext]);

  // 最後まで見ても、スキップしても「見た」ことにして、元の流れに戻る(ほかの保存データには触れない)
  const handleStoryFinish = useCallback(() => {
    markIntroSeen();
    clearIntroResume();
    setScreen(storyNext ?? 'title');
    setStory(null);
  }, [storyNext]);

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

  if (screen === 'title' && archiveOpen) {
    return <><ClassifiedArchive onClose={() => setArchiveOpen(false)} /><MobileLandscapeGuard /></>;
  }

  if (screen === 'title') {
    const handleStart = () => {
      const needsTutorial = shouldForceFirstTimeTutorial({
        profile: loadDeckProfile(),
        hasCheckpoint: Boolean(readRunCheckpoint()),
      });
      const next = needsTutorial ? 'tutorial' : 'mission';
      // 初めての新規作戦開始のときだけ、オープニングを流してから進む
      if (shouldPlayIntroOnNewRun()) openStory(next);
      else setScreen(next);
    };
    return (
      <>
        <TitleScreen
          onStart={handleStart}
          onContinue={readRunCheckpoint() ? () => setScreen('deckbattle') : undefined}
          onTutorial={() => setScreen('tutorial')}
          onStory={() => openStory('title')}
          onArchive={() => setArchiveOpen(true)}
          onHistory={() => setHistoryOpen(true)}
          onCodex={() => setCodexOpen(true)}
        />
        {codexOpen && <DeckHubModal onClose={() => setCodexOpen(false)} />}
        {historyOpen && <RunHistory onClose={() => setHistoryOpen(false)} />}
        <MobileLandscapeGuard />
      </>
    );
  }

  if (screen === 'story' && story) {
    return (
      <>
        <StoryIntro startScene={story.start} onFinish={handleStoryFinish} onSceneChange={handleStoryScene} />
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
