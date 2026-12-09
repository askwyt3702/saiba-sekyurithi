// 実績の定義と解除判定。実績を足すときは ACHIEVEMENTS に1件足すだけでよい(画面・通知・保存はこの定義を読む)。
// 画面に依存しない純粋な関数だけを置く。カード基地(DeckProfile)の読み書きは profile.ts が行う。
import type { GameIconName } from './icons';
import type { DeckProfile } from './profile';
import type { RunState } from './types';

/** レアリティ(低い順) */
export const ACHIEVEMENT_RARITIES = ['bronze', 'silver', 'gold', 'platinum', 'legendary'] as const;
export type AchievementRarity = (typeof ACHIEVEMENT_RARITIES)[number];

export const RARITY_LABEL: Record<AchievementRarity, string> = {
  bronze: 'BRONZE',
  silver: 'SILVER',
  gold: 'GOLD',
  platinum: 'PLATINUM',
  legendary: 'LEGENDARY',
};

/** レアリティの段数(1〜5)。画面では◆の数で出す(色が見分けにくくても分かるように) */
export const RARITY_TIER: Record<AchievementRarity, number> = { bronze: 1, silver: 2, gold: 3, platinum: 4, legendary: 5 };

/** 画面のカテゴリ(並び順もこの順) */
export const ACHIEVEMENT_CATEGORIES = ['progress', 'combat', 'character', 'deck', 'knowledge', 'challenge', 'hidden'] as const;
export type AchievementCategory = (typeof ACHIEVEMENT_CATEGORIES)[number];

export const CATEGORY_LABEL: Record<AchievementCategory, string> = {
  progress: '攻略',
  combat: '戦闘',
  character: 'キャラクター',
  deck: 'デッキ構築',
  knowledge: '探索・知識',
  challenge: '挑戦',
  hidden: '隠し',
};

/**
 * 判定のきっかけ。
 * - 省略: カード基地(戦績・図鑑)が変わったとき。カード基地だけで決まる条件は、いつ判定しても同じ結果になる
 * - runEnd: 正式なランが終わったとき(勝利・敗北・リタイア)
 */
export type AchievementEvent = { type: 'runEnd'; run: RunState };

export interface AchievementContext {
  profile: DeckProfile;
  event?: AchievementEvent;
}

export interface AchievementProgress {
  current: number;
  target: number;
}

export interface AchievementDef {
  /** 保存に使うID。一度出したら変えない */
  id: string;
  icon: GameIconName;
  title: string;
  /** 解除条件(画面と通知に出す) */
  description: string;
  rarity: AchievementRarity;
  category: AchievementCategory;
  /** 隠し実績。解除するまで名前・条件・レアリティ・アイコンを出さない */
  hidden?: boolean;
  /** 解除条件 */
  unlocked: (context: AchievementContext) => boolean;
  /** 記録から正確に数えられる累計の実績だけ、現在値と目標値を返す(推測した値は返さない) */
  progress?: (profile: DeckProfile) => AchievementProgress;
  /**
   * 過去のランから遡って解除するときの判定。正式なランと確かめられた記録だけが渡される。
   * カード基地だけで決まる条件(unlocked が event を見ない)には要らない。
   */
  fromHistory?: (run: RunState) => boolean;
}

