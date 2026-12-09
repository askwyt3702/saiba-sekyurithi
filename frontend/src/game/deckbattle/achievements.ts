// 実績の定義と解除判定。実績を足すときは ACHIEVEMENTS に1件足すだけでよい(画面・通知・保存はこの定義を読む)。
// 画面に依存しない純粋な関数だけを置く。カード基地(DeckProfile)の読み書きは profile.ts、
// ラン・戦闘の記録の読み方としきい値は achievementRules.ts、記録の取り方は achievementTracking.ts にある。
import {
  ACHIEVEMENT_THRESHOLDS as T,
  bestTurnDamage,
  bestTurnDamageInRun,
  battleWon,
  beastDefeatedIn,
  beastQuickKill,
  clearedAct1,
  clearedAct3,
  clearedAct3As,
  clearedAct3At,
  clearedWithout,
  deckFullyEvolved,
  defeatedBeast,
  defeatedBeastAtMax,
  defeatedBeastAtMaxAs,
  eliteWinsInRun,
  evolvedACard,
  flawlessWin,
  injectedACard,
  isBeastBattle,
  isBossBattle,
  isEliteBattle,
  lostToBeast,
  passedAct2,
  quizBestStreakInRun,
  quizCorrectInRun,
  reachedAct4,
  wonAtOneHp,
  wonByRetaliationOnly,
  wonWithAllProtocols,
  type AchievementAccent,
} from './achievementRules';
import type { GameIconName } from './icons';
import type { DeckProfile } from './profile';
import type { BattleState, RunState } from './types';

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

export type { AchievementAccent } from './achievementRules';
export { ACCENT_LABEL } from './achievementRules';

/**
 * 判定のきっかけ。どれも正式なラン(runRecord.ts の isOfficialRun)のときだけ渡す。
 * - 省略: カード基地(戦績・図鑑)が変わったとき。カード基地だけで決まる条件は、いつ判定しても同じ結果になる
 * - run: ランの状態が変わったとき(マップの移動・報酬・ショップ・進化など)
 * - battle: 戦闘が終わったとき。run は戦闘の前のラン(どのマスの戦闘か)、after は結果を反映したあとのラン
 * - runEnd: ランが終わったとき(勝利・敗北・リタイア)
 */
export type AchievementEvent =
  | { type: 'runEnd'; run: RunState }
  | { type: 'run'; run: RunState }
  | { type: 'battle'; run: RunState; battle: BattleState; after?: RunState };

/** LEGENDARY 4件それぞれの専用紋章 */
export type LegendaryCrest = 'beast_crown' | 'quad_crest' | 'aegis' | 'last_light';

/** 固有アイコンの組み合わせ(60件で重ならない) */
export function glyphKey(def: Pick<AchievementDef, 'icon' | 'mark' | 'badge' | 'crest'>): string {
  return [def.icon, def.mark ?? '', def.badge ?? '', def.crest ?? ''].join('|');
}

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
  /** 固有アイコンの中心の絵 */
  icon: GameIconName;
  /** 固有アイコンに添える短い文字(数値・ACT・難易度など) */
  mark?: string;
  /** 固有アイコンの右上に添える小さな絵 */
  badge?: GameIconName;
  /** LEGENDARY 専用の紋章(ふつうのアイコンの代わりに描く) */
  crest?: LegendaryCrest;
  title: string;
  /** 解除条件(画面と通知に出す) */
  description: string;
  rarity: AchievementRarity;
  category: AchievementCategory;
  /** キャラクター専用の実績の色 */
  accent?: AchievementAccent;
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

type Rule = Pick<AchievementDef, 'unlocked' | 'fromHistory'>;

/** その時点のラン(戦闘のあとなら、結果を反映したあとのラン) */
function latestRun(event: AchievementEvent | undefined): RunState | undefined {
  if (!event) return undefined;
  return event.type === 'battle' ? event.after ?? event.run : event.run;
}

/** ランの状態で決まる条件。過去の正式なランからも同じ条件で遡って解除できる */
const onRun = (check: (run: RunState) => boolean): Rule => ({
  unlocked: ({ event }) => {
    const run = latestRun(event);
    return run !== undefined && check(run);
  },
  fromHistory: check,
});

