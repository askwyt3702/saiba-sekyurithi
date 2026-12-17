// 標準侵入者の「プロトコル切替」。HP バーの下に攻撃・防御・解析の3つのボタンを出し、今のモードを光らせる。
// 押すとそのモードへ切り替える(1ターン1回は帯域なし)。ルールは game/deckbattle/protocol.ts と battle.ts の switchProtocol。
import { GameIcon } from '../GameIcon/GameIcon';
import { CARD_KIND_ICON } from '../../game/deckbattle/icons';
import {
  PROTOCOL_CARD_KIND, PROTOCOL_FREE_SWITCHES, PROTOCOL_LABEL, PROTOCOL_MODES, protocolEffectText, type ProtocolMode,
} from '../../game/deckbattle/protocol';
import { tip } from './tip';
import './ProtocolSwitch.css';

interface Props {
  mode: ProtocolMode;
  switches: number;
  override?: boolean;
  disabled?: boolean;
  spotlight?: boolean;
  highlightMode?: ProtocolMode;
  badge?: string;
  locked?: boolean;
  onSwitch: (mode: ProtocolMode) => void;
}

export function ProtocolSwitch({
  mode,
  switches,
  override,
  disabled,
  spotlight = false,
  highlightMode,
  badge,
  locked = false,
  onSwitch,
}: Props) {
  const isSpotlight = spotlight || Boolean(highlightMode);
  const isExplainOnly = spotlight && !highlightMode;
  return (
    <span
      className={[
        'db-protocol',
        isSpotlight ? 'db-protocol--coach-spotlight' : '',
        isExplainOnly ? 'db-protocol--coach-explain' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      role="group"
      aria-label={`プロトコル切替(今は${PROTOCOL_LABEL[mode]}モード)`}
    >
      {PROTOCOL_MODES.map((m) => {
        const active = m === mode;
        const isCoachTarget = highlightMode === m;
        const isCoachLocked = locked && !isCoachTarget;
        const body = [
          protocolEffectText(m, override) + '。',
          active ? '今のモード。ターンをまたいで残る。' : switches > 0 ? `押すと${PROTOCOL_LABEL[m]}モードへ切り替える(帯域なし)。` : 'このターンはもう切り替えられない。',
          `切り替えは1ターン${PROTOCOL_FREE_SWITCHES}回まで(切り替えカードで増える)。`,
        ].join('\n');
        return (
          <button
            key={m}
            type="button"
            className={[
              'db-protocol__mode',
              `db-protocol__mode--${m}`,
              active ? 'is-active' : '',
              isCoachTarget ? 'db-protocol__mode--coach' : '',
              isCoachLocked ? 'db-protocol__mode--coach-locked' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            aria-pressed={active}
            disabled={disabled || isCoachLocked || (!active && switches <= 0)}
            onClick={() => { if (!active) onSwitch(m); }}
            {...tip(body, `${PROTOCOL_LABEL[m]}モード`, active ? 'buff' : 'info', CARD_KIND_ICON[PROTOCOL_CARD_KIND[m]], { terms: false })}
          >
            {isCoachTarget && badge && <span className="db-protocol__coach-tag">▼ {badge}</span>}
            <GameIcon name={CARD_KIND_ICON[PROTOCOL_CARD_KIND[m]]} />
            <span>{PROTOCOL_LABEL[m]}</span>
          </button>
        );
      })}
      <span className={`db-protocol__left${switches > 0 ? '' : ' is-empty'}`} aria-label={`残りの切り替え ${switches}回`}>切替 {switches}</span>
    </span>
  );
}