/** ACT 2 のボスを倒して ACT 3 以降へ進んでいた(以前からの判定をそのまま使う) */
function passedAct2(run: RunState): boolean {
  return run.act === 3 || run.act === 4 ||
    (run.act === 2 && (run.status === 'won' || run.intermission?.fromAct === 2));
}

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  {
    id: 'first_clear', icon: 'trophy', title: 'ボス撃破', description: 'ランを最後まで進め、最上階のボスを倒す。',
    rarity: 'silver', category: 'progress',
    unlocked: ({ profile }) => profile.stats.runsWon >= 1,
  },
  {
    id: 'act2_clear', icon: 'trophy', title: '深層ネットワーク突破', description: 'ACT 2のボスを倒す。',
    rarity: 'bronze', category: 'progress',
    unlocked: ({ event }) => event?.type === 'runEnd' && passedAct2(event.run),
    fromHistory: passedAct2,
  },
  {
    id: 'elite_slayer', icon: 'elite', title: '強敵突破', description: 'エリートを撃破する。',
    rarity: 'bronze', category: 'combat',
    unlocked: ({ profile }) => profile.stats.elitesDefeated >= 1,
  },
  {
    id: 'quiz_streak_3', icon: 'brain', title: '連続診断パーフェクト', description: 'イベントマスの連続クイズで3問連続正解を達成する。',
    rarity: 'bronze', category: 'knowledge',
    unlocked: ({ profile }) => profile.stats.maxEventStreak >= 3,
  },
  {
    id: 'evo_collector', icon: 'evolve', title: '進化の探求者', description: 'Lv.3 進化先を累計5種類以上解放する。',
    rarity: 'bronze', category: 'deck',
    unlocked: ({ profile }) => profile.unlockedBranches.length >= 5,
    progress: (profile) => ({ current: profile.unlockedBranches.length, target: 5 }),
  },
  {
    id: 'card_collector', icon: 'layers', title: 'ツール収集家', description: 'カードを累計12種類以上図鑑に登録する。',
    rarity: 'bronze', category: 'deck',
    unlocked: ({ profile }) => profile.seenCardIds.length >= 12,
    progress: (profile) => ({ current: profile.seenCardIds.length, target: 12 }),
  },
  {
    id: 'weakness_cleared', icon: 'book', title: '弱点克服', description: 'ホームの弱点ノートで復習クイズに1問以上正解する。',
    rarity: 'bronze', category: 'knowledge',
    unlocked: ({ profile }) => profile.stats.reviewsCleared >= 1,
  },
];

const BY_ID = new Map(ACHIEVEMENTS.map((def) => [def.id, def]));

export function findAchievement(id: string, defs: readonly AchievementDef[] = ACHIEVEMENTS): AchievementDef | undefined {
  return defs === ACHIEVEMENTS ? BY_ID.get(id) : defs.find((def) => def.id === id);
}

/**
 * 条件を満たした実績を解除済みに足す。何度呼んでも同じ結果になり、解除済みの実績は取り消さない
 * (定義から消えた古いIDも、保存されていればそのまま残す)。
 */
export function evaluateAchievements(
  profile: DeckProfile,
  event?: AchievementEvent,
  defs: readonly AchievementDef[] = ACHIEVEMENTS,
): DeckProfile {
  const owned = new Set(profile.achievements);
  const added = defs.filter((def) => !owned.has(def.id) && def.unlocked({ profile, event })).map((def) => def.id);
  return added.length ? { ...profile, achievements: [...profile.achievements, ...added] } : profile;
}

/**
 * 過去の記録から遡って解除する。カード基地だけで決まる条件と、正式なランと確かめられた過去のランだけを使う
 * (高速成長を使ったか分からない古いランは渡さないこと)。
 */
export function evaluateRetroactiveAchievements(
  profile: DeckProfile,
  verifiedRuns: readonly RunState[],
  defs: readonly AchievementDef[] = ACHIEVEMENTS,
): DeckProfile {
  const base = evaluateAchievements(profile, undefined, defs);
  const owned = new Set(base.achievements);
  const added = defs.filter((def) => !owned.has(def.id) && def.fromHistory && verifiedRuns.some(def.fromHistory)).map((def) => def.id);
  return added.length ? { ...base, achievements: [...base.achievements, ...added] } : base;
}

/** 新しく解除された実績のID(定義にあるものだけ、定義の順) */
export function newlyUnlocked(before: readonly string[], after: readonly string[], defs: readonly AchievementDef[] = ACHIEVEMENTS): string[] {
  const had = new Set(before);
  const now = new Set(after);
  return defs.filter((def) => now.has(def.id) && !had.has(def.id)).map((def) => def.id);
}

export interface AchievementSummary {
  total: number;
  unlocked: number;
  /** 0〜100 の整数 */
  percent: number;
  byRarity: Record<AchievementRarity, { total: number; unlocked: number }>;
}

/** 達成状況。隠し実績も数に含める */
export function summarizeAchievements(unlockedIds: readonly string[], defs: readonly AchievementDef[] = ACHIEVEMENTS): AchievementSummary {
  const owned = new Set(unlockedIds);
  const byRarity = Object.fromEntries(ACHIEVEMENT_RARITIES.map((rarity) => [rarity, { total: 0, unlocked: 0 }])) as AchievementSummary['byRarity'];
  let unlocked = 0;
  for (const def of defs) {
    byRarity[def.rarity].total += 1;
    if (owned.has(def.id)) {
      unlocked += 1;
      byRarity[def.rarity].unlocked += 1;
    }
  }
  return { total: defs.length, unlocked, percent: defs.length ? Math.floor((unlocked / defs.length) * 100) : 0, byRarity };
}

