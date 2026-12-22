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
// この倍率未満、または高さ520px以下の横画面をコンパクト横画面モードとして視認性・操作領域を最適化する
export const COMPACT_LANDSCAPE_SCALE = 0.72;
// デザイン高さ(height / scale)がこの値を超える半画面・縦長ウィンドウでは専用レイアウトへ切り替える
export const TALL_WINDOW_APP_HEIGHT = 900;
export const PORTRAIT_BLOCK_MAX_WIDTH = 1024;

export function computeUiScale(viewportWidth: number, viewportHeight: number): number {
  const safeW = Math.max(1, viewportWidth);
  const safeH = Math.max(1, viewportHeight);
  const fit = Math.min(safeW / DESIGN_WIDTH, safeH / DESIGN_HEIGHT);
  return Math.min(MAX_UI_SCALE, Math.max(MIN_UI_SCALE, fit));
}

export interface DeviceCapabilities {
  coarsePointer?: boolean;
  hoverNone?: boolean;
  maxTouchPoints?: number;
  userAgent?: string;
}

/**
 * 縦画面ガード（「スマホを横画面にしてください」）やスマホ横画面レイアウトの対象となる
 * モバイル／タッチ主体端末かを判定する。
 * Mac / Windows / Linux などのPCブラウザでは、ウィンドウが縦長・半画面でもスマホ扱いしない。
 */
export function isMobilePortraitDevice(caps: DeviceCapabilities): boolean {
  const ua = caps.userAgent ?? '';
  const touchPoints = caps.maxTouchPoints ?? 0;

  // 1. 明示的なスマホ／タブレット UA（アプリ内ブラウザ含む）
  if (/iPhone|iPod|iPad|Android|Mobile|Windows Phone/i.test(ua)) {
    return true;
  }

  // 2. macOS（Mac）は非タッチ (maxTouchPoints === 0) かつマウス／トラックパッド主体。
  //    iPadOS 13+ のデスクトップ表示は UA が Macintosh になるが、タッチ対応かつ coarse/hover:none になる。
  if (/Macintosh|Mac OS X/i.test(ua)) {
    return touchPoints > 0 && Boolean(caps.coarsePointer || caps.hoverNone);
  }

  // 3. Windows / Linux 等のデスクトップ OS は、縦長ウィンドウやタッチ対応ノートPCでもスマホ扱いしない
  if (/Windows NT|X11;|Linux/i.test(ua) && !/Android/i.test(ua)) {
    return false;
  }

  // 4. その他の環境（テスト環境や未知のタッチ端末）はポインタ特性で判定
  return Boolean(caps.coarsePointer || caps.hoverNone);
}

export function detectMobilePortraitDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarsePointer = typeof window.matchMedia === 'function'
    ? window.matchMedia('(pointer: coarse)').matches
    : false;
  const hoverNone = typeof window.matchMedia === 'function'
    ? window.matchMedia('(hover: none)').matches
    : false;
  const maxTouchPoints = typeof navigator !== 'undefined' ? (navigator.maxTouchPoints ?? 0) : 0;
  const userAgent = typeof navigator !== 'undefined' ? (navigator.userAgent ?? '') : '';
  return isMobilePortraitDevice({ coarsePointer, hoverNone, maxTouchPoints, userAgent });
}

export function isPortraitBlocked(viewportWidth: number, viewportHeight: number, isMobile = true): boolean {
  if (!isMobile) return false;
  return viewportHeight > viewportWidth && viewportWidth < PORTRAIT_BLOCK_MAX_WIDTH;
}

