// 初回強制チュートリアル＆インタラクティブ戦闘ガイド・段階式ポップアップ解説(game/deckbattle/tutorial.ts)のテスト。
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
const battle = load(new URL('../src/game/deckbattle/battle.ts', import.meta.url));
const run = load(new URL('../src/game/deckbattle/run.ts', import.meta.url));
const htp = load(new URL('../src/game/deckbattle/howToPlay.ts', import.meta.url));
const enemies = load(new URL('../src/game/deckbattle/enemies.ts', import.meta.url));
const rogue = load(new URL('../src/game/deckbattle/roguelike.ts', import.meta.url));
const mapMod = load(new URL('../src/game/deckbattle/map.ts', import.meta.url));

function memoryStorage() {
  const map = new Map();
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) };
}

test('初回プレイヤーは自動でチュートリアルへ誘導され、完了後または既存プレイ済みなら誘導されない', () => {
  const storage = memoryStorage();
  const emptyProfile = { stats: { runsPlayed: 0 } };
  const veteranProfile = { stats: { runsPlayed: 1 } };

  assert.equal(tutorial.hasCompletedTutorial(storage), false);
  assert.equal(
    tutorial.shouldForceFirstTimeTutorial({ storage, profile: emptyProfile, hasCheckpoint: false }),
    true,
  );
  assert.equal(
    tutorial.shouldForceFirstTimeTutorial({ storage, profile: emptyProfile, hasCheckpoint: true }),
    false,
  );
  assert.equal(
    tutorial.shouldForceFirstTimeTutorial({ storage, profile: veteranProfile, hasCheckpoint: false }),
    false,
  );

  tutorial.markTutorialCompleted(storage);
  assert.equal(tutorial.hasCompletedTutorial(storage), true);
  assert.equal(htp.hasSeenHowToPlay(storage), true);
  assert.equal(
    tutorial.shouldForceFirstTimeTutorial({ storage, profile: emptyProfile, hasCheckpoint: false }),
    false,
  );
});

test('チュートリアル初期構成はレリック・常備ツール・5種の教材カードをすべて持つ', () => {
  const trial = run.createTutorialTrialRun();
  assert.equal(trial.tutorial, true);
  assert.ok(trial.relics.includes('encrypted_vpn'), 'チュートリアル用レリックを持つ');
  assert.ok(trial.tools.includes('overclock'), '帯域ブースト常備ツールを持つ');
  assert.ok(trial.tools.includes('hotfix'), '緊急パッチ常備ツールを持つ');

  const state = run.createBattleForCurrentNode(trial, tutorial.TUTORIAL_BATTLE_SEED);
  const openingDefs = new Set(state.hand.map((uid) => state.cards[uid].defId));
  for (const id of ['port_scan', 'thermal_spike', 'firewall', 'sql_injection', 'ssh_brute']) {
    assert.ok(openingDefs.has(id), `初手5枚に ${id} が含まれる`);
  }
  assert.ok(state.player.block > 0, 'レリック暗号化VPNにより1T開始時点でFWが付与される');
});

