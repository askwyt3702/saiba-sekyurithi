// レリックのドット絵(game/deckbattle/relicSprites.ts)を SVG で描く。
// 大きさは 16 の倍数(16・32・48)にすると、ドットの幅がそろってきれいに見える。
import { memo } from 'react';
import { RELIC_SPRITES, RELIC_SPRITE_SIZE, relicSpriteRuns, type RelicSpriteRun } from '../../game/deckbattle/relicSprites';
import type { RelicId } from '../../game/deckbattle/types';
import './RelicIcon.css';

const runCache = new Map<RelicId, RelicSpriteRun[]>();
function runsOf(id: RelicId) {
  let runs = runCache.get(id);
  if (!runs) {
    runs = relicSpriteRuns(RELIC_SPRITES[id === 'tactical_processor' ? 'adaptive_filter' : id]);
    runCache.set(id, runs);
  }
  return runs;
}

export const RelicIcon = memo(function RelicIcon({ id, size = RELIC_SPRITE_SIZE, className }: {
  id: RelicId;
  /** 1280×720 の画面で見たときの px */
  size?: number;
  className?: string;
}) {
  return (
    <svg className={`relic-icon${className ? ` ${className}` : ''}`} width={size} height={size}
      viewBox={`0 0 ${RELIC_SPRITE_SIZE} ${RELIC_SPRITE_SIZE}`} shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      {runsOf(id).map(({ x, y, width, color }) => <rect key={`${x}-${y}`} x={x} y={y} width={width} height={1} fill={color} />)}
    </svg>
  );
});
