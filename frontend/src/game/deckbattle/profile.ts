// デッキ構築ローグライトの永続プロフィール(図鑑・弱点ノート・戦績・実績)。
// localStorage が使えない環境(Node テスト等)でも安全に動作する。
import { getQuizQuestionsByType, type DeckQuizQuestion } from '../data/securityLearningData';
import { DEEP_QUESTIONS } from './deepQuestions';
import { ZERO_QUESTIONS } from './zeroQuestions';
import { CARD_DEFINITIONS, REWARD_CARD_IDS } from './cards';
import { ENEMY_DEFINITIONS } from './enemies';
import type { BattleState, RunState } from './types';
import { evaluateAchievements, newlyUnlocked } from './achievements';
import { isOfficialRun } from './runRecord';

// 実績の定義と判定は achievements.ts にまとめてある(以前の import 先のまま使えるように、ここからも出す)
export { ACHIEVEMENTS, type AchievementDef } from './achievements';

export const DECK_PROFILE_STORAGE_KEY = 'cyber_mystery_deck_profile_v1';
export const MAX_BONUS_START_COINS = 3;

export interface DeckProfileStats {
  runsPlayed: number;
  runsWon: number;
  elitesDefeated: number;
  maxEventStreak: number;
  totalQuizCorrect: number;
  reviewsCleared: number;
}

