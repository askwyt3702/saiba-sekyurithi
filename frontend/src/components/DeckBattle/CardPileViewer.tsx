// デッキ・山札・捨て札を見る画面。開いたボタンの山だけを、カード一覧型(強化画面と同じ見た目)で見せる。
// - デッキ:分類(すべて・攻撃・防御・補助・呪い)と並び替えを使える
// - 山札:引く順番を隠した並び(pileView.ts の getDrawPileCards)
// - 捨て札:新しい順(getDiscardPileCards)
// カードを選ぶと右側に詳細(効果・経験値・進化ルート)を出す。右上の「戻る」か Esc で閉じる。
import { useState } from 'react';
import { getCardDefinition, getCardStats } from '../../game/deckbattle/battle';
import { getCardKind, getEvolutionBranches } from '../../game/deckbattle/cards';
import { isCurse } from '../../game/deckbattle/curses';
import { INJECTIONS } from '../../game/deckbattle/injections';
import { filterAndSortCards, type DeckSort, type PileViewKind } from '../../game/deckbattle/pileView';
import { getXpProgress, XP_TO_LV2, XP_TO_LV3 } from '../../game/deckbattle/run';
import type { CardInstance, CardKind, LoadoutId } from '../../game/deckbattle/types';
import { playSound } from '../../game/sound/soundEffects';
import { CardFace, CardTile } from './CardFace';
import { CardName } from './CardName';
import { cardTileClass } from './cardTile';
import { EffectText } from './EffectText';
import { GameDialog } from './GameDialog';
import './CardUpgradePicker.css';

const KIND_LABEL: Record<CardKind, string> = { attack: '攻撃', defense: '防御', utility: '補助', curse: '呪い' };
const RARITY_LABEL = { common: 'コモン', uncommon: 'アンコモン', rare: 'レア' };
const TITLES: Record<PileViewKind, string> = { deck: 'デッキ', draw: '山札', discard: '捨て札' };
const NOTES: Partial<Record<PileViewKind, string>> = {
  draw: '※ 引く順番ではありません(シャッフル順を隠して、種類・コスト順に並べています)。',
  discard: '※ 最近捨てられた順に並べています(山札が尽きると、シャッフルされて山札に戻ります)。',
};
const EMPTY: Record<PileViewKind, string> = {
  deck: 'デッキにカードがありません。',
  draw: '山札は空です(次にカードを引くとき、捨て札がシャッフルされて戻ります)。',
  discard: '捨て札はまだありません。',
};
const SORT_LABELS: Record<DeckSort, string> = {
  acquired: '獲得順', cost: 'コスト順', level: 'レベル順', rarity: 'レアリティ順', name: '名前順',
};
const ROUTES = ['A', 'B', 'C', 'D'];

