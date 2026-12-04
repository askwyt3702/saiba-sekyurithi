// オープニングのストーリー。黒い画面に一枚絵と短い文章を、1場面ずつ文字送りで表示する。
// 文章・画像・間の取り方はすべて game/story/introStoryData.ts のデータで決める(この画面は再生するだけ)。
// クリック・Enter・Space:文字送り中なら全文を表示、全文表示後なら次の場面へ。右上のスキップでいつでも終了。
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { INTRO_STORY, introImagePaths } from '../../game/story/introStoryData';
import {
  ADVANCE_GUARD_MS, DEFAULT_FADE_IN_MS, DEFAULT_FADE_OUT_MS, buildTypeSchedule, finaleTimeline, textStartDelay, visibleLength,
  type StoryScene, type StoryScript,
} from '../../game/story/storyScript';
import { isStoryAutoEnabled, setStoryAutoEnabled } from '../../game/story/storySettings';
import { storyAudio } from '../../game/sound/storyAudio';
import './StoryIntro.css';

interface StoryIntroProps {
  /** 再開する場面(リロード後など)。scenes.length ならタイトル表示から */
  startScene?: number;
  /** 最後まで見た、またはスキップした */
  onFinish: () => void;
  /** 場面が変わった(リロード後に同じ場面から再開するため) */
  onSceneChange?: (scene: number) => void;
  script?: StoryScript;
  label?: string;
  defaultAuto?: boolean;
  onSkip?: () => void;
}

type Phase = 'in' | 'typing' | 'done' | 'out';

const assetUrl = (path: string) => `${import.meta.env.BASE_URL}${path}`;
const isBlank = (ch: string | undefined) => !ch || /\s/.test(ch);

export function StoryIntro({ startScene = 0, onFinish, onSceneChange, script = INTRO_STORY, label = 'オープニング', defaultAuto, onSkip }: StoryIntroProps) {
  const lastScene = script.scenes.length; // この番号はタイトル表示
  const [scene, setScene] = useState(() => Math.min(Math.max(0, startScene), lastScene));
  const [auto, setAuto] = useState(() => defaultAuto ?? isStoryAutoEnabled());
  const finished = useRef(false);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    onFinish();
  }, [onFinish]);

  // 音:画面を開いたら準備し、閉じたら必ず止める(ゲーム開始後に残さない)
  useEffect(() => {
    storyAudio.start(true, script.id === 'act4-epilogue');
    return () => storyAudio.stop();
  }, [script.id]);

  // 画像を先に読み込んでおき、場面の切り替えで待たないようにする
  useEffect(() => {
    for (const path of introImagePaths(script)) {
      const img = new Image();
      img.src = assetUrl(path);
    }
  }, [script]);

  useEffect(() => { onSceneChange?.(scene); }, [scene, onSceneChange]);

  const toggleAuto = (event: MouseEvent) => {
    event.stopPropagation();
    setAuto((prev) => {
      if (defaultAuto === undefined) setStoryAutoEnabled(!prev);
      return !prev;
    });
  };

  const skip = (event: MouseEvent) => {
    event.stopPropagation();
    if (onSkip) onSkip();
    else finish();
  };

  const next = useCallback(() => {
    if (scene >= lastScene) finish();
    else setScene(scene + 1);
  }, [scene, lastScene, finish]);

  return (
    <main className="si-root" data-ending={script.id !== 'intro' || undefined} data-story={script.id} aria-label={label}>
      <div className="si-controls">
        <button type="button" className={`si-control${auto ? ' is-on' : ''}`} aria-pressed={auto} onClick={toggleAuto}>
          AUTO
        </button>
        <button type="button" className="si-control" onClick={skip}>スキップ ▶▶</button>
      </div>
      {scene < lastScene
        ? <StoryScenePlayer key={scene} scene={script.scenes[scene]} auto={auto} onNext={next} />
        : <StoryFinale key="finale" script={script} auto={auto} onNext={finish} />}
    </main>
  );
}

