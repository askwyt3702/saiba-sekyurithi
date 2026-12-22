import { useState } from 'react';
import { getCurrentFloor } from '../../game/deckbattle/run';
import { LOADOUT_DEFINITIONS } from '../../game/deckbattle/roguelike';
import type { RunState } from '../../game/deckbattle/types';
import { getBgmVolume, isBgmEnabled, setBgmEnabled, setBgmVolume } from '../../game/sound/bgm';
import { getSoundVolume, isSoundEnabled, playSound, setSoundEnabled, setSoundVolume } from '../../game/sound/soundEffects';
import { isLiteModeEnabled, setLiteModeEnabled } from '../../game/performanceMode';
import { GameIcon } from '../GameIcon/GameIcon';
import './DialogFrame.css';
import './GameMenuModal.css';

export function VolumeControl({ channel }: { channel: 'BGM' | 'SE' }) {
  const [volume, setVolume] = useState(() => channel === 'BGM' ? getBgmVolume() : getSoundVolume());
  return <label className="gm-settings-row">
    {channel}音量
    <input type="range" min={0} max={100} value={Math.round(volume * 100)} onChange={event => {
      const next = Number(event.target.value) / 100;
      setVolume(next);
      (channel === 'BGM' ? setBgmVolume : setSoundVolume)(next);
    }} />
    <output>{Math.round(volume * 100)}%</output>
  </label>;
}

interface GameMenuModalProps {
  run: RunState;
  currentHp: number;
  currentMaxHp: number;
  canSave: boolean;
  lastSavedAt: string | null;
  onResume: () => void;
  onSaveNow: () => string;
  onSaveAndExit: () => void;
  onAbandonRun: () => void;
  onSkipTutorial?: () => void;
  onOpenHowToPlay: () => void;
  onOpenAct4Dev?: () => void;
  onAudioChanged: (anyEnabled: boolean) => void;
}

