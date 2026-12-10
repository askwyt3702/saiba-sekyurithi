// 標準侵入者の新カード(カード調整 Phase 2)の進み具合を、戦闘画面のバッジで出すための計算。
// ・3モード達成(三位一体プロトコル):このターンに攻撃・防御・解析の各モードでカードを使ったか
// ・モード条件の常駐(適応型セキュリティ・分散演算処理):このターン何枚使ったか/発動したか
// ・次の常駐カードの帯域割引(緊急リソース確保 → 最適化)
// 画面に依存しない純粋な関数。ルール本体は battle.ts。
import { getCardStats } from './battle';
import { PROTOCOL_MODES, type ProtocolMode } from './protocol';
import type { BattleState, CardEffect, ModeTriggerState } from './types';

export interface TrinityProgress {
  /** このターンにカードを使ったモード(PROTOCOL_MODES の順) */
  used: ProtocolMode[];
  achieved: boolean;
}

export interface ProtocolProgress {
  /** 3モード達成を条件にするカードが戦闘にあるときだけ出す */
  trinity?: TrinityProgress;
  triggers: ModeTriggerState[];
  installDiscount: number;
}

function hasTrinity(effects: readonly CardEffect[]): boolean {
  return effects.some((effect) =>
    effect.type === 'ifTrinity' || (effect.type === 'ifProtocol' && hasTrinity(effect.effects)),
  );
}

export function getProtocolProgress(state: BattleState): ProtocolProgress {
  const triggers = state.player.modeTriggers ?? [];
  const installDiscount = state.modifiers.nextInstallDiscount ?? 0;
  if (!state.player.protocol) return { triggers, installDiscount };
  const showTrinity = Object.values(state.cards).some((card) => hasTrinity(getCardStats(card).effects));
  if (!showTrinity) return { triggers, installDiscount };
  const usedSet = new Set(state.modesUsedThisTurn ?? []);
  const used = PROTOCOL_MODES.filter((mode) => usedSet.has(mode));
  return { trinity: { used, achieved: used.length === PROTOCOL_MODES.length }, triggers, installDiscount };
}
