// ブルーチームの戦略「脅威ハンティング」。画面に依存しない純粋な関数(テストは tests/deckBattle.test.mjs)。
// 核カード「脅威インテリジェンス」を使うとハンティングが始まる。デコイを殴った敵に「痕跡」がたまり、
// 一定以上で「特定」になる。特定した敵は受けるダメージが増え、「BAN執行」で痕跡をまとめてダメージに変えて消す。
// 企画は docs/deckbattle-character-identity-proposal.md の 4-2。

/** デコイを殴った敵に足す痕跡 */
export const TRACE_PER_DECOY_HIT = 2;
/** この痕跡以上で「特定」になる */
export const TRACE_IDENTIFIED_AT = 5;
/** 痕跡の上限(BAN執行のダメージが大きくなりすぎないように) */
export const TRACE_CAP = 12;

export function isIdentified(enemy: { trace?: number }): boolean {
  return (enemy.trace ?? 0) >= TRACE_IDENTIFIED_AT;
}

/** 痕跡を足す(上限つき) */
export function addTrace(trace: number | undefined, amount: number): number {
  return Math.min(TRACE_CAP, Math.max(0, (trace ?? 0) + amount));
}

/** BAN執行の追加ダメージ */
export function banDamage(trace: number | undefined, perTrace: number): number {
  return Math.max(0, trace ?? 0) * perTrace;
}
