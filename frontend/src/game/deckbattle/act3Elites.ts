import { ACT_ENEMY_SCALE } from './roguelike';
import type { BattleState, EnemyDefinition, EnemyMove, EnemyState } from './types';

export const ACT3_ELITES = ['timekeeper', 'archive_guardian', 'pandemic', 'adapt', 'judgement', 'null_overseer', 'phoenix'] as const;
export const ARCHIVE_FORMATION = ['archive_guardian', 'cerberus_guard', 'restore_daemon'];
export type DamageSource = 'direct' | 'pierce' | 'virus' | 'retaliate' | 'other';
export const DAMAGE_LABELS: Record<DamageSource, string> = { direct: '直接', pierce: '貫通', virus: 'ウイルス', retaliate: '反撃', other: 'その他' };

export const DOMAIN_LABELS = {
  compression: '圧縮 · ドロー−1 / 最初の有料札−1EN',
  reversal: '逆流 · カードFW−20% / 直接攻撃+20%',
  stasis: '停滞 · 帯域−1 / NULL攻撃−25%',
  liberation: '解放 · ドロー+1 / 帯域+1 / NULLに脆弱',
};
export type Domain = keyof typeof DOMAIN_LABELS;
export type Act3Action = Domain | 'adaptation' | 'refactor' | 'charge20' | 'charge35' | 'charge25' | 'judgement' | 'cooldown'
  | 'restore' | 'ignite' | 'ember' | 'audit' | 'expose' | 'sync' | 'repair' | 'infect' | 'purgeInfection';

export interface Act3EliteState {
  step: number;
  history?: Array<{ turn: number; source: DamageSource; damage: number }>;
  resistance?: { source: DamageSource; until: number; remaining: number };
  energy?: number;
  interference?: number;
  jamTurn?: number;
  revived?: boolean;
  repairs?: number;
  boost?: number;
  infection?: number;
  generated?: number;
}
export interface DomainState { kind: Domain; discountUsed?: boolean; fwBasis?: number; attackBasis?: number }

const base = (actual: number) => actual / ACT_ENEMY_SCALE[3].attack;
const attack = (label: string, amount: number, hits = 1, act3Action?: Act3Action): EnemyMove =>
  ({ type: 'attack', label, amount: base(amount), hits, act3Action });
const block = (label: string, amount: number, act3Action?: Act3Action): EnemyMove => ({ type: 'block', label, amount, act3Action });
const special = (label: string, action: Act3Action) => block(label, 0, action);
const both = (label: string, amount: number, fw: number): EnemyMove => ({ type: 'blockAttack', label, amount: base(amount), block: fw });
const expose = (label: string) => special(label + ' · 脆弱2T', 'expose');

const phoenixAfter = [attack('紅蓮突撃', 24), attack('不死鳥連撃', 7, 4), attack('燃焼加速', 16, 1, 'ignite'),
  attack('終焉の翼', 34), special('燃焼崩壊 · 自傷8 / 脆弱2T', 'ember')];
const archiveAfter = [attack('記録抹消連撃', 15, 2), both('緊急防壁', 17, 19), attack('最終防衛砲', 34),
  expose('記録解放'), attack('強制排除', 9, 3)];
const pandemicAfter = [special('強制感染 · 手札に汚染2', 'infect'), attack('感染連撃', 14, 2),
  { type: 'status', label: '感染阻害', id: 'inhibit', amount: 1, turns: 2, damage: base(10) } as const,
  attack('パンデミック', 24), special('感染体崩壊 · 感染解除 / 脆弱2T', 'purgeInfection')];

export const ACT3_PATTERNS: Record<string, EnemyMove[]> = {
  adapt: [attack('解析打撃', 22), block('適応解析', 14, 'adaptation'), attack('進化連撃', 9, 3),
    both('反応最適化', 12, 18), attack('適応破砕', 32), special('構造再編 · 脆弱2T', 'refactor')],
  judgement: [attack('執行砲撃 · 審判+20', 24, 1, 'charge20'), block('審判充填 · 審判+35', 20, 'charge35'),
    attack('制圧連射 · 審判+20', 10, 3, 'charge20'), attack('最終照準 · 審判+25', 12, 1, 'charge25'),
    attack('終極審判', 50, 1, 'judgement'), special('炉心冷却 · 自傷12 / 脆弱2T', 'cooldown')],
  null_overseer: [block('零域展開 · 圧縮', 12, 'compression'), attack('空間断裂', 26), attack('法則反転 · 逆流', 14, 1, 'reversal'),
    attack('零式連撃', 8, 3), block('時空停滞', 16, 'stasis'), attack('領域崩壊 · 解放', 30, 1, 'liberation')],
  phoenix: [attack('フレアショット', 20), block('再生障壁', 20), attack('熱線連射', 8, 3),
    special('自己修復 · HP+8', 'restore'), attack('フレイムバースト', 28)],
  timekeeper: [attack('時間監視', 18), { type: 'status', label: '過負荷命令', id: 'overload', amount: 4, turns: 2 },
    both('時間防壁', 24, 14), attack('時間断絶', 10, 3), attack('行動監査', 14, 1, 'audit'), expose('時間再調整')],
  archive_guardian: [both('記録防壁', 11, 25), attack('防衛射撃', 29), block('多層保護', 24),
    special('護衛同期 · 各FW+8', 'sync'), attack('排除命令', 8, 3)],
  pandemic: [{ type: 'status', label: '侵食散布', id: 'erosion', amount: 4, turns: 3 },
    special('汚染生成 · 捨て札に汚染2', 'infect'), attack('感染打撃', 25), block('感染防壁', 12), attack('感染波', 16)],
};

