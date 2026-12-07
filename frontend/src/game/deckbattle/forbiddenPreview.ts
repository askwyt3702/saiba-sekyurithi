import { getEvolutionBranches } from './cards';
import { nextBeastPhase } from './forbiddenRoot';
import { createBattleForCurrentNode, createRun, enterForbiddenRoot, FINAL_ACT, XP_TO_LV3 } from './run';
import type { LoadoutId } from './types';

export type ForbiddenPreviewStart = 'normal' | 'transition' | 'crimson' | 'final' | 'one_percent';
const PREVIEW_SEED = 42;

export function createForbiddenPreview(loadoutId: LoadoutId, securityLevel: number, start: ForbiddenPreviewStart) {
  const fresh = createRun({ loadoutId, securityLevel, mapSeed: PREVIEW_SEED });
  const deck = fresh.deck.map((card) => {
    const branch = getEvolutionBranches(card.defId, loadoutId)[0];
    return branch ? { ...card, level: 3 as const, xp: XP_TO_LV3, branchId: branch.id } : card;
  });
  const root = enterForbiddenRoot({ ...fresh, deck, act: FINAL_ACT, status: 'won', startBonusChoices: [] });
  // チュートリアルと同様、試用ランは図鑑・実績・戦績に登録しない。
  const run = { ...root, tutorial: true };
  const battle = createBattleForCurrentNode(run, PREVIEW_SEED);
  if (start !== 'normal') {
    const boss = battle.enemies[0];
    const startingHp = {
      transition: Math.ceil(boss.maxHp / 2),
      crimson: Math.ceil(boss.maxHp / 2) - 1,
      final: Math.floor(boss.maxHp / 4),
      one_percent: Math.max(1, Math.floor(boss.maxHp / 100)),
    };
    boss.hp = startingHp[start];
    boss.phase = nextBeastPhase(boss);
    if (start === 'transition' || start === 'one_percent') boss.block = 0;
    if (boss.beast) boss.beast.judgment = 3;
  }
  return { run, battle };
}
