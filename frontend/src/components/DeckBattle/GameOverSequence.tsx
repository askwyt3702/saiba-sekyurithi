import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { GAME_OVER_SKIP_GUARD_MS, GAME_OVER_TIMELINE, type GameOverStage } from './gameOver';
import './GameOverSequence.css';

interface GameOverSequenceProps {
  /** BEAST戦での敗北(赤いノイズと粒子を少し強め、深紅の残光を残す) */
  beast?: boolean;
  /** 演出を飛ばして最終画面から表示する(保存から再開したときなど) */
  instant?: boolean;
  /** タイトル下に添える補足(ACT4 の挑戦結果など) */
  note?: string;
  /** 値が変わるとスキップする(開発用プレビューのスキップボタン用) */
  skipToken?: number;
  onStageChange?: (stage: GameOverStage) => void;
  onReport: () => void;
  onTitle: () => void;
}

// 粒子の位置は毎回同じにして、描画のたびに乱数を使わない。[左%, 上%, 大きさpx, 遅れ秒]
const SHUTDOWN_PARTICLES: ReadonlyArray<readonly [number, number, number, number]> = [
  [14, 62, 3, 0], [22, 38, 2, .12], [31, 70, 4, .05], [38, 47, 2, .22], [46, 30, 3, .1], [52, 64, 2, .3],
  [58, 42, 4, .02], [64, 72, 2, .18], [71, 35, 3, .26], [77, 58, 2, .08], [84, 44, 3, .16], [27, 54, 2, .34],
  // ここから下は BEAST 戦だけで使う
  [11, 46, 2, .2], [18, 74, 3, .04], [35, 33, 2, .28], [42, 62, 3, .14], [49, 50, 4, .06], [55, 27, 2, .24],
  [61, 58, 3, .32], [68, 48, 2, .1], [74, 70, 4, .2], [81, 31, 2, .03], [88, 62, 3, .27], [44, 76, 2, .17],
];
const NORMAL_PARTICLE_COUNT = 12;

// 最終画面で漂う、消えかけた信号の粒子
const SIGNAL_PARTICLES: ReadonlyArray<readonly [number, number, number]> = [
  [9, 3.4, 0], [17, 2.4, 6], [26, 2.8, 11], [35, 2, 3], [63, 2.6, 8], [72, 2, 1], [81, 3, 13], [90, 2.2, 5],
];

const NOISE_LINES: ReadonlyArray<readonly [number, number, number]> = [
  [18, 46, 0], [33, 70, .14], [51, 28, .06], [64, 58, .22], [79, 36, .1], [88, 64, .3],
];