test('チュートリアル1戦目1Tは全9ステップへ短文分割され、1トピックずつスポットライト案内する', () => {
  const trial = run.createTutorialTrialRun();
  let state = run.createBattleForCurrentNode(trial, tutorial.TUTORIAL_BATTLE_SEED);
  let ackStep = 0;
  const baseOpts = { isTutorialRun: true, isBoss: false, floor: 1, touchMode: false };
  const stepOpts = () => ({ ...baseOpts, ackStep });

  // STEP 1: マナ(帯域) 説明 (次へ)
  const s1 = tutorial.computeTutorialCoach(state, stepOpts());
  assert.equal(s1.mode, 'guided');
  assert.equal(s1.actionType, 'next');
  assert.equal(s1.step, 1);
  assert.equal(s1.totalSteps, 9);
  assert.ok(s1.spotlights.includes('energy'));
  assert.ok(s1.detail.length <= 90, '1ステップの本文が短く読みやすい');
  ackStep++;

  // STEP 2: 解析コンボ始動 (port_scan)
  const s2 = tutorial.computeTutorialCoach(state, stepOpts());
  assert.equal(s2.step, 2);
  assert.equal(s2.actionType, 'card');
  assert.equal(state.cards[s2.highlightCardUid].defId, 'port_scan');
  state = battle.playCard(state, s2.highlightCardUid).state;

  // STEP 3: 解析コンボ発動 + 弱点×1.5 (thermal_spike)
  const s3 = tutorial.computeTutorialCoach(state, stepOpts());
  assert.equal(s3.step, 3);
  assert.equal(s3.actionType, 'card');
  assert.equal(state.cards[s3.highlightCardUid].defId, 'thermal_spike');
  assert.ok(s3.spotlights.includes('combo'));
  assert.ok(s3.spotlights.includes('weakness'));
  state = battle.playCard(state, s3.highlightCardUid, state.enemies[0].uid).state;
  assert.ok(state.enemies[0].burn && state.enemies[0].burn.amount > 0, 'ウイルスが付与された');

  // STEP 4: ウイルス 説明 (次へ)
  const s4 = tutorial.computeTutorialCoach(state, stepOpts());
  assert.equal(s4.step, 4);
  assert.equal(s4.actionType, 'next');
  assert.ok(s4.spotlights.includes('burn'));
  ackStep++;

  // STEP 5: 常備ツール (帯域ブースト / overclock) を0ENで発動
  const s5 = tutorial.computeTutorialCoach(state, stepOpts());
  assert.equal(s5.step, 5);
  assert.equal(s5.actionType, 'tool');
  assert.equal(state.tools[s5.highlightToolIndex], 'overclock');
  const energyBeforeTool = state.player.energy;
  state = battle.activateBattleTool(state, s5.highlightToolIndex).state;
  assert.ok(state.player.energy > energyBeforeTool, '常備ツールで帯域が増えた');

  // STEP 6: レリック 説明 (次へ)
  const s6 = tutorial.computeTutorialCoach(state, stepOpts());
  assert.equal(s6.step, 6);
  assert.equal(s6.actionType, 'next');
  assert.ok(s6.spotlights.includes('relic'));
  assert.ok(s6.spotlights.includes('playerFw'));
  ackStep++;

  // STEP 7: 敵攻撃予告 + FW防御 (firewall)
  const s7 = tutorial.computeTutorialCoach(state, stepOpts());
  assert.equal(s7.step, 7);
  assert.equal(s7.actionType, 'card');
  assert.equal(state.cards[s7.highlightCardUid].defId, 'firewall');
  assert.equal(s7.highlightIntentEnemyUid, state.enemies[0].uid);
  state = battle.playCard(state, s7.highlightCardUid).state;

  // STEP 8: ダメージ & FW貫通 (sql_injection)
  const s8 = tutorial.computeTutorialCoach(state, stepOpts());
  assert.equal(s8.step, 8);
  assert.equal(s8.actionType, 'card');
  assert.equal(state.cards[s8.highlightCardUid].defId, 'sql_injection');
  state = battle.playCard(state, s8.highlightCardUid, state.enemies[0].uid).state;

  // STEP 9: ターン終了 + 山札/捨て札 + ウイルス発動
  const s9 = tutorial.computeTutorialCoach(state, stepOpts());
  assert.equal(s9.step, 9);
  assert.equal(s9.actionType, 'endTurn');
  assert.equal(s9.highlightEndTurn, true);
  assert.ok(s9.spotlights.includes('piles'));
  const enemyHpBeforeEnd = state.enemies[0].hp;
  state = battle.endTurn(state);
  assert.equal(state.player.hp, state.player.maxHp, 'レリック+FWで1T目の敵攻撃を完封');
  assert.ok(state.enemies[0].hp < enemyHpBeforeEnd, 'ターン終了時にウイルスダメージが入った');

  // 2ターン目以降は暗転なしの free モードガイドへ切替
  const turn2Guide = tutorial.computeTutorialCoach(state, stepOpts());
  assert.equal(turn2Guide.mode, 'free');
  assert.equal(turn2Guide.highlightCardUid, undefined);
});

test('全施設・マップのチュートリアル説明は複数ページの短文スライドに分割されている', () => {
  const trial = run.createTutorialTrialRun();
  const keys = [
    'battle_free',
    'post_battle',
    'reward',
    'rest',
    'evolve',
    'cache',
    'shop',
    'event',
    'mystery',
    'boss_p1',
    'boss_p2',
  ];
  for (const key of keys) {
    const deck = tutorial.getTutorialFacilitySlides(key);
    assert.ok(deck.badge && deck.reopenLabel && deck.ctaLabel, `${key} のメタ情報が揃っている`);
    assert.ok(deck.slides.length >= 2, `${key} は2ページ以上に分けて説明されている`);
    for (const slide of deck.slides) {
      assert.ok(slide.title && slide.body, `${key} の各スライドにタイトルと本文がある`);
      assert.ok(slide.body.length <= 85, `${key} のスライド本文(${slide.body.length}文字)が1画面で読みやすい長さ`);
    }
  }
  assert.equal(tutorial.getTutorialFacilitySlides('event').slides.length, 3, 'クイズは3ページ構成');
  assert.equal(tutorial.getTutorialFacilitySlides('boss_p2').tone, 'warning', 'ボスPHASE 2は警戒トーン');

  const cacheBefore = tutorial.getTutorialFacilitySlides('cache', { cacheOpened: false });
  const cacheAfter = tutorial.getTutorialFacilitySlides('cache', { cacheOpened: true });
  assert.notEqual(cacheBefore.slides[0].title, cacheAfter.slides[0].title, 'キャッシュ開封前後でスライドが切り替わる');

  // チュートリアルマップ上の全次ノード種別に対してマップ案内スライドが出る
  const seenKinds = new Set();
  for (const node of Object.values(trial.map.nodes)) {
    for (const nextId of node.next) {
      const nextKind = trial.map.nodes[nextId].kind;
      seenKinds.add(nextKind);
      const mapDeck = tutorial.getTutorialMapSlides(nextKind, mapMod.MAP_TOTAL_FLOORS);
      assert.ok(mapDeck.slides.length >= 1 && mapDeck.slides[0].body.length <= 85, `${nextKind} のマップ案内が簡潔`);
    }
  }
  for (const expected of ['rest', 'cache', 'shop', 'event', 'mystery', 'boss']) {
    assert.ok(seenKinds.has(expected), `チュートリアルマップに ${expected} が含まれる`);
  }
});

