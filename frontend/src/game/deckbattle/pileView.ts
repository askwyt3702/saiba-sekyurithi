// 戦闘中の山札・捨て札確認モーダル向けの表示リスト生成。
// 山札は引く順番を隠して種類・コスト・名前順に整列し、捨て札は最近捨てられた順（新しい順）に並べる。
import { getCardDefinition, getCardKind, getCardStats } from './battle';
import type { BattleState, CardInstance, CardKind } from './types';

export type PileViewKind = 'deck' | 'draw' | 'discard';

const KIND_ORDER: Record<CardKind, number> = {
  attack: 0,
  defense: 1,
  utility: 2,
  curse: 3,
};

function resolveCards(cards: Record<string, CardInstance>, uids: readonly string[]): CardInstance[] {
  const result: CardInstance[] = [];
  for (const uid of uids) {
    const card = cards[uid];
    if (card) result.push(card);
  }
  return result;
}

/** 山札の中身を「引く順番を漏らさない」決定的な順序（種類→コスト→名前→UID）で返す */
export function getDrawPileCards(state: Pick<BattleState, 'cards' | 'drawPile'>): CardInstance[] {
  return resolveCards(state.cards, state.drawPile).sort((a, b) => {
    const defA = getCardDefinition(a.defId);
    const defB = getCardDefinition(b.defId);
    const unplayableDiff = Number(Boolean(defA.unplayable)) - Number(Boolean(defB.unplayable));
    if (unplayableDiff !== 0) return unplayableDiff;
    const kindDiff = KIND_ORDER[getCardKind(a)] - KIND_ORDER[getCardKind(b)];
    if (kindDiff !== 0) return kindDiff;
    const statsA = getCardStats(a);
    const statsB = getCardStats(b);
    const costDiff = statsA.cost - statsB.cost;
    if (costDiff !== 0) return costDiff;
    const nameDiff = statsA.name.localeCompare(statsB.name, 'ja');
    if (nameDiff !== 0) return nameDiff;
    return a.uid.localeCompare(b.uid);
  });
}

/** 捨て札の中身を最近捨てられた順（新しい順）で返す */
export function getDiscardPileCards(state: Pick<BattleState, 'cards' | 'discard'>): CardInstance[] {
  return resolveCards(state.cards, state.discard).reverse();
}

export type DeckSort = 'acquired' | 'cost' | 'level' | 'rarity' | 'name';
const RARITY_ORDER = { common: 0, uncommon: 1, rare: 2 } as const;

/** デッキを見る画面の分類と並び替え。acquired は渡された順(デッキなら獲得順)のまま。元の配列は変えない */
export function filterAndSortCards(cards: readonly CardInstance[], category: CardKind | 'all', sort: DeckSort): CardInstance[] {
  const visible = cards.filter((card) => category === 'all' || getCardKind(card) === category);
  if (sort === 'acquired') return visible;
  return visible.sort((a, b) => {
    if (sort === 'cost') return getCardStats(a).cost - getCardStats(b).cost;
    if (sort === 'level') return b.level - a.level;
    if (sort === 'rarity') return RARITY_ORDER[getCardDefinition(b.defId).rarity] - RARITY_ORDER[getCardDefinition(a.defId).rarity];
    return getCardStats(a).name.localeCompare(getCardStats(b).name, 'ja');
  });
}
