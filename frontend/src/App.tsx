import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { achievementNotifier } from './game/deckbattle/achievementNotifications';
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

// 開発用:実績の一覧と解除通知の見本(?dev=achievements)。本番のビルドには含めない
const AchievementPreview = import.meta.env.DEV
  ? lazy(() => import('./components/Achievements/AchievementPreview').then((m) => ({ default: m.AchievementPreview })))
  : null;

interface StoryState {
  start: number;
  next: IntroNext;
  canSkip: boolean;
  promptName: boolean;
  /** タイトル画面の「ストーリーを見る」からの再生(スキップしたらメニューへ戻る) */
  replay?: boolean;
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
  // オープニングをスキップした直後は、タイトル画面を作戦開始ボタンの状態(オープニングの最後と同じ画面)で出す
  const [titleGate, setTitleGate] = useState(false);
  const storyNext = story?.next;

  // オープニング・ストーリーの再生中は実績解除通知を止める
  // (開発用プレビュー ?dev=… ではストーリーを出さないので止めない)
  const storyPlaying = screen === 'story' && Boolean(story) &&
    !(import.meta.env.DEV && new URLSearchParams(window.location.search).get('dev'));
  useEffect(() => {
    achievementNotifier.setHold('story', storyPlaying);
  }, [storyPlaying]);

  const openStoryReplay = () => {
    saveIntroResume({ scene: 0, next: 'mission' });
    setStory({
      start: 0,
      next: 'mission',
      canSkip: true,
      promptName: false,
      replay: true,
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

  // 起動時のオープニングをスキップしたら、オープニングの最後と同じ「作戦開始」の画面へ
  const handleStorySkip = useCallback(() => {
    markIntroSeen();
    clearIntroResume();
    setTitleGate(true);
    setScreen('mission');
    setStory(null);
  }, []);

  // 作戦開始:初回のチュートリアルがまだならチュートリアルへ、それ以外はロゴの下に作戦メニューを出す
  const handleGateStart = () => {
    setTitleGate(false);
    if (resolveDefaultPostStoryNext() === 'tutorial') setScreen('tutorial');
  };

  const preview = new URLSearchParams(window.location.search).get('dev');
  if (import.meta.env.DEV && preview === 'achievements' && AchievementPreview) {
    return <Suspense fallback={null}><AchievementPreview /></Suspense>;
  }
  if (import.meta.env.DEV && (preview === 'act4' || preview === 'act1-elites' || preview === 'act2-elites' || preview === 'act3-elites' || preview === 'act4-elites')) {
    const exitPreview = () => {
      const url = new URL(window.location.href);
      url.searchParams.delete('dev');
      window.location.assign(url);
    };
    return (
      <>
        <DeckBattle forbiddenPreview={preview === 'act4'} elitePreviewAct={preview === 'act4-elites' ? 4 : preview === 'act3-elites' ? 3 : preview === 'act2-elites' ? 2 : preview === 'act1-elites' ? 1 : undefined} onBackToMissions={exitPreview} />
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
          onSkip={story.replay ? undefined : handleStorySkip}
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
          atGate={titleGate}
          onGateStart={handleGateStart}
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
