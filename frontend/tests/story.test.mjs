// オープニング演出(game/story/*)と本編ストーリーアーカイブ(game/deckbattle/story.ts)のテスト。
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const cache = new Map();

function load(url) {
  const key = url.href;
  if (cache.has(key)) return cache.get(key);
  const module = { exports: {} };
  cache.set(key, module.exports);
  const { outputText } = ts.transpileModule(readFileSync(url, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const localRequire = (id) => {
    if (id.startsWith('.')) {
      const target = new URL(id + '.ts', url);
      if (!existsSync(target)) target.pathname += 'x';
      return load(target);
    }
    return require(id);
  };
  runInNewContext('(function(require,module,exports){' + outputText + '\n})', { console, JSON, Math, Set })(localRequire, module, module.exports);
  return module.exports;
}

const script = load(new URL('../src/game/story/storyScript.ts', import.meta.url));
const { INTRO_STORY, introImagePaths } = load(new URL('../src/game/story/introStoryData.ts', import.meta.url));
const settings = load(new URL('../src/game/story/storySettings.ts', import.meta.url));
const deckStory = load(new URL('../src/game/deckbattle/story.ts', import.meta.url));
const icons = load(new URL('../src/game/deckbattle/icons.ts', import.meta.url));

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
    keys: () => [...data.keys()],
  };
}

test('オープニングは6枚の絵の場面とタイトル表示の、全7場面', () => {
  assert.equal(INTRO_STORY.scenes.length + 1, 7);
  assert.deepEqual(INTRO_STORY.finale.title.join(' '), 'SECTOR 06 // DECK BREACH');
  assert.equal(INTRO_STORY.finale.system.at(-1), 'OPERATION AUTHORIZED');
});

test('オープニングの絵はすべて public/ に置いてあり、BEAST の名前は出さない', () => {
  for (const path of introImagePaths()) {
    assert.ok(existsSync(new URL(`../public/${path}`, import.meta.url)), path);
  }
  const allText = [...INTRO_STORY.scenes.flatMap((s) => s.paragraphs), ...INTRO_STORY.finale.paragraphs]
    .map((p) => p.text).join('');
  assert.equal(/BEAST/i.test(allText), false);
});

test('文字送り:1文字の速さは企画の範囲で、句読点・改行・段落の前で間があく', () => {
  assert.ok(script.CHAR_MS >= 35 && script.CHAR_MS <= 55);
  const s = script.buildTypeSchedule([{ text: 'あ、い。\nう' }, { text: 'え', pauseBefore: 500 }]);
  const chars = Array.from(s.text);
  assert.equal(chars.length, s.times.length);
  const at = (ch) => s.times[chars.indexOf(ch)];
  assert.equal(at('、') - at('あ'), script.CHAR_MS);
  assert.equal(at('い') - at('、'), script.CHAR_MS + script.COMMA_PAUSE_MS);
  assert.equal(at('\n') - at('。'), script.CHAR_MS + script.PERIOD_PAUSE_MS);
  assert.equal(at('う') - at('\n'), script.NEWLINE_PAUSE_MS);
  assert.equal(at('え') - at('う'), script.CHAR_MS + 500);
  assert.equal(s.paragraphs[1].at, at('え'));
  assert.equal(s.total, at('え'));
});

test('経過時間から、表示する文字数と始まった段落が決まる', () => {
  const s = script.buildTypeSchedule([{ text: 'ab' }, { text: 'cd' }]);
  assert.equal(script.visibleLength(s, -1), 0);
  assert.equal(script.visibleLength(s, 0), 1);
  assert.equal(script.visibleLength(s, s.total), Array.from(s.text).length);
  assert.deepEqual(script.startedParagraphs(s, 0).join(), '0');
  assert.deepEqual(script.startedParagraphs(s, s.total).join(), '0,1');
});

test('自動送りで最後まで見ると、だいたい45〜60秒になる', () => {
  const ms = script.autoPlayDuration(INTRO_STORY);
  assert.ok(ms >= 45_000 && ms <= 60_000, `${ms}ms`);
});

test('閲覧状態:見たら次の新規作戦では流さず、ほかの保存データには触れない', () => {
  const storage = memoryStorage();
  storage.setItem('deck-breach:active-run', '{"keep":true}');
  assert.equal(settings.shouldPlayIntroOnNewRun(storage), true);
  settings.markIntroSeen(storage);
  assert.equal(settings.shouldPlayIntroOnNewRun(storage), false);
  assert.equal(storage.getItem('deck-breach:active-run'), '{"keep":true}');
  assert.deepEqual(storage.keys().sort(), ['deck-breach:active-run', settings.INTRO_SEEN_KEY].sort());
});

test('リロード用の一時保存は、正しい形のときだけ使う', () => {
  const storage = memoryStorage();
  const count = INTRO_STORY.scenes.length;
  settings.saveIntroResume({ scene: 3, next: 'tutorial' }, storage);
  assert.deepEqual({ ...settings.readIntroResume(count, storage) }, { scene: 3, next: 'tutorial' });
  for (const bad of ['{', '{"scene":-1,"next":"title"}', `{"scene":${count + 1},"next":"title"}`, '{"scene":1,"next":"battle"}']) {
    storage.setItem(settings.INTRO_RESUME_KEY, bad);
    assert.equal(settings.readIntroResume(count, storage), null, bad);
  }
  settings.clearIntroResume(storage);
  assert.equal(settings.readIntroResume(count, storage), null);
});

