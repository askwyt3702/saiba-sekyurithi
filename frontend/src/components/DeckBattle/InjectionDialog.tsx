import { useRef, useState } from 'react';
import { getCardStats } from '../../game/deckbattle/battle';
import { INJECTIONS, injectionIssue, type InjectionId } from '../../game/deckbattle/injections';
import type { RunState } from '../../game/deckbattle/types';
import { playSound } from '../../game/sound/soundEffects';
import { ReviewCard } from './ReviewCard';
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
            {modified && <ReviewCard card={modified} artwork />}
          </article>
        ) : (
          <div className="db-review-body db-review-inject-grid">
            <section className="db-review-scroll" aria-label="所持デッキ">
              <h3>所持デッキ · {run.deck.length}枚</h3>
              {run.deck.map((item) => {
                const reason = injectionIssue(item, offer);
                return <button className="db-btn db-review-inject-card" type="button" key={item.uid} disabled={Boolean(reason)}
                  aria-pressed={selected === item.uid} onClick={() => { playSound('uiTab'); select(item.uid); }}>
                  <ReviewCard card={item} />
                  <span className="db-review-muted">{isCurse(item.defId) ? '改造不可 · 呪いカード' :
                    reason ? `改造不可 · ${reason}` : selected === item.uid ? '選択中' : '改造可能'}</span>
                </button>;
              })}
            </section>
            <section className="db-review-scroll" aria-label="改造前後の比較" aria-live="polite">
              <h3>改造前後の比較</h3>
              {eligible && card && modified && before && after ? <>
                <div className="db-review-comparison">
                  <div><h3>BEFORE // 改造前</h3><ReviewCard card={card} artwork /></div>
                  <div><h3>AFTER // 改造後</h3><ReviewCard card={modified} artwork /></div>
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
