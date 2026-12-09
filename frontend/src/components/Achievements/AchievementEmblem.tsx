// 実績のエンブレム。レアリティは色だけでなく、枠の形・段数の印・文字でも見分けられるようにする。
//   BRONZE 円 / SILVER 六角形 / GOLD 盾 / PLATINUM ひし形 / LEGENDARY 翼付きの星形
// 未解除の隠し実績は、専用の「？」付きの錠前を出す(レアリティもアイコンも出さない)。
import type { AchievementAccent, AchievementRarity } from '../../game/deckbattle/achievements';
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

interface AchievementEmblemProps {
  rarity: AchievementRarity | null;
  icon: GameIconName | null;
  /** 解除前(暗くして錠前を重ねる) */
  locked?: boolean;
  /** 未解除の隠し実績 */
  concealed?: boolean;
  /** キャラクター専用の実績:中のアイコンをキャラクターの色にする(枠はレアリティの色のまま) */
  accent?: AchievementAccent | null;
  size?: number;
}

export function AchievementEmblem({ rarity, icon, locked = false, concealed = false, accent = null, size = 48 }: AchievementEmblemProps) {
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
  return (
    <span
      className={`ach-emblem ach-emblem--${rarity}${locked ? ' ach-emblem--locked' : ''}${accent ? ` ach-accent--${accent}` : ''}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${RARITY_LABEL[rarity]}${locked ? '(未解除)' : ''}`}
    >
      <svg viewBox="0 0 64 64" aria-hidden="true">
        {rarity === 'legendary' && <path d="M2 34c6-2 10-6 12-12M62 34c-6-2-10-6-12-12" className="ach-emblem__wing" />}
        <path d={FRAME_PATH[rarity]} className="ach-emblem__frame" />
        <path d={INNER_PATH[rarity]} className="ach-emblem__inner" />
      </svg>
      <span className="ach-emblem__icon" style={{ fontSize: Math.round(size * 0.36) }}>
        <GameIcon name={locked ? 'lock' : icon} />
      </span>
    </span>
  );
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