function CardDetail({ card, loadoutId }: { card: CardInstance; loadoutId: LoadoutId }) {
  const def = getCardDefinition(card.defId);
  const stats = getCardStats(card);
  const branches = def.unplayable ? [] : getEvolutionBranches(def.id, loadoutId);
  return (
    <>
      <div className="pile-detail__top">
        <CardTile card={card} className="pile-detail__card" />
        <div className="pile-detail__info">
          <CardName as="h3" name={stats.name} />
          <p>{isCurse(card.defId) ? '呪い' : KIND_LABEL[getCardKind(card)]} · {RARITY_LABEL[def.rarity]}</p>
          <p>{def.unplayable ? '使用できないカード' : `${stats.cost} EN · ${getXpProgress(card).label}`}</p>
          {card.injection && <p className="pile-detail__tag">◆ {INJECTIONS[card.injection][0]} · {INJECTIONS[card.injection][1]}</p>}
          {def.oncePerTurn && <p className="pile-detail__tag">1ターンに1回使えます。</p>}
        </div>
      </div>
      {!def.unplayable && (
        <>
          <h4>進化ルート</h4>
          <ol className="pile-detail__levels">
            {([1, 2] as const).map((level) => (
              <li key={level} data-current={card.level === level || undefined}>
                <strong>Lv.{level}{level === card.level ? ' · 現在' : level < card.level ? ' · 到達済み' : ` · 累計XP ${XP_TO_LV2}`}</strong>
                <span>{def.levels[level].cost} EN · <EffectText text={def.levels[level].text} /></span>
              </li>
            ))}
          </ol>
          {branches.length > 0 && (
            <>
              <p className="pile-detail__branch-head">Lv.3 で進化先を選ぶ · 累計XP {XP_TO_LV3}</p>
              <div className="upgrade-branches">
                {branches.map((branch, index) => (
                  <figure key={branch.id} data-current={card.branchId === branch.id || undefined}>
                    <figcaption>
                      進化先 {ROUTES[index] ?? index + 1}
                      {card.branchId === branch.id ? ' · 選択済み' : card.branchId ? '' : card.xp < XP_TO_LV3 ? ` · あとXP ${XP_TO_LV3 - card.xp}` : ' · 進化候補'}
                    </figcaption>
                    <CardTile card={{ ...card, level: 3, branchId: branch.id }} />
                  </figure>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </>
  );
}

export function CardPileViewer({ view, cards, loadoutId, onClose }: {
  /** どの山を見るか。開いたボタンの山だけを見せる */
  view: PileViewKind;
  /** 見せるカード(山札・捨て札は pileView.ts で並べたもの、デッキは獲得順) */
  cards: CardInstance[];
  loadoutId: LoadoutId;
  onClose: () => void;
}) {
  const [category, setCategory] = useState<CardKind | 'all'>('all');
  const [sort, setSort] = useState<DeckSort>('acquired');
  const [selectedUid, setSelectedUid] = useState<string>();
  const isDeck = view === 'deck';
  const visible = isDeck ? filterAndSortCards(cards, category, sort) : cards;
  const selected = visible.find((card) => card.uid === selectedUid) ?? visible[0];
  const title = TITLES[view];
  const close = () => {
    playSound('uiCancel');
    onClose();
  };

  return (
    <GameDialog label={title} onClose={close} full>
      <section className="upgrade-picker pile-viewer" aria-label={`${title}の一覧`}>
        <header className="upgrade-picker__head pile-viewer__head">
          <div>
            <h2>{title} <small>{isDeck && category !== 'all' ? `${visible.length} / ` : ''}{cards.length}枚</small></h2>
            {NOTES[view] && <p>{NOTES[view]}</p>}
          </div>
          {isDeck && (
            <div className="pile-viewer__filters">
              <div role="group" aria-label="カードの分類">
                {(['all', 'attack', 'defense', 'utility', 'curse'] as const).map((kind) => (
                  <button key={kind} type="button" className="db-btn" aria-pressed={kind === category}
                    onClick={() => { playSound('uiTab'); setCategory(kind); }}>
                    {kind === 'all' ? 'すべて' : KIND_LABEL[kind]}
                  </button>
                ))}
              </div>
              <label>並び替え
                <select value={sort} onChange={(event) => { playSound('uiTab'); setSort(event.target.value as DeckSort); }}>
                  {(Object.keys(SORT_LABELS) as DeckSort[]).map((key) => <option key={key} value={key}>{SORT_LABELS[key]}</option>)}
                </select>
              </label>
            </div>
          )}
          <button type="button" className="db-btn db-btn--ghost upgrade-picker__skip pile-viewer__back" onClick={close}>
            ← 戻る<small>Esc でも閉じます</small>
          </button>
        </header>
        <div className="upgrade-picker__body">
          <div className="upgrade-picker__grid" role="group" aria-label={`${title}のカード ${visible.length}枚`}>
            {visible.length === 0 && <p className="upgrade-picker__empty">{cards.length === 0 ? EMPTY[view] : 'この分類のカードはありません。'}</p>}
            {visible.map((card) => (
              <button key={card.uid} type="button" aria-pressed={selected?.uid === card.uid}
                className={`${cardTileClass(card)} upgrade-pick-card${selected?.uid === card.uid ? ' upgrade-pick-card--selected' : ''}`}
                onClick={() => { playSound('uiTab'); setSelectedUid(card.uid); }}>
                <CardFace card={card} />
              </button>
            ))}
          </div>
          <aside className="upgrade-picker__preview pile-detail" aria-live="polite" aria-label="選んだカードの詳細">
            {selected ? <CardDetail card={selected} loadoutId={loadoutId} />
              : <p className="upgrade-picker__empty">表示するカードがありません。</p>}
          </aside>
        </div>
      </section>
    </GameDialog>
  );
}
