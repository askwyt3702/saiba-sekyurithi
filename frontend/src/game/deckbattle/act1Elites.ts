import type { EnemyDefinition, EnemyMove, EnemyState } from './types';

export type Trap = 'attack' | 'defense' | 'utility';
export interface Act1EliteState {
  step: number;
  rng: number;
  gauge: number;
  cooling?: boolean;
  armor: number;
  repaired?: boolean;
  repairPlanned?: boolean;
  revived?: boolean;
  trap?: Trap;
  lastTrap?: Trap;
  lastNormal?: number;
}

const attack = (label: string, amount: number, hits = 1): EnemyMove => ({ type: 'attack', amount: Math.round(amount / 0.8), hits, label });
const block = (label: string, amount: number): EnemyMove => ({ type: 'block', amount, label });
const special = (label: string): EnemyMove => block(label, 0);

export const TRAP_LABEL = { attack: '攻撃捕縛', defense: '防衛捕縛', utility: '演算捕縛' };
export const OVERDRIVE_START_GAUGE = 2;
export const TRAPPER_ATTACK_FW = 6;
export const ELITE_PATTERNS: Record<string, EnemyMove[]> = {
  overdrive: [attack('高速打撃', 5, 2), attack('加速演算', 6), attack('突進連撃', 4, 3), special('限界駆動')],
  breaker: [attack('装甲打撃', 12), block('防壁展開', 12), attack('破砕拳', 16), special('装甲補修'), attack('リミットブレイク', 22), special('緊急排熱')],
  trapper: [special('罠設置'), attack('電磁射撃', 11), special('罠設置'), attack('拘束放電', 15), block('罠再構築', 8)],
  hive: [attack('指揮射撃', 8), attack('同期攻撃', 6), special('護衛指令'), attack('集中砲火', 10), special('再起動')],
  hive_drone: [attack('小型レーザー', 4), block('同期防御', 4), attack('支援射撃', 5)],
  zero_trust_gate: [
    { type: 'blockAttack', block: 24, amount: 10, label: 'アクセス拒否' },
    { type: 'detect', amount: 1, label: '権限検査' },
    attack('不正接続排除', 17), block('多層認証', 16),
    { type: 'status', id: 'disruption', amount: 1, turns: 1, damage: 13, label: 'セッション遮断' },
    special('認証再構築 · 脆弱2'),
  ],
};

export const ACT1_ELITES = ['zero_trust_gate', 'overdrive', 'trapper', 'breaker', 'hive'] as const;
export function act1EliteFormation(id: string, variant: string): string[] {
  return id === 'hive' ? [id, 'hive_drone', 'hive_drone'] : id === 'zero_trust_gate' && variant ? [id, variant] : [id];
}

export const ACT1_ELITE_DEFINITIONS: Record<string, EnemyDefinition> = Object.fromEntries(
  ([
    ['overdrive', 'OVERDRIVE // 暴走型高速処理機構', 120, 'burn'],
    ['breaker', 'BREAKER // 重装突破兵器', 140, 'pierce'],
    ['trapper', 'TRAPPER // 電子捕縛装置', 110, 'multi'],
    ['hive', 'HIVE // 群体制御中枢', 100, 'all'],
    ['hive_drone', 'HIVE DRONE', 30, 'all'],
  ] as const).map(([id, name, maxHp, weakness]) =>
    [id, { id, name, maxHp, weakness, icon: 'zeroTrustGate', pattern: ELITE_PATTERNS[id] }]),
);

export function eliteRoll(rng: number): number {
  return (Math.imul(rng, 1664525) + 1013904223) >>> 0;
}

export function eliteChoice(enemy: EnemyState): number {
  const elite = enemy.act1Elite!;
  if (elite.step < 4) return elite.step;
  const weights = [35, 30, 25, 10].map((weight, i) => i === elite.lastNormal ? 0 : weight);
  let roll = eliteRoll(elite.rng) / 4294967296 * weights.reduce((sum, weight) => sum + weight, 0);
  return weights.findIndex((weight) => (roll -= weight) < 0);
}

export function eliteTrap(enemy: EnemyState): Trap {
  const elite = enemy.act1Elite!;
  const options = (['attack', 'defense', 'utility'] as const).filter((trap) => trap !== elite.lastTrap);
  return options[Math.floor(eliteRoll(elite.rng) / 4294967296 * options.length)];
}

export function eliteIntent(enemy: EnemyState, enemies: readonly EnemyState[]): EnemyMove | undefined {
  const elite = enemy.act1Elite;
  if (!elite) return undefined;
  const pattern = ELITE_PATTERNS[enemy.defId];
  const move = pattern[elite.step % pattern.length];
  switch (enemy.defId) {
    case 'overdrive':
      if (elite.cooling) return special('強制冷却 · 自傷8 / 脆弱2');
      if (elite.gauge === 6) return attack('オーバードライブ', 6, 4);
      return pattern[eliteChoice(enemy)];
    case 'breaker':
      if (elite.step % 6 === 3) return special(elite.repairPlanned ? '装甲補修 +10' : '緊急排熱 · 脆弱1');
      if (elite.step % 6 === 5) return special('緊急排熱 · 脆弱1');
      break;
    case 'trapper':
      if (move.type === 'block' && move.amount === 0) return special(TRAP_LABEL[eliteTrap(enemy)]);
      break;
    case 'hive': {
      const drones = enemies.filter((ally) => ally.defId === 'hive_drone');
      const live = drones.filter((ally) => ally.hp > 0).length;
      switch (elite.step % 5) {
        case 1: return attack('同期攻撃', 6 + 3 * live);
        case 2: return live ? special(drones.some((ally) => ally.hp > 0 && ally.hp < ally.maxHp) ? '修復命令 · 各HP +5' : '護衛指令 · 各FW +6') : pattern[0];
        case 3: return attack('集中砲火', 10 + 4 * live);
        case 4: return live < drones.length && !elite.revived ? special('ドローン再起動') : pattern[0];
      }
      break;
    }
  }
  return move;
}
