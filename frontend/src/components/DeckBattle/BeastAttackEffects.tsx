import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { playSound, type SoundEffectType } from '../../game/sound/soundEffects';
import { BEAST_MOTION_TIMING, type BeastMotionFrame, type BeastMotionKind } from './beastMotion';
import './BeastAttackEffects.css';

interface Point { x: number; y: number }

function spritePoint(image: HTMLImageElement | null, fallback: Element, x: number, y: number): Point {
  const box = (image ?? fallback).getBoundingClientRect();
  const scale = image?.naturalWidth && image.naturalHeight
    ? Math.min(box.width / image.naturalWidth, box.height / image.naturalHeight) : 0;
  const width = scale && image ? image.naturalWidth * scale : box.width;
  const height = scale && image ? image.naturalHeight * scale : box.height;
  return { x: box.left + (box.width - width) / 2 + width * x, y: box.top + (box.height - height) / 2 + height * y };
}

export function BeastAttackEffects({ frame, light = false, high = false, shake = true, debug = false, speed = 1, audible = true }: {
  frame: BeastMotionFrame; light?: boolean; high?: boolean; shake?: boolean; debug?: boolean; speed?: number; audible?: boolean;
}) {
  const layer = useRef<SVGSVGElement>(null);
  const [points, setPoints] = useState<{ width: number; height: number; from: Point; to: Point }>();
  useEffect(() => {
    if (!audible) return;
    if (frame.stage !== 'windup' && frame.stage !== 'release') return;
    if (frame.stage === 'windup' && frame.hit !== 1) return;
    const timer = window.setTimeout(() => {
      if (frame.stage === 'windup') {
        playSound(frame.kind === 'judgment' ? 'beastCharge' : 'beastWindup');
        return;
      }
      playSound(
        frame.kind === 'roar'
          ? 'beastRoar'
          : frame.kind === 'fracture' || frame.kind === 'eruption'
            ? 'beastGround'
            : 'beastRelease',
      );
    }, 16);
    return () => window.clearTimeout(timer);
  }, [audible, frame.hit, frame.id, frame.kind, frame.stage]);
  useLayoutEffect(() => {
    const svg = layer.current;
    const field = svg?.parentElement;
    const beast = field?.querySelector('.db-enemy__stage');
    const target = field?.querySelector('[data-battle-anchor="player"]');
    if (!svg || !beast || !target) return;
    const image = beast.querySelector<HTMLImageElement>('.db-forbidden-avatar');
    const measure = () => {
      const box = svg.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const hand = frame.stage === 'windup' ? .29 : frame.crimson ? .13 : .095;
      const x = frame.kind === 'roar' ? .33 : frame.kind === 'fracture' || frame.kind === 'eruption' ? .50 : hand;
      const y = frame.kind === 'roar' ? .26 : frame.kind === 'fracture' || frame.kind === 'eruption' ? .87 : frame.stage === 'windup' ? .40 : frame.crimson ? .37 : .24;
      const origin = spritePoint(image, beast, x, y);
      const landing = spritePoint(null, target, .5, frame.kind === 'fracture' || frame.kind === 'eruption' ? .82 : .52);
      setPoints({ width: box.width, height: box.height,
        from: { x: origin.x - box.left, y: origin.y - box.top },
        to: { x: landing.x - box.left, y: landing.y - box.top } });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(svg);
    observer.observe(beast);
    observer.observe(target);
    image?.addEventListener('load', measure);
    return () => { observer.disconnect(); image?.removeEventListener('load', measure); };
  }, [frame.crimson, frame.kind, frame.stage, frame.id]);

  const { from, to } = points ?? { from: { x: 0, y: 0 }, to: { x: 0, y: 0 } };
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const angle = Math.atan2(to.y - from.y, to.x - from.x) * 180 / Math.PI;
  const { kind, stage, crimson, blocked } = frame;
  const timing = BEAST_MOTION_TIMING[kind];
  const flight = (frame.hit > 1 ? 98 : Math.max(85, timing.impact - timing.release)) / speed;
  const colors = crimson
    ? { core: '#fff0df', edge: '#ff3458', shade: '#8e103f' }
    : { core: '#fff4d8', edge: '#d5a767', shade: '#64452e' };
  const size = (crimson ? 1.35 : 1) * (frame.last ? 1.16 : .9);
  const style = { '--beast-flight': `${flight}ms`, '--beast-distance': `${length}px`,
    '--beast-tail': `${timing.tail / speed}ms`, '--beast-core': colors.core, '--beast-edge': colors.edge,
    '--beast-shade': colors.shade } as CSSProperties;
  const projectile = kind === 'boulder' || kind === 'meteor';
  const ground = kind === 'fracture' || kind === 'eruption';
  const beam = kind === 'judgment';
  const sparks = Array.from({ length: light ? 5 : high ? 22 : beam ? 18 : 11 }, (_, i) => {
    const rad = (i * 2.399 + frame.hit * .23);
    const distance = 23 + (i * 17 % 65);
    return <path key={i} d={`M${Math.cos(rad) * 13} ${Math.sin(rad) * 10} l${Math.cos(rad) * distance} ${Math.sin(rad) * distance * .64}`}
      style={{ animationDelay: `${i % 4 * 13}ms` }} />;
  });

  return <svg ref={layer} className="db-beast-fx" data-kind={kind} data-stage={stage} data-crimson={crimson}
    data-blocked={blocked || undefined} data-shake={shake || undefined} shapeRendering="crispEdges" aria-hidden="true"
    viewBox={points ? `0 0 ${points.width} ${points.height}` : undefined} style={style}>
    {points && <>
      {stage === 'windup' && <g transform={`translate(${from.x} ${from.y})`}>
        <g className="db-beast-fx__charge">
          <path d="M-45 10L-25-10 -18-2 -7-22 1-12 12-29 19-9 39-14 24 7 43 12 15 20 8 33 -3 17 -15 24 -21 12Z" />
          <ellipse rx="39" ry="22" transform="rotate(-18)" /><ellipse rx="35" ry="12" transform="rotate(21)" />
        </g>
      </g>}
      {stage === 'release' && <g transform={`translate(${from.x} ${from.y}) rotate(${angle})`}>
        {projectile ? Array.from({ length: kind === 'meteor' && !light ? 3 : 1 }, (_, index) =>
          <g className="db-beast-fx__projectile" key={index} style={{ '--offset': `${(index - 1) * 25}px`, animationDelay: `${index * 24 / speed}ms` } as CSSProperties}>
            <path className="db-beast-fx__tail" d="M-130 0L-25-14 4-9 12 4 -20 13Z" />
            <path className="db-beast-fx__body" d="M-24-8L-8-19 11-15 23-5 17 11 1 21 -20 11Z" />
            <path className="db-beast-fx__facet" d="M-24-8L-8-19 11-15 2-3 -17 4Z" />
          </g>) : <g transform={`scale(${length / 100} 1)`}>
          <g className="db-beast-fx__path">
            <path className="db-beast-fx__outer" d={beam ? 'M0 0L11-18 23-28 35-19 51-34 70-23 85-36 100-22 100 22 77 32 62 23 49 32 27 18 12 20Z' : ground ? 'M0 0L12-3 21 7 33-8 52 5 67-7 85 9 100-3 100 10 83 17 66 3 51 15 34 2 20 16Z' : 'M0 0Q26-24 56-15T100-7L100 8Q72 24 45 14T0 0Z'} />
            <path className="db-beast-fx__inner" d={ground ? 'M0 0L12-3 21 7 33-8 52 5 67-7 85 9 100-3' : 'M0 0Q32-7 54-2T100 0'} />
            {!light && (crimson || kind === 'roar') && <path className="db-beast-fx__helix" d="M0 1 Q13-39 25 0 T50 0 T75 0 T100 0 M0 1 Q13 39 25 0 T50 0 T75 0 T100 0" />}
            {ground && crimson && [24, 48, 72, 96].map((x) => <path key={x} className="db-beast-fx__column" d={`M${x - 2} 8l1 -38 2 -28 1 30 2 40Z`} />)}
          </g>
        </g>}
      </g>}
      {(stage === 'impact' || stage === 'tail') && <g transform={`translate(${to.x} ${to.y}) scale(${beam ? size * 1.9 : size})`}>
        <g className="db-beast-fx__impact">
          <path className="db-beast-fx__cloud" d="M-70 12L-45-12 -32-10 -23-39 -7-23 5-55 16-27 37-36 44-11 69-8 55 9 82 26 38 33 20 23 -8 40 -25 29 -61 34Z" />
          <path className="db-beast-fx__star" d="M-52 8L-22-6 -35-30 -10-19 2-46 8-13 42-27 22-3 55 10 18 13 23 31 3 22 -14 34 -15 16Z" />
          <ellipse className="db-beast-fx__ring" rx="57" ry="26" transform="rotate(-12)" />
          <ellipse className="db-beast-fx__ring" rx="42" ry="15" transform="rotate(16)" />
          <g className="db-beast-fx__sparks">{sparks}</g>
        </g>
      </g>}
      {debug && <g className="db-beast-fx__debug">
        <circle cx={from.x} cy={from.y} r="6" /><circle cx={to.x} cy={to.y} r="6" />
        <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} />
      </g>}
    </>}
  </svg>;
}

