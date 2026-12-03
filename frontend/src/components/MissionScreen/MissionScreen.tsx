import { useState } from 'react';
import { playSound } from '../../game/sound/soundEffects';
import { DeckHubModal } from '../DeckBattle/DeckHubModal';
import { HowToPlayModal } from '../DeckBattle/HowToPlayModal';
import { usePlayerSync } from '../DeckBattle/usePlayerSync';
import { GameIcon } from '../GameIcon/GameIcon';
import { FullscreenToggleButton } from '../MobileLandscapeGuard/MobileLandscapeGuard';
import { PlayerPanel } from './PlayerPanel';
import './MissionScreen.css';

interface MissionScreenProps {
  onSelectMission: (id: number) => void;
  onBack: () => void;
}

export function MissionScreen({ onSelectMission, onBack }: MissionScreenProps) {
  const [hubOpen, setHubOpen] = useState(false);
  const [howToPlayOpen, setHowToPlayOpen] = useState(false);
  usePlayerSync();

  return (
    <main className="ms-root" id="missionScreen">
      <div className="ms-bg-overlay" aria-hidden="true" />
      <div className="ms-container">
        <header className="ms-header">
          <div className="ms-brand"><span className="ms-brand-cyber">SECTOR 06</span></div>
          <div className="ms-status">
            <PlayerPanel />
            <button type="button" className="ms-hub-btn ms-hub-btn--ghost" onClick={() => setHowToPlayOpen(true)}>
              <GameIcon name="help" /> 遊び方
            </button>
            <button type="button" className="ms-hub-btn" onClick={() => setHubOpen(true)}>
              <GameIcon name="layers" /> 図鑑・カード基地
            </button>
            <FullscreenToggleButton />
          </div>
        </header>
        <section className="ms-hero">
          <h1 className="ms-title">新規作戦</h1>
        </section>
        <section className="ms-op-card ms-op-card--brief">
          <div className="ms-op-body">
            <h2 className="ms-op-title">DECK BREACH</h2>
            <p className="ms-op-desc">カードを使って監視網を突破し、ネットワークの最深部を目指します。</p>
            <button type="button" className="ms-hub-btn" onClick={() => {
              playSound('breach');
              onSelectMission(6);
            }}>オペレーターと難易度を選ぶ</button>
          </div>
        </section>
        <footer className="ms-footer">
          <button type="button" className="ms-back-btn" onClick={onBack}>← タイトルへ戻る</button>
        </footer>
      </div>
      {hubOpen && <DeckHubModal onClose={() => setHubOpen(false)} />}
      {howToPlayOpen && <HowToPlayModal onClose={() => setHowToPlayOpen(false)} />}
    </main>
  );
}
