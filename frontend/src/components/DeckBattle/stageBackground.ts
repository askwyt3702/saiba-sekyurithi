export function showsBattleBackground(phase: string, evolveOrigin: string): boolean {
  return phase === 'battle' || phase === 'post_battle' || phase === 'reward' ||
    (phase === 'evolve' && evolveOrigin === 'post_battle');
}

export function cacheAct(act: number | undefined): 1 | 2 | 3 {
  return act === 3 ? 3 : act === 2 ? 2 : 1;
}

export const BEAST_BACKGROUNDS = {
  phase1: 'images/backgrounds/beast/beast_phase1.png.png',
  phase2: 'images/backgrounds/beast/beast_phase2.png',
} as const;
