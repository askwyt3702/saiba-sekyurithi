// 実績解除通知の順番待ち。画面に依存しない(表示と時間の管理は components/Achievements/AchievementToast.tsx)。
// - 同時に解除された実績は1件ずつ順番に出す
// - 同じ実績はこの起動中に1回しか出さない
// - BEAST の覚醒・撃破演出やエンディングなど、止めておく理由があるあいだは次の通知を出さない
// - 全実績コンプリートの演出は、通知をすべて出し終え、止める理由も戦闘などの場面の理由もないときに出す
import { findAchievement, type AchievementDef } from './achievements';

export interface AchievementCompletionShow {
  /** 表示ごとに変わる番号 */
  serial: number;
  /** 開発用プレビュー(見たことを保存しない) */
  preview: boolean;
}

export interface AchievementNotifierSnapshot {
  /** 表示中の実績 */
  current: AchievementDef | null;
  /** 表示ごとに変わる番号(同じ実績を開発用プレビューで出し直したときも区別する) */
  serial: number;
  /** 順番待ちの件数 */
  waiting: number;
  /** 止めている理由があるか */
  held: boolean;
  /** 再生中のコンプリート演出 */
  completion: AchievementCompletionShow | null;
}

export interface AchievementNotifier {
  /** 解除された実績のIDを順番待ちに足す。知らないID・一度出したIDは無視する */
  enqueue(ids: readonly string[]): void;
  /** 定義をそのまま順番待ちに足す(開発用プレビュー用。保存とは関係しない) */
  enqueueDefs(defs: readonly AchievementDef[], options?: { allowRepeat?: boolean }): void;
  /** 表示中の通知を閉じ、次を出す */
  dismiss(): void;
  /** reason ごとに通知を止める/再開する(コンプリート演出も止まる) */
  setHold(reason: string, held: boolean): void;
  /** reason ごとにコンプリート演出だけを止める(戦闘中など。通知は止めない) */
  setCompletionBlock(reason: string, blocked: boolean): void;
  /** コンプリート演出を予約する。通知を出し終えて、止める理由が無くなったら出す */
  requestCompletion(options?: { preview?: boolean }): void;
  /** コンプリート演出を閉じる */
  finishCompletion(): void;
  /** 順番待ちと表示中の通知・演出を捨てる(開発用プレビュー用) */
  clear(): void;
  getSnapshot(): AchievementNotifierSnapshot;
  subscribe(listener: () => void): () => void;
}

export function createAchievementNotifier(resolve: (id: string) => AchievementDef | undefined = findAchievement): AchievementNotifier {
  const queue: AchievementDef[] = [];
  const announced = new Set<string>();
  const holds = new Set<string>();
  const completionBlocks = new Set<string>();
  const listeners = new Set<() => void>();
  let pendingCompletion: { preview: boolean } | null = null;
  let completionSerial = 0;
  let snapshot: AchievementNotifierSnapshot = { current: null, serial: 0, waiting: 0, held: false, completion: null };

  const publish = (next: Partial<AchievementNotifierSnapshot>) => {
    snapshot = { ...snapshot, ...next, waiting: queue.length, held: holds.size > 0 };
    for (const listener of listeners) listener();
  };
  const advance = () => {
    // コンプリート演出の再生中は、新しい通知を待たせる
    if (snapshot.current || snapshot.completion || holds.size > 0) {
      publish({});
      return;
    }
    if (queue.length > 0) {
      const current = queue.shift() ?? null;
      publish({ current, serial: snapshot.serial + 1 });
      return;
    }
    if (pendingCompletion && completionBlocks.size === 0) {
      completionSerial += 1;
      const completion = { serial: completionSerial, preview: pendingCompletion.preview };
      pendingCompletion = null;
      publish({ completion });
      return;
    }
    publish({});
  };
  const push = (defs: readonly AchievementDef[], allowRepeat: boolean) => {
    for (const def of defs) {
      if (!allowRepeat && announced.has(def.id)) continue;
      announced.add(def.id);
      queue.push(def);
    }
    advance();
  };
  const toggle = (set: Set<string>, reason: string, on: boolean) => {
    if (on === set.has(reason)) return;
    if (on) set.add(reason);
    else set.delete(reason);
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
      toggle(holds, reason, held);
    },
    setCompletionBlock(reason, blocked) {
      toggle(completionBlocks, reason, blocked);
    },
    requestCompletion(options = {}) {
      // 再生中・予約済みなら重ねない
      if (snapshot.completion || pendingCompletion) return;
      pendingCompletion = { preview: Boolean(options.preview) };
      advance();
    },
    finishCompletion() {
      if (!snapshot.completion) return;
      snapshot = { ...snapshot, completion: null };
      advance();
    },
    clear() {
      queue.length = 0;
      pendingCompletion = null;
      publish({ current: null, completion: null });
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
