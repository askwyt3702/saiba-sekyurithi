import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import ts from 'typescript';

const { outputText } = ts.transpileModule(
  readFileSync(new URL('../src/game/sound/bgm.ts', import.meta.url), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
);

function load(context = {}) {
  const module = { exports: {} };
  runInNewContext('(function(module, exports) {' + outputText + '\n})', context)(module, module.exports);
  return module.exports;
}

test('BGM tension follows the same alert thresholds as the on-screen warning', () => {
  const { bgmIntensity, BGM_TEMPO } = load();
  assert.equal(bgmIntensity(0), 0);
  assert.equal(bgmIntensity(49.9), 0);
  assert.equal(bgmIntensity(50), 1);
  assert.equal(bgmIntensity(74.9), 1);
  assert.equal(bgmIntensity(75), 2);
  assert.equal(bgmIntensity(100), 2);
  assert.ok(BGM_TEMPO[0] < BGM_TEMPO[1] && BGM_TEMPO[1] < BGM_TEMPO[2], 'tempo should rise with tension');
});

test('BGM on/off setting is remembered in localStorage', () => {
  const storage = new Map();
  const localStorage = { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, String(v)) };
  const first = load({ window: { localStorage } });
  assert.equal(first.isBgmEnabled(), true);
  first.setBgmEnabled(false);
  assert.equal(load({ window: { localStorage } }).isBgmEnabled(), false);
});

test('ACT 1〜3 boss BGM is registered as a looping track', () => {
  const { BGM_TRACKS } = load();
  assert.equal(BGM_TRACKS.actBoss, 'audio/bgm/boss_theme.mp3');
});

test('BGM does nothing and never throws outside a browser', () => {
  const { bgm, isBgmEnabled } = load();
  assert.equal(isBgmEnabled(), true);
  assert.doesNotThrow(() => { bgm.start(); bgm.setIntensity(2); bgm.stop(); });
  assert.equal(bgm.isPlaying, false);
});

test('BEAST tracks loop, keep their position, switch exclusively, and end once', async () => {
  const tracks = [];
  const listeners = new Map();
  const storage = new Map();
  class Audio {
    paused = true;
    currentTime = 0;
    playCount = 0;
    constructor() { tracks.push(this); }
    async play() {
      this.playCount++;
      if (this.blocked) throw Error('autoplay');
      this.paused = false;
    }
    pause() { this.paused = true; }
  }
  const window = { Audio, addEventListener: (name, listener) => listeners.set(name, listener),
    localStorage: { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) } };
  const { bgm, getBgmVolume, setBgmEnabled, setBgmVolume } = load({ window });
  const settle = () => new Promise(resolve => setImmediate(resolve));
  bgm.preloadBeast('/');
  const [phase1, phase2, ending] = tracks;
  assert.ok(phase1.loop && phase2.loop && !ending.loop);
  phase1.blocked = true;
  bgm.setScene('phase1');
  await settle();
  phase1.blocked = false;
  listeners.get('pointerdown')();
  await settle();
  assert.equal(phase1.paused, false);
  phase1.currentTime = 12;
  bgm.setScene('phase1');
  assert.equal(phase1.playCount, 2);
  assert.equal(phase1.currentTime, 12);
  setBgmVolume(0.4);
  assert.equal(getBgmVolume(), 0.4);
  assert.equal(phase1.volume, 0.4 * 0.55);
  bgm.setBeastChargeGain(0.25);
  assert.equal(phase1.volume, 0.4 * 0.55 * 0.25);
  setBgmEnabled(false);
  assert.ok(phase1.paused);
  setBgmEnabled(true);
  assert.equal(phase1.currentTime, 12);
  bgm.setScene('phase2');
  assert.ok(phase1.paused);
  assert.equal(phase1.currentTime, 0);
  assert.equal(phase2.paused, false);
  assert.equal(phase2.currentTime, 0);
  assert.equal(phase2.volume, 0.4 * 0.55);
  bgm.setBeastChargeGain(0);
  assert.equal(phase2.volume, 0.4 * 0.55);
  bgm.stop();
  assert.ok(phase2.paused && ending.paused);
  bgm.setScene('ending');
  await settle();
  ending.ended = true;
  ending.pause();
  listeners.get('keydown')();
  assert.equal(ending.playCount, 1);
  bgm.stop();
  phase2.error = {};
  assert.doesNotThrow(() => bgm.setScene('phase2'));
  assert.ok(phase2.paused);
});

