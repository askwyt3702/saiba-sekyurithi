import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { playSound, type SoundEffectType } from '../../game/sound/soundEffects';
import './BeastDefeatSequence.css';

interface BeastDefeatSequenceProps {
  sprite: string;
  onDone: () => void;
  preview?: boolean;
}

// 効果音を接続する場合も、このタイムラインを基準にする。
const CUES = {
  fatal: 0, chain: .6, charge: 2, blast: 2.68, dissolve: 3.08, complete: 4.5, end: 6,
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

export function BeastDefeatSequence({ sprite, onDone, preview = false }: BeastDefeatSequenceProps) {
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [speed, setSpeed] = useState(1);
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
    '--dissolve-start': cue(CUES.dissolve),
    '--complete-start': cue(CUES.complete),
  } as CSSProperties;

  return (
    <main className="beast-victory" role="dialog" aria-modal="true" aria-label={preview ? 'BEAST撃破演出の試演' : 'BEAST撃破'}>
      <div key={take} className={`beast-victory__timeline${finished ? ' beast-victory__timeline--finished' : ''}`} style={timeline}>
        {!finished && !reduced && <div className="beast-victory__scene" aria-hidden="true">
          <div className="beast-victory__floor" />
          <div className="beast-victory__portrait">
            <BurstChain rear />
            <img className="beast-victory__beast" src={sprite} alt="" draggable={false} />
            <BurstChain rear={false} />
            <span className="beast-victory__charge" />
            <span className="beast-victory__blast"><i /><b /><em /></span>
            <span className="beast-victory__debris" />
          </div>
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
