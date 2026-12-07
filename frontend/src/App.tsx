import { useCallback, useState } from 'react';
import { ClassifiedArchive } from './components/DeckBattle/ClassifiedArchive';
import { DeckBattle } from './components/DeckBattle/DeckBattle';
import { MissionScreen } from './components/MissionScreen/MissionScreen';
import { MobileLandscapeGuard } from './components/MobileLandscapeGuard/MobileLandscapeGuard';
import { StoryIntro } from './components/StoryIntro/StoryIntro';
import { playerSync } from './game/deckbattle/defaultPlayerSync';
import { loadDeckProfile } from './game/deckbattle/profile';
import { readRunCheckpoint } from './game/deckbattle/runCheckpoint';
import { shouldForceFirstTimeTutorial } from './game/deckbattle/tutorial';
import { INTRO_STORY } from './game/story/introStoryData';
import {
  canSkipIntro,
  clearIntroResume,
  markIntroSeen,
  readIntroResume,
  saveIntroResume,
  shouldPromptPlayerName,
  type IntroNext,
} from './game/story/storySettings';

type Screen = 'story' | 'mission' | 'deckbattle' | 'tutorial' | 'new';

interface StoryState {
  start: number;
  next: IntroNext;
  canSkip: boolean;
  promptName: boolean;
}

function resolveDefaultPostStoryNext(): IntroNext {
  const needsTutorial = shouldForceFirstTimeTutorial({
    profile: loadDeckProfile(),
    hasCheckpoint: Boolean(readRunCheckpoint()),
  });
  return needsTutorial ? 'tutorial' : 'mission';
}

function resolvePostStoryScreen(next: IntroNext): Exclude<Screen, 'story'> {
  if (next === 'tutorial') return 'tutorial';
  return 'mission';
}

function App() {
  // ゲーム起動時は毎回オープニングストーリーから開始する。
  // 1回目はスキップ不可＋終盤の「作戦開始」で名前登録、2回目以降はスキップ可＋名前登録なし。
  const [story, setStory] = useState<StoryState | null>(() => {
    const resume = readIntroResume(INTRO_STORY.scenes.length);
    const hasPlayer = Boolean(playerSync.getState().player);
    const resumeNext = resume && resume.next !== 'title' ? resume.next : resolveDefaultPostStoryNext();
    return {
      start: resume ? resume.scene : 0,
      next: resumeNext,
      canSkip: canSkipIntro(),
      promptName: shouldPromptPlayerName({ hasRegisteredPlayer: hasPlayer }),
    };
  });
  const [screen, setScreen] = useState<Screen>('story');
  const [archiveOpen, setArchiveOpen] = useState(false);
  const storyNext = story?.next;

  const openStoryReplay = () => {
    saveIntroResume({ scene: 0, next: 'mission' });
    setStory({
      start: 0,
      next: 'mission',
      canSkip: true,
      promptName: false,
    });
    setScreen('story');
  };

  const openAct4Dev = import.meta.env.DEV
    ? () => {
        window.location.assign('?dev=act4');
      }
    : undefined;

  const handleStoryScene = useCallback(
    (scene: number) => {
      if (!storyNext) return;
      saveIntroResume({ scene, next: storyNext });
    },
    [storyNext],
  );

  // 最後まで見るかスキップしたら「見た」ことにして、メニューまたは初回チュートリアルへ進む
  const handleStoryFinish = useCallback(() => {
    markIntroSeen();
    clearIntroResume();
    setScreen(resolvePostStoryScreen(storyNext ?? resolveDefaultPostStoryNext()));
    setStory(null);
  }, [storyNext]);

  const preview = new URLSearchParams(window.location.search).get('dev');
  if (import.meta.env.DEV && (preview === 'act4' || preview === 'act1-elites' || preview === 'act2-elites' || preview === 'act3-elites')) {
    const exitPreview = () => {
      const url = new URL(window.location.href);
      url.searchParams.delete('dev');
      window.location.assign(url);
    };
    return (
      <>
        <DeckBattle forbiddenPreview={preview === 'act4'} elitePreviewAct={preview === 'act3-elites' ? 3 : preview === 'act2-elites' ? 2 : preview === 'act1-elites' ? 1 : undefined} onBackToMissions={exitPreview} />
        <MobileLandscapeGuard />
      </>
    );
  }

  if (screen === 'mission' && archiveOpen) return <><ClassifiedArchive onClose={() => setArchiveOpen(false)} /><MobileLandscapeGuard /></>;

  if (screen === 'story' && story) {
    return (
      <>
        <StoryIntro
          startScene={story.start}
          canSkip={story.canSkip}
          promptNameOnStart={story.promptName}
          onFinish={handleStoryFinish}
          onSceneChange={handleStoryScene}
        />
        <MobileLandscapeGuard />
      </>
    );
  }

  if (screen === 'mission') {
    return (
      <>
        <MissionScreen
          onSelectMission={() => setScreen('new')}
          onContinue={readRunCheckpoint() ? () => setScreen('deckbattle') : undefined}
          onTutorial={() => setScreen('tutorial')}
          onStory={openStoryReplay}
          onArchive={() => setArchiveOpen(true)}
          onOpenAct4Dev={openAct4Dev}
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
        onBackToMissions={() => setScreen('mission')}
        onBackToTitle={() => setScreen('mission')}
        onOpenAct4Dev={openAct4Dev}
      />
      <MobileLandscapeGuard />
    </>
  );
}

export default App;
