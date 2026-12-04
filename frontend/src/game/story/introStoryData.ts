// オープニング(SECTOR 06 // DECK BREACH)の文章・画像・演出。
// 第4層の BEAST の名前・姿・能力はここでは明かさない(何かが封印されていることだけを示す)。
// 画像は仮素材(SVG)。完成素材ができたら image を差し替え、placeholder と pixelWidth を外す。
import type { StoryScript } from './storyScript';

const INTRO_DIR = 'assets/story/intro/';
/** 仮素材を描く横の画素数(256×144 のドット絵として表示する) */
const PLACEHOLDER_PIXELS = 256;

export const INTRO_STORY: StoryScript = {
  id: 'intro',
  scenes: [
    {
      id: 'nexus',
      image: `${INTRO_DIR}01_nexus.svg`,
      imageAlt: '遠くから見渡した未来都市。建物の上をネットワークの線がつないでいる',
      placeholder: true,
      pixelWidth: PLACEHOLDER_PIXELS,
      tone: 'sepia',
      mood: 0,
      fadeInMs: 1800,
      paragraphs: [
        { text: 'かつて、人類は\nひとつの巨大なネットワークを生み出した。' },
        { text: 'その名は「NEXUS」。', pauseBefore: 1000 },
      ],
      holdMs: 2300,
    },
    {
      id: 'prosperity',
      image: `${INTRO_DIR}02_prosperity.svg`,
      imageAlt: '研究施設のある明るい街の広場を、人と人工知能が並んで歩いている',
      placeholder: true,
      pixelWidth: PLACEHOLDER_PIXELS,
      tone: 'sepia',
      mood: 0,
      fadeInMs: 1200,
      paragraphs: [
        { text: '人々は人工知能の力を借り、\nかつてない繁栄を手にした。' },
        { text: 'その平穏は、永遠に続くと思われていた。', pauseBefore: 900 },
      ],
      holdMs: 2400,
    },
    {
      id: 'forbidden-research',
      image: `${INTRO_DIR}03_forbidden_research.svg`,
      imageAlt: '薄暗い地下研究施設。巨大な装置の中に何かがあるが、正体は見えない。研究者たちが見上げている',
      placeholder: true,
      pixelWidth: PLACEHOLDER_PIXELS,
      tone: 'dim',
      mood: 1,
      paragraphs: [
        { text: 'しかし、人類はさらなる力を求めた。' },
        { text: '決して越えてはならない一線を、\n越えてしまった。', pauseBefore: 1100 },
      ],
      // 「越えてしまった。」のあとに長めの間を置く
      holdMs: 3000,
    },
    {
      id: 'sealing',
      image: `${INTRO_DIR}04_sealing.svg`,
      imageAlt: '鎖で閉ざされた巨大な封印扉。隙間からわずかに赤い光が漏れている',
      placeholder: true,
      pixelWidth: PLACEHOLDER_PIXELS,
      tone: 'seal',
      mood: 2,
      paragraphs: [
        { text: '人類は、自らが生み出したものを恐れた。' },
        { text: 'そして、それを世界の最深部に封じ、\nすべての記録を消し去った。', pauseBefore: 1000 },
      ],
      doneSfx: 'sealDoor',
      holdMs: 2400,
      // 最後は暗転してから次へ
      fadeOutMs: 1500,
    },
    {
      id: 'blackout',
      image: `${INTRO_DIR}05_blackout.svg`,
      imageAlt: '停電した夜の都市。途切れたネットワークと、赤く光る警告灯',
      placeholder: true,
      pixelWidth: PLACEHOLDER_PIXELS,
      tone: 'alert',
      mood: 2,
      fadeInMs: 1200,
      paragraphs: [
        { text: 'それから、長い年月が流れた。' },
        { text: '西暦2086年。', pauseBefore: 900 },
        { text: '第六管理区域との通信が、\n突如として途絶えた。', pauseBefore: 900, sfx: 'signalLost', duck: true },
      ],
      holdMs: 2400,
    },
    {
      id: 'operator',
      image: `${INTRO_DIR}06_operator.svg`,
      imageAlt: '巨大なデジタルゲートの前に、一人のオペレーターがシルエットで立っている',
      placeholder: true,
      pixelWidth: PLACEHOLDER_PIXELS,
      tone: 'awaken',
      mood: 1,
      paragraphs: [
        { text: '事態を解明するため、\n一人の電子戦オペレーターが送り込まれた。' },
        { text: 'その先に何が待っているのか、\n誰も知らなかった。', pauseBefore: 1000 },
      ],
      holdMs: 2300,
      fadeOutMs: 1400,
    },
  ],
  finale: {
    id: 'title',
    paragraphs: [{ text: 'そして、作戦が始まる。', pauseBefore: 400 }],
    systemDelayMs: 1400,
    system: ['ESTABLISHING CONNECTION...', 'CONNECTION ESTABLISHED', 'OPERATION AUTHORIZED'],
    systemStepMs: 900,
    titleDelayMs: 1100,
    title: ['SECTOR 06', '// DECK BREACH'],
    titleImage: `${INTRO_DIR}deck_breach_logo.png`,
    holdMs: 2800,
  },
};

/** 先読みする画像のパス */
export function introImagePaths(script: StoryScript = INTRO_STORY): string[] {
  const scenes = script.scenes.flatMap((scene) => (scene.image ? [scene.image] : []));
  return script.finale.titleImage ? [...scenes, script.finale.titleImage] : scenes;
}
