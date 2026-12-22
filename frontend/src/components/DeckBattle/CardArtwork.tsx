// カードの専用ベクターアートワーク描画コンポーネント。
// OS標準の絵文字ではなく、デッキ構築カードゲーム風のフレーム付きSVGサイバーイラストを描画する。
import { memo, useEffect, useRef, useState } from 'react';
import type { CardKind, CardLevel, CardRarity } from '../../game/deckbattle/types';
import { getCardArtUrl, isCardArtDecoded, markCardArtDecoded } from './cardArtworkCache';

interface CardArtworkProps {
  defId: string;
  kind: CardKind;
  rarity: CardRarity;
  level?: CardLevel;
  branchId?: string;
  /** 200枚以上の図鑑一覧など大量描画時のみ遅延読込を有効にする */
  lazy?: boolean;
}

interface Palette {
  primary: string;
  secondary: string;
  glow: string;
  bg1: string;
  bg2: string;
}

function getPalette(kind: CardKind, rarity: CardRarity, level: CardLevel = 1): Palette {
  if (rarity === 'rare') {
    return {
      primary: '#fbbf24',
      secondary: kind === 'attack' ? '#fb7185' : kind === 'defense' ? '#38bdf8' : '#c084fc',
      glow: 'rgba(251, 191, 36, 0.45)',
      bg1: '#1e1028',
      bg2: '#090612',
    };
  }
  if (kind === 'attack') {
    return {
      primary: level === 3 ? '#fda4af' : '#fb7185',
      secondary: '#f43f5e',
      glow: 'rgba(244, 63, 94, 0.38)',
      bg1: '#280a14',
      bg2: '#0c0408',
    };
  }
  if (kind === 'defense') {
    return {
      primary: level === 3 ? '#a5f3fc' : '#38bdf8',
      secondary: '#0284c7',
      glow: 'rgba(56, 189, 248, 0.38)',
      bg1: '#072235',
      bg2: '#030c14',
    };
  }
  return {
    primary: level === 3 ? '#6ee7b7' : '#34d399',
    secondary: '#059669',
    glow: 'rgba(52, 211, 153, 0.36)',
    bg1: '#06261d',
    bg2: '#030e0b',
  };
}

type Motif =
  | 'keyblade'
  | 'hexshield'
  | 'tidalwave'
  | 'radar'
  | 'token'
  | 'gears'
  | 'inject'
  | 'flame'
  | 'spiderweb'
  | 'honeycomb'
  | 'nuke'
  | 'portal'
  | 'lightning'
  | 'skull'
  | 'atom'
  | 'swarm'
  | 'noise';

// 専用の絵がまだないカード(2026-12 の追加カードなど)に使う仮の絵。種類ごとの候補から ID で1つ選ぶ。
// 正式なイラストができたら、下の switch に ID を足して差し替える。
const PLACEHOLDER_MOTIFS: Record<CardKind, Motif[]> = {
  attack: ['keyblade', 'tidalwave', 'inject', 'lightning', 'spiderweb', 'swarm', 'skull', 'flame'],
  defense: ['hexshield', 'honeycomb', 'portal', 'gears'],
  utility: ['radar', 'token', 'gears', 'atom', 'portal'],
  // 呪いはこれまでどおりの絵(radar)のまま変えない
  curse: ['radar'],
};

function placeholderMotif(defId: string, kind: CardKind): Motif {
  const list = PLACEHOLDER_MOTIFS[kind];
  const hash = Array.from(defId).reduce((sum, ch) => (sum * 31 + ch.codePointAt(0)!) % 9973, 7);
  return list[hash % list.length];
}

