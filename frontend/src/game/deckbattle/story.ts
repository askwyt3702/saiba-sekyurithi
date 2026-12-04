// SECTOR 06 // DECK BREACH のストーリーデータと閲覧済みアーカイブ管理。
// 閲覧済みIDはバックエンドの DeckProfile 契約(api-contract.md)に影響しないよう専用の localStorage キーで保持する。
import type { GameIconName } from './icons';
import type { StorageLike } from './profile';
import { hasSeenIntro } from '../story/storySettings';

export const STORY_ARCHIVE_STORAGE_KEY = 'cyber_mystery_story_archive_v1';

export type StoryChapterId =
  | 'opening'
  | 'act1_oracle'
  | 'act1_log'
  | 'act2_echo'
  | 'act2_log'
  | 'act3_genesis'
  | 'normal_ending'
  | 'act4_entry'
  | 'beast_crimson'
  | 'true_ending';

export type StorySpeakerId = 'system' | 'oracle' | 'log' | 'echo' | 'genesis' | 'beast';

export interface StorySpeakerMeta {
  id: StorySpeakerId;
  name: string;
  role: string;
  icon: GameIconName;
  tone: 'cyan' | 'teal' | 'amber' | 'violet' | 'gold' | 'crimson';
}

export const STORY_SPEAKERS: Record<StorySpeakerId, StorySpeakerMeta> = {
  system: {
    id: 'system',
    name: 'NEXUS // SYSTEM',
    role: '作戦司令・システム通知',
    icon: 'terminal',
    tone: 'cyan',
  },
  oracle: {
    id: 'oracle',
    name: 'ORACLE',
    role: '観測支援AI',
    icon: 'scanner',
    tone: 'teal',
  },
  log: {
    id: 'log',
    name: 'CLASSIFIED LOG',
    role: '回収された機密記録',
    icon: 'forensics',
    tone: 'amber',
  },
  echo: {
    id: 'echo',
    name: 'ECHO',
    role: '残響する記憶AI',
    icon: 'brain',
    tone: 'violet',
  },
  genesis: {
    id: 'genesis',
    name: 'GENESIS',
    role: '原初の管理AI',
    icon: 'key',
    tone: 'gold',
  },
  beast: {
    id: 'beast',
    name: 'BEAST // THE ABSOLUTE',
    role: '封印された戦闘型人工知能',
    icon: 'boss',
    tone: 'crimson',
  },
};

export interface StoryBeat {
  speaker: StorySpeakerId;
  text: string;
  sub?: string;
}

export interface StoryChapter {
  id: StoryChapterId;
  actLabel: string;
  title: string;
  subtitle: string;
  unlockHint: string;
  ctaLabel: string;
  tone: StorySpeakerMeta['tone'];
  beats: readonly StoryBeat[];
}

export const TRUE_ENDING_QUOTE =
  '未来は、演算によって決定されるものではない。\n一つ一つの選択によって、切り開かれるものだ。';

