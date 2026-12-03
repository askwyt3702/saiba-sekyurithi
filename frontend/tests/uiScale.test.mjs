import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import ts from 'typescript';

const { outputText } = ts.transpileModule(readFileSync(new URL('../src/uiScale.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
const module = { exports: {} };
runInNewContext('(function(module, exports) {' + outputText + '\n})', {})(module, module.exports);
const {
  computeUiScale,
  isPortraitBlocked,
  isCompactLandscape,
  MIN_UI_SCALE,
  MAX_UI_SCALE,
} = module.exports;

test('UI scale keeps the 1280x720 design proportions by fitting the tighter side', () => {
  assert.equal(computeUiScale(1280, 720), 1);
  assert.equal(computeUiScale(1920, 1080), 1.5);
  // 16:10 や 4:3 では高さ/幅のきつい方に合わせ、余りはレイアウトが広がって使う
  assert.equal(computeUiScale(1920, 1200), 1.5);
  assert.equal(computeUiScale(1024, 768), 0.8);
  // ウルトラワイドは高さに合わせる
  assert.equal(computeUiScale(2560, 1080), 1.5);
});

test('UI scale fits smartphone landscape viewports to full 720px design height without crushing', () => {
  // iPhone 14/15 横画面 (844x390)
  assert.equal(computeUiScale(844, 390), 390 / 720);
  // iPhone SE 横画面 (667x375)
  assert.equal(computeUiScale(667, 375), 375 / 720);
  // Safari アドレスバー表示中の横画面 (844x320)
  assert.equal(computeUiScale(844, 320), 320 / 720);
  // iPhone Pro Max 横画面 (932x430)
  assert.equal(computeUiScale(932, 430), 430 / 720);
});

test('UI scale is clamped so text stays readable and does not balloon', () => {
  assert.equal(computeUiScale(320, 180), MIN_UI_SCALE);
  assert.equal(computeUiScale(5120, 2880), MAX_UI_SCALE);
});

test('Portrait orientation lock activates on mobile portrait and clears on landscape or wide desktop', () => {
  assert.equal(isPortraitBlocked(390, 844), true);
  assert.equal(isPortraitBlocked(768, 1024), true);
  assert.equal(isPortraitBlocked(844, 390), false);
  assert.equal(isPortraitBlocked(1280, 720), false);
  assert.equal(isPortraitBlocked(1080, 1920), false);
});

test('Compact landscape detection targets phones in landscape and leaves desktop untouched', () => {
  assert.equal(isCompactLandscape(844, 390, computeUiScale(844, 390)), true);
  assert.equal(isCompactLandscape(667, 375, computeUiScale(667, 375)), true);
  assert.equal(isCompactLandscape(1280, 720, computeUiScale(1280, 720)), false);
  assert.equal(isCompactLandscape(390, 844, computeUiScale(390, 844)), false);
});
