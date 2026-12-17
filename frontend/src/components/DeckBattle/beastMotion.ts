import { beastAction } from '../../game/deckbattle/forbiddenRoot';
import type { EnemyState } from '../../game/deckbattle/types';

export type BeastMotionKind = 'strike' | 'boulder' | 'combo' | 'fracture' | 'roar' |
  'meteor' | 'rift' | 'eruption' | 'judgment';

export const BEAST_MOTION_TIMING: Record<BeastMotionKind, { release: number; impact: number; tail: number }> = {
  strike: { release: 150, impact: 340, tail: 310 },
  boulder: { release: 290, impact: 630, tail: 320 },
  combo: { release: 135, impact: 280, tail: 320 },
  fracture: { release: 310, impact: 640, tail: 570 },
  roar: { release: 200, impact: 440, tail: 320 },
  meteor: { release: 350, impact: 770, tail: 490 },
  rift: { release: 230, impact: 490, tail: 350 },
  eruption: { release: 390, impact: 790, tail: 680 },
  judgment: { release: 1500, impact: 2200, tail: 1300 },
};

export function beastMotionKind(enemy: EnemyState): BeastMotionKind | undefined {
  const move = beastAction(enemy);
  switch (move.name) {
    case '圧倒的投擲': return 'boulder';
    case '破砕連撃': return 'combo';
    case '防衛粉砕': return enemy.phase >= 3 ? 'rift' : 'fracture';
    case '終末投擲': return 'meteor';
    case '世界の崩壊': return 'eruption';
    case '最終審判': return 'judgment';
    case '支配者の咆哮':
    case '権限強奪':
    case '強制書換': return 'roar';
    default: return move.amount ? 'strike' : undefined;
  }
}

export interface BeastMotionFrame {
  id: number;
  kind: BeastMotionKind;
  crimson: boolean;
  stage: 'windup' | 'release' | 'impact' | 'tail';
  hit: number;
  last: boolean;
  blocked?: boolean;
}
