// チュートリアルの段階式ポップアップ解説（1ページ1トピックの短文＋「次へ」送り）。
// 背景から浮き立つ黄金枠モーダルで「どこに説明があるか」迷わせず、閉じた後は1行の再表示バーに収める。
import { useEffect, useState } from 'react';
import {
  hasSeenTutorialSlide,
  markTutorialSlideSeen,
  type TutorialSlideDeck,
} from '../../game/deckbattle/tutorial';
import { playSound } from '../../game/sound/soundEffects';
import { GameIcon } from '../GameIcon/GameIcon';

interface TutorialSlideGuideProps {
  /** 画面・状態ごとに変わる一意キー（切り替わると自動で1ページ目から開く） */
  guideKey: string;
  deck: TutorialSlideDeck;
  /** true(既定)なら初回表示時にポップアップを自動で開く */
  autoOpen?: boolean;
  /** trueなら閉じた後の1行再表示バーを出さない（戦闘画面など） */
  hideReopenBar?: boolean;
}

export function TutorialSlideGuide({
  guideKey,
  deck,
  autoOpen = true,
  hideReopenBar = false,
}: TutorialSlideGuideProps) {
  const [openByKey, setOpenByKey] = useState<Record<string, boolean>>({});
  const [pageByKey, setPageByKey] = useState<Record<string, number>>({});

  const isOpen = openByKey[guideKey] ?? (autoOpen && !hasSeenTutorialSlide(guideKey));
  const total = Math.max(1, deck.slides.length);
  const rawIndex = pageByKey[guideKey] ?? 0;
  const index = Math.max(0, Math.min(total - 1, rawIndex));
  const slide = deck.slides[index];
  const isLast = index >= total - 1;
  const isWarning = deck.tone === 'warning';

  const close = () => {
    playSound('click');
    markTutorialSlideSeen(guideKey);
    setOpenByKey((prev) => ({ ...prev, [guideKey]: false }));
  };

  const reopen = () => {
    playSound('click');
    setPageByKey((prev) => ({ ...prev, [guideKey]: 0 }));
    setOpenByKey((prev) => ({ ...prev, [guideKey]: true }));
  };

  const go = (next: number) => {
    playSound('click');
    setPageByKey((prev) => ({ ...prev, [guideKey]: Math.max(0, Math.min(total - 1, next)) }));
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        markTutorialSlideSeen(guideKey);
        setOpenByKey((prev) => ({ ...prev, [guideKey]: false }));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setPageByKey((prev) => ({ ...prev, [guideKey]: Math.min(total - 1, (prev[guideKey] ?? 0) + 1) }));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setPageByKey((prev) => ({ ...prev, [guideKey]: Math.max(0, (prev[guideKey] ?? 0) - 1) }));
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [guideKey, isOpen, total]);

  return (
    <>
      {!hideReopenBar && (
        <div className={`db-tutorial-reopen${isWarning ? ' db-tutorial-reopen--warning' : ''}`}>
          <span className="db-tutorial-reopen__badge">
            <GameIcon name="help" /> {deck.badge}
          </span>
          <span className="db-tutorial-reopen__summary">{deck.slides[0]?.title}</span>
          <button type="button" className="db-tutorial-reopen__btn" onClick={reopen}>
            {deck.reopenLabel}
          </button>
        </div>
      )}

      {isOpen && slide && (
        <div
          className="db-tutorial-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="db-tutorial-modal-title"
        >
          <div className={`db-tutorial-modal${isWarning ? ' db-tutorial-modal--warning' : ''}`}>
            <div className="db-tutorial-modal__top">
              <span className="db-tutorial-modal__badge">
                <GameIcon name={isWarning ? 'boss' : 'help'} /> {deck.badge}
              </span>
              <span className="db-tutorial-modal__progress" aria-label={`全${total}ページ中${index + 1}ページ目`}>
                <span className="db-tutorial-modal__count">
                  {index + 1} / {total}
                </span>
                {total > 1 && (
                  <span className="db-tutorial-modal__dots" aria-hidden="true">
                    {deck.slides.map((item, i) => (
                      <span
                        key={item.title}
                        className={`db-tutorial-modal__dot${i === index ? ' db-tutorial-modal__dot--active' : i < index ? ' db-tutorial-modal__dot--done' : ''}`}
                      />
                    ))}
                  </span>
                )}
              </span>
            </div>

            <div className="db-tutorial-modal__body">
              <h3 id="db-tutorial-modal-title" className="db-tutorial-modal__title">
                {slide.title}
              </h3>
              <p className="db-tutorial-modal__text">{slide.body}</p>
              {slide.highlight && (
                <div className="db-tutorial-modal__highlight"><GameIcon name="hint" /> {slide.highlight}</div>
              )}
            </div>

            <div className="db-tutorial-modal__foot">
              {total > 1 && index > 0 ? (
                <button
                  type="button"
                  className="db-tutorial-modal__btn db-tutorial-modal__btn--back"
                  onClick={() => go(index - 1)}
                >
                  ← 戻る
                </button>
              ) : (
                <span className="db-tutorial-modal__hint">
                  {total > 1 ? '「次へ」を押して読み進めよう' : '確認したらボタンを押して進もう'}
                </span>
              )}

              {isLast ? (
                <button
                  type="button"
                  className="db-tutorial-modal__btn db-tutorial-modal__btn--primary"
                  onClick={close}
                >
                  ▶ {deck.ctaLabel}
                </button>
              ) : (
                <button
                  type="button"
                  className="db-tutorial-modal__btn db-tutorial-modal__btn--primary"
                  onClick={() => go(index + 1)}
                >
                  次へ ({index + 1}/{total}) →
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
