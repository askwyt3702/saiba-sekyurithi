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
  const ribbonRef = useRef<HTMLSpanElement>(null);
  const numRef = useRef<HTMLElement>(null);
  const trail = useRef<HTMLSpanElement>(null);
  const drain = useRef<HTMLSpanElement>(null);
  const drainAnim = useRef<Animation | null>(null);

  useLayoutEffect(() => {
    const old = previous.current;
    previous.current = { block, solidEnd, totalEnd };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    if (block > old.block) {
      shield.current?.animate(
        [
          { transform: 'scale(1.25) translateY(-2px)', filter: 'brightness(1.85) drop-shadow(0 0 8px #7dd3fc)' },
          { transform: 'scale(0.96)', filter: 'brightness(1.2)', offset: 0.55 },
          { transform: 'scale(1)', filter: 'none' },
        ],
        { duration: 280, easing: 'steps(4, end)' },
      );
      ribbonRef.current?.animate(
        [
          { filter: 'brightness(1.5) drop-shadow(0 0 10px #38bdf8)' },
          { filter: 'none' },
        ],
        { duration: 300, easing: 'steps(3, end)' },
      );
    } else if (blockHit && block < old.block) {
      shield.current?.animate(block === 0 ? [
        { opacity: 1, transform: 'scale(1)' },
        { opacity: 0.8, transform: 'scale(1.2) translateY(-2px)' },
        { opacity: 0, transform: 'scale(1.35) translateY(-4px)' },
      ] : [
        { transform: 'translateX(0)' },
        { transform: 'translateX(-3px)', filter: 'brightness(1.5)' },
        { transform: 'translateX(2px)' },
        { transform: 'translateX(0)' },
      ], { duration: 220, easing: 'steps(3, end)' });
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
          { transform: 'scale(1.2) translateY(-2px)', color: '#fef08a' },
          { transform: 'scale(1.06)', color: '#fecdd3', offset: 0.45 },
          { transform: 'scale(1) translateY(0)' },
        ],
        { duration: 260, easing: 'steps(3, end)' },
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
          { duration: 480, easing: 'steps(8, end)' },
        );
      }
    } else if (totalEnd > old.totalEnd) {
      drainAnim.current?.cancel();
    }
  }, [block, blockHit, delayedHit, solidEnd, totalEnd]);

  const hpRatio = maxHp > 0 ? current / maxHp : 0;
  const hpState = !player ? undefined : hpRatio <= 0.25 ? 'danger' : hpRatio <= 0.45 ? 'warn' : 'ok';
  const fwEnd = block > 0 ? Math.min(100, Math.max(8, percent(block))) : 0;

  return <span className="db-health db-health--slash" data-protected={block > 0 || undefined} data-player={player || undefined} data-hp-state={hpState}>
    <span className={`db-bar db-slash__wrap${player ? ' db-bar--player' : ''}`}
      {...tip(block > 0 ? `受けるダメージはFW ${block}から先に減る。${player ? '次の自分のターン開始時に0に戻る。' : '次の敵ターン開始時に0に戻る。'}` : undefined, `FW ${block}`, 'info', 'shield')}>
      <span className="db-bar__text db-slash__head" aria-label={`HP ${current} / ${maxHp}、FW ${block}`}>
        <span className="db-slash__tags">
          <span className="db-slash__hp-tag"><em>HP</em></span>
          <span className="db-health__shield db-slash__fw-tag" ref={shield} aria-hidden="true">
            {block > 0 ? (
              <span>
                <svg className="db-slash__fw-icon" viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
                  <rect x="5" y="0" width="2" height="1" />
                  <rect x="2" y="1" width="8" height="1" />
                  <rect x="1" y="2" width="10" height="5" />
                  <rect x="2" y="7" width="8" height="2" />
                  <rect x="3" y="9" width="6" height="1" />
                  <rect x="4" y="10" width="4" height="1" />
                  <rect x="5" y="11" width="2" height="1" />
                  <rect x="3" y="3" width="3" height="1" fill="#0369a1" />
                  <rect x="3" y="4" width="1" height="2" fill="#0369a1" />
                </svg>
                <em>FW</em>
                <strong>{block}</strong>
              </span>
            ) : null}
          </span>
        </span>
        <span className="db-bar__nums db-slash__nums">
          <strong className="db-bar__now db-slash__now" ref={numRef}>{current}</strong>
          <span className="db-bar__slash">/</span>
          <span className="db-bar__max">{maxHp}</span>
        </span>
      </span>

      <span className="db-slash__ribbon" ref={ribbonRef} aria-hidden="true">
        <span className="db-slash__track">
          <span className="db-health__drain" ref={drain} />
          <span className={`db-bar__fill db-slash__fill ${player ? 'db-bar__fill--player' : 'db-bar__fill--enemy'}`} data-empty={solidEnd <= 0 || undefined} style={{ width: `${solidEnd}%` }} />
          <span className="db-health__pending" style={{ left: `${solidEnd}%`, width: `${totalEnd - solidEnd}%` }} />
          <span className="db-health__pending db-health__trail" ref={trail} />
          <span className="db-slash__fw-bar" data-empty={fwEnd <= 0 || undefined} style={{ width: `${fwEnd}%` }} />
        </span>
      </span>
    </span>
  </span>;
}
