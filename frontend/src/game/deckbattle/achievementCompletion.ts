// 全実績コンプリートの判定と「演出を見たか」の記録。画面に依存しない(演出は components/Achievements/AchievementComplete.tsx)。
// - 正式な実績(ACHIEVEMENTS)をすべて解除したときだけコンプリートとする。61件目の実績は作らない
// - 自動再生は初めて達成したときの1回だけ。見たことはこのブラウザに残し、再読み込みやセーブ・ロードで繰り返さない
// - カード基地(サーバーへ送る内容)には足さない。別のブラウザで初めて開いたときは、そこで1回だけ再生される
import { ACHIEVEMENTS, type AchievementDef } from './achievements';

export const COMPLETION_SEEN_KEY = 'deck-breach:achievement-complete-seen';

type ReadStorage = Pick<Storage, 'getItem'>;
type WriteStorage = Pick<Storage, 'getItem' | 'setItem'>;

function browserStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

/** 正式な実績をすべて解除したか */
export function isAchievementComplete(unlockedIds: readonly string[], defs: readonly AchievementDef[] = ACHIEVEMENTS): boolean {
  if (!defs.length) return false;
  const owned = new Set(unlockedIds);
  return defs.every((def) => owned.has(def.id));
}

export function hasSeenCompletion(storage: ReadStorage | null = browserStorage()): boolean {
  try {
    return storage?.getItem(COMPLETION_SEEN_KEY) != null;
  } catch {
    return false;
  }
}

/** 演出を見たことを残す(見始めたときに呼ぶ。途中で閉じても、もう自動では出さない) */
export function markCompletionSeen(storage: WriteStorage | null = browserStorage(), now = Date.now()): void {
  try {
    if (storage && storage.getItem(COMPLETION_SEEN_KEY) == null) storage.setItem(COMPLETION_SEEN_KEY, new Date(now).toISOString());
  } catch {
    // 保存できない環境では、起動のたびに1回出ることがある(解除の記録には影響しない)
  }
}

/** コンプリート演出を自動で出すか(初めて達成したときだけ) */
export function shouldAutoPlayCompletion(unlockedIds: readonly string[], storage: ReadStorage | null = browserStorage(),
  defs: readonly AchievementDef[] = ACHIEVEMENTS): boolean {
  return isAchievementComplete(unlockedIds, defs) && !hasSeenCompletion(storage);
}
