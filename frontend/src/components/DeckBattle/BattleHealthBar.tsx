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
  const numRef = useRef<HTMLElement>(null);
  const trail = useRef<HTMLSpanElement>(null);
  const drain = useRef<HTMLSpanElement>(null);
  const drainAnim = useRef<Animation | null>(null);

  useLayoutEffect(() => {
    const old = previous.current;
    previous.current = { block, solidEnd, totalEnd };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    if (block > old.block) {
      shield.current?.animate([{ filter: 'brightness(1.8) drop-shadow(0 0 7px #9de8ff)' }, { filter: 'none' }], 260);
    } else if (blockHit && block < old.block) {
      shield.current?.animate(block === 0 ? [
        { opacity: 1, transform: 'skewX(-18deg) scale(1)' },
        { opacity: 0.8, transform: 'skewX(-18deg) scale(1.3) rotate(6deg)' },
        { opacity: 0, transform: 'skewX(-18deg) scale(1.45) rotate(12deg)' },
      ] : [
        { transform: 'skewX(-18deg) translateX(0)' },
        { transform: 'skewX(-18deg) translateX(-3px)', filter: 'brightness(1.5)' },
        { transform: 'skewX(-18deg) translateX(2px)' },
        { transform: 'skewX(-18deg) translateX(0)' },
      ], 240);
    }
    if (delayedHit && old.solidEnd < old.totalEnd && old.totalEnd > totalEnd && trail.current) {
      const left = Math.max(totalEnd, old.solidEnd);
      trail.current.style.left = `${left}%`;
      trail.current.style.width = `${old.totalEnd - left}%`;
      trail.current.animate([{ opacity: .9 }, { opacity: 0 }], 260);
    }
    if (totalEnd < old.totalEnd) {
      numRef.current?.animate(
        [
          { transform: 'scale(1.22) rotate(-4deg)', color: '#fef08a' },
          { transform: 'scale(1.06) rotate(2deg)', color: '#fecdd3', offset: 0.45 },
          { transform: 'scale(1) rotate(0deg)' },
        ],
        { duration: 280, easing: 'ease-out' },
      );
      if (drain.current) {
        const parentWidth = drain.current.parentElement?.clientWidth ?? 0;
        const livePct = parentWidth > 0 ? (drain.current.getBoundingClientRect().width / parentWidth) * 100 : 0;
        const fromPct = Math.max(old.totalEnd, livePct);
        drainAnim.current?.cancel();
        drainAnim.current = drain.current.animate(
          [
            { width: `${fromPct}%`, opacity: 0.96 },
            { width: `${fromPct}%`, opacity: 0.96, offset: 0.25 },
            { width: `${totalEnd}%`, opacity: 0.3 },
          ],
          { duration: 480, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
        );
      }
    } else if (totalEnd > old.totalEnd) {
      drainAnim.current?.cancel();
    }
  }, [block, blockHit, delayedHit, solidEnd, totalEnd]);

  const hpRatio = maxHp > 0 ? current / maxHp : 0;
  const hpState = !player ? undefined : hpRatio <= 0.25 ? 'danger' : hpRatio <= 0.45 ? 'warn' : 'ok';

  return <span className="db-health db-health--slash" data-protected={block > 0 || undefined} data-player={player || undefined} data-hp-state={hpState}>
    <span className={`db-bar db-slash__wrap${player ? ' db-bar--player' : ''}`}
      {...tip(block > 0 ? `受けるダメージはFW ${block}から先に減る。${player ? '自分のターンの始めに0に戻る。' : ''}` : undefined, `FW ${block}`, 'info', 'shield')}>
      <span className="db-bar__text db-slash__head" aria-label={`HP ${current} / ${maxHp}、FW ${block}`}>
        <span className="db-slash__tags">
          <span className="db-slash__hp-tag"><em>HP</em></span>
          <span className="db-health__shield db-slash__fw-tag" ref={shield} aria-hidden="true">
            {block > 0 ? <span><em>FW</em><strong>{block}</strong></span> : null}
          </span>
        </span>
        <span className="db-bar__nums db-slash__nums">
          <strong className="db-bar__now db-slash__now" ref={numRef}>{current}</strong>
          <span className="db-bar__slash">/</span>
          <span className="db-bar__max">{maxHp}</span>
        </span>
      </span>

      <span className="db-slash__ribbon" aria-hidden="true">
        <span className="db-slash__track">
          <span className="db-health__drain" ref={drain} />
          <span className={`db-bar__fill db-slash__fill ${player ? 'db-bar__fill--player' : 'db-bar__fill--enemy'}`} data-empty={solidEnd <= 0 || undefined} style={{ width: `${solidEnd}%` }} />
          <span className="db-health__pending" style={{ left: `${solidEnd}%`, width: `${totalEnd - solidEnd}%` }} />
          <span className="db-health__pending db-health__trail" ref={trail} />
        </span>
      </span>
    </span>
  </span>;
}
