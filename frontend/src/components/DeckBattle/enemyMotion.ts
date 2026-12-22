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

/** 攻撃以外の行動の動き。防御は構える、強化は伸び上がる、妨害(検知・ノイズ)はプレイヤーへ電波を飛ばす。全員共通 */
export const ENEMY_ACTION_MOTION: Record<string, 'guard' | 'buff' | 'jam'> = {
  block: 'guard',
  buff: 'buff',
  detect: 'jam',
  noise: 'jam',
};

export function enemyActionMotionClass(kind: string | undefined): string {
  const motion = kind ? ENEMY_ACTION_MOTION[kind] : undefined;
  return motion ? `db-enemy__model--${motion}` : '';
}

import { getEnemyVisualTier, type EnemyVisualTier } from './enemyArtworkMeta';
import type { EnemyActionKind, EnemyState, LoadoutId } from '../../game/deckbattle/types';

export type EnemyMotionKind =
  | 'shield_bash'
  | 'slash'
  | 'drill_slam'
  | 'bite'
  | 'swoop'
  | 'lightning'
  | 'shards'
  | 'needles'
  | 'gravity'
  | 'clockwork'
  | 'swarm'
  | 'optic_beam';

export type EnemyMotionStage = 'windup' | 'release' | 'impact';

export interface EnemyMotionPalette {
  core: string;
  edge: string;
  shade: string;
  glow: string;
}

export interface EnemyMotionTiming {
  release: number;
  impact: number;
  tail: number;
  multiRelease: number;
  multiFlight: number;
}

export interface EnemyMotionFrame {
  id: number;
  enemyUid: string;
  kind: EnemyMotionKind;
  variant?: string;
  stage: EnemyMotionStage;
  hit: number;
  hits: number;
  last: boolean;
  heavy: boolean;
  blocked: boolean;
  palette: EnemyMotionPalette;
}

export const ENEMY_MOTION_TIMING: Record<EnemyMotionKind, EnemyMotionTiming> = {
  shield_bash: { release: 145, impact: 265, tail: 250, multiRelease: 60, multiFlight: 105 },
  slash: { release: 115, impact: 225, tail: 230, multiRelease: 50, multiFlight: 95 },
  drill_slam: { release: 155, impact: 285, tail: 270, multiRelease: 65, multiFlight: 105 },
  bite: { release: 120, impact: 235, tail: 240, multiRelease: 55, multiFlight: 95 },
  swoop: { release: 125, impact: 240, tail: 235, multiRelease: 50, multiFlight: 95 },
  lightning: { release: 100, impact: 210, tail: 230, multiRelease: 50, multiFlight: 90 },
  shards: { release: 115, impact: 230, tail: 225, multiRelease: 50, multiFlight: 95 },
  needles: { release: 120, impact: 245, tail: 245, multiRelease: 55, multiFlight: 100 },
  gravity: { release: 165, impact: 310, tail: 290, multiRelease: 65, multiFlight: 105 },
  clockwork: { release: 145, impact: 275, tail: 260, multiRelease: 60, multiFlight: 105 },
  swarm: { release: 105, impact: 220, tail: 220, multiRelease: 50, multiFlight: 95 },
  optic_beam: { release: 130, impact: 255, tail: 240, multiRelease: 55, multiFlight: 100 },
};

const TEAM_VARIANT_BOSS_IDS = new Set(['argus', 'argus_tutorial', 'nexus', 'omega']);

const SHIELD_SPECS: Record<string, EnemyMotionPalette> = {
  proxy_wall: { core: '#fef3c7', edge: '#f59e0b', shade: '#78350f', glow: '#38bdf8' },
  bulwark: { core: '#e0f2fe', edge: '#38bdf8', shade: '#0c4a6e', glow: '#7dd3fc' },
  black_wall: { core: '#fae8ff', edge: '#c084fc', shade: '#3b0764', glow: '#e879f9' },
  firewall_ai: { core: '#e0f2fe', edge: '#22d3ee', shade: '#0c4a6e', glow: '#38bdf8' },
  archive_guardian: { core: '#fef9c3', edge: '#eab308', shade: '#713f12', glow: '#fde047' },
  paradox_beta: { core: '#f5f3ff', edge: '#a78bfa', shade: '#312e81', glow: '#60a5fa' },
  aegis_omega: { core: '#e0f2fe', edge: '#38bdf8', shade: '#0c4a6e', glow: '#fb923c' },
  cerberus_guard: { core: '#ffe4e6', edge: '#fb7185', shade: '#7f1d1d', glow: '#94a3b8' },
};

