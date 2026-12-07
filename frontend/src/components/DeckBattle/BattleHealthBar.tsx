import { useLayoutEffect, useRef } from 'react';
import './BattleHealthBar.css';
import { tip } from './tip';

interface BattleHealthBarProps {
  hp: number;
  maxHp: number;
  block: number;
  delayedDamage?: number;
  delayedHit?: boolean;
  blockHit?: boolean;
  player?: boolean;
}

export function BattleHealthBar({ hp, maxHp, block, delayedDamage = 0, delayedHit, blockHit, player }: BattleHealthBarProps) {
  const current = Math.max(0, Math.min(hp, maxHp));
  const percent = (amount: number) => maxHp > 0 ? amount / maxHp * 100 : 0;
  const pending = Math.max(0, Math.min(current, delayedDamage));
  const solidEnd = percent(current - pending);
  const totalEnd = percent(current);
  const previous = useRef({ block, solidEnd, totalEnd });
  const shield = useRef<HTMLSpanElement>(null);
  const trail = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const old = previous.current;
    previous.current = { block, solidEnd, totalEnd };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    if (block > old.block) {
      shield.current?.animate([{ filter: 'brightness(1.8) drop-shadow(0 0 7px #9de8ff)' }, { filter: 'none' }], 260);
    } else if (blockHit && block < old.block) {
      shield.current?.animate(block === 0 ? [
        { opacity: 1, transform: 'scale(1)', clipPath: 'inset(0)' },
        { opacity: .8, transform: 'scale(1.35) rotate(8deg)', clipPath: 'polygon(0 0, 48% 0, 34% 46%, 58% 49%, 42% 100%, 0 100%, 0 0, 100% 0, 57% 0, 45% 37%, 72% 48%, 51% 100%, 100% 100%, 100% 0)' },
        { opacity: 0, transform: 'scale(1.55) rotate(13deg)' },
      ] : [
        { transform: 'translateX(0)' }, { transform: 'translateX(-3px)', filter: 'brightness(1.5)' },
        { transform: 'translateX(2px)' }, { transform: 'translateX(0)' },
      ], 240);
    }
    if (delayedHit && old.solidEnd < old.totalEnd && old.totalEnd > totalEnd && trail.current) {
      const left = Math.max(totalEnd, old.solidEnd);
      trail.current.style.left = `${left}%`;
      trail.current.style.width = `${old.totalEnd - left}%`;
      trail.current.animate([{ opacity: .9 }, { opacity: 0 }], 260);
    }
  }, [block, blockHit, delayedHit, solidEnd, totalEnd]);

  const hpRatio = maxHp > 0 ? current / maxHp : 0;
  const hpState = !player ? undefined : hpRatio <= 0.25 ? 'danger' : hpRatio <= 0.45 ? 'warn' : 'ok';

  return <span className="db-health" data-protected={block > 0 || undefined} data-player={player || undefined} data-hp-state={hpState}>
    <span className="db-health__shield" ref={shield} aria-hidden="true">
      <svg viewBox="0 0 32 36"><path d="M16 1 30 7v10c0 8-6 13-14 18C8 30 2 25 2 17V7Z" /><path d="M16 5 26 9v8c0 6-4 10-10 14C10 27 6 23 6 17V9Z" /></svg>
      <span>{block > 0 ? block : null}</span>
    </span>
    <span className="db-health__frame">
      <span className={`db-bar${player ? ' db-bar--player' : ''}`}
        {...tip(block > 0 ? `受けるダメージはFW ${block}から先に減る。${player ? '自分のターンの始めに0に戻る。' : ''}` : undefined, `FW ${block}`, 'info', 'shield')}>
        <span className="db-bar__text" aria-label={`HP ${current} / ${maxHp}、FW ${block}`}>
          <span className="db-bar__prefix">HP</span>
          <span className="db-bar__nums">
            <strong className="db-bar__now">{current}</strong>
            <span className="db-bar__slash">/</span>
            <span className="db-bar__max">{maxHp}</span>
          </span>
        </span>
        <span className="db-health__track">
          <span className={`db-bar__fill ${player ? 'db-bar__fill--player' : 'db-bar__fill--enemy'}`} data-empty={solidEnd <= 0 || undefined} style={{ width: `${solidEnd}%` }} />
          <span className="db-health__pending" aria-hidden="true" style={{ left: `${solidEnd}%`, width: `${totalEnd - solidEnd}%` }} />
          <span className="db-health__pending db-health__trail" aria-hidden="true" ref={trail} />
          <span className="db-health__ticks" aria-hidden="true" />
        </span>
      </span>
    </span>
  </span>;
}
