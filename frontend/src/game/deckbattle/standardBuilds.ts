// 開発用の戦闘プレビュー(?dev=act1-elites など)で選べる、テストプレイ用デッキ。
// 標準侵入者(カード調整 Phase 2)とレッド(Phase 3)の各4構築 × 3つの成長段階(序盤・中盤・完成形)。
// 内容は docs/deckbattle-standard-builds.md と docs/deckbattle-red-builds.md にも載せている。
// 書き方:'id' は Lv.1、'id@2' は Lv.2、'id>branchId' は Lv.3 の進化先。本番のランやセーブには使わない。
import { CARD_DEFINITIONS } from './cards';
import { XP_TO_LV2, XP_TO_LV3 } from './run';
import type { CardInstance, LoadoutId, RelicId } from './types';

export type StandardBuildId =
  | 'assault' | 'tactical' | 'autonomous' | 'trinity'
  | 'red_privilege' | 'red_combo' | 'red_berserk' | 'red_execute'
  | 'blue_fortress' | 'blue_counter' | 'blue_reactor' | 'blue_hunting' | 'blue_control';
export type StandardBuildStage = 'early' | 'mid' | 'complete';

export interface StandardBuildStageDefinition {
  cards: readonly string[];
  relics: readonly RelicId[];
}

export interface StandardBuildDefinition {
  id: StandardBuildId;
  /** このデッキを使うキャラ */
  team: LoadoutId;
  name: string;
  /** 構築の中核にするカード(企画で指定されたもの) */
  core: readonly string[];
  stages: Record<StandardBuildStage, StandardBuildStageDefinition>;
}

export const STANDARD_BUILD_STAGE_LABEL: Record<StandardBuildStage, string> = {
  early: '序盤',
  mid: '中盤',
  complete: '完成形',
};

export const STANDARD_BUILD_STAGES: readonly StandardBuildStage[] = ['early', 'mid', 'complete'];

function blueBuild(id: StandardBuildId, name: string, core: readonly string[], complete: readonly string[],
  support: RelicId): StandardBuildDefinition {
  const base = complete.map((entry) => entry.split(/[>@]/)[0]);
  // Keep the defining cards first so they appear at every growth stage.
  return { id, team: 'blue_team', name, core, stages: {
    early: { cards: base.slice(0, 12), relics: ['honeypot_kit'] },
    mid: { cards: base.slice(0, 15).map((entry, index) => index % 3 === 0 ? `${entry}@2` : entry), relics: ['honeypot_kit'] },
    complete: { cards: complete, relics: ['honeypot_kit', support] },
  } };
}

