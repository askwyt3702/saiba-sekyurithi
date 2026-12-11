// 描画負荷を抑える「軽量モード」の永続化と DOM 反映。
// ゲームロジックや勝敗には一切影響せず、常時アニメーションや重い発光・ぼかし演出だけを抑える。

const STORAGE_KEY = 'cyber_labyrinth_lite_mode';
export const LITE_MODE_EVENT = 'litemodechange';

let memoryLiteMode = false;

export function isLiteModeEnabled(storage?: Pick<Storage, 'getItem'>): boolean {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    const saved = target?.getItem(STORAGE_KEY);
    if (saved === 'true') return true;
    if (saved === 'false') return false;
  } catch {
    // ストレージ不可時はメモリ上の設定を使う
  }
  return memoryLiteMode;
}

export function applyLiteMode(
  enabled = isLiteModeEnabled(),
  root?: HTMLElement | null,
): void {
  const el = root ?? (typeof document !== 'undefined' ? document.documentElement : null);
  if (!el) return;
  if (enabled) el.dataset.liteMode = 'true';
  else delete el.dataset.liteMode;
}

export function setLiteModeEnabled(
  enabled: boolean,
  storage?: Pick<Storage, 'setItem'>,
  root?: HTMLElement | null,
): void {
  memoryLiteMode = enabled;
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    target?.setItem(STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // 保存できなくても現在のセッションには反映する
  }
  applyLiteMode(enabled, root);
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new Event(LITE_MODE_EVENT));
  }
}
