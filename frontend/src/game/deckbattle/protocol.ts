// 標準侵入者の「プロトコル切替」。攻撃・防御・解析の3つのモードがあり、今のモードに合う種類のカードが強くなる。
// モードはターンをまたいで残る。切り替えは1ターン1回までエネルギーなしで自由にでき、切り替えカードを使えば追加で切り替えられる。
// 企画は docs/deckbattle-character-identity-proposal.md の4-6。戦闘の処理は battle.ts。
import type { CardKind } from './types';

export type ProtocolMode = 'attack' | 'defense' | 'recon';

export const PROTOCOL_MODES: readonly ProtocolMode[] = ['attack', 'defense', 'recon'];
/** 戦闘開始時のモード */
export const PROTOCOL_START_MODE: ProtocolMode = 'attack';
/** 1ターンに自由に切り替えられる回数 */
export const PROTOCOL_FREE_SWITCHES = 1;
/** 攻撃モード:攻撃カードのダメージ+3(オーバーライドがあれば+6) */
export const PROTOCOL_ATTACK_BONUS = 3;
export const PROTOCOL_OVERRIDE_ATTACK_BONUS = 6;
/** 防御モード:防御カードを使うたびに FW+3 */
export const PROTOCOL_DEFENSE_FW = 3;
/** ホットスワップ系(ホットスワップ・軽量スワップ・二重スワップ)のドロー:何枚置いても合計で1ターンにこの枚数まで(暫定値。カード調整 Phase 1) */
export const HOT_SWAP_DRAW_CAP = 6;
/** 解析モード:補助カードを使うたびに1枚引く(1ターンにこの枚数まで) */
export const PROTOCOL_RECON_DRAW_CAP = 2;

export const PROTOCOL_LABEL: Record<ProtocolMode, string> = { attack: '攻撃', defense: '防御', recon: '解析' };
/** モードごとに強くなるカードの種類 */
export const PROTOCOL_CARD_KIND: Record<ProtocolMode, CardKind> = { attack: 'attack', defense: 'defense', recon: 'utility' };

/** 今のモードで攻撃カードに乗るダメージ */
export function protocolAttackBonus(mode: ProtocolMode | undefined, override = false): number {
  if (mode !== 'attack') return 0;
  return override ? PROTOCOL_OVERRIDE_ATTACK_BONUS : PROTOCOL_ATTACK_BONUS;
}

/** モードの効果の説明(画面のヒント用) */
export function protocolEffectText(mode: ProtocolMode, override = false): string {
  if (mode === 'attack') return `攻撃カードのダメージ+${protocolAttackBonus('attack', override)}`;
  if (mode === 'defense') return `防御カードを使うたびにFW+${PROTOCOL_DEFENSE_FW}`;
  return `補助カードを使うたびに1枚引く(1ターン${PROTOCOL_RECON_DRAW_CAP}枚まで)`;
}
