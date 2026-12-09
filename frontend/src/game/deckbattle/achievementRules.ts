// 実績の条件に使う、ラン・戦闘の記録の読み方。画面に依存しない純粋な関数だけを置く。
// しきい値は ACHIEVEMENT_THRESHOLDS にまとめる(テストもここから読む)。
import { getCardDefinition } from './battle';
import { BEAST_ID } from './forbiddenRoot';
import { PROTOCOL_MODES } from './protocol';
import type { BattleState, LoadoutId, RunState } from './types';

export const ACHIEVEMENT_THRESHOLDS = {
  /** 1ターンの実ダメージ */
  turnDamage: [50, 100, 200] as const,
  /** レッドの1ターンの実ダメージ */
  redTurnDamage: 150,
  /** 同時に持っていたFW */
  firewall: [50, 100, 200] as const,
  /** 1ターンに使ったカード */
  cardsInTurn: 15,
  /** ACT3 クリアの難易度 */
  clearLevels: [2, 4, 5] as const,
  /** 最高難易度 */
  maxLevel: 5,
  /** 少数精鋭:ACT3 クリア時のデッキ枚数の上限 */
  smallDeck: 10,
  /** 同時に持っていたレリック */
  relics: [10, 15] as const,
  /** 1ランのクイズ正解数 */
  quizCorrectInRun: 5,
  /** 1ランのクイズ連続正解数 */
  quizStreakInRun: 10,
  /** 1ランのエリート撃破数 */
  elitesInRun: 10,
  /** 累計の敗北数 */
  losses: 10,
  /** ウイルスの即時発動1回で倒す敵の数 */
  detonationKills: 2,
  /** BEAST を紅蓮形態に移したターンを1ターン目として、このターン数以内に倒す */
  beastQuickTurns: 3,
} as const;

/** キャラクター(初期ビルド)ごとの実績の色 */
export type AchievementAccent = 'balanced' | 'red' | 'blue' | 'virus';

/** キャラクター専用の実績につける名前(色だけでなく文字でも分かるように) */
export const ACCENT_LABEL: Record<AchievementAccent, string> = { balanced: '標準', red: 'レッド', blue: 'ブルー', virus: 'ウイルス' };

export const LOADOUT_ACCENT: Record<LoadoutId, AchievementAccent> = {
  balanced: 'balanced', red_team: 'red', blue_team: 'blue', thermal_ops: 'virus',
};

// ---------- ランの進み具合 ----------

/** ACT 1 のボスを倒した */
export function clearedAct1(run: RunState): boolean {
  return (run.act ?? 1) >= 2 || run.status === 'won' || run.intermission?.fromAct === 1;
}

/** ACT 2 のボスを倒して ACT 3 以降へ進んでいた(以前からの判定をそのまま使う) */
export function passedAct2(run: RunState): boolean {
  return run.act === 3 || run.act === 4 ||
    (run.act === 2 && (run.status === 'won' || run.intermission?.fromAct === 2));
}

/** ACT 3 のボスを倒した。そのあと第4層で負けても、クリアしたことは変わらない */
export function clearedAct3(run: RunState): boolean {
  return run.status === 'won' || run.act === 4;
}

export const reachedAct4 = (run: RunState): boolean => run.act === 4;
export const defeatedBeast = (run: RunState): boolean => run.forbiddenRoot?.outcome === 'won';
export const lostToBeast = (run: RunState): boolean => run.forbiddenRoot?.outcome === 'lost';

export const clearedAct3At = (level: number) => (run: RunState): boolean => clearedAct3(run) && run.securityLevel >= level;
export const clearedAct3As = (loadoutId: LoadoutId) => (run: RunState): boolean => clearedAct3(run) && run.loadoutId === loadoutId;
export const defeatedBeastAtMax = (run: RunState): boolean =>
  defeatedBeast(run) && run.securityLevel >= ACHIEVEMENT_THRESHOLDS.maxLevel;
export const defeatedBeastAtMaxAs = (loadoutId: LoadoutId) => (run: RunState): boolean =>
  defeatedBeastAtMax(run) && run.loadoutId === loadoutId;

// ---------- デッキ・レリック ----------

/** 経験値で育てられるカードがすべて Lv.3 で、進化先も選んである(使えないカードは育てられないので除く) */
export function deckFullyEvolved(run: RunState): boolean {
  return run.deck.every((card) => getCardDefinition(card.defId).unplayable || (card.level === 3 && Boolean(card.branchId)));
}

