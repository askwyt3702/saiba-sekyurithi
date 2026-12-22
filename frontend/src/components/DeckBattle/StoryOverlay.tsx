// 短文ページ送り＋常時スキップ対応のストーリー演出モーダル。
// オープニング、BEAST紅蓮化セリフ、アーカイブ再再生のすべてを共通コンポーネントで担う。
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  STORY_SPEAKERS,
  getStoryChapter,
  markStorySeen,
  type StoryChapterId,
} from '../../game/deckbattle/story';
import { playSound } from '../../game/sound/soundEffects';
import { GameIcon } from '../GameIcon/GameIcon';
import { TypewriterLine } from './TypewriterText';
import { useTypewriter } from './useTypewriter';
import './StoryOverlay.css';

interface StoryOverlayProps {
  chapterId: StoryChapterId;
  /** true(既定)なら完了/スキップ時に localStorage の既読アーカイブへ記録する */
  persistSeen?: boolean;
  /** アーカイブからの再閲覧時は最終ボタンを「閉じる」にする */
  replayMode?: boolean;
  onClose: () => void;
}

export function StoryOverlay({
  chapterId,
  persistSeen = true,
  replayMode = false,
  onClose,
}: StoryOverlayProps) {
  const chapter = getStoryChapter(chapterId);
  const [indexByChapter, setIndexByChapter] = useState<Record<string, number>>({});
  const closedRef = useRef(false);
  const total = Math.max(1, chapter.beats.length);
  const safeIndex = Math.max(0, Math.min(total - 1, indexByChapter[chapterId] ?? 0));
  const beat = chapter.beats[safeIndex];
  const speaker = STORY_SPEAKERS[beat.speaker];
  const isLast = safeIndex >= total - 1;
  const beatLines = useMemo(() => [beat.text], [beat.text]);
  const typing = useTypewriter(beatLines, {
    startDelayMs: 90,
    charMs: 24,
    resetKey: `${chapterId}-${safeIndex}`,
  });

  const finish = useCallback(
    (skipped: boolean) => {
      if (closedRef.current) return;
      closedRef.current = true;
      if (persistSeen) markStorySeen(chapterId);
      playSound(skipped ? 'uiCancel' : 'click');
      onClose();
    },
    [chapterId, onClose, persistSeen],
  );

  useEffect(() => {
    closedRef.current = false;
    const openSe =
      chapter.tone === 'crimson'
        ? 'bossPhase'
        : chapter.tone === 'gold'
          ? 'genesisAppear'
          : 'aiAppear';
    const timer = window.setTimeout(() => playSound(openSe, 0.08), 16);
    return () => window.clearTimeout(timer);
  }, [chapterId, chapter.tone]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        finish(true);
      } else if (event.key === 'ArrowRight' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        event.stopPropagation();
        if (!typing.done) {
          typing.revealAll();
        } else if (isLast) {
          finish(false);
        } else {
          playSound('aiSpeak', 0.08);
          setIndexByChapter((prev) => ({
            ...prev,
            [chapterId]: Math.min(total - 1, (prev[chapterId] ?? 0) + 1),
          }));
        }
      } else if (event.key === 'ArrowLeft' && safeIndex > 0) {
        event.preventDefault();
        event.stopPropagation();
        playSound('click');
        setIndexByChapter((prev) => ({
          ...prev,
          [chapterId]: Math.max(0, (prev[chapterId] ?? 0) - 1),
        }));
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [chapterId, finish, isLast, safeIndex, total, typing]);

  const go = (next: number) => {
    const clamped = Math.max(0, Math.min(total - 1, next));
    playSound(clamped > safeIndex ? 'aiSpeak' : 'click', 0.08);
    setIndexByChapter((prev) => ({ ...prev, [chapterId]: clamped }));
  };

  return (
    <div
      className={`story-backdrop story-tone--${speaker.tone}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="story-modal-title"
    >
      <div className={`story-card story-card--${speaker.tone}`}>
        <header className="story-head">
          <div className="story-head__meta">
            <span className="story-tag">{chapter.actLabel}</span>
            <h2 id="story-modal-title" className="story-title">
              {chapter.title}
            </h2>
          </div>
          <div className="story-head__right">
            <span className="story-count" aria-label={`全${total}ページ中${safeIndex + 1}ページ目`}>
              {safeIndex + 1} / {total}
            </span>
            <button
              type="button"
              className="story-skip"
              onClick={() => finish(true)}
            >
              スキップ
            </button>
          </div>
        </header>

        <div className="story-speaker">
          <span className="story-speaker__icon" aria-hidden="true">
            <GameIcon name={speaker.icon} />
          </span>
          <div className="story-speaker__info">
            <strong className="story-speaker__name">{speaker.name}</strong>
            <span className="story-speaker__role">{speaker.role}</span>
          </div>
          {total > 1 && (
            <span className="story-dots" aria-hidden="true">
              {chapter.beats.map((_, i) => (
                <span
                  key={i}
                  className={`story-dot${i === safeIndex ? ' story-dot--active' : i < safeIndex ? ' story-dot--done' : ''}`}
                />
              ))}
            </span>
          )}
        </div>

        <div
          className={`story-body${!typing.done ? ' tw-clickable' : ''}`}
          key={`${chapterId}-${safeIndex}`}
          onClick={() => {
            if (!typing.done) typing.revealAll();
          }}
        >
          <TypewriterLine
            text={beat.text}
            shownCount={typing.counts[0] ?? 0}
            active={typing.activeLine === 0}
            className="story-text"
          />
          {beat.sub && <p className="story-sub">{beat.sub}</p>}
        </div>

        <footer className="story-foot">
          {safeIndex > 0 ? (
            <button
              type="button"
              className="story-btn story-btn--ghost"
              onClick={() => go(safeIndex - 1)}
            >
              ← 戻る
            </button>
          ) : (
            <span className="story-hint">
              {replayMode ? 'アーカイブ再生中 · Escで閉じる' : 'Enter / → で送り · Escでスキップ'}
            </span>
          )}

          {isLast ? (
            <button
              type="button"
              autoFocus
              className="story-btn story-btn--primary"
              onClick={() => finish(false)}
            >
              ▶ {replayMode ? 'アーカイブへ戻る' : chapter.ctaLabel}
            </button>
          ) : (
            <button
              type="button"
              autoFocus
              className="story-btn story-btn--primary"
              onClick={() => go(safeIndex + 1)}
            >
              次へ ({safeIndex + 1}/{total}) →
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}

/** 層クリア画面・第4層突入・エンディング内で短文ストーリー／機密記録を表示するインラインカード */
export function StoryInlineLog({
  chapterId,
  variant = 'amber',
  maxBeats,
}: {
  chapterId: StoryChapterId;
  variant?: 'amber' | 'crimson' | 'gold';
  maxBeats?: number;
}) {
  const chapter = getStoryChapter(chapterId);
  const beats = typeof maxBeats === 'number' ? chapter.beats.slice(0, maxBeats) : chapter.beats;
  const variantClass =
    variant === 'crimson'
      ? ' story-inline-log--crimson'
      : variant === 'gold'
        ? ' story-inline-log--gold'
        : '';

  return (
    <section className={`story-inline-log${variantClass}`} aria-label={chapter.title}>
      <div className="story-inline-log__head">
        <span>{chapter.actLabel}</span>
        <span>{chapter.title}</span>
      </div>
      {beats.map((beat, idx) => {
        const speaker = STORY_SPEAKERS[beat.speaker];
        return (
          <div key={`${chapterId}-${idx}`} className="story-inline-log__beat">
            <span className="story-inline-log__speaker">
              <GameIcon name={speaker.icon} /> {speaker.name}
            </span>
            <span>{beat.text}</span>
          </div>
        );
      })}
    </section>
  );
}

