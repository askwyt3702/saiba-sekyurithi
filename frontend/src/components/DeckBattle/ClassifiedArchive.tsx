import { useState } from 'react';
import { CLASSIFIED_FILES, readEndingClears, unlockedFileCount, type EndingMode } from '../../game/deckbattle/ending';
import { hasSeenStory } from '../../game/deckbattle/story';
import { readRunHistory } from '../../game/deckbattle/operationReport';
import { ACT4_EPILOGUE, NORMAL_ENDING_REPLAY } from '../../game/story/endingStoryData';
import { StoryIntro } from '../StoryIntro/StoryIntro';
import { GameDialog } from './GameDialog';
import { Act4Ending } from './Act4Ending';

type Replay = 'opening' | 'normal' | 'act4' | 'epilogue';

export function ClassifiedArchive({ onClose, previewLevels }: { onClose: () => void; previewLevels?: number[] }) {
  const [replay, setReplay] = useState<Replay>();
  const [levels] = useState(() => previewLevels ?? readEndingClears());
  const count = unlockedFileCount(levels);
  const normal = Boolean(previewLevels) || hasSeenStory('normal_ending') || readRunHistory().some(({ run }) =>
    !run.tutorial && ((run.act === 3 && run.status === 'won') || run.forbiddenRoot?.outcome === 'won'));
  const opening = Boolean(previewLevels) || hasSeenStory('opening');
  const finishReplay = () => setReplay(undefined);

  if (replay === 'act4') return <Act4Ending mode="first" level={count - 1} replay onFinish={finishReplay} />;
  if (replay) return <StoryIntro defaultAuto onFinish={finishReplay}
    label={replay === 'epilogue' ? 'Lv.5限定エンディング' : replay === 'normal' ? '通常エンディング' : 'オープニング'}
    script={replay === 'epilogue' ? ACT4_EPILOGUE : replay === 'normal' ? NORMAL_ENDING_REPLAY : undefined} />;

  return <GameDialog wide label="機密アーカイブ" onClose={onClose}>
    <header className="db-ux-head"><h2>機密アーカイブ · {count}/6</h2>
      <button type="button" className="db-btn" onClick={onClose}>閉じる</button></header>
    <div className="act4-archive__clips">
      <button type="button" className="db-btn" disabled={!opening} onClick={() => setReplay('opening')}>オープニング</button>
      <button type="button" className="db-btn" disabled={!normal} onClick={() => setReplay('normal')}>通常エンディング</button>
      <button type="button" className="db-btn" disabled={!count} onClick={() => setReplay('act4')}>第4層エンディング</button>
      <button type="button" className="db-btn" disabled={!levels.includes(5)} onClick={() => setReplay('epilogue')}>Lv.5限定エンディング</button>
    </div>
    <div className="act4-archive">
      {CLASSIFIED_FILES.map((file, level) => <details key={file.title}>
        <summary>FILE {String(level + 1).padStart(2, '0')} · {level < count ? file.title : '未解放'}</summary>
        <p>{level < count ? file.text : `難易度Lv.${level}以上で第4層を完全攻略すると解放されます。`}</p>
        {level < count && <small>Lv.{level} {levels.includes(level) ? '攻略済み' : '機密記録解放済み'}</small>}
      </details>)}
    </div>
  </GameDialog>;
}

export function EndingPreview({ onClose }: { onClose: () => void }) {
  const [level, setLevel] = useState(0);
  const [mode, setMode] = useState<EndingMode | 'core' | 'archive' | 'collapse' | 'normal' | 'max-title'>('first');
  const [playing, setPlaying] = useState(false);
  if (playing) {
    if (mode === 'archive') return <ClassifiedArchive previewLevels={[level]} onClose={() => setPlaying(false)} />;
    const direct = mode === 'collapse' ? 'critical' : mode === 'normal' ? 'story' : mode === 'max-title' ? 'title' : mode === 'first-max' ? 'epilogue' : undefined;
    const playbackMode = mode === 'max-title' ? 'repeat' : mode === 'core' || mode === 'collapse' || mode === 'normal' ? 'first' : mode;
    return <Act4Ending mode={playbackMode} level={mode === 'first-max' || mode === 'max-title' ? 5 : mode === 'normal' ? Math.min(4, level) : level}
      startAtCore={mode === 'core' || mode === 'new-level' || mode === 'first-max'} previewStart={direct}
      previewMusic onFinish={() => setPlaying(false)} />;
  }
  return <main className="act4-ending" aria-label="エンディングプレビュー">
    <h1>第4層エンディングの確認</h1>
    <label>難易度 <select value={level} onChange={(event) => setLevel(Number(event.target.value))}>
      {CLASSIFIED_FILES.map((_, index) => <option key={index} value={index}>Lv.{index}</option>)}
    </select></label>
    <label>再生内容 <select value={mode} onChange={(event) => setMode(event.target.value as typeof mode)}>
      <option value="first">初回エンディング</option><option value="core">完全消去から</option>
      <option value="collapse">コア崩壊から再生</option><option value="new-level">短縮破壊・機密記録</option>
      <option value="normal">Lv.0〜4エンディング本編</option><option value="repeat">再クリア（Lv.5選択で専用短縮）</option>
      <option value="first-max">Lv.5限定エンディング</option><option value="max-title">Lv.5専用クリアタイトル</option><option value="archive">機密アーカイブ</option>
    </select></label>
    <div className="act4-archive__clips"><button type="button" onClick={() => setPlaying(true)}>再生</button>
      <button type="button" onClick={onClose}>ACT 04設定へ戻る</button></div>
  </main>;
}