/** 戦闘が終わったときの状態で決まる条件(戦闘の記録はセーブにしか残らないので、遡っては解除しない) */
const onBattle = (check: (battle: BattleState, run: RunState) => boolean): Rule => ({
  unlocked: ({ event }) => event?.type === 'battle' && check(event.battle, event.run),
});

/** カード基地(戦績・図鑑・解除済みの実績)だけで決まる条件 */
const onProfile = (check: (profile: DeckProfile) => boolean): Rule => ({
  unlocked: ({ profile }) => check(profile),
});

/** どれか1つを満たせばよい */
function anyOf(...rules: Rule[]): Rule {
  const history = rules.flatMap((rule) => (rule.fromHistory ? [rule.fromHistory] : []));
  return {
    unlocked: (context) => rules.some((rule) => rule.unlocked(context)),
    ...(history.length ? { fromHistory: (run: RunState) => history.some((check) => check(run)) } : {}),
  };
}

/** ほかの実績をすべて解除した */
const countOwned = (profile: DeckProfile, ids: readonly string[]) => ids.filter((id) => profile.achievements.includes(id)).length;
const allOf = (ids: readonly string[]): Pick<AchievementDef, 'unlocked' | 'progress'> => ({
  unlocked: ({ profile }) => countOwned(profile, ids) === ids.length,
  progress: (profile) => ({ current: countOwned(profile, ids), target: ids.length }),
});

const losses = (profile: DeckProfile) => Math.max(0, profile.stats.runsPlayed - profile.stats.runsWon);

