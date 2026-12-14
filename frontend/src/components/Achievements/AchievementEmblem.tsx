// 実績のエンブレム。レアリティは色だけでなく、枠の形・段数の印・文字でも見分けられるようにする。
//   BRONZE 円 / SILVER 六角形 / GOLD 盾 / PLATINUM ひし形 / LEGENDARY 翼付きの星形
// 中には実績ごとの固有アイコン(中心の絵+短い文字+右上の小さな絵)を描く。LEGENDARY 4件は専用の紋章。
// 未解除の実績は固有アイコンを暗くして小さな錠前を添える。
// 未解除の隠し実績だけは、専用の「？」付きの錠前を出す(レアリティもアイコンも出さない)。
import { useId } from 'react';
import type { AchievementAccent, AchievementRarity, LegendaryCrest } from '../../game/deckbattle/achievements';
import { RARITY_LABEL, RARITY_TIER } from '../../game/deckbattle/achievements';
import type { GameIconName } from '../../game/deckbattle/icons';
import { GameIcon } from '../GameIcon/GameIcon';
import './Achievements.css';

const FRAME_PATH: Record<AchievementRarity, string> = {
  bronze: 'M20 4 H44 L60 20 V44 L44 60 H20 L4 44 V20 Z',
  silver: 'M32 4 L56 18 V46 L32 60 L8 46 V18 Z',
  gold: 'M32 4 L56 12 V32 L46 50 L32 60 L18 50 L8 32 V12 Z',
  platinum: 'M32 2 L62 32 L32 62 L2 32 Z',
  legendary: 'M32 2 L39 14 L53 9 L48 23 L61 32 L48 41 L53 55 L39 50 L32 62 L25 50 L11 55 L16 41 L3 32 L16 23 L11 9 L25 14 Z',
};

/** 内側の線(形をもう一段はっきりさせる) */
const INNER_PATH: Record<AchievementRarity, string> = {
  bronze: 'M23 11 H41 L53 23 V41 L41 53 H23 L11 41 V23 Z',
  silver: 'M32 11 L50 21 V43 L32 53 L14 43 V21 Z',
  gold: 'M32 10 L49 16 V31 L42 45 L32 53 L22 45 L15 31 V16 Z',
  platinum: 'M32 11 L53 32 L32 53 L11 32 Z',
  legendary: 'M24 13 H40 L51 24 V40 L40 51 H24 L13 40 V24 Z',
};

/** 金属の光沢(上が明るく、下が暗い)。[明るい色, 中間, 暗い色] */
const METAL: Record<AchievementRarity, [string, string, string]> = {
  bronze: ['#f3c29a', '#a8673a', '#3d1f0e'],
  silver: ['#ffffff', '#9aa6b4', '#2a313b'],
  gold: ['#fff1b8', '#d9a52a', '#4a3205'],
  platinum: ['#ffffff', '#9fe8f5', '#24525c'],
  legendary: ['#ffb3bb', '#c0142f', '#2a020a'],
};

export interface AchievementGlyph {
  icon: GameIconName | null;
  mark?: string | null;
  badge?: GameIconName | null;
  crest?: LegendaryCrest | null;
}

interface AchievementEmblemProps extends AchievementGlyph {
  rarity: AchievementRarity | null;
  /** 解除前(暗くして小さな錠前を添える) */
  locked?: boolean;
  /** 未解除の隠し実績 */
  concealed?: boolean;
  /** キャラクター専用の実績:中のアイコンをキャラクターの色にする(枠はレアリティの色のまま) */
  accent?: AchievementAccent | null;
  size?: number;
}

