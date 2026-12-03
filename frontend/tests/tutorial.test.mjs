// 初回強制チュートリアル＆インタラクティブ戦闘ガイド(game/deckbattle/tutorial.ts)のテスト。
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
  // 中断セーブがあるときは再開を優先
  assert.equal(
    tutorial.shouldForceFirstTimeTutorial({ storage, profile: emptyProfile, hasCheckpoint: true }),
    false,
  );
  // 既に通常ランを遊んだユーザーは強制誘導しない
  assert.equal(
    tutorial.shouldForceFirstTimeTutorial({ storage, profile: veteranProfile, hasCheckpoint: false }),
    false,
  );

  // 完了後はチュートリアル完了＆遊び方確認済みになり、二度と強制されない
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

test('チュートリアル1戦目1Tは全6ステップ(マナ/コンボ/ウイルス/常備ツール/レリック&FW/FW貫通/ターン終了)を順に案内する', () => {
  const trial = run.createTutorialTrialRun();
  let state = run.createBattleForCurrentNode(trial, tutorial.TUTORIAL_BATTLE_SEED);
  const opts = { isTutorialRun: true, isBoss: false, floor: 1, touchMode: false };

  // STEP 1: マナ(帯域) & 解析コンボ始動 (port_scan)
  const s1 = tutorial.computeTutorialCoach(state, opts);
  assert.equal(s1.mode, 'guided');
  assert.equal(s1.step, 1);
  assert.equal(s1.totalSteps, 6);
  assert.equal(state.cards[s1.highlightCardUid].defId, 'port_scan');
  assert.ok(s1.spotlights.includes('energy'));
  state = battle.playCard(state, s1.highlightCardUid).state;

  // STEP 2: 解析コンボ発動 + ウイルス + 弱点×1.5 (thermal_spike)
  const s2 = tutorial.computeTutorialCoach(state, opts);
  assert.equal(s2.mode, 'guided');
  assert.equal(s2.step, 2);
  assert.equal(state.cards[s2.highlightCardUid].defId, 'thermal_spike');
  assert.ok(s2.spotlights.includes('combo'));
  assert.ok(s2.spotlights.includes('weakness'));
  state = battle.playCard(state, s2.highlightCardUid, state.enemies[0].uid).state;
  assert.ok(state.enemies[0].burn && state.enemies[0].burn.amount > 0, 'ウイルスが付与された');

  // STEP 3: 常備ツール (帯域ブースト / overclock) を0ENで発動
  const s3 = tutorial.computeTutorialCoach(state, opts);
  assert.equal(s3.mode, 'guided');
  assert.equal(s3.step, 3);
  assert.equal(state.tools[s3.highlightToolIndex], 'overclock');
  assert.ok(s3.spotlights.includes('tool'));
  const energyBeforeTool = state.player.energy;
  state = battle.activateBattleTool(state, s3.highlightToolIndex).state;
  assert.ok(state.player.energy > energyBeforeTool, '常備ツールで帯域が増えた');

  // STEP 4: レリック + 敵攻撃予告 + FW防御 (firewall)
  const s4 = tutorial.computeTutorialCoach(state, opts);
  assert.equal(s4.mode, 'guided');
  assert.equal(s4.step, 4);
  assert.equal(state.cards[s4.highlightCardUid].defId, 'firewall');
  assert.equal(s4.highlightIntentEnemyUid, state.enemies[0].uid);
  assert.ok(s4.spotlights.includes('relic'));
  assert.ok(s4.spotlights.includes('intent'));
  state = battle.playCard(state, s4.highlightCardUid).state;

  // STEP 5: ダメージ & FW貫通 (sql_injection)
  const s5 = tutorial.computeTutorialCoach(state, opts);
  assert.equal(s5.mode, 'guided');
  assert.equal(s5.step, 5);
  assert.equal(state.cards[s5.highlightCardUid].defId, 'sql_injection');
  state = battle.playCard(state, s5.highlightCardUid, state.enemies[0].uid).state;

  // STEP 6: ターン終了 + 山札/捨て札 + ウイルス発動
  const s6 = tutorial.computeTutorialCoach(state, opts);
  assert.equal(s6.mode, 'guided');
  assert.equal(s6.step, 6);
  assert.equal(s6.highlightEndTurn, true);
  assert.ok(s6.spotlights.includes('piles'));
  const enemyHpBeforeEnd = state.enemies[0].hp;
  state = battle.endTurn(state);
  assert.equal(state.player.hp, state.player.maxHp, 'レリック+FWで1T目の敵攻撃を完封');
  assert.ok(state.enemies[0].hp < enemyHpBeforeEnd, 'ターン終了時にウイルスダメージが入った');

  // 2ターン目以降は暗転なしの free モードガイドへ切替
  const turn2Guide = tutorial.computeTutorialCoach(state, opts);
  assert.equal(turn2Guide.mode, 'free');
  assert.equal(turn2Guide.highlightCardUid, undefined);

  // ボス戦(2戦目)も暗転なしの free モードガイドを返す
  const bossGuide = tutorial.computeTutorialCoach(state, { ...opts, isBoss: true, floor: 2 });
  assert.equal(bossGuide.mode, 'free');
  assert.ok(bossGuide.detail.includes('ARGUS'));
});