function resolveMotif(defId: string, kind: CardKind): Motif {
  switch (defId) {
    case 'expose_route':
    case 'chain_finisher':
    case 'breach_window':
    case 'shield_lance':
      return 'keyblade';
    case 'mirror_wall':
    case 'isolation_field':
    case 'recovery_wall':
    case 'siege_plate':
      return 'hexshield';
    case 'adaptive_packet':
    case 'crossfire':
    case 'thermal_front':
      return 'tidalwave';
    case 'route_switch':
    case 'checkpoint_buffer':
    case 'heat_exchange':
      return 'gears';
    case 'buffer_restore':
      return 'token';
    case 'target_queue':
      return 'radar';
    case 'burst_budget':
    case 'rapid_entry':
      return 'lightning';
    case 'fallback_protocol':
      return 'portal';
    case 'counter_signal':
    case 'heat_sink':
      return 'honeycomb';
    case 'ember_tag':
    case 'thermal_siphon':
    case 'clock_haze':
      return 'flame';
    case 'ssh_brute':
    case 'ransom_lock':
    case 'privilege_reset':
      return 'keyblade';
    case 'firewall':
    case 'waf_rule':
    case 'syn_ack_shield':
    case 'tls_shield':
    case 'fortress_double':
    case 'aegis_core':
      return 'hexshield';
    case 'ddos':
    case 'ping_sweep':
    case 'packet_burst':
      return 'tidalwave';
    case 'port_scan':
    case 'dns_spoof':
    case 'rate_limit':
      return 'radar';
    case 'session_hijack':
    case 'csrf_forge':
    case 'packet_sniff':
      return 'token';
    case 'script_auto':
    case 'fuzz_probe':
    case 'ai_fuzzer':
      return 'gears';
    case 'sql_injection':
    case 'cmd_inject':
    case 'path_traversal':
      return 'inject';
    case 'thermal_spike':
    case 'burn_detonate':
    case 'supply_chain':
      return 'flame';
    case 'arp_spoof':
    case 'ssrf_tunnel':
      return 'spiderweb';
    case 'honeypot':
    case 'xss_reflect':
    case 'sandbox_guard':
    case 'log_tamper':
      return 'honeycomb';
    case 'zero_day':
    case 'zero_day_pandemic':
      return 'nuke';
    case 'backdoor':
    case 'cron_daemon':
    case 'root_hypervisor':
      return 'portal';
    case 'overvolt':
    case 'shield_slam':
    case 'blood_clock':
    case 'counter_discharge':
    case 'desperate_breach':
      return 'lightning';
    case 'kernel_panic':
    case 'parasite_trojan':
      return 'skull';
    case 'quantum_decrypt':
    case 'daemon_orchestrator':
    case 'mutation_catalyst':
      return 'atom';
    case 'botnet_swarm':
    case 'pipeline_loop':
    case 'worm_broadcast':
      return 'swarm';
    case 'railgun_exploit':
      return 'keyblade';
    case 'crimson_siphon':
      return 'inject';
    case 'active_honeypot':
      return 'honeycomb';
    case 'zero_trust_audit':
      return 'radar';
    case 'sentinel_protocol':
      return 'hexshield';
    case 'noise':
      return 'noise';
    // 以前から radar で表示していたカード(仮の絵にしない)
    case 'purge_protocol':
    case 'security_patch':
    case 'emergency_reboot':
      return 'radar';
    default:
      return placeholderMotif(defId, kind);
  }
}

