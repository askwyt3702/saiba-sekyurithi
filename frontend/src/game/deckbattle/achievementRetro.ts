// 過去の記録から実績を遡って解除する(実績を足したあと、起動時に1回)。
// 使うのはカード基地(戦績・図鑑)と、正式なランと確かめられた作戦報告だけ。一括解除なので通知・効果音は出さない。
import { evaluateRetroactiveAchievements } from './achievements';
import { readRunHistory } from './operationReport';
import { loadDeckProfile, saveDeckProfile, type StorageLike } from './profile';
import { isVerifiedOfficialRun } from './runRecord';

/** 新しく解除した実績があれば保存して true を返す */
export function applyRetroactiveAchievements(storage?: StorageLike | null): boolean {
  const profile = storage === undefined ? loadDeckProfile() : loadDeckProfile(storage);
  let history: ReturnType<typeof readRunHistory> = [];
  try {
    history = storage === undefined ? readRunHistory() : storage ? readRunHistory(storage) : [];
  } catch {
    history = [];
  }
  const next = evaluateRetroactiveAchievements(profile, history.map((entry) => entry.run).filter(isVerifiedOfficialRun));
  if (next === profile) return false;
  return storage === undefined ? saveDeckProfile(next, undefined, { announce: false }) : saveDeckProfile(next, storage, { announce: false });
}
