// ウイルス工作員の固有の仕組み「感染拡大」と、妨害で守る「攪乱」。画面に依存しない純粋な関数(テストは tests/deckBattle.test.mjs)。
// 感染拡大:ウイルスを持った敵が倒れると、残りの敵全員に、そのウイルスの半分(切り上げ)が移る。倒す順番を考える仕組み。
// 攪乱:ジャミングか脆弱がかかっている敵の数だけ、防御カードの FW が増える(攪乱プロトコル)。
// 企画は docs/deckbattle-character-identity-proposal.md。
import type { BurnStatus } from './types';

/** 倒れた敵のウイルスのうち、残りの敵へ移る割合 */
export const OUTBREAK_SPREAD_RATIO = 0.5;

/** 倒れた敵のウイルスの量から、残りの敵それぞれに移る量 */
export function outbreakSpread(virus: number): number {
  return virus > 0 ? Math.ceil(virus * OUTBREAK_SPREAD_RATIO) : 0;
}

/** ウイルスを足す。もう持っている敵は残りターンを延ばさず量だけ足し、持っていない敵は turns ターンにする */
export function addVirus(burn: BurnStatus | undefined, amount: number, turns: number): BurnStatus | undefined {
  if (amount <= 0) return burn;
  return burn ? { ...burn, amount: burn.amount + amount } : { amount, turns };
}

/** 妨害(ジャミングか脆弱)がかかっている敵か */
export function isDisrupted(enemy: { jammed?: number; vulnerable?: number }): boolean {
  return (enemy.jammed ?? 0) > 0 || (enemy.vulnerable ?? 0) > 0;
}

/** 攪乱で防御カードに上乗せする FW */
export function disruptionFw(perEnemy: number, disruptedEnemies: number): number {
  return Math.max(0, perEnemy) * Math.max(0, disruptedEnemies);
}