test('Elite battle BGM track loops, respects volume/mute, and resets when leaving elite battle', async () => {
  const tracks = [];
  const listeners = new Map();
  const storage = new Map();
  class Audio {
    paused = true;
    currentTime = 0;
    loop = false;
    src = '';
    volume = 1;
    constructor() { tracks.push(this); }
    async play() { this.paused = false; }
    pause() { this.paused = true; }
  }
  const window = {
    Audio,
    addEventListener: (name, listener) => listeners.set(name, listener),
    localStorage: { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) },
  };
  const { bgm, BGM_TRACKS, BGM_TRACK_LEVEL, setBgmEnabled, setBgmVolume } = load({ window });
  assert.ok(BGM_TRACKS.elite, 'elite BGM track path is registered');
  bgm.preloadBeast('/');
  const eliteTrack = tracks.find((t) => t.src.endsWith(BGM_TRACKS.elite));
  assert.ok(eliteTrack, 'elite audio element is preloaded');
  assert.equal(eliteTrack.loop, true);
  setBgmVolume(0.5);
  bgm.setScene('elite');
  assert.equal(eliteTrack.paused, false);
  assert.equal(eliteTrack.volume, Math.min(1, 0.5 * (BGM_TRACK_LEVEL.elite ?? 0.55)));
  eliteTrack.currentTime = 42;
  setBgmEnabled(false);
  assert.equal(eliteTrack.paused, true);
  setBgmEnabled(true);
  assert.equal(eliteTrack.paused, false);
  bgm.setScene('map');
  assert.equal(eliteTrack.paused, true);
  assert.equal(eliteTrack.currentTime, 0);
});

test('Normal battle BGM jumps from its loop end back to its loop start, and stops watching after leaving', () => {
  const tracks = [];
  const storage = new Map();
  const timers = new Map();
  let nextTimer = 1;
  class Audio {
    paused = true;
    currentTime = 0;
    loop = false;
    src = '';
    volume = 1;
    constructor() { tracks.push(this); }
    async play() { this.paused = false; }
    pause() { this.paused = true; }
  }
  const window = {
    Audio,
    addEventListener: () => {},
    localStorage: { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) },
  };
  const context = {
    window,
    setInterval: (fn) => { const id = nextTimer++; timers.set(id, fn); return id; },
    clearInterval: (id) => timers.delete(id),
  };
  const { bgm, BGM_TRACKS, BGM_LOOP_POINTS, BGM_TRACK_LEVEL, setBgmVolume } = load(context);
  const points = BGM_LOOP_POINTS.battle;
  assert.ok(points && points.start < points.end, 'battle track has a loop range');
  bgm.preloadBeast('/');
  const battleTrack = tracks.find((t) => t.src.endsWith(BGM_TRACKS.battle));
  assert.ok(battleTrack, 'battle audio element is preloaded');
  setBgmVolume(0.5);
  bgm.setScene('battle');
  assert.equal(battleTrack.paused, false);
  assert.equal(battleTrack.volume, Math.min(1, 0.5 * BGM_TRACK_LEVEL.battle));
  bgm.setScene('battle');
  assert.equal(timers.size, 1, 'only one loop watcher at a time');

  const tick = () => [...timers.values()].forEach((fn) => fn());
  battleTrack.currentTime = points.end - 1;
  tick();
  assert.equal(battleTrack.currentTime, points.end - 1, 'no jump before the loop end');
  battleTrack.currentTime = points.end + 0.01;
  tick();
  assert.ok(Math.abs(battleTrack.currentTime - (points.start + 0.01)) < 1e-9, 'jumps back by the overshoot');

  bgm.setScene('map');
  assert.equal(timers.size, 0, 'loop watcher stops when the battle ends');
  assert.equal(battleTrack.paused, true);
  assert.equal(battleTrack.currentTime, 0);
});

