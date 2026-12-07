import { useState } from 'react';
import { readEndingPreferences, saveEndingPreferences } from '../../game/deckbattle/ending';
import { isBgmEnabled, setBgmEnabled } from '../../game/sound/bgm';
import { isSoundEnabled, playSound, setSoundEnabled } from '../../game/sound/soundEffects';
import { isLiteModeEnabled, setLiteModeEnabled } from '../../game/performanceMode';
import { DeckHubModal } from '../DeckBattle/DeckHubModal';
import { GameDialog } from '../DeckBattle/GameDialog';
import { HowToPlayModal } from '../DeckBattle/HowToPlayModal';
import { RunHistory } from '../DeckBattle/OperationReport';
import { usePlayerSync } from '../DeckBattle/usePlayerSync';
import { GameIcon } from '../GameIcon/GameIcon';
import { FullscreenToggleButton } from '../MobileLandscapeGuard/MobileLandscapeGuard';
import { PlayerPanel } from './PlayerPanel';
import './MissionScreen.css';

interface MissionScreenProps {
  onSelectMission: (id: number) => void;
  onContinue?: () => void;
  onTutorial: () => void;
  onStory: () => void;
  onArchive: () => void;
  onOpenAct4Dev?: () => void;
}

export function MissionScreen({
  onSelectMission,
  onContinue,
  onTutorial,
  onStory,
  onArchive,
  onOpenAct4Dev,
}: MissionScreenProps) {
  const [hubOpen, setHubOpen] = useState(false);
  const [howToPlayOpen, setHowToPlayOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [endingPrefs, setEndingPrefs] = useState(readEndingPreferences);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [seOn, setSeOn] = useState(() => isSoundEnabled());
  const [bgmOn, setBgmOn] = useState(() => isBgmEnabled());
  const [liteOn, setLiteOn] = useState(() => isLiteModeEnabled());
  usePlayerSync();

  const toggleSe = () => {
    const next = !seOn;
    setSeOn(next);
    setSoundEnabled(next);
    if (next) playSound('scan');
  };

  const toggleBgm = () => {
    const next = !bgmOn;
    playSound('click');
    setBgmOn(next);
    setBgmEnabled(next);
  };

  const toggleLite = () => {
    const next = !liteOn;
    playSound('click');
    setLiteOn(next);
    setLiteModeEnabled(next);
  };

  return (
    <main className="ms-root" id="missionScreen">
      <div className="ms-bg-overlay" aria-hidden="true" />
      <div className="ms-container">
        <header className="ms-header">
          <div className="ms-brand">
            <span className="ms-brand-cyber">SECTOR 06</span>
            <span className="ms-brand-divider">//</span>
            <span className="ms-brand-labyrinth">DECK BREACH</span>
          </div>
          <div className="ms-status">
            <PlayerPanel />
            <button type="button" className="ms-hub-btn ms-hub-btn--ghost" onClick={() => { playSound('modalOpen'); setHowToPlayOpen(true); }}>
              <GameIcon name="help" /> 遊び方
            </button>
            <button type="button" className="ms-hub-btn" onClick={() => { playSound('modalOpen'); setHubOpen(true); }}>
              <GameIcon name="layers" /> 図鑑・カード基地
            </button>
            <button type="button" className="ms-hub-btn ms-hub-btn--ghost" onClick={() => { playSound('click'); setSettingsOpen(true); }}>
              <GameIcon name="settings" /> 設定
            </button>
            <FullscreenToggleButton />
          </div>
        </header>

        <section className="ms-gate-stage">
          <div className="ms-gate-halo" aria-hidden="true">
            <span className="ms-gate-beam" />
            <span className="ms-gate-ring ms-gate-ring--outer" />
            <span className="ms-gate-ring ms-gate-ring--mid" />
            <span className="ms-gate-ring ms-gate-ring--inner" />
          </div>

          <div className="ms-gate-hero">
            <div className="ms-gate-meta">
              <span className="ms-gate-tag">{'// SECTOR 06 BREACH GATE'}</span>
              <span className="ms-gate-status">
                <span className="ms-status-dot" aria-hidden="true" />
                LINK READY
              </span>
            </div>
            <h1 className="ms-gate-logo">DECK BREACH</h1>
            <p className="ms-gate-sub">作戦メニュー — カードを使って監視網を突破し、ネットワークの最深部を目指します。</p>
            <div className="ms-gate-rule" aria-hidden="true" />
          </div>

          <div className={`ms-gate-switches${onContinue ? ' ms-gate-switches--multi' : ''}`}>
            <button
              type="button"
              className="ms-gate-hex ms-gate-hex--primary"
              onClick={() => {
                playSound('breach');
                onSelectMission(6);
              }}
            >
              <span className="ms-gate-hex__label">▶ 新規作戦を開始</span>
              <span className="ms-gate-hex__sub">オペレーター・難易度選択</span>
            </button>
            {onContinue && (
              <button
                type="button"
                className="ms-gate-hex ms-gate-hex--continue"
                onClick={() => {
                  playSound('breach');
                  onContinue();
                }}
              >
                <span className="ms-gate-hex__label">▶ 続きから再開</span>
                <span className="ms-gate-hex__sub">中断データをロード</span>
              </button>
            )}
          </div>

          <nav className="ms-gate-dock" aria-label="サブメニュー">
            <button
              type="button"
              className="ms-gate-dock-item"
              onClick={() => {
                playSound('click');
                onTutorial();
              }}
            >
              <span className="ms-gate-dock-item__icon"><GameIcon name="target" /></span>
              <span>チュートリアル</span>
            </button>
            <button
              type="button"
              className="ms-gate-dock-item"
              onClick={() => {
                playSound('click');
                onStory();
              }}
            >
              <span className="ms-gate-dock-item__icon"><GameIcon name="book" /></span>
              <span>ストーリーを見る</span>
            </button>
            <button
              type="button"
              className="ms-gate-dock-item"
              onClick={() => {
                playSound('modalOpen');
                setHistoryOpen(true);
              }}
            >
              <span className="ms-gate-dock-item__icon"><GameIcon name="stats" /></span>
              <span>作戦記録</span>
            </button>
            <button
              type="button"
              className="ms-gate-dock-item"
              onClick={() => {
                playSound('click');
                onArchive();
              }}
            >
              <span className="ms-gate-dock-item__icon"><GameIcon name="book" /></span>
              <span>機密アーカイブ</span>
            </button>
            {onOpenAct4Dev && (
              <button
                type="button"
                className="ms-gate-dock-item ms-gate-dock-item--dev"
                onClick={() => {
                  playSound('click');
                  onOpenAct4Dev();
                }}
              >
                <span className="ms-gate-dock-item__icon"><GameIcon name="boss" /></span>
                <span>開発用 ACT 04</span>
              </button>
            )}
          </nav>
        </section>

        <footer className="ms-footer" />
      </div>

      {hubOpen && <DeckHubModal onClose={() => setHubOpen(false)} />}
      {howToPlayOpen && <HowToPlayModal onClose={() => setHowToPlayOpen(false)} />}
      {historyOpen && <RunHistory onClose={() => setHistoryOpen(false)} />}
      {settingsOpen && (
        <GameDialog label="設定" onClose={() => { playSound('uiCancel'); setSettingsOpen(false); }}>
          <header className="db-ux-head">
            <h2><GameIcon name="settings" /> 設定</h2>
            <button type="button" className="db-btn db-btn--ghost" onClick={() => { playSound('uiCancel'); setSettingsOpen(false); }}>閉じる</button>
          </header>
          <div className="ms-settings-list">
            <div className="ms-settings-row">
              <div>
                <strong>効果音 (SE)</strong>
                <p>操作や戦闘の効果音を切り替えます</p>
              </div>
              <button type="button" className={`ms-hub-btn ${seOn ? '' : 'ms-hub-btn--ghost'}`} onClick={toggleSe}>
                {seOn ? 'ON' : 'OFF'}
              </button>
            </div>
            <div className="ms-settings-row">
              <div>
                <strong>BGM</strong>
                <p>プレイ中に流れる音楽を切り替えます</p>
              </div>
              <button type="button" className={`ms-hub-btn ${bgmOn ? '' : 'ms-hub-btn--ghost'}`} onClick={toggleBgm}>
                {bgmOn ? 'ON' : 'OFF'}
              </button>
            </div>
            <div className="ms-settings-row">
              <div>
                <strong>軽量モード（演出控えめ）</strong>
                <p>待機アニメーションや発光演出を抑えて動作を軽くします</p>
              </div>
              <button type="button" className={`ms-hub-btn ${liteOn ? '' : 'ms-hub-btn--ghost'}`} onClick={toggleLite}>
                {liteOn ? 'ON' : 'OFF'}
              </button>
            </div>
            <fieldset className="ms-ending-settings">
              <legend>エンディングの操作</legend>
              <label><input type="checkbox" checked={endingPrefs.instantErase} onChange={(event) => {
                const next = { ...endingPrefs, instantErase: event.target.checked };
                setEndingPrefs(next);
                saveEndingPreferences(next);
              }} /> 完全消去を1回押すだけで実行</label>
              <label><input type="checkbox" checked={endingPrefs.skipRepeat} onChange={(event) => {
                const next = { ...endingPrefs, skipRepeat: event.target.checked };
                setEndingPrefs(next);
                saveEndingPreferences(next);
              }} /> 攻略済み難易度ではコア破壊を省略</label>
            </fieldset>
            {/* 効果音の出典(public/sounds)。BGMはコードで生成しているので素材なし。
                OtoLogic は CC BY 4.0 でクレジット表記が利用条件。ほかの3つは表記任意だが出典として載せる */}
            <section className="ms-credits" aria-label="効果音のクレジット">
              <h3>クレジット · 効果音</h3>
              <ul>
                <li>
                  <a href="https://otologic.jp/" target="_blank" rel="noopener noreferrer">OtoLogic</a>
                  {' '}(<a href="https://creativecommons.org/licenses/by/4.0/deed.ja" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>)
                </li>
                <li><a href="https://soundeffect-lab.info/" target="_blank" rel="noopener noreferrer">効果音ラボ</a></li>
                <li><a href="https://sounddictionary.info/" target="_blank" rel="noopener noreferrer">効果音辞典</a></li>
                <li><a href="https://www.springin.org/sound-stock/" target="_blank" rel="noopener noreferrer">Springin' Sound Stock</a></li>
              </ul>
              <p>BGM はゲーム内で生成しています。</p>
            </section>
          </div>
        </GameDialog>
      )}
    </main>
  );
}
