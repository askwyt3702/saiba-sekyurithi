// ストーリー演出(オープニングなど)のデータの形と、文字送りの時間の計算。
// 画面には依存しない純粋な関数だけを置く(テストから直接呼べるようにするため)。
// 今はオープニングだけだが、各ACTの会話やエンディングも同じ形のデータで追加できる。

/** 演出の効果音。実際の音は game/sound/storyAudio.ts が作る */
export type StorySfx = 'sealDoor' | 'signalLost' | 'connect' | 'title';

/** BGMの雰囲気。0:穏やか 1:不穏 2:暗い 3:タイトル */
export type StoryMood = 0 | 1 | 2 | 3;

/** 画面の色調。CSS の data-tone で切り替える */
export type StoryTone = 'sepia' | 'dim' | 'seal' | 'alert' | 'awaken' | 'black' | 'color' | 'dawn' | 'memory';

export interface StoryParagraph {
  text: string;
  /** この段落を表示し始める前の間(ミリ秒)。省略時は PARAGRAPH_PAUSE_MS */
  pauseBefore?: number;
  /** この段落を表示し始めるときに鳴らす効果音 */
  sfx?: StorySfx;
  /** この段落を表示し始めるときに、BGMを一時的に小さくする */
  duck?: boolean;
}

export interface StoryScene {
  id: string;
  /** 一枚絵のパス(public/ からの相対)。無ければ黒い画面に文章だけを出す */
  image?: string;
  /** 画像の説明(読み上げ用・読み込み失敗時) */
  imageAlt?: string;
  /** 仮素材なら true。完成素材に差し替えたら外す */
  placeholder?: boolean;
  /** ドット絵風に描くときの横の画素数。完成素材(元からドット絵)なら省略してよい */
  pixelWidth?: number;
  tone: StoryTone;
  mood: StoryMood;
  paragraphs: StoryParagraph[];
  /** 自動送りのとき、全文を表示してから次へ進むまでの時間 */
  holdMs: number;
  fadeInMs?: number;
  fadeOutMs?: number;
  /** 全文を表示し終えたときに鳴らす効果音 */
  doneSfx?: StorySfx;
}

/** 最後のタイトル表示。黒い画面の文章 → 接続の表示 → タイトル */
export interface StoryTitleScene {
  id: string;
  paragraphs: StoryParagraph[];
  /** 文章を出し終えてから、接続の表示を始めるまで */
  systemDelayMs: number;
  system: string[];
  /** 接続の表示1行ごとの間隔 */
  systemStepMs: number;
  /** 接続の表示を終えてからタイトルを出すまで */
  titleDelayMs: number;
  title: string[];
  /** タイトルロゴ画像(public/ からの相対)。指定時はテキストの代わりにロゴ画像を表示する */
  titleImage?: string;
  /** 自動送りのとき、タイトルを出してから終えるまで */
  holdMs: number;
}

export interface StoryScript {
  id: string;
  scenes: StoryScene[];
  finale: StoryTitleScene;
}

// 文字送りの速さ。企画:1文字35〜55ms、句読点や改行で短い間
export const CHAR_MS = 48;
export const COMMA_PAUSE_MS = 170;
export const PERIOD_PAUSE_MS = 380;
export const NEWLINE_PAUSE_MS = 240;
export const PARAGRAPH_PAUSE_MS = 700;
export const DEFAULT_FADE_IN_MS = 900;
export const DEFAULT_FADE_OUT_MS = 700;
/** 文章は、絵のフェードインがこの割合まで進んだところで出し始める */
export const TEXT_START_RATIO = 0.6;

/** 場面が始まってから、文字送りを始めるまで */
export function textStartDelay(scene: Pick<StoryScene, 'fadeInMs'>): number {
  return Math.round((scene.fadeInMs ?? DEFAULT_FADE_IN_MS) * TEXT_START_RATIO);
}
/** 全文を表示した直後は、次へ進む操作を少しだけ受け付けない(連打で読み飛ばさないため) */
export const ADVANCE_GUARD_MS = 320;

export interface TypeSchedule {
  /** 段落を空行でつないだ全文 */
  text: string;
  /** times[i] = i 文字目が表示される時刻(ミリ秒) */
  times: number[];
  /** 各段落の最初の文字の位置と、その時刻 */
  paragraphs: { index: number; at: number }[];
  /** 全文を表示し終える時刻 */
  total: number;
}

function pauseAfter(char: string): number {
  if (char === '、' || char === ',') return COMMA_PAUSE_MS;
  if (char === '。' || char === '…' || char === '!' || char === '?') return PERIOD_PAUSE_MS;
  if (char === '\n') return NEWLINE_PAUSE_MS;
  return 0;
}

/** 段落ごとの文章から、1文字ずつ表示する時刻を決める */
export function buildTypeSchedule(paragraphs: readonly StoryParagraph[], charMs = CHAR_MS): TypeSchedule {
  let text = '';
  const times: number[] = [];
  const starts: { index: number; at: number }[] = [];
  let t = 0;
  paragraphs.forEach((paragraph, i) => {
    t += paragraph.pauseBefore ?? (i === 0 ? 0 : PARAGRAPH_PAUSE_MS);
    if (i > 0) {
      // 段落の区切り(空行)は、次の段落の最初の文字と同時に出す
      for (const ch of '\n\n') {
        text += ch;
        times.push(t);
      }
    }
    starts.push({ index: text.length, at: t });
    for (const ch of Array.from(paragraph.text)) {
      text += ch;
      times.push(t);
      t += (ch === '\n' ? 0 : charMs) + pauseAfter(ch);
    }
  });
  const last = times.length ? times[times.length - 1] : 0;
  return { text, times, paragraphs: starts, total: last };
}

/** 経過時間 elapsed の時点で表示されている文字数 */
export function visibleLength(schedule: TypeSchedule, elapsed: number): number {
  const { times } = schedule;
  let lo = 0;
  let hi = times.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (times[mid] <= elapsed) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** タイトル表示の各段階の時刻(文章を出し終えた時刻を 0 とする) */
export function finaleTimeline(finale: StoryTitleScene): { systemAt: number[]; titleAt: number; end: number } {
  const systemAt = finale.system.map((_, i) => finale.systemDelayMs + i * finale.systemStepMs);
  const titleAt = finale.systemDelayMs + Math.max(0, finale.system.length - 1) * finale.systemStepMs + finale.titleDelayMs;
  return { systemAt, titleAt, end: titleAt + finale.holdMs };
}

/** 自動送りで最後まで見たときの、だいたいの合計時間(ミリ秒) */
export function autoPlayDuration(script: StoryScript): number {
  const scenes = script.scenes.reduce((sum, scene) =>
    sum + textStartDelay(scene) + buildTypeSchedule(scene.paragraphs).total + scene.holdMs +
    (scene.fadeOutMs ?? DEFAULT_FADE_OUT_MS), 0);
  const finale = DEFAULT_FADE_IN_MS + buildTypeSchedule(script.finale.paragraphs).total + finaleTimeline(script.finale).end;
  return scenes + finale;
}

/** 経過時間 elapsed までに表示し始めた段落の番号(効果音を1回だけ鳴らすため) */
export function startedParagraphs(schedule: TypeSchedule, elapsed: number): number[] {
  return schedule.paragraphs.flatMap((p, i) => (p.at <= elapsed ? [i] : []));
}