export const ACT3_ELITE_DEFINITIONS: Record<string, EnemyDefinition> = Object.fromEntries(([
  ['adapt', 'ADAPT // 自己進化型適応機構', 190, 'pierce'],
  ['judgement', 'JUDGEMENT // 最終審判執行兵器', 210, 'multi'],
  ['null_overseer', 'NULL // 零域支配演算体', 180, 'burn'],
  ['phoenix', 'PHOENIX // 不死鳥型再構築AI', 160, 'pierce'],
] as const).map(([id, name, maxHp, weakness]) => [id, { id, name, maxHp, weakness, icon: 'elite', pattern: ACT3_PATTERNS[id] }]));

export function act3Pattern(enemy: EnemyState): EnemyMove[] {
  if (enemy.defId === 'phoenix' && enemy.act3Elite?.revived) return phoenixAfter;
  if (enemy.phase === 2 && enemy.defId === 'archive_guardian') return archiveAfter;
  if (enemy.phase === 2 && enemy.defId === 'pandemic') return pandemicAfter;
  return ACT3_PATTERNS[enemy.defId];
}

export function archiveGuards(enemies: readonly EnemyState[], enemy: EnemyState): EnemyState[] {
  return enemies.filter((ally) => ally.uid !== enemy.uid && ally.hp > 0);
}

export function adaptSource(elite: Act3EliteState, turn: number): DamageSource | undefined {
  const hits = (elite.history ?? []).filter((hit) => hit.turn >= turn - 1);
  const totals = new Map<DamageSource, number>();
  for (const hit of hits) totals.set(hit.source, (totals.get(hit.source) ?? 0) + hit.damage);
  return hits.reverse().reduce<DamageSource | undefined>((best, { source }) =>
    !best || totals.get(source)! > totals.get(best)! ? source : best, undefined);
}

export function act3Intent(enemy: EnemyState, enemies: readonly EnemyState[], state?: BattleState): EnemyMove | undefined {
  const elite = enemy.act3Elite;
  if (!elite) return undefined;
  const pattern = act3Pattern(enemy);
  const step = elite.step % pattern.length;
  const move = pattern[step];
  const played = state?.playedThisTurn?.length ?? 0;
  switch (enemy.defId) {
    case 'adapt': {
      const source = move.act3Action === 'adaptation' && state ? adaptSource(elite, state.turn) : undefined;
      if (source) return { ...move, label: '適応解析 · ' + DAMAGE_LABELS[source] + '耐性' };
      break;
    }
    case 'judgement':
      if (move.act3Action === 'judgement') return attack('終極審判', 20 + Math.floor((elite.energy ?? 100) * .3), 1, 'judgement');
      break;
    case 'phoenix':
      if (move.act3Action === 'restore' && (elite.repairs ?? 0) >= 2) return ACT3_PATTERNS.phoenix[0];
      break;
    case 'timekeeper':
      if (step === 0) return { type: 'watch', label: '時間監視', amount: base(18), threshold: 5, extra: base(played >= 8 ? 8 : 5) };
      if (step === 4 && played >= 5 && (elite.boost ?? 0) < 4) return { ...move, label: '行動監査 · 攻撃+2' };
      break;
    case 'archive_guardian':
      if (move.act3Action === 'sync' && (elite.repairs ?? 0) < 2 && archiveGuards(enemies, enemy).some(ally => ally.hp < ally.maxHp)) {
        return special('記録修復 · 護衛HP+6', 'repair');
      }
      break;
    case 'pandemic': {
      const infection = elite.infection ?? 0;
      if (move.act3Action === 'infect') {
        const count = Math.min(2, 8 - (elite.generated ?? 0), 8 - (state?.generatedPollution ?? 0));
        if (count <= 0) return attack('感染射撃', 14);
        if (count < 2) return special(enemy.phase === 2 ? '強制感染 · 手札に汚染1' : '汚染生成 · 捨て札に汚染1', 'infect');
      }
      if (enemy.phase === 1 && step === 3) return block('感染防壁', 12 + infection);
      if (enemy.phase === 1 && step === 4) return attack('感染波', 16 + infection);
      if (enemy.phase === 2 && step === 3) return attack('パンデミック', 24 + infection * 2);
      break;
    }
  }
  return move;
}
