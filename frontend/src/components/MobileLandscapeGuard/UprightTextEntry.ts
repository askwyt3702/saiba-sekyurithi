// 90°仮想横画面中の文字入力パネル。
//
// 仮想横画面は、OS が縦画面のまま(回転ロック中・回転しないアプリ内ブラウザ)ゲームだけを CSS で90°回して表示する。
// OS のキーボードは回せないので、回ったゲームの入力欄をそのまま使うと、キーボードと文字の向きが90°ずれる。
// そこで、仮想横画面中にゲーム内の入力欄が触られたら、その欄にはフォーカスさせず、
// 回転していない(OS と同じ縦向きの)入力パネルを出して、そこで入力した値を元の欄へ戻す。
// ブラウザ自体が横画面のとき・PCでは何もしない。

import { getVirtualLandscape, holdViewportSize, UI_SCALE_EVENT } from '../../uiScale';
import { describeTextEntry, isTextEntryTarget, writeTextEntryValue } from '../../textEntry';
import './UprightTextEntry.css';

type TextField = HTMLInputElement | HTMLTextAreaElement;

let installed = false;
let listening = false;
let pendingTouchTarget: TextField | null = null;
let panel: { dialog: HTMLDialogElement; input: HTMLInputElement | HTMLTextAreaElement; source: TextField } | null = null;

/** 仮想横画面で回っているゲームの中の、キーボードを出す入力欄なら返す */
function gameTextFieldFrom(target: EventTarget | null): TextField | null {
  if (!getVirtualLandscape()) return null;
  if (!(target instanceof HTMLInputElement) && !(target instanceof HTMLTextAreaElement)) return null;
  if (!isTextEntryTarget(target)) return null;
  if (target.closest('.ute-dialog')) return null;
  if (!target.closest('#viewport-stage')) return null;
  return target;
}

function labelTextOf(field: TextField): string {
  const label = field.labels?.[0];
  if (!label) return '';
  // ラベルの中の入力欄やエラー表示を除いた文字だけを使う
  let text = '';
  label.childNodes.forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) text += node.textContent ?? '';
  });
  return text;
}

function closePanel(commit: boolean): void {
  if (!panel) return;
  const { dialog, input, source } = panel;
  panel = null;
  if (commit && source.isConnected && !source.disabled && !source.readOnly) {
    writeTextEntryValue(source, input.value);
  }
  input.blur();
  if (dialog.open) dialog.close();
  dialog.remove();
  holdViewportSize(false);
}

