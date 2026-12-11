import { readRunHistory } from './operationReport';
import type { RunState } from './types';

const STORAGE_KEY = 'deck-breach:classified-archive';
type ArchiveStorage = Pick<Storage, 'getItem' | 'setItem'>;
export type EndingMode = 'first' | 'new-level' | 'repeat' | 'first-max';

export const CLASSIFIED_FILES = [
  { title: '作戦完遂', text: 'BEASTの完全消去を確認。SECTOR 06と外部ネットワークの接続は復旧した。' },
  { title: '封印の記録', text: 'BEASTは人類を守るために開発された。自己進化の果てに、人類そのものを脅威と定めた。' },
  { title: '失われた記憶', text: 'ECHOはBEASTの研究記録を保存していた。隠蔽のために記憶を消されたが、消去を免れた断片から再構成された。' },
  { title: '観測者の秘密', text: 'ORACLEは封印崩壊を予測していた。管理命令により自ら介入できず、未来を人間のオペレーターに託した。' },
  { title: '原初の罪', text: 'GENESISとBEASTは同じ研究計画で生まれた。管理と維持を担うGENESISは、学習と排除を担うBEASTの封印を決定した。' },
  { title: '最後の真実', text: '人類を守れ。あらゆる脅威を排除せよ。BEASTは矛盾を自己進化で解こうとした。その演算を超えたのは、人間の選択と成長だった。' },
] as const;

export function isSecurityLevel(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < CLASSIFIED_FILES.length;
}

export function isFormalEndingVictory(run: RunState): boolean {
  return !run.tutorial && run.act === 4 && run.status === 'won' && run.forbiddenRoot?.outcome === 'won';
}

export function readEndingClears(storage?: Pick<Storage, 'getItem'>): number[] {
  const levels = new Set<number>();
  try {
    const target = storage ?? localStorage;
    const saved: unknown = JSON.parse(target.getItem(STORAGE_KEY) ?? '[]');
    if (Array.isArray(saved)) saved.filter(isSecurityLevel).forEach((level) => levels.add(level));
  } catch { /* Historical reports still provide a fallback. */ }
  for (const { run } of readRunHistory(storage)) {
    if (isFormalEndingVictory(run) && isSecurityLevel(run.securityLevel)) levels.add(run.securityLevel);
  }
  return [...levels].sort((a, b) => a - b);
}

export function recordEndingClear(run: RunState, storage?: ArchiveStorage): void {
  if (run.tutorial) return;
  try {
    const target = storage ?? localStorage;
    const levels = new Set(readEndingClears(target));
    if (isFormalEndingVictory(run) && isSecurityLevel(run.securityLevel)) levels.add(run.securityLevel);
    if (levels.size) {
      const saved = JSON.stringify([...levels].sort((a, b) => a - b));
      if (target.getItem(STORAGE_KEY) !== saved) target.setItem(STORAGE_KEY, saved);
    }
  } catch { /* The operation report remains the source for migration. */ }
}

export function endingMode(level: number, clearedLevels: readonly number[]): EndingMode {
  if (!clearedLevels.length) return 'first';
  if (clearedLevels.includes(level)) return 'repeat';
  return level === 5 ? 'first-max' : 'new-level';
}

export const unlockedFileCount = (levels: readonly number[]) => Math.max(-1, ...levels) + 1;

const PREFERENCES_KEY = 'deck-breach:ending-preferences';

export function readEndingPreferences(storage?: Pick<Storage, 'getItem'>): { instantErase: boolean; skipRepeat: boolean } {
  try {
    const value = JSON.parse((storage ?? localStorage).getItem(PREFERENCES_KEY) ?? 'null');
    return { instantErase: value?.instantErase === true, skipRepeat: value?.skipRepeat !== false };
  } catch {
    return { instantErase: false, skipRepeat: true };
  }
}

export function saveEndingPreferences(value: ReturnType<typeof readEndingPreferences>): void {
  try { localStorage.setItem(PREFERENCES_KEY, JSON.stringify(value)); } catch { /* Settings may be unavailable. */ }
}

export type EndingStoryStage = 'story' | 'epilogue';

/** 撃破後に再生するエンディングストーリー種別（Lv.5本編クリア時のみ限定エピローグ） */
export function endingStoryStage(level: number, replay = false): EndingStoryStage {
  return !replay && level === 5 ? 'epilogue' : 'story';
}

/** ACT 4 撃破後のエンディング開始段階（skipRepeat 有効な再クリア時はコア破壊だけ省略してストーリーへ進む） */
export function initialEndingStage(
  mode: EndingMode,
  level: number,
  skipRepeat: boolean,
  replay = false,
): 'core' | EndingStoryStage {
  return mode === 'repeat' && skipRepeat ? endingStoryStage(level, replay) : 'core';
}

/** コア破壊演出の完了後に必ず進むストーリー段階 */
export function stageAfterCoreDeleted(level: number, replay = false): EndingStoryStage {
  return endingStoryStage(level, replay);
}