const PREVIEW_KINDS: BeastMotionKind[] = ['strike', 'boulder', 'combo', 'fracture', 'roar', 'meteor', 'rift', 'eruption', 'judgment'];
const PREVIEW_LABELS = ['通常攻撃', '投擲', '連撃', '地面攻撃', '咆哮・特殊能力', '紅蓮流星群', '紅蓮裂空', '獄炎崩壊', '最終審判'];

export function BeastMotionPreview({ sprites, onClose }: {
  sprites: { idle: string; attack: string; guard: string; hurt: string }[];
  onClose: () => void;
}) {
  const [choice, setChoice] = useState<BeastMotionKind | 'idle' | 'guard' | 'hurt' | 'transform'>('boulder');
  const [crimson, setCrimson] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [quality, setQuality] = useState('standard');
  const [shake, setShake] = useState(true);
  const [debug, setDebug] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const clock = useRef(0);
  const [take, setTake] = useState(0);
  const playedTakeRef = useRef({ impact: 0, special: 0 });
  const kind = PREVIEW_KINDS.find((value) => value === choice);
  const timing = kind ? BEAST_MOTION_TIMING[kind] : undefined;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const duration = timing ? timing.impact + timing.tail : 700;
  useEffect(() => {
    if (!playing) return;
    let request: number;
    let previous: number | undefined;
    const tick = (now: number) => {
      if (previous !== undefined) {
        const delta = (now - previous) * speed;
        clock.current = Math.min(duration, clock.current + delta);
        setElapsed(clock.current);
        if (clock.current >= duration) {
          setPlaying(false);
          if (choice === 'transform') setCrimson(true);
          return;
        }
      }
      previous = now;
      request = window.requestAnimationFrame(tick);
    };
    request = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(request);
  }, [choice, duration, playing, speed, take]);
  const start = () => {
    clock.current = 0;
    setElapsed(0);
    setTake((value) => value + 1);
    setPlaying(true);
  };
  const active = elapsed < duration;
  const stage = !timing ? undefined : elapsed < timing.release && !reduced ? 'windup'
    : elapsed < timing.impact && !reduced ? 'release' : 'impact';
  useEffect(() => {
    if (!playing || take === 0 || !kind || stage !== 'impact' || playedTakeRef.current.impact === take) return;
    const timer = window.setTimeout(() => {
      playedTakeRef.current.impact = take;
      playSound(kind === 'roar' ? 'debuff' : 'bossBeam');
    }, 16);
    return () => window.clearTimeout(timer);
  }, [kind, playing, stage, take]);
  useEffect(() => {
    if (!playing || take === 0 || kind || playedTakeRef.current.special === take) return;
    if (choice !== 'transform' && choice !== 'guard' && choice !== 'hurt') return;
    const sound: SoundEffectType =
      choice === 'transform' ? 'beastTransform' : choice === 'guard' ? 'recover' : 'enemyHit';
    const timer = window.setTimeout(() => {
      playedTakeRef.current.special = take;
      playSound(sound);
    }, 16);
    return () => window.clearTimeout(timer);
  }, [choice, kind, playing, take]);
  const pose = !active ? 'idle' : !kind ? (choice === 'guard' || choice === 'hurt' ? choice : 'idle')
    : stage === 'windup' || elapsed === 0 ? 'idle' : 'attack';
  const displayCrimson = choice === 'transform' && active ? elapsed >= 300 : crimson;
  const art = sprites[Number(displayCrimson)];
  return <main className="db-beast-preview" style={{ '--preview-animation': playing ? 'running' : 'paused' } as CSSProperties}>
    <header className="db-beast-preview__controls">
      <button type="button" className="db-btn" onClick={() => { playSound('uiCancel'); onClose(); }}>ACT 04設定へ</button>
      <label>形態 <select value={Number(crimson)} onChange={(event) => { playSound('uiTab'); setCrimson(event.target.value === '1'); start(); }}>
        <option value="0">第一形態</option><option value="1">第二形態</option>
      </select></label>
      <label>モーション <select value={choice} onChange={(event) => { playSound('uiTab'); setChoice(event.target.value as typeof choice); start(); }}>
        {PREVIEW_KINDS.map((value, i) => <option key={value} value={value}>{PREVIEW_LABELS[i]}</option>)}
        <option value="transform">形態移行</option><option value="idle">待機</option><option value="guard">防御</option><option value="hurt">被ダメージ</option>
      </select></label>
      <button type="button" className="db-btn" onClick={() => { playSound('click'); start(); }}>最初から再生</button>
      <button type="button" className="db-btn" onClick={() => { playSound('click'); if (elapsed >= duration) start(); else setPlaying(!playing); }}>{playing ? '一時停止' : '再生'}</button>
      <button type="button" className="db-btn" onClick={() => { playSound('uiCancel'); setPlaying(false); setElapsed(duration); }}>停止</button>
      <label>速度 <select value={speed} onChange={(event) => { playSound('uiTab'); setSpeed(Number(event.target.value)); }}>
        <option value=".5">0.5×</option><option value="1">1×</option><option value="2">2×</option>
      </select></label>
      <label>品質 <select value={quality} onChange={(event) => { playSound('uiTab'); setQuality(event.target.value); }}>
        <option value="high">高品質</option><option value="standard">標準</option><option value="light">軽量</option>
      </select></label>
      <label><input type="checkbox" checked={shake} onChange={(event) => { playSound('uiTab'); setShake(event.target.checked); }} /> 振動</label>
      <label><input type="checkbox" checked={debug} onChange={(event) => { playSound('uiTab'); setDebug(event.target.checked); }} /> 座標</label>
    </header>
    <div className="db-beast-preview__arena">
      <div className="db-beast-preview__target" data-battle-anchor="player"><span /></div>
      <div className="db-enemy__stage db-beast-preview__sprite" data-preview-pose={pose}>
        <img className="db-forbidden-avatar" src={art[pose]} alt="" draggable={false} />
      </div>
      {kind && stage && active && (take > 0 || debug) && <BeastAttackEffects
        key={`${take}-${stage}`} frame={{ id: take, kind, stage, crimson, hit: 1, last: true }}
        light={quality === 'light' || reduced} high={quality === 'high'} shake={shake} debug={debug} speed={speed} audible={playing && take > 0} />}
    </div>
  </main>;
}
