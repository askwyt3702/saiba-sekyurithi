// 画面全体を、基準の大きさ(1280×720)で作ったデザインのまま拡大・縮小する。
// 倍率は「幅と高さのうち、きつい方」に合わせるので、PCでもスマホ横画面でも文字やパネルの比率は崩れない。
// 縦横比が16:9と違う画面では、余った分だけレイアウトが広がる(黒い帯は出さず、マップなどが広く使える)。
//
// CSSでは、画面いっぱいの大きさに 100vh / 100vw ではなく var(--app-h) / var(--app-w) を使うこと。
// (#root に zoom がかかるため、100vh だと倍率の分だけはみ出す)

export const DESIGN_WIDTH = 1280;
export const DESIGN_HEIGHT = 720;
// スマホ横画面(高さ320〜430px)でも1280×720の全要素が収まるよう下限を0.35に設定する
export const MIN_UI_SCALE = 0.35;
export const MAX_UI_SCALE = 2;
// この倍率未満、または高さ520px以下の横画面をスマホ横画面モードとして視認性・タップ領域を最適化する
export const COMPACT_LANDSCAPE_SCALE = 0.72;
export const PORTRAIT_BLOCK_MAX_WIDTH = 1024;

export function computeUiScale(viewportWidth: number, viewportHeight: number): number {
  const safeW = Math.max(1, viewportWidth);
  const safeH = Math.max(1, viewportHeight);
  const fit = Math.min(safeW / DESIGN_WIDTH, safeH / DESIGN_HEIGHT);
  return Math.min(MAX_UI_SCALE, Math.max(MIN_UI_SCALE, fit));
}

export function isPortraitBlocked(viewportWidth: number, viewportHeight: number): boolean {
  return viewportHeight > viewportWidth && viewportWidth < PORTRAIT_BLOCK_MAX_WIDTH;
}

export function isCompactLandscape(viewportWidth: number, viewportHeight: number, scale: number): boolean {
  return viewportWidth >= viewportHeight && (scale < COMPACT_LANDSCAPE_SCALE || viewportHeight <= 520);
}

export function getViewportSize(): { width: number; height: number } {
  if (typeof window === 'undefined') {
    return { width: DESIGN_WIDTH, height: DESIGN_HEIGHT };
  }
  const vv = window.visualViewport;
  const width = Math.round(vv && vv.width > 0 ? vv.width : window.innerWidth);
  const height = Math.round(vv && vv.height > 0 ? vv.height : window.innerHeight);
  return { width: Math.max(1, width), height: Math.max(1, height) };
}

export function detectTouchUi(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = typeof window.matchMedia === 'function' &&
    (window.matchMedia('(pointer: coarse)').matches || window.matchMedia('(hover: none)').matches);
  if (coarse) return true;
  const { width, height } = getViewportSize();
  return navigator.maxTouchPoints > 0 && Math.min(width, height) <= 520;
}

let currentScale = 1;
let currentPortraitBlocked = false;
let currentCompactLandscape = false;
let currentTouchUi = false;

export function getUiScale(): number {
  return currentScale;
}

export function getPortraitBlocked(): boolean {
  return currentPortraitBlocked;
}

export function getCompactLandscape(): boolean {
  return currentCompactLandscape;
}

export function isTouchUi(): boolean {
  return currentTouchUi;
}

export const UI_SCALE_EVENT = 'uiscalechange';

function applyUiScale(): void {
  const { width, height } = getViewportSize();
  const prevScale = currentScale;
  const prevPortrait = currentPortraitBlocked;
  const prevCompact = currentCompactLandscape;
  const prevTouch = currentTouchUi;

  currentScale = computeUiScale(width, height);
  currentPortraitBlocked = isPortraitBlocked(width, height);
  currentCompactLandscape = isCompactLandscape(width, height, currentScale);
  currentTouchUi = detectTouchUi();

  const root = document.documentElement;
  const style = root.style;
  style.setProperty('--ui-scale', String(currentScale));
  style.setProperty('--app-w', `${width / currentScale}px`);
  style.setProperty('--app-h', `${height / currentScale}px`);

  if (currentCompactLandscape) root.dataset.compactLandscape = 'true';
  else delete root.dataset.compactLandscape;

  if (currentTouchUi) root.dataset.touchUi = 'true';
  else delete root.dataset.touchUi;

  if (currentPortraitBlocked) root.dataset.portraitBlocked = 'true';
  else delete root.dataset.portraitBlocked;

  if (
    prevScale !== currentScale ||
    prevPortrait !== currentPortraitBlocked ||
    prevCompact !== currentCompactLandscape ||
    prevTouch !== currentTouchUi
  ) {
    window.dispatchEvent(new Event(UI_SCALE_EVENT));
  }
}

export function startUiScaling(): void {
  applyUiScale();
  window.addEventListener('resize', applyUiScale);
  // iOS Safari 等では orientationchange 直後に innerHeight / visualViewport が遅れて確定するため複数回追従する
  window.addEventListener('orientationchange', () => {
    applyUiScale();
    window.setTimeout(applyUiScale, 120);
    window.setTimeout(applyUiScale, 320);
  });
  window.visualViewport?.addEventListener('resize', applyUiScale);
}
