import { useEffect, useState, type CSSProperties } from 'react';
import { CLASSIFIED_FILES, initialEndingStage, readEndingPreferences, stageAfterCoreDeleted, type EndingMode } from '../../game/deckbattle/ending';
import { storyAudio } from '../../game/sound/storyAudio';
import { bgm } from '../../game/sound/bgm';
import { ACT4_EPILOGUE, ACT4_STORY } from '../../game/story/endingStoryData';
import { StoryIntro } from '../StoryIntro/StoryIntro';
import { EndingCore } from './EndingCore';
import './Act4Ending.css';

const CORE_STAGES = ['critical', 'still', 'cascade', 'rupture', 'residue', 'deleted'] as const;
type CoreStage = typeof CORE_STAGES[number];
const CORE_DURATION = [240, 410, 1060, 980, 1420, 970] as const;
const SHORT_CORE_DURATION = [90, 90, 190, 260, 360, 560] as const;

const transmissions = [
  'COMBAT SYSTEM TERMINATED', 'SELF-RECONSTRUCTION SYSTEM ACTIVE', 'ABSOLUTE ROOT DETECTED',
  '対象の戦闘機能の停止を確認。', 'しかし、自己再構築機能がまだ生きています。',
  '最後の管理権限を行使してください。', 'これで、すべてを終わらせましょう。',
];
type Stage = 'core' | CoreStage | 'story' | 'epilogue' | 'title' | 'file';