export const evolvedACard = (run: RunState): boolean => (run.feats?.evolutions ?? 0) > 0 || run.deck.some((card) => Boolean(card.branchId));
export const injectedACard = (run: RunState): boolean => (run.feats?.injections ?? 0) > 0 || run.deck.some((card) => Boolean(card.injection));

/**
 * ラン開始から ACT 3 クリアまで、ある行動を一度もしなかった。
 * ランの記録(feats)はラン開始時にだけ作るので、記録の無い古いランは「しなかった」とは判断しない
 */
export const clearedWithout = (key: keyof NonNullable<RunState['feats']>) => (run: RunState): boolean =>
  clearedAct3(run) && run.feats !== undefined && run.feats[key] === 0;

// ---------- クイズ・エリート(作戦記録 report から数える) ----------

export function quizCorrectInRun(run: RunState): number {
  return run.report?.quizzes.filter((quiz) => quiz.correct).length ?? 0;
}

export function quizBestStreakInRun(run: RunState): number {
  let best = 0;
  let streak = 0;
  for (const quiz of run.report?.quizzes ?? []) {
    streak = quiz.correct ? streak + 1 : 0;
    best = Math.max(best, streak);
  }
  return best;
}

/**
 * このランで勝ったと確かめられるエリート戦の数。負けたランでは最後の戦闘が負けかもしれないので、
 * 最後がエリート戦ならそれを数えない(多く数えないようにする)
 */
export function eliteWinsInRun(run: RunState): number {
  const battles = run.report?.battles ?? [];
  const elites = battles.filter((battle) => battle.kind === 'elite').length;
  const lastWasElite = battles[battles.length - 1]?.kind === 'elite';
  return Math.max(0, elites - (run.status === 'lost' && lastWasElite ? 1 : 0));
}

/** このランの戦闘で、1ターンに与えた実ダメージの最大値 */
export function bestTurnDamageInRun(run: RunState): number {
  return Math.max(0, ...(run.report?.battles ?? []).map((battle) => battle.metrics?.peak ?? 0));
}

// ---------- 戦闘(戦闘が終わったときの状態から読む) ----------

export const battleWon = (battle: BattleState): boolean => battle.status === 'won';

/** 1ターンに与えた実ダメージの最大値(倒しすぎた分・敵の自傷は入らない) */
export const bestTurnDamage = (battle: BattleState): number => battle.metrics?.peak ?? 0;

/** 一度もHPが減らずに勝った(回復で戻しても、自傷でも、減ったら無傷ではない。FWだけが減ったのは無傷) */
export const flawlessWin = (battle: BattleState): boolean => battleWon(battle) && battle.feats !== undefined && battle.feats.hpLost === 0;

/** 勝ったときの残りHPが1(戦闘後の回復の前) */
export const wonAtOneHp = (battle: BattleState): boolean => battleWon(battle) && battle.player.hp === 1;

export const isBossBattle = (run: RunState): boolean => run.map.nodes[run.currentNodeId]?.kind === 'boss';
export const isEliteBattle = (run: RunState): boolean => run.currentBattleElite;

export function isBeastBattle(battle: BattleState): boolean {
  return battle.enemies.some((enemy) => enemy.defId === BEAST_ID);
}

export const beastDefeatedIn = (battle: BattleState): boolean =>
  battleWon(battle) && battle.enemies.some((enemy) => enemy.defId === BEAST_ID && enemy.hp <= 0);

/** 1戦の中で、攻撃・防御・解析のすべてのモードでカードを使って勝った */
export const wonWithAllProtocols = (battle: BattleState): boolean =>
  battleWon(battle) && PROTOCOL_MODES.every((mode) => battle.feats?.protocols.includes(mode));

/** 反撃(反撃の効果・デコイの罠)だけで敵のHPを減らして勝った */
export const wonByRetaliationOnly = (battle: BattleState): boolean =>
  battleWon(battle) && battle.feats !== undefined && battle.feats.retaliateDamage > 0 && battle.feats.otherDamage === 0;

/** 紅蓮形態に移ったターンを1ターン目として、beastQuickTurns ターン目までに倒した */
export function beastQuickKill(battle: BattleState): boolean {
  const crimson = battle.feats?.crimsonTurn;
  return beastDefeatedIn(battle) && crimson !== undefined &&
    battle.turn - crimson + 1 <= ACHIEVEMENT_THRESHOLDS.beastQuickTurns;
}
