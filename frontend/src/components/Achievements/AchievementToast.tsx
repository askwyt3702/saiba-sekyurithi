// 実績解除通知(画面右上)と全実績コンプリートの演出。どの画面の上にも出るよう App の外側に1つだけ置く。
// 通知はクリックを受け取らない(pointer-events: none)ので、戦闘やカード操作を止めない。
// 演出はレアリティごとに強くなる(BRONZE 軽い発光 / SILVER 銀の光が横切る / GOLD 金の閃光と粒子 /
// PLATINUM 白銀の光沢・エネルギーリング・粒子 / LEGENDARY 深紅の光・衝撃波・紋章の発光・粒子)。
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ACHIEVEMENTS, RARITY_LABEL, toastDurationMs, type AchievementRarity } from '../../game/deckbattle/achievements';
import { markCompletionSeen } from '../../game/deckbattle/achievementCompletion';
import { achievementNotifier, type AchievementNotifier } from '../../game/deckbattle/achievementNotifications';
import { playSound, type SoundEffectType } from '../../game/sound/soundEffects';
import { AchievementComplete } from './AchievementComplete';
import { AchievementEmblem, RarityBadge } from './AchievementEmblem';
import './Achievements.css';

const EXIT_MS: Record<AchievementRarity, number> = { bronze: 360, silver: 360, gold: 360, platinum: 420, legendary: 500 };
/** 解除音どうしの最短の間隔(通知を続けて閉じたときに音が重なりすぎないように) */
const SOUND_GAP_MS = 400;

const RARITY_SOUND: Record<AchievementRarity, SoundEffectType> = {
  bronze: 'achievementMinor',
  silver: 'achievementMinor',
  gold: 'achievementGold',
  platinum: 'achievementPlatinum',
  legendary: 'achievementLegendary',
};

/** レアリティごとの粒子の数(描画の負荷を抑えるため少なめ) */
const PARTICLES: Record<AchievementRarity, number> = { bronze: 0, silver: 0, gold: 6, platinum: 6, legendary: 10 };

export function AchievementToastHost({ notifier = achievementNotifier }: { notifier?: AchievementNotifier }) {
  const snapshot = useSyncExternalStore(notifier.subscribe, notifier.getSnapshot);
  const { current, serial, completion } = snapshot;
  // 閉じ始めた通知の番号(表示中の番号と同じなら、閉じるアニメーションにする)
  const [leavingSerial, setLeavingSerial] = useState(0);
  const playedSerial = useRef(0);
  const lastSoundAt = useRef(0);

  useEffect(() => {
    if (!current) return;
    if (playedSerial.current !== serial) {
      playedSerial.current = serial;
      const now = Date.now();
      if (now - lastSoundAt.current >= SOUND_GAP_MS || current.rarity === 'legendary') {
        lastSoundAt.current = now;
        playSound(RARITY_SOUND[current.rarity]);
      }
    }
    const total = toastDurationMs(current.rarity);
    const leaveTimer = window.setTimeout(() => setLeavingSerial(serial), total - EXIT_MS[current.rarity]);
    const doneTimer = window.setTimeout(() => notifier.dismiss(), total);
    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(doneTimer);
    };
  }, [current, serial, notifier]);

  // 本番のコンプリート演出は、見始めたときに「見た」と残す(再読み込みで繰り返さない)
  useEffect(() => {
    if (completion && !completion.preview) markCompletionSeen();
  }, [completion]);

  return (
    <>
      {current && <Toast key={serial} def={current} leaving={leavingSerial === serial} />}
      {completion && <AchievementComplete key={`complete-${completion.serial}`} total={ACHIEVEMENTS.length} onDone={notifier.finishCompletion} />}
    </>
  );
}

function Toast({ def, leaving }: { def: NonNullable<ReturnType<AchievementNotifier['getSnapshot']>['current']>; leaving: boolean }) {
  const { rarity } = def;
  const legendary = rarity === 'legendary';
  const sweep = rarity === 'silver' || rarity === 'platinum' || legendary;
  const flash = rarity === 'gold' || legendary;
  const rings = rarity === 'platinum' ? 1 : legendary ? 2 : 0;
  return (
    <div className="ach-toast-layer" aria-live="polite">
      <div
        className={`ach-toast ach-toast--${rarity}${leaving ? ' ach-toast--leaving' : ''}`}
        role="status"
        aria-label={`実績解除 ${def.title} ${RARITY_LABEL[rarity]}`}
        style={{ ['--ach-toast-ms' as string]: `${toastDurationMs(rarity)}ms`, ['--ach-exit-ms' as string]: `${EXIT_MS[rarity]}ms` }}
      >
        {sweep && <span className="ach-toast__scan" aria-hidden="true" />}
        {flash && <span className="ach-toast__flash" aria-hidden="true" />}
        {PARTICLES[rarity] > 0 && (
          <span className="ach-toast__particles" aria-hidden="true">
            {Array.from({ length: PARTICLES[rarity] }, (_, i) => <i key={i} style={{ ['--i' as string]: i, ['--n' as string]: PARTICLES[rarity] }} />)}
          </span>
        )}
        <span className="ach-toast__emblem">
          {Array.from({ length: rings }, (_, i) => <span key={i} className="ach-toast__ring" style={{ ['--i' as string]: i }} aria-hidden="true" />)}
          <AchievementEmblem rarity={rarity} icon={def.icon} mark={def.mark} badge={def.badge} crest={def.crest} accent={def.accent} size={legendary ? 64 : 54} />
        </span>
        <div className="ach-toast__body">
          <div className="ach-toast__kicker">
            <span>ACHIEVEMENT UNLOCKED</span>
            <RarityBadge rarity={rarity} />
          </div>
          <div className="ach-toast__title">{def.title}</div>
          <div className="ach-toast__desc">{def.description}</div>
        </div>
        <span className="ach-toast__timer" aria-hidden="true" />
      </div>
    </div>
  );
}