export function GameMenuModal({
  run,
  currentHp,
  currentMaxHp,
  canSave,
  lastSavedAt,
  onResume,
  onSaveNow,
  onSaveAndExit,
  onAbandonRun,
  onSkipTutorial,
  onOpenHowToPlay,
  onOpenAct4Dev,
  onAudioChanged,
}: GameMenuModalProps) {
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(lastSavedAt);
  const [seOn, setSeOn] = useState(() => isSoundEnabled());
  const [bgmOn, setBgmOn] = useState(() => isBgmEnabled());
  const [liteOn, setLiteOn] = useState(() => isLiteModeEnabled());

  const operatorName = LOADOUT_DEFINITIONS[run.loadoutId]?.name ?? '標準侵入者';
  const floor = getCurrentFloor(run);

  const handleManualSave = () => {
    const time = onSaveNow();
    playSound('extract');
    setSavedNotice(time);
  };

  const handleToggleSe = () => {
    const next = !seOn;
    setSeOn(next);
    setSoundEnabled(next);
    if (next) playSound('scan');
    onAudioChanged(next || bgmOn);
  };

  const handleToggleBgm = () => {
    const next = !bgmOn;
    setBgmOn(next);
    setBgmEnabled(next);
    playSound('click');
    onAudioChanged(seOn || next);
  };

  const handleToggleLite = () => {
    const next = !liteOn;
    setLiteOn(next);
    setLiteModeEnabled(next);
    playSound('click');
  };

  return (
    <div
      className="gm-backdrop db-frame-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gm-menu-title"
      onClick={onResume}
    >
      <div className="gm-panel db-frame" onClick={(e) => e.stopPropagation()}>
        <header className="gm-header db-frame-head">
          <div className="gm-title-wrap">
            <span className="gm-kicker">// SYSTEM_PAUSE_TERMINAL</span>
            <h2 id="gm-menu-title" className="gm-title db-frame-title">
              <GameIcon name="settings" /> SYSTEM MENU
            </h2>
          </div>
          <button
            type="button"
            className="gm-close"
            onClick={() => {
              playSound('click');
              onResume();
            }}
            aria-label="メニューを閉じる"
          >
            <GameIcon name="cross" />
          </button>
        </header>

        {/* 現在の作戦ステータス */}
        {canSave && (
          <section className="gm-status-card" aria-label="現在の進行状況">
            <div className="gm-status-top">
              <span className="gm-status-op">{operatorName}</span>
              <span className="gm-status-floor">
                ACT {run.act ?? 1} / FLOOR {floor}/{run.map.floorCount}
              </span>
            </div>
            <div className="gm-status-metrics">
              <span><GameIcon name="hp" /> HP {currentHp}/{currentMaxHp}</span>
              <span><GameIcon name="coin" /> コイン {run.reconCoins}枚</span>
              <span><GameIcon name="layers" /> デッキ {run.deck.length}枚</span>
            </div>
            <div className="gm-save-status">
              <span className="gm-save-dot" />
              {savedNotice
                ? `セーブ済み（最終保存 ${savedNotice}）`
                : '自動セーブ有効（ブラウザに保存されます）'}
            </div>
          </section>
        )}

        {/* メインアクション */}
        <div className="gm-actions">
          <button
            type="button"
            className="gm-btn gm-btn--primary"
            onClick={() => {
              playSound('click');
              onResume();
            }}
          >
            <span className="gm-btn-main">▶ ゲームに戻る</span>
            <span className="gm-btn-sub">RESUME</span>
          </button>

          {canSave && (
            <>
              <button
                type="button"
                className="gm-btn gm-btn--save"
                onClick={handleManualSave}
              >
                <span className="gm-btn-main"><GameIcon name="cloud" /> 今すぐセーブする</span>
                <span className="gm-btn-sub">SAVE NOW</span>
              </button>

              <button
                type="button"
                className="gm-btn gm-btn--exit"
                onClick={() => {
                  playSound('extract');
                  onSaveAndExit();
                }}
              >
                <span className="gm-btn-main">← セーブしてホームへ戻る</span>
                <span className="gm-btn-sub">SAVE &amp; EXIT</span>
              </button>
            </>
          )}

          {!canSave && (
            <button
              type="button"
              className="gm-btn gm-btn--exit"
              onClick={() => {
                playSound('click');
                onSaveAndExit();
              }}
            >
              <span className="gm-btn-main">← ホーム画面へ戻る</span>
              <span className="gm-btn-sub">EXIT TO HOME</span>
            </button>
          )}
        </div>

        {/* 途中でやめる（2段階確認つき） */}
        {canSave && (
          <div className="gm-danger-zone">
            {!confirmAbandon ? (
              <button
                type="button"
                className="gm-btn gm-btn--danger"
                onClick={() => {
                  playSound('click');
                  setConfirmAbandon(true);
                }}
              >
                <span className="gm-btn-main">
                  <GameIcon name="cancel" /> {run.tutorial ? 'チュートリアルを終了して本番へ' : '途中でやめる（リタイア）'}
                </span>
                <span className="gm-btn-sub">{run.tutorial ? 'SKIP TUTORIAL' : 'ABANDON RUN'}</span>
              </button>
            ) : (
              <div className="gm-confirm-box" role="alert">
                <p className="gm-confirm-text">
                  {run.tutorial ? (
                    <>
                      チュートリアルを終了して本番の出撃構成へ進みますか？<br />
                      チュートリアルは出撃画面のボタンからいつでもやり直せます。
                    </>
                  ) : (
                    <>
                      本当にこの作戦を途中でやめますか？<br />
                      現在のセーブデータは消去され、負けとして戦績に記録されます。ビルド選択画面に戻ります。
                    </>
                  )}
                </p>
                <div className="gm-confirm-actions">
                  <button
                    type="button"
                    className="gm-confirm-btn gm-confirm-btn--cancel"
                    onClick={() => {
                      playSound('click');
                      setConfirmAbandon(false);
                    }}
                  >
                    キャンセル
                  </button>
                  <button
                    type="button"
                    className="gm-confirm-btn gm-confirm-btn--yes"
                    onClick={() => {
                      playSound(run.tutorial ? 'click' : 'alert');
                      if (run.tutorial && onSkipTutorial) onSkipTutorial();
                      else onAbandonRun();
                    }}
                  >
                    {run.tutorial ? '本番作戦へ進む' : 'リタイアしてやり直す'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* クイック設定 */}
        <section className="gm-settings" aria-label="サウンド・ガイド設定">
          <div className="gm-settings-head">// QUICK SETTINGS</div>
          <div className="gm-settings-row">
            <span>BGM</span>
            <button
              type="button"
              className={`gm-toggle ${bgmOn ? 'is-on' : 'is-off'}`}
              onClick={handleToggleBgm}
            >
              {bgmOn ? 'ON' : 'OFF'}
            </button>
          </div>
          <div className="gm-settings-row">
            <span>効果音 (SE)</span>
            <button
              type="button"
              className={`gm-toggle ${seOn ? 'is-on' : 'is-off'}`}
              onClick={handleToggleSe}
            >
              {seOn ? 'ON' : 'OFF'}
            </button>
          </div>
          <VolumeControl channel="BGM" />
          <VolumeControl channel="SE" />
          <div className="gm-settings-row">
            <span>軽量モード（演出控えめ）</span>
            <button
              type="button"
              className={`gm-toggle ${liteOn ? 'is-on' : 'is-off'}`}
              onClick={handleToggleLite}
            >
              {liteOn ? 'ON' : 'OFF'}
            </button>
          </div>
          <button
            type="button"
            className="gm-guide-link"
            onClick={() => {
              playSound('click');
              onOpenHowToPlay();
            }}
          >
            <GameIcon name="help" /> 遊び方・用語ガイドを見る
          </button>
          {onOpenAct4Dev && (
            <button
              type="button"
              className="gm-guide-link"
              onClick={() => {
                playSound('click');
                onOpenAct4Dev();
              }}
            >
              <GameIcon name="boss" /> 開発用 ACT 04 を開く
            </button>
          )}
        </section>

        <footer className="gm-footer">
          <span>ESCキーでメニューを開閉できます</span>
        </footer>
      </div>
    </div>
  );
}
