import type { BattleState, EnemyDefinition, EnemyState, RunState } from './types';
import type { StatusId } from './statuses';

export const BEAST_ID = 'beast_absolute';
/**
 * BEAST の数値(Lv.0 の値と、高難度1レベルごとの上乗せ)。
 * 2026-12 に、成長を1枚選ぶ方式・カード調整のあとの ACT 3 クリア時のデッキに合わせて作り直した。
 * 基準は ACT 3 ボス(HP 約385・1回 26〜42)で、HP は約1.4倍、攻撃技は1回の合計 21〜35 にそろえ、
 * 再生・適応・最終審判などの仕組みで ACT 3 ボスより手強くしている。
 * 高難度では道中の敵とプレイヤーの HP が先に厳しくなるので、BEAST 自身の上乗せは小さくしている。
 */
export const BEAST_STATS = {
  maxHp: 550,
  hpPerLevel: 15,
  startFw: 30,
  /** 絶対装甲:1ターンに受ける実HPダメージの上限 */
  armor: 130,
  /** 紅蓮形態(HP50%未満=フェーズ3以降)と、それより前の通常形態の差。攻撃技の元の値にかける倍率・FWと再生に足す値 */
  crimsonAttack: 1.1,
  calmAttack: .9,
  crimsonBlock: 5,
  calmBlock: -5,
  crimsonRegen: 2,
  /** 超速再生:敵の行動前に回復。フェーズが1つ上がるごと・高難度1レベルごとに増える */
  regen: 10,
  regenPerPhase: 2,
  regenPerLevel: 0,
  /** 高難度1レベルごとに、攻撃技1回の合計に足す値(連撃は1発あたりに分ける)・FWに足す値 */
  attackPerLevel: 1,
  blockPerLevel: 1,
  /** 終末演算:このターンの行動後から、毎ターン攻撃力が上がる */
  enrageTurn: 10,
  enrage: 2,
  enragePhase4: 4,
  enragePerLevel: 0,
  /** ウイルス(過熱)で受ける HP ダメージを常に減らす割合。FW を無視して削れる分、BEAST には効きにくい */
  virusResist: .5,
  /** 攻撃・ウイルス対策中の HP ダメージ軽減(割合) */
  adaptReduction: .15,
  adaptReductionPerLevel: .01,
  /** FW対策中、攻撃の前に残す FW の割合 */
  adaptFwKeep: .9,
  /** 最終審判のダメージ */
  judgment: 55,
  judgmentPerLevel: 2,
};
export const BEAST_EROSION_INTERVAL = 4;
export const BEAST_PHASES = ['観測', '適応', '支配', '絶対崩壊'] as const;
export type BeastPhase = 1 | 2 | 3 | 4;
type Adaptation = 'attack' | 'defense' | 'virus' | 'cheap';
type Pressure = Partial<Record<Adaptation, number>>;

export interface BeastState {
  level: number;
  judgment: number;
  pressure: Pressure;
  adaptation?: Adaptation;
  armorPrevented: number;
  regenerated: number;
  judgments: number;
}

export const BEAST_ADAPTATIONS: Record<Adaptation, string> = {
  attack: '攻撃耐性', defense: 'FW対策', virus: 'ウイルス耐性', cheap: '低コスト対策',
};

interface BeastMove {
  name: string;
  amount?: number;
  hits?: number;
  block?: number;
  strip?: boolean;
  pollution?: number;
  energy?: boolean;
  statuses?: readonly StatusId[];
  analyze?: boolean;
}

const throwing = { name: '圧倒的投擲', amount: 13, hits: 2 };
const shred = { name: '破砕連撃', amount: 5, hits: 5 };
const roar = { name: '支配者の咆哮', statuses: ['tracking', 'inhibit'] } as const;
const guard = { name: '絶対防衛', block: 40 };
const rewrite = { name: '強制書換', pollution: 3 };
const analyze = { name: '完全解析', analyze: true, block: 24 };
const strip = { name: '防衛粉砕', strip: true, amount: 21 };
const steal = { name: '権限強奪', energy: true, statuses: ['lockout'] } as const;
const apocalypse = { name: '終末投擲', amount: 7, hits: 5 };
const collapse = { name: '世界の崩壊', amount: 15, hits: 2, statuses: ['collapse', 'inhibit', 'erosion'] } as const;
const judgment: BeastMove = { name: '最終審判' };
const PATTERNS: readonly (readonly BeastMove[])[] = [
  [throwing, guard, shred, guard],
  [analyze, throwing, roar, shred, rewrite, guard],
  [steal, strip, analyze, shred, guard, collapse],
  [apocalypse, analyze, collapse, strip, apocalypse, guard],
];

export const BEAST_DEFINITION: EnemyDefinition = {
  id: BEAST_ID, name: 'BEAST // THE ABSOLUTE', icon: 'argus', maxHp: BEAST_STATS.maxHp, weakness: 'all',
  pattern: [{ type: 'attack', amount: throwing.amount, hits: throwing.hits }],
};

