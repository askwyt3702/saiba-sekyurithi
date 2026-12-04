// ストーリー演出の閲覧状態と設定。ゲームの進行データ(ラン・カード基地)とは別のキーに保存する。
// オープニングの再生・スキップ・再閲覧で、ほかの保存データを消したり書き換えたりしない。
import type { StorageLike as ProfileStorage } from '../deckbattle/profile';

type StorageLike = ProfileStorage & { removeItem?(key: string): void };

export const INTRO_SEEN_KEY = 'deck-breach:story-intro-seen-v1';
export const STORY_AUTO_KEY = 'deck-breach:story-auto-v1';
export const NAME_SETUP_KEY = 'deck-breach:player-name-setup-v1';
/** 再生中にリロードしたとき、同じ場面から再開するための一時保存(sessionStorage) */
export const INTRO_RESUME_KEY = 'deck-breach:story-intro-resume-v1';

/** オープニングを見終えたあとに進む画面 */
export type IntroNext = 'mission' | 'tutorial' | 'title';
const NEXT_SCREENS: readonly IntroNext[] = ['mission', 'tutorial', 'title'];

export interface IntroResume {
  /** 再開する場面の番号(0 から。scenes.length はタイトル表示) */
  scene: number;
  next: IntroNext;
}

function localStore(): StorageLike | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

function sessionStore(): StorageLike | null {
  try {
    return typeof window !== 'undefined' && window.sessionStorage ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

function read(storage: StorageLike | null, key: string): string | null {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function write(storage: StorageLike | null, key: string, value: string | null): void {
  try {
    if (value === null) storage?.removeItem?.(key);
    else storage?.setItem(key, value);
  } catch {
    // 保存できなくても演出は最後まで見られる
  }
}

export function hasSeenIntro(storage: StorageLike | null = localStore()): boolean {
  return read(storage, INTRO_SEEN_KEY) === '1';
}

export function markIntroSeen(storage: StorageLike | null = localStore()): void {
  write(storage, INTRO_SEEN_KEY, '1');
}

/** 新規作戦開始のときにオープニングを流すか。見たことがなければ流す(続きからは流さない) */
export function shouldPlayIntroOnNewRun(storage: StorageLike | null = localStore()): boolean {
  return !hasSeenIntro(storage);
}

/** 2回目以降の起動時のみオープニングのスキップを許可する(1回目はスキップ不可) */
export function canSkipIntro(storage: StorageLike | null = localStore()): boolean {
  return hasSeenIntro(storage);
}

export function hasCompletedNameSetup(storage: StorageLike | null = localStore()): boolean {
  return read(storage, NAME_SETUP_KEY) === '1';
}

export function markNameSetupCompleted(storage: StorageLike | null = localStore()): void {
  write(storage, NAME_SETUP_KEY, '1');
}

/** ストーリー終盤の「作戦開始」押下時に名前登録モーダルを出すか(初回未登録のみ true) */
export function shouldPromptPlayerName({
  hasRegisteredPlayer,
  storage = localStore(),
}: {
  hasRegisteredPlayer: boolean;
  storage?: StorageLike | null;
}): boolean {
  return !hasRegisteredPlayer && !hasCompletedNameSetup(storage);
}

export function isStoryAutoEnabled(storage: StorageLike | null = localStore()): boolean {
  return read(storage, STORY_AUTO_KEY) === '1';
}

export function setStoryAutoEnabled(enabled: boolean, storage: StorageLike | null = localStore()): void {
  write(storage, STORY_AUTO_KEY, enabled ? '1' : '0');
}

export function saveIntroResume(resume: IntroResume, storage: StorageLike | null = sessionStore()): void {
  write(storage, INTRO_RESUME_KEY, JSON.stringify(resume));
}

/** 一時保存を読む。形が正しくなければ使わない */
export function readIntroResume(sceneCount: number, storage: StorageLike | null = sessionStore()): IntroResume | null {
  const raw = read(storage, INTRO_RESUME_KEY);
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<IntroResume>;
    if (typeof value.scene !== 'number' || !Number.isInteger(value.scene) || value.scene < 0 || value.scene > sceneCount) return null;
    if (!NEXT_SCREENS.includes(value.next as IntroNext)) return null;
    return { scene: value.scene, next: value.next as IntroNext };
  } catch {
    return null;
  }
}

export function clearIntroResume(storage: StorageLike | null = sessionStore()): void {
  write(storage, INTRO_RESUME_KEY, null);
}