/** 文字送りの進み具合。typeStart からの経過時間で、表示する文字数を決める */
function useTypewriter(paragraphs: StoryScene['paragraphs'], startDelay: number, onParagraph?: (index: number) => void) {
  const schedule = useMemo(() => buildTypeSchedule(paragraphs), [paragraphs]);
  const chars = useMemo(() => Array.from(schedule.text), [schedule]);
  const [shown, setShown] = useState(0);
  const typeStart = useRef(0);
  const started = useRef(new Set<number>());
  const shownRef = useRef(0);
  const onParagraphRef = useRef(onParagraph);
  useEffect(() => { onParagraphRef.current = onParagraph; }, [onParagraph]);

  useEffect(() => {
    typeStart.current = performance.now() + startDelay;
    let frame = 0;
    const loop = (now: number) => {
      const elapsed = now - typeStart.current;
      schedule.paragraphs.forEach((p, i) => {
        if (p.at <= elapsed && !started.current.has(i)) {
          started.current.add(i);
          onParagraphRef.current?.(i);
        }
      });
      const n = visibleLength(schedule, elapsed);
      if (n !== shownRef.current) {
        if (n > shownRef.current && !isBlank(chars[n - 1])) storyAudio.tick();
        shownRef.current = n;
        setShown(n);
      }
      if (n < chars.length) frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [schedule, chars, startDelay]);

  const revealAll = useCallback(() => {
    typeStart.current = -Infinity;
    shownRef.current = chars.length;
    setShown(chars.length);
  }, [chars.length]);

  // 段落ごとの文字の範囲(区切りの空行は含めない)
  const ranges = useMemo(() => schedule.paragraphs.map((p, i) => [
    p.index, i + 1 < schedule.paragraphs.length ? schedule.paragraphs[i + 1].index - 2 : chars.length,
  ] as const), [schedule, chars.length]);

  return { chars, ranges, shown, complete: shown >= chars.length, revealAll };
}

/** 文章を段落ごとに描く。まだ出ていない文字も場所だけ取っておき、文字送りで行が動かないようにする */
function TypedParagraphs({ chars, ranges, shown }: { chars: string[]; ranges: readonly (readonly [number, number])[]; shown: number }) {
  return ranges.map(([from, to]) => {
    const cut = Math.min(Math.max(shown, from), to);
    return (
      <p key={from} className="si-text__p">
        <span>{chars.slice(from, cut).join('')}</span>
        <span className="si-text__rest">{chars.slice(cut, to).join('')}</span>
      </p>
    );
  });
}

/** クリック・Enter・Space を1つの操作として受け取る。ボタンの上での操作と、キーの押しっぱなしは無視する */
function useAdvanceInput(handler: () => void) {
  const ref = useRef(handler);
  useEffect(() => { ref.current = handler; });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      if (event.repeat || (event.target as HTMLElement | null)?.closest?.('button')) return;
      event.preventDefault();
      ref.current();
    };
    const onPointer = (event: PointerEvent) => {
      if (event.button !== 0 || (event.target as HTMLElement | null)?.closest?.('button')) return;
      ref.current();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointer);
    };
  }, []);
}

function StoryScenePlayer({ scene, auto, onNext }: { scene: StoryScene; auto: boolean; onNext: () => void }) {
  const fadeIn = scene.fadeInMs ?? DEFAULT_FADE_IN_MS;
  const fadeOut = scene.fadeOutMs ?? DEFAULT_FADE_OUT_MS;
  const [phase, setPhase] = useState<Phase>('in');
  const doneAt = useRef(0);
  const leaving = useRef(false);

  const onParagraph = useCallback((index: number) => {
    const paragraph = scene.paragraphs[index];
    if (paragraph.sfx) storyAudio.play(paragraph.sfx);
    if (paragraph.duck) storyAudio.duck();
  }, [scene]);
  // 文章は、絵が見え始めてから少し遅れて出す
  const { chars, ranges, shown, complete, revealAll } = useTypewriter(scene.paragraphs, textStartDelay(scene), onParagraph);

  useEffect(() => { storyAudio.setMood(scene.mood); }, [scene.mood]);

  useEffect(() => {
    const timer = setTimeout(() => setPhase((p) => (p === 'in' ? 'typing' : p)), fadeIn);
    return () => clearTimeout(timer);
  }, [fadeIn]);

  useEffect(() => {
    if (!complete || leaving.current) return;
    doneAt.current = performance.now();
    setPhase('done');
    if (scene.doneSfx) storyAudio.play(scene.doneSfx);
  }, [complete, scene.doneSfx]);

  const leave = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    setPhase('out');
  }, []);

  useEffect(() => {
    if (phase !== 'out') return;
    const timer = setTimeout(onNext, fadeOut);
    return () => clearTimeout(timer);
  }, [phase, fadeOut, onNext]);

  // 自動送り:全文を表示してから、決めた時間だけ待って次へ
  useEffect(() => {
    if (!auto || phase !== 'done') return;
    const timer = setTimeout(leave, scene.holdMs);
    return () => clearTimeout(timer);
  }, [auto, phase, scene.holdMs, leave]);

  useAdvanceInput(() => {
    if (leaving.current) return;
    if (!complete) revealAll();
    else if (performance.now() - doneAt.current >= ADVANCE_GUARD_MS) leave();
  });

  const fullText = scene.paragraphs.map((p) => p.text).join('\n');
  return (
    <section
      className={`si-scene is-${phase}`}
      data-tone={scene.tone}
      style={{ '--si-fade-in': `${fadeIn}ms`, '--si-fade-out': `${fadeOut}ms` } as CSSProperties}
    >
      <div className="si-stage">
        <StoryPicture scene={scene} />
        <div className="si-text" aria-hidden="true">
          <TypedParagraphs chars={chars} ranges={ranges} shown={shown} />
        </div>
      </div>
      <p className="si-sr" aria-live="polite">{fullText}</p>
      <div className={`si-hint${phase === 'done' ? ' is-visible' : ''}`} aria-hidden="true">
        <span className="si-hint__arrow">▼</span> クリック / Enter
      </div>
    </section>
  );
}

