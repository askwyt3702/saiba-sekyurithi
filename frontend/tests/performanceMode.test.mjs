import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import ts from 'typescript';

const { outputText } = ts.transpileModule(
  readFileSync(new URL('../src/game/performanceMode.ts', import.meta.url), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
);

function load(context = {}) {
  const module = { exports: {} };
  runInNewContext('(function(module, exports) {' + outputText + '\n})', context)(module, module.exports);
  return module.exports;
}

test('軽量モードは初期OFFで、localStorage と data-lite-mode 属性に永続化される', () => {
  const storage = new Map();
  const localStorage = {
    getItem: (k) => storage.get(k) ?? null,
    setItem: (k, v) => storage.set(k, String(v)),
  };
  const dataset = {};
  const dispatched = [];
  const context = {
    Event: class Event { constructor(type) { this.type = type; } },
    window: { localStorage, dispatchEvent: (e) => dispatched.push(e.type) },
    document: { documentElement: { dataset } },
  };

  const first = load(context);
  assert.equal(first.isLiteModeEnabled(), false);
  first.applyLiteMode();
  assert.equal(dataset.liteMode, undefined);

  first.setLiteModeEnabled(true);
  assert.equal(first.isLiteModeEnabled(), true);
  assert.equal(dataset.liteMode, 'true');
  assert.deepEqual(dispatched, [first.LITE_MODE_EVENT]);

  // 別インスタンス（再読み込み相当）でも ON が引き継がれる
  const reloadedDataset = {};
  const second = load({
    ...context,
    document: { documentElement: { dataset: reloadedDataset } },
  });
  assert.equal(second.isLiteModeEnabled(), true);
  second.applyLiteMode();
  assert.equal(reloadedDataset.liteMode, 'true');

  second.setLiteModeEnabled(false);
  assert.equal(second.isLiteModeEnabled(), false);
  assert.equal(reloadedDataset.liteMode, undefined);
});

test('軽量モードはブラウザ外やストレージ不可環境でも例外を出さず動作する', () => {
  const brokenStorage = {
    getItem: () => { throw new Error('denied'); },
    setItem: () => { throw new Error('denied'); },
  };
  const mod = load({ window: { localStorage: brokenStorage } });
  assert.equal(mod.isLiteModeEnabled(), false);
  assert.doesNotThrow(() => mod.setLiteModeEnabled(true));
  assert.equal(mod.isLiteModeEnabled(), true);
  assert.doesNotThrow(() => mod.applyLiteMode());
});