export const STANDARD_BUILDS: Record<StandardBuildId, StandardBuildDefinition> = {
  blue_fortress: blueBuild('blue_fortress', 'A 鉄壁・FW蓄積型', ['full_defense', 'shield_slam', 'fortress_double'], [
    'full_defense>fd_iron', 'shield_slam>slam_quake', 'shield_lance>shield_lance_sharp', 'aegis_core>aegis_daemon',
    'fortress_double@2', 'defense_log_analysis>fast_defense_log', 'defense_bandwidth_reuse>defense_resource_rebuild',
    'rate_limit@2', 'syn_ack_shield@2', 'phalanx_wall>phalanx_hold', 'air_gap@2', 'fortress_double',
    'shield_slam>slam_quake', 'defense_log_analysis@2', 'defense_bandwidth_reuse', 'fortress_double@2',
    'shield_lance>shield_lance_sharp', 'air_gap', 'rate_limit', 'syn_ack_shield',
  ], 'defense_chip'),
  blue_counter: blueBuild('blue_counter', 'B カウンター型', ['autonomous_interception', 'intercept_stance', 'counter_discharge'], [
    'autonomous_interception>intercept_energy_reactor', 'intercept_stance>intercept_resource_recovery', 'active_honeypot>ah_needle',
    'counter_signal@2', 'counter_discharge>cd_nova', 'siege_plate@2', 'mirror_wall>mirror_wall_spike', 'xss_reflect@2',
    'defense_log_analysis>fast_defense_log', 'counter_intel@2', 'defense_bandwidth_reuse', 'intercept_stance>high_output_intercept',
    'counter_signal', 'counter_discharge@2', 'siege_plate', 'mirror_wall>mirror_wall_spike', 'xss_reflect',
    'defense_log_analysis@2', 'counter_intel', 'intercept_stance@2',
  ], 'thorn_daemon'),
  blue_reactor: blueBuild('blue_reactor', 'C 防壁消費型', ['firewall_cycle_reactor', 'compressed_firewall_cannon', 'defense_bandwidth_reuse'], [
    'firewall_cycle_reactor>perpetual_firewall_cycle', 'compressed_firewall_cannon>hypercompressed_piercer',
    'defense_bandwidth_reuse>defense_resource_rebuild', 'defense_log_analysis>integrated_defense_analysis',
    'aegis_core@2', 'fortress_double@2', 'shield_slam>slam_overdrive', 'phalanx_wall@2', 'recovery_wall>recovery_wall_triage',
    'isolation_field>isolation_field_shield', 'compressed_firewall_cannon>wide_firewall_blast', 'fortress_double',
    'defense_bandwidth_reuse>efficient_bandwidth_conversion', 'defense_log_analysis@2', 'aegis_core', 'fortress_double@2',
    'shield_slam>slam_overdrive', 'phalanx_wall', 'isolation_field@2', 'compressed_firewall_cannon@2',
  ], 'defense_chip'),
  blue_hunting: blueBuild('blue_hunting', 'D 脅威ハンティング型', ['integrated_soc', 'camouflage_mirror_node', 'account_ban'], [
    'integrated_soc>wide_threat_center', 'threat_intel@2', 'camouflage_mirror_node>backtrace_mirror_node',
    'active_honeypot>ah_fortress', 'account_ban@2', 'packet_capture@2', 'log_correlation@2', 'ioc_share@2',
    'tracking_beacon@2', 'threat_lookup@2', 'defense_bandwidth_reuse', 'camouflage_mirror_node>multi_camouflage_server',
    'packet_capture', 'account_ban>ban_permanent', 'log_correlation', 'ioc_share', 'tracking_beacon',
    'threat_lookup', 'camouflage_mirror_node@2', 'packet_capture@2',
  ], 'weak_scanner'),
  blue_control: blueBuild('blue_control', 'E 制圧・弱体化型', ['absolute_isolation_protocol', 'sanction_packet', 'zero_trust_audit'], [
    'absolute_isolation_protocol>complete_suppression_judgment', 'sanction_packet>privileged_sanction', 'zero_trust_audit@2',
    'sentinel_protocol@2', 'ransom_lock@2', 'rate_limit@2', 'isolation_field>isolation_field_wired', 'quarantine_zone@2',
    'defense_bandwidth_reuse>defense_resource_rebuild', 'defense_log_analysis>fast_defense_log', 'sanction_packet>wide_sanction_packet',
    'zero_trust_audit>zta_lockdown', 'sentinel_protocol', 'ransom_lock', 'rate_limit', 'isolation_field@2',
    'quarantine_zone', 'defense_bandwidth_reuse', 'defense_log_analysis@2', 'sanction_packet@2',
  ], 'weak_scanner'),
  assault: {
    id: 'assault',
    team: 'balanced',
    name: 'A 強襲演算型',
    core: ['zeroday_offensive', 'kernel_overload', 'script_auto', 'overvolt', 'burst_budget'],
    stages: {
      early: {
        cards: [
          'ssh_brute', 'ssh_brute', 'ssh_brute', 'firewall', 'firewall', 'firewall',
          'strike_protocol', 'zeroday_offensive', 'kernel_overload', 'script_auto', 'overvolt', 'burst_budget',
        ],
        relics: ['tactical_processor'],
      },
      mid: {
        cards: [
          'ssh_brute', 'ssh_brute', 'ssh_brute', 'firewall', 'firewall', 'firewall',
          'strike_protocol', 'zeroday_offensive@2', 'kernel_overload', 'script_auto@2', 'overvolt@2', 'burst_budget',
          'hybrid_cloud', 'packet_burst', 'graceful_shutdown',
        ],
        relics: ['tactical_processor', 'overclock_bus'],
      },
      complete: {
        cards: [
          'ssh_brute', 'ssh_brute', 'firewall', 'firewall', 'firewall',
          'strike_protocol>strike_protocol_wide', 'zeroday_offensive>offensive_wide', 'zeroday_offensive@2',
          'kernel_overload>overload_collapse', 'script_auto>auto_parallel', 'script_auto@2', 'overvolt>ov_surge',
          'burst_budget>burst_budget_brief', 'hybrid_cloud>hybrid_burst', 'packet_burst@2', 'graceful_shutdown@2',
          'quantum_decrypt@2', 'microservice', 'route_switch', 'shield_protocol',
        ],
        relics: ['tactical_processor', 'overclock_bus', 'weak_scanner'],
      },
    },
  },
  tactical: {
    id: 'tactical',
    team: 'balanced',
    name: 'B 戦術防衛型',
    core: ['multilayer_inspect', 'defense_reverse', 'emergency_reserve', 'adaptive_security', 'fallback_protocol', 'full_stack'],
    stages: {
      early: {
        cards: [
          'ssh_brute', 'ssh_brute', 'ssh_brute', 'firewall', 'firewall', 'firewall',
          'shield_protocol', 'multilayer_inspect', 'defense_reverse', 'emergency_reserve', 'adaptive_security', 'log_tamper',
        ],
        relics: ['tactical_processor'],
      },
      mid: {
        cards: [
          'ssh_brute', 'ssh_brute', 'ssh_brute', 'firewall', 'firewall', 'firewall',
          'shield_protocol', 'multilayer_inspect@2', 'multilayer_inspect', 'defense_reverse@2', 'emergency_reserve',
          'adaptive_security', 'log_tamper@2', 'fallback_protocol', 'load_balancer',
        ],
        relics: ['tactical_processor', 'encrypted_vpn'],
      },
      complete: {
        cards: [
          'ssh_brute', 'ssh_brute', 'firewall', 'firewall', 'firewall',
          'shield_protocol>shield_protocol_trap', 'multilayer_inspect>inspect_deep', 'multilayer_inspect@2',
          'defense_reverse>reverse_pierce', 'defense_reverse@2', 'emergency_reserve>reserve_line',
          'adaptive_security>adaptive_tactical', 'log_tamper>log_purge', 'fallback_protocol>fallback_protocol_cascade',
          'full_stack>fullstack_back', 'load_balancer@2', 'checkpoint_buffer@2', 'strike_protocol', 'route_switch',
          'emergency_reserve',
        ],
        relics: ['tactical_processor', 'encrypted_vpn', 'thorn_daemon'],
      },
    },
  },
  autonomous: {
    id: 'autonomous',
    team: 'balanced',
    name: 'C 自律演算型',
    core: ['process_preanalysis', 'distributed_compute', 'daemon_overseer', 'root_hypervisor', 'backdoor', 'cron_daemon'],
    stages: {
      early: {
        cards: [
          'ssh_brute', 'ssh_brute', 'ssh_brute', 'firewall', 'firewall', 'firewall',
          'scan_protocol', 'process_preanalysis', 'distributed_compute', 'daemon_overseer', 'cron_daemon', 'backdoor',
        ],
        relics: ['tactical_processor'],
      },
      mid: {
        cards: [
          'ssh_brute', 'ssh_brute', 'ssh_brute', 'firewall', 'firewall', 'firewall',
          'scan_protocol', 'process_preanalysis@2', 'process_preanalysis', 'distributed_compute', 'daemon_overseer@2',
          'cron_daemon@2', 'backdoor', 'root_hypervisor', 'job_scheduler',
        ],
        relics: ['tactical_processor', 'packet_cache'],
      },
      complete: {
        cards: [
          'ssh_brute', 'ssh_brute', 'firewall', 'firewall', 'firewall',
          'scan_protocol>scan_protocol_deep', 'process_preanalysis>preanalysis_parallel', 'process_preanalysis@2',
          'distributed_compute>distributed_cluster', 'daemon_overseer>overseer_boot', 'cron_daemon>cron_overdrive',
          'backdoor>bd_root', 'root_hypervisor>hv_kernel', 'job_scheduler@2', 'daemon_orchestrator@2',
          'capacity_plan@2', 'buffer_restore@2', 'shield_protocol', 'strike_protocol', 'distributed_compute',
        ],
        relics: ['tactical_processor', 'packet_cache', 'zero_trust_key'],
      },
    },
  },
  trinity: {
    id: 'trinity',
    team: 'balanced',
    name: 'D 三位一体型',
    core: ['dynamic_protocol', 'trinity_protocol', 'hot_swap', 'microservice', 'scan_protocol', 'shield_protocol', 'strike_protocol'],
    stages: {
      early: {
        cards: [
          'ssh_brute', 'ssh_brute', 'ssh_brute', 'firewall', 'firewall', 'firewall',
          'strike_protocol', 'shield_protocol', 'scan_protocol', 'dynamic_protocol', 'trinity_protocol', 'microservice',
        ],
        relics: ['tactical_processor'],
      },
      mid: {
        cards: [
          'ssh_brute', 'ssh_brute', 'firewall', 'firewall', 'firewall',
          'strike_protocol@2', 'shield_protocol@2', 'scan_protocol', 'dynamic_protocol@2', 'trinity_protocol',
          'microservice@2', 'hot_swap', 'protocol_renegotiate', 'log_tamper', 'route_switch',
        ],
        relics: ['tactical_processor', 'adaptive_filter'],
      },
      complete: {
        cards: [
          'ssh_brute', 'ssh_brute', 'firewall', 'firewall',
          'strike_protocol>strike_protocol_relink', 'shield_protocol>shield_protocol_relink',
          'scan_protocol>scan_protocol_relink', 'dynamic_protocol>dynamic_full', 'trinity_protocol>trinity_omega',
          'microservice>ms_scale', 'microservice@2', 'hot_swap>hot_swap_light', 'protocol_renegotiate@2',
          'log_tamper>log_ghost', 'route_switch@2', 'load_balancer@2', 'adaptive_packet@2', 'version_control@2',
          'pipeline_loop@2', 'config_sync',
        ],
        relics: ['tactical_processor', 'adaptive_filter', 'overclock_bus'],
      },
    },
  },
  // ---------- レッド(カード調整 Phase 3) ----------
  red_privilege: {
    id: 'red_privilege',
    team: 'red_team',
    name: 'A 権限・瞬間火力型',
    core: ['privilege_assault', 'sudo', 'brute_force', 'breach_window', 'kernel_takeover', 'crit_injection', 'zero_day'],
    stages: {
      early: {
        cards: [
          'ssh_brute', 'ssh_brute', 'ssh_brute', 'firewall', 'firewall', 'firewall',
          'sudo', 'privilege_assault', 'brute_force', 'breach_window', 'kernel_takeover', 'log_wipe',
        ],
        relics: ['privilege_escalation'],
      },
      mid: {
        cards: [
          'ssh_brute', 'ssh_brute', 'ssh_brute', 'firewall', 'firewall', 'firewall',
          'sudo', 'privilege_assault@2', 'brute_force', 'breach_window@2', 'kernel_takeover', 'crit_injection', 'zero_day',
          'log_wipe@2', 'chain_finisher',
        ],
        relics: ['privilege_escalation', 'auto_scraper'],
      },
      complete: {
        cards: [
          'ssh_brute', 'ssh_brute', 'firewall', 'firewall',
          'sudo>sudo_su', 'privilege_assault>privilege_defense', 'privilege_assault>privilege_supreme', 'privilege_assault@2',
          'brute_force>bf_parallel', 'breach_window>breach_window_solo', 'breach_window@2', 'kernel_takeover>kt_strike',
          'crit_injection>crit_double', 'zero_day>zd_rce', 'log_wipe>wipe_full', 'chain_finisher>chain_finisher_heavy',
          'target_queue>target_queue_precise', 'ai_fuzzer@2', 'port_knock@2', 'fuzz_probe@2',
        ],
        relics: ['privilege_escalation', 'auto_scraper', 'overclock_bus'],
      },
    },
  },
  red_combo: {
    id: 'red_combo',
    team: 'red_team',
    name: 'B 連撃特化型',
    core: ['fuzz_probe', 'rapid_entry', 'overclock_strike', 'botnet_swarm', 'chain_buffer', 'offensive_wall', 'hyper_combo'],
    stages: {
      early: {
        cards: [
          'ssh_brute', 'ssh_brute', 'ssh_brute', 'firewall', 'firewall', 'firewall',
          'fuzz_probe', 'rapid_entry', 'overclock_strike', 'chain_buffer', 'offensive_wall', 'hyper_combo',
        ],
        relics: ['privilege_escalation'],
      },
      mid: {
        cards: [
          'ssh_brute', 'ssh_brute', 'ssh_brute', 'firewall', 'firewall', 'firewall',
          'fuzz_probe@2', 'rapid_entry@2', 'overclock_strike', 'botnet_swarm', 'chain_buffer@2', 'offensive_wall', 'hyper_combo',
          'port_knock', 'crossfire',
        ],
        relics: ['privilege_escalation', 'auto_scraper'],
      },
      complete: {
        cards: [
          'ssh_brute', 'ssh_brute', 'firewall', 'firewall',
          'fuzz_probe>fuzz_guided', 'fuzz_probe@2', 'rapid_entry>rapid_entry_triple', 'overclock_strike>oc_triple',
          'botnet_swarm>swarm_mirai', 'chain_buffer>buffer_cycle', 'offensive_wall>wall_fortress', 'offensive_wall@2',
          'hyper_combo>combo_rapid', 'port_knock>knock_sequence', 'crossfire>crossfire_spread', 'payload_drop>payload_stage',
          'crit_injection', 'target_queue@2', 'ai_fuzzer', 'sudo',
        ],
        relics: ['privilege_escalation', 'auto_scraper', 'overclock_bus'],
      },
    },
  },
  red_berserk: {
    id: 'red_berserk',
    team: 'red_team',
    name: 'C 自傷・狂戦士型',
    core: ['blood_barrier', 'damage_limiter', 'crimson_reactor', 'line_burnout', 'blood_clock', 'desperate_breach', 'stim_script', 'crimson_siphon'],
    stages: {
      early: {
        cards: [
          'ssh_brute', 'ssh_brute', 'ssh_brute', 'firewall', 'firewall', 'firewall',
          'blood_barrier', 'damage_limiter', 'crimson_reactor', 'line_burnout', 'blood_clock', 'stim_script',
        ],
        relics: ['privilege_escalation'],
      },
      mid: {
        cards: [
          'ssh_brute', 'ssh_brute', 'ssh_brute', 'firewall', 'firewall',
          'blood_barrier@2', 'damage_limiter@2', 'crimson_reactor', 'line_burnout', 'blood_clock@2', 'desperate_breach',
          'stim_script@2', 'crimson_siphon', 'payload_drop', 'overclock_strike',
        ],
        relics: ['privilege_escalation', 'encrypted_vpn'],
      },
      complete: {
        cards: [
          'ssh_brute', 'ssh_brute', 'firewall', 'firewall',
          'blood_barrier>blood_armor', 'blood_barrier>blood_cycle', 'damage_limiter>limiter_release', 'damage_limiter>limiter_convert',
          'damage_limiter@2', 'crimson_reactor>reactor_eternal', 'line_burnout>burnout_max', 'blood_clock>bc_berserk',
          'desperate_breach>db_reckless', 'stim_script>stim_combat', 'crimson_siphon>cs_vamp', 'payload_drop>payload_bunker',
          'overclock_strike>oc_triple', 'kernel_panic', 'war_dialing@2', 'sudo',
        ],
        relics: ['privilege_escalation', 'encrypted_vpn', 'overclock_bus'],
      },
    },
  },
  red_execute: {
    id: 'red_execute',
    team: 'red_team',
    name: 'D 処刑・撃破連鎖型',
    core: ['terminal_mark', 'process_kill', 'death_chain', 'overkill_protocol', 'exploit_kit', 'expose_route'],
    stages: {
      early: {
        cards: [
          'ssh_brute', 'ssh_brute', 'ssh_brute', 'firewall', 'firewall', 'firewall',
          'terminal_mark', 'process_kill', 'death_chain', 'overkill_protocol', 'exploit_kit', 'expose_route',
        ],
        relics: ['privilege_escalation'],
      },
      mid: {
        cards: [
          'ssh_brute', 'ssh_brute', 'ssh_brute', 'firewall', 'firewall',
          'terminal_mark@2', 'terminal_mark', 'process_kill@2', 'death_chain', 'overkill_protocol', 'exploit_kit@2',
          'expose_route@2', 'crossfire', 'railgun_exploit', 'log_wipe',
        ],
        relics: ['privilege_escalation', 'weak_scanner'],
      },
      complete: {
        cards: [
          'ssh_brute', 'ssh_brute', 'firewall', 'firewall',
          'terminal_mark>mark_lethal', 'terminal_mark>mark_instant', 'process_kill>kill_fatal', 'process_kill@2',
          'death_chain>chain_annihilate', 'overkill_protocol>overkill_pierce', 'overkill_protocol>overkill_chain',
          'exploit_kit>kit_bundle', 'expose_route>expose_route_persist', 'crossfire>crossfire_pierce',
          'railgun_exploit>rg_headshot', 'log_wipe@2', 'crimson_siphon', 'sudo', 'botnet_swarm', 'target_queue',
        ],
        relics: ['privilege_escalation', 'weak_scanner', 'auto_scraper'],
      },
    },
  },
};

