import { useState } from 'react';
import { getCardStats } from '../../game/deckbattle/battle';
import { INJECTIONS, injectionIssue, type InjectionId } from '../../game/deckbattle/injections';
import type { RunState } from '../../game/deckbattle/types';
import './Expansion.css';

export function InjectionDialog({ run, offer, onConfirm, onClose }: {
  run: RunState;
  offer: InjectionId;
  onConfirm: (uid: string) => void;
  onClose: () => void;
}) {
  const [selected, select] = useState<string>();
  const [complete, setComplete] = useState(false);
  const card = run.deck.find((item) => item.uid === selected);
  const eligible = card && !injectionIssue(card, offer);
  const [name, description] = INJECTIONS[offer];
  const after = card && getCardStats({ ...card, injection: offer });
  return (
    <div className="db-overlay" role="dialog" aria-modal="true" aria-label="コードインジェクション">
      <section className="db-expansion db-injection">
        <h2>CODE INJECTION // コードインジェクション</h2>
        <p>◆ {name} · {description}</p>
        {complete ? (
          <article className="db-injection__complete" role="status">
            <span className="db-injection__stream" aria-hidden="true">0011 1101 0010 1011 1001</span>
            <strong>改造完了 · {after?.name}</strong><p>{after?.text}</p>
          </article>
        ) : (
          <div className="db-injection__body">
            <div className="db-injection__deck">
              {run.deck.map((item) => {
                const reason = injectionIssue(item, offer);
                return <button className="db-btn" type="button" key={item.uid} disabled={Boolean(reason)}
                  aria-pressed={selected === item.uid} onClick={() => select(item.uid)}>
                  {getCardStats(item).name} · Lv.{item.level}{reason && ` · ${reason}`}
                </button>;
              })}
            </div>
            {eligible && <div>
              <h3>改造前</h3><p>{getCardStats(card).cost}EN · {getCardStats(card).text}</p>
              <h3>改造後</h3><p>{after?.cost}EN · {after?.text}</p>
            </div>}
          </div>
        )}
        <footer>
          {!complete && <button type="button" className="db-btn" disabled={!eligible} onClick={() => {
            if (!card) return;
            onConfirm(card.uid);
            setComplete(true);
          }}>改造を確定</button>}
          <button type="button" className="db-btn" onClick={onClose}>{complete ? '演出を閉じる' : 'キャンセル'}</button>
        </footer>
      </section>
    </div>
  );
}
