// 画面で使うカード基地の保存の仕組み(1つだけ作る)。接続先は環境変数 VITE_API_BASE で変えられる。
import { shouldAutoPlayCompletion } from './achievementCompletion';
import { achievementNotifier } from './achievementNotifications';
import { applyRetroactiveAchievements } from './achievementRetro';
import { createPlayerSync } from './playerSync';
import { loadDeckProfile, setAchievementUnlockListener, setProfileSaveListener } from './profile';

export const API_BASE: string = import.meta.env.VITE_API_BASE ?? 'http://localhost:8000';

function browserStorage() {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

export const playerSync = createPlayerSync({ api: { base: API_BASE }, storage: browserStorage() });

/**
 * 起動時に1回呼ぶ。カード基地を保存するたびにサーバーへも送るようにし、サーバーの内容を読み込む。
 * 実績が解除されて保存されたら解除通知を出す。サーバーとの照らし合わせが終わったら、過去の記録から遡って解除する
 * (サーバーの内容で上書きされたあとに行い、一括解除の通知は出さない)。
 */
export function startPlayerSync(): void {
  setProfileSaveListener((profile) => playerSync.onProfileSaved(profile));
  setAchievementUnlockListener((ids) => {
    achievementNotifier.enqueue(ids);
    requestCompletionIfDue();
  });
  void playerSync.start().finally(() => {
    applyRetroactiveAchievements();
    requestCompletionIfDue();
  });
}

/** 正式な実績をすべて解除していて、まだコンプリート演出を見ていなければ予約する(通知のあと、安全な場面で出る) */
function requestCompletionIfDue(): void {
  try {
    if (shouldAutoPlayCompletion(loadDeckProfile().achievements)) achievementNotifier.requestCompletion();
  } catch {
    // カード基地を読めないときは何もしない
  }
}
