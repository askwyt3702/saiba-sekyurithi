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
  bronze: 'M32 4a28 28 0 1 1 0 56a28 28 0 1 1 0-56Z',
  silver: 'M32 3l25 14.5v29L32 61L7 46.5v-29Z',
  gold: 'M32 3l24 8v20c0 14-10 24-24 30C18 55 8 45 8 31V11Z',
  platinum: 'M32 2l30 30l-30 30L2 32Z',
  legendary: 'M32 1l7 13l14-5l-5 14l13 9l-13 9l5 14l-14-5l-7 13l-7-13l-14 5l5-14l-13-9l13-9l-5-14l14 5Z',
};

/** 内側の線(形をもう一段はっきりさせる) */
const INNER_PATH: Record<AchievementRarity, string> = {
  bronze: 'M32 11a21 21 0 1 1 0 42a21 21 0 1 1 0-42Z',
  silver: 'M32 11l18 10.5v21L32 53L14 42.5v-21Z',
  gold: 'M32 10l17 6v15c0 10-7 18-17 22c-10-4-17-12-17-22V16Z',
  platinum: 'M32 11l21 21l-21 21l-21-21Z',
  legendary: 'M32 13a19 19 0 1 1 0 38a19 19 0 1 1 0-38Z',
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
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="6" className="ach-emblem__frame" />
          <rect x="22" y="30" width="20" height="16" rx="2" className="ach-emblem__lock" />
          <path d="M26 30v-5a6 6 0 0 1 12 0v5" className="ach-emblem__lock" />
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
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0.35" y2="1">
            <stop offset="0" stopColor={light} />
            <stop offset="0.45" stopColor={mid} />
            <stop offset="1" stopColor={dark} />
          </linearGradient>
        </defs>
        {rarity === 'legendary' && <path d="M2 34c6-2 10-6 12-12M62 34c-6-2-10-6-12-12" className="ach-emblem__wing" />}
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
        <path className="ach-crest__line" d="M21 30l4-9l4 6l3-8l3 8l4-6l4 9Z" />
        <path className="ach-crest__crack" d="M33 19l-2 5l3 2l-2 4" />
        <path className="ach-crest__line" d="M20 36c4-3 8-4 12-4s8 1 12 4M22 33l-4-5M42 33l4-5" />
        <path className="ach-crest__fill" d="M26 41c3-3 9-3 12 0c-3 3-9 3-12 0Z" />
        <circle className="ach-crest__core" cx="32" cy="41" r="1.8" />
      </g>;
    case 'quad_crest':
      // 4人の力:四方の菱形(キャラクターの色)が中心の星に集まる
      return <g className="ach-crest">
        <path className="ach-crest__q ach-crest__q--balanced" d="M32 16l4 5l-4 5l-4-5Z" />
        <path className="ach-crest__q ach-crest__q--red" d="M48 32l-5 4l-5-4l5-4Z" />
        <path className="ach-crest__q ach-crest__q--blue" d="M32 48l-4-5l4-5l4 5Z" />
        <path className="ach-crest__q ach-crest__q--virus" d="M16 32l5-4l5 4l-5 4Z" />
        <path className="ach-crest__fill" d="M32 27l1.6 3.4l3.4 1.6l-3.4 1.6L32 37l-1.6-3.4L27 32l3.4-1.6Z" />
      </g>;
    case 'aegis':
      // 傷ひとつない絶対的な防壁:二重の盾と、まっすぐな光の筋
      return <g className="ach-crest">
        <path className="ach-crest__line" d="M32 17l12 4v9c0 8-5 13-12 16c-7-3-12-8-12-16v-9Z" />
        <path className="ach-crest__fill ach-crest__fill--soft" d="M32 22l7 2.4v5.8c0 5-3 8.2-7 10c-4-1.8-7-5-7-10v-5.8Z" />
        <path className="ach-crest__shine" d="M27 25l9 12" />
      </g>;
    case 'last_light':
      // 最後に残った生命の光:鼓動の線と、中心に灯る深紅の光
      return <g className="ach-crest">
        <circle className="ach-crest__halo" cx="32" cy="32" r="9" />
        <path className="ach-crest__line" d="M17 33h8l3-7l4 13l3-9l2 3h10" />
        <circle className="ach-crest__core ach-crest__core--big" cx="32" cy="32" r="3" />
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
