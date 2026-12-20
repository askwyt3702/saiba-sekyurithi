// プレイテスト報告のバグ5点に対する回帰テスト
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

const tutorial = load(new URL('../src/game/deckbattle/tutorial.ts', import.meta.url));
const securityData = load(new URL('../src/game/data/securityLearningData.ts', import.meta.url));

test('Record A/B/C ラベル付きクイズ選択肢は常に A→B→C 順で並ぶ', () => {
  const all = [
    ...securityData.getQuizQuestionsByType('TYPE A'),
    ...securityData.getQuizQuestionsByType('TYPE B'),
  ];
  const spf = all.find((q) => q.choices.some((c) => c.title.startsWith('Record A')));
  assert.ok(spf, 'SPF レコード問題が見つかること');
  const labels = spf.choices.map((c) => c.title.match(/^Record\s+([A-Z])/)?.[1]);
  assert.equal(labels.join(','), 'A,B,C');
});

test('チュートリアルクイズ案内に存在しない固定問題名「パッチ適用」が残っていない', () => {
  const deck = tutorial.getTutorialFacilitySlides('event');
  const combined = deck.slides.map((s) => `${s.title} ${s.body} ${s.highlight ?? ''}`).join('\n');
  assert.equal(combined.includes('パッチ適用'), false);
});
