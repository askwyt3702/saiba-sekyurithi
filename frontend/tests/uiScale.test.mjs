import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import ts from 'typescript';

const { outputText } = ts.transpileModule(readFileSync(new URL('../src/uiScale.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
const module = { exports: {} };
runInNewContext('(function(module, exports) {' + outputText + '\n})', {})(module, module.exports);
const {
  resolveUiLayout,
  resolveHeldViewport,
  isHoldReleasable,
  computeUiScale,
  isPortraitBlocked,
  isCompactLandscape,
  resolveViewportSize,
  detectVirtualLandscapeFromTilt,
  detectVirtualLandscapeFromScreenAngle,
  isMobilePortraitDevice,
  TALL_WINDOW_APP_HEIGHT,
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

test('Compact landscape detection targets small landscape viewports on both phones and PCs while leaving full desktop untouched', () => {
  assert.equal(isCompactLandscape(844, 390, computeUiScale(844, 390)), true);
  assert.equal(isCompactLandscape(667, 375, computeUiScale(667, 375)), true);
  assert.equal(isCompactLandscape(860, 500, computeUiScale(860, 500)), true);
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

// 指示書の代表的な横画面サイズ(スマホ〜PC)
const LANDSCAPE_SIZES = [
  [667, 375], [844, 390], [852, 393], [932, 430], [740, 360], [915, 412], [1280, 720], [1920, 1080],
];

test('resolveUiLayout draws every landscape size natively, filling the viewport without overflow', () => {
  for (const [w, h] of LANDSCAPE_SIZES) {
    const layout = resolveUiLayout({ width: w, height: h });
    assert.equal(layout.mode, 'native', `${w}x${h}`);
    // #root(デザインの大きさ × zoom)が表示領域とぴったり一致する(はみ出し・余白なし)
    assert.ok(Math.abs(layout.appWidth * layout.scale - w) < 0.5, `${w}x${h} width`);
    assert.ok(Math.abs(layout.appHeight * layout.scale - h) < 0.5, `${w}x${h} height`);
    // ゲーム内部のデザインは横長で、1280×720 の高さを下回らない
    assert.ok(layout.appWidth > layout.appHeight, `${w}x${h} landscape canvas`);
    assert.ok(layout.appHeight >= 720 - 1e-9, `${w}x${h} design height`);
    assert.equal(layout.scale, computeUiScale(w, h));
  }
  // PCの表示はこれまでと同じ(1280×720で等倍、1920×1080で1.5倍)
  assert.deepEqual({ ...resolveUiLayout({ width: 1280, height: 720 }) }, {
    mode: 'native', scale: 1, appWidth: 1280, appHeight: 720, compactLandscape: false, tallWindow: false,
  });
  const fullHd = resolveUiLayout({ width: 1920, height: 1080 }, null, false);
  assert.equal(fullHd.scale, 1.5);
  assert.equal(fullHd.tallWindow, false);
  assert.equal(fullHd.compactLandscape, false);
});

test('resolveUiLayout activates tallWindow on half-screen portrait PC windows and keeps it false on full-screen and portrait-blocked/virtual-landscape', () => {
  assert.equal(TALL_WINDOW_APP_HEIGHT, 900);
  const halfScreen = resolveUiLayout({ width: 960, height: 1080 }, null, false);
  assert.equal(halfScreen.mode, 'native');
  assert.equal(halfScreen.scale, 0.75);
  assert.equal(halfScreen.appWidth, 1280);
  assert.equal(halfScreen.appHeight, 1440);
  assert.equal(halfScreen.tallWindow, true);
  assert.equal(halfScreen.compactLandscape, false);

  const fullScreen = resolveUiLayout({ width: 1920, height: 1080 }, null, false);
  assert.equal(fullScreen.tallWindow, false);

  // portrait-blocked / virtual-landscape では常に tallWindow: false
  assert.equal(resolveUiLayout({ width: 390, height: 844 }, null, true).tallWindow, false);
  assert.equal(resolveUiLayout({ width: 390, height: 844 }, 'cw', true).tallWindow, false);
});

test('resolveUiLayout keeps the game a landscape canvas behind the portrait guard, so rotating does not relayout it as portrait', () => {
  for (const [w, h] of LANDSCAPE_SIZES.filter(([lw]) => lw < 1024)) {
    const landscape = resolveUiLayout({ width: w, height: h });
    const portrait = resolveUiLayout({ width: h, height: w });
    assert.equal(portrait.mode, 'portrait-blocked', `${h}x${w}`);
    // 縦画面ガードの裏でもゲーム内部は横長で、横にしたときと同じデザインの大きさ
    assert.ok(portrait.appWidth > portrait.appHeight, `${h}x${w} landscape canvas`);
    assert.ok(Math.abs(portrait.appWidth - landscape.appWidth) < 1e-6, `${h}x${w} same width as landscape`);
    assert.ok(Math.abs(portrait.appHeight - landscape.appHeight) < 1e-6, `${h}x${w} same height as landscape`);
    assert.equal(portrait.compactLandscape, landscape.compactLandscape);
    // #root は縦の表示領域からはみ出さない(iOS Safari が回転時にページ全体を縮小表示しないように)
    assert.ok(portrait.appWidth * portrait.scale <= h + 1e-6, `${h}x${w} fits width`);
    assert.ok(portrait.appHeight * portrait.scale <= w + 1e-6, `${h}x${w} fits height`);
  }
});

test('resolveUiLayout only rotates into virtual landscape when it was chosen, and never for landscape viewports', () => {
  assert.equal(resolveUiLayout({ width: 390, height: 844 }).mode, 'portrait-blocked');
  const virtual = resolveUiLayout({ width: 390, height: 844 }, 'cw');
  assert.equal(virtual.mode, 'virtual-landscape');
  // 仮想横画面は、縦横を入れ替えた横画面と同じ倍率・大きさで描く
  const turned = resolveUiLayout({ width: 844, height: 390 });
  assert.equal(virtual.scale, turned.scale);
  assert.equal(virtual.appWidth, turned.appWidth);
  assert.equal(virtual.appHeight, turned.appHeight);
  // ブラウザが横画面なら、仮想横画面を選んでいてもそのまま描く
  assert.equal(resolveUiLayout({ width: 844, height: 390 }, 'cw').mode, 'native');
});

function memorySessionStorage() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
  };
}

/** uiScale.ts を、寸法や向きを差し替えられる偽のブラウザの中で読み込む */
function loadInFakeBrowser({
  width,
  height,
  landscapeMedia,
  angle = 0,
  legacyOrientation = 0,
  userAgent = 'test',
  maxTouchPoints = 5,
  coarsePointer = true,
  hoverNone = true,
  sessionStorage = memorySessionStorage(),
  fullscreenElement = null,
  standalone = false,
  displayMode = 'browser',
  orientationLock,
}) {
  const listeners = new Map();
  const add = (target) => (type, fn) => {
    const key = `${target}:${type}`;
    if (!listeners.has(key)) listeners.set(key, []);
    listeners.get(key).push(fn);
  };
  const fire = (target, type, extra = {}) => {
    for (const fn of listeners.get(`${target}:${type}`) ?? []) fn({ type, ...extra });
  };
  const props = new Map();
  const documentElement = {
    clientWidth: width,
    clientHeight: height,
    dataset: {},
    style: {
      setProperty: (k, v) => props.set(k, v),
      removeProperty: (k) => props.delete(k),
      getPropertyValue: (k) => props.get(k) ?? '',
    },
  };
  const state = { landscapeMedia: landscapeMedia ?? width >= height };
  const window = {
    innerWidth: width,
    innerHeight: height,
    orientation: legacyOrientation,
    screen: {
      orientation: {
        angle,
        addEventListener: add('screen'),
        ...(orientationLock ? { lock: orientationLock } : {}),
      },
    },
    visualViewport: { width, height, scale: 1, addEventListener: add('vv') },
    matchMedia: (query) => ({
      get matches() {
        if (query === '(orientation: landscape)') return state.landscapeMedia;
        if (query === '(pointer: coarse)') return coarsePointer;
        if (query === '(hover: none)') return hoverNone;
        if (query === '(display-mode: fullscreen)') return displayMode === 'fullscreen';
        if (query === '(display-mode: standalone)') return displayMode === 'standalone';
        return false;
      },
      addEventListener: add(`mql${query}`),
    }),
    addEventListener: add('window'),
    dispatchEvent: (event) => fire('window', event.type),
    setTimeout: () => 0,
    clearTimeout: () => {},
    setInterval: () => 1,
    clearInterval: () => {},
    requestAnimationFrame: () => 0,
  };
  const document = {
    documentElement,
    visibilityState: 'visible',
    fullscreenElement,
    webkitFullscreenElement: null,
    addEventListener: add('document'),
  };
  class Event {
    constructor(type) { this.type = type; }
  }
  const sandbox = {
    window,
    document,
    navigator: { maxTouchPoints, userAgent, ...(standalone ? { standalone: true } : {}) },
    sessionStorage,
    Event,
    Date,
  };
  const mod = { exports: {} };
  runInNewContext('(function(module, exports) {' + outputText + '\n})', sandbox)(mod, mod.exports);
  const resize = (w, h, media = w >= h) => {
    window.innerWidth = w;
    window.innerHeight = h;
    documentElement.clientWidth = w;
    documentElement.clientHeight = h;
    window.visualViewport.width = w;
    window.visualViewport.height = h;
    state.landscapeMedia = media;
  };
  return { api: mod.exports, window, document, documentElement, sessionStorage, props, listeners, fire, resize };
}

test('startUiScaling ignores a stale portrait size reported with a landscape screen angle (iOS orientationchange order)', () => {
  const env = loadInFakeBrowser({ width: 390, height: 844 });
  env.api.startUiScaling();
  assert.equal(env.documentElement.dataset.portraitBlocked, 'true');

  // iOS Safari: orientationchange は window.orientation だけ 90 に変わり、寸法はまだ縦のまま届く
  env.window.orientation = 90;
  env.window.screen.orientation.angle = 90;
  env.fire('window', 'orientationchange');
  assert.equal(env.api.getVirtualLandscape(), null, 'must not rotate the page 90deg on a stale size');
  assert.equal(env.documentElement.dataset.virtualLandscape, undefined);
  assert.equal(env.documentElement.dataset.portraitBlocked, 'true');

  // その後の resize で横の寸法が届いたら、ガードを外して横画面の倍率で描く
  env.resize(844, 390);
  env.fire('window', 'resize');
  assert.equal(env.api.getPortraitBlocked(), false);
  assert.equal(env.documentElement.dataset.portraitBlocked, undefined);
  assert.equal(env.props.get('--ui-scale'), String(390 / 720));
  assert.equal(env.props.get('--app-h'), '720px');
});

test('startUiScaling trusts the landscape media query when JS sizes lag behind it', () => {
  const env = loadInFakeBrowser({ width: 390, height: 844 });
  env.api.startUiScaling();
  // CSS の (orientation: landscape) が先に切り替わり、innerWidth などはまだ縦のまま
  env.resize(390, 844, true);
  env.fire('mql(orientation: landscape)', 'change');
  assert.equal(env.api.getPortraitBlocked(), false);
  assert.equal(env.props.get('--app-h'), '720px');
});

test('Tilt sensor never turns on the 90deg virtual landscape before the player opts in, and steers it after', () => {
  const env = loadInFakeBrowser({ width: 390, height: 844 });
  env.api.startUiScaling();
  const realNow = Date.now;
  let now = 1_000_000;
  Date.now = () => now;
  try {
    const tilt = (gamma, beta) => {
      env.fire('window', 'deviceorientation', { gamma, beta });
      now += 400;
      env.fire('window', 'deviceorientation', { gamma, beta });
    };
    tilt(-72, 8);
    assert.equal(env.api.getVirtualLandscape(), null);
    assert.equal(env.documentElement.dataset.portraitBlocked, 'true');

    // ガードのボタンで仮想横画面を選んだあとは、持ち替えた向きに追従する
    env.api.setVirtualLandscape('cw');
    assert.equal(env.api.getVirtualLandscape(), 'cw');
    tilt(68, -12);
    assert.equal(env.api.getVirtualLandscape(), 'ccw');

    // ブラウザが本当に横画面になったら仮想横画面は解除され、傾きでは戻らない
    env.resize(844, 390);
    env.fire('window', 'resize');
    assert.equal(env.api.getVirtualLandscape(), null);
    env.resize(390, 844);
    env.fire('window', 'resize');
    tilt(-72, 8);
    assert.equal(env.api.getVirtualLandscape(), null);
    assert.equal(env.api.getPortraitBlocked(), true);
  } finally {
    Date.now = realNow;
  }
});

test('After opting in once, holding the phone sideways under rotation lock re-enters virtual landscape and holding it upright leaves it', () => {
  const env = loadInFakeBrowser({ width: 390, height: 844 });
  env.api.startUiScaling();
  const { AUTO_VIRTUAL_DELAY_MS } = env.api;
  const realNow = Date.now;
  let now = 2_000_000;
  Date.now = () => now;
  try {
    const hold = (gamma, beta, ms) => {
      env.fire('window', 'deviceorientation', { gamma, beta });
      now += ms;
      env.fire('window', 'deviceorientation', { gamma, beta });
    };
    // 一度も選んでいなければ、どれだけ横持ちしても自動では回さない
    hold(-72, 8, AUTO_VIRTUAL_DELAY_MS * 3);
    assert.equal(env.api.getVirtualLandscape(), null);

    // ボタンで選んだあと、OSが本当に横画面になって解除され、回転ロックで縦に戻された
    env.api.setVirtualLandscape('cw');
    env.resize(844, 390);
    env.fire('window', 'resize');
    env.resize(390, 844);
    env.fire('window', 'resize');
    assert.equal(env.api.getPortraitBlocked(), true);

    // OSの回転が終わるのを待つ間は回さない
    hold(68, -12, AUTO_VIRTUAL_DELAY_MS - 100);
    assert.equal(env.api.getVirtualLandscape(), null);
    // 横持ちが続いたら、持っている向きで仮想横画面に戻る
    now += 200;
    env.fire('window', 'deviceorientation', { gamma: 68, beta: -12 });
    assert.equal(env.api.getVirtualLandscape(), 'ccw');
    assert.equal(env.documentElement.dataset.virtualLandscape, 'ccw');

    // 縦に立てて持ち直したら、少し待ってから解除してガードに戻る
    hold(5, 80, AUTO_VIRTUAL_DELAY_MS - 100);
    assert.equal(env.api.getVirtualLandscape(), 'ccw');
    now += 200;
    env.fire('window', 'deviceorientation', { gamma: 5, beta: 80 });
    assert.equal(env.api.getVirtualLandscape(), null);
    assert.equal(env.api.getPortraitBlocked(), true);
  } finally {
    Date.now = realNow;
  }
});

test('isUprightPortraitTilt only matches a phone held upright', () => {
  const env = loadInFakeBrowser({ width: 390, height: 844 });
  const { isUprightPortraitTilt } = env.api;
  assert.equal(isUprightPortraitTilt({ gamma: 5, beta: 80 }), true);
  assert.equal(isUprightPortraitTilt({ gamma: -10, beta: -75 }), true);
  assert.equal(isUprightPortraitTilt({ gamma: -72, beta: 8 }), false);
  assert.equal(isUprightPortraitTilt({ gamma: 0, beta: 10 }), false, 'lying flat is not upright');
  assert.equal(isUprightPortraitTilt({ gamma: null, beta: 80 }), false);
});

test('startUiScaling registers each listener once and re-measures on fullscreen, visibility and pageshow', () => {
  const env = loadInFakeBrowser({ width: 844, height: 390 });
  env.api.startUiScaling();
  env.api.startUiScaling();
  for (const [key, fns] of env.listeners) {
    assert.equal(fns.length, 1, `${key} registered ${fns.length} times`);
  }
  for (const key of [
    'window:resize', 'window:orientationchange', 'screen:change', 'vv:resize', 'window:pageshow',
    'document:visibilitychange', 'document:fullscreenchange', 'document:webkitfullscreenchange',
    'mql(orientation: landscape):change',
  ]) {
    assert.ok(env.listeners.has(key), `missing ${key}`);
  }

  // 全画面に入って表示領域が広がったら倍率を取り直す
  env.resize(932, 430);
  env.fire('document', 'fullscreenchange');
  assert.equal(env.props.get('--ui-scale'), String(430 / 720));
  // バックグラウンドから戻ったときも取り直す
  env.resize(844, 390);
  env.fire('document', 'visibilitychange');
  assert.equal(env.props.get('--ui-scale'), String(390 / 720));
});

test('resolveHeldViewport keeps the held size while only the height shrinks (keyboard) and follows a rotation', () => {
  const held = { width: 375, height: 667 };
  // キーボードで高さだけ縮む(375×330 は横長に見えるが、回転ではない)
  assert.equal(resolveHeldViewport({ width: 375, height: 330 }, held), held);
  // 幅が変わったら回転とみなして測った寸法を使う
  assert.deepEqual({ ...resolveHeldViewport({ width: 667, height: 375 }, held) }, { width: 667, height: 375 });
  // 固定していなければそのまま
  assert.deepEqual({ ...resolveHeldViewport({ width: 375, height: 330 }, null) }, { width: 375, height: 330 });
  assert.equal(isHoldReleasable({ width: 375, height: 330 }, held), false);
  assert.equal(isHoldReleasable({ width: 375, height: 667 }, held), true);
});

test('Virtual landscape survives the keyboard opening and closing around the upright text panel', () => {
  const env = loadInFakeBrowser({ width: 375, height: 667 });
  env.api.startUiScaling();
  env.api.setVirtualLandscape('cw');
  assert.equal(env.api.getVirtualLandscape(), 'cw');
  const scale = env.props.get('--ui-scale');

  // 入力パネルを開いて固定 → キーボードで 375×330 に縮む(横長に見える)
  env.api.holdViewportSize(true);
  env.resize(375, 330, true);
  env.fire('vv', 'resize');
  env.fire('window', 'resize');
  assert.equal(env.api.getVirtualLandscape(), 'cw', 'keyboard must not end virtual landscape');
  assert.equal(env.props.get('--ui-scale'), scale, 'game must not rescale behind the panel');
  assert.equal(env.props.get('--vl-w'), '667px');

  // パネルを閉じた直後(キーボードはまだ閉じかけ)も固定を続ける
  env.api.holdViewportSize(false);
  env.fire('window', 'resize');
  assert.equal(env.api.getVirtualLandscape(), 'cw');

  // キーボードが閉じて高さが戻ったら固定を解き、仮想横画面のまま
  env.resize(375, 667);
  env.fire('window', 'resize');
  assert.equal(env.api.getVirtualLandscape(), 'cw');
  // 固定が解けたので、次の寸法変化(本当の回転)には追従する
  env.resize(667, 375);
  env.fire('window', 'resize');
  assert.equal(env.api.getVirtualLandscape(), null);
  assert.equal(env.api.getPortraitBlocked(), false);
});

test('isMobilePortraitDevice excludes macOS/Windows/Linux PCs while keeping phones and iPadOS', () => {
  const macUa = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
  assert.equal(isMobilePortraitDevice({ userAgent: macUa, maxTouchPoints: 0, coarsePointer: false, hoverNone: false }), false);
  assert.equal(isMobilePortraitDevice({ userAgent: macUa, maxTouchPoints: 0, coarsePointer: false, hoverNone: true }), false);
  assert.equal(isMobilePortraitDevice({ userAgent: macUa, maxTouchPoints: 5, coarsePointer: false, hoverNone: false }), false);

  const winUa = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36';
  assert.equal(isMobilePortraitDevice({ userAgent: winUa, maxTouchPoints: 10, coarsePointer: true, hoverNone: false }), false);

  const linuxUa = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36';
  assert.equal(isMobilePortraitDevice({ userAgent: linuxUa, maxTouchPoints: 0, coarsePointer: false, hoverNone: false }), false);

  const iphoneUa = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1';
  assert.equal(isMobilePortraitDevice({ userAgent: iphoneUa, maxTouchPoints: 5, coarsePointer: true, hoverNone: true }), true);

  const androidUa = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36';
  assert.equal(isMobilePortraitDevice({ userAgent: androidUa, maxTouchPoints: 5, coarsePointer: true, hoverNone: true }), true);

  // iPadOS 13+ のデスクトップ表示 (UA は Macintosh だがタッチ主体)
  assert.equal(isMobilePortraitDevice({ userAgent: macUa, maxTouchPoints: 5, coarsePointer: true, hoverNone: true }), true);

  // PC では縦長・半画面でもブロックされず native レイアウトのままになる
  assert.equal(isPortraitBlocked(720, 900, false), false);
  const desktopPortraitLayout = resolveUiLayout({ width: 720, height: 900 }, null, false);
  assert.equal(desktopPortraitLayout.mode, 'native');
  assert.equal(desktopPortraitLayout.compactLandscape, false);
  assert.equal(desktopPortraitLayout.tallWindow, true);
});

test('Mac browser in narrow, half-screen, or portrait window never triggers mobile portrait guard and enables compactLandscape/tallWindow as appropriate', () => {
  const macUa = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
  const env = loadInFakeBrowser({
    width: 720,
    height: 900,
    userAgent: macUa,
    maxTouchPoints: 0,
    coarsePointer: false,
    hoverNone: false,
  });
  env.api.startUiScaling();
  assert.equal(env.api.getPortraitBlocked(), false);
  assert.equal(env.api.getCompactLandscape(), false);
  assert.equal(env.api.getTallWindow(), true);
  assert.equal(env.api.isTouchUi(), false);
  assert.equal(env.api.getVirtualLandscape(), null);
  assert.equal(env.documentElement.dataset.portraitBlocked, undefined);
  assert.equal(env.documentElement.dataset.compactLandscape, undefined);
  assert.equal(env.documentElement.dataset.tallWindow, 'true');
  assert.equal(env.documentElement.dataset.touchUi, undefined);

  env.resize(960, 1080);
  env.fire('window', 'resize');
  assert.equal(env.api.getPortraitBlocked(), false);
  assert.equal(env.api.getTallWindow(), true);
  assert.equal(env.documentElement.dataset.tallWindow, 'true');
  assert.equal(env.props.get('--app-w'), '1280px');
  assert.equal(env.props.get('--app-h'), '1440px');

  env.resize(800, 920);
  env.fire('window', 'resize');
  assert.equal(env.api.getPortraitBlocked(), false);
  assert.equal(env.documentElement.dataset.portraitBlocked, undefined);
  assert.equal(env.api.getTallWindow(), true);
  assert.equal(env.documentElement.dataset.tallWindow, 'true');

  env.resize(860, 500);
  env.fire('window', 'resize');
  assert.equal(env.api.getPortraitBlocked(), false);
  assert.equal(env.api.getCompactLandscape(), true);
  assert.equal(env.api.getTallWindow(), false);
  assert.equal(env.api.isTouchUi(), false);
  assert.equal(env.documentElement.dataset.portraitBlocked, undefined);
  assert.equal(env.documentElement.dataset.compactLandscape, 'true');
  assert.equal(env.documentElement.dataset.tallWindow, undefined);
});

test('Virtual landscape maps the notch-side safe area to the side of the game that lies over it', () => {
  const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
  const block = (mode) => css.match(new RegExp(`:root\\[data-virtual-landscape='${mode}'\\] \\{([^}]*)\\}`))[1];
  const side = (mode, name) => block(mode).match(new RegExp(`--safe-${name}: calc\\(env\\(safe-area-inset-(\\w+)`))[1];
  // cw: ゲームの左端 = 端末の上端(ノッチ側)、上端 = 端末の右端
  assert.deepEqual(['l', 'r', 't', 'b'].map((s) => side('cw', s)), ['top', 'bottom', 'right', 'left']);
  // ccw: ゲームの左端 = 端末の下端、上端 = 端末の左端
  assert.deepEqual(['l', 'r', 't', 'b'].map((s) => side('ccw', s)), ['bottom', 'top', 'left', 'right']);
});

test('Unlocking the phone from native landscape preserves landscape and returns to native when OS rotates back', () => {
  const env = loadInFakeBrowser({ width: 844, height: 390, angle: 270, legacyOrientation: -90 });
  env.api.startUiScaling();
  assert.equal(env.api.getPortraitBlocked(), false);
  assert.equal(env.api.getVirtualLandscape(), null);

  // スリープ(画面ロック) → 縦のロック画面を経て解除され、ブラウザが一時/継続的に縦寸法へ戻された
  env.document.visibilityState = 'hidden';
  env.fire('document', 'visibilitychange');
  env.resize(390, 844);
  env.window.screen.orientation.angle = 0;
  env.window.orientation = 0;
  env.document.visibilityState = 'visible';
  env.fire('document', 'visibilitychange');

  assert.equal(env.api.getPortraitBlocked(), false, 'must not show portrait guard after screen unlock');
  assert.equal(env.api.getVirtualLandscape(), 'ccw', 'must keep previous landscape direction');
  assert.equal(env.documentElement.dataset.portraitBlocked, undefined);
  assert.equal(env.documentElement.dataset.virtualLandscape, 'ccw');

  // OS側が横画面に戻ったら、仮想横画面を自動解除してネイティブ表示へ復帰する
  env.resize(844, 390);
  env.window.screen.orientation.angle = 270;
  env.fire('window', 'resize');
  assert.equal(env.api.getPortraitBlocked(), false);
  assert.equal(env.api.getVirtualLandscape(), null);
  assert.equal(env.documentElement.dataset.virtualLandscape, undefined);
});

test('Android fullscreen landscape exit after screen unlock keeps landscape instead of snapping to portrait guard', () => {
  const env = loadInFakeBrowser({
    width: 844,
    height: 390,
    angle: 90,
    legacyOrientation: 90,
    fullscreenElement: {},
  });
  const realNow = Date.now;
  let now = 5_000_000;
  Date.now = () => now;
  try {
    env.api.startUiScaling();
    assert.equal(env.api.getPortraitBlocked(), false);

    // 画面ロックで数秒経過した後に全画面が解除され、そのまま縦寸法へ戻されるケース
    env.document.visibilityState = 'hidden';
    env.fire('document', 'visibilitychange');
    now += 5000;
    env.document.visibilityState = 'visible';
    env.fire('document', 'visibilitychange');

    now += 2000;
    env.document.fullscreenElement = null;
    env.fire('document', 'fullscreenchange');
    env.resize(390, 844);
    env.fire('window', 'resize');

    assert.equal(env.api.getPortraitBlocked(), false, 'must not drop back to portrait guard on fullscreen exit');
    assert.equal(env.api.getVirtualLandscape(), 'cw');
    assert.equal(env.documentElement.dataset.virtualLandscape, 'cw');
  } finally {
    Date.now = realNow;
  }
});

test('Auto-virtual landscape resets tilt timers across sleep so waking does not immediately drop to portrait', () => {
  const env = loadInFakeBrowser({ width: 390, height: 844 });
  const { AUTO_VIRTUAL_DELAY_MS } = env.api;
  const realNow = Date.now;
  let now = 6_000_000;
  Date.now = () => now;
  try {
    env.api.startUiScaling();
    // 一度仮想横画面を選び、横画面化 → 縦固定に戻ってから傾きで自動再突入させる
    env.api.setVirtualLandscape('cw');
    env.resize(844, 390);
    env.fire('window', 'resize');
    env.resize(390, 844);
    env.fire('window', 'resize');
    env.fire('window', 'deviceorientation', { gamma: -72, beta: 8 });
    now += AUTO_VIRTUAL_DELAY_MS + 100;
    env.fire('window', 'deviceorientation', { gamma: -72, beta: 8 });
    assert.equal(env.api.getVirtualLandscape(), 'cw');

    // スリープ直前に縦傾きを一瞬検知 → 60秒スリープ → 解除直後の縦傾きでも即座には解除されない
    env.fire('window', 'deviceorientation', { gamma: 5, beta: 80 });
    env.document.visibilityState = 'hidden';
    env.fire('document', 'visibilitychange');
    now += 60_000;
    env.document.visibilityState = 'visible';
    env.fire('document', 'visibilitychange');
    env.fire('window', 'deviceorientation', { gamma: 5, beta: 80 });

    assert.equal(env.api.getVirtualLandscape(), 'cw', 'tilt timer must reset across sleep');
    assert.equal(env.api.getPortraitBlocked(), false);
  } finally {
    Date.now = realNow;
  }
});

test('Same-tab reload after screen lock restores landscape via sessionStorage while a fresh tab still shows the guard', () => {
  const sharedSession = memorySessionStorage();
  const beforeLock = loadInFakeBrowser({ width: 844, height: 390, angle: 90, sessionStorage: sharedSession });
  beforeLock.api.startUiScaling();
  beforeLock.document.visibilityState = 'hidden';
  beforeLock.fire('window', 'pagehide');

  // 同じタブがロック解除後に縦寸法で再読み込みされたケース
  const reloaded = loadInFakeBrowser({ width: 390, height: 844, sessionStorage: sharedSession });
  reloaded.api.startUiScaling();
  assert.equal(reloaded.api.getPortraitBlocked(), false);
  assert.equal(reloaded.api.getVirtualLandscape(), 'cw');
  assert.equal(reloaded.documentElement.dataset.virtualLandscape, 'cw');

  // セッション保存がない新規タブの縦画面では従来どおり縦画面ガードを出す
  const freshTab = loadInFakeBrowser({ width: 390, height: 844 });
  freshTab.api.startUiScaling();
  assert.equal(freshTab.api.getPortraitBlocked(), true);
  assert.equal(freshTab.api.getVirtualLandscape(), null);
});

test('Desktop browser stays native when hiding and resuming in a portrait window', () => {
  const macUa = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
  const env = loadInFakeBrowser({
    width: 1280,
    height: 720,
    userAgent: macUa,
    maxTouchPoints: 0,
    coarsePointer: false,
    hoverNone: false,
  });
  env.api.startUiScaling();
  env.document.visibilityState = 'hidden';
  env.fire('document', 'visibilitychange');
  env.resize(720, 900);
  env.document.visibilityState = 'visible';
  env.fire('document', 'visibilitychange');

  assert.equal(env.api.getPortraitBlocked(), false);
  assert.equal(env.api.getVirtualLandscape(), null);
  assert.equal(env.documentElement.dataset.virtualLandscape, undefined);
  assert.equal(env.documentElement.dataset.tallWindow, 'true');
});

test('iOS Control Center rotation lock ON keeps landscape even before focus returns, and returns to native when unlocked', () => {
  const env = loadInFakeBrowser({ width: 844, height: 390, angle: 90, legacyOrientation: 90 });
  env.api.startUiScaling();
  assert.equal(env.api.getPortraitBlocked(), false);
  assert.equal(env.api.getVirtualLandscape(), null);

  // コントロールセンターを開くと blur が飛び、閉じ切る前に OS が強制的に縦寸法(390×844)へ戻す
  env.fire('window', 'blur');
  env.resize(390, 844);
  env.window.screen.orientation.angle = 0;
  env.window.orientation = 0;
  env.fire('window', 'orientationchange');
  env.fire('window', 'resize');

  assert.equal(env.api.getPortraitBlocked(), false, 'must stay in landscape while Control Center is still open');
  assert.equal(env.api.getVirtualLandscape(), 'cw');
  assert.equal(env.documentElement.dataset.virtualLandscape, 'cw');

  // コントロールセンターを閉じて focus が戻っても横画面を維持する
  env.fire('window', 'focus');
  assert.equal(env.api.getPortraitBlocked(), false);
  assert.equal(env.api.getVirtualLandscape(), 'cw');

  // 後から回転ロックをOFFにして OS が本当に横画面へ戻ったらネイティブ横画面に戻る
  env.resize(844, 390);
  env.window.screen.orientation.angle = 90;
  env.fire('window', 'resize');
  assert.equal(env.api.getPortraitBlocked(), false);
  assert.equal(env.api.getVirtualLandscape(), null);
  assert.equal(env.documentElement.dataset.virtualLandscape, undefined);
});

test('Android Quick Settings rotation lock ON without blur keeps landscape while held sideways or flat', () => {
  const sideways = loadInFakeBrowser({ width: 844, height: 390, angle: 90, legacyOrientation: 90 });
  sideways.api.startUiScaling();
  sideways.fire('window', 'deviceorientation', { gamma: -72, beta: 8 });
  sideways.resize(390, 844);
  sideways.window.screen.orientation.angle = 0;
  sideways.window.orientation = 0;
  sideways.fire('window', 'resize');
  assert.equal(sideways.api.getPortraitBlocked(), false);
  assert.equal(sideways.api.getVirtualLandscape(), 'cw');

  const flat = loadInFakeBrowser({ width: 844, height: 390, angle: 270, legacyOrientation: -90 });
  flat.api.startUiScaling();
  flat.fire('window', 'deviceorientation', { gamma: 5, beta: 10 });
  flat.resize(390, 844);
  flat.window.screen.orientation.angle = 0;
  flat.window.orientation = 0;
  flat.fire('window', 'resize');
  assert.equal(flat.api.getPortraitBlocked(), false);
  assert.equal(flat.api.getVirtualLandscape(), 'ccw');
});

test('Intentionally rotating the phone upright from native landscape still shows the portrait guard', () => {
  const env = loadInFakeBrowser({ width: 844, height: 390, angle: 90, legacyOrientation: 90 });
  env.api.startUiScaling();
  env.fire('window', 'deviceorientation', { gamma: 5, beta: 80 });
  env.resize(390, 844);
  env.window.screen.orientation.angle = 0;
  env.window.orientation = 0;
  env.fire('window', 'resize');
  assert.equal(env.api.getPortraitBlocked(), true);
  assert.equal(env.api.getVirtualLandscape(), null);
});

test('PWA manifest specifies landscape fullscreen and includes required icons for Android and iPhone', () => {
  const manifest = JSON.parse(readFileSync(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8'));
  assert.equal(manifest.orientation, 'landscape');
  assert.equal(manifest.display, 'fullscreen');
  const iconSizes = new Set(manifest.icons.map((icon) => icon.sizes));
  assert.ok(iconSizes.has('192x192'), 'missing 192x192 icon in manifest');
  assert.ok(iconSizes.has('512x512'), 'missing 512x512 icon in manifest');
  for (const icon of manifest.icons) {
    assert.ok(existsSync(new URL(`../public${icon.src}`, import.meta.url)), `missing icon file ${icon.src}`);
  }
  assert.ok(existsSync(new URL('../public/icon-180.png', import.meta.url)), 'missing iOS apple-touch-icon icon-180.png');
});

test('Home Screen PWA launches directly in landscape on iPhone and Android and calls orientation.lock when supported', () => {
  const lockCalls = [];
  const androidPwa = loadInFakeBrowser({
    width: 390,
    height: 844,
    displayMode: 'standalone',
    orientationLock: (value) => {
      lockCalls.push(value);
      return Promise.resolve();
    },
  });
  androidPwa.api.startUiScaling();
  assert.equal(androidPwa.api.isStandalonePwa(), true);
  assert.deepEqual(lockCalls, ['landscape']);
  assert.equal(androidPwa.api.getPortraitBlocked(), false);
  assert.equal(androidPwa.api.getVirtualLandscape(), 'cw');

  androidPwa.resize(844, 390);
  androidPwa.fire('window', 'resize');
  assert.equal(androidPwa.api.getPortraitBlocked(), false);
  assert.equal(androidPwa.api.getVirtualLandscape(), null);

  const iosPwa = loadInFakeBrowser({ width: 390, height: 844, standalone: true });
  iosPwa.api.startUiScaling();
  assert.equal(iosPwa.api.isStandalonePwa(), true);
  assert.equal(iosPwa.api.getPortraitBlocked(), false);
  assert.equal(iosPwa.api.getVirtualLandscape(), 'cw');

  const regularTab = loadInFakeBrowser({ width: 390, height: 844, standalone: false, displayMode: 'browser' });
  regularTab.api.startUiScaling();
  assert.equal(regularTab.api.isStandalonePwa(), false);
  assert.equal(regularTab.api.getPortraitBlocked(), true);
  assert.equal(regularTab.api.getVirtualLandscape(), null);
});
