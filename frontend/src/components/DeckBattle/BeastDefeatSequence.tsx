import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { playSound, type SoundEffectType } from '../../game/sound/soundEffects';
import { BEAST_DISSOLVE_SECONDS, prepareBeastDissolve } from './beastDissolve';
import './BeastDefeatSequence.css';

interface BeastDefeatSequenceProps {
  sprite: string;
  onDone: () => void;
  preview?: boolean;
}

// 効果音を接続する場合も、このタイムラインを基準にする。
const dissolve = 3.08;
const CUES = {
  fatal: 0, chain: .6, charge: 2, blast: 2.68, dissolve,
  complete: dissolve + BEAST_DISSOLVE_SECONDS, end: dissolve + BEAST_DISSOLVE_SECONDS + 1.5,
};

const BURSTS = [
  [50, 16, 1.04], [27, 33, .88], [72, 26, 1.14], [41, 43, 1.2],
  [68, 49, .91], [22, 62, .8], [82, 39, 1.0], [45, 58, 1.1],
  [62, 16, .83], [32, 74, .93], [71, 69, 1.08], [56, 34, .98],
  [17, 48, .72], [85, 58, 1.1], [43, 83, .86], [58, 53, 1.26],
];
const MESSAGES = ['ABSOLUTE ROOT DESTROYED', 'SYSTEM THREAT: ELIMINATED', 'TRUE OPERATION COMPLETE', '禁忌領域 完全攻略'];

function cue(value: number) {
  return `calc(var(--beast-beat) * ${value})`;
}

function BurstChain({ rear }: { rear: boolean }) {
  return BURSTS.map(([x, y, size], i) => {
    if ((i % 3 === 0) !== rear) return null;
    const style = {
      left: `${x}%`, top: `${y}%`, '--burst-size': size,
      '--burst-angle': `${(i * 67) % 360}deg`, '--beat-delay': cue(CUES.chain + i * .073 + (i % 4) * .006),
    } as CSSProperties;
    return <span className="beast-victory__burst" style={style} key={i}>
      <i /><b /><em />
    </span>;
  });
}

function DefeatPortrait({ sprite, speed, light }: { sprite: string; speed: number; light: boolean }) {
  const image = useRef<HTMLImageElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const art = image.current;
    const surface = canvas.current;
    if (!art || !surface) return;
    let animation = 0;
    let renderer: ReturnType<typeof prepareBeastDissolve>;
    const prepare = () => {
      if (renderer) return;
      try { renderer = prepareBeastDissolve(art, surface, light); } catch { /* Leave the original portrait visible if Canvas is unavailable. */ }
    };
    if (art.complete) prepare();
    art.addEventListener('load', prepare);
    const observer = new ResizeObserver(() => renderer?.resize());
    observer.observe(surface);
    const startsAt = performance.now() + CUES.dissolve * 1000 / speed;
    const timer = window.setTimeout(() => {
      if (!renderer) {
        art.classList.add('beast-victory__beast--fallback');
        return;
      }
      surface.dataset.active = 'true';
      art.style.visibility = 'hidden';
      renderer.resize();
      const tick = (now: number) => {
        const elapsed = Math.max(0, (now - startsAt) * speed / 1000);
        renderer?.draw(elapsed);
        if (elapsed < BEAST_DISSOLVE_SECONDS) animation = requestAnimationFrame(tick);
        else delete surface.dataset.active;
      };
      animation = requestAnimationFrame(tick);
    }, CUES.dissolve * 1000 / speed);
    return () => {
      window.clearTimeout(timer);
      window.cancelAnimationFrame(animation);
      art.removeEventListener('load', prepare);
      observer.disconnect();
      delete surface.dataset.active;
      art.classList.remove('beast-victory__beast--fallback');
      art.style.removeProperty('visibility');
    };
  }, [light, sprite, speed]);

  return <>
    <canvas className="beast-victory__dissolve" ref={canvas} />
    <div className="beast-victory__portrait">
      <BurstChain rear />
      <img ref={image} className="beast-victory__beast" src={sprite} alt="" draggable={false} />
      <BurstChain rear={false} />
      <span className="beast-victory__charge" />
      <span className="beast-victory__blast"><i /><b /><em /></span>
    </div>
  </>;
}