export function AchievementEmblem({ rarity, icon, mark = null, badge = null, crest = null, locked = false, concealed = false, accent = null, size = 48 }: AchievementEmblemProps) {
  const gradientId = `ach-metal-${useId().replace(/:/g, '')}`;
  if (concealed || !rarity || !icon) {
    return (
      <span className="ach-emblem ach-emblem--concealed" style={{ width: size, height: size }} aria-label="隠し実績" role="img">
        <svg viewBox="0 0 64 64" shapeRendering="crispEdges" aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" className="ach-emblem__frame" />
          <rect x="22" y="30" width="20" height="16" className="ach-emblem__lock" />
          <path d="M26 30 V22 H38 V30" className="ach-emblem__lock" />
          <text x="32" y="43" textAnchor="middle" className="ach-emblem__q">?</text>
        </svg>
      </span>
    );
  }
  const [light, mid, dark] = METAL[rarity];
  return (
    <span
      className={`ach-emblem ach-emblem--${rarity}${locked ? ' ach-emblem--locked' : ''}${accent ? ` ach-accent--${accent}` : ''}${crest ? ' ach-emblem--crest' : ''}${mark ? ' ach-emblem--marked' : ''}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${RARITY_LABEL[rarity]}${locked ? '(未解除)' : ''}`}
    >
      <svg viewBox="0 0 64 64" shapeRendering="crispEdges" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0.35" y2="1">
            <stop offset="0" stopColor={light} />
            <stop offset="0.45" stopColor={mid} />
            <stop offset="1" stopColor={dark} />
          </linearGradient>
        </defs>
        {rarity === 'legendary' && <path d="M2 34 L10 30 L14 22 M62 34 L54 30 L50 22" className="ach-emblem__wing" />}
        <path d={FRAME_PATH[rarity]} className="ach-emblem__frame" />
        <path d={FRAME_PATH[rarity]} className="ach-emblem__metal" stroke={`url(#${gradientId})`} />
        <path d={INNER_PATH[rarity]} className="ach-emblem__inner" />
        {crest && <LegendaryCrestArt crest={crest} />}
      </svg>
      {!crest && (
        <span className="ach-emblem__icon" style={{ fontSize: Math.round(size * (mark ? 0.32 : 0.38)) }}>
          <GameIcon name={icon} />
        </span>
      )}
      {mark && <span className="ach-emblem__mark" style={{ fontSize: Math.max(8, Math.round(size * 0.17)) }}>{mark}</span>}
      {badge && !crest && (
        <span className="ach-emblem__badge" style={{ fontSize: Math.max(7, Math.round(size * 0.17)) }}><GameIcon name={badge} /></span>
      )}
      {locked && (
        <span className="ach-emblem__padlock" style={{ fontSize: Math.max(8, Math.round(size * 0.2)) }}><GameIcon name="lock" /></span>
      )}
    </span>
  );
}

/** LEGENDARY 4件の専用紋章(64×64 の枠の中心に描く) */
function LegendaryCrestArt({ crest }: { crest: LegendaryCrest }) {
  switch (crest) {
    case 'beast_crown':
      // BEAST の角と眼、その上で砕けた王冠
      return <g className="ach-crest">
        <path className="ach-crest__line" d="M21 30 L25 21 L29 27 L32 19 L35 27 L39 21 L43 30 Z" />
        <path className="ach-crest__crack" d="M33 19 L31 24 L34 26 L32 30" />
        <path className="ach-crest__line" d="M20 36 L26 32 H38 L44 36 M22 33 L18 28 M42 33 L46 28" />
        <polygon className="ach-crest__fill" points="26,41 32,37 38,41 32,45" />
        <rect className="ach-crest__core" x="30" y="39" width="4" height="4" />
      </g>;
    case 'quad_crest':
      // 4人の力:四方の菱形(キャラクターの色)が中心の星に集まる
      return <g className="ach-crest">
        <path className="ach-crest__q ach-crest__q--balanced" d="M32 16 L36 21 L32 26 L28 21 Z" />
        <path className="ach-crest__q ach-crest__q--red" d="M48 32 L43 36 L38 32 L43 28 Z" />
        <path className="ach-crest__q ach-crest__q--blue" d="M32 48 L28 43 L32 38 L36 43 Z" />
        <path className="ach-crest__q ach-crest__q--virus" d="M16 32 L21 28 L26 32 L21 36 Z" />
        <polygon className="ach-crest__fill" points="32,27 34,30 37,32 34,34 32,37 30,34 27,32 30,30" />
      </g>;
    case 'aegis':
      // 傷ひとつない絶対的な防壁:二重の盾と、まっすぐな光の筋
      return <g className="ach-crest">
        <polygon className="ach-crest__line" points="32,17 44,21 44,32 39,41 32,46 25,41 20,32 20,21" />
        <polygon className="ach-crest__fill ach-crest__fill--soft" points="32,22 39,25 39,32 36,37 32,40 28,37 25,32 25,25" />
        <path className="ach-crest__shine" d="M27 25 L36 37" />
      </g>;
    case 'last_light':
      // 最後に残った生命の光:鼓動の線と、中心に灯る深紅の光
      return <g className="ach-crest">
        <polygon className="ach-crest__halo" points="28,23 36,23 41,28 41,36 36,41 28,41 23,36 23,28" />
        <path className="ach-crest__line" d="M17 33 H25 L28 26 L32 39 L35 30 L37 33 H47" />
        <rect className="ach-crest__core ach-crest__core--big" x="29" y="29" width="6" height="6" />
      </g>;
  }
}

/** レアリティの文字と段数の印(◆の数)。色が見分けにくくても読める */
export function RarityBadge({ rarity }: { rarity: AchievementRarity | null }) {
  if (!rarity) return <span className="ach-rarity ach-rarity--unknown">？？？</span>;
  const tier = RARITY_TIER[rarity];
  return (
    <span className={`ach-rarity ach-rarity--${rarity}`}>
      <span className="ach-rarity__pips" aria-hidden="true">{'◆'.repeat(tier)}{'◇'.repeat(5 - tier)}</span>
      {RARITY_LABEL[rarity]}
    </span>
  );
}
