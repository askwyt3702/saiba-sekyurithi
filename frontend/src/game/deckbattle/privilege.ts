// レッドチームの固有の仕組み「権限昇格」。画面に依存しない純粋な関数(テストは tests/deckBattle.test.mjs)。
// 攻撃カードを使うたびに「侵入」がたまり、user$ → admin# → root# と段階が上がる。上がるほど攻撃カードが強くなる。
// 敵のターンに HP へダメージを受ける(または敵の「検知」を受ける)と1段下がる。自分で払う HP では下がらない。
// 企画は docs/deckbattle-character-identity-proposal.md。
import type { CardKind } from './types';

export type PrivilegeTier = 'user' | 'admin' | 'root';

/** admin# になる侵入の量 */
export const PRIVILEGE_ADMIN_AT = 3;
/** root# になる侵入の量。これより多くはたまらない */
export const PRIVILEGE_ROOT_AT = 6;
/** 攻撃カード1枚ごとのダメージの上乗せ(連撃は1ヒット目、全体攻撃は1体目にだけ乗る) */
export const PRIVILEGE_ATTACK_BONUS: Record<PrivilegeTier, number> = { user: 0, admin: 2, root: 4 };
/** 攻撃カードを使ったときに増える侵入 */
export const PRIVILEGE_GAIN_ATTACK = 1;
/** HP を払うカード(攻撃でなくても)を使ったときに増える侵入。攻撃の +1 とは重ねない */
export const PRIVILEGE_GAIN_SELF_DAMAGE = 2;

export const PRIVILEGE_PROMPT: Record<PrivilegeTier, string> = { user: 'user$', admin: 'admin#', root: 'root#' };

const TIER_ORDER: PrivilegeTier[] = ['user', 'admin', 'root'];

export function privilegeTier(intrusion: number): PrivilegeTier {
  if (intrusion >= PRIVILEGE_ROOT_AT) return 'root';
  if (intrusion >= PRIVILEGE_ADMIN_AT) return 'admin';
  return 'user';
}

/** 今の侵入が、その段階以上か */
export function hasPrivilege(intrusion: number | undefined, tier: PrivilegeTier): boolean {
  if (intrusion === undefined) return false;
  return TIER_ORDER.indexOf(privilegeTier(intrusion)) >= TIER_ORDER.indexOf(tier);
}

/** 攻撃カードに乗るダメージの上乗せ。権限昇格を持たないとき(undefined)は 0 */
export function privilegeAttackBonus(intrusion: number | undefined): number {
  return intrusion === undefined ? 0 : PRIVILEGE_ATTACK_BONUS[privilegeTier(intrusion)];
}

/** カードを1枚使ったときに増える侵入 */
export function privilegeGain(kind: CardKind, paysHp: boolean): number {
  if (paysHp) return PRIVILEGE_GAIN_SELF_DAMAGE;
  return kind === 'attack' ? PRIVILEGE_GAIN_ATTACK : 0;
}

/** 侵入を足す(root# の量より多くはたまらない) */
export function addIntrusion(intrusion: number, gain: number): number {
  return Math.min(PRIVILEGE_ROOT_AT, Math.max(0, intrusion + gain));
}

/** 検知されたときの侵入。1段下げて、その段の最低の量にする(user$ のときは 0 のまま) */
export function demotePrivilege(intrusion: number): number {
  const tier = privilegeTier(intrusion);
  if (tier === 'root') return PRIVILEGE_ADMIN_AT;
  return 0;
}