export function BeastDefeatSequence({ sprite, onDone, preview = false }: BeastDefeatSequenceProps) {
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [speed, setSpeed] = useState(1);
  const [light, setLight] = useState(() => (navigator.hardwareConcurrency || 8) <= 4);
  const [take, setTake] = useState(0);
  const [finished, setFinished] = useState(false);
  const finish = useCallback(() => {
    if (preview) setFinished(true);
    else onDone();
  }, [onDone, preview]);

  useEffect(() => {
    if (finished) return;
    const timer = window.setTimeout(finish, (reduced ? 2.4 : CUES.end) * 1000 / speed);
    return () => window.clearTimeout(timer);
  }, [finish, finished, reduced, speed, take]);

  useEffect(() => {
    if (finished) return;
    const timers: number[] = [];
    const at = (sec: number, effect: SoundEffectType) => {
      timers.push(window.setTimeout(() => playSound(effect), Math.max(16, (sec * 1000) / speed)));
    };
    if (reduced) {
      at(preview ? 0 : 0.12, 'beastDefeatFatal');
      at(0.2, 'trueClear');
    } else {
      at(preview ? CUES.fatal : CUES.fatal + 0.12, 'beastDefeatFatal');
      for (const offset of [0, 0.2, 0.4, 0.62, 0.86, 1.12]) {
        at(CUES.chain + offset, 'beastDefeatChain');
      }
      at(CUES.charge, 'beastCharge');
      at(CUES.blast, 'beastDefeatBlast');
      at(CUES.dissolve, 'beastDefeatDissolve');
      at(CUES.complete, 'trueClear');
    }
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [finished, preview, reduced, speed, take]);

  const restart = () => {
    setFinished(false);
    setTake((value) => value + 1);
  };

  const timeline = {
    '--beast-beat': `${1 / speed}s`,
    '--fatal-start': cue(CUES.fatal),
    '--chain-start': cue(CUES.chain),
    '--charge-start': cue(CUES.charge),
    '--blast-start': cue(CUES.blast),

  } as CSSProperties;

  return (
    <main className="beast-victory" role="dialog" aria-modal="true" aria-label={preview ? 'BEAST撃破演出の試演' : 'BEAST撃破'}>
      <div key={take} className={`beast-victory__timeline${finished ? ' beast-victory__timeline--finished' : ''}`} style={timeline}>
        {!finished && !reduced && <div className="beast-victory__scene" aria-hidden="true">
          <div className="beast-victory__floor" />
          <DefeatPortrait sprite={sprite} speed={speed} light={light} />
        </div>}
        <div className="beast-victory__message" aria-label="禁忌領域 完全攻略">
          {MESSAGES.map((message, i) => (
            <p key={message} style={{ animationDelay: cue((reduced ? .2 : CUES.complete) + i * .28) }}>{message}</p>
          ))}
        </div>
      </div>
      <div className="beast-victory__controls">
        {preview && <>
          <label>再生速度{' '}
            <select value={speed} onChange={(event) => { playSound('uiTab'); setSpeed(Number(event.target.value)); restart(); }}>
              <option value={.5}>0.5×</option>
              <option value={1}>1×</option>
              <option value={2}>2×</option>
            </select>
          </label>
          <label><input type="checkbox" checked={light} onChange={(event) => { setLight(event.target.checked); restart(); }} /> 粒子を軽量化</label>
          <button type="button" className="db-btn" onClick={() => { playSound('click'); restart(); }}>最初から再生</button>
        </>}
        <button type="button" autoFocus className="db-btn" onClick={() => { playSound('uiCancel'); finish(); }} disabled={finished}>
          撃破演出をスキップ
        </button>
        {preview && <button type="button" className="db-btn" onClick={() => { playSound('uiCancel'); onDone(); }}>ACT 04設定へ</button>}
      </div>
    </main>
  );
}