/** 一枚絵。仮素材は小さな画素数で描いてから拡大し、ドット絵として見せる。読み込みに失敗しても文章はそのまま読める */
function StoryPicture({ scene }: { scene: StoryScene }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>(scene.image ? 'loading' : 'failed');
  const width = scene.pixelWidth;

  useEffect(() => {
    if (!scene.image) return;
    let alive = true;
    const img = new Image();
    img.onload = () => {
      if (!alive) return;
      const target = canvas.current;
      const ctx = target?.getContext('2d');
      if (target && ctx) {
        target.width = width ?? img.naturalWidth;
        target.height = Math.round(target.width * 9 / 16);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, 0, 0, target.width, target.height);
      }
      setState('ready');
    };
    img.onerror = () => { if (alive) setState('failed'); };
    img.src = assetUrl(scene.image);
    return () => { alive = false; };
  }, [scene.image, width]);

  return (
    <div className={`si-picture is-${state}`}>
      <canvas ref={canvas} className="si-picture__canvas" role="img" aria-label={scene.imageAlt} />
      <div className="si-picture__fx" aria-hidden="true" />
    </div>
  );
}

function StoryFinale({ script, auto, onNext }: { script: StoryScript; auto: boolean; onNext: () => void }) {
  const finale = script.finale;
  const timeline = useMemo(() => finaleTimeline(finale), [finale]);
  const { chars, shown, complete, revealAll } = useTypewriter(finale.paragraphs, DEFAULT_FADE_IN_MS);
  const [system, setSystem] = useState(0);
  const [titled, setTitled] = useState(false);
  const titledAt = useRef(0);

  useEffect(() => { storyAudio.setMood(1); }, []);

  // 文章を出し終えたら、接続の表示 → タイトルの順に進める
  useEffect(() => {
    if (!complete || titled) return;
    const timers = timeline.systemAt.map((at, i) => setTimeout(() => {
      setSystem(i + 1);
      storyAudio.play('connect');
    }, at));
    timers.push(setTimeout(() => setTitled(true), timeline.titleAt));
    return () => timers.forEach(clearTimeout);
  }, [complete, titled, timeline]);

  useEffect(() => {
    if (!titled) return;
    titledAt.current = performance.now();
    storyAudio.setMood(3);
    storyAudio.play('title');
  }, [titled]);

  useEffect(() => {
    if (!auto || !titled) return;
    const timer = setTimeout(onNext, finale.holdMs);
    return () => clearTimeout(timer);
  }, [auto, titled, finale.holdMs, onNext]);

  useAdvanceInput(() => {
    if (!complete) revealAll();
    else if (!titled) {
      setSystem(finale.system.length);
      setTitled(true);
    } else if (performance.now() - titledAt.current >= ADVANCE_GUARD_MS) onNext();
  });

  return (
    <section className={`si-finale${titled ? ' is-titled' : ''}`}>
      <div className="si-stage">
        <p className="si-finale__line" aria-live="polite">
          <span>{chars.slice(0, shown).join('')}</span>
          <span className="si-text__rest">{chars.slice(shown).join('')}</span>
        </p>
        <div className="si-finale__system" aria-live="polite">
          {finale.system.slice(0, system).map((line, i) => (
            <div key={line} className={i === finale.system.length - 1 ? 'is-final' : undefined}>{'> '}{line}</div>
          ))}
        </div>
        <h1 className="si-finale__title" aria-hidden={!titled}>
          {finale.title.map((line, i) => <span key={line} className={`si-finale__title-${i}`}>{line}</span>)}
        </h1>
      </div>
      <div className={`si-hint${titled ? ' is-visible' : ''}`} aria-hidden="true">
        <span className="si-hint__arrow">▶</span> {script.id === 'intro' ? '作戦を開始する' : '次へ進む'}
      </div>
    </section>
  );
}
