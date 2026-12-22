import { useLayoutEffect, useRef } from 'react';
import beastIdle from '../../assets/beast-idle.webp';
import beastCrimsonIdle from '../../assets/beast-crimson-idle.webp';
import { bgm } from '../../game/sound/bgm';
import { createBeastAwakeningAudio } from '../../game/sound/soundEffects';
import { AWAKENING, awakeningProgress, createAwakeningEffects } from './beastAwakeningEffects';
import { BEAST_BACKGROUNDS } from './stageBackground';
import './BeastAwakeningOverlay.css';

export type AwakeningStage = 'charge' | 'quiet' | 'rupture';

export function BeastAwakeningOverlay({ onStage, onFinish }: {
  onStage: (stage: AwakeningStage) => void;
  onFinish: () => void;
}) {
  const layer = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const skip = useRef<HTMLButtonElement>(null);
  const finish = useRef<() => void>(() => {});

  useLayoutEffect(() => {
    const root = layer.current;
    const surface = canvas.current;
    const button = skip.current;
    if (!root || !surface || !button) return;
    const shell = root.parentElement;
    const avatar = shell?.querySelector('.db-forbidden-avatar');
    const previousFocus = document.activeElement;
    const siblings = Array.from(shell?.children ?? []).filter(
      (element): element is HTMLElement => element instanceof HTMLElement && element !== root && !element.inert,
    );
    siblings.forEach((element) => { element.inert = true; });
    root.focus({ preventScroll: true });
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const lite = document.documentElement.dataset.liteMode === 'true';
    const renderEffects = createAwakeningEffects(surface);
    const audio = createBeastAwakeningAudio();
    const started = performance.now();
    let frame = 0;
    let lastPaint = -Infinity;
    let cue = -1;
    let ended = false;
    let originX = 0.75;
    let originY = 0.45;
    let originHeight = 208;

    const measure = () => {
      const rect = root.getBoundingClientRect();
      const sprite = avatar?.getBoundingClientRect();
      if (sprite?.width && rect.width && rect.height) {
        originX = (sprite.left + sprite.width / 2 - rect.left) / rect.width;
        originY = (sprite.top + sprite.height / 2 - rect.top) / rect.height;
        originHeight = sprite.height / rect.height * root.clientHeight;
      }
      const scale = Math.min(1, 1280 / root.clientWidth, 800 / root.clientHeight) * (lite ? 0.63 : 1);
      surface.width = Math.max(1, Math.round(root.clientWidth * scale));
      surface.height = Math.max(1, Math.round(root.clientHeight * scale));
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(root);

    const complete = () => {
      if (ended) return;
      ended = true;
      cancelAnimationFrame(frame);
      audio.dispose();
      onFinish();
    };
    finish.current = () => {
      if (performance.now() - started >= AWAKENING.skip) complete();
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Tab') {
        event.preventDefault();
        (button.disabled ? root : button).focus({ preventScroll: true });
        return;
      }
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat) finish.current();
    };
    window.addEventListener('keydown', handleKey, true);

    const paint = (now: number) => {
      const time = now - started;
      if (time >= AWAKENING.end) {
        complete();
        return;
      }
      const nextCue = time < AWAKENING.gather ? 0 : time < AWAKENING.silence ? 1
        : time < AWAKENING.rupture ? 2 : time < AWAKENING.reveal ? 3 : 4;
      if (cue !== nextCue) {
        cue = nextCue;
        root.dataset.stage = String(cue);
        if (cue === 0) audio.play([[34, 56, 1.45, 0.23], [52, 40, 1.35, 0.08, 'triangle']]);
        if (cue === 1) audio.play([
          [44, 115, 1.87, 0.28], [118, 520, 1.7, 0.11, 'triangle'],
          [1900, 140, 0.16, 0.13, 'triangle', 0.65], [2800, 190, 0.24, 0.16, 'triangle', 1.32],
        ]);
        if (cue === 2) {
          audio.silence();
          onStage('quiet');
        }
        if (cue >= 3) onStage('rupture');
        if (cue === 3) audio.play([
          [83, 28, 0.78, 0.42], [250, 42, 0.62, 0.23, 'triangle'], [2600, 180, 0.28, 0.18, 'triangle'],
          [105, 41, 0.48, 0.24, 'sine', 0.15], [82, 32, 0.35, 0.16, 'sine', 0.37],
        ]);
        if (cue === 4) audio.play([[220, 110, 0.45, 0.14, 'triangle'], [660, 330, 0.58, 0.07]]);
      }
      if (cue < 2) bgm.setBeastChargeGain(1 - awakeningProgress(time, 0, 2550));
      if (button.disabled && time >= AWAKENING.skip) button.disabled = false;
      if (now - lastPaint >= (lite ? 31 : 12)) {
        lastPaint = now;
        const motion = !reduced.matches;
        const arrival = awakeningProgress(time, 0, 840);
        const gather = awakeningProgress(time, 800, AWAKENING.silence);
        const returning = awakeningProgress(time, AWAKENING.return, AWAKENING.end);
        const charge = gather * gather * (3 - 2 * gather);
        const zoom = motion ? charge * (1 - returning) : 0;
        const x = originX + (0.61 - originX) * zoom;
        const y = originY + (0.46 - originY) * zoom;
        const burst = awakeningProgress(time, AWAKENING.rupture, AWAKENING.reveal);
        const shake = motion ? cue < 2 ? 1 + gather * 4 : cue === 3 ? 18 * (1 - burst) ** 2 : 0 : 0;
        const style = root.style;
        style.setProperty('--aw-x', `${x * 100}%`);
        style.setProperty('--aw-y', `${y * 100}%`);
        style.setProperty('--aw-size', `${originHeight * (1 + zoom * 1.05)}px`);
        style.setProperty('--aw-camera', String(1 + zoom * 0.17));
        style.setProperty('--aw-shake-x', `${Math.sin(time * 0.116) * shake}px`);
        style.setProperty('--aw-shake-y', `${Math.cos(time * 0.087) * shake * 0.66}px`);
        style.setProperty('--aw-opacity', String(Math.min(arrival, 1 - returning)));
        style.setProperty('--aw-gather', String(gather));
        style.setProperty('--aw-burst', String(burst));
        style.setProperty('--aw-dark', String(cue === 2 ? 0.98 : cue < 2 ? 0.19 + gather * 0.6 : 0.32));
        renderEffects?.(time, x * surface.width, y * surface.height, !motion, lite);
      }
      frame = requestAnimationFrame(paint);
    };
    frame = requestAnimationFrame(paint);
    return () => {
      cancelAnimationFrame(frame);
      audio.dispose();
      bgm.setBeastChargeGain(1);
      resize.disconnect();
      window.removeEventListener('keydown', handleKey, true);
      siblings.forEach((element) => { element.inert = false; });
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [onFinish, onStage]);

  return (
    <div className="beast-awakening" ref={layer} role="dialog" aria-modal="true" aria-label="BEAST 覚醒演出" tabIndex={-1} data-stage="0">
      <div className="beast-awakening__scene" aria-hidden="true">
        <div className="beast-awakening__temples">
          <img src={import.meta.env.BASE_URL + BEAST_BACKGROUNDS.phase1} alt="" />
          <img src={import.meta.env.BASE_URL + BEAST_BACKGROUNDS.phase2} alt="" />
        </div>
        <div className="beast-awakening__shade" />
        <div className="beast-awakening__aura" />
        <div className="beast-awakening__rings"><i /><i /><i /></div>
        <div className="beast-awakening__sprite">
          <img src={beastIdle} alt="" />
          <img src={beastCrimsonIdle} alt="" />
        </div>
        <canvas className="beast-awakening__particles" ref={canvas} />
        <div className="beast-awakening__core" />
        <div className="beast-awakening__pillar" />
        <div className="beast-awakening__shockwaves"><i /><i /><i /></div>
        <div className="beast-awakening__smoke" />
        <div className="beast-awakening__title">
          <span>LIMITER RELEASED</span>
          <strong>BEAST</strong>
          <b>BEYOND THE LIMIT</b>
          <span lang="ja">― 絶対の覚醒 ―</span>
        </div>
      </div>
      <button type="button" ref={skip} disabled className="beast-awakening__skip" onClick={(event) => {
        event.stopPropagation();
        finish.current();
      }}>SKIP <kbd>Esc</kbd></button>
    </div>
  );
}