function fakeAudioWorld() {
  const tracks = [];
  const storage = new Map();
  class Audio {
    paused = true;
    currentTime = 0;
    loop = false;
    src = '';
    volume = 1;
    constructor() { tracks.push(this); }
    async play() { this.paused = false; }
    pause() { this.paused = true; }
  }
  const gains = [];
  const param = () => ({ value: 1, cancelScheduledValues() {}, setValueAtTime(v) { this.value = v; }, setTargetAtTime(v) { this.value = v; } });
  class AudioContext {
    state = 'running';
    currentTime = 0;
    destination = {};
    createMediaElementSource(element) { return { element, connect: (node) => node }; }
    createGain() { const g = { gain: param(), connect: (node) => node }; gains.push(g); return g; }
    resume() { this.state = 'running'; return Promise.resolve(); }
    suspend() { this.state = 'suspended'; return Promise.resolve(); }
  }
  const window = {
    Audio,
    addEventListener: () => {},
    localStorage: { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) },
  };
  return { tracks, gains, window, AudioContext };
}

test('Track volume goes through a GainNode when Web Audio is available (iPhone ignores <audio>.volume)', () => {
  const world = fakeAudioWorld();
  world.window.AudioContext = world.AudioContext;
  const { bgm, BGM_TRACKS, setBgmVolume } = load({ window: world.window, setTimeout: () => 0 });
  bgm.preloadBeast('/');
  const title = world.tracks.find((t) => t.src.endsWith(BGM_TRACKS.title));
  setBgmVolume(0.5);
  bgm.setScene('title');
  assert.equal(title.paused, false);
  assert.equal(title.volume, 1, 'element stays at full volume so the gain alone sets the level');
  assert.equal(world.gains.length, 1, 'one gain per track');
  assert.equal(world.gains[0].gain.value, 0.5 * 0.55);
  setBgmVolume(0.2);
  assert.equal(world.gains[0].gain.value, 0.2 * 0.55);
  bgm.setScene('map');
  bgm.setScene('title');
  assert.equal(world.gains.length, 2, 'a track is connected only once (title + map)');
});

test('Turning BGM off and on continues the track from where it stopped, even if the device rewound it', () => {
  const world = fakeAudioWorld();
  const { bgm, BGM_TRACKS, setBgmEnabled } = load({ window: world.window, setTimeout: () => 0 });
  bgm.preloadBeast('/');
  const title = world.tracks.find((t) => t.src.endsWith(BGM_TRACKS.title));
  bgm.setScene('title');
  title.currentTime = 42;
  setBgmEnabled(false);
  assert.equal(title.paused, true);
  title.currentTime = 0;
  setBgmEnabled(true);
  assert.equal(title.paused, false);
  assert.equal(title.currentTime, 42);

  // 曲が切り替わったら、前の曲の位置は覚えておかない
  setBgmEnabled(false);
  bgm.setScene('battle');
  bgm.setScene('title');
  setBgmEnabled(true);
  assert.equal(title.currentTime, 0);
});

test('Battle BGM: ACT 1 always uses the light tracks, later ACTs mix light and heavy, and one battle always gets the same track', () => {
  const { pickBattleBgm, BGM_TRACKS } = load({});
  const keys = Array.from({ length: 40 }, (_, i) => `1234:${i % 3 + 1}:node-${i}`);
  for (const key of keys) {
    assert.equal(pickBattleBgm('normal', 1, key), 'battle');
    assert.equal(pickBattleBgm('elite', 1, key), 'elite');
  }
  for (const act of [2, 3]) {
    const normal = new Set(keys.map((key) => pickBattleBgm('normal', act, `${key}:${act}`)));
    const elite = new Set(keys.map((key) => pickBattleBgm('elite', act, `${key}:${act}`)));
    assert.deepEqual([...normal].sort(), ['battle', 'battleHeavy']);
    assert.deepEqual([...elite].sort(), ['elite', 'eliteHeavy']);
  }
  for (const key of keys) {
    assert.equal(pickBattleBgm('normal', 2, key), pickBattleBgm('normal', 2, key));
  }
  for (const name of ['battle', 'battleHeavy', 'elite', 'eliteHeavy']) assert.ok(BGM_TRACKS[name], `${name} track is registered`);
});
