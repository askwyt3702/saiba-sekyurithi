// ツールチップ(GameTooltip)を置く位置の計算。画面に依存しない純粋な関数(テストは tests/deckBattle.test.mjs)。
// 値はすべて 1280×720 のデザインの px(画面上の px ÷ #root の倍率)で渡す。

export interface TipRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface TipPlacement {
  left: number;
  top: number;
  /** 対象の上に出すか、下に出すか */
  side: 'top' | 'bottom';
  /** 吹き出しの矢印の位置(ツールチップの左端からの px) */
  arrowX: number;
}

/** 画面の端からあける幅 */
export const TIP_MARGIN = 8;
/** 対象とツールチップのあいだ */
export const TIP_GAP = 10;
/** 矢印を角から離す幅 */
const ARROW_INSET = 14;

/**
 * 対象の上に出す。上に入らなければ下に出す。どちらにも入らなければ広い方に出して、画面の中に収める。
 * 左右は対象の中央にそろえ、画面の端から TIP_MARGIN の内側に収める。
 */
export function placeTooltip(anchor: TipRect, size: { width: number; height: number }, bounds: { width: number; height: number }): TipPlacement {
  const roomAbove = anchor.top - TIP_GAP - TIP_MARGIN;
  const roomBelow = bounds.height - (anchor.top + anchor.height) - TIP_GAP - TIP_MARGIN;
  const side: TipPlacement['side'] = size.height <= roomAbove || (size.height > roomBelow && roomAbove >= roomBelow) ? 'top' : 'bottom';
  const rawTop = side === 'top' ? anchor.top - TIP_GAP - size.height : anchor.top + anchor.height + TIP_GAP;
  const top = clamp(rawTop, TIP_MARGIN, bounds.height - size.height - TIP_MARGIN);
  const center = anchor.left + anchor.width / 2;
  const left = clamp(center - size.width / 2, TIP_MARGIN, bounds.width - size.width - TIP_MARGIN);
  const arrowX = clamp(center - left, ARROW_INSET, size.width - ARROW_INSET);
  return { left, top, side, arrowX };
}

function clamp(value: number, min: number, max: number): number {
  return max < min ? min : Math.min(max, Math.max(min, value));
}
