import type { BattleState, EnemyDefinition, EnemyState, RunState } from './types';
import type { StatusId } from './statuses';

export const BEAST_ID = 'beast_absolute';
export const BEAST_ARMOR = 200;
export const BEAST_EROSION_INTERVAL = 4;
export const BEAST_ENRAGE_TURN = 9;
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

const throwing = { name: '圧倒的投擲', amount: 26, hits: 2 };
const shred = { name: '破砕連撃', amount: 10, hits: 5 };
const roar = { name: '支配者の咆哮', statuses: ['tracking', 'inhibit'] } as const;
const guard = { name: '絶対防衛', block: 64 };
const rewrite = { name: '強制書換', pollution: 3 };
const analyze = { name: '完全解析', analyze: true, block: 34 };
const strip = { name: '防衛粉砕', strip: true, amount: 43 };
const steal = { name: '権限強奪', energy: true, statuses: ['lockout'] } as const;
const apocalypse = { name: '終末投擲', amount: 18, hits: 5 };
const collapse = { name: '世界の崩壊', amount: 30, hits: 2, statuses: ['collapse', 'inhibit', 'erosion'] } as const;
const judgment: BeastMove = { name: '最終審判', amount: 150 };
const PATTERNS: readonly (readonly BeastMove[])[] = [
  [throwing, guard, shred, guard],
  [analyze, throwing, roar, shred, rewrite, guard],
  [steal, strip, analyze, shred, guard, collapse],
  [apocalypse, analyze, collapse, strip, apocalypse, guard],
];

export const BEAST_DEFINITION: EnemyDefinition = {
  id: BEAST_ID, name: 'BEAST // THE ABSOLUTE', icon: 'argus', maxHp: 1000, weakness: 'all',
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
  const move = boss.judgment === 1 ? judgment : sequence[enemy.moveIndex % sequence.length];
  const hits = move.hits ?? 1;
  const crimson = enemy.phase >= 3;
  const baseAttack = Math.round((move.amount ?? 0) * (crimson ? 1.1 : .9));
  return {
    ...move, hits,
    amount: move.amount ? Math.floor((baseAttack + boss.level * 2 + Math.floor(enemy.attackBonus / hits)) *
      (enemy.jammed ? .85 : 1)) : 0,
    block: move.block ? move.block + boss.level * 5 + (crimson ? 8 : -8) : 0,
  };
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