/** キャラクターごとの ACT3 クリア・最高難易度の BEAST 撃破(四人の侵入者・四極の支配者の条件にも使う) */
const OPERATOR_CLEAR_IDS = ['balanced_clear', 'red_clear', 'blue_clear', 'virus_clear'] as const;
const OPERATOR_BEAST_IDS = ['balanced_beast_lv5', 'red_beast_lv5', 'blue_beast_lv5', 'virus_beast_lv5'] as const;

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  // ---------- 攻略 ----------
  {
    id: 'first_battle', icon: 'terminal', badge: 'start', title: '侵入開始', description: '初めて戦闘に勝利する。',
    rarity: 'bronze', category: 'progress',
    ...anyOf(
      onBattle(battleWon),
      onProfile((profile) => profile.stats.elitesDefeated >= 1 || profile.stats.runsWon >= 1),
      // 続いているランに戦闘の記録があれば、その戦闘には勝っている(負ければランが終わる)
      onRun((run) => clearedAct1(run) || (run.status === 'playing' && (run.report?.battles.length ?? 0) > 0)),
    ),
  },
  {
    id: 'elite_slayer', icon: 'elite', badge: 'attack', title: '強敵突破', description: 'エリートを撃破する。',
    rarity: 'bronze', category: 'progress',
    unlocked: ({ profile }) => profile.stats.elitesDefeated >= 1,
  },
  {
    id: 'act1_clear', icon: 'firewallAi', mark: 'I', title: '第一防衛線突破', description: 'ACT 1のボスを倒す。',
    rarity: 'bronze', category: 'progress',
    ...anyOf(onRun(clearedAct1), onProfile((profile) => profile.achievements.includes('act2_clear') || profile.stats.runsWon >= 1)),
  },
  {
    id: 'act2_clear', icon: 'vpn', mark: 'II', title: '深層ネットワーク突破', description: 'ACT 2のボスを倒す。',
    rarity: 'bronze', category: 'progress',
    ...onRun(passedAct2),
  },
  {
    id: 'first_clear', icon: 'trophy', mark: 'III', title: 'ボス撃破', description: 'ACT 3のボスを倒し、作戦を完遂する。',
    rarity: 'silver', category: 'progress',
    unlocked: ({ profile }) => profile.stats.runsWon >= 1,
  },
  {
    id: 'act4_reach', icon: 'zeroDay', mark: 'IV', title: '禁断の領域', description: 'ACT 3クリア後、第4層(ACT 4)に到達する。',
    rarity: 'silver', category: 'progress',
    ...onRun(reachedAct4),
  },
  {
    id: 'beast_slayer', icon: 'argus', badge: 'target', title: '神殺し', description: 'BEASTを撃破する。',
    rarity: 'gold', category: 'progress',
    ...onRun(defeatedBeast),
  },
  {
    id: 'clear_lv2', icon: 'stats', mark: 'Lv2', title: '高度な侵入者', description: `難易度Lv.${T.clearLevels[0]}以上でACT 3をクリアする。`,
    rarity: 'silver', category: 'progress',
    ...onRun(clearedAct3At(T.clearLevels[0])),
  },
  {
    id: 'clear_lv4', icon: 'idsSensor', mark: 'Lv4', title: '歴戦の侵入者', description: `難易度Lv.${T.clearLevels[1]}以上でACT 3をクリアする。`,
    rarity: 'gold', category: 'progress',
    ...onRun(clearedAct3At(T.clearLevels[1])),
  },
  {
    id: 'clear_lv5', icon: 'key', mark: 'Lv5', title: '最高機密突破', description: `難易度Lv.${T.clearLevels[2]}でACT 3をクリアする。`,
    rarity: 'platinum', category: 'progress',
    ...onRun(clearedAct3At(T.clearLevels[2])),
  },
  {
    id: 'clear_all_operators', icon: 'user', mark: '×4', title: '四人の侵入者', description: '4人すべてのオペレーターでACT 3をクリアする。',
    rarity: 'gold', category: 'progress',
    ...allOf(OPERATOR_CLEAR_IDS),
  },
  {
    id: 'beast_lv5', icon: 'argus', mark: 'Lv5', crest: 'beast_crown', title: '絶対を超えし者', description: `難易度Lv.${T.maxLevel}でBEASTを撃破する。`,
    rarity: 'legendary', category: 'progress',
    ...onRun(defeatedBeastAtMax),
  },

  // ---------- 戦闘 ----------
  {
    id: 'turn_damage_50', icon: 'attack', mark: '50', title: '火力集中', description: `1ターンに敵のHPを合計${T.turnDamage[0]}以上減らす。`,
    rarity: 'bronze', category: 'combat',
    ...anyOf(onBattle((battle) => bestTurnDamage(battle) >= T.turnDamage[0]), onRun((run) => bestTurnDamageInRun(run) >= T.turnDamage[0])),
  },
  {
    id: 'turn_damage_100', icon: 'combo', mark: '100', title: 'オーバーキル', description: `1ターンに敵のHPを合計${T.turnDamage[1]}以上減らす。`,
    rarity: 'silver', category: 'combat',
    ...anyOf(onBattle((battle) => bestTurnDamage(battle) >= T.turnDamage[1]), onRun((run) => bestTurnDamageInRun(run) >= T.turnDamage[1])),
  },
  {
    id: 'turn_damage_200', icon: 'nextAttack', mark: '200', title: '破壊の極致', description: `1ターンに敵のHPを合計${T.turnDamage[2]}以上減らす。`,
    rarity: 'gold', category: 'combat',
    ...anyOf(onBattle((battle) => bestTurnDamage(battle) >= T.turnDamage[2]), onRun((run) => bestTurnDamageInRun(run) >= T.turnDamage[2])),
  },
  {
    id: 'firewall_50', icon: 'shield', mark: '50', title: '鉄壁', description: `FWを同時に${T.firewall[0]}以上持つ。`,
    rarity: 'bronze', category: 'combat',
    ...onBattle((battle) => (battle.feats?.maxBlock ?? 0) >= T.firewall[0]),
  },
  {
    id: 'firewall_100', icon: 'firewallAi', mark: '100', title: '要塞', description: `FWを同時に${T.firewall[1]}以上持つ。`,
    rarity: 'silver', category: 'combat',
    ...onBattle((battle) => (battle.feats?.maxBlock ?? 0) >= T.firewall[1]),
  },
  {
    id: 'firewall_200', icon: 'zeroTrustGate', mark: '200', title: '絶対防壁', description: `FWを同時に${T.firewall[2]}以上持つ。`,
    rarity: 'gold', category: 'combat',
    ...onBattle((battle) => (battle.feats?.maxBlock ?? 0) >= T.firewall[2]),
  },
  {
    id: 'flawless_battle', icon: 'battle', badge: 'check', title: '完璧な立ち回り', description: '一度もHPを減らさずに戦闘に勝利する。',
    rarity: 'bronze', category: 'combat',
    ...onBattle(flawlessWin),
  },
  {
    id: 'flawless_elite', icon: 'elite', badge: 'check', title: '傷一つなく', description: '一度もHPを減らさずにエリート戦に勝利する。',
    rarity: 'silver', category: 'combat',
    ...onBattle((battle, run) => isEliteBattle(run) && flawlessWin(battle)),
  },
  {
    id: 'flawless_boss', icon: 'boss', badge: 'check', title: '完全勝利', description: '一度もHPを減らさずにボス戦に勝利する。',
    rarity: 'gold', category: 'combat',
    ...onBattle((battle, run) => (isBossBattle(run) || isBeastBattle(battle)) && flawlessWin(battle)),
  },
  {
    id: 'elite_turn1', icon: 'energy', mark: 'T1', title: '瞬殺', description: 'エリート戦に1ターン目で勝利する。',
    rarity: 'gold', category: 'combat',
    ...onBattle((battle, run) => isEliteBattle(run) && battleWon(battle) && battle.turn === 1),
  },
  {
    id: 'cards_in_turn_15', icon: 'repeat', mark: '15', title: '終わらないターン', description: `1ターンに${T.cardsInTurn}枚以上のカードを使う。`,
    rarity: 'gold', category: 'combat',
    ...onBattle((battle) => (battle.feats?.maxCardsInTurn ?? 0) >= T.cardsInTurn),
  },
  {
    id: 'hp1_win', icon: 'hp', mark: '1', title: '限界からの生還', description: '残りHP1で戦闘に勝利する。',
    rarity: 'silver', category: 'combat',
    ...onBattle(wonAtOneHp),
  },

  // ---------- キャラクター ----------
  {
    id: 'balanced_clear', icon: 'balanced', badge: 'trophy', title: '万能の戦術家', description: '標準侵入者でACT 3をクリアする。',
    rarity: 'bronze', category: 'character', accent: 'balanced',
    ...onRun(clearedAct3As('balanced')),
  },
  {
    id: 'balanced_protocols', icon: 'settings', mark: '×3', title: '戦術転換', description: '標準侵入者で、1戦の中で攻撃・防御・解析すべてのモードでカードを使って勝利する。',
    rarity: 'silver', category: 'character', accent: 'balanced',
    ...onBattle((battle, run) => run.loadoutId === 'balanced' && wonWithAllProtocols(battle)),
  },
  {
    id: 'balanced_beast_lv5', icon: 'balanced', mark: 'Lv5', badge: 'argus', title: '完成された演算', description: `標準侵入者で、難易度Lv.${T.maxLevel}のBEASTを撃破する。`,
    rarity: 'platinum', category: 'character', accent: 'balanced',
    ...onRun(defeatedBeastAtMaxAs('balanced')),
  },
  {
    id: 'red_clear', icon: 'redTeam', badge: 'trophy', title: '攻撃こそ最大の防御', description: 'レッドチームでACT 3をクリアする。',
    rarity: 'bronze', category: 'character', accent: 'red',
    ...onRun(clearedAct3As('red_team')),
  },
  {
    id: 'red_turn_150', icon: 'attack', mark: '150', badge: 'redTeam', title: '破壊衝動', description: `レッドチームで、1ターンに敵のHPを合計${T.redTurnDamage}以上減らす。`,
    rarity: 'gold', category: 'character', accent: 'red',
    ...anyOf(
      onBattle((battle, run) => run.loadoutId === 'red_team' && bestTurnDamage(battle) >= T.redTurnDamage),
      onRun((run) => run.loadoutId === 'red_team' && bestTurnDamageInRun(run) >= T.redTurnDamage),
    ),
  },
  {
    id: 'red_beast_lv5', icon: 'redTeam', mark: 'Lv5', badge: 'argus', title: '紅蓮の破壊者', description: `レッドチームで、難易度Lv.${T.maxLevel}のBEASTを撃破する。`,
    rarity: 'platinum', category: 'character', accent: 'red',
    ...onRun(defeatedBeastAtMaxAs('red_team')),
  },
  {
    id: 'blue_clear', icon: 'blueTeam', badge: 'trophy', title: '守護者', description: 'ブルーチームでACT 3をクリアする。',
    rarity: 'bronze', category: 'character', accent: 'blue',
    ...onRun(clearedAct3As('blue_team')),
  },
  {
    id: 'blue_retaliation', icon: 'retaliate', badge: 'blueTeam', title: '触れられぬ存在', description: 'ブルーチームで、反撃(反撃・デコイの罠)のダメージだけで敵を倒して戦闘に勝利する。',
    rarity: 'gold', category: 'character', accent: 'blue',
    ...onBattle((battle, run) => run.loadoutId === 'blue_team' && wonByRetaliationOnly(battle)),
  },
  {
    id: 'blue_beast_lv5', icon: 'blueTeam', mark: 'Lv5', badge: 'argus', title: '蒼穹の守護神', description: `ブルーチームで、難易度Lv.${T.maxLevel}のBEASTを撃破する。`,
    rarity: 'platinum', category: 'character', accent: 'blue',
    ...onRun(defeatedBeastAtMaxAs('blue_team')),
  },
  {
    id: 'virus_clear', icon: 'thermalOps', badge: 'trophy', title: '感染拡大', description: 'ウイルス工作員でACT 3をクリアする。',
    rarity: 'bronze', category: 'character', accent: 'virus',
    ...onRun(clearedAct3As('thermal_ops')),
  },
  {
    id: 'virus_pandemic', icon: 'burn', mark: '×2', badge: 'thermalOps', title: 'パンデミック', description: `ウイルス工作員で、ウイルスの即時発動1回で敵を${T.detonationKills}体以上同時に倒す。`,
    rarity: 'gold', category: 'character', accent: 'virus',
    ...onBattle((battle, run) => run.loadoutId === 'thermal_ops' && (battle.feats?.maxDetonationKills ?? 0) >= T.detonationKills),
  },
  {
    id: 'virus_beast_lv5', icon: 'thermalOps', mark: 'Lv5', badge: 'argus', title: '終焉の感染源', description: `ウイルス工作員で、難易度Lv.${T.maxLevel}のBEASTを撃破する。`,
    rarity: 'platinum', category: 'character', accent: 'virus',
    ...onRun(defeatedBeastAtMaxAs('thermal_ops')),
  },

  // ---------- デッキ構築 ----------
  {
    id: 'evo_collector', icon: 'evolve', mark: '5', title: '進化の探求者', description: 'Lv.3 進化先を累計5種類以上解放する。',
    rarity: 'bronze', category: 'deck',
    unlocked: ({ profile }) => profile.unlockedBranches.length >= 5,
    progress: (profile) => ({ current: profile.unlockedBranches.length, target: 5 }),
  },
  {
    id: 'card_collector', icon: 'layers', mark: '12', title: 'ツール収集家', description: 'カードを累計12種類以上図鑑に登録する。',
    rarity: 'bronze', category: 'deck',
    unlocked: ({ profile }) => profile.seenCardIds.length >= 12,
    progress: (profile) => ({ current: profile.seenCardIds.length, target: 12 }),
  },
  {
    id: 'first_evolution', icon: 'sprout', title: '新たな可能性', description: '初めてカードをLv.3の進化先へ分岐進化させる。',
    rarity: 'bronze', category: 'deck',
    ...anyOf(onRun(evolvedACard), onProfile((profile) => profile.unlockedBranches.length >= 1)),
  },
  {
    id: 'first_injection', icon: 'forge', title: '改造の第一歩', description: '初めてカードを改造する。',
    rarity: 'bronze', category: 'deck',
    ...onRun(injectedACard),
  },
  {
    id: 'small_deck_clear', icon: 'target', mark: '10', title: '少数精鋭', description: `デッキ${T.smallDeck}枚以下でACT 3をクリアする。`,
    rarity: 'gold', category: 'deck',
    ...onRun((run) => clearedAct3(run) && run.deck.length <= T.smallDeck),
  },
  {
    id: 'maxed_deck_clear', icon: 'levelUp', mark: 'MAX', title: '完成されたデッキ', description: '使えるカードをすべてLv.3まで育てて進化させた状態でACT 3をクリアする。',
    rarity: 'platinum', category: 'deck',
    ...onRun((run) => clearedAct3(run) && deckFullyEvolved(run)),
  },
  {
    id: 'relics_10', icon: 'package', mark: '10', title: '遺物収集家', description: `レリックを同時に${T.relics[0]}個以上持つ。`,
    rarity: 'silver', category: 'deck',
    ...onRun((run) => run.relics.length >= T.relics[0]),
  },
  {
    id: 'relics_15', icon: 'cache', mark: '15', title: '完全武装', description: `レリックを同時に${T.relics[1]}個以上持つ。`,
    rarity: 'gold', category: 'deck',
    ...onRun((run) => run.relics.length >= T.relics[1]),
  },

  // ---------- 探索・知識 ----------
  {
    id: 'quiz_streak_3', icon: 'quiz', mark: '3', title: '連続診断パーフェクト', description: 'イベントマスの連続クイズで3問連続正解を達成する。',
    rarity: 'bronze', category: 'knowledge',
    unlocked: ({ profile }) => profile.stats.maxEventStreak >= 3,
  },
  {
    id: 'weakness_cleared', icon: 'book', badge: 'check', title: '弱点克服', description: 'ホームの弱点ノートで復習クイズに1問以上正解する。',
    rarity: 'bronze', category: 'knowledge',
    unlocked: ({ profile }) => profile.stats.reviewsCleared >= 1,
  },
  {
    id: 'quiz_run_5', icon: 'brain', mark: '5', title: 'セキュリティの専門家', description: `1回のランでクイズに${T.quizCorrectInRun}問以上正解する。`,
    rarity: 'silver', category: 'knowledge',
    ...onRun((run) => quizCorrectInRun(run) >= T.quizCorrectInRun),
  },
  {
    id: 'quiz_streak_10', icon: 'brain', mark: '10', badge: 'repeat', title: 'セキュリティマスター', description: `1回のランの中で、クイズに${T.quizStreakInRun}問連続で正解する。`,
    rarity: 'gold', category: 'knowledge',
    ...onRun((run) => quizBestStreakInRun(run) >= T.quizStreakInRun),
  },
  {
    id: 'first_mystery', icon: 'mystery', title: '未知との遭遇', description: '初めてハプニングマスのイベントに遭遇する。',
    rarity: 'bronze', category: 'knowledge',
    ...onRun((run) => run.seenMysteryIds.length > 0),
  },
  {
    id: 'elites_in_run_10', icon: 'map', mark: '10', badge: 'elite', title: '強者を求めて', description: `1回のランでエリートを${T.elitesInRun}体以上撃破する。`,
    rarity: 'gold', category: 'knowledge',
    ...onRun((run) => eliteWinsInRun(run) >= T.elitesInRun),
  },

  // ---------- 挑戦 ----------
  {
    id: 'no_shop_clear', icon: 'shop', badge: 'cancel', title: '自力突破', description: '闇市で一度も解析コインを使わずにACT 3をクリアする。',
    rarity: 'silver', category: 'challenge',
    ...onRun(clearedWithout('shopPurchases')),
  },
  {
    id: 'no_rest_heal_clear', icon: 'rest', badge: 'cancel', title: '休息なき戦い', description: '休憩マスで一度も回復を選ばずにACT 3をクリアする(ほかの回復は使ってよい)。',
    rarity: 'gold', category: 'challenge',
    ...onRun(clearedWithout('restHeals')),
  },
  {
    id: 'no_evolution_clear', icon: 'evolve', badge: 'cancel', title: '原点回帰', description: 'カードを一度も分岐進化させずにACT 3をクリアする。',
    rarity: 'silver', category: 'challenge',
    ...onRun(clearedWithout('evolutions')),
  },
  {
    id: 'no_relic_clear', icon: 'package', badge: 'cancel', title: '遺物に頼らず', description: '初期レリックのほかにレリックを手に入れずにACT 3をクリアする。',
    rarity: 'silver', category: 'challenge',
    ...onRun(clearedWithout('relicsGained')),
  },
  {
    id: 'beast_lv5_flawless', icon: 'shield', mark: 'Lv5', crest: 'aegis', title: '完全なる侵入', description: `難易度Lv.${T.maxLevel}のBEAST戦に、一度もHPを減らさずに勝利する。`,
    rarity: 'legendary', category: 'challenge',
    ...onBattle((battle, run) => run.securityLevel >= T.maxLevel && beastDefeatedIn(battle) && flawlessWin(battle)),
  },
  {
    id: 'beast_lv5_all_operators', icon: 'trophy', mark: '×4', crest: 'quad_crest', title: '四極の支配者', description: `4人すべてのオペレーターで、難易度Lv.${T.maxLevel}のBEASTを撃破する。`,
    rarity: 'legendary', category: 'challenge',
    ...allOf(OPERATOR_BEAST_IDS),
  },

  // ---------- 隠し ----------
  {
    id: 'beast_first_loss', icon: 'argus', badge: 'cross', title: '身の程知らず', description: '初めてBEASTに敗北する。',
    rarity: 'silver', category: 'hidden', hidden: true,
    ...onRun(lostToBeast),
  },
  {
    id: 'losses_10', icon: 'persistent', mark: '10', title: '不屈の精神', description: `累計${T.losses}回敗北する(リタイアも含む)。`,
    rarity: 'silver', category: 'hidden', hidden: true,
    unlocked: ({ profile }) => losses(profile) >= T.losses,
    progress: (profile) => ({ current: losses(profile), target: T.losses }),
  },
  {
    id: 'beast_quick_kill', icon: 'overclock', mark: '3T', title: '進化を超えて', description: `BEASTを紅蓮形態(第二形態)に移したターンから${T.beastQuickTurns}ターン以内に撃破する。`,
    rarity: 'platinum', category: 'hidden', hidden: true,
    ...onBattle(beastQuickKill),
  },
  {
    id: 'beast_lv5_last_hope', icon: 'hp', mark: '1', crest: 'last_light', title: '人類最後の希望', description: `難易度Lv.${T.maxLevel}のBEASTを、残りHP1で撃破する。`,
    rarity: 'legendary', category: 'hidden', hidden: true,
    ...onBattle((battle, run) => run.securityLevel >= T.maxLevel && beastDefeatedIn(battle) && battle.player.hp === 1),
  },
];

