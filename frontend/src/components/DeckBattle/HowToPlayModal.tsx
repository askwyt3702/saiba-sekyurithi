// 遊び方の説明画面。内容は game/deckbattle/howToPlay.ts。
import { useCallback, useEffect, useRef, useState } from 'react';
import { buildHowToPlayPages } from '../../game/deckbattle/howToPlay';
import { playSound } from '../../game/sound/soundEffects';
import { GameIcon } from '../GameIcon/GameIcon';
import './DialogFrame.css';
import './HowToPlayModal.css';

interface HowToPlayModalProps {
  onClose: () => void;
}

export function HowToPlayModal({ onClose }: HowToPlayModalProps) {
  const [pages] = useState(buildHowToPlayPages);
  const [index, setIndex] = useState(0);
  const bodyRef = useRef<HTMLElement>(null);
  const page = pages[index];
  const isLast = index === pages.length - 1;

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  }, [index]);

  const handleClose = useCallback(() => {
    playSound('uiCancel');
    onClose();
  }, [onClose]);

  const go = (next: number) => {
    playSound('click');
    setIndex(Math.max(0, Math.min(pages.length - 1, next)));
  };

  // Esc で閉じる、左右キーでページを移る
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
      if (e.key === 'ArrowRight' && index < pages.length - 1) {
        playSound('uiTab');
        setIndex(index + 1);
      }
      if (e.key === 'ArrowLeft' && index > 0) {
        playSound('uiTab');
        setIndex(index - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleClose, index, pages.length]);

  return (
    <div className="htp-overlay db-frame-backdrop" role="dialog" aria-modal="true" aria-labelledby="htp-title" onClick={handleClose}>
      <div className="htp-box db-frame" onClick={(e) => e.stopPropagation()}>
        <header className="htp-head db-frame-head">
          <span className="htp-tag db-frame-title">HOW TO PLAY // 遊び方</span>
          <button type="button" className="htp-close" onClick={handleClose} aria-label="遊び方を閉じる">
            <GameIcon name="cross" />
          </button>
        </header>

        <nav className="htp-tabs" aria-label="遊び方のページ">
          {pages.map((p, i) => (
            <button
              key={p.title}
              type="button"
              className={`htp-tab ${i === index ? 'htp-tab--current' : ''}`}
              aria-current={i === index ? 'page' : undefined}
              onClick={() => go(i)}
            >
              <GameIcon name={p.icon} /> {p.title}
            </button>
          ))}
        </nav>

        <section ref={bodyRef} className="htp-body">
          <h2 id="htp-title" className="htp-title">
            <GameIcon name={page.icon} /> {page.title}
          </h2>
          <p className="htp-lead">{page.lead}</p>
          <dl className={`htp-items ${page.items.length > 6 ? 'htp-items--compact' : ''}`}>
            {page.items.map((item) => (
              <div key={item.term} className="htp-item">
                <dt className="htp-term">{item.term}</dt>
                <dd className="htp-text">{item.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <footer className="htp-foot">
          <span className="htp-page">
            {index + 1} / {pages.length}
          </span>
          <div className="htp-actions">
            <button type="button" className="htp-btn htp-btn--ghost" onClick={() => go(index - 1)} disabled={index === 0}>
              ← 前へ
            </button>
            {isLast ? (
              <button type="button" className="htp-btn" onClick={() => { playSound('click'); onClose(); }}>
                はじめる
              </button>
            ) : (
              <button type="button" className="htp-btn" onClick={() => go(index + 1)}>
                次へ →
              </button>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}
