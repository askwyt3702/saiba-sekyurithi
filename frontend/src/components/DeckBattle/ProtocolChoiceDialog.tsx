// 「動的プロトコル最適化」のように、使うときに切り替え先のモードを選ぶカードの選択画面(カード調整 Phase 2)。
// ボタンの見た目はプロトコル切替(ProtocolSwitch)と同じ。やめたときは帯域・カード・使用回数を何も消費しない
// (選ぶまで playCard を呼ばないため)。ルールは battle.ts の protocolShift。
import { useEffect, useRef } from 'react';
import { GameIcon } from '../GameIcon/GameIcon';
import { CARD_KIND_ICON } from '../../game/deckbattle/icons';
import { PROTOCOL_CARD_KIND, PROTOCOL_LABEL, PROTOCOL_MODES, protocolEffectText, type ProtocolMode } from '../../game/deckbattle/protocol';
import { CardName } from './CardName';
import './ProtocolSwitch.css';
import './ProtocolChoiceDialog.css';

interface Props {
  cardName: string;
  current: ProtocolMode;
  override?: boolean;
  onChoose: (mode: ProtocolMode) => void;
  onCancel: () => void;
}

export function ProtocolChoiceDialog({ cardName, current, override, onChoose, onCancel }: Props) {
  // 2回押し(ダブルクリック)で2回使われないよう、最初の1回だけ受け付ける
  const decided = useRef(false);
  const first = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef(onCancel);
  useEffect(() => { cancelRef.current = onCancel; }, [onCancel]);
  useEffect(() => {
    first.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (decided.current) return;
      decided.current = true;
      cancelRef.current();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  const choose = (mode: ProtocolMode) => {
    if (decided.current) return;
    decided.current = true;
    onChoose(mode);
  };
  const cancel = () => {
    if (decided.current) return;
    decided.current = true;
    onCancel();
  };
  const targets = PROTOCOL_MODES.filter((mode) => mode !== current);

  return (
    <div className="db-overlay db-protocol-choice-backdrop" role="dialog" aria-modal="true" aria-labelledby="protocol-choice-title" onClick={cancel}>
      <div className="db-protocol-choice" onClick={(event) => event.stopPropagation()}>
        <div className="db-protocol-choice__kicker">PROTOCOL SHIFT</div>
        <h2 id="protocol-choice-title" className="db-protocol-choice__title">切り替え先のモードを選ぶ</h2>
        <p className="db-protocol-choice__sub">
          <CardName inline name={cardName} />:今の<strong className={`db-protocol-choice__now db-protocol-choice__now--${current}`}>{PROTOCOL_LABEL[current]}モード</strong>の効果を出してから、選んだモードへ切り替える。
        </p>
        <div className="db-protocol db-protocol-choice__modes" role="group" aria-label="切り替え先">
          {targets.map((mode, index) => (
            <button
              key={mode}
              ref={index === 0 ? first : undefined}
              type="button"
              className={`db-protocol__mode db-protocol__mode--${mode} db-protocol-choice__mode`}
              onClick={() => choose(mode)}
            >
              <span className="db-protocol-choice__mode-head">
                <GameIcon name={CARD_KIND_ICON[PROTOCOL_CARD_KIND[mode]]} />
                <span>{PROTOCOL_LABEL[mode]}モードへ</span>
              </span>
              <span className="db-protocol-choice__mode-body">{protocolEffectText(mode, override)}</span>
            </button>
          ))}
        </div>
        <button type="button" className="db-protocol-choice__cancel" onClick={cancel}>やめる(Esc)</button>
      </div>
    </div>
  );
}
