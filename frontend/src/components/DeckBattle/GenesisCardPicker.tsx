// GENESIS で「再構築権限」「進化の特異点」を選んだあと、強化するカードを選ぶ画面。
// カード一覧を画面全体に重ねて格子状に並べ、選ぶと右側に「今 → 強化後」(進化先の候補)を出す。
// 決定ボタンを押すまでは確定しない。左端の目のボタンで一覧を隠すと、後ろの GENESIS のセリフや HP が見える。
// 隠しても一覧は消さずに残すので、選択中のカードとスクロール位置はそのまま戻る。
import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { getCardDefinition, getCardStats } from '../../game/deckbattle/battle';
import { genesisCardCandidates, genesisCardMode, genesisCardPreview } from '../../game/deckbattle/genesisPicker';
import { INJECTIONS } from '../../game/deckbattle/injections';
import { RELIC_DEFINITIONS } from '../../game/deckbattle/relics';
import type { CardInstance, CardKind, RunState } from '../../game/deckbattle/types';
import { playSound } from '../../game/sound/soundEffects';
import { GameIcon } from '../GameIcon/GameIcon';
import { CardArtwork } from './CardArtwork';
import { CardName } from './CardName';
import { EffectText } from './EffectText';
import './GenesisCardPicker.css';

const KIND_LABEL: Record<CardKind, string> = { attack: '攻撃', defense: '防御', utility: '補助', curse: '呪い' };
const ROUTES = ['A', 'B', 'C', 'D'];

/** 戦闘や報酬画面と同じ見た目のカード(ボタンの中にも置けるよう span で組む) */
function GenesisCardFace({ card }: { card: CardInstance }) {
  const def = getCardDefinition(card.defId);
  const stats = getCardStats(card);
  return (
    <>
      <span className="db-card__cost">{stats.cost}</span>
      <span className="db-card__band">{KIND_LABEL[def.kind]}
        {card.injection && <span className="db-card__injection" title={`${INJECTIONS[card.injection][0]} · ${INJECTIONS[card.injection][1]}`}> ◆</span>}
      </span>
      <CardArtwork defId={def.id} kind={def.kind} rarity={def.rarity} level={card.level} branchId={card.branchId} />
      <CardName className="db-card__name" name={stats.name} />
      <span className="db-card__desc"><EffectText text={stats.text} /></span>
      <span className="db-card__level">Lv.{card.level}</span>
    </>
  );
}

function cardClass(card: CardInstance) {
  const def = getCardDefinition(card.defId);
  return `db-card db-card--${def.kind} db-card--${def.rarity}`;
}

function EyeIcon({ closed }: { closed: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" fill="none" stroke="currentColor"
        strokeWidth="1.9" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="3.1" fill="none" stroke="currentColor" strokeWidth="1.9" />
      {closed && <path d="M4 4 20 20" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />}
    </svg>
  );
}

