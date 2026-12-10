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

test('チュートリアル初期構成は標準侵入者・固有能力レリック・常備ツール・段階ドロー用デッキを持つ', () => {
  const trial = run.createTutorialTrialRun();
  assert.equal(trial.tutorial, true);
  assert.equal(trial.loadoutId, 'balanced', '初回チュートリアルのキャラは標準侵入者');
  assert.ok(trial.relics.includes('tactical_processor'), '固有能力レリック（プロトコル切替）を持つ');
  assert.ok(trial.relics.includes('encrypted_vpn'), 'チュートリアル用レリック（暗号化VPN）を持つ');
  assert.ok(trial.tools.includes('overclock'), '帯域ブースト常備ツールを持つ');
  assert.ok(trial.tools.includes('hotfix'), '緊急パッチ常備ツールを持つ');

  const state = run.createBattleForCurrentNode(trial, tutorial.TUTORIAL_BATTLE_SEED);
  assert.equal(state.player.protocol, 'attack', '戦闘開始時は攻撃モード');
  assert.equal(state.enemies[0].defId, 'scanner_tutorial', '1戦目はチュートリアル用訓練機');
  const openingDefs = state.hand.map((uid) => state.cards[uid].defId);
  assert.ok(openingDefs.includes('ssh_brute'), '1T手札に攻撃カードが含まれる');
  assert.ok(openingDefs.includes('firewall'), '1T手札に防御カードが含まれる');
  assert.ok(state.player.block > 0, 'レリック暗号化VPNにより1T開始時点でFWが付与される');
  assert.ok(
    tutorial.TUTORIAL_MASTERED_TOPICS.some((t) => t.title.includes('プロトコル切替')),
    '修了サマリーに固有能力（プロトコル切替）が含まれる',
  );
});