export interface DeckProfile {
  seenCardIds: string[];
  unlockedBranches: string[];
  seenEnemyIds: string[];
  wrongQuestionIds: string[];
  bonusStartCoins: number;
  stats: DeckProfileStats;
  achievements: string[];
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function createEmptyProfile(): DeckProfile {
  return {
    seenCardIds: ['ssh_brute', 'firewall', 'port_scan', 'session_hijack'],
    unlockedBranches: [],
    seenEnemyIds: [],
    wrongQuestionIds: [],
    bonusStartCoins: 0,
    stats: {
      runsPlayed: 0,
      runsWon: 0,
      elitesDefeated: 0,
      maxEventStreak: 0,
      totalQuizCorrect: 0,
      reviewsCleared: 0,
    },
    achievements: [],
  };
}

export function loadDeckProfile(storage: StorageLike | null = getDefaultStorage()): DeckProfile {
  const base = createEmptyProfile();
  if (!storage) return base;
  try {
    const raw = storage.getItem(DECK_PROFILE_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<DeckProfile>;
    return {
      seenCardIds: Array.isArray(parsed.seenCardIds) ? parsed.seenCardIds : base.seenCardIds,
      unlockedBranches: Array.isArray(parsed.unlockedBranches) ? parsed.unlockedBranches : [],
      seenEnemyIds: Array.isArray(parsed.seenEnemyIds) ? parsed.seenEnemyIds : [],
      wrongQuestionIds: Array.isArray(parsed.wrongQuestionIds) ? parsed.wrongQuestionIds : [],
      bonusStartCoins: typeof parsed.bonusStartCoins === 'number' ? Math.max(0, parsed.bonusStartCoins) : 0,
      stats: { ...base.stats, ...(parsed.stats ?? {}) },
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
    };
  } catch {
    return base;
  }
}

type ProfileSaveListener = (profile: DeckProfile) => void;
let profileSaveListener: ProfileSaveListener | null = null;

/** カード基地が保存されたときに呼ばれる関数を登録する(サーバーへの保存 playerSync.ts が使う) */
export function setProfileSaveListener(listener: ProfileSaveListener | null): void {
  profileSaveListener = listener;
}

type AchievementUnlockListener = (ids: string[]) => void;
let achievementUnlockListener: AchievementUnlockListener | null = null;

/** 実績が新しく解除されて保存されたときに呼ばれる関数を登録する(解除通知が使う) */
export function setAchievementUnlockListener(listener: AchievementUnlockListener | null): void {
  achievementUnlockListener = listener;
}

function readSavedAchievements(storage: StorageLike): string[] {
  try {
    const parsed = JSON.parse(storage.getItem(DECK_PROFILE_STORAGE_KEY) ?? 'null') as Partial<DeckProfile> | null;
    return Array.isArray(parsed?.achievements) ? parsed.achievements : [];
  } catch {
    return [];
  }
}

/**
 * カード基地をブラウザに保存する。silent でなければ、登録した関数にも知らせる(サーバーへ送られる)。
 * 保存できたときだけ、前に保存されていた内容になかった実績を解除通知へ知らせる。
 * silent の保存(サーバーから読み込んだ内容)と、announce: false の保存(過去の記録からの一括解除)は知らせない。
 * 戻り値はブラウザに保存できたかどうか。
 */
export function saveDeckProfile(
  profile: DeckProfile,
  storage: StorageLike | null = getDefaultStorage(),
  options: { silent?: boolean; announce?: boolean } = {},
): boolean {
  let saved = false;
  let unlocked: string[] = [];
  if (storage) {
    try {
      const before = readSavedAchievements(storage);
      storage.setItem(DECK_PROFILE_STORAGE_KEY, JSON.stringify(profile));
      saved = true;
      unlocked = newlyUnlocked(before, profile.achievements);
    } catch {
      // ストレージ容量超過や無効環境では無視する
    }
  }
  if (!options.silent) profileSaveListener?.(profile);
  if (saved && !options.silent && options.announce !== false && unlocked.length) achievementUnlockListener?.(unlocked);
  return saved;
}

function uniqueAdd(list: string[], items: string[]): string[] {
  const set = new Set(list);
  for (const item of items) set.add(item);
  return [...set];
}

/** ラン中のカード・敵を図鑑に登録する */
export function recordDiscovery(profile: DeckProfile, cardIds: string[], enemyIds: string[]): DeckProfile {
  const validCards = cardIds.filter((id) => Boolean(CARD_DEFINITIONS[id]) && !CARD_DEFINITIONS[id].unplayable);
  const validEnemies = enemyIds.filter((id) => Boolean(ENEMY_DEFINITIONS[id]));
  return evaluateAchievements({
    ...profile,
    seenCardIds: uniqueAdd(profile.seenCardIds, validCards),
    seenEnemyIds: uniqueAdd(profile.seenEnemyIds, validEnemies),
  });
}

/**
 * 試作用: 全カード・全Lv.3進化先・全敵を図鑑に載せた「表示用」のカード基地を返す。
 * 保存してはいけない(実績の条件を満たしてしまい、サーバーの記録にも残るため)。実績もここでは解除しない。
 */
export function unlockAllCodexEntries(profile: DeckProfile): DeckProfile {
  const allBranches = REWARD_CARD_IDS.flatMap((id) => CARD_DEFINITIONS[id].branches.map((b) => b.id));
  const allEnemies = Object.keys(ENEMY_DEFINITIONS);
  return {
    ...profile,
    seenCardIds: uniqueAdd(profile.seenCardIds, REWARD_CARD_IDS),
    unlockedBranches: uniqueAdd(profile.unlockedBranches, allBranches),
    seenEnemyIds: uniqueAdd(profile.seenEnemyIds, allEnemies),
  };
}

/** 進化先解放を記録する */
export function recordEvolutionUnlocked(profile: DeckProfile, branchId: string): DeckProfile {
  return evaluateAchievements({
    ...profile,
    unlockedBranches: uniqueAdd(profile.unlockedBranches, [branchId]),
  });
}

/** 記録の対象外のラン(試用高速成長)でクイズを間違えたとき:戦績・実績には数えず、弱点ノートにだけ載せる */
export function recordQuizMistake(profile: DeckProfile, questionId: string): DeckProfile {
  return { ...profile, wrongQuestionIds: uniqueAdd(profile.wrongQuestionIds, [questionId]) };
}

/** イベントクイズの回答結果を戦績・弱点ノートに記録する */
export function recordQuizOutcome(profile: DeckProfile, questionId: string, isCorrect: boolean, streak: number): DeckProfile {
  const wrongQuestionIds = isCorrect
    ? profile.wrongQuestionIds
    : uniqueAdd(profile.wrongQuestionIds, [questionId]);
  const nextStats: DeckProfileStats = {
    ...profile.stats,
    totalQuizCorrect: profile.stats.totalQuizCorrect + (isCorrect ? 1 : 0),
    maxEventStreak: isCorrect ? Math.max(profile.stats.maxEventStreak, streak) : profile.stats.maxEventStreak,
  };
  return evaluateAchievements({
    ...profile,
    wrongQuestionIds,
    stats: nextStats,
  });
}

/** エリート撃破を記録する */
export function recordEliteDefeat(profile: DeckProfile): DeckProfile {
  return evaluateAchievements({
    ...profile,
    stats: { ...profile.stats, elitesDefeated: profile.stats.elitesDefeated + 1 },
  });
}

/** ラン終了(勝利/敗北)を戦績に記録する */
export function recordRunResult(profile: DeckProfile, run: RunState): DeckProfile {
  // チュートリアル(練習)と試用高速成長のランは、挑戦回数・クリア回数・実績に数えない
  if (!isOfficialRun(run)) return profile;
  if (run.status === 'playing') return profile;
  const cardIds = run.deck.filter((card) => !CARD_DEFINITIONS[card.defId]?.unplayable).map((card) => card.defId);
  const branches = run.deck.map((c) => c.branchId).filter((b): b is string => Boolean(b));
  return evaluateAchievements({
    ...profile,
    seenCardIds: uniqueAdd(profile.seenCardIds, cardIds),
    unlockedBranches: uniqueAdd(profile.unlockedBranches, branches),
    stats: {
      ...profile.stats,
      runsPlayed: profile.stats.runsPlayed + 1,
      runsWon: profile.stats.runsWon + (run.status === 'won' ? 1 : 0),
    },
  }, { type: 'runEnd', run });
}

/**
 * ランの状態が変わったときの実績判定(レリックの数・ACT の到達・進化など)。何も解除されなければ同じ profile を返す。
 * チュートリアルと試用高速成長のランは判定しない
 */
export function recordRunAchievements(profile: DeckProfile, run: RunState): DeckProfile {
  if (!isOfficialRun(run)) return profile;
  return evaluateAchievements(profile, { type: 'run', run });
}

/**
 * 戦闘が終わったときの実績判定。before は戦闘の前のラン(どのマスの戦闘か)、after は結果を反映したあとのラン。
 * 戦闘中の記録(battle.feats)の無い古いセーブの戦闘では、その記録を使う実績は解除しない
 */
export function recordBattleAchievements(profile: DeckProfile, before: RunState, battle: BattleState, after?: RunState): DeckProfile {
  if (!isOfficialRun(before)) return profile;
  return evaluateAchievements(profile, { type: 'battle', run: before, battle, after });
}

/** 弱点ノートで復習クイズに正解したときの処理(リストから外し、次回開始コイン+1) */
export function resolveWeaknessReview(profile: DeckProfile, questionId: string, isCorrect: boolean): DeckProfile {
  if (!isCorrect) return profile;
  const wrongQuestionIds = profile.wrongQuestionIds.filter((id) => id !== questionId);
  const bonusStartCoins = Math.min(MAX_BONUS_START_COINS, profile.bonusStartCoins + 1);
  return evaluateAchievements({
    ...profile,
    wrongQuestionIds,
    bonusStartCoins,
    stats: {
      ...profile.stats,
      reviewsCleared: profile.stats.reviewsCleared + 1,
    },
  });
}

/** ラン開始時に次回開始コインボーナスを消費して受け取る */
export function consumeBonusStartCoins(profile: DeckProfile): { profile: DeckProfile; coins: number } {
  return {
    profile: { ...profile, bonusStartCoins: 0 },
    coins: profile.bonusStartCoins,
  };
}

/** 問題ID一覧から弱点ノートの問題データを取得する */
export function getWeaknessQuestions(wrongQuestionIds: string[]): DeckQuizQuestion[] {
  if (wrongQuestionIds.length === 0) return [];
  const all = [...getQuizQuestionsByType('TYPE A'), ...getQuizQuestionsByType('TYPE B'), ...DEEP_QUESTIONS, ...ZERO_QUESTIONS];
  const byId = new Map(all.map((q) => [q.id, q]));
  return wrongQuestionIds.map((id) => byId.get(id)).filter((q): q is DeckQuizQuestion => Boolean(q));
}