export function GenesisCardPicker({ run, hidden, onToggleHidden, onConfirm, continueLabel, onContinue }: {
  run: RunState;
  hidden: boolean;
  onToggleHidden: () => void;
  onConfirm: (uid: string) => void;
  continueLabel: string;
  onContinue: () => void;
}) {
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const panel = useRef<HTMLElement>(null);
  const mode = genesisCardMode(run);
  const cards = genesisCardCandidates(run);
  const preview = genesisCardPreview(run, selectedUid);
  const remaining = run.intermission?.remaining ?? 0;
  const relicId = run.intermission?.relicId;

  // React 18 には inert の属性が無いので、隠している間は直接付ける(後ろの画面からキーボードで触れないように)
  useLayoutEffect(() => {
    if (panel.current) panel.current.inert = hidden;
  }, [hidden]);

  if (!mode || cards.length === 0) return null;

  const select = (uid: string) => {
    playSound('uiTab');
    setSelectedUid((current) => (current === uid ? null : uid));
  };
  const cancel = () => {
    playSound('uiCancel');
    setSelectedUid(null);
  };
  const confirm = () => {
    if (!preview) return;
    playSound(mode === 'inject' ? 'codeInject' : 'levelUp');
    onConfirm(preview.before.uid);
    setSelectedUid(null);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && preview) {
      event.stopPropagation();
      cancel();
    }
  };
  const previewName = preview ? getCardStats(preview.before).name : '';

  return (
    <>
      <button type="button" className="genesis-eye" aria-label="カード一覧を隠す" aria-pressed={hidden}
        title={hidden ? 'カード一覧を表示する' : 'カード一覧を隠す'}
        onClick={() => { playSound('uiTab'); onToggleHidden(); }}>
        <EyeIcon closed={hidden} />
        <span>{hidden ? '一覧を表示' : '一覧を隠す'}</span>
      </button>
      <section ref={panel} className={`genesis-picker${hidden ? ' genesis-picker--hidden' : ''}`}
        aria-label="強化するカードを選ぶ" onKeyDown={onKeyDown}>
        <header className="genesis-picker__head">
          <div>
            <h2><GameIcon name="check" /> 権限獲得 · {relicId ? RELIC_DEFINITIONS[relicId].name : ''}</h2>
            <p>
              {mode === 'evolve' ? 'Lv.3 にして分岐進化させるカードを選んでください。' : '防衛拡張(使用時FW+3)を付与するカードを選んでください。'}
              <b>残り {remaining} 枚</b>
            </p>
          </div>
          <button type="button" className="db-btn db-btn--ghost genesis-picker__skip"
            title="残りの選択は使わずに進みます" onClick={() => { playSound('click'); onContinue(); }}>
            {continueLabel}<small>残りを使わずに進む</small>
          </button>
        </header>
        <div className="genesis-picker__body">
          <div className="genesis-picker__grid" role="group" aria-label={`強化できるカード ${cards.length}枚`}>
            {cards.map((card) => (
              <button key={card.uid} type="button" aria-pressed={selectedUid === card.uid}
                className={`${cardClass(card)} genesis-pick-card${selectedUid === card.uid ? ' genesis-pick-card--selected' : ''}`}
                onClick={() => select(card.uid)}>
                <GenesisCardFace card={card} />
                {selectedUid === card.uid && <span className="genesis-pick-card__badge">選択中</span>}
              </button>
            ))}
          </div>
          <aside className="genesis-picker__preview" aria-live="polite" aria-label="強化後の効果">
            {preview ? (
              <>
                <h3><CardName inline name={previewName} /> の強化内容</h3>
                <div className={`genesis-compare genesis-compare--${preview.mode}`}>
                  <figure>
                    <figcaption>現在 · Lv.{preview.before.level}</figcaption>
                    <span className={cardClass(preview.before)}><GenesisCardFace card={preview.before} /></span>
                  </figure>
                  <span className="genesis-compare__arrow" aria-hidden="true">▶</span>
                  {preview.mode === 'inject' ? (
                    <figure>
                      <figcaption>強化後 · ◆ {INJECTIONS.defend[0]}</figcaption>
                      <span className={cardClass(preview.after[0])}><GenesisCardFace card={preview.after[0]} /></span>
                    </figure>
                  ) : (
                    <p className="genesis-compare__note">
                      <strong>Lv.3 に到達</strong>
                      決定すると、下の進化先から1つを選んで分岐進化します。
                    </p>
                  )}
                </div>
                {preview.mode === 'evolve' && (
                  <div className={`genesis-branches genesis-branches--${preview.after.length}`}>
                    {preview.after.map((card, index) => (
                      <figure key={card.branchId}>
                        <figcaption>進化先 {ROUTES[index] ?? index + 1}</figcaption>
                        <span className={cardClass(card)}><GenesisCardFace card={card} /></span>
                      </figure>
                    ))}
                  </div>
                )}
                <div className="genesis-picker__actions">
                  <button type="button" className="db-btn db-btn--ghost" onClick={cancel}>取り消す</button>
                  <button type="button" className="db-btn genesis-picker__confirm" onClick={confirm}>
                    {mode === 'evolve' ? 'Lv.3 に強化する' : '防衛拡張を付与する'}
                  </button>
                </div>
              </>
            ) : (
              <p className="genesis-picker__empty">
                左の一覧からカードを選ぶと、<br />今の効果と強化後の効果を比べられます。
                {mode === 'evolve' && <><br />進化先の候補もここに表示されます。</>}
              </p>
            )}
          </aside>
        </div>
      </section>
    </>
  );
}
