import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import ts from 'typescript';

const { outputText } = ts.transpileModule(readFileSync(new URL('../src/textEntry.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
const mod = { exports: {} };
runInNewContext('(function(module, exports) {' + outputText + '\n})', { Event: class { constructor(type, init) { this.type = type; this.bubbles = Boolean(init?.bubbles); } } })(mod, mod.exports);
const { isTextEntryTarget, describeTextEntry, writeTextEntryValue } = mod.exports;

test('isTextEntryTarget picks only fields that open the keyboard', () => {
  assert.equal(isTextEntryTarget({ tagName: 'INPUT', type: 'text' }), true);
  assert.equal(isTextEntryTarget({ tagName: 'INPUT', type: '' }), true);
  assert.equal(isTextEntryTarget({ tagName: 'INPUT', type: 'number' }), true);
  assert.equal(isTextEntryTarget({ tagName: 'TEXTAREA' }), true);
  // スライダー(音量)・チェックボックス・ボタンは対象外
  assert.equal(isTextEntryTarget({ tagName: 'INPUT', type: 'range' }), false);
  assert.equal(isTextEntryTarget({ tagName: 'INPUT', type: 'checkbox' }), false);
  assert.equal(isTextEntryTarget({ tagName: 'BUTTON' }), false);
  // 使えない・読み取り専用の欄は対象外
  assert.equal(isTextEntryTarget({ tagName: 'INPUT', type: 'text', disabled: true }), false);
  assert.equal(isTextEntryTarget({ tagName: 'TEXTAREA', readOnly: true }), false);
  assert.equal(isTextEntryTarget(null), false);
});

test('describeTextEntry prefers aria-label, then label text, then placeholder', () => {
  assert.equal(describeTextEntry({ ariaLabel: '検索', labelText: '名前', placeholder: '例' }), '検索');
  assert.equal(describeTextEntry({ labelText: '  名前（1〜20文字）\n ', placeholder: '例' }), '名前（1〜20文字）');
  assert.equal(describeTextEntry({ placeholder: '例：ZERO-01' }), '例：ZERO-01');
  assert.equal(describeTextEntry({}), '文字を入力');
});

test('writeTextEntryValue uses the prototype setter (bypassing an instance override like React) and fires input', () => {
  const written = [];
  class FakeInput {
    set value(v) { written.push(v); this._v = v; }
    get value() { return this._v; }
  }
  const el = new FakeInput();
  // React はインスタンスに value を定義して値の変化を追う。ネイティブ(プロトタイプ)の setter で書かないと onChange が動かない
  Object.defineProperty(el, 'value', { configurable: true, get() { return 'tracked'; }, set() { written.push('instance'); } });
  const events = [];
  el.dispatchEvent = (event) => { events.push(event); return true; };
  writeTextEntryValue(el, 'ZERO-01');
  assert.deepEqual(written, ['ZERO-01']);
  assert.equal(events.length, 1);
  assert.equal(events[0].type, 'input');
  assert.equal(events[0].bubbles, true);
});