test('チュートリアルボス(ARGUS訓練機)はACT1補正後も3ターン以上戦える十分なHPを持ち、PHASE 2形態変化とノイズをガイドする', () => {
  const trial = run.createTutorialTrialRun();
  const bossRun = { ...trial, currentNodeId: trial.map.bossId };
  const bossBattle = run.createBattleForCurrentNode(bossRun, tutorial.TUTORIAL_BATTLE_SEED);
  const boss = bossBattle.enemies[0];
  const expectedHp = Math.round(enemies.ENEMY_DEFINITIONS.argus_tutorial.maxHp * rogue.ACT_ENEMY_SCALE[1].hp);
  assert.equal(boss.maxHp, expectedHp);
  assert.ok(boss.maxHp >= 100, `ACT1補正後HP(${boss.maxHp})が3ターン以上戦える水準である`);

  const p1 = tutorial.computeTutorialCoach(bossBattle, { isTutorialRun: true, isBoss: true, floor: 7 });
  assert.equal(p1.mode, 'free');
  assert.equal(p1.tone, 'normal');

  const phase2Battle = {
    ...bossBattle,
    enemies: [{ ...boss, hp: Math.floor(boss.maxHp * 0.45), phase: 2 }],
  };
  const p2 = tutorial.computeTutorialCoach(phase2Battle, { isTutorialRun: true, isBoss: true, floor: 7 });
  assert.equal(p2.mode, 'free');
  assert.equal(p2.tone, 'warning');

  const withNoise = {
    ...phase2Battle,
    cards: { ...phase2Battle.cards, n_test: { uid: 'n_test', defId: 'noise', level: 1, xp: 0 } },
    hand: [...phase2Battle.hand, 'n_test'],
  };
  const p2Noise = tutorial.computeTutorialCoach(withNoise, { isTutorialRun: true, isBoss: true, floor: 7 });
  assert.ok(p2Noise.title.includes('ノイズ'), 'ノイズ混入時の対処ヒントが出る');
});

test('一度閉じたチュートリアルポップアップは再マウントされても自動で再表示されない', () => {
  tutorial.clearSeenTutorialSlides();
  const key = 'battle_free:0:t1';
  assert.equal(tutorial.hasSeenTutorialSlide(key), false);
  tutorial.markTutorialSlideSeen(key);
  assert.equal(tutorial.hasSeenTutorialSlide(key), true);
  tutorial.clearSeenTutorialSlides();
  assert.equal(tutorial.hasSeenTutorialSlide(key), false);
});

test('通常ステージではチュートリアル戦闘ガイドは一切表示されない', () => {
  const normalRun = run.createRun();
  const battleNodeId = Object.values(normalRun.map.nodes).find((n) => n.kind === 'battle').id;
  const normalBattle = run.createBattleForCurrentNode({ ...normalRun, currentNodeId: battleNodeId }, 42);
  assert.equal(
    tutorial.computeTutorialCoach(normalBattle, { isTutorialRun: false, isBoss: false, floor: 1 }),
    null,
    '通常ステージ1T目でガイドが出ない',
  );
  assert.equal(
    tutorial.computeTutorialCoach({ ...normalBattle, turn: 2 }, { isTutorialRun: false, isBoss: false, floor: 1 }),
    null,
    '通常ステージ2T目以降でガイドが出ない',
  );
  assert.equal(
    tutorial.computeTutorialCoach(normalBattle, { isTutorialRun: false, isBoss: true, floor: 10 }),
    null,
    '通常ステージのボス戦でガイドが出ない',
  );
});
