// 実績解除通知(画面右上)。どの画面の上にも出るよう App の外側に1つだけ置く。
// クリックを受け取らない(pointer-events: none)ので、戦闘やカード操作を止めない。
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { RARITY_LABEL, toastDurationMs, type AchievementRarity } from '../../game/deckbattle/achievements';
import { achievementNotifier, type AchievementNotifier } from '../../game/deckbattle/achievementNotifications';
import { playSound, type SoundEffectType } from '../../game/sound/soundEffects';
import { AchievementEmblem, RarityBadge } from './AchievementEmblem';
import './Achievements.css';

const EXIT_MS = 360;

const RARITY_SOUND: Record<AchievementRarity, SoundEffectType> = {
  bronze: 'achievementMinor',
  silver: 'achievementMinor',
  gold: 'achievementGold',
  platinum: 'achievementPlatinum',
  legendary: 'achievementLegendary',
};

export function AchievementToastHost({ notifier = achievementNotifier }: { notifier?: AchievementNotifier }) {
  const snapshot = useSyncExternalStore(notifier.subscribe, notifier.getSnapshot);
  const { current, serial } = snapshot;
  // 閉じ始めた通知の番号(表示中の番号と同じなら、閉じるアニメーションにする)
  const [leavingSerial, setLeavingSerial] = useState(0);
  const playedSerial = useRef(0);

  useEffect(() => {
    if (!current) return;
    if (playedSerial.current !== serial) {
      playedSerial.current = serial;
      playSound(RARITY_SOUND[current.rarity]);
    }
    const total = toastDurationMs(current.rarity);
    const leaveTimer = window.setTimeout(() => setLeavingSerial(serial), total - EXIT_MS);
    const doneTimer = window.setTimeout(() => notifier.dismiss(), total);
    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(doneTimer);
    };
  }, [current, serial, notifier]);

  if (!current) return null;
  const leaving = leavingSerial === serial;
  const legendary = current.rarity === 'legendary';
  return (
    <div className="ach-toast-layer" aria-live="polite">
      <div
        key={serial}
        className={`ach-toast ach-toast--${current.rarity}${leaving ? ' ach-toast--leaving' : ''}`}
        role="status"
        aria-label={`実績解除 ${current.title} ${RARITY_LABEL[current.rarity]}`}
        style={{ ['--ach-toast-ms' as string]: `${toastDurationMs(current.rarity)}ms` }}
      >
        {legendary && <span className="ach-toast__scan" aria-hidden="true" />}
        {legendary && (
          <span className="ach-toast__particles" aria-hidden="true">
            {Array.from({ length: 10 }, (_, i) => <i key={i} style={{ ['--i' as string]: i }} />)}
          </span>
        )}
        <AchievementEmblem rarity={current.rarity} icon={current.icon} accent={current.accent} size={legendary ? 60 : 52} />
        <div className="ach-toast__body">
          <div className="ach-toast__kicker">
            <span>ACHIEVEMENT UNLOCKED</span>
            <RarityBadge rarity={current.rarity} />
          </div>
          <div className="ach-toast__title">{current.title}</div>
          <div className="ach-toast__desc">{current.description}</div>
        </div>
        <span className="ach-toast__timer" aria-hidden="true" />
      </div>
    </div>
  );
}