export function beastState(level: number): BeastState {
  return { level: Math.max(0, Math.min(5, level)), judgment: 0, pressure: {}, armorPrevented: 0, regenerated: 0, judgments: 0 };
}

export function nextBeastPhase(enemy: EnemyState): BeastPhase {
  const reached = 4 - Math.max(0, Math.ceil(enemy.hp / enemy.maxHp * 4) - 1);
  return Math.max(enemy.phase, enemy.hp * 2 === enemy.maxHp ? 2 : reached) as BeastPhase;
}

export function beastAction(enemy: EnemyState): BeastMove & { amount: number; hits: number; block: number } {
  const boss = enemy.beast!;
  const sequence = PATTERNS[enemy.phase - 1];
  const judging = boss.judgment === 1;
  const move = judging
    ? { ...judgment, amount: BEAST_STATS.judgment + BEAST_STATS.judgmentPerLevel * boss.level }
    : sequence[enemy.moveIndex % sequence.length];
  const hits = move.hits ?? 1;
  const perHit = (total: number) => Math.floor(total / hits);
  const crimson = isBeastCrimson(enemy);
  // 紅蓮形態の倍率は通常技の元の値にだけかける(最終審判は judgment の値そのまま)
  const baseAttack = judging ? move.amount ?? 0 : Math.round((move.amount ?? 0) * (crimson ? BEAST_STATS.crimsonAttack : BEAST_STATS.calmAttack));
  // 最終審判は高難度の上乗せを judgmentPerLevel で決めるので、通常技の上乗せは足さない
  const levelBonus = judging ? 0 : perHit(BEAST_STATS.attackPerLevel * boss.level);
  return {
    ...move, hits,
    amount: move.amount ? Math.floor((baseAttack + levelBonus + perHit(enemy.attackBonus)) *
      (enemy.jammed ? .85 : 1)) : 0,
    block: move.block ? move.block + BEAST_STATS.blockPerLevel * boss.level + (crimson ? BEAST_STATS.crimsonBlock : BEAST_STATS.calmBlock) : 0,
  };
}

/** 高難度レベルを含めた BEAST の最大HP */
export function beastMaxHp(level: number): number {
  return BEAST_STATS.maxHp + BEAST_STATS.hpPerLevel * beastState(level).level;
}

/** 敵の行動前に回復する量(超速再生) */
export function beastRegen(boss: BeastState, phase: number): number {
  return BEAST_STATS.regen + BEAST_STATS.regenPerPhase * (phase - 1) + BEAST_STATS.regenPerLevel * boss.level +
    (phase >= 3 ? BEAST_STATS.crimsonRegen : 0);
}

/** HP50%未満(フェーズ3以降)で紅蓮形態になる */
export function isBeastCrimson(enemy: EnemyState): boolean {
  return enemy.phase >= 3;
}

/** 対策中の HP ダメージ・FW にかける倍率 */
export function beastAdaptScale(boss: BeastState): number {
  return 1 - BEAST_STATS.adaptReduction - BEAST_STATS.adaptReductionPerLevel * boss.level;
}

export function beastFwKeep(boss: BeastState): number {
  return BEAST_STATS.adaptFwKeep - BEAST_STATS.adaptReductionPerLevel * boss.level;
}

/** 終末演算で1ターンに上がる攻撃力 */
export function beastEnrage(boss: BeastState, phase: number): number {
  return (phase === 4 ? BEAST_STATS.enragePhase4 : BEAST_STATS.enrage) + BEAST_STATS.enragePerLevel * boss.level;
}

export function trackBeastCard(battle: BattleState, kind: string, cost: number, virus: boolean): boolean {
  const enemy = battle.enemies[0];
  const boss = enemy?.beast;
  if (!boss) return false;
  const keys: Adaptation[] = [];
  if (kind === 'attack' || kind === 'defense') keys.push(kind);
  if (virus) keys.push('virus');
  if (cost <= 1) keys.push('cheap');
  for (const key of keys) boss.pressure[key] = (boss.pressure[key] ?? 0) + 1;
  const plays = battle.playedThisTurn?.length ?? 0;
  const interval = BEAST_EROSION_INTERVAL - Number(boss.adaptation === 'cheap');
  return enemy.phase >= 3 && plays > 0 && plays % interval === 0;
}

export function learnBeast(boss: BeastState): void {
  const keys = ['virus', 'defense', 'attack', 'cheap'] as const;
  boss.adaptation = keys.reduce<Adaptation | undefined>((best, key) =>
    (boss.pressure[key] ?? 0) >= 2 && (!best || boss.pressure[key]! > boss.pressure[best]!) ? key : best, undefined);
  boss.pressure = {};
}

export function isBeastDefeated(run: Pick<RunState, 'act'>, battle: Pick<BattleState, 'status' | 'enemies'>): boolean {
  return run.act === 4 && battle.status === 'won' &&
    battle.enemies.some((enemy) => enemy.defId === BEAST_ID && enemy.hp === 0);
}