test('チュートリアル1戦目は3ターンに分けて段階ガイドし、固有能力プロトコル切替とカード調整ドローを体験させる', () => {
  const trial = run.createTutorialTrialRun();
  let state = run.createBattleForCurrentNode(trial, tutorial.TUTORIAL_BATTLE_SEED);
  let ackStep = 0;
  const baseOpts = { isTutorialRun: true, isBoss: false, floor: 1, touchMode: false };
  const stepOpts = () => ({ ...baseOpts, ackStep });

  // ==================== TURN 1 (全5ステップ): 基本・攻撃・レリック・FW防御 ====================
  const t1s1 = tutorial.computeTutorialCoach(state, stepOpts());
  assert.equal(t1s1.mode, 'guided');
  assert.equal(t1s1.phaseLabel, 'TURN 1/3');
  assert.equal(t1s1.actionType, 'next');
  assert.equal(t1s1.step, 1);
  assert.equal(t1s1.totalSteps, 5);
  assert.ok(t1s1.spotlights.includes('energy'));
  assert.ok(t1s1.detail.length <= 90);
  ackStep++;

  const t1s2 = tutorial.computeTutorialCoach(state, stepOpts());
  assert.equal(t1s2.step, 2);
  assert.equal(t1s2.actionType, 'card');
  assert.equal(state.cards[t1s2.highlightCardUid].defId, 'ssh_brute');
  const hpBeforeT1Attack = state.enemies[0].hp;
  state = battle.playCard(state, t1s2.highlightCardUid, state.enemies[0].uid).state;
  assert.equal(state.enemies[0].hp, hpBeforeT1Attack - 9, '攻撃モード(+3)込みで9ダメージ');

  const t1s3 = tutorial.computeTutorialCoach(state, stepOpts());
  assert.equal(t1s3.step, 3);
  assert.equal(t1s3.actionType, 'next');
  assert.ok(t1s3.spotlights.includes('relic'));
  assert.ok(t1s3.spotlights.includes('playerFw'));
  assert.ok(t1s3.detail.length <= 90);
  ackStep++;

  const t1s4 = tutorial.computeTutorialCoach(state, stepOpts());
  assert.equal(t1s4.step, 4);
  assert.equal(t1s4.actionType, 'card');
  assert.equal(state.cards[t1s4.highlightCardUid].defId, 'firewall');
  assert.equal(t1s4.highlightIntentEnemyUid, state.enemies[0].uid);
  state = battle.playCard(state, t1s4.highlightCardUid).state;

  const t1s5 = tutorial.computeTutorialCoach(state, stepOpts());
  assert.equal(t1s5.step, 5);
  assert.equal(t1s5.actionType, 'endTurn');
  assert.equal(t1s5.highlightEndTurn, true);
  assert.ok(t1s5.spotlights.includes('piles'));
  state = battle.endTurn(state);
  assert.equal(state.turn, 2);
  assert.equal(state.player.hp, state.player.maxHp, '1T目の敵攻撃をレリック+FWで完封');

  // ==================== TURN 2 (全4ステップ): 固有能力プロトコル切替（解析→攻撃）＆解析コンボ ====================
  const t2HandDefs = state.hand.map((uid) => state.cards[uid].defId);
  assert.ok(t2HandDefs.includes('scan_protocol'), '2T手札に解析プロトコルを引く');
  assert.ok(t2HandDefs.includes('strike_protocol'), '2T手札に強襲プロトコルを引く');

  const t2s1 = tutorial.computeTutorialCoach(state, stepOpts());
  assert.equal(t2s1.mode, 'guided');
  assert.equal(t2s1.phaseLabel, 'TURN 2/3');
  assert.equal(t2s1.step, 1);
  assert.equal(t2s1.totalSteps, 4);
  assert.equal(t2s1.actionType, 'next');
  assert.ok(t2s1.spotlights.includes('protocol'));
  assert.ok(t2s1.detail.length <= 90);
  ackStep++;

  const t2s2 = tutorial.computeTutorialCoach(state, stepOpts());
  assert.equal(t2s2.step, 2);
  assert.equal(t2s2.actionType, 'card');
  assert.equal(state.cards[t2s2.highlightCardUid].defId, 'scan_protocol');
  const handCountBeforeScan = state.hand.length;
  state = battle.playCard(state, t2s2.highlightCardUid).state;
  assert.equal(state.player.protocol, 'recon', '解析プロトコルで解析モードへ切替');
  assert.equal(state.hand.length, handCountBeforeScan, '解析モード効果で1枚追加ドロー(1枚使用+1枚引いて枚数維持)');
  assert.equal(state.modifiers.reconCombo, 'ready', '解析コンボ準備完了');

  const t2s3 = tutorial.computeTutorialCoach(state, stepOpts());
  assert.equal(t2s3.step, 3);
  assert.equal(t2s3.actionType, 'card');
  assert.equal(state.cards[t2s3.highlightCardUid].defId, 'strike_protocol');
  assert.ok(t2s3.spotlights.includes('combo'));
  assert.ok(t2s3.spotlights.includes('protocol'));
  const energyBeforeStrike = state.player.energy;
  state = battle.playCard(state, t2s3.highlightCardUid, state.enemies[0].uid).state;
  assert.equal(state.player.protocol, 'attack', '強襲プロトコルで攻撃モードへ切替');
  assert.equal(state.player.energy, energyBeforeStrike, '1EN消費＋解析コンボEN+1で帯域維持');

  const t2s4 = tutorial.computeTutorialCoach(state, stepOpts());
  assert.equal(t2s4.step, 4);
  assert.equal(t2s4.actionType, 'endTurn');
  assert.equal(t2s4.highlightEndTurn, true);
  state = battle.endTurn(state);
  assert.equal(state.turn, 3);
  assert.ok(state.enemies[0].block > 0, '2T終了時に敵がFWを張る');

  // ==================== TURN 3 (全6ステップ): FW貫通＆弱点×1.5・手動防御モード切替・常備ツール ====================
  const t3HandDefs = state.hand.map((uid) => state.cards[uid].defId);
  assert.equal(t3HandDefs.filter((id) => id === 'sql_injection').length, 2, '3T手札にSQLインジェクションを2枚引く');
  assert.ok(t3HandDefs.includes('firewall'), '3T手札にファイアウォールを引く');

  const t3s1 = tutorial.computeTutorialCoach(state, stepOpts());
  assert.equal(t3s1.mode, 'guided');
  assert.equal(t3s1.phaseLabel, 'TURN 3/3');
  assert.equal(t3s1.step, 1);
  assert.equal(t3s1.totalSteps, 6);
  assert.equal(t3s1.actionType, 'card');
  assert.equal(state.cards[t3s1.highlightCardUid].defId, 'sql_injection');
  assert.ok(t3s1.spotlights.includes('weakness'));
  const hpBeforePierce1 = state.enemies[0].hp;
  const enemyFwBeforePierce1 = state.enemies[0].block;
  state = battle.playCard(state, t3s1.highlightCardUid, state.enemies[0].uid).state;
  assert.equal(state.enemies[0].block, enemyFwBeforePierce1, 'FW貫通は敵のFWを無視して直接HPを削る');
  assert.equal(state.enemies[0].hp, hpBeforePierce1 - 12, '攻撃モード(5+3)×弱点1.5倍=12ダメージ');

  const t3s2 = tutorial.computeTutorialCoach(state, stepOpts());
  assert.equal(t3s2.step, 2);
  assert.equal(t3s2.actionType, 'protocol');
  assert.equal(t3s2.highlightProtocolMode, 'defense');
  assert.ok(t3s2.spotlights.includes('protocol'));
  assert.ok(t3s2.detail.length <= 90);
  const switchRes = battle.switchProtocol(state, t3s2.highlightProtocolMode);
  assert.equal(switchRes.accepted, true, '無料切替で防御モードへ変更できる');
  state = switchRes.state;
  assert.equal(state.player.protocol, 'defense');

  const t3s3 = tutorial.computeTutorialCoach(state, stepOpts());
  assert.equal(t3s3.step, 3);
  assert.equal(t3s3.actionType, 'card');
  assert.equal(state.cards[t3s3.highlightCardUid].defId, 'firewall');
  const fwBeforeGuard = state.player.block;
  state = battle.playCard(state, t3s3.highlightCardUid).state;
  assert.equal(state.player.block, fwBeforeGuard + 8, '防御モード(+3)込みでFW+8');

  const t3s4 = tutorial.computeTutorialCoach(state, stepOpts());
  assert.equal(t3s4.step, 4);
  assert.equal(t3s4.actionType, 'tool');
  assert.equal(state.tools[t3s4.highlightToolIndex], 'overclock');
  const energyBeforeTool = state.player.energy;
  state = battle.activateBattleTool(state, t3s4.highlightToolIndex).state;
  assert.ok(state.player.energy > energyBeforeTool, '常備ツールで帯域が増えた');

  const t3s5 = tutorial.computeTutorialCoach(state, stepOpts());
  assert.equal(t3s5.step, 5);
  assert.equal(t3s5.actionType, 'card');
  assert.equal(state.cards[t3s5.highlightCardUid].defId, 'sql_injection');
  const hpBeforePierce2 = state.enemies[0].hp;
  state = battle.playCard(state, t3s5.highlightCardUid, state.enemies[0].uid).state;
  assert.equal(state.enemies[0].hp, hpBeforePierce2 - 7, '防御モード中の貫通5×弱点1.5倍=7ダメージ');
  assert.ok(state.enemies[0].hp > 0, '3T完了時点では敵が残り、4T目の自由操作へ繋がる');

  const t3s6 = tutorial.computeTutorialCoach(state, stepOpts());
  assert.equal(t3s6.step, 6);
  assert.equal(t3s6.actionType, 'endTurn');
  assert.equal(t3s6.highlightEndTurn, true);
  state = battle.endTurn(state);
  assert.equal(state.turn, 4);
  assert.equal(state.status, 'playing');
  assert.equal(state.player.hp, state.player.maxHp, '防御モード強化FW11で3T目の強攻撃10を完封');

  // 4ターン目以降は暗転なしの free モードガイドへ切替
  const turn4Guide = tutorial.computeTutorialCoach(state, stepOpts());
  assert.equal(turn4Guide.mode, 'free');
  assert.equal(turn4Guide.highlightCardUid, undefined);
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
