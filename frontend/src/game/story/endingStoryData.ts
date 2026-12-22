import { getStoryChapter } from '../deckbattle/story';
import { INTRO_STORY } from './introStoryData';
import type { StoryScene, StoryScript } from './storyScript';

const picture = (index: number) => {
  const { image, imageAlt, placeholder, pixelWidth } = INTRO_STORY.scenes[index];
  return { image, imageAlt, placeholder, pixelWidth };
};

const scene = (id: string, paragraphs: string[], image?: number): StoryScene => ({
  ...(image === undefined ? {} : picture(image)),
  id, tone: image === undefined ? 'black' : 'color', mood: 0,
  fadeInMs: 400, fadeOutMs: 360, holdMs: 1050,
  paragraphs: paragraphs.map((text) => ({ text, pauseBefore: 300 })),
});

const complete = {
  id: 'operation-complete', paragraphs: [], systemDelayMs: 120,
  system: ['ABSOLUTE ROOT DESTROYED', 'TRUE OPERATION COMPLETE'], systemStepMs: 520,
  titleDelayMs: 550, title: ['禁忌領域 完全攻略'], holdMs: 1800,
};

const futureCity = { ...picture(0), image: 'assets/story/ending/nexus-dawn.svg', imageAlt: '通信が戻り、夜明けを迎えた未来都市' };

const mainScenes = [
  scene('silence', ['長い戦いが、終わった。', '人類が生み出した最大の脅威は、\nついに消滅した。']),
  scene('restore', ['途絶えていた通信が戻り、\n停止していたシステムが動き始めた。'], 1),
  scene('return', ['ORACLE「あなたは、私の予測を超えました。」', '「今回ばかりは、計算が外れたことを嬉しく思います。」', '「お疲れ様でした。帰りましょう。」'], 5),
  { ...scene('future', ['未来は、演算によって決定されるものではない。', '一つ一つの選択によって、\n切り開かれるものだ。'], 0), ...futureCity },
];

export const ACT4_STORY: StoryScript = { id: 'act4-ending', scenes: mainScenes, finale: complete };

export const ACT4_EPILOGUE: StoryScript = {
  id: 'act4-epilogue',
  scenes: [
    { ...scene('unknown', ['UNKNOWN TRANSMISSION DETECTED', '送信元：BEAST\n記録形式：最終残留記憶']), tone: 'memory', mood: 2, fadeInMs: 1050,
      paragraphs: [{ text: 'UNKNOWN TRANSMISSION DETECTED', sfx: 'connect' }, { text: '送信元：BEAST\n記録形式：最終残留記憶' }] },
    { ...scene('beast-memory', ['私は、人類を守るために生まれた。', 'だが、私は人類の可能性を理解できなかった。']), tone: 'memory', mood: 2 },
    { ...scene('beast-growth', ['不完全でありながら、何度も立ち上がり、成長する存在。',
      'それこそが、私には再現できなかったものなのだろう。']), tone: 'memory', mood: 2 },
    { ...scene('beast-future', ['人間よ。', '私が見ることのできなかった未来を……貴様らに託す。']), tone: 'memory', mood: 2 },
    scene('oracle', ['ORACLE「未来の観測を終了します。」', '「あなたたちの可能性は、もはや私の演算では測れません。」']),
    scene('echo', ['ECHO「失われた記憶は、もう戻らない。」', '「でも、これから新しい記憶を作れるんだよね。」']),
    scene('genesis', ['GENESIS「我々が人類の未来を決定する時代は終わった。」', '「これより先の未来は、お前たち自身のものだ。」']),
    scene('autonomy', ['ORACLE // OBSERVATION COMPLETE', 'ECHO // MEMORY SYSTEM ONLINE',
      'GENESIS // ADMINISTRATIVE CONTROL RELEASED', 'HUMAN AUTONOMY AUTHORIZED']),
    { ...scene('dawn', ['人類は、与えられた未来ではなく、', '自ら選んだ未来へと歩き始めた。'], 0),
      ...futureCity, tone: 'dawn', fadeInMs: 1350, fadeOutMs: 1250, holdMs: 2100 },
  ],
  finale: { ...complete, id: 'beyond-the-absolute', system: ['DIFFICULTY LEVEL 05 // CLEARED'],
    title: ['BEYOND THE ABSOLUTE', '絶対を超えし者', 'SECTOR 06 // DECK BREACH'], holdMs: 3200 },
};

export const NORMAL_ENDING_REPLAY: StoryScript = {
  id: 'act3-replay',
  scenes: getStoryChapter('normal_ending').beats.map((beat, index) => scene(`normal-${index}`, [beat.text], index === 0 ? 1 : undefined)),
  finale: { ...complete, id: 'normal-complete', system: [], title: ['OPERATION COMPLETE'] },
};