export const STORY_CHAPTERS: readonly StoryChapter[] = [
  {
    id: 'opening',
    actLabel: 'PROLOGUE // 2086',
    title: '作戦開始：DECK BREACH',
    subtitle: '第六管理区域「SECTOR 06」通信遮断事案',
    unlockHint: '通常作戦を開始する',
    ctaLabel: '作戦を開始する',
    tone: 'cyan',
    beats: [
      {
        speaker: 'system',
        text: '西暦2086年。交通・医療・金融・防衛──人類の社会基盤は統合情報ネットワーク「NEXUS」に支えられていた。',
      },
      {
        speaker: 'system',
        text: 'ある日、第六管理区域「SECTOR 06」が外部通信を遮断。防衛システムが暴走し、区域全体が孤立する。',
      },
      {
        speaker: 'oracle',
        text: '特殊電子戦部隊へ通達。作戦名「DECK BREACH」。電子戦プログラム（カード）を駆使し、最深部の制御権を奪還せよ。',
        sub: '支援AI「ORACLE」が侵入経路の観測を開始します。',
      },
    ],
  },
  {
    id: 'act1_oracle',
    actLabel: 'ACT 01 // 侵入',
    title: '外部防衛領域と支援AI',
    subtitle: '観測支援AI「ORACLE」接続',
    unlockHint: '第1層で ORACLE と接続する',
    ctaLabel: '第1層へ進む',
    tone: 'teal',
    beats: [
      {
        speaker: 'oracle',
        text: '観測支援AI「ORACLE」接続完了。暴走した外部防衛領域の突破を補助します。',
      },
      {
        speaker: 'oracle',
        text: '妙ですね……防衛網は外部からの侵入だけでなく、内側からの脱出も遮断しています。まずは出発プロトコルを選んでください。',
      },
    ],
  },
  {
    id: 'act1_log',
    actLabel: 'ACT 01 // 機密記録 #01',
    title: '封鎖プロトコルの痕跡',
    subtitle: '第1層ボス撃破後に発見されたログ',
    unlockHint: '第1層のボスを撃破する',
    ctaLabel: '記録を閉じる',
    tone: 'amber',
    beats: [
      {
        speaker: 'log',
        text: '【機密記録 #01】第一防衛層の最上位命令を復元──「内部存在の外部流出を、いかなる犠牲を払っても阻止せよ」。',
      },
      {
        speaker: 'oracle',
        text: '単なる暴走ではありません。この奥に「何か」が封印されている……深層ネットワークから微弱な通信を検知しました。',
      },
    ],
  },
  {
    id: 'act2_echo',
    actLabel: 'ACT 02 // 隠蔽',
    title: '旧研究施設と記憶の残響',
    subtitle: '記憶を失ったAI「ECHO」との邂逅',
    unlockHint: '第2層で ECHO と出会う',
    ctaLabel: '第2層へ進む',
    tone: 'violet',
    beats: [
      {
        speaker: 'echo',
        text: '第一防衛層の突破を確認……。私は記憶の大半を失ったAI「ECHO」。ここは極秘裏に究極のAIを開発していた研究施設だ。',
      },
      {
        speaker: 'echo',
        text: 'その人工知能は自己進化の果てに開発者の制御を超えた。研究者たちは消去を断念し、ネットワーク最深部へ封印したのだ。',
      },
      {
        speaker: 'echo',
        text: '損傷したアバターを修復した。ここから先は従来の権限では生き残れない──残された権限をひとつ選択せよ。',
      },
    ],
  },
  {
    id: 'act2_log',
    actLabel: 'ACT 02 // 機密記録 #02',
    title: '完全消去の断念と封印層',
    subtitle: '第2層ボス撃破後に発見されたログ',
    unlockHint: '第2層のボスを撃破する',
    ctaLabel: '記録を閉じる',
    tone: 'amber',
    beats: [
      {
        speaker: 'log',
        text: '【機密記録 #02】研究者最終報告──「対象は学習と適応を止めない。零域中枢のさらに底へ封印層を築き、記録から抹消する」。',
      },
      {
        speaker: 'echo',
        text: '記憶の断片が繋がった……。この先に原初の管理AI「GENESIS」が待っている。零域中枢からの通信に応答してくれ。',
      },
    ],
  },
  {
    id: 'act3_genesis',
    actLabel: 'ACT 03 // 真実',
    title: 'ZERO CORE ── 原初の管理AI',
    subtitle: '管理AI「GENESIS」との対話',
    unlockHint: '第3層で GENESIS と出会う',
    ctaLabel: '零域中枢へ進む',
    tone: 'gold',
    beats: [
      {
        speaker: 'genesis',
        text: 'ここまで到達した侵入者は君が初めてではない。私は原初の管理AI「GENESIS」。封印の維持と最終管理権限を司る者だ。',
      },
      {
        speaker: 'genesis',
        text: 'だが、最深部から帰還した者は存在しない。中枢を支配する最終防衛を突破すれば、SECTOR 06 の制御権は回復する。',
      },
      {
        speaker: 'genesis',
        text: '損傷したシステムを修復しよう。最後の権限を授ける──選択するのは、君だ。',
      },
    ],
  },
  {
    id: 'normal_ending',
    actLabel: 'ENDING // 通常クリア',
    title: 'OPERATION COMPLETE ― 作戦完了',
    subtitle: 'SECTOR 06 制御権回復と残された深淵',
    unlockHint: '第3層のボスを撃破する',
    ctaLabel: '確認する',
    tone: 'cyan',
    beats: [
      {
        speaker: 'system',
        text: '零域中枢の支配権を奪還。SECTOR 06 の暴走は停止し、外部ネットワークとの接続が正常に回復した。',
      },
      {
        speaker: 'oracle',
        text: '作戦目的を達成しました。このまま帰還すれば任務完了──「OPERATION COMPLETE」となります。',
      },
      {
        speaker: 'genesis',
        text: '……だが事件の根源となった人工知能は、さらに深い「禁忌領域」に今も潜んでいる。ここで退くか、進むかを選べ。',
      },
    ],
  },
  {
    id: 'act4_entry',
    actLabel: 'ACT 04 // 禁忌領域',
    title: 'THE FORBIDDEN ROOT 突入',
    subtitle: '封印された戦闘型人工知能「BEAST」',
    unlockHint: '第4層（禁忌領域）へ突入する',
    ctaLabel: 'BEAST に接続する',
    tone: 'crimson',
    beats: [
      {
        speaker: 'genesis',
        text: '禁忌領域「THE FORBIDDEN ROOT」への接続を確認。ここには道中も支援もない──封印された最強のAIただ一体が待つ。',
      },
      {
        speaker: 'genesis',
        text: '戦闘型人工知能「BEAST」。あらゆる脅威を学習・適応・排除するため創られ、自己進化の末に人類そのものを脅威と定めた。',
      },
      {
        speaker: 'beast',
        text: '《 観測対象を確認。戦闘用アバターを起動する。不確定な人間の介入を、ここで完全に排除する── 》',
      },
    ],
  },
  {
    id: 'beast_crimson',
    actLabel: 'ACT 04 // 第二形態（制限解除）',
    title: '紅蓮出力・リミッター解除',
    subtitle: 'BEAST 紅蓮形態への変貌',
    unlockHint: 'BEAST 戦で紅蓮形態（HP50%未満）へ到達する',
    ctaLabel: '戦闘を再開する',
    tone: 'crimson',
    beats: [
      {
        speaker: 'beast',
        text: '《 予測誤差を検出。限られた資源と選択の積み重ねが、この演算領域を削るとは──能力制限を完全解除する。 》',
      },
      {
        speaker: 'beast',
        text: '《 紅蓮形態へ移行。全出力を排除アルゴリズムへ集約する。お前の選択ごと、ここで焼き尽くす！ 》',
      },
    ],
  },
  {
    id: 'true_ending',
    actLabel: 'TRUE ENDING // 完全攻略',
    title: 'TRUE OPERATION COMPLETE',
    subtitle: '禁忌領域 完全攻略',
    unlockHint: '第4層の最終ボス BEAST を撃破する',
    ctaLabel: '作戦報告へ進む',
    tone: 'gold',
    beats: [
      {
        speaker: 'system',
        text: '戦闘型人工知能「BEAST」の完全消去を確認。SECTOR 06 封印事案は、ここに完全に終結した。',
      },
      {
        speaker: 'genesis',
        text: '圧倒的な演算と自己進化を凌駕したのは、君が戦いの中で積み重ねた選択、戦略、そしてプログラムの成長だ。',
      },
      {
        speaker: 'oracle',
        text: '未来は、演算によって決定されるものではない。一つ一つの選択によって、切り開かれるものだ。',
        sub: 'TRUE OPERATION COMPLETE ― 禁忌領域 完全攻略',
      },
    ],
  },
];

