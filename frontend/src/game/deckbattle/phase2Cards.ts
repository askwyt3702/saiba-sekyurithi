import type { CardDefinition, CardStats } from './types';

/** 二枚の再ドローで資源を消費せず続けられる構成だけに適用する。 */
export const PHASE2_REPEAT_LIMITS: Readonly<Record<string, readonly (1 | 2 | string)[]>> = {
  purge_protocol: [2, 'purge_protocol_fast'],
  port_scan: [1, 2, 'scan_full'],
  ping_sweep: ['ping_tracer'],
  packet_sniff: ['sniff_deep'],
  dns_spoof: ['dns_poison'],
  script_auto: ['auto_macro'],
  log_tamper: ['log_ghost'],
  fortress_double: ['fort_free'],
  quantum_decrypt: ['qd_instant'],
  supply_chain: ['sc_stealth'],
  version_control: ['vc_revert'],
  war_dialing: ['dial_auto'],
  spark_gap: ['spark_arc'],
  malware_sample: [2, 'sample_analyze'],
};

// ドローした次の札の帯域を下げ、異なる札の組み合わせでも捨て札を循環できる。
export const PHASE3_REPEAT_LIMITS: typeof PHASE2_REPEAT_LIMITS = {
  session_hijack: ['hijack_priv'],
  waf_rule: ['waf_cache'],
  packet_sniff: [1, 2, 'sniff_hijack'],
  vpn_tunnel: ['vpn_split'],
  version_control: ['vc_branch'],
};

// カード調整 Phase 1:回収・ドローと「次のカード−1EN」を組み合わせた無限循環を止める(docs/deckbattle-card-expansion-phase1-report.md)
// 深層復元:セキュリティパッチ・緊急と2枚で循環する。ウォーダイヤリング Lv1/Lv2・標的発信:開門と極小デッキで循環する(自動発信は PHASE2 で制限済み)
export const CARD_PHASE1_REPEAT_LIMITS: typeof PHASE2_REPEAT_LIMITS = {
  buffer_restore: ['buffer_restore_deep'],
  war_dialing: [1, 2, 'dial_target'],
};

function limited<T extends CardStats>(stats: T): T {
  return { ...stats, oncePerTurn: true, text: stats.text + ' 同じカードは1ターンに1回。' };
}

export function applyPhase2CardBalance(definitions: Record<string, CardDefinition>): void {
  applyRepeatLimits(definitions, PHASE2_REPEAT_LIMITS);
  applyRepeatLimits(definitions, PHASE3_REPEAT_LIMITS);
  applyRepeatLimits(definitions, CARD_PHASE1_REPEAT_LIMITS);
}

function applyRepeatLimits(definitions: Record<string, CardDefinition>, limits: typeof PHASE2_REPEAT_LIMITS): void {
  for (const [id, variants] of Object.entries(limits)) {
    const definition = definitions[id];
    definitions[id] = {
      ...definition,
      levels: {
        1: variants.includes(1) ? limited(definition.levels[1]) : definition.levels[1],
        2: variants.includes(2) ? limited(definition.levels[2]) : definition.levels[2],
      },
      branches: definition.branches.map((branch) => variants.includes(branch.id) ? limited(branch) : branch),
    };
  }
}
