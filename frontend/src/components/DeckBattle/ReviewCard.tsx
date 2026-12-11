import { getCardDefinition, getCardKind, getCardStats } from '../../game/deckbattle/battle';
import { INJECTIONS } from '../../game/deckbattle/injections';
import { CARD_KIND_ICON } from '../../game/deckbattle/icons';
import type { CardInstance } from '../../game/deckbattle/types';
import { GameIcon } from '../GameIcon/GameIcon';
import { CardArtwork } from './CardArtwork';
import { EffectText } from './EffectText';
import { CardName } from './CardName';

const KINDS = { attack: '攻撃', defense: '防御', utility: '補助', curse: '呪い' };
const RARITIES = { common: 'コモン', uncommon: 'アンコモン', rare: 'レア' };

export function ReviewCard({ card, artwork = false, plays }: { card: CardInstance; artwork?: boolean; plays?: number | string }) {
  const def = getCardDefinition(card.defId);
  const stats = getCardStats(card);
  return <span className={`db-review-card db-review-card--${def.rarity}${def.kind === 'curse' ? ' db-review-card--curse' : ''}`}>
    <span className="db-review-card__name"><GameIcon name={CARD_KIND_ICON[getCardKind(card)]} /> <CardName inline name={stats.name} /></span>
    <span className="db-review-card__meta">{KINDS[def.kind]} · {RARITIES[def.rarity]} · {def.unplayable ? '使用不可' :
      `${stats.cost} EN · Lv.${card.level} · XP ${card.xp}`}</span>
    {artwork && <CardArtwork defId={def.id} kind={getCardKind(card)} rarity={def.rarity} level={card.level} branchId={card.branchId} />}
    <span className="db-review-card__text"><EffectText text={stats.text} /></span>
    {(card.injection || card.branchId || plays !== undefined) && <span className="db-review-card__meta">
      {card.branchId && '分岐進化済み · '}{card.injection && `◆ ${INJECTIONS[card.injection][0]} · `}
      {plays !== undefined ? `使用 ${typeof plays === 'number' ? `${plays}回` : plays}` : card.uid}
    </span>}
    {!artwork && plays === undefined && !card.injection && !card.branchId && <span className="db-review-card__meta">{card.uid}</span>}
  </span>;
}
