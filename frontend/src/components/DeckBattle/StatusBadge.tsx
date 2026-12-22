// 戦闘中のバフ・デバフを、ドット絵のアイコンだけの小さなバッジで出す(HPバーの下に1段で並べるため)。
// 名前と効果の説明は、カーソルを少し長めに合わせる(スマホは長押し)と GameTooltip に出る。数値は右下に小さく出す。
// アイコンの絵は game/deckbattle/statusSprites.ts。
import { memo, type ReactNode } from 'react';
import { RELIC_SPRITE_SIZE, relicSpriteRuns, type RelicSpriteRun } from '../../game/deckbattle/relicSprites';
import { STATUS_SPRITES, type StatusIconId } from '../../game/deckbattle/statusSprites';
import './StatusBadge.css';

/** アイコンだけの表示で、説明を出すまでの時間(ミリ秒) */
/** 戦闘中のバフ・デバフとレリックのアイコンの大きさ(16×16のドット絵をちょうど2倍で描く) */
export const BADGE_ICON_SIZE = RELIC_SPRITE_SIZE * 2;

export const BADGE_TIP_DELAY_MS = 450;

const runCache = new Map<StatusIconId, RelicSpriteRun[]>();
function runsOf(id: StatusIconId) {
  let runs = runCache.get(id);
  if (!runs) {
    runs = relicSpriteRuns(STATUS_SPRITES[id]);
    runCache.set(id, runs);
  }
  return runs;
}

export const StatusIcon = memo(function StatusIcon({ id, size = RELIC_SPRITE_SIZE }: { id: StatusIconId; size?: number }) {
  return (
    <svg className="status-icon" width={size} height={size} viewBox={`0 0 ${RELIC_SPRITE_SIZE} ${RELIC_SPRITE_SIZE}`}
      shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      {runsOf(id).map(({ x, y, width, color }) => <rect key={`${x}-${y}`} x={x} y={y} width={width} height={1} fill={color} />)}
    </svg>
  );
});

/** 枠の色:良い効果(金)・悪い効果(紫)・防御(シアン)・ウイルス(緑)・敵へのデバフ(橙)・弱点(琥珀) */
export type BadgeTone = 'buff' | 'bad' | 'shield' | 'virus' | 'burn' | 'weak';

interface Props {
  icon: StatusIconId;
  tone: BadgeTone;
  /** 右下に出す数値(量・残りターンなど) */
  value?: ReactNode;
  /** 読み上げ用の名前(説明の題名と同じでよい) */
  label: string;
  /** tip(...) で作った説明の属性。delay は BADGE_TIP_DELAY_MS にする */
  tipAttrs: Record<string, string>;
  className?: string;
  children?: ReactNode;
}

export function StatusBadge({ icon, tone, value, label, tipAttrs, className, children }: Props) {
  return (
    <span className={`db-badge db-badge--${tone}${className ? ` ${className}` : ''}`} tabIndex={0} role="img"
      aria-label={value !== undefined && value !== '' ? `${label} ${typeof value === 'string' || typeof value === 'number' ? value : ''}` : label}
      data-tip-delay={String(BADGE_TIP_DELAY_MS)} {...tipAttrs}>
      {children}
      <StatusIcon id={icon} size={BADGE_ICON_SIZE} />
      {value !== undefined && value !== '' && <span className="db-badge__value">{value}</span>}
    </span>
  );
}
