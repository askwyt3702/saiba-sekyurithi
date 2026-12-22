/**
 * 敵の攻撃モーションの種類。敵ごとに見た目に合う動きを1つ決める。
 * 表に無い敵は「突進」になる(新しい敵を足したら、ここに1行足せば動きを変えられる)。
 * 禁断の敵(BEAST)は専用の動きがあるので、ここでは扱わない。
 */
export type EnemyAttackMotion = 'rush' | 'shoot' | 'slam' | 'wave' | 'blink';

export const ENEMY_ATTACK_MOTION: Record<string, EnemyAttackMotion> = {
  // 突進:体ごとぶつかってくる敵
  brute_rusher: 'rush', firewall_ai: 'rush', overdrive: 'rush', breaker: 'rush', executioner: 'rush',
  phoenix: 'rush', adapt: 'rush', leviathan: 'rush', replicator: 'rush', replicator_clone: 'rush',
  // 射撃:その場から撃つ、ドローン・センサー・監視系
  scanner_bot: 'shoot', scanner_tutorial: 'shoot', ids_sensor: 'shoot', patch_drone: 'shoot', watcher: 'shoot',
  zero_watcher: 'shoot', argus: 'shoot', argus_tutorial: 'shoot', chronos: 'shoot', timekeeper: 'shoot',
  judgement: 'shoot', cerberus_relay: 'shoot', hive_drone: 'shoot',
  // 叩きつけ:重い壁・要塞系
  proxy_wall: 'slam', bulwark: 'slam', guardian_proxy: 'slam', aegis_omega: 'slam', black_wall: 'slam',
  archive_guardian: 'slam', reflector: 'slam', cerberus: 'slam', cerberus_guard: 'slam',
  // 波動:妨害・感染・群体系
  packet_jammer: 'wave', null_process: 'wave', repair_node: 'wave', hydra_net: 'wave', hive: 'wave',
  null_swarm: 'wave', restore_daemon: 'wave', pandemic: 'wave', corruptor: 'wave', parasite: 'wave',
  trapper: 'wave', null_overseer: 'wave',
  // 瞬間移動:模倣・潜伏・境界を越えてくる系
  mirror_daemon: 'blink', zero_trust_gate: 'blink', phantom: 'blink', mirage: 'blink', abyss: 'blink',
  paradox_alpha: 'blink', paradox_beta: 'blink', omega: 'blink', nexus: 'blink',
};

export function enemyAttackMotion(defId: string): EnemyAttackMotion {
  return ENEMY_ATTACK_MOTION[defId] ?? 'rush';
}
