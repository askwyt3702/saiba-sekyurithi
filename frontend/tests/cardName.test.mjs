// カード名を1行に収める計算(game/deckbattle/cardName.ts)のテスト。
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

function load(url) {
  const module = { exports: {} };
  const { outputText } = ts.transpileModule(readFileSync(url, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  runInNewContext('(function(require,module,exports){' + outputText + '\n})', { Math })(() => ({}), module, module.exports);
  return module.exports;
}

const { cardNameScale, MIN_CARD_NAME_SCALE } = load(new URL('../src/game/deckbattle/cardName.ts', import.meta.url));

test('枠に入る名前は縮めない', () => {
  assert.equal(cardNameScale(80, 120), 1);
  assert.equal(cardNameScale(120, 120), 1);
});

test('少しはみ出す名前は、枠にちょうど入る大きさまで縮める', () => {
  const natural = 130;
  const available = 120;
  const scale = cardNameScale(natural, available);
  assert.ok(scale < 1);
  assert.ok(scale >= MIN_CARD_NAME_SCALE);
  assert.ok(natural * scale <= available, '縮めた後の幅が枠を超えない');
  assert.ok(natural * scale > available - 1, '必要以上に小さくしない');
});

test('とても長い名前でも最小の大きさより小さくしない(残りは「…」で省略)', () => {
  const available = 100;
  const natural = available / (MIN_CARD_NAME_SCALE / 2);
  assert.equal(cardNameScale(natural, available), MIN_CARD_NAME_SCALE);
});

test('最小の大きさは読める範囲にとどめる', () => {
  assert.ok(MIN_CARD_NAME_SCALE >= 0.7 && MIN_CARD_NAME_SCALE < 1);
});

test('幅がまだ測れないとき(0や不正な値)は縮めない', () => {
  assert.equal(cardNameScale(0, 120), 1);
  assert.equal(cardNameScale(120, 0), 1);
  assert.equal(cardNameScale(Number.NaN, 120), 1);
  assert.equal(cardNameScale(120, Number.NaN), 1);
});