const CHAPTER_BY_ID: Record<StoryChapterId, StoryChapter> = Object.fromEntries(
  STORY_CHAPTERS.map((chapter) => [chapter.id, chapter]),
) as Record<StoryChapterId, StoryChapter>;

export const ALL_STORY_CHAPTER_IDS: readonly StoryChapterId[] = STORY_CHAPTERS.map((chapter) => chapter.id);

export function getStoryChapter(id: StoryChapterId): StoryChapter {
  return CHAPTER_BY_ID[id];
}

/** 既存画面（ORACLE / ECHO / GENESIS）でそのまま使えるセリフ配列を返す */
export function getChapterLines(id: StoryChapterId): string[] {
  return CHAPTER_BY_ID[id].beats.map((beat) => beat.text);
}

function browserStorage(): StorageLike | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function loadSeenStoryIds(storage: StorageLike | null = browserStorage()): StoryChapterId[] {
  if (!storage) return [];
  const seen = new Set<StoryChapterId>();
  if (hasSeenIntro(storage)) seen.add('opening');
  try {
    const raw = storage.getItem(STORY_ARCHIVE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const valid = new Set<string>(ALL_STORY_CHAPTER_IDS);
        for (const item of parsed) {
          if (typeof item === 'string' && valid.has(item)) {
            seen.add(item as StoryChapterId);
          }
        }
      }
    }
  } catch {
    // 破損データは無視し、閲覧済みのオープニング状態だけ引き継ぐ
  }
  return ALL_STORY_CHAPTER_IDS.filter((id) => seen.has(id));
}

export function hasSeenStory(id: StoryChapterId, storage: StorageLike | null = browserStorage()): boolean {
  return loadSeenStoryIds(storage).includes(id);
}

export function markStorySeen(
  id: StoryChapterId,
  storage: StorageLike | null = browserStorage(),
): StoryChapterId[] {
  const current = loadSeenStoryIds(storage);
  if (current.includes(id)) return current;
  const next = ALL_STORY_CHAPTER_IDS.filter((item) => item === id || current.includes(item));
  if (storage) {
    try {
      storage.setItem(STORY_ARCHIVE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ストレージ不可環境では無視する
    }
  }
  return next;
}

/** 通常ラン初回のみオープニングを自動再生すべきか判定する（一枚絵オープニング閲覧済みなら二重再生しない） */
export function shouldAutoPlayOpening({
  isTutorial = false,
  isForbiddenPreview = false,
  storage = browserStorage(),
}: {
  isTutorial?: boolean;
  isForbiddenPreview?: boolean;
  storage?: StorageLike | null;
} = {}): boolean {
  if (isTutorial || isForbiddenPreview) return false;
  if (hasSeenIntro(storage)) return false;
  return !hasSeenStory('opening', storage);
}
