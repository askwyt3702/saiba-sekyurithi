// カード基地の「実績」タブ。上に達成状況、その下に絞り込み・並べ替え、実績カードの一覧。
// 未解除の隠し実績は名前・条件・レアリティ・アイコンを出さない(achievements.ts の viewAchievement が伏せる)。
import { useMemo, useState } from 'react';
import {
  ACCENT_LABEL,
  ACHIEVEMENTS,
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENT_RARITIES,
  CATEGORY_LABEL,
  DEFAULT_ACHIEVEMENT_QUERY,
  RARITY_LABEL,
  listAchievements,
  summarizeAchievements,
  type AchievementDef,
  type AchievementQuery,
  type AchievementSort,
  type AchievementView,
} from '../../game/deckbattle/achievements';
import type { DeckProfile } from '../../game/deckbattle/profile';
import { playSound } from '../../game/sound/soundEffects';
import { GameIcon } from '../GameIcon/GameIcon';
import { CompletionCrest } from './AchievementComplete';
import { AchievementEmblem, RarityBadge } from './AchievementEmblem';
import './Achievements.css';

const STATUS_OPTIONS: { value: AchievementQuery['status']; label: string }[] = [
  { value: 'all', label: 'すべて' },
  { value: 'unlocked', label: '解除済み' },
  { value: 'locked', label: '未解除' },
];

const SORT_OPTIONS: { value: AchievementSort; label: string }[] = [
  { value: 'default', label: '標準順' },
  { value: 'rarity', label: 'レアリティ順' },
  { value: 'unlockedFirst', label: '解除済み優先' },
  { value: 'lockedFirst', label: '未解除優先' },
];

interface AchievementPanelProps {
  profile: DeckProfile;
  defs?: readonly AchievementDef[];
  /** 最初の絞り込み(開発用プレビューで使う) */
  initialQuery?: Partial<AchievementQuery>;
}

