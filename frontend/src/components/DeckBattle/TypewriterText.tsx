import { useCallback, useEffect, useMemo, useState } from 'react';
import './TypewriterText.css';

export interface UseTypewriterOptions {
  /** 最初の1文字が出るまでの待機(ms) */
  startDelayMs?: number;
  /** 通常文字の間隔(ms) */
  charMs?: number;
  /** 行と行の間の間(ms) */
  linePauseMs?: number;
  /** true のとき即座に全文を表示する */
  skip?: boolean;
  /** ページ切り替え等でリセットするキー */
  resetKey?: string | number;
}

export interface TypewriterState {
  /** 各行ごとの表示済み文字数 */
  counts: number[];
  /** 現在タイプ中の行インデックス（完了時は -1） */
  activeLine: number;
  /** 全行のタイプが完了しているか */
  done: boolean;
  /** 即座に全文を表示する */
  revealAll: () => void;
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function delayForChar(ch: string, charMs: number): number {
  if (ch === '。' || ch === '！' || ch === '？' || ch === '!' || ch === '?') {
    return Math.round(charMs * 4.5);
  }
  if (ch === '、' || ch === '…' || ch === '・' || ch === '—' || ch === '―') {
    return Math.round(charMs * 2.2);
  }
  if (ch === '\n') {
    return Math.round(charMs * 5);
  }
  return charMs;
}

/**
 * 複数行テキストを1文字ずつ順次タイプライター表示するためのフック。
 * prefers-reduced-motion / skip / revealAll に対応し、タイマーを確実に解放する。
 */
export function useTypewriter(
  lines: readonly string[],
  options: UseTypewriterOptions = {},
): TypewriterState {
  const {
    startDelayMs = 120,
    charMs = 26,
    linePauseMs = 190,
    skip = false,
    resetKey = '',
  } = options;

  const splitLines = useMemo(() => lines.map((line) => Array.from(line)), [lines]);
  const totalChars = useMemo(
    () => splitLines.reduce((sum, chars) => sum + chars.length, 0),
    [splitLines],
  );
  const contentSignature = useMemo(
    () => `${resetKey}::${lines.join('\u0000')}`,
    [lines, resetKey],
  );

  const [typedTotal, setTypedTotal] = useState(() =>
    skip || prefersReducedMotion() ? totalChars : 0,
  );
  const [trackedSig, setTrackedSig] = useState(contentSignature);

  // ページやセリフが変わった瞬間に同期リセット（1フレームの全文字フラッシュを防ぐ）
  let effectiveTyped = typedTotal;
  if (trackedSig !== contentSignature) {
    setTrackedSig(contentSignature);
    effectiveTyped = skip || prefersReducedMotion() ? totalChars : 0;
    setTypedTotal(effectiveTyped);
  }

  const done = skip || prefersReducedMotion() || effectiveTyped >= totalChars;

  const revealAll = useCallback(() => {
    setTypedTotal(totalChars);
  }, [totalChars]);

  useEffect(() => {
    if (done) return;

    let delay = startDelayMs;
    if (effectiveTyped > 0) {
      let remain = effectiveTyped;
      let prevChar = '';
      let atLineBoundary = false;
      for (let i = 0; i < splitLines.length; i++) {
        const len = splitLines[i].length;
        if (remain === len && i < splitLines.length - 1) {
          atLineBoundary = true;
          break;
        }
        if (remain < len) {
          prevChar = splitLines[i][remain - 1] ?? '';
          break;
        }
        remain -= len;
      }
      delay = atLineBoundary ? linePauseMs : delayForChar(prevChar, charMs);
    }

    const timer = window.setTimeout(() => {
      setTypedTotal((prev) => Math.min(totalChars, prev + 1));
    }, delay);

    return () => window.clearTimeout(timer);
  }, [charMs, done, effectiveTyped, linePauseMs, splitLines, startDelayMs, totalChars]);

  const counts: number[] = [];
  let activeLine = -1;
  let remaining = done ? totalChars : effectiveTyped;

  for (let i = 0; i < splitLines.length; i++) {
    const len = splitLines[i].length;
    const shown = Math.max(0, Math.min(len, remaining));
    counts.push(shown);
    if (!done && activeLine === -1 && remaining < len) {
      activeLine = i;
    }
    remaining = Math.max(0, remaining - len);
  }

  return { counts, activeLine, done, revealAll };
}

interface TypewriterLineProps {
  text: string;
  shownCount: number;
  active: boolean;
  className?: string;
}

/**
 * 未表示部分を visibility: hidden で同位置に予約し、中央揃え・複数行折り返しでも
 * レイアウトが1pxもズレずに1文字ずつ出現させるテキスト行。
 */
export function TypewriterLine({
  text,
  shownCount,
  active,
  className,
}: TypewriterLineProps) {
  const chars = useMemo(() => Array.from(text), [text]);
  const shown = chars.slice(0, shownCount).join('');
  const hidden = chars.slice(shownCount).join('');

  return (
    <p className={className ? `tw-line ${className}` : 'tw-line'}>
      <span className="tw-line__shown">{shown}</span>
      {active && <span className="tw-cursor" aria-hidden="true" />}
      {hidden && (
        <span className="tw-line__hidden" aria-hidden="true">
          {hidden}
        </span>
      )}
    </p>
  );
}
