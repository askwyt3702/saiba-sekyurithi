// ホバー説明(GameTooltip)を付けるための data 属性を作る。title 属性の代わりに使う。
//   <span {...tip('受けるダメージ1.5倍。', '脆弱 2T', 'bad', 'vulnerable')}>
// 本文の用語の説明が要らないとき(言葉がたまたま出てくるだけのとき)は、最後に { terms: false } を渡す。
import type { GameIconName } from '../../game/deckbattle/icons';

export type TipTone = 'buff' | 'bad' | 'enemy' | 'info';

/** options.delay:カーソルを合わせてから説明を出すまでのミリ秒(アイコンだけの表示は長め) */
export function tip(body: string | undefined, title?: string, tone?: TipTone, icon?: GameIconName, options?: { terms?: boolean; delay?: number }) {
  if (!body) return {};
  return {
    'data-tip': body,
    ...(title ? { 'data-tip-title': title } : {}),
    ...(tone ? { 'data-tip-tone': tone } : {}),
    ...(icon ? { 'data-tip-icon': icon } : {}),
    ...(options?.terms === false ? { 'data-tip-terms': 'off' } : {}),
    ...(options?.delay ? { 'data-tip-delay': String(options.delay) } : {}),
  };
}
