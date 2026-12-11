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

export interface ViewportMetrics {
  innerWidth: number;
  innerHeight: number;
  clientWidth?: number;
  clientHeight?: number;
  visualWidth?: number;
  visualHeight?: number;
  visualScale?: number;
  mediaLandscape?: boolean;
}

/**
 * iOS Safari / Android Chrome / アプリ内ブラウザで縦→横へ回転した直後に
 * visualViewport が旧縦サイズやズーム倍率のまま残る現象を回避し、正しい表示領域を返す。
 */
export function resolveViewportSize(m: ViewportMetrics): { width: number; height: number } {
  const innerW = Math.max(0, Math.round(m.innerWidth || 0));
  const innerH = Math.max(0, Math.round(m.innerHeight || 0));
  const clientW = Math.max(0, Math.round(m.clientWidth || 0));
  const clientH = Math.max(0, Math.round(m.clientHeight || 0));

  let layoutW = clientW > 0 ? clientW : innerW;
  let layoutH = clientH > 0 ? clientH : innerH;

  // CSS の (orientation: landscape) がすでに横画面を検知している場合、
  // innerWidth/Height と clientWidth/Height のうち横向きに更新済みの組を優先する
  if (m.mediaLandscape === true) {
    if (innerW >= innerH && innerW > 0 && layoutW < layoutH) {
      layoutW = innerW;
      layoutH = innerH;
    } else if (clientW >= clientH && clientW > 0 && layoutW < layoutH) {
      layoutW = clientW;
      layoutH = clientH;
    }
  } else if (m.mediaLandscape === false) {
    if (innerH > innerW && innerW > 0 && layoutW >= layoutH) {
      layoutW = innerW;
      layoutH = innerH;
    }
  }

  let width = layoutW || innerW || DESIGN_WIDTH;
  let height = layoutH || innerH || DESIGN_HEIGHT;

  const vvW = Math.max(0, Math.round(m.visualWidth || 0));
  const vvH = Math.max(0, Math.round(m.visualHeight || 0));
  const vvScale = m.visualScale ?? 1;
  const vvScaleNormal = Math.abs(vvScale - 1) <= 0.08;
  const vvLandscape = vvW >= vvH;
  const expectedLandscape = m.mediaLandscape ?? (width >= height);

  // visualViewport は倍率がほぼ1倍で、向きがレイアウト／メディアクエリと矛盾しないときのみ採用する
  if (vvW > 0 && vvH > 0 && vvScaleNormal && vvLandscape === expectedLandscape) {
    width = vvW;
    height = vvH;
  }

  // iOS Safari 等で CSS メディアクエリだけ先に横向きへ切り替わり JS の幅・高さ更新が一瞬遅れた場合も補正する
  if (m.mediaLandscape === true && width < height) {
    const swappedW = height;
    height = width;
    width = swappedW;
  }

  return { width: Math.max(1, width), height: Math.max(1, height) };
}

export function getViewportSize(): { width: number; height: number } {
  if (typeof window === 'undefined') {
    return { width: DESIGN_WIDTH, height: DESIGN_HEIGHT };
  }
  const vv = window.visualViewport;
  const docEl = typeof document !== 'undefined' ? document.documentElement : null;
  const mediaLandscape = typeof window.matchMedia === 'function'
    ? window.matchMedia('(orientation: landscape)').matches
    : undefined;
  return resolveViewportSize({
    innerWidth: window.innerWidth,
    innerHeight: window.innerHeight,
    clientWidth: docEl?.clientWidth,
    clientHeight: docEl?.clientHeight,
    visualWidth: vv?.width,
    visualHeight: vv?.height,
    visualScale: vv?.scale,
    mediaLandscape,
  });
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

let portraitPollTimer: number | null = null;
let pendingSyncTimers: number[] = [];

function updatePortraitPoll(blocked: boolean): void {
  if (typeof window === 'undefined') return;
  if (blocked && portraitPollTimer === null) {
    // 回転イベントを取りこぼす一部スマホ／アプリ内ブラウザでも横回転後に必ず復帰させる（縦ガード中のみ稼働）
    portraitPollTimer = window.setInterval(applyUiScale, 450);
  } else if (!blocked && portraitPollTimer !== null) {
    window.clearInterval(portraitPollTimer);
    portraitPollTimer = null;
  }
}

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

  updatePortraitPoll(currentPortraitBlocked);

  if (
    prevScale !== currentScale ||
    prevPortrait !== currentPortraitBlocked ||
    prevCompact !== currentCompactLandscape ||
    prevTouch !== currentTouchUi
  ) {
    window.dispatchEvent(new Event(UI_SCALE_EVENT));
  }
}

function scheduleApplyUiScale(): void {
  applyUiScale();
  if (typeof window === 'undefined') return;
  for (const id of pendingSyncTimers) window.clearTimeout(id);
  pendingSyncTimers = [];
  if (typeof window.requestAnimationFrame === 'function') {
    window.requestAnimationFrame(() => applyUiScale());
  }
  // iOS Safari / Android Chrome では回転アニメーション＋アドレスバー伸縮が最大700〜850ms遅れて確定する
  for (const delay of [80, 220, 450, 850]) {
    pendingSyncTimers.push(window.setTimeout(applyUiScale, delay));
  }
}

/** 外部（横画面ガードのボタン等）から即座に画面の向きと倍率を再計測する */
export function refreshUiScale(): void {
  scheduleApplyUiScale();
}

export function startUiScaling(): void {
  applyUiScale();
  window.addEventListener('resize', scheduleApplyUiScale);
  window.addEventListener('orientationchange', scheduleApplyUiScale);
  window.screen?.orientation?.addEventListener?.('change', scheduleApplyUiScale);
  window.visualViewport?.addEventListener?.('resize', applyUiScale);
  window.visualViewport?.addEventListener?.('scroll', applyUiScale);

  // コントロールセンター／クイック設定で画面回転ロックを解除して戻った直後にも再計測する
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') scheduleApplyUiScale();
  });
  window.addEventListener('pageshow', scheduleApplyUiScale);
  window.addEventListener('focus', scheduleApplyUiScale);

  if (typeof window.matchMedia === 'function') {
    const landscapeMql = window.matchMedia('(orientation: landscape)');
    if (typeof landscapeMql.addEventListener === 'function') {
      landscapeMql.addEventListener('change', scheduleApplyUiScale);
    } else if (typeof landscapeMql.addListener === 'function') {
      landscapeMql.addListener(scheduleApplyUiScale);
    }
  }
}
