import type { CardDefinition, CardStats } from './types';

function counterCard(id: string, name: string, kind: CardDefinition['kind'], type: 'cleanse' | 'statusGuard',
  block = 0): CardDefinition {
  const stats = (amount: number, fw: number): CardStats => ({
    cost: 1,
    effects: [{ type, amount }, ...(fw ? [{ type: 'block' as const, amount: fw }] : [])],
    text: (type === 'cleanse' ? `デバフを${amount}種類浄化。` : `次のデバフを${amount}回防ぐ。`) + (fw ? `FW+${fw}。` : ''),
  });
  return {
    id, name, kind, affiliation: 'common', rarity: 'uncommon', lore: '異常な処理を隔離し、防御を立て直す。',
    levels: { 1: stats(1, block), 2: stats(type === 'cleanse' ? 2 : 1, block + 2) },
    branches: [
      { ...stats(type === 'cleanse' ? 2 : 1, block + 3), cost: 0, id: `${id}_fast`, name: `${name}・緊急` },
      { ...stats(2, block + 6), id: `${id}_shield`, name: `${name}・堅牢` },
    ],
  };
}

export const COUNTER_CARDS = {
  purge_protocol: counterCard('purge_protocol', '浄化プロトコル', 'utility', 'cleanse'),
  security_patch: counterCard('security_patch', 'セキュリティパッチ', 'utility', 'statusGuard'),
  emergency_reboot: counterCard('emergency_reboot', '緊急再起動', 'defense', 'cleanse', 5),
};
