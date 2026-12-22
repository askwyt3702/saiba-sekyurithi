import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  flipVirtualLandscape,
  getCompactLandscape,
  getPortraitBlocked,
  getViewportDiagnosticSummary,
  getVirtualLandscape,
  refreshUiScale,
  requestMotionOrientationPermission,
  setVirtualLandscape,
  UI_SCALE_EVENT,
} from '../../uiScale';
import './MobileLandscapeGuard.css';

function isLikelyInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Line\/|Discord|Instagram|FBAN|FBAV|Twitter|BytedanceWebview|TikTok|Snapchat|MicroMessenger/i.test(
    navigator.userAgent,
  );
}

interface OrientationWithLock {
  lock?: (orientation: 'landscape' | 'landscape-primary' | 'landscape-secondary') => Promise<void>;
}

function canRequestFullscreen(): boolean {
  if (typeof document === 'undefined') return false;
  const el = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
  };
  return Boolean(el.requestFullscreen || el.webkitRequestFullscreen);
}

function withTimeout<T>(promise: Promise<T> | void, ms: number): Promise<T | undefined> {
  if (!promise || typeof (promise as Promise<T>).then !== 'function') {
    return Promise.resolve(undefined);
  }
  return new Promise<T | undefined>((resolve) => {
    const timer = window.setTimeout(() => resolve(undefined), ms);
    (promise as Promise<T>)
      .then((val) => {
        window.clearTimeout(timer);
        resolve(val);
      })
      .catch(() => {
        window.clearTimeout(timer);
        resolve(undefined);
      });
  });
}

async function toggleLandscapeFullscreen(): Promise<{ entered: boolean; manualRotateHint: boolean }> {
  if (typeof document === 'undefined') return { entered: false, manualRotateHint: true };
  const doc = document as Document & {
    webkitFullscreenElement?: Element | null;
    webkitExitFullscreen?: () => Promise<void> | void;
  };
  const el = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
  };
  const isFullscreen = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);

  if (isFullscreen) {
    try {
      if (doc.exitFullscreen) await withTimeout(doc.exitFullscreen(), 1200);
      else if (doc.webkitExitFullscreen) await withTimeout(doc.webkitExitFullscreen(), 1200);
    } catch {
      // Ignore exit errors
    }
    return { entered: false, manualRotateHint: false };
  }

  let entered = false;
  try {
    if (el.requestFullscreen) {
      await withTimeout(el.requestFullscreen(), 1200);
      entered = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
    } else if (el.webkitRequestFullscreen) {
      await withTimeout(el.webkitRequestFullscreen(), 1200);
      entered = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
    }
  } catch {
    entered = false;
  }

  let locked = false;
  try {
    const orientation = window.screen?.orientation as OrientationWithLock | undefined;
    if (orientation?.lock) {
      await withTimeout(orientation.lock('landscape'), 1200);
      locked = window.screen?.orientation?.type?.startsWith('landscape') ?? false;
    }
  } catch {
    locked = false;
  }

  return { entered, manualRotateHint: !locked };
}

function useViewportFlags() {
  const [state, setState] = useState(() => ({
    portraitBlocked: getPortraitBlocked(),
    compactLandscape: getCompactLandscape(),
    virtualLandscape: getVirtualLandscape(),
  }));

  useEffect(() => {
    const sync = () => {
      setState({
        portraitBlocked: getPortraitBlocked(),
        compactLandscape: getCompactLandscape(),
        virtualLandscape: getVirtualLandscape(),
      });
    };
    sync();
    window.addEventListener(UI_SCALE_EVENT, sync);
    return () => window.removeEventListener(UI_SCALE_EVENT, sync);
  }, []);

  return state;
}

/**
 * スマホ横画面時の補助ボタン。
 * - 仮想90°横画面モード中は「向き反転（180°）」ボタンを表示し、左右どちら向き持ちにも対応する。
 * - Fullscreen API対応端末（Android Chrome等）では全画面切替ボタンも表示する。
 */
export function FullscreenToggleButton({ className = '' }: { className?: string }) {
  const { compactLandscape, virtualLandscape } = useViewportFlags();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const supported = canRequestFullscreen();

  useEffect(() => {
    const sync = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(doc.fullscreenElement || doc.webkitFullscreenElement));
    };
    sync();
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      document.removeEventListener('webkitfullscreenchange', sync);
    };
  }, []);

  const showFullscreen = compactLandscape && supported;
  const showFlip = virtualLandscape !== null;
  if (!showFullscreen && !showFlip) return null;

  return (
    <>
      {showFlip && (
        <button
          type="button"
          className={`mlg-fs-btn mlg-fs-btn--flip ${className}`.trim()}
          onClick={(e) => {
            e.stopPropagation();
            flipVirtualLandscape();
          }}
          title="画面の向きを180°反転"
          aria-label="画面の向きを180°反転する"
        >
          <span className="mlg-fs-btn__icon" aria-hidden="true">↻</span>
          <span>向き反転</span>
        </button>
      )}
      {showFullscreen && (
        <button
          type="button"
          className={`mlg-fs-btn ${className}`.trim()}
          onClick={(e) => {
            e.stopPropagation();
            void toggleLandscapeFullscreen();
          }}
          title={isFullscreen ? '全画面表示を解除' : '全画面にして広く表示'}
          aria-label={isFullscreen ? '全画面表示を解除' : '全画面表示にする'}
        >
          <span className="mlg-fs-btn__icon" aria-hidden="true">{isFullscreen ? '⤢' : '⛶'}</span>
          <span>{isFullscreen ? '通常' : '全画面'}</span>
        </button>
      )}
    </>
  );
}

