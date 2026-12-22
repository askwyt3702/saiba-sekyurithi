import { GameDialog } from './GameDialog';
import { Act4Ending } from './Act4Ending';
import { EndingPreview } from './ClassifiedArchive';
import { endingMode, isFormalEndingVictory, readEndingClears, recordEndingClear, type EndingMode } from '../../game/deckbattle/ending';
import { CardPileViewer } from './CardPileViewer';
import { BattleHealthBar } from './BattleHealthBar';
// SECTOR 06 のゲーム画面(戦闘・成長・進化・連続クイズ・闇市・エリート分岐)。
// ルールはすべて game/deckbattle/ にあり、この画面は表示と操作の受け渡しだけをする。
import { Fragment, memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { QUESTION_DIFFICULTY_LABEL, type DeckQuizQuestion } from '../../game/data/securityLearningData';
import {
  cardNeedsProtocolChoice,
  DEATH_CHAIN_KILL_CAP,
  cardNeedsTarget,
  createBattle,
  doesCardHitWeakness,
  endTurn,
  previewCardCombatNumbers,
  previewDelayedDamage,
  summarizeDelayedDamage,
  getCardDefinition,
  getCardStats,
  getDaemonScore,
  wormCount,
  getEnemyIntent,
  predictConditionalMove,
  type ConditionalPrediction,
  getPlayCost,
  hasReachedCardTurnLimit,
  requiredCardFw,
  livingEnemies,
  playCard,
  activateBattleTool,
  switchProtocol,
} from '../../game/deckbattle/battle';
import { getCardTelemetry } from '../../game/deckbattle/attackTelemetry';
import { CARD_AFFILIATION_LABEL, getCardKind, getEvolutionBranches } from '../../game/deckbattle/cards';
import { generateRunMap, getBattleFormations } from '../../game/deckbattle/map';
import { ADAPT_CAP, ADAPT_REDUCTION, DAMAGE_LABELS, DOMAIN_LABELS, PHOENIX_REVIVE_RATIO, TIMEKEEPER_EXTRA, archiveGuards, type Domain } from '../../game/deckbattle/act3Elites';
import { CHRONOS_STABILITY, PARASITE_ABSORB, PARASITE_CAP, REFLECTION_CAP, REFLECTION_RATE, REPLICATION_CAP, replicas } from '../../game/deckbattle/act2Elites';
import { BREAKER_ARMOR, BREAKER_REDUCTION, OVERDRIVE_HIT, TRAPPER_ATTACK_FW, TRAPPER_FW_LOSS, TRAPPER_NOISE, TRAP_LABEL } from '../../game/deckbattle/act1Elites';
import { bossDisplayName, describeEnemyGroup, ENEMY_DEFINITIONS, WEAKNESS_LABEL } from '../../game/deckbattle/enemies';
import {
  type DeckProfile,
  consumeBonusStartCoins,
  loadDeckProfile,
  recordDiscovery,
  recordEliteDefeat,
  recordEvolutionUnlocked,
  recordBattleAchievements,
  recordQuizMistake,
  recordQuizOutcome,
  recordRunAchievements,
  recordRunResult,
  saveDeckProfile,
} from '../../game/deckbattle/profile';
import { achievementNotifier } from '../../game/deckbattle/achievementNotifications';
import '../Achievements/Achievements.css';
import { isExcludedRun, isOfficialRun } from '../../game/deckbattle/runRecord';
import { RELIC_DEFINITIONS } from '../../game/deckbattle/relics';
import { randomSeed } from '../../game/deckbattle/rng';
import {
  ALL_LOADOUT_IDS,
  LOADOUT_DEFINITIONS,
  MYSTERY_EVENTS,
  SECURITY_LEVELS,
} from '../../game/deckbattle/roguelike';
import {
  type CoinShopAction,
  type RestAction,
  MAX_EVENT_STREAK,
  QUIZ_DIFFICULTY_MODES,
  REST_HEAL_RATIO,
  applyBattleResult,
  arriveAtEcho,
  arriveAtGenesis,
  applyGenesisCard,
  awaitingIntermission,
  chooseGenesisRight,
  claimCursedOffer,
  canRemoveCard,
  cursedOffer,
  mysteryRestriction,
  enterZeroCore,
  canChallengeForbiddenRoot,
  enterForbiddenRoot,
  finishForbiddenRoot,
  FINAL_ACT,
  FORBIDDEN_ROOT_ACT,
  claimInjection,
  expansionRewardKey,
  injectionOffer,
  openDataCache,
  getToolLimit,
  enterDeepNetwork,
  selectEchoRelic,
  applyPatchBonus,
  applyBattleXpReward,
  applyQuizXpReward,
  applyRestAction,
  applyStartBonus,
  abandonRun,
  chooseEvolution,
  createBattleForCurrentNode,
  createRun,
  createTutorialTrialRun,
  getCurrentFloor,
  getRunBoss,
  getCurrentNode,
  getFilteredOutQuizChoiceId,
  getQuizXpReward,
  getXpProgress,
  XP_TO_LV2,
  XP_TO_LV3,
  hasUsedShopCardService,
  grantRelic,
  moveToNode,
  pickAvailableRelic,
  pickEventQuestion,
  pickMysteryEvent,
  pickRareChoices,
  pickRewardCard,
  pickRewardPool,
  pickShopTools,
  pickShopCards,
  previewQuizXpReward,
  removeCardFromDeck,
  resolveEventQuiz,
  resolveMysteryChoice,
  spendCoinShop,
  SHOP_CARD_COST,
  spendReconCoin,
} from '../../game/deckbattle/run';
import { TOOL_DEFINITIONS } from '../../game/deckbattle/tools';
import type {
  BattleLog,
  BattleState,
  BattleSnapshot,
  CardInstance,
  CardKind,
  CardStats,
  EnemyActionEvent,
  EnemyMove,
  EnemyState,
  LoadoutId,
  MysteryEventId,
  QuizDifficultyMode,
  RelicId,
  RunEventId,
  RunNodeKind,
  RunState,
  StartBonusId,
  ToolId,
  XpGainEntry,
} from '../../game/deckbattle/types';
import { bgm, isBgmEnabled, pickBattleBgm, setBgmEnabled, type BgmScene } from '../../game/sound/bgm';
import {
  getPostAttackDelaySec,
  isSoundEnabled,
  playSound,
  setSoundEnabled,
  type SoundEffectType,
} from '../../game/sound/soundEffects';
import { CardArtwork } from './CardArtwork';
import { CardFace } from './CardFace';
import { cardTileClass } from './cardTile';
import { RunMapView } from './RunMapView';
import { OracleEncounter } from './OracleEncounter';
import { EchoEncounter } from './EchoEncounter';
import { CardUpgradePicker } from './CardUpgradePicker';
import { battleXpCandidates, battleXpNote, battleXpPreview, canPickQuizXpCard, quizXpNote, quizXpPreview, restUpgradeCandidates, restUpgradePreview } from '../../game/deckbattle/upgradePicker';
import { ReviewModal } from './ReviewModal';
import { STATUSES, type StatusId } from '../../game/deckbattle/statuses';
import { CURSES, isCurse } from '../../game/deckbattle/curses';
import { InjectionDialog } from './InjectionDialog';
import { OperationReport, RunHistory } from './OperationReport';
import { archiveRun, recordQuiz, recordReportBattle, recordResources } from '../../game/deckbattle/operationReport';
import { INJECTIONS, SHOP_INJECTION_COST, injectionIssue, type InjectionId } from '../../game/deckbattle/injections';
import { readRunCheckpoint, saveRunCheckpoint, shouldKeepRunCheckpoint } from '../../game/deckbattle/runCheckpoint';
import { createForbiddenPreview, type ForbiddenPreviewStart } from '../../game/deckbattle/forbiddenPreview';
import { BEAST_ADAPTATIONS, BEAST_EROSION_INTERVAL, BEAST_ID, BEAST_PHASES, BEAST_STATS, beastAction, beastMaxHp, isBeastDefeated, nextBeastPhase } from '../../game/deckbattle/forbiddenRoot';
import {
  STANDARD_BUILD_STAGES, STANDARD_BUILD_STAGE_LABEL, STANDARD_BUILDS, buildIdsForTeam,
  createStandardBuildDeck, parseStandardBuildPreset, standardBuildPresetValue,
} from '../../game/deckbattle/standardBuilds';
import beastIdle from '../../assets/beast-idle.webp';
import beastAttack from '../../assets/beast-attack.webp';
import beastGuard from '../../assets/beast-guard.webp';
import beastHurt from '../../assets/beast-hurt.webp';
import beastCrimsonIdle from '../../assets/beast-crimson-idle.webp';
import beastCrimsonGuard from '../../assets/beast-crimson-guard.webp';
import beastCrimsonAttack from '../../assets/beast-crimson-attack.webp';
import beastCrimsonHurt from '../../assets/beast-crimson-hurt.webp';
import { BeastAttackEffects, BeastMotionPreview } from './BeastAttackEffects';
import { BEAST_MOTION_TIMING, beastMotionKind, type BeastMotionFrame } from './beastMotion';
import { EnemyAttackEffects } from './EnemyAttackEffects';
import { classifyEnemyMotion, ENEMY_MOTION_TIMING, type EnemyMotionFrame } from './enemyMotion';
import { BeastDefeatSequence } from './BeastDefeatSequence';
import { GameOverSequence } from './GameOverSequence';
import { isGameOverIntro, showsGameOver, type GameOverStage } from './gameOver';
import { EnemyArtwork } from './EnemyArtwork';
import { getEnemyVisualTier, hasEnemyArtwork } from './enemyArtworkMeta';
import { BossCore } from './BossCore';
import { GameIcon } from '../GameIcon/GameIcon';
import { RelicIcon } from './RelicIcon';
import { BADGE_ICON_SIZE, BADGE_TIP_DELAY_MS, StatusBadge } from './StatusBadge';
import type { StatusIconId } from '../../game/deckbattle/statusSprites';
import { CARD_KIND_ICON as KIND_ICON, type GameIconName } from '../../game/deckbattle/icons';
import { EffectText, GlossaryList } from './EffectText';
import { GameTooltip } from './GameTooltip';
import { tip } from './tip';
import { PrivilegePrompt } from './PrivilegePrompt';
import { ProtocolSwitch } from './ProtocolSwitch';
import { PROTOCOL_LABEL, PROTOCOL_MODES, type ProtocolMode } from '../../game/deckbattle/protocol';
import { getProtocolProgress, getRedProgress } from '../../game/deckbattle/protocolProgress';
import { ProtocolChoiceDialog } from './ProtocolChoiceDialog';
import { DecoyChip, DecoyShields } from './DecoyShields';
import { outbreakSpread } from '../../game/deckbattle/infection';
import { isIdentified, TRACE_IDENTIFIED_AT } from '../../game/deckbattle/hunting';
import { BEAST_BACKGROUNDS, cacheAct, showsBattleBackground } from './stageBackground';
import { GameMenuModal, VolumeControl } from './GameMenuModal';
import { HowToPlayModal } from './HowToPlayModal';
import { EvolutionOverlay, LevelUpOverlay, type LevelUpPresentation } from './CardGrowth';
import { markHowToPlaySeen } from '../../game/deckbattle/howToPlay';
import {
  TUTORIAL_BATTLE_SEED,
  TUTORIAL_GUIDED_TURNS,
  TUTORIAL_MASTERED_TOPICS,
  clearSeenTutorialSlides,
  computeTutorialCoach,
  getTutorialFacilitySlides,
  hasCompletedTutorial,
  markTutorialCompleted,
  shouldForceFirstTimeTutorial,
  type TutorialFacilityKey,
} from '../../game/deckbattle/tutorial';
import { TutorialSlideGuide } from './TutorialStepperModal';
import {
  markStorySeen,
  shouldAutoPlayOpening,
  type StoryChapterId,
} from '../../game/deckbattle/story';
import { StoryInlineLog, StoryOverlay } from './StoryOverlay';
import { BeastAwakeningOverlay, type AwakeningStage } from './BeastAwakeningOverlay';
import { didBeastAwaken } from './beastAwakeningEffects';
import { getDiscardPileCards, getDrawPileCards, type PileViewKind } from '../../game/deckbattle/pileView';
import { FullscreenToggleButton } from '../MobileLandscapeGuard/MobileLandscapeGuard';
import { isTouchUi, UI_SCALE_EVENT } from '../../uiScale';
import operatorBalancedImg from '../../assets/operator-balanced.webp';
import operatorBalancedAttack01 from '../../assets/operator-balanced-attack-01.webp';
import operatorBalancedAttack02 from '../../assets/operator-balanced-attack-02.webp';
import operatorBalancedAttack03 from '../../assets/operator-balanced-attack-03.webp';
import operatorBalancedAttack04 from '../../assets/operator-balanced-attack-04.webp';
import operatorBalancedAttackMode01 from '../../assets/operator-balanced-attack-mode-01.webp';
import operatorBalancedAttackMode02 from '../../assets/operator-balanced-attack-mode-02.webp';
import operatorBalancedAttackMode03 from '../../assets/operator-balanced-attack-mode-03.webp';
import operatorBalancedAttackMode04 from '../../assets/operator-balanced-attack-mode-04.webp';
import operatorBalancedGuard01 from '../../assets/operator-balanced-guard-01.webp';
import operatorBalancedGuard02 from '../../assets/operator-balanced-guard-02.webp';
import operatorBalancedGuard03 from '../../assets/operator-balanced-guard-03.webp';
import operatorBalancedGuard04 from '../../assets/operator-balanced-guard-04.webp';
import operatorBalancedDefenseMode01 from '../../assets/operator-balanced-defense-mode-01.webp';
import operatorBalancedDefenseMode02 from '../../assets/operator-balanced-defense-mode-02.webp';
import operatorBalancedDefenseMode03 from '../../assets/operator-balanced-defense-mode-03.webp';
import operatorBalancedDefenseMode04 from '../../assets/operator-balanced-defense-mode-04.webp';
import operatorBalancedAnalysis01 from '../../assets/operator-balanced-analysis-01.webp';
import operatorBalancedAnalysis02 from '../../assets/operator-balanced-analysis-02.webp';
import operatorBalancedAnalysis03 from '../../assets/operator-balanced-analysis-03.webp';
import operatorBalancedAnalysis04 from '../../assets/operator-balanced-analysis-04.webp';
import operatorRedImg from '../../assets/operator-red.webp';
import operatorRedAttack01 from '../../assets/operator-red-attack-01.webp';
import operatorRedAttack02 from '../../assets/operator-red-attack-02.webp';
import operatorRedAttack03 from '../../assets/operator-red-attack-03.webp';
import operatorRedAttack04 from '../../assets/operator-red-attack-04.webp';
import operatorRedGuard01 from '../../assets/operator-red-guard-01.webp';
import operatorRedGuard02 from '../../assets/operator-red-guard-02.webp';
import operatorRedGuard03 from '../../assets/operator-red-guard-03.webp';
import operatorRedGuard04 from '../../assets/operator-red-guard-04.webp';
import operatorBlueImg from '../../assets/operator-blue.webp';
import operatorBlueAttack01 from '../../assets/operator-blue-attack-01.webp';
import operatorBlueAttack02 from '../../assets/operator-blue-attack-02.webp';
import operatorBlueAttack03 from '../../assets/operator-blue-attack-03.webp';
import operatorBlueAttack04 from '../../assets/operator-blue-attack-04.webp';
import operatorBlueGuard01 from '../../assets/operator-blue-guard-01.webp';
import operatorBlueGuard02 from '../../assets/operator-blue-guard-02.webp';
import operatorBlueGuard03 from '../../assets/operator-blue-guard-03.webp';
import operatorBlueGuard04 from '../../assets/operator-blue-guard-04.webp';
import operatorVirusImg from '../../assets/operator-virus.webp';
import operatorVirusAttack01 from '../../assets/operator-virus-attack-01.webp';
import operatorVirusAttack02 from '../../assets/operator-virus-attack-02.webp';
import operatorVirusAttack03 from '../../assets/operator-virus-attack-03.webp';
import operatorVirusAttack04 from '../../assets/operator-virus-attack-04.webp';
import operatorVirusGuard01 from '../../assets/operator-virus-guard-01.webp';
import operatorVirusGuard02 from '../../assets/operator-virus-guard-02.webp';
import operatorVirusGuard03 from '../../assets/operator-virus-guard-03.webp';
import operatorVirusGuard04 from '../../assets/operator-virus-guard-04.webp';
import operatorSelectBalancedImg from '../../assets/operator-select-balanced.webp';
import operatorSelectRedImg from '../../assets/operator-select-red.webp';
import operatorSelectBlueImg from '../../assets/operator-select-blue.webp';
import operatorSelectVirusImg from '../../assets/operator-select-virus.webp';

/** 敵の弱点の種類ごとのアイコン(弱点はアイコンだけで見分ける) */
const WEAKNESS_ICON: Record<keyof typeof WEAKNESS_LABEL, StatusIconId> = {
  multi: 'weakMulti', pierce: 'weakPierce', burn: 'weakBurn', all: 'weakAll',
};

const LOADOUT_PORTRAIT: Record<LoadoutId, string> = {
  balanced: operatorSelectBalancedImg,
  red_team: operatorSelectRedImg,
  blue_team: operatorSelectBlueImg,
  thermal_ops: operatorSelectVirusImg,
};
// 初期ビルド選択の横長専用バナーの縦位置(object-position の Y)
const LOADOUT_PORTRAIT_Y: Record<LoadoutId, string> = {
  balanced: '50%',
  red_team: '50%',
  blue_team: '50%',
  thermal_ops: '50%',
};

type BattleSpriteMode =
  | 'alpha'
  | 'lighten'
  | 'mask-red'
  | 'mask-red-attack'
  | 'mask-blue'
  | 'mask-blue-attack';
type SpriteSeqKind = 'attack' | 'guard' | 'utility';
type SpriteSeqTheme = 'crimson' | 'aegis' | 'scan';
type SpriteStepMotion = 'blend' | 'charge' | 'lunge' | 'recover' | 'crouch' | 'barrier' | 'spark' | 'block' | 'reblock' | 'deflect';
type SpriteOutroMotion = 'settle' | 'standup';

interface SpriteFrameSequence {
  frames: readonly string[];
  frameDurationsMs: readonly number[];
  stepMotions?: readonly SpriteStepMotion[];
  outroMs?: number;
  outroMotion?: SpriteOutroMotion;
  className?: string;
  theme?: SpriteSeqTheme;
}
interface SpriteSeqTriggerOptions {
  startIndex?: number;
  frameDurationsMs?: readonly number[];
  stepMotions?: readonly SpriteStepMotion[];
  emitShock?: boolean;
}
interface ActiveSpriteSeq {
  kind: SpriteSeqKind;
  seq: SpriteFrameSequence;
  frameIndex: number;
  prevFrameIndex: number | null;
  stepMotion: SpriteStepMotion;
  phase: 'playing' | 'outro';
  stageId: number;
  stepId: number;
  burstId: number | null;
}
interface LoadoutBattleSprites {
  idle: { src: string; mode: BattleSpriteMode; className?: string };
  attack?: { src: string; mode: BattleSpriteMode; className?: string };
  attackVideo?: { src: string; durationMs: number; className?: string };
  attackFrames?: SpriteFrameSequence;
  attackModeFrames?: SpriteFrameSequence;
  guard?: { src: string; mode: BattleSpriteMode; className?: string };
  guardFrames?: SpriteFrameSequence;
  guardModeFrames?: SpriteFrameSequence;
  utilityFrames?: SpriteFrameSequence;
  hurt?: { src: string; mode: BattleSpriteMode; className?: string };
}

function selectAttackSeq(set: LoadoutBattleSprites, protocol?: ProtocolMode): SpriteFrameSequence | undefined {
  return protocol === 'attack' && set.attackModeFrames ? set.attackModeFrames : set.attackFrames;
}

function selectGuardSeq(set: LoadoutBattleSprites, protocol?: ProtocolMode): SpriteFrameSequence | undefined {
  return protocol === 'defense' && set.guardModeFrames ? set.guardModeFrames : set.guardFrames;
}

// 連番スプライトをblob URL＋デコード済みImageとしてメモリ常駐させ、
// 開発サーバーのno-cache再検証やコマ切替時の再デコードによる一瞬の消失を完全に防ぐ
const spriteBlobUrlCache = new Map<string, string>();
const spriteDecodedCache = new Map<string, HTMLImageElement>();
const spritePreloadInflight = new Map<string, Promise<void>>();

function resolveSpriteSrc(src: string): string {
  return spriteBlobUrlCache.get(src) ?? src;
}

function isSpriteReady(src: string): boolean {
  const img = spriteDecodedCache.get(src);
  return Boolean(img && img.complete && img.naturalWidth > 0);
}

function preloadSpriteSrc(src: string): Promise<void> {
  if (isSpriteReady(src)) return Promise.resolve();
  const existing = spritePreloadInflight.get(src);
  if (existing) return existing;
  if (typeof window === 'undefined' || typeof Image === 'undefined') return Promise.resolve();

  const task = (async () => {
    let resolvedUrl = spriteBlobUrlCache.get(src) ?? src;
    if (
      !spriteBlobUrlCache.has(src) &&
      typeof fetch === 'function' &&
      typeof URL !== 'undefined' &&
      typeof URL.createObjectURL === 'function'
    ) {
      try {
        const res = await fetch(src);
        if (res.ok) {
          const blob = await res.blob();
          resolvedUrl = URL.createObjectURL(blob);
          spriteBlobUrlCache.set(src, resolvedUrl);
        }
      } catch {
        // 取得に失敗した場合は元URLのままデコードする
      }
    }
    const img = new Image();
    img.decoding = 'sync';
    img.src = resolvedUrl;
    try {
      await img.decode();
    } catch {
      if (!img.complete) {
        await new Promise<void>((resolve) => {
          img.onload = () => resolve();
          img.onerror = () => resolve();
        });
      }
    }
    if (img.naturalWidth > 0) {
      spriteDecodedCache.set(src, img);
    }
  })().finally(() => {
    spritePreloadInflight.delete(src);
  });

  spritePreloadInflight.set(src, task);
  return task;
}

const LOADOUT_BATTLE_SPRITE: Record<LoadoutId, LoadoutBattleSprites> = {
  balanced: {
    idle: { src: operatorBalancedImg, mode: 'alpha', className: 'db-fighter__human-img--balanced-idle' },
    attack: { src: operatorBalancedAttack03, mode: 'alpha', className: 'db-fighter__human-img--balanced-attack-seq' },
    attackFrames: {
      frames: [operatorBalancedAttack01, operatorBalancedAttack02, operatorBalancedAttack03, operatorBalancedAttack04],
      frameDurationsMs: [75, 130, 300, 185],
      stepMotions: ['blend', 'charge', 'lunge', 'recover'],
      outroMs: 140,
      outroMotion: 'settle',
      className: 'db-fighter__human-img--balanced-attack-seq',
    },
    attackModeFrames: {
      frames: [operatorBalancedAttackMode01, operatorBalancedAttackMode02, operatorBalancedAttackMode03, operatorBalancedAttackMode04],
      frameDurationsMs: [75, 130, 310, 190],
      stepMotions: ['blend', 'charge', 'lunge', 'recover'],
      outroMs: 140,
      outroMotion: 'settle',
      className: 'db-fighter__human-img--balanced-attack-mode-seq',
      theme: 'crimson',
    },
    guard: { src: operatorBalancedGuard03, mode: 'alpha', className: 'db-fighter__human-img--balanced-guard-seq' },
    guardFrames: {
      frames: [operatorBalancedGuard01, operatorBalancedGuard02, operatorBalancedGuard03, operatorBalancedGuard04],
      frameDurationsMs: [80, 130, 270, 215],
      stepMotions: ['blend', 'crouch', 'barrier', 'spark'],
      outroMs: 145,
      outroMotion: 'standup',
      className: 'db-fighter__human-img--balanced-guard-seq',
    },
    guardModeFrames: {
      frames: [operatorBalancedDefenseMode01, operatorBalancedDefenseMode02, operatorBalancedDefenseMode03, operatorBalancedDefenseMode04],
      frameDurationsMs: [80, 130, 285, 220],
      stepMotions: ['blend', 'crouch', 'barrier', 'spark'],
      outroMs: 145,
      outroMotion: 'standup',
      className: 'db-fighter__human-img--balanced-defense-mode-seq',
      theme: 'aegis',
    },
    utilityFrames: {
      frames: [operatorBalancedAnalysis01, operatorBalancedAnalysis02, operatorBalancedAnalysis03, operatorBalancedAnalysis04],
      frameDurationsMs: [85, 145, 285, 195],
      stepMotions: ['blend', 'charge', 'barrier', 'spark'],
      outroMs: 145,
      outroMotion: 'settle',
      className: 'db-fighter__human-img--balanced-analysis-seq',
      theme: 'scan',
    },
  },
  red_team: {
    idle: { src: operatorRedImg, mode: 'alpha', className: 'db-fighter__human-img--red-idle' },
    attack: { src: operatorRedAttack03, mode: 'alpha', className: 'db-fighter__human-img--red-attack-seq' },
    attackFrames: {
      frames: [operatorRedAttack01, operatorRedAttack02, operatorRedAttack03, operatorRedAttack04],
      frameDurationsMs: [80, 135, 260, 220],
      stepMotions: ['blend', 'charge', 'lunge', 'recover'],
      outroMs: 90,
      outroMotion: 'settle',
      className: 'db-fighter__human-img--red-attack-seq',
    },
    guard: { src: operatorRedGuard03, mode: 'alpha', className: 'db-fighter__human-img--red-guard-seq' },
    guardFrames: {
      frames: [operatorRedGuard01, operatorRedGuard02, operatorRedGuard03, operatorRedGuard04],
      frameDurationsMs: [80, 135, 265, 200],
      stepMotions: ['blend', 'crouch', 'barrier', 'spark'],
      outroMs: 95,
      outroMotion: 'standup',
      className: 'db-fighter__human-img--red-guard-seq',
    },
  },
  blue_team: {
    idle: { src: operatorBlueImg, mode: 'alpha' },
    attack: { src: operatorBlueAttack03, mode: 'alpha', className: 'db-fighter__human-img--blue-attack-seq' },
    attackFrames: {
      frames: [operatorBlueAttack01, operatorBlueAttack02, operatorBlueAttack03, operatorBlueAttack04],
      frameDurationsMs: [85, 125, 290, 175],
      stepMotions: ['blend', 'charge', 'lunge', 'recover'],
      outroMs: 190,
      outroMotion: 'settle',
      className: 'db-fighter__human-img--blue-attack-seq',
    },
    guard: { src: operatorBlueGuard03, mode: 'alpha', className: 'db-fighter__human-img--blue-guard-seq' },
    guardFrames: {
      frames: [operatorBlueGuard01, operatorBlueGuard02, operatorBlueGuard03, operatorBlueGuard04],
      frameDurationsMs: [80, 130, 260, 220],
      stepMotions: ['blend', 'crouch', 'barrier', 'spark'],
      outroMs: 210,
      outroMotion: 'standup',
      className: 'db-fighter__human-img--blue-guard-seq',
    },
  },
  thermal_ops: {
    idle: { src: operatorVirusImg, mode: 'alpha' },
    attack: { src: operatorVirusAttack03, mode: 'alpha', className: 'db-fighter__human-img--virus-attack-seq' },
    attackFrames: {
      frames: [operatorVirusAttack01, operatorVirusAttack02, operatorVirusAttack03, operatorVirusAttack04],
      frameDurationsMs: [75, 130, 305, 185],
      stepMotions: ['blend', 'charge', 'lunge', 'recover'],
      outroMs: 140,
      outroMotion: 'settle',
      className: 'db-fighter__human-img--virus-attack-seq',
    },
    guard: { src: operatorVirusGuard03, mode: 'alpha', className: 'db-fighter__human-img--virus-guard-seq' },
    guardFrames: {
      frames: [operatorVirusGuard01, operatorVirusGuard02, operatorVirusGuard03, operatorVirusGuard04],
      frameDurationsMs: [80, 130, 280, 215],
      stepMotions: ['blend', 'crouch', 'barrier', 'spark'],
      outroMs: 145,
      outroMotion: 'standup',
      className: 'db-fighter__human-img--virus-guard-seq',
    },
  },
};
import './DeckBattle.css';
import './RunSetup.css';
import './TerminalTheme.css';
import { CARD_DISCARD_MS, CARD_TRAVEL_MS, reduceBattleMotion, useBattleMotion } from './useBattleMotion';
import './BattleMotion.css';
import './ForbiddenRoot.css';
import './CyberCard.css';
import './PixelDock.css';
import './SceneTransition.css';
import './EnemyMotion.css';
import { enemyActionMotionClass, enemyAttackMotion } from './enemyMotion';
import { isLiteModeEnabled } from '../../game/performanceMode';
import { CardName } from './CardName';

const NODE_TRANSITION_META: Record<RunNodeKind, { kicker: string; title: string; icon: GameIconName }> = {
  start: { kicker: 'BOOT SECTOR', title: '起動エリア', icon: 'start' },
  battle: { kicker: 'ENGAGE // COMBAT', title: '戦闘エリアへ突入', icon: 'battle' },
  elite: { kicker: 'WARNING // ELITE', title: '強敵エリアへ突入', icon: 'elite' },
  boss: { kicker: 'CRITICAL // BOSS', title: 'ボス領域へ突入', icon: 'boss' },
  event: { kicker: 'DIAGNOSTIC // QUIZ', title: 'セキュリティクイズ', icon: 'quiz' },
  shop: { kicker: 'BLACK MARKET', title: '闇市へ接続', icon: 'shop' },
  rest: { kicker: 'SAFE NODE // REST', title: '休憩エリア', icon: 'rest' },
  cache: { kicker: 'DATA CACHE', title: 'データキャッシュ', icon: 'cache' },
  mystery: { kicker: 'ANOMALY // EVENT', title: 'ハプニング発生', icon: 'mystery' },
};

const TURN_CUE_MS = 750;
const ENEMY_STEP_MS = 420;
const HIT_STEP_MS = 270;
const FX_MS = 500;
const PLAYER_POSE_MS = 460;
const KIND_LABEL: Record<CardKind, string> = { attack: '攻撃', defense: '防御', utility: '補助', curse: '呪い' };

type FxTone = 'hit' | 'shield' | 'heal' | 'buff' | 'bad' | 'burn';
type FxImpact = 'strike' | 'guard' | 'burn' | 'debuff' | 'buff' | 'heal';
type FxPower = 'normal' | 'heavy' | 'crit';
interface Fx {
  id: number;
  at: string;
  text: string;
  icon?: GameIconName;
  tone: FxTone;
  impact?: FxImpact;
  power?: FxPower;
  damaging?: boolean;
}
type FxSpec = Omit<Fx, 'id'>;

interface ActionBanner {
  id: number;
  actor: 'player' | 'enemy';
  kind: 'attack' | 'defense' | 'utility' | 'enemy';
  icon: GameIconName;
  title: string;
  detail?: string;
  tag?: string;
  command?: string;
  lore?: string;
  isAoe?: boolean;
  power?: FxPower;
  sound?: SoundEffectType;
  hasHeal?: boolean;
  hasVulnerable?: boolean;
  hitsWeakness?: boolean;
}

const hasVulnerableEffect = (effects: CardStats['effects']): boolean =>
  effects.some((e) => e.type === 'vulnerable' || e.type === 'targetVulnerable');

const hasJamEffect = (effects: CardStats['effects']): boolean =>
  effects.some((e) => e.type === 'jam' || e.type === 'targetJam');

function soundForCard(kind: CardKind, stats: CardStats, loadoutId: LoadoutId): SoundEffectType {
  const effects = stats.effects;
  const hasHeal = effects.some((e) => e.type === 'heal' || e.type === 'drainDamage');
  const hasPierce = effects.some((e) => 'pierce' in e && Boolean(e.pierce));
  const hasBurn = effects.some(
    (e) => e.type === 'burn' || e.type === 'burnAll' || e.type === 'triggerBurn' || e.type === 'multiplyBurn',
  );
  const hasVulnerable = hasVulnerableEffect(effects);
  const hasJam = hasJamEffect(effects);
  const hasDebuff = effects.some(
    (e) =>
      e.type === 'vulnerable' ||
      e.type === 'targetVulnerable' ||
      e.type === 'jam' ||
      e.type === 'targetJam' ||
      e.type === 'clearEnemyBuff',
  );
  if (hasJam) return 'jamAttack';
  if (kind !== 'attack' && hasHeal) return 'healMedium';
  if (kind !== 'attack' && hasVulnerable) return 'armorBreak';
  if (loadoutId === 'thermal_ops' && hasBurn) return 'burnThermal';
  if (hasPierce) {
    return loadoutId === 'blue_team' ? 'pierceBlue' : 'pierce';
  }
  if (hasBurn) return 'burn';
  if (hasDebuff && !(kind === 'attack' && hasVulnerable)) return 'debuff';
  if (kind === 'attack') {
    if (loadoutId === 'balanced') return 'strikeBalanced';
    if (loadoutId === 'blue_team') return 'strikeBlue';
    if (loadoutId === 'thermal_ops') return 'strikeThermal';
    return 'strike';
  }
  if (kind === 'defense') return 'recover';
  return 'scan';
}

const HEAVY_DAMAGE_THRESHOLD = 12;
const CRIT_DAMAGE_THRESHOLD = 25;

function damagePower(amount: number): FxPower {
  if (amount >= CRIT_DAMAGE_THRESHOLD) return 'crit';
  if (amount >= HEAVY_DAMAGE_THRESHOLD) return 'heavy';
  return 'normal';
}

function powerClass(fx: Pick<Fx, 'power'> | undefined, prefix: string): string {
  return fx?.power && fx.power !== 'normal' ? ` ${prefix}-${fx.power}` : '';
}

function formatDamageText(amount: number, prefix = ''): string {
  const power = damagePower(amount);
  if (power === 'crit') return `${prefix}-${amount}!!`;
  if (power === 'heavy') return `${prefix}-${amount}!`;
  return `${prefix}-${amount}`;
}

interface PlaybackState {
  base: BattleState;
  index: number;
  final: BattleState;
}

type Playback = PlaybackState & (
  | { actor: 'enemy'; events: EnemyActionEvent[]; heavyEnemy?: boolean }
  | { actor: 'player'; events: Array<{ after: BattleSnapshot }>; banner: Omit<ActionBanner, 'id'>; playedCard: boolean }
);

type StagePhase =
  | 'setup'
  | 'battle'
  | 'map'
  | 'start_bonus'
  | 'post_battle'
  | 'evolve'
  | 'reward'
  | 'event'
  | 'mystery'
  | 'rest'
  | 'shop'
  | 'act_clear'
  | 'echo'
  | 'forbidden_entry'
  | 'beast_defeat'
  | 'beast_ending_preview'
  | 'beast_defeat_preview'
  | 'beast_motion_preview'
  | 'gameover_preview'
  | 'ending'
  | 'cache'
  | 'run_result';

interface MysteryViewState {
  eventId: MysteryEventId;
  summary: string | null;
}

interface PostBattleSummary {
  xpGains: XpGainEntry[];
  rewardChoices: string[];
  healed: number;
  coinsDropped: number;
}

interface EventViewState {
  eventId: RunEventId;
  step: number; // 1..3
  question: DeckQuizQuestion;
  reconUsed: boolean;
  selectedChoiceId: string | null;
  isCorrect: boolean | null;
  hpLost: number;
  stepRewardDone: boolean;
  xpGain: XpGainEntry | null;
  rewardCards: string[];
  rareCards: string[];
  offeredRelic: RelicId | null;
  finished: boolean;
}

interface SavedRunView {
  phase: StagePhase;
  postBattle: PostBattleSummary | null;
  evolveOrigin: 'post_battle' | 'event' | 'rest' | 'mystery' | 'genesis';
  eventView: EventViewState | null;
  mysteryView: MysteryViewState | null;
  restSummary: string | null;
  resultRecorded?: boolean;
  endingPresentation?: EndingMode;
}

interface DeckBattleProps {
  forbiddenPreview?: boolean;
  elitePreviewAct?: 1 | 2 | 3 | 4;
  tutorialOnly?: boolean;
  startFresh?: boolean;
  onBackToMissions: () => void;
  onBackToTitle?: () => void;
  onOpenAct4Dev?: () => void;
}

function describeIntent(
  move: EnemyMove,
  live: ConditionalPrediction | null = null,
): { icon: GameIconName[]; text: string; title: string; tone: 'attack' | 'defend' | 'debuff'; alt?: string } {
  // 条件で変わる行動は、今ターンをここで終えたときの結果を出す(カードを使うたびに変わる)。
  // 結果だけだと普通の攻撃と見分けがつかないので、条件で切り替わる先を alt に小さく出す
  if (move.type === 'watch' && live?.kind === 'watch') {
    return { icon: ['attack'], text: live.triggers ? `${move.amount}+${move.extra}` : `${move.amount}`,
      alt: live.triggers ? `${live.played}/${move.threshold}枚` : `${live.played}/${move.threshold}枚で+${move.extra}`,
      title: `攻撃${move.amount}。今ターン${move.threshold}枚以上カードを使うと追加攻撃${move.extra}(今 ${live.played}/${move.threshold}枚${live.triggers ? '・追加攻撃あり' : ''})`,
      tone: 'attack' };
  }
  if (move.type === 'mirror' && live?.kind === 'mirror') {
    return live.enemyBlocks
      ? { icon: ['shield'], text: `FW${move.block}`, tone: 'defend', alt: `攻${move.amount}`,
        title: `使った攻撃カードが防御カードより多いので、FW${move.block}を張る(今 攻撃${live.attacks}・防御${live.defenses}枚)。防御カードを足すと${move.amount}ダメージの攻撃に変わる` }
      : { icon: ['attack'], text: `${move.amount}`, tone: 'attack', alt: `FW${move.block}`,
        title: `攻撃カードが防御カードより多くないので、${move.amount}ダメージの攻撃(今 攻撃${live.attacks}・防御${live.defenses}枚)。攻撃カードを防御カードより多く使うと、攻撃の代わりにFW${move.block}を張る` };
  }
  switch (move.type) {
    case 'status': {
      const status = STATUSES[move.id];
      const text = `${status.name} +${move.amount} · ${move.turns}T${move.damage ? ` / 攻撃${move.damage}` : ''}`;
      return { icon: [status.icon], text, title: `${text}。 ${status.description}`, tone: 'debuff' };
    }
    case 'pollute':
      return { icon: ['noise'], text: `ノイズ×${move.count}`, title: `${move.destination === 'hand' ? '手札' : '捨て札'}に戦闘限定ノイズ。戦闘中最大8枚。`, tone: 'debuff' };
    case 'swarm':
    case 'pollutionStrike':
      return { icon: ['attack'], text: String(move.amount), title: move.type === 'swarm'
        ? '味方1体につき攻撃+2を反映' : 'この戦闘で生成したノイズ1枚につき攻撃+1を反映', tone: 'attack' };
    case 'regenerate':
      return { icon: ['heal'], text: `HP+${move.amount}`, title: `自己修復でHPを最大${move.amount}回復`, tone: 'defend' };
    case 'watch':
      return { icon: ['attack'], text: `${move.amount} / ${move.threshold}枚で+${move.extra}`,
        title: `攻撃${move.amount}。今ターン${move.threshold}枚以上カードを使うと追加攻撃${move.extra}`, tone: 'attack' };
    case 'mirror':
      return { icon: ['attack', 'shield'], text: `${move.amount} / FW${move.block}`,
        title: '使用した攻撃カードが防御カードより多いと敵がFWを獲得、それ以外は攻撃', tone: 'attack' };
    case 'support':
      return { icon: ['heal', 'shield'], text: `支援 +${move.heal}`,
        title: `味方をHP+${move.heal}・FW+${move.block}・攻撃+${move.buff}で支援`, tone: 'defend' };
    case 'interfere':
      return { icon: ['noise'], text: `山札 ×${move.count}`, title: `山札の先頭にノイズを${move.count}枚追加`, tone: 'debuff' };
    case 'attack':
      return {
        icon: ['attack'],
        text: move.hits && move.hits > 1 ? `${move.amount}×${move.hits}` : `${move.amount}`,
        title: move.hits && move.hits > 1 ? `${move.amount}ダメージの攻撃を${move.hits}回` : `${move.amount}ダメージの攻撃`,
        tone: 'attack',
      };
    case 'blockAttack':
      return { icon: ['shield', 'attack'], text: `${move.block} / ${move.amount}`, title: `FW${move.block}を張って、${move.amount}ダメージの攻撃`, tone: 'attack' };
    case 'block':
      return { icon: ['shield'], text: `${move.amount}`, title: `FW${move.amount}を張る`, tone: 'defend' };
    case 'buff':
      return { icon: ['buff'], text: `+${move.amount}`, title: `攻撃力を+${move.amount}する(ずっと続く)`, tone: 'debuff' };
    case 'detect':
      return { icon: move.damage ? ['detect', 'attack'] : ['detect'], text: move.damage ? `検知 / ${move.damage}` : '検知',
        title: `次のターンの帯域−${move.amount}${move.damage ? `、攻撃${move.damage}` : ''}`, tone: 'debuff' };
    case 'noise':
      return { icon: ['noise'], text: `×${move.count}`, title: `使えないノイズを${move.count}枚、捨て札に入れる`, tone: 'debuff' };
  }
}

function fxForEvent(ev: EnemyActionEvent): FxSpec[] {
  switch (ev.kind) {
    case 'elite':
      return [{ at: ev.enemyUid, icon: 'elite', text: ev.label, tone: 'bad', impact: 'buff' }];
    case 'erosion':
      return [{ at: 'player', icon: 'burn', text: formatDamageText(ev.damage, '侵食'), tone: 'burn', impact: 'burn', damaging: true }];
    case 'hazard':
      return [{ at: 'player', text: `−${ev.damage} HP`, tone: 'hit', impact: 'strike', damaging: true }];
    case 'attack': {
      const effects: FxSpec[] = [];
      if (ev.blocked > 0 || ev.damage === 0) {
        effects.push({
          at: 'player', icon: 'shield', text: ev.blocked ? `FWで ${ev.blocked} 防御` : '防いだ！',
          tone: 'shield', impact: 'guard',
        });
      }
      if (ev.damage > 0) {
        effects.push({
          at: 'player', text: formatDamageText(ev.damage), tone: 'hit', impact: 'strike',
          damaging: true, power: damagePower(ev.damage),
        });
      }
      return effects;
    }
    case 'block':
      return [{ at: ev.enemyUid, icon: 'shield', text: `+FW${ev.amount}`, tone: 'shield', impact: 'guard' }];
    case 'buff':
      return [{ at: ev.enemyUid, icon: 'buff', text: `攻撃力+${ev.amount}`, tone: 'bad', impact: 'buff' }];
    case 'detect':
      return [{ at: 'player', icon: 'detect', text: `検知:帯域-${ev.amount}`, tone: 'bad', impact: 'debuff' }];
    case 'beast-roar':
      return [{ at: 'player', icon: 'detect', text: '状態異常', tone: 'bad', impact: 'debuff' }];
    case 'noise':
      return [{ at: 'player', icon: 'noise', text: `ノイズ+${ev.count}`, tone: 'bad', impact: 'debuff' }];
    case 'retaliate':
      return ev.damage > 0 ? [
        {
          at: ev.enemyUid,
          icon: 'retaliate',
          text: formatDamageText(ev.damage, '反撃'),
          tone: 'hit',
          impact: 'strike',
          damaging: true,
          power: damagePower(ev.damage),
        },
      ] : [{ at: ev.enemyUid, icon: 'shield', text: '反撃を防御', tone: 'shield', impact: 'guard' }];
    case 'burn':
      return [
        {
          at: ev.enemyUid,
          icon: 'burn',
          text: formatDamageText(ev.damage, 'ウイルス'),
          tone: 'burn',
          impact: 'burn',
          damaging: true,
          power: damagePower(ev.damage),
        },
      ];
  }
}

function bannerForEnemyEvent(ev: EnemyActionEvent, base: BattleState): Omit<ActionBanner, 'id'> {
  const enemy = base.enemies.find((e) => e.uid === ev.enemyUid);
  const name = enemy?.name ?? '敵';
  const icon: GameIconName = enemy?.icon ?? 'elite';
  switch (ev.kind) {
    case 'elite':
      return { actor: 'enemy', kind: 'enemy', icon, title: ev.label };
    case 'erosion':
      return { actor: 'enemy', kind: 'enemy', icon: 'burn', title: '侵食ダメージ', detail: `HP −${ev.damage}` };
    case 'hazard':
      return { actor: 'player', kind: 'utility', icon: 'energy', title: 'オーバークロック装置', detail: `反動 −${ev.damage} HP` };
    case 'attack':
      return {
        actor: 'enemy',
        kind: 'enemy',
        icon,
        title: `${ev.label ?? `${name} の攻撃`}${ev.hits > 1 ? ` ${ev.hit}/${ev.hits}` : ''}`,
        detail: ev.damage > 0 ? `→ あなた · ${ev.damage} ダメージ` : '→ あなた · FWで防御',
        power: ev.damage > 0 ? damagePower(ev.damage) : 'normal',
      };
    case 'block':
      return { actor: 'enemy', kind: 'enemy', icon, title: `${name} の防御`, detail: `FW +${ev.amount}` };
    case 'buff':
      return { actor: 'enemy', kind: 'enemy', icon, title: `${name} の強化`, detail: `攻撃力 +${ev.amount}` };
    case 'detect':
      return { actor: 'enemy', kind: 'enemy', icon, title: `${name} の検知`, detail: `次ターン帯域 -${ev.amount}` };
    case 'beast-roar':
      return { actor: 'enemy', kind: 'enemy', icon, title: '支配者の咆哮' };
    case 'noise':
      return { actor: 'enemy', kind: 'enemy', icon, title: `${name} の妨害`, detail: `ノイズ ×${ev.count} 混入` };
    case 'retaliate':
      return {
        actor: 'player',
        kind: 'defense',
        icon: 'retaliate',
        title: '反撃トラップ発動！',
        detail: `${name} に ${ev.damage} ダメージ`,
        power: damagePower(ev.damage),
      };
    case 'burn':
      return {
        actor: 'player',
        kind: 'attack',
        icon: 'burn',
        title: 'ウイルスダメージ発動！',
        detail: `${name} に ${ev.damage} ダメージ`,
        power: damagePower(ev.damage),
      };
  }
}

function countNoiseCards(state: BattleState): number {
  const allUids = [...state.hand, ...state.drawPile, ...state.discard];
  return allUids.filter((uid) => state.cards[uid]?.defId === 'noise').length;
}

function fxForEnemyDamage(before: BattleSnapshot['enemies'], after: BattleSnapshot['enemies'], burn = false): FxSpec[] {
  const specs: FxSpec[] = [];
  for (const enemy of after) {
    if (enemy.act2Elite?.withdrawn) continue;
    const prev = before.find((e) => e.uid === enemy.uid);
    if (!prev) continue;
    const hpLost = prev.hp - enemy.hp;
    const blockLost = prev.block - enemy.block;
    if (hpLost > 0) {
      specs.push({
        at: enemy.uid,
        text: formatDamageText(hpLost, burn ? 'ウイルス ' : ''),
        icon: burn ? 'burn' : undefined,
        tone: burn ? 'burn' : 'hit',
        impact: burn ? 'burn' : 'strike',
        damaging: true,
        power: damagePower(hpLost),
      });
    }
    if (blockLost > 0) {
      specs.push({
        at: enemy.uid,
        text: hpLost > 0 ? `FW破壊 -${blockLost}` : `FW-${blockLost}`,
        tone: 'shield',
        impact: hpLost > 0 ? undefined : 'guard',
      });
    }
  }
  return specs;
}

function fxForPlay(before: BattleState, after: BattleState): FxSpec[] {
  const specs: FxSpec[] = [];
  // 感染拡大:このカードで敵が倒れて、ほかの敵のウイルスが増えたら「感染拡大」と出す
  const outbreak = after.relics.includes('outbreak_core') && after.enemies.some((enemy) =>
    enemy.hp <= 0 && (before.enemies.find((e) => e.uid === enemy.uid)?.hp ?? 0) > 0);
  for (const enemy of after.enemies) {
    const prev = before.enemies.find((e) => e.uid === enemy.uid);
    if (!prev) continue;
    const reflected = (prev.act2Elite?.reflection ?? 0) - (enemy.act2Elite?.reflection ?? 0);
    if (reflected > 0) specs.push({ at: 'player', icon: 'shield', text: `反射 ${reflected}`, tone: 'bad', impact: 'debuff' });
    if (enemy.act2Elite?.interrupted && !prev.act2Elite?.interrupted) {
      specs.push({ at: enemy.uid, icon: 'jam', text: '演算中断', tone: 'bad', impact: 'debuff' });
    }
    if (enemy.act3Elite?.revived && !prev.act3Elite?.revived) {
      specs.push({ at: enemy.uid, icon: 'burn', text: 'PHOENIX 再構築', tone: 'burn', impact: 'buff', power: 'heavy' });
    }
    if ((prev.act1Elite?.armor ?? 0) > 0 && enemy.act1Elite?.armor === 0) {
      specs.push({ at: enemy.uid, icon: 'shield', text: '装甲破壊', tone: 'hit', impact: 'strike', power: 'heavy' });
    }
    if (enemy.burn && !prev.burn) {
      specs.push({ at: enemy.uid, icon: 'burn', text: `ウイルス${enemy.burn.amount}`, tone: 'burn', impact: 'burn' });
    } else if (enemy.burn && prev.burn && enemy.burn.amount > prev.burn.amount) {
      specs.push({
        at: enemy.uid,
        icon: 'burn',
        text: `${outbreak ? '感染拡大' : 'ウイルス'}+${enemy.burn.amount - prev.burn.amount}`,
        tone: 'burn',
        impact: 'burn',
        ...(outbreak ? { power: 'heavy' as const } : {}),
      });
    }
    const consumedHeat = (prev.burn?.amount ?? 0) - (enemy.burn?.amount ?? 0);
    if (consumedHeat > 0) {
      specs.push({ at: enemy.uid, icon: 'burn', text: `ウイルス消費 ${consumedHeat}`, tone: 'burn' });
    }
    const prevVuln = prev.vulnerable ?? 0;
    const nextVuln = enemy.vulnerable ?? 0;
    if (nextVuln > prevVuln) {
      specs.push({ at: enemy.uid, icon: 'vulnerable', text: `脆弱 ${nextVuln}T`, tone: 'bad', impact: 'debuff' });
    }
    const prevJam = prev.jammed ?? 0;
    const nextJam = enemy.jammed ?? 0;
    if (nextJam > prevJam) {
      specs.push({ at: enemy.uid, icon: 'jam', text: `ジャム ${nextJam}T`, tone: 'bad', impact: 'debuff' });
    }
    if (prev.attackBonus > enemy.attackBonus) {
      specs.push({ at: enemy.uid, icon: 'cancel', text: '攻撃強化解除', tone: 'buff', impact: 'debuff' });
    }
  }

  const blockGain = after.player.block - before.player.block;
  if (blockGain > 0) specs.push({ at: 'player', icon: 'shield', text: `+${blockGain} FW`, tone: 'shield', impact: 'guard' });

  const hpGain = after.player.hp - before.player.hp;
  if (hpGain > 0) specs.push({ at: 'player', icon: 'heal', text: `+${hpGain} HP`, tone: 'heal', impact: 'heal' });
  const selfDmg = before.player.hp - after.player.hp;
  if (selfDmg > 0) specs.push({ at: 'player', text: `-${selfDmg} HP`, tone: 'hit', impact: 'strike', power: damagePower(selfDmg) });

  const noisePurged = countNoiseCards(before) - countNoiseCards(after);
  if (noisePurged > 0) {
    specs.push({ at: 'player', icon: 'purge', text: `ノイズ${noisePurged}枚消去`, tone: 'heal', impact: 'buff' });
  }

  const drawn = after.hand.filter((uid) => !before.hand.includes(uid)).length;
  if (drawn > 0) specs.push({ at: 'player', icon: 'layers', text: `+${drawn}枚ドロー`, tone: 'buff', impact: 'buff' });

  const energyGain = after.player.energy - before.player.energy;
  if (energyGain > 0) specs.push({ at: 'player', icon: 'energy', text: `帯域+${energyGain}`, tone: 'buff', impact: 'buff' });

  if (after.modifiers.reconCombo === 'done' && before.modifiers.reconCombo === 'ready') {
    specs.push({ at: 'player', icon: 'combo', text: '解析コンボ +1EN', tone: 'buff', impact: 'buff' });
  }
  if (after.modifiers.nextAttackBonus > before.modifiers.nextAttackBonus) {
    specs.push({
      at: 'player',
      icon: 'nextAttack',
      text: `次攻撃+${after.modifiers.nextAttackBonus - before.modifiers.nextAttackBonus}`,
      tone: 'buff',
      impact: 'buff',
    });
  }
  if (after.modifiers.repeatNextAttack && !before.modifiers.repeatNextAttack) {
    specs.push({ at: 'player', icon: 'repeat', text: '次攻撃2回発動', tone: 'buff', impact: 'buff' });
  }
  if (after.modifiers.nextCardDiscount > before.modifiers.nextCardDiscount) {
    specs.push({
      at: 'player',
      icon: 'discount',
      text: `次カード-${after.modifiers.nextCardDiscount - before.modifiers.nextCardDiscount}EN`,
      tone: 'buff',
      impact: 'buff',
    });
  }
  if (after.player.retaliate > before.player.retaliate) {
    specs.push({
      at: 'player',
      icon: 'retaliate',
      text: `反撃+${after.player.retaliate - before.player.retaliate}`,
      tone: 'buff',
      impact: 'buff',
    });
  }
  if (
    after.player.turnBlockBonus > before.player.turnBlockBonus ||
    after.player.turnDrawBonus > before.player.turnDrawBonus ||
    after.player.turnEnergyBonus > before.player.turnEnergyBonus ||
    after.player.turnAttackBonus > before.player.turnAttackBonus ||
    (after.player.turnRetaliateBonus ?? 0) > (before.player.turnRetaliateBonus ?? 0) ||
    (after.player.turnBurnAllBonus ?? 0) > (before.player.turnBurnAllBonus ?? 0)
  ) {
    specs.push({ at: 'player', icon: 'persistent', text: '常駐効果セット', tone: 'buff', impact: 'buff' });
  }
  return specs;
}

function snapshotState(base: BattleState, event: { after: BattleSnapshot }): BattleState {
  const { after } = event;
  return {
    ...base,
    turnDamage: after.turnDamage ?? base.turnDamage,
    domain: after.domain,
    player: { ...base.player, hp: after.playerHp, block: after.playerBlock, decoys: after.playerDecoys ?? base.player.decoys, conditions: after.playerConditions ?? base.player.conditions },
    enemies: [
      ...base.enemies.map((e) => {
        const snap = after.enemies.find((s) => s.uid === e.uid);
        return snap ? { ...e, hp: snap.hp, block: snap.block, burn: snap.burn,
          act1Elite: snap.act1Elite ?? e.act1Elite, act2Elite: snap.act2Elite ?? e.act2Elite, act3Elite: snap.act3Elite ?? e.act3Elite } : e;
      }),
      ...after.enemies.flatMap((snap) => snap.summoned && !base.enemies.some((enemy) => enemy.uid === snap.uid) ? [snap.summoned] : []),
    ],
  };
}

function playerFrames(final: BattleState, frames: BattleSnapshot[] = []) {
  const last = frames.at(-1);
  const after: BattleSnapshot = {
    playerHp: final.player.hp,
    playerBlock: final.player.block,
    playerDecoys: final.player.decoys,
    turnDamage: final.turnDamage,
    domain: final.domain,
    playerConditions: final.player.conditions ?? {},
    enemies: final.enemies,
  };
  const enemyChanged = !last ||
    after.enemies.some((enemy, i) => last.enemies[i]?.hp !== enemy.hp || last.enemies[i]?.block !== enemy.block ||
      last.enemies[i]?.burn?.amount !== enemy.burn?.amount || last.enemies[i]?.burn?.turns !== enemy.burn?.turns);
  if (enemyChanged) return [...frames, after].map((snapshot) => ({ after: snapshot }));
  return frames.map((snapshot) => ({
    after: snapshot === last ? { ...snapshot, playerHp: after.playerHp, playerBlock: after.playerBlock, playerDecoys: after.playerDecoys, playerConditions: after.playerConditions } : snapshot,
  }));
}

function buildEventStep(run: RunState, eventId: RunEventId, step: number): EventViewState {
  const seed = randomSeed();
  return {
    eventId,
    step,
    question: pickEventQuestion(run, eventId, seed),
    reconUsed: false,
    selectedChoiceId: null,
    isCorrect: null,
    hpLost: 0,
    stepRewardDone: false,
    xpGain: null,
    rewardCards: pickRewardPool(run, seed + 3),
    rareCards: pickRareChoices(run, seed + 7),
    offeredRelic: pickAvailableRelic(run, seed + 11),
    finished: false,
  };
}

function updateProfile(mutator: (p: DeckProfile) => DeckProfile): void {
  const next = mutator(loadDeckProfile());
  saveDeckProfile(next);
}

/**
 * ラン中の記録(図鑑・実績・戦績・弱点ノート)を保存する。
 * チュートリアルと、試用高速成長を一度でもONにしたランは記録しない(runRecord.ts の isOfficialRun)
 */
function updateProfileForRun(current: RunState, mutator: (p: DeckProfile) => DeckProfile): void {
  if (!isOfficialRun(current) || devPreviewRecordingBlocked) return;
  updateProfile(mutator);
}

/** 開発用のプレビュー(?forbidden など)を開いている間は、図鑑・実績・戦績に記録しない */
let devPreviewRecordingBlocked = false;

/** ランの状態が変わったときの実績判定。何も解除されなければ保存しない */
function recordRunProgress(current: RunState): void {
  if (!isOfficialRun(current) || devPreviewRecordingBlocked) return;
  const profile = loadDeckProfile();
  const next = recordRunAchievements(profile, current);
  if (next !== profile) saveDeckProfile(next);
}

function createRunWithProfileCoins(
  fastGrowth: boolean,
  loadoutId: LoadoutId = 'balanced',
  securityLevel = 0,
  quizDifficulty: QuizDifficultyMode = 'progressive',
): RunState {
  // マップは毎回ランダムな種で作る(種を省くとテスト用の決まったマップになる)
  const fresh = createRun({ fastGrowth, loadoutId, securityLevel, quizDifficulty, mapSeed: randomSeed(), startedAt: Date.now() });
  const { profile, coins } = consumeBonusStartCoins(loadDeckProfile());
  if (coins > 0) saveDeckProfile(profile);
  return coins > 0 ? { ...fresh, reconCoins: fresh.reconCoins + coins } : fresh;
}

/** 最初のランの作成用:開始コインを読むだけで、消費(保存)はしない */
function createInitialRun(): RunState {
  const fresh = createRun();
  const coins = loadDeckProfile().bonusStartCoins;
  return coins > 0 ? { ...fresh, reconCoins: fresh.reconCoins + coins } : fresh;
}

const BattleLogPanel = memo(function BattleLogPanel({ entries }: { entries: BattleLog[] }) {
  const recent = entries.slice(-30).reverse();
  return (
    <div className="db-log">
      <ol className="db-log__list db-log__list--recent" aria-label="直近の戦闘ログ">
        {recent.slice(0, 1).map((entry) => <BattleLogRow key={entry.id} entry={entry} />)}
      </ol>
      <details>
        <summary className="db-log__summary">戦闘ログ</summary>
        <ol className="db-log__list db-log__list--full" aria-label="詳細な戦闘ログ">
          {recent.map((entry) => <BattleLogRow key={entry.id} entry={entry} />)}
        </ol>
      </details>
    </div>
  );
});

function BattleLogRow({ entry }: { entry: BattleLog }) {
  const actor = entry.actor ?? 'system';
  const label = actor === 'player' ? '自分' : actor === 'enemy' ? '敵' : '進行';
  return (
    <li className={`db-log__item db-log__item--actor-${actor} ${entry.effect ? `db-log__item--${entry.effect}` : ''}`}>
      <span className={`db-log__badge db-log__badge--${actor}`}>{label}</span>
      <span className="db-log__turn">T{entry.turn}</span>
      <span className="db-log__msg" title={entry.message}><EffectText text={entry.message} /></span>
    </li>
  );
}

function TutorialHintBanner({
  kind,
  nodeId,
  cacheOpened,
}: {
  kind: TutorialFacilityKey;
  nodeId?: string;
  cacheOpened?: boolean;
}) {
  const deck = getTutorialFacilitySlides(kind, {
    cacheOpened,
    restHealPercent: Math.round(REST_HEAL_RATIO * 100),
    maxQuizStreak: MAX_EVENT_STREAK,
  });
  const guideKey =
    kind === 'post_battle'
      ? 'post_battle:tutorial'
      : `${kind}:${nodeId ?? 'tutorial'}:${cacheOpened ? 'opened' : 'closed'}`;
  return <TutorialSlideGuide guideKey={guideKey} deck={deck} />;
}

export function DeckBattle({
  forbiddenPreview: previewRequested = false,
  elitePreviewAct,
  tutorialOnly = false,
  startFresh = false,
  onBackToMissions,
  onBackToTitle = onBackToMissions,
  onOpenAct4Dev,
}: DeckBattleProps) {
  const previewAct = import.meta.env.DEV ? elitePreviewAct : undefined;
  const isolatedElitePreview = previewAct !== undefined;
  // ACT4 は BEAST 戦だけ(カード調整 Phase 2 でテスト用に追加)
  const previewFormations = useMemo(() => previewAct === 4
    ? [{ kind: 'boss' as const, enemyIds: [BEAST_ID] }]
    : previewAct ? getBattleFormations(previewAct) : [], [previewAct]);
  const forbiddenPreview = import.meta.env.DEV && (previewRequested || isolatedElitePreview);
  const [elitePreviewOutcome, setElitePreviewOutcome] = useState<string>();
  const [elitePreview, setElitePreview] = useState(() => {
    const requested = new URLSearchParams(window.location.search).get('enemy') ??
      (previewAct === 4 ? BEAST_ID : previewAct === 3 ? 'adapt' : previewAct === 2 ? 'reflector' : 'overdrive');
    const formation = previewFormations.find(item => item.enemyIds.join('+') === requested || item.enemyIds[0] === requested);
    return { formation: (formation ?? previewFormations[0])?.enemyIds.join('+') ?? '', team: 'balanced' as LoadoutId,
      security: 0, preset: 'starter', hp: '', encounterReady: false };
  });
  const [previewRelics, setPreviewRelics] = useState<RelicId[]>();
  const [previewEdits, setPreviewEdits] = useState<Record<string, Pick<CardInstance, 'level' | 'branchId' | 'injection'>>>({});
  const previewRun = useMemo(() => isolatedElitePreview ? createRun({
    loadoutId: elitePreview.team, securityLevel: elitePreview.security, mapSeed: 601,
  }) : undefined, [isolatedElitePreview, elitePreview.team, elitePreview.security]);
  // 標準侵入者・レッドのテスト用デッキ(各4構築×序盤・中盤・完成形)。中身は standardBuilds.ts
  const parsedBuild = parseStandardBuildPreset(elitePreview.preset);
  const previewBuild = parsedBuild && STANDARD_BUILDS[parsedBuild.buildId].team === elitePreview.team ? parsedBuild : undefined;
  const previewBaseDeck = previewBuild ? createStandardBuildDeck(previewBuild.buildId, previewBuild.stage) : previewRun?.deck;
  const previewDefaultRelics = previewBuild
    ? [...STANDARD_BUILDS[previewBuild.buildId].stages[previewBuild.stage].relics]
    : previewRun?.relics ?? [];
  const previewDeck = previewBaseDeck?.map((card, index): CardInstance => {
    if (previewEdits[card.uid]) return { ...card, ...previewEdits[card.uid] };
    if (previewBuild) return card;
    if (elitePreview.preset === 'late' && index < 8) {
      const branch = getEvolutionBranches(card.defId, elitePreview.team)[0];
      return { ...card, level: branch ? 3 : 2, branchId: branch?.id };
    }
    return elitePreview.preset !== 'starter' && index < 6 ? { ...card, level: 2 } : card;
  }) ?? [];
  const [checkpoint] = useState(() =>
    forbiddenPreview || tutorialOnly || startFresh ? null : readRunCheckpoint<SavedRunView>(),
  );
  // チュートリアル指定時または初回プレイヤーは自動的にチュートリアルランへ誘導する
  const [initialTutorial] = useState(() => {
    if (forbiddenPreview || checkpoint) return null;
    const forceTutorial =
      tutorialOnly || (!startFresh && shouldForceFirstTimeTutorial({ profile: loadDeckProfile(), hasCheckpoint: false }));
    if (!forceTutorial) return null;
    clearSeenTutorialSlides();
    const tutorialRun = createTutorialTrialRun();
    return { run: tutorialRun, battle: createBattleForCurrentNode(tutorialRun, TUTORIAL_BATTLE_SEED) };
  });
  const [touchMode, setTouchMode] = useState(() => isTouchUi());
  useEffect(() => {
    const syncTouch = () => setTouchMode(isTouchUi());
    window.addEventListener(UI_SCALE_EVENT, syncTouch);
    return () => window.removeEventListener(UI_SCALE_EVENT, syncTouch);
  }, []);
  const { hoverProps, previewCard, clearPreview, hasHovered, hoverStore } = useCardHoverPreview();
  const [runNumber, setRunNumber] = useState(0);
  const [nodeTransition, setNodeTransition] = useState<{
    variant: RunNodeKind | 'return';
    act: number;
    floor: number;
    floorCount: number;
    kicker: string;
    title: string;
    sub?: string;
    icon: GameIconName;
    phase: 'closing' | 'hold' | 'opening';
  } | null>(null);
  const nodeTransitionTimersRef = useRef<number[]>([]);
  const nodeTransitionOpenRef = useRef<(() => void) | null>(null);
  const clearNodeTransitionTimers = useCallback(() => {
    for (const id of nodeTransitionTimersRef.current) window.clearTimeout(id);
    nodeTransitionTimersRef.current = [];
    nodeTransitionOpenRef.current = null;
  }, []);
  useEffect(() => () => clearNodeTransitionTimers(), [clearNodeTransitionTimers]);
  // 開始コインは新しいランの出撃時に消費する。保存済みのランを開くときは読み込むだけ。
  const [run, setRun] = useState<RunState>(
    () => checkpoint?.run ?? initialTutorial?.run ?? (forbiddenPreview ? createRun() : createInitialRun()),
  );
  const [levelUps, setLevelUps] = useState<LevelUpPresentation[]>([]);
  const cardPositions = useRef(new Map<string, DOMRect>());
  // 戦闘の画面は、最初の戦闘マスに入るまで使わない。それまでの間に表示が崩れないよう、仮の戦闘を入れておく
  const [battle, setBattle] = useState<BattleState>(
    () =>
      checkpoint?.battle ??
      initialTutorial?.battle ??
      createBattle({ deck: run.deck, playerHp: run.hp, playerMaxHp: run.maxHp, enemyIds: ['scanner_bot'], seed: 1 }),
  );
  const [showMap, setShowMap] = useState(false);
  const startBonusClaimed = useRef(false);
  const [phase, setPhase] = useState<StagePhase>(() =>
    checkpoint?.run.status === 'lost' ? 'run_result'
      : checkpoint?.view.phase === 'beast_defeat' ? 'ending'
        : checkpoint?.view.phase ?? (initialTutorial ? 'battle' : 'setup'),
  );
  const [endingPresentation, setEndingPresentation] = useState<EndingMode>(checkpoint?.view.endingPresentation ?? 'first');
  // ゲームオーバー演出。記録・セーブは既存の処理が行うので、ここでは見た目の段階だけを持つ
  const [gameOverStage, setGameOverStage] = useState<GameOverStage>('ready');
  /** 「作戦記録を確認する」を押したラン(runNumber)。押した後は既存の作戦結果報告を出す */
  const [gameOverReportRun, setGameOverReportRun] = useState<number | null>(null);
  /** 戦闘で敗北したラン(runNumber)。この場合だけ、背後に戦闘画面を残して暗転させる */
  const [battleDefeatRun, setBattleDefeatRun] = useState<number | null>(null);
  /** 保存から再開した ACT4 敗北画面は、演出を繰り返さず最終画面から出す */
  const [restoredGameOverRun] = useState<number | null>(() => checkpoint && showsGameOver(phase, checkpoint.run) ? 0 : null);
  const [gameOverPreview, setGameOverPreview] = useState({ beast: false, take: 0, instant: false, skip: 0 });
  const [postBattle, setPostBattle] = useState<PostBattleSummary | null>(checkpoint?.view.postBattle ?? null);
  const [evolveOrigin, setEvolveOrigin] = useState<SavedRunView['evolveOrigin']>(checkpoint?.view.evolveOrigin ?? 'post_battle');
  const [eventView, setEventView] = useState<EventViewState | null>(checkpoint?.view.eventView ?? null);
  const [mysteryView, setMysteryView] = useState<MysteryViewState | null>(checkpoint?.view.mysteryView ?? null);
  const [restSummary, setRestSummary] = useState<string | null>(checkpoint?.view.restSummary ?? null);
  const resultRecorded = useRef(checkpoint?.view.resultRecorded ?? false);
  const handledBattle = useRef<BattleState>();
  const [deckView, setDeckView] = useState<PileViewKind | null>(null);
  const showDeckModal = deckView !== null;
  const [selectedRelic, setSelectedRelic] = useState<RelicId>();
  const [deployment, setDeployment] = useState<{ loadoutId: LoadoutId; securityLevel: number; quizDifficulty: QuizDifficultyMode }>();
  const [showRunHistory, setShowRunHistory] = useState(false);
  const [endedAt, setEndedAt] = useState<number>();
  const [selectedInjection, setSelectedInjection] = useState<{ id: InjectionId; source: string }>();
  const injectionSource = phase === 'shop' || phase === 'cache' ? phase
    : phase === 'mystery' && mysteryView?.summary && (mysteryView.eventId === 'injection_lab' ||
      (mysteryView.eventId === 'tainted_compiler' && run.claimedExpansionRewards?.[expansionRewardKey(run, 'compiler')])) ? 'mystery'
    : phase === 'reward' && getCurrentNode(run).kind === 'elite' ? 'elite' : undefined;
  const availableInjection = injectionSource && (injectionSource !== 'cache' ||
    run.claimedExpansionRewards?.[expansionRewardKey(run, 'loot')]) ? injectionOffer(run, injectionSource) : undefined;
  const curseOffer = phase === 'cache' || phase === 'shop' ? cursedOffer(run) : undefined;
  const curseReceipt = run.claimedExpansionRewards?.[expansionRewardKey(run, 'cursed')];
  const [showMenu, setShowMenu] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [oracleCardReveal, setOracleCardReveal] = useState<CardInstance | null>(null);
  // 遊び方モーダルは「遊び方」ボタンからいつでも開ける。チュートリアル中は段階ガイドを表示する
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [turn1CoachActive, setTurn1CoachActive] = useState(() =>
    Boolean(initialTutorial || tutorialOnly || checkpoint?.run.tutorial),
  );
  const [coachAckStep, setCoachAckStep] = useState(0);
  const [dismissedFreeCoachKey, setDismissedFreeCoachKey] = useState<string | null>(null);
  const closeHowToPlay = useCallback(() => {
    markHowToPlaySeen();
    setShowHowToPlay(false);
  }, [setShowHowToPlay]);
  const dismissTurn1Coach = useCallback(() => {
    markHowToPlaySeen();
    setTurn1CoachActive(false);
  }, []);

  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  /** 切り替え先を選ぶカード(動的プロトコル最適化)を使う途中。選ぶまでは何も消費しない */
  const [protocolChoice, setProtocolChoice] = useState<{ uid: string; targetUid?: string } | null>(null);
  const [audioOn, setAudioOn] = useState(() => isSoundEnabled() || isBgmEnabled());
  const [notice, setNotice] = useState<string | null>(null);
  const [playback, setPlayback] = useState<Playback | null>(null);
  // 演出が終わる前に更新しても、確定したターンの結果から再開できるようにする。
  const battleToSave = playback?.final ?? battle;
  const pendingCheckpointTimerRef = useRef<number | null>(null);
  const pendingCheckpointRef = useRef<{ run: RunState; battle: BattleState; view: SavedRunView } | null | undefined>(undefined);

  const flushPendingCheckpoint = useCallback(() => {
    if (pendingCheckpointTimerRef.current !== null) {
      window.clearTimeout(pendingCheckpointTimerRef.current);
      pendingCheckpointTimerRef.current = null;
    }
    if (pendingCheckpointRef.current !== undefined) {
      const payload = pendingCheckpointRef.current;
      pendingCheckpointRef.current = undefined;
      saveRunCheckpoint(payload);
    }
  }, []);

  useLayoutEffect(() => {
    if (forbiddenPreview || tutorialOnly || run.tutorial || (startFresh && phase === 'setup')) return;
    const act4Victory = isFormalEndingVictory(run);
    if (act4Victory) recordEndingClear(run);
    if (phase !== 'setup' && run.status !== 'playing' && !resultRecorded.current &&
      (run.status !== 'won' || (run.act !== FINAL_ACT && run.act !== FORBIDDEN_ROOT_ACT) || phase === 'run_result' || act4Victory)) {
      const finishedAt = Date.now();
      if (!act4Victory) recordEndingClear(run);
      archiveRun(run, finishedAt);
      setEndedAt(finishedAt);
      updateProfileForRun(run, (profile) => recordRunResult(profile, run));
      resultRecorded.current = true;
    }
  }, [forbiddenPreview, tutorialOnly, startFresh, run, phase]);

  // 開発用のプレビューを開いている間は、図鑑・実績・戦績に記録しない
  useLayoutEffect(() => {
    devPreviewRecordingBlocked = forbiddenPreview;
    return () => {
      devPreviewRecordingBlocked = false;
    };
  }, [forbiddenPreview]);

  // ランの状態が変わったら(マップの移動・報酬・ショップ・進化・ACT の移動など)、ランで決まる実績を判定する
  useEffect(() => {
    if (forbiddenPreview || tutorialOnly || run.tutorial || phase === 'setup') return;
    recordRunProgress(run);
  }, [forbiddenPreview, tutorialOnly, run, phase]);

  // 大きな状態の JSON.stringify + localStorage 書込でカード演出の初回フレームを止めないよう描画後に非同期保存する
  useEffect(() => {
    if (forbiddenPreview || tutorialOnly || run.tutorial || (startFresh && phase === 'setup')) return;
    const payload = !shouldKeepRunCheckpoint(phase, run) ? null : {
      run,
      battle: battleToSave,
      view: {
        phase, postBattle, evolveOrigin, eventView, mysteryView, restSummary, endingPresentation, resultRecorded: resultRecorded.current,
      },
    };
    if (pendingCheckpointTimerRef.current !== null) {
      window.clearTimeout(pendingCheckpointTimerRef.current);
      pendingCheckpointTimerRef.current = null;
    }
    if (payload === null) {
      pendingCheckpointRef.current = undefined;
      saveRunCheckpoint(null);
      return;
    }
    pendingCheckpointRef.current = payload;
    // カード使用・攻撃演出（約400〜600ms）の途中で重い JSON.stringify / localStorage 書込が走らないよう演出終了後に保存する
    pendingCheckpointTimerRef.current = window.setTimeout(() => {
      pendingCheckpointTimerRef.current = null;
      const commit = () => {
        if (pendingCheckpointRef.current !== undefined) {
          const latest = pendingCheckpointRef.current;
          pendingCheckpointRef.current = undefined;
          saveRunCheckpoint(latest);
        }
      };
      const w = window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout?: number }) => number };
      if (typeof w.requestIdleCallback === 'function') w.requestIdleCallback(commit, { timeout: 500 });
      else commit();
    }, 650);
  }, [forbiddenPreview, tutorialOnly, startFresh, run, battleToSave, phase, postBattle, evolveOrigin, eventView, mysteryView, restSummary, endingPresentation]);

  useEffect(() => {
    window.addEventListener('pagehide', flushPendingCheckpoint);
    window.addEventListener('beforeunload', flushPendingCheckpoint);
    return () => {
      window.removeEventListener('pagehide', flushPendingCheckpoint);
      window.removeEventListener('beforeunload', flushPendingCheckpoint);
      flushPendingCheckpoint();
    };
  }, [flushPendingCheckpoint]);
  const [fx, setFx] = useState<Fx[]>([]);
  const [banner, setBanner] = useState<ActionBanner | null>(null);
  const [bossPhaseCutin, setBossPhaseCutin] = useState<{ id: number; name: string; sub: string } | null>(null);
  const [victoryCue, setVictoryCue] = useState<{
    id: number;
    tier: 'normal' | 'elite' | 'boss';
    duration: number;
    finishedBattle: BattleState;
  } | null>(null);
  const [activeStoryId, setActiveStoryId] = useState<StoryChapterId | null>(null);
  const [awakening, setAwakening] = useState<AwakeningStage | null>(null);
  const beastCrimsonSpokenRef = useRef(false);
  const finishAwakening = useCallback(() => {
    if (!forbiddenPreview) markStorySeen('beast_crimson');
    setAwakening(null);
  }, [forbiddenPreview, setAwakening]);
  const fxId = useRef(1);
  const bannerTimer = useRef<number | null>(null);
  const phaseCutinTimer = useRef<number | null>(null);
  const victoryTimerRef = useRef<number | null>(null);

  const clearVictoryCue = useCallback(() => {
    if (victoryTimerRef.current !== null) {
      window.clearTimeout(victoryTimerRef.current);
      victoryTimerRef.current = null;
    }
    setVictoryCue(null);
  }, []);

  useEffect(() => {
    if (phase !== 'battle' && victoryTimerRef.current !== null) {
      window.clearTimeout(victoryTimerRef.current);
      victoryTimerRef.current = null;
    }
  }, [phase]);

  useEffect(() => () => {
    if (victoryTimerRef.current !== null) window.clearTimeout(victoryTimerRef.current);
  }, []);

  useEffect(() => {
    if (run.tutorial || forbiddenPreview) return;
    if (phase === 'act_clear') {
      markStorySeen(run.act === 2 ? 'act2_log' : 'act1_log');
    } else if (phase === 'forbidden_entry') {
      markStorySeen('act4_entry');
    } else if (phase === 'ending') {
      if (run.act === FORBIDDEN_ROOT_ACT && run.forbiddenRoot?.outcome === 'won') {
        markStorySeen('true_ending');
      } else if (run.act === FINAL_ACT && run.status === 'won') {
        markStorySeen('normal_ending');
      }
    }
  }, [forbiddenPreview, phase, run.act, run.forbiddenRoot?.outcome, run.status, run.tutorial]);

  const maybeTriggerBossPhase2 = useCallback((before: BattleState, after: BattleState, skipped: boolean) => {
    if (!beastCrimsonSpokenRef.current && didBeastAwaken(before, after)) {
      beastCrimsonSpokenRef.current = true;
      setAwakening('charge');
      return;
    }
    if (skipped) return;
    const awakened = after.enemies.find((enemy) => {
      const prev = before.enemies.find((p) => p.uid === enemy.uid);
      return prev && prev.phase < enemy.phase && enemy.hp > 0;
    });
    if (!awakened) return;
    playSound('bossPhase');
    if (phaseCutinTimer.current !== null) window.clearTimeout(phaseCutinTimer.current);
    const id = fxId.current++;
    const sub =
      awakened.beast ? `PHASE ${awakened.phase} // ${BEAST_PHASES[awakened.phase - 1]}` :
      awakened.defId === 'nexus'
        ? awakened.phase === 3 ? 'PHASE 3 // 最終防衛：大出力攻撃と防御を交互に使用' : 'PHASE 2 // 修復プロセス召喚・行動切替'
        : ['cerberus', 'phantom', 'leviathan', 'mirage', 'omega', 'abyss', 'paradox_alpha', 'paradox_beta',
          'archive_guardian', 'pandemic'].includes(awakened.defId)
        ? `PHASE ${awakened.phase} // 行動パターン変化`
        : awakened.defId === 'aegis_omega'
        ? '行動パターン変化：重装甲FW34 ＆ 攻撃強化＋連撃'
        : awakened.defId === 'hydra_net'
          ? '行動パターン変化：4連撃バースト ＆ 検知による帯域妨害'
          : '行動パターン変化：連続攻撃 ＆ 超高出力バースト';
    setBossPhaseCutin({ id, name: awakened.name, sub });
    phaseCutinTimer.current = window.setTimeout(() => {
      setBossPhaseCutin((prev) => (prev?.id === id ? null : prev));
      phaseCutinTimer.current = null;
    }, 1750);
  }, [setAwakening]);

  const showBanner = useCallback((spec: Omit<ActionBanner, 'id'>, duration = FX_MS) => {
    if (bannerTimer.current !== null) window.clearTimeout(bannerTimer.current);
    const id = fxId.current++;
    setBanner({ ...spec, id });
    bannerTimer.current = window.setTimeout(() => {
      setBanner((prev) => (prev?.id === id ? null : prev));
      bannerTimer.current = null;
    }, duration);
  }, []);

  const actionLocked = useRef(false);
  const attackVideoRef = useRef<HTMLVideoElement>(null);
  const attackVideoTimerRef = useRef<number | null>(null);
  const attackVideoActiveRef = useRef(false);
  const [attackVideoActive, setAttackVideoActive] = useState(false);

  const spriteSeqTimerRef = useRef<number | null>(null);
  const spriteSeqRunRef = useRef(0);
  const spriteSeqStageRef = useRef(0);
  const spriteSeqStepRef = useRef(0);
  const spriteSeqBurstRef = useRef(0);
  const spriteSeqActiveRef = useRef<SpriteSeqKind | null>(null);
  const spriteSeqStateRef = useRef<ActiveSpriteSeq | null>(null);
  const [spriteSeq, setSpriteSeq] = useState<ActiveSpriteSeq | null>(null);
  const [, setSpriteCacheVersion] = useState(0);
  const [loadedSeqSrcs, setLoadedSeqSrcs] = useState<ReadonlySet<string>>(() => new Set());

  const stopSpriteSeq = useCallback(() => {
    if (spriteSeqTimerRef.current !== null) {
      window.clearTimeout(spriteSeqTimerRef.current);
      spriteSeqTimerRef.current = null;
    }
    spriteSeqRunRef.current += 1;
    spriteSeqActiveRef.current = null;
    spriteSeqStateRef.current = null;
    setSpriteSeq(null);
  }, []);

  const triggerSpriteSeq = useCallback((
    kind: SpriteSeqKind,
    seq: SpriteFrameSequence,
    options: SpriteSeqTriggerOptions = {},
  ) => {
    if (reduceBattleMotion() || seq.frames.length === 0) return false;
    for (const src of seq.frames) {
      if (!isSpriteReady(src)) {
        void preloadSpriteSrc(src).then(() => {
          setSpriteCacheVersion((v) => v + 1);
        });
      }
    }
    if (spriteSeqTimerRef.current !== null) {
      window.clearTimeout(spriteSeqTimerRef.current);
      spriteSeqTimerRef.current = null;
    }
    const prev = spriteSeqStateRef.current;
    const continuingSameSeq = Boolean(
      prev && prev.kind === kind && prev.seq === seq && options.startIndex !== undefined,
    );
    const runId = spriteSeqRunRef.current + 1;
    spriteSeqRunRef.current = runId;
    const stageId = continuingSameSeq && prev ? prev.stageId : ++spriteSeqStageRef.current;
    const burstId = options.emitShock ? ++spriteSeqBurstRef.current : null;
    spriteSeqActiveRef.current = kind;

    const durations = options.frameDurationsMs ?? seq.frameDurationsMs;
    const motions = options.stepMotions ?? seq.stepMotions;
    const initialIndex = Math.min(Math.max(0, options.startIndex ?? 0), seq.frames.length - 1);
    const initialState: ActiveSpriteSeq = {
      kind,
      seq,
      frameIndex: initialIndex,
      prevFrameIndex: continuingSameSeq && prev ? prev.frameIndex : null,
      stepMotion: motions?.[initialIndex] ?? 'blend',
      phase: 'playing',
      stageId,
      stepId: ++spriteSeqStepRef.current,
      burstId,
    };
    spriteSeqStateRef.current = initialState;
    setSpriteSeq(initialState);

    const stepFrom = (idx: number) => {
      const duration = durations[idx] ?? 140;
      spriteSeqTimerRef.current = window.setTimeout(() => {
        if (spriteSeqRunRef.current !== runId) return;
        const nextIdx = idx + 1;
        if (nextIdx >= seq.frames.length) {
          const outroMs = seq.outroMs ?? 0;
          if (outroMs > 0) {
            const outroState: ActiveSpriteSeq = {
              kind,
              seq,
              frameIndex: idx,
              prevFrameIndex: null,
              stepMotion: motions?.[idx] ?? 'blend',
              phase: 'outro',
              stageId,
              stepId: ++spriteSeqStepRef.current,
              burstId: null,
            };
            spriteSeqStateRef.current = outroState;
            setSpriteSeq(outroState);
            spriteSeqTimerRef.current = window.setTimeout(() => {
              if (spriteSeqRunRef.current !== runId) return;
              spriteSeqTimerRef.current = null;
              spriteSeqActiveRef.current = null;
              spriteSeqStateRef.current = null;
              setSpriteSeq(null);
            }, outroMs);
            return;
          }
          spriteSeqTimerRef.current = null;
          spriteSeqActiveRef.current = null;
          spriteSeqStateRef.current = null;
          setSpriteSeq(null);
          return;
        }
        const nextState: ActiveSpriteSeq = {
          kind,
          seq,
          frameIndex: nextIdx,
          prevFrameIndex: idx,
          stepMotion: motions?.[nextIdx] ?? 'blend',
          phase: 'playing',
          stageId,
          stepId: ++spriteSeqStepRef.current,
          burstId,
        };
        spriteSeqStateRef.current = nextState;
        setSpriteSeq(nextState);
        stepFrom(nextIdx);
      }, duration);
    };
    stepFrom(initialIndex);
    return true;
  }, []);

  const stopAttackVideo = useCallback(() => {
    if (attackVideoTimerRef.current !== null) {
      window.clearTimeout(attackVideoTimerRef.current);
      attackVideoTimerRef.current = null;
    }
    attackVideoActiveRef.current = false;
    setAttackVideoActive(false);
    const video = attackVideoRef.current;
    if (video) {
      video.pause();
    }
  }, []);

  const triggerAttackVideo = useCallback((durationMs: number) => {
    if (reduceBattleMotion()) return false;
    const video = attackVideoRef.current;
    if (!video) return false;
    if (attackVideoTimerRef.current !== null) {
      window.clearTimeout(attackVideoTimerRef.current);
    }
    attackVideoActiveRef.current = true;
    setAttackVideoActive(true);
    try {
      video.currentTime = 0;
    } catch {
      // メタデータ読み込み前は先頭からそのまま再生する
    }
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        stopAttackVideo();
      });
    }
    attackVideoTimerRef.current = window.setTimeout(() => {
      stopAttackVideo();
    }, durationMs + 90);
    return true;
  }, [stopAttackVideo]);

  useEffect(() => () => {
    if (attackVideoTimerRef.current !== null) {
      window.clearTimeout(attackVideoTimerRef.current);
    }
    if (spriteSeqTimerRef.current !== null) {
      window.clearTimeout(spriteSeqTimerRef.current);
    }
  }, []);
  const settling = playback !== null && playback.index === playback.events.length;
  const shown = useMemo(() => playback ? settling ? playback.final
    : playback.index >= 0 ? snapshotState(playback.base, playback.events[playback.index]) : playback.base
    : battle, [battle, playback, settling]);
  const { layer: motionLayer, launch: launchCard, discard: animateDiscard, clear: clearMotion, drawing, isDrawing } =
    useBattleMotion(shown.hand, shown.turn, `${runNumber}-${run.act ?? 1}-${run.currentNodeId}`, phase === 'battle' && shown.status === 'playing');
  const act = run.act;
  const loadoutId = run.loadoutId;
  useEffect(() => {
    let cancelled = false;
    const set = LOADOUT_BATTLE_SPRITE[loadoutId];
    const frames = Array.from(new Set([
      set.idle.src,
      ...(set.attack ? [set.attack.src] : []),
      ...(set.guard ? [set.guard.src] : []),
      ...(set.hurt ? [set.hurt.src] : []),
      ...(set.attackFrames?.frames ?? []),
      ...(set.attackModeFrames?.frames ?? []),
      ...(set.guardFrames?.frames ?? []),
      ...(set.guardModeFrames?.frames ?? []),
      ...(set.utilityFrames?.frames ?? []),
    ]));
    void Promise.all(frames.map((src) => preloadSpriteSrc(src))).then(() => {
      if (!cancelled) setSpriteCacheVersion((v) => v + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [loadoutId]);
  const preloadedBeastSprites = useRef<HTMLImageElement[]>([]);
  useEffect(() => {
    if (act !== FORBIDDEN_ROOT_ACT && !previewRequested) return;
    preloadedBeastSprites.current = [beastIdle, beastCrimsonIdle, beastAttack, beastCrimsonAttack, beastGuard, beastCrimsonGuard].map((src) => {
      const image = new Image();
      image.src = src;
      void image.decode().catch(() => {});
      return image;
    });
    return () => { preloadedBeastSprites.current = []; };
  }, [act, previewRequested]);
  useEffect(() => {
    if (act !== FORBIDDEN_ROOT_ACT && !(import.meta.env.DEV && previewRequested)) return;
    for (const path of Object.values(BEAST_BACKGROUNDS)) {
      const image = new Image();
      image.src = import.meta.env.BASE_URL + path;
      void image.decode().catch(() => {});
    }
  }, [act, previewRequested]);

  const [beastPending, setBeastPending] = useState<BeastMotionFrame>();
  const [enemyPending, setEnemyPending] = useState<EnemyMotionFrame>();
  const predictiveState = playback?.actor === 'enemy' && !settling ? undefined : shown;
  const predictedTurn = useMemo(() => predictiveState && previewDelayedDamage(predictiveState), [predictiveState]);
  const delayedDamage = predictedTurn ?? summarizeDelayedDamage(playback?.actor === 'enemy'
    ? playback.events.slice(playback.index + 1) : []);
  const activePlayerFrame = playback?.actor === 'player' ? playback.events[playback.index]?.after : undefined;
  const activeEnemyAction = playback?.actor === 'enemy' ? playback.events[playback.index] : undefined;
  const actingUid = activeEnemyAction?.enemyUid;
  const beastAttacker = playback?.actor === 'enemy'
    ? playback.base.enemies.find((enemy) => enemy.beast)
    : undefined;
  const beastKind = beastAttacker ? beastMotionKind(beastAttacker) : undefined;
  // Keep the first form through every hit in the action that crosses the threshold.
  const visibleBeast = (playback?.base ?? shown).enemies.find((enemy) => enemy.beast);
  const beastCrimson = awakening !== null ? awakening === 'rupture'
    : visibleBeast !== undefined && nextBeastPhase(visibleBeast) >= 3;
  const stillPlayingBeastMove = activeEnemyAction && beastAttacker?.uid === actingUid &&
    ['attack', 'beast-roar', 'detect', 'noise'].includes(activeEnemyAction.kind);
  const beastImpact: BeastMotionFrame | undefined = beastKind && stillPlayingBeastMove && playback
    ? {
        id: playback.index, kind: beastKind, crimson: beastCrimson, stage: 'impact',
        hit: activeEnemyAction.kind === 'attack' ? activeEnemyAction.hit : 1,
        last: activeEnemyAction.kind !== 'attack' || activeEnemyAction.hit === activeEnemyAction.hits,
        blocked: activeEnemyAction.kind === 'attack' && activeEnemyAction.blocked > 0 && activeEnemyAction.damage === 0,
      }
    : undefined;
  const beastImpactKind = beastImpact?.kind;
  const beastFrame = beastPending ?? beastImpact;
  const beastPose = beastFrame?.stage === 'release' || (beastFrame?.kind !== 'roar' &&
    (beastFrame?.stage === 'impact' && !beastFrame.last || beastFrame?.stage === 'windup' && beastFrame.hit > 1));

  const enemyPlayback = playback?.actor === 'enemy' ? playback : undefined;
  const actingRegularEnemy = enemyPlayback && actingUid
    ? enemyPlayback.base.enemies.find((enemy) => enemy.uid === actingUid && !enemy.beast) ??
      enemyPlayback.events
        .slice(0, Math.max(0, enemyPlayback.index))
        .flatMap((ev) => ev.after.enemies.map((snap) => snap.summoned))
        .find((summoned) => summoned && summoned.uid === actingUid && !summoned.beast)
    : undefined;
  const enemyImpactSpec = actingRegularEnemy && activeEnemyAction
    ? classifyEnemyMotion(actingRegularEnemy, activeEnemyAction, { loadoutId: run?.loadoutId })
    : undefined;
  const enemyImpact: EnemyMotionFrame | undefined = enemyImpactSpec && actingRegularEnemy && activeEnemyAction && enemyPlayback
    ? {
        id: enemyPlayback.index,
        enemyUid: actingRegularEnemy.uid,
        kind: enemyImpactSpec.kind,
        variant: enemyImpactSpec.variant,
        stage: 'impact',
        hit: activeEnemyAction.kind === 'attack' ? activeEnemyAction.hit : 1,
        hits: activeEnemyAction.kind === 'attack' ? activeEnemyAction.hits : 1,
        last: activeEnemyAction.kind !== 'attack' || activeEnemyAction.hit === activeEnemyAction.hits,
        heavy: Boolean(enemyPlayback.heavyEnemy || enemyImpactSpec.heavy),
        blocked: activeEnemyAction.kind === 'attack' && activeEnemyAction.blocked > 0 && activeEnemyAction.damage === 0,
        palette: enemyImpactSpec.palette,
      }
    : undefined;
  const enemyImpactKind = enemyImpact?.kind;
  const enemyFrame = enemyPending ?? enemyImpact;
  const activeVictoryCue = phase === 'battle' && victoryCue?.finishedBattle === battle ? victoryCue : null;
  const busy = playback !== null || awakening !== null || activeVictoryCue !== null || drawing || battle.status !== 'playing' || phase !== 'battle';
  const yourTurnCue = settling && playback.actor === 'enemy' && shown.status === 'playing';
  const enemyTurnCue = playback?.actor === 'enemy' && playback.index < 0;

  const prevPhaseRef = useRef(phase);
  useEffect(() => {
    if (prevPhaseRef.current === phase) return;
    prevPhaseRef.current = phase;
    const delayMs = phase === 'forbidden_entry' ? 250 : 16;
    const sound: SoundEffectType | null =
      phase === 'act_clear'
        ? 'actClear'
        : phase === 'forbidden_entry'
          ? 'forbiddenEntry'
          : phase === 'ending'
            ? run.forbiddenRoot?.outcome === 'won'
              ? null
              : run.act === FORBIDDEN_ROOT_ACT && run.forbiddenRoot?.outcome === 'lost'
                ? 'forbiddenEntry'
                : 'actClear'
            : null;
    if (!sound) return;
    const timer = window.setTimeout(() => playSound(sound), delayMs);
    return () => window.clearTimeout(timer);
  }, [phase, run.act, run.forbiddenRoot?.outcome]);

  const prevEnemyCueRef = useRef(false);
  const prevYourTurnCueRef = useRef(false);
  useEffect(() => {
    const timers: number[] = [];
    if (enemyTurnCue && !prevEnemyCueRef.current) {
      timers.push(window.setTimeout(() => playSound('turnEnemy'), 120));
    }
    if (yourTurnCue && !prevYourTurnCueRef.current) {
      timers.push(window.setTimeout(() => playSound('turnPlayer'), 16));
    }
    prevEnemyCueRef.current = enemyTurnCue;
    prevYourTurnCueRef.current = Boolean(yourTurnCue);
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [enemyTurnCue, yourTurnCue]);

  const relicStateRef = useRef({ key: '', total: 0 });
  useEffect(() => {
    if (phase !== 'battle') return;
    const battleKey = `${runNumber}-${run.act ?? 1}-${run.currentNodeId}`;
    const total = Object.values(battle.relicActivations ?? {}).reduce((sum, n) => sum + n, 0);
    if (relicStateRef.current.key !== battleKey) {
      relicStateRef.current = { key: battleKey, total };
      if (total > 0) {
        const timer = window.setTimeout(() => playSound('relicTrigger'), 280);
        return () => window.clearTimeout(timer);
      }
      return;
    }
    if (total > relicStateRef.current.total) {
      relicStateRef.current = { key: battleKey, total };
      const timer = window.setTimeout(() => playSound('relicTrigger'), 160);
      return () => window.clearTimeout(timer);
    }
  }, [phase, battle.relicActivations, runNumber, run.act, run.currentNodeId]);

  const showLevelUps = useCallback((nextRun: RunState) => {
    const previousCards = new Map(run.deck.map((card) => [card.uid, card]));
    const upgrades = nextRun.deck.flatMap((card) => {
      const before = previousCards.get(card.uid);
      if (before?.level !== 1 || card.level < 2) return [];
      const source = document.querySelector(`[data-growth-card="${CSS.escape(card.uid)}"]`)?.getBoundingClientRect();
      return [{ before, after: { ...card, level: 2 as const, branchId: undefined }, source: source ?? cardPositions.current.get(card.uid) }];
    });
    if (upgrades.length > 0) setLevelUps(upgrades);
  }, [run.deck, setLevelUps]);

  const pushFx = useCallback((specs: FxSpec[], duration = FX_MS) => {
    if (specs.length === 0) return;
    const added = specs.map((s) => ({ ...s, id: fxId.current++ }));
    setFx((prev) => [...prev, ...added]);
    const ids = new Set(added.map((a) => a.id));
    window.setTimeout(() => setFx((prev) => prev.filter((f) => !ids.has(f.id))), duration);
  }, []);

  const handleBattleFinished = useCallback(
    (finishedBattle: BattleState) => {
      if (isolatedElitePreview) {
        setElitePreviewOutcome(finishedBattle.status === 'won' ? '試戦勝利' : '試戦敗北');
        setPhase('setup');
        return;
      }
      const wasElite = run.currentBattleElite;
      const resolved = applyBattleResult(run, finishedBattle, randomSeed());
      updateProfileForRun(run, (p) => {
        let next = recordDiscovery(
          p,
          resolved.run.deck.map((c) => c.defId),
          finishedBattle.enemies.map((e) => e.defId),
        );
        if (wasElite && finishedBattle.status === 'won') next = recordEliteDefeat(next);
        return recordBattleAchievements(next, run, finishedBattle, resolved.run);
      });
      setRun(resolved.run);
      if (resolved.run.tutorial && resolved.run.status === 'won') {
        markTutorialCompleted();
      }
      if (resolved.run.act === FORBIDDEN_ROOT_ACT) {
        const won = isBeastDefeated(run, finishedBattle);
        if (won) setEndingPresentation(run.tutorial ? 'first' : endingMode(run.securityLevel, readEndingClears()));
        else {
          setBattleDefeatRun(runNumber);
          setGameOverStage('failure');
        }
        setPhase(won ? 'beast_defeat' : 'ending');
        return;
      }
      if (resolved.run.status === 'lost') {
        setBattleDefeatRun(runNumber);
        setGameOverStage('failure');
        setPhase('run_result');
        return;
      }
      showLevelUps(resolved.run);
      setPostBattle({
        xpGains: resolved.xpGains,
        rewardChoices: resolved.rewardChoices,
        healed: resolved.healed,
        coinsDropped: resolved.coinsDropped,
      });
      setPhase('post_battle');
    },
    [isolatedElitePreview, run, runNumber, setRun, setGameOverStage, setPhase, showLevelUps],
  );

  const triggerBattleEnd = useCallback(
    (finishedBattle: BattleState) => {
      if (handledBattle.current === finishedBattle) return;
      handledBattle.current = finishedBattle;
      const shouldCelebrate =
        finishedBattle.status === 'won' &&
        !isolatedElitePreview &&
        run.act !== FORBIDDEN_ROOT_ACT;
      if (!shouldCelebrate) {
        handleBattleFinished(finishedBattle);
        return;
      }
      const isBossNode = getCurrentNode(run).kind === 'boss';
      const tier: 'normal' | 'elite' | 'boss' = isBossNode ? 'boss' : run.currentBattleElite ? 'elite' : 'normal';
      const reduced = reduceBattleMotion();
      const duration = reduced ? 450 : tier === 'boss' ? 1400 : tier === 'elite' ? 1250 : 1050;
      playSound(tier === 'normal' ? 'extract' : 'actClear');
      if (victoryTimerRef.current !== null) window.clearTimeout(victoryTimerRef.current);
      const id = fxId.current++;
      setVictoryCue({ id, tier, duration, finishedBattle });
      victoryTimerRef.current = window.setTimeout(() => {
        victoryTimerRef.current = null;
        setVictoryCue(null);
        handleBattleFinished(finishedBattle);
      }, duration);
    },
    [handleBattleFinished, isolatedElitePreview, run],
  );

  const skipVictoryCue = useCallback(() => {
    if (!activeVictoryCue) return;
    const finished = activeVictoryCue.finishedBattle;
    clearVictoryCue();
    handleBattleFinished(finished);
  }, [activeVictoryCue, clearVictoryCue, handleBattleFinished]);

  useLayoutEffect(() => {
    if (phase !== 'battle' || run.status !== 'playing' || battle.status === 'playing' ||
      handledBattle.current === battle) return;
    triggerBattleEnd(battle);
  }, [battle, phase, run.status, triggerBattleEnd]);

  const completePlayback = useCallback((current: Playback, skipped = false) => {
    if (!actionLocked.current) return;
    actionLocked.current = false;
    setBeastPending(undefined);
    setEnemyPending(undefined);
    const defeated = isBeastDefeated(run, current.final);
    if (skipped || defeated) {
      clearMotion(current.index < current.events.length);
      stopAttackVideo();
      stopSpriteSeq();
      setFx([]);
      setBanner(null);
      setBossPhaseCutin(null);
    }
    if (!defeated) maybeTriggerBossPhase2(current.base, current.final, skipped);
    setBattle(current.final);
    setPlayback(null);
    if (current.final.status !== 'playing') {
      if (current.final.status !== 'won') playSound('enemyHit');
      triggerBattleEnd(current.final);
    }
  }, [clearMotion, maybeTriggerBossPhase2, run, stopAttackVideo, stopSpriteSeq, triggerBattleEnd]);

  useEffect(() => {
    if (!playback) return;
    const { actor, base, events, final, index } = playback;
    const next = index + 1;
    const reduced = reduceBattleMotion();
    const defeatedBeast = isBeastDefeated(run, final) ? final.enemies.find((enemy) => enemy.beast) : undefined;
    const reachedBeastDefeat = (frame: BattleSnapshot) => defeatedBeast &&
      frame.enemies.some((enemy) => enemy.uid === defeatedBeast.uid && enemy.hp === 0);
    const schedule = (callback: () => void, duration: number) => {
      const timer = window.setTimeout(callback, reduced ? Math.min(duration, 180) : duration);
      return () => window.clearTimeout(timer);
    };

    if (settling) {
      return schedule(() => completePlayback(playback), actor === 'enemy' ? TURN_CUE_MS : CARD_DISCARD_MS);
    }
    if (next === events.length) {
      return schedule(() => {
        if (actor === 'player') animateDiscard();
        else setBanner(null);
        setPlayback({ ...playback, index: next });
      }, actor === 'player' ? (final.status === 'playing' ? 150 : 265)
        : beastImpactKind ? BEAST_MOTION_TIMING[beastImpactKind].tail
          : enemyImpactKind ? ENEMY_MOTION_TIMING[enemyImpactKind].tail : ENEMY_STEP_MS);
    }

    if (playback.actor === 'player') {
      return schedule(() => {
        const previous = events[index]?.after.enemies ?? base.enemies;
        const frame = events[next].after;
        if (reachedBeastDefeat(frame)) { completePlayback(playback); return; }
        const damage = fxForEnemyDamage(previous, frame.enemies, frame.damageKind === 'burn');
        const power = damage.find((spec) => spec.power === 'crit')?.power ??
          damage.find((spec) => spec.power === 'heavy')?.power ?? 'normal';
        const finalFrame = next === events.length - 1;
        const playSpecs = finalFrame ? fxForPlay(base, final) : [];
        pushFx(finalFrame ? [...damage, ...playSpecs] : damage);
        const { banner: action } = playback;
        const spriteSet = LOADOUT_BATTLE_SPRITE[run.loadoutId];
        const activeProtocol = final.player.protocol;
        if (action.kind === 'attack' && frame.damageKind !== 'burn') {
          const attackSeq = selectAttackSeq(spriteSet, activeProtocol);
          if (spriteSet.attackVideo && !attackVideoActiveRef.current) {
            triggerAttackVideo(spriteSet.attackVideo.durationMs);
          } else if (
            attackSeq &&
            (spriteSeqActiveRef.current !== 'attack' || spriteSeqStateRef.current?.seq !== attackSeq)
          ) {
            triggerSpriteSeq('attack', attackSeq);
          }
          pushFx([{ at: 'player-launch', text: '', tone: 'buff', power }], PLAYER_POSE_MS);
        } else if (action.kind === 'defense' && finalFrame) {
          const guardSeq = selectGuardSeq(spriteSet, activeProtocol);
          if (
            guardSeq &&
            (spriteSeqActiveRef.current !== 'guard' || spriteSeqStateRef.current?.seq !== guardSeq)
          ) {
            triggerSpriteSeq('guard', guardSeq);
          }
          if (!playSpecs.some((spec) => spec.at === 'player' && spec.impact === 'guard')) {
            pushFx([{ at: 'player', text: '', tone: 'shield', impact: 'guard' }], PLAYER_POSE_MS);
          }
        } else if (action.kind === 'utility' && spriteSet.utilityFrames) {
          if (
            spriteSeqActiveRef.current !== 'utility' ||
            spriteSeqStateRef.current?.seq !== spriteSet.utilityFrames
          ) {
            triggerSpriteSeq('utility', spriteSet.utilityFrames);
          }
        } else if (
          finalFrame &&
          playSpecs.some((spec) => spec.at === 'player' && spec.impact === 'guard') &&
          spriteSeqActiveRef.current === null
        ) {
          const guardSeq = selectGuardSeq(spriteSet, activeProtocol);
          if (guardSeq) triggerSpriteSeq('guard', guardSeq);
        }
        const hitSound: SoundEffectType =
          frame.damageKind === 'burn'
            ? (action.sound === 'jamAttack'
                ? 'jamAttack'
                : action.sound === 'burnThermal'
                  ? 'burnThermal'
                  : 'burn')
            : (action.sound ?? (action.kind === 'attack' ? 'strike' : action.kind === 'defense' ? 'recover' : 'scan'));
        playSound(hitSound);
        if (finalFrame && action.hasHeal && hitSound !== 'healMedium') {
          playSound('healMedium', 0.14);
        }
        if (finalFrame && action.hasVulnerable && hitSound !== 'armorBreak') {
          playSound('armorBreak', getPostAttackDelaySec(hitSound));
        }
        if (next === 0 && frame.damageKind !== 'burn' && action.hitsWeakness && damage.some((spec) => spec.damaging)) {
          playSound('weakAccent', 0.05);
        }
        const title = frame.damageKind === 'burn' ? 'ウイルスダメージ'
          : events.length > 1 ? `${action.title} · ${next + 1}/${events.length}` : action.title;
        showBanner({ ...action, title, power }, finalFrame && action.command ? 1850 : events.length > 1 ? HIT_STEP_MS : FX_MS);
        setPlayback({ ...playback, index: next });
      }, next === 0 ? (playback.playedCard ? CARD_TRAVEL_MS : 0) : HIT_STEP_MS);
    }

    const event = playback.events[next];
    const impact = (skipPrimarySound = false) => {
      setBeastPending(undefined);
      setEnemyPending(undefined);
      if (reachedBeastDefeat(event.after)) { completePlayback(playback); return; }
      const previousHp = playback.events[index]?.after.playerHp ?? base.player.hp;
      const ev = event.kind === 'attack' ? { ...event, damage: previousHp - event.after.playerHp } : event;
      if (ev.kind === 'attack') {
        if (!skipPrimarySound) playSound(playback.heavyEnemy ? 'bossBeam' : 'enemyBeam');
        if (ev.damage === 0) {
          playSound('recover', 0.08);
          const guardFrames = selectGuardSeq(LOADOUT_BATTLE_SPRITE[run.loadoutId], base.player.protocol);
          if (guardFrames) {
            const barrierStart = Math.min(2, guardFrames.frames.length - 1);
            const alreadyGuarding =
              spriteSeqActiveRef.current === 'guard' && spriteSeqStateRef.current?.seq === guardFrames;
            // 敵の多段攻撃で2発目以降も途切れず防御反応が出るよう、連撃間隔(262-270ms)内に収まる尺と即時リブロック演出を使う
            triggerSpriteSeq('guard', guardFrames, {
              startIndex: barrierStart,
              frameDurationsMs: alreadyGuarding ? [80, 130, 85, 210] : [80, 130, 105, 185],
              stepMotions: alreadyGuarding
                ? ['blend', 'crouch', 'reblock', 'deflect']
                : ['blend', 'crouch', 'block', 'deflect'],
              emitShock: true,
            });
          }
        } else if (spriteSeqActiveRef.current !== null) {
          stopSpriteSeq();
        }
      }
      else if (ev.kind === 'hazard') playSound('enemyHit');
      else if (ev.kind === 'burn' || ev.kind === 'erosion') playSound('burn');
      else if (ev.kind === 'retaliate') playSound('retaliate');
      else if (ev.kind === 'detect' || ev.kind === 'noise') {
        if (!skipPrimarySound) playSound('debuff');
      }
      else if (ev.kind === 'block') playSound('recover');
      else playSound('scan');
      pushFx(fxForEvent(ev));
      showBanner(bannerForEnemyEvent(ev, base), ev.kind === 'attack' && ev.hits > 1 ? HIT_STEP_MS : ENEMY_STEP_MS);
      setPlayback({ ...playback, index: next });
    };
    if (beastKind && event.enemyUid === beastAttacker?.uid &&
      ['attack', 'beast-roar', 'detect', 'noise'].includes(event.kind) && !reduced) {
      const timing = BEAST_MOTION_TIMING[beastKind];
      const hit = event.kind === 'attack' ? event.hit : 1;
      const frame: BeastMotionFrame = { id: next, kind: beastKind, crimson: beastAttacker.phase >= 3,
        stage: 'windup', hit, last: event.kind !== 'attack' || hit === event.hits };
      const release = hit > 1 ? 54 : timing.release;
      const betweenHits = hit > 1 ? 110 : 0;
      const windupTimer = window.setTimeout(() => setBeastPending(frame), betweenHits);
      const releaseTimer = window.setTimeout(() => setBeastPending({ ...frame, stage: 'release' }), betweenHits + release);
      const impactTimer = window.setTimeout(impact, betweenHits + (hit > 1 ? release + 98 : timing.impact));
      return () => {
        window.clearTimeout(windupTimer);
        window.clearTimeout(releaseTimer);
        window.clearTimeout(impactTimer);
      };
    }
    const eventEnemy = base.enemies.find((enemy) => enemy.uid === event.enemyUid) ??
      events
        .slice(0, next)
        .flatMap((ev) => ev.after.enemies.map((snap) => snap.summoned))
        .find((summoned) => summoned && summoned.uid === event.enemyUid);
    const enemyMotionSpec = eventEnemy && !eventEnemy.beast
      ? classifyEnemyMotion(eventEnemy, event, { loadoutId: run.loadoutId })
      : undefined;
    if (enemyMotionSpec && !reduced) {
      const hit = event.kind === 'attack' ? event.hit : 1;
      const hits = event.kind === 'attack' ? event.hits : 1;
      const timing = ENEMY_MOTION_TIMING[enemyMotionSpec.kind];
      const releaseDelay = hits > 1 ? timing.multiRelease : timing.release;
      const impactDelay = hits > 1 ? releaseDelay + timing.multiFlight : timing.impact;
      const leadDelay = next === 0 ? Math.max(0, TURN_CUE_MS - impactDelay) : hits > 1 ? 50 : 110;
      const frame: EnemyMotionFrame = {
        id: next,
        enemyUid: event.enemyUid,
        kind: enemyMotionSpec.kind,
        variant: enemyMotionSpec.variant,
        stage: 'windup',
        hit,
        hits,
        last: hit === hits,
        heavy: Boolean(playback.heavyEnemy || enemyMotionSpec.heavy),
        blocked: false,
        palette: enemyMotionSpec.palette,
      };
      const windupTimer = window.setTimeout(() => setEnemyPending(frame), leadDelay);
      const releaseTimer = window.setTimeout(() => {
        setEnemyPending({ ...frame, stage: 'release' });
        if (event.kind === 'attack') {
          playSound(playback.heavyEnemy || enemyMotionSpec.heavy ? 'bossBeam' : 'enemyBeam');
        } else if (event.kind === 'detect' || event.kind === 'noise') {
          playSound('debuff');
        }
      }, leadDelay + releaseDelay);
      const impactTimer = window.setTimeout(() => impact(true), leadDelay + impactDelay);
      return () => {
        window.clearTimeout(windupTimer);
        window.clearTimeout(releaseTimer);
        window.clearTimeout(impactTimer);
      };
    }
    return schedule(impact, next === 0 ? TURN_CUE_MS : event.kind === 'attack' && event.hit > 1 ? HIT_STEP_MS : ENEMY_STEP_MS);
  }, [playback, settling, animateDiscard, completePlayback, pushFx, run, showBanner, beastAttacker, beastKind, beastImpactKind, enemyImpactKind, triggerAttackVideo, triggerSpriteSeq, stopSpriteSeq]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const standaloneEnding = phase === 'beast_defeat' || phase === 'beast_defeat_preview' || phase === 'beast_ending_preview' ||
        (phase === 'ending' && run.forbiddenRoot?.outcome === 'won');
      if (e.key === 'Escape' && !awakening && !standaloneEnding && !document.querySelector('dialog[open]')) {
        if (selectedUid) {
          playSound('uiCancel');
          setSelectedUid(null);
          setNotice(null);
        } else if (showHowToPlay) {
          closeHowToPlay();
        } else if (showDeckModal) {
          playSound('uiCancel');
          setDeckView(null);
        } else if (showMap) {
          playSound('uiCancel');
          setShowMap(false);
        } else if (showMenu) {
          playSound('uiCancel');
          setShowMenu(false);
        } else if (!document.querySelector('[role="dialog"][aria-modal="true"]')) {
          // 進化の選択・カード獲得演出などの画面が開いているときは、メニューを上に重ねない
          playSound('modalOpen');
          setShowMenu(true);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [awakening, selectedUid, showHowToPlay, showDeckModal, showMap, showMenu, closeHowToPlay, phase, run.forbiddenRoot?.outcome]);

  const startRun = (
    loadoutId: LoadoutId = run.loadoutId,
    securityLevel: number = run.securityLevel,
    fastGrowth = run.fastGrowth,
    quizDifficulty: QuizDifficultyMode = run.quizDifficulty ?? 'progressive',
  ) => {
    resultRecorded.current = false;
    startBonusClaimed.current = false;
    actionLocked.current = false;
    clearMotion();
    stopAttackVideo();
    stopSpriteSeq();
    cardPositions.current.clear();
    setRunNumber((number) => number + 1);
    playSound('breach');
    const fresh = createRunWithProfileCoins(fastGrowth, loadoutId, securityLevel, quizDifficulty);
    updateProfileForRun(fresh, (p) => recordDiscovery(p, fresh.deck.map((c) => c.defId), []));
    setRun(fresh);
    setTurn1CoachActive(false);
    setCoachAckStep(0);
    setDismissedFreeCoachKey(null);
    beastCrimsonSpokenRef.current = false;
    setActiveStoryId(
      shouldAutoPlayOpening({ isTutorial: false, isForbiddenPreview: forbiddenPreview }) ? 'opening' : null,
    );
    // 起動ノードで出発前の強化を選んでから、マップで最初のマスを選ぶ
    setPhase('start_bonus');
    setShowMap(false);
    setDeckView(null);
    setPostBattle(null);
    setEventView(null);
    setMysteryView(null);
    setRestSummary(null);
    setSelectedUid(null);
    setNotice(null);
    setPlayback(null);
    setFx([]);
    setBanner(null);
  };

  const startTutorialTrialRun = () => {
    resultRecorded.current = false;
    actionLocked.current = false;
    clearMotion();
    stopAttackVideo();
    stopSpriteSeq();
    cardPositions.current.clear();
    clearSeenTutorialSlides();
    playSound('breach');
    const fresh = createTutorialTrialRun();
    setRunNumber((n) => n + 1);
    setRun(fresh);
    setBattle(createBattleForCurrentNode(fresh, TUTORIAL_BATTLE_SEED));
    setTurn1CoachActive(true);
    setCoachAckStep(0);
    setDismissedFreeCoachKey(null);
    beastCrimsonSpokenRef.current = false;
    setActiveStoryId(null);
    setPhase('battle');
    setShowMap(false);
    setDeckView(null);
    setShowMenu(false);
    setPostBattle(null);
    setEventView(null);
    setMysteryView(null);
    setRestSummary(null);
    setSelectedUid(null);
    setNotice(null);
    setPlayback(null);
    setFx([]);
    setBanner(null);
  };

  const handleSkipTutorial = () => {
    markTutorialCompleted();
    saveRunCheckpoint(null);
    setShowMenu(false);
    setTurn1CoachActive(false);
    openSetupScreen();
  };

  const openSetupScreen = () => {
    if (tutorialOnly) { onBackToTitle(); return; }
    actionLocked.current = false;
    clearMotion();
    stopAttackVideo();
    stopSpriteSeq();
    playSound('click');
    setTurn1CoachActive(false);
    setCoachAckStep(0);
    setDismissedFreeCoachKey(null);
    beastCrimsonSpokenRef.current = false;
    setActiveStoryId(null);
    setDeckView(null);
    if (run.tutorial) setRun(createInitialRun());
    setPhase('setup');
    setPostBattle(null);
    setEventView(null);
    setMysteryView(null);
    setRestSummary(null);
    setSelectedUid(null);
    setNotice(null);
    setPlayback(null);
    setFx([]);
    setBanner(null);
  };

  // 開発用:敗北演出の確認。試用ランと仮の戦闘を使い、セーブ・戦績・作戦記録には触れない
  const startGameOverPreview = (beast: boolean) => {
    if (!forbiddenPreview) return;
    const loadoutId = run.loadoutId;
    const securityLevel = run.securityLevel;
    const next = beast ? createForbiddenPreview(loadoutId, securityLevel, 'final') : (() => {
      const fresh = { ...createRun({ loadoutId, securityLevel }), tutorial: true };
      return { run: fresh, battle: createBattle({ deck: fresh.deck, playerHp: fresh.maxHp, playerMaxHp: fresh.maxHp, enemyIds: ['scanner_bot'], seed: 1 }) };
    })();
    actionLocked.current = false;
    clearMotion();
    stopAttackVideo();
    stopSpriteSeq();
    setPlayback(null);
    setFx([]);
    setBanner(null);
    setSelectedUid(null);
    setTurn1CoachActive(false);
    setActiveStoryId(null);
    setRun(next.run);
    setBattle({ ...next.battle, status: 'lost', player: { ...next.battle.player, hp: 0, block: 0 } });
    setGameOverPreview((previous) => ({ beast, take: previous.take + 1, instant: false, skip: 0 }));
    setGameOverStage('failure');
    setPhase('gameover_preview');
  };
  const replayGameOverPreview = (instant: boolean) => {
    setGameOverPreview((previous) => ({ ...previous, take: previous.take + 1, instant, skip: 0 }));
    setGameOverStage(instant ? 'ready' : 'failure');
  };

  const startForbiddenPreview = (loadoutId: LoadoutId, securityLevel: number, start: ForbiddenPreviewStart, previewAwakening = false) => {
    if (!forbiddenPreview) return;
    const next = createForbiddenPreview(loadoutId, securityLevel, start);
    resultRecorded.current = false;
    actionLocked.current = false;
    clearMotion();
    stopAttackVideo();
    stopSpriteSeq();
    cardPositions.current.clear();
    setRunNumber((number) => number + 1);
    setRun(next.run);
    setBattle(next.battle);
    setTurn1CoachActive(false);
    beastCrimsonSpokenRef.current = previewAwakening;
    setAwakening(previewAwakening ? 'charge' : null);
    setActiveStoryId(null);
    setEndedAt(undefined);
    setPhase('battle');
    if (!previewAwakening) playSound('breach');
  };

  const startElitePreview = () => {
    const { security, encounterReady } = elitePreview;
    const formation = previewFormations.find(item => item.enemyIds.join('+') === elitePreview.formation);
    if (!previewRun || !previewAct || !formation) return;
    const { enemyIds, kind } = formation;
    const [enemy] = enemyIds;
    const deck = previewDeck;
    setElitePreviewOutcome(undefined);
    setSelectedUid(null);
    setNotice(null);
    setPlayback(null);
    setFx([]);
    setBanner(null);
    const hp = Math.max(1, Math.min(previewRun.maxHp, Math.floor(Number(elitePreview.hp) || previewRun.maxHp)));
    const fresh = { ...previewRun, hp, relics: previewRelics ?? previewDefaultRelics, deck, nextUid: deck.length + 1 };
    if (previewAct === 4) {
      // BEAST 戦は本番と同じく禁断ルートへ入った状態から作る。試用ランなので図鑑・実績・戦績には残らない
      const root = enterForbiddenRoot({ ...fresh, act: FINAL_ACT, status: 'won', startBonusChoices: [] });
      const beastRun = { ...root, hp, maxHp: fresh.maxHp, relics: fresh.relics, tutorial: true as const };
      clearMotion();
      stopAttackVideo();
      stopSpriteSeq();
      actionLocked.current = false;
      setRunNumber((number) => number + 1);
      setRun(beastRun);
      setBattle(createBattleForCurrentNode(beastRun, 601));
      setPhase('battle');
      return;
    }
    const map = previewAct !== 1 ? generateRunMap(fresh.mapSeed, previewAct) : fresh.map;
    const node = map.nodes[fresh.currentNodeId];
    const run = { ...fresh, act: previewAct, tutorial: true as const, deck, currentBattleElite: kind === 'elite', map: {
      ...map, nodes: { ...map.nodes, [node.id]: { ...node, kind, enemyIds } },
    } };
    clearMotion();
    stopAttackVideo();
    stopSpriteSeq();
    actionLocked.current = false;
    setRunNumber((number) => number + 1);
    setRun(run);
    let preview = createBattle({ deck, playerHp: run.hp, playerMaxHp: run.maxHp, enemyIds,
      seed: 601, relics: run.relics, tools: run.tools, securityLevel: security, act: previewAct ?? 1 });
    if (kind === 'elite' && previewAct === 2 && encounterReady) {
      const steps: Record<string, number> = { reflector: 2, parasite: 4, chronos: 2, replicator: 4, guardian_proxy: 3, mirror_daemon: 0 };
      // 実際の敵行動を経由して、機構が有効なターンを作る。
      for (let step = 0; step < steps[enemy]; step++) {
        preview.player.block = 100;
        preview = endTurn(preview);
      }
      preview.player.hp = run.hp;
      preview.lastEnemyActions = [];
    }
    if (kind === 'elite' && previewAct === 3 && encounterReady) {
      const target = preview.enemies[0];
      const elite = target.act3Elite!;
      const fixture = new URLSearchParams(window.location.search).get('state');
      if (enemy === 'adapt') elite.resistance = { source: 'direct', until: preview.turn + 1, remaining: ADAPT_CAP };
      if (enemy === 'judgement') { elite.step = 4; elite.energy = 100; }
      if (enemy === 'null_overseer') {
        const fields: Domain[] = ['compression', 'reversal', 'stasis', 'liberation'];
        const chosen = fields.find((field) => field === fixture) ?? 'compression';
        const steps = { compression: 1, reversal: 3, stasis: 5, liberation: 6 };
        for (let i = 0; i < steps[chosen]; i++) {
          preview.player.block = 100;
          preview = endTurn(preview);
        }
      }
      if (enemy === 'phoenix') {
        if (fixture === 'revived') {
          elite.revived = true;
          target.hp = Math.round(target.maxHp * PHOENIX_REVIVE_RATIO);
          target.attackBonus += 2;
        } else target.hp = 1;
      }
      if (enemy === 'archive_guardian') {
        target.hp = Math.floor(target.maxHp * .45);
        target.phase = 2;
        elite.step = 0;
      }
      if (enemy === 'pandemic') {
        target.hp = Math.floor(target.maxHp * .55);
        preview.player.block = 100;
        preview = endTurn(preview);
        const infection = preview.enemies[0].act3Elite!;
        infection.step = 3;
        infection.generated = 6;
        infection.infection = 6;
      }
      preview.player.hp = run.hp;
      preview.lastEnemyActions = [];
    }
    setBattle(preview);
    setPhase('battle');
  };

  const finishBeastDefeat = useCallback(() => setPhase('ending'), [setPhase]);
  const finishAct4Ending = useCallback(() => setPhase('run_result'), [setPhase]);
  const exitBeastDefeatPreview = useCallback(() => setPhase('setup'), [setPhase]);
  const canSaveActiveRun = !forbiddenPreview && !tutorialOnly && !run.tutorial && shouldKeepRunCheckpoint(phase, run);

  const handleSaveNow = () => {
    if (pendingCheckpointTimerRef.current !== null) {
      window.clearTimeout(pendingCheckpointTimerRef.current);
      pendingCheckpointTimerRef.current = null;
    }
    pendingCheckpointRef.current = undefined;
    if (canSaveActiveRun) {
      saveRunCheckpoint({
        run,
        battle: battleToSave,
        view: {
          phase,
          postBattle,
          evolveOrigin,
          eventView,
          mysteryView,
          restSummary,
          endingPresentation,
          resultRecorded: resultRecorded.current,
        },
      });
    }
    const now = new Date();
    const stamp = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    setLastSavedAt(stamp);
    return stamp;
  };

  const handleSaveAndExit = () => {
    if (canSaveActiveRun) {
      handleSaveNow();
    }
    setShowMenu(false);
    onBackToMissions();
  };

  const handleAbandonRun = () => {
    if (!canSaveActiveRun || run.status !== 'playing') return;
    const abandoned: RunState = { ...abandonRun(run), resultReason: 'retired' };
    setRun(run.act === FORBIDDEN_ROOT_ACT ? { ...finishForbiddenRoot(run, { ...battleToSave, status: 'lost' }), resultReason: 'retired' }
      : phase === 'battle' ? { ...abandoned, hp: battleToSave.player.hp,
        report: recordReportBattle(run, battleToSave) } : abandoned);
    setPlayback(null);
    actionLocked.current = false;
    stopAttackVideo();
    stopSpriteSeq();
    setLastSavedAt(null);
    setShowMenu(false);
    setPhase('run_result');
  };

  const toggleAudio = () => {
    const next = !audioOn;
    setAudioOn(next);
    setSoundEnabled(next);
    setBgmEnabled(next);
    if (next) playSound('scan');
  };

  const enterNode = (nextRun: RunState) => {
    actionLocked.current = false;
    beastCrimsonSpokenRef.current = false;
    clearMotion();
    stopAttackVideo();
    stopSpriteSeq();
    cardPositions.current.clear();
    const node = getCurrentNode(nextRun);
    setSelectedUid(null);
    setNotice(null);
    setPlayback(null);
    setFx([]);
    setBanner(null);
    if (!node) {
      setPhase('run_result');
      return;
    }
    if (node.kind === 'event') {
      setEventView(buildEventStep(nextRun, node.eventId ?? 'vuln_check', 1));
      setPhase('event');
      return;
    }
    if (node.kind === 'mystery') {
      setMysteryView({ eventId: pickMysteryEvent(nextRun, randomSeed()), summary: null });
      setPhase('mystery');
      return;
    }
    if (node.kind === 'rest') {
      setRestSummary(null);
      setPhase('rest');
      return;
    }
    if (node.kind === 'cache') {
      setPhase('cache');
      return;
    }
    if (node.kind === 'shop') {
      setPhase('shop');
      return;
    }
    if (node.kind === 'start') {
      setPhase('map');
      return;
    }
    setBattle(createBattleForCurrentNode(nextRun, randomSeed()));
    playSound(node.kind === 'boss' ? 'bossIntro' : 'battleStart', node.kind === 'boss' ? 0.12 : 0.10);
    setPhase('battle');
  };

  const runSceneTransition = (
    spec: {
      variant: RunNodeKind | 'return';
      act: number;
      floor: number;
      floorCount: number;
      kicker: string;
      title: string;
      sub?: string;
      icon: GameIconName;
      closeMs: number;
      holdMs: number;
      openMs: number;
    },
    onCommit: () => void,
  ) => {
    const reduceMotion = isLiteModeEnabled() || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const closeMs = reduceMotion ? 90 : spec.closeMs;
    const holdMs = reduceMotion ? 160 : spec.holdMs;
    const openMs = reduceMotion ? 120 : spec.openMs;

    clearNodeTransitionTimers();
    setNodeTransition({
      variant: spec.variant,
      act: spec.act,
      floor: spec.floor,
      floorCount: spec.floorCount,
      kicker: spec.kicker,
      title: spec.title,
      sub: spec.sub,
      icon: spec.icon,
      phase: 'closing',
    });

    let committed = false;
    const commitOnce = () => {
      if (committed) return;
      committed = true;
      onCommit();
    };

    const startOpening = () => {
      commitOnce();
      for (const id of nodeTransitionTimersRef.current) window.clearTimeout(id);
      nodeTransitionOpenRef.current = null;
      setNodeTransition((prev) => (prev ? { ...prev, phase: 'opening' } : null));
      const tEnd = window.setTimeout(() => {
        setNodeTransition(null);
        nodeTransitionTimersRef.current = [];
      }, openMs);
      nodeTransitionTimersRef.current = [tEnd];
    };

    const tHold = window.setTimeout(() => {
      // まずシャッターが完全に閉じきって静止したフレームを確定してから、裏でマップ⇔戦闘の重いDOM切替を実行する
      setNodeTransition((prev) => (prev ? { ...prev, phase: 'hold' } : null));
      nodeTransitionOpenRef.current = startOpening;
      const tCommit = window.setTimeout(commitOnce, 36);
      const tOpen = window.setTimeout(startOpening, holdMs);
      nodeTransitionTimersRef.current = [tCommit, tOpen];
    }, closeMs);
    nodeTransitionTimersRef.current = [tHold];
  };

  /** マスを終えたら切り替え演出をはさんでマップに戻り、次のマスを選んでもらう */
  const goToMap = (nextRun: RunState) => {
    if (nodeTransition) return;
    const nextPhase = awaitingIntermission(nextRun) && nextRun.intermission?.step === 'cleared' ? 'act_clear' : 'map';
    const isActClear = nextPhase === 'act_clear';
    playSound('scan');
    runSceneTransition(
      {
        variant: 'return',
        act: nextRun.act ?? 1,
        floor: getCurrentFloor(nextRun),
        floorCount: nextRun.map.floorCount,
        kicker: isActClear ? 'ACT CLEARED // NEXT LAYER' : 'SECTOR CLEARED // ROUTE MAP',
        title: isActClear ? '次フェーズへ移行' : 'マップへ帰還',
        sub: isActClear ? 'インターミッションへ進みます' : '次の進行ルートを選択してください',
        icon: 'map',
        closeMs: 260,
        holdMs: 480,
        openMs: 320,
      },
      () => {
        stopAttackVideo();
        stopSpriteSeq();
        setPostBattle(null);
        setEventView(null);
        setMysteryView(null);
        setRestSummary(null);
        setRun(nextRun);
        setSelectedUid(null);
        setDeckView(null);
        setNotice(null);
        setPlayback(null);
        setFx([]);
        setBanner(null);
        setPhase(nextPhase);
      },
    );
  };

  const onChooseMapNode = (nodeId: string) => {
    if (nodeTransition) return;
    const nextRun = moveToNode(run, nodeId);
    const targetNode = getCurrentNode(nextRun);
    if (!targetNode) {
      playSound('click');
      enterNode(nextRun);
      setRun(nextRun);
      return;
    }
    const meta = NODE_TRANSITION_META[targetNode.kind];
    const sub = targetNode.enemyIds?.length
      ? describeEnemyGroup(targetNode.enemyIds)
      : targetNode.kind === 'event'
        ? (targetNode.eventId === 'patch' ? 'パッチ適用（修正プログラム）' : '脆弱性診断（弱点の見つけ方）')
        : undefined;

    playSound(targetNode.kind === 'boss' ? 'alert' : 'scan');
    runSceneTransition(
      {
        variant: targetNode.kind,
        act: nextRun.act ?? 1,
        floor: getCurrentFloor(nextRun),
        floorCount: nextRun.map.floorCount,
        kicker: meta.kicker,
        title: meta.title,
        sub,
        icon: meta.icon,
        closeMs: 280,
        holdMs: 580,
        openMs: 320,
      },
      () => {
        enterNode(nextRun);
        setRun(nextRun);
      },
    );
  };

  const onChooseStartBonus = (bonusId: StartBonusId) => {
    if (phase !== 'start_bonus' || startBonusClaimed.current || !run.startBonusChoices.includes(bonusId)) return;
    startBonusClaimed.current = true;
    const nextRun = applyStartBonus(run, bonusId, randomSeed());
    const addedCards = nextRun.deck.filter((c) => !run.deck.some((d) => d.uid === c.uid));
    if (addedCards.length > 0) {
      updateProfileForRun(run, (p) => recordDiscovery(p, addedCards.map((c) => c.defId), []));
      playSound('extract');
      setOracleCardReveal(addedCards[0]);
    }
    setRun(recordResources(run, nextRun));
    setPhase('map');
  };

  const onResolveMystery = (choiceId: string) => {
    if (!mysteryView || mysteryView.summary) return;
    playSound(choiceId === 'siphon_coolant' || choiceId === 'heal' ? 'healMedium' : 'extract');
    const res = resolveMysteryChoice(run, mysteryView.eventId, choiceId, randomSeed());
    showLevelUps(res.run);
    if (res.discoveredCardId) {
      const cardId = res.discoveredCardId;
      updateProfileForRun(run, (p) => recordDiscovery(p, [cardId], []));
    }
    setRun(recordResources(run, res.run));
    setMysteryView({ ...mysteryView, summary: res.summary });
    if (res.run.pendingEvolutions.length > 0) {
      setEvolveOrigin('mystery');
      setPhase('evolve');
    }
  };

  const onFinishMystery = () => {
    playSound('click');
    goToMap(run);
  };

  const onApplyRest = (action: RestAction) => {
    if (restSummary) return;
    playSound(action.type === 'heal' ? 'healMedium' : 'recover');
    const res = applyRestAction(run, action);
    showLevelUps(res.run);
    setRun(recordResources(run, res.run));
    setRestSummary(res.summary);
    if (res.run.pendingEvolutions.length > 0) {
      setEvolveOrigin('rest');
      setPhase('evolve');
    }
  };

  const onFinishRest = () => {
    playSound('click');
    goToMap(run);
  };

  const tryPlay = (uid: string, targetUid?: string, protocolTarget?: ProtocolMode) => {
    if (busy || actionLocked.current || isDrawing()) return;
    const pendingCard = battle.cards[uid];
    if (!protocolTarget && pendingCard && cardNeedsProtocolChoice(getCardStats(pendingCard), battle)) {
      // 使えないカード(帯域不足・使用済み)なら選ばせずに理由を出す。確認だけなので結果は捨てる
      const probe = playCard(battle, uid, targetUid, { protocolTarget: PROTOCOL_MODES.find((mode) => mode !== battle.player.protocol) });
      if (!probe.accepted) {
        setNotice(probe.reason ?? 'そのカードは使えません。');
        playSound('alert');
        return;
      }
      playSound('modalOpen');
      setProtocolChoice({ uid, targetUid });
      return;
    }
    const result = playCard(battle, uid, targetUid, { protocolTarget });
    if (!result.accepted) {
      setNotice(result.reason ?? 'そのカードは使えません。');
      playSound('alert');
      return;
    }
    playSound('click');
    const card = battle.cards[uid];
    const source = document.querySelector(`[data-growth-card="${CSS.escape(uid)}"]`)?.getBoundingClientRect();
    if (source) cardPositions.current.set(uid, source);
    const def = getCardDefinition(card.defId);
    const stats = getCardStats(card);
    const kind = getCardKind(card);
    const isAoe = stats.effects.some((e) => 'target' in e && e.target === 'all');
    const telemetry = getCardTelemetry(card.defId);
    const targetEnemy = targetUid
      ? battle.enemies.find((e) => e.uid === targetUid && e.hp > 0)
      : livingEnemies(battle)[0];
    const hitsWeakness = kind === 'attack' && (
      isAoe
        ? battle.enemies.some((e) => e.hp > 0 && doesCardHitWeakness(stats, e))
        : Boolean(targetEnemy && doesCardHitWeakness(stats, targetEnemy))
    );
    const banner: Omit<ActionBanner, 'id'> = {
      actor: 'player',
      kind: kind === 'curse' ? 'utility' : kind,
      icon: KIND_ICON[kind],
      title: stats.name,
      detail: stats.text,
      tag: telemetry.tag,
      command: telemetry.command,
      lore: def.lore,
      isAoe,
      sound: soundForCard(kind, stats, run.loadoutId),
      hasHeal: stats.effects.some((e) => e.type === 'heal' || e.type === 'drainDamage'),
      hasVulnerable: hasVulnerableEffect(stats.effects),
      hitsWeakness,
    };
    launchCard(uid, kind === 'attack' ? 'discard' : 'player');
    const spriteSet = LOADOUT_BATTLE_SPRITE[run.loadoutId];
    const activeProtocol = result.state.player.protocol;
    if (kind === 'attack') {
      const attackSeq = selectAttackSeq(spriteSet, activeProtocol);
      if (spriteSet.attackVideo) {
        triggerAttackVideo(spriteSet.attackVideo.durationMs);
      } else if (attackSeq) {
        triggerSpriteSeq('attack', attackSeq);
      }
    } else if (kind === 'defense') {
      const guardSeq = selectGuardSeq(spriteSet, activeProtocol);
      if (guardSeq) {
        triggerSpriteSeq('guard', guardSeq);
      }
    } else if (kind === 'utility' && spriteSet.utilityFrames) {
      triggerSpriteSeq('utility', spriteSet.utilityFrames);
    }
    actionLocked.current = true;
    setSelectedUid(null);
    setNotice(null);
    setPlayback({
      actor: 'player',
      base: { ...battle, hand: battle.hand.filter((id) => id !== uid) },
      events: playerFrames(result.state, result.attackFrames),
      index: -1,
      final: result.state,
      playedCard: true,
      banner,
    });
  };

  const onCardClick = (uid: string, targetEl?: HTMLElement | null) => {
    if (busy || actionLocked.current || isDrawing()) return;
    const card = battle.cards[uid];
    if (!card) return;
    const def = getCardDefinition(card.defId);
    const stats = getCardStats(card);
    const cost = getPlayCost(battle, uid);
    const unplayable = Boolean(def.unplayable);
    const turnLimit = hasReachedCardTurnLimit(battle, card);
    const requiredFw = requiredCardFw(stats);
    const affordable = !unplayable && !turnLimit && cost <= battle.player.energy && requiredFw <= battle.player.block;
    const needsTarget = cardNeedsTarget(stats, battle) && livingEnemies(battle).length > 1;

    // タッチ操作時はホバーが無いため、1タップ目で拡大確認＋用語解説を出し、2タップ目（または敵タップ）で使用する
    if (touchMode) {
      if (!affordable) {
        playSound('click');
        setSelectedUid(null);
        previewCard(card, targetEl ?? null, cost);
        setNotice(
          unplayable
            ? `${stats.name} は使用できません。`
            : turnLimit
              ? `${stats.name} はこのターン使用済みです。`
              : requiredFw > battle.player.block
                ? `FWが足りません(必要 ${requiredFw} / 残り ${battle.player.block})。`
                : `帯域が足りません(必要 ${cost} / 残り ${battle.player.energy})。`,
        );
        return;
      }
      if (selectedUid !== uid) {
        playSound('click');
        setSelectedUid(uid);
        previewCard(card, targetEl ?? null, cost);
        setNotice(
          needsTarget
            ? '攻撃する敵をタップしてください（別の場所をタップで解除）'
            : 'もう一度カードをタップで使用（別の場所をタップで解除）',
        );
        return;
      }
      if (needsTarget) {
        playSound('uiCancel');
        setSelectedUid(null);
        clearPreview();
        setNotice(null);
        return;
      }
      clearPreview();
      tryPlay(uid);
      return;
    }

    if (!affordable) return;
    if (selectedUid === uid) {
      playSound('uiCancel');
      setSelectedUid(null);
      clearPreview();
      return;
    }
    if (needsTarget) {
      if (cost > battle.player.energy) {
        setNotice(`帯域が足りません(必要 ${cost} / 残り ${battle.player.energy})。`);
        playSound('alert');
        return;
      }
      playSound('click');
      setSelectedUid(uid);
      setNotice('攻撃する敵をクリックしてください(Esc でやめる)。');
      return;
    }
    clearPreview();
    tryPlay(uid);
  };

  const onEnemyClick = (enemy: EnemyState) => {
    if (busy || !selectedUid || enemy.hp <= 0) return;
    const selCard = battle.cards[selectedUid];
    if (!selCard) return;
    const selStats = getCardStats(selCard);
    if (!cardNeedsTarget(selStats, battle)) {
      playSound('uiCancel');
      setSelectedUid(null);
      clearPreview();
      setNotice(null);
      return;
    }
    clearPreview();
    tryPlay(selectedUid, enemy.uid);
  };

  const onEndTurn = () => {
    if (busy || actionLocked.current || isDrawing()) return;
    actionLocked.current = true;
    playSound('click');
    if (battle.hand.length > 0) playSound('cardDiscard', 0.06);
    const final = endTurn(battle);
    const base: BattleState = { ...battle, hand: [], discard: [...battle.discard, ...battle.hand] };
    setSelectedUid(null);
    setNotice(null);
    const nodeKind = getCurrentNode(run).kind;
    const heavyEnemy = nodeKind === 'boss' || nodeKind === 'elite' || Boolean(run.currentBattleElite);
    setPlayback({ actor: 'enemy', base, events: final.lastEnemyActions, index: -1, final, heavyEnemy });
  };

  const onSwitchProtocol = (mode: ProtocolMode) => {
    if (busy || actionLocked.current || isDrawing()) return;
    const res = switchProtocol(battle, mode);
    if (!res.accepted) {
      setNotice(res.reason ?? '切り替えられません。');
      playSound('alert');
      return;
    }
    playSound('click');
    setNotice(`${PROTOCOL_LABEL[mode]}モードに切り替えた`);
    setBattle(res.state);
    if (mode === 'recon') {
      const utilityFrames = LOADOUT_BATTLE_SPRITE[run.loadoutId].utilityFrames;
      if (utilityFrames) triggerSpriteSeq('utility', utilityFrames);
    } else if (spriteSeqActiveRef.current === 'utility') {
      stopSpriteSeq();
    }
  };

  const onUseTool = (toolIndex: number) => {
    if (busy || actionLocked.current || isDrawing()) return;
    const res = activateBattleTool(battle, toolIndex);
    if (!res.accepted) {
      setNotice(res.reason ?? 'ツールを使えません。');
      playSound('alert');
      return;
    }
    const usedToolId = battle.tools[toolIndex];
    const toolDef = usedToolId ? TOOL_DEFINITIONS[usedToolId] : null;
    actionLocked.current = true;
    setPlayback({
      actor: 'player',
      base: battle,
      events: playerFrames(res.state),
      index: -1,
      final: res.state,
      playedCard: false,
      banner: {
        actor: 'player',
        kind: 'utility',
        icon: toolDef?.icon ?? 'heal',
        title: toolDef?.name ?? 'ツール',
        detail: toolDef?.description,
        sound: usedToolId === 'jammer_pulse' ? 'jamAttack' : usedToolId === 'hotfix' ? 'healMedium' : 'scan',
      },
    });
    setRun((prev) => ({ ...prev, tools: [...res.state.tools] }));
  };

  const onBuyCoinShop = (action: CoinShopAction) => {
    try {
      const next = spendCoinShop(run, action);
      const added = next.deck.filter((card) => !run.deck.some((previous) => previous.uid === card.uid));
      if (added.length > 0) updateProfileForRun(run, (p) => recordDiscovery(p, added.map((card) => card.defId), []));
      playSound(action.type === 'heal' ? 'healMedium' : 'extract');
      const acquired = added.map((card) => getCardStats(card).name).join('、');
      const result = acquired ? `${acquired}を獲得`
        : action.type === 'heal' ? `HP +${next.hp - run.hp}`
        : action.type === 'tool' ? `${TOOL_DEFINITIONS[action.toolId].name}を獲得`
        : action.type === 'relic' ? `${RELIC_DEFINITIONS[action.relicId].name}を獲得`
        : (next.cursesRemoved ?? 0) > (run.cursesRemoved ?? 0) ? '浄化完了 · 呪いを除去' : 'カードを削除';
      setNotice(`${result} · コイン ${run.reconCoins} → ${next.reconCoins}枚`);
      setRun(recordResources(run, next));
    } catch (e) {
      setNotice(e instanceof Error ? e.message : '交換できませんでした。');
      playSound('alert');
    }
  };

  const onPickBattleXpCard = (cardUid: string) => {
    if (!run.pendingBattleXp) return;
    const res = applyBattleXpReward(run, cardUid);
    playSound('recover');
    showLevelUps(res.run);
    setRun(res.run);
    setPostBattle((prev) => (prev ? { ...prev, xpGains: [...prev.xpGains, ...(res.gain ? [res.gain] : [])] } : prev));
  };

  const proceedAfterPostBattle = () => {
    // 経験値を渡すカードを選ぶまで先へ進めない
    if (run.pendingBattleXp) return;
    playSound('click');
    // ランに勝ったら、ほかの画面を挟まずに結果画面へ
    if (run.status === 'won') {
      setPhase(run.act === FINAL_ACT ? 'ending' : 'run_result');
      return;
    }
    if (run.pendingEvolutions.length > 0) {
      setEvolveOrigin('post_battle');
      setPhase('evolve');
      return;
    }
    if (postBattle && postBattle.rewardChoices.length > 0) {
      setPhase('reward');
      return;
    }
    goToMap(run);
  };

  const onChooseBranch = (cardUid: string, branchId: string) => {
    playSound('extract');
    const updated = chooseEvolution(run, cardUid, branchId);
    updateProfileForRun(run, (p) => recordEvolutionUnlocked(p, branchId));
    setRun(updated);
    if (updated.pendingEvolutions.length > 0) return;
    if (evolveOrigin === 'event') {
      setPhase('event');
      return;
    }
    if (evolveOrigin === 'rest') {
      setPhase('rest');
      return;
    }
    if (evolveOrigin === 'mystery') {
      setPhase('mystery');
      return;
    }
    if (evolveOrigin === 'genesis') {
      setPhase('echo');
      return;
    }
    if (updated.status === 'won') {
      // ラン結果の記録は handleBattleFinished で済んでいるので、ここでは画面だけ進める
      setPhase(updated.act === FINAL_ACT ? 'ending' : 'run_result');
      return;
    }
    if (postBattle && postBattle.rewardChoices.length > 0) {
      setPhase('reward');
      return;
    }
    goToMap(updated);
  };

  const onPickReward = (defId: string | null) => {
    const withReward = pickRewardCard(run, defId);
    playSound('click');
    if (defId) updateProfileForRun(run, (p) => recordDiscovery(p, [defId], []));
    goToMap(recordResources(run, withReward));
  };

  const onRemoveInReward = (cardUid: string) => {
    playSound('recover');
    const compressed = removeCardFromDeck(run, cardUid);
    if (compressed === run) return;
    goToMap(compressed);
  };

  const onUseEventRecon = () => {
    if (!eventView || eventView.reconUsed || eventView.selectedChoiceId || run.reconCoins <= 0) return;
    playSound('scan');
    setRun((prev) => recordResources(prev, spendReconCoin(prev)));
    setEventView({ ...eventView, reconUsed: true });
  };

  const onAnswerQuiz = (choiceId: string) => {
    if (!eventView || eventView.selectedChoiceId) return;
    const filteredOutId = eventView.reconUsed ? getFilteredOutQuizChoiceId(eventView.question) : null;
    if (filteredOutId === choiceId) return;
    const choice = eventView.question.choices.find((c) => c.id === choiceId);
    if (!choice) return;
    const resolved = resolveEventQuiz(run, eventView.eventId, eventView.question.id, choice.isCorrect);
    playSound(choice.isCorrect ? 'extract' : 'quizWrong');
    updateProfileForRun(run, (p) => recordQuizOutcome(p, eventView.question.id, choice.isCorrect, eventView.step));
    // 試用高速成長のランでも、間違えた問題は弱点ノートにだけ載せる(戦績・実績には数えない)
    if (!run.tutorial && isExcludedRun(run) && !choice.isCorrect) updateProfile((p) => recordQuizMistake(p, eventView.question.id));
    setRun(recordQuiz(recordResources(run, resolved.run), eventView.question, choice.isCorrect));
    setEventView({
      ...eventView,
      selectedChoiceId: choiceId,
      isCorrect: choice.isCorrect,
      hpLost: resolved.hpLost,
      finished: !choice.isCorrect,
    });
    if (resolved.run.status === 'lost') {
      window.setTimeout(() => {
        setGameOverStage('failure');
        setPhase('run_result');
      }, 900);
    }
  };

  const onPickEventXpCard = (cardUid: string) => {
    if (!eventView || eventView.stepRewardDone) return;
    const card = run.deck.find((item) => item.uid === cardUid);
    if (!card || getCardDefinition(card.defId).unplayable) return;
    const preview = previewQuizXpReward(run, cardUid);
    const allMaxed = run.deck.every((c) => getCardDefinition(c.defId).unplayable || (c.level === 3 && Boolean(c.branchId)));
    if (preview.isMaxed && !allMaxed) return;
    playSound('recover');
    const res = applyQuizXpReward(run, cardUid);
    showLevelUps(res.run);
    setRun(res.run);
    setEventView({ ...eventView, stepRewardDone: true, xpGain: res.gain });
    if (res.run.pendingEvolutions.length > 0) {
      setEvolveOrigin('event');
      setPhase('evolve');
    }
  };

  const onEventStep2Reward = (action: { type: 'heal' } | { type: 'card'; defId: string } | { type: 'remove'; cardUid: string }) => {
    if (!eventView || eventView.stepRewardDone) return;
    if (action.type === 'remove' && !canRemoveCard(run, action.cardUid)) return;
    if (action.type === 'card' && !eventView.rewardCards.includes(action.defId)) return;
    playSound(action.type === 'heal' ? 'healMedium' : 'recover');
    if (action.type === 'heal') {
      setRun((prev) => recordResources(prev, applyPatchBonus(prev, { type: 'heal', amount: 10 })));
    } else if (action.type === 'card') {
      const next = pickRewardCard(run, action.defId);
      updateProfileForRun(run, (p) => recordDiscovery(p, [action.defId], []));
      setRun(next);
    } else {
      setRun((prev) => removeCardFromDeck(prev, action.cardUid));
    }
    setEventView({ ...eventView, stepRewardDone: true });
  };

  const onEventStep3Reward = (action: { type: 'relic'; relicId: RelicId } | { type: 'rare'; defId: string }) => {
    if (!eventView || eventView.stepRewardDone) return;
    if (action.type === 'rare' && !eventView.rareCards.includes(action.defId)) return;
    playSound('extract');
    if (action.type === 'relic') {
      setRun((prev) => grantRelic(prev, action.relicId));
    } else {
      const next = pickRewardCard(run, action.defId);
      updateProfileForRun(run, (p) => recordDiscovery(p, [action.defId], []));
      setRun(next);
    }
    setEventView({ ...eventView, stepRewardDone: true, finished: true });
  };

  const onChallengeNextQuestion = () => {
    if (!eventView || eventView.step >= MAX_EVENT_STREAK) return;
    playSound('click');
    setEventView(buildEventStep(run, eventView.eventId, eventView.step + 1));
  };

  const onFinishEvent = () => {
    playSound('click');
    goToMap(run);
  };

  const fxAt = (at: string) => fx.filter((f) => f.at === at);
  const playerFx = fxAt('player');
  const playerImpact = playerFx.filter((f) => f.impact && f.impact !== 'guard' && f.impact !== 'heal').at(-1);
  const shield = playerFx.filter((f) => f.impact === 'guard').at(-1);
  const heal = playerFx.filter((f) => f.impact === 'heal').at(-1);
  const playerHit = playerFx.filter((f) => f.tone === 'hit').at(-1);
  const launch = fxAt('player-launch').at(-1);
  // 直前のヒット演出が残っていても、後から完全防御や攻撃が発生した場合は新しい行動を優先する
  const playerHurt = Boolean(
    playerHit &&
    playerHit.id >= (shield?.id ?? -1) &&
    playerHit.id >= (launch?.id ?? -1),
  );
  const playerAttacking = !playerHurt && Boolean(launch && launch.id > (shield?.id ?? -1));
  const playerGuarding = !playerHurt && !playerAttacking && Boolean(shield);
  const playerMotion = playerAttacking ? launch : playerHit ?? shield;
  const { player, modifiers } = shown;
  const protocolProgress = getProtocolProgress(shown);
  const redProgress = getRedProgress(shown);
  const hpRatio = Math.max(0, player.hp / player.maxHp);
  const currentNode = getCurrentNode(run);
  const isBoss = currentNode.kind === 'boss';
  const isElite = Boolean(run.currentBattleElite || currentNode.kind === 'elite');
  const currentFloor = getCurrentFloor(run);
  const bgVariant = isBoss
    ? 'boss'
    : isElite
      ? 'elite'
      : currentFloor <= 4
        ? (currentFloor + currentNode.col) % 2 === 0
          ? 'early-1'
          : 'early-2'
        : currentFloor <= 9
          ? (currentFloor + currentNode.col) % 2 === 0
            ? 'mid-1'
            : 'mid-2'
          : (currentFloor + currentNode.col) % 2 === 0
            ? 'late-1'
            : 'late-2';

  // 試用ランは戦績に残さないため tutorial 扱いだが、開発用プレビューでは敗北画面を確認できるようにする
  const gameOverPreviewing = forbiddenPreview && phase === 'gameover_preview';
  const gameOverScreen = gameOverPreviewing || (!isolatedElitePreview && gameOverReportRun !== runNumber &&
    showsGameOver(phase, forbiddenPreview ? { ...run, tutorial: false } : run));
  const gameOverBeast = gameOverPreviewing ? gameOverPreview.beast : run.act === FORBIDDEN_ROOT_ACT;
  const gameOverIntro = gameOverScreen && isGameOverIntro(gameOverStage);
  const gameOverBackdrop = gameOverIntro && (gameOverPreviewing || battleDefeatRun === runNumber);

  // BEAST の覚醒・撃破演出、第4層への突入、エンディング、敗北演出の間は実績解除通知を止め、終わってから出す
  const holdAchievementToasts = awakening !== null || gameOverIntro || phase === 'forbidden_entry' || phase === 'beast_defeat' ||
    phase === 'beast_defeat_preview' || phase === 'beast_ending_preview' || phase === 'ending';
  useEffect(() => {
    achievementNotifier.setHold('deckbattle-cinematic', holdAchievementToasts);
  }, [holdAchievementToasts]);
  useEffect(() => () => achievementNotifier.setHold('deckbattle-cinematic', false), []);
  // 全実績コンプリートの演出は、戦闘・イベント・演出の途中には出さず、マップ・出撃準備・結果画面のときだけ出す
  const blockAchievementComplete = phase !== 'map' && phase !== 'setup' && phase !== 'run_result';
  useEffect(() => {
    achievementNotifier.setCompletionBlock('deckbattle-scene', blockAchievementComplete);
  }, [blockAchievementComplete]);
  useEffect(() => () => achievementNotifier.setCompletionBlock('deckbattle-scene', false), []);

  const battleBeast = battle.enemies.find(enemy => enemy.beast);
  const shownBeast = shown.enemies.find(enemy => enemy.beast);
  // ACT2 以降の通常戦闘・強敵戦の曲は、この戦闘(マップ・ACT・マス)ごとに決まる
  const battleBgmKey = `${run.mapSeed ?? 0}:${run.act ?? 1}:${run.currentNodeId}`;
  let music: BgmScene = phase === 'map' ? 'map' : 'ambient';
  // 敗北演出(CRITICAL FAILURE〜SYSTEM SHUTDOWN)の間は戦闘BGMを止め、GAME OVER の表示から既存の敗北画面のBGMへ
  if (gameOverIntro) {
    music = 'silent';
  } else if (phase === 'run_result' && run.status === 'lost') {
    music = 'gameover';
  } else if (gameOverPreviewing) {
    music = gameOverPreview.beast ? 'silent' : 'gameover';
  } else if (phase === 'ending' && run.act === FORBIDDEN_ROOT_ACT && run.forbiddenRoot?.outcome === 'won') {
    music = 'ending';
  } else if (phase === 'beast_defeat' || phase === 'beast_defeat_preview' || phase === 'beast_ending_preview' ||
    run.act === FORBIDDEN_ROOT_ACT && (phase === 'ending' || phase === 'run_result')) {
    music = 'silent';
  }
  else if (phase === 'battle' && battleBeast) {
    music = awakening === 'quiet' || shownBeast?.hp === 0 || shown.player.hp === 0 || battle.status !== 'playing'
      ? 'silent' : beastCrimson ? 'phase2' : 'phase1';
  } else if (phase === 'battle' && isElite && !isBoss) {
    music = pickBattleBgm('elite', run.act ?? 1, battleBgmKey);
  } else if (phase === 'battle' && isBoss && run.act >= 1 && run.act <= 3) {
    music = 'actBoss';
  } else if (phase === 'battle') {
    music = pickBattleBgm('normal', run.act ?? 1, battleBgmKey);
  }
  const beastBackground = awakening === 'quiet' ? 'phase1'
    : music === 'phase1' || music === 'phase2' ? music : undefined;
  useEffect(() => {
    if (phase === 'map' || phase === 'battle' || run.act === FORBIDDEN_ROOT_ACT || forbiddenPreview) {
      bgm.preloadBeast(import.meta.env.BASE_URL);
    }
  }, [phase, run.act, forbiddenPreview]);
  useEffect(() => {
    bgm.setScene(music);
  }, [music]);
  useEffect(() => {
    return () => bgm.stop();
  }, []);

  useEffect(() => {
    const intensity =
      phase === 'battle' && (isBoss || hpRatio <= 0.25)
        ? 2
        : phase === 'battle' && (run.currentBattleElite || hpRatio <= 0.5)
          ? 1
          : 0;
    bgm.setIntensity(intensity);
  }, [phase, isBoss, run.currentBattleElite, hpRatio]);

  const bossPhase = shown.enemies.reduce((max, enemy) => Math.max(max, enemy.phase), 1);
  const freeCoachKey = `${runNumber}:${run.currentNodeId}:p${bossPhase}`;
  const rawCoach =
    run.tutorial &&
    turn1CoachActive &&
    phase === 'battle' &&
    shown.status === 'playing' &&
    !busy &&
    // マップ・メニュー・遊び方・山札/捨て札確認を開いている間は、案内を上に重ねない
    !showMap && !showMenu && !showHowToPlay && !showDeckModal
      ? computeTutorialCoach(shown, {
          isTutorialRun: true,
          isBoss,
          floor: getCurrentFloor(run),
          touchMode,
          ackStep: coachAckStep,
        })
      : null;
  const turn1Coach = rawCoach?.mode === 'free' && dismissedFreeCoachKey === freeCoachKey ? null : rawCoach;
  const isGuidedCoach = turn1Coach?.mode === 'guided';
  const coachSpotlights = new Set(turn1Coach?.spotlights ?? []);
  const battleSlideGuide =
    run.tutorial &&
    turn1CoachActive &&
    phase === 'battle' &&
    shown.status === 'playing' &&
    !busy &&
    !bossPhaseCutin &&
    !showMap && !showMenu && !showHowToPlay && !showDeckModal
      ? isBoss
        ? {
            guideKey: `${bossPhase >= 2 ? 'boss_p2' : 'boss_p1'}:${runNumber}:${run.currentNodeId}`,
            deck: getTutorialFacilitySlides(bossPhase >= 2 ? 'boss_p2' : 'boss_p1', {
              bossWeakness: livingEnemies(shown)[0] ? WEAKNESS_LABEL[livingEnemies(shown)[0].weakness] : '貫通',
            }),
          }
        : shown.turn > TUTORIAL_GUIDED_TURNS
          ? {
              guideKey: `battle_free:${runNumber}:${run.currentNodeId}`,
              deck: getTutorialFacilitySlides('battle_free'),
            }
          : null
      : null;

  if (forbiddenPreview && phase === 'beast_motion_preview') {
    return <div className="db-shell"><BeastMotionPreview onClose={exitBeastDefeatPreview} sprites={[
      { idle: beastIdle, attack: beastAttack, guard: beastGuard, hurt: beastHurt },
      { idle: beastCrimsonIdle, attack: beastCrimsonAttack, guard: beastCrimsonGuard, hurt: beastCrimsonHurt },
    ]} /></div>;
  }

  if (phase === 'beast_ending_preview' && forbiddenPreview) return <EndingPreview onClose={exitBeastDefeatPreview} />;
  if (phase === 'ending' && run.act === FORBIDDEN_ROOT_ACT && run.forbiddenRoot?.outcome === 'won') {
    return <Act4Ending mode={endingPresentation} level={run.securityLevel} onFinish={finishAct4Ending} />;
  }

  if (phase === 'beast_defeat' || phase === 'beast_defeat_preview') {
    const preview = phase === 'beast_defeat_preview';
    const beast = battle.enemies.find((enemy) => enemy.beast);
    const sprite = preview || (beast?.phase ?? 1) >= 3 ? beastCrimsonHurt : beastHurt;
    return <div className="db-shell db-shell--forbidden">
      <BeastDefeatSequence sprite={sprite} preview={preview}
        onDone={preview ? exitBeastDefeatPreview : finishBeastDefeat} />
    </div>;
  }

  return (
    <div className={`db-shell${run.act === 4 ? ' db-shell--forbidden' : run.act === 3 ? ' db-shell--zero' : run.act === 2 ? ' db-shell--deep' : ''}${phase === 'map' && run.visitedNodeIds.length === 1 ? ' db-shell--oracle-arrival' : ''}${phase === 'setup' && !forbiddenPreview && !isolatedElitePreview ? ' db-shell--setup' : ''}`}
      data-gameover={gameOverBackdrop ? gameOverStage : undefined}>
      <GameTooltip />
      <header className="db-topbar">
        <div className="db-brand">
          <span className="db-brand__tag">SECTOR 06</span>
          <span>DECK BREACH</span>
          <span className="db-brand__progress" aria-label={`全${run.map.floorCount}段のうち${getCurrentFloor(run)}段目`}>
            ACT {run.act ?? 1} / FLOOR {getCurrentFloor(run)}/{run.map.floorCount}
          </span>
        </div>

        {phase !== 'setup' && phase !== 'map' && phase !== 'start_bonus' && phase !== 'act_clear' && phase !== 'echo' && (
          <button
            type="button"
            className="db-btn db-btn--ghost db-map-btn"
            onClick={() => { playSound('modalOpen'); setShowMap(true); }}
            aria-label="マップを見る"
            {...tip('今いる場所と、この先のルートを確認する。', 'マップを見る', 'info', 'map')}
          >
            <GameIcon name="map" />
          </button>
        )}

        <div className="db-topbar__right">
          {run.securityLevel > 0 && (
            <span className="db-chip db-chip--bad" {...tip('作戦開始時に選んだ難易度。高いほど敵が強くなる。', `セキュリティLv.${run.securityLevel}`, 'bad', 'lock')}>
              <GameIcon name="lock" /> SEC Lv.{run.securityLevel}
            </span>
          )}
          <span className="db-chip db-chip--hp" {...tip('今のHP / 最大HP。0になると作戦失敗。戦闘が終わっても回復しない。', 'HP', 'info', 'hp')}>
            <GameIcon name="hp" /> HP {phase === 'battle' ? shown.player.hp : run.hp}/{phase === 'battle' ? shown.player.maxHp : run.maxHp}
          </span>
          {forbiddenPreview && phase === 'battle' && <button type="button" className="db-btn db-btn--ghost"
            onClick={openSetupScreen} disabled={playback !== null}>{previewAct ? `ACT ${previewAct}設定へ` : 'ACT 04設定へ'}</button>}
          {forbiddenPreview && phase === 'battle' && beastCrimson && (
            <button type="button" className="db-btn db-btn--ghost" disabled={busy}
              onClick={() => startForbiddenPreview(run.loadoutId, run.securityLevel, 'crimson', true)}>覚醒を再生</button>
          )}
          <span
            className="db-chip db-chip--buff db-chip--coin"
            aria-label={`解析コイン ${run.reconCoins}枚`}
            {...tip('闇市での購入・削除やクイズの事前調査に使う。入手：戦闘ドロップ・強敵撃破(+1)・宝箱・弱点ノート復習。', '解析コイン', 'buff', 'coin')}
          >
            <GameIcon name="coin" /> {run.reconCoins}
          </span>
          <button
            type="button"
            className="db-btn db-btn--ghost db-topbar__audio-btn"
            onClick={toggleAudio}
            {...tip(audioOn ? 'サウンド: ON(クリックで消音)' : 'サウンド: OFF(クリックで有効)')}
            aria-label={audioOn ? 'サウンドをオフにする' : 'サウンドをオンにする'}
          >
            <GameIcon name={audioOn ? 'volumeOn' : 'volumeOff'} />
          </button>
          <button type="button" className="db-btn db-btn--ghost db-deck-btn" onClick={() => { playSound('modalOpen'); setDeckView('deck'); }}>
            デッキ ({run.deck.length})
          </button>
          <button
            type="button"
            className="db-btn db-btn--ghost"
            onClick={() => {
              playSound('click');
              setShowMenu(true);
            }}
            {...tip('遊び方・セーブ・中断・リタイア・設定(Escキー)')}
          >
            <GameIcon name="settings" /> メニュー
          </button>
          <FullscreenToggleButton />
        </div>
      </header>

      {(forbiddenPreview || run.tutorial || run.relics.length > 0 || (phase === 'battle' && shown.tools.length > 0) || (!run.tutorial && isExcludedRun(run))) && (
        <div className="db-reload-note">
          {(forbiddenPreview || run.tutorial) && (
            <span>練習中 · 作戦のセーブや戦績には反映されません</span>
          )}
          <span className="db-top-items">
          {run.relics.length > 0 && (
            <span className={`db-relic-bar${isGuidedCoach && coachSpotlights.has('relic') ? ' db-relic-bar--coach-spotlight' : ''}`}>
              {run.relics.map((id) => {
                const r = RELIC_DEFINITIONS[id];
                return (
                  <button key={id} type="button" className="db-relic-detail-link db-relic-detail-link--icon"
                    onClick={() => setSelectedRelic(id)} aria-label={`${r.name}(クリックで詳細)`}
                    {...tip(`${r.description}${phase === 'battle' && battle.relicActivations?.[id] ? `\nこの戦闘で${battle.relicActivations[id]}回発動。` : ''}\nクリックで詳細。`, r.name, 'buff', undefined, { delay: BADGE_TIP_DELAY_MS })}>
                    <span key={battle.relicActivations?.[id] ?? 0}
                      className={phase === 'battle' && battle.relicActivations?.[id] ? 'db-relic-flash' : undefined}>
                      <RelicIcon id={id} size={BADGE_ICON_SIZE} />
                    </span>
                  </button>
                );
              })}
              {isGuidedCoach && coachSpotlights.has('relic') && (
                <span className="db-relic-bar__coach-badge">◀ レリック（毎ターン自動発動中）</span>
              )}
            </span>
          )}
          {/* 常備ツールは戦闘中だけ、レリックの右にアイコンで並べる(キャラの下を空けて、キャラが見切れないようにするため) */}
          {phase === 'battle' && shown.tools.length > 0 && (
            <span className="db-top-tools" role="group" aria-label="常備ツール(帯域0で使える)">
              {shown.tools.map((toolId, idx) => {
                const t = TOOL_DEFINITIONS[toolId];
                const isCoachTool = isGuidedCoach && turn1Coach?.highlightToolIndex === idx;
                const lockedToolByCoach = isGuidedCoach && !isCoachTool;
                return (
                  <Fragment key={`${toolId}-${idx}`}>
                    <button
                      type="button"
                      className={[
                        'db-top-tool',
                        isCoachTool ? 'db-top-tool--coach' : '',
                        lockedToolByCoach ? 'db-top-tool--coach-locked' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      disabled={busy || lockedToolByCoach}
                      onClick={() => onUseTool(idx)}
                      aria-label={`${t.name}(帯域0で使う)`}
                      {...tip(`${t.description}
帯域0で使える使い捨てツール。クリックで使う。`, t.name, 'buff', t.icon, { delay: BADGE_TIP_DELAY_MS })}
                    >
                      <GameIcon name={t.icon} />
                    </button>
                    {isCoachTool && turn1Coach?.toolBadge && (
                      <span className="db-relic-bar__coach-badge">◀ {turn1Coach.toolBadge}</span>
                    )}
                  </Fragment>
                );
              })}
            </span>
          )}
          </span>
          {!run.tutorial && isExcludedRun(run) && (
            <span className="db-record-excluded" {...tip('試用高速成長を使ったため、このランは実績の解除・戦績の集計の対象外です。')}>
              <GameIcon name="lock" /> 実績・戦績 対象外
            </span>
          )}
        </div>
      )}

      {phase === 'setup' && isolatedElitePreview ? (
        <div className="db-elite-preview" style={{ maxHeight: 'calc(var(--app-h) - 116px)', overflowY: 'auto' }}>
          <h2>ACT {previewAct} 戦闘テスト</h2>
          {elitePreviewOutcome && <output>{elitePreviewOutcome}</output>}
          <label>ACT<select value={previewAct} onChange={(e) => {
            const url = new URL(window.location.href);
            url.searchParams.set('dev', `act${e.target.value}-elites`);
            url.searchParams.delete('enemy');
            url.searchParams.delete('state');
            window.location.assign(url);
          }}>
            {[1, 2, 3, 4].map(act => <option key={act} value={act}>{act === 4 ? 'ACT 4(BEAST)' : `ACT ${act}`}</option>)}
          </select></label>
          <label>敵・編成<select value={elitePreview.formation} onChange={(e) => setElitePreview({ ...elitePreview, formation: e.target.value })}>
            {(['battle', 'elite', 'boss'] as const).map(kind => <optgroup key={kind} label={{ battle: '通常敵', elite: '強敵', boss: 'ボス' }[kind]}>
              {previewFormations.filter(f => f.kind === kind).map(({ enemyIds }) =>
                <option key={enemyIds.join('+')} value={enemyIds.join('+')}>{describeEnemyGroup(enemyIds)}</option>)}
            </optgroup>)}
          </select></label>
          <label>チーム<select value={elitePreview.team} onChange={(e) => {
            setPreviewEdits({});
            setPreviewRelics(undefined);
            const team = e.target.value as LoadoutId;
            const build = parseStandardBuildPreset(elitePreview.preset);
            setElitePreview({ ...elitePreview, team, preset: build && STANDARD_BUILDS[build.buildId].team !== team ? 'starter' : elitePreview.preset });
          }}>
            {ALL_LOADOUT_IDS.map((id) => <option key={id} value={id}>{LOADOUT_DEFINITIONS[id].name}</option>)}
          </select></label>
          <label>難易度<select value={elitePreview.security} onChange={(e) => setElitePreview({ ...elitePreview, security: Number(e.target.value) })}>
            {[0, 1, 2, 3, 4, 5].map((level) => <option key={level} value={level}>
              Lv.{level}{previewAct === FORBIDDEN_ROOT_ACT ? ` · BEAST HP ${beastMaxHp(level)}` : ''}
            </option>)}
          </select></label>
          <label>デッキ<select value={elitePreview.preset} onChange={e => {
            setPreviewEdits({});
            // テスト用デッキはレリックも構築ごとに決めてあるので、切り替えたら構築の初期値へ戻す
            if (parseStandardBuildPreset(e.target.value) || previewBuild) setPreviewRelics(undefined);
            setElitePreview({ ...elitePreview, preset: e.target.value });
          }}>
            <option value="starter">初期</option><option value="mid">中盤相当</option><option value="late">終盤相当</option>
            {buildIdsForTeam(elitePreview.team).map((buildId) => (
              <optgroup key={buildId} label={`テスト用 ${STANDARD_BUILDS[buildId].name}`}>
                {STANDARD_BUILD_STAGES.map((stage) => (
                  <option key={stage} value={standardBuildPresetValue(buildId, stage)}>
                    {STANDARD_BUILDS[buildId].name}・{STANDARD_BUILD_STAGE_LABEL[stage]}({STANDARD_BUILDS[buildId].stages[stage].cards.length}枚)
                  </option>
                ))}
              </optgroup>
            ))}
          </select></label>
          <label>進入HP<input type="number" min={1} max={previewRun?.maxHp} placeholder={String(previewRun?.maxHp ?? '')}
            value={elitePreview.hp} onChange={e => setElitePreview({ ...elitePreview, hp: e.target.value })} /></label>
          {previewAct !== 1 && previewFormations.some(f => f.kind === 'elite' && f.enemyIds.join('+') === elitePreview.formation) && <label><input type="checkbox" checked={elitePreview.encounterReady}
            onChange={(e) => setElitePreview({ ...elitePreview, encounterReady: e.target.checked })} />固有行動を確認できるターンから開始</label>}
          <details><summary>レリック設定</summary>
            {(Object.keys(RELIC_DEFINITIONS) as RelicId[]).map(id => {
              const selected = previewRelics ?? previewDefaultRelics;
              return <label key={id}><input type="checkbox" checked={selected.includes(id)} onChange={e =>
                setPreviewRelics(e.target.checked ? [...selected, id] : selected.filter(relic => relic !== id))} />{RELIC_DEFINITIONS[id].name}</label>;
            })}
          </details>
          <details><summary>カード進化・改造設定</summary>
            {previewDeck.map((card, index) => {
              const def = getCardDefinition(card.defId);
              const branches = getEvolutionBranches(card.defId, elitePreview.team);
              const edit = (value: Pick<CardInstance, 'level' | 'branchId' | 'injection'>) =>
                setPreviewEdits(previous => ({ ...previous, [card.uid]: value }));
              return <div key={card.uid}>
                <span>{index + 1}. {def.name}</span>
                <select aria-label={`${index + 1}枚目の進化`} value={card.branchId ?? card.level} onChange={e => {
                  const level = e.target.value === '1' ? 1 : e.target.value === '2' ? 2 : 3;
                  edit({ level, branchId: level === 3 ? e.target.value : undefined, injection: card.injection });
                }}>
                  <option value="1">Lv.1</option><option value="2">Lv.2</option>
                  {branches.map(branch => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
                </select>
                <select aria-label={`${index + 1}枚目の改造`} value={card.injection ?? ''} onChange={e =>
                  edit({ level: card.level, branchId: card.branchId, injection: (e.target.value || undefined) as InjectionId | undefined })}>
                  <option value="">改造なし</option>
                  {(Object.keys(INJECTIONS) as InjectionId[]).filter(id => !injectionIssue({ ...card, injection: undefined }, id))
                    .map(id => <option key={id} value={id}>{INJECTIONS[id][0]}</option>)}
                </select>
              </div>;
            })}
          </details>
          <button className="db-btn" type="button" onClick={startElitePreview}>試戦開始</button>
        </div>
      ) : phase === 'setup' ? (
        <RunSetupScreen
          initialLoadout={run.tutorial ? 'balanced' : run.loadoutId}
          initialSecurityLevel={run.securityLevel}
          initialQuizDifficulty={run.quizDifficulty ?? 'progressive'}
          onDeploy={(loadoutId, securityLevel, quizDifficulty) => {
            if (!forbiddenPreview && readRunCheckpoint()) setDeployment({ loadoutId, securityLevel, quizDifficulty });
            else startRun(loadoutId, securityLevel, run.fastGrowth, quizDifficulty);
          }}
          onStartTutorialTrial={startTutorialTrialRun}
          onForbiddenPreview={forbiddenPreview ? startForbiddenPreview : undefined}
          onEndingPreview={forbiddenPreview ? () => setPhase('beast_ending_preview') : undefined}
          onDefeatPreview={forbiddenPreview ? () => setPhase('beast_defeat_preview') : undefined}
          onMotionPreview={forbiddenPreview ? () => setPhase('beast_motion_preview') : undefined}
          onGameOverPreview={forbiddenPreview ? startGameOverPreview : undefined}
          onBack={onBackToMissions}
        />
      ) : phase === 'map' ? (
        <RunMapView run={run} onChoose={onChooseMapNode} />
      ) : phase === 'start_bonus' ? (
        activeStoryId === 'opening' ? (
          <main className="oracle-scene" aria-hidden="true" />
        ) : (
          <OracleEncounter choices={run.startBonusChoices} onComplete={onChooseStartBonus} />
        )
      ) : phase === 'act_clear' ? (
        <main className="echo-scene db-act-clear">
          <h1>ACT 0{run.act ?? 1} CLEAR</h1>
          <p>{run.act === 2 ? '深層ネットワークを突破した。零域中枢から通信が届いている。'
            : '第一防衛層を突破した。深層ネットワークから通信が届いている。'}</p>
          <StoryInlineLog chapterId={run.act === 2 ? 'act2_log' : 'act1_log'} variant="amber" />
          <button type="button" className="db-btn" onClick={() => {
            playSound('click');
            const seed = randomSeed();
            setRun((previous) => previous.intermission?.step === 'cleared'
              ? (previous.act === 2 ? arriveAtGenesis(previous, seed) : arriveAtEcho(previous, seed)) : previous);
            setPhase('echo');
          }}>通信に応答する</button>
        </main>
      ) : phase === 'echo' ? (
        <EchoEncounter run={run} onSelectCard={(uid) => setRun((previous) => applyGenesisCard(previous, uid))}
          onChoose={(id) => {
          setRun((previous) => previous.intermission?.step === 'echo'
            ? (previous.act === 2 ? chooseGenesisRight(previous, id) : selectEchoRelic(previous, id)) : previous);
          playSound('extract');
        }} onContinue={() => {
          if (run.act === 2 && run.pendingEvolutions.length) {
            setEvolveOrigin('genesis');
            setPhase('evolve');
            return;
          }
          setRun((previous) => awaitingIntermission(previous)
            ? (previous.act === 2 ? enterZeroCore(previous) : enterDeepNetwork(previous)) : previous);
          setPhase('map');
        }} />
      ) : phase === 'forbidden_entry' ? (
        <main className="echo-scene db-act-clear db-forbidden-entry">
          <h1>ACT 04 // THE FORBIDDEN ROOT</h1>
          <p>禁忌領域 · BEAST // THE ABSOLUTE（回線耐久を全回復・最終ボス1体）</p>
          <StoryInlineLog chapterId="act4_entry" variant="crimson" />
          <button type="button" className="db-btn" onClick={() => { playSound('forbiddenConnect'); setPhase('battle'); }}>BEASTに接続する</button>
        </main>
      ) : phase === 'ending' && !gameOverScreen ? (
        <main className="echo-scene echo-scene--genesis db-zero-ending db-act-clear">
          <h1>OPERATION COMPLETE</h1>
          {run.act === FORBIDDEN_ROOT_ACT ? (
            <p>ACT 04 CHALLENGE FAILED（ACT 03 クリア記録は保持されています）</p>
          ) : (
            <>
              <p>作戦完了 ― {bossDisplayName(getRunBoss(run).id)} 撃破</p>
              <StoryInlineLog chapterId="normal_ending" variant="amber" />
            </>
          )}
          {canChallengeForbiddenRoot(run) && <>
            <strong>UNKNOWN SIGNAL DETECTED</strong>
            <p>ROOT AUTHORITY: UNIDENTIFIED · THREAT LEVEL: UNMEASURABLE</p>
            <p>ACT 04への接続が可能です。ACT 03のクリア記録を保持したまま、超高難易度のボス戦に挑戦できます。</p>
            <button type="button" className="db-btn" onClick={() => {
              playSound('forbiddenConnect');
              beastCrimsonSpokenRef.current = false;
              const next = enterForbiddenRoot(run);
              setBattle(createBattleForCurrentNode(next, randomSeed()));
              setRun(next);
              setPostBattle(null);
              setPhase('forbidden_entry');
            }}>ACT 04に挑戦する</button>
          </>}
          <button type="button" className="db-btn" onClick={() => { playSound('click'); setPhase('run_result'); }}>
            {canChallengeForbiddenRoot(run) ? 'ACT 03クリアで終了する' : '作戦報告へ'}
          </button>
        </main>
      ) : phase === 'mystery' && mysteryView ? (
        <MysteryScreen
          run={run}
          mysteryView={mysteryView}
          onChoose={onResolveMystery}
          onContinue={onFinishMystery}
        />
      ) : phase === 'rest' ? (
        <RestScreen
          run={run}
          summary={restSummary}
          onAction={onApplyRest}
          onContinue={onFinishRest}
        />
      ) : phase === 'event' && eventView ? (
        <EventScreen
          run={run}
          eventView={eventView}
          onUseRecon={onUseEventRecon}
          onAnswer={onAnswerQuiz}
          onPickXpCard={onPickEventXpCard}
          onStep2Reward={onEventStep2Reward}
          onStep3Reward={onEventStep3Reward}
          onNextQuestion={onChallengeNextQuestion}
          onContinue={onFinishEvent}
        />
      ) : (showsBattleBackground(phase, evolveOrigin) || gameOverBackdrop) && (
        <div className={`db-main db-motion-field db-main--bg-${bgVariant} ${isBoss ? 'db-main--boss' : ''}`}
          data-beast-background={beastBackground}
          style={beastBackground ? {
            '--beast-background': `url("${import.meta.env.BASE_URL + BEAST_BACKGROUNDS[beastBackground]}")`,
          } as CSSProperties : undefined}
          data-boss={isBoss ? getRunBoss(run).id : undefined}
          data-zero-entry={isBoss && run.act === FINAL_ACT && shown.turn === 1 && !shown.playedThisTurn?.length}>
          <div ref={motionLayer} className="db-motion-layer" aria-hidden="true" />
          <section className={`db-left${isGuidedCoach ? ' db-left--tutorial' : ''}`}>
            {isGuidedCoach && <div className="db-tutorial-dim" aria-hidden="true" />}
            {turn1Coach && (
              <div
                className={`db-coach-card${isGuidedCoach ? '' : ' db-coach-card--free'}${turn1Coach.tone === 'warning' ? ' db-coach-card--warning' : ''}`}
                role="status"
                aria-live="polite"
              >
                <div className="db-coach-card__top">
                  <span className="db-coach-bar__step">
                    {isGuidedCoach
                      ? (turn1Coach.phaseLabel
                        ? `${turn1Coach.phaseLabel} · ${turn1Coach.step} / ${turn1Coach.totalSteps}`
                        : `TUTORIAL ${turn1Coach.step} / ${turn1Coach.totalSteps}`)
                      : turn1Coach.tone === 'warning'
                        ? 'PHASE CHANGE'
                        : 'TUTORIAL GUIDE'}
                  </span>
                  <span className="db-coach-card__topic">{turn1Coach.topic}</span>
                  {isGuidedCoach && (
                    <span className="db-coach-card__dots" aria-hidden="true">
                      {Array.from({ length: turn1Coach.totalSteps }, (_, idx) => idx + 1).map((n) => (
                        <span
                          key={n}
                          className={`db-coach-card__dot${n <= turn1Coach.step ? ' db-coach-card__dot--on' : ''}`}
                        />
                      ))}
                    </span>
                  )}
                  <span className="db-coach-bar__actions">
                    <button
                      type="button"
                      className="db-coach-bar__btn"
                      onClick={() => { playSound('modalOpen'); setShowHowToPlay(true); }}
                    >
                      遊び方を見る
                    </button>
                    {(!isGuidedCoach || !run.tutorial || hasCompletedTutorial()) && (
                      <button
                        type="button"
                        className="db-coach-bar__btn db-coach-bar__btn--skip"
                        onClick={() => {
                          playSound('uiCancel');
                          if (isGuidedCoach) dismissTurn1Coach();
                          else setDismissedFreeCoachKey(freeCoachKey);
                        }}
                      >
                        {isGuidedCoach ? '✕ スキップ' : '✕ 閉じる'}
                      </button>
                    )}
                  </span>
                </div>
                <div className="db-coach-card__title">{turn1Coach.title}</div>
                <div className="db-coach-card__detail">{turn1Coach.detail}</div>
                {turn1Coach.tip && <div className="db-coach-card__tip"><GameIcon name="hint" /> {turn1Coach.tip}</div>}
                {isGuidedCoach && turn1Coach.actionType === 'next' && (
                  <div className="db-coach-card__footer">
                    <span className="db-coach-card__hint">光っている場所を確認したら押そう</span>
                    <button
                      type="button"
                      className="db-coach-card__next-btn"
                      onClick={() => {
                        playSound('click');
                        setCoachAckStep((prev) => prev + 1);
                      }}
                    >
                      次へ ({turn1Coach.step}/{turn1Coach.totalSteps}) →
                    </button>
                  </div>
                )}
              </div>
            )}
            {battleSlideGuide && (
              <TutorialSlideGuide
                guideKey={battleSlideGuide.guideKey}
                deck={battleSlideGuide.deck}
                hideReopenBar
              />
            )}
            <div
              data-beast-crimson={beastCrimson || undefined}
              onClick={(e) => {
                if (!touchMode) return;
                if ((e.target as HTMLElement).closest('button')) return;
                if (selectedUid || hasHovered()) {
                  setSelectedUid(null);
                  clearPreview();
                  setNotice(null);
                }
              }}
              className={[
                'db-arena',
                selectedUid && (!touchMode || (battle.cards[selectedUid] && cardNeedsTarget(getCardStats(battle.cards[selectedUid]), battle)))
                  ? 'db-arena--targeting'
                  : '',
                banner?.power === 'crit'
                  ? 'db-arena--shake-crit'
                  : (banner?.power === 'heavy' || (enemyFrame?.stage === 'impact' && enemyFrame.heavy && !enemyFrame.blocked))
                    ? 'db-arena--shake-heavy'
                    : '',
                activeVictoryCue ? `db-arena--victory-spot db-arena--victory-${activeVictoryCue.tier} db-arena--victory-${run.loadoutId}` : '',
              ]
                .filter(Boolean)
                .join(' ')}
              style={activeVictoryCue ? ({ '--spot-ms': `${activeVictoryCue.duration}ms` } as CSSProperties) : undefined}
            >
              {beastFrame && <BeastAttackEffects key={`${beastFrame.id}-${beastFrame.stage}`} frame={beastFrame} />}
              {enemyFrame && (
                <EnemyAttackEffects
                  key={`enemy-${enemyFrame.id}-${enemyFrame.stage}`}
                  frame={enemyFrame}
                  light={isLiteModeEnabled()}
                />
              )}
              {playback?.actor === 'enemy' && (playback.index < 0 || yourTurnCue) && (
                <div key={yourTurnCue ? `player-${shown.turn}` : `enemy-${shown.turn}`} className={`db-turn-cue${yourTurnCue ? '' : ' db-turn-cue--enemy'}`} role="status">
                  <span className="db-turn-cue__band" aria-hidden="true" />
                  <span className="db-turn-cue__inner">
                    <span className="db-turn-cue__sub">
                      {yourTurnCue ? `TURN ${shown.turn} // ACCESS GRANTED` : 'HOSTILE PHASE // COUNTER-INTRUSION'}
                    </span>
                    <strong className="db-turn-cue__title">
                      {yourTurnCue ? 'YOUR TURN' : 'ENEMY TURN'}
                    </strong>
                  </span>
                </div>
              )}
              {banner && (
                <>
                  {!(banner.actor === 'enemy' && (enemyFrame || beastFrame)) && (
                    <div
                      key={`beam-${banner.id}`}
                      className={[
                        'db-arena-beam',
                        `db-arena-beam--${banner.kind}`,
                        banner.isAoe ? 'db-arena-beam--aoe' : '',
                        banner.power && banner.power !== 'normal' ? `db-arena-beam--power-${banner.power}` : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      aria-hidden="true"
                    />
                  )}
                  {banner.power && banner.power !== 'normal' && (
                    <div
                      key={`shock-${banner.id}`}
                      className={`db-arena-shockwave db-arena-shockwave--${banner.power}`}
                      aria-hidden="true"
                    />
                  )}
                  <div
                    key={`banner-${banner.id}`}
                    className={[
                      'db-action-banner',
                      `db-action-banner--${banner.kind}`,
                      banner.command ? 'db-action-banner--terminal' : '',
                      banner.power && banner.power !== 'normal' ? `db-action-banner--power-${banner.power}` : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    role="status"
                    aria-live="polite"
                  >
                    <div className="db-action-banner__head">
                      <span className="db-action-banner__icon"><GameIcon name={banner.icon} /></span>
                      {banner.tag && <span className="db-action-banner__tag">{banner.tag}</span>}
                      <span className="db-action-banner__title">{banner.title}</span>
                      {banner.detail && <span className="db-action-banner__detail">{banner.detail}</span>}
                    </div>
                    {banner.command && (
                      <div className="db-action-banner__cmd">
                        <span className="db-action-banner__prompt">$</span> {banner.command}
                      </div>
                    )}
                    {banner.lore && (
                      <div className="db-action-banner__lore">{banner.lore}</div>
                    )}
                  </div>
                </>
              )}
              {isBoss && (
                <div key={runNumber} className="db-boss-intro" aria-hidden="true">
                  ボス戦 <strong>{shown.enemies[0]?.name ?? 'ARGUS'}</strong>
                </div>
              )}
              {bossPhaseCutin && (
                <div key={`cutin-${bossPhaseCutin.id}`} className="db-phase2-cutin" role="alert" aria-live="assertive">
                  <div className="db-phase2-cutin__stripe" aria-hidden="true" />
                  <div className="db-phase2-cutin__body">
                    <span className="db-phase2-cutin__tag">WARNING // SYSTEM OVERDRIVE</span>
                    <strong className="db-phase2-cutin__title">{bossPhaseCutin.name} リミッター解除</strong>
                    <span className="db-phase2-cutin__sub">{bossPhaseCutin.sub}</span>
                  </div>
                  <div className="db-phase2-cutin__stripe" aria-hidden="true" />
                </div>
              )}
              {activeVictoryCue && (
                <>
                  <div key={`spot-shade-${activeVictoryCue.id}`} className="db-victory-spot__shade" aria-hidden="true" />
                  <button
                    key={`victory-${activeVictoryCue.id}`}
                    type="button"
                    className={`db-victory-spot db-victory-spot--${activeVictoryCue.tier}`}
                    onClick={skipVictoryCue}
                    aria-label="戦闘勝利（クリックで次へ進む）"
                  >
                    <span className="db-victory-spot__label">
                      <span className="db-victory-spot__tag">
                        {activeVictoryCue.tier === 'boss'
                          ? 'SECTOR BREACHED'
                          : activeVictoryCue.tier === 'elite'
                            ? 'ELITE NEUTRALIZED'
                            : 'OPERATION CLEAR'}
                      </span>
                      <strong className="db-victory-spot__title">
                        {activeVictoryCue.tier === 'boss'
                          ? 'BOSS CLEAR!'
                          : activeVictoryCue.tier === 'elite'
                            ? 'ELITE CLEAR!'
                            : 'CLEAR!'}
                      </strong>
                    </span>
                  </button>
                </>
              )}
              <div className="db-player-side">
                <div
                  className={[
                    'db-fighter',
                    `db-fighter--loadout-${run.loadoutId}`,
                    player.hp === 0 ? 'db-fighter--defeated' : '',
                    player.block > 0 ? 'db-fighter--shielded' : '',
                    modifiers.nextAttackBonus > 0 || modifiers.repeatNextAttack || modifiers.reconCombo === 'ready'
                      ? 'db-fighter--charged'
                      : '',
                    activeVictoryCue ? 'db-fighter--victory' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  data-battle-anchor="player"
                  aria-hidden="true"
                >
                  {activeVictoryCue && (
                    <span className="db-fighter__victory-aura" aria-hidden="true">
                      <span className="db-fighter__spotlight" />
                      <span className="db-fighter__aura-ring" />
                      <span className="db-fighter__aura-ring db-fighter__aura-ring--2" />
                    </span>
                  )}
                  {/* 人型シルエット切り抜き用SVGマスク（赤・青オペレーター用） */}
                  <svg width="0" height="0" className="db-fighter-mask-defs" aria-hidden="true">
                    <defs>
                      <filter id="db-soft-cut">
                        <feGaussianBlur stdDeviation="0.012" />
                      </filter>
                      <mask id="db-mask-red" maskContentUnits="objectBoundingBox">
                        <rect width="1" height="1" fill="black" />
                        <path
                          d="M0.45 0.03 C0.51 0.01 0.60 0.02 0.63 0.09 C0.65 0.14 0.62 0.18 0.63 0.21 L0.70 0.28 L0.74 0.42 L0.81 0.43 L0.82 0.48 L0.76 0.56 L0.93 0.64 L0.85 0.72 L0.87 0.89 L0.94 0.96 L0.76 0.97 L0.73 0.82 L0.58 0.78 L0.34 0.99 L0.15 0.99 L0.10 0.94 L0.15 0.82 L0.21 0.66 L0.01 0.54 L0.05 0.36 L0.28 0.27 L0.36 0.17 L0.42 0.12 Z"
                          fill="white"
                          filter="url(#db-soft-cut)"
                        />
                      </mask>
                      <mask id="db-mask-blue" maskContentUnits="objectBoundingBox">
                        <rect width="1" height="1" fill="black" />
                        <path
                          d="M0.39 0.12 C0.44 0.10 0.53 0.11 0.56 0.17 L0.62 0.15 L0.74 0.13 L0.99 0.26 L0.99 0.88 L0.88 0.94 L0.75 0.86 L0.59 0.84 L0.52 0.77 L0.38 0.78 L0.24 0.88 L0.21 0.96 L0.05 0.96 L0.07 0.80 L0.01 0.62 L0.14 0.44 L0.06 0.35 L0.09 0.25 L0.24 0.26 L0.33 0.20 Z"
                          fill="white"
                          filter="url(#db-soft-cut)"
                        />
                      </mask>
                      <mask id="db-mask-red-attack" maskContentUnits="objectBoundingBox">
                        <rect width="1" height="1" fill="black" />
                        <path
                          d="M0.55 0.14 C0.57 0.06 0.64 0.05 0.68 0.11 C0.69 0.16 0.69 0.21 0.67 0.27 L0.74 0.33 L0.84 0.35 C0.86 0.38 0.85 0.42 0.81 0.41 L0.66 0.37 C0.65 0.43 0.68 0.46 0.73 0.48 C0.76 0.54 0.75 0.63 0.72 0.72 L0.66 0.85 L0.66 0.99 L0.59 0.99 L0.60 0.85 C0.54 0.82 0.46 0.81 0.35 0.84 L0.15 0.87 L0.01 0.84 C0.01 0.74 0.06 0.62 0.20 0.51 L0.23 0.47 L0.34 0.44 L0.41 0.31 C0.31 0.30 0.19 0.33 0.08 0.33 C0.07 0.28 0.14 0.20 0.26 0.15 C0.36 0.12 0.46 0.15 0.55 0.14 Z"
                          fill="white"
                          filter="url(#db-soft-cut)"
                        />
                        <path
                          d="M0.71 0.16 C0.86 0.17 0.98 0.28 0.99 0.46 C1.00 0.65 0.87 0.82 0.56 0.88 C0.33 0.91 0.12 0.89 0.00 0.84 C0.05 0.76 0.16 0.72 0.30 0.71 C0.50 0.70 0.69 0.65 0.81 0.54 C0.90 0.45 0.90 0.31 0.78 0.21 C0.75 0.19 0.72 0.18 0.71 0.16 Z"
                          fill="white"
                          filter="url(#db-soft-cut)"
                        />
                      </mask>
                      <mask id="db-mask-blue-attack" maskContentUnits="objectBoundingBox">
                        <rect width="1" height="1" fill="black" />
                        <path
                          d="M0.03 0.49 C0.10 0.29 0.22 0.11 0.34 0.01 L0.78 0.00 L0.75 0.13 C0.78 0.17 0.79 0.23 0.76 0.27 C0.87 0.28 0.96 0.36 0.99 0.54 L0.99 0.96 L0.90 0.99 L0.15 0.99 L0.14 0.91 L0.01 0.93 C0.00 0.85 0.04 0.77 0.12 0.72 C0.05 0.69 0.04 0.63 0.06 0.57 C0.11 0.47 0.22 0.42 0.36 0.40 L0.40 0.40 C0.41 0.34 0.45 0.27 0.51 0.22 C0.39 0.29 0.22 0.39 0.05 0.50 Z"
                          fill="white"
                          filter="url(#db-soft-cut)"
                        />
                      </mask>
                    </defs>
                  </svg>
                  {(() => {
                    const set = LOADOUT_BATTLE_SPRITE[run.loadoutId];
                    const reduced = reduceBattleMotion();
                    const hasAttackVideo = Boolean(set.attackVideo);
                    const showAttackVideo = hasAttackVideo && !playerHurt && attackVideoActive;
                    const activeSeqDef = !playerHurt && spriteSeq ? spriteSeq.seq : undefined;
                    const showAttackSeq = Boolean(activeSeqDef && spriteSeq?.kind === 'attack');
                    const showGuardSeq = Boolean(activeSeqDef && spriteSeq?.kind === 'guard');
                    const showUtilitySeq = Boolean(activeSeqDef && spriteSeq?.kind === 'utility');
                    const showSpriteSeq = showAttackSeq || showGuardSeq || showUtilitySeq;
                    const seqTheme = showSpriteSeq ? activeSeqDef?.theme : undefined;
                    const seqInOutro = showSpriteSeq && spriteSeq?.phase === 'outro';
                    const seqOutroMotion: SpriteOutroMotion = activeSeqDef?.outroMotion ?? 'settle';
                    const seqStepMotion: SpriteStepMotion = showSpriteSeq ? spriteSeq!.stepMotion : 'blend';
                    const seqCurrRawSrc = showSpriteSeq
                      ? (activeSeqDef!.frames[spriteSeq!.frameIndex] ?? set.idle.src)
                      : null;
                    const seqCurrSrc = seqCurrRawSrc ? resolveSpriteSrc(seqCurrRawSrc) : null;
                    const seqCurrReady = Boolean(
                      seqCurrRawSrc && (isSpriteReady(seqCurrRawSrc) || loadedSeqSrcs.has(seqCurrRawSrc)),
                    );
                    const seqExtraClass = activeSeqDef?.className ?? '';
                    const usesAttackFrames = Boolean((set.attackFrames || set.attackModeFrames) && !reduced);
                    const usesGuardFrames = Boolean((set.guardFrames || set.guardModeFrames) && !reduced);
                    const usesUtilityFrames = Boolean(set.utilityFrames && !reduced);
                    const videoPower: FxPower = launch?.power ?? 'normal';
                    const fallbackAttackSprite =
                      player.protocol === 'attack' && set.attackModeFrames
                        ? {
                            src: set.attackModeFrames.frames[Math.min(2, set.attackModeFrames.frames.length - 1)] ?? set.idle.src,
                            mode: 'alpha' as const,
                            className: set.attackModeFrames.className,
                          }
                        : set.attack;
                    const fallbackGuardSprite =
                      player.protocol === 'defense' && set.guardModeFrames
                        ? {
                            src: set.guardModeFrames.frames[Math.min(2, set.guardModeFrames.frames.length - 1)] ?? set.idle.src,
                            mode: 'alpha' as const,
                            className: set.guardModeFrames.className,
                          }
                        : set.guard;
                    const fallbackSprite =
                      (playerAttacking && !showAttackVideo && !usesAttackFrames && fallbackAttackSprite) ||
                      (playerGuarding && !usesGuardFrames && fallbackGuardSprite) ||
                      (playerHurt && set.hurt) ||
                      set.idle;
                    const fallbackExtraClass = 'className' in fallbackSprite ? (fallbackSprite.className ?? '') : '';
                    const avatarKey = hasAttackVideo
                      ? (playerHurt || playerGuarding ? (playerMotion?.id ?? 'idle') : 'idle')
                      : (usesAttackFrames || usesGuardFrames || usesUtilityFrames)
                        ? (playerHurt ? (playerMotion?.id ?? 'idle') : 'idle')
                        : (playerMotion?.id ?? 'idle');
                    return (
                      <>
                        <span
                          key={avatarKey}
                          className={[
                            'db-fighter__avatar',
                            fallbackSprite.mode === 'lighten'
                              ? 'db-fighter__avatar--cutout-lighten'
                              : 'db-fighter__avatar--cutout-mask',
                            hasAttackVideo ? 'db-fighter__avatar--video-base' : '',
                            showAttackVideo ? 'db-fighter__avatar--video-hidden' : '',
                            showAttackSeq ? 'db-fighter__avatar--seq-glow-attack' : '',
                            showAttackSeq && videoPower !== 'normal' ? `db-fighter__avatar--seq-attack-${videoPower}` : '',
                            showGuardSeq ? 'db-fighter__avatar--seq-glow-guard' : '',
                            showUtilitySeq ? 'db-fighter__avatar--seq-glow-utility' : '',
                            seqTheme ? `db-fighter__avatar--seq-theme-${seqTheme}` : '',
                            playerAttacking && !showAttackVideo && !usesAttackFrames ? 'db-fighter__avatar--launch' : '',
                            playerGuarding && !usesGuardFrames ? 'db-fighter__avatar--guard' : '',
                            playerHurt ? 'db-fighter__avatar--hit' : '',
                            playerHurt ? powerClass(playerHit, 'db-fighter__avatar--hit') : '',
                            playerAttacking && !showAttackVideo && !usesAttackFrames ? powerClass(playerMotion, 'db-fighter__avatar--launch') : '',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                        >
                          <span className={`db-fighter__poses db-fighter__poses--human${showSpriteSeq ? ' db-fighter__poses--seq' : ''}`}>
                            <img
                              src={resolveSpriteSrc(fallbackSprite.src)}
                              alt={LOADOUT_DEFINITIONS[run.loadoutId].name}
                              className={[
                                'db-fighter__human-img',
                                `db-fighter__human-img--${fallbackSprite.mode}`,
                                fallbackExtraClass,
                                showSpriteSeq && !seqInOutro && seqCurrReady ? 'db-fighter__human-img--seq-base-hidden' : '',
                                seqInOutro ? `db-fighter__human-img--seq-base-return db-fighter__human-img--seq-base-return-${seqOutroMotion}` : '',
                              ]
                                .filter(Boolean)
                                .join(' ')}
                              decoding="sync"
                              draggable={false}
                            />
                            {showSpriteSeq && activeSeqDef && seqCurrSrc && spriteSeq && (
                              <span
                                key={`seq-stage-${spriteSeq.stageId}`}
                                className={[
                                  'db-fighter__seq-stage',
                                  showAttackSeq ? 'db-fighter__seq-stage--attack' : '',
                                  showGuardSeq ? 'db-fighter__seq-stage--guard' : '',
                                  showUtilitySeq ? 'db-fighter__seq-stage--utility' : '',
                                ]
                                  .filter(Boolean)
                                  .join(' ')}
                              >
                                {activeSeqDef.frames.map((rawSrc, idx) => {
                                  const isCurr = idx === spriteSeq.frameIndex;
                                  const isPrev = !seqInOutro && spriteSeq.prevFrameIndex === idx && !isCurr;
                                  const slotClass =
                                    isCurr && seqInOutro
                                      ? `db-fighter__seq-slot db-fighter__seq-slot--outro db-fighter__seq-slot--outro-${seqOutroMotion}`
                                      : isCurr
                                        ? `db-fighter__seq-slot db-fighter__seq-slot--in db-fighter__seq-slot--in-${seqStepMotion}`
                                        : isPrev
                                          ? `db-fighter__seq-slot db-fighter__seq-slot--out db-fighter__seq-slot--out-${seqStepMotion}`
                                          : 'db-fighter__seq-slot db-fighter__seq-slot--standby';
                                  const frameKey =
                                    isCurr && seqStepMotion === 'reblock'
                                      ? `frame-${idx}-reblock-${spriteSeq.stepId}`
                                      : `frame-${idx}`;
                                  return (
                                    <span key={frameKey} className={slotClass}>
                                      <img
                                        src={resolveSpriteSrc(rawSrc)}
                                        alt=""
                                        className={`db-fighter__human-img db-fighter__human-img--alpha ${seqExtraClass}`}
                                        decoding="sync"
                                        draggable={false}
                                        onLoad={() => {
                                          if (!loadedSeqSrcs.has(rawSrc)) {
                                            setLoadedSeqSrcs((prev) => {
                                              if (prev.has(rawSrc)) return prev;
                                              const next = new Set(prev);
                                              next.add(rawSrc);
                                              return next;
                                            });
                                          }
                                        }}
                                      />
                                    </span>
                                  );
                                })}
                                {!seqInOutro && seqStepMotion === 'lunge' && (
                                  <span
                                    key={`ghost-${spriteSeq.stepId}`}
                                    className="db-fighter__seq-slot db-fighter__seq-slot--afterimage"
                                  >
                                    <img
                                      src={seqCurrSrc}
                                      alt=""
                                      className={`db-fighter__human-img db-fighter__human-img--alpha ${seqExtraClass}`}
                                      decoding="sync"
                                      draggable={false}
                                    />
                                  </span>
                                )}
                                {spriteSeq.burstId !== null && (
                                  <span key={`shock-${spriteSeq.burstId}`} className="db-fighter__seq-shock" />
                                )}
                              </span>
                            )}
                          </span>
                        </span>
                        {set.attackVideo && (
                          <span
                            className={[
                              'db-fighter__avatar',
                              'db-fighter__avatar--video-layer',
                              showAttackVideo ? 'db-fighter__avatar--video-active' : '',
                              showAttackVideo && videoPower !== 'normal' ? `db-fighter__avatar--video-${videoPower}` : '',
                            ]
                              .filter(Boolean)
                              .join(' ')}
                          >
                            <span className="db-fighter__poses db-fighter__poses--human db-fighter__poses--video">
                              <video
                                ref={attackVideoRef}
                                src={set.attackVideo.src}
                                className={`db-fighter__attack-video ${set.attackVideo.className ?? ''}`}
                                muted
                                playsInline
                                preload="auto"
                                onEnded={stopAttackVideo}
                              />
                            </span>
                          </span>
                        )}
                      </>
                    );
                  })()}
                  {playerImpact && <span key={`impact-${playerImpact.id}`} className={`db-impact db-impact--${playerImpact.impact}${powerClass(playerImpact, "db-impact--power")}`} />}
                  {shield && !(spriteSeq?.kind === 'guard' && !playerHurt) && <span key={`shield-${shield.id}`} className="db-player-shield" />}
                  {heal && <span key={`heal-${heal.id}`} className="db-player-repair" />}
                  {player.decoys && <DecoyShields decoys={player.decoys} />}
                </div>
                <div className="db-player">
                  <div className={`db-player__stats ${fxAt('player').some((f) => f.tone === 'hit') ? 'db-player--hit' : ''}`}>
                    <span className="db-player__label">あなた({LOADOUT_DEFINITIONS[run.loadoutId].name})</span>
                    <BattleHealthBar player hp={player.hp} maxHp={player.maxHp} block={player.block}
                      delayedDamage={delayedDamage.player} delayedHit={activeEnemyAction?.kind === 'erosion'}
                      blockHit={activeEnemyAction?.kind === 'attack' && activeEnemyAction.blocked > 0} />
                    {player.protocol && (
                      <ProtocolSwitch
                        mode={player.protocol}
                        switches={player.protocolSwitches ?? 0}
                        override={player.protocolOverride}
                        disabled={busy}
                        spotlight={isGuidedCoach && coachSpotlights.has('protocol')}
                        highlightMode={isGuidedCoach ? turn1Coach?.highlightProtocolMode : undefined}
                        badge={isGuidedCoach ? turn1Coach?.protocolBadge : undefined}
                        locked={isGuidedCoach}
                        onSwitch={onSwitchProtocol}
                      />
                    )}
                    {player.intrusion !== undefined && <PrivilegePrompt intrusion={player.intrusion} detected={shown.privilegeDetectedTurn === shown.turn} />}
                    {(player.decoys !== undefined || (player.turnDecoyHp ?? 0) > 0) && <DecoyChip decoys={player.decoys ?? []} turnDecoyHp={player.turnDecoyHp} />}
                    {/* バフ・デバフはアイコンだけのバッジで1段に並べる(名前と説明はカーソルを長めに合わせると出る) */}
                    <span className="db-badge-row">
                    {player.hunting && <StatusBadge icon="hunting" tone="buff" label="脅威ハンティング"
                      tipAttrs={tip(`脅威ハンティング中。デコイを殴った敵に痕跡がたまり、${TRACE_IDENTIFIED_AT}以上で特定(受けるダメージ1.5倍)。「ハンティング中:」の効果が働く。`, '脅威ハンティング', 'buff', 'target')} />}
                    {(player.fwRetain ?? 0) > 0 && <StatusBadge icon="fwRetain" tone="shield" label="FW維持" value={`${Math.round(Math.min(1, player.fwRetain ?? 0) * 100)}%`}
                      tipAttrs={tip(`ターンが変わっても、FWの${Math.round(Math.min(1, player.fwRetain ?? 0) * 100)}%が残る(完全防御態勢)。`, 'FW維持', 'buff', 'shield')} />}
                    {wormCount(shown) > 0 && <StatusBadge icon="worm" tone="virus" label="ワーム" value={wormCount(shown)}
                      tipAttrs={tip(`山札・手札・捨て札にあるワームのカード(コピーを含む)の枚数。「ワーム1枚につき」の効果はこの数で決まる。${(player.wormEngine ?? 0) > 0 ? 'ワームエンジン稼働中:コピーが増えるたびに引く。' : ''}`, `ワーム ${wormCount(shown)}`, 'buff', 'sprout')} />}
                    {player.retaliate > 0 && <StatusBadge icon="retaliate" tone="buff" label="反撃" value={player.retaliate}
                      tipAttrs={tip(`次に受ける攻撃1回で、攻撃してきた敵に${player.retaliate}ダメージを返す。FWで全部防いでも発動する。`, `反撃 ${player.retaliate}`, 'buff', 'retaliate')} />}
                    {getDaemonScore(player) > 0 && (
                      <StatusBadge icon="daemon" tone="buff" label="常駐効果" value={getDaemonScore(player)}
                        className={isGuidedCoach && coachSpotlights.has('playerFw') ? 'db-chip--coach-spotlight' : undefined}
                        tipAttrs={tip([
                          player.turnBlockBonus > 0 ? `毎ターンFW+${player.turnBlockBonus}` : '',
                          player.turnAttackBonus > 0 ? `毎ターン攻撃+${player.turnAttackBonus}` : '',
                          player.turnEnergyBonus > 0 ? `毎ターン帯域+${player.turnEnergyBonus}` : '',
                          player.turnDrawBonus > 0 ? `毎ターンドロー+${player.turnDrawBonus}` : '',
                          (player.turnRetaliateBonus ?? 0) > 0 ? `毎ターン反撃+${player.turnRetaliateBonus}` : '',
                          (player.turnBurnAllBonus ?? 0) > 0 ? `毎ターン全体ウイルス+${player.turnBurnAllBonus}` : '',
                        ]
                          .filter(Boolean)
                          .join('\n') + '\nこの戦闘のあいだ、毎ターンの始めに自動で効果が出る。', `常駐効果 ${getDaemonScore(player)}`, 'buff', 'persistent')} />
                    )}
                    {modifiers.reconCombo === 'ready' && (
                      <StatusBadge icon="combo" tone="buff" label="解析コンボ準備中"
                        className={isGuidedCoach && coachSpotlights.has('combo') ? 'db-chip--coach-spotlight' : undefined}
                        tipAttrs={tip('補助カードを使ったので、このターン中に攻撃カードを使うと帯域+1。1ターンに1回。', '解析コンボ準備中', 'buff', 'combo')} />
                    )}
                    {modifiers.nextAttackBonus > 0 && <StatusBadge icon="nextAttack" tone="buff" label="次の攻撃" value={`+${modifiers.nextAttackBonus}`}
                      tipAttrs={tip(`次に使う攻撃カードのダメージ+${modifiers.nextAttackBonus}。連撃は1ヒット目、全体攻撃は1体目にだけ乗る。使うまで次のターンにも残る。`, `次の攻撃+${modifiers.nextAttackBonus}`, 'buff', 'nextAttack', { terms: false })} />}
                    {modifiers.repeatNextAttack && <StatusBadge icon="repeat" tone="buff" label="次の攻撃×2" value="×2"
                      tipAttrs={tip('次に使う攻撃カードの効果が丸ごと2回起きる。「次の攻撃+N」は1回目にだけ乗る。', '次の攻撃×2', 'buff', 'repeat', { terms: false })} />}
                    {modifiers.nextCardDiscount > 0 && <StatusBadge icon="discount" tone="buff" label="次のカードの帯域" value={`−${modifiers.nextCardDiscount}`}
                      tipAttrs={tip(`次に使うカード1枚(種類は問わない)の帯域コスト−${modifiers.nextCardDiscount}。0未満にはならない。`, `次のカード−${modifiers.nextCardDiscount}EN`, 'buff', 'discount')} />}
                    {protocolProgress.installDiscount > 0 && <StatusBadge icon="discount" tone="buff" label="次の常駐カードの帯域" value={`−${protocolProgress.installDiscount}`}
                      tipAttrs={tip(`次に使う常駐カード(戦闘中ずっと効果が続くカード)1枚の帯域コスト−${protocolProgress.installDiscount}。0未満にはならない。このターンの終わりに消える。`, `次の常駐カード−${protocolProgress.installDiscount}EN`, 'buff', 'discount', { terms: false })} />}
                    {protocolProgress.triggers.map((trigger) => (
                      <StatusBadge key={`trigger-${trigger.uid}`} icon="daemon" tone="buff" label={trigger.name}
                        className={trigger.fired ? 'db-badge--trigger-fired' : undefined}
                        value={trigger.fired ? '済' : `${Math.min(trigger.count, trigger.need)}/${trigger.need}`}
                        tipAttrs={tip(`${PROTOCOL_LABEL[trigger.mode]}モードで${KIND_LABEL[trigger.kind]}カードを${trigger.need}枚使うと発動する(1ターン1回)。\nこのターン:${trigger.fired ? '発動済み' : `${Math.min(trigger.count, trigger.need)}/${trigger.need}枚`}。ターンの始めに0へ戻る。`, `${trigger.name}(常駐)`, 'buff', 'persistent', { terms: false })} />
                    ))}
                    {protocolProgress.trinity && <StatusBadge icon="combo" tone="buff" label="3モード達成"
                      className={protocolProgress.trinity.achieved ? 'db-badge--trinity-done' : undefined}
                      value={protocolProgress.trinity.achieved ? '★' : `${protocolProgress.trinity.used.length}/3`}
                      tipAttrs={tip(`このターンに攻撃・防御・解析の各モードでカードを1枚以上使うと「3モード達成」。\n${PROTOCOL_MODES.map((mode) => `${protocolProgress.trinity?.used.includes(mode) ? '✔' : '・'} ${PROTOCOL_LABEL[mode]}モード`).join('\n')}\nモードを切り替えただけでは数えない。ターンの始めに戻る。`, protocolProgress.trinity.achieved ? '3モード達成!' : `3モード ${protocolProgress.trinity.used.length}/3`, 'buff', 'combo', { terms: false })} />}
                    {redProgress.hits !== undefined && <StatusBadge icon="repeat" tone="buff" label="攻撃ヒット数" value={redProgress.hits}
                      tipAttrs={tip(`このターンの攻撃ヒット数:${redProgress.hits}。\n攻撃カードが敵1体に1回当たるごとに1(3連撃は3、敵3体への全体攻撃は3)。FW に防がれても数える。常駐の自動攻撃・ウイルス・反撃は数えない。ターンの始めに0へ戻る。`, `ヒット ${redProgress.hits}`, 'buff', 'repeat', { terms: false })} />}
                    {redProgress.hpPaid !== undefined && <StatusBadge icon="erosion" tone="buff" label="払ったHP" value={redProgress.hpPaid}
                      tipAttrs={tip(`このターンにカードで払ったHP:${redProgress.hpPaid}。\n実際に減った分だけ数える。回復しても減らない。敵の攻撃や状態異常で減った分は数えない。ターンの始めに0へ戻る。`, `払ったHP ${redProgress.hpPaid}`, 'buff', 'heal', { terms: false })} />}
                    {redProgress.counters.map((trigger) => {
                      const done = trigger.fired >= trigger.max;
                      const unit = trigger.counter === 'hits' ? 'ヒット' : 'HP';
                      return (
                        <StatusBadge key={`counter-${trigger.uid}`} icon="daemon" tone="buff" label={trigger.name}
                          className={done ? 'db-badge--trigger-fired' : undefined}
                          value={done ? '済' : `${Math.min(trigger.progress, trigger.per)}/${trigger.per}`}
                          tipAttrs={tip(`${trigger.counter === 'hits' ? '攻撃' : 'カードで払ったHP'}が${trigger.per}${unit}たまるごとに発動する(1ターン${trigger.max}回)。\n次の発動まで:${Math.min(trigger.progress, trigger.per)}/${trigger.per}${unit}\nこのターンの発動:${trigger.fired}/${trigger.max}回。ターンの始めに0へ戻る。`, `${trigger.name}(常駐)`, 'buff', 'persistent', { terms: false })} />
                      );
                    })}
                    {player.blueTriggers?.map((trigger) => (
                      <StatusBadge key={`blue-${trigger.uid}`} icon="daemon" tone="buff" label={trigger.name} className="db-badge--blue-progress"
                        value={trigger.threshold ? `FW ${trigger.progress}/${trigger.threshold} · ${trigger.fired}/2` : `${trigger.fired}/2`}
                        tipAttrs={tip(
                          trigger.trigger === 'fw' ? 'カードで消費したFWと今ターンの発動回数。' :
                            trigger.trigger === 'identify' ? 'このラウンドの敵の初特定による発動回数。' : 'このラウンドの反撃による発動回数。',
                          trigger.name, 'buff', 'persistent',
                        )} />
                    ))}
                    {player.counterStance && <StatusBadge icon="statusGuard" tone="buff" label="迎撃待機" className="db-badge--blue-progress"
                      value={`次EN+${player.counterStance.energy ?? 0}・ドロー${player.counterStance.draw ?? 0}`}
                      tipAttrs={tip('反撃すると次のプレイヤーターンの報酬を予約。敵ターン終了時に失効。', '迎撃待機', 'buff', 'shield')} />}
                    {player.blueNextTurn && <StatusBadge icon="daemon" tone="buff" label="次ターン予約" className="db-badge--blue-progress"
                      value={`FW${player.blueNextTurn.fw ?? 0}・EN+${player.blueNextTurn.energy ?? 0}・ドロー${player.blueNextTurn.draw ?? 0}・反撃${player.blueNextTurn.retaliate ?? 0}`}
                      tipAttrs={tip('次のプレイヤーターンに獲得する報酬。', '次ターン予約', 'buff', 'persistent')} />}
                    {redProgress.chains.map((chain) => {
                      const low = chain.lowStrike;
                      const used = low ? chain.lowFired : chain.killFired;
                      const cap = low ? low.max : DEATH_CHAIN_KILL_CAP;
                      return (
                        <StatusBadge key={`chain-${chain.uid}`} icon="daemon" tone="buff" label={chain.name}
                          className={used >= cap ? 'db-badge--trigger-fired' : undefined}
                          value={used >= cap ? '済' : `${used}/${cap}`}
                          tipAttrs={tip(`${low ? `HP50%以下の敵への追加貫通:このターン ${chain.lowFired}/${low.max}回` : `撃破時の効果:このターン ${chain.killFired}/${DEATH_CHAIN_KILL_CAP}回`}\nHPを50%以下にした敵:${chain.reached.length}体(各敵に戦闘中1回)。${chain.healCap ? `\n撃破時の回復:この戦闘 ${chain.healed ?? 0}/${chain.healCap}HP` : ''}\n撃破・HP半分は攻撃カードのダメージだけで数える。`, `${chain.name}(常駐)`, 'buff', 'persistent', { terms: false })} />
                      );
                    })}
                    {player.energyPenalty > 0 && <StatusBadge icon="detect" tone="bad" label="検知" value={`−${player.energyPenalty}`}
                      tipAttrs={tip(`敵に検知された。次のターンの帯域が${player.energyPenalty}減る。`, `検知 −${player.energyPenalty}`, 'bad', 'detect')} />}
                    {(Object.keys(player.conditions ?? {}) as StatusId[]).map((id) => {
                      const condition = player.conditions?.[id];
                      return condition && <StatusBadge key={`${id}-${condition.amount}-${condition.turns}`} icon={id} tone={id === 'erosion' ? 'virus' : 'bad'}
                        label={STATUSES[id].name} value={id === 'overload' ? `${shown.playedThisTurn?.length ?? 0}/${condition.amount}` : condition.amount}
                        tipAttrs={tip(id === 'erosion' ? `次回 ${delayedDamage.player} HPダメージ(自分のターン終了時)。\n${STATUSES[id].description}` : `${STATUSES[id].description}\n残り${condition.turns}ターン。`, `${STATUSES[id].name} ${condition.amount}・残り${condition.turns}T`, 'bad', STATUSES[id].icon)} />;
                    })}
                    {Boolean(player.statusGuard) && <StatusBadge icon="statusGuard" tone="shield" label="状態異常防止" value={player.statusGuard}
                      tipAttrs={tip(`次に受ける特殊状態異常(侵食・権限封鎖など)を${player.statusGuard}回防ぐ。`, '状態異常防止', 'buff', 'shield')} />}
                    </span>
                    <span className="db-fx db-fx--player">
                      {fxAt('player').map((f) => (
                        <span key={f.id} className={`db-fx__float db-fx__float--${f.tone}${powerClass(f, "db-fx__float--power")}`}>
                          {f.icon && <GameIcon name={f.icon} />}
                          {f.text}
                        </span>
                      ))}
                    </span>
                  </div>
                </div>
              </div>
              {shown.domain && <div className="db-act3-domain" data-domain={shown.domain.kind} role="status">
                {DOMAIN_LABELS[shown.domain.kind]}
              </div>}
              <div className="db-enemies">
                {shown.enemies.filter((enemy) => enemy.defId !== 'replicator_clone' || enemy.hp > 0).map((enemy) => {
                  const dead = enemy.hp <= 0;
                  const move = getEnemyIntent(enemy, shown.enemies, shown);
                  const intent = describeIntent(move, predictConditionalMove(shown, move));
                  if (move.label) {
                    intent.text = move.type === 'block' && !move.amount ? move.label : `${move.label} · ${intent.text}`;
                    intent.title = move.type === 'block' && !move.amount ? move.label : `${move.label} · ${intent.title}`;
                  }
                  const elite = enemy.act2Elite;
                  const act3 = enemy.act3Elite;
                  const played = shown.playedThisTurn?.length ?? 0;
                  const reflectionPreview = elite?.reflection && selectedUid && !busy
                    ? playCard(battle, selectedUid, enemy.uid).state : null;
                  const reflected = reflectionPreview
                    ? (elite?.reflection ?? 0) - (reflectionPreview.enemies.find((ally) => ally.uid === enemy.uid)?.act2Elite?.reflection ?? 0)
                    : 0;
                  const beastMove = enemy.beast ? beastAction(enemy) : undefined;
                  if (beastMove) {
                    const details = [
                      beastMove.amount && `${beastMove.amount} × ${beastMove.hits}`,
                      beastMove.strip && 'FW半減',
                      beastMove.block && `FW+${beastMove.block}`,
                      beastMove.energy && '次ターン帯域減少',
                      beastMove.pollution && `汚染+${beastMove.pollution}`,
                      ...(beastMove.statuses ?? []).map((status) => STATUSES[status].name),
                    ].filter(Boolean).join(' · ');
                    intent.text = `${beastMove.name} ${details}`;
                    intent.title = intent.text;
                  }
                  if (move.type === 'watch' && move.boost) intent.title += `。条件達成で攻撃力+ ${move.boost}`;
                  const enemyFx = fxAt(enemy.uid);
                  const hpImpact = enemyFx.filter((f) => f.damaging).at(-1);
                  const impact = hpImpact ?? enemyFx.filter((f) => f.impact).at(-1);
                  const attacking = enemy.beast ? Boolean(beastPose) : activeEnemyAction?.kind === 'attack' && actingUid === enemy.uid;
                  const latestBeastReaction = enemy.beast
                    ? enemyFx.findLast((effect) => effect.damaging || effect.impact === 'guard')
                    : undefined;
                  const guarding = (activeEnemyAction?.kind === 'block' && actingUid === enemy.uid) ||
                    latestBeastReaction?.impact === 'guard';
                  const beastHurtNow = !guarding && Boolean(latestBeastReaction?.damaging);
                  const crimson = enemy.beast && beastCrimson;
                  const def = ENEMY_DEFINITIONS[enemy.defId];
                  return (
                    <button
                      type="button"
                      key={`${enemy.defId}-${enemy.uid}`}
                      className={[
                        'db-enemy',
                        enemy.act1Elite || elite || act3 ? 'db-enemy--act1-elite' : '',
                        dead ? 'db-enemy--dead' : '',
                        selectedUid && !dead ? 'db-enemy--targetable' : '',
                        actingUid === enemy.uid ? 'db-enemy--acting' : '',
                        def.phase2 || enemy.beast ? 'db-enemy--boss' : '',
                      ].join(' ')}
                      data-elite-model={enemy.act1Elite || elite || act3 ? enemy.defId : undefined}
                      data-elite-action={(enemy.act1Elite || elite) && actingUid === enemy.uid ? activeEnemyAction?.kind : undefined}
                      data-act2-action={actingUid === enemy.uid && activeEnemyAction?.kind === 'elite' ? activeEnemyAction.action : undefined}
                      data-enemy-tier={enemy.beast ? undefined : getEnemyVisualTier(enemy.defId)}
                      data-act2-mode={elite?.offensive ? 'offense' : undefined}
                      data-act3-state={act3?.revived ? 'rebuilt' : act3?.resistance ? 'adapted' : (act3?.energy ?? 0) >= 40 && enemy.defId === 'judgement' ? 'charged' : undefined}
                      data-act3-strike={act3 && activeEnemyAction?.kind === 'attack' && actingUid === enemy.uid ? activeEnemyAction.label : undefined}
                      data-phoenix-rebuilding={enemy.defId === 'phoenix' && enemyFx.some((effect) => effect.text === 'PHOENIX 再構築') || undefined}
                      data-archive-guard={!dead && !act3 && shown.enemies.some((ally) => ally.defId === 'archive_guardian' && ally.act3Elite && ally.phase === 1 && ally.hp > 0) || undefined}
                      data-act2-strike={elite && activeEnemyAction?.kind === 'attack' && actingUid === enemy.uid ? activeEnemyAction.label : undefined}
                      onClick={() => onEnemyClick(enemy)}
                      disabled={dead || !selectedUid || busy}
                      aria-label={`${enemy.name}、HP ${enemy.hp}/${enemy.maxHp}${enemy.block > 0 ? `、FW ${enemy.block}` : ''}${enemy.burn ? `、ウイルスは敵の行動後に ${delayedDamage.enemies.get(enemy.uid) ?? 0} ダメージ` : ''}${dead ? '、撃破済み' : `、次の行動 ${intent.title}、弱点 ${WEAKNESS_LABEL[enemy.weakness]}`}`}
                    >
                      <span
                        className={`db-enemy__intent-slot${turn1Coach?.highlightIntentEnemyUid === enemy.uid ? ' db-enemy__intent-slot--spotlight' : ''}`}
                      >
                        {!dead && (
                          <span
                            className={`db-intent db-intent--${intent.tone}${turn1Coach?.highlightIntentEnemyUid === enemy.uid ? ' db-intent--coach-spotlight' : ''}`}
                            data-elite-intent={enemy.act1Elite || elite || act3 ? enemy.defId : undefined}
                            {...tip(intent.title, `次の行動:${intent.text}`, 'enemy', intent.icon[0])}
                          >
                            <span className="db-intent__body">
                              <span className="db-intent__icon">{intent.icon.map((name) => <GameIcon key={name} name={name} />)}</span>
                              <span className="db-intent__text">{intent.text}</span>
                              {intent.alt && <span className="db-intent__alt">⇄ {intent.alt}</span>}
                            </span>
                          </span>
                        )}
                        {!dead && turn1Coach?.highlightIntentEnemyUid === enemy.uid && turn1Coach.intentBadge && (
                          <span className="db-intent__coach-tag">▲ {turn1Coach.intentBadge}</span>
                        )}
                      </span>
                      <span className="db-enemy__stage" data-battle-anchor={enemy.uid} aria-hidden="true">
                        {activeEnemyAction?.kind === 'elite' && activeEnemyAction.action === 'absorb' && actingUid === enemy.uid &&
                          <span className="db-act2-energy-path" />}
                        {(() => {
                          const activeMotion = !enemy.beast && enemyFrame?.enemyUid === enemy.uid ? enemyFrame : undefined;
                          const modelKey = enemy.beast
                            ? 'beast'
                            : activeMotion
                              ? `motion-${activeMotion.id}`
                              : attacking
                                ? `attack-${playback?.index}`
                                : impact?.id ?? 'idle';
                          return (
                        <span
                          key={modelKey}
                          data-beast-windup={enemy.beast && beastFrame?.stage === 'windup' || undefined}
                          data-beast-release={enemy.beast && beastPose || undefined}
                          data-beast-react={enemy.beast && (guarding ? 'guard' : beastHurtNow ? 'hurt' : undefined) || undefined}
                          data-enemy-motion={activeMotion?.kind}
                          data-enemy-variant={activeMotion?.variant}
                          data-enemy-stage={activeMotion?.stage}
                          data-enemy-hit-odd={activeMotion && activeMotion.hit % 2 === 1 ? 'true' : undefined}
                          className={[
                            'db-enemy__model',
                            'db-enemy__model--art',
                            `db-enemy__model--${enemy.defId === 'nexus' ? 'nexus' : def.phase2 ? 'argus' : enemy.defId}`,
                            enemy.phase >= 2 ? 'db-enemy__model--phase2' : '',
                            attacking ? 'db-enemy__model--attack' : '',
                            // 攻撃の動きは敵ごとに変える(突進・射撃・叩きつけ・波動・瞬間移動)。連続攻撃の2発目以降は短く速く
                            attacking && !enemy.beast && !activeMotion ? `db-enemy__model--motion-${enemyAttackMotion(enemy.defId)}` : '',
                            attacking && !enemy.beast && !activeMotion && activeEnemyAction?.kind === 'attack' && activeEnemyAction.hit > 1
                              ? 'db-enemy__model--motion-quick' : '',
                            hpImpact && !attacking ? `db-enemy__model--hit${powerClass(hpImpact, 'db-enemy__model--hit')}` : '',
                            // 攻撃以外の行動にも体の動きを付ける(防御は構える、強化は伸び上がる、妨害はプレイヤーへ電波を飛ばす)。
                            // 妨害に EnemyAttackEffects の演出(稲妻・重力)が付くときは、そちらに任せて重ねない
                            !enemy.beast && !hpImpact && !activeMotion && actingUid === enemy.uid
                              ? enemyActionMotionClass(activeEnemyAction?.kind) : '',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                        >
                          {enemy.beast ? <>
                            <span className="db-forbidden-signal" data-phase={enemy.phase} />
                            <img className="db-forbidden-avatar" alt="" draggable={false}
                              data-crimson={crimson || undefined}
                              src={crimson
                                ? (attacking ? beastCrimsonAttack : guarding ? beastCrimsonGuard : beastHurtNow ? beastCrimsonHurt : beastCrimsonIdle)
                                : (attacking ? beastAttack : guarding ? beastGuard : beastHurtNow ? beastHurt : beastIdle)} />
                          </> : hasEnemyArtwork(enemy.defId, run?.loadoutId, run?.securityLevel) ? (
                            <EnemyArtwork defId={enemy.defId} phase={enemy.phase === 1 ? 1 : 2} dead={dead} eliteState={enemy.act1Elite} act2Elite={elite} loadoutId={run?.loadoutId} securityLevel={run?.securityLevel} />
                          ) : <BossCore id={enemy.defId} fallback={
                            enemy.defId === 'nexus' ? <span className="db-nexus-core"><GameIcon name="argus" /></span> :
                              <EnemyArtwork defId={enemy.defId} phase={enemy.phase === 1 ? 1 : 2} dead={dead} eliteState={enemy.act1Elite} act2Elite={elite} loadoutId={run?.loadoutId} securityLevel={run?.securityLevel} />
                          } />}
                        </span>
                          );
                        })()}
                        {impact && <span key={`impact-${impact.id}`} className={`db-impact db-impact--${impact.impact}${powerClass(impact, "db-impact--power")}`} />}
                        {dead && <span className="db-enemy-defeat" />}
                      </span>
                      <span className="db-enemy__name">
                        {enemy.name}
                        {(enemy.phase >= 2 || enemy.beast) && <span className="db-enemy__phase">
                          PHASE {enemy.phase}{enemy.beast && ` · ${BEAST_PHASES[enemy.phase - 1]}`}
                        </span>}
                      </span>
                      <BattleHealthBar hp={enemy.hp} maxHp={enemy.maxHp} block={enemy.block}
                        delayedDamage={enemy.burn ? delayedDamage.enemies.get(enemy.uid) : 0}
                        delayedHit={activeEnemyAction?.kind === 'burn' && actingUid === enemy.uid || activePlayerFrame?.damageKind === 'burn'}
                        blockHit={Boolean(activePlayerFrame && activePlayerFrame.damageKind !== 'burn')} />
                      {!dead && enemy.act1Elite && <span className="db-act1-elite-status">
                        {enemy.defId === 'overdrive' && <span {...tip(`演算6で基礎${OVERDRIVE_HIT}×4の大技。次の敵ターンは強制冷却。`, 'オーバードライブ演算', 'enemy')} data-ready={enemy.act1Elite.gauge >= 5}>演算 {enemy.act1Elite.gauge}/6</span>}
                        {enemy.defId === 'breaker' && <span {...tip(`直接ダメージ${Math.round(BREAKER_REDUCTION * 100)}%軽減。貫通は軽減を無視して装甲を1.5倍削る。`, '装甲', 'enemy', 'shield')}>装甲 <meter min={0} max={BREAKER_ARMOR} value={enemy.act1Elite.armor} /> {enemy.act1Elite.armor}/{BREAKER_ARMOR}</span>}
                        {enemy.act1Elite.trap && <span {...tip(enemy.act1Elite.trap === 'attack' ? `攻撃カード使用後に敵FW+${TRAPPER_ATTACK_FW}。このターンに1回。` : `${enemy.act1Elite.trap === 'defense' ? '防御カード使用後にFW−' + TRAPPER_FW_LOSS : '補助カード使用後に捨て札にノイズ最大' + TRAPPER_NOISE + '枚'}。このターンに1回。`, TRAP_LABEL[enemy.act1Elite.trap], 'enemy')} data-trap={enemy.act1Elite.trap}>{TRAP_LABEL[enemy.act1Elite.trap]}</span>}
                        {enemy.defId === 'zero_trust_gate' && <span {...tip('6手の認証サイクルの何手目か。6手目の認証再構築でFWが消え、脆弱2Tになる。', '認証サイクル', 'enemy')}>認証 {enemy.act1Elite.step % 6 + 1}/6</span>}
                        {enemy.defId === 'hive' && <span {...tip('生きている護衛ドローンの数。多いほど同期攻撃・集中砲火が強い。本体は戦闘中1回だけ最大HPの半分で再起動する。本体を倒すと護衛も止まる。', '群体接続', 'enemy')}>接続 {shown.enemies.filter((ally) => ally.defId === 'hive_drone' && ally.hp > 0).length}/2 · 再起動 {enemy.act1Elite.revived ? 0 : 1}</span>}
                      </span>}
                      {!dead && elite && <span className="db-act1-elite-status db-act2-status">
                        {enemy.defId === 'reflector' && elite.reflection !== undefined && <span {...tip('攻撃カードで与えた実HPダメージの一部を反射する。FWで防げる。', '反射', 'enemy', 'shield')}>
                          <GameIcon name="shield" /> 反射{REFLECTION_RATE * 100}% · 残り{elite.reflection}/{REFLECTION_CAP}{reflected > 0 ? ` · 予想 ${reflected}` : ''}
                        </span>}
                        {enemy.defId === 'parasite' && <span {...tip(`FWを最大${PARASITE_ABSORB}吸収する。蓄積分は攻撃や防御に使われる。`, '寄生', 'enemy')}>
                          寄生 <meter min={0} max={PARASITE_CAP} value={elite.energy ?? 0} /> {elite.energy ?? 0}/{PARASITE_CAP}
                        </span>}
                        {enemy.defId === 'chronos' && (elite.countdown !== undefined || elite.interrupted) && <span {...tip('実HPダメージか、新しいジャミングで安定度が減る。0にすると崩壊を止められる。', '時間崩壊', 'enemy')}>
                          {elite.interrupted ? '演算中断' : `崩壊まで${elite.countdown}T · 安定度 ${elite.stability}/${CHRONOS_STABILITY}`}
                        </span>}
                        {enemy.defId === 'replicator' && <span {...tip('分身は同時に最大2体。再統合の対象を倒すと阻止できる。', '分身', 'enemy')}>
                          分身 {replicas(shown.enemies).length}/2 · 残り{REPLICATION_CAP - (elite.spawned ?? 0)}
                        </span>}
                        {enemy.defId === 'guardian_proxy' && <span {...tip('6手の周期で防衛と攻撃を切り替える。3手目でFWを解除して攻撃モードへ、6手目で防衛モードに戻る。', elite.offensive ? '攻撃モード' : '防衛モード', 'enemy')}><GameIcon name={elite.offensive ? 'attack' : 'shield'} /> {elite.offensive ? '攻撃モード' : '防衛モード'}</span>}
                        {enemy.defId === 'mirror_daemon' && /模倣$/.test(move.label ?? '') && <span {...tip('このターンに一番多く使ったカードの分類を模倣する。同数なら最後に使った分類。', '模倣', 'enemy')}>
                          <GameIcon name={move.type === 'blockAttack' ? 'shield' : move.type === 'status' ? 'energy' : 'attack'} /> {move.label}
                        </span>}
                      </span>}
                      {!dead && act3 && <span className="db-act1-elite-status db-act3-status">
                        {act3.resistance && <span {...tip(`この種類のダメージを${ADAPT_REDUCTION * 100}%軽減する（1ターン最大${ADAPT_CAP}）。別の種類で攻めると軽減されない。`, '耐性', 'enemy', 'shield')}>
                          <GameIcon name="shield" /> {DAMAGE_LABELS[act3.resistance.source]}耐性 · 残り{Math.max(0, act3.resistance.until - shown.turn + 1)}T · 上限{act3.resistance.remaining}
                        </span>}
                        {enemy.defId === 'judgement' && <span {...tip('100で終極審判。発動前にHPダメージやジャミングを与えると弱体化する。', '審判', 'enemy')}>
                          審判 <meter max={100} value={act3.energy ?? 0} /> {act3.energy ?? 0}/100
                        </span>}
                        {enemy.defId === 'phoenix' && <span {...tip(act3.revived ? '再構築済み。もう復活しない。復活後は攻撃が強くなっている。' : `初めて倒されたとき、最大HPの${PHOENIX_REVIVE_RATIO * 100}%で1回だけ復活する（FW消去・攻撃+2）。`, '再構築', 'enemy')}><GameIcon name="burn" /> {act3.revived ? '再構築済み · 攻撃型' : '再構築 1回'}</span>}
                        {enemy.defId === 'timekeeper' && <span {...tip(`このターンに使ったカードの枚数を監視する。5枚で基礎追撃${TIMEKEEPER_EXTRA.warning}、8枚で基礎追撃${TIMEKEEPER_EXTRA.overload}。`, '時間監視', 'enemy')}>
                          監視 {played}枚 · {played >= 8 ? '過負荷' : played >= 5 ? '警戒' : '通常'}
                        </span>}
                        {enemy.defId === 'archive_guardian' && <span {...tip('生きている護衛1体につき、行動前に本体FW+4。HP45%以下か護衛全滅で最終防衛に移る。', '記録防衛', 'enemy')}><GameIcon name="shield" /> {enemy.phase === 1 ? `護衛 ${archiveGuards(shown.enemies, enemy).length}体` : '最終防衛'}</span>}
                        {enemy.defId === 'pandemic' && <span {...tip('汚染カードを1枚生成するたびに感染+1、消すと−1(0〜8)。6以上で臨界になり、強い行動に変わる。', '感染', 'enemy')}><GameIcon name="burn" /> 感染 {act3.infection ?? 0}/8 · {(act3.infection ?? 0) >= 6 ? '臨界' : (act3.infection ?? 0) >= 3 ? '拡大' : '潜伏'} · 生成残り{8 - (act3.generated ?? 0)}</span>}
                      </span>}
                      {enemy.beast && <span className="db-forbidden-meters">
                        <span>最終審判 {enemy.beast.judgment ? `残り ${enemy.beast.judgment}ターン` : '未解禁'}</span>
                        <span>適応 {enemy.beast.adaptation ? BEAST_ADAPTATIONS[enemy.beast.adaptation] : 'なし'}</span>
                        <span>終末演算 攻撃補正 +{enemy.attackBonus}</span>
                      </span>}
                      <span
                        className={`db-enemy__status${isGuidedCoach && !dead && (coachSpotlights.has('weakness') || coachSpotlights.has('burn')) ? ' db-enemy__status--spotlight' : ''}`}
                      >
                        {!dead && (
                          <StatusBadge icon={WEAKNESS_ICON[enemy.weakness]} tone="weak" label={`弱点:${WEAKNESS_LABEL[enemy.weakness]}`}
                            className={isGuidedCoach && coachSpotlights.has('weakness') ? 'db-chip--coach-spotlight' : undefined}
                            tipAttrs={tip(`この敵には「${WEAKNESS_LABEL[enemy.weakness]}」の攻撃が1.5倍のダメージになる。カードを選ぶと、合う敵に印が出る。`, `弱点:${WEAKNESS_LABEL[enemy.weakness]}`, 'enemy', 'weakness')} />
                        )}
                        {!dead && selectedUid && battle.cards[selectedUid] && doesCardHitWeakness(getCardStats(battle.cards[selectedUid]), enemy) && (
                          <StatusBadge icon="weakHit" tone="burn" label="WEAK ×1.5" value="×1.5" className="db-badge--pulse"
                            tipAttrs={tip('選んでいるカードは、この敵の弱点に合う。ダメージ1.5倍。', 'WEAK ×1.5', 'buff', 'target')} />
                        )}
                        {enemy.attackBonus > 0 && <StatusBadge icon="attackUp" tone="bad" label="攻撃強化" value={`+${enemy.attackBonus}`}
                          tipAttrs={tip(`この敵の攻撃ダメージ+${enemy.attackBonus}(予告の数字に含まれている)。`, `攻撃強化 +${enemy.attackBonus}`, 'bad', 'buff')} />}
                        {enemy.vulnerable && enemy.vulnerable > 0 && (
                          <StatusBadge icon="vulnerable" tone="burn" label="脆弱" value={enemy.vulnerable}
                            tipAttrs={tip(`この敵が受けるダメージが1.5倍。残り${enemy.vulnerable}ターン(敵のターンの終わりに1減る)。`, `脆弱 残り${enemy.vulnerable}T`, 'buff', 'vulnerable')} />
                        )}
                        {enemy.jammed && enemy.jammed > 0 && (
                          <StatusBadge icon="jam" tone="shield" label="ジャミング" value={enemy.jammed}
                            tipAttrs={tip(`この敵の攻撃ダメージ−30%(予告の数字にも反映)。残り${enemy.jammed}ターン。`, `ジャミング 残り${enemy.jammed}T`, 'buff', 'jam')} />
                        )}
                        {enemy.burn && (
                          <StatusBadge icon="virus" tone="virus" label="ウイルス" value={enemy.burn.amount}
                            className={isGuidedCoach && !dead && coachSpotlights.has('burn') ? 'db-chip--coach-spotlight' : undefined}
                            tipAttrs={tip(`次回 ${delayedDamage.enemies.get(enemy.uid) ?? 0} HPダメージ(FWを無視)。残り${enemy.burn.turns}ターン。`, `ウイルス ${enemy.burn.amount}・残り${enemy.burn.turns}T`, 'buff', 'burn')}>
                            {isGuidedCoach && !dead && coachSpotlights.has('burn') && (
                              <span className="db-chip__coach-tag">▼ ウイルス付与中！</span>
                            )}
                          </StatusBadge>
                        )}
                        {enemy.burn && !dead && shown.relics.includes('outbreak_core') && livingEnemies(shown).length > 1 && (
                          <StatusBadge icon="outbreak" tone="virus" label="感染拡大" value={`+${outbreakSpread(enemy.burn.amount)}`}
                            tipAttrs={tip(`この敵を倒すと、残りの敵全員にウイルス+${outbreakSpread(enemy.burn.amount)}(感染拡大)。`, '感染拡大', 'buff', 'burn')} />
                        )}
                        {enemy.bombs && enemy.bombs.length > 0 && !dead && (
                          <StatusBadge icon="bomb" tone="burn" label="爆弾" value={`${Math.min(...enemy.bombs.map((b) => b.timer))}T`}
                            tipAttrs={tip(`仕掛けた爆弾:${enemy.bombs.map((b) => `${b.damage}ダメージ(残り${b.timer}T)`).join('、')}。自分のターンの終わりに残りターンが1減り、0で爆発する(FWを無視)。`, `爆弾 ${enemy.bombs.length}個・合計${enemy.bombs.reduce((sum, b) => sum + b.damage, 0)}`, 'buff', 'overclock')} />
                        )}
                        {(enemy.trace ?? 0) > 0 && !dead && (
                          <StatusBadge icon={isIdentified(enemy) ? 'identified' : 'trace'} tone={isIdentified(enemy) ? 'burn' : 'bad'} label={isIdentified(enemy) ? '特定' : '痕跡'} value={enemy.trace}
                            tipAttrs={tip(isIdentified(enemy) ? `特定済み。受けるダメージ1.5倍。BAN執行で痕跡${enemy.trace}をダメージに変えられる。` : `痕跡 ${enemy.trace}。${TRACE_IDENTIFIED_AT}以上で特定(受けるダメージ1.5倍)。`, isIdentified(enemy) ? `特定(痕跡${enemy.trace})` : `痕跡 ${enemy.trace}`, 'buff', 'target')} />
                        )}
                      </span>
                      <span className="db-fx">
                        {enemyFx.map((f) => (
                          <span key={f.id} className={`db-fx__float db-fx__float--${f.tone}${powerClass(f, "db-fx__float--power")}`}>
                            {f.icon && <GameIcon name={f.icon} />}
                            {f.text}
                          </span>
                        ))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {run.act === FORBIDDEN_ROOT_ACT && <details className="db-forbidden-rules">
              <summary>BEASTの能力</summary>
              <p>初期FW {BEAST_STATS.startFw} · 超速再生 · 適応学習 · 不滅の支配者（ジャミング軽減） · ウイルス耐性（ウイルスのダメージ{Math.round(BEAST_STATS.virusResist * 100)}%減）</p>
              <p>PHASE 3以降はカード{BEAST_EROSION_INTERVAL}枚ごとに強制侵食。低コスト対策中は{BEAST_EROSION_INTERVAL - 1}枚。最終審判はFWで防御可能。</p>
              <p>権限剥奪 · データ汚染 · 防衛崩壊 · {BEAST_STATS.enrageTurn}ターン目から終末演算</p>
            </details>}
            <div className="db-battle-strip">
              <div className={`db-battle-status ${playback?.actor === 'enemy' ? 'db-battle-status--enemy' : ''}`} role="status">
                {notice ?? (playback?.actor === 'enemy' && !yourTurnCue ? '敵のターン' : playback?.actor === 'player' ? 'カード処理中' : selectedUid ? '攻撃対象を選択' : `あなたのターン · ${shown.turn}`)}
              </div>
              {(playback || drawing) && phase === 'battle' && (
                <button type="button" className="db-btn db-btn--ghost db-motion-skip" onClick={() => {
                  playSound('uiCancel');
                  if (playback) completePlayback(playback, true);
                  else clearMotion();
                }}>演出をスキップ</button>
              )}
              <BattleLogPanel key={`${runNumber}-${run.currentNodeId}`} entries={shown.log} />
            </div>

            <div className="db-table">
              {(() => {
                const maxEnergy = player.maxEnergy + player.turnEnergyBonus;
                const energyState =
                  player.energy <= 0
                    ? 'db-energy--empty'
                    : player.energy > maxEnergy
                      ? 'db-energy--over'
                      : player.energy === 1
                        ? 'db-energy--low'
                        : '';
                const energySub = player.energy <= 0 ? 'EMPTY' : player.energy > maxEnergy ? 'OVER' : 'EN';
                return (
                  <div
                    className={[
                      'db-energy',
                      energyState,
                      yourTurnCue ? 'db-energy--restored' : '',
                      isGuidedCoach && coachSpotlights.has('energy') ? 'db-energy--coach-spotlight' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    {...tip(`カードを使うコスト（帯域＝EN）。毎ターン開始時に${maxEnergy}へ全回復し、余りは持ち越さない。`, '帯域 (EN)', 'info', 'energy', { terms: false })}
                  >
                    {isGuidedCoach && coachSpotlights.has('energy') && (
                      <span className="db-spotlight-tag">▼ 帯域(マナ)</span>
                    )}
                    <span className="db-energy__halo" aria-hidden="true" />
                    <span className="db-energy__arc" aria-hidden="true" />
                    <span className="db-energy__ring" aria-hidden="true" />
                    <span className="db-energy__core">
                      <span className="db-energy__sub" aria-hidden="true">{energySub}</span>
                      <span className="db-energy__value">
                        {player.energy}
                        <small>/{maxEnergy}</small>
                      </span>
                      <span className="db-energy__label">帯域</span>
                    </span>
                  </div>
                );
              })()}
              <button
                type="button"
                className={[
                  'db-pile',
                  'db-pile--draw',
                  shown.drawPile.length === 0 ? 'db-pile--empty' : shown.drawPile.length <= 2 ? 'db-pile--thin' : '',
                  isGuidedCoach && coachSpotlights.has('piles') ? 'db-pile--coach-spotlight' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                {...tip(`これから引くカード(${shown.drawPile.length}枚)。尽きたら捨て札を混ぜて山札にする。クリックで一覧。`, '山札', 'info')}
                aria-label={`山札を確認（${shown.drawPile.length}枚）`}
                data-battle-anchor="draw"
                onClick={() => {
                  playSound('modalOpen');
                  setDeckView('draw');
                }}
              >
                <span className="db-pile__layer db-pile__layer--back" aria-hidden="true" />
                <span className="db-pile__layer db-pile__layer--mid" aria-hidden="true" />
                <span className="db-pile__card">
                  <span className="db-pile__tag" aria-hidden="true">DRAW</span>
                  <span className="db-pile__count">{shown.drawPile.length}</span>
                  <span className="db-pile__label">山札</span>
                </span>
              </button>

              <div className="db-hand" role="group" aria-label="手札">
                <div
                  className={`db-hand__cards${shown.hand.length >= 6 ? ' db-hand__cards--crowded' : ''}`}
                  style={{
                    '--hand-count': shown.hand.length,
                    '--hand-overlap':
                      shown.hand.length <= 5
                        ? '0px'
                        : `${-Math.min(48, (shown.hand.length - 5) * 11 + 8)}px`,
                  } as CSSProperties}
                >
                  {shown.hand.map((uid, handIndex) => {
                    const card = shown.cards[uid];
                    const def = getCardDefinition(card.defId);
                    const stats = getCardStats(card);
                    const combatPreview = previewCardCombatNumbers(shown, uid);
                    const cost = getPlayCost(shown, uid);
                    const unplayable = !!def.unplayable;
                    const turnLimit = hasReachedCardTurnLimit(shown, card);
                    const requiredFw = requiredCardFw(stats);
                    const missingFw = requiredFw > player.block;
                    const affordable = !unplayable && !turnLimit && !missingFw && cost <= player.energy;
                    const xpProg = getXpProgress(card);
                    const isCoachCard = isGuidedCoach && turn1Coach?.highlightCardUid === uid;
                    const lockedByCoach = isGuidedCoach && !isCoachCard;
                    const centerOffset = handIndex - (shown.hand.length - 1) / 2;
                    const maxTilt = shown.hand.length <= 3 ? 1.4 : shown.hand.length <= 5 ? 1.8 : 1.5;
                    const tiltDeg = Number((centerOffset * maxTilt).toFixed(2));
                    const arcY = Math.min(8, Number((Math.abs(centerOffset) * Math.abs(centerOffset) * 1.1).toFixed(1)));
                    return (
                      <button
                        type="button"
                        key={uid}
                        data-growth-card={uid}
                        style={{
                          '--card-tilt': `${tiltDeg}deg`,
                          '--card-arc': `${arcY}px`,
                          '--card-z': handIndex + 1,
                        } as CSSProperties}
                        className={[
                          'db-card',
                          `db-card--${getCardKind(card)}`,
                          `db-card--${def.rarity}`,
                          unplayable ? 'db-card--noise' : '',
                          selectedUid === uid ? 'db-card--selected' : '',
                          isCoachCard ? 'db-card--coach' : '',
                          lockedByCoach ? 'db-card--coach-locked' : '',
                          !affordable ? 'db-card--unaffordable' : '',
                          combatPreview.damageDelta === 'up' || combatPreview.blockDelta === 'up' ? 'db-card--calc-up' : '',
                          combatPreview.damageDelta === 'down' || combatPreview.blockDelta === 'down' ? 'db-card--calc-down' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        {...(lockedByCoach || touchMode ? {} : hoverProps(card, cost))}
                        onClick={(e) => {
                          if (lockedByCoach || turnLimit) return;
                          if (touchMode || affordable) onCardClick(uid, e.currentTarget);
                          else playSound('alert');
                        }}
                        disabled={busy || lockedByCoach}
                        aria-disabled={!affordable || lockedByCoach}
                        aria-pressed={selectedUid === uid}
                        {...tip(
                          lockedByCoach
                            ? 'チュートリアル案内のボタンを押してください。'
                            : !affordable
                              ? unplayable
                                ? 'このカードは使えない。'
                                : turnLimit ? 'このカードは1ターンに1回まで（手札にある別の同名カードは使用可）。次のターンにまた使える。'
                                  : missingFw ? `FW不足（必要 ${requiredFw} / 残り ${player.block}）。` : '帯域(EN)が足りない。'
                              : undefined,
                          lockedByCoach ? undefined : '使用できない', 'bad',
                        )}
                      >
                        {turnLimit && <span className="db-card__turn-limit">使用済み</span>}
                        {!turnLimit && missingFw && <span className="db-card__turn-limit">FW不足</span>}
                        {touchMode && selectedUid === uid && affordable && (
                          <span className="db-card__touch-cue">
                            {cardNeedsTarget(stats, shown) && livingEnemies(shown).length > 1 ? '▶ 敵をタップ' : '▶ タップで使用'}
                          </span>
                        )}
                        {isCoachCard && turn1Coach?.cardBadge && !(touchMode && selectedUid === uid) && (
                          <span className="db-card__coach-tag">▼ {turn1Coach.cardBadge}</span>
                        )}
                        <span className={`db-card__cost ${cost < stats.cost ? 'db-card__cost--discounted' : ''}`}>{unplayable ? '×' : cost}</span>
                        <span className="db-card__band">{isCurse(card.defId) ? <><GameIcon name="warning" /> 呪い</> : unplayable ? 'NOISE' : KIND_LABEL[getCardKind(card)]}
                          {card.injection && <span className="db-card__injection" {...tip(INJECTIONS[card.injection][1], `改造:${INJECTIONS[card.injection][0]}`, 'buff')}> · ◆ {INJECTIONS[card.injection][0]}</span>}
                        </span>
                        <CardArtwork defId={def.id} kind={getCardKind(card)} rarity={def.rarity} level={card.level} branchId={card.branchId} />
                        <CardName className="db-card__name" name={stats.name} />
                        <span className="db-card__desc"><EffectText text={combatPreview.displayText} /></span>
                        {!unplayable && <span className="db-card__level">{xpProg.label}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                className={[
                  'db-pile',
                  'db-pile--discard',
                  shown.discard.length === 0 ? 'db-pile--empty' : shown.discard.length <= 2 ? 'db-pile--thin' : '',
                  isGuidedCoach && coachSpotlights.has('piles') ? 'db-pile--coach-spotlight' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                {...tip(`使ったカードと、ターン終了時に残った手札(${shown.discard.length}枚)。クリックで一覧。`, '捨て札', 'info')}
                aria-label={`捨て札を確認（${shown.discard.length}枚）`}
                data-battle-anchor="discard"
                onClick={() => {
                  playSound('modalOpen');
                  setDeckView('discard');
                }}
              >
                <span className="db-pile__layer db-pile__layer--back" aria-hidden="true" />
                <span className="db-pile__layer db-pile__layer--mid" aria-hidden="true" />
                <span className="db-pile__card">
                  <span className="db-pile__tag" aria-hidden="true">USED</span>
                  <span className="db-pile__count">{shown.discard.length}</span>
                  <span className="db-pile__label">捨て札</span>
                </span>
              </button>
              {(() => {
                const hasPlayableCard = shown.hand.some((uid) => {
                  const card = shown.cards[uid];
                  const def = getCardDefinition(card.defId);
                  return !def.unplayable && !hasReachedCardTurnLimit(shown, card) && getPlayCost(shown, uid) <= player.energy &&
                    requiredCardFw(getCardStats(card)) <= player.block;
                });
                const endTurnDisabled = busy || Boolean(isGuidedCoach && !turn1Coach?.highlightEndTurn);
                const endTurnReady = !endTurnDisabled && !isGuidedCoach && !hasPlayableCard;
                const endTurnSub = busy ? 'WAIT' : endTurnReady ? 'READY' : 'END';
                return (
                  <button
                    type="button"
                    className={[
                      'db-end-turn',
                      endTurnReady ? 'db-end-turn--ready' : '',
                      isGuidedCoach && turn1Coach?.highlightEndTurn ? 'db-btn--coach-pulse' : '',
                      isGuidedCoach && !turn1Coach?.highlightEndTurn ? 'db-btn--coach-locked' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={onEndTurn}
                    disabled={endTurnDisabled}
                    aria-label="ターン終了"
                  >
                    {isGuidedCoach && turn1Coach?.highlightEndTurn && (
                      <span className="db-btn__coach-tag">▼ ここを押す！</span>
                    )}
                    <span className="db-end-turn__halo" aria-hidden="true" />
                    <span className="db-end-turn__arc" aria-hidden="true" />
                    <span className="db-end-turn__ring" aria-hidden="true" />
                    <span className="db-end-turn__core">
                      <span className="db-end-turn__sub" aria-hidden="true">{endTurnSub}</span>
                      <span className="db-end-turn__label">
                        <span>ターン</span>
                        <span>終了</span>
                      </span>
                      <span className="db-end-turn__pip" aria-hidden="true" />
                    </span>
                  </button>
                );
              })()}
            </div>
          </section>

          <CardHoverPreviewOutlet store={hoverStore} active={phase === 'battle' && !busy} validUids={shown.hand} battleState={shown} />
        </div>
      )}


      {!playback && phase === 'post_battle' && postBattle && (
        <PostBattleOverlay run={run} summary={postBattle} onPickXp={onPickBattleXpCard} onProceed={proceedAfterPostBattle} />
      )}

      {levelUps.length > 0 && (
        <LevelUpOverlay
          queue={levelUps}
          onNext={() => setLevelUps(levelUps.slice(1))}
          onSkip={() => setLevelUps([])}
        />
      )}

      {levelUps.length === 0 && phase === 'evolve' && run.pendingEvolutions.length > 0 && (
        <EvolutionOverlay
          loadoutId={run.loadoutId}
          isTutorial={Boolean(run.tutorial)}
          cards={run.pendingEvolutions
            .map((uid) => run.deck.find((c) => c.uid === uid))
            .filter((c): c is CardInstance => Boolean(c))}
          onChoose={onChooseBranch}
          onOpenDeck={() => setDeckView('deck')}
        >
          {showDeckModal && <CardPileViewer view="deck" cards={run.deck} loadoutId={run.loadoutId} onClose={() => setDeckView(null)} />}
        </EvolutionOverlay>
      )}

      {phase === 'reward' && postBattle && (
        <RewardOverlay run={run} rewardDefIds={postBattle.rewardChoices} onPick={onPickReward} onRemove={onRemoveInReward} />
      )}

      {gameOverScreen && <GameOverSequence
        key={gameOverPreviewing ? `preview-${gameOverPreview.take}` : `run-${runNumber}`}
        beast={gameOverBeast}
        instant={gameOverPreviewing ? gameOverPreview.instant : restoredGameOverRun === runNumber}
        note={gameOverBeast ? 'ACT 04 CHALLENGE FAILED ― ACT 03 のクリア記録は保持されています' : undefined}
        skipToken={gameOverPreviewing ? gameOverPreview.skip : undefined}
        onStageChange={setGameOverStage}
        onReport={() => {
          playSound('click');
          if (gameOverPreviewing) setPhase('setup');
          // ACT4 は既存の「作戦報告へ」と同じく作戦結果へ進む(ここで記録される)
          else if (phase === 'ending') setPhase('run_result');
          else setGameOverReportRun(runNumber);
        }}
        onTitle={() => {
          playSound('click');
          if (gameOverPreviewing) {
            setPhase('setup');
            return;
          }
          // ACT4 の敗北画面はセーブが残る(既存のメニューの「保存して戻る」と同じ扱い)
          if (canSaveActiveRun) handleSaveNow();
          onBackToTitle();
        }}
      />}
      {protocolChoice && phase === 'battle' && battle.cards[protocolChoice.uid] && battle.player.protocol && (
        <ProtocolChoiceDialog
          cardName={getCardStats(battle.cards[protocolChoice.uid]).name}
          current={battle.player.protocol}
          override={battle.player.protocolOverride}
          onChoose={(mode) => {
            const { uid, targetUid } = protocolChoice;
            setProtocolChoice(null);
            tryPlay(uid, targetUid, mode);
          }}
          onCancel={() => {
            playSound('uiCancel');
            setProtocolChoice(null);
          }}
        />
      )}
      {gameOverPreviewing && <div className="go-dev" data-gameover-dev>
        <span>敗北演出プレビュー（{gameOverPreview.beast ? 'BEAST戦' : '通常戦闘'}）· セーブ・戦績・作戦記録には反映されません</span>
        <button type="button" onClick={() => replayGameOverPreview(false)}>再生</button>
        <button type="button" onClick={() => setGameOverPreview((previous) => ({ ...previous, skip: previous.skip + 1 }))}>スキップ</button>
        <button type="button" onClick={() => replayGameOverPreview(true)}>最終画面</button>
        <button type="button" onClick={() => startGameOverPreview(!gameOverPreview.beast)}>
          {gameOverPreview.beast ? '通常戦闘に切替' : 'BEAST戦に切替'}
        </button>
        <button type="button" onClick={() => setPhase('setup')}>閉じる</button>
      </div>}
      {phase === 'run_result' && !gameOverScreen && (
        run.tutorial ? (
          <TutorialCompleteOverlay
            won={run.status === 'won'}
            onStartRealRun={openSetupScreen}
            onRetryTutorial={startTutorialTrialRun}
            onOpenHowToPlay={() => setShowHowToPlay(true)}
            onBackToTitle={onBackToTitle}
          />
        ) : (
          <ReviewModal label="作戦結果報告" onClose={onBackToTitle}>
            {isExcludedRun(run) && (
              <p className="db-record-excluded db-record-excluded--report">
                <GameIcon name="lock" /> 試用高速成長を使ったため、このランは実績の解除・戦績の集計の対象外です。
              </p>
            )}
            <OperationReport run={run} endedAt={endedAt}
              onRetry={openSetupScreen} onBack={onBackToTitle} onHistory={() => setShowRunHistory(true)} />
          </ReviewModal>
        )
      )}
      {phase === 'cache' && (
        <div className="db-overlay db-cache-stage" data-cache-act={cacheAct(run.act)}>
          <section className="db-expansion db-data-cache">
            <h2><GameIcon name="cache" /> DATA CACHE — 宝箱</h2>
            {run.tutorial && (
              <TutorialHintBanner
                kind="cache"
                nodeId={run.currentNodeId}
                cacheOpened={Boolean(run.claimedExpansionRewards?.[expansionRewardKey(run, 'loot')])}
              />
            )}
            <span className="db-data-cache__device" aria-hidden="true"><GameIcon name="cache" /></span>
            {!run.claimedExpansionRewards?.[expansionRewardKey(run, 'loot')] && <p>レリックや追加報酬を獲得できます。</p>}
            {run.claimedExpansionRewards?.[expansionRewardKey(run, 'loot')] ? <>
              <p className="db-injection__complete" role="status">報酬を獲得済みです</p>
              <CacheReceipt receipt={run.claimedExpansionRewards[expansionRewardKey(run, 'loot')]} />
              {curseOffer && <button type="button" className="db-btn db-curse-warning" onClick={() => { playSound('curseSeal'); setRun(claimCursedOffer); }}>
                封印を解除 · コイン+3 / 呪い「{CURSES[curseOffer][0]}」 · {CURSES[curseOffer][1]}
              </button>}
              {curseReceipt && <p className="db-curse-warning" role="status">{curseReceipt}</p>}
              <button
                type="button"
                className="db-btn"
                onClick={() => {
                  playSound('click');
                  goToMap(run);
                }}
              >
                マップへ戻る
              </button>
            </> : (
              <button
                type="button"
                className="db-btn"
                onClick={() => {
                  playSound('cacheUnlock');
                  setRun((previous) => recordResources(previous, openDataCache(previous)));
                }}
              >
                宝箱を開ける
              </button>
            )}
          </section>
        </div>
      )}

      {phase === 'shop' && (
        <CoinShopScreen
          run={run}
          notice={notice}
          onBuy={onBuyCoinShop}
          curseTrade={curseOffer && `コイン+3 / 呪い「${CURSES[curseOffer][0]}」 · ${CURSES[curseOffer][1]}`}
          curseReceipt={curseReceipt}
          onCursedTrade={() => { playSound('curseSeal'); setRun(claimCursedOffer); }}
          onContinue={() => {
            playSound('click');
            goToMap(run);
          }}
        />
      )}
      {deployment && <GameDialog label="新規作戦開始の確認" onClose={() => setDeployment(undefined)}>
        <h2>新規作戦を開始しますか？</h2>
        <p>現在の作戦のセーブは、新しい作戦のセーブで上書きされます。</p>
        <div className="db-result__actions">
          <button type="button" className="db-btn db-btn--ghost" onClick={() => setDeployment(undefined)}>キャンセル</button>
          <button type="button" className="db-btn db-btn--end" onClick={() => {
            startRun(deployment.loadoutId, deployment.securityLevel, run.fastGrowth, deployment.quizDifficulty);
            setDeployment(undefined);
          }}>新規作戦を開始</button>
        </div>
      </GameDialog>}
      {selectedRelic && <GameDialog label={RELIC_DEFINITIONS[selectedRelic].name} onClose={() => setSelectedRelic(undefined)}>
        <header className="db-ux-head">
          <h2><RelicIcon id={selectedRelic} size={32} /> {RELIC_DEFINITIONS[selectedRelic].name}</h2>
          <button type="button" className="db-btn db-btn--ghost" onClick={() => setSelectedRelic(undefined)}>閉じる</button>
        </header>
        <p>{RELIC_DEFINITIONS[selectedRelic].description}</p>
        {phase === 'battle' && selectedRelic === 'tactical_processor' && battle.player.protocol && <>
          <p>今は{PROTOCOL_LABEL[battle.player.protocol]}モード · このターンの残りの切り替え {battle.player.protocolSwitches ?? 0}回</p>
        </>}
        {phase === 'battle' && <p>この戦闘での発動 {battle.relicActivations?.[selectedRelic] ?? 0}回</p>}
      </GameDialog>}
      {showRunHistory && <RunHistory onClose={() => setShowRunHistory(false)} />}
      {showMap && (
        <div className="rm-overlay" role="dialog" aria-modal="true" aria-label="マップ">
          <RunMapView run={run} onClose={() => setShowMap(false)} />
        </div>
      )}
      {deckView && phase !== 'evolve' && (
        <CardPileViewer
          key={deckView}
          view={phase === 'battle' ? deckView : 'deck'}
          cards={phase === 'battle' && deckView === 'draw' ? getDrawPileCards(shown)
            : phase === 'battle' && deckView === 'discard' ? getDiscardPileCards(shown) : run.deck}
          loadoutId={run.loadoutId}
          onClose={() => setDeckView(null)}
        />
      )}
      {availableInjection && injectionSource && !selectedInjection && (
        // 改造チャンスは次のマスへ進むと消えるので、画面下の中央に効果つきで大きく出す
        <aside className="db-injection-offer" aria-label="改造チャンス" key={`${run.currentNodeId}:${availableInjection}`}>
          <span className="db-injection-offer__icon" aria-hidden="true">◆</span>
          <div className="db-injection-offer__body">
            <small>CODE INJECTION // 改造チャンス · このマスだけ</small>
            <strong>{INJECTIONS[availableInjection][0]}</strong>
            <p>{INJECTIONS[availableInjection][1]}</p>
          </div>
          <button className="db-btn db-injection-offer__go" type="button"
            disabled={injectionSource === 'shop' && run.reconCoins < SHOP_INJECTION_COST}
            onClick={() => { playSound('modalOpen'); setSelectedInjection({ id: availableInjection, source: injectionSource }); }}>
            {injectionSource === 'shop' && run.reconCoins < SHOP_INJECTION_COST ? 'コイン不足'
              : 'カードを選ぶ'}
            {injectionSource === 'shop' && <small>コイン{SHOP_INJECTION_COST}枚</small>}
          </button>
        </aside>
      )}
      {selectedInjection && (
        <InjectionDialog run={run} offer={selectedInjection.id} onClose={() => setSelectedInjection(undefined)}
          onConfirm={(uid) => setRun((previous) => recordResources(previous, claimInjection(previous, selectedInjection.source, uid)))} />
      )}
      {showHowToPlay && <HowToPlayModal onClose={closeHowToPlay} />}
      {activeStoryId && (
        <StoryOverlay
          chapterId={activeStoryId}
          persistSeen={!forbiddenPreview}
          onClose={() => setActiveStoryId(null)}
        />
      )}
      {oracleCardReveal && (
        <OracleCardRevealOverlay
          card={oracleCardReveal}
          onClose={() => {
            playSound('click');
            setOracleCardReveal(null);
          }}
        />
      )}
      {showMenu && (
        <GameMenuModal
          run={run}
          currentHp={phase === 'battle' ? shown.player.hp : run.hp}
          currentMaxHp={phase === 'battle' ? shown.player.maxHp : run.maxHp}
          canSave={canSaveActiveRun}
          lastSavedAt={lastSavedAt}
          onResume={() => setShowMenu(false)}
          onSaveNow={handleSaveNow}
          onSaveAndExit={handleSaveAndExit}
          onAbandonRun={handleAbandonRun}
          onSkipTutorial={run.tutorial ? handleSkipTutorial : undefined}
          onOpenHowToPlay={() => {
            setShowMenu(false);
            setShowHowToPlay(true);
          }}
          onOpenAct4Dev={onOpenAct4Dev}
          onAudioChanged={(anyEnabled) => setAudioOn(anyEnabled)}
        />
      )}
      {phase === 'battle' && awakening !== null && (
        <BeastAwakeningOverlay onStage={setAwakening} onFinish={finishAwakening} />
      )}
      {nodeTransition && (
        <div
          className={`db-node-transition db-node-transition--${nodeTransition.variant} db-node-transition--${nodeTransition.phase}`}
          aria-hidden="true"
          onClick={() => nodeTransitionOpenRef.current?.()}
        >
          <div className="db-node-transition__shutter db-node-transition__shutter--top" />
          <div className="db-node-transition__shutter db-node-transition__shutter--bottom" />
          <div className="db-node-transition__plate">
            <span className="db-node-transition__kicker">
              ACT {nodeTransition.act} // FLOOR {nodeTransition.floor}/{nodeTransition.floorCount} · {nodeTransition.kicker}
            </span>
            <h2 className="db-node-transition__title">
              <GameIcon name={nodeTransition.icon} /> {nodeTransition.title}
            </h2>
            {nodeTransition.sub && <p className="db-node-transition__sub">{nodeTransition.sub}</p>}
            <div className="db-node-transition__bar">
              <span className="db-node-transition__bar-fill" />
            </div>
            {nodeTransition.phase === 'hold' && (
              <span className="db-node-transition__hint">クリックでスキップ</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function CacheReceipt({ receipt }: { receipt: string }) {
  const [primary, ...extras] = receipt.split(' ／ ');
  const relic = Object.values(RELIC_DEFINITIONS).find(({ name }) => primary.startsWith(`${name} · `));
  return <div className="db-cache-receipt">
    {relic ? <><span className="db-mystery-illustration" aria-hidden="true"><RelicIcon id={relic.id} size={48} /></span>
      <h3>{relic.name}</h3><p>{relic.description}</p></> : <p>{primary}</p>}
    {extras.length > 0 && <p>追加報酬 · {extras.join('、')}</p>}
  </div>;
}

function OracleCardRevealOverlay({ card, onClose }: { card: CardInstance; onClose: () => void }) {
  const def = getCardDefinition(card.defId);
  const stats = getCardStats(card);
  const telemetry = getCardTelemetry(def.id);
  return (
    <div className="db-overlay db-oracle-reveal-backdrop" role="dialog" aria-modal="true" aria-labelledby="oracle-reveal-title" onClick={onClose}>
      <div className="db-oracle-reveal" onClick={(e) => e.stopPropagation()}>
        <div className="db-oracle-reveal__halo" aria-hidden="true" />
        <span className="db-oracle-reveal__kicker">✦ ORACLE BLESSING // RARE MODULE ACQUIRED</span>
        <h2 id="oracle-reveal-title" className="db-oracle-reveal__title">レアカード獲得！</h2>
        <p className="db-oracle-reveal__sub">新しい強力モジュールがデッキに追加されました</p>

        <div className="db-oracle-reveal__stage">
          <div className={`db-card db-card--${def.kind} db-card--${def.rarity} db-oracle-reveal__card`}>
            <span className="db-card__cost">{stats.cost}</span>
            <span className="db-card__band">{KIND_LABEL[getCardKind(card)]} · {def.rarity.toUpperCase()}</span>
            <CardArtwork defId={def.id} kind={getCardKind(card)} rarity={def.rarity} level={card.level} branchId={card.branchId} />
            <CardName className="db-card__name" name={stats.name} />
            <span className="db-card__desc"><EffectText text={stats.text} /></span>
          </div>

          <div className="db-oracle-reveal__info">
            <div className="db-oracle-reveal__cmd">
              <span className="db-oracle-reveal__cmd-tag">{telemetry.tag}</span>
              <code>$ {telemetry.command}</code>
            </div>
            <p className="db-oracle-reveal__lore">{def.lore}</p>
            <div className="db-oracle-reveal__glossary">
              <GlossaryList text={stats.text} />
            </div>
          </div>
        </div>

        <button type="button" className="db-oracle-reveal__cta" onClick={onClose}>
          ▶ デッキに加えて作戦開始
        </button>
      </div>
    </div>
  );
}

function TutorialCompleteOverlay({
  won,
  onStartRealRun,
  onRetryTutorial,
  onOpenHowToPlay,
  onBackToTitle,
}: {
  won: boolean;
  onStartRealRun: () => void;
  onRetryTutorial: () => void;
  onOpenHowToPlay: () => void;
  onBackToTitle: () => void;
}) {
  return (
    <div className="db-overlay" role="dialog" aria-modal="true" aria-labelledby="tutorial-complete-title">
      <div className="db-tutorial-complete">
        <div className="db-tutorial-complete__head">
          <span className="db-tutorial-complete__kicker">
            {won ? '✦ TUTORIAL COMPLETE // 基礎訓練完了' : <><GameIcon name="warning" /> TRAINING INTERRUPTED // 訓練未完了</>}
          </span>
          <h2 id="tutorial-complete-title" className="db-tutorial-complete__title">
            {won ? 'チュートリアル完了！本番作戦へ出撃できます' : 'もう一度チュートリアルに挑戦しよう'}
          </h2>
          <p className="db-tutorial-complete__sub">
            {won
              ? 'ここで覚えた基本ルールを活かして、オペレーターを選んで最深層を目指そう！'
              : '敵の攻撃予告を見てFWで守り、解析コンボと弱点×1.5・常備ツールを活かすと突破できます。'}
          </p>
        </div>

        <div className="db-tutorial-complete__grid">
          {TUTORIAL_MASTERED_TOPICS.map((topic) => (
            <div key={topic.title} className="db-tutorial-complete__item">
              <div className="db-tutorial-complete__item-title">
                <GameIcon name={topic.icon} /> {topic.title}
              </div>
              <p className="db-tutorial-complete__item-desc">{topic.summary}</p>
            </div>
          ))}
        </div>

        <div className="db-tutorial-complete__actions">
          {won ? (
            <button type="button" className="db-tutorial-complete__cta" onClick={onStartRealRun}>
              ▶ 本番作戦へ進む（オペレーター選択）
            </button>
          ) : (
            <button type="button" className="db-tutorial-complete__cta" onClick={onRetryTutorial}>
              ▶ チュートリアルをやり直す
            </button>
          )}
          <button type="button" className="db-btn db-btn--ghost" onClick={onOpenHowToPlay}>
            <GameIcon name="help" /> 遊び方マニュアルを見る
          </button>
          {won ? (
            <button type="button" className="db-btn db-btn--ghost" onClick={onRetryTutorial}>
              もう一度チュートリアル
            </button>
          ) : (
            <button type="button" className="db-btn db-btn--ghost" onClick={onBackToTitle}>
              タイトルへ戻る
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function PostBattleOverlay({
  run,
  summary,
  onPickXp,
  onProceed,
}: {
  run: RunState;
  summary: PostBattleSummary;
  onPickXp: (cardUid: string) => void;
  onProceed: () => void;
}) {
  const choosing = Boolean(run.pendingBattleXp);
  // 経験値を渡すカードは、カード一覧を画面いっぱいに重ねて選ぶ(CardUpgradePicker)。目のボタンで隠すと後ろの結果が見える
  const [listHidden, setListHidden] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const covered = choosing && !listHidden;
  useLayoutEffect(() => {
    if (stage.current) stage.current.inert = covered;
  }, [covered]);
  return (
    <div className="db-overlay" role="dialog" aria-modal="true">
      <div ref={stage} className="db-result db-result--won db-result--wide">
        <div className="db-result__title">BATTLE CLEAR</div>
        <p className="db-result__sub">
          システムを突破した！{summary.healed > 0 ? `（回線耐久 +${summary.healed} 回復 → ${run.hp}/${run.maxHp}）` : ''}
          {summary.coinsDropped > 0 && <> <GameIcon name="coin" /> 解析コイン +{summary.coinsDropped} ドロップ！</>}
        </p>

        {run.tutorial && !choosing && run.status !== 'won' && <TutorialHintBanner kind="post_battle" nodeId={run.currentNodeId} />}

        {choosing && (
          <p className="db-xp-pick-note">経験値 +{run.pendingBattleXp} を渡すカードを1枚選んでください。左の目のボタンでカード一覧に戻れます。</p>
        )}

        {run.tutorial && run.status !== 'won' && <p>勝利後は1枚を選んで経験値を渡します。累計XP {XP_TO_LV2}でLv.2、{XP_TO_LV3}でLv.3です。最初にLv.2へ上げたカードを次の休憩マスで強化すると、分岐を試せます。</p>}
        {summary.xpGains.length > 0 && (
          <div className="db-result__used">
            <div className="db-result__used-title">カードの成長(EXP)</div>
            <div className="db-xp-list">
              {summary.xpGains.map((g) => {
                const card = run.deck.find((c) => c.uid === g.uid);
                const def = getCardDefinition(g.defId);
                const cardName = card ? getCardStats(card).name : def.name;
                const leveled = g.newLevel > g.previousLevel;
                return (
                  <div key={g.uid} className={`db-xp-row ${leveled ? 'db-xp-row--levelup' : ''}`}>
                    <span>
                      <GameIcon name={KIND_ICON[def.kind]} /> <CardName inline name={cardName} />
                    </span>
                    <span>+{g.xpAdded} EXP</span>
                    <span className="db-xp-row__lv">
                      {leveled ? <><GameIcon name="levelUp" /> Lv.{g.previousLevel} → Lv.{g.newLevel}!</> : card ? getXpProgress(card).label : ''}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className={`db-event-submit-wrap${!choosing ? ' db-event-submit-wrap--ready' : ''}`}>
          <button type="button" className="db-event-submit" onClick={onProceed} disabled={choosing}>
            <span className="db-event-submit__label">
              {choosing
                ? 'カードを1枚選ぶと進めます'
                : run.pendingEvolutions.length > 0
                  ? `▶ Lv.3 進化先を選ぶ (${run.pendingEvolutions.length}枚)`
                  : run.status === 'won'
                    ? run.tutorial ? '▶ チュートリアル完了へ' : '▶ 最終結果を見る'
                    : '▶ 報酬を選ぶ'}
            </span>
          </button>
        </div>
      </div>
      {choosing && <CardUpgradePicker
        title={<><GameIcon name="levelUp" /> 経験値 +{run.pendingBattleXp} を渡す</>}
        description={run.tutorial ? `経験値を渡すカードを1枚選んでください。累計XP ${XP_TO_LV2}でLv.2、${XP_TO_LV3}でLv.3になります。` : '経験値を渡すカードを1枚選んでください。'}
        cards={battleXpCandidates(run)}
        getPreview={(uid) => battleXpPreview(run, uid)}
        confirmLabel={() => '経験値を渡す'}
        onConfirm={onPickXp}
        cardNote={(card) => battleXpNote(run, card.uid)}
        isCardDisabled={(card) => battleXpNote(run, card.uid).tone === 'max'}
        extra={run.tutorial && run.status !== 'won' ? <TutorialHintBanner kind="post_battle" nodeId={run.currentNodeId} /> : undefined}
        hidden={listHidden} onToggleHidden={() => setListHidden((value) => !value)} />}
    </div>
  );
}

function CardPreviewPanel({
  card,
  cost,
  battleState,
  className = '',
}: {
  card: CardInstance;
  cost?: number;
  battleState?: BattleState;
  className?: string;
}) {
  const def = getCardDefinition(card.defId);
  const stats = getCardStats(card);
  const combatPreview = battleState ? previewCardCombatNumbers(battleState, card.uid) : null;
  const xpProg = getXpProgress(card);
  const telemetry = getCardTelemetry(card.defId);

  return (
    <aside className={`db-card-preview-panel ${className}`.trim()} aria-label="カードプレビュー">
      <div className="db-card-preview-float__tag">
        {telemetry.tag} // Lv.{card.level}
      </div>
      <div className={`db-card db-card--${getCardKind(card)} db-card--${def.rarity} db-card--preview-large`}>
        <span className={`db-card__cost ${cost !== undefined && cost < stats.cost ? 'db-card__cost--discounted' : ''}`}>
          {def.unplayable ? '×' : cost ?? stats.cost}
        </span>
        <span className="db-card__band">{KIND_LABEL[getCardKind(card)]}</span>
        <CardArtwork defId={def.id} kind={getCardKind(card)} rarity={def.rarity} level={card.level} branchId={card.branchId} />
        <CardName className="db-card__name" name={stats.name} />
        <span className="db-card__desc"><EffectText text={combatPreview?.displayText ?? stats.text} /></span>
        <span className="db-card__lore">{def.lore}</span>
        <span className="db-card__level">{xpProg.label}</span>
      </div>
      {combatPreview && combatPreview.notes.length > 0 && (
        <div className="db-card-preview-float__calc">
          {combatPreview.notes.map((note) => (
            <span key={note}>{note}</span>
          ))}
        </div>
      )}
      <div className="db-card-preview-float__cmd" title="実行される攻撃・防御コマンドの例">
        <span>$</span> {telemetry.command}
      </div>
      <div className="db-card-preview-float__next">
        <span>{CARD_AFFILIATION_LABEL[def.affiliation]}{def.oncePerTurn && ' · この1枚は1ターン1回（別カードは可）'}</span>
        {card.level === 1 && (
          <span>
            <strong>Lv.2 強化後:</strong> {def.levels[2].cost}EN / <EffectText text={def.levels[2].text} />
          </span>
        )}
        {(card.level === 2 || (card.level === 3 && !card.branchId)) && def.branches.length > 0 && (
          <span>
            <strong>Lv.3 進化先:</strong>
            {def.branches.map((b) => (
              <span key={b.id} className="db-preview-branch">
                <CardName inline name={b.name} />({b.cost}EN){b.kind && b.kind !== def.kind && ` · ${KIND_LABEL[b.kind]}カード`}{b.affiliation && ` · ${CARD_AFFILIATION_LABEL[b.affiliation]}`}:<EffectText text={b.text} />
              </span>
            ))}
          </span>
        )}
        {card.level === 3 && card.branchId && (
          <span>
            <strong>Lv.3 最終進化形態</strong>
          </span>
        )}
      </div>
      <GlossaryList text={stats.text} />
    </aside>
  );
}

function FloatingCardPreview({
  card,
  side,
  cost,
  battleState,
}: {
  card: CardInstance;
  side: 'left' | 'right';
  cost?: number;
  battleState?: BattleState;
}) {
  return <CardPreviewPanel card={card} cost={cost} battleState={battleState} className={`db-card-preview-float db-card-preview-float--${side}`} />;
}

function previewSideForElement(target: HTMLElement | null): 'left' | 'right' {
  if (!target || typeof window === 'undefined') return 'right';
  const rect = target.getBoundingClientRect();
  const mid = window.innerWidth / 2;
  return rect.left + rect.width / 2 > mid ? 'left' : 'right';
}

interface HoveredCardEntry {
  card: CardInstance;
  side: 'left' | 'right';
  cost?: number;
  target: HTMLElement | null;
  key: string | number | boolean | undefined;
}

class CardHoverStore {
  private value: HoveredCardEntry | null = null;
  private listeners = new Set<() => void>();

  get = (): HoveredCardEntry | null => this.value;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  set(next: HoveredCardEntry | null): void {
    if (
      this.value === next ||
      (this.value &&
        next &&
        this.value.card === next.card &&
        this.value.side === next.side &&
        this.value.cost === next.cost &&
        this.value.target === next.target &&
        this.value.key === next.key)
    ) {
      return;
    }
    this.value = next;
    for (const listener of this.listeners) listener();
  }

  clearIfUid(uid: string): void {
    if (this.value?.card.uid === uid) this.set(null);
  }
}

const CardHoverPreviewOutlet = memo(function CardHoverPreviewOutlet({
  store,
  resetKey,
  active = true,
  validUids,
  battleState,
}: {
  store: CardHoverStore;
  resetKey?: string | number | boolean;
  active?: boolean;
  validUids?: readonly string[];
  battleState?: BattleState;
}) {
  const hovered = useSyncExternalStore(store.subscribe, store.get, store.get);
  if (!active || !hovered) return null;
  if (hovered.key !== resetKey) return null;
  if (hovered.target && !hovered.target.isConnected) return null;
  if (validUids && !validUids.includes(hovered.card.uid)) return null;
  return <FloatingCardPreview card={hovered.card} side={hovered.side} cost={hovered.cost} battleState={battleState} />;
});

function useCardHoverPreview(resetKey?: string | number | boolean) {
  const [store] = useState(() => new CardHoverStore());

  const previewCard = useCallback((card: CardInstance, target: HTMLElement | null, cost?: number) => {
    store.set({ card, side: previewSideForElement(target), cost, target, key: resetKey });
  }, [resetKey, store]);

  const hoverProps = (card: CardInstance, cost?: number) => ({
    onMouseEnter: (e: React.MouseEvent<HTMLElement>) => {
      previewCard(card, e.currentTarget, cost);
    },
    onMouseLeave: () => store.clearIfUid(card.uid),
    onFocus: (e: React.FocusEvent<HTMLElement>) => {
      previewCard(card, e.currentTarget, cost);
    },
    onBlur: () => store.clearIfUid(card.uid),
  });

  const clearPreview = useCallback(() => store.set(null), [store]);
  const hasHovered = useCallback(() => Boolean(store.get()), [store]);
  const previewNode = <CardHoverPreviewOutlet store={store} resetKey={resetKey} />;
  return { hoverProps, previewCard, clearPreview, hasHovered, hoverStore: store, previewNode };
}

function RewardOverlay({
  run,
  rewardDefIds,
  onPick,
  onRemove,
}: {
  run: RunState;
  rewardDefIds: string[];
  onPick: (defId: string | null) => void;
  onRemove: (cardUid: string) => void;
}) {
  const [compressMode, setCompressMode] = useState(false);
  const { hoverProps, clearPreview, previewNode } = useCardHoverPreview(compressMode);

  return (
    <div className="db-overlay" role="dialog" aria-modal="true">
      <div className="db-result db-result--wide db-result--won">
        <div className="db-result__title">REWARD DRAFT</div>
        {run.tutorial && <TutorialHintBanner kind="reward" nodeId={run.currentNodeId} />}
        {!compressMode ? (
          <>
            <p className="db-result__sub">デッキに加えるカードを1枚選んでください（代わりに不要カード1枚削除・スキップも可）。</p>
            <div className="db-reward-grid">
              {rewardDefIds.map((defId) => {
                const def = getCardDefinition(defId);
                const lv1 = def.levels[1];
                return (
                  <button
                    key={defId}
                    type="button"
                    className={`db-card db-card--${def.kind} db-card--${def.rarity} db-card--reward`}
                    onClick={() => onPick(defId)}
                  >
                    <span className="db-card__cost">{lv1.cost}</span>
                    <span className="db-card__band">{KIND_LABEL[def.kind]}</span>
                    <CardArtwork defId={def.id} kind={def.kind} rarity={def.rarity} level={1} />
                    <CardName className="db-card__name" name={def.name} />
                    <span className="db-card__desc"><EffectText text={lv1.text} /></span>
                    <span className="db-card__lore">{def.lore}</span>
                  </button>
                );
              })}
            </div>
            <div className="db-event-submit-wrap db-event-submit-wrap--ready db-event-submit-wrap--multi">
              {run.deck.length > 1 && (
                <button type="button" className="db-event-submit" onClick={() => { playSound('uiTab'); setCompressMode(true); }}>
                  <span className="db-event-submit__label">▶ カードを1枚削除して圧縮</span>
                </button>
              )}
              <button type="button" className="db-event-submit db-event-submit--ghost" onClick={() => onPick(null)}>
                <span className="db-event-submit__label">スキップして次のマスへ →</span>
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="db-result__sub">デッキから削除するカードを1枚選んでください。</p>
            <div className="db-card-pick-grid" style={{ margin: '10px 0 16px' }}>
              {run.deck.map((card) => (
                <button
                  key={card.uid}
                  type="button"
                  className={`${cardTileClass(card)} db-card--pick db-card--pick-danger`}
                  onClick={() => {
                    clearPreview();
                    onRemove(card.uid);
                  }}
                  {...hoverProps(card)}
                >
                  <CardFace card={card} />
                  <span className="db-card__action-tag db-card__action-tag--danger">
                    <GameIcon name="trash" /> 削除して圧縮
                  </span>
                </button>
              ))}
            </div>
            <div className="db-event-submit-wrap db-event-submit-wrap--ready">
              <button type="button" className="db-event-submit db-event-submit--ghost" onClick={() => { playSound('uiCancel'); setCompressMode(false); }}>
                <span className="db-event-submit__label">← カード選択に戻る</span>
              </button>
            </div>
          </>
        )}
      </div>
      {previewNode}
    </div>
  );
}

function EventScreen({
  run,
  eventView,
  onUseRecon,
  onAnswer,
  onPickXpCard,
  onStep2Reward,
  onStep3Reward,
  onNextQuestion,
  onContinue,
}: {
  run: RunState;
  eventView: EventViewState;
  onUseRecon: () => void;
  onAnswer: (choiceId: string) => void;
  onPickXpCard: (cardUid: string) => void;
  onStep2Reward: (action: { type: 'heal' } | { type: 'card'; defId: string } | { type: 'remove'; cardUid: string }) => void;
  onStep3Reward: (action: { type: 'relic'; relicId: RelicId } | { type: 'rare'; defId: string }) => void;
  onNextQuestion: () => void;
  onContinue: () => void;
}) {
  const {
    eventId,
    step,
    question,
    reconUsed,
    selectedChoiceId,
    isCorrect,
    hpLost,
    stepRewardDone,
    xpGain,
    rewardCards,
    rareCards,
    offeredRelic,
    finished,
  } = eventView;
  const [draft, setDraft] = useState<{ question: typeof question; choiceId: string } | null>(null);
  const pendingChoiceId = draft?.question === question ? draft?.choiceId : undefined;
  const selectedChoice = question.choices.find((c) => c.id === selectedChoiceId);
  const correctChoice = question.choices.find((c) => c.isCorrect);
  const filteredOutChoiceId = reconUsed ? getFilteredOutQuizChoiceId(question) : null;
  const verdictKey = selectedChoiceId !== null ? `${eventId}-${step}-${question.id}-${selectedChoiceId}` : null;
  const [dismissedVerdictKey, setDismissedVerdictKey] = useState<string | null>(null);
  const showVerdict = verdictKey !== null && dismissedVerdictKey !== verdictKey && !stepRewardDone && xpGain === null;
  const feedbackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showVerdict || !verdictKey) return;
    const reduceMotion = isLiteModeEnabled() || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => {
      setDismissedVerdictKey(verdictKey);
    }, reduceMotion ? 750 : 1500);
    return () => window.clearTimeout(timer);
  }, [showVerdict, verdictKey]);

  useEffect(() => {
    if (selectedChoiceId === null || showVerdict) return;
    if (isCorrect === true && step === 1 && !stepRewardDone) return;
    const reduceMotion = isLiteModeEnabled() || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    feedbackRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
  }, [selectedChoiceId, showVerdict, isCorrect, step, stepRewardDone]);

  // 1問目の報酬(経験値を渡すカード)は、正解カットインを見せてからカード一覧を画面いっぱいに重ねて選ぶ(CardUpgradePicker)
  const choosingXp = isCorrect === true && !stepRewardDone && step === 1 && !showVerdict;
  const [xpListHidden, setXpListHidden] = useState(false);
  const stage = useRef<HTMLElement>(null);
  // 次の問題へ進んだら、前の問題でスクロールした位置を引き継がず先頭から表示する
  useEffect(() => {
    stage.current?.scrollTo({ top: 0 });
  }, [step, question.id]);
  const covered = choosingXp && !xpListHidden;
  useLayoutEffect(() => {
    if (stage.current) stage.current.inert = covered;
  }, [covered]);
  // 2問目以降に進んだとき、前の問題のスクロール位置を引き継がず問題文の先頭から見せる
  useEffect(() => {
    if (stage.current) stage.current.scrollTop = 0;
  }, [step, question.id]);
  const canChallengeMore = isCorrect === true && stepRewardDone && step < MAX_EVENT_STREAK && run.status === 'playing' && !finished;
  const canLeave = (selectedChoiceId !== null && !isCorrect && run.status === 'playing') || (isCorrect === true && stepRewardDone && run.status === 'playing');
  const { hoverProps, clearPreview, previewNode } = useCardHoverPreview(
    `${eventId}-${step}-${stepRewardDone}-${selectedChoiceId ?? ''}`,
  );

  return (
    <>
    <main ref={stage} className="db-event-wrap">
      <section className="db-event-card db-event-card--quiz">
        {run.tutorial && <TutorialHintBanner kind="event" nodeId={run.currentNodeId} />}
        <div className="db-event-head">
          <div className="db-event-head__left">
            <h2 className="db-event-heading">セキュリティクイズ</h2>
            <span className="db-event-meta-step">{step} / {MAX_EVENT_STREAK} 問目</span>
            <span className={`db-event-meta-diff db-event-meta-diff--${question.difficulty}`}>
              難易度：{QUESTION_DIFFICULTY_LABEL[question.difficulty]}
            </span>
            {selectedChoiceId !== null && question.mitreId && (
              <span className="db-event-tag db-event-tag--attck">{question.mitreId}</span>
            )}
            {selectedChoiceId !== null && question.cweId && (
              <span className="db-event-tag db-event-tag--cwe">{question.cweId}</span>
            )}
          </div>
          <div className="db-event-head__right">
            {!reconUsed && selectedChoiceId === null && (
              <button
                type="button"
                className="db-event-recon-mini"
                onClick={onUseRecon}
                disabled={run.reconCoins <= 0}
                title="解析コインを1枚消費してヒントを開示し、不正解の選択肢を1つ除外します"
              >
                <GameIcon name="coin" /> {run.reconCoins > 0 ? `事前調査で1択消す (残${run.reconCoins})` : 'コイン不足'}
              </button>
            )}
            <span className="db-event-hp">
              HP {run.hp}/{run.maxHp}
            </span>
          </div>
        </div>

        <div className="db-event-question-box">
          {selectedChoiceId !== null && <div className="db-event-cat">{question.category}</div>}
          <p className="db-event-prompt">{question.prompt}</p>
          <div className="db-event-rules">
            <span className="db-event-rule db-event-rule--ok">
              ○ 正解：
              {step === 1
                ? `EXP +${getQuizXpReward(run)}`
                : step === 2
                  ? 'HP+10 / カード追加 / 削除'
                  : '常駐ツール / レアカード'}
            </span>
            <span className="db-event-rule-sep" aria-hidden="true">／</span>
            <span className="db-event-rule db-event-rule--ng">
              × 不正解：{eventId === 'vuln_check' ? 'HP -5' : 'ペナルティなし'}
            </span>
          </div>
          {question.scanTerminalLog && <div className="db-event-scanlog">{question.scanTerminalLog}</div>}
          {question.codeSnippet && <pre className="db-event-code">{question.codeSnippet}</pre>}
        </div>

        {reconUsed && (
          <div className="db-event-recon db-event-recon--done">
            <span className="db-event-recon__badge">事前調査済</span>
            <span className="db-event-recon__text">ダミー1択を除外しました — 着眼点（分野）: {question.category}</span>
          </div>
        )}

        {selectedChoiceId === null && (
          <p className="db-event-guide">
            {pendingChoiceId && pendingChoiceId !== filteredOutChoiceId
              ? '下の「回答を確定」を押して送信してください'
              : '1〜3から答えを1つ選んで、下の「回答を確定」を押してください'}
          </p>
        )}

        <div className="db-event-choices" role="group" aria-label="回答の選択肢">
          {question.choices.map((choice, idx) => {
            const picked = selectedChoiceId === choice.id;
            const isFilteredOut = filteredOutChoiceId === choice.id && selectedChoiceId === null;
            return (
              <button
                key={choice.id}
                type="button"
                disabled={selectedChoiceId !== null || isFilteredOut}
                aria-pressed={selectedChoiceId === null ? pendingChoiceId === choice.id : picked}
                onClick={() => setDraft({ question, choiceId: choice.id })}
                className={[
                  'db-event-choice',
                  picked && choice.isCorrect ? 'db-event-choice--ok' : '',
                  picked && !choice.isCorrect ? 'db-event-choice--ng' : '',
                  selectedChoiceId && choice.isCorrect ? 'db-event-choice--reveal-ok' : '',
                  isFilteredOut ? 'db-event-choice--filtered' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <span className="db-event-choice__num">{idx + 1}</span>
                <div className="db-event-choice__body">
                  <div className="db-event-choice__head">
                    <div className="db-event-choice__title">{choice.title}</div>
                    {selectedChoiceId === null && pendingChoiceId === choice.id && !isFilteredOut && <span className="db-event-choice__badge">選択中</span>}
                    {isFilteredOut && (
                      <span className="db-event-choice__badge db-event-choice__badge--filtered">除外済</span>
                    )}
                    {selectedChoiceId !== null && choice.isCorrect && (
                      <span className="db-event-choice__badge db-event-choice__badge--ok"><GameIcon name="check" /> 正解</span>
                    )}
                    {picked && !choice.isCorrect && (
                      <span className="db-event-choice__badge db-event-choice__badge--ng"><GameIcon name="cross" /> 選択</span>
                    )}
                  </div>
                  <div className="db-event-choice__desc">{choice.description}</div>
                  {selectedChoiceId !== null && choice.command && (
                    <code className="db-event-choice__cmd">{choice.command}</code>
                  )}
                </div>
                {selectedChoiceId === null && !isFilteredOut && (
                  <span className="db-event-choice__chevron" aria-hidden="true">
                    {pendingChoiceId === choice.id ? '✓' : '›'}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {selectedChoiceId === null && (
          <div className={`db-event-submit-wrap db-event-submit-wrap--sticky${pendingChoiceId && pendingChoiceId !== filteredOutChoiceId ? ' db-event-submit-wrap--ready' : ''}`}>
            <button
              type="button"
              className="db-event-submit"
              disabled={!pendingChoiceId || pendingChoiceId === filteredOutChoiceId}
              onClick={() => { if (pendingChoiceId) onAnswer(pendingChoiceId); }}
            >
              <span className="db-event-submit__label">
                {pendingChoiceId && pendingChoiceId !== filteredOutChoiceId ? '▶ 回答を確定' : '選択肢を選んでください'}
              </span>
            </button>
          </div>
        )}
        {selectedChoice && (
          <div ref={feedbackRef} className={`db-event-feedback ${isCorrect ? 'db-event-feedback--ok' : 'db-event-feedback--ng'}`}>
            <div className="db-event-feedback__badge">
              {isCorrect
                ? <><GameIcon name="check" /> {step}問目 正解！</>
                : <><GameIcon name="cross" /> 不正解（チャレンジ終了{hpLost > 0 ? `・HP -${hpLost}` : '・ペナルティなし'}）</>}
            </div>
            <p>{selectedChoice.feedback}</p>
            {!isCorrect && correctChoice && (
              <div className="db-event-feedback__correct-box">
                <strong><GameIcon name="hint" /> 正解の選択肢：「{correctChoice.title}」</strong>
                <p style={{ margin: '4px 0 0' }}>{correctChoice.feedback}</p>
              </div>
            )}
            <p className="db-event-feedback__sub">
              <strong>なぜ危険か:</strong> {question.whyDangerous}
            </p>
            <p className="db-event-feedback__sub">
              <strong>{question.defenseMeasure}</strong>
            </p>
          </div>
        )}

        {choosingXp && (
          <div className="db-event-reward-box">
            <h3>1問目報酬: 経験値 +{getQuizXpReward(run)} を与えるカードを1枚選んでください</h3>
            <p className="db-xp-pick-note">左の目のボタンでカード一覧に戻れます。</p>
          </div>
        )}

        {xpGain && (() => {
          const xpCard = run.deck.find((c) => c.uid === xpGain.uid);
          const xpDef = getCardDefinition(xpGain.defId);
          const xpName = xpCard ? getCardStats(xpCard).name : xpDef.name;
          return (
          <div className="db-xp-row db-xp-row--levelup" style={{ marginTop: 10 }}>
            <span>
              <GameIcon name={KIND_ICON[xpDef.kind]} /> {xpName} に +{xpGain.xpAdded} EXP!
            </span>
            <span>{xpGain.newLevel > xpGain.previousLevel && <><GameIcon name="levelUp" /> Lv.{xpGain.previousLevel} → Lv.{xpGain.newLevel}</>}</span>
          </div>
          );
        })()}

        {isCorrect === true && !stepRewardDone && step === 2 && (
          <div className="db-event-reward-box">
            <h3>2問目連続正解ボーナス！以下から1つ選んでください</h3>
            <div className="db-result__actions" style={{ justifyContent: 'flex-start', marginBottom: 10 }}>
              <button
                type="button"
                className="db-btn db-btn--end"
                disabled={run.hp >= run.maxHp}
                onClick={() => onStep2Reward({ type: 'heal' })}
              >
                {run.hp >= run.maxHp
                  ? `HP満タンのため回復不可 (${run.hp}/${run.maxHp})`
                  : `HP を 10 回復 (${run.hp} → ${Math.min(run.maxHp, run.hp + 10)})`}
              </button>
            </div>
            <div className="db-muted" style={{ marginBottom: 6 }}>
              またはカードを1枚デッキに加える:
            </div>
            <div className="db-reward-grid" style={{ margin: '6px 0 12px' }}>
              {rewardCards.map((defId) => {
                const def = getCardDefinition(defId);
                return (
                  <button
                    key={defId}
                    type="button"
                    className={`db-card db-card--${def.kind} db-card--${def.rarity} db-card--reward`}
                    onClick={() => onStep2Reward({ type: 'card', defId })}
                  >
                    <span className="db-card__cost">{def.levels[1].cost}</span>
                    <span className="db-card__band">{KIND_LABEL[def.kind]}</span>
                    <CardArtwork defId={def.id} kind={def.kind} rarity={def.rarity} level={1} />
                    <CardName className="db-card__name" name={def.name} />
                    <span className="db-card__desc"><EffectText text={def.levels[1].text} /></span>
                  </button>
                );
              })}
            </div>
            {run.deck.length > 1 && (
              <>
                <div className="db-muted" style={{ marginBottom: 6 }}>
                  または不要なカードを1枚削除する:
                </div>
                <div className="db-card-pick-grid">
                  {run.deck.map((card) => (
                    <button
                      key={card.uid}
                      type="button"
                      className={`${cardTileClass(card)} db-card--pick db-card--pick-danger`}
                      onClick={() => {
                        clearPreview();
                        onStep2Reward({ type: 'remove', cardUid: card.uid });
                      }}
                      {...hoverProps(card)}
                    >
                      <CardFace card={card} />
                      <span className="db-card__action-tag db-card__action-tag--danger">
                        <GameIcon name="trash" /> このカードを削除
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {isCorrect === true && !stepRewardDone && step === 3 && (
          <div className="db-event-reward-box">
            <h3>3問目パーフェクト達成！特賞を選んでください</h3>
            {offeredRelic && (
              <div style={{ marginBottom: 12 }}>
                <button type="button" className="db-evo-card db-evo-card--elite" onClick={() => onStep3Reward({ type: 'relic', relicId: offeredRelic })}>
                  <div className="db-evo-card__head">
                    <span className="db-evo-card__icon"><RelicIcon id={offeredRelic} size={32} /></span>
                    <span className="db-evo-card__cost">パッシブ装備</span>
                  </div>
                  <div className="db-evo-card__name">{RELIC_DEFINITIONS[offeredRelic].name}</div>
                  <div className="db-evo-card__text">{RELIC_DEFINITIONS[offeredRelic].description}</div>
                  <div className="db-evo-card__cta">この常駐ツールを装備する</div>
                </button>
              </div>
            )}
            <div className="db-muted" style={{ marginBottom: 6 }}>
              またはレアカードを1枚獲得する:
            </div>
            <div className="db-reward-grid" style={{ margin: '6px 0' }}>
              {rareCards.map((defId) => {
                const def = getCardDefinition(defId);
                return (
                  <button
                    key={defId}
                    type="button"
                    className={`db-card db-card--${def.kind} db-card--${def.rarity} db-card--reward`}
                    onClick={() => onStep3Reward({ type: 'rare', defId })}
                  >
                    <span className="db-card__cost">{def.levels[1].cost}</span>
                    <span className="db-card__band">{KIND_LABEL[def.kind]}</span>
                    <CardArtwork defId={def.id} kind={def.kind} rarity={def.rarity} level={1} />
                    <CardName className="db-card__name" name={def.name} />
                    <span className="db-card__desc"><EffectText text={def.levels[1].text} /></span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {(canChallengeMore || canLeave) && (
          <div className="db-event-submit-wrap db-event-submit-wrap--sticky db-event-submit-wrap--ready db-event-submit-wrap--multi">
            {canChallengeMore && (
              <button type="button" className="db-event-submit" onClick={onNextQuestion}>
                <span className="db-event-submit__label">▶ 次の問題に挑戦 ({step + 1}/{MAX_EVENT_STREAK}問目)</span>
              </button>
            )}
            {canLeave && (
              <button
                type="button"
                className={`db-event-submit${canChallengeMore ? ' db-event-submit--ghost' : ''}`}
                onClick={onContinue}
              >
                <span className="db-event-submit__label">
                  {canChallengeMore ? '報酬を確定して次のマスへ' : '▶ 次のマスへ進む'}
                </span>
              </button>
            )}
          </div>
        )}
      </section>
      {previewNode}
    </main>
    {showVerdict && verdictKey && isCorrect !== null && (
      <div
        className={`db-quiz-verdict ${isCorrect ? 'db-quiz-verdict--ok' : 'db-quiz-verdict--ng'}`}
        role="status"
        aria-live="assertive"
        onClick={() => setDismissedVerdictKey(verdictKey)}
      >
        <div className="db-quiz-verdict__card">
          <span className="db-quiz-verdict__kicker">
            {isCorrect ? '// ACCESS GRANTED' : '// ACCESS DENIED'}
          </span>
          <h2 className="db-quiz-verdict__headline">
            <GameIcon name={isCorrect ? 'check' : 'cross'} />
            {isCorrect ? (step === 3 ? 'PERFECT!!' : 'CORRECT!!') : 'MISS'}
          </h2>
          <p className="db-quiz-verdict__reward">
            {isCorrect
              ? step === 1
                ? `1問目 正解！ → 経験値 +${getQuizXpReward(run)} 獲得`
                : step === 2
                  ? '2問目 連続正解！ → ボーナス選択'
                  : '3問目 パーフェクト達成！ → 特賞獲得'
              : hpLost > 0
                ? `不正解（HP -${hpLost}）`
                : '不正解（ペナルティなし）'}
          </p>
          <span className="db-quiz-verdict__hint">クリックでスキップ</span>
        </div>
      </div>
    )}
    {choosingXp && (
      <div className="db-event-xp-layer">
        <CardUpgradePicker
          title={<><GameIcon name="check" /> 正解！経験値 +{getQuizXpReward(run)} を与える</>}
          description="1問目報酬: 経験値を与えるカードを1枚選んでください。"
          cards={battleXpCandidates(run)}
          getPreview={(uid) => quizXpPreview(run, uid)}
          confirmLabel={() => '経験値を与える'}
          onConfirm={(uid) => { clearPreview(); onPickXpCard(uid); }}
          cardNote={(card) => quizXpNote(run, card.uid)}
          isCardDisabled={(card) => !canPickQuizXpCard(run, card.uid)}
          hidden={xpListHidden} onToggleHidden={() => setXpListHidden((value) => !value)} />
      </div>
    )}
    </>
  );
}

function CoinShopScreen({
  run,
  notice,
  onBuy,
  onContinue,
  curseTrade,
  curseReceipt,
  onCursedTrade,
}: {
  run: RunState;
  notice: string | null;
  onBuy: (action: CoinShopAction) => void;
  onContinue: () => void;
  curseTrade?: string;
  curseReceipt?: string;
  onCursedTrade: () => void;
}) {
  const [shopTools] = useState<ToolId[]>(() => pickShopTools((run.mapSeed ?? 0) + run.visitedNodeIds.length * 31 + 7));
  const offeredRelic = pickAvailableRelic(run, run.visitedNodeIds.length * 17 + 5);
  const shopCards = pickShopCards(run);
  const cardServiceUsed = hasUsedShopCardService(run);
  const canUseCardService = !cardServiceUsed && run.reconCoins >= SHOP_CARD_COST;
  const [transformMode, setTransformMode] = useState(false);
  const [confirmation, setConfirmation] = useState<{ action: CoinShopAction; name: string; price: number; effect: string }>();
  const { hoverProps, clearPreview, previewNode } = useCardHoverPreview(
    `${run.deck.length}-${run.reconCoins}`,
  );

  return (
    <main className="db-event-wrap" aria-label="解析コイン闇市">
      <section className="db-result db-result--wide db-hub">
        <div className="db-hub__head">
          <div>
            <h2 className="db-result__title">闇市</h2>
            <p className="db-muted" style={{ margin: '2px 0 0' }}>
              所持コイン: <GameIcon name="coin" /> {run.reconCoins} 枚（入手：戦闘ドロップ・強敵撃破+1・データキャッシュ・弱点ノート復習）
            </p>
          </div>
          <button type="button" className="db-btn db-btn--end" onClick={onContinue}>
            闇市を出る
          </button>
        </div>

        {notice && <p className={`db-notice${notice.startsWith('浄化完了') ? ' db-curse-cleansed' : ''}`} role="status">{notice}</p>}
        {run.tutorial && <TutorialHintBanner kind="shop" nodeId={run.currentNodeId} />}
        {curseTrade && <button type="button" className="db-btn db-curse-warning" onClick={onCursedTrade}>封印取引 · {curseTrade}</button>}
        {curseReceipt && <p className="db-curse-warning" role="status">{curseReceipt}</p>}

        <h3 className="db-hub__sub">回復・ツール・レリック</h3>
        <div className="db-codex-grid" style={{ marginBottom: 14 }}>
          <button
            type="button"
            className="db-evo-card"
            disabled={run.reconCoins < 1 || run.hp >= run.maxHp}
            onClick={() => setConfirmation({ action: { type: 'heal' }, name: '緊急回線修復', price: 1, effect: `HPを${Math.min(12, run.maxHp - run.hp)}回復します。` })}
          >
            <div className="db-evo-card__head">
              <span className="db-evo-card__icon"><GameIcon name="heal" /></span>
              <span className="db-evo-card__cost"><GameIcon name="coin" /> 1枚</span>
            </div>
            <div className="db-evo-card__name">緊急回線修復 (HP +12)</div>
            <div className="db-evo-card__text">
              {run.hp >= run.maxHp ? 'HPは満タンです' : run.reconCoins < 1 ? 'コイン不足' : `購入 · 現在 HP ${run.hp} / ${run.maxHp}`}
            </div>
          </button>

          {shopTools.map((toolId) => {
            const t = TOOL_DEFINITIONS[toolId];
            return (
              <button
                key={toolId}
                type="button"
                className="db-evo-card"
                disabled={run.reconCoins < 1 || run.tools.length >= getToolLimit(run)}
                onClick={() => setConfirmation({ action: { type: 'tool', toolId }, name: t.name, price: 1, effect: t.description })}
              >
                <div className="db-evo-card__head">
                  <span className="db-evo-card__icon"><GameIcon name={t.icon} /></span>
                  <span className="db-evo-card__cost"><GameIcon name="coin" /> 1枚</span>
                </div>
                <div className="db-evo-card__name">{t.name}（常備ツール）</div>
                <div className="db-evo-card__text">
                  {t.description}<br />{run.tools.length >= getToolLimit(run) ? '所持枠がいっぱいです' : run.reconCoins < 1 ? 'コイン不足' : '購入'}
                </div>
              </button>
            );
          })}

          {offeredRelic && (
            <button
              type="button"
              className="db-evo-card db-evo-card--elite"
              disabled={run.reconCoins < 3}
              onClick={() => setConfirmation({ action: { type: 'relic', relicId: offeredRelic }, name: RELIC_DEFINITIONS[offeredRelic].name, price: 3, effect: RELIC_DEFINITIONS[offeredRelic].description })}
            >
              <div className="db-evo-card__head">
                <span className="db-evo-card__icon"><RelicIcon id={offeredRelic} size={32} /></span>
                <span className="db-evo-card__cost"><GameIcon name="coin" /> 3枚</span>
              </div>
              <div className="db-evo-card__name">{RELIC_DEFINITIONS[offeredRelic].name}</div>
              <div className="db-evo-card__text">
                {RELIC_DEFINITIONS[offeredRelic].description}<br />{run.reconCoins < 3 ? 'コイン不足' : '購入'}
              </div>
            </button>
          )}
        </div>

        <h3 className="db-hub__sub">カード購入・変換 · どちらか1回 · 解析コイン{SHOP_CARD_COST}枚</h3>
        {cardServiceUsed ? <p className="db-muted">この闇市ではカード購入・変換を利用済みです。</p> : (
          <div className="db-card-pick-grid">
            {shopCards.map((defId) => {
              const def = getCardDefinition(defId);
              const shopCard: CardInstance = { uid: `shop-${defId}`, defId, level: 1, xp: 0 };
              return (
                <button
                  key={defId}
                  type="button"
                  className={`${cardTileClass(shopCard)} db-card--pick`}
                  disabled={!canUseCardService}
                  onClick={() => setConfirmation({ action: { type: 'card', defId }, name: def.name, price: SHOP_CARD_COST, effect: def.levels[1].text })}
                  {...hoverProps(shopCard)}
                >
                  <CardFace card={shopCard} />
                  <span className={`db-card__action-tag ${canUseCardService ? 'db-card__action-tag--buy' : 'db-card__action-tag--muted'}`}>
                    <GameIcon name="coin" /> {canUseCardService ? `${SHOP_CARD_COST}枚で購入` : 'コイン不足'}
                  </span>
                </button>
              );
            })}
          </div>
        )}
        <details className="db-shop-services">
        <summary>カードを削除・変換する</summary>
        <div className="db-hub__head">
          <h3 className="db-hub__sub">
            {transformMode && !cardServiceUsed ? '変換するカードを選択 · 同じレアリティの別カードをLv.1で入手'
              : `解析コイン2枚で不要カードを削除（デッキ ${run.deck.length}枚）`}
          </h3>
          {!cardServiceUsed && (
            <button type="button" className="db-btn db-btn--ghost" aria-pressed={transformMode}
              onClick={() => { playSound('uiTab'); setTransformMode(!transformMode); }}>
              {transformMode ? 'カード削除に戻る' : 'カード変換を選ぶ'}
            </button>
          )}
        </div>
        <div className="db-card-pick-grid">
          {run.deck.map((card) => {
            const stats = getCardStats(card);
            const transforming = transformMode && !cardServiceUsed;
            const disabled = transforming ? !canUseCardService || isCurse(card.defId) : run.reconCoins < 2 || !canRemoveCard(run, card.uid);
            return (
              <button
                key={card.uid}
                type="button"
                className={`${cardTileClass(card)} db-card--pick${transforming ? '' : ' db-card--pick-danger'}`}
                disabled={disabled}
                onClick={() => {
                  clearPreview();
                  setConfirmation({ action: { type: transforming ? 'transform' : 'remove', cardUid: card.uid }, name: stats.name,
                    price: transforming ? SHOP_CARD_COST : 2, effect: transforming ? '同じレアリティの別カードをLv.1で獲得します。元のカードと改造は失われます。' : 'このカードをデッキから除きます。' });
                }}
                {...hoverProps(card)}
              >
                <CardFace card={card} />
                <span className={`db-card__action-tag ${disabled ? 'db-card__action-tag--muted' : transforming ? 'db-card__action-tag--buy' : 'db-card__action-tag--danger'}`}>
                  <GameIcon name={isCurse(card.defId) ? 'detect' : transforming ? 'evolve' : 'trash'} />
                  {transforming
                    ? (isCurse(card.defId) ? '呪いは変換不可' : `${SHOP_CARD_COST}枚で変換`)
                    : '2枚で削除'}
                </span>
                {transforming && card.injection && (
                  <span className="db-card__action-note">※改造は失われます</span>
                )}
              </button>
            );
          })}
        </div>
        </details>
      </section>
      {confirmation && <GameDialog label={confirmation.name} onClose={() => setConfirmation(undefined)}>
        <h2>{confirmation.name}</h2>
        <p><EffectText text={confirmation.effect} /></p>
        <p>支払い {confirmation.price}枚 · 残り {run.reconCoins - confirmation.price}枚</p>
        <div className="db-result__actions">
          <button type="button" className="db-btn db-btn--ghost" onClick={() => setConfirmation(undefined)}>キャンセル</button>
          <button type="button" className="db-btn db-btn--end" onClick={() => { onBuy(confirmation.action); setConfirmation(undefined); }}>
            {confirmation.action.type === 'remove' ? '削除する' : confirmation.action.type === 'transform' ? '変換する' : '購入する'}
          </button>
        </div>
      </GameDialog>}
      {!confirmation && previewNode}
    </main>
  );
}


/** 初期ビルドごとの枠の色(ミッション選択画面のカードと同じ考え方) */
const LOADOUT_ACCENT: Record<LoadoutId, 'green' | 'red' | 'cyan' | 'amber'> = {
  balanced: 'green',
  red_team: 'red',
  blue_team: 'cyan',
  thermal_ops: 'amber',
};

function RunSetupScreen({
  initialLoadout,
  initialSecurityLevel,
  initialQuizDifficulty,
  onDeploy,
  onStartTutorialTrial,
  onForbiddenPreview,
  onDefeatPreview,
  onEndingPreview,
  onMotionPreview,
  onGameOverPreview,
  onBack,
}: {
  initialLoadout: LoadoutId;
  initialSecurityLevel: number;
  initialQuizDifficulty: QuizDifficultyMode;
  onDeploy: (loadoutId: LoadoutId, securityLevel: number, quizDifficulty: QuizDifficultyMode) => void;
  onStartTutorialTrial: () => void;
  onForbiddenPreview?: (loadoutId: LoadoutId, securityLevel: number, start: ForbiddenPreviewStart, previewAwakening?: boolean) => void;
  onDefeatPreview?: () => void;
  onEndingPreview?: () => void;
  onMotionPreview?: () => void;
  onGameOverPreview?: (beast: boolean) => void;
  onBack: () => void;
}) {
  const [loadoutId, setLoadoutId] = useState<LoadoutId>(initialLoadout);
  const [secLevel, setSecLevel] = useState<number>(initialSecurityLevel);
  const [quizDifficulty, setQuizDifficulty] = useState<QuizDifficultyMode>(initialQuizDifficulty);
  const [previewStart, setPreviewStart] = useState<ForbiddenPreviewStart>('normal');
  const activeSec = SECURITY_LEVELS[secLevel] ?? SECURITY_LEVELS[0];
  const activeQuizMode = QUIZ_DIFFICULTY_MODES.find((m) => m.id === quizDifficulty) ?? QUIZ_DIFFICULTY_MODES[0];

  return (
    <main className="db-setup" aria-label="出撃構成の選択">
      <div className="db-setup__overlay" aria-hidden="true" />
      <div className="db-setup__inner">
        <header className="db-setup__hero">
          <div>
            <div className="db-setup__code">// OPERATION_BRIEFING :: DECK_BREACH</div>
            <h2 className="db-setup__title">{onForbiddenPreview ? 'ACT 04 // 開発用確認' : 'LOADOUT SELECT'}</h2>
            <p className="db-setup__sub">{onForbiddenPreview
              ? 'オペレーター、難易度、開始形態を選んでBEAST戦を確認する。手札の初期シードは固定。'
              : '初期ビルド(オペレーター)と難易度を選んで出撃する。'}</p>
          </div>
          {onForbiddenPreview && (
            <button type="button" className="db-setup__back"
              onClick={() => onForbiddenPreview(loadoutId, secLevel, 'crimson', true)}>覚醒演出を試す</button>
          )}
          <button type="button" className="db-setup__back" onClick={() => { playSound('uiCancel'); onBack(); }}>
            <span aria-hidden="true">←</span> {onForbiddenPreview ? '通常モードへ戻る' : 'タイトルへ戻る'}
          </button>
        </header>

        <div className="db-setup__label">01 // 初期ビルド(オペレーター)</div>
        <div className="db-setup__grid">
          {ALL_LOADOUT_IDS.map((id, index) => {
            const def = LOADOUT_DEFINITIONS[id];
            const selected = loadoutId === id;
            const relicNames = def.relics.map((r) => RELIC_DEFINITIONS[r].name).join(' / ');
            const toolNames = def.tools.map((t) => TOOL_DEFINITIONS[t].name).join(' / ');
            return (
              <button
                key={id}
                type="button"
                aria-pressed={selected}
                className={`db-setup-op db-setup-op--${LOADOUT_ACCENT[id]}${selected ? ' db-setup-op--selected' : ''}`}
                style={{ animationDelay: `${index * 60}ms` }}
                onClick={() => {
                  playSound('click');
                  setLoadoutId(id);
                }}
              >
                <span className="db-setup-op__corner db-setup-op__corner--tl" aria-hidden="true" />
                <span className="db-setup-op__corner db-setup-op__corner--tr" aria-hidden="true" />
                <span className="db-setup-op__corner db-setup-op__corner--bl" aria-hidden="true" />
                <span className="db-setup-op__corner db-setup-op__corner--br" aria-hidden="true" />
                <span className="db-setup-op__head">
                  <span className="db-setup-op__code">OP-0{index + 1} // {def.tag}</span>
                  {selected && <span className="db-setup-op__badge">SELECTED</span>}
                </span>
                <span className="db-setup-op__portrait">
                  <img
                    src={LOADOUT_PORTRAIT[id]}
                    alt={def.name}
                    width={768}
                    height={330}
                    decoding="async"
                    draggable={false}
                    style={{ objectPosition: `center ${LOADOUT_PORTRAIT_Y[id]}` }}
                  />
                </span>
                <span className="db-setup-op__body">
                  <span className="db-setup-op__name">
                    <GameIcon name={def.icon} /> {def.name}
                  </span>
                  <span className="db-setup-op__desc">{def.description}</span>
                </span>
                <span className="db-setup-op__meta">
                  <span className="db-setup-op__row">
                    <span className="db-setup-op__key">HP</span>
                    <span className="db-setup-op__val">{Math.max(25, def.maxHp - (secLevel >= 3 ? 10 : 0))}</span>
                  </span>
                  <span className="db-setup-op__row">
                    <span className="db-setup-op__key">TOOL</span>
                    <span className="db-setup-op__val">{toolNames}</span>
                  </span>
                  <span className="db-setup-op__row">
                    <span className="db-setup-op__key">RELIC</span>
                    <span className="db-setup-op__val">{relicNames || 'なし(汎用デッキ)'}</span>
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="db-setup__options-row">
          <div className="db-setup__option-col">
            <div className="db-setup__label">02 // セキュリティレベル(敵の強さ)</div>
            <div className="db-setup__sec">
              <div className="db-setup__sec-bar" role="radiogroup" aria-label="セキュリティレベル">
                {SECURITY_LEVELS.map((info) => (
                  <button
                    key={info.level}
                    type="button"
                    role="radio"
                    aria-checked={secLevel === info.level}
                    className={`db-setup__sec-pill${secLevel === info.level ? ' db-setup__sec-pill--active' : ''}${info.level >= 3 ? ' db-setup__sec-pill--hot' : ''}`}
                    onClick={() => {
                      playSound('click');
                      setSecLevel(info.level);
                    }}
                  >
                    {info.label}
                  </button>
                ))}
              </div>
              <p className="db-setup__sec-desc">
                <span className="db-setup__sec-tag">THREAT</span> {activeSec.summary}
              </p>
            </div>
          </div>

          <div className="db-setup__option-col">
            <div className="db-setup__label">03 // セキュリティ問題の難易度</div>
            <div className="db-setup__sec">
              <div className="db-setup__sec-bar" role="radiogroup" aria-label="セキュリティ問題の難易度">
                {QUIZ_DIFFICULTY_MODES.map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    role="radio"
                    aria-checked={quizDifficulty === mode.id}
                    className={`db-setup__sec-pill${quizDifficulty === mode.id ? ' db-setup__sec-pill--active db-setup__sec-pill--quiz-active' : ''}${mode.id === 'advanced' ? ' db-setup__sec-pill--hot' : ''}`}
                    onClick={() => {
                      playSound('click');
                      setQuizDifficulty(mode.id);
                    }}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
              <p className="db-setup__sec-desc">
                <span className="db-setup__sec-tag">QUIZ</span> {activeQuizMode.summary}
              </p>
            </div>
          </div>
        </div>

        <footer className="db-setup__foot">
          <span className="db-setup__foot-info">
            ENCRYPTED TUNNEL: READY // {LOADOUT_DEFINITIONS[loadoutId].tag} / SEC Lv.{secLevel}
            {onForbiddenPreview ? ` / BEAST HP ${beastMaxHp(secLevel)}` : ` / QUIZ:${activeQuizMode.shortLabel}`}
          </span>
          <div className="db-setup__foot-actions">
            {onForbiddenPreview ? <>
              <VolumeControl channel="BGM" />
              <button type="button" className="db-setup__trial" onClick={onEndingPreview}>エンディングを試す</button>
              <button type="button" className="db-setup__trial" onClick={() => { playSound('click'); onDefeatPreview?.(); }}>撃破演出を試す</button>
              <button type="button" className="db-setup__trial" onClick={() => { playSound('click'); onMotionPreview?.(); }}>戦闘モーションを試す</button>
              {onGameOverPreview && <>
                <button type="button" className="db-setup__trial" onClick={() => { playSound('click'); onGameOverPreview(false); }}>敗北演出を試す（通常戦闘）</button>
                <button type="button" className="db-setup__trial" onClick={() => { playSound('click'); onGameOverPreview(true); }}>敗北演出を試す（BEAST戦）</button>
              </>}
              <label className="db-setup__trial">開始形態{' '}
                <select value={previewStart} onChange={(event) => { playSound('uiTab'); setPreviewStart(event.target.value as ForbiddenPreviewStart); }}>
                  <option value="normal">通常形態（HP満タン）</option>
                  <option value="transition">第二形態への移行直前（HP約50%）</option>
                  <option value="crimson">紅蓮形態（HP50%未満）</option>
                  <option value="final">最終フェーズ（HP25%以下）</option>
                  <option value="one_percent">撃破直前（残りHP 1%）</option>
                </select>
              </label>
              <button type="button" className="db-setup__deploy" onClick={() => onForbiddenPreview(loadoutId, secLevel, previewStart)}>
                BEAST戦を開始
              </button>
            </> : <>
            <button
              type="button"
              className="db-setup__trial"
              onClick={onStartTutorialTrial}
              title="はじめての方向け：操作ガイド付きで弱点攻撃・防御・ボス戦を実戦で学べるチュートリアル"
            >
              チュートリアルをプレイ <span className="db-setup__trial-en">// TUTORIAL</span>
            </button>
            <button type="button" className="db-setup__deploy" onClick={() => onDeploy(loadoutId, secLevel, quizDifficulty)}>
              ▶ この構成で出撃する <span className="db-setup__deploy-en">// DEPLOY</span>
            </button>
            </>}
          </div>
        </footer>
      </div>
    </main>
  );
}

const MYSTERY_TAG_JA: Record<string, string> = {
  'HIGH RISK': 'リスク',
  SAFE: '安全',
  UPGRADE: '強化',
  SUPPLIES: '補給',
  'COST: 1 COIN': 'コイン1枚',
  'TRIM DECK': '削除',
  HEAL: '回復',
};

function MysteryScreen({
  run,
  mysteryView,
  onChoose,
  onContinue,
}: {
  run: RunState;
  mysteryView: MysteryViewState;
  onChoose: (choiceId: string) => void;
  onContinue: () => void;
}) {
  const def = MYSTERY_EVENTS[mysteryView.eventId];
  const [draft, setDraft] = useState<{ eventId: MysteryEventId; choiceId: string } | null>(null);
  const pendingChoiceId = draft?.eventId === mysteryView.eventId ? draft.choiceId : null;
  const pendingChoice = def.choices.find((c) => c.id === pendingChoiceId) ?? null;

  return (
    <main className="db-event-wrap" aria-label="ハプニングイベント">
      <section className="db-event-card db-event-card--quiz db-event-card--mystery">
        <div className="db-event-head">
          <div className="db-event-head__left">
            <h2 className="db-event-heading db-event-heading--mystery">
              <GameIcon name="mystery" /> ハプニングイベント
            </h2>
          </div>
          <span className="db-event-hp">
            HP {run.hp} / {run.maxHp} · <GameIcon name="coin" /> {run.reconCoins}
          </span>
        </div>

        {run.tutorial && <TutorialHintBanner kind="mystery" nodeId={run.currentNodeId} />}

        <div className="db-event-question-box db-event-question-box--mystery">
          <span className="db-mystery-illustration" aria-hidden="true"><GameIcon name={def.icon} /></span>
          <div className="db-mystery-head-copy">
            <p className="db-event-prompt">{def.title}</p>
            <p className="db-mystery-lead">{def.lead}</p>
          </div>
        </div>

        {!mysteryView.summary ? (
          <>
            <p className="db-event-guide">
              {pendingChoice
                ? '下の「この行動を実行」を押して決定してください'
                : '行動を1つ選んで、下の「この行動を実行」を押してください'}
            </p>
            <div className="db-event-choices" role="group" aria-label="ハプニングの選択肢">
              {def.choices.map((c, idx) => {
                const reason = c.id === 'coin_tune' && run.reconCoins < 1
                  ? '解析コインが1枚必要です' : mysteryRestriction(run, def.id, c.id);
                const tag = MYSTERY_TAG_JA[c.riskTag] ?? c.riskTag;
                const isSelected = !reason && pendingChoiceId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`db-event-choice db-mystery-choice--${c.tone}`}
                    aria-pressed={isSelected}
                    disabled={Boolean(reason)}
                    onClick={() => {
                      playSound('click');
                      setDraft({ eventId: mysteryView.eventId, choiceId: c.id });
                    }}
                  >
                    <span className="db-event-choice__num">{idx + 1}</span>
                    <div className="db-event-choice__body">
                      <div className="db-event-choice__head">
                        <span className={`db-mystery-tag db-mystery-tag--${c.tone}`}>{tag}</span>
                        <div className="db-event-choice__title">{c.label}</div>
                      </div>
                      <div className="db-event-choice__desc">
                        {c.description}
                      </div>
                      {reason && (
                        <div className="db-mystery-choice__reason">
                          ※ {reason}
                        </div>
                      )}
                    </div>
                    {reason ? (
                      <span className="db-mystery-choice__locked">選択不可</span>
                    ) : (
                      <span className="db-event-choice__chevron" aria-hidden="true">
                        {isSelected ? '✓' : '›'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div className={`db-event-submit-wrap${pendingChoice ? ' db-event-submit-wrap--ready' : ''}`}>
              <button
                type="button"
                className="db-event-submit"
                disabled={!pendingChoice}
                onClick={() => { if (pendingChoice) onChoose(pendingChoice.id); }}
              >
                <span className="db-event-submit__label">
                  {pendingChoice ? '▶ この行動を実行' : '行動を選んでください'}
                </span>
              </button>
            </div>
          </>
        ) : (
          <>
            <div className={`db-event-feedback db-event-feedback--ok${mysteryView.summary.startsWith('呪いを獲得') ? ' db-curse-warning'
              : mysteryView.summary.startsWith('浄化完了') ? ' db-curse-cleansed' : ''}`} style={{ marginTop: 12 }}>
              <div className="db-event-feedback__badge"><GameIcon name="check" /> 選択結果</div>
              <p style={{ margin: '4px 0 0' }}>{mysteryView.summary}</p>
            </div>
            <div className="db-event-submit-wrap db-event-submit-wrap--ready">
              <button type="button" className="db-event-submit" onClick={onContinue}>
                <span className="db-event-submit__label">▶ 次のマスへ進む</span>
              </button>
            </div>
          </>
        )}
      </section>
    </main>
  );
}

function RestScreen({
  run,
  summary,
  onAction,
  onContinue,
}: {
  run: RunState;
  summary: string | null;
  onAction: (action: RestAction) => void;
  onContinue: () => void;
}) {
  const [mode, setMode] = useState<'menu' | 'upgrade' | 'remove'>('menu');
  const { hoverProps, clearPreview, previewNode } = useCardHoverPreview(`${mode}-${Boolean(summary)}`);
  const healAmt = Math.floor(run.maxHp * REST_HEAL_RATIO) + (run.relics.includes('rebuild') ? 5 : 0);
  const upgradable = restUpgradeCandidates(run);
  // カード即チューニングは、カード一覧を場面全体に重ねて選ぶ(CardUpgradePicker)。目のボタンで隠すと後ろの整備画面が見える
  const [listHidden, setListHidden] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLElement>(null);
  const picking = !summary && mode === 'upgrade' && upgradable.length > 0;
  const covered = picking && !listHidden;
  useLayoutEffect(() => {
    if (stage.current) stage.current.inert = covered;
    if (covered && wrap.current) wrap.current.scrollTop = 0;
  }, [covered]);
  const openUpgrade = () => {
    playSound('click');
    setListHidden(false);
    setMode('upgrade');
  };

  return (
    <main ref={wrap} className={`db-event-wrap${picking ? ' db-event-wrap--upgrade' : ''}${covered ? ' db-event-wrap--picking' : ''}`}
      aria-label="休憩・システム保守">
      <div ref={stage} className="db-rest-stage">
        <section className="db-event-card">
          <div className="db-event-head">
            <div className="db-event-head__left">
              <span className="db-event-pill db-event-pill--type"><GameIcon name="rest" /> SYSTEM MAINTENANCE</span>
              <span className="db-event-pill db-event-pill--step">整備マス</span>
            </div>
            <span className="db-event-hp">
              HP {run.hp} / {run.maxHp}
            </span>
          </div>

          {run.tutorial && <TutorialHintBanner kind="rest" nodeId={run.currentNodeId} />}

          <div className="db-event-question-box">
            <p className="db-event-cat">セーフハウス接続完了</p>
            <p className="db-event-prompt">次の戦いに備えて、1つだけメンテナンスを実行できます。</p>
          </div>

          {summary ? (
            <>
              <div className="db-event-feedback db-event-feedback--ok">
                <div className="db-event-feedback__badge"><GameIcon name="check" /> メンテナンス完了</div>
                <p style={{ margin: '4px 0 0' }}>{summary}</p>
              </div>
              <div className="db-event-submit-wrap db-event-submit-wrap--ready">
                <button type="button" className="db-event-submit" onClick={onContinue}>
                  <span className="db-event-submit__label">▶ 次のマスへ進む</span>
                </button>
              </div>
            </>
          ) : mode !== 'remove' ? (
            <div className="db-rest-grid">
              <button
                type="button"
                className="db-evo-card"
                disabled={run.hp >= run.maxHp}
                onClick={() => onAction({ type: 'heal' })}
              >
                <div className="db-evo-card__head">
                  <span className="db-evo-card__icon"><GameIcon name="heal" /></span>
                  <span className="db-evo-card__cost">{run.hp >= run.maxHp ? 'HP満タン' : `HP +${healAmt}`}</span>
                </div>
                <div className="db-evo-card__name">回線メンテ（大幅回復）</div>
                <div className="db-evo-card__text">
                  {run.hp >= run.maxHp
                    ? `HPはすでに満タンです（${run.hp}/${run.maxHp}）。別のメンテナンスを選んでください。`
                    : `最大HPの35%を回復する（${run.hp} → ${Math.min(run.maxHp, run.hp + healAmt)}）。`}
                </div>
              </button>

              <button
                type="button"
                className="db-evo-card db-evo-card--elite"
                disabled={upgradable.length === 0}
                onClick={openUpgrade}
              >
                <div className="db-evo-card__head">
                  <span className="db-evo-card__icon"><GameIcon name="upgrade" /></span>
                  <span className="db-evo-card__cost">即LvUP / 進化</span>
                </div>
                <div className="db-evo-card__name">カード即チューニング</div>
                <div className="db-evo-card__text">
                  好きなカード1枚を即座に次のレベルへ強化（Lv.2なら即Lv.3分岐進化）。
                </div>
              </button>

              <button
                type="button"
                className="db-evo-card"
                disabled={run.deck.length <= 1}
                onClick={() => {
                  playSound('click');
                  setMode('remove');
                }}
              >
                <div className="db-evo-card__head">
                  <span className="db-evo-card__icon"><GameIcon name="trash" /></span>
                  <span className="db-evo-card__cost">デッキ圧縮</span>
                </div>
                <div className="db-evo-card__name">不要カード削除</div>
                <div className="db-evo-card__text">
                  デッキから不要なカードを1枚削除して、主力カードを引きやすくする。
                </div>
              </button>
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span className="db-muted">削除するカードを1枚選択:</span>
                <button
                  type="button"
                  className="db-btn db-btn--ghost"
                  onClick={() => {
                    playSound('uiCancel');
                    clearPreview();
                    setMode('menu');
                  }}
                >
                  ← 戻る
                </button>
              </div>
              <div className="db-card-pick-grid">
                {run.deck.map((card) => (
                  <button
                    key={card.uid}
                    type="button"
                    className={`${cardTileClass(card)} db-card--pick db-card--pick-danger`}
                    onClick={() => {
                      clearPreview();
                      onAction({ type: 'remove', cardUid: card.uid });
                    }}
                    {...hoverProps(card)}
                  >
                    <CardFace card={card} />
                    <span className="db-card__action-tag db-card__action-tag--danger">
                      <GameIcon name="trash" /> このカードを削除
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
      {picking && <CardUpgradePicker
        title={<><GameIcon name="upgrade" /> カード即チューニング</>}
        description="強化するカードを1枚選んでください。Lv.1 は Lv.2 に、Lv.2 は Lv.3 になって分岐進化を選べます。"
        cards={upgradable}
        getPreview={(uid) => restUpgradePreview(run, uid)}
        confirmLabel={(preview) => `Lv.${preview.after[0].level} に強化する`}
        onConfirm={(uid) => onAction({ type: 'upgrade', cardUid: uid })}
        headerAction={{ label: '← 戻る', sub: '別のメンテナンスを選ぶ', onClick: () => setMode('menu') }}
        hidden={listHidden} onToggleHidden={() => setListHidden((value) => !value)} />}
      {previewNode}
    </main>
  );
}
