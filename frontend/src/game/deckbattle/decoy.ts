// ブルーチームの固有の仕組み「デコイシールド」。画面に依存しない純粋な関数(テストは tests/deckBattle.test.mjs)。
// おとりの盾(ハニーポット)を自分の前に並べる。敵の攻撃は先頭のデコイから受け、HP を超えたぶんだけ自分(FW → HP)に来る。
// デコイが割れると、最後に殴った敵に罠のダメージ(そのデコイの最大HPと同じ)を返す。デコイはターンをまたいで残る。
// 企画は docs/deckbattle-character-identity-proposal.md。
import type { Decoy } from './types';

/** 並べられるデコイの最大枚数 */
export const DECOY_MAX = 3;
/** 開始レリック「ハニーポット展開キット」が戦闘開始時に出すデコイの HP */
export const HONEYPOT_KIT_DECOY_HP = 8;

/** デコイを1枚出す。満杯のときは、いちばん HP の低いデコイを新しいものに替える(新しい方が弱ければ何もしない) */
export function deployDecoy(decoys: readonly Decoy[] | undefined, hp: number): Decoy[] {
  const list = (decoys ?? []).map((d) => ({ ...d }));
  if (hp <= 0) return list;
  const fresh = { hp, maxHp: hp };
  if (list.length < DECOY_MAX) return [...list, fresh];
  let weakest = 0;
  for (let i = 1; i < list.length; i++) if (list[i].hp < list[weakest].hp) weakest = i;
  if (list[weakest].hp < hp) list[weakest] = fresh;
  return list;
}

/** デコイ全部の HP を回復する(それぞれの最大HPまで) */
export function repairDecoys(decoys: readonly Decoy[] | undefined, amount: number): Decoy[] {
  return (decoys ?? []).map((d) => ({ hp: Math.min(d.maxHp, d.hp + Math.max(0, amount)), maxHp: d.maxHp }));
}

/** 攻撃1回を先頭のデコイで受ける。受け止めた量と、割れたデコイ(割れなければ null)を返す */
export function hitDecoy(decoys: readonly Decoy[] | undefined, amount: number): { decoys: Decoy[]; absorbed: number; broken: Decoy | null } {
  const list = (decoys ?? []).map((d) => ({ ...d }));
  const front = list[0];
  if (!front || amount <= 0) return { decoys: list, absorbed: 0, broken: null };
  const absorbed = Math.min(front.hp, amount);
  front.hp -= absorbed;
  if (front.hp > 0) return { decoys: list, absorbed, broken: null };
  return { decoys: list.slice(1), absorbed, broken: front };
}

/** 割れたデコイが殴った敵に返すダメージ */
export function decoyTrapDamage(decoy: Decoy): number {
  return decoy.maxHp;
}

/** デコイの HP の合計 */
export function totalDecoyHp(decoys: readonly Decoy[] | undefined): number {
  return (decoys ?? []).reduce((sum, d) => sum + d.hp, 0);
}
