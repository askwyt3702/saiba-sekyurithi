import { ENEMY_DEFINITIONS } from '../../game/deckbattle/enemies';
import type { LoadoutId } from '../../game/deckbattle/types';

const ENEMY_IMAGE_MODULES = import.meta.glob<string>(
  '../../assets/enemies/*.{webp,png,jpg}',
  { eager: true, import: 'default' },
);

const ENEMY_IMAGE_BY_ID: Record<string, string> = {};
for (const [path, url] of Object.entries(ENEMY_IMAGE_MODULES)) {
  const match = path.match(/\/([^/]+)\.(?:webp|png|jpg)$/i);
  if (match) {
    ENEMY_IMAGE_BY_ID[match[1]] = url;
  }
}

// チーム別・セキュリティレベル別の専用ボス姿を適用する中枢ボス枠
const TEAM_VARIANT_BOSS_IDS = new Set(['argus', 'argus_tutorial', 'nexus', 'omega']);

export function resolveEnemyImage(
  defId: string,
  phase: 1 | 2,
  loadoutId?: LoadoutId,
  securityLevel = 0,
): string | undefined {
  const baseId =
    defId === 'argus_tutorial'
      ? 'argus'
      : defId === 'scanner_tutorial'
        ? 'scanner_bot'
        : defId;
  if (loadoutId && TEAM_VARIANT_BOSS_IDS.has(defId)) {
    const highTier = securityLevel >= 3;
    if (highTier && ENEMY_IMAGE_BY_ID[`boss_${loadoutId}_high`]) {
      return ENEMY_IMAGE_BY_ID[`boss_${loadoutId}_high`];
    }
    if (ENEMY_IMAGE_BY_ID[`boss_${loadoutId}`]) {
      return ENEMY_IMAGE_BY_ID[`boss_${loadoutId}`];
    }
  }
  if (phase === 2 && ENEMY_IMAGE_BY_ID[`${baseId}_phase2`]) {
    return ENEMY_IMAGE_BY_ID[`${baseId}_phase2`];
  }
  return ENEMY_IMAGE_BY_ID[baseId];
}

export function hasEnemyArtwork(defId: string, loadoutId?: LoadoutId, securityLevel = 0): boolean {
  return Boolean(resolveEnemyImage(defId, 1, loadoutId, securityLevel));
}

export type EnemyVisualTier = 'minion' | 'normal' | 'elite' | 'boss';

const MINION_ENEMY_IDS = new Set([
  'hive_drone',
  'replicator_clone',
  'repair_node',
  'null_swarm',
  'restore_daemon',
  'cerberus_guard',
  'cerberus_relay',
]);

const BOSS_ENEMY_IDS = new Set([
  'argus',
  'argus_tutorial',
  'aegis_omega',
  'hydra_net',
  'cerberus',
  'phantom',
  'leviathan',
  'mirage',
  'nexus',
  'omega',
  'abyss',
  'paradox_alpha',
  'paradox_beta',
]);

const ELITE_ENEMY_IDS = new Set([
  'zero_trust_gate',
  'overdrive',
  'breaker',
  'trapper',
  'hive',
  'reflector',
  'parasite',
  'chronos',
  'replicator',
  'guardian_proxy',
  'mirror_daemon',
  'timekeeper',
  'adapt',
  'judgement',
  'null_overseer',
  'phoenix',
  'archive_guardian',
  'pandemic',
]);

export function getEnemyVisualTier(defId: string): EnemyVisualTier {
  if (MINION_ENEMY_IDS.has(defId)) return 'minion';
  if (BOSS_ENEMY_IDS.has(defId)) return 'boss';
  if (ELITE_ENEMY_IDS.has(defId)) return 'elite';
  if (ENEMY_DEFINITIONS[defId]?.phase2) return 'boss';
  return 'normal';
}
