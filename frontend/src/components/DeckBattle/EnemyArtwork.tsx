// 敵・ボス専用のフルカラーサイバーベクターイラストコンポーネント。
// 待機浮遊・リング回転・監視AI ARGUS の第2形態(本気)ビジュアル変化まで備える。
import { memo, type ReactNode } from 'react';
import { ACT3_ELITE_DEFINITIONS } from '../../game/deckbattle/act3Elites';
import { ACT2_ELITE_DEFINITIONS, type Act2EliteState } from '../../game/deckbattle/act2Elites';
import { ACT1_ELITE_DEFINITIONS, type Act1EliteState } from '../../game/deckbattle/act1Elites';
import { GameIcon } from '../GameIcon/GameIcon';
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

function resolveEnemyImage(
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

interface EnemyArtworkProps {
  defId: string;
  phase?: 1 | 2;
  dead?: boolean;
  compact?: boolean;
  eliteState?: Act1EliteState;
  act2Elite?: Act2EliteState;
  loadoutId?: LoadoutId;
  securityLevel?: number;
}

function renderScannerBot(gradId: string): ReactNode {
  return (
    <g>
      <defs>
        <linearGradient id={`${gradId}-body`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="50%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <radialGradient id={`${gradId}-eye`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="45%" stopColor="#fb7185" />
          <stop offset="100%" stopColor="#9f1239" />
        </radialGradient>
      </defs>
      {/* スキャン光線コーン */}
      <polygon points="90,82 28,142 152,142" fill="#38bdf8" opacity="0.14" className="db-enemy-art__pulse" />
      <line x1="90" y1="82" x2="54" y2="138" stroke="#7dd3fc" strokeWidth="1" strokeDasharray="3 4" opacity="0.55" />
      <line x1="90" y1="82" x2="126" y2="138" stroke="#7dd3fc" strokeWidth="1" strokeDasharray="3 4" opacity="0.55" />
      {/* 左右スタビライザー翼 */}
      <polygon points="18,62 50,52 44,82 14,78" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
      <polygon points="162,62 130,52 136,82 166,78" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
      <line x1="22" y1="68" x2="42" y2="66" stroke="#22d3ee" strokeWidth="2" />
      <line x1="158" y1="68" x2="138" y2="66" stroke="#22d3ee" strokeWidth="2" />
      {/* 上部アンテナ */}
      <line x1="72" y1="36" x2="62" y2="16" stroke="#7dd3fc" strokeWidth="2.5" />
      <line x1="108" y1="36" x2="118" y2="16" stroke="#7dd3fc" strokeWidth="2.5" />
      <circle cx="62" cy="15" r="3.5" fill="#fb7185" className="db-enemy-art__pulse" />
      <circle cx="118" cy="15" r="3.5" fill="#38bdf8" className="db-enemy-art__pulse" />
      {/* メイン球体シャーシ */}
      <polygon
        points="62,34 118,34 136,60 128,96 106,112 74,112 52,96 44,60"
        fill={`url(#${gradId}-body)`}
        stroke="#38bdf8"
        strokeWidth="2.5"
      />
      <polygon points="70,42 110,42 122,62 116,88 64,88 58,62" fill="#091322" stroke="#0ea5e9" strokeWidth="1.5" />
      {/* 光学スキャナーアイ */}
      <circle cx="90" cy="68" r="22" fill="#020617" stroke="#fb7185" strokeWidth="2" />
      <circle cx="90" cy="68" r="16" fill="none" stroke="#38bdf8" strokeWidth="1.2" strokeDasharray="6 4" className="db-enemy-art__spin" />
      <circle cx="90" cy="68" r="10" fill={`url(#${gradId}-eye)`} />
      <circle cx="94" cy="64" r="3" fill="#ffffff" opacity="0.9" />
      {/* 下部スラスター */}
      <rect x="76" y="112" width="28" height="8" rx="3" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.5" />
      <polygon points="80,120 100,120 90,134" fill="#38bdf8" opacity="0.65" className="db-enemy-art__pulse" />
    </g>
  );
}

function renderIdsSensor(gradId: string): ReactNode {
  return (
    <g>
      <defs>
        <linearGradient id={`${gradId}-core`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#c084fc" />
          <stop offset="50%" stopColor="#311042" />
          <stop offset="100%" stopColor="#0f0718" />
        </linearGradient>
      </defs>
      {/* 外周レーダーリング */}
      <circle cx="90" cy="74" r="56" fill="none" stroke="#a855f7" strokeWidth="1.4" strokeDasharray="8 6" opacity="0.65" className="db-enemy-art__spin" />
      <circle cx="90" cy="74" r="44" fill="none" stroke="#f43f5e" strokeWidth="1.2" strokeDasharray="4 6" opacity="0.7" className="db-enemy-art__spin-rev" />
      {/* 4方向センサーノード */}
      <circle cx="90" cy="18" r="4" fill="#e879f9" />
      <circle cx="146" cy="74" r="4" fill="#fb7185" />
      <circle cx="90" cy="130" r="4" fill="#e879f9" />
      <circle cx="34" cy="74" r="4" fill="#fb7185" />
      {/* 菱形モノリス本体 */}
      <polygon
        points="90,22 140,74 90,126 40,74"
        fill={`url(#${gradId}-core)`}
        stroke="#e879f9"
        strokeWidth="2.5"
      />
      <polygon points="90,36 124,74 90,112 56,74" fill="#0d0516" stroke="#f43f5e" strokeWidth="1.8" />
      {/* 侵入検知アイ */}
      <path d="M 64 74 Q 90 50 116 74 Q 90 98 64 74 Z" fill="#1e0826" stroke="#fb7185" strokeWidth="2" />
      <circle cx="90" cy="74" r="10" fill="#f43f5e" className="db-enemy-art__pulse" />
      <rect x="88" y="66" width="4" height="16" rx="2" fill="#fef08a" />
      {/* 照準クロス */}
      <line x1="22" y1="74" x2="36" y2="74" stroke="#f43f5e" strokeWidth="2" />
      <line x1="144" y1="74" x2="158" y2="74" stroke="#f43f5e" strokeWidth="2" />
    </g>
  );
}

function renderFirewallAi(gradId: string): ReactNode {
  return (
    <g>
      <defs>
        <linearGradient id={`${gradId}-armor`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="35%" stopColor="#1e3a5f" />
          <stop offset="100%" stopColor="#081221" />
        </linearGradient>
      </defs>
      {/* 背面エネルギーパイロン */}
      <polygon points="20,40 42,26 48,108 24,96" fill="#0b1f38" stroke="#38bdf8" strokeWidth="2" />
      <polygon points="160,40 138,26 132,108 156,96" fill="#0b1f38" stroke="#38bdf8" strokeWidth="2" />
      <line x1="32" y1="42" x2="34" y2="92" stroke="#7dd3fc" strokeWidth="2.5" opacity="0.8" />
      <line x1="148" y1="42" x2="146" y2="92" stroke="#7dd3fc" strokeWidth="2.5" opacity="0.8" />
      {/* 重装甲シールド本体 */}
      <polygon
        points="90,14 142,34 134,102 90,138 46,102 38,34"
        fill={`url(#${gradId}-armor)`}
        stroke="#67e8f9"
        strokeWidth="3"
      />
      {/* 内部六角装甲パネル */}
      <polygon points="90,28 128,44 122,94 90,122 58,94 52,44" fill="#071527" stroke="#0284c7" strokeWidth="2" />
      <line x1="52" y1="68" x2="128" y2="68" stroke="#38bdf8" strokeWidth="1.5" opacity="0.5" />
      <line x1="90" y1="28" x2="90" y2="122" stroke="#38bdf8" strokeWidth="1.5" opacity="0.4" />
      {/* 中央AIコア */}
      <polygon points="90,48 110,60 110,84 90,96 70,84 70,60" fill="#0f172a" stroke="#f97316" strokeWidth="2.5" />
      <polygon points="90,58 102,65 102,79 90,86 78,79 78,65" fill="#fb923c" className="db-enemy-art__pulse" />
      <circle cx="90" cy="72" r="5" fill="#fef08a" />
      {/* 頭部バイザー */}
      <polygon points="68,36 112,36 106,44 74,44" fill="#38bdf8" opacity="0.9" />
    </g>
  );
}

function renderZeroTrustGate(gradId: string): ReactNode {
  return (
    <g>
      <defs>
        <linearGradient id={`${gradId}-gold`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="45%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#451a03" />
        </linearGradient>
      </defs>
      {/* 外周認証リング（二重逆回転） */}
      <circle cx="90" cy="74" r="60" fill="none" stroke="#fbbf24" strokeWidth="2.2" strokeDasharray="16 8" className="db-enemy-art__spin" />
      <circle cx="90" cy="74" r="48" fill="none" stroke="#f43f5e" strokeWidth="2" strokeDasharray="10 6" className="db-enemy-art__spin-rev" />
      {/* 左右ゲートピラー */}
      <polygon points="24,22 46,16 42,130 22,120" fill="#1c1108" stroke="#fbbf24" strokeWidth="2.4" />
      <polygon points="156,22 134,16 138,130 158,120" fill="#1c1108" stroke="#fbbf24" strokeWidth="2.4" />
      <line x1="34" y1="30" x2="32" y2="114" stroke="#f43f5e" strokeWidth="2.5" />
      <line x1="146" y1="30" x2="148" y2="114" stroke="#f43f5e" strokeWidth="2.5" />
      {/* 中央八角ゲートコア */}
      <polygon
        points="70,30 110,30 130,54 130,94 110,118 70,118 50,94 50,54"
        fill="#140a08"
        stroke={`url(#${gradId}-gold)`}
        strokeWidth="3.2"
      />
      {/* ゼロトラスト鍵紋章 */}
      <circle cx="90" cy="66" r="15" fill="none" stroke="#fde047" strokeWidth="3.2" />
      <circle cx="90" cy="66" r="6" fill="#f43f5e" className="db-enemy-art__pulse" />
      <polygon points="84,80 96,80 99,104 81,104" fill="#fbbf24" />
      {/* 電撃アーク */}
      <polyline points="46,56 58,64 52,74 62,82" fill="none" stroke="#fef08a" strokeWidth="1.8" className="db-enemy-art__pulse" />
      <polyline points="134,56 122,64 128,74 118,82" fill="none" stroke="#fef08a" strokeWidth="1.8" className="db-enemy-art__pulse" />
    </g>
  );
}

function renderArgus(gradId: string, phase: 1 | 2): ReactNode {
  const enraged = phase === 2;
  const primary = enraged ? '#ff2a55' : '#fbbf24';
  const secondary = enraged ? '#fef08a' : '#38bdf8';
  const ringClass = enraged ? 'db-enemy-art__spin-fast' : 'db-enemy-art__spin';
  const revRingClass = enraged ? 'db-enemy-art__spin-rev-fast' : 'db-enemy-art__spin-rev';

  return (
    <g>
      <defs>
        <radialGradient id={`${gradId}-aura`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={enraged ? '#ff1e42' : '#fbbf24'} stopOpacity={enraged ? '0.45' : '0.25'} />
          <stop offset="65%" stopColor={enraged ? '#881337' : '#0ea5e9'} stopOpacity="0.12" />
          <stop offset="100%" stopColor="#020617" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${gradId}-iris`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="35%" stopColor={enraged ? '#fef08a' : '#7dd3fc'} />
          <stop offset="70%" stopColor={enraged ? '#ff1e42' : '#f43f5e'} />
          <stop offset="100%" stopColor="#4c0519" />
        </radialGradient>
      </defs>

      {/* ボス背後オーラ */}
      <circle cx="90" cy="75" r="70" fill={`url(#${gradId}-aura)`} className="db-enemy-art__pulse" />

      {/* 回転する多層監視リング */}
      <circle cx="90" cy="75" r="64" fill="none" stroke={primary} strokeWidth={enraged ? '2.8' : '2'} strokeDasharray="18 7 4 7" className={ringClass} />
      <circle cx="90" cy="75" r="52" fill="none" stroke={secondary} strokeWidth="1.8" strokeDasharray="10 8" className={revRingClass} />

      {/* 展開ウイング（第2形態で大きく開く） */}
      <polygon
        points={enraged ? '6,34 48,46 42,102 4,116 18,75' : '16,44 52,52 46,96 16,104 26,75'}
        fill="#120714"
        stroke={primary}
        strokeWidth="2.4"
      />
      <polygon
        points={enraged ? '174,34 132,46 138,102 176,116 162,75' : '164,44 128,52 134,96 164,104 154,75'}
        fill="#120714"
        stroke={primary}
        strokeWidth="2.4"
      />
      {/* ウイング発光ライン */}
      <line x1={enraged ? 14 : 24} y1="75" x2="44" y2="75" stroke={secondary} strokeWidth="2.5" />
      <line x1={enraged ? 166 : 156} y1="75" x2="136" y2="75" stroke={secondary} strokeWidth="2.5" />

      {/* 冠・下部スパイク */}
      <polygon points="90,6 106,30 74,30" fill="#180814" stroke={primary} strokeWidth="2.4" />
      <polygon points="90,144 106,120 74,120" fill="#180814" stroke={primary} strokeWidth="2.4" />

      {/* 中央パノプティコン装甲 */}
      <polygon
        points="62,30 118,30 140,75 118,120 62,120 40,75"
        fill="#0b0612"
        stroke={primary}
        strokeWidth="3"
      />
      <polygon points="68,40 112,40 128,75 112,110 68,110 52,75" fill="#1a0918" stroke={secondary} strokeWidth="1.5" opacity="0.85" />

      {/* 全監視の瞳（第2形態で鋭利な紅蓮スリットへ変化） */}
      <path
        d={enraged ? 'M 54 75 Q 90 42 126 75 Q 90 108 54 75 Z' : 'M 58 75 Q 90 48 122 75 Q 90 102 58 75 Z'}
        fill="#050208"
        stroke={primary}
        strokeWidth="2.4"
      />
      <circle cx="90" cy="75" r={enraged ? 18 : 15} fill={`url(#${gradId}-iris)`} />
      {enraged ? (
        <>
          <polygon points="90,59 94,75 90,91 86,75" fill="#090208" />
          <polyline points="26,28 52,44 44,58" fill="none" stroke="#fef08a" strokeWidth="2.2" className="db-enemy-art__pulse" />
          <polyline points="154,28 128,44 136,58" fill="none" stroke="#fef08a" strokeWidth="2.2" className="db-enemy-art__pulse" />
          <polyline points="26,122 52,106 44,92" fill="none" stroke="#ff2a55" strokeWidth="2.2" className="db-enemy-art__pulse" />
          <polyline points="154,122 128,106 136,92" fill="none" stroke="#ff2a55" strokeWidth="2.2" className="db-enemy-art__pulse" />
        </>
      ) : (
        <circle cx="90" cy="75" r="6" fill="#090208" />
      )}
      <circle cx="95" cy="70" r="3" fill="#ffffff" opacity="0.9" />
    </g>
  );
}

function renderAegisOmega(gradId: string, phase: 1 | 2): ReactNode {
  const enraged = phase === 2;
  const edge = enraged ? '#fbbf24' : '#38bdf8';
  const core = enraged ? '#f97316' : '#7dd3fc';
  const accent = enraged ? '#fef08a' : '#e0f2fe';
  const ringClass = enraged ? 'db-enemy-art__spin-fast' : 'db-enemy-art__spin';

  return (
    <g>
      <defs>
        <linearGradient id={`${gradId}-fort`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={enraged ? '#78350f' : '#1e3a5f'} />
          <stop offset="50%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#020617" />
        </linearGradient>
        <radialGradient id={`${gradId}-reactor`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="40%" stopColor={accent} />
          <stop offset="75%" stopColor={core} />
          <stop offset="100%" stopColor="#082f49" />
        </radialGradient>
      </defs>

      {/* 軌道防御フィールド */}
      <polygon
        points="90,6 160,40 160,110 90,144 20,110 20,40"
        fill="none"
        stroke={edge}
        strokeWidth={enraged ? '2.4' : '1.6'}
        strokeDasharray="12 6"
        opacity="0.7"
        className="db-enemy-art__pulse"
      />

      {/* 4基の独立浮遊シールドユニット（第2形態で外側に展開） */}
      <polygon
        points={enraged ? '6,20 34,12 40,56 12,62' : '14,26 40,20 44,58 18,62'}
        fill="#081626"
        stroke={edge}
        strokeWidth="2.4"
      />
      <polygon
        points={enraged ? '174,20 146,12 140,56 168,62' : '166,26 140,20 136,58 162,62'}
        fill="#081626"
        stroke={edge}
        strokeWidth="2.4"
      />
      <polygon
        points={enraged ? '6,130 34,138 40,94 12,88' : '14,124 40,130 44,92 18,88'}
        fill="#081626"
        stroke={edge}
        strokeWidth="2.4"
      />
      <polygon
        points={enraged ? '174,130 146,138 140,94 168,88' : '166,124 140,130 136,92 162,88'}
        fill="#081626"
        stroke={edge}
        strokeWidth="2.4"
      />

      {/* 要塞本体（重装甲六角モノリス） */}
      <polygon
        points="90,18 144,44 144,106 90,132 36,106 36,44"
        fill={`url(#${gradId}-fort)`}
        stroke={edge}
        strokeWidth="3.2"
      />
      {/* 内部の重装甲リブ */}
      <polygon points="90,32 130,52 130,98 90,118 50,98 50,52" fill="#071220" stroke={core} strokeWidth="1.8" />
      <line x1="36" y1="75" x2="62" y2="75" stroke={edge} strokeWidth="2.5" />
      <line x1="144" y1="75" x2="118" y2="75" stroke={edge} strokeWidth="2.5" />
      <line x1="90" y1="18" x2="90" y2="46" stroke={edge} strokeWidth="2.5" />
      <line x1="90" y1="132" x2="90" y2="104" stroke={edge} strokeWidth="2.5" />

      {/* 中央プラズマ炉心 */}
      <circle cx="90" cy="75" r="24" fill="none" stroke={accent} strokeWidth="2" strokeDasharray="7 5" className={ringClass} />
      <polygon points="90,54 108,65 108,85 90,96 72,85 72,65" fill={`url(#${gradId}-reactor)`} stroke={accent} strokeWidth="1.8" />
      <circle cx="90" cy="75" r="7" fill="#ffffff" opacity="0.95" />

      {/* 第2形態オーバードライブ蒸気・電撃 */}
      {enraged && (
        <>
          <polyline points="20,75 34,68 46,78 58,72" fill="none" stroke="#fef08a" strokeWidth="2.2" className="db-enemy-art__pulse" />
          <polyline points="160,75 146,68 134,78 122,72" fill="none" stroke="#fef08a" strokeWidth="2.2" className="db-enemy-art__pulse" />
        </>
      )}
    </g>
  );
}

function renderHydraNet(gradId: string, phase: 1 | 2): ReactNode {
  const enraged = phase === 2;
  const primary = enraged ? '#ff2a85' : '#c084fc';
  const secondary = enraged ? '#fef08a' : '#34d399';
  const coreBg = enraged ? '#2a0618' : '#140826';
  const ringClass = enraged ? 'db-enemy-art__spin-fast' : 'db-enemy-art__spin';

  return (
    <g>
      <defs>
        <radialGradient id={`${gradId}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={primary} stopOpacity="0.38" />
          <stop offset="100%" stopColor="#020617" stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx="90" cy="76" r="68" fill={`url(#${gradId}-glow)`} className="db-enemy-art__pulse" />

      {/* 3つの頭を繋ぐ神経レーザー網 */}
      <path d="M 90 106 Q 54 88 38 46" fill="none" stroke={secondary} strokeWidth="3.2" strokeLinecap="round" />
      <path d="M 90 106 Q 126 88 142 46" fill="none" stroke={secondary} strokeWidth="3.2" strokeLinecap="round" />
      <line x1="90" y1="106" x2="90" y2="38" stroke={primary} strokeWidth="3.6" />
      <line x1="38" y1="46" x2="90" y2="38" stroke={primary} strokeWidth="1.4" strokeDasharray="5 4" opacity="0.75" />
      <line x1="142" y1="46" x2="90" y2="38" stroke={primary} strokeWidth="1.4" strokeDasharray="5 4" opacity="0.75" />

      {/* 下部ハブ・マザーノード */}
      <circle cx="90" cy="112" r="24" fill="none" stroke={secondary} strokeWidth="1.6" strokeDasharray="6 5" className={ringClass} />
      <polygon points="90,92 112,112 90,134 68,112" fill={coreBg} stroke={primary} strokeWidth="2.6" />
      <circle cx="90" cy="112" r="7" fill={secondary} className="db-enemy-art__pulse" />

      {/* 左ヘッド（捕食ノードA） */}
      <polygon points="38,24 58,44 46,66 22,60 18,38" fill={coreBg} stroke={primary} strokeWidth="2.4" />
      <polygon points="28,44 48,40 44,52" fill={secondary} />
      <circle cx="38" cy="45" r="3" fill="#ffffff" />

      {/* 右ヘッド（捕食ノードB） */}
      <polygon points="142,24 162,38 158,60 134,66 122,44" fill={coreBg} stroke={primary} strokeWidth="2.4" />
      <polygon points="152,44 132,40 136,52" fill={secondary} />
      <circle cx="142" cy="45" r="3" fill="#ffffff" />

      {/* 中央メインヘッド（統括ノードC） */}
      <polygon points="90,10 114,34 106,62 74,62 66,34" fill={coreBg} stroke={secondary} strokeWidth="2.8" />
      <polygon points="76,36 104,36 90,50" fill={primary} className="db-enemy-art__pulse" />
      <circle cx="83" cy="39" r="3" fill="#ffffff" />
      <circle cx="97" cy="39" r="3" fill="#ffffff" />

      {/* 第2形態の神経スパーク */}
      {enraged && (
        <>
          <polyline points="12,24 24,30 18,40" fill="none" stroke="#fef08a" strokeWidth="2" className="db-enemy-art__pulse" />
          <polyline points="168,24 156,30 162,40" fill="none" stroke="#fef08a" strokeWidth="2" className="db-enemy-art__pulse" />
          <polyline points="72,12 90,4 108,12" fill="none" stroke="#ff2a85" strokeWidth="2.2" className="db-enemy-art__pulse" />
        </>
      )}
    </g>
  );
}

export const EnemyArtwork = memo(function EnemyArtwork({ defId, phase = 1, dead = false, compact = false, eliteState, act2Elite, loadoutId, securityLevel = 0 }: EnemyArtworkProps) {
  const imageUrl = resolveEnemyImage(defId, phase, loadoutId, securityLevel);
  const isBoss = Boolean(ENEMY_DEFINITIONS[defId]?.phase2);
  const enraged = isBoss && phase === 2 && !dead;

  if (imageUrl) {
    const powered = eliteState?.gauge === 6 || Boolean(eliteState?.trap) || act2Elite?.reflection !== undefined || Boolean(act2Elite?.countdown);
    return (
      <span
        className={[
          'db-enemy-art',
          'db-enemy-art--sprite',
          compact ? 'db-enemy-art--compact' : 'db-enemy-art--float',
          isBoss ? 'db-enemy-art--boss' : '',
          enraged ? 'db-enemy-art--enraged' : '',
          dead ? 'db-enemy-art--dead' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        data-powered={powered || undefined}
        data-armor-broken={(defId === 'breaker' && eliteState?.armor === 0) || undefined}
      >
        <img
          src={imageUrl}
          alt=""
          decoding="async"
          draggable={false}
          className="db-enemy-art__img"
        />
        {dead && (
          <span className="db-enemy-art__offline" aria-hidden="true">
            OFFLINE
          </span>
        )}
      </span>
    );
  }

  if (ACT1_ELITE_DEFINITIONS[defId] || ACT2_ELITE_DEFINITIONS[defId] || ACT3_ELITE_DEFINITIONS[defId]) {
    return <span className={`db-enemy-art db-enemy-art--elite${compact ? ' db-enemy-art--compact' : ''}${dead ? ' db-enemy-art--dead' : ''}`} aria-hidden="true">
      <span className="db-elite-placeholder" data-elite={defId}
        data-powered={eliteState?.gauge === 6 || Boolean(eliteState?.trap) || act2Elite?.reflection !== undefined || Boolean(act2Elite?.countdown)}
        data-armor-broken={defId === 'breaker' && eliteState?.armor === 0}>
        <span /><GameIcon name={defId === 'breaker' ? 'shield' : defId === 'trapper' ? 'jammer' : 'target'} /><span />
      </span>
    </span>;
  }
  const gradId = `ea-${defId}-${phase}-${compact ? 'sm' : 'lg'}`;

  const renderBody = () => {
    switch (defId) {
      case 'scanner_bot':
        return renderScannerBot(gradId);
      case 'ids_sensor':
        return renderIdsSensor(gradId);
      case 'firewall_ai':
        return renderFirewallAi(gradId);
      case 'zero_trust_gate':
        return renderZeroTrustGate(gradId);
      case 'aegis_omega':
        return renderAegisOmega(gradId, phase);
      case 'hydra_net':
        return renderHydraNet(gradId, phase);
      case 'argus':
      case 'argus_tutorial':
      default:
        return renderArgus(gradId, phase);
    }
  };

  return (
    <span
      className={[
        'db-enemy-art',
        compact ? 'db-enemy-art--compact' : 'db-enemy-art--float',
        isBoss ? 'db-enemy-art--boss' : '',
        enraged ? 'db-enemy-art--enraged' : '',
        dead ? 'db-enemy-art--dead' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <svg viewBox="0 0 180 150" className="db-enemy-art__svg" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
        {renderBody()}
        {dead && (
          <g>
            <line x1="28" y1="30" x2="152" y2="120" stroke="#f43f5e" strokeWidth="5" opacity="0.85" />
            <line x1="152" y1="30" x2="28" y2="120" stroke="#f43f5e" strokeWidth="5" opacity="0.85" />
            <rect x="46" y="64" width="88" height="22" fill="#020617" stroke="#f43f5e" strokeWidth="2" />
            <text x="90" y="79" textAnchor="middle" fill="#fda4af" fontSize="11" fontWeight="900" letterSpacing="2">
              OFFLINE
            </text>
          </g>
        )}
      </svg>
    </span>
  );
});
