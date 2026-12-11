// 戦闘や報酬画面と同じ見た目のカードの中身(ボタンの中にも置けるよう span で組む)。
// 外枠のクラスは cardTile.ts の cardTileClass を使う。カード一覧型の画面(強化・デッキ・経験値)で共通。
import { getCardDefinition, getCardKind, getCardStats } from '../../game/deckbattle/battle';
import { isCurse } from '../../game/deckbattle/curses';
import { INJECTIONS } from '../../game/deckbattle/injections';
import type { CardInstance, CardKind } from '../../game/deckbattle/types';
import { CardArtwork } from './CardArtwork';
import { cardTileClass } from './cardTile';
import { CardName } from './CardName';
import { EffectText } from './EffectText';
import { GameIcon } from '../GameIcon/GameIcon';
import { tip } from './tip';

const KIND_LABEL: Record<CardKind, string> = { attack: '攻撃', defense: '防御', utility: '補助', curse: '呪い' };

export function CardFace({ card }: { card: CardInstance }) {
  const def = getCardDefinition(card.defId);
  const stats = getCardStats(card);
  return (
    <>
      <span className="db-card__cost">{def.unplayable ? '×' : stats.cost}</span>
      <span className="db-card__band">{isCurse(card.defId) ? <><GameIcon name="warning" /> 呪い</> : def.unplayable ? 'NOISE' : KIND_LABEL[getCardKind(card)]}
        {card.injection && <span className="db-card__injection" {...tip(INJECTIONS[card.injection][1], `改造:${INJECTIONS[card.injection][0]}`, 'buff')}> ◆</span>}
      </span>
      <CardArtwork defId={def.id} kind={getCardKind(card)} rarity={def.rarity} level={card.level} branchId={card.branchId} />
      <CardName className="db-card__name" name={stats.name} />
      <span className="db-card__desc"><EffectText text={stats.text} /></span>
      {!def.unplayable && <span className="db-card__level">Lv.{card.level}</span>}
    </>
  );
}

/** 一覧の外(右側の詳細など)に置く1枚。ボタンではない */
export function CardTile({ card, className = '' }: { card: CardInstance; className?: string }) {
  return (
    <span className={`${cardTileClass(card)}${className ? ` ${className}` : ''}`}>
      <CardFace card={card} />
    </span>
  );
}
