// ストーリー設定データ・閲覧済みアーカイブ・初回自動再生判定(game/deckbattle/story.ts)のテスト。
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

const story = load(new URL('../src/game/deckbattle/story.ts', import.meta.url));
const icons = load(new URL('../src/game/deckbattle/icons.ts', import.meta.url));

function memoryStorage() {
  const map = new Map();
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) };
}

test('全10チャプターが定義され、話者・アイコン・テンポ重視の短文制限を満たす', () => {
  const validIcons = new Set(icons.GAME_ICON_NAMES);
  assert.equal(story.STORY_CHAPTERS.length, 10);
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
  assert.deepEqual([...story.ALL_STORY_CHAPTER_IDS], expectedIds);

  for (const speaker of Object.values(story.STORY_SPEAKERS)) {
    assert.ok(validIcons.has(speaker.icon), `話者 ${speaker.id} のアイコン ${speaker.icon} が有効`);
  }

  for (const chapter of story.STORY_CHAPTERS) {
    assert.ok(chapter.title && chapter.actLabel && chapter.unlockHint && chapter.ctaLabel, chapter.id);
    assert.ok(chapter.beats.length >= 2 && chapter.beats.length <= 4, `${chapter.id} のビート数がテンポよく収まっている`);
    for (const beat of chapter.beats) {
      assert.ok(story.STORY_SPEAKERS[beat.speaker], `${chapter.id} の話者 ${beat.speaker} が定義されている`);
      assert.ok(beat.text.length > 0 && beat.text.length <= 95, `${chapter.id} の1ビート(${beat.text.length}文字)が長文になりすぎていない`);
    }
  }

  const trueEndingLines = story.getChapterLines('true_ending').join('\n');
  assert.ok(trueEndingLines.includes('未来は、演算によって決定されるものではない。'));
  assert.ok(trueEndingLines.includes('一つ一つの選択によって、切り開かれるものだ。'));
});

test('閲覧済みストーリーは章順で重複なく保存され、破損データや不正IDを安全に無視する', () => {
  const storage = memoryStorage();
  assert.deepEqual([...story.loadSeenStoryIds(storage)], []);
  assert.equal(story.hasSeenStory('opening', storage), false);

  story.markStorySeen('act2_echo', storage);
  story.markStorySeen('opening', storage);
  story.markStorySeen('opening', storage);
  assert.deepEqual([...story.loadSeenStoryIds(storage)], ['opening', 'act2_echo']);
  assert.equal(story.hasSeenStory('opening', storage), true);

  storage.setItem(story.STORY_ARCHIVE_STORAGE_KEY, JSON.stringify(['invalid_id', 'true_ending', 123, 'act1_log']));
  assert.deepEqual([...story.loadSeenStoryIds(storage)], ['act1_log', 'true_ending']);

  storage.setItem(story.STORY_ARCHIVE_STORAGE_KEY, '{broken');
  assert.deepEqual([...story.loadSeenStoryIds(storage)], []);
});

test('オープニング自動再生は通常ラン初回のみで、既読・チュートリアル・開発プレビュー時は発火しない', () => {
  const storage = memoryStorage();
  assert.equal(story.shouldAutoPlayOpening({ storage }), true);
  assert.equal(story.shouldAutoPlayOpening({ storage, isTutorial: true }), false);
  assert.equal(story.shouldAutoPlayOpening({ storage, isForbiddenPreview: true }), false);

  story.markStorySeen('opening', storage);
  assert.equal(story.shouldAutoPlayOpening({ storage }), false);
});
