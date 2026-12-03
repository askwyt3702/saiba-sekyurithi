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
    if (id.startsWith('.')) return load(new URL(id + '.ts', url));
    return require(id);
  };
  runInNewContext('(function(require,module,exports){' + outputText + '\n})', { console })(localRequire, module, module.exports);
  return module.exports;
}

const script = load(new URL('../src/game/story/storyScript.ts', import.meta.url));
const { INTRO_STORY, introImagePaths } = load(new URL('../src/game/story/introStoryData.ts', import.meta.url));
const settings = load(new URL('../src/game/story/storySettings.ts', import.meta.url));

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
