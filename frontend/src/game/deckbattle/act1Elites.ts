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
export const TRAPPER_ATTACK_FW = 12;
export const TRAPPER_FW_LOSS = 8;
export const TRAPPER_NOISE = 2;
export const BREAKER_ARMOR = 30;
export const BREAKER_REPAIR = 15;
export const BREAKER_REDUCTION = .35;
export const OVERDRIVE_HIT = 8;
export const HIVE_FW = 8;
export const HIVE_HEAL = 8;
export const ELITE_PATTERNS: Record<string, EnemyMove[]> = {
  overdrive: [attack('高速打撃', 7, 2), attack('加速演算', 10), attack('突進連撃', 5, 3), special('限界駆動')],
  breaker: [attack('装甲打撃', 16), block('防壁展開', 18), attack('破砕拳', 22), special('装甲補修'), attack('リミットブレイク', 30), special('緊急排熱')],
  trapper: [attack('罠設置', 8), attack('電磁射撃', 16), attack('罠設置', 8), attack('拘束放電', 23), block('罠再構築', 14)],
  hive: [attack('指揮射撃', 12), attack('同期攻撃', 8), special('護衛指令'), attack('集中砲火', 14), special('再起動')],
  hive_drone: [attack('小型レーザー', 6), block('同期防御', 6), attack('支援射撃', 7)],
  zero_trust_gate: [
    { type: 'blockAttack', block: 30, amount: 15, label: 'アクセス拒否' },
    { type: 'detect', amount: 1, damage: 8, label: '権限検査' },
    attack('不正接続排除', 25), block('多層認証', 24),
    { type: 'status', id: 'disruption', amount: 1, turns: 1, damage: 20, label: 'セッション遮断' },
    special('認証再構築 · 脆弱2'),
  ],
};

export const ACT1_ELITES = ['zero_trust_gate', 'overdrive', 'trapper', 'breaker', 'hive'] as const;
export function act1EliteFormation(id: string, variant: string): string[] {
  return id === 'hive' ? [id, 'hive_drone', 'hive_drone'] : id === 'zero_trust_gate' && variant ? [id, variant] : [id];
}

export const ACT1_ELITE_DEFINITIONS: Record<string, EnemyDefinition> = Object.fromEntries(
  ([
    ['overdrive', 'OVERDRIVE // 暴走型高速処理機構', 160, 'burn'],
    ['breaker', 'BREAKER // 重装突破兵器', 180, 'pierce'],
    ['trapper', 'TRAPPER // 電子捕縛装置', 150, 'multi'],
    ['hive', 'HIVE // 群体制御中枢', 130, 'all'],
    ['hive_drone', 'HIVE DRONE', 40, 'all'],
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
      if (elite.gauge === 6) return attack('オーバードライブ', OVERDRIVE_HIT, 4);
      return pattern[eliteChoice(enemy)];
    case 'breaker':
      if (elite.step % 6 === 3) return special(elite.repairPlanned ? `装甲補修 +${BREAKER_REPAIR}` : '緊急排熱 · 脆弱1');
      if (elite.step % 6 === 5) return special('緊急排熱 · 脆弱1');
      break;
    case 'trapper':
      if (elite.step % pattern.length === 0 || elite.step % pattern.length === 2) {
        return { ...move, label: TRAP_LABEL[eliteTrap(enemy)] };
      }
      break;
    case 'hive': {
      const drones = enemies.filter((ally) => ally.defId === 'hive_drone');
      const live = drones.filter((ally) => ally.hp > 0).length;
      switch (elite.step % 5) {
        case 1: return attack('同期攻撃', 8 + 4 * live);
        case 2: return live ? special(drones.some((ally) => ally.hp > 0 && ally.hp < ally.maxHp) ? `修復命令 · 各HP +${HIVE_HEAL}` : `護衛指令 · 各FW +${HIVE_FW}`) : pattern[0];
        case 3: return attack('集中砲火', 14 + 5 * live);
        case 4: return live < drones.length && !elite.revived ? special('ドローン再起動') : pattern[0];
      }
      break;
    }
  }
  return move;
}