/** 画面に出してよい内容。未解除の隠し実績は名前・条件・レアリティ・アイコン・進捗を伏せる */
export interface AchievementView {
  id: string;
  unlocked: boolean;
  /** 隠し実績(解除後も「隠し」で絞り込める) */
  hidden: boolean;
  concealed: boolean;
  title: string;
  description: string;
  rarity: AchievementRarity | null;
  category: AchievementCategory;
  icon: GameIconName | null;
  progress: AchievementProgress | null;
  /** 定義の順番(標準順の並べ替えに使う) */
  order: number;
}

export const CONCEALED_TEXT = '？？？';

export function viewAchievement(def: AchievementDef, profile: DeckProfile, order = 0): AchievementView {
  const unlocked = profile.achievements.includes(def.id);
  const concealed = Boolean(def.hidden) && !unlocked;
  const progress = !concealed && !unlocked && def.progress ? def.progress(profile) : null;
  return {
    id: def.id,
    unlocked,
    hidden: Boolean(def.hidden) || def.category === 'hidden',
    concealed,
    title: concealed ? CONCEALED_TEXT : def.title,
    description: concealed ? CONCEALED_TEXT : def.description,
    rarity: concealed ? null : def.rarity,
    category: concealed ? 'hidden' : def.category,
    icon: concealed ? null : def.icon,
    progress: progress && { current: Math.min(progress.current, progress.target), target: progress.target },
    order,
  };
}

export type AchievementStatusFilter = 'all' | 'unlocked' | 'locked';
export type AchievementSort = 'default' | 'rarity' | 'unlockedFirst' | 'lockedFirst';

export interface AchievementQuery {
  status: AchievementStatusFilter;
  category: AchievementCategory | 'all';
  rarity: AchievementRarity | 'all';
  sort: AchievementSort;
}

export const DEFAULT_ACHIEVEMENT_QUERY: AchievementQuery = { status: 'all', category: 'all', rarity: 'all', sort: 'default' };

const rarityRank = (view: AchievementView) => (view.rarity ? ACHIEVEMENT_RARITIES.indexOf(view.rarity) : -1);

/**
 * 一覧の絞り込みと並べ替え。未解除の隠し実績はレアリティを伏せているので、レアリティで絞り込んだときは出さず、
 * レアリティ順では最後に置く(並び位置から本当のレアリティが分からないようにする)。
 */
export function listAchievements(
  profile: DeckProfile,
  query: AchievementQuery = DEFAULT_ACHIEVEMENT_QUERY,
  defs: readonly AchievementDef[] = ACHIEVEMENTS,
): AchievementView[] {
  const views = defs.map((def, index) => viewAchievement(def, profile, index)).filter((view) =>
    (query.status === 'all' || (query.status === 'unlocked') === view.unlocked) &&
    (query.category === 'all' || (query.category === 'hidden' ? view.hidden : !view.concealed && view.category === query.category)) &&
    (query.rarity === 'all' || view.rarity === query.rarity));
  const byOrder = (a: AchievementView, b: AchievementView) => a.order - b.order;
  const sorters: Record<AchievementSort, (a: AchievementView, b: AchievementView) => number> = {
    default: byOrder,
    rarity: (a, b) => (a.concealed !== b.concealed ? Number(a.concealed) - Number(b.concealed) : rarityRank(b) - rarityRank(a)) || byOrder(a, b),
    unlockedFirst: (a, b) => Number(b.unlocked) - Number(a.unlocked) || byOrder(a, b),
    lockedFirst: (a, b) => Number(a.unlocked) - Number(b.unlocked) || byOrder(a, b),
  };
  return views.sort(sorters[query.sort]);
}

/** 通知を出す時間(ミリ秒)。LEGENDARY は長く出す */
export function toastDurationMs(rarity: AchievementRarity): number {
  return rarity === 'legendary' ? 6000 : 4000;
}
