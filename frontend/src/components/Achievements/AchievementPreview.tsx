// 開発用:実績の一覧と解除通知の見本(?dev=achievements、開発ビルドだけ)。
// 見本の実績・記録はこの画面の中だけで使い、カード基地(ブラウザ・サーバー)には保存しない。
import { useMemo, useState } from 'react';
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENT_RARITIES,
  RARITY_LABEL,
  type AchievementCategory,
  type AchievementDef,
  type AchievementRarity,
} from '../../game/deckbattle/achievements';
import { achievementNotifier } from '../../game/deckbattle/achievementNotifications';
import type { GameIconName } from '../../game/deckbattle/icons';
import { createEmptyProfile, type DeckProfile } from '../../game/deckbattle/profile';
import { AchievementPanel } from './AchievementPanel';
import '../DeckBattle/DialogFrame.css';
import '../DeckBattle/DeckBattle.css';
import '../DeckBattle/TerminalTheme.css';
import './Achievements.css';

const SAMPLE_ICONS: GameIconName[] = ['attack', 'shield', 'burn', 'combo', 'energy', 'boss', 'elite', 'target', 'brain', 'map', 'evolve', 'layers', 'redTeam', 'blueTeam', 'thermalOps', 'zeroDay'];
const SAMPLE_TITLES: Record<AchievementCategory, string[]> = {
  progress: ['第1層突破', '第3層突破', 'BEAST到達', 'セキュリティLv.3 突破', 'セキュリティLv.5 突破', '最深部の記録', '連続作戦成功', '全ルート踏破', 'ACT 2 無休憩', '最短突破'],
  combat: ['一撃100', '無傷の勝利', 'HP1の逆転', 'ウイルス撃破', '反撃撃破', '鉄壁の防御', '連鎖燃焼', '過剰殺傷', '10連撃', 'ファイアウォール50'],
  character: ['バランス型 制覇', 'レッドチーム 制覇', 'ブルーチーム 制覇', 'サーマルOps 制覇', '全員でクリア', '初期デッキのまま'],
  deck: ['デッキ40枚', 'デッキ10枚以下', 'Lv.3 が5枚', 'レリック10個', '呪いだらけ', '全プロトコル使用', 'ブート3枚', '消去10枚'],
  knowledge: ['クイズ10連続正解', '弱点ノート制覇', 'ハプニング10種', '全問題に挑戦', '図鑑コンプリート', '解説を読破', 'カテゴリ全問正解'],
  challenge: ['カードを1枚も取らない', '休憩なしで突破', 'ショップ未使用', '時間内クリア', '最高難度で無傷', '全実績解除', 'ノーリロール'],
  hidden: ['隠された研究記録', 'ECHOの断片', 'ORACLEの予言', '原初の罪', '最後の真実'],
};
const RARITY_FOR_INDEX: AchievementRarity[] = ['bronze', 'bronze', 'silver', 'silver', 'gold', 'gold', 'platinum', 'legendary'];

/** 見本の実績(既存7件+見本53件=60件)。解除判定は使わない */
function buildSampleDefs(): AchievementDef[] {
  const samples: AchievementDef[] = [];
  let n = 0;
  for (const category of ACHIEVEMENT_CATEGORIES) {
    SAMPLE_TITLES[category].forEach((title, i) => {
      const rarity = RARITY_FOR_INDEX[(i + n) % RARITY_FOR_INDEX.length];
      const counted = i % 3 === 0;
      samples.push({
        id: `preview_${category}_${i}`,
        icon: SAMPLE_ICONS[(i + n) % SAMPLE_ICONS.length],
        title,
        description: `${title}の見本の解除条件。実績が増えたときの並びと長さを確かめる文章。`,
        rarity,
        category,
        hidden: category === 'hidden',
        unlocked: () => false,
        progress: counted ? () => ({ current: (i * 3 + n) % 10, target: 10 }) : undefined,
      });
      n += 1;
    });
  }
  return [...ACHIEVEMENTS, ...samples.slice(0, 60 - ACHIEVEMENTS.length)];
}

