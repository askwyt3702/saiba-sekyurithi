// 全実績コンプリートの演出(約6.5秒)。通知の順番待ち(achievementNotifications.ts)が安全な場面で出す。
// 暗いサイバー空間に5色(レアリティの色)の光が集まり、中央にコンプリート専用の紋章ができて、
// 金・白銀・深紅の粒子が広がる。スキップできる。BGM には触らない。
import { useEffect, useRef } from 'react';
import { playSound } from '../../game/sound/soundEffects';
import './Achievements.css';

/** 演出の長さ(ミリ秒)。CSS のアニメーションもこの長さに合わせてある */
export const COMPLETION_MS = 6500;
const REDUCED_MS = 4000;

const RAYS = ['bronze', 'silver', 'gold', 'platinum', 'legendary'] as const;
const PARTICLE_COLORS = ['gold', 'silver', 'crimson'] as const;
const PARTICLES = 18;

export function AchievementComplete({ total, onDone }: { total: number; onDone: () => void }) {
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    playSound('achievementLegendary');
    if (!reduced) playSound('achievementPlatinum', 2.2);
    const timer = window.setTimeout(() => doneRef.current(), reduced ? REDUCED_MS : COMPLETION_MS);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        doneRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <div className="ach-complete" role="dialog" aria-modal="true" aria-label={`実績コンプリート ${total} / ${total}`}>
      <div className="ach-complete__grid" aria-hidden="true" />
      <div className="ach-complete__rays" aria-hidden="true">
        {RAYS.map((rarity, i) => <i key={rarity} className={`ach-complete__ray ach-complete__ray--${rarity}`} style={{ ['--i' as string]: i }} />)}
      </div>
      <div className="ach-complete__burst" aria-hidden="true">
        {Array.from({ length: PARTICLES }, (_, i) => (
          <i key={i} className={`ach-complete__p ach-complete__p--${PARTICLE_COLORS[i % PARTICLE_COLORS.length]}`}
            style={{ ['--a' as string]: `${(360 / PARTICLES) * i}deg`, ['--d' as string]: `${110 + (i % 4) * 34}px`, ['--i' as string]: i }} />
        ))}
      </div>
      <div className="ach-complete__center">
        <CompletionCrest className="ach-complete__crest" animated />
        <p className="ach-complete__kicker">ACHIEVEMENT COMPLETE</p>
        <h1 className="ach-complete__title">DECK BREACH</h1>
        <p className="ach-complete__count"><b>{total} / {total}</b><span>100% COMPLETE</span></p>
        <p className="ach-complete__sub">― 完全制覇 ―</p>
        <p className="ach-complete__desc">すべての実績を解除しました。</p>
      </div>
      <button type="button" className="ach-complete__skip" onClick={() => doneRef.current()}>スキップ ▶</button>
    </div>
  );
}

/** コンプリート専用の紋章(実績一覧にも常設する)。5色の菱形=5つのレアリティ */
export function CompletionCrest({ className = '', animated = false }: { className?: string; animated?: boolean }) {
  return (
    <svg className={`ach-crest-complete${animated ? ' ach-crest-complete--animated' : ''} ${className}`} viewBox="0 0 120 120" shapeRendering="crispEdges" aria-hidden="true">
      <path className="ach-crest-complete__outer" d="M60 4l13 24l26-8l-8 26l24 14l-24 14l8 26l-26-8l-13 24l-13-24l-26 8l8-26L5 60l24-14l-8-26l26 8Z" />
      <polygon className="ach-crest-complete__ring" points="46,26 74,26 94,46 94,74 74,94 46,94 26,74 26,46" />
      {RAYS.map((rarity, i) => {
        const angle = (Math.PI * 2 * i) / RAYS.length - Math.PI / 2;
        const x = Math.round(60 + Math.cos(angle) * 24);
        const y = Math.round(60 + Math.sin(angle) * 24);
        return <path key={rarity} className={`ach-crest-complete__gem ach-crest-complete__gem--${rarity}`}
          d={`M${x} ${y - 6}l5 6l-5 6l-5-6Z`} style={{ ['--i' as string]: i }} />;
      })}
      <path className="ach-crest-complete__core" d="M60 46l4 10l10 4l-10 4l-4 10l-4-10l-10-4l10-4Z" />
    </svg>
  );
}