const SLASH_SPECS: Record<string, { palette: EnemyMotionPalette; variant?: string }> = {
  brute_rusher: { palette: { core: '#fff7ed', edge: '#f97316', shade: '#7c2d12', glow: '#fb923c' } },
  phantom: { palette: { core: '#ffe4e6', edge: '#ff3b5c', shade: '#4c0519', glow: '#c084fc' }, variant: 'shadow' },
  guardian_proxy: { palette: { core: '#ffe4e6', edge: '#f43f5e', shade: '#7f1d1d', glow: '#38bdf8' } },
  paradox_alpha: { palette: { core: '#ffe4e6', edge: '#ff2a55', shade: '#7f1d1d', glow: '#fb7185' }, variant: 'spear' },
};

const DRILL_SPECS: Record<string, EnemyMotionPalette> = {
  breaker: { core: '#fef3c7', edge: '#f59e0b', shade: '#78350f', glow: '#fb923c' },
};

const BITE_SPECS: Record<string, EnemyMotionPalette> = {
  cerberus: { core: '#ffe4e6', edge: '#ef4444', shade: '#7f1d1d', glow: '#fb7185' },
  leviathan: { core: '#ccfbf1', edge: '#2dd4bf', shade: '#115e59', glow: '#22d3ee' },
  hydra_net: { core: '#d1fae5', edge: '#34d399', shade: '#064e3b', glow: '#a855f7' },
  patch_drone: { core: '#d1fae5', edge: '#34d399', shade: '#065f46', glow: '#5eead4' },
};

const SWOOP_SPECS: Record<string, EnemyMotionPalette> = {
  phoenix: { core: '#fef08a', edge: '#f97316', shade: '#7c2d12', glow: '#ef4444' },
  overdrive: { core: '#fef3c7', edge: '#fb923c', shade: '#7c2d12', glow: '#fbbf24' },
};

const LIGHTNING_SPECS: Record<string, EnemyMotionPalette> = {
  packet_jammer: { core: '#fae8ff', edge: '#c084fc', shade: '#3b0764', glow: '#e879f9' },
  trapper: { core: '#fef3c7', edge: '#fbbf24', shade: '#78350f', glow: '#c084fc' },
};

const SHARDS_SPECS: Record<string, EnemyMotionPalette> = {
  mirage: { core: '#ffffff', edge: '#67e8f9', shade: '#164e63', glow: '#f472b6' },
  reflector: { core: '#f0f9ff', edge: '#7dd3fc', shade: '#0c4a6e', glow: '#e0f2fe' },
  mirror_daemon: { core: '#f0f9ff', edge: '#22d3ee', shade: '#164e63', glow: '#e879f9' },
  adapt: { core: '#ecfeff', edge: '#22d3ee', shade: '#164e63', glow: '#fbbf24' },
};

const NEEDLES_SPECS: Record<string, EnemyMotionPalette> = {
  pandemic: { core: '#ecfccb', edge: '#84cc16', shade: '#14532d', glow: '#4ade80' },
  parasite: { core: '#dcfce7', edge: '#4ade80', shade: '#14532d', glow: '#86efac' },
  corruptor: { core: '#fae8ff', edge: '#c084fc', shade: '#3b0764', glow: '#a3e635' },
  null_swarm: { core: '#f3e8ff', edge: '#a855f7', shade: '#3b0764', glow: '#4ade80' },
};

const GRAVITY_SPECS: Record<string, EnemyMotionPalette> = {
  abyss: { core: '#fae8ff', edge: '#c084fc', shade: '#1e0530', glow: '#ff2a55' },
  null_overseer: { core: '#f3e8ff', edge: '#a855f7', shade: '#1e0530', glow: '#e879f9' },
  null_process: { core: '#f3e8ff', edge: '#8b5cf6', shade: '#2e1065', glow: '#c084fc' },
};

const CLOCKWORK_SPECS: Record<string, EnemyMotionPalette> = {
  chronos: { core: '#fef3c7', edge: '#eab308', shade: '#713f12', glow: '#38bdf8' },
};

const SWARM_SPECS: Record<string, { palette: EnemyMotionPalette; variant?: string }> = {
  executioner: { palette: { core: '#fee2e2', edge: '#ef4444', shade: '#7f1d1d', glow: '#fb923c' }, variant: 'shells' },
  ids_sensor: { palette: { core: '#fce7f3', edge: '#f43f5e', shade: '#4c0519', glow: '#e879f9' } },
  hive: { palette: { core: '#d1fae5', edge: '#34d399', shade: '#064e3b', glow: '#6ee7b7' }, variant: 'drones' },
  hive_drone: { palette: { core: '#d1fae5', edge: '#34d399', shade: '#064e3b', glow: '#6ee7b7' }, variant: 'drones' },
  replicator: { palette: { core: '#e0f2fe', edge: '#38bdf8', shade: '#0c4a6e', glow: '#818cf8' } },
  replicator_clone: { palette: { core: '#e0f2fe', edge: '#38bdf8', shade: '#0c4a6e', glow: '#818cf8' } },
  cerberus_relay: { palette: { core: '#ccfbf1', edge: '#2dd4bf', shade: '#115e59', glow: '#38bdf8' } },
  repair_node: { palette: { core: '#ccfbf1', edge: '#2dd4bf', shade: '#115e59', glow: '#38bdf8' } },
  restore_daemon: { palette: { core: '#ccfbf1', edge: '#2dd4bf', shade: '#115e59', glow: '#38bdf8' } },
};

