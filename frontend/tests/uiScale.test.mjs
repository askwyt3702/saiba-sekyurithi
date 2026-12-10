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
  resolveViewportSize,
  detectVirtualLandscapeFromTilt,
  detectVirtualLandscapeFromScreenAngle,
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

test('resolveViewportSize recovers from stale or zoomed visualViewport after rotating phone to landscape', () => {
  // 回転直後に visualViewport だけ縦サイズ(390x844)のまま残った場合でも横画面として解除される
  const staleVv = resolveViewportSize({
    innerWidth: 844,
    innerHeight: 390,
    clientWidth: 844,
    clientHeight: 390,
    visualWidth: 390,
    visualHeight: 844,
    visualScale: 1,
    mediaLandscape: true,
  });
  assert.deepEqual({ ...staleVv }, { width: 844, height: 390 });
  assert.equal(isPortraitBlocked(staleVv.width, staleVv.height), false);

  // 回転時のズーム残り(visualScale != 1)で visualViewport が縦長になった場合もレイアウト寸法を優先
  const zoomedVv = resolveViewportSize({
    innerWidth: 844,
    innerHeight: 390,
    visualWidth: 420,
    visualHeight: 520,
    visualScale: 1.4,
    mediaLandscape: true,
  });
  assert.deepEqual({ ...zoomedVv }, { width: 844, height: 390 });
  assert.equal(isPortraitBlocked(zoomedVv.width, zoomedVv.height), false);

  // iOS Safari 等で matchMedia(landscape) だけ先に切り替わり innerWidth/Height が未反転の瞬間も横画面扱い
  const delayedSwap = resolveViewportSize({
    innerWidth: 390,
    innerHeight: 844,
    clientWidth: 390,
    clientHeight: 844,
    visualWidth: 390,
    visualHeight: 844,
    visualScale: 1,
    mediaLandscape: true,
  });
  assert.deepEqual({ ...delayedSwap }, { width: 844, height: 390 });
  assert.equal(isPortraitBlocked(delayedSwap.width, delayedSwap.height), false);

  // 正常な横画面でアドレスバーが出ているときは visualViewport の実表示高さを採用する
  const safariBar = resolveViewportSize({
    innerWidth: 844,
    innerHeight: 390,
    clientWidth: 844,
    clientHeight: 390,
    visualWidth: 844,
    visualHeight: 320,
    visualScale: 1,
    mediaLandscape: true,
  });
  assert.deepEqual({ ...safariBar }, { width: 844, height: 320 });

  // 通常の縦画面はそのまま縦画面ブロック対象
  const portrait = resolveViewportSize({
    innerWidth: 390,
    innerHeight: 844,
    clientWidth: 390,
    clientHeight: 844,
    visualWidth: 390,
    visualHeight: 740,
    visualScale: 1,
    mediaLandscape: false,
  });
  assert.deepEqual({ ...portrait }, { width: 390, height: 740 });
  assert.equal(isPortraitBlocked(portrait.width, portrait.height), true);
});

test('Virtual landscape helpers detect physical phone landscape tilt/angle without affecting desktop', () => {
  // PC / 縦持ちでは null のまま
  assert.equal(detectVirtualLandscapeFromScreenAngle(0, 0), null);
  assert.equal(detectVirtualLandscapeFromScreenAngle(180, 180), null);
  assert.equal(detectVirtualLandscapeFromScreenAngle(undefined, null), null);

  // スマホが横向き角度を返しているのにビューポートが縦のままの場合、回転方向を検出
  assert.equal(detectVirtualLandscapeFromScreenAngle(90, 0), 'cw');
  assert.equal(detectVirtualLandscapeFromScreenAngle(270, 0), 'ccw');
  assert.equal(detectVirtualLandscapeFromScreenAngle(0, -90), 'ccw');

  // アプリ内ブラウザで傾きセンサーのみ効く場合、横持ちで左右の向きを検出（縦持ち・テーブル平置きは無視）
  assert.equal(detectVirtualLandscapeFromTilt({ gamma: -72, beta: 8 }), 'cw');
  assert.equal(detectVirtualLandscapeFromTilt({ gamma: 68, beta: -12 }), 'ccw');
  assert.equal(detectVirtualLandscapeFromTilt({ gamma: 10, beta: 75 }), null);
  assert.equal(detectVirtualLandscapeFromTilt({ gamma: 5, beta: 5 }), null);
  assert.equal(detectVirtualLandscapeFromTilt({ gamma: null, beta: null }), null);
});
