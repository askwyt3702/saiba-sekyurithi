// 90°仮想横画面中の文字入力で使う、画面に依存しない小さな関数。
// (OS のキーボードは回転できないので、回転したゲームの入力欄の代わりに縦向きの入力パネルで入力する。
//  パネル本体は components/MobileLandscapeGuard/UprightTextEntry.ts)

/** キーボードで文字を打つ入力欄の type(チェックボックス・スライダー等は対象外) */
const TEXT_INPUT_TYPES = new Set(['', 'text', 'search', 'email', 'url', 'tel', 'password', 'number']);

export interface TextEntryLike {
  tagName?: string;
  type?: string;
  disabled?: boolean;
  readOnly?: boolean;
}

/** キーボードを出す入力欄(使用不可・読み取り専用は除く)なら true */
export function isTextEntryTarget(el: unknown): boolean {
  if (!el || typeof el !== 'object') return false;
  const node = el as TextEntryLike;
  const tag = typeof node.tagName === 'string' ? node.tagName.toUpperCase() : '';
  if (node.disabled || node.readOnly) return false;
  if (tag === 'TEXTAREA') return true;
  if (tag !== 'INPUT') return false;
  return TEXT_INPUT_TYPES.has(String(node.type ?? '').toLowerCase());
}

export interface TextEntryDescriptionSource {
  ariaLabel?: string | null;
  labelText?: string | null;
  placeholder?: string | null;
}

/** 入力パネルの見出し。aria-label → ラベルの文字 → placeholder の順に使う */
export function describeTextEntry(source: TextEntryDescriptionSource): string {
  for (const text of [source.ariaLabel, source.labelText, source.placeholder]) {
    const trimmed = (text ?? '').replace(/\s+/g, ' ').trim();
    if (trimmed) return trimmed;
  }
  return '文字を入力';
}

export interface WritableTextEntry {
  value: string;
  dispatchEvent(event: Event): boolean;
}

/**
 * 入力欄に値を書き込み、React の onChange が動くよう input イベントを送る。
 * (React は value の setter を差し替えているので、要素の型のネイティブ setter で書く)
 */
export function writeTextEntryValue(
  el: WritableTextEntry,
  value: string,
  createInputEvent: () => Event = () => new Event('input', { bubbles: true }),
): void {
  let proto: object | null = Object.getPrototypeOf(el);
  let setter: ((v: string) => void) | undefined;
  while (proto && !setter) {
    const desc = Object.getOwnPropertyDescriptor(proto, 'value');
    setter = desc?.set;
    proto = Object.getPrototypeOf(proto);
  }
  if (setter) setter.call(el, value);
  else el.value = value;
  el.dispatchEvent(createInputEvent());
}