const OPTIC_BEAM_SPECS: Record<string, { palette: EnemyMotionPalette; variant?: string }> = {
  scanner_bot: { palette: { core: '#ffe4e6', edge: '#ff3b5c', shade: '#7f1d1d', glow: '#38bdf8' } },
  scanner_tutorial: { palette: { core: '#ffe4e6', edge: '#ff3b5c', shade: '#7f1d1d', glow: '#38bdf8' } },
  watcher: { palette: { core: '#ffe4e6', edge: '#ff3b5c', shade: '#7f1d1d', glow: '#38bdf8' } },
  zero_watcher: { palette: { core: '#ffe4e6', edge: '#ff3b5c', shade: '#7f1d1d', glow: '#38bdf8' } },
  timekeeper: { palette: { core: '#e0f9ff', edge: '#22d3ee', shade: '#164e63', glow: '#eab308' }, variant: 'twin' },
  zero_trust_gate: { palette: { core: '#fef08a', edge: '#ff2a55', shade: '#7f1d1d', glow: '#fbbf24' }, variant: 'gate' },
  judgement: { palette: { core: '#fef08a', edge: '#ff2a55', shade: '#7f1d1d', glow: '#fbbf24' }, variant: 'railgun' },
  argus: { palette: { core: '#fef08a', edge: '#ff3b5c', shade: '#7f1d1d', glow: '#fbbf24' }, variant: 'railgun' },
  argus_tutorial: { palette: { core: '#fef08a', edge: '#ff3b5c', shade: '#7f1d1d', glow: '#fbbf24' }, variant: 'railgun' },
  nexus: { palette: { core: '#fef9c3', edge: '#fde047', shade: '#713f12', glow: '#38bdf8' }, variant: 'railgun' },
  omega: { palette: { core: '#ffe4e6', edge: '#ff2a55', shade: '#7f1d1d', glow: '#fbbf24' }, variant: 'railgun' },
};

const TEAM_BOSS_SLASH: Record<LoadoutId, { palette: EnemyMotionPalette; variant?: string }> = {
  balanced: { palette: { core: '#e0f2fe', edge: '#38bdf8', shade: '#0c4a6e', glow: '#fde047' } },
  red_team: { palette: { core: '#ffe4e6', edge: '#ff2a55', shade: '#7f1d1d', glow: '#fb923c' } },
  blue_team: { palette: { core: '#e0f9ff', edge: '#38bdf8', shade: '#0c4a6e', glow: '#7dd3fc' }, variant: 'spear' },
  thermal_ops: { palette: { core: '#ecfccb', edge: '#4ade80', shade: '#14532d', glow: '#a855f7' }, variant: 'scythe' },
};

const DEFAULT_OPTIC: EnemyMotionPalette = {
  core: '#ffe4e6',
  edge: '#ff3b5c',
  shade: '#7f1d1d',
  glow: '#38bdf8',
};

function baseEnemyPalette(defId: string): EnemyMotionPalette {
  return (
    SHIELD_SPECS[defId] ??
    SLASH_SPECS[defId]?.palette ??
    DRILL_SPECS[defId] ??
    BITE_SPECS[defId] ??
    SWOOP_SPECS[defId] ??
    LIGHTNING_SPECS[defId] ??
    SHARDS_SPECS[defId] ??
    NEEDLES_SPECS[defId] ??
    GRAVITY_SPECS[defId] ??
    CLOCKWORK_SPECS[defId] ??
    SWARM_SPECS[defId]?.palette ??
    OPTIC_BEAM_SPECS[defId]?.palette ??
    DEFAULT_OPTIC
  );
}

export interface ClassifyEnemyMotionOptions {
  tier?: EnemyVisualTier;
  loadoutId?: LoadoutId;
}