/**
 * 縦画面時に 1:1 のネイティブ解像度で表示する横画面専用オーバーレイ。
 * #root の zoom の外（document.body 直下）へポータル描画するため、常に鮮明でゲーム状態も維持される。
 * OSやアプリ内ブラウザ（Discord / LINE 等）が横回転しない場合でも、ワンタップで90°仮想横画面モードへ切り替えられる。
 */
export function MobileLandscapeGuard() {
  const { portraitBlocked } = useViewportFlags();
  const [hint, setHint] = useState<string | null>(null);
  const supported = canRequestFullscreen();
  const inApp = isLikelyInAppBrowser();

  useEffect(() => {
    const onScaleChange = () => {
      if (!getPortraitBlocked()) {
        setHint(null);
      }
    };
    window.addEventListener(UI_SCALE_EVENT, onScaleChange);
    return () => window.removeEventListener(UI_SCALE_EVENT, onScaleChange);
  }, []);

  if (!portraitBlocked || typeof document === 'undefined') return null;

  const handleStartLandscapeMode = () => {
    void requestMotionOrientationPermission();
    refreshUiScale();
    if (!getPortraitBlocked()) return;

    // Fullscreen + 画面向きロック対応ブラウザ（Android Chrome 等）ではユーザージェスチャ維持のため先に同期呼び出しする
    // 成功すれば applyUiScale() がネイティブ横画面を検知して仮想回転を自動で解除する
    if (supported) {
      void toggleLandscapeFullscreen().then(() => refreshUiScale());
    }

    // 即座に 90° 仮想横画面モードへ切り替えてゲームを開始する
    // （WebView / iOS Safari 等で requestFullscreen / orientation.lock が応答しない環境でも絶対に止まらない）
    setVirtualLandscape('cw');
  };

  const handleRecheck = () => {
    void requestMotionOrientationPermission();
    refreshUiScale();
    if (getPortraitBlocked()) {
      const diag = getViewportDiagnosticSummary();
      setHint(
        inApp
          ? `アプリ内ブラウザが画面回転を制限しています（${diag}）。上の「横画面モードでそのまま遊ぶ」を押すか、Safari / Chrome で開いてください。`
          : `ブラウザ側がまだ縦画面のままです（${diag}）。Discord・LINE経由や回転が効かない端末では、上の「横画面モードでそのまま遊ぶ」からすぐ開始できます。`,
      );
    } else {
      setHint(null);
    }
  };

  return createPortal(
    <div className="mlg-overlay" role="dialog" aria-modal="true" aria-labelledby="mlg-title">
      <div className="mlg-grid" aria-hidden="true" />
      <div className="mlg-card">
        <span className="mlg-corner mlg-corner--tl" aria-hidden="true" />
        <span className="mlg-corner mlg-corner--tr" aria-hidden="true" />
        <span className="mlg-corner mlg-corner--bl" aria-hidden="true" />
        <span className="mlg-corner mlg-corner--br" aria-hidden="true" />

        <div className="mlg-tag">DECK BREACH // LANDSCAPE ONLY</div>

        <div className="mlg-phone-stage" aria-hidden="true">
          <div className="mlg-phone-ring" />
          <div className="mlg-phone">
            <span className="mlg-phone__notch" />
            <span className="mlg-phone__screen">
              <span className="mlg-phone__bar" />
              <span className="mlg-phone__cards">
                <i />
                <i />
                <i />
              </span>
            </span>
          </div>
          <span className="mlg-rotate-arrow">↻</span>
        </div>

        <h2 id="mlg-title" className="mlg-title">
          スマホを横画面にしてください
        </h2>
        <p className="mlg-desc">
          このゲームは<strong>横画面専用</strong>です。
          <br />
          端末を横に傾けても切り替わらない場合は、下のボタンから<strong>そのまま横画面モード</strong>で遊べます。
        </p>

        <ul className="mlg-tips">
          <li>端末の「画面の向きをロック」がOFFなら、横に倒すと自動で切り替わります</li>
          <li>ロック中でも、一度下のボタンで横画面モードにすると、次からは横に持つだけで切り替わります</li>
          <li>
            {inApp
              ? 'アプリ内ブラウザは横回転が無効なため、下のボタン（画面を90°回転）か Safari / Chrome をお使いください'
              : 'Discord・LINE等から開いた場合や回転しない端末は、下のボタンで強制横画面にできます'}
          </li>
        </ul>

        <div className="mlg-actions">
          <button type="button" className="mlg-btn" onClick={handleStartLandscapeMode}>
            横画面モードでそのまま遊ぶ（画面を90°回転）
          </button>
          <button
            type="button"
            className="mlg-btn mlg-btn--sub"
            onClick={handleRecheck}
          >
            横画面にしたのに切り替わらない（再確認）
          </button>
        </div>

        {hint && <p className="mlg-hint" role="status">{hint}</p>}
      </div>
    </div>,
    document.body,
  );
}