const LEGENDARY_SAMPLE: AchievementDef = {
  id: 'preview_toast_legendary', icon: 'boss', title: 'BEASTを超えし者', description: 'セキュリティLv.5 で BEAST を無傷で撃破する。',
  rarity: 'legendary', category: 'challenge', unlocked: () => false,
};
const TOAST_SAMPLES: Record<AchievementRarity, AchievementDef> = {
  bronze: { id: 'preview_toast_bronze', icon: 'elite', title: '強敵突破', description: 'エリートを撃破する。', rarity: 'bronze', category: 'combat', unlocked: () => false },
  silver: { id: 'preview_toast_silver', icon: 'trophy', title: 'ボス撃破', description: 'ランを最後まで進め、最上階のボスを倒す。', rarity: 'silver', category: 'progress', unlocked: () => false },
  gold: { id: 'preview_toast_gold', icon: 'combo', title: '一撃100', description: '1ターンに合計100ダメージを与える。', rarity: 'gold', category: 'combat', unlocked: () => false },
  platinum: { id: 'preview_toast_platinum', icon: 'shield', title: '鉄壁の管理者', description: 'セキュリティLv.3 以上で、一度もHPを減らさずにACT 3 をクリアする。', rarity: 'platinum', category: 'challenge', unlocked: () => false },
  legendary: LEGENDARY_SAMPLE,
};

export function AchievementPreview() {
  const [large, setLarge] = useState(true);
  const [hiddenUnlocked, setHiddenUnlocked] = useState(false);
  const [held, setHeld] = useState(false);
  const defs = useMemo(() => (large ? buildSampleDefs() : [...ACHIEVEMENTS]), [large]);
  // 見本の記録:約4割を解除済みにする。隠し実績は切り替えで解除前/後を見る
  const profile = useMemo<DeckProfile>(() => {
    const base = createEmptyProfile();
    const unlocked = defs.filter((def, i) => (def.hidden ? hiddenUnlocked && i % 2 === 0 : i % 5 < 2)).map((def) => def.id);
    return { ...base, seenCardIds: [...base.seenCardIds, 'a', 'b', 'c'], unlockedBranches: ['x', 'y'], achievements: unlocked };
  }, [defs, hiddenUnlocked]);

  const show = (rarities: AchievementRarity[]) => achievementNotifier.enqueueDefs(rarities.map((r) => TOAST_SAMPLES[r]), { allowRepeat: true });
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
            <p className="db-muted" style={{ margin: '2px 0 0' }}>見本の実績・記録はこの画面だけで使い、保存しません。</p>
          </div>
          <a className="db-btn db-btn--ghost" href="?">終了</a>
        </div>
        <div className="ach-filters" style={{ marginBottom: 8 }}>
          <span className="ach-filters__label">通知</span>
          {ACHIEVEMENT_RARITIES.map((rarity) => (
            <button key={rarity} type="button" className="ach-chip" onClick={() => show([rarity])}>{RARITY_LABEL[rarity]}</button>
          ))}
          <button type="button" className="ach-chip" onClick={() => show(['bronze', 'silver', 'gold', 'platinum', 'legendary'])}>5件連続</button>
          <button type="button" className={`ach-chip${held ? ' ach-chip--on' : ''}`} onClick={toggleHold}>{held ? '保留中(演出中の想定)' : '通知を保留'}</button>
          <button type="button" className="ach-chip" onClick={() => achievementNotifier.clear()}>通知を消す</button>
          <span className="ach-filters__label" style={{ marginLeft: 12 }}>一覧</span>
          <button type="button" className={`ach-chip${large ? ' ach-chip--on' : ''}`} onClick={() => setLarge(!large)}>{large ? '60件' : '既存7件'}</button>
          <button type="button" className={`ach-chip${hiddenUnlocked ? ' ach-chip--on' : ''}`} onClick={() => setHiddenUnlocked(!hiddenUnlocked)}>
            隠し実績:{hiddenUnlocked ? '一部解除後' : '解除前'}
          </button>
        </div>
        <div className="db-hub__body">
          <AchievementPanel profile={profile} defs={defs} />
        </div>
      </div>
    </div>
  );
}
