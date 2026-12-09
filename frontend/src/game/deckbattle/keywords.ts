// カードのキーワード(消去・揮発・キャッシュ・ブート)。画面に依存しない純粋な関数(テストは tests/deckBattle.test.mjs)。
// カード同士を数字の上乗せ以外の形でつなぐための性質。「消去するたびに〜」のようなカードと組ませて、戦略を作る。
// 説明文にはキーワードの言葉を自動で入れる(ブート・キャッシュ・揮発は先頭、消去は最後)。言葉にカーソルを合わせると glossary.ts の説明が出る。
import type { CardKeyword, CardStats } from './types';

export const CARD_KEYWORD_LABEL: Record<CardKeyword, string> = {
  innate: 'ブート',
  retain: 'キャッシュ',
  ethereal: '揮発',
  exhaust: '消去',
};

/** 説明文の先頭に書くキーワード(この順に並べる) */
const LEADING_KEYWORDS: CardKeyword[] = ['innate', 'retain', 'ethereal'];

export function hasKeyword(stats: Pick<CardStats, 'keywords'>, keyword: CardKeyword): boolean {
  return Boolean(stats.keywords?.includes(keyword));
}

/** 使ったあと捨て札に戻らず、その戦闘中は除外されるか(常駐カードの exhaust も含む) */
export function exhaustsOnPlay(stats: Pick<CardStats, 'keywords' | 'exhaust'>): boolean {
  return Boolean(stats.exhaust) || hasKeyword(stats, 'exhaust');
}

/** 性能にキーワードを付け、説明文にその言葉を足す */
export function withKeywords<T extends CardStats>(stats: T, ...keywords: CardKeyword[]): T {
  const all = [...new Set([...(stats.keywords ?? []), ...keywords])];
  const added = keywords.filter((k) => !stats.keywords?.includes(k));
  const leading = LEADING_KEYWORDS.filter((k) => added.includes(k)).map((k) => CARD_KEYWORD_LABEL[k]);
  const text = `${leading.length ? `${leading.join('・')}。` : ''}${stats.text}${added.includes('exhaust') ? `${CARD_KEYWORD_LABEL.exhaust}。` : ''}`;
  return { ...stats, keywords: all, text };
}
