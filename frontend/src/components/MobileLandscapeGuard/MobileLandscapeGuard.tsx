import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  getCompactLandscape,
  getPortraitBlocked,
  UI_SCALE_EVENT,
} from '../../uiScale';
import './MobileLandscapeGuard.css';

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
      if (doc.exitFullscreen) await doc.exitFullscreen();
      else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
    } catch {
      // Ignore exit errors
    }
    return { entered: false, manualRotateHint: false };
  }

  let entered = false;
  try {
    if (el.requestFullscreen) {
      await el.requestFullscreen();
      entered = true;
    } else if (el.webkitRequestFullscreen) {
      await el.webkitRequestFullscreen();
      entered = true;
    }
  } catch {
    entered = false;
  }

  let locked = false;
  try {
    const orientation = window.screen?.orientation as OrientationWithLock | undefined;
    if (orientation?.lock) {
      await orientation.lock('landscape');
      locked = true;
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
  }));

  useEffect(() => {
    const sync = () => {
      setState({
        portraitBlocked: getPortraitBlocked(),
        compactLandscape: getCompactLandscape(),
      });
    };
    sync();
    window.addEventListener(UI_SCALE_EVENT, sync);
    return () => window.removeEventListener(UI_SCALE_EVENT, sync);
  }, []);

  return state;
}

/**
 * スマホ横画面時にブラウザのアドレスバーを隠してPC並みに広く遊ぶための全画面ボタン。
 * Fullscreen API非対応端末(iOS Safari等)やPC標準表示では非表示にする。
 */
export function FullscreenToggleButton({ className = '' }: { className?: string }) {
  const { compactLandscape } = useViewportFlags();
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

  if (!compactLandscape || !supported) return null;

  return (
    <button
      type="button"
      className={`mlg-fs-btn ${className}`.trim()}
      onClick={() => {
        void toggleLandscapeFullscreen();
      }}
      title={isFullscreen ? '全画面表示を解除' : '全画面にして広く表示'}
      aria-label={isFullscreen ? '全画面表示を解除' : '全画面表示にする'}
    >
      <span className="mlg-fs-btn__icon" aria-hidden="true">{isFullscreen ? '⤢' : '⛶'}</span>
      <span>{isFullscreen ? '通常' : '全画面'}</span>
    </button>
  );
}

/**
 * 縦画面時に 1:1 のネイティブ解像度で表示する横画面専用オーバーレイ。
 * #root の zoom の外（document.body 直下）へポータル描画するため、常に鮮明でゲーム状態も維持される。
 */
export function MobileLandscapeGuard() {
  const { portraitBlocked } = useViewportFlags();
  const [hint, setHint] = useState<string | null>(null);
  const supported = canRequestFullscreen();

  if (!portraitBlocked || typeof document === 'undefined') return null;

  const handleTryLandscape = async () => {
    const result = await toggleLandscapeFullscreen();
    setHint(
      result.manualRotateHint
        ? '端末の画面回転ロックを解除して、スマホを横に倒してください。'
        : null,
    );
  };

  return createPortal(
    <div className="mlg-overlay" role="dialog" aria-modal="true" aria-labelledby="mlg-title">
      <div className="mlg-grid" aria-hidden="true" />
      <div className="mlg-card">
        <span className="mlg-corner mlg-corner--tl" aria-hidden="true" />
        <span className="mlg-corner mlg-corner--tr" aria-hidden="true" />
        <span className="mlg-corner mlg-corner--bl" aria-hidden="true" />
        <span className="mlg-corner mlg-corner--br" aria-hidden="true" />

        <div className="mlg-tag">CYBER LABYRINTH // LANDSCAPE ONLY</div>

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
          端末を横に傾けると、PC版と同じレイアウト・見やすさでそのままプレイできます。
        </p>

        <ul className="mlg-tips">
          <li>端末の「画面の向きをロック」がOFFになっているか確認</li>
          <li>横向きにした瞬間、中断せずそのまま元の画面に復帰します</li>
        </ul>

        {supported && (
          <button type="button" className="mlg-btn" onClick={() => void handleTryLandscape()}>
            横画面・全画面に切り替える
          </button>
        )}

        {hint && <p className="mlg-hint" role="status">{hint}</p>}
      </div>
    </div>,
    document.body,
  );
}