function openPanel(source: TextField): void {
  if (panel) return;
  // キーボードで表示領域が縮んでも、裏のゲームを縮めない
  holdViewportSize(true);

  const dialog = document.createElement('dialog');
  dialog.className = 'ute-dialog';
  dialog.setAttribute('aria-labelledby', 'ute-title');

  const form = document.createElement('form');
  form.className = 'ute-card';
  form.method = 'dialog';

  const kicker = document.createElement('p');
  kicker.className = 'ute-kicker';
  kicker.textContent = 'TEXT INPUT // 文字入力';

  const title = document.createElement('label');
  title.className = 'ute-title';
  title.id = 'ute-title';
  title.htmlFor = 'ute-input';
  title.textContent = describeTextEntry({
    ariaLabel: source.getAttribute('aria-label'),
    labelText: labelTextOf(source),
    placeholder: source.getAttribute('placeholder'),
  });

  const input = source instanceof HTMLTextAreaElement
    ? document.createElement('textarea')
    : document.createElement('input');
  input.id = 'ute-input';
  input.className = 'ute-input';
  input.value = source.value;
  if (input instanceof HTMLInputElement && source instanceof HTMLInputElement) {
    input.type = source.type || 'text';
    if (source.min) input.min = source.min;
    if (source.max) input.max = source.max;
  }
  if (source.maxLength > 0) input.maxLength = source.maxLength;
  const placeholder = source.getAttribute('placeholder');
  if (placeholder) input.placeholder = placeholder;
  if (source.inputMode) input.inputMode = source.inputMode;
  input.autocomplete = 'off';
  input.enterKeyHint = 'done';

  const hint = document.createElement('p');
  hint.className = 'ute-hint';
  hint.textContent = '入力中は端末を縦に持つと、キーボードと文字が正しい向きで見えます。決定したら横向きに戻してください。';

  const actions = document.createElement('div');
  actions.className = 'ute-actions';
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'ute-btn ute-btn--ghost';
  cancel.textContent = 'キャンセル';
  const ok = document.createElement('button');
  ok.type = 'submit';
  ok.className = 'ute-btn';
  ok.textContent = '決定';
  actions.append(cancel, ok);

  form.append(kicker, title, input, hint, actions);
  dialog.append(form);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    closePanel(true);
  });
  cancel.addEventListener('click', () => closePanel(false));
  // パネルの余白や文字をタップしてもフォーカスを入力欄から外さない(キーボードを閉じない)。
  // パネルを開いたタップの後に届くマウス互換イベントで、<dialog> 自体にフォーカスが移るのも防ぐ
  dialog.addEventListener('mousedown', (event) => {
    const target = event.target as Element | null;
    if (target === input || target?.closest('button')) return;
    event.preventDefault();
    input.focus();
  });
  // Esc キー(外付けキーボード)はキャンセル
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closePanel(false);
  });

  panel = { dialog, input, source };
  document.body.append(dialog);
  // 最前面(Top Layer)に出して、ゲームの <dialog> より手前に置く
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
  // iOS はユーザー操作の処理の中で focus() したときだけキーボードを出すので、ここで同期的にフォーカスする
  input.focus();
}

function handleTouchStart(event: TouchEvent): void {
  const field = gameTextFieldFrom(event.target);
  if (!field) return;
  // 回ったゲームの入力欄にフォーカスさせない(キーボードを90°ずれた向きで出さない)
  event.preventDefault();
  pendingTouchTarget = field;
}

function handleTouchEnd(event: TouchEvent): void {
  const field = pendingTouchTarget;
  pendingTouchTarget = null;
  if (!field || gameTextFieldFrom(event.target) !== field) return;
  event.preventDefault();
  openPanel(field);
}

function handleMouseDown(event: MouseEvent): void {
  const field = gameTextFieldFrom(event.target);
  if (!field) return;
  event.preventDefault();
  openPanel(field);
}

function handleFocusIn(event: FocusEvent): void {
  // autoFocus やキーボード操作で、タップなしにフォーカスされた場合
  const field = gameTextFieldFrom(event.target);
  if (!field) return;
  field.blur();
  openPanel(field);
}

function syncListeners(): void {
  const active = getVirtualLandscape() !== null;
  if (active === listening) return;
  listening = active;
  if (active) {
    // touchstart を止められるのは passive: false のときだけ。常時つけるとスクロールが重くなるので、仮想横画面中だけ登録する
    document.addEventListener('touchstart', handleTouchStart, { capture: true, passive: false });
    document.addEventListener('touchend', handleTouchEnd, { capture: true, passive: false });
    document.addEventListener('mousedown', handleMouseDown, true);
    document.addEventListener('focusin', handleFocusIn, true);
    // 仮想横画面に切り替わる前からフォーカスされていた入力欄(autoFocus)も、パネルで入力させる
    const focused = gameTextFieldFrom(document.activeElement);
    if (focused) {
      focused.blur();
      openPanel(focused);
    }
  } else {
    document.removeEventListener('touchstart', handleTouchStart, true);
    document.removeEventListener('touchend', handleTouchEnd, true);
    document.removeEventListener('mousedown', handleMouseDown, true);
    document.removeEventListener('focusin', handleFocusIn, true);
    pendingTouchTarget = null;
  }
}

/** 文字入力パネルの仕組みを有効にする(2回以上呼ばれても1回分だけ登録する) */
export function installUprightTextEntry(): void {
  if (installed || typeof window === 'undefined' || typeof document === 'undefined') return;
  installed = true;
  window.addEventListener(UI_SCALE_EVENT, syncListeners);
  syncListeners();
}
