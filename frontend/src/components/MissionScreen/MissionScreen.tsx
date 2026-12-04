import { useState } from 'react';
import { readEndingPreferences, saveEndingPreferences } from '../../game/deckbattle/ending';
import { isBgmEnabled, setBgmEnabled } from '../../game/sound/bgm';
import { isSoundEnabled, playSound, setSoundEnabled } from '../../game/sound/soundEffects';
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

        <section className="ms-hero">
          <h1 className="ms-title">作戦メニュー</h1>
        </section>

        <section className="ms-op-card ms-op-card--brief">
          <div className="ms-op-body">
            <h2 className="ms-op-title">DECK BREACH</h2>
            <p className="ms-op-desc">カードを使って監視網を突破し、ネットワークの最深部を目指します。</p>
            <div className="ms-menu-primary-actions">
              <button
                type="button"
                className="ms-hub-btn ms-menu-start-btn"
                onClick={() => {
                  playSound('breach');
                  onSelectMission(6);
                }}
              >
                ▶ 新規作戦を開始（オペレーターと難易度を選ぶ）
              </button>
              {onContinue && (
                <button
                  type="button"
                  className="ms-hub-btn ms-menu-continue-btn"
                  onClick={() => {
                    playSound('breach');
                    onContinue();
                  }}
                >
                  ▶ 続きから再開
                </button>
              )}
            </div>
            <div className="ms-menu-secondary-actions">
              <button
                type="button"
                className="ms-hub-btn ms-hub-btn--ghost"
                onClick={() => {
                  playSound('click');
                  onTutorial();
                }}
              >
                <GameIcon name="target" /> チュートリアル
              </button>
              <button
                type="button"
                className="ms-hub-btn ms-hub-btn--ghost"
                onClick={() => {
                  playSound('click');
                  onStory();
                }}
              >
                <GameIcon name="book" /> ストーリーを見る
              </button>
              <button
                type="button"
                className="ms-hub-btn ms-hub-btn--ghost"
                onClick={() => {
                  playSound('modalOpen');
                  setHistoryOpen(true);
                }}
              >
                <GameIcon name="stats" /> 作戦記録
              </button>
              <button type="button" className="ms-hub-btn ms-hub-btn--ghost" onClick={onArchive}>
                <GameIcon name="book" /> 機密アーカイブ
              </button>
              {onOpenAct4Dev && (
                <button
                  type="button"
                  className="ms-hub-btn ms-hub-btn--ghost ms-menu-dev-btn"
                  onClick={() => {
                    playSound('click');
                    onOpenAct4Dev();
                  }}
                >
                  <GameIcon name="boss" /> 開発用 ACT 04
                </button>
              )}
            </div>
          </div>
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