export function AchievementPanel({ profile, defs = ACHIEVEMENTS, initialQuery }: AchievementPanelProps) {
  const [query, setQuery] = useState<AchievementQuery>(() => ({ ...DEFAULT_ACHIEVEMENT_QUERY, ...initialQuery }));
  const summary = useMemo(() => summarizeAchievements(profile.achievements, defs), [profile.achievements, defs]);
  const views = useMemo(() => listAchievements(profile, query, defs), [profile, query, defs]);
  const update = (next: Partial<AchievementQuery>) => {
    playSound('uiTab');
    setQuery((q) => ({ ...q, ...next }));
  };

  const complete = summary.total > 0 && summary.unlocked === summary.total;
  return (
    <div className="ach-panel">
      {/* 達成状況と絞り込みは固定し、その下の一覧だけをスクロールする */}
      <div className="ach-panel__head">
      <section className={`ach-summary${complete ? ' ach-summary--complete' : ''}`} aria-label="達成状況">
        <div className="ach-summary__rate">
          <div className="ach-summary__numbers">
            {complete && <CompletionCrest className="ach-summary__crest" />}
            <strong>{summary.percent}%</strong>
            <span>{complete ? <b className="ach-summary__complete">100% COMPLETE</b> : null}{summary.unlocked} / {summary.total} 解除</span>
          </div>
          <div className="ach-progress" role="progressbar" aria-valuemin={0} aria-valuemax={summary.total} aria-valuenow={summary.unlocked} aria-label="全体達成率">
            <span style={{ width: `${summary.percent}%` }} />
          </div>
        </div>
        <div className="ach-summary__rarities">
          {ACHIEVEMENT_RARITIES.map((rarity) => (
            <div key={rarity} className="ach-summary__rarity">
              <RarityBadge rarity={rarity} />
              <span><b>{summary.byRarity[rarity].unlocked}</b> / {summary.byRarity[rarity].total}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="ach-filters">
        <div className="ach-filters__group" role="group" aria-label="解除状態">
          {STATUS_OPTIONS.map((option) => (
            <button key={option.value} type="button" className={`ach-chip${query.status === option.value ? ' ach-chip--on' : ''}`}
              aria-pressed={query.status === option.value} onClick={() => update({ status: option.value })}>
              {option.label}
            </button>
          ))}
        </div>
        <label className="ach-filters__group">
          <span className="ach-filters__label">カテゴリ</span>
          <select className="ach-select" value={query.category}
            onChange={(e) => update({ category: e.target.value as AchievementQuery['category'] })}>
            <option value="all">すべて</option>
            {ACHIEVEMENT_CATEGORIES.map((category) => <option key={category} value={category}>{CATEGORY_LABEL[category]}</option>)}
          </select>
        </label>
        <label className="ach-filters__group">
          <span className="ach-filters__label">レアリティ</span>
          <select className="ach-select" value={query.rarity}
            onChange={(e) => update({ rarity: e.target.value as AchievementQuery['rarity'] })}>
            <option value="all">すべて</option>
            {ACHIEVEMENT_RARITIES.map((rarity) => <option key={rarity} value={rarity}>{RARITY_LABEL[rarity]}</option>)}
          </select>
        </label>
        <label className="ach-filters__group">
          <span className="ach-filters__label">並べ替え</span>
          <select className="ach-select" value={query.sort} onChange={(e) => update({ sort: e.target.value as AchievementSort })}>
            {SORT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        <span className="ach-filters__label" style={{ marginLeft: 'auto' }}>{views.length} 件表示</span>
      </div>
      </div>

      <div className="ach-panel__list">
        {views.length === 0 ? (
          <div className="ach-empty">条件に合う実績はありません</div>
        ) : (
          <div className="ach-grid">
            {views.map((view) => <AchievementCard key={view.id} view={view} />)}
          </div>
        )}
      </div>
    </div>
  );
}

function AchievementCard({ view }: { view: AchievementView }) {
  const rarityClass = view.unlocked && view.rarity ? ` ach-card--${view.rarity}` : ' ach-card--locked';
  const lockedRarity = !view.unlocked && view.rarity ? ` ach-card--was-${view.rarity}` : '';
  const accentClass = view.accent ? ` ach-accent--${view.accent}` : '';
  const sparks = view.unlocked && view.rarity === 'legendary';
  return (
    <article className={`ach-card${rarityClass}${lockedRarity}${accentClass}${view.concealed ? ' ach-card--concealed' : ''}`}
      aria-label={`${view.title} ${view.unlocked ? '解除済み' : '未解除'}`}>
      {sparks && <span className="ach-card__sparks" aria-hidden="true"><i /><i /><i /><i /></span>}
      <AchievementEmblem rarity={view.rarity} icon={view.icon} mark={view.mark} badge={view.badge} crest={view.crest}
        accent={view.accent} locked={!view.unlocked} concealed={view.concealed} size={56} />
      <div className="ach-card__body">
        <div className="ach-card__head">
          <span className="ach-card__title">{view.title}</span>
          <span className={`ach-card__state ach-card__state--${view.unlocked ? 'done' : 'locked'}`}>
            <GameIcon name={view.unlocked ? 'check' : 'lock'} />{view.unlocked ? '解除済み' : '未解除'}
          </span>
        </div>
        <div className="ach-card__desc">{view.description}</div>
        <div className="ach-card__meta">
          <RarityBadge rarity={view.rarity} />
          <span>{CATEGORY_LABEL[view.category]}</span>
          {view.accent && <span className="ach-op-tag">{ACCENT_LABEL[view.accent]}</span>}
        </div>
        {view.progress && (
          <div className="ach-card__progress">
            <div className="ach-progress" role="progressbar" aria-valuemin={0} aria-valuemax={view.progress.target} aria-valuenow={view.progress.current}>
              <span style={{ width: `${(view.progress.current / view.progress.target) * 100}%` }} />
            </div>
            <span>{view.progress.current} / {view.progress.target}</span>
          </div>
        )}
      </div>
    </article>
  );
}
