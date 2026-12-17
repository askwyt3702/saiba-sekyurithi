import { eliteRoll } from './act1Elites';
import type { BattleState, CardDefinition, EnemyDefinition, EnemyMove, EnemyState } from './types';

export const ACT2_ELITES = ['guardian_proxy', 'mirror_daemon', 'reflector', 'parasite', 'chronos', 'replicator'] as const;
export const REFLECTION_CAP = 13;
export const REFLECTION_RATE = 0.3;
export const PARASITE_CAP = 16;
export const PARASITE_ABSORB = 8;
export const REPLICA_MERGE_HEAL = 15;
export const REPLICA_MERGE_ATTACK = 3;
export const REPLICA_MERGE_ATTACK_CAP = 6;
export const CHRONOS_STABILITY = 36;
export const REPLICATION_CAP = 3;

export interface Act2EliteState {
  step: number;
  rng: number;
  reflection?: number;
  energy?: number;
  countdown?: number;
  stability?: number;
  interrupted?: boolean;
  jamTurn?: number;
  spawned?: number;
  mergeUid?: string;
  mergeBonus?: number;
  offensive?: boolean;
  withdrawn?: boolean;
}

export type EliteAction = 'reflect' | 'absorb' | 'drain' | 'grow' | 'burst' | 'purge' | 'charge' |
  'collapse' | 'interrupt' | 'resync' | 'summon' | 'cloneGuard' | 'merge' | 'corrupt' |
  'offense' | 'defense' | 'overload' | 'analyze' | 'recalibrate';

const attack = (label: string, amount: number, hits = 1, eliteAction?: EliteAction): EnemyMove =>
  ({ type: 'attack', amount, hits, label, eliteAction });
const block = (label: string, amount: number, eliteAction?: EliteAction): EnemyMove =>
  ({ type: 'block', amount, label, eliteAction });
const special = (label: string, action: EliteAction) => block(label, 0, action);
const blockAttack = (label: string, amount: number, block: number): EnemyMove => ({ type: 'blockAttack', amount, block, label });

const chronosCharge = special(`時限演算開始 · 3T / 安定度${CHRONOS_STABILITY}`, 'charge');
const chronosCollapse = attack('時限崩壊', 44, 1, 'collapse');
const chronosInterrupt = special('演算障害 · 脆弱2T', 'interrupt');
const chronosResync = special('時間再同期', 'resync');
const replicate = special('自己複製', 'summon');
const merge = special('再統合', 'merge');
const barrier = block('複製障壁 · 分身FW6', 13, 'cloneGuard');
const corrupt = special('データ欠損 · 脆弱1T', 'corrupt');
const grow = (energy: number) => block('寄生増殖', energy, 'grow');
const adapt = (kind?: CardDefinition['kind']): EnemyMove => {
  switch (kind) {
    case 'attack': return attack('攻撃模倣', 28);
    case 'defense': return blockAttack('防御模倣', 10, 26);
    case 'utility': return { type: 'status', id: 'disruption', amount: 1, turns: 1, damage: 15, label: '演算模倣' };
    default: return attack('通常模倣', 20);
  }
};

export const ACT2_PATTERNS: Record<string, EnemyMove[]> = {
  reflector: [attack('プリズム射撃', 20), block('反射障壁展開', 16, 'reflect'), attack('反転光線', 28), block('光子防衛', 22),
    attack('スペクトルバースト', 10, 3), special('障壁再調整 · 脆弱2T', 'recalibrate')],
  parasite: [attack('寄生触手', 18), attack(`防壁吸収 · 最大FW${PARASITE_ABSORB}`, 10, 1, 'absorb'), attack('ドレインバイト · 最大HP+4', 22, 1, 'drain'),
    attack(`防壁吸収 · 最大FW${PARASITE_ABSORB}`, 10, 1, 'absorb'), attack('エネルギーバースト', 20, 1, 'burst'),
    special('寄生体排出 · 脆弱2T', 'purge')],
  chronos: [attack('時空射撃', 20), chronosCharge, attack('時間圧縮', 9, 2), block('演算防衛', 15), chronosCollapse, chronosResync],
  replicator: [attack('データブレード', 22), replicate, attack('同時演算', 13), replicate, merge, attack('コピーバースト', 10, 3)],
  replicator_clone: [attack('複製射撃', 8), block('データ防御', 7), attack('支援攻撃', 5)],
  guardian_proxy: [blockAttack('防衛打撃', 14, 32), block('完全防衛', 26), attack('攻勢移行 · FW解除', 13, 1, 'offense'),
    attack('重装砲撃', 35), attack('連続制圧', 11, 3), block('防衛再構築', 16, 'defense')],
  mirror_daemon: [adapt(), attack('ミラー連撃', 16, 2), block('解析障壁', 18), adapt(),
    attack('模倣過負荷 · 脆弱1T', 10, 3, 'overload'), special('再解析', 'analyze')],
};