export function isCompactLandscape(
  viewportWidth: number,
  viewportHeight: number,
  scale: number,
): boolean {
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

export type VirtualLandscapeMode = 'cw' | 'ccw' | null;

export interface PhysicalTiltMetrics {
  gamma: number | null;
  beta: number | null;
}

/**
 * 端末の傾きセンサー値から「物理的にスマホが横向きに持たれているか」を判定する。
 * アプリ内ブラウザ（Discord / LINE 等）がビューポート回転をブロックしていても横持ちを検知できる。
 */
export function detectVirtualLandscapeFromTilt(m: PhysicalTiltMetrics): VirtualLandscapeMode {
  if (typeof m.gamma !== 'number' || !Number.isFinite(m.gamma)) return null;
  if (typeof m.beta !== 'number' || !Number.isFinite(m.beta)) return null;
  // 横持ち時は左右傾き |gamma| が大きく、前後傾き |beta| が小さくなる
  if (Math.abs(m.gamma) >= 50 && Math.abs(m.beta) <= 45) {
    // gamma < 0: 左側が下（反時計回り持ち → コンテンツは +90° 時計回り回転で正立）
    // gamma > 0: 右側が下（時計回り持ち → コンテンツは -90° 反時計回り回転で正立）
    return m.gamma < 0 ? 'cw' : 'ccw';
  }
  return null;
}

/**
 * 傾きセンサーの値から「スマホを縦に立てて持っているか」を判定する。
 * 自動で入った仮想横画面を、縦持ちに戻したときに解除するために使う。
 */
export function isUprightPortraitTilt(m: PhysicalTiltMetrics): boolean {
  if (typeof m.gamma !== 'number' || !Number.isFinite(m.gamma)) return false;
  if (typeof m.beta !== 'number' || !Number.isFinite(m.beta)) return false;
  return Math.abs(m.beta) >= 60 && Math.abs(m.gamma) <= 30;
}

/** 横持ち・縦持ちがこの時間続いたら、仮想横画面を自動で入れる/外す(OSの回転が終わるのを待つ) */
export const AUTO_VIRTUAL_DELAY_MS = 1000;

/**
 * screen.orientation.angle / window.orientation が ±90°（横持ち）を返しているときの回転方向を返す。
 * ※ 表示の判定(縦画面ガード・仮想横画面の自動ON)には使わない。
 *   角度だけ横でビューポートが縦なのは、iOS Safari などで orientationchange が古い縦の寸法のまま届く
 *   「回転の途中」か、分割画面・横が基本の端末の縦持ちで、どちらも画面を90°回すと横向きの画面に縦の絵が出てしまう。
 */
export function detectVirtualLandscapeFromScreenAngle(
  screenAngle?: number | null,
  legacyOrientation?: number | null,
): VirtualLandscapeMode {
  if (screenAngle === 90) return 'cw';
  if (screenAngle === 270 || screenAngle === -90) return 'ccw';
  if (legacyOrientation === 90) return 'cw';
  if (legacyOrientation === -90 || legacyOrientation === 270) return 'ccw';
  return null;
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

/** 画面をどう描くか。native: そのまま拡大・縮小 / portrait-blocked: 縦画面ガードの裏 / virtual-landscape: 手動の90°仮想横画面 */
export type ViewportMode = 'native' | 'portrait-blocked' | 'virtual-landscape';

export interface UiLayout {
  mode: ViewportMode;
  /** #root にかける zoom */
  scale: number;
  /** #root の大きさ(1280×720 のデザインの px) */
  appWidth: number;
  appHeight: number;
  compactLandscape: boolean;
  tallWindow: boolean;
}

/**
 * 実際の表示領域(resolveViewportSize の結果)だけから、#root の倍率と大きさを決める。
 * 端末の物理的な向き(角度・傾きセンサー)は使わない。仮想横画面にするかどうかは呼ぶ側が決めて渡す。
 *
 * 縦画面ガードの裏でも、ゲームは「同じ画面を横にした大きさ」の横長キャンバスのまま描き、
 * 表示領域に収まるよう縮めるだけにする。こうすると、
 * - ゲーム内部が縦長(390×844 など)でレイアウトされず、回転しても #root の大きさがほとんど変わらない
 * - #root が表示領域からはみ出さないので、iOS Safari が回転時にページ全体を縮小表示しない
 */
export function resolveUiLayout(
  viewport: { width: number; height: number },
  virtualLandscape: VirtualLandscapeMode = null,
  isMobile = true,
): UiLayout {
  const width = Math.max(1, viewport.width);
  const height = Math.max(1, viewport.height);

  if (!isPortraitBlocked(width, height, isMobile)) {
    const scale = computeUiScale(width, height);
    const appWidth = width / scale;
    const appHeight = height / scale;
    return {
      mode: 'native',
      scale,
      appWidth,
      appHeight,
      compactLandscape: isCompactLandscape(width, height, scale),
      tallWindow: appHeight > TALL_WINDOW_APP_HEIGHT,
    };
  }

  // 同じ端末を横にしたときの表示領域(縦横を入れ替えたもの)でデザインの大きさを決める
  const landscapeWidth = height;
  const landscapeHeight = width;
  const landscapeScale = computeUiScale(landscapeWidth, landscapeHeight);
  const appWidth = landscapeWidth / landscapeScale;
  const appHeight = landscapeHeight / landscapeScale;
  const compactLandscape = isCompactLandscape(landscapeWidth, landscapeHeight, landscapeScale);

  if (virtualLandscape) {
    return { mode: 'virtual-landscape', scale: landscapeScale, appWidth, appHeight, compactLandscape, tallWindow: false };
  }
  return {
    mode: 'portrait-blocked',
    scale: Math.min(width / appWidth, height / appHeight),
    appWidth,
    appHeight,
    compactLandscape,
    tallWindow: false,
  };
}

/**
 * 寸法を固定している間(仮想横画面で文字入力パネルを開いている間)に使う寸法を返す。
 * 幅が同じならキーボードの出入りで高さだけ変わったとみなし、固定した寸法を使う。
 * 幅が変わったら回転とみなし、測った寸法を使う。
 */
export function resolveHeldViewport(
  measured: { width: number; height: number },
  held: { width: number; height: number } | null,
): { width: number; height: number } {
  if (!held) return measured;
  return Math.abs(measured.width - held.width) <= 2 ? held : measured;
}

/** 固定を解いてよいか(幅が同じで、高さが固定した高さまで戻った=キーボードが閉じた) */
export function isHoldReleasable(
  measured: { width: number; height: number },
  held: { width: number; height: number },
): boolean {
  return Math.abs(measured.width - held.width) <= 2 && measured.height >= held.height - 4;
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
  if (!detectMobilePortraitDevice()) return false;
  const coarse = typeof window.matchMedia === 'function' &&
    (window.matchMedia('(pointer: coarse)').matches || window.matchMedia('(hover: none)').matches);
  if (coarse) return true;
  const { width, height } = getViewportSize();
  return navigator.maxTouchPoints > 0 && Math.min(width, height) <= 520;
}

const LANDSCAPE_SESSION_KEY = 'deck-breach:landscape-session';
/** 画面ロック解除・全画面解除・タブ再読み込み直後に縦画面へ戻されても横画面を維持する猶予時間 */
export const RESUME_LANDSCAPE_GUARD_MS = 1200;
const RECENT_LANDSCAPE_MS = 1500;
const NATIVE_TILT_FRESH_MS = 1500;

let currentScale = 1;
let currentPortraitBlocked = false;
let currentCompactLandscape = false;
let currentTallWindow = false;
let currentTouchUi = false;
let currentVirtualLandscape: VirtualLandscapeMode = null;
let manualVirtualLandscape: VirtualLandscapeMode = null;
let pendingTiltMode: VirtualLandscapeMode = null;
let pendingTiltSince = 0;
// ガードのボタンで一度でも仮想横画面を選んだか。選んだ人だけ、回転ロック中の横持ちで自動的に仮想横画面へ戻す
let virtualOptedIn = false;
// 傾きで自動的に入った仮想横画面か(縦持ちに戻したら自動で解除する)
let autoVirtual = false;
let pendingUprightSince = 0;
let lastLandscapeDirection: Exclude<VirtualLandscapeMode, null> = 'cw';
let lastLandscapeAt = 0;
let wasLandscapeBeforeHide = false;
let resumeLandscapeUntil = 0;
let wasFullscreenActive = false;
let lastSavedSession = '';
let lastNativeLandscapeTilt: { gamma: number | null; beta: number | null; at: number } | null = null;
let lastAppliedKey = '';
let lastRawViewport: { width: number; height: number } | null = null;
let heldViewport: { width: number; height: number } | null = null;
let holdReleasing = false;
let holdReleaseTimer: number | null = null;

function isFullscreenActive(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as Document & { webkitFullscreenElement?: Element | null };
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

/** ホーム画面に追加されたアプリ（PWA: standalone / fullscreen）として起動しているか */
export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = typeof navigator !== 'undefined'
    ? (navigator as Navigator & { standalone?: boolean })
    : undefined;
  if (nav?.standalone === true) return true;
  if (typeof window.matchMedia !== 'function') return false;
  return (
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.matchMedia('(display-mode: standalone)').matches
  );
}

function tryLockLandscapeOrientation(): void {
  if (typeof window === 'undefined') return;
  if (!detectMobilePortraitDevice()) return;
  if (!isStandalonePwa() && !isFullscreenActive()) return;
  try {
    const orientation = window.screen?.orientation as {
      lock?: (orientation: 'landscape' | 'landscape-primary' | 'landscape-secondary') => Promise<void>;
    } | undefined;
    orientation?.lock?.('landscape')?.catch?.(() => {});
  } catch {
    // Unsupported environments (e.g. iOS Safari) silently ignore orientation.lock.
  }
}

interface LandscapeSession {
  active: boolean;
  direction: Exclude<VirtualLandscapeMode, null>;
  optedIn: boolean;
}

function readLandscapeSession(): LandscapeSession | null {
  try {
    if (typeof sessionStorage === 'undefined') return null;
    const raw = sessionStorage.getItem(LANDSCAPE_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LandscapeSession> | null;
    if (!parsed || typeof parsed !== 'object') return null;
    const direction = parsed.direction === 'ccw' ? 'ccw' : parsed.direction === 'cw' ? 'cw' : null;
    if (!direction) return null;
    return {
      active: parsed.active === true,
      direction,
      optedIn: parsed.optedIn === true,
    };
  } catch {
    return null;
  }
}

function writeLandscapeSession(active: boolean): void {
  try {
    if (typeof sessionStorage === 'undefined') return;
    const payload = JSON.stringify({
      active,
      direction: lastLandscapeDirection,
      optedIn: virtualOptedIn,
    });
    if (payload === lastSavedSession) return;
    lastSavedSession = payload;
    sessionStorage.setItem(LANDSCAPE_SESSION_KEY, payload);
  } catch {
    // Private mode / storage quota errors should never interrupt gameplay.
  }
}

export function getUiScale(): number {
  return currentScale;
}

export function getPortraitBlocked(): boolean {
  return currentPortraitBlocked;
}

export function getCompactLandscape(): boolean {
  return currentCompactLandscape;
}

export function getTallWindow(): boolean {
  return currentTallWindow;
}

export function isTouchUi(): boolean {
  return currentTouchUi;
}

export function getVirtualLandscape(): VirtualLandscapeMode {
  return currentVirtualLandscape;
}

/**
 * OSやアプリ内ブラウザ（Discord / LINE 等）が横回転を許可しない端末向けに
 * 90° CSS 仮想横画面モードをON/OFFする。OSが実際に横向きになれば自動解除される。
 */
export function setVirtualLandscape(mode: VirtualLandscapeMode): void {
  manualVirtualLandscape = mode;
  if (mode) {
    virtualOptedIn = true;
    lastLandscapeDirection = mode;
  } else {
    resumeLandscapeUntil = 0;
    wasLandscapeBeforeHide = false;
    lastNativeLandscapeTilt = null;
    writeLandscapeSession(false);
  }
  autoVirtual = false;
  pendingTiltMode = null;
  pendingTiltSince = 0;
  pendingUprightSince = 0;
  applyUiScale();
}

/** 仮想横画面モードの向きを 180° 反転する（左右どちら向きに持っても正立させる） */
export function flipVirtualLandscape(): void {
  const next: VirtualLandscapeMode = currentVirtualLandscape === 'ccw' ? 'cw' : 'ccw';
  manualVirtualLandscape = next;
  lastLandscapeDirection = next;
  applyUiScale();
}

/** 縦画面から抜けられないときの確認用診断サマリを返す */
export function getViewportDiagnosticSummary(): string {
  if (typeof window === 'undefined') return '';
  const vv = window.visualViewport;
  const mediaLandscape = typeof window.matchMedia === 'function'
    ? window.matchMedia('(orientation: landscape)').matches
    : false;
  const angle = window.screen?.orientation?.angle ?? 'n/a';
  const vvPart = vv ? ` / vv:${Math.round(vv.width)}×${Math.round(vv.height)}@${vv.scale.toFixed(2)}` : '';
  return `${Math.round(window.innerWidth)}×${Math.round(window.innerHeight)}${vvPart} / CSS:${mediaLandscape ? '横' : '縦'} / 角度:${angle}°`;
}

/** iOS 13+ で傾きセンサー許可が取れる環境なら取得を試みる（非対応環境では何もしない） */
export async function requestMotionOrientationPermission(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const doe = (window as Window & {
    DeviceOrientationEvent?: { requestPermission?: () => Promise<'granted' | 'denied'> };
  }).DeviceOrientationEvent;
  if (typeof doe?.requestPermission !== 'function') return true;
  try {
    return (await doe.requestPermission()) === 'granted';
  } catch {
    return false;
  }
}

export const UI_SCALE_EVENT = 'uiscalechange';

let portraitPollTimer: number | null = null;
let pendingSyncTimers: number[] = [];
let pendingFrame: number | null = null;
let scalingStarted = false;

function updatePortraitPoll(active: boolean): void {
  if (typeof window === 'undefined') return;
  if (active && portraitPollTimer === null) {
    // 回転イベントを取りこぼす一部スマホ／アプリ内ブラウザでも横回転後に必ず復帰させる
    portraitPollTimer = window.setInterval(applyUiScale, 450);
  } else if (!active && portraitPollTimer !== null) {
    window.clearInterval(portraitPollTimer);
    portraitPollTimer = null;
  }
}

function applyUiScale(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const measured = getViewportSize();
  // 固定を解いている途中で、キーボードが閉じて高さが戻ったら固定をやめる
  if (holdReleasing && heldViewport && isHoldReleasable(measured, heldViewport)) finishHoldRelease();
  const raw = resolveHeldViewport(measured, heldViewport);
  // 固定中に回転した(幅が変わった)ら、新しい寸法を固定し直す
  if (heldViewport && raw !== heldViewport) heldViewport = raw;
  lastRawViewport = raw;
  const prevScale = currentScale;
  const prevPortrait = currentPortraitBlocked;
  const prevCompact = currentCompactLandscape;
  const prevTallWindow = currentTallWindow;
  const prevTouch = currentTouchUi;
  const prevVirtual = currentVirtualLandscape;

  const mobileDevice = detectMobilePortraitDevice();
  const portraitBlockedNow = isPortraitBlocked(raw.width, raw.height, mobileDevice);
  if (!portraitBlockedNow) {
    // ブラウザ自体が横画面（またはPC幅・PCブラウザ）になった瞬間に仮想回転を自動解除してネイティブ表示へ戻す
    if (mobileDevice) {
      const angleDir = detectVirtualLandscapeFromScreenAngle(
        window.screen?.orientation?.angle,
        (window as Window & { orientation?: number }).orientation,
      );
      if (angleDir) lastLandscapeDirection = angleDir;
      lastLandscapeAt = Date.now();
    }
    manualVirtualLandscape = null;
    autoVirtual = false;
  } else {
    // 画面ロック解除・コントロールセンター／クイック設定の回転ロックON・全画面解除・タブ再読み込みで縦画面へ戻された場合は、横画面を維持する
    const preserveFromLeave =
      wasLandscapeBeforeHide || (resumeLandscapeUntil > 0 && Date.now() <= resumeLandscapeUntil);
    const preserveFromTilt =
      lastNativeLandscapeTilt !== null &&
      Date.now() - lastNativeLandscapeTilt.at <= NATIVE_TILT_FRESH_MS &&
      !isUprightPortraitTilt(lastNativeLandscapeTilt);
    if (manualVirtualLandscape === null && (preserveFromLeave || preserveFromTilt)) {
      const tiltDir =
        preserveFromTilt && lastNativeLandscapeTilt
          ? detectVirtualLandscapeFromTilt(lastNativeLandscapeTilt)
          : null;
      manualVirtualLandscape = tiltDir ?? lastLandscapeDirection;
      autoVirtual = false;
      lastNativeLandscapeTilt = null;
    }
    if (manualVirtualLandscape !== null) {
      lastLandscapeDirection = manualVirtualLandscape;
      lastLandscapeAt = Date.now();
    }
  }
  // 向きの判定と倍率は、どちらも実際の表示領域(raw)だけから決める(端末の角度・傾きでは回さない)
  const layout = resolveUiLayout(raw, manualVirtualLandscape, mobileDevice);
  currentScale = layout.scale;
  currentPortraitBlocked = layout.mode === 'portrait-blocked';
  currentVirtualLandscape = layout.mode === 'virtual-landscape' ? manualVirtualLandscape : null;
  currentCompactLandscape = layout.compactLandscape;
  currentTallWindow = layout.tallWindow;
  currentTouchUi = detectTouchUi() || currentVirtualLandscape !== null;

  if (mobileDevice && document.visibilityState !== 'hidden' && !(wasLandscapeBeforeHide && currentPortraitBlocked)) {
    writeLandscapeSession(!currentPortraitBlocked);
  }

  const applyKey = `${raw.width}x${raw.height}|${layout.appWidth}x${layout.appHeight}|${currentScale}|${currentPortraitBlocked}|${currentCompactLandscape}|${currentTallWindow}|${currentTouchUi}|${currentVirtualLandscape}`;
  if (applyKey !== lastAppliedKey) {
    lastAppliedKey = applyKey;
    const root = document.documentElement;
    const style = root.style;
    style.setProperty('--ui-scale', String(currentScale));
    style.setProperty('--app-w', `${layout.appWidth}px`);
    style.setProperty('--app-h', `${layout.appHeight}px`);

    if (currentVirtualLandscape) {
      style.setProperty('--vl-w', `${raw.height}px`);
      style.setProperty('--vl-h', `${raw.width}px`);
      root.dataset.virtualLandscape = currentVirtualLandscape;
    } else {
      style.removeProperty('--vl-w');
      style.removeProperty('--vl-h');
      delete root.dataset.virtualLandscape;
    }

    if (currentCompactLandscape) root.dataset.compactLandscape = 'true';
    else delete root.dataset.compactLandscape;

    if (currentTallWindow) root.dataset.tallWindow = 'true';
    else delete root.dataset.tallWindow;

    if (currentTouchUi) root.dataset.touchUi = 'true';
    else delete root.dataset.touchUi;

    if (currentPortraitBlocked) root.dataset.portraitBlocked = 'true';
    else delete root.dataset.portraitBlocked;
  }

  updatePortraitPoll(currentPortraitBlocked || currentVirtualLandscape !== null);

  if (
    prevScale !== currentScale ||
    prevPortrait !== currentPortraitBlocked ||
    prevCompact !== currentCompactLandscape ||
    prevTallWindow !== currentTallWindow ||
    prevTouch !== currentTouchUi ||
    prevVirtual !== currentVirtualLandscape
  ) {
    window.dispatchEvent(new Event(UI_SCALE_EVENT));
  }
}

function resetTiltPending(): void {
  pendingTiltMode = null;
  pendingTiltSince = 0;
  pendingUprightSince = 0;
}

function handleDeviceOrientation(event: DeviceOrientationEvent): void {
  // 傾きセンサーは、ガードのボタンで仮想横画面を選んだことがある人にだけ使う。
  // 一度も選んでいない人に自動でONにすると、回転ロックOFFの端末ではOSの回転が終わる前に画面を90°回してしまうため。
  // 選んだことがある人は、回転ロックで縦に固定されたまま横持ちしている(=OSが回らない)と分かるまで
  // AUTO_VIRTUAL_DELAY_MS 待ってから自動で仮想横画面に戻す。縦持ちに戻したら自動で解除する。
  const raw = getViewportSize();
  const mobileDevice = detectMobilePortraitDevice();
  const tilt = { gamma: event.gamma, beta: event.beta };
  if (!isPortraitBlocked(raw.width, raw.height, mobileDevice)) {
    // ネイティブ横画面中の傾きを控えておき、blur が発火しないクイック設定等で回転ロックがONになって縦寸法へ戻されたときに備える
    if (mobileDevice && typeof tilt.gamma === 'number' && typeof tilt.beta === 'number') {
      lastNativeLandscapeTilt = { gamma: tilt.gamma, beta: tilt.beta, at: Date.now() };
    }
    resetTiltPending();
    return;
  }
  if (!virtualOptedIn && manualVirtualLandscape === null) {
    resetTiltPending();
    return;
  }
  const detected = detectVirtualLandscapeFromTilt(tilt);
  const now = Date.now();

  if (manualVirtualLandscape === null) {
    pendingUprightSince = 0;
    if (detected === null) {
      pendingTiltMode = null;
      pendingTiltSince = 0;
      return;
    }
    if (pendingTiltMode !== detected) {
      pendingTiltMode = detected;
      pendingTiltSince = now;
      return;
    }
    if (now - pendingTiltSince < AUTO_VIRTUAL_DELAY_MS) return;
    manualVirtualLandscape = detected;
    autoVirtual = true;
    resetTiltPending();
    applyUiScale();
    return;
  }

  // 自動で入った仮想横画面は、縦持ちに戻したら解除する(文字入力中は解除しない)
  if (autoVirtual && heldViewport === null && isUprightPortraitTilt(tilt)) {
    pendingTiltMode = null;
    pendingTiltSince = 0;
    if (pendingUprightSince === 0) {
      pendingUprightSince = now;
      return;
    }
    if (now - pendingUprightSince < AUTO_VIRTUAL_DELAY_MS) return;
    manualVirtualLandscape = null;
    autoVirtual = false;
    resetTiltPending();
    applyUiScale();
    return;
  }
  pendingUprightSince = 0;

  if (detected === null) {
    pendingTiltMode = null;
    pendingTiltSince = 0;
    return;
  }
  if (pendingTiltMode !== detected) {
    pendingTiltMode = detected;
    pendingTiltSince = now;
    return;
  }
  if (now - pendingTiltSince < 350) return;
  // 物理的に180°持ち替えたら、仮想横画面の向きも追従する
  if (manualVirtualLandscape !== detected) {
    manualVirtualLandscape = detected;
    applyUiScale();
  }
}

/** アドレスバーの出入りなどで連続して届く visualViewport のイベントは、1フレームに1回だけ再計算する */
function requestApplyUiScale(): void {
  if (typeof window === 'undefined') return;
  if (typeof window.requestAnimationFrame !== 'function') {
    applyUiScale();
    return;
  }
  if (pendingFrame !== null) return;
  pendingFrame = window.requestAnimationFrame(() => {
    pendingFrame = null;
    applyUiScale();
  });
}

function scheduleApplyUiScale(): void {
  applyUiScale();
  if (typeof window === 'undefined') return;
  for (const id of pendingSyncTimers) window.clearTimeout(id);
  pendingSyncTimers = [];
  // レイアウトが更新された後の寸法でもう一度測る
  requestApplyUiScale();
  // iOS Safari / Android Chrome では回転アニメーション＋アドレスバー伸縮が最大700〜850ms遅れて確定する
  for (const delay of [80, 220, 450, 850]) {
    pendingSyncTimers.push(window.setTimeout(applyUiScale, delay));
  }
}

function snapshotLandscapeBeforeLeave(): void {
  resetTiltPending();
  if (!detectMobilePortraitDevice()) return;
  const recentlyLandscape = lastLandscapeAt > 0 && Date.now() - lastLandscapeAt <= RECENT_LANDSCAPE_MS;
  if (!currentPortraitBlocked || recentlyLandscape) {
    wasLandscapeBeforeHide = true;
    writeLandscapeSession(true);
  }
}

function handleResumeFromBackground(): void {
  resetTiltPending();
  const mobileStandalone = detectMobilePortraitDevice() && isStandalonePwa();
  if (mobileStandalone) {
    tryLockLandscapeOrientation();
    resumeLandscapeUntil = Date.now() + RESUME_LANDSCAPE_GUARD_MS;
  }
  if (wasLandscapeBeforeHide) {
    wasLandscapeBeforeHide = false;
    resumeLandscapeUntil = Date.now() + RESUME_LANDSCAPE_GUARD_MS;
  }
  scheduleApplyUiScale();
}

function handleFullscreenChange(): void {
  const active = isFullscreenActive();
  const exited = wasFullscreenActive && !active;
  wasFullscreenActive = active;
  if (active && detectMobilePortraitDevice()) {
    tryLockLandscapeOrientation();
  }
  if (
    exited &&
    detectMobilePortraitDevice() &&
    (!currentPortraitBlocked || (lastLandscapeAt > 0 && Date.now() - lastLandscapeAt <= RECENT_LANDSCAPE_MS))
  ) {
    resumeLandscapeUntil = Date.now() + RESUME_LANDSCAPE_GUARD_MS;
  }
  scheduleApplyUiScale();
}

function handleVisibilityChange(): void {
  if (document.visibilityState === 'hidden') {
    snapshotLandscapeBeforeLeave();
  } else if (document.visibilityState === 'visible') {
    handleResumeFromBackground();
  }
}

/**
 * 表示領域の寸法を一時的に固定する(true)／固定をやめて測り直す(false)。
 * 仮想横画面で文字入力パネルを開いている間、キーボードで表示領域が縮んでもゲームを縮めないために使う。
 */
export function holdViewportSize(hold: boolean): void {
  if (hold) {
    cancelHoldRelease();
    heldViewport = heldViewport ?? lastRawViewport ?? getViewportSize();
    return;
  }
  if (heldViewport === null || holdReleasing) return;
  // すぐに解くと、閉じかけのキーボードで縮んだ寸法(例:375×330 は横長に見える)を測って
  // 仮想横画面が解除されてしまう。高さが戻るまで(最大1.2秒)固定を続ける
  holdReleasing = true;
  if (typeof window !== 'undefined') {
    holdReleaseTimer = window.setTimeout(() => {
      holdReleaseTimer = null;
      finishHoldRelease();
      scheduleApplyUiScale();
    }, 1200);
  }
  applyUiScale();
}

function cancelHoldRelease(): void {
  holdReleasing = false;
  if (holdReleaseTimer !== null && typeof window !== 'undefined') window.clearTimeout(holdReleaseTimer);
  holdReleaseTimer = null;
}

function finishHoldRelease(): void {
  cancelHoldRelease();
  heldViewport = null;
}

/** 外部（横画面ガードのボタン等）から即座に画面の向きと倍率を再計測する */
export function refreshUiScale(): void {
  scheduleApplyUiScale();
}

/** 画面の向きと倍率の監視を始める。2回以上呼ばれてもイベントリスナーは1組だけ登録する */
export function startUiScaling(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (scalingStarted) {
    scheduleApplyUiScale();
    return;
  }
  scalingStarted = true;
  wasFullscreenActive = isFullscreenActive();
  if (detectMobilePortraitDevice()) {
    const saved = readLandscapeSession();
    if (saved) {
      lastLandscapeDirection = saved.direction;
      if (saved.optedIn) virtualOptedIn = true;
      if (saved.active) {
        resumeLandscapeUntil = Date.now() + RESUME_LANDSCAPE_GUARD_MS;
      }
    }
    if (isStandalonePwa()) {
      // ホーム画面アプリから起動したときは、回転ロックONのiPhoneも含め最初から横画面で開く
      tryLockLandscapeOrientation();
      virtualOptedIn = true;
      resumeLandscapeUntil = Date.now() + RESUME_LANDSCAPE_GUARD_MS;
    }
  }
  applyUiScale();
  window.addEventListener('resize', scheduleApplyUiScale);
  window.addEventListener('orientationchange', scheduleApplyUiScale);
  window.screen?.orientation?.addEventListener?.('change', scheduleApplyUiScale);
  window.visualViewport?.addEventListener?.('resize', requestApplyUiScale);
  window.visualViewport?.addEventListener?.('scroll', requestApplyUiScale);
  window.addEventListener('deviceorientation', handleDeviceOrientation, { passive: true });

  // バックグラウンドからの復帰、画面ロック解除、全画面解除の前後で横画面状態を保持・再計測する
  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('pagehide', snapshotLandscapeBeforeLeave);
  window.addEventListener('pageshow', handleResumeFromBackground);
  window.addEventListener('blur', snapshotLandscapeBeforeLeave);
  window.addEventListener('focus', handleResumeFromBackground);
  // 全画面の切り替え(Android Chrome の全画面ボタン、iOS の webkit 版)
  document.addEventListener('fullscreenchange', handleFullscreenChange);
  document.addEventListener('webkitfullscreenchange', handleFullscreenChange);

  if (typeof window.matchMedia === 'function') {
    const landscapeMql = window.matchMedia('(orientation: landscape)');
    if (typeof landscapeMql.addEventListener === 'function') {
      landscapeMql.addEventListener('change', scheduleApplyUiScale);
    } else if (typeof landscapeMql.addListener === 'function') {
      landscapeMql.addListener(scheduleApplyUiScale);
    }
  }
}
