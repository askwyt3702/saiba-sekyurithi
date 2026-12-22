// カード名を1行に収めるための計算。画面には依存しない(テストから直接呼べるようにするため)。
// 名前が枠より長いときは文字を小さくして収める。ただし小さくしすぎず、それでも入らない分は末尾を「…」にする。

/** これより小さくはしない(元の大きさに対する割合) */
export const MIN_CARD_NAME_SCALE = 0.72;

/** 文字の大きさの倍率。natural は倍率1での名前の幅、available は使える幅 */
export function cardNameScale(natural: number, available: number): number {
  if (!(natural > 0) || !(available > 0) || natural <= available) return 1;
  return Math.max(MIN_CARD_NAME_SCALE, Math.floor((available / natural) * 1000) / 1000);
}