test('自動送りの設定は保存され、保存先が使えなくても例外にならない', () => {
  const storage = memoryStorage();
  assert.equal(settings.isStoryAutoEnabled(storage), false);
  settings.setStoryAutoEnabled(true, storage);
  assert.equal(settings.isStoryAutoEnabled(storage), true);
  const broken = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.equal(settings.hasSeenIntro(broken), false);
  assert.doesNotThrow(() => settings.markIntroSeen(broken));
});

test('オープニングスキップは2回目以降のみ許可され、名前設定モーダルは初回未登録時だけ表示される', () => {
  const storage = memoryStorage();
  assert.equal(settings.canSkipIntro(storage), false, '1回目はスキップ不可');
  settings.markIntroSeen(storage);
  assert.equal(settings.canSkipIntro(storage), true, '2回目以降はスキップ可能');

  assert.equal(settings.shouldPromptPlayerName({ hasRegisteredPlayer: false, storage }), true, '初回未登録時は名前入力を表示');
  assert.equal(settings.shouldPromptPlayerName({ hasRegisteredPlayer: true, storage }), false, '登録済みなら名前入力を出さない');
  settings.markNameSetupCompleted(storage);
  assert.equal(settings.shouldPromptPlayerName({ hasRegisteredPlayer: false, storage }), false, '一度名前設定を終えたら2回目以降は出さない');
});

test('本編ストーリー全10チャプターが定義され、話者・アイコン・テンポ重視の短文制限を満たす', () => {
  const validIcons = new Set(icons.GAME_ICON_NAMES);
  assert.equal(deckStory.STORY_CHAPTERS.length, 10);
  const expectedIds = [
    'opening',
    'act1_oracle',
    'act1_log',
    'act2_echo',
    'act2_log',
    'act3_genesis',
    'normal_ending',
    'act4_entry',
    'beast_crimson',
    'true_ending',
  ];
  assert.deepEqual([...deckStory.ALL_STORY_CHAPTER_IDS], expectedIds);

  for (const speaker of Object.values(deckStory.STORY_SPEAKERS)) {
    assert.ok(validIcons.has(speaker.icon), `話者 ${speaker.id} のアイコン ${speaker.icon} が有効`);
  }

  for (const chapter of deckStory.STORY_CHAPTERS) {
    assert.ok(chapter.title && chapter.actLabel && chapter.unlockHint && chapter.ctaLabel, chapter.id);
    assert.ok(chapter.beats.length >= 2 && chapter.beats.length <= 4, `${chapter.id} のビート数がテンポよく収まっている`);
    for (const beat of chapter.beats) {
      assert.ok(deckStory.STORY_SPEAKERS[beat.speaker], `${chapter.id} の話者 ${beat.speaker} が定義されている`);
      assert.ok(beat.text.length > 0 && beat.text.length <= 95, `${chapter.id} の1ビート(${beat.text.length}文字)が長文になりすぎていない`);
    }
  }

  const trueEndingLines = deckStory.getChapterLines('true_ending').join('\n');
  assert.ok(trueEndingLines.includes('未来は、演算によって決定されるものではない。'));
  assert.ok(trueEndingLines.includes('一つ一つの選択によって、切り開かれるものだ。'));
});

test('閲覧済みストーリーは章順で重複なく保存され、破損データや不正IDを安全に無視する', () => {
  const storage = memoryStorage();
  assert.deepEqual([...deckStory.loadSeenStoryIds(storage)], []);
  assert.equal(deckStory.hasSeenStory('opening', storage), false);

  deckStory.markStorySeen('act2_echo', storage);
  deckStory.markStorySeen('opening', storage);
  deckStory.markStorySeen('opening', storage);
  assert.deepEqual([...deckStory.loadSeenStoryIds(storage)], ['opening', 'act2_echo']);
  assert.equal(deckStory.hasSeenStory('opening', storage), true);

  storage.setItem(deckStory.STORY_ARCHIVE_STORAGE_KEY, JSON.stringify(['invalid_id', 'true_ending', 123, 'act1_log']));
  assert.deepEqual([...deckStory.loadSeenStoryIds(storage)], ['act1_log', 'true_ending']);

  storage.setItem(deckStory.STORY_ARCHIVE_STORAGE_KEY, '{broken');
  assert.deepEqual([...deckStory.loadSeenStoryIds(storage)], []);
});

test('一枚絵オープニング閲覧済みなら作戦開始時の簡易オープニングは二重再生せず、アーカイブに解放される', () => {
  const storage = memoryStorage();
  assert.equal(deckStory.shouldAutoPlayOpening({ storage }), true);
  assert.equal(deckStory.shouldAutoPlayOpening({ storage, isTutorial: true }), false);
  assert.equal(deckStory.shouldAutoPlayOpening({ storage, isForbiddenPreview: true }), false);

  settings.markIntroSeen(storage);
  assert.equal(deckStory.shouldAutoPlayOpening({ storage }), false);
  assert.deepEqual([...deckStory.loadSeenStoryIds(storage)], ['opening']);
});