export const ACT2_ELITE_DEFINITIONS: Record<string, EnemyDefinition> = Object.fromEntries(([
  ['reflector', 'REFLECTOR // 反射型防衛機構', 188, 'burn'],
  ['parasite', 'PARASITE // 寄生型資源吸収体', 177, 'multi'],
  ['chronos', 'CHRONOS // 時限演算兵器', 194, 'pierce'],
  ['replicator', 'REPLICATOR // 自己複製型戦闘AI', 162, 'all'],
  ['replicator_clone', 'REPLICA', 30, 'all'],
] as const).map(([id, name, maxHp, weakness]) => [id, { id, name, maxHp, weakness, icon: 'elite', pattern: ACT2_PATTERNS[id] }]));

export function replicas(enemies: readonly EnemyState[]): EnemyState[] {
  return enemies.filter((ally) => ally.defId === 'replicator_clone' && ally.hp > 0);
}

export function withdrawReplica(enemy: EnemyState): void {
  enemy.hp = 0;
  enemy.act2Elite!.withdrawn = true;
}

export function mostPlayed(kinds: readonly CardDefinition['kind'][]): CardDefinition['kind'] | undefined {
  const counts = new Map<CardDefinition['kind'], number>();
  for (const kind of kinds) counts.set(kind, (counts.get(kind) ?? 0) + 1);
  return [...kinds].reverse().reduce<CardDefinition['kind'] | undefined>((best, kind) =>
    !best || counts.get(kind)! > counts.get(best)! ? kind : best, undefined);
}

export function act2Intent(enemy: EnemyState, enemies: readonly EnemyState[], kinds: readonly CardDefinition['kind'][]): EnemyMove | undefined {
  const elite = enemy.act2Elite;
  if (!elite) return undefined;
  const pattern = ACT2_PATTERNS[enemy.defId];
  const step = elite.step % pattern.length;
  switch (enemy.defId) {
    case 'parasite':
      if (step === 2 && elite.step >= 6 && (elite.energy ?? 0) >= 6 && eliteRoll(elite.rng) >= 0x80000000) return grow(elite.energy!);
      if (step === 4) return attack('エネルギーバースト', 20 + (elite.energy ?? 0), 1, 'burst');
      break;
    case 'chronos':
      if (elite.interrupted) return chronosInterrupt;
      break;
    case 'replicator': {
      const live = replicas(enemies);
      const canSpawn = (elite.spawned ?? 0) < REPLICATION_CAP && live.length < 2;
      if (step === 2) return attack('同時演算', 13 + 4 * live.length);
      if (step === 1 || (step === 3 && elite.step < 6)) return canSpawn ? replicate : barrier;
      if (step === 3 || step === 4) {
        const target = live.find((ally) => ally.uid === elite.mergeUid);
        return target ? special(`再統合 · ${target.name}（HP+${Math.min(enemy.maxHp - enemy.hp, REPLICA_MERGE_HEAL, Math.floor(target.hp / 2))}）`, 'merge') : corrupt;
      }
      break;
    }
    case 'mirror_daemon':
      if (step === 0 || step === 3) return adapt(mostPlayed(kinds));
      break;
  }
  return pattern[step];
}

export function reduceStability(enemy: EnemyState, amount: number): boolean {
  const elite = enemy.act2Elite;
  if (enemy.defId !== 'chronos' || !elite || !elite.stability || amount <= 0) return false;
  elite.stability = Math.max(0, elite.stability - amount);
  if (elite.stability) return false;
  delete elite.countdown;
  elite.interrupted = true;
  return true;
}

export function usedCardKinds(state: Pick<BattleState, 'playedThisTurn' | 'cards'>, definitions: Record<string, CardDefinition>) {
  return (state.playedThisTurn ?? []).flatMap((uid) => {
    const instance = state.cards[uid];
    const card = definitions[instance?.defId];
    // 進化先で種類が変わるカード(フルスタック展開→バック特化)は進化先の種類
    const kind = card && instance.level === 3 ? card.branches.find((b) => b.id === instance.branchId)?.kind ?? card.kind : card?.kind;
    return kind && kind !== 'curse' ? [kind] : [];
  });
}
