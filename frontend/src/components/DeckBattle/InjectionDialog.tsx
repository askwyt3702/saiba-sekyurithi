import { useRef, useState } from 'react';
import { getCardStats } from '../../game/deckbattle/battle';
import { INJECTIONS, injectionIssue, type InjectionId } from '../../game/deckbattle/injections';
import type { RunState } from '../../game/deckbattle/types';
import { playSound } from '../../game/sound/soundEffects';
import { CardFace, CardTile } from './CardFace';
import { cardTileClass } from './cardTile';
import { ReviewModal } from './ReviewModal';
import { isCurse } from '../../game/deckbattle/curses';

const EFFECT_NAMES = { damage: 'ダメージ', block: 'FW', heal: '回復' };

export function InjectionDialog({ run, offer, onConfirm, onClose }: {
  run: RunState;
  offer: InjectionId;
  onConfirm: (uid: string) => void;
  onClose: () => void;
}) {
  const [selected, select] = useState<string>();
  const [complete, setComplete] = useState(false);
  const confirmed = useRef(false);
  const card = run.deck.find((item) => item.uid === selected);
  const eligible = card && !injectionIssue(card, offer);
  const [name, description] = INJECTIONS[offer];
  const before = card && getCardStats(card);
  const modified = card && { ...card, injection: offer };
  const after = modified && getCardStats(modified);
  const differences = before && after ? before.effects.flatMap((effect, index) => {
    const next = after.effects[index];
    if ((effect.type !== 'damage' && effect.type !== 'block' && effect.type !== 'heal') ||
      !next || next.type !== effect.type || !('amount' in next) || effect.amount === next.amount) return [];
    return [{ name: EFFECT_NAMES[effect.type], before: effect.amount, after: next.amount, index }];
  }) : [];
  return (
    <ReviewModal label="コードインジェクション" onClose={onClose}>
      <section className="db-review-layout db-injection">
        <header className="db-review-head">
          <h2>CODE INJECTION // コードインジェクション</h2>
          <p className="db-review-program">◆ {name} · {description}</p>
          {!complete && <p className="db-review-muted">改造するカードをデッキから1枚選んでください。</p>}
        </header>
        {complete ? (
          <article className="db-review-body db-review-confirmed" role="status">
            <span className="db-injection__stream" aria-hidden="true">0011 1101 0010 1011 1001</span>
            <strong>改造完了 · {name}</strong>
            {modified && <CardTile card={modified} className="db-card--pick db-card--pick-single" />}
          </article>
        ) : (
          <div className="db-review-body db-review-inject-grid">
            <section className="db-review-scroll" aria-label="所持デッキ">
              <h3>所持デッキ · {run.deck.length}枚</h3>
              <div className="db-card-pick-grid db-card-pick-grid--compact">
                {run.deck.map((item) => {
                  const reason = injectionIssue(item, offer);
                  const isSelected = selected === item.uid;
                  return (
                    <button
                      className={`${cardTileClass(item)} db-card--pick${isSelected ? ' db-card--pick-selected' : ''}`}
                      type="button"
                      key={item.uid}
                      disabled={Boolean(reason)}
                      aria-pressed={isSelected}
                      onClick={() => { playSound('uiTab'); select(item.uid); }}
                    >
                      <CardFace card={item} />
                      <span className={`db-card__action-tag ${reason ? 'db-card__action-tag--muted' : isSelected ? 'db-card__action-tag--buy' : ''}`}>
                        {isCurse(item.defId) ? '呪い・不可' : reason ? `不可(${reason})` : isSelected ? '選択中' : '改造可能'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
            <section className="db-review-scroll" aria-label="改造前後の比較" aria-live="polite">
              <h3>改造前後の比較</h3>
              {eligible && card && modified && before && after ? <>
                <div className="db-review-comparison">
                  <div><h3>BEFORE // 改造前</h3><CardTile card={card} className="db-card--pick" /></div>
                  <div><h3>AFTER // 改造後</h3><CardTile card={modified} className="db-card--pick db-card--pick-selected" /></div>
                </div>
                <ul className="db-review-changes">
                  {before.cost !== after.cost && <li>コスト {before.cost} → <strong>{after.cost} EN</strong></li>}
                  {differences.map((diff) => <li key={diff.index}>{diff.name} {diff.before} → <strong>{diff.after}</strong></li>)}
                  <li><strong>{name}</strong> · {description}</li>
                </ul>
              </> : <p className="db-review-empty">左のデッキからカードを選ぶと、改造前後の効果を比較できます。</p>}
            </section>
          </div>
        )}
        <footer className="db-review-footer">
          {!complete && <button type="button" className="db-btn" onClick={() => { playSound('uiCancel'); onClose(); }}>キャンセル</button>}
          {complete ? <button type="button" className="db-btn db-review-primary" onClick={() => { playSound('click'); onClose(); }}>演出を終了して戻る</button>
            : <button type="button" className="db-btn db-review-primary" disabled={!eligible} onClick={() => {
            if (!eligible || !card || confirmed.current) return;
            confirmed.current = true;
            playSound('codeInject');
            onConfirm(card.uid);
            setComplete(true);
          }}>改造を確定</button>}
        </footer>
      </section>
    </ReviewModal>
  );
}
