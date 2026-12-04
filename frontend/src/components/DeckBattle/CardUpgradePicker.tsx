// カードを強化する画面(GENESIS の再構築権限・進化の特異点、休憩マスのカード即チューニングで共通)。
// カード一覧を場面全体に重ねて格子状に並べ、選ぶと右側に「今 → 強化後」(進化先の候補)を出す。
// 決定ボタンを押すまでは確定しない。左端の目のボタンで一覧を隠すと、後ろの場面(セリフや HP)が見える。
// 隠しても一覧は消さずに残すので、選択中のカードとスクロール位置はそのまま戻る。
// 置く場所(親)は position: relative にしておくこと(一覧と目のボタンは親いっぱいに重ねる)。
import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { getCardDefinition, getCardStats } from '../../game/deckbattle/battle';
import { INJECTIONS } from '../../game/deckbattle/injections';
import type { CardUpgradePreview } from '../../game/deckbattle/upgradePicker';
import type { CardInstance, CardKind } from '../../game/deckbattle/types';
import { playSound, type SoundEffectType } from '../../game/sound/soundEffects';
import { CardArtwork } from './CardArtwork';
import { CardName } from './CardName';
import { EffectText } from './EffectText';
import './CardUpgradePicker.css';

const KIND_LABEL: Record<CardKind, string> = { attack: '攻撃', defense: '防御', utility: '補助', curse: '呪い' };
const ROUTES = ['A', 'B', 'C', 'D'];

/** 戦闘や報酬画面と同じ見た目のカード(ボタンの中にも置けるよう span で組む) */
function UpgradeCardFace({ card }: { card: CardInstance }) {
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

function afterCaption(preview: CardUpgradePreview) {
  const card = preview.after[0];
  if (preview.mode === 'inject' && card.injection) return `強化後 · ◆ ${INJECTIONS[card.injection][0]}`;
  return `強化後 · Lv.${card.level}`;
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

export interface CardUpgradePickerProps {
  /** 見出し(アイコン込み) */
  title: ReactNode;
  /** 見出しの下の説明 */
  description: string;
  /** 説明の横に出す札(例:残り 2 枚) */
  badge?: string;
  cards: CardInstance[];
  /** 選んだカードの「今 → 強化後」。ルール側の関数(upgradePicker.ts)で計算する */
  getPreview: (uid: string | null) => CardUpgradePreview | null;
  /** 決定ボタンの文言 */
  confirmLabel: (preview: CardUpgradePreview) => string;
  /** 決定時の効果音。親が鳴らす場合は省略 */
  confirmSound?: SoundEffectType;
  onConfirm: (uid: string) => void;
  /** 右上のボタン(先へ進む・戻るなど) */
  headerAction: { label: string; sub?: string; title?: string; onClick: () => void };
  hidden: boolean;
  onToggleHidden: () => void;
}

export function CardUpgradePicker({
  title, description, badge, cards, getPreview, confirmLabel, confirmSound, onConfirm, headerAction, hidden, onToggleHidden,
}: CardUpgradePickerProps) {
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const panel = useRef<HTMLElement>(null);
  const preview = getPreview(selectedUid);

  // React 18 には inert の属性が無いので、隠している間は直接付ける(隠れた一覧にキーボードで移らないように)
  useLayoutEffect(() => {
    if (panel.current) panel.current.inert = hidden;
  }, [hidden]);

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
    if (confirmSound) playSound(confirmSound);
    onConfirm(preview.before.uid);
    setSelectedUid(null);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && preview) {
      event.stopPropagation();
      cancel();
    }
  };

  return (
    <>
      <button type="button" className="upgrade-eye" aria-label="カード一覧を隠す" aria-pressed={hidden}
        title={hidden ? 'カード一覧を表示する' : 'カード一覧を隠す'}
        onClick={() => { playSound('uiTab'); onToggleHidden(); }}>
        <EyeIcon closed={hidden} />
        <span>{hidden ? '一覧を表示' : '一覧を隠す'}</span>
      </button>
      <section ref={panel} className={`upgrade-picker${hidden ? ' upgrade-picker--hidden' : ''}`}
        aria-label="強化するカードを選ぶ" onKeyDown={onKeyDown}>
        <header className="upgrade-picker__head">
          <div>
            <h2>{title}</h2>
            <p>{description}{badge && <b>{badge}</b>}</p>
          </div>
          <button type="button" className="db-btn db-btn--ghost upgrade-picker__skip" title={headerAction.title}
            onClick={() => { playSound('click'); headerAction.onClick(); }}>
            {headerAction.label}{headerAction.sub && <small>{headerAction.sub}</small>}
          </button>
        </header>
        <div className="upgrade-picker__body">
          <div className="upgrade-picker__grid" role="group" aria-label={`強化できるカード ${cards.length}枚`}>
            {cards.map((card) => (
              <button key={card.uid} type="button" aria-pressed={selectedUid === card.uid} data-growth-card={card.uid}
                className={`${cardClass(card)} upgrade-pick-card${selectedUid === card.uid ? ' upgrade-pick-card--selected' : ''}`}
                onClick={() => select(card.uid)}>
                <UpgradeCardFace card={card} />
                {selectedUid === card.uid && <span className="upgrade-pick-card__badge">選択中</span>}
              </button>
            ))}
          </div>
          <aside className="upgrade-picker__preview" aria-live="polite" aria-label="強化後の効果">
            {preview ? (
              <>
                <h3><CardName inline name={getCardStats(preview.before).name} /> の強化内容</h3>
                <div className={`upgrade-compare upgrade-compare--${preview.mode}`}>
                  <figure>
                    <figcaption>現在 · Lv.{preview.before.level}</figcaption>
                    <span className={cardClass(preview.before)}><UpgradeCardFace card={preview.before} /></span>
                  </figure>
                  <span className="upgrade-compare__arrow" aria-hidden="true">▶</span>
                  {preview.mode === 'evolve' ? (
                    <p className="upgrade-compare__note">
                      <strong>Lv.3 に到達</strong>
                      決定すると、下の進化先から1つを選んで分岐進化します。
                    </p>
                  ) : (
                    <figure>
                      <figcaption>{afterCaption(preview)}</figcaption>
                      <span className={cardClass(preview.after[0])}><UpgradeCardFace card={preview.after[0]} /></span>
                    </figure>
                  )}
                </div>
                {preview.mode === 'evolve' && (
                  <div className={`upgrade-branches upgrade-branches--${preview.after.length}`}>
                    {preview.after.map((card, index) => (
                      <figure key={card.branchId}>
                        <figcaption>進化先 {ROUTES[index] ?? index + 1}</figcaption>
                        <span className={cardClass(card)}><UpgradeCardFace card={card} /></span>
                      </figure>
                    ))}
                  </div>
                )}
                <div className="upgrade-picker__actions">
                  <button type="button" className="db-btn db-btn--ghost" onClick={cancel}>取り消す</button>
                  <button type="button" className="db-btn upgrade-picker__confirm" onClick={confirm}>{confirmLabel(preview)}</button>
                </div>
              </>
            ) : (
              <p className="upgrade-picker__empty">
                左の一覧からカードを選ぶと、<br />今の効果と強化後の効果を比べられます。
                <br />Lv.3 で分岐進化するカードは、進化先の候補も表示されます。
              </p>
            )}
          </aside>
        </div>
      </section>
    </>
  );
}