export function classifyEnemyMotion(
  enemy: Pick<EnemyState, 'defId' | 'icon' | 'phase' | 'beast'>,
  event: Pick<EnemyActionKind, 'kind'> & { hits?: number; damage?: number; blocked?: number; label?: string },
  options: ClassifyEnemyMotionOptions | EnemyVisualTier = {},
): { kind: EnemyMotionKind; variant?: string; palette: EnemyMotionPalette; heavy: boolean } | undefined {
  if (enemy.beast) return undefined;
  if (event.kind !== 'attack' && event.kind !== 'detect' && event.kind !== 'noise') return undefined;

  const opts: ClassifyEnemyMotionOptions = typeof options === 'string' ? { tier: options } : options;
  const tier = opts.tier ?? getEnemyVisualTier(enemy.defId);
  const { defId, phase } = enemy;

  // Priority 1: Debuff / Noise / Detect actions
  if (event.kind === 'detect' || event.kind === 'noise') {
    if (GRAVITY_SPECS[defId]) {
      return { kind: 'gravity', palette: GRAVITY_SPECS[defId], heavy: true };
    }
    const palette = LIGHTNING_SPECS[defId] ?? (
      opts.loadoutId && TEAM_VARIANT_BOSS_IDS.has(defId)
        ? TEAM_BOSS_SLASH[opts.loadoutId].palette
        : baseEnemyPalette(defId)
    );
    return { kind: 'lightning', palette, heavy: tier === 'boss' || tier === 'elite' || phase >= 2 };
  }

  // Priority 2: Team-variant central bosses (matching boss_<loadoutId>.webp weapon sprite)
  if (opts.loadoutId && TEAM_VARIANT_BOSS_IDS.has(defId)) {
    const teamSpec = TEAM_BOSS_SLASH[opts.loadoutId];
    return {
      kind: 'slash',
      variant: teamSpec.variant,
      palette: teamSpec.palette,
      heavy: true,
    };
  }

  const label = event.label ?? '';
  let kind: EnemyMotionKind;
  let variant: string | undefined;
  let palette: EnemyMotionPalette;

  // Priority 3: True visual/weapon identity of the enemy (preserved across single & multi-hit)
  if (SHIELD_SPECS[defId]) {
    kind = 'shield_bash';
    palette = SHIELD_SPECS[defId];
  } else if (SLASH_SPECS[defId]) {
    kind = 'slash';
    variant = SLASH_SPECS[defId].variant;
    palette = SLASH_SPECS[defId].palette;
  } else if (DRILL_SPECS[defId]) {
    kind = 'drill_slam';
    palette = DRILL_SPECS[defId];
  } else if (BITE_SPECS[defId]) {
    kind = 'bite';
    palette = BITE_SPECS[defId];
  } else if (SWOOP_SPECS[defId]) {
    kind = 'swoop';
    palette = SWOOP_SPECS[defId];
  } else if (LIGHTNING_SPECS[defId]) {
    kind = 'lightning';
    palette = LIGHTNING_SPECS[defId];
  } else if (SHARDS_SPECS[defId] || /模倣|反射/.test(label)) {
    kind = 'shards';
    palette = SHARDS_SPECS[defId] ?? SHARDS_SPECS.mirage;
  } else if (NEEDLES_SPECS[defId] || /侵食|汚染|ウイルス|パンデミック|寄生/.test(label)) {
    kind = 'needles';
    palette = NEEDLES_SPECS[defId] ?? NEEDLES_SPECS.pandemic;
  } else if (GRAVITY_SPECS[defId]) {
    kind = 'gravity';
    palette = GRAVITY_SPECS[defId];
  } else if (CLOCKWORK_SPECS[defId]) {
    kind = 'clockwork';
    palette = CLOCKWORK_SPECS[defId];
  } else if (SWARM_SPECS[defId]) {
    kind = 'swarm';
    variant = SWARM_SPECS[defId].variant;
    palette = SWARM_SPECS[defId].palette;
  } else if (OPTIC_BEAM_SPECS[defId]) {
    kind = 'optic_beam';
    variant = OPTIC_BEAM_SPECS[defId].variant;
    palette = OPTIC_BEAM_SPECS[defId].palette;
  } else if ((event.hits ?? 1) > 1) {
    kind = 'swarm';
    palette = DEFAULT_OPTIC;
  } else {
    kind = 'optic_beam';
    palette = DEFAULT_OPTIC;
  }

  // Enraged phase 2 intensifies boss/elite glow to crimson if non-specific
  if (phase >= 2 && kind === 'optic_beam' && variant === 'railgun') {
    palette = { ...palette, glow: '#ff2a55' };
  }

  const rawPower = (event.damage ?? 0) + (event.blocked ?? 0);
  const heavy =
    tier === 'boss' ||
    tier === 'elite' ||
    phase >= 2 ||
    kind === 'drill_slam' ||
    variant === 'railgun' ||
    rawPower >= 20;

  return { kind, variant, palette, heavy };
}