export const CardArtwork = memo(function CardArtwork({ defId, kind, rarity, level = 1, branchId, lazy = false }: CardArtworkProps) {
  const customArtUrl = getCardArtUrl(defId, branchId);
  const imgRef = useRef<HTMLImageElement>(null);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(() =>
    customArtUrl && isCardArtDecoded(customArtUrl) ? customArtUrl : null,
  );

  useEffect(() => {
    if (!customArtUrl) return;
    if (isCardArtDecoded(customArtUrl)) {
      setLoadedUrl(customArtUrl);
      return;
    }
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      markCardArtDecoded(customArtUrl);
      setLoadedUrl(customArtUrl);
    }
  }, [customArtUrl]);

  if (customArtUrl) {
    const isLoaded = loadedUrl === customArtUrl || isCardArtDecoded(customArtUrl);
    return (
      <span
        className={`db-art-box db-art-box--image db-art-box--${kind} db-art-box--${rarity} db-art-box--lv${level}${branchId ? ' db-art-box--evolved' : ''}${isLoaded ? '' : ' db-art-box--loading'}`}
        aria-hidden="true"
      >
        <img
          ref={imgRef}
          src={customArtUrl}
          alt=""
          className="db-art-img"
          loading={lazy ? 'lazy' : 'eager'}
          decoding={lazy ? 'async' : 'sync'}
          draggable={false}
          onLoad={() => {
            markCardArtDecoded(customArtUrl);
            setLoadedUrl(customArtUrl);
          }}
        />
      </span>
    );
  }

  const p = getPalette(kind, rarity, level);
  const motif = resolveMotif(defId, kind);
  const route = branchId ? Array.from(branchId).reduce((sum, part) => sum + part.codePointAt(0)!, 0) % 5 : 0;

  return (
    <span className={`db-art-box db-art-box--${kind} db-art-box--${rarity} db-art-box--lv${level}`} aria-hidden="true">
      <svg viewBox="0 0 120 76" className="db-art-svg" shapeRendering="crispEdges">
        {/* 背景とピクセル回路グリッド */}
        <rect x="2" y="2" width="116" height="72" fill={p.bg2} stroke={p.secondary} strokeWidth="2" strokeOpacity="0.55" />
        <polygon points="44,8 76,8 94,24 94,52 76,68 44,68 26,52 26,24" fill={p.bg1} />
        <line x1="8" y1="38" x2="112" y2="38" stroke={p.secondary} strokeWidth="1" strokeOpacity="0.28" strokeDasharray="4 4" />
        <line x1="60" y1="6" x2="60" y2="70" stroke={p.secondary} strokeWidth="1" strokeOpacity="0.28" strokeDasharray="4 4" />

        {branchId && <path d={`M 13 65 H ${29 + route * 11} l 7 -6 H 104`} fill="none" stroke={p.primary} strokeWidth="2" strokeDasharray={`${4 + route * 2} 2`} />}

        {/* 四隅のターゲットコーナー */}
        <path d="M7 15 V7 H15 M105 7 H113 V15 M7 61 V69 H15 M105 69 H113 V61" fill="none" stroke={p.primary} strokeWidth="2" strokeOpacity="0.72" />

        {/* モチーフ別ピクセルベクターグラフィック */}
        {motif === 'keyblade' && (
          <g stroke={p.primary} strokeWidth="2" fill="none">
            <rect x="28" y="26" width="24" height="24" fill={p.bg2} stroke={p.primary} />
            <rect x="35" y="33" width="10" height="10" stroke={p.secondary} />
            <path d="M52 38 H96 L102 32 M78 38 V48 M88 38 V46" />
            <path d="M32 20 L48 20" stroke={p.secondary} strokeWidth="2" />
          </g>
        )}

        {motif === 'hexshield' && (
          <g fill="none">
            <polygon
              points="60,10 86,22 86,48 60,66 34,48 34,22"
              fill={p.bg2}
              stroke={p.primary}
              strokeWidth="2"
            />
            <polygon
              points="60,18 78,26 78,46 60,58 42,46 42,26"
              stroke={p.secondary}
              strokeWidth="2"
              strokeDasharray="4 2"
            />
            <path d="M60 24 V50 M48 37 H72" stroke={p.primary} strokeWidth="2" />
          </g>
        )}

        {motif === 'tidalwave' && (
          <g fill="none" stroke={p.primary} strokeWidth="2">
            <polyline points="18,28 34,20 50,28 66,20 82,28 96,24" />
            <polyline points="18,40 34,32 50,40 66,32 82,40 96,36" stroke={p.secondary} />
            <polyline points="18,52 34,44 50,52 66,44 82,52 96,48" />
            <polygon points="94,18 104,24 94,30" fill={p.primary} />
            <polygon points="94,42 104,48 94,54" fill={p.primary} />
          </g>
        )}

        {motif === 'radar' && (
          <g fill="none">
            <polygon points="50,14 70,14 84,28 84,48 70,62 50,62 36,48 36,28" stroke={p.primary} strokeWidth="2" />
            <polygon points="54,24 66,24 74,32 74,44 66,52 54,52 46,44 46,32" stroke={p.secondary} strokeWidth="2" strokeDasharray="4 2" />
            <line x1="60" y1="38" x2="78" y2="22" stroke={p.primary} strokeWidth="2" />
            <rect x="70" y="25" width="5" height="5" fill={p.primary} />
            <rect x="46" y="44" width="4" height="4" fill={p.secondary} />
          </g>
        )}

        {motif === 'token' && (
          <g fill="none" stroke={p.primary} strokeWidth="2">
            <rect x="28" y="20" width="64" height="36" fill={p.bg2} />
            <rect x="36" y="30" width="16" height="16" stroke={p.secondary} />
            <line x1="58" y1="32" x2="82" y2="32" />
            <line x1="58" y1="40" x2="76" y2="40" stroke={p.secondary} />
            <line x1="58" y1="48" x2="84" y2="48" />
          </g>
        )}

        {motif === 'gears' && (
          <g fill="none" stroke={p.primary} strokeWidth="2">
            <polygon points="44,22 56,22 64,30 64,42 56,50 44,50 36,42 36,30" fill={p.bg2} />
            <rect x="46" y="32" width="8" height="8" stroke={p.secondary} />
            <path d="M50 18 V22 M50 50 V54 M32 36 H36 M64 36 H68 M37 23 L40 26 M60 46 L63 49 M63 23 L60 26 M40 46 L37 49" />
            <polygon points="76,24 94,36 76,48" fill={p.primary} fillOpacity="0.25" />
            <polygon points="84,24 102,36 84,48" stroke={p.secondary} />
          </g>
        )}

        {motif === 'inject' && (
          <g fill="none" stroke={p.primary} strokeWidth="2">
            <rect x="62" y="18" width="32" height="10" fill={p.bg2} stroke={p.secondary} />
            <rect x="62" y="28" width="32" height="24" fill={p.bg2} stroke={p.secondary} />
            <path d="M22 54 L66 32" stroke={p.primary} strokeWidth="3" />
            <polygon points="62,27 73,29 66,38" fill={p.primary} />
            <path d="M20 48 L28 58" />
          </g>
        )}

        {motif === 'flame' && (
          <g fill="none">
            <polygon
              points="60,12 72,26 80,44 72,62 60,66 48,62 40,44 48,26 54,30 56,18"
              fill={p.bg2}
              stroke={p.primary}
              strokeWidth="2"
            />
            <polygon
              points="60,28 68,42 66,56 60,60 54,56 52,42"
              fill={p.primary}
              fillOpacity="0.32"
              stroke={p.secondary}
              strokeWidth="2"
            />
          </g>
        )}

        {motif === 'spiderweb' && (
          <g fill="none" stroke={p.primary} strokeWidth="2">
            <rect x="56" y="34" width="8" height="8" fill={p.primary} />
            <rect x="24" y="16" width="8" height="8" fill={p.bg2} />
            <rect x="88" y="16" width="8" height="8" fill={p.bg2} />
            <rect x="22" y="52" width="8" height="8" fill={p.bg2} />
            <rect x="90" y="52" width="8" height="8" fill={p.bg2} />
            <path d="M32 22 L55 35 M88 22 L65 35 M30 54 L55 41 M90 54 L65 41" stroke={p.secondary} />
            <polygon points="60,15 84,38 60,61 36,38" stroke={p.primary} strokeDasharray="4 2" />
          </g>
        )}

        {motif === 'honeycomb' && (
          <g fill={p.bg2} stroke={p.primary} strokeWidth="2">
            <polygon points="60,16 72,23 72,37 60,44 48,37 48,23" />
            <polygon points="46,35 58,42 58,56 46,63 34,56 34,42" stroke={p.secondary} />
            <polygon points="74,35 86,42 86,56 74,63 62,56 62,42" stroke={p.secondary} />
            <rect x="57" y="27" width="6" height="6" fill={p.primary} />
          </g>
        )}

        {motif === 'nuke' && (
          <g fill="none" stroke={p.primary} strokeWidth="2">
            <polygon points="48,14 72,14 84,26 84,50 72,62 48,62 36,50 36,26" fill={p.bg2} />
            <rect x="56" y="34" width="8" height="8" fill={p.primary} />
            <polygon points="60,32 48,18 72,18" fill={p.primary} fillOpacity="0.38" />
            <polygon points="55,41 38,48 46,59" fill={p.primary} fillOpacity="0.38" />
            <polygon points="65,41 74,59 82,48" fill={p.primary} fillOpacity="0.38" />
          </g>
        )}

        {motif === 'portal' && (
          <g fill="none" stroke={p.primary} strokeWidth="2">
            <rect x="40" y="12" width="40" height="52" fill={p.bg2} stroke={p.secondary} />
            <path d="M40 12 L66 18 V58 L40 64 Z" fill={p.primary} fillOpacity="0.22" stroke={p.primary} />
            <rect x="58" y="36" width="4" height="4" fill={p.primary} />
            <path d="M72 38 H96 M90 32 L97 38 L90 44" strokeWidth="2" />
          </g>
        )}

        {motif === 'lightning' && (
          <g fill="none">
            <polygon
              points="66,10 38,40 58,40 52,66 84,34 62,34"
              fill={p.primary}
              fillOpacity="0.28"
              stroke={p.primary}
              strokeWidth="2"
            />
          </g>
        )}

        {motif === 'skull' && (
          <g fill={p.bg2} stroke={p.primary} strokeWidth="2">
            <polygon points="48,20 72,20 80,28 80,42 72,52 48,52 40,42 40,28" />
            <rect x="48" y="52" width="24" height="10" />
            <rect x="47" y="31" width="8" height="8" fill={p.primary} />
            <rect x="65" y="31" width="8" height="8" fill={p.primary} />
            <line x1="56" y1="52" x2="56" y2="62" />
            <line x1="64" y1="52" x2="64" y2="62" />
          </g>
        )}

        {motif === 'atom' && (
          <g fill="none" stroke={p.primary} strokeWidth="2">
            <polygon points="34,38 48,28 72,28 86,38 72,48 48,48" transform="rotate(28 60 38)" />
            <polygon points="34,38 48,28 72,28 86,38 72,48 48,48" transform="rotate(-28 60 38)" stroke={p.secondary} />
            <polygon points="60,14 70,26 70,50 60,62 50,50 50,26" />
            <rect x="56" y="34" width="8" height="8" fill={p.primary} />
          </g>
        )}

        {motif === 'swarm' && (
          <g fill={p.bg2} stroke={p.primary} strokeWidth="2">
            <polygon points="60,14 70,28 50,28" fill={p.primary} fillOpacity="0.35" />
            <polygon points="36,34 46,48 26,48" />
            <polygon points="84,34 94,48 74,48" />
            <polygon points="60,44 70,58 50,58" fill={p.primary} fillOpacity="0.35" />
            <path d="M60 28 V44 M41 41 L55 24 M79 41 L65 24" stroke={p.secondary} strokeWidth="2" />
          </g>
        )}

        {motif === 'noise' && (
          <g stroke="#94a3b8" strokeWidth="2" fill="none">
            <path d="M18 26 H46 L52 20 L62 32 L72 24 H102" />
            <path d="M16 40 H38 L46 48 L58 34 L70 44 H104" stroke="#64748b" />
            <path d="M22 54 H54 L60 48 L68 58 H96" />
          </g>
        )}
      </svg>
    </span>
  );
});
