// 標準侵入者の新カード(カード調整 Phase 2)の進み具合を、戦闘画面のバッジで出すための計算。
// ・3モード達成(三位一体プロトコル):このターンに攻撃・防御・解析の各モードでカードを使ったか
// ・モード条件の常駐(適応型セキュリティ・分散演算処理):このターン何枚使ったか/発動したか
// ・次の常駐カードの帯域割引(緊急リソース確保 → 最適化)
// 画面に依存しない純粋な関数。ルール本体は battle.ts。
import { getCardStats } from './battle';
import { PROTOCOL_MODES, type ProtocolMode } from './protocol';
import type { BattleState, CardEffect, CounterTriggerState, DeathChainState, ModeTriggerState } from './types';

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

// ---------- レッドの拡張(カード調整 Phase 3) ----------

export interface RedProgress {
  /** このターンの攻撃ヒット数(ヒット数を使うカードが戦闘にあるときだけ) */
  hits?: number;
  /** このターンにカードで払った HP(払った HP を使うカードが戦闘にあるときだけ) */
  hpPaid?: number;
  counters: CounterTriggerState[];
  chains: DeathChainState[];
}

/** 中に入った効果(ifProtocol など)までたどって、条件に合う効果があるか */
function someEffect(effects: readonly CardEffect[], test: (effect: CardEffect) => boolean): boolean {
  return effects.some((effect) => test(effect) || ('effects' in effect && Array.isArray(effect.effects) && someEffect(effect.effects, test)));
}

const usesHits = (effect: CardEffect) => effect.type === 'ifHits' || effect.type === 'hitsBlock' || (effect.type === 'counterTrigger' && effect.counter === 'hits');
const usesHpPaid = (effect: CardEffect) => effect.type === 'hpPaidBonus' || effect.type === 'hpPaidBlock' || (effect.type === 'counterTrigger' && effect.counter === 'hpPaid');

export function getRedProgress(state: BattleState): RedProgress {
  const stats = Object.values(state.cards).map((card) => getCardStats(card).effects);
  return {
    ...(stats.some((effects) => someEffect(effects, usesHits)) ? { hits: state.hitsThisTurn ?? 0 } : {}),
    ...(stats.some((effects) => someEffect(effects, usesHpPaid)) ? { hpPaid: state.hpPaidThisTurn ?? 0 } : {}),
    counters: state.player.counterTriggers ?? [],
    chains: state.player.deathChains ?? [],
  };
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
