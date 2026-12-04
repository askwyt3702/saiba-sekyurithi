export const STATUSES = {
  erosion: { name: '侵食', icon: 'burn', max: 8, description: 'ターン終了時に蓄積分のHPダメージ。FWを無視し、発動後に蓄積−2。' },
  lockout: { name: '権限封鎖', icon: 'key', max: 1, description: '次に使うカードの帯域コスト+1。使用するかターン終了で解除。' },
  disruption: { name: '通信妨害', icon: 'jammer', max: 2, description: '次の通常ドローを蓄積分減らす。通常ドローは最低3枚。' },
  overload: { name: '過負荷', icon: 'overclock', max: 4, description: 'ターン中の4枚目のカード使用でHP−4。追加発動は数えず、ターンに1回。' },
  collapse: { name: 'FW崩壊', icon: 'shield', max: 1, description: '新たに獲得するFWが35%減少する。' },
  tracking: { name: '追跡', icon: 'detect', max: 3, description: '敵の直接攻撃を1ヒットあたり蓄積分強める。' },
  delay: { name: '処理遅延', icon: 'bus', max: 2, description: '次ターンの基本帯域を蓄積分減らす。基本帯域は最低1。' },
  inhibit: { name: '修復阻害', icon: 'heal', max: 1, description: '戦闘中の回復量が50%減少する。' },
} as const;

export type StatusId = keyof typeof STATUSES;
export type PlayerStatuses = Partial<Record<StatusId, { amount: number; turns: number }>>;

export function addStatus(statuses: PlayerStatuses, id: StatusId, amount: number, turns: number): PlayerStatuses {
  const current = statuses[id];
  return { ...statuses, [id]: { amount: Math.min(STATUSES[id].max, (current?.amount ?? 0) + amount),
    turns: Math.max(current?.turns ?? 0, turns) } };
}
