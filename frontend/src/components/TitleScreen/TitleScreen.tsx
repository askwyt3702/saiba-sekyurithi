import { useEffect, useState } from 'react';
import { readEndingPreferences, saveEndingPreferences } from '../../game/deckbattle/ending';
import { GameDialog } from '../DeckBattle/GameDialog';
import { bgm, isBgmEnabled, setBgmEnabled } from '../../game/sound/bgm';
import { isSoundEnabled, playSound, setSoundEnabled } from '../../game/sound/soundEffects';
import { GameIcon } from '../GameIcon/GameIcon';
import { FullscreenToggleButton } from '../MobileLandscapeGuard/MobileLandscapeGuard';
import './TitleScreen.css';

interface TitleScreenProps {
  onStart: () => void;
  onHistory?: () => void;
  onContinue?: () => void;
  onTutorial: () => void;
  onStory?: () => void;
  onArchive?: () => void;
  onCodex: () => void;
}

export function TitleScreen({ onStart, onHistory, onContinue, onTutorial, onStory, onArchive, onCodex }: TitleScreenProps) {
  useEffect(() => {
    bgm.preloadBeast(import.meta.env.BASE_URL);
    bgm.setScene('title');
    return () => bgm.stop();
  }, []);
  const [isSettingOpen, setIsSettingOpen] = useState(false);
  const [endingPrefs, setEndingPrefs] = useState(readEndingPreferences);
  const [bgMotion, setBgMotion] = useState(true);
  const [seEnabled, setSeEnabled] = useState(() => isSoundEnabled());
  const [bgmEnabled, setBgmEnabledState] = useState(() => isBgmEnabled());

  const handleToggleSe = () => {
    const next = !seEnabled;
    setSeEnabled(next);
    setSoundEnabled(next);
    if (next) {
      playSound('scan');
    }
  };

  const closeSetting = () => {
    playSound('uiCancel');
    setIsSettingOpen(false);
  };

  return (
    <main className={`ts-root ${bgMotion ? '' : 'is-motion-paused'}`}>
      {/* 背景レイヤー（設定でON/OFF切り替え可能） */}
      <div className={`ts-bg-layer ${bgMotion ? '' : 'is-paused'}`} />
      <div className="ts-grid-overlay" aria-hidden="true" />
      <div className="ts-scan-beam" aria-hidden="true" />

      <header className="ts-hud-top"><FullscreenToggleButton /></header>

      {/* 中央ヒーローコンテンツ */}
      <div className="ts-center">
        <div className="ts-panel">
          <span className="ts-corner ts-corner--tl" aria-hidden="true" />
          <span className="ts-corner ts-corner--tr" aria-hidden="true" />
          <span className="ts-corner ts-corner--bl" aria-hidden="true" />
          <span className="ts-corner ts-corner--br" aria-hidden="true" />

          {/* 回転するサイバーセキュリティ・ピクセルエンブレム */}
          <div className="ts-emblem" aria-hidden="true">
            <svg viewBox="0 0 120 120" className="ts-emblem-svg" shapeRendering="crispEdges">
              <polygon points="38,6 82,6 114,38 114,82 82,114 38,114 6,82 6,38" className="ts-ring ts-ring--outer" />
              <polygon points="42,17 78,17 103,42 103,78 78,103 42,103 17,78 17,42" className="ts-ring ts-ring--inner" />
              <polygon
                points="60,16 96,37 96,83 60,104 24,83 24,37"
                className="ts-hex"
              />
              <polygon
                points="60,32 80,41 80,62 72,78 60,88 48,78 40,62 40,41"
                className="ts-shield"
              />
              <rect x="55" y="52" width="10" height="10" className="ts-core-dot" />
              <path d="M60 62 V72" className="ts-core-line" />
            </svg>
          </div>

          <h1 className="ts-title">
            <span className="ts-t-null">CYBER</span>
            <span className="ts-t-route" data-text="LABYRINTH">LABYRINTH</span>
          </h1>

          <div className="ts-divider">
            <span className="ts-divider-node" />
          </div>

          <div className="ts-menu">
            <button
              id="startButton"
              type="button"
              className="ts-btn-start"
              onClick={() => {
                playSound('breach');
                onStart();
              }}
            >
              <span className="ts-btn-start-main">新規作戦開始</span>
            </button>
            {onContinue && <button type="button" className="ts-btn-setting" onClick={onContinue}>続きから</button>}
            <button type="button" className="ts-btn-setting" onClick={onTutorial}>チュートリアル</button>
            {onArchive && <button type="button" className="ts-btn-setting" onClick={onArchive}>機密アーカイブ</button>}
            {onStory && <button type="button" className="ts-btn-setting" onClick={() => { playSound('click'); onStory(); }}>ストーリーを見る</button>}
            <button
              id="settingButton"
              type="button"
              className="ts-btn-setting"
              onClick={() => {
                playSound('click');
                setIsSettingOpen(true);
              }}
            >
              <GameIcon name="settings" />&nbsp;&nbsp;設定
            </button>
            <button type="button" className="ts-btn-setting" onClick={() => { playSound('modalOpen'); onCodex(); }}>図鑑</button>
            {onHistory && <button type="button" className="ts-btn-setting" onClick={() => { playSound('modalOpen'); onHistory(); }}>作戦記録</button>}
            {import.meta.env.DEV && <button type="button" className="ts-btn-setting"
              onClick={() => { playSound('click'); window.location.assign('?dev=act4'); }}>開発用 ACT 04</button>}
          </div>
        </div>
      </div>

      {/* SETTING / CREDIT モーダル */}
      {isSettingOpen && (
        <GameDialog label="設定" onClose={closeSetting}>
          <div className="ts-settings">
            <div className="ts-modal-header">
              <h2 id="ts-modal-title" className="ts-modal-title">
                <GameIcon name="settings" /> 設定
              </h2>
              <button
                type="button"
                className="ts-modal-close"
                onClick={closeSetting}
                aria-label="閉じる"
              >
                <GameIcon name="cross" />
              </button>
            </div>

            <div className="ts-modal-body">
              {/* 設定項目：サイバー効果音 */}
              <div className="ts-setting-row">
                <div>
                  <div className="ts-setting-name">効果音</div>
                  <div className="ts-setting-desc">
                    操作や戦闘の効果音を切り替えます
                  </div>
                </div>
                <button
                  type="button"
                  className={`ts-toggle-btn ${seEnabled ? 'is-on' : 'is-off'}`}
                  onClick={handleToggleSe}
                >
                  {seEnabled ? 'ON' : 'OFF'}
                </button>
              </div>

              {/* 設定項目：BGM */}
              <div className="ts-setting-row">
                <div>
                  <div className="ts-setting-name">BGM</div>
                  <div className="ts-setting-desc">
                    プレイ中に流れる音楽。戦況・ボス戦に応じて緊張感が増します
                  </div>
                </div>
                <button
                  type="button"
                  className={`ts-toggle-btn ${bgmEnabled ? 'is-on' : 'is-off'}`}
                  onClick={() => {
                    const next = !bgmEnabled;
                    playSound('click');
                    setBgmEnabledState(next);
                    setBgmEnabled(next);
                  }}
                >
                  {bgmEnabled ? 'ON' : 'OFF'}
                </button>
              </div>

              {/* 設定項目：背景アニメーション */}
              <div className="ts-setting-row">
                <div>
                  <div className="ts-setting-name">背景アニメーション</div>
                  <div className="ts-setting-desc">
                    オフにするとノートPCでのバッテリー消費・負荷をさらに抑えます
                  </div>
                </div>
                <button
                  type="button"
                  className={`ts-toggle-btn ${bgMotion ? 'is-on' : 'is-off'}`}
                  onClick={() => {
                    playSound('click');
                    setBgMotion((prev) => !prev);
                  }}
                >
                  {bgMotion ? 'ON' : 'OFF'}
                </button>
              </div>

              <fieldset className="ts-modal-section">
                <legend>エンディングの操作</legend>
                <label><input type="checkbox" checked={endingPrefs.instantErase} onChange={(event) => {
                  const next = { ...endingPrefs, instantErase: event.target.checked };
                  setEndingPrefs(next);
                  saveEndingPreferences(next);
                }} /> 完全消去を1回押すだけで実行</label><br />
                <label><input type="checkbox" checked={endingPrefs.skipRepeat} onChange={(event) => {
                  const next = { ...endingPrefs, skipRepeat: event.target.checked };
                  setEndingPrefs(next);
                  saveEndingPreferences(next);
                }} /> 攻略済み難易度ではコア破壊を省略</label>
              </fieldset>

              {/* クレジット */}
              <div className="ts-modal-section">
                <div className="ts-section-head">// CREDITS</div>
                <div className="ts-credit-box">
                  <p>TITLE : CYBER LABYRINTH — DECK BREACH</p>
                  <p>DEVELOPED BY : CYBER MYSTERY PROJECT TEAM</p>
                  <p>BUILD : VERSION 1.0.0</p>
                </div>
              </div>
            </div>

            <div className="ts-modal-footer">
              <button
                type="button"
                className="ts-modal-ok"
                onClick={closeSetting}
              >
                閉じる
              </button>
            </div>
          </div>
        </GameDialog>
      )}
    </main>
  );
}