/** 全テスト用デッキの構築(標準侵入者とレッド) */
export const TEST_BUILD_IDS = Object.keys(STANDARD_BUILDS) as StandardBuildId[];
/** 標準侵入者の構築(カード調整 Phase 2) */
export const STANDARD_BUILD_IDS = TEST_BUILD_IDS.filter((id) => STANDARD_BUILDS[id].team === 'balanced');
/** レッドの構築(カード調整 Phase 3) */
export const RED_BUILD_IDS = TEST_BUILD_IDS.filter((id) => STANDARD_BUILDS[id].team === 'red_team');

/** そのキャラで選べるテスト用デッキの構築 */
export function buildIdsForTeam(team: LoadoutId): StandardBuildId[] {
  return TEST_BUILD_IDS.filter((id) => STANDARD_BUILDS[id].team === team);
}

/** 'id' / 'id@2' / 'id>branchId' を読む。カードや進化先が無ければ例外 */
export function parseBuildEntry(entry: string): Pick<CardInstance, 'defId' | 'level' | 'xp' | 'branchId'> {
  const [head, branchId] = entry.split('>');
  const [defId, levelText] = head.split('@');
  const def = CARD_DEFINITIONS[defId];
  if (!def) throw new Error(`テスト用デッキに無いカード: ${entry}`);
  if (branchId) {
    if (!def.branches.some((branch) => branch.id === branchId)) throw new Error(`テスト用デッキの進化先が無い: ${entry}`);
    return { defId, level: 3, xp: XP_TO_LV3, branchId };
  }
  if (levelText === '2') return { defId, level: 2, xp: XP_TO_LV2 };
  if (levelText !== undefined) throw new Error(`テスト用デッキのレベル指定が不正: ${entry}`);
  return { defId, level: 1, xp: 0 };
}

export function createStandardBuildDeck(buildId: StandardBuildId, stage: StandardBuildStage): CardInstance[] {
  return STANDARD_BUILDS[buildId].stages[stage].cards.map((entry, index) => ({ uid: `c${index + 1}`, ...parseBuildEntry(entry) }));
}

/** プレビューのデッキ選択の値('build:assault:early' など) */
export function standardBuildPresetValue(buildId: StandardBuildId, stage: StandardBuildStage): string {
  return `build:${buildId}:${stage}`;
}

export function parseStandardBuildPreset(value: string): { buildId: StandardBuildId; stage: StandardBuildStage } | undefined {
  const [prefix, buildId, stage] = value.split(':');
  if (prefix !== 'build') return undefined;
  if (!TEST_BUILD_IDS.includes(buildId as StandardBuildId)) return undefined;
  if (!STANDARD_BUILD_STAGES.includes(stage as StandardBuildStage)) return undefined;
  return { buildId: buildId as StandardBuildId, stage: stage as StandardBuildStage };
}
