export function showsBattleBackground(phase: string, evolveOrigin: string): boolean {
  return phase === 'battle' || phase === 'post_battle' || phase === 'reward' ||
    (phase === 'evolve' && evolveOrigin === 'post_battle');
}

export function cacheAct(act: number | undefined): 1 | 2 | 3 {
  return act === 3 ? 3 : act === 2 ? 2 : 1;
}