const BY_ID = new Map(ACHIEVEMENTS.map((def) => [def.id, def]));

export function findAchievement(id: string, defs: readonly AchievementDef[] = ACHIEVEMENTS): AchievementDef | undefined {
  return defs === ACHIEVEMENTS ? BY_ID.get(id) : defs.find((def) => def.id === id);
}

/** 解除済みの実績で決まる実績(四人の侵入者など)があるので、増えなくなるまでくり返す */
function unlockUntilStable(profile: DeckProfile, check: (def: AchievementDef, current: DeckProfile) => boolean, defs: readonly AchievementDef[]): DeckProfile {
  let current = profile;
  for (let pass = 0; pass < defs.length; pass++) {
    const owned = new Set(current.achievements);
    const added = defs.filter((def) => !owned.has(def.id) && check(def, current)).map((def) => def.id);
    if (!added.length) break;
    current = { ...current, achievements: [...current.achievements, ...added] };
  }
  return current;
}

/**
 * 条件を満たした実績を解除済みに足す。何度呼んでも同じ結果になり、解除済みの実績は取り消さない
 * (定義から消えた古いIDも、保存されていればそのまま残す)。何も増えなければ同じ profile を返す。
 */
export function evaluateAchievements(
  profile: DeckProfile,
  event?: AchievementEvent,
  defs: readonly AchievementDef[] = ACHIEVEMENTS,
): DeckProfile {
  return unlockUntilStable(profile, (def, current) => def.unlocked({ profile: current, event }), defs);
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
  return unlockUntilStable(profile, (def, current) => def.unlocked({ profile: current }) ||
    (def.fromHistory !== undefined && verifiedRuns.some(def.fromHistory)), defs);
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
  /** 固有アイコンの文字・小さな絵・LEGENDARY の紋章(伏せているときは null) */
  mark: string | null;
  badge: GameIconName | null;
  crest: LegendaryCrest | null;
  /** キャラクター専用の実績の色(伏せているときは null) */
  accent: AchievementAccent | null;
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
    mark: concealed ? null : def.mark ?? null,
    badge: concealed ? null : def.badge ?? null,
    crest: concealed ? null : def.crest ?? null,
    accent: concealed ? null : def.accent ?? null,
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
