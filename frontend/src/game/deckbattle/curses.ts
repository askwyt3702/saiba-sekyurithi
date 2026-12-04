import type { CardDefinition, RunState } from './types';

export const CURSES = {
  corrupt_code: ['破損コード', '手札にある間、そのターンに最初に使うカードのコスト+1。'],
  curse_backdoor: ['バックドア', '手札にあるとターン終了時にHP−2。'],
  memory_leak: ['メモリリーク', '手札にあると次ターンの帯域−1。'],
  infected_file: ['感染ファイル', '手札にあるとターン終了時にノイズ1枚を捨て札へ追加。'],
  surveillance_tag: ['監視タグ', '手札にある間、攻撃カードの直接ダメージ−2。'],
  lost_privilege: ['権限喪失', '手札にある間、FW獲得量−25%。'],
  runaway_process: ['暴走プロセス', '引くたびにHP−2。'],
  encryption_fault: ['暗号化障害', '初期手札に優先して加わる。手札にある間、カードの効果で引く枚数−1。'],
  data_destruction: ['データ破壊', '手札にあるとターン終了時にHP−4。'],
  zero_day_infection: ['ゼロデイ感染', '手札にあるとターン終了時に侵食+2。'],
} as const;

export type CurseId = keyof typeof CURSES;
export const CURSE_DEFINITIONS = Object.fromEntries(Object.entries(CURSES).map(([id, [name, text]]) => {
  const stats = { cost: 0, effects: [], text };
  return [id, { id, name, kind: 'curse', rarity: 'common', affiliation: 'colorless', lore: '除去するまでデッキに残る呪い。',
    levels: { 1: stats, 2: stats }, branches: [], unplayable: true } satisfies CardDefinition];
}));

export function isCurse(id: string): id is CurseId {
  return Object.hasOwn(CURSES, id);
}

export function acquireCurse(run: RunState, id: CurseId): RunState {
  if (run.relics.includes('curse_quarantine') && !run.curseQuarantined) return { ...run, curseQuarantined: true };
  return { ...run, nextUid: run.nextUid + 1, cursesGained: (run.cursesGained ?? 0) + 1,
    deck: [...run.deck, { uid: `c${run.nextUid}`, defId: id, level: 1, xp: 0 }] };
}
