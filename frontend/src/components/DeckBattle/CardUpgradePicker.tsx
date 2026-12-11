// カードを強化する画面(GENESIS の再構築権限・進化の特異点、休憩マスのカード即チューニングで共通)。
// カード一覧を場面全体に重ねて格子状に並べ、選ぶと右側に「今 → 強化後」(進化先の候補)を出す。
// 決定ボタンを押すまでは確定しない。左端の目のボタンで一覧を隠すと、後ろの場面(セリフや HP)が見える。
// 隠しても一覧は消さずに残すので、選択中のカードとスクロール位置はそのまま戻る。
// 置く場所(親)は position: relative にしておくこと(一覧と目のボタンは親いっぱいに重ねる)。
import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { getCardStats } from '../../game/deckbattle/battle';
import { INJECTIONS } from '../../game/deckbattle/injections';
import type { CardUpgradePreview } from '../../game/deckbattle/upgradePicker';
import type { CardInstance } from '../../game/deckbattle/types';
import { playSound, type SoundEffectType } from '../../game/sound/soundEffects';
import { CardFace, CardTile } from './CardFace';
import { CardName } from './CardName';
import { cardTileClass } from './cardTile';
import './CardUpgradePicker.css';

const ROUTES = ['A', 'B', 'C', 'D'];

function afterCaption(preview: CardUpgradePreview) {
  const card = preview.after[0];
  if (preview.mode === 'inject' && card.injection) return `強化後 · ◆ ${INJECTIONS[card.injection][0]}`;
  if (preview.mode === 'xp') return 'レベルはそのまま';
  return `強化後 · Lv.${card.level}`;
}

function EyeIcon({ closed }: { closed: boolean }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" stroke="none" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      <rect x="5" y="3" width="6" height="1" />
      <rect x="3" y="4" width="2" height="1" />
      <rect x="11" y="4" width="2" height="1" />
      <rect x="2" y="5" width="1" height="1" />
      <rect x="13" y="5" width="1" height="1" />
      <rect x="1" y="6" width="1" height="4" />
      <rect x="14" y="6" width="1" height="4" />
      <rect x="2" y="10" width="1" height="1" />
      <rect x="13" y="10" width="1" height="1" />
      <rect x="3" y="11" width="2" height="1" />
      <rect x="11" y="11" width="2" height="1" />
      <rect x="5" y="12" width="6" height="1" />
      <rect x="6" y="6" width="4" height="4" />
      {closed && (
        <>
          <rect x="1" y="1" width="2" height="2" />
          <rect x="3" y="3" width="2" height="2" />
          <rect x="5" y="5" width="2" height="2" />
          <rect x="7" y="7" width="2" height="2" />
          <rect x="9" y="9" width="2" height="2" />
          <rect x="11" y="11" width="2" height="2" />
          <rect x="13" y="13" width="2" height="2" />
        </>
      )}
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
  /** 右上のボタン(先へ進む・戻るなど)。無ければ出さない */
  headerAction?: { label: string; sub?: string; title?: string; onClick: () => void };
  hidden: boolean;
  onToggleHidden: () => void;
  /** カードの下に出す色付きの一言(経験値の画面など) */
  cardNote?: (card: CardInstance) => { tone: string; text: string } | undefined;
  /** 選べないカード(一覧には出すが押せない) */
  isCardDisabled?: (card: CardInstance) => boolean;
  /** 見出しの下に出す追加の要素(チュートリアルの案内など) */
  extra?: ReactNode;
}

export function CardUpgradePicker({
  title, description, badge, cards, getPreview, confirmLabel, confirmSound, onConfirm, headerAction, hidden, onToggleHidden,
  cardNote, isCardDisabled, extra,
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
          {headerAction && <button type="button" className="db-btn db-btn--ghost upgrade-picker__skip" title={headerAction.title}
            onClick={() => { playSound('click'); headerAction.onClick(); }}>
            {headerAction.label}{headerAction.sub && <small>{headerAction.sub}</small>}
          </button>}
        </header>
        {extra}
        <div className="upgrade-picker__body">
          <div className="upgrade-picker__grid" role="group" aria-label={`強化できるカード ${cards.length}枚`}>
            {cards.map((card) => {
              const note = cardNote?.(card);
              const button = (
                <button key={card.uid} type="button" aria-pressed={selectedUid === card.uid} data-growth-card={card.uid}
                  disabled={isCardDisabled?.(card)} aria-describedby={note ? `upgrade-note-${card.uid}` : undefined}
                  className={`${cardTileClass(card)} upgrade-pick-card${selectedUid === card.uid ? ' upgrade-pick-card--selected' : ''}`}
                  onClick={() => select(card.uid)}>
                  <CardFace card={card} />
                  {selectedUid === card.uid && <span className="upgrade-pick-card__badge">選択中</span>}
                </button>
              );
              if (!note) return button;
              return (
                <div key={card.uid} className="upgrade-cell">
                  {button}
                  <span id={`upgrade-note-${card.uid}`} className={`upgrade-note upgrade-note--${note.tone}`}>{note.text}</span>
                </div>
              );
            })}
          </div>
          <aside className="upgrade-picker__preview" aria-live="polite" aria-label="強化後の効果">
            {preview ? (
              <>
                <h3><CardName inline name={getCardStats(preview.before).name} /> の強化内容</h3>
                <div className={`upgrade-compare upgrade-compare--${preview.mode}`}>
                  <figure>
                    <figcaption>現在 · Lv.{preview.before.level}</figcaption>
                    <CardTile card={preview.before} />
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
                      <CardTile card={preview.after[0]} />
                    </figure>
                  )}
                </div>
                {preview.xp && (
                  <p className={`upgrade-xp upgrade-xp--${preview.mode}`}>経験値 {preview.xp.from} → <strong>{preview.xp.to}</strong></p>
                )}
                {preview.mode === 'evolve' && (
                  <div className={`upgrade-branches upgrade-branches--${preview.after.length}`}>
                    {preview.after.map((card, index) => (
                      <figure key={card.branchId}>
                        <figcaption>進化先 {ROUTES[index] ?? index + 1}</figcaption>
                        <CardTile card={card} />
                      </figure>
                    ))}
                  </div>
                )}
                <div className="upgrade-picker__actions upgrade-skew-bar">
                  <button type="button" className="upgrade-skew upgrade-skew--cancel" onClick={cancel}>
                    <span className="upgrade-skew__label">× 取り消す</span>
                  </button>
                  <button type="button" className="upgrade-skew upgrade-skew--confirm" onClick={confirm}>
                    <span className="upgrade-skew__label">▶ {confirmLabel(preview)}</span>
                  </button>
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
