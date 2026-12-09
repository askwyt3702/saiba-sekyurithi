// 実績解除通知の順番待ち。画面に依存しない(表示と時間の管理は components/Achievements/AchievementToast.tsx)。
// - 同時に解除された実績は1件ずつ順番に出す
// - 同じ実績はこの起動中に1回しか出さない
// - BEAST の覚醒・撃破演出やエンディングなど、止めておく理由があるあいだは次の通知を出さない
import { findAchievement, type AchievementDef } from './achievements';

export interface AchievementNotifierSnapshot {
  /** 表示中の実績 */
  current: AchievementDef | null;
  /** 表示ごとに変わる番号(同じ実績を開発用プレビューで出し直したときも区別する) */
  serial: number;
  /** 順番待ちの件数 */
  waiting: number;
  /** 止めている理由があるか */
  held: boolean;
}

export interface AchievementNotifier {
  /** 解除された実績のIDを順番待ちに足す。知らないID・一度出したIDは無視する */
  enqueue(ids: readonly string[]): void;
  /** 定義をそのまま順番待ちに足す(開発用プレビュー用。保存とは関係しない) */
  enqueueDefs(defs: readonly AchievementDef[], options?: { allowRepeat?: boolean }): void;
  /** 表示中の通知を閉じ、次を出す */
  dismiss(): void;
  /** reason ごとに通知を止める/再開する */
  setHold(reason: string, held: boolean): void;
  /** 順番待ちと表示中の通知を捨てる(開発用プレビュー用) */
  clear(): void;
  getSnapshot(): AchievementNotifierSnapshot;
  subscribe(listener: () => void): () => void;
}

export function createAchievementNotifier(resolve: (id: string) => AchievementDef | undefined = findAchievement): AchievementNotifier {
  const queue: AchievementDef[] = [];
  const announced = new Set<string>();
  const holds = new Set<string>();
  const listeners = new Set<() => void>();
  let snapshot: AchievementNotifierSnapshot = { current: null, serial: 0, waiting: 0, held: false };

  const publish = (next: Partial<AchievementNotifierSnapshot>) => {
    snapshot = { ...snapshot, ...next, waiting: queue.length, held: holds.size > 0 };
    for (const listener of listeners) listener();
  };
  const advance = () => {
    if (snapshot.current || holds.size > 0 || queue.length === 0) {
      publish({});
      return;
    }
    const current = queue.shift() ?? null;
    publish({ current, serial: snapshot.serial + 1 });
  };
  const push = (defs: readonly AchievementDef[], allowRepeat: boolean) => {
    for (const def of defs) {
      if (!allowRepeat && announced.has(def.id)) continue;
      announced.add(def.id);
      queue.push(def);
    }
    advance();
  };

  return {
    enqueue(ids) {
      push(ids.map((id) => resolve(id)).filter((def): def is AchievementDef => Boolean(def)), false);
    },
    enqueueDefs(defs, options = {}) {
      push(defs, Boolean(options.allowRepeat));
    },
    dismiss() {
      if (!snapshot.current) return;
      snapshot = { ...snapshot, current: null };
      advance();
    },
    setHold(reason, held) {
      const had = holds.has(reason);
      if (held === had) return;
      if (held) holds.add(reason);
      else holds.delete(reason);
      advance();
    },
    clear() {
      queue.length = 0;
      publish({ current: null });
    },
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** 画面で使う通知の順番待ち(1つだけ) */
export const achievementNotifier = createAchievementNotifier();
