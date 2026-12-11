// カード一覧型の画面(強化・デッキ・経験値)で使うカードの外枠のクラス名。
import { getCardDefinition, getCardKind } from '../../game/deckbattle/battle';
import type { CardInstance } from '../../game/deckbattle/types';

export function cardTileClass(card: CardInstance): string {
  const def = getCardDefinition(card.defId);
  return `db-card db-card--${getCardKind(card)} db-card--${def.rarity}${def.unplayable ? ' db-card--noise' : ''}`;
}
