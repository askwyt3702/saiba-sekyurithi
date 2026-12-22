import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { ENEMY_MOTION_TIMING, type EnemyMotionFrame } from './enemyMotion';
import './EnemyAttackEffects.css';

interface Point {
  x: number;
  y: number;
}

function anchorPoint(el: Element, rx: number, ry: number): Point {
  const box = el.getBoundingClientRect();
  return { x: box.left + box.width * rx, y: box.top + box.height * ry };
}

export function EnemyAttackEffects({ frame, light = false }: { frame: EnemyMotionFrame; light?: boolean }) {
  const layer = useRef<SVGSVGElement>(null);
  const [coords, setCoords] = useState<{ width: number; height: number; from: Point; to: Point }>();

  useLayoutEffect(() => {
    const svg = layer.current;
    const field = svg?.parentElement;
    const enemyEl = field?.querySelector(`[data-battle-anchor="${CSS.escape(frame.enemyUid)}"]`);
    const playerEl = field?.querySelector('[data-battle-anchor="player"]');
    if (!svg || !enemyEl || !playerEl) return;

    const measure = () => {
      const box = svg.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const emitX = frame.kind === 'shield_bash' || frame.kind === 'slash' ? 0.34 : 0.24;
      const emitY = frame.kind === 'drill_slam' ? 0.82 : frame.kind === 'swoop' ? 0.26 : 0.48;
      const origin = anchorPoint(enemyEl, emitX, emitY);
      const landY = frame.kind === 'drill_slam' ? 0.84 : 0.52;
      const landing = anchorPoint(playerEl, 0.5, landY);
      setCoords({
        width: box.width,
        height: box.height,
        from: { x: origin.x - box.left, y: origin.y - box.top },
        to: { x: landing.x - box.left, y: landing.y - box.top },
      });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(svg);
    observer.observe(enemyEl);
    observer.observe(playerEl);
    return () => observer.disconnect();
  }, [frame.enemyUid, frame.id, frame.kind, frame.stage]);

  const { from, to } = coords ?? { from: { x: 0, y: 0 }, to: { x: 0, y: 0 } };
  const distance = Math.max(1, Math.hypot(to.x - from.x, to.y - from.y));
  const angle = Math.atan2(to.y - from.y, to.x - from.x) * (180 / Math.PI);

  const timing = ENEMY_MOTION_TIMING[frame.kind];
  const flightMs = frame.hits > 1 ? timing.multiFlight : Math.max(85, timing.impact - timing.release);
  const oddHit = frame.hit % 2 === 1;
  const laneOffset = ((frame.hit - 1) % 3 - 1) * 18;
  const sparkCount = light ? 4 : frame.heavy ? 13 : 8;
  const sparks = Array.from({ length: sparkCount }, (_, i) => {
    const rad = i * 2.399 + frame.hit * 0.41;
    const len = 18 + ((i * 19) % (frame.heavy ? 52 : 36));
    return (
      <path
        key={i}
        d={`M${Math.round(Math.cos(rad) * 10)} ${Math.round(Math.sin(rad) * 8)} l${Math.round(Math.cos(rad) * len)} ${Math.round(Math.sin(rad) * len * 0.7)}`}
        style={{ animationDelay: `${(i % 4) * 14}ms` }}
      />
    );
  });

  const impactScale = frame.variant === 'railgun' ? 1.38 : frame.heavy ? 1.18 : 0.96;

  const style = {
    '--enemy-fx-core': frame.palette.core,
    '--enemy-fx-edge': frame.palette.edge,
    '--enemy-fx-shade': frame.palette.shade,
    '--enemy-fx-glow': frame.palette.glow,
    '--enemy-fx-dist': `${Math.round(distance)}px`,
    '--enemy-fx-flight': `${flightMs}ms`,
    '--enemy-fx-tail': `${timing.tail}ms`,
    '--enemy-fx-lane': `${laneOffset}px`,
  } as CSSProperties;

  return (
    <svg
      ref={layer}
      className="db-enemy-fx"
      data-kind={frame.kind}
      data-variant={frame.variant}
      data-stage={frame.stage}
      data-heavy={frame.heavy || undefined}
      data-blocked={frame.blocked || undefined}
      shapeRendering="crispEdges"
      aria-hidden="true"
      viewBox={coords ? `0 0 ${coords.width} ${coords.height}` : undefined}
      style={style}
    >
      {coords && (
        <>
          {/* ==================== WINDUP ==================== */}
          {frame.stage === 'windup' && (
            <g transform={`translate(${from.x} ${from.y})`}>
              {frame.kind === 'shield_bash' && (
                <g className="db-enemy-fx__shield-brace">
                  <polygon className="db-enemy-fx__hexwall" points="-20,-42 4,-28 4,28 -20,42 -28,24 -28,-24" />
                  <rect className="db-enemy-fx__speedline" x="14" y="-22" width="32" height="5" />
                  <rect className="db-enemy-fx__speedline" x="20" y="14" width="36" height="5" />
                </g>
              )}

              {(frame.kind === 'slash' || frame.kind === 'bite') && (
                <g className="db-enemy-fx__glint">
                  <polygon points="0,-28 6,-6 28,0 6,6 0,28 -6,6 -28,0 -6,-6" />
                </g>
              )}

              {frame.kind === 'drill_slam' && (
                <g className="db-enemy-fx__drill-spin">
                  <polygon points="0,-32 22,0 0,32 -22,0" />
                  <rect x="-28" y="-4" width="56" height="8" />
                </g>
              )}

              {frame.kind === 'swoop' && (
                <g className="db-enemy-fx__wing-flare">
                  <polygon points="10,-36 44,-14 14,-8 36,12 -8,0" />
                </g>
              )}

              {frame.kind === 'lightning' && (
                <g className="db-enemy-fx__coil-arc">
                  <polyline points="-26,-26 -6,-10 -20,4 0,24" />
                  <polyline points="22,-22 4,-6 18,8 -2,26" />
                </g>
              )}

              {frame.kind === 'shards' && (
                <g className="db-enemy-fx__shard-fan">
                  <polygon points="-18,-36 -8,-24 -18,-12 -28,-24" />
                  <polygon points="-28,-12 -18,0 -28,12 -38,0" />
                  <polygon points="-18,12 -8,24 -18,36 -28,24" />
                </g>
              )}

              {frame.kind === 'needles' && (
                <g className="db-enemy-fx__bio-ring">
                  <circle r="30" />
                  <rect x="-24" y="-20" width="8" height="8" />
                  <rect x="14" y="-12" width="7" height="7" />
                  <rect x="-12" y="16" width="8" height="8" />
                </g>
              )}

              {frame.kind === 'gravity' && (
                <g className="db-enemy-fx__void-gather">
                  <circle className="db-enemy-fx__void-core" r="14" />
                  <circle className="db-enemy-fx__void-ring" r="34" />
                </g>
              )}

              {frame.kind === 'clockwork' && (
                <g className="db-enemy-fx__gear-windup">
                  <circle r="34" />
                  <path d="M0-42V-24 M0 24V42 M-42 0H-24 M24 0H42" />
                </g>
              )}

              {frame.kind === 'swarm' && (
                <g className="db-enemy-fx__swarm-deploy">
                  <polygon points="-26,-24 -14,-18 -26,-12" />
                  <polygon points="-34,-4 -20,2 -34,8" />
                  <polygon points="-24,14 -12,20 -24,26" />
                </g>
              )}

              {frame.kind === 'optic_beam' && (
                <g className="db-enemy-fx__reticle">
                  <rect x="-26" y="-26" width="52" height="52" />
                  {frame.variant === 'railgun' && <circle className="db-enemy-fx__charge-ring" r="42" />}
                  <path d="M-38 0H-14 M14 0H38 M0-38V-14 M0 14V38" />
                  <rect className="db-enemy-fx__charge-core" x="-6" y="-6" width="12" height="12" />
                </g>
              )}
            </g>
          )}

          {/* ==================== RELEASE ==================== */}
          {frame.stage === 'release' && (
            <>
              {/* 1. SHIELD BASH: Surging curved hex pressure wall & shockwave — NO BEAM */}
              {frame.kind === 'shield_bash' && (
                <g transform={`translate(${from.x} ${from.y}) rotate(${angle})`}>
                  <g className="db-enemy-fx__shield-wave">
                    <path className="db-enemy-fx__shock-crescent" d="M-14 -56 L18 -34 L28 0 L18 34 L-14 56 L4 26 L10 0 L4 -26 Z" />
                    <path className="db-enemy-fx__shock-inner" d="M-4 -40 L14 -18 L20 0 L14 18 L-4 40" />
                    <rect className="db-enemy-fx__speedline" x="-86" y="-26" width="48" height="4" />
                    <rect className="db-enemy-fx__speedline" x="-102" y="0" width="60" height="5" />
                    <rect className="db-enemy-fx__speedline" x="-82" y="22" width="44" height="4" />
                  </g>
                </g>
              )}

              {/* 2. SLASH: Blade/Claw/Scythe/Spear arc directly at player — NO BEAM */}
              {frame.kind === 'slash' && (
                <g transform={`translate(${to.x} ${to.y})`}>
                  {frame.variant === 'spear' ? (
                    <g className="db-enemy-fx__spear-thrust">
                      <polygon className="db-enemy-fx__slash-edge" points="92,-8 -68,-12 -96,0 -68,12 92,8" />
                      <rect className="db-enemy-fx__slash-core" x="-72" y="-4" width="144" height="8" />
                    </g>
                  ) : frame.variant === 'scythe' ? (
                    <g className="db-enemy-fx__scythe-arc">
                      <path
                        className="db-enemy-fx__slash-edge"
                        d="M-66 -58 L-28 -72 L34 -42 L68 18 L48 64 L18 22 L-16 -24 Z"
                      />
                      <path className="db-enemy-fx__slash-core" d="M-54 -48 L22 -30 L52 38 L24 4 Z" />
                    </g>
                  ) : (
                    <g className={oddHit ? 'db-enemy-fx__slash-sweep' : 'db-enemy-fx__slash-sweep-rev'}>
                      <path
                        className="db-enemy-fx__slash-edge"
                        d="M-64 -52 L4 -28 L66 48 L36 58 L-18 8 L-68 -24 Z"
                      />
                      <polygon className="db-enemy-fx__slash-core" points="-56,-42 54,42 36,48 -58,-28" />
                    </g>
                  )}
                </g>
              )}

              {/* 3. DRILL SLAM: Ground-level fissure & steel spikes — NO BEAM */}
              {frame.kind === 'drill_slam' && (
                <g transform={`translate(${from.x} ${from.y}) rotate(${angle})`}>
                  <g transform={`scale(${distance / 100} 1)`}>
                    <g className="db-enemy-fx__ground-fissure">
                      <path
                        className="db-enemy-fx__fissure-spikes"
                        d="M0 10 L14 -30 L26 10 L40 -42 L54 10 L68 -36 L82 10 L96 -48 L100 10 Z"
                      />
                      <rect className="db-enemy-fx__fissure-base" x="0" y="6" width="100" height="8" />
                    </g>
                  </g>
                </g>
              )}

              {/* 4. BITE: Upper & lower pixelated fang jaws snapping at player — NO BEAM */}
              {frame.kind === 'bite' && (
                <g transform={`translate(${to.x} ${to.y})`}>
                  <g className="db-enemy-fx__jaw-top">
                    <polygon className="db-enemy-fx__fang-outer" points="-58,-48 -40,-48 -28,-8 -14,-44 0,-12 14,-44 28,-8 40,-48 58,-48 44,-62 -44,-62" />
                    <polygon className="db-enemy-fx__fang-inner" points="-34,-44 -26,-16 -18,-44" />
                    <polygon className="db-enemy-fx__fang-inner" points="18,-44 26,-16 34,-44" />
                  </g>
                  <g className="db-enemy-fx__jaw-bottom">
                    <polygon className="db-enemy-fx__fang-outer" points="-56,48 -38,48 -26,10 -12,44 0,14 12,44 26,10 38,48 56,48 42,62 -42,62" />
                    <polygon className="db-enemy-fx__fang-inner" points="-32,44 -24,18 -16,44" />
                    <polygon className="db-enemy-fx__fang-inner" points="16,44 24,18 32,44" />
                  </g>
                </g>
              )}

              {/* 5. SWOOP: Fiery feathers / blitz darts diving diagonally into player — NO BEAM */}
              {frame.kind === 'swoop' && (
                <g transform={`translate(${to.x} ${to.y})`}>
                  <g className="db-enemy-fx__dive-plume">
                    <polygon className="db-enemy-fx__feather-edge" points="110,-96 128,-78 -34,36 -54,18" />
                    <polygon className="db-enemy-fx__feather-core" points="96,-82 106,-72 -24,22 -36,10" />
                    <polygon className="db-enemy-fx__feather-edge" points="132,-56 144,-40 -14,54 -30,40" />
                    <polygon className="db-enemy-fx__feather-edge" points="72,-112 88,-96 -52,8 -68,-6" />
                  </g>
                </g>
              )}

              {/* 6. LIGHTNING: Forked zigzag bolts */}
              {frame.kind === 'lightning' && (
                <g transform={`translate(${from.x} ${from.y}) rotate(${angle})`}>
                  <g transform={`scale(${distance / 100} 1)`}>
                    <g className="db-enemy-fx__bolt-arc">
                      <polyline className="db-enemy-fx__lightning-glow" points="0,0 16,-22 30,14 48,-24 66,16 84,-18 100,0" />
                      <polyline className="db-enemy-fx__lightning-core" points="0,0 16,-22 30,14 48,-24 66,16 84,-18 100,0" />
                      {!light && (
                        <polyline className="db-enemy-fx__lightning-branch" points="30,14 46,32 68,26 100,6" />
                      )}
                    </g>
                  </g>
                </g>
              )}

              {/* 7. SHARDS: Flying diamond crystal daggers in fanned lanes */}
              {frame.kind === 'shards' && (
                <g transform={`translate(${from.x} ${from.y}) rotate(${angle})`}>
                  {[-22, 0, 22].slice(0, light ? 2 : 3).map((lane, idx) => (
                    <g
                      key={lane}
                      className="db-enemy-fx__proj-lane"
                      style={{ '--proj-lane': `${lane + laneOffset * 0.5}px` } as CSSProperties}
                    >
                      <g
                        className="db-enemy-fx__projectile"
                        style={{ animationDelay: `${idx * 18}ms` } as CSSProperties}
                      >
                        <polygon className="db-enemy-fx__shard-tail" points="-70,-3 0,-7 0,7 -70,3" />
                        <polygon className="db-enemy-fx__shard-body" points="-14,0 2,-12 24,0 2,12" />
                        <polygon className="db-enemy-fx__shard-core" points="-4,0 4,-6 16,0 4,6" />
                      </g>
                    </g>
                  ))}
                </g>
              )}

              {/* 8. NEEDLES: Toxic glowing syringe needles & acid droplets */}
              {frame.kind === 'needles' && (
                <g transform={`translate(${from.x} ${from.y}) rotate(${angle})`}>
                  {[-18, 0, 18].slice(0, light ? 2 : 3).map((lane, idx) => (
                    <g
                      key={lane}
                      className="db-enemy-fx__proj-lane"
                      style={{ '--proj-lane': `${lane + laneOffset * 0.4}px` } as CSSProperties}
                    >
                      <g
                        className="db-enemy-fx__projectile"
                        style={{ animationDelay: `${idx * 18}ms` } as CSSProperties}
                      >
                        <rect className="db-enemy-fx__needle-tail" x="-52" y="-3" width="44" height="6" />
                        <polygon className="db-enemy-fx__needle-body" points="-10,-6 10,-6 28,0 10,6 -10,6" />
                        <rect className="db-enemy-fx__needle-core" x="-4" y="-2" width="16" height="4" />
                      </g>
                    </g>
                  ))}
                </g>
              )}

              {/* 9. GRAVITY: Imploding black-hole singularity at player — NO BEAM */}
              {frame.kind === 'gravity' && (
                <g transform={`translate(${to.x} ${to.y})`}>
                  <g className="db-enemy-fx__gravity-well">
                    <circle className="db-enemy-fx__gravity-halo" r="52" />
                    <circle className="db-enemy-fx__gravity-ring" r="40" />
                    <path className="db-enemy-fx__gravity-tendril" d="M-56 -24 L-18 -8 M56 24 L18 8 M-24 56 L-8 18 M24 -56 L8 -18" />
                    <circle className="db-enemy-fx__gravity-void" r="20" />
                  </g>
                </g>
              )}

              {/* 10. CLOCKWORK: Giant golden clock dial & scissor-snapping hands at player — NO BEAM */}
              {frame.kind === 'clockwork' && (
                <g transform={`translate(${to.x} ${to.y})`}>
                  <g className="db-enemy-fx__clock-dial">
                    <circle className="db-enemy-fx__clock-rim" r="48" />
                    <circle className="db-enemy-fx__clock-inner" r="34" />
                    <path className="db-enemy-fx__clock-ticks" d="M0-54V-40 M0 40V54 M-54 0H-40 M40 0H54" />
                    <polygon className="db-enemy-fx__clock-hand-a" points="-4,4 -4,-44 4,-44 4,4" />
                    <polygon className="db-enemy-fx__clock-hand-b" points="-4,-4 38,-4 38,4 -4,4" />
                  </g>
                </g>
              )}

              {/* 11. SWARM: Shells / Mini-Drones / Funnel darts flying across staggered lanes */}
              {frame.kind === 'swarm' && (
                <g transform={`translate(${from.x} ${from.y}) rotate(${angle})`}>
                  <g
                    className="db-enemy-fx__proj-lane"
                    style={{ '--proj-lane': `${laneOffset}px` } as CSSProperties}
                  >
                    <g className="db-enemy-fx__projectile">
                      {frame.variant === 'drones' ? (
                        <>
                          <polygon className="db-enemy-fx__drone-tail" points="-64,-5 0,-8 0,8 -64,5" />
                          <polygon className="db-enemy-fx__drone-wing" points="-16,-14 14,0 -16,14 -6,0" />
                          <rect className="db-enemy-fx__drone-core" x="-4" y="-3" width="12" height="6" />
                        </>
                      ) : frame.variant === 'shells' ? (
                        <>
                          <polygon className="db-enemy-fx__shell-tail" points="-78,-4 0,-8 0,8 -78,4" />
                          <polygon className="db-enemy-fx__shell-body" points="-12,-7 12,-7 24,0 12,7 -12,7" />
                          <rect className="db-enemy-fx__shell-core" x="-4" y="-3" width="16" height="6" />
                        </>
                      ) : (
                        <>
                          <polygon className="db-enemy-fx__shard-tail" points="-68,-3 0,-6 0,6 -68,3" />
                          <polygon className="db-enemy-fx__drone-wing" points="-12,-9 18,0 -12,9" />
                          <rect className="db-enemy-fx__drone-core" x="-4" y="-2" width="14" height="4" />
                        </>
                      )}
                    </g>
                  </g>
                </g>
              )}

              {/* 12. OPTIC BEAM: True scanner/railgun/gate laser with sprite-matched palette */}
              {frame.kind === 'optic_beam' && (
                <g transform={`translate(${from.x} ${from.y}) rotate(${angle})`}>
                  <g transform={`scale(${distance / 100} 1)`}>
                    <g className="db-enemy-fx__beam">
                      {frame.variant === 'twin' ? (
                        <>
                          <rect className="db-enemy-fx__beam-outer" x="0" y="-14" width="100" height="8" />
                          <rect className="db-enemy-fx__beam-core" x="0" y="-12" width="100" height="4" />
                          <rect className="db-enemy-fx__beam-outer" x="0" y="6" width="100" height="8" />
                          <rect className="db-enemy-fx__beam-core" x="0" y="8" width="100" height="4" />
                        </>
                      ) : frame.variant === 'railgun' ? (
                        <>
                          <rect className="db-enemy-fx__cannon-aura" x="0" y="-22" width="100" height="44" />
                          <rect className="db-enemy-fx__beam-outer" x="0" y="-12" width="100" height="24" />
                          <rect className="db-enemy-fx__beam-core" x="0" y="-5" width="100" height="10" />
                          {!light && (
                            <path className="db-enemy-fx__helix" d="M0 0 L14 -20 L28 0 L42 20 L56 0 L70 -20 L84 0 L100 0" />
                          )}
                        </>
                      ) : frame.variant === 'gate' ? (
                        <>
                          <rect className="db-enemy-fx__beam-outer" x="0" y="-11" width="100" height="22" />
                          <rect className="db-enemy-fx__beam-core" x="0" y="-4" width="100" height="8" />
                          <path className="db-enemy-fx__beam-ticks" d="M10 -18V18 M35 -18V18 M60 -18V18 M85 -18V18" />
                        </>
                      ) : (
                        <>
                          <rect className="db-enemy-fx__beam-outer" x="0" y="-8" width="100" height="16" />
                          <rect className="db-enemy-fx__beam-core" x="0" y="-3" width="100" height="6" />
                          <path className="db-enemy-fx__beam-ticks" d="M16 -13H28 M50 13H64 M78 -13H90" />
                        </>
                      )}
                    </g>
                  </g>
                </g>
              )}
            </>
          )}

          {/* ==================== IMPACT ==================== */}
          {frame.stage === 'impact' && (
            <g transform={`translate(${to.x} ${to.y}) scale(${impactScale})`}>
              <g className="db-enemy-fx__impact">
                {frame.blocked ? (
                  <>
                    <polygon
                      className="db-enemy-fx__shield-hex"
                      points="0,-46 40,-23 40,23 0,46 -40,23 -40,-23"
                    />
                    <polygon
                      className="db-enemy-fx__shield-inner"
                      points="0,-32 28,-16 28,16 0,32 -28,16 -28,-16"
                    />
                  </>
                ) : (
                  <>
                    <polygon
                      className="db-enemy-fx__star"
                      points="0,-46 12,-14 46,-22 18,0 48,22 14,15 5,48 -10,16 -44,26 -18,2 -46,-20 -12,-14"
                    />
                    <rect className="db-enemy-fx__ring" x="-40" y="-40" width="80" height="80" />
                    {frame.kind === 'shield_bash' && (
                      <polygon
                        className="db-enemy-fx__impact-hex"
                        points="0,-52 44,-26 44,26 0,52 -44,26 -44,-26"
                      />
                    )}
                    {frame.kind === 'slash' && (
                      <g className="db-enemy-fx__slash-hit">
                        <polygon points="-50,-38 -38,-48 50,38 38,48" />
                      </g>
                    )}
                    {frame.kind === 'bite' && (
                      <g className="db-enemy-fx__slash-hit">
                        <polygon points="-44,-40 -32,-48 44,40 32,48" />
                        <polygon points="32,-48 44,-40 -32,48 -44,40" />
                      </g>
                    )}
                    {(frame.kind === 'lightning' || frame.kind === 'gravity') && (
                      <rect className="db-enemy-fx__ring-outer" x="-54" y="-54" width="108" height="108" />
                    )}
                  </>
                )}
                <g className="db-enemy-fx__sparks">{sparks}</g>
              </g>
            </g>
          )}
        </>
      )}
    </svg>
  );
}