export function GameOverSequence({ beast = false, instant = false, note, skipToken, onStageChange, onReport, onTitle }: GameOverSequenceProps) {
  const [stage, setStage] = useState<GameOverStage>(instant ? 'ready' : 'failure');
  const [skipped, setSkipped] = useState(instant);
  // 最終画面の文字が出始める前にスキップしたか(出始めた後なら、途中から最終の見た目へ揃えるだけ)
  const [skippedEarly, setSkippedEarly] = useState(instant);
  const [armed, setArmed] = useState(instant);
  const timers = useRef<number[]>([]);
  const primary = useRef<HTMLButtonElement>(null);
  const stageRef = useRef(stage);

  const clearTimers = useCallback(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
  }, []);

  // 親(戦闘画面の暗転・BGM)へ段階を伝える。描画前に伝えて、背景の切り替えで一瞬だけ画面が空かないようにする
  useLayoutEffect(() => {
    stageRef.current = stage;
    onStageChange?.(stage);
  }, [stage, onStageChange]);

  useEffect(() => {
    if (instant) return;
    const schedule = (at: number, next: GameOverStage) => {
      timers.current.push(window.setTimeout(() => setStage(next), at));
    };
    schedule(GAME_OVER_TIMELINE.shutdown, 'shutdown');
    schedule(GAME_OVER_TIMELINE.over, 'over');
    timers.current.push(window.setTimeout(() => {
      setStage('ready');
      setArmed(true);
    }, GAME_OVER_TIMELINE.ready));
    return clearTimers;
  }, [instant, clearTimers]);

  const skip = useCallback(() => {
    if (stageRef.current === 'ready') return;
    clearTimers();
    setSkippedEarly(stageRef.current !== 'over');
    setSkipped(true);
    setStage('ready');
    // スキップに使ったクリックやキー入力で、出てきたボタンが押されないよう少し待つ
    timers.current.push(window.setTimeout(() => setArmed(true), GAME_OVER_SKIP_GUARD_MS));
  }, [clearTimers]);

  useEffect(() => {
    if (skipToken) skip();
  }, [skipToken, skip]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof Element && event.target.closest('[data-gameover-dev]')) return;
      const key = event.key;
      if (stageRef.current !== 'ready') {
        if (key === 'Enter' || key === ' ' || key === 'Escape') {
          event.preventDefault();
          skip();
        }
        return;
      }
      // キーを押しっぱなしにしたままボタンが押されないようにする
      if (event.repeat && (key === 'Enter' || key === ' ')) event.preventDefault();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [skip]);

  useEffect(() => {
    if (armed) primary.current?.focus({ preventScroll: true });
  }, [armed]);

  const intro = stage === 'failure' || stage === 'shutdown';
  const showContent = stage === 'over' || stage === 'ready';
  const particleCount = beast ? SHUTDOWN_PARTICLES.length : NORMAL_PARTICLE_COUNT;

  return (
    <div
      className="go"
      role="dialog"
      aria-modal="true"
      aria-label="ゲームオーバー"
      data-stage={stage}
      data-beast={beast || undefined}
      data-skipped={skipped || undefined}
      onClick={skip}
    >
      {/* 背景:黒地・暗赤の光・ノイズ・走査線・画面端のシステムフレーム。最終画面でもゆっくり残る */}
      <div className="go__backdrop" aria-hidden="true">
        <span className="go__glow" />
        {beast && <span className="go__afterglow" />}
        <span className="go__noise" />
        <span className="go__scan" />
        {showContent && <span className="go__signals">
          {SIGNAL_PARTICLES.map(([left, size, delay], index) => (
            <i key={index} style={{ left: `${left}%`, '--size': `${size}px`, '--delay': `${-delay}s` } as CSSProperties} />
          ))}
        </span>}
        <span className="go__frame">
          <b className="go__corner go__corner--tl" /><b className="go__corner go__corner--tr" />
          <b className="go__corner go__corner--bl" /><b className="go__corner go__corner--br" />
          <small className="go__frame-label go__frame-label--tl">SECTOR 06 // DECK BREACH</small>
          <small className="go__frame-label go__frame-label--tr">LINK STATUS: <em>LOST</em></small>
          <small className="go__frame-label go__frame-label--bl">SIGNAL 0.0%</small>
          <small className="go__frame-label go__frame-label--br">SESSION TERMINATED</small>
        </span>
      </div>

      {/* Phase 1〜2:警告ノイズ → 断片化しながら暗転。スキップしたら出さない */}
      {intro && !skipped && <div className="go__intro" aria-hidden="true">
        <span className="go__veil" />
        <span className="go__alarm" />
        <span className="go__code">ERR 0x06 // CRITICAL FAILURE</span>
        {stage === 'shutdown' && <>
          <span className="go__lines">
            {NOISE_LINES.map(([top, width, delay], index) => (
              <i key={index} style={{ top: `${top}%`, width: `${width}%`, animationDelay: `${delay}s` }} />
            ))}
          </span>
          <span className="go__particles">
            {SHUTDOWN_PARTICLES.slice(0, particleCount).map(([left, top, size, delay], index) => (
              <i key={index} style={{ left: `${left}%`, top: `${top}%`, '--size': `${size}px`, animationDelay: `${delay}s` } as CSSProperties} />
            ))}
          </span>
          <p className="go__system">
            <span>CRITICAL SYSTEM FAILURE</span>
            <span>CONNECTION TERMINATED</span>
          </p>
        </>}
      </div>}

      {showContent && <main className={`go__content${skippedEarly ? ' go__content--quick' : ''}`}>
        <h1 className="go__title" data-text="GAME OVER">GAME OVER</h1>
        <p className="go__subtitle">CONNECTION LOST</p>
        <p className="go__message">
          <span>通信が途絶しました。</span>
          <span className="go__message-hope">しかし、あなたの戦いはまだ終わっていない。</span>
        </p>
        {note && <p className="go__note">{note}</p>}
        <div className="go__actions" onClick={(event) => event.stopPropagation()}>
          <button ref={primary} type="button" className="go__button go__button--primary" disabled={!armed} onClick={onReport}>
            作戦記録を確認する
          </button>
          <button type="button" className="go__button" disabled={!armed} onClick={onTitle}>
            タイトルへ戻る
          </button>
        </div>
      </main>}

      {!skipped && stage !== 'ready' && <p className="go__skip-hint" aria-hidden="true">CLICK / ENTER でスキップ</p>}
    </div>
  );
}