export function Act4Ending({ mode, level, onFinish, startAtCore = false, replay = false, previewStart, previewMusic = false }: {
  mode: EndingMode; level: number; onFinish: () => void; startAtCore?: boolean; replay?: boolean;
  previewStart?: 'critical' | 'story' | 'epilogue' | 'title';
  previewMusic?: boolean;
}) {
  const [preferences] = useState(readEndingPreferences);
  const [stage, setStage] = useState<Stage>(() => previewStart ??
    initialEndingStage(mode, level, preferences.skipRepeat, replay));
  const [line, setLine] = useState(startAtCore ? transmissions.length : -1);
  const [heldAt, setHeldAt] = useState<number>();
  const [progress, setProgress] = useState(0);
  const full = mode === 'first' || mode === 'first-max';
  const ready = !full || line >= transmissions.length;
  const file = CLASSIFIED_FILES[level] ?? CLASSIFIED_FILES[0];
  const storyPlaying = stage === 'story' || stage === 'epilogue';
  const stageIndex = CORE_STAGES.findIndex((item) => item === stage);

  useEffect(() => {
    if (!previewMusic) return;
    bgm.preloadBeast(import.meta.env.BASE_URL);
    bgm.setScene('ending');
    return () => bgm.stop();
  }, [previewMusic]);

  useEffect(() => {
    if (storyPlaying) return;
    storyAudio.start(false);
    return () => storyAudio.stop();
  }, [storyPlaying]);

  useEffect(() => {
    if (stage !== 'core' || ready) return;
    const timer = window.setTimeout(() => {
      if (line === -1) storyAudio.play('sealDoor');
      else if (line === 2) storyAudio.play('connect');
      setLine(line + 1);
    }, line === -1 ? 720 : line < 3 ? 780 : 1630);
    return () => window.clearTimeout(timer);
  }, [stage, line, ready]);

  useEffect(() => {
    if (stage !== 'core' || heldAt === undefined) return;
    let frame = 0;
    let previousBand = 0;
    const stopCharge = storyAudio.chargeCore();
    const tick = (now: number) => {
      const amount = Math.max(0, Math.min(1, (now - heldAt) / 2000));
      const band = Math.min(3, Math.floor(amount * 4));
      if (band > previousBand) storyAudio.playCoreCollapse(band === 1 ? 'fracture' : 'arc');
      previousBand = band;
      setProgress(amount);
      if (amount === 1) { setHeldAt(undefined); setStage('critical'); }
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); stopCharge?.(); };
  }, [stage, heldAt]);

  useEffect(() => {
    if (stageIndex < 0) return;
    const cue = stage === 'cascade' ? 'cascade' : stage === 'rupture' ? 'rupture' : stage === 'residue' ? 'residue' : undefined;
    if (cue) storyAudio.playCoreCollapse(cue);
    if (stage === 'deleted') storyAudio.play('title');
    const timer = window.setTimeout(() => {
      if (stage !== 'deleted') setStage(CORE_STAGES[stageIndex + 1]);
      else setStage(stageAfterCoreDeleted(level, replay));
    }, (full ? CORE_DURATION : SHORT_CORE_DURATION)[stageIndex]);
    return () => window.clearTimeout(timer);
  }, [stage, stageIndex, full, level, replay]);

  useEffect(() => {
    if (stage === 'title') {
      const timer = window.setTimeout(() => mode === 'repeat' ? onFinish() : setStage('file'), mode === 'repeat' ? 3600 : 2100);
      return () => window.clearTimeout(timer);
    }
    if (stage === 'file') {
      storyAudio.play('connect');
      const timer = window.setTimeout(onFinish, 6500);
      return () => window.clearTimeout(timer);
    }
  }, [stage, mode, onFinish]);

  if (stage === 'story') return <StoryIntro script={ACT4_STORY} music={replay} defaultAuto label="第4層エンディング"
    onSkip={onFinish} onFinish={() => replay || mode === 'repeat' ? onFinish() : setStage('file')} />;
  if (stage === 'epilogue') return <StoryIntro key="max" script={ACT4_EPILOGUE} music={replay} defaultAuto label="Lv.5限定エンディング"
    onSkip={onFinish} onFinish={() => replay || mode === 'repeat' ? onFinish() : setStage('file')} />;

  const cancelHold = () => { setHeldAt(undefined); setProgress(0); };
  const eraseNow = () => { setHeldAt(undefined); setProgress(1); setStage('critical'); };

  return <main className="act4-ending" data-stage={stage} data-fast={!full || undefined} data-holding={heldAt !== undefined || undefined}
    data-band={Math.floor(progress * 4)} aria-label="第4層エンディング">
    {(stage === 'title' || stage === 'file') && <button className="act4-ending__skip" type="button" onClick={onFinish}>演出をスキップ</button>}
    {(stage === 'core' || stageIndex >= 0) && <div className="act4-ending__core-scene">
      <EndingCore stage={stage} progress={stage === 'core' ? progress : 1} visible={line >= 0 || !full || stage !== 'core'} />
      <div className="act4-ending__message" aria-live="polite">
        {stage === 'deleted' ? <><p>ABSOLUTE ROOT DELETED</p><h1>完全消去完了</h1></>
          : stage === 'core' && !ready && line >= 0
            ? <div key={line} className="act4-ending__line">{line >= 3 && <small>ORACLE</small>}<p>{transmissions[line]}</p></div>
            : null}
      </div>
      {stage === 'core' && ready && <div className="act4-ending__actions">
        <p id="act4-erase-instructions" className="act4-ending__sr">{preferences.instantErase
          ? 'ボタンを押して完全消去します。' : '約2秒間押し続けると完全消去します。Enterまたはスペースも使えます。途中で離すと取り消します。'}</p>
        <button type="button" className="act4-ending__erase" aria-describedby="act4-erase-instructions"
          style={{ '--erasure': progress } as CSSProperties}
          onClick={preferences.instantErase ? eraseNow : undefined}
          onPointerDown={(event) => {
            if (preferences.instantErase || !event.isPrimary || event.button !== 0) return;
            event.currentTarget.setPointerCapture?.(event.pointerId);
            setHeldAt(performance.now());
          }}
          onPointerUp={cancelHold} onPointerCancel={cancelHold} onLostPointerCapture={cancelHold}
          onKeyDown={(event) => {
            if (preferences.instantErase || (event.key !== ' ' && event.key !== 'Enter')) return;
            event.preventDefault();
            if (!event.repeat) setHeldAt(performance.now());
          }}
          onKeyUp={(event) => {
            if (!preferences.instantErase && (event.key === ' ' || event.key === 'Enter')) { event.preventDefault(); cancelHold(); }
          }}
          onBlur={cancelHold}>完全消去を実行</button>
      </div>}
    </div>}
    {stage === 'title' && <div className="act4-ending__title">
      {level === 5 ? <><p>DIFFICULTY LEVEL 05 // CLEARED</p><h1>BEYOND THE ABSOLUTE</h1><h2>絶対を超えし者</h2><p>SECTOR 06 // DECK BREACH</p></>
        : <><p>ABSOLUTE ROOT DESTROYED</p><p>TRUE OPERATION COMPLETE</p><h1>禁忌領域 完全攻略</h1></>}
    </div>}
    {stage === 'file' && <article className="act4-ending__file">
      <p>機密アーカイブ · Lv.{level}</p>
      <small>CLASSIFIED FILE {String(level + 1).padStart(2, '0')}</small>
      <h1>{file.title}</h1><p>{file.text}</p>
      <button type="button" className="act4-ending__secondary" onClick={onFinish}>作戦報告へ進む</button>
    </article>}
  </main>;
}
