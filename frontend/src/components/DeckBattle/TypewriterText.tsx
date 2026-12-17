import { useMemo } from 'react';
import './TypewriterText.css';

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
