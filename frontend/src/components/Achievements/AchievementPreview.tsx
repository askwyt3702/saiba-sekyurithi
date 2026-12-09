// 開発用:実績の一覧と解除通知の見本(?dev=achievements、開発ビルドだけ)。
// 本番の60件の定義を使う。見本の記録(解除状態・戦績)はこの画面の中だけで作り、カード基地(ブラウザ・サーバー)には保存しない。
// コンプリート演出もプレビューとして出し(何度でも再生できる)、「見た」記録は残さない。
import { useMemo, useState } from 'react';
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_RARITIES,
  RARITY_LABEL,
  type AchievementDef,
  type AchievementQuery,
  type AchievementRarity,
} from '../../game/deckbattle/achievements';
import { achievementNotifier } from '../../game/deckbattle/achievementNotifications';
import { createEmptyProfile, type DeckProfile } from '../../game/deckbattle/profile';
import { AchievementPanel } from './AchievementPanel';
import '../DeckBattle/DialogFrame.css';
import '../DeckBattle/DeckBattle.css';
import '../DeckBattle/TerminalTheme.css';
import './Achievements.css';

type UnlockMode = 'partial' | 'all' | 'none';
const UNLOCK_LABEL: Record<UnlockMode, string> = { partial: '一部解除', all: '全解除', none: '全未解除' };

/** 一部解除のときに、進捗バーを見せるため未解除のまま残す累計の実績 */
const PROGRESS_SAMPLES = new Set(['evo_collector', 'card_collector', 'clear_all_operators', 'beast_lv5_all_operators']);
/** 一部解除のときに解除済みにするキャラクターの実績(四人の侵入者の進捗が 2/4 になる) */
const CHARACTER_SAMPLES = new Set(['balanced_clear', 'red_clear', 'red_turn_150', 'blue_retaliation']);

/** 見本の記録。カード基地には保存しない */
function sampleProfile(mode: UnlockMode, hiddenUnlocked: boolean): DeckProfile {
  const base = createEmptyProfile();
  const unlocked = ACHIEVEMENTS.filter((def, i) => {
    if (mode !== 'partial') return mode === 'all';
    if (def.hidden) return hiddenUnlocked && i % 2 === 0;
    if (PROGRESS_SAMPLES.has(def.id)) return false;
    if (def.category === 'character') return CHARACTER_SAMPLES.has(def.id);
    return i % 5 < 2;
  }).map((def) => def.id);
  return {
    ...base,
    seenCardIds: [...base.seenCardIds, 'a', 'b', 'c', 'd', 'e'],
    unlockedBranches: ['x', 'y', 'z'],
    stats: { ...base.stats, runsPlayed: 8, runsWon: 1 },
    achievements: unlocked,
  };
}

/** LEGENDARY 4件(それぞれの専用紋章の通知を確かめる) */
const LEGENDARY_DEFS = ACHIEVEMENTS.filter((def) => def.rarity === 'legendary');

/** レアリティごとの本番の実績(通知の見本に使う。隠し実績は使わない) */
function sampleOf(rarity: AchievementRarity): AchievementDef {
  return ACHIEVEMENTS.find((def) => def.rarity === rarity && !def.hidden) ?? ACHIEVEMENTS[0];
}

export function AchievementPreview() {
  const [mode, setMode] = useState<UnlockMode>('partial');
  const [hiddenUnlocked, setHiddenUnlocked] = useState(false);
  const [characterView, setCharacterView] = useState(false);
  const [held, setHeld] = useState(false);
  const profile = useMemo(() => sampleProfile(mode, hiddenUnlocked), [mode, hiddenUnlocked]);
  const initialQuery: Partial<AchievementQuery> = characterView ? { category: 'character' } : {};

  const show = (defs: AchievementDef[]) => achievementNotifier.enqueueDefs(defs, { allowRepeat: true });
  const toggleHold = () => {
    achievementNotifier.setHold('preview', !held);
    setHeld(!held);
  };

  return (
    <div className="db-overlay db-frame-backdrop" style={{ position: 'fixed', inset: 0 }}>
      <div className="db-result db-result--wide db-hub db-frame">
        <div className="db-hub__head db-frame-head">
          <div>
            <h2 className="db-frame-title db-hub__title">DEV // 実績プレビュー</h2>
            <p className="db-muted" style={{ margin: '2px 0 0' }}>本番の{ACHIEVEMENTS.length}件の定義と、見本の記録で表示します。記録は保存しません。</p>
          </div>
          <a className="db-btn db-btn--ghost" href="?">終了</a>
        </div>
        <div className="ach-filters" style={{ marginBottom: 6 }}>
          <span className="ach-filters__label">通知</span>
          {ACHIEVEMENT_RARITIES.map((rarity) => (
            <button key={rarity} type="button" className="ach-chip" onClick={() => show([sampleOf(rarity)])}>{RARITY_LABEL[rarity]}</button>
          ))}
          <button type="button" className="ach-chip" onClick={() => show(ACHIEVEMENT_RARITIES.map(sampleOf))}>5件同時に解除</button>
          <button type="button" className={`ach-chip${held ? ' ach-chip--on' : ''}`} onClick={toggleHold}>{held ? '保留中(演出中の想定)' : '通知を保留'}</button>
          <button type="button" className="ach-chip" onClick={() => achievementNotifier.clear()}>通知を消す</button>
        </div>
        <div className="ach-filters" style={{ marginBottom: 6 }}>
          <span className="ach-filters__label">LEGENDARY</span>
          {LEGENDARY_DEFS.map((def) => (
            <button key={def.id} type="button" className="ach-chip" onClick={() => show([def])}>{def.title}</button>
          ))}
          <span className="ach-filters__label" style={{ marginLeft: 12 }}>コンプリート</span>
          <button type="button" className="ach-chip" onClick={() => achievementNotifier.requestCompletion({ preview: true })}>演出を再生</button>
          <button type="button" className="ach-chip" onClick={() => achievementNotifier.finishCompletion()}>演出を閉じる</button>
        </div>
        <div className="ach-filters" style={{ marginBottom: 8 }}>
          <span className="ach-filters__label">一覧</span>
          {(Object.keys(UNLOCK_LABEL) as UnlockMode[]).map((value) => (
            <button key={value} type="button" className={`ach-chip${mode === value ? ' ach-chip--on' : ''}`} aria-pressed={mode === value}
              onClick={() => setMode(value)}>{UNLOCK_LABEL[value]}</button>
          ))}
          <button type="button" className={`ach-chip${hiddenUnlocked ? ' ach-chip--on' : ''}`} disabled={mode !== 'partial'}
            onClick={() => setHiddenUnlocked(!hiddenUnlocked)}>
            隠し実績:{hiddenUnlocked ? '一部解除後' : '解除前'}
          </button>
          <span className="ach-filters__label">全解除で 100% COMPLETE 表示</span>
          <button type="button" className={`ach-chip${characterView ? ' ach-chip--on' : ''}`} onClick={() => setCharacterView(!characterView)}>
            キャラクター別
          </button>
        </div>
        <div className="db-hub__body">
          <AchievementPanel key={characterView ? 'character' : 'all'} profile={profile} initialQuery={initialQuery} />
        </div>
      </div>
    </div>
  );
}
