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
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  });
  const localRequire = (id) => {
    if (id.startsWith('.')) {
      const target = new URL(id + '.ts', url);
      if (!existsSync(target)) target.pathname += 'x';
      return load(target);
    }
    return require(id);
  };
  runInNewContext('(function(require,module,exports){' + outputText + '\n})', { console })(localRequire, module, module.exports);
  return module.exports;
}

const battle = load(new URL('../src/game/deckbattle/battle.ts', import.meta.url));
const run = load(new URL('../src/game/deckbattle/run.ts', import.meta.url));
const { ENEMY_DEFINITIONS } = load(new URL('../src/game/deckbattle/enemies.ts', import.meta.url));
const rogue = load(new URL('../src/game/deckbattle/roguelike.ts', import.meta.url));
const relics = load(new URL('../src/game/deckbattle/relics.ts', import.meta.url));

// 敵の数値は調整で変わるので、テストでは定義から読む
const hp = (id) => ENEMY_DEFINITIONS[id].maxHp;
const move = (id, index) => ENEMY_DEFINITIONS[id].pattern[index];

/** 手札を指定した戦闘を作る(山札は残りのカード) */
function setup(cards, enemyIds, hand) {
  const deck = cards.map((c, i) => ({ uid: `c${i + 1}`, level: 1, xp: 0, ...c }));
  const state = battle.createBattle({ deck, playerHp: 65, playerMaxHp: 65, enemyIds, seed: 1 });
  const s = JSON.parse(JSON.stringify(state));
  s.hand = hand ?? deck.slice(0, 4).map((c) => c.uid);
  s.drawPile = deck.map((c) => c.uid).filter((u) => !s.hand.includes(u));
  return s;
}

function play(state, uid, target) {
  const r = battle.playCard(state, uid, target);
  assert.equal(r.accepted, true, r.reason);
  return r.state;
}

/** ランを、マップの中で条件に合う一番下のマスに置く(起動ノードの強化は選び終わった扱い) */
function atNode(r, match) {
  const node = Object.values(r.map.nodes)
    .filter(match)
    .sort((a, b) => a.floor - b.floor || a.col - b.col)[0];
  assert.ok(node, 'マップに条件に合うマスがない');
  return { ...r, currentNodeId: node.id, startBonusChoices: [], currentBattleElite: node.kind === 'elite' };
}
const isScannerBattle = (n) => n.kind === 'battle' && n.enemyIds[0] === 'scanner_bot' && n.enemyIds.length === 1;
const isKind = (kind) => (n) => n.kind === kind;

function variant(defId, branchId, injection) {
  return { defId, level: 3, branchId, ...(injection ? { injection } : {}) };
}

test('Phase4.1: 全9段階の状態異常比例攻撃は既存3種類で上限を計算する', () => {
  for (const id of ['sanction_packet', 'absolute_isolation_protocol']) {
    const def = blueCards.find((card) => card.id === id);
    const stages = [{ defId: id }, { defId: id, level: 2 }, ...def.branches.map((branch) => variant(id, branch.id))];
    for (const card of stages) {
      const s = blueScenario([card]);
      const enemy = s.enemies[0];
      enemy.vulnerable = enemy.jammed = 1;
      enemy.burn = { amount: 1, turns: 1 };
      enemy.trace = 20;
      const effect = blueEffect(s.cards.c1, 'statusBurst');
      const after = play(s, 'c1');
      const actual = Math.floor((effect.base + Math.min(effect.cap, effect.perType * 3)) * 1.5);
      assert.equal(after.metrics.damage, actual, battle.getCardStats(s.cards.c1).name);
      assert.ok(effect.perType * 3 < effect.cap);
    }
  }
});

test('Phase4.1: 5枚以下の固定構成で同一ターンの循環を有界探索する', (t) => {
  const reuse = variant('defense_bandwidth_reuse', 'defense_resource_rebuild', 'retrieve');
  const efficient = variant('defense_bandwidth_reuse', 'efficient_bandwidth_conversion', 'fast');
  const log = variant('defense_log_analysis', 'fast_defense_log', 'recurse');
  const reactor = variant('firewall_cycle_reactor', 'perpetual_firewall_cycle');
  const furnace = variant('firewall_cycle_reactor', 'supercritical_reactor');
  const cannon = 'compressed_firewall_cannon';
  const patch = variant('security_patch', 'security_patch_fast');
  const snapshot = variant('root_hypervisor', 'hv_mirror');
  const version = variant('version_control', 'vc_branch');
  const retained = variant('phalanx_wall', 'phalanx_rotate');
  const cases = [
    ['別個体・回収・再帰', [reactor, reuse, { ...reuse }, log, efficient]],
    ['炉2設置・通常砲', [reactor, furnace, cannon, { defId: cannon, level: 2 }, efficient]],
    ['貫通・全体砲・FW蓄積', [reactor, furnace, variant(cannon, 'hypercompressed_piercer', 'recurse'),
      variant(cannon, 'wide_firewall_blast', 'amplify'), retained]],
    ['鉄壁とFW倍化', [variant('full_defense', 'fd_iron'), variant('fortress_double', 'fort_free'),
      'aegis_core', efficient, retained]],
    ['共通軽減・回収', [patch, reuse, variant('buffer_restore', 'buffer_restore_deep'), log, efficient]],
    ['標準専用・回収と次の攻撃2回', [snapshot, version, patch, cannon, reuse]],
    ['別個体の生成・改造', [{ defId: 'worm_seed', injection: 'recurse' }, log, reuse, efficient]],
  ];
  // 次のターンには進めない。各分岐の上限はテストの探索だけに適用する。
  const limit = 16;
  for (const [name, entries] of cases) {
    const s = blueScenario(entries, 2);
    s.player.energy = battle.ENERGY_PER_TURN;
    s.player.block = s.enemies[0].maxHp;
    const active = new Set();
    const checked = new Set();
    let longest = 0;
    const visit = (state, path) => {
      const key = JSON.stringify([
        state.player, state.modifiers, state.hand, state.drawPile, state.discard, state.exhausted,
        state.cards, state.enemies, state.rngState, state.nextUid, state.nextTurnBlock, state.nextTurnDraw,
        state.playedThisTurn?.filter((uid) => battle.hasReachedCardTurnLimit(state, state.cards[uid])),
      ]);
      assert.ok(!active.has(key), `${name}: 同一状態に復帰 ${path.join(' → ')}`);
      if (checked.has(key)) return;
      assert.ok(path.length < limit, `${name}: 探索深さ${limit}に到達`);
      assert.ok(checked.size + active.size < 12000, `${name}: 状態数上限に到達`);
      active.add(key);
      longest = Math.max(longest, path.length);
      for (const uid of state.hand) {
        const targets = battle.cardNeedsTarget(battle.getCardStats(state.cards[uid]), state)
          ? state.enemies.filter((enemy) => enemy.hp > 0).map((enemy) => enemy.uid) : [undefined];
        for (const target of targets) {
          const result = battle.playCard(state, uid, target);
          if (result.accepted) visit(result.state, [...path, uid]);
        }
      }
      active.delete(key);
      checked.add(key);
    };
    visit(s, []);
    t.diagnostic(`${name}: ${checked.size}状態、最長${longest}手`);
  }
});

test('Phase4.1: 2基の炉、FWの余剰、同一カード使用済みをセーブから引き継ぐ', () => {
  let s = blueScenario([
    variant('firewall_cycle_reactor', 'perpetual_firewall_cycle'),
    variant('firewall_cycle_reactor', 'supercritical_reactor'),
    variant('compressed_firewall_cannon', 'hypercompressed_piercer', 'recurse'),
    variant('defense_bandwidth_reuse', 'defense_resource_rebuild'),
    variant('phalanx_wall', 'phalanx_rotate'),
  ]);
  s = play(play(s, 'c1'), 'c2');
  s.player.block = s.enemies[0].maxHp;
  s = play(s, 'c3');
  const checkpoint = load(new URL('../src/game/deckbattle/runCheckpoint.ts', import.meta.url));
  let saved;
  const storage = { setItem: (_key, value) => { saved = value; }, getItem: () => saved };
  const fresh = run.createRun({ loadoutId: 'blue_team' });
  checkpoint.saveRunCheckpoint({ run: { ...fresh, deck: Object.values(s.cards) }, battle: s, view: { phase: 'battle' } }, storage);
  const restored = checkpoint.readRunCheckpoint(storage).battle;
  assert.equal(JSON.stringify(restored.player.blueTriggers), JSON.stringify(s.player.blueTriggers));
  assert.ok(restored.player.blueTriggers.every((trigger) => trigger.fired === 2));
  const recovered = { ...restored, hand: [...restored.hand, 'c3'] };
  assert.equal(battle.playCard(recovered, 'c3').accepted, false);
  const next = battle.endTurn(recovered);
  assert.ok(next.player.blueTriggers.every((trigger) => trigger.progress === 0 && trigger.fired === 0));
});

test('Phase4.1: 実在する通常敵編成で復旧防壁の全4段階の長期回復を測る', (t) => {
  const versions = [
    { defId: 'recovery_wall', level: 1 }, { defId: 'recovery_wall', level: 2 },
    variant('recovery_wall', 'recovery_wall_triage'), variant('recovery_wall', 'recovery_wall_brace'),
  ];
  const team = rogue.LOADOUT_DEFINITIONS.blue_team;
  for (const enemyIds of [['scanner_bot'], ['ids_sensor', 'ids_sensor'], ['firewall_ai']]) {
    for (const recovery of versions) {
      const entries = [variant('full_defense', 'fd_iron'), recovery, variant('isolation_field', 'isolation_field_wired'),
        variant('buffer_restore', 'buffer_restore_deep'), variant('security_patch', 'security_patch_fast'),
        { defId: 'shield_lance', level: 2 }];
      const deck = entries.map((card, index) => ({ uid: `c${index + 1}`, xp: 0, ...card }));
      let s = battle.createBattle({ deck, enemyIds, seed: 601, playerHp: Math.ceil(team.maxHp / 2),
        playerMaxHp: team.maxHp, relics: team.relics });
      const rounds = [];
      for (let round = 1; round <= 12 && s.status === 'playing'; round++) {
        const hpAtStart = s.player.hp;
        const healedBefore = s.metrics.healed;
        const damageBefore = s.metrics.received;
        for (const uid of ['c1', 'c5', 'c2', 'c3', 'c4']) {
          const result = battle.playCard(s, uid, uid === 'c3' ? s.enemies[0].uid : undefined);
          if (result.accepted) s = result.state;
        }
        const healed = s.metrics.healed - healedBefore;
        const atFullBeforeEnemy = s.player.hp === s.player.maxHp;
        s = battle.endTurn(s);
        rounds.push({ healed, damage: s.metrics.received - damageBefore, hp: s.player.hp, net: s.player.hp - hpAtStart });
        if (atFullBeforeEnemy && s.player.hp === s.player.maxHp) break;
      }
      t.diagnostic(`${enemyIds.join('+')} / ${recovery.branchId ?? recovery.level}: ${JSON.stringify(rounds)}`);
      assert.equal(s.status, 'playing');
      if (enemyIds[0] === 'scanner_bot') assert.equal(s.player.hp, s.player.maxHp);
      if (s.player.hp !== s.player.maxHp) continue;
      for (let round = 0; round < 24 && s.status === 'playing'; round++) {
        for (const uid of ['c5', 'c2', 'c6', 'c3', 'c4', 'c6']) {
          const result = battle.playCard(s, uid, ['c3', 'c6'].includes(uid) ? s.enemies.find((enemy) => enemy.hp > 0)?.uid : undefined);
          if (result.accepted) s = result.state;
        }
        s = battle.endTurn(s);
      }
      assert.equal(s.status, 'won', enemyIds.join('+'));
    }
  }
});

const blueCards = load(new URL('../src/game/deckbattle/blueExpansion.ts', import.meta.url)).BLUE_EXPANSION_LIST;
const blueEffect = (card, type) => battle.getCardStats(card).effects.find((effect) => effect.type === type);

function blueScenario(entries, numEnemies = 1, handSize = entries.length) {
  const cards = entries.map((entry) => typeof entry === 'string' ? { defId: entry } : entry);
  const state = setup(cards, Array(numEnemies).fill('scanner_bot'), cards.slice(0, handSize).map((_, i) => `c${i + 1}`));
  state.player.energy = battle.ENERGY_PER_TURN * 4;
  delete state.player.protocol;
  state.modifiers.reconCombo = 'done';
  for (const enemy of state.enemies) {
    enemy.hp = enemy.maxHp = hp(enemy.defId) * 20;
    enemy.block = 0;
  }
  return state;
}

test('Phase4: ブルー10枚・24分岐・44性能が報酬プールと図鑑に入り、試戦15構成が組める', () => {
  const cards = load(new URL('../src/game/deckbattle/cards.ts', import.meta.url));
  const builds = load(new URL('../src/game/deckbattle/standardBuilds.ts', import.meta.url));
  assert.equal(blueCards.length, 10);
  assert.equal(blueCards.flatMap((card) => card.branches).length, 24);
  const total = Object.values(cards.CARD_DEFINITIONS);
  assert.equal(total.filter((card) => card.affiliation === 'blue').length, 43);
  assert.equal(total.length, 218);
  assert.equal(new Set(blueCards.flatMap((card) => card.branches.map((branch) => branch.id))).size, 24);
  for (const card of blueCards) {
    assert.ok(cards.REWARD_CARD_IDS.includes(card.id));
    assert.equal(cards.CARD_DEFINITIONS[card.id].affiliation, 'blue');
    for (const branch of card.branches) assert.ok(battle.getCardStats({ defId: card.id, level: 3, branchId: branch.id }).effects.length);
  }
  const ids = builds.buildIdsForTeam('blue_team');
  assert.equal(ids.length, 5);
  for (const id of ids) {
    for (const [stage, size] of [['early', 12], ['mid', 15], ['complete', 20]]) {
      const deck = builds.createStandardBuildDeck(id, stage);
      assert.equal(deck.length, size);
      assert.ok(deck.every((card) => cards.CARD_DEFINITIONS[card.defId].affiliation === 'blue'));
      assert.ok(builds.STANDARD_BUILDS[id].core.every((core) => deck.some((card) => card.defId === core)));
    }
  }
});

test('Phase4: 必要FW未満は状態不変。支払い後に利益を得て回収した同一個体は再使用不可', () => {
  const s = blueScenario(['defense_bandwidth_reuse']);
  const spend = blueEffect(s.cards.c1, 'spendFw').amount;
  s.player.block = spend - 1;
  const rejected = battle.playCard(s, 'c1');
  assert.equal(rejected.accepted, false);
  assert.equal(rejected.state, s);
  s.player.block = spend;
  const after = play(s, 'c1');
  assert.equal(after.player.block, 0);
  assert.equal(after.player.energy, s.player.energy + blueEffect(s.cards.c1, 'energy').amount);
  const recovered = { ...after, hand: ['c1'], player: { ...after.player, block: spend } };
  assert.equal(battle.playCard(recovered, 'c1').accepted, false);
});

test('Phase4: 防衛ログ解析はFW補助を数えず、有効な防御カードの使用履歴を数える', () => {
  for (const count of [0, 1, 2]) {
    const s = blueScenario(['defense_log_analysis', 'firewall', 'firewall', 'firewall_cycle_reactor', ...Array(6).fill('ssh_brute')], 1, 1);
    s.playedThisTurn = ['c4', ...['c2', 'c3'].slice(0, count)];
    const after = play(s, 'c1');
    const extra = blueEffect(s.cards.c1, 'afterDefenses');
    assert.equal(after.hand.length, blueEffect(s.cards.c1, 'draw').amount + (count >= extra.count ? extra.draw : 0));
  }
});

test('Phase4: 炉は別個体の砲2発に反応し、全体砲は1回だけ支払う', () => {
  const reactorId = 'firewall_cycle_reactor';
  const cannon = 'compressed_firewall_cannon';
  let s = blueScenario([reactorId, cannon, cannon, { defId: cannon, level: 3, branchId: 'wide_firewall_blast' }], 3);
  s = play(s, 'c1');
  const reactor = blueEffect(s.cards.c1, 'blueInstall');
  const shot = blueEffect(s.cards.c2, 'fwBurst');
  s.player.block = shot.max * 2;
  s.player.energy = battle.getPlayCost(s, 'c2') * 2;
  const startEnergy = s.player.energy;
  const enemy = s.enemies[0];
  s = play(play(s, 'c2', enemy.uid), 'c3', enemy.uid);
  assert.equal(s.metrics.damage, (shot.base + shot.max * shot.multiplier) * 2);
  assert.equal(s.player.blueTriggers[0].fired, Math.min(2, Math.floor(shot.max * 2 / reactor.threshold)));
  assert.equal(s.player.block, 0);
  assert.equal(s.player.energy, reactor.reward.energy * 2);
  assert.equal(startEnergy, s.player.energy);
  const wide = blueEffect(s.cards.c4, 'fwBurst');
  s.player.block = wide.max;
  s = play(s, 'c4');
  assert.equal(s.player.block, 0);
  assert.equal(s.player.blueTriggers[0].progress, wide.max);
  assert.equal(s.metrics.damage, (shot.base + shot.max * shot.multiplier) * 2 + s.enemies.length * (wide.base + wide.max * wide.multiplier));
});

test('Phase4: 再生したFWは圧縮砲の威力に入らず、既存の全消費は上限を超えたFWも計上', () => {
  let s = blueScenario([
    { defId: 'firewall_cycle_reactor', level: 3, branchId: 'perpetual_firewall_cycle' },
    { defId: 'compressed_firewall_cannon', level: 3, branchId: 'hypercompressed_piercer' },
    { defId: 'shield_slam', level: 3, branchId: 'slam_overdrive' },
  ]);
  s = play(s, 'c1');
  const shot = blueEffect(s.cards.c2, 'fwBurst');
  const reactor = blueEffect(s.cards.c1, 'blueInstall');
  s.player.block = shot.max + reactor.reward.fw;
  const fwBefore = s.player.block;
  s = play(s, 'c2');
  assert.equal(s.metrics.damage, shot.base + shot.max * shot.multiplier);
  assert.equal(s.player.block, fwBefore - shot.max + reactor.reward.fw);
  assert.equal(s.player.blueTriggers[0].progress, shot.max - reactor.threshold);
  const legacy = blueEffect(s.cards.c3, 'shieldBash');
  s.player.block = legacy.cap * 2;
  const before = s.player.blueTriggers[0].progress + s.player.block + blueEffect(s.cards.c3, 'block').amount;
  s = play(s, 'c3');
  assert.equal(s.player.blueTriggers[0].fired, 2);
  assert.equal(s.player.blueTriggers[0].progress, before - reactor.threshold);
  assert.equal(s.player.block, reactor.reward.fw);
});

test('Phase4: 被攻撃時に強い迎撃待機と自律迎撃の報酬を予約する', () => {
  let s = blueScenario([
    { defId: 'autonomous_interception', level: 3, branchId: 'intercept_energy_reactor' },
    { defId: 'intercept_stance', level: 3, branchId: 'intercept_resource_recovery' },
    'intercept_stance', ...Array(6).fill('ssh_brute'),
  ], 1, 3);
  s = play(play(play(s, 'c1'), 'c2'), 'c3');
  const standby = blueEffect(s.cards.c2, 'counterStance').reward;
  const system = blueEffect(s.cards.c1, 'blueInstall').reward;
  s.player.block = s.enemies[0].maxHp;
  const control = JSON.parse(JSON.stringify(s));
  delete control.player.blueTriggers;
  delete control.player.counterStance;
  const plain = battle.endTurn(control);
  const after = battle.endTurn(s);
  assert.equal(after.player.energy - plain.player.energy, standby.energy + system.energy);
  assert.equal(after.player.block - plain.player.block, system.fw);
  assert.equal(after.player.counterStance, undefined);
  assert.equal(after.player.blueNextTurn, undefined);
  assert.equal(after.lastEnemyActions.filter((action) => action.kind === 'retaliate').length, 1);
});

test('Phase4: SOCは設置前・BAN後の再特定を数えず、同型別個体とラウンド上限を区別する', () => {
  const { TRACE_IDENTIFIED_AT } = load(new URL('../src/game/deckbattle/hunting.ts', import.meta.url));
  let s = blueScenario([
    { defId: 'integrated_soc', level: 3, branchId: 'wide_threat_center' },
    { defId: 'camouflage_mirror_node', level: 3, branchId: 'backtrace_mirror_node' }, 'account_ban',
    { defId: 'camouflage_mirror_node', level: 3, branchId: 'backtrace_mirror_node' },
  ], 4);
  s.enemies[0].trace = TRACE_IDENTIFIED_AT;
  const mark = blueEffect(s.cards.c1, 'trace').amount;
  for (const enemy of s.enemies.slice(1)) enemy.trace = TRACE_IDENTIFIED_AT - mark;
  s = play(s, 'c1');
  assert.equal(s.player.blueTriggers[0].fired, 2);
  assert.equal(new Set(s.player.identifiedEnemyUids).size, s.enemies.length);
  const reidentified = s.enemies.at(-1).uid;
  s = play(s, 'c3', reidentified);
  s.player.blueTriggers[0].fired = 0;
  s.enemies.at(-1).trace = TRACE_IDENTIFIED_AT - blueEffect(s.cards.c2, 'trace').amount;
  const restored = JSON.parse(JSON.stringify(s));
  const after = play(restored, 'c2');
  assert.equal(after.player.blueTriggers[0].fired, 0);
  assert.equal(new Set(after.player.identifiedEnemyUids).size, after.enemies.length);
});

test('Phase4: 隔離プロトコルは付与後の状態を各敵で数え、特定と脆弱は重複しない', () => {
  const { TRACE_IDENTIFIED_AT } = load(new URL('../src/game/deckbattle/hunting.ts', import.meta.url));
  const s = blueScenario(['absolute_isolation_protocol'], 2);
  s.enemies[0].trace = TRACE_IDENTIFIED_AT;
  s.enemies[0].burn = { amount: 1, turns: 1 };
  const effect = blueEffect(s.cards.c1, 'statusBurst');
  s.modifiers.nextAttackBonus = 2;
  const after = play(s, 'c1');
  assert.equal(s.enemies[0].hp - after.enemies[0].hp, Math.floor((effect.base + effect.perType * 3 + s.modifiers.nextAttackBonus) * 1.5));
  assert.equal(s.enemies[1].hp - after.enemies[1].hp, Math.floor((effect.base + effect.perType * 2) * 1.5));
});

test('Phase4: デコイへの攻撃で特定した報酬は、通常リセット後のプレイヤーターンへ引き継ぐ', () => {
  const hunting = load(new URL('../src/game/deckbattle/hunting.ts', import.meta.url));
  let s = blueScenario(['integrated_soc', ...Array(8).fill('firewall')], 1, 1);
  s = play(s, 'c1');
  s.enemies[0].trace = hunting.TRACE_IDENTIFIED_AT - hunting.TRACE_PER_DECOY_HIT;
  const control = JSON.parse(JSON.stringify(s));
  delete control.player.blueTriggers;
  const after = battle.endTurn(s);
  const plain = battle.endTurn(control);
  const reward = blueEffect(s.cards.c1, 'blueInstall').reward;
  assert.equal(after.player.energy - plain.player.energy, reward.energy);
  assert.equal(after.player.block - plain.player.block, reward.fw);
  assert.equal(after.hand.length - plain.hand.length, reward.draw);
  assert.equal(after.player.blueNextTurn, undefined);
  assert.equal(after.player.blueTriggers[0].fired, 0);
});

test('Phase4 回帰: カーネル権限奪取・クリティカル注入・RCE特化型の固定火力', () => {
  const privilege = load(new URL('../src/game/deckbattle/privilege.ts', import.meta.url));
  const s = blueScenario([
    { defId: 'kernel_takeover' }, { defId: 'crit_injection' },
    { defId: 'zero_day', level: 3, branchId: 'zd_rce' },
  ]);
  s.player.intrusion = privilege.PRIVILEGE_ROOT_AT;
  const ready = play(play(s, 'c1'), 'c2');
  const after = play(ready, 'c3');
  const base = blueEffect(s.cards.c3, 'damage').amount;
  assert.equal(after.metrics.damage - ready.metrics.damage, base * 2 * 2 + privilege.PRIVILEGE_ATTACK_BONUS.root);
});

test('Phase4: 5枚デッキで炉と0EN回収を回しても同じ個体は再使用できず、復旧防壁の回復量は変わらない', () => {
  const s = blueScenario([
    { defId: 'firewall_cycle_reactor', level: 3, branchId: 'perpetual_firewall_cycle' },
    { defId: 'defense_bandwidth_reuse', level: 3, branchId: 'defense_resource_rebuild' },
    { defId: 'defense_bandwidth_reuse', level: 3, branchId: 'efficient_bandwidth_conversion' },
    { defId: 'recovery_wall', level: 3, branchId: 'recovery_wall_triage' },
    { defId: 'defense_log_analysis', level: 3, branchId: 'fast_defense_log' },
  ]);
  const healing = blueEffect(s.cards.c4, 'heal').amount;
  s.player.hp = s.player.maxHp - healing - 1;
  const after = ['c1', 'c4', 'c2', 'c3', 'c5'].reduce((state, uid) => play(state, uid), s);
  assert.equal(after.player.hp, s.player.hp + healing);
  assert.equal(after.player.blueTriggers[0].fired, 1);
  const recycled = after.hand.filter((uid) => ['c2', 'c3', 'c5'].includes(uid));
  assert.ok(recycled.length > 0);
  assert.ok(recycled.every((uid) => !battle.playCard(after, uid).accepted));
});

test('戦闘開始:手札・帯域・山札は定数どおり、敵は定義どおりのHP', () => {
  const r = atNode(run.createRun(), isScannerBattle);
  assert.equal(r.deck.length, rogue.LOADOUT_DEFINITIONS.balanced.deckIds.length);
  const s = run.createBattleForCurrentNode(r, 42);
  assert.equal(s.hand.length, battle.DRAW_PER_TURN);
  assert.equal(s.drawPile.length, r.deck.length - battle.DRAW_PER_TURN);
  assert.equal(s.player.energy, battle.ENERGY_PER_TURN);
  assert.equal(s.player.hp, 65);
  assert.equal(s.enemies[0].hp, Math.round(hp('scanner_bot') * rogue.ACT_ENEMY_SCALE[1].hp), 'ランの戦闘は ACT の倍率をかけたHP');
  assert.equal(s.turn, 1);
});

test('同じ種から作った戦闘は、同じ手札になる', () => {
  const r = atNode(run.createRun(), isScannerBattle);
  const a = run.createBattleForCurrentNode(r, 7);
  const b = run.createBattleForCurrentNode(r, 7);
  assert.equal(a.hand.join(','), b.hand.join(','));
});

test('攻撃カードで敵のHPが減り、帯域と使用回数が記録される', () => {
  let s = setup([{ defId: 'ssh_brute' }, { defId: 'firewall' }], ['scanner_bot'], ['c1', 'c2']);
  s = play(s, 'c1');
  assert.equal(s.enemies[0].hp, hp('scanner_bot') - 6);
  assert.equal(s.player.energy, battle.ENERGY_PER_TURN - 1);
  assert.equal(s.usesThisBattle.c1, 1);
  assert.equal(s.discard.includes('c1'), true);
});

test('帯域が足りないカード・使えないカード・手札にないカードは却下される', () => {
  const s = setup([{ defId: 'ssh_brute' }, { defId: 'noise' }, { defId: 'firewall' }], ['scanner_bot'], ['c1', 'c2']);
  s.player.energy = 0;
  assert.equal(battle.playCard(s, 'c1').accepted, false);
  assert.equal(battle.playCard(s, 'c2').accepted, false);
  assert.equal(battle.playCard(s, 'c3').accepted, false);
});

test('敵が2体いるときは対象を選ぶ必要があり、2体目は1ターンずらして動く', () => {
  const s = setup([{ defId: 'ssh_brute' }], ['ids_sensor', 'ids_sensor'], ['c1']);
  assert.equal(battle.playCard(s, 'c1').accepted, false);
  const after = play(s, 'c1', 'e2');
  assert.equal(after.enemies[1].hp, hp('ids_sensor') - 6);
  assert.equal(battle.getEnemyIntent(s.enemies[0]).type, 'attack');
  assert.equal(battle.getEnemyIntent(s.enemies[1]).type, 'detect');
  assert.notEqual(s.enemies[0].name, s.enemies[1].name);
});

test('7章の例:脆弱性特定+並列実行+総当たり連打(+Nは1回目の発動の1ヒット目にだけ乗る)', () => {
  let s = setup(
    [
      { defId: 'port_scan', level: 3, branchId: 'scan_vuln' },
      { defId: 'script_auto', level: 3, branchId: 'auto_parallel' },
      { defId: 'ssh_brute', level: 3, branchId: 'ssh_rapid' },
      { defId: 'ssh_brute' },
    ],
    ['argus'],
  );
  s = play(s, 'c1');
  s = play(s, 'c2');
  const stats = (defId, level, branchId) => battle.getCardStats({ uid: 'x', defId, level, branchId, xp: 0 });
  const bonus = stats('port_scan', 3, 'scan_vuln').effects.find((e) => e.type === 'nextAttackBonus').amount;
  const rapid = stats('ssh_brute', 3, 'ssh_rapid').effects.find((e) => e.type === 'damage');
  const expected = [];
  let total = 0;
  for (let time = 0; time < 2; time++) {
    for (let i = 0; i < rapid.hits; i++) expected.push(total += rapid.amount + (time === 0 && i === 0 ? bonus : 0));
  }
  const combo = battle.playCard(s, 'c3');
  assert.equal(combo.accepted, true);
  assert.deepEqual(Array.from(combo.attackFrames, (frame) => frame.enemies[0].hp), expected.map((damage) => hp('argus') - damage));
  s = combo.state;
  assert.equal(s.enemies[0].hp, hp('argus') - total);
  assert.equal(s.usesThisBattle.c3, 1, '2回発動しても使用回数は1回');
  // 修正は使い切っている
  assert.equal(s.modifiers.nextAttackBonus, 0);
  assert.equal(s.modifiers.repeatNextAttack, false);
  s = play(s, 'c4');
  assert.equal(s.enemies[0].hp, hp('argus') - total - stats('ssh_brute', 1).effects.find((e) => e.type === 'damage').amount);
});

test('次の攻撃+N は重ねて足され、防御カードでは消えない', () => {
  let s = setup([{ defId: 'script_auto' }, { defId: 'script_auto' }, { defId: 'firewall' }, { defId: 'ssh_brute' }], ['argus']);
  s = play(s, 'c1');
  s = play(s, 'c2');
  s = play(s, 'c3');
  // 数値はカード定義から(スクリプト自動化はカード調整 Phase 2 で +3→+6 になった)
  const scriptBonus = battle.getCardDefinition('script_auto').levels[1].effects.find((e) => e.type === 'nextAttackBonus').amount;
  const sshDamage = battle.getCardDefinition('ssh_brute').levels[1].effects.find((e) => e.type === 'damage').amount;
  assert.equal(s.modifiers.nextAttackBonus, scriptBonus * 2);
  s.player.energy = 1;
  s = play(s, 'c4');
  assert.equal(s.enemies[0].hp, hp('argus') - (sshDamage + scriptBonus * 2));
});

test('全体攻撃では「次の攻撃+N」は1体目にだけ乗る', () => {
  let s = setup(
    [{ defId: 'script_auto' }, { defId: 'ddos', level: 3, branchId: 'ddos_botnet' }],
    ['ids_sensor', 'ids_sensor'],
    ['c1', 'c2'],
  );
  const bonus = battle.getCardStats({ uid: 'x', defId: 'script_auto', level: 1, xp: 0 }).effects[0].amount;
  const damage = battle.getCardStats({ uid: 'x', defId: 'ddos', level: 3, branchId: 'ddos_botnet', xp: 0 }).effects.find((e) => e.type === 'damage').amount;
  s = play(s, 'c1');
  s = play(s, 'c2');
  assert.equal(s.enemies[0].hp, hp('ids_sensor') - damage - bonus);
  assert.equal(s.enemies[1].hp, hp('ids_sensor') - damage);
});

test('連撃の全体攻撃・HP吸収の全体攻撃でも「次の攻撃+N」は1回だけ乗る', () => {
  const bonus = battle.getCardStats({ uid: 'x', defId: 'script_auto', level: 1, xp: 0 }).effects[0].amount;
  for (const card of [{ defId: 'botnet_swarm' }, { defId: 'crimson_siphon', level: 3, branchId: 'cs_reap' }]) {
    let s = setup([{ defId: 'script_auto' }, card], ['ids_sensor', 'ids_sensor'], ['c1', 'c2']);
    for (const enemy of s.enemies) enemy.block = 0;
    const stats = battle.getCardStats({ uid: 'c2', level: 1, xp: 0, ...card });
    const effect = stats.effects.find((e) => e.type === 'damage' || e.type === 'drainDamage');
    s = play(s, 'c1');
    s = play(s, 'c2', s.enemies[0].uid);
    s.enemies.forEach((enemy, index) => {
      const weak = battle.doesCardHitWeakness(stats, enemy) ? 1.5 : 1;
      let damage = 0;
      for (let i = 0; i < (effect.hits ?? 1); i++) damage += Math.floor((effect.amount + (i === 0 && index === 0 ? bonus : 0)) * weak);
      assert.equal(hp('ids_sensor') - enemy.hp, damage, card.defId + ' / ' + index);
    });
  }
});

test('次のカード−1EN はどのカードにも効き、0未満にならない', () => {
  let s = setup(
    [{ defId: 'script_auto', level: 3, branchId: 'auto_macro' }, { defId: 'port_scan' }, { defId: 'ssh_brute' }],
    ['argus'],
    ['c1', 'c2', 'c3'],
  );
  s = play(s, 'c1');
  assert.equal(battle.getPlayCost(s, 'c2'), 0);
  s = play(s, 'c2');
  assert.equal(s.modifiers.nextCardDiscount, 0, '0ENのカードでも割引は消える');
  assert.equal(s.player.energy, battle.ENERGY_PER_TURN);
});

test('FWは敵の攻撃を防ぎ、次のプレイヤーのターン開始で消える', () => {
  let s = setup(
    [{ defId: 'firewall' }, { defId: 'firewall' }, { defId: 'ssh_brute' }, { defId: 'ssh_brute' }, { defId: 'ssh_brute' }],
    ['scanner_bot'],
  );
  s = play(s, 'c1');
  assert.equal(s.player.block, 5);
  s = battle.endTurn(s);
  // スキャナーbot の最初の行動は攻撃 → FW5 を引いた分だけ通る
  assert.equal(s.player.hp, 65 - (move('scanner_bot', 0).amount - 5));
  assert.equal(s.player.block, 0);
  assert.equal(s.lastEnemyActions[0].kind, 'attack');
  assert.equal(s.lastEnemyActions[0].blocked, 5);
  // デッキは5枚なので、引ける枚数はデッキの枚数まで
  assert.equal(s.hand.length, Math.min(battle.DRAW_PER_TURN, 5));
  assert.equal(s.player.energy, battle.ENERGY_PER_TURN);
  assert.equal(s.turn, 2);
});

test('反撃は攻撃を全部防いでも発動し、1回で消える', () => {
  let s = setup([{ defId: 'firewall', level: 3, branchId: 'fw_trap' }, { defId: 'firewall' }], ['scanner_bot'], ['c1', 'c2']);
  s = play(s, 'c1');
  s = play(s, 'c2');
  assert.ok(s.player.block >= move('scanner_bot', 0).amount, '攻撃を全部防げる FW がある');
  s = battle.endTurn(s);
  assert.equal(s.player.hp, 65);
  assert.equal(s.enemies[0].hp, hp('scanner_bot') - 5);
  assert.equal(s.player.retaliate, 0);
  assert.equal(s.lastEnemyActions.some((a) => a.kind === 'retaliate'), true);
});

test('ウイルスの即時発動は通常の命中と別の演出フレームを返す', () => {
  const state = setup([{ defId: 'burn_detonate' }], ['argus'], ['c1']);
  const enemy = state.enemies[0];
  const result = battle.playCard(state, 'c1', enemy.uid);
  assert.equal(result.accepted, true);
  const [hit, burn] = result.attackFrames;
  assert.equal(hit.damageKind, undefined);
  assert.equal(burn.damageKind, 'burn');
  assert.ok(enemy.hp > hit.enemies[0].hp && hit.enemies[0].hp > burn.enemies[0].hp);
  assert.equal(burn.enemies[0].hp, result.state.enemies[0].hp);
});

test('ウイルスはFWを無視して3ターン続き、重ねると量が増えてターンが3に戻る', () => {
  let s = setup([{ defId: 'thermal_spike' }, { defId: 'thermal_spike' }], ['argus'], ['c1']);
  const effects = battle.getCardStats(s.cards.c1).effects;
  const direct = effects.find((effect) => effect.type === 'damage').amount;
  const virus = effects.find((effect) => effect.type === 'burn').amount;
  s = play(s, 'c1');
  assert.equal(s.enemies[0].hp, hp('argus') - direct);
  assert.equal(s.enemies[0].burn.amount, virus);
  s = battle.endTurn(s); // 自分のターンの終わりにウイルスのダメージ
  assert.equal(s.enemies[0].hp, hp('argus') - direct - virus);
  assert.equal(s.enemies[0].burn.turns, 2);
  s = battle.endTurn(s); // FW を張るが、ウイルスは FW を無視
  assert.equal(s.enemies[0].block, move('argus', 1).amount);
  assert.equal(s.enemies[0].hp, hp('argus') - direct - virus * 2);
  s.hand = ['c2'];
  s.player.energy = 1;
  s = play(s, 'c2');
  assert.equal(s.enemies[0].burn.amount, virus * 2);
  assert.equal(s.enemies[0].burn.turns, 3);
});

test('ウイルスは自分のターン終了後、敵が行動する前にダメージを与え、倒した敵は行動しない', () => {
  const amount = 3;
  let s = setup([{ defId: 'firewall' }], ['scanner_bot'], []);
  s.enemies[0].burn = { amount, turns: battle.BURN_TURNS };
  s = battle.endTurn(s);
  // ウイルスが先、そのあと敵の攻撃
  assert.equal(s.lastEnemyActions.map((a) => a.kind).slice(0, 2).join(','), 'burn,attack');
  assert.equal(s.lastEnemyActions[0].after.playerHp, 65);
  assert.equal(s.enemies[0].hp, hp('scanner_bot') - amount);

  let k = setup([{ defId: 'firewall' }], ['scanner_bot'], []);
  k.enemies[0].hp = amount;
  k.enemies[0].burn = { amount, turns: battle.BURN_TURNS };
  k = battle.endTurn(k);
  assert.equal(k.status, 'won');
  assert.equal(k.player.hp, 65);
  assert.equal(k.lastEnemyActions.some((a) => a.kind === 'attack'), false);
});

test('検知されると次のターンの帯域が1減る', () => {
  const s = setup([{ defId: 'ssh_brute' }], ['ids_sensor'], []);
  s.enemies[0].moveIndex = 1;
  const after = battle.endTurn(s);
  assert.equal(after.player.energy, battle.ENERGY_PER_TURN - 1);
  assert.equal(after.player.energyPenalty, 0);
  const next = battle.endTurn(after);
  assert.equal(next.player.energy, battle.ENERGY_PER_TURN);
});

test('ノイズは捨て札に入り、使えず、戦闘後のデッキには残らない', () => {
  const s = setup([{ defId: 'ssh_brute' }], ['argus'], []);
  s.enemies[0].moveIndex = 2;
  const after = battle.endTurn(s);
  const noise = Object.values(after.cards).filter((c) => c.defId === 'noise');
  assert.equal(noise.length, 2);
  assert.equal(battle.deckAfterBattle(after).length, 1);
  assert.equal(battle.playCard({ ...after, hand: [noise[0].uid] }, noise[0].uid).accepted, false);
});

test('ボスはHPが半分以下になると行動が変わる', () => {
  let s = setup([{ defId: 'ssh_brute', level: 3, branchId: 'ssh_breaker' }], ['argus'], ['c1']);
  s.enemies[0].hp = 70;
  s.enemies[0].moveIndex = 1;
  s = play(s, 'c1');
  assert.equal(s.enemies[0].phase, 2);
  assert.equal(s.enemies[0].moveIndex, 0);
  const intent = battle.getEnemyIntent(s.enemies[0]);
  assert.equal(intent.type, 'attack');
  assert.equal(intent.hits, 2);
});

test('攻撃力の強化は予告と実際の攻撃に反映される', () => {
  const s = setup([{ defId: 'ssh_brute' }], ['firewall_ai'], []);
  s.enemies[0].moveIndex = 1;
  const after = battle.endTurn(s);
  assert.equal(after.enemies[0].attackBonus, 3);
  const strengthened = move('firewall_ai', 2).amount + 3;
  assert.equal(battle.getEnemyIntent(after.enemies[0]).amount, strengthened);
  const next = battle.endTurn(after);
  assert.equal(next.player.hp, 65 - strengthened);
});

test('敵の連撃は1ヒットずつFWとHPを記録する', () => {
  const s = setup([{ defId: 'firewall' }], ['ids_sensor']);
  const intent = battle.getEnemyIntent(s.enemies[0]);
  s.player.block = intent.amount;
  const after = battle.endTurn(s);
  assert.deepEqual(Array.from(after.lastEnemyActions, (hit) => [
    hit.hit, hit.hits, hit.damage, hit.blocked, hit.after.playerHp,
  ]), [
    [1, 2, 0, intent.amount, 65],
    [2, 2, intent.amount, 0, 65 - intent.amount],
  ]);
  assert.equal(after.player.hp, 65 - intent.amount);
});

test('回復は最大HPを超えない', () => {
  let s = setup([{ defId: 'session_hijack', level: 3, branchId: 'hijack_token' }], ['argus'], ['c1']);
  s.player.hp = 64;
  s = play(s, 'c1');
  assert.equal(s.player.hp, 65);
});

test('敵を全部倒すと勝利、HPが0になると敗北し、それ以上操作できない', () => {
  let s = setup([{ defId: 'ssh_brute' }], ['scanner_bot'], ['c1']);
  s.enemies[0].hp = 5;
  s = play(s, 'c1');
  assert.equal(s.status, 'won');
  assert.equal(battle.endTurn(s), s);

  const l = setup([{ defId: 'ssh_brute' }], ['scanner_bot'], []);
  l.player.hp = 3;
  const lost = battle.endTurn(l);
  assert.equal(lost.status, 'lost');
  assert.equal(lost.player.hp, 0);
});

test('山札が尽きたら捨て札をシャッフルして引き直す', () => {
  const s = setup([{ defId: 'ssh_brute' }, { defId: 'ssh_brute' }, { defId: 'firewall' }], ['argus'], ['c1', 'c2', 'c3']);
  s.drawPile = [];
  const after = battle.endTurn(s);
  assert.equal(after.hand.length, 3);
  assert.equal(after.discard.length, 0);
});


// ---------- M2 / M3 テスト ----------

test('戦闘に勝つと、選んだ1枚にだけ経験値が入る(通常モード)', () => {
  const r = run.createRun({ fastGrowth: false });
  const b = battle.createBattle({
    deck: r.deck,
    playerHp: 50,
    playerMaxHp: 65,
    enemyIds: ['scanner_bot'],
    seed: 1,
  });
  b.status = 'won';
  b.usesThisBattle = { c1: 5, c2: 1 }; // 使った回数では経験値は入らない
  const res = run.applyBattleResult(r, b, 10);
  assert.ok(res.run.deck.every((c) => c.xp === 0), '勝っただけでは経験値は入らない');
  assert.equal(res.run.pendingBattleXp, run.BATTLE_XP_REWARD);
  assert.throws(() => run.applyBattleXpReward(res.run, 'missing'), /not found/);
  const picked = run.applyBattleXpReward(res.run, 'c3');
  const c1 = picked.run.deck.find((c) => c.uid === 'c1');
  const c3 = picked.run.deck.find((c) => c.uid === 'c3');
  assert.equal(c1.xp, 0, '使ったカードでも、選ばなければ入らない');
  assert.equal(c3.xp, run.BATTLE_XP_REWARD);
  assert.equal(c3.level, run.BATTLE_XP_REWARD >= run.XP_TO_LV2 ? 2 : 1);
  assert.equal(picked.run.pendingBattleXp, undefined, '渡したら消える');
  assert.equal(run.applyBattleXpReward(picked.run, 'c1').run, picked.run, '2枚目には渡せない');
  const expectedHeal = Math.floor(r.maxHp * run.battleWinHealRatio(r.loadoutId));
  assert.equal(res.healed, expectedHeal, 'レッド以外は戦闘勝利で回復しない');
  assert.equal(res.run.hp, b.player.hp + expectedHeal);
  assert.equal(res.rewardChoices.length, 3);
  assert.equal(new Set(res.rewardChoices).size, 3);
});

test('戦闘勝利時のHP回復はレッドチームだけ', () => {
  const winOnce = (loadoutId) => {
    const r0 = run.createRun({ fastGrowth: false, loadoutId });
    const r = { ...r0, hp: Math.floor(r0.maxHp / 2) };
    const b = battle.createBattle({ deck: r.deck, playerHp: r.hp, playerMaxHp: r.maxHp, enemyIds: ['scanner_bot'], seed: 1 });
    b.status = 'won';
    return { r, res: run.applyBattleResult(r, b, 10) };
  };
  const red = winOnce('red_team');
  assert.equal(red.res.healed, Math.floor(red.r.maxHp * run.BATTLE_WIN_HEAL_RATIO));
  assert.ok(red.res.healed > 0);
  for (const id of ['balanced', 'blue_team', 'thermal_ops']) {
    assert.equal(winOnce(id).res.healed, 0, `${id} は回復しない`);
  }
});

test('試用高速成長モードでは1回使うだけで即Lv.3になり進化先を選べる', () => {
  const r = run.createRun({ fastGrowth: true });
  const b = battle.createBattle({
    deck: r.deck,
    playerHp: 65,
    playerMaxHp: 65,
    enemyIds: ['scanner_bot'],
    seed: 2,
  });
  b.status = 'won';
  b.usesThisBattle = { c1: 1 };
  const res = run.applyBattleResult(r, b, 20);
  const c1 = res.run.deck.find((c) => c.uid === 'c1');
  assert.equal(c1.level, 3);
  assert.equal(res.run.pendingEvolutions.length, 1);
  assert.equal(res.run.pendingEvolutions[0], 'c1');
});

test('同じSSH辞書攻撃2枚を別々の進化先にでき、進化を選び終わるまで次のマスに進めない', () => {
  let r = { ...run.createRun({ fastGrowth: false }), startBonusChoices: [] };
  const nextId = run.getNextNodes(r)[0].id;
  // c1, c2 に経験値+5を付与してどちらもLv.3にする
  r.deck[0] = { ...r.deck[0], xp: 5, level: 3 };
  r.deck[1] = { ...r.deck[1], xp: 5, level: 3 };
  r.pendingEvolutions = ['c1', 'c2'];

  assert.throws(() => run.moveToNode(r, nextId), /進化先/);
  r = run.chooseEvolution(r, 'c1', 'ssh_rapid');
  assert.throws(() => run.moveToNode(r, nextId), /進化先/);
  r = run.chooseEvolution(r, 'c2', 'ssh_breaker');
  assert.equal(r.pendingEvolutions.length, 0);

  const next = run.moveToNode(r, nextId);
  assert.equal(next.currentNodeId, nextId);
  assert.equal(next.deck[0].branchId, 'ssh_rapid');
  assert.equal(next.deck[1].branchId, 'ssh_breaker');

  const nextBattle = battle.createBattle({
    deck: next.deck,
    playerHp: next.hp,
    playerMaxHp: next.maxHp,
    enemyIds: ['scanner_bot'],
    seed: 3,
  });
  assert.equal(battle.getCardStats(nextBattle.cards.c1).name, '総当たり連打');
  assert.equal(battle.getCardStats(nextBattle.cards.c2).name, '認証突破');
});

test('イベントマスでTYPE A/Bから重複せずに出題し、正解EXP+2・不正解罰・パッチボーナスが動く', () => {
  let r = run.createRun({ fastGrowth: false });
  const q1 = run.pickEventQuestion(r, 'vuln_check', 7);
  assert.ok(q1.questionType.startsWith('TYPE A'));

  const fail1 = run.resolveEventQuiz(r, 'vuln_check', q1.id, false);
  assert.equal(fail1.hpLost, 5);
  assert.equal(fail1.run.hp, 60);
  assert.ok(fail1.run.askedQuestionIds.includes(q1.id));

  const q1b = run.pickEventQuestion(fail1.run, 'vuln_check', 7);
  assert.notEqual(q1b.id, q1.id);

  const q2 = run.pickEventQuestion(fail1.run, 'patch', 9);
  assert.ok(q2.questionType.startsWith('TYPE B'));

  const fail2 = run.resolveEventQuiz(fail1.run, 'patch', q2.id, false);
  assert.equal(fail2.hpLost, 0);

  const ok2 = run.resolveEventQuiz(fail1.run, 'patch', q2.id, true);
  const xpRes = run.applyEventXp ? null : run.applyQuizXpReward(ok2.run, 'c1');
  assert.equal(xpRes.run.deck[0].xp, 2);
  assert.equal(xpRes.run.deck[0].level, 2);

  const healed = run.applyPatchBonus(xpRes.run, { type: 'heal' });
  assert.equal(healed.hp, 65);

  const trimmed = run.applyPatchBonus(xpRes.run, { type: 'remove', cardUid: 'c2' });
  assert.equal(trimmed.deck.length, xpRes.run.deck.length - 1);
});

test('イベントの事前調査で除外される選択肢は必ず不正解であり、進化プレビューとLv.3 MAX保護が機能する', () => {
  let r = run.createRun({ fastGrowth: false });
  const q1 = run.pickEventQuestion(r, 'vuln_check', 15);
  assert.ok(q1.scanTerminalLog.length > 0);
  const filteredId = run.getFilteredOutQuizChoiceId(q1);
  assert.ok(filteredId);
  const filteredChoice = q1.choices.find((c) => c.id === filteredId);
  assert.equal(filteredChoice.isCorrect, false);

  // c1 (Lv.1, xp 0) -> +2 EXP で Lv.2 にレベルアップ予測
  const p1 = run.previewQuizXpReward(r, 'c1');
  assert.equal(p1.isMaxed, false);
  assert.equal(p1.willLevelUp, true);
  assert.equal(p1.willEvolve, false);
  assert.equal(p1.nextLevel, 2);

  // c2 を Lv.2 (xp 3) にすると、+2 EXP で Lv.3 進化予測
  r.deck[1] = { ...r.deck[1], xp: 3, level: 2 };
  const p2 = run.previewQuizXpReward(r, 'c2');
  assert.equal(p2.willLevelUp, true);
  assert.equal(p2.willEvolve, true);
  assert.equal(p2.nextLevel, 3);

  // c3 を Lv.3 MAX (branchId 設定済み) にすると、選択不可(isMaxed)になり誤付与がブロックされる
  r.deck[2] = { ...r.deck[2], xp: 5, level: 3, branchId: 'ssh_rapid' };
  const p3 = run.previewQuizXpReward(r, 'c3');
  assert.equal(p3.isMaxed, true);
  assert.throws(() => run.applyQuizXpReward(r, 'c3'));
});

test('ACT 1のボスに勝ってもランを継続し、戦闘報酬を提示する', () => {
  const r = atNode(run.createRun({ fastGrowth: false }), isKind('boss'));
  const b = run.createBattleForCurrentNode(r, 11);
  b.status = 'won';
  const res = run.applyBattleResult(r, b, 12);
  assert.equal(res.run.status, 'playing');
  assert.equal(res.run.intermission.step, 'cleared');
  assert.equal(res.rewardChoices.length, 3);
});


// ---------- 拡張機能テスト(12種カード・レリック・解析コンボ・エリート・削除) ----------

test('SQLインジェクションは敵FWを貫通し、バックドア常駐は毎ターンFW+3を付与する', () => {
  let s = setup([{ defId: 'sql_injection' }, { defId: 'backdoor' }], ['scanner_bot'], ['c1', 'c2']);
  s.enemies[0].block = 10;
  s = play(s, 'c1');
  assert.equal(s.enemies[0].hp, hp('scanner_bot') - 5);
  assert.equal(s.enemies[0].block, 10, 'FWを削らず貫通する');

  s = play(s, 'c2');
  assert.equal(s.player.turnBlockBonus, 3);
  const nextTurn = battle.endTurn(s);
  assert.equal(nextTurn.player.block, 3);
});

test('解析コンボ:補助カード後に攻撃カードを使うと1ターン1回だけ帯域+1される', () => {
  let s = setup([{ defId: 'port_scan' }, { defId: 'ssh_brute' }, { defId: 'ssh_brute' }], ['argus'], ['c1', 'c2', 'c3']);
  s = play(s, 'c1'); // 0EN -> reconCombo = 'ready'
  assert.equal(s.modifiers.reconCombo, 'ready');
  s = play(s, 'c2'); // 1EN消費だがコンボ+1ENで帯域は減らない
  assert.equal(s.modifiers.reconCombo, 'done');
  assert.equal(s.player.energy, battle.ENERGY_PER_TURN);
  s = play(s, 'c3'); // 同ターン2回目は発動しない
  assert.equal(s.player.energy, battle.ENERGY_PER_TURN - 1);
});

test('適応型フィルターは購入後の戦闘で、解析コンボに1ターン1回だけFWを追加する', () => {
  const base = { ...run.createRun(), reconCoins: 3 };
  const beforePurchase = run.createBattleForCurrentNode(atNode(base, isScannerBattle), 1);
  const atShop = atNode(base, isKind('shop'));
  const purchased = run.spendCoinShop(atShop, { type: 'relic', relicId: 'adaptive_filter' });
  let s = run.createBattleForCurrentNode(atNode(purchased, isScannerBattle), 1);
  assert.equal(beforePurchase.relics.includes('adaptive_filter'), false);
  assert.equal(purchased.reconCoins, 0);
  // 補助カード(ポートスキャン)は初期デッキに無いので、この戦闘のカードとして足す
  const utility = 'scan-test';
  s.cards[utility] = { uid: utility, defId: 'port_scan', level: 1, xp: 0 };
  const attacks = purchased.deck.filter((card) => card.defId === 'ssh_brute').map((card) => card.uid);
  s.hand = [utility, ...attacks.slice(0, 2)];
  s.drawPile = s.drawPile.filter((id) => !s.hand.includes(id));
  s = play(s, utility);
  assert.equal(s.player.block, 0);
  s = play(s, attacks[0], s.enemies[0].uid);
  assert.equal(s.player.energy, battle.ENERGY_PER_TURN);
  assert.equal(s.player.block, 3);
  s = play(s, attacks[1], s.enemies[0].uid);
  assert.equal(s.player.block, 3);
});

test('証跡ラボのクイズ報酬はプレビューと一致し、通常成長でEXP2のカードが進化する', () => {
  const r = run.grantRelic(run.createRun(), 'forensics_lab');
  const card = r.deck[0];
  card.level = 2;
  card.xp = 2;
  const preview = run.previewQuizXpReward(r, card.uid);
  const result = run.applyQuizXpReward(r, card.uid);
  assert.equal(preview.xpDelta, 3);
  assert.equal(preview.willEvolve, true);
  assert.equal(result.gain.xpAdded, preview.xpDelta);
  assert.ok(result.run.pendingEvolutions.includes(card.uid));
  assert.equal(run.getQuizXpReward({ ...r, fastGrowth: true }), 5);
});

test('パッシブ装備(暗号化VPN・ゼロトラスト鍵・パケットキャッシュ・自動スクレイパー)が戦闘に反映される', () => {
  const s = battle.createBattle({
    deck: [
      { uid: 'c1', defId: 'ssh_brute', level: 1, xp: 0 },
      { uid: 'c2', defId: 'ssh_brute', level: 1, xp: 0 },
      { uid: 'c3', defId: 'ssh_brute', level: 1, xp: 0 },
      { uid: 'c4', defId: 'ssh_brute', level: 1, xp: 0 },
      { uid: 'c5', defId: 'ssh_brute', level: 1, xp: 0 },
    ],
    playerHp: 65,
    playerMaxHp: 65,
    enemyIds: ['argus'],
    seed: 1,
    relics: ['encrypted_vpn', 'auto_scraper', 'packet_cache', 'zero_trust_key'],
  });
  assert.equal(s.player.block, 3);
  assert.equal(s.player.energy, battle.ENERGY_PER_TURN + 1);
  assert.equal(s.hand.length, 5);
  assert.equal(s.modifiers.nextAttackBonus, relics.AUTO_SCRAPER_ATTACK_BONUS);
});

test('エリートルートは渡せる経験値が多く、レアカード確定報酬になる', () => {
  const r = atNode(run.createRun({ fastGrowth: false }), isKind('elite'));
  assert.equal(r.currentBattleElite, true);
  const b = run.createBattleForCurrentNode(r, 5);
  assert.equal(b.enemies[0].defId, r.map.nodes[r.currentNodeId].enemyIds[0]);
  b.status = 'won';
  b.usesThisBattle = { c1: 1 };
  const res = run.applyBattleResult(r, b, 15);
  assert.equal(res.run.pendingBattleXp, run.BATTLE_XP_REWARD_BIG);
  assert.ok(run.BATTLE_XP_REWARD_BIG > run.BATTLE_XP_REWARD);
  assert.equal(run.applyBattleXpReward(res.run, 'c1').run.deck[0].xp, run.BATTLE_XP_REWARD_BIG);
  assert.ok(res.rewardChoices.some((id) => battle.getCardDefinition(id).rarity === 'rare'));

  const compressed = run.removeCardFromDeck(res.run, 'c2');
  assert.equal(compressed.deck.length, res.run.deck.length - 1);
});


test('解析コインは敵撃破時に約20%・エリート撃破で確定ドロップし、事前調査で消費できる', () => {
  const baseRun = run.createRun({ fastGrowth: false });
  assert.equal(baseRun.reconCoins, 2);
  assert.throws(() => run.spendReconCoin({ ...baseRun, reconCoins: 0 }));

  // エリート撃破は確定+1
  const eliteRun = atNode(baseRun, isKind('elite'));
  const eliteBattle = run.createBattleForCurrentNode(eliteRun, 1);
  eliteBattle.status = 'won';
  eliteBattle.enemies.forEach((e) => { e.hp = 0; });
  const eliteRes = run.applyBattleResult(eliteRun, eliteBattle, 5);
  assert.equal(eliteRes.coinsDropped, 1);
  assert.equal(eliteRes.run.reconCoins, 3);

  const afterSpend = run.spendReconCoin(eliteRes.run);
  assert.equal(afterSpend.reconCoins, 2);

  // 通常戦闘100回シミュレーションでドロップ率が20%前後になることを確認
  let drops = 0;
  const battleRun = atNode(baseRun, isScannerBattle);
  for (let seed = 1; seed <= 100; seed++) {
    const b = run.createBattleForCurrentNode(battleRun, seed);
    b.status = 'won';
    b.enemies.forEach((e) => { e.hp = 0; });
    drops += run.applyBattleResult(battleRun, b, seed * 7).coinsDropped;
  }
  assert.ok(drops >= 10 && drops <= 35, `expected ~20 drops out of 100, got ${drops}`);
});


test('カード基地プロフィール:図鑑・弱点ノート復習・ボーナスコイン・戦績・実績が正しく動く', () => {
  const profileMod = load(new URL('../src/game/deckbattle/profile.ts', import.meta.url));
  const mem = new Map();
  const storage = {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => mem.set(k, v),
  };

  let p = profileMod.loadDeckProfile(storage);
  assert.equal(p.stats.runsPlayed, 0);
  assert.equal(p.bonusStartCoins, 0);

  // 間違えた問題を弱点ノートへ記録
  const r = run.createRun({ fastGrowth: false });
  const q = run.pickEventQuestion(r, 'vuln_check', 3);
  p = profileMod.recordQuizOutcome(p, q.id, false, 1);
  assert.ok(p.wrongQuestionIds.includes(q.id));

  // 弱点ノートで復習正解 -> ノートから外れ、次回開始コイン+1 & 実績「弱点克服」解除
  p = profileMod.resolveWeaknessReview(p, q.id, true);
  assert.ok(!p.wrongQuestionIds.includes(q.id));
  assert.equal(p.bonusStartCoins, 1);
  assert.ok(p.achievements.includes('weakness_cleared'));

  // 3問連続正解 & エリート撃破 & ラン勝利で実績解除
  p = profileMod.recordQuizOutcome(p, q.id, true, 3);
  p = profileMod.recordEliteDefeat(p);
  p = profileMod.recordRunResult(p, { ...r, status: 'won' });
  assert.ok(p.achievements.includes('quiz_streak_3'));
  assert.ok(p.achievements.includes('elite_slayer'));
  assert.ok(p.achievements.includes('first_clear'));

  profileMod.saveDeckProfile(p, storage);
  const reloaded = profileMod.loadDeckProfile(storage);
  assert.equal(reloaded.stats.runsWon, 1);

  const consumed = profileMod.consumeBonusStartCoins(reloaded);
  assert.equal(consumed.coins, 1);
  assert.equal(consumed.profile.bonusStartCoins, 0);
});


test('常備ツール(0EN)・弱点1.5倍・脆弱1.5倍・ジャミング-30%・コイン闇市ショップが動く', () => {
  // 1. 弱点1.5倍: firewall_ai の弱点は pierce -> sql_injection(5) は 7 ダメージ
  let s = setup([{ defId: 'sql_injection' }], ['firewall_ai'], ['c1']);
  s = play(s, 'c1');
  assert.equal(s.enemies[0].hp, hp('firewall_ai') - 7);

  // 2. 常備ツール: jammer_pulse で敵全体に脆弱2T + ジャミング2T
  s.tools = ['jammer_pulse', 'overclock'];
  const afterPulse = battle.activateBattleTool(s, 0);
  assert.equal(afterPulse.accepted, true);
  assert.equal(afterPulse.state.tools.length, 1);
  assert.equal(afterPulse.state.enemies[0].vulnerable, 2);
  assert.equal(afterPulse.state.enemies[0].jammed, 2);
  // ジャミングで攻撃 -30%(切り捨て)
  assert.equal(battle.getEnemyIntent(afterPulse.state.enemies[0]).amount, Math.floor(move('firewall_ai', 0).amount * 0.7));

  // 脆弱中はダメージ1.5倍
  let s2 = setup([{ defId: 'ssh_brute' }], ['scanner_bot'], ['c1']);
  s2.enemies[0].vulnerable = 2;
  s2 = play(s2, 'c1');
  assert.equal(s2.enemies[0].hp, hp('scanner_bot') - 9);

  // 3. コイン闇市ショップ: 回復(1)・ツール補充(1)・削除(2)・レリック(3)
  let r = atNode(run.createRun({ fastGrowth: false }), isKind('shop'));
  r = { ...r, hp: 40, reconCoins: 7, tools: [] };
  r = run.spendCoinShop(r, { type: 'heal' });
  assert.equal(r.hp, 52);
  assert.equal(r.reconCoins, 6);
  r = run.spendCoinShop(r, { type: 'tool', toolId: 'overclock' });
  assert.equal(r.tools.length, 1);
  assert.equal(r.reconCoins, 5);
  const beforeRemove = r.deck.length;
  r = run.spendCoinShop(r, { type: 'remove', cardUid: 'c1' });
  assert.equal(r.deck.length, beforeRemove - 1);
  assert.equal(r.reconCoins, 3);
  r = run.spendCoinShop(r, { type: 'relic', relicId: 'encrypted_vpn' });
  assert.ok(r.relics.includes('encrypted_vpn'));
  assert.equal(r.reconCoins, 0);
});

test('闇市マスで開始コインを使え、購入結果を持って次の段へ進める', () => {
  const start = run.createRun();
  const shop = atNode(start, isKind('shop'));
  assert.equal(start.reconCoins, 2);
  assert.throws(() => run.spendCoinShop(start, { type: 'heal' }), /闇市マス/);
  assert.throws(() => run.createBattleForCurrentNode(shop, 1), /not a battle/);
  const purchase = run.spendCoinShop(shop, { type: 'remove', cardUid: 'c1' });
  assert.equal(purchase.reconCoins, 0);
  assert.throws(() => run.spendCoinShop(purchase, { type: 'heal' }), /足りません/);
  const next = run.moveToNode(purchase, run.getNextNodes(purchase)[0].id);
  assert.equal(run.getCurrentFloor(next), run.getCurrentFloor(shop) + 1);
  assert.equal(next.deck.some((c) => c.uid === 'c1'), false);
  assert.throws(() => run.spendCoinShop(next, { type: 'heal' }), /闇市マス/);
});

test('脆弱は狙った敵だけに付き、その敵を倒したときはほかの敵に移らない', () => {
  let s = setup([{ defId: 'sql_injection', level: 2 }, { defId: 'sql_injection', level: 2 }], ['ids_sensor', 'ids_sensor'], ['c1', 'c2']);
  s = play(s, 'c1', 'e1');
  assert.equal(s.enemies[0].vulnerable, 2);
  assert.equal(s.enemies[1].vulnerable, undefined);
  s.enemies[1].hp = 3;
  s = play(s, 'c2', 'e2');
  assert.equal(s.enemies[1].hp, 0);
  assert.equal(s.enemies[0].vulnerable, 2, '倒した敵の分の脆弱が、残った敵に足されない');
});

test('対象のないカードのジャミングは敵全体に付く', () => {
  let s = setup([{ defId: 'rate_limit' }], ['ids_sensor', 'ids_sensor'], ['c1']);
  const jam = battle.getCardStats(s.cards.c1).effects.find((effect) => effect.type === 'jam').amount;
  s = play(s, 'c1');
  assert.equal(s.enemies[0].jammed, jam);
  assert.equal(s.enemies[1].jammed, jam);
});


test('通常報酬のカードと既存の複合効果が正しく動く', () => {
  const cardsMod = load(new URL('../src/game/deckbattle/cards.ts', import.meta.url));
  // 入手候補は「使えないカード(ノイズ・呪い)以外のすべて」。枚数は定義から数える(カードを足してもテストを直さなくてよい)
  const playable = Object.values(cardsMod.CARD_DEFINITIONS).filter((def) => !def.unplayable);
  assert.equal(cardsMod.REWARD_CARD_IDS.length, playable.length);
  const byRarity = (rarity) => cardsMod.REWARD_CARD_IDS.filter((id) => cardsMod.CARD_DEFINITIONS[id].rarity === rarity).length;
  assert.equal(byRarity('common') + byRarity('uncommon') + byRarity('rare'), playable.length);
  assert.equal(cardsMod.RARE_CARD_IDS.join(), cardsMod.REWARD_CARD_IDS.filter((id) => cardsMod.CARD_DEFINITIONS[id].rarity === 'rare').join());

  // 1. doubleBlock + shieldBash (fortress_double + shield_slam)
  let s = setup([{ defId: 'fortress_double' }, { defId: 'shield_slam' }], ['scanner_bot'], ['c1', 'c2']);
  s.player.block = 4;
  s = play(s, 'c1'); // (4+3)*2 = 14
  assert.equal(s.player.block, 14);
  // FWを足してから、FWをすべて使って倍率をかけたダメージにする(上限あり・使ったFWは0になる)
  const slam = battle.getCardStats(s.cards.c2).effects;
  const slamBash = slam.find((effect) => effect.type === 'shieldBash');
  const usedFw = 14 + slam.find((effect) => effect.type === 'block').amount;
  s = play(s, 'c2');
  assert.equal(s.player.block, slamBash.consume ? 0 : usedFw);
  const slamDamage = Math.min(Math.floor(usedFw * (slamBash.multiplier ?? 1)), slamBash.cap ?? Infinity);
  assert.equal(s.enemies[0].hp, Math.max(0, hp('scanner_bot') - slamDamage));
  // FW が多いときは、2倍で増える量が上限で止まる(2倍を重ねて FW が際限なく増えないように)
  let capped = setup([{ defId: 'fortress_double' }], ['scanner_bot'], ['c1']);
  const fortress = battle.getCardStats(capped.cards.c1).effects;
  const fortressAdd = fortress.find((effect) => effect.type === 'block').amount;
  const fortressCap = fortress.find((effect) => effect.type === 'doubleBlock').cap;
  assert.ok(fortressCap > 0);
  capped.player.block = fortressCap * 3;
  capped = play(capped, 'c1');
  assert.equal(capped.player.block, fortressCap * 3 + fortressAdd + fortressCap);

  // 2. stripBlock(steal) + clearEnemyBuff (csrf_forge + privilege_reset)
  let s2 = setup([{ defId: 'csrf_forge' }, { defId: 'privilege_reset' }], ['firewall_ai'], ['c1', 'c2']);
  s2.enemies[0].block = 10;
  s2.enemies[0].attackBonus = 6;
  s2 = play(s2, 'c1');
  assert.equal(s2.enemies[0].block, 0);
  assert.equal(s2.player.block, 10);
  s2 = play(s2, 'c2');
  assert.equal(s2.enemies[0].attackBonus, 0);

  // 3. triggerBurn + bonusIfDebuffed (burn_detonate + cmd_inject)
  let s3 = setup([{ defId: 'burn_detonate' }, { defId: 'cmd_inject' }], ['argus'], ['c1', 'c2']);
  s3.enemies[0].burn = { amount: 5, turns: 3 };
  s3 = play(s3, 'c1'); // 4 dmg + burn(5+2=7) + triggerBurn(7) = 11 dmg
  assert.equal(s3.enemies[0].hp, hp('argus') - 11);
  s3 = play(s3, 'c2'); // 4 + bonusIfDebuffed(6) = 10 dmg
  assert.equal(s3.enemies[0].hp, hp('argus') - 21);

  // 4. selfDamage + handScaleDamage + purgeNoise (overvolt + packet_burst + sandbox_guard)
  let s4 = setup(
    [{ defId: 'overvolt' }, { defId: 'packet_burst' }, { defId: 'sandbox_guard' }, { defId: 'noise' }],
    ['argus'],
    ['c1', 'c2', 'c3', 'c4'],
  );
  s4 = play(s4, 'c1'); // HP-3, energy+2
  assert.equal(s4.player.hp, 62);
  s4 = play(s4, 'c3'); // FW5 + purge 1 noise (+3 FW) = 8 FW
  assert.equal(s4.player.block, 8);
  assert.equal(s4.hand.includes('c4'), false);
});


test('戦闘ログに自分(player)・敵(enemy)・システム(system)の区別が記録される', () => {
  let s = setup([{ defId: 'ssh_brute' }], ['scanner_bot'], ['c1']);
  assert.equal(s.log[0].actor, 'system');
  s = play(s, 'c1');
  assert.equal(s.log[s.log.length - 1].actor, 'player');
  s = battle.endTurn(s);
  assert.equal(s.log[s.log.length - 1].actor, 'enemy');
});


test('ローグライク拡張: 初期ビルド・高難度・休憩マス・ハプニング・新常駐装備が正しく動く', () => {
  // 1. 初期ビルド(red_team) + 高難度(securityLevel: 4)
  const r = run.createRun({ loadoutId: 'red_team', securityLevel: 4 });
  const sec4 = rogue.SECURITY_SCALE[4];
  assert.equal(r.loadoutId, 'red_team');
  assert.equal(r.maxHp, Math.max(25, Math.round(rogue.LOADOUT_DEFINITIONS.red_team.maxHp * sec4.playerMaxHp)), 'Lv.3以上は最大HPが減る');
  assert.ok(r.maxHp < rogue.LOADOUT_DEFINITIONS.red_team.maxHp);
  assert.ok(r.relics.includes('privilege_escalation'));
  const b = run.createBattleForCurrentNode(atNode(r, isScannerBattle), 1);
  assert.ok(b.enemies[0].maxHp > Math.round(hp('scanner_bot') * rogue.ACT_ENEMY_SCALE[1].hp), 'Lv.1以上で敵HP増加(Lv.0 の同じACTと比べて)');
  assert.equal(b.enemies[0].securityBonus, sec4.attackBonus);
  assert.equal(b.enemies[0].attackScale, rogue.ACT_ENEMY_SCALE[1].attack * sec4.enemyAttack, 'Lv.2以上で敵の攻撃が上がる');
  assert.equal(b.enemies[0].attackBonus, 0, '戦闘中の強化(buff)の分とは別に持つ');
  assert.equal(b.discard.length, sec4.noise, 'Lv.4以上でノイズが捨て札に混入');
  assert.ok(sec4.noise >= 1);

  // 2. 新規常駐装備(thermal_core / thorn_daemon / overclock_bus / weak_scanner)
  const bRelic = battle.createBattle({
    deck: r.deck,
    playerHp: 50,
    playerMaxHp: 50,
    enemyIds: ['scanner_bot'],
    seed: 1,
    relics: ['thermal_core', 'thorn_daemon', 'overclock_bus', 'weak_scanner'],
  });
  assert.equal(bRelic.enemies[0].vulnerable, 2);
  assert.equal(bRelic.enemies[0].burn?.amount, relics.THERMAL_CORE_BURN);
  assert.equal(bRelic.player.retaliate, relics.THORN_DAEMON_RETALIATE);
  assert.equal(bRelic.player.energy, battle.ENERGY_PER_TURN + 2, '初期の帯域 + overclock_bus(+2)');
  assert.equal(bRelic.hand.length, battle.DRAW_PER_TURN + 1, '初期のドロー + overclock_bus(+1)');

  // 3. 休憩・システム保守マス(回復 / 即強化 / 削除)
  const hurt = { ...run.createRun(), hp: 30 };
  const healed = run.applyRestAction(hurt, { type: 'heal' });
  assert.equal(healed.run.hp, 30 + Math.floor(65 * run.REST_HEAL_RATIO));
  const upgraded = run.applyRestAction(hurt, { type: 'upgrade', cardUid: 'c1' });
  assert.equal(upgraded.run.deck.find((c) => c.uid === 'c1')?.level, 2);
  const removed = run.applyRestAction(hurt, { type: 'remove', cardUid: 'c1' });
  assert.equal(removed.run.deck.length, hurt.deck.length - 1);

  // 4. ハプニングマス(リスク＆リターン)
  const m1 = run.resolveMysteryChoice(run.createRun(), 'dark_zero_day', 'buy_rare', 7);
  assert.equal(m1.run.hp, 53);
  assert.equal(m1.run.deck.length, rogue.LOADOUT_DEFINITIONS.balanced.deckIds.length + 1);
  assert.equal(m1.run.reconCoins, 3);
  const m2 = run.resolveMysteryChoice(run.createRun(), 'overclock_terminal', 'extract_relic', 7);
  assert.equal(m2.run.hp, 57);
  assert.equal(m2.run.relics.length, run.createRun().relics.length + 1);
});

test('高難度の攻撃力の上乗せは1回の攻撃ぶんで、連撃では1発あたりに分けられ、強化解除では消えない', () => {
  // 表の数値を調整しても仕組みを確かめられるよう、この間だけ上乗せのある表にする
  const saved = rogue.SECURITY_SCALE.map((row) => ({ ...row }));
  const plain = { enemyHp: 1, enemyAttack: 1, attackBonus: 0, playerMaxHp: 1, noise: 0, bossHp: 1, bossAttackBonus: 0 };
  rogue.SECURITY_SCALE[2] = { ...plain, attackBonus: 2 };
  rogue.SECURITY_SCALE[5] = { ...plain, attackBonus: 2, bossAttackBonus: 2 };
  try {
    const create = (enemyIds, securityLevel) =>
      battle.createBattle({ deck: [{ uid: 'c1', defId: 'privilege_reset', level: 1, xp: 0 }], playerHp: 65, playerMaxHp: 65, enemyIds, seed: 1, securityLevel });
    const bonus = rogue.SECURITY_SCALE[2].attackBonus;

    // 1発の攻撃:上乗せがそのまま乗る
    const single = move('scanner_bot', 0);
    assert.equal((single.hits ?? 1), 1);
    assert.equal(battle.getEnemyIntent(create(['scanner_bot'], 2).enemies[0]).amount, single.amount + bonus);

    // 連撃:1発あたりは 上乗せ÷発数(切り上げ)
    const multi = move('hydra_net', 0);
    assert.ok(multi.hits >= 2);
    const hydra = create(['hydra_net'], 2).enemies[0];
    assert.equal(battle.getEnemyIntent(hydra).amount, multi.amount + Math.ceil(bonus / multi.hits));
    assert.equal(battle.getEnemyIntent(create(['hydra_net'], 0).enemies[0]).amount, multi.amount, 'Lv.0 では上乗せなし');

    // ボスはさらに上乗せ(連撃なら1発あたりに分ける)
    const boss5 = create(['hydra_net'], 5).enemies[0];
    const bossBonus = rogue.SECURITY_SCALE[5].attackBonus + rogue.SECURITY_SCALE[5].bossAttackBonus;
    assert.equal(boss5.securityBonus, bossBonus);
    assert.equal(battle.getEnemyIntent(boss5).amount, multi.amount + Math.ceil(bossBonus / multi.hits));

    // 強化解除(privilege_reset)は戦闘中の強化だけを消し、高難度の上乗せは残る
    let s = JSON.parse(JSON.stringify(create(['scanner_bot'], 2)));
    s.hand = ['c1'];
    s.drawPile = [];
    s.enemies[0].attackBonus = 3;
    s = play(s, 'c1', s.enemies[0].uid);
    assert.equal(s.enemies[0].attackBonus, 0);
    assert.equal(s.enemies[0].securityBonus, bonus);
  } finally {
    saved.forEach((row, i) => { rogue.SECURITY_SCALE[i] = row; });
  }
});

test('高難度の各レベルは前のレベルより易しくならず、画面の説明は表の数値から作られる', () => {
  const table = rogue.SECURITY_SCALE;
  assert.equal(table.length, rogue.MAX_SECURITY_LEVEL + 1);
  assert.deepEqual(table[0], { enemyHp: 1, enemyAttack: 1, attackBonus: 0, playerMaxHp: 1, noise: 0, bossHp: 1, bossAttackBonus: 0 });
  for (let lv = 1; lv < table.length; lv++) {
    const now = table[lv], prev = table[lv - 1];
    for (const key of ['enemyHp', 'enemyAttack', 'attackBonus', 'noise', 'bossHp', 'bossAttackBonus']) assert.ok(now[key] >= prev[key], `Lv.${lv} ${key}`);
    assert.ok(now.playerMaxHp <= prev.playerMaxHp, `Lv.${lv} playerMaxHp`);
    assert.ok(rogue.describeSecurityChanges(lv).length > 0, `Lv.${lv} は何かが強くなる`);
    assert.equal(rogue.SECURITY_LEVELS[lv].summary.includes(rogue.describeSecurityChanges(lv)[0]), true);
  }
  // 範囲外のレベルは端に寄せる
  assert.equal(rogue.getSecurityScale(-1), table[0]);
  assert.equal(rogue.getSecurityScale(99), table[table.length - 1]);
});

test('チュートリアルでは通常の経験値選択と分岐進化を行い、各施設を通れる', () => {
  const trial = run.createTutorialTrialRun();
  const fight = { ...run.createBattleForCurrentNode(trial, 42), status: 'won' };
  let current = run.applyBattleResult(trial, fight, 42).run;
  assert.equal(current.pendingBattleXp, run.BATTLE_XP_REWARD);
  const { uid, defId } = current.deck[0];
  current = run.applyBattleXpReward(current, uid).run;
  assert.equal(current.deck[0].level, 2);
  assert.ok(current.deck.slice(1).every((card) => card.xp === 0));
  current = run.moveToNode(current, 'practice_rest');
  current = run.applyRestAction(current, { type: 'upgrade', cardUid: uid }).run;
  assert.ok(current.pendingEvolutions.includes(uid));
  const cards = load(new URL('../src/game/deckbattle/cards.ts', import.meta.url));
  const [branch] = cards.getEvolutionBranches(defId, current.loadoutId);
  current = run.chooseEvolution(current, uid, branch.id);
  assert.equal(current.deck[0].branchId, branch.id);
  for (const kind of ['cache', 'shop', 'event', 'mystery', 'boss']) {
    current = run.moveToNode(current, run.getCurrentNode(current).next[0]);
    assert.equal(run.getCurrentNode(current).kind, kind);
    if (kind === 'cache') {
      const opened = run.openDataCache(current);
      assert.ok(opened.relics.length > 0);
      assert.equal(run.openDataCache(opened), opened);
      current = opened;
    }
  }
});

test('チュートリアルのランは、戦績・実績に記録されない', () => {
  const profileMod = load(new URL('../src/game/deckbattle/profile.ts', import.meta.url));
  const tutorial = run.createTutorialTrialRun();
  assert.equal(tutorial.tutorial, true);
  assert.notEqual(run.createRun().tutorial, true);
  const empty = profileMod.loadDeckProfile({ getItem: () => null, setItem: () => {} });
  const afterTutorial = profileMod.recordRunResult(empty, { ...tutorial, status: 'won' });
  assert.equal(afterTutorial.stats.runsPlayed, 0);
  assert.equal(afterTutorial.stats.runsWon, 0);
  assert.equal(afterTutorial.achievements.includes('first_clear'), false);
  const afterRun = profileMod.recordRunResult(empty, { ...run.createRun(), status: 'won' });
  assert.equal(afterRun.stats.runsWon, 1);
});

test('戦闘ログはHPダメージとFW減少を区別し、実際の回復量を表示する', () => {
  const { CARD_DEFINITIONS } = load(new URL('../src/game/deckbattle/cards.ts', import.meta.url));
  const sshDamage = CARD_DEFINITIONS.ssh_brute.levels[1].effects[0].amount;
  const fw = 2;
  let s = setup([{ defId: 'ssh_brute' }], ['scanner_bot'], ['c1']);
  s.enemies[0].block = fw;
  s = play(s, 'c1');
  assert.ok(
    s.log.at(-1).message.includes(`あなた → ${s.enemies[0].name}：${sshDamage - fw}ダメージ・FWを${fw}削った`),
    s.log.at(-1).message,
  );
  s.player.hp = s.player.maxHp - 3;
  s.tools = ['hotfix'];
  const healed = battle.activateBattleTool(s, 0).state;
  assert.equal(healed.log.at(-1).effect, 'heal');
  assert.match(healed.log.at(-1).message, /HPを3回復/);
});

test('反撃デーモンは攻撃されないターンが続いても反撃をためない(決まった値より少なければその値にする)', () => {
  let s = battle.createBattle({ deck: [{ uid: 'c1', defId: 'firewall', level: 1, xp: 0 }], playerHp: 500, playerMaxHp: 500, enemyIds: ['argus'], seed: 1, relics: ['thorn_daemon'] });
  let max = 0;
  for (let t = 0; t < 8 && s.status === 'playing'; t++) {
    max = Math.max(max, s.player.retaliate);
    s = battle.endTurn(s);
  }
  assert.equal(max, relics.THORN_DAEMON_RETALIATE);
});

test('ウイルスコアのウイルスは残りターンが延びず、増え続けない', () => {
  let s = battle.createBattle({ deck: [{ uid: 'c1', defId: 'firewall', level: 1, xp: 0 }], playerHp: 500, playerMaxHp: 500, enemyIds: ['argus'], seed: 1, relics: ['thermal_core'] });
  let max = 0;
  for (let t = 0; t < 10 && s.status === 'playing'; t++) {
    max = Math.max(max, s.enemies[0].burn?.amount ?? 0);
    s = battle.endTurn(s);
  }
  // 1回分 → 2回分 → 3回分と増えたあと、3ターンで一度切れてまた1回分から始まる
  assert.equal(max, relics.THERMAL_CORE_BURN * battle.BURN_TURNS);
});

test('毎ターン全体ウイルスの常駐は、ウイルスの残りターンを延ばさず増え続けない', () => {
  let s = battle.createBattle({ deck: [{ uid: 'c1', defId: 'zero_day_pandemic', level: 1, xp: 0 }], playerHp: 500, playerMaxHp: 500, enemyIds: ['argus'], seed: 1 });
  const effects = battle.getCardStats(s.cards.c1).effects;
  const first = effects.find((e) => e.type === 'burnAll').amount;
  const perTurn = effects.find((e) => e.type === 'persistent').amount;
  s = play(s, 'c1');
  const amounts = [];
  for (let t = 0; t < 10 && s.status === 'playing'; t++) {
    s = battle.endTurn(s);
    amounts.push(s.enemies[0].burn?.amount ?? 0);
    assert.ok((s.enemies[0].burn?.turns ?? 0) <= battle.BURN_TURNS);
  }
  // 残りターンを延ばすと毎ターン増え続ける。延ばさなければ一度切れて、また少ない量から始まる
  assert.ok(Math.max(...amounts) <= first + perTurn * battle.BURN_TURNS);
  assert.ok(amounts.some((a, i) => i > 0 && a < amounts[i - 1]));
});

test('毎ターン反撃の常駐は、攻撃されないターンが続いても反撃をためない(反撃デーモンと合わせた値で止まる)', () => {
  // 攻撃してこない敵にするため、この間だけ敵の行動をFWを張るだけにする
  const def = ENEMY_DEFINITIONS.scanner_bot;
  const saved = def.pattern;
  def.pattern = [{ type: 'block', amount: 1 }];
  try {
    let s = battle.createBattle({ deck: [{ uid: 'c1', defId: 'active_honeypot', level: 3, branchId: 'ah_needle', xp: 0 }], playerHp: 500, playerMaxHp: 500, enemyIds: ['scanner_bot'], seed: 1, relics: ['thorn_daemon'] });
    const perTurn = battle.getCardStats(s.cards.c1).effects.find((e) => e.type === 'persistent').amount;
    s = play(s, 'c1');
    let max = 0;
    for (let t = 0; t < 8 && s.status === 'playing'; t++) {
      s = battle.endTurn(s);
      max = Math.max(max, s.player.retaliate);
    }
    assert.equal(max, perTurn + relics.THORN_DAEMON_RETALIATE);
  } finally {
    def.pattern = saved;
  }
});

test('状態異常の数や失ったHPで増えるダメージは、弱点の表示に含めない(1.5倍がかからないため)', () => {
  const stats = (defId) => battle.getCardStats({ uid: 'x', defId, level: 1, xp: 0 });
  // 寄生トロイは貫通だが、状態異常の数で増えるダメージだけなので弱点にならない
  assert.equal(battle.doesCardHitWeakness(stats('parasite_trojan'), { weakness: 'pierce' }), false);
  // 背水のリミットブレイクは普通の貫通ダメージも持つので弱点になる
  assert.equal(battle.doesCardHitWeakness(stats('desperate_breach'), { weakness: 'pierce' }), true);
  const verdict = battle.getCardStats({ uid: 'x', defId: 'sentinel_protocol', level: 3, branchId: 'sp_verdict', xp: 0 });
  assert.equal(battle.doesCardHitWeakness(verdict, { weakness: 'all' }), false);
});

test('戦闘の経験値は最終進化済みのカードに渡せず、経験値増幅器・進化触媒が効く', () => {
  const r = { ...run.createRun({ fastGrowth: false }), relics: ['xp_amp', 'evolution_catalyst'] };
  r.deck = r.deck.map((c, i) => (i === 0 ? { ...c, level: 3, branchId: battle.getCardDefinition(c.defId).branches[0].id, xp: run.XP_TO_LV3 } : c));
  const b = { ...battle.createBattle({ deck: r.deck, playerHp: 50, playerMaxHp: 65, enemyIds: ['scanner_bot'], seed: 1 }), status: 'won' };
  const res = run.applyBattleResult(r, b, 3);
  assert.equal(res.run.pendingBattleXp, run.BATTLE_XP_REWARD + 1, '経験値増幅器で+1');
  assert.throws(() => run.applyBattleXpReward(res.run, r.deck[0].uid), /最終進化/);
  const coins = res.run.reconCoins;
  const picked = run.applyBattleXpReward(res.run, r.deck[1].uid);
  assert.ok(picked.gain.newLevel > picked.gain.previousLevel);
  assert.equal(picked.run.reconCoins, coins + 1, 'レベルが上がれば進化触媒で解析コイン+1');
  // 試用高速成長では、これまでどおり使ったカードにすぐ入る
  const fast = run.createRun({ fastGrowth: true });
  const fb = { ...battle.createBattle({ deck: fast.deck, playerHp: 50, playerMaxHp: 65, enemyIds: ['scanner_bot'], seed: 1 }), status: 'won', usesThisBattle: { c1: 1 } };
  const fres = run.applyBattleResult(fast, fb, 3);
  assert.equal(fres.run.pendingBattleXp, undefined);
  assert.ok(fres.run.deck[0].xp > 0);
});

test('バックドア常駐と常駐イージス守護核は戦闘中1回(使ったら捨て札に戻らない)', () => {
  for (const spec of [{ defId: 'backdoor' }, { defId: 'backdoor', level: 3, branchId: 'bd_root' }, { defId: 'aegis_core', level: 3, branchId: 'aegis_daemon' }]) {
    const s = setup([spec, { defId: 'firewall' }], ['scanner_bot'], ['c1']);
    s.player.energy = 5;
    const after = play(s, 'c1');
    assert.ok(!after.discard.includes('c1'), `${spec.defId} ${spec.branchId ?? ''}`);
    assert.ok(battle.getDaemonScore(after.player) > 0);
  }
});

test('図鑑の試用表示は実績を解除しない', () => {
  const profileMod = load(new URL('../src/game/deckbattle/profile.ts', import.meta.url));
  const shown = profileMod.unlockAllCodexEntries(profileMod.createEmptyProfile());
  assert.ok(shown.seenCardIds.length >= 40);
  assert.equal(shown.achievements.length, 0);
});

test('HPを払う攻撃カードは、敵へのダメージと自分のHP減少を両方ログに残す', () => {
  const { CARD_DEFINITIONS } = load(new URL('../src/game/deckbattle/cards.ts', import.meta.url));
  const [selfCost] = CARD_DEFINITIONS.kernel_panic.levels[1].effects;
  let s = setup([{ defId: 'kernel_panic' }], ['argus'], ['c1']);
  s = play(s, 'c1');
  const message = s.log.at(-1).message;
  assert.match(message, /あなた → .+ダメージ/);
  assert.ok(message.includes(`あなた：HPを${selfCost.amount}失った`), message);
});

test('最終ボスでは進化を待たず、第1層ボスと通常戦では進化を待つ', () => {
  const finish = (match, act = 1) => {
    const base = atNode(run.createRun(), match);
    const deck = base.deck.map((c, i) => (i === 0 ? { ...c, xp: run.XP_TO_LV3 - 1, level: 2 } : c));
    const r = { ...base, deck, act };
    const s = run.createBattleForCurrentNode(r, 1);
    const won = {
      ...s,
      status: 'won',
      enemies: s.enemies.map((e) => ({ ...e, hp: 0 })),
      usesThisBattle: { [deck[0].uid]: 1 },
    };
    const after = run.applyBattleResult(r, won, 1).run;
    return after.pendingBattleXp ? run.applyBattleXpReward(after, deck[0].uid).run : after;
  };
  const afterBoss = finish(isKind('boss'), run.FINAL_ACT);
  assert.equal(afterBoss.status, 'won');
  assert.equal(afterBoss.pendingBattleXp, undefined, 'ランが終わるので経験値は選ばせない');
  assert.equal(afterBoss.pendingEvolutions.length, 0);
  assert.equal(finish(isKind('boss')).pendingEvolutions.length, 1);
  assert.equal(finish(isKind('boss'), 2).pendingEvolutions.length, 1);

  const afterNormal = finish(isScannerBattle);
  assert.equal(afterNormal.status, 'playing');
  assert.deepEqual([...afterNormal.pendingEvolutions], [afterNormal.deck[0].uid]);
});

test('全オペレーターの初期デッキ・戦闘・クイズ・ランダム入手は所属に従う', () => {
  const { CARD_DEFINITIONS, canAcquireCard } = load(new URL('../src/game/deckbattle/cards.ts', import.meta.url));
  const { ALL_LOADOUT_IDS } = load(new URL('../src/game/deckbattle/roguelike.ts', import.meta.url));
  const starterSignatures = new Set();
  for (const loadoutId of ALL_LOADOUT_IDS) {
    const initial = run.createRun({ loadoutId });
    assert.equal(initial.deck.length, rogue.LOADOUT_DEFINITIONS[loadoutId].deckIds.length);
    assert.ok(initial.deck.every((card) => canAcquireCard(card.defId, loadoutId)));
    starterSignatures.add(initial.deck.map((card) => card.defId).join(','));
    for (const id of ['ssh_brute', 'sandbox_guard']) {
      assert.equal(run.pickRewardCard(initial, id).deck.at(-1).defId, id);
    }
    const fight = atNode(initial, (node) => node.kind === 'battle');
    const won = { ...run.createBattleForCurrentNode(fight, 1), status: 'won' };
    const seen = new Set();
    for (let seed = 0; seed < 32; seed++) {
      const normal = run.applyBattleResult(fight, won, seed).rewardChoices;
      const elite = run.applyBattleResult({ ...fight, currentBattleElite: true }, won, seed).rewardChoices;
      assert.equal(normal.length, 3);
      assert.equal(new Set(elite).size, 3);
      assert.equal(CARD_DEFINITIONS[elite[0]].rarity, 'rare');
      normal.forEach((id) => seen.add(id));
      const bounty = run.resolveMysteryChoice(initial, 'dark_zero_day', 'buy_rare', seed);
      const boot = run.applyStartBonus({ ...initial, startBonusChoices: ['rare_card'] }, 'rare_card', seed);
      const ids = [...normal, ...elite, ...run.pickRewardPool(initial, seed), ...run.pickRarePool(initial, seed),
        bounty.discoveredCardId, boot.deck.at(-1).defId];
      assert.ok(ids.every((id) => canAcquireCard(id, loadoutId)));
    }
    for (const [id, def] of Object.entries(CARD_DEFINITIONS)) {
      if (!canAcquireCard(id, loadoutId)) assert.throws(() => run.pickRewardCard(initial, id), /入手できません/);
      if (def.affiliation === 'thermal' && loadoutId !== 'thermal_ops') assert.ok(!seen.has(id));
    }
    if (loadoutId === 'thermal_ops') {
      assert.ok([...seen].some((id) => CARD_DEFINITIONS[id].affiliation === 'thermal'));
    }
  }
  assert.equal(starterSignatures.size, ALL_LOADOUT_IDS.length);
  const tutorial = run.createTutorialTrialRun();
  assert.ok(tutorial.deck.every((card) => canAcquireCard(card.defId, tutorial.loadoutId)));
});

test('闇市では所属外の購入・変換を防ぎ、追加のカードサービスを1回だけ利用できる', () => {
  const { CARD_DEFINITIONS, canAcquireCard } = load(new URL('../src/game/deckbattle/cards.ts', import.meta.url));
  const { ALL_LOADOUT_IDS } = load(new URL('../src/game/deckbattle/roguelike.ts', import.meta.url));
  for (const loadoutId of ALL_LOADOUT_IDS) {
    const shop = { ...atNode(run.createRun({ loadoutId }), (node) => node.kind === 'shop'), reconCoins: 9 };
    const stock = run.pickShopCards(shop);
    assert.equal(stock.length, 3);
    assert.ok(stock.every((id) => canAcquireCard(id, loadoutId)));
    const foreign = Object.keys(CARD_DEFINITIONS).find((id) => !canAcquireCard(id, loadoutId));
    assert.throws(() => run.spendCoinShop(shop, { type: 'card', defId: foreign }), /販売対象外/);
    const bought = run.spendCoinShop(shop, { type: 'card', defId: stock[0] });
    assert.equal(bought.deck.at(-1).defId, stock[0]);
    assert.equal(bought.reconCoins, shop.reconCoins - run.SHOP_CARD_COST);
    assert.throws(() => run.spendCoinShop(bought, { type: 'transform', cardUid: shop.deck[0].uid }), /利用済み/);
    const target = shop.deck[0];
    const transformed = run.spendCoinShop(shop, { type: 'transform', cardUid: target.uid });
    const replacement = transformed.deck.at(-1);
    assert.equal(transformed.deck.length, shop.deck.length);
    assert.ok(!transformed.deck.some((card) => card.uid === target.uid));
    assert.ok(canAcquireCard(replacement.defId, loadoutId));
    assert.notEqual(replacement.defId, target.defId);
    assert.equal(replacement.level, 1);
    assert.equal(CARD_DEFINITIONS[replacement.defId].rarity, CARD_DEFINITIONS[target.defId].rarity);
  }
});

test('新カードは各所属6種で、全Lvと両方の進化形態を戦闘で使用できる', () => {
  const { OPERATOR_CARDS } = load(new URL('../src/game/deckbattle/operatorCards.ts', import.meta.url));
  const owner = { balanced: 'balanced', red: 'red_team', blue: 'blue_team', thermal: 'thermal_ops' };
  for (const [affiliation, loadoutId] of Object.entries(owner)) {
    const defs = Object.values(OPERATOR_CARDS).filter((card) => card.affiliation === affiliation);
    assert.equal(defs.length, 6);
    for (const def of defs) {
      assert.equal(def.branches.length, 2);
      const initial = run.createRun({ loadoutId });
      const withCard = run.pickRewardCard(initial, def.id);
      const uid = withCard.deck.at(-1).uid;
      const upgraded = run.applyRestAction(withCard, { type: 'upgrade', cardUid: uid }).run;
      assert.equal(upgraded.deck.at(-1).level, 2);
      const ready = run.applyRestAction(upgraded, { type: 'upgrade', cardUid: uid }).run;
      assert.ok(ready.pendingEvolutions.includes(uid));
      for (const card of [{ level: 1 }, { level: 2 }, ...def.branches.map((b) => ({ level: 3, branchId: b.id }))]) {
        let state = setup([{ defId: def.id, ...card }], ['argus']);
        state.player.block = 5;
        state.attacksThisTurn = 2;
        state.enemies[0].burn = { amount: 5, turns: 2 };
        assert.equal(battle.playCard(state, 'c1').accepted, true, def.id);
        if (card.branchId) {
          const next = run.chooseEvolution(ready, uid, card.branchId);
          assert.equal(next.deck.at(-1).branchId, card.branchId);
          assert.ok(!next.pendingEvolutions.includes(uid));
        }
      }
    }
  }
});

test('進化済みの旧デッキはそのまま使え、どのカードにも選べない進化先がない', () => {
  const { CARD_DEFINITIONS, canAcquireCard, getEvolutionBranches } = load(new URL('../src/game/deckbattle/cards.ts', import.meta.url));
  const { ALL_LOADOUT_IDS } = load(new URL('../src/game/deckbattle/roguelike.ts', import.meta.url));
  const initial = run.createRun();
  const card = { uid: 'legacy', defId: 'ddos', level: 3, xp: 5, branchId: 'ddos_overload' };
  const legacy = { ...atNode(initial, (node) => node.kind === 'battle'), deck: [card] };
  assert.equal(run.createBattleForCurrentNode(legacy, 7).cards.legacy.branchId, card.branchId);
  assert.equal(run.chooseEvolution(legacy, card.uid, card.branchId).deck[0].branchId, card.branchId);
  // 入手できるオペレーターなら、そのカードの進化先はすべて選べる(所属違いで選べない進化先を作らない)
  for (const def of Object.values(CARD_DEFINITIONS)) {
    for (const loadoutId of ALL_LOADOUT_IDS) {
      if (!canAcquireCard(def.id, loadoutId)) continue;
      assert.equal(getEvolutionBranches(def.id, loadoutId).length, def.branches.length, `${def.name} (${loadoutId})`);
    }
  }
});

test('過熱消費は残量まで、防御とダメージを変換し、帯域カードは同一ターンに再使用できない', () => {
  const vent = setup([{ defId: 'heat_sink' }], ['argus']);
  const effects = battle.getCardStats(vent.cards.c1).effects;
  const cap = effects.find((effect) => effect.type === 'consumeHeat').amount;
  vent.enemies[0].burn = { amount: cap + 1, turns: 2 };
  const vented = play(vent, 'c1');
  assert.equal(vented.player.block, effects.find((effect) => effect.type === 'block').amount + cap);
  // FWへの変換はウイルスを減らさない(毎ターンのダメージは残る)
  assert.equal(vented.enemies[0].burn.amount, cap + 1);
  assert.equal(vented.enemies[0].burn.turns, 2);
  const heat = setup([{ defId: 'thermal_siphon' }], ['argus']);
  heat.enemies[0].burn = { amount: 1, turns: 2 };
  const result = battle.playCard(heat, 'c1');
  assert.equal(result.attackFrames[0].damageKind, 'burn');
  assert.equal(result.state.enemies[0].burn, undefined);

  // 帯域の前借りは消去(2026-12-09)なので、引き直しても同じターンに戻ってこない
  const loop = setup([{ defId: 'burst_budget' }, { defId: 'port_scan' }], ['argus']);
  const first = play(loop, 'c1');
  const redrawn = play(first, 'c2');
  assert.ok(redrawn.exhausted.includes('c1'));
  assert.ok(!redrawn.hand.includes('c1'));
});

test('連撃の追撃条件は累計ヒット数でなく、そのターンに先に使った攻撃カード枚数を使う', () => {
  // 即時追撃(連撃フィニッシュの進化先)は「先に攻撃カードを1枚以上」で追撃する
  const state = setup([{ defId: 'rapid_entry' }, { defId: 'chain_finisher', level: 3, branchId: 'chain_finisher_quick' }], ['argus']);
  const followUp = battle.getCardStats(state.cards.c2).effects.find((effect) => effect.type === 'bonusAfterAttacks');
  assert.equal(followUp.attacks, 1);
  assert.equal(battle.playCard(state, 'c2').attackFrames.length, 1);
  const eligible = play(state, 'c1');
  assert.equal(eligible.attacksThisTurn, 1);
  const result = battle.playCard(eligible, 'c2');
  assert.equal(result.attackFrames.length, 2);
  assert.equal(result.attackFrames[0].enemies[0].hp - result.attackFrames[1].enemies[0].hp, followUp.amount);
  assert.equal(battle.endTurn(result.state).attacksThisTurn, 0);
});

const privilege = load(new URL('../src/game/deckbattle/privilege.ts', import.meta.url));

/** 権限昇格(レッドの開始レリック)を持った戦闘 */
function setupPrivilege(cards, enemyIds, hand) {
  const deck = cards.map((c, i) => ({ uid: `c${i + 1}`, level: 1, xp: 0, ...c }));
  const state = battle.createBattle({ deck, playerHp: 65, playerMaxHp: 65, enemyIds, seed: 1, relics: ['privilege_escalation'] });
  const s = JSON.parse(JSON.stringify(state));
  s.hand = hand ?? deck.slice(0, 4).map((c) => c.uid);
  s.drawPile = deck.map((c) => c.uid).filter((u) => !s.hand.includes(u));
  return s;
}

test('権限昇格:侵入の量で user$ → admin# → root# と段階が上がり、検知で1段下がる', () => {
  const { PRIVILEGE_ADMIN_AT: admin, PRIVILEGE_ROOT_AT: root } = privilege;
  assert.equal(privilege.privilegeTier(0), 'user');
  assert.equal(privilege.privilegeTier(admin - 1), 'user');
  assert.equal(privilege.privilegeTier(admin), 'admin');
  assert.equal(privilege.privilegeTier(root), 'root');
  assert.equal(privilege.addIntrusion(root - 1, 5), root, 'root# の量より多くはたまらない');
  assert.equal(privilege.demotePrivilege(root), admin, 'root# から下がると admin# の最低の量');
  assert.equal(privilege.demotePrivilege(root - 1), 0, 'admin# から下がると 0');
  assert.equal(privilege.demotePrivilege(admin - 1), 0, 'user$ でも途中の侵入は失う');
  assert.equal(privilege.privilegeGain('attack', false), privilege.PRIVILEGE_GAIN_ATTACK);
  assert.equal(privilege.privilegeGain('utility', true), privilege.PRIVILEGE_GAIN_SELF_DAMAGE, '攻撃でなくても HP を払えば増える');
  assert.equal(privilege.privilegeGain('attack', true), privilege.PRIVILEGE_GAIN_SELF_DAMAGE, '攻撃の分とは重ねない');
  assert.equal(privilege.privilegeGain('defense', false), 0);
  assert.equal(privilege.privilegeAttackBonus(undefined), 0, '権限昇格を持たなければ上乗せなし');
  assert.ok(privilege.PRIVILEGE_ATTACK_BONUS.root > privilege.PRIVILEGE_ATTACK_BONUS.admin);
});

test('権限昇格:レッドだけが持ち、ほかの初期ビルドや報酬には出ない', () => {
  assert.equal(rogue.LOADOUT_DEFINITIONS.red_team.relics.join(','), 'privilege_escalation');
  for (const id of ['balanced', 'blue_team', 'thermal_ops']) assert.ok(!rogue.LOADOUT_DEFINITIONS[id].relics.includes('privilege_escalation'));
  assert.ok(!relics.ALL_RELIC_IDS.includes('privilege_escalation'), '戦闘報酬や闇市の候補に入らない');
  assert.equal(setup([{ defId: 'ssh_brute' }], ['argus']).player.intrusion, undefined, '持たなければ侵入はない');
  assert.equal(setupPrivilege([{ defId: 'ssh_brute' }], ['argus']).player.intrusion, 0);
});

test('権限昇格:攻撃カードで侵入が増え、admin# 以上では攻撃カードのダメージが上乗せされる', () => {
  const state = setupPrivilege([{ defId: 'ssh_brute' }, { defId: 'ssh_brute' }, { defId: 'firewall' }], ['argus']);
  const afterAttack = play(state, 'c1');
  assert.equal(afterAttack.player.intrusion, privilege.PRIVILEGE_GAIN_ATTACK);
  assert.equal(play(state, 'c3').player.intrusion, 0, '防御カードでは増えない');

  // admin# の上乗せは「次の攻撃+N」と同じように1枚目のヒットに乗る
  const atAdmin = JSON.parse(JSON.stringify(state));
  atAdmin.player.intrusion = privilege.PRIVILEGE_ADMIN_AT;
  const plain = setup([{ defId: 'ssh_brute' }, { defId: 'ssh_brute' }, { defId: 'firewall' }], ['argus']);
  plain.modifiers.nextAttackBonus = privilege.PRIVILEGE_ATTACK_BONUS.admin;
  assert.equal(play(atAdmin, 'c1').enemies[0].hp, play(plain, 'c1').enemies[0].hp);

  const atRoot = JSON.parse(JSON.stringify(state));
  atRoot.player.intrusion = privilege.PRIVILEGE_ROOT_AT;
  plain.modifiers.nextAttackBonus = privilege.PRIVILEGE_ATTACK_BONUS.root;
  assert.equal(play(atRoot, 'c1').enemies[0].hp, play(plain, 'c1').enemies[0].hp);
});

test('権限昇格:HPを払うカードは侵入が多く増え、自分で払ったHPでは検知されない', () => {
  const state = setupPrivilege([{ defId: 'war_dialing' }, { defId: 'ssh_brute' }], ['argus']);
  const paid = play(state, 'c1');
  assert.ok(paid.player.hp < state.player.hp, 'ウォーダイヤリングは HP を払う');
  assert.equal(paid.player.intrusion, privilege.PRIVILEGE_GAIN_SELF_DAMAGE);
});

test('権限昇格:敵のターンにHPへダメージを受けると1段下がり、FWで防げば下がらない', () => {
  assert.equal(move('scanner_bot', 0).type, 'attack');
  const state = setupPrivilege([{ defId: 'ssh_brute' }], ['scanner_bot']);
  state.player.intrusion = privilege.PRIVILEGE_ROOT_AT;
  state.player.block = 0;
  const hit = battle.endTurn(state);
  assert.ok(hit.player.hp < state.player.hp);
  assert.equal(hit.player.intrusion, privilege.PRIVILEGE_ADMIN_AT);
  assert.equal(hit.privilegeDetectedTurn, hit.turn, '下がったターンは画面に DETECTED を出す');
  assert.match(hit.log.map((l) => l.message).join('\n'), /DETECTED/);

  const guarded = JSON.parse(JSON.stringify(state));
  guarded.player.block = 999;
  const safe = battle.endTurn(guarded);
  assert.equal(safe.player.hp, state.player.hp);
  assert.equal(safe.player.intrusion, privilege.PRIVILEGE_ROOT_AT);
  assert.equal(safe.privilegeDetectedTurn, undefined);
});

test('権限昇格:敵の「検知」でもHPが減らなくても1段下がる', () => {
  const detectIndex = ENEMY_DEFINITIONS.ids_sensor.pattern.findIndex((m) => m.type === 'detect');
  assert.ok(detectIndex >= 0);
  const state = setupPrivilege([{ defId: 'ssh_brute' }], ['ids_sensor']);
  state.enemies[0].moveIndex = detectIndex;
  state.player.intrusion = privilege.PRIVILEGE_ROOT_AT;
  state.player.block = 999;
  const next = battle.endTurn(state);
  assert.equal(next.player.hp, state.player.hp);
  assert.equal(next.player.intrusion, privilege.PRIVILEGE_ADMIN_AT);
});

test('権限昇格:「admin#以上なら」「root#なら」の追加ダメージは、その段階のときだけ出る', () => {
  const state = setupPrivilege([{ defId: 'chain_finisher' }, { defId: 'breach_window' }], ['argus']);
  state.player.energy = 9;
  const finisher = battle.getCardStats(state.cards.c1).effects.find((e) => e.type === 'bonusAtPrivilege');
  assert.equal(finisher.tier, 'admin');
  assert.equal(battle.playCard(state, 'c1').attackFrames.length, 1, 'user$ では追加なし');
  const admin = JSON.parse(JSON.stringify(state));
  admin.player.intrusion = privilege.PRIVILEGE_ADMIN_AT;
  const r = battle.playCard(admin, 'c1');
  assert.equal(r.attackFrames.length, 2);
  assert.equal(r.attackFrames[0].enemies[0].hp - r.attackFrames[1].enemies[0].hp, finisher.amount);
  assert.equal(battle.playCard(admin, 'c2').attackFrames.length, 1, '突破の窓は admin# では追加なし');
  admin.player.intrusion = privilege.PRIVILEGE_ROOT_AT;
  assert.equal(battle.playCard(admin, 'c2').attackFrames.length, 2, 'root# で追加');
});

const decoy = load(new URL('../src/game/deckbattle/decoy.ts', import.meta.url));

/** デコイシールド(ブルーの開始レリック)を持った戦闘 */
function setupDecoy(cards, enemyIds, hand) {
  const deck = cards.map((c, i) => ({ uid: `c${i + 1}`, level: 1, xp: 0, ...c }));
  const state = battle.createBattle({ deck, playerHp: 65, playerMaxHp: 65, enemyIds, seed: 1, relics: ['honeypot_kit'] });
  const s = JSON.parse(JSON.stringify(state));
  s.hand = hand ?? deck.slice(0, 4).map((c) => c.uid);
  s.drawPile = deck.map((c) => c.uid).filter((u) => !s.hand.includes(u));
  return s;
}

test('デコイシールド:出す・直す・攻撃を受ける・割れるの基本ルール', () => {
  let list = [];
  for (let i = 0; i < decoy.DECOY_MAX; i++) list = decoy.deployDecoy(list, 3 + i);
  assert.equal(list.length, decoy.DECOY_MAX);
  const full = decoy.deployDecoy(list, 99);
  assert.equal(full.length, decoy.DECOY_MAX, '最大枚数より増えない');
  assert.equal(full[0].maxHp, 99, '満杯なら、いちばん弱いデコイを新しいものに替える');
  assert.equal(decoy.deployDecoy(list, 1).map((d) => d.hp).join(','), list.map((d) => d.hp).join(','), '新しい方が弱ければ何もしない');
  assert.equal(decoy.repairDecoys([{ hp: 1, maxHp: 5 }], 99)[0].hp, 5, '回復は最大HPまで');

  const partial = decoy.hitDecoy([{ hp: 5, maxHp: 5 }, { hp: 4, maxHp: 4 }], 3);
  assert.equal(partial.absorbed, 3);
  assert.equal(partial.broken, null);
  assert.equal(partial.decoys[0].hp, 2);
  const broke = decoy.hitDecoy(partial.decoys, 10);
  assert.equal(broke.absorbed, 2, '受け止めるのは残りHPまで');
  assert.equal(broke.broken.maxHp, 5);
  assert.equal(broke.decoys.length, 1, '割れたデコイは消え、次のデコイが先頭になる');
  assert.equal(decoy.decoyTrapDamage(broke.broken), broke.broken.maxHp);
});

test('デコイシールド:ブルーだけが持ち、戦闘開始時にデコイが1枚出る', () => {
  assert.equal(rogue.LOADOUT_DEFINITIONS.blue_team.relics.join(','), 'honeypot_kit');
  for (const id of ['balanced', 'red_team', 'thermal_ops']) assert.ok(!rogue.LOADOUT_DEFINITIONS[id].relics.includes('honeypot_kit'));
  assert.ok(!relics.ALL_RELIC_IDS.includes('honeypot_kit'), '戦闘報酬や闇市の候補に入らない');
  assert.ok(relics.ALL_RELIC_IDS.includes('thorn_daemon'), '反撃デーモンは報酬のレリックとして残る');
  const s = setupDecoy([{ defId: 'ssh_brute' }], ['scanner_bot']);
  assert.equal(s.player.decoys.length, 1);
  assert.equal(s.player.decoys[0].hp, decoy.HONEYPOT_KIT_DECOY_HP);
  assert.equal(setup([{ defId: 'ssh_brute' }], ['scanner_bot']).player.decoys, undefined, 'ほかのキャラにはデコイがない');
});

test('デコイシールド:敵の攻撃は先頭のデコイが先に受け、デコイはターンをまたいで残る', () => {
  assert.equal(move('scanner_bot', 0).type, 'attack');
  const s = setupDecoy([{ defId: 'ssh_brute' }], ['scanner_bot'], []);
  s.player.decoys = [{ hp: 999, maxHp: 999 }];
  s.player.block = 50;
  const next = battle.endTurn(s);
  const attack = next.lastEnemyActions.find((e) => e.kind === 'attack');
  assert.equal(next.player.hp, s.player.hp, 'デコイが受けきれば HP は減らない');
  assert.equal(attack.blocked, 0, 'FW より先にデコイが受ける');
  assert.equal(attack.decoy, 999 - next.player.decoys[0].hp);
  assert.ok(attack.decoy > 0);
  assert.equal(next.player.decoys.length, 1, 'FW と違って、次のターンにも残る');
});

test('デコイシールド:割れると殴った敵に罠のダメージを返し、超えたぶんは自分に来る', () => {
  const s = setupDecoy([{ defId: 'ssh_brute' }], ['scanner_bot'], []);
  const trapped = { hp: 1, maxHp: 5 };
  s.player.decoys = [trapped];
  s.player.block = 0;
  const next = battle.endTurn(s);
  const attack = next.lastEnemyActions.find((e) => e.kind === 'attack');
  const trap = next.lastEnemyActions.find((e) => e.kind === 'retaliate');
  assert.equal(attack.decoy, trapped.hp);
  assert.equal(next.player.hp, s.player.hp - attack.damage);
  assert.ok(attack.damage > 0, 'デコイのHPを超えたぶんは自分に来る');
  assert.equal(trap.damage, decoy.decoyTrapDamage(trapped));
  assert.equal(s.enemies[0].hp - next.enemies[0].hp, decoy.decoyTrapDamage(trapped));
  assert.equal(next.player.decoys.length, 0);
});

test('デコイシールド:ハニーポット展開・反射障壁・能動型ハニーネットがデコイを出す・直す', () => {
  const s = setupDecoy([{ defId: 'honeypot' }, { defId: 'mirror_wall' }, { defId: 'active_honeypot' }], ['scanner_bot'], ['c1', 'c2', 'c3']);
  s.player.energy = 9;
  const deployed = play(s, 'c1');
  assert.equal(deployed.player.decoys.length, 2);
  assert.equal(deployed.player.decoys[1].maxHp, effectOf(s.cards.c1, 'deployDecoy').hp);

  deployed.player.decoys[0].hp = 1;
  const repaired = play(deployed, 'c2');
  const repair = effectOf(s.cards.c2, 'repairDecoy').amount;
  assert.equal(repaired.player.decoys[0].hp, Math.min(repaired.player.decoys[0].maxHp, 1 + repair));

  const [everyTurn, now] = battle.getCardStats(s.cards.c3).effects.filter((e) => e.type === 'deployDecoy');
  assert.equal(everyTurn.everyTurn, true);
  const installed = play(s, 'c3');
  assert.equal(installed.player.turnDecoyHp, everyTurn.hp);
  assert.equal(installed.player.decoys.length, 2);
  assert.equal(installed.player.decoys[1].maxHp, now.hp);
  // 攻撃してこない敵にして、ターン開始時に1枚増えることを確かめる
  const def = ENEMY_DEFINITIONS.scanner_bot;
  const saved = def.pattern;
  def.pattern = [{ type: 'block', amount: 1 }];
  try {
    const next = battle.endTurn(installed);
    assert.equal(next.player.decoys.length, 3);
    assert.equal(next.player.decoys[2].maxHp, everyTurn.hp);
  } finally {
    def.pattern = saved;
  }
});

const infection = load(new URL('../src/game/deckbattle/infection.ts', import.meta.url));

/** 指定したレリックを持った戦闘 */
function setupWithRelics(relicIds, cards, enemyIds, hand) {
  const deck = cards.map((c, i) => ({ uid: `c${i + 1}`, level: 1, xp: 0, ...c }));
  const state = battle.createBattle({ deck, playerHp: 65, playerMaxHp: 65, enemyIds, seed: 1, relics: relicIds });
  const s = JSON.parse(JSON.stringify(state));
  s.hand = hand ?? deck.slice(0, 4).map((c) => c.uid);
  s.drawPile = deck.map((c) => c.uid).filter((u) => !s.hand.includes(u));
  return s;
}

test('感染拡大:移る量・ウイルスの足し方・妨害の判定の基本ルール', () => {
  assert.equal(infection.outbreakSpread(5), Math.ceil(5 * infection.OUTBREAK_SPREAD_RATIO), '切り上げ');
  assert.equal(infection.outbreakSpread(0), 0);
  assert.deepEqual({ ...infection.addVirus({ amount: 2, turns: 1 }, 3, battle.BURN_TURNS) }, { amount: 5, turns: 1 }, 'もう持っている敵は残りターンを延ばさない');
  assert.deepEqual({ ...infection.addVirus(undefined, 3, battle.BURN_TURNS) }, { amount: 3, turns: battle.BURN_TURNS });
  assert.equal(infection.isDisrupted({ jammed: 1 }), true);
  assert.equal(infection.isDisrupted({ vulnerable: 2 }), true);
  assert.equal(infection.isDisrupted({}), false);
  assert.equal(infection.disruptionFw(2, 3), 6);
});

test('感染拡大:ウイルス工作員だけが持ち、初期デッキに妨害の守りが入る', () => {
  const ops = rogue.LOADOUT_DEFINITIONS.thermal_ops;
  assert.equal(ops.relics.join(','), 'outbreak_core');
  for (const id of ['balanced', 'red_team', 'blue_team']) assert.ok(!rogue.LOADOUT_DEFINITIONS[id].relics.includes('outbreak_core'));
  assert.ok(!relics.ALL_RELIC_IDS.includes('outbreak_core'), '戦闘報酬や闇市の候補に入らない');
  assert.ok(relics.ALL_RELIC_IDS.includes('thermal_core'), 'ウイルスコアは報酬のレリックとして残る');
  assert.ok(ops.deckIds.includes('packet_tamper'));
});

test('感染拡大:ウイルスを持った敵が倒れると、残りの敵全員にウイルスの半分が移る', () => {
  const s = setupWithRelics(['outbreak_core'], [{ defId: 'ssh_brute' }], ['argus', 'argus', 'argus'], ['c1']);
  const [fallen, a, b] = s.enemies;
  for (const enemy of s.enemies) delete enemy.burn; // 開始時に付くウイルスは消して比べる
  fallen.hp = 1;
  fallen.block = 0;
  fallen.burn = { amount: 5, turns: 2 };
  b.burn = { amount: 1, turns: 1 };
  const next = play(s, 'c1', fallen.uid);
  const spread = infection.outbreakSpread(fallen.burn.amount);
  assert.equal(next.enemies[0].hp, 0);
  assert.equal(next.enemies[1].burn.amount, spread);
  assert.equal(next.enemies[1].burn.turns, battle.BURN_TURNS);
  assert.equal(next.enemies[2].burn.amount, b.burn.amount + spread);
  assert.equal(next.enemies[2].burn.turns, b.burn.turns, '残りターンは延ばさない');
  assert.match(next.log.map((l) => l.message).join('\n'), /感染拡大/);
  assert.equal(a.burn, undefined);

  const plain = setupWithRelics(['thermal_core'], [{ defId: 'ssh_brute' }], ['argus', 'argus'], ['c1']);
  for (const enemy of plain.enemies) delete enemy.burn;
  plain.enemies[0].hp = 1;
  plain.enemies[0].block = 0;
  plain.enemies[0].burn = { amount: 5, turns: 2 };
  assert.equal(play(plain, 'c1', plain.enemies[0].uid).enemies[1].burn, undefined, 'ウイルスコアだけでは広がらない');
});

test('感染拡大コアは、ウイルスコアと同じく毎ターン敵全体にウイルスを付ける', () => {
  const s = setupWithRelics(['outbreak_core'], [{ defId: 'ssh_brute' }], ['argus'], []);
  const next = battle.endTurn(s);
  assert.ok(next.enemies[0].burn.amount >= relics.THERMAL_CORE_BURN);
});

test('攪乱プロトコル:妨害中の敵の数だけ、防御カードのFWが増える', () => {
  const s = setup([{ defId: 'disruption_protocol' }, { defId: 'firewall' }, { defId: 'firewall' }], ['argus', 'argus'], ['c1', 'c2', 'c3']);
  s.player.energy = 9;
  const per = effectOf(s.cards.c1, 'disruptionFw').amount;
  const base = effectOf(s.cards.c2, 'block').amount;
  const installed = play(s, 'c1');
  assert.equal(installed.player.disruptFw, per);
  const calm = play(installed, 'c2');
  assert.equal(calm.player.block, base, '妨害がかかっていなければ上乗せなし');
  calm.player.block = 0;
  calm.enemies[0].jammed = 1;
  calm.enemies[1].vulnerable = 1;
  const disrupted = play(calm, 'c3');
  assert.equal(disrupted.player.block, base + infection.disruptionFw(per, 2));
});

test('バッファ復元は捨て札のノイズを残し、最後の使用可能カードを回収する', () => {
  const state = setup([{ defId: 'buffer_restore' }, { defId: 'ssh_brute' }, { defId: 'noise' }], ['argus'], ['c1']);
  state.drawPile = [];
  state.discard = ['c2', 'c3'];
  const next = play(state, 'c1');
  assert.equal(next.hand.join(','), 'c2');
  assert.equal(next.discard.join(','), 'c3,c1');
});

test('ACT 1戦利品と進化からECHOへ進み、全回復・権限・ACT 2を一度だけ確定する', () => {
  const profile = load(new URL('../src/game/deckbattle/profile.ts', import.meta.url));
  const base = profile.loadDeckProfile();
  const start = { ...atNode(run.createRun({ securityLevel: 2 }), isKind('boss')), hp: 12 };
  const evolving = start.deck[0];
  start.deck[0] = { ...evolving, level: 2, xp: run.XP_TO_LV3 - 1 };
  const b = run.createBattleForCurrentNode(start, 11);
  const won = { ...b, status: 'won', enemies: b.enemies.map((enemy) => ({ ...enemy, hp: 0 })),
    usesThisBattle: { [evolving.uid]: 1 } };
  const checkpoint = load(new URL('../src/game/deckbattle/runCheckpoint.ts', import.meta.url));
  let saved;
  const storage = { setItem: (_, value) => { saved = value; }, getItem: () => saved };
  checkpoint.saveRunCheckpoint({ run: start, battle: won, view: { phase: 'battle' } }, storage);
  const restored = checkpoint.readRunCheckpoint(storage);
  assert.equal(restored.view.phase, 'battle');
  const result = run.applyBattleResult(restored.run, restored.battle, 12);
  let mid = result.run;
  assert.equal(profile.recordRunResult(base, mid), base);
  assert.throws(() => run.arriveAtEcho(mid, 22), /報酬処理/, '経験値を渡すまで進めない');
  mid = run.applyBattleXpReward(mid, evolving.uid).run;
  assert.throws(() => run.arriveAtEcho(mid, 22), /報酬処理/, '進化先を選ぶまで進めない');
  mid = run.chooseEvolution(mid, evolving.uid, 'ssh_rapid');
  assert.throws(() => run.moveToNode(mid, 'boss'), /ECHO/);
  assert.throws(() => run.applyBattleResult(mid, won, 12), /処理済み/);
  const reward = result.rewardChoices[0];
  mid = run.pickRewardCard(mid, reward);
  mid = run.arriveAtEcho(mid, 22);
  assert.equal(mid.hp, start.maxHp);
  assert.equal(mid.intermission.previousHp, start.hp);
  assert.equal(new Set(mid.intermission.choices).size, 3);
  assert.throws(() => run.arriveAtEcho(mid, 22), /報酬処理/);
  const choice = mid.intermission.choices[0];
  const accepted = run.selectEchoRelic(mid, choice);
  assert.throws(() => run.selectEchoRelic(accepted, choice), /1回/);
  const deep = run.enterDeepNetwork(accepted, 10);
  assert.throws(() => run.enterDeepNetwork(deep, 10), /権限/);
  assert.equal(deep.act, 2);
  assert.equal(deep.map.floorCount, start.map.floorCount);
  assert.ok(['nexus', 'leviathan', 'mirage'].includes(deep.map.nodes[deep.map.bossId].enemyIds[0]));
  assert.equal(deep.deck, accepted.deck);
  assert.equal(deep.deck.find((card) => card.uid === evolving.uid).branchId, 'ssh_rapid');
  assert.equal(deep.deck.at(-1).defId, reward);
  assert.equal(deep.tools, accepted.tools);
  assert.equal(deep.reconCoins, accepted.reconCoins);
  assert.equal(deep.securityLevel, accepted.securityLevel);
  assert.equal(deep.loadoutId, accepted.loadoutId);
  assert.ok(deep.relics.includes(choice));
  const boss = { ...deep, currentNodeId: deep.map.bossId };
  const cleared = run.applyBattleResult(boss, { ...run.createBattleForCurrentNode(boss, 7), status: 'won' }, 8).run;
  assert.equal(cleared.status, 'playing');
  assert.equal(cleared.intermission.fromAct, 2);
  assert.equal(profile.recordRunResult(base, cleared), base);
});

test('ECHOの権限6種類はメリットと負荷を戦闘に反映し、通常報酬からは出ない', () => {
  const relic = load(new URL('../src/game/deckbattle/relics.ts', import.meta.url));
  const baseline = atNode(run.createRun(), isScannerBattle);
  const withRelic = (id) => run.createBattleForCurrentNode({ ...baseline, relics: [id] }, 5);
  const normal = run.createBattleForCurrentNode(baseline, 5);
  assert.equal(relic.ECHO_RELIC_IDS.length, 6);
  assert.ok(relic.ALL_RELIC_IDS.every((id) => !id.startsWith('echo_')));
  const bandwidth = withRelic('echo_bandwidth');
  assert.equal(bandwidth.player.energy, normal.player.energy + 1);
  assert.equal(bandwidth.hand.length, normal.hand.length - 1);
  const analysis = withRelic('echo_analysis');
  const paid = analysis.hand.find((uid) => battle.getCardStats(analysis.cards[uid]).cost > 0);
  assert.equal(battle.getPlayCost(analysis, paid), battle.getCardStats(analysis.cards[paid]).cost - 1);
  assert.equal(analysis.cards[analysis.hand[0]].defId, 'noise');
  const overclock = withRelic('echo_overclock');
  assert.equal(overclock.player.energy, normal.player.energy + 2);
  assert.equal(battle.endTurn(overclock).player.hp, battle.endTurn(normal).player.hp - relic.ECHO_OVERCLOCK_HP);
  const compression = withRelic('echo_compression');
  assert.equal(compression.player.energy, normal.player.energy - 1);
  assert.equal(compression.hand.length, normal.hand.length + 2);
  const defense = withRelic('echo_defense');
  assert.equal(defense.player.block, normal.player.block + 6);
  const elite = { ...baseline, currentBattleElite: true, relics: ['echo_defense'] };
  assert.equal(run.applyBattleResult(elite, { ...defense, status: 'won' }, 8).coinsDropped, 0);
  const repair = run.selectEchoRelic({ ...baseline, hp: baseline.maxHp, intermission: {
    step: 'echo', choices: ['echo_repair'],
  } }, 'echo_repair');
  assert.equal(repair.maxHp, baseline.maxHp - relic.ECHO_HP_COST);
  const win = { ...normal, status: 'won', player: { ...normal.player, hp: 1 } };
  assert.equal(run.applyBattleResult({ ...repair, act: 2 }, win, 8).healed,
    Math.floor(repair.maxHp * run.battleWinHealRatio(repair.loadoutId)) + Math.floor(repair.maxHp * relic.ECHO_REPAIR_RATIO));
});

test('呪いは成長・変換・改造の対象外で、ノイズと違いデッキに残る', () => {
  const curses = load(new URL('../src/game/deckbattle/curses.ts', import.meta.url));
  const injections = load(new URL('../src/game/deckbattle/injections.ts', import.meta.url));
  const cards = load(new URL('../src/game/deckbattle/cards.ts', import.meta.url));
  const base = atNode(run.createRun(), isKind('shop'));
  assert.equal(Object.keys(curses.CURSES).length, 10);
  for (const id of Object.keys(curses.CURSES)) {
    const cursed = curses.acquireCurse(base, id);
    const instance = cursed.deck.at(-1);
    assert.equal(cards.canAcquireCard(id, base.loadoutId), false);
    assert.equal(injections.injectCard(cursed, instance.uid, 'fast'), cursed);
    assert.equal(run.applyRestAction(cursed, { type: 'upgrade', cardUid: instance.uid }).run, cursed);
    assert.throws(() => run.spendCoinShop(cursed, { type: 'transform', cardUid: instance.uid }), /呪い/);
    const state = setup([{ defId: id }, { defId: 'noise' }], ['scanner_bot']);
    assert.deepEqual(Array.from(battle.deckAfterBattle(state), (card) => card.defId), [id]);
    assert.equal(run.removeCardFromDeck(cursed, instance.uid).cursesRemoved, 1);
  }
});

test('呪いの手札・ターン終了・初期ドロー効果と封印取引を処理する', () => {
  const card = (defId) => ({ defId });
  const withCurses = setup([card('curse_backdoor'), card('memory_leak'), card('infected_file'),
    card('zero_day_infection')], ['scanner_bot']);
  const settled = battle.endTurn(withCurses);
  assert.equal(settled.metrics.curseDamage, 2);
  assert.equal(settled.metrics.statusDamage, 2);
  assert.equal(settled.player.energy, battle.ENERGY_PER_TURN - 1);
  assert.equal(settled.generatedPollution, 1);
  const attack = setup([card('ssh_brute'), card('surveillance_tag')], ['scanner_bot']);
  assert.equal(play(attack, 'c1').metrics.damage, battle.getCardStats(attack.cards.c1).effects[0].amount - 2);
  const guard = setup([card('firewall'), card('lost_privilege')], ['scanner_bot']);
  assert.equal(play(guard, 'c1').player.block, Math.floor(battle.getCardStats(guard.cards.c1).effects[0].amount * .75));
  const deck = [card('encryption_fault'), card('runaway_process')].map((item, index) =>
    ({ ...item, uid: String(index), level: 1, xp: 0 }));
  const opening = battle.createBattle({ deck, enemyIds: ['scanner_bot'], playerHp: 65, playerMaxHp: 65, seed: 2 });
  assert.equal(opening.hand[0], '0');
  assert.equal(opening.metrics.curseDamage, 2);
  const shop = atNode(run.createRun(), isKind('shop'));
  const offer = run.claimCursedOffer(shop);
  assert.equal(offer.cursesGained, 1);
  assert.equal(run.claimCursedOffer(JSON.parse(JSON.stringify(offer))).cursesGained, 1);
});

test('特殊状態異常の上限、持続、消費、浄化を処理する', () => {
  const { addStatus, STATUSES } = load(new URL('../src/game/deckbattle/statuses.ts', import.meta.url));
  assert.equal(Object.keys(STATUSES).length, 8);
  const conditions = addStatus(addStatus({}, 'erosion', 6, 3), 'erosion', 6, 1);
  assert.equal(conditions.erosion.amount, STATUSES.erosion.max);
  assert.equal(conditions.erosion.turns, 3);
  const state = setup([{ defId: 'purge_protocol' }, { defId: 'firewall' }, { defId: 'ssh_brute' }], ['scanner_bot']);
  state.player.conditions = { ...conditions, lockout: { amount: 1, turns: 1 }, collapse: { amount: 1, turns: 2 },
    inhibit: { amount: 1, turns: 2 }, tracking: { amount: 2, turns: 2 },
    delay: { amount: 2, turns: 2 }, disruption: { amount: 2, turns: 2 } };
  assert.equal(battle.getPlayCost(state, 'c1'), battle.getCardStats(state.cards.c1).cost + 1);
  const cleansed = play(state, 'c1');
  assert.equal(cleansed.player.conditions.erosion, undefined);
  assert.equal(cleansed.player.conditions.lockout, undefined);
  const cleanseCount = battle.getCardStats(state.cards.c1).effects.find((effect) => effect.type === 'cleanse').amount;
  assert.equal(cleansed.metrics.statusesCleansed, cleanseCount);
  const blocked = play(state, 'c2');
  assert.equal(blocked.player.block, Math.floor(battle.getCardStats(state.cards.c2).effects[0].amount * .65));
  const settled = battle.endTurn(blocked);
  assert.equal(settled.metrics.statusDamage, STATUSES.erosion.max + state.player.conditions.tracking.amount);
  assert.equal(settled.player.conditions.erosion.amount, STATUSES.erosion.max - 2);
  assert.equal(settled.player.conditions.collapse.turns, 1);
  assert.equal(settled.player.conditions.disruption, undefined);
  assert.ok(settled.player.energy >= 1);
});

test('状態異常の致死ダメージでは通常バックアップ、GENESISの順で1回ずつ復帰する', () => {
  let state = setup([{ defId: 'ssh_brute' }], ['zero_watcher']);
  state.player.hp = 1;
  state.player.conditions = { erosion: { amount: 8, turns: 4 } };
  assert.equal(battle.endTurn(state).status, 'lost');
  state.relics = ['genesis_backup', 'backup_core'];
  let recovered = battle.endTurn(state);
  assert.equal(recovered.relicActivations.backup_core, 1);
  assert.equal(recovered.relicActivations.genesis_backup, undefined);
  recovered.player.hp = 1;
  recovered.enemies[0].moveIndex = 0;
  recovered = battle.endTurn(recovered);
  assert.equal(recovered.relicActivations.genesis_backup, 1);
});

test('GENESISは全回復と3択を一度だけ確定し、保存後もデッキを零域へ引き継ぐ', () => {
  const { acquireCurse } = load(new URL('../src/game/deckbattle/curses.ts', import.meta.url));
  const checkpoint = load(new URL('../src/game/deckbattle/runCheckpoint.ts', import.meta.url));
  const genesis = load(new URL('../src/game/deckbattle/genesis.ts', import.meta.url));
  const base = run.createRun({ mapSeed: 82 });
  const deep = run.enterDeepNetwork({ ...base, intermission: { step: 'accepted' } });
  const act2Boss = atNode(acquireCurse(deep, 'corrupt_code'), isKind('boss'));
  act2Boss.deck[0] = { ...act2Boss.deck[0], injection: 'fast' };
  const prior = run.createBattleForCurrentNode(act2Boss, 7);
  const cleared = run.applyBattleResult(act2Boss, { ...prior, status: 'won', player: { ...prior.player, hp: 11 } }, 8).run;
  assert.equal(cleared.status, 'playing');
  assert.throws(() => run.arriveAtGenesis(cleared, 12), /報酬/, '経験値を渡すまで進めない');
  const clear = run.applyBattleXpReward(cleared, cleared.deck[2].uid).run;
  const encounter = run.arriveAtGenesis(clear, 12);
  assert.equal(encounter.hp, clear.maxHp);
  assert.equal(new Set(encounter.intermission.choices).size, 3);
  assert.equal(genesis.GENESIS_IDS.length, 8);
  assert.throws(() => run.arriveAtGenesis(encounter, 12), /報酬/);
  let saved;
  const storage = { getItem: () => saved, setItem: (_, value) => { saved = value; } };
  const proposed = { ...encounter, intermission: { ...encounter.intermission,
    choices: ['genesis_rebuild', 'genesis_purge', 'genesis_guard'] } };
  const accepted = run.chooseGenesisRight(proposed, 'genesis_rebuild');
  const modified = run.applyGenesisCard(accepted, accepted.deck[1].uid);
  assert.equal(run.applyGenesisCard(modified, modified.deck[1].uid), modified);
  checkpoint.saveRunCheckpoint({ run: modified, battle: prior, view: { phase: 'echo' } }, storage);
  const restored = checkpoint.readRunCheckpoint(storage).run;
  assert.equal(restored.intermission.remaining, 1);
  assert.equal(run.chooseGenesisRight(restored, 'genesis_purge'), restored);
  const zero = run.enterZeroCore(restored);
  assert.equal(zero.act, 3);
  assert.equal(zero.map.floorCount, 16);
  assert.equal(zero.deck[0].injection, 'fast');
  assert.equal(zero.deck[1].injection, 'defend');
  assert.equal(zero.deck.at(-1).defId, 'corrupt_code');
  assert.ok(zero.report.route.some((entry) => entry.kind === 'genesis' && entry.hp === zero.maxHp));
  assert.equal(run.getRunBoss(zero).id, run.getRunBoss(run.enterZeroCore(JSON.parse(JSON.stringify(restored)))).id);
  assert.ok(run.openDataCache(atNode(zero, isKind('cache'))).relics.length > zero.relics.length);
});

test('最終ボスのフェーズ・双体の勝利条件・汚染上限を処理する', () => {
  const boss = setup([{ defId: 'ssh_brute' }], ['omega']);
  const omega = ENEMY_DEFINITIONS.omega;
  boss.enemies[0].hp = Math.floor(omega.maxHp * omega.phase3.hpRatio) + 1;
  assert.equal(play(boss, 'c1').enemies[0].phase, 3);
  const twin = setup([{ defId: 'ssh_brute' }], ['paradox_alpha', 'paradox_beta']);
  twin.enemies[0].hp = 1;
  const survivor = play(twin, 'c1', twin.enemies[0].uid);
  assert.equal(survivor.status, 'playing');
  assert.equal(survivor.enemies[1].phase, 2);
  const abyss = setup([{ defId: 'ssh_brute' }], ['abyss']);
  abyss.generatedPollution = 7;
  abyss.enemies[0].moveIndex = ENEMY_DEFINITIONS.abyss.pattern.findIndex((move) => move.type === 'pollute');
  assert.equal(battle.endTurn(abyss).generatedPollution, 8);
});

test('過負荷はカードの追加発動を数えず、修復阻害は回復量に反映する', () => {
  const state = setup(Array.from({ length: 4 }, () => ({ defId: 'ssh_brute', injection: 'recurse' })), ['omega']);
  state.player.conditions = { overload: { amount: 4, turns: 2 }, inhibit: { amount: 1, turns: 2 } };
  state.player.energy = 20;
  const first = play(state, 'c1');
  assert.equal(first.metrics.statusDamage, undefined);
  assert.equal(first.playedThisTurn.length, 1);
  const final = play(play(play(first, 'c2'), 'c3'), 'c4');
  assert.equal(final.metrics.statusDamage, 4);
  final.tools = ['hotfix'];
  final.player.hp -= 15;
  assert.equal(battle.activateBattleTool(final, 0).state.player.hp - final.player.hp, 6);
});

test('GENESISの浄化・最大HPの代償・選択進化を独立して処理する', () => {
  const { acquireCurse } = load(new URL('../src/game/deckbattle/curses.ts', import.meta.url));
  const base = run.createRun();
  const eligible = acquireCurse({ ...base, act: 2, intermission: { fromAct: 2, step: 'echo',
    choices: ['genesis_guard', 'genesis_purge', 'genesis_evolve'] } }, 'memory_leak');
  const purged = run.chooseGenesisRight(eligible, 'genesis_purge');
  assert.equal(purged.deck.length, base.deck.length);
  assert.equal(purged.cursesRemoved, 1);
  assert.equal(purged.maxHp, base.maxHp + 7);
  const guard = run.chooseGenesisRight(eligible, 'genesis_guard');
  assert.equal(guard.hp, base.maxHp - 9);
  const choosing = run.chooseGenesisRight(eligible, 'genesis_evolve');
  const first = run.applyGenesisCard(choosing, choosing.deck[0].uid);
  const second = run.applyGenesisCard(first, first.deck[1].uid);
  assert.equal(second.pendingEvolutions.length, 2);
  assert.equal(second.intermission.remaining, 0);
  assert.throws(() => run.enterZeroCore(second), /進化/);
});

test('零域中枢は新規の20問を重複せずに出題する', () => {
  let current = { ...run.createRun(), act: 3 };
  const { ZERO_QUESTIONS } = load(new URL('../src/game/deckbattle/zeroQuestions.ts', import.meta.url));
  for (let index = 0; index < ZERO_QUESTIONS.length; index++) {
    const question = run.pickEventQuestion(current, 'patch', index);
    assert.ok(question.id.startsWith('zero-core-'));
    assert.equal(question.choices.filter((choice) => choice.isCorrect).length, 1);
    current = run.resolveEventQuiz(current, 'patch', question.id, true).run;
  }
  assert.equal(new Set(current.askedQuestionIds).size, 20);
});

test('隔離領域での除去と呪い検疫は保存後も一度だけ適用される', () => {
  const { acquireCurse } = load(new URL('../src/game/deckbattle/curses.ts', import.meta.url));
  const base = atNode(run.createRun(), isKind('mystery'));
  assert.ok(run.mysteryRestriction(base, 'quarantine_sector', 'hp'));
  const cursed = acquireCurse(base, 'data_destruction');
  const purged = run.resolveMysteryChoice(cursed, 'quarantine_sector', 'hp', 3).run;
  assert.equal(purged.cursesRemoved, 1);
  assert.equal(run.resolveMysteryChoice(JSON.parse(JSON.stringify(purged)), 'quarantine_sector', 'hp', 3).run.hp, purged.hp);
  const protectedRun = acquireCurse({ ...base, relics: ['curse_quarantine'] }, 'corrupt_code');
  assert.equal(protectedRun.deck.length, base.deck.length);
  assert.equal(acquireCurse(protectedRun, 'corrupt_code').cursesGained, 1);
});

test('最終クリア後の演出を復元でき、履歴へ一度だけ記録される', () => {
  const checkpoint = load(new URL('../src/game/deckbattle/runCheckpoint.ts', import.meta.url));
  const report = load(new URL('../src/game/deckbattle/operationReport.ts', import.meta.url));
  const initial = run.createRun({ startedAt: 100 });
  const zero = atNode(run.enterZeroCore({ ...initial, act: 2, intermission: { fromAct: 2, step: 'accepted' } }), isKind('boss'));
  const state = run.createBattleForCurrentNode(zero, 2);
  const won = { ...state, status: 'won', enemies: state.enemies.map((enemy) => ({ ...enemy, hp: 0 })) };
  const finished = run.applyBattleResult(zero, won, 3).run;
  assert.equal(finished.status, 'won');
  assert.ok(checkpoint.shouldKeepRunCheckpoint('ending', finished));
  let saved;
  const storage = { getItem: () => saved, setItem: (_, value) => { saved = value; } };
  checkpoint.saveRunCheckpoint({ run: finished, battle: won, view: { phase: 'ending' } }, storage);
  const restored = checkpoint.readRunCheckpoint(storage);
  assert.equal(run.getRunBoss(restored.run).id, run.getRunBoss(zero).id);
  const history = { getItem: () => history.data, setItem: (_, value) => { history.data = value; } };
  report.archiveRun(restored.run, 102, history);
  report.archiveRun(restored.run, 103, history);
  assert.equal(report.readRunHistory(history).length, 1);
});

test('深層の監視・支援・妨害・模倣が予告どおりに動作する', () => {
  const base = setup([{ defId: 'ssh_brute' }], ['watcher']);
  const watch = ENEMY_DEFINITIONS.watcher.pattern[0];
  const normal = battle.endTurn(base);
  const watched = battle.endTurn({ ...base, playedThisTurn: Array(watch.threshold).fill('c1') });
  assert.equal(normal.player.hp - watched.player.hp, watch.extra);

  const supported = setup([{ defId: 'ssh_brute' }], ['bulwark', 'repair_node']);
  const support = ENEMY_DEFINITIONS.repair_node.pattern[0];
  supported.enemies[0].hp -= support.heal + 1;
  const repaired = battle.endTurn(supported);
  assert.equal(repaired.enemies[0].hp - supported.enemies[0].hp, support.heal);
  assert.equal(repaired.enemies[0].attackBonus, support.buff);

  const interference = battle.endTurn(setup([{ defId: 'ssh_brute' }], ['null_process']));
  assert.equal(interference.cards[interference.hand[0]].defId, 'noise');

  const mirror = setup([{ defId: 'ssh_brute' }], ['mirror_daemon']);
  assert.ok(battle.endTurn(mirror).player.hp < mirror.player.hp);
  const shield = battle.endTurn({ ...mirror, attacksThisTurn: 1 });
  assert.equal(shield.player.hp, mirror.player.hp);
  assert.equal(shield.enemies[0].block, ENEMY_DEFINITIONS.mirror_daemon.pattern[0].block);
});

test('ACT 2は専用のクイズを重複せず出し、3種類のハプニングを使う', () => {
  const initial = run.createRun();
  let deep = run.enterDeepNetwork({ ...initial, intermission: { step: 'accepted' } }, 21);
  const ids = new Set();
  for (let i = 0; i < 15; i++) {
    const question = run.pickEventQuestion(deep, 'vuln_check', i);
    assert.ok(question.id.startsWith('deep-network-'));
    ids.add(question.id);
    deep = run.resolveEventQuiz(deep, 'vuln_check', question.id, true).run;
  }
  assert.equal(ids.size, 15);
  const events = new Set();
  for (let i = 0; i < 3; i++) {
    const event = run.pickMysteryEvent(deep, i);
    events.add(event);
    deep = run.resolveMysteryChoice(deep, event, 'leave', i).run;
  }
  assert.equal(events.size, 3);
});

test('NEXUSの召喚は1回だけ発生し、第三形態で予告が切り替わる', () => {
  const def = ENEMY_DEFINITIONS.nexus;
  const start = setup([{ defId: 'ssh_brute' }, { defId: 'ssh_brute' }], ['nexus']);
  start.enemies[0].hp = Math.floor(start.enemies[0].maxHp * def.phase2.hpRatio) + 1;
  const mid = play(start, 'c1');
  assert.equal(mid.enemies[0].phase, 2);
  assert.equal(mid.enemies[1].defId, def.summon);
  mid.enemies[0].hp = Math.floor(mid.enemies[0].maxHp * def.phase3.hpRatio) + 1;
  const last = play(mid, 'c2', mid.enemies[0].uid);
  assert.equal(last.enemies[0].phase, 3);
  assert.equal(last.enemies.length, 2);
  assert.equal(battle.getEnemyIntent(last.enemies[0]).amount, def.phase3.pattern[0].amount);
});

test('ACT 2のチェックポイントは選択済み権限を復元し、破損データを無視する', () => {
  const checkpoint = load(new URL('../src/game/deckbattle/runCheckpoint.ts', import.meta.url));
  let data;
  const storage = { setItem: (_, value) => { data = value; }, getItem: () => data, removeItem: () => { data = null; } };
  const initial = atNode(run.createRun(), isScannerBattle);
  const pending = run.arriveAtEcho({ ...initial, hp: 4, intermission: { step: 'cleared' } }, 23);
  const committed = run.selectEchoRelic(pending, pending.intermission.choices[0]);
  checkpoint.saveRunCheckpoint({ run: committed, battle: run.createBattleForCurrentNode(initial, 1), view: { phase: 'echo' } }, storage);
  const restored = checkpoint.readRunCheckpoint(storage);
  assert.equal(restored.run.intermission.step, 'accepted');
  assert.equal(restored.run.hp, committed.hp);
  assert.throws(() => run.selectEchoRelic(restored.run, committed.intermission.relicId), /1回/);
  checkpoint.saveRunCheckpoint({ ...restored, run: { ...committed, intermission: {
    ...committed.intermission, relicId: undefined,
  } } }, storage);
  assert.equal(checkpoint.readRunCheckpoint(storage), null);
  const resumed = run.enterDeepNetwork(restored.run, 1);
  checkpoint.saveRunCheckpoint({ ...restored, run: resumed, view: { phase: 'map' } }, storage);
  assert.equal(checkpoint.readRunCheckpoint(storage).run.act, 2);
  const seeded = run.enterDeepNetwork(restored.run);
  const repeated = run.enterDeepNetwork(JSON.parse(JSON.stringify(restored.run)));
  assert.equal(run.getRunBoss(seeded).id, run.getRunBoss(repeated).id);
  assert.equal(JSON.stringify(seeded.map), JSON.stringify(repeated.map));
  data = '{bad';
  assert.equal(checkpoint.readRunCheckpoint(storage), null);
});

test('Injection offers modify one card instance, survive growth, and cannot be claimed twice', () => {
  const { injectCard } = load(new URL('../src/game/deckbattle/injections.ts', import.meta.url));
  const initial = atNode(run.createRun(), isKind('shop'));
  const [first, second] = initial.deck;
  assert.equal(first.defId, second.defId);
  const modified = injectCard(initial, first.uid, 'fast');
  assert.equal(modified.deck[0].injection, 'fast');
  assert.equal(modified.deck[1].injection, undefined);
  assert.equal(injectCard(modified, first.uid, 'recurse'), modified);
  const ready = { ...modified, deck: [{ ...modified.deck[0], xp: run.XP_TO_LV3, level: 3 }, ...modified.deck.slice(1)],
    pendingEvolutions: [first.uid] };
  assert.equal(run.chooseEvolution(ready, first.uid, 'ssh_rapid').deck[0].injection, 'fast');
  const offer = run.injectionOffer(initial, 'shop');
  const card = initial.deck.find((item) => injectCard(initial, item.uid, offer) !== initial);
  const purchased = run.claimInjection(initial, 'shop', card.uid);
  assert.equal(purchased.deck.find((item) => item.uid === card.uid).injection, offer);
  assert.ok(purchased.reconCoins < initial.reconCoins);
  assert.equal(run.claimInjection(purchased, 'shop', second.uid), purchased);
});

test('Injected effects resolve with one-time triggers, a zero cost floor and battle-local discard rules', () => {
  const build = (injection) => setup([{ defId: 'ssh_brute', injection }], ['scanner_bot']);
  const damage = (id) => {
    const before = build(id);
    return play(before, 'c1').metrics.damage;
  };
  const baseDamage = damage(undefined);
  assert.equal(damage('amplify'), Math.ceil(baseDamage * 1.25));
  assert.equal(damage('recurse'), baseDamage * 2);
  const once = play(build('recurse'), 'c1');
  assert.equal(play(battle.endTurn(once), 'c1').metrics.damage, baseDamage * 3);
  const overload = play(build('overload'), 'c1');
  assert.equal(overload.metrics.damage, Math.ceil(baseDamage * 1.5));
  assert.ok(!battle.endTurn(overload).hand.includes('c1'));
  const discounted = build('fast');
  discounted.modifiers.nextCardDiscount = battle.getCardStats(discounted.cards.c1).cost + 1;
  assert.equal(battle.getPlayCost(discounted, 'c1'), 0);
  assert.equal(play(build('defend'), 'c1').player.block, 3);
  assert.ok(battle.endTurn(build('retain')).hand.includes('c1'));
  assert.equal(battle.endTurn(build('residual')).metrics.fw, 2);
  assert.equal(play(build('expose'), 'c1').enemies[0].vulnerable, 1);
  assert.equal(battle.endTurn(play(build('delay'), 'c1')).player.energy, battle.ENERGY_PER_TURN + 1);
  const injured = build('repair');
  injured.player.hp -= 8;
  assert.equal(play(injured, 'c1').metrics.healed, 2);
  const draw = setup([{ defId: 'ssh_brute', injection: 'retrieve' }, { defId: 'ssh_brute' }], ['scanner_bot'], ['c1']);
  assert.ok(play(draw, 'c1').hand.includes('c2'));
  const deck = Array.from({ length: battle.DRAW_PER_TURN + 1 }, (_, index) => ({
    uid: String(index), defId: 'ssh_brute', level: 1, xp: 0, injection: index === 0 ? 'force' : undefined,
  }));
  const forced = battle.createBattle({ deck, playerHp: 65, playerMaxHp: 65, seed: 3, enemyIds: ['scanner_bot'] });
  assert.ok(forced.hand.includes('0'));
});

test('Both acts award a single data cache, and owned relics are excluded from the weighted pool', () => {
  const relics = load(new URL('../src/game/deckbattle/relics.ts', import.meta.url));
  const { CACHE_RELICS } = load(new URL('../src/game/deckbattle/cacheRelics.ts', import.meta.url));
  assert.equal(Object.keys(CACHE_RELICS).length, 20);
  const base = run.createRun();
  const deep = run.enterDeepNetwork({ ...base, intermission: { step: 'accepted' } }, 22);
  for (const current of [base, deep]) {
    const cached = atNode(current, isKind('cache'));
    assert.deepEqual([...new Set(Object.values(cached.map.nodes).filter(isKind('cache')).map((node) => node.floor))], [10]);
    const open = run.openDataCache(cached);
    assert.equal(open.relics.length, cached.relics.length + 1);
    assert.equal(run.openDataCache(JSON.parse(JSON.stringify(open))).relics.length, open.relics.length);
    assert.ok(!open.relics.includes(run.pickAvailableRelic(open, 18)));
    assert.equal(run.pickAvailableRelic({ ...open, relics: relics.ALL_RELIC_IDS }, 18), null);
  }
});

test('Relic triggers and backup usage persist across battle checkpoint reload and the next fight', () => {
  const initial = { ...atNode(run.createRun(), isScannerBattle), hp: 1,
    relics: ['boot_shield', 'reserve_cell', 'fast_cache', 'backup_core'] };
  const start = run.createBattleForCurrentNode(initial, 42);
  assert.equal(start.player.block, 6);
  assert.equal(start.player.energy, battle.ENERGY_PER_TURN + 1);
  assert.equal(start.hand.length, battle.DRAW_PER_TURN + 1);
  // 開始時のFWで攻撃を防ぎきらないよう、FWを外してから敵の攻撃を受ける
  const saved = JSON.parse(JSON.stringify(battle.endTurn({ ...start, player: { ...start.player, block: 0 } })));
  assert.equal(saved.relicActivations.backup_core, 1);
  assert.equal(saved.relicActivations.boot_shield, 1);
  assert.ok(saved.player.hp > 0);
  const result = run.applyBattleResult(initial, { ...saved, status: 'won' }, 14).run;
  assert.equal(result.backupUsed, true);
  assert.ok(!run.createBattleForCurrentNode(result, 43).relics.includes('backup_core'));
  assert.throws(() => run.applyBattleResult(result, { ...saved, status: 'won' }, 14), /処理済み/);
});

test('LEVIATHAN regenerates, and MIRAGE changes its response with the turn card mix', () => {
  const leviathan = setup([{ defId: 'ssh_brute' }], ['leviathan']);
  const definition = ENEMY_DEFINITIONS.leviathan;
  leviathan.enemies[0].moveIndex = definition.pattern.findIndex((entry) => entry.type === 'regenerate');
  const healing = battle.getEnemyIntent(leviathan.enemies[0]).amount;
  leviathan.enemies[0].hp -= healing * 2;
  assert.equal(battle.endTurn(leviathan).enemies[0].hp, leviathan.enemies[0].hp + healing);
  const mirage = setup([{ defId: 'ssh_brute' }], ['mirage']);
  const intent = battle.getEnemyIntent(mirage.enemies[0]);
  assert.equal(battle.endTurn(mirage).metrics.received, intent.amount);
  const adapted = battle.endTurn({ ...mirage, attacksThisTurn: 1 });
  assert.equal(adapted.enemies[0].block, intent.block);
  assert.equal(adapted.metrics.received, 0);
});

test('Operation reports archive both outcomes, preserve modified cards, and calculate answered categories', () => {
  const report = load(new URL('../src/game/deckbattle/operationReport.ts', import.meta.url));
  const questions = load(new URL('../src/game/deckbattle/deepQuestions.ts', import.meta.url)).DEEP_QUESTIONS;
  const first = questions[0];
  const runState = atNode(run.createRun({ mapSeed: 14, startedAt: 15 }), isScannerBattle);
  runState.deck[0].injection = 'amplify';
  const answered = report.recordQuiz(report.recordQuiz(runState, first, true), first, false);
  const summary = report.quizSummary(answered.report.quizzes);
  assert.equal(summary.correct, 1);
  assert.equal(summary.total, 2);
  assert.equal(summary.byCategory.size, 1);
  const state = play(setup([{ defId: 'ssh_brute' }], ['scanner_bot']), 'c1');
  const finished = run.applyBattleResult(answered, { ...state, status: 'lost' }, 7).run;
  assert.equal(finished.report.battles[0].metrics.damage, state.metrics.damage);
  assert.equal(finished.report.battles[0].metrics.cards.c1.plays, 1);
  let serialized;
  const storage = { setItem: (_, value) => { serialized = value; }, getItem: () => serialized };
  report.archiveRun(finished, 16, storage);
  report.archiveRun(finished, 16, storage);
  report.archiveRun({ ...finished, status: 'won', report: { ...finished.report, startedAt: 17 } }, 18, storage);
  const history = report.readRunHistory(storage);
  assert.equal(history.length, 2);
  assert.equal(history[0].run.status, 'won');
  assert.equal(history[1].run.status, 'lost');
  assert.equal(history[1].run.deck[0].injection, 'amplify');
});

test('終わったラン(勝ち・負け)と準備画面では、自動保存を残さない', () => {
  const checkpoint = load(new URL('../src/game/deckbattle/runCheckpoint.ts', import.meta.url));
  const playing = run.createRun();
  assert.equal(checkpoint.shouldKeepRunCheckpoint('map', playing), true);
  assert.equal(checkpoint.shouldKeepRunCheckpoint('battle', playing), true);
  assert.equal(checkpoint.shouldKeepRunCheckpoint('setup', playing), false);
  assert.equal(checkpoint.shouldKeepRunCheckpoint('run_result', { ...playing, status: 'won' }), false);
  assert.equal(checkpoint.shouldKeepRunCheckpoint('run_result', { ...playing, status: 'lost' }), false);
});

test('メニューのリタイアは負けとして戦績に記録される(チュートリアルは記録しない)', () => {
  const profileMod = load(new URL('../src/game/deckbattle/profile.ts', import.meta.url));
  const empty = profileMod.loadDeckProfile({ getItem: () => null, setItem: () => {} });
  const abandoned = run.abandonRun(run.createRun());
  assert.equal(abandoned.status, 'lost');
  const after = profileMod.recordRunResult(empty, abandoned);
  assert.equal(after.stats.runsPlayed, 1);
  assert.equal(after.stats.runsWon, 0);
  // 終わったランはそのまま(勝ったランを負けにしない)
  const won = { ...run.createRun(), status: 'won' };
  assert.equal(run.abandonRun(won).status, 'won');
  // チュートリアルは数えない
  const tutorial = run.abandonRun(run.createTutorialTrialRun());
  assert.equal(profileMod.recordRunResult(empty, tutorial).stats.runsPlayed, 0);
});

test('条件で変わる敵の予告(WATCHER・MIRROR)は、実際の行動と一致する', () => {
  const cards = [{ defId: 'ssh_brute' }, { defId: 'ssh_brute' }, { defId: 'firewall' }, { defId: 'firewall' }, { defId: 'port_scan' }];
  const attacksBy = (state, uid) => state.lastEnemyActions.filter((a) => a.kind === 'attack' && a.enemyUid === uid).length;

  // WATCHER:使った枚数がしきい値に届くと追加攻撃
  const watchMove = move('watcher', 0);
  assert.equal(watchMove.type, 'watch');
  for (const played of [watchMove.threshold - 1, watchMove.threshold]) {
    const s = setup(cards, ['watcher'], []);
    s.playedThisTurn = ['c1', 'c2', 'c3', 'c4', 'c5'].slice(0, played);
    const prediction = battle.predictConditionalMove(s, battle.getEnemyIntent(s.enemies[0]));
    assert.equal(prediction.triggers, played >= watchMove.threshold);
    const after = battle.endTurn(s);
    assert.equal(attacksBy(after, s.enemies[0].uid), prediction.triggers ? 2 : 1, `${played}枚`);
  }

  // MIRROR:攻撃カードが防御カードより多いと FW、それ以外は攻撃
  const mirrorMove = move('mirror_daemon', 0);
  assert.equal(mirrorMove.type, 'mirror');
  for (const [attacks, defenses] of [[2, 1], [1, 1], [0, 2]]) {
    const s = setup(cards, ['mirror_daemon'], []);
    s.attacksThisTurn = attacks;
    s.playedThisTurn = [...['c1', 'c2'].slice(0, attacks), ...['c3', 'c4'].slice(0, defenses)];
    const prediction = battle.predictConditionalMove(s, battle.getEnemyIntent(s.enemies[0]));
    assert.equal(prediction.enemyBlocks, attacks > defenses);
    const after = battle.endTurn(s);
    assert.equal(attacksBy(after, s.enemies[0].uid), prediction.enemyBlocks ? 0 : 1, `攻撃${attacks}・防御${defenses}`);
  }

  // 条件のない行動は予告をそのまま使う
  const plain = setup(cards, ['scanner_bot'], []);
  assert.equal(battle.predictConditionalMove(plain, battle.getEnemyIntent(plain.enemies[0])), null);
});

test('ランの敵は ACT_ENEMY_SCALE の分だけ最大HPと攻撃が変わり、ACT 2・ACT 3 ほど強い', () => {
  const [id, attack] = Object.entries(ENEMY_DEFINITIONS)
    .map(([key, def]) => [key, def.pattern[0]])
    .find(([, first]) => first.type === 'attack' && !(first.hits > 1));
  const deck = run.createRun({ mapSeed: 1 }).deck;
  const make = (act, securityLevel = 0) =>
    battle.createBattle({ deck, playerHp: 50, playerMaxHp: 50, enemyIds: [id], seed: 1, act, securityLevel }).enemies[0];

  assert.ok(rogue.ACT_ENEMY_SCALE[1].hp < rogue.ACT_ENEMY_SCALE[2].hp && rogue.ACT_ENEMY_SCALE[2].hp <= rogue.ACT_ENEMY_SCALE[3].hp);
  assert.ok(rogue.ACT_ENEMY_SCALE[1].attack < rogue.ACT_ENEMY_SCALE[2].attack && rogue.ACT_ENEMY_SCALE[2].attack <= rogue.ACT_ENEMY_SCALE[3].attack);
  for (const act of [1, 2, 3]) {
    const scale = rogue.ACT_ENEMY_SCALE[act];
    const enemy = make(act);
    assert.equal(enemy.maxHp, Math.round(hp(id) * scale.hp));
    assert.equal(battle.getEnemyIntent(enemy).amount, Math.round(attack.amount * scale.attack));
    // 高難度の倍率・上乗せは、ACTの倍率をかけたあとに重ねる
    const hard = make(act, 2);
    const sec = rogue.SECURITY_SCALE[2];
    assert.equal(hard.maxHp, Math.round(Math.round(hp(id) * scale.hp) * sec.enemyHp));
    assert.equal(battle.getEnemyIntent(hard).amount, Math.round(attack.amount * scale.attack * sec.enemyAttack) + sec.attackBonus);
  }
  // ACTを渡さない呼び出し(テストなど)は、敵の定義の値そのまま
  const legacy = battle.createBattle({ deck, playerHp: 50, playerMaxHp: 50, enemyIds: [id], seed: 1 }).enemies[0];
  assert.equal(legacy.maxHp, hp(id));
  assert.equal(battle.getEnemyIntent(legacy).amount, attack.amount);
});

test('ランの戦闘は、今いるACTの強さで作られる', () => {
  const base = run.createRun({ mapSeed: 3 });
  const node = Object.values(base.map.nodes).find((item) => item.kind === 'battle' && item.enemyIds?.length);
  const at = (act) => run.createBattleForCurrentNode({ ...base, act, currentNodeId: node.id }, 1).enemies[0];
  for (const act of [1, 2, 3]) assert.equal(at(act).maxHp, Math.round(hp(node.enemyIds[0]) * rogue.ACT_ENEMY_SCALE[act].hp));
});

test('16種のアーキタイプ専用カードは各所属に4枚ずつ配分され全レベル・進化分岐で発動できる', () => {
  const cardsMod = load(new URL('../src/game/deckbattle/cards.ts', import.meta.url));
  const { ARCHETYPE_CARDS } = load(new URL('../src/game/deckbattle/archetypeCards.ts', import.meta.url));
  const byAff = { balanced: [], red: [], blue: [], thermal: [] };
  const loadoutByAff = { balanced: 'balanced', red: 'red_team', blue: 'blue_team', thermal: 'thermal_ops' };
  for (const def of Object.values(ARCHETYPE_CARDS)) {
    byAff[def.affiliation].push(def);
    assert.equal(cardsMod.CARD_DEFINITIONS[def.id], def);
    assert.equal(cardsMod.canAcquireCard(def.id, loadoutByAff[def.affiliation]), true);
    assert.equal(def.branches.length, def.rarity === 'rare' ? 3 : 2);
  }
  for (const [aff, defs] of Object.entries(byAff)) {
    assert.equal(defs.length, 4, `${aff} は4種`);
    assert.equal(defs.filter((d) => d.rarity === 'common').length, 1);
    assert.equal(defs.filter((d) => d.rarity === 'uncommon').length, 2);
    assert.equal(defs.filter((d) => d.rarity === 'rare').length, 1);
  }
  for (const def of Object.values(ARCHETYPE_CARDS)) {
    const specs = [
      { defId: def.id, level: 1 },
      { defId: def.id, level: 2 },
      ...def.branches.map((b) => ({ defId: def.id, level: 3, branchId: b.id })),
    ];
    for (const spec of specs) {
      const s = setup([spec, { defId: 'ssh_brute' }], ['argus', 'ids_sensor'], ['c1']);
      s.player.energy = 10;
      s.player.hp = Math.max(10, s.player.maxHp - 20);
      s.player.retaliate = 6;
      s.player.turnBlockBonus = 4;
      s.enemies[0].burn = { amount: 6, turns: 3 };
      s.enemies[0].jammed = 1;
      s.enemies[1].burn = { amount: 4, turns: 3 };
      s.discard = ['c2'];
      s.drawPile = [];
      const target = battle.cardNeedsTarget(battle.getCardStats(s.cards.c1)) ? s.enemies[0].uid : undefined;
      const after = play(s, 'c1', target);
      assert.equal(after.usesThisBattle.c1, 1, `${def.id} L${spec.level} ${spec.branchId ?? ''}`);
    }
  }
});

test('アーキタイプ用の8種の新規効果とインストール除外・攻撃加算重複防止が仕様どおり動く', () => {
  // burnAll / multiplyBurn (cap) / turnBurnAll / turnRetaliate / exhaust
  const pandemic = setup([{ defId: 'worm_broadcast' }, { defId: 'mutation_catalyst' }, { defId: 'zero_day_pandemic' }], ['argus', 'ids_sensor'], ['c1', 'c2', 'c3']);
  pandemic.player.energy = 10;
  const wormBurn = battle.getCardStats(pandemic.cards.c1).effects.find((e) => e.type === 'burnAll').amount;
  const afterWorm = play(pandemic, 'c1');
  assert.equal(afterWorm.enemies[0].burn.amount, wormBurn);
  assert.equal(afterWorm.enemies[1].burn.amount, wormBurn);

  afterWorm.enemies[0].burn = { amount: 30, turns: 3 };
  const multEff = battle.getCardStats(afterWorm.cards.c2).effects.find((e) => e.type === 'multiplyBurn');
  const afterMult = play(afterWorm, 'c2', afterWorm.enemies[0].uid);
  assert.equal(afterMult.enemies[0].burn.amount, 30 + multEff.cap);

  // exhaust: true のインストールカードは discard に入らず、非 exhaust 分岐 (hv_mirror) は discard に入る
  const zdpTurnBurn = battle.getCardStats(afterMult.cards.c3).effects.find((e) => e.type === 'persistent').amount;
  const afterZdp = play(afterMult, 'c3');
  assert.ok(!afterZdp.discard.includes('c3'));
  assert.equal(battle.getDaemonScore(afterZdp.player), zdpTurnBurn);
  const mirror = setup([{ defId: 'root_hypervisor', level: 3, branchId: 'hv_mirror' }, { defId: 'ssh_brute' }], ['argus'], ['c1']);
  mirror.drawPile = [];
  mirror.discard = ['c2'];
  const afterMirror = play(mirror, 'c1');
  assert.ok(afterMirror.discard.includes('c1'));
  assert.ok(afterMirror.hand.includes('c2'));

  // turnRetaliate と turnBurnAll はターン開始時に自動発動する
  const turnEnv = setup([{ defId: 'active_honeypot', level: 3, branchId: 'ah_needle' }, { defId: 'zero_day_pandemic' }], ['scanner_bot', 'ids_sensor'], ['c1', 'c2']);
  const honeyRet = battle.getCardStats(turnEnv.cards.c1).effects.find((e) => e.type === 'persistent' && e.stat === 'turnRetaliate').amount;
  const zdpBurn = battle.getCardStats(turnEnv.cards.c2).effects.find((e) => e.type === 'persistent' && e.stat === 'turnBurnAll').amount;
  const afterH = play(play(turnEnv, 'c1'), 'c2');
  const nextTurn = battle.endTurn(afterH);
  assert.equal(nextTurn.player.retaliate, honeyRet);
  assert.ok(nextTurn.enemies.every((e) => e.hp <= 0 || e.burn.amount >= zdpBurn));

  // retaliateBurst: consume=false は反撃を維持し、consume=true は 0 にする
  const retTest = setup([
    { defId: 'counter_discharge' },
    { defId: 'counter_discharge', level: 3, branchId: 'cd_overcharge' },
  ], ['argus'], ['c1', 'c2']);
  retTest.player.retaliate = 10;
  const cd1Gain = battle.getCardStats(retTest.cards.c1).effects.find((e) => e.type === 'retaliate').amount;
  const afterCd1 = play(retTest, 'c1', retTest.enemies[0].uid);
  assert.equal(afterCd1.player.retaliate, 10 + cd1Gain);
  assert.equal(afterCd1.enemies[0].hp, hp('argus') - (10 + cd1Gain));
  const afterCd2 = play(afterCd1, 'c2', afterCd1.enemies[0].uid);
  assert.equal(afterCd2.player.retaliate, 0);

  // debuffScaleDamage / missingHpScaleDamage (cap) / drainDamage / playedThisTurnScale
  const scales = setup([
    { defId: 'zero_trust_audit' },
    { defId: 'desperate_breach' },
    { defId: 'crimson_siphon' },
    { defId: 'pipeline_loop' },
  ], ['hydra_net'], ['c1', 'c2', 'c3', 'c4']);
  scales.player.energy = 10;
  scales.player.hp = 15; // missing 50
  scales.enemies[0].burn = { amount: 3, turns: 3 };
  scales.enemies[0].vulnerable = 2;
  const ztaHit = battle.getCardStats(scales.cards.c1).effects.find((e) => e.type === 'damage').amount;
  const ztaScale = battle.getCardStats(scales.cards.c1).effects.find((e) => e.type === 'debuffScaleDamage').perType;
  const s1 = play(scales, 'c1', scales.enemies[0].uid); // adds jammed as 3rd after scale; had burn+vuln=2 types at scale check!
  assert.equal(s1.enemies[0].hp, hp('hydra_net') - Math.floor(ztaHit * 1.5) - Math.floor(2 * ztaScale * 1.5));

  s1.enemies[0].vulnerable = 0;
  const dbHit = battle.getCardStats(s1.cards.c2).effects.find((e) => e.type === 'damage').amount;
  const dbCap = battle.getCardStats(s1.cards.c2).effects.find((e) => e.type === 'missingHpScaleDamage').cap;
  const s2 = play(s1, 'c2', s1.enemies[0].uid);
  assert.equal(s1.enemies[0].hp - s2.enemies[0].hp, dbHit + dbCap);

  const csEff = battle.getCardStats(s2.cards.c3).effects.find((e) => e.type === 'drainDamage');
  const s3 = play(s2, 'c3', s2.enemies[0].uid);
  assert.equal(s3.player.hp - s2.player.hp, Math.floor(csEff.amount * csEff.healRatio));

  const plHit = battle.getCardStats(s3.cards.c4).effects.find((e) => e.type === 'damage').amount;
  const plPer = battle.getCardStats(s3.cards.c4).effects.find((e) => e.type === 'playedThisTurnScale').perCard;
  const s4 = play(s3, 'c4', s3.enemies[0].uid);
  assert.equal(s3.enemies[0].hp - s4.enemies[0].hp, plHit + 3 * plPer);

  // daemonScale 上限と、基本ダメージ+スケール混在カードで nextAttackBonus が二重加算されないこと
  const orch = setup([{ defId: 'daemon_orchestrator' }], ['argus'], ['c1']);
  orch.player.turnBlockBonus = 40;
  orch.modifiers.nextAttackBonus = 5;
  const orchHit = battle.getCardStats(orch.cards.c1).effects.find((e) => e.type === 'damage').amount;
  const orchCap = battle.getCardStats(orch.cards.c1).effects.find((e) => e.type === 'daemonScale').cap;
  const afterOrch = play(orch, 'c1', orch.enemies[0].uid);
  assert.equal(hp('argus') - afterOrch.enemies[0].hp, orchHit + orchCap + 5);

  const pureScale = setup([{ defId: 'parasite_trojan' }], ['argus'], ['c1']);
  pureScale.enemies[0].jammed = 2;
  pureScale.modifiers.nextAttackBonus = 5;
  const ptPer = battle.getCardStats(pureScale.cards.c1).effects.find((e) => e.type === 'debuffScaleDamage').perType;
  const afterPt = play(pureScale, 'c1', pureScale.enemies[0].uid);
  assert.equal(hp('argus') - afterPt.enemies[0].hp, 2 * ptPer + 5);
});

test('戦闘報酬ピック(pickRewardPool)は各オペレーターで毎回1枚以上の専用カードを提示する', () => {
  const cardsMod = load(new URL('../src/game/deckbattle/cards.ts', import.meta.url));
  for (const loadoutId of rogue.ALL_LOADOUT_IDS) {
    const r = run.createRun({ loadoutId, mapSeed: 11 });
    for (let seed = 1; seed <= 20; seed++) {
      const pool = run.pickRewardPool(r, seed, 3);
      assert.equal(pool.length, 3);
      assert.ok(
        pool.some((id) => {
          const aff = cardsMod.CARD_DEFINITIONS[id].affiliation;
          return aff !== 'common' && aff !== 'colorless';
        }),
        `${loadoutId} seed=${seed} の報酬に専用枠が含まれる`,
      );
    }
  }
});

const { cacheAct, showsBattleBackground } = load(new URL('../src/components/DeckBattle/stageBackground.ts', import.meta.url));

test('only battle and its reward or evolution overlays use the combat background', () => {
  for (const phase of ['battle', 'post_battle', 'reward', 'evolve']) {
    assert.equal(showsBattleBackground(phase, 'post_battle'), true);
  }
  for (const phase of ['setup', 'map', 'start_bonus', 'act_clear', 'echo', 'ending', 'run_result',
    'event', 'mystery', 'rest', 'shop', 'cache']) {
    assert.equal(showsBattleBackground(phase, 'post_battle'), false);
  }
  for (const origin of ['event', 'rest', 'mystery', 'genesis']) {
    assert.equal(showsBattleBackground('evolve', origin), false);
  }
});

test('cache background and seeded rewards survive checkpoint restore with different previous enemies', () => {
  const { readRunCheckpoint, saveRunCheckpoint } = load(new URL('../src/game/deckbattle/runCheckpoint.ts', import.meta.url));
  let serialized;
  const storage = { setItem: (_key, value) => { serialized = value; }, getItem: () => serialized };
  for (const act of [1, 2, 3]) {
    const initial = run.createTutorialTrialRun();
    const currentNodeId = initial.currentNodeId;
    const cacheRun = { ...initial, act, map: { ...initial.map, nodes: { ...initial.map.nodes,
      [currentNodeId]: { ...initial.map.nodes[currentNodeId], kind: 'cache' } } } };
    const opened = run.openDataCache(cacheRun);
    assert.notEqual(opened, cacheRun);
    assert.equal(run.openDataCache(opened), opened);
    for (const enemyId of ['argus', 'nexus', 'omega']) {
      const previous = battle.createBattle({ deck: cacheRun.deck, playerHp: cacheRun.hp,
        playerMaxHp: cacheRun.maxHp, enemyIds: [enemyId], seed: 42 });
      saveRunCheckpoint({ run: cacheRun, battle: previous, view: { phase: 'cache' } }, storage);
      const loaded = readRunCheckpoint(storage);
      assert.equal(loaded.battle.enemies[0].defId, enemyId);
      assert.equal(showsBattleBackground(loaded.view.phase, 'post_battle'), false);
      assert.equal(cacheAct(loaded.run.act), act);
      assert.equal(JSON.stringify(run.openDataCache(loaded.run).claimedExpansionRewards),
        JSON.stringify(opened.claimedExpansionRewards));
    }
  }
});

const forbidden = load(new URL('../src/game/deckbattle/forbiddenRoot.ts', import.meta.url));

function forbiddenChallenge(level = 0) {
  const cleared = { ...run.createRun({ securityLevel: level }), act: 3, status: 'won' };
  const challenge = run.enterForbiddenRoot(cleared);
  return { cleared, challenge, state: run.createBattleForCurrentNode(challenge, 121) };
}

function beastAttackFixture(cards) {
  const { challenge } = forbiddenChallenge();
  const deck = cards.map((card, index) => ({ uid: `c${index + 1}`, level: 1, xp: 0, ...card }));
  const state = run.createBattleForCurrentNode({ ...challenge, deck }, 121);
  state.enemies[0].block = 0;
  delete state.player.protocol;
  state.player.energy = deck.reduce((sum, card) => sum + battle.getPlayCost(state, card.uid), 0);
  return { challenge, state };
}

function strikeBeastFor(state, uid, amount) {
  const effect = battle.getCardStats(state.cards[uid]).effects.find((entry) => entry.type === 'damage');
  state.modifiers.nextAttackBonus = amount - effect.amount * (effect.hits ?? 1);
  return battle.playCard(state, uid);
}

test('BEAST takes 200 in one hit, 300 across three plays, and 200 through FW', () => {
  const basic = { defId: 'ssh_brute' };
  for (const [cards, amounts, pierce] of [
    [[basic], [200], false],
    [[basic, basic, basic], [100, 100, 100], false],
    [[{ defId: 'zero_day' }], [200], true],
  ]) {
    let { state } = beastAttackFixture(cards);
    const boss = state.enemies[0];
    if (pierce) boss.block = forbidden.BEAST_STATS.startFw;
    amounts.forEach((amount, index) => {
      const result = strikeBeastFor(state, `c${index + 1}`, amount);
      assert.equal(result.accepted, true, result.reason);
      assert.equal(state.enemies[0].hp - result.state.enemies[0].hp, amount);
      state = result.state;
    });
    const total = amounts.reduce((sum, amount) => sum + amount);
    assert.equal(state.turnDamage, total);
    assert.equal(state.metrics.peak, total);
    if (pierce) assert.equal(state.enemies[0].block, forbidden.BEAST_STATS.startFw);
  }
  const { state } = beastAttackFixture([basic]);
  const boss = state.enemies[0];
  boss.beast.adaptation = 'attack';
  const startBlock = forbidden.BEAST_STATS.startFw;
  boss.block = startBlock;
  const after = strikeBeastFor(state, 'c1', 300).state;
  assert.equal(boss.hp - after.enemies[0].hp, Math.floor((300 - startBlock) * forbidden.beastAdaptScale(boss.beast)));
  assert.equal(after.enemies[0].block, 0);
});

test('BEAST virus, bomb and counterattack can all deal more than the former turn cap', () => {
  const { state } = forbiddenChallenge();
  const boss = state.enemies[0];
  const damage = 200;
  state.turnDamage = 300;
  state.player.block = boss.maxHp;
  state.player.retaliate = damage;
  boss.burn = { amount: damage / (1 - forbidden.BEAST_STATS.virusResist), turns: 1 };
  boss.bombs = [{ timer: 1, damage }];
  const next = battle.endTurn(state);
  assert.equal(next.metrics.damage, damage * 2);
  assert.equal(next.metrics.peak, state.turnDamage + damage * 2);
  const counter = forbiddenChallenge().state;
  counter.turnDamage = state.turnDamage;
  counter.player.block = boss.maxHp;
  counter.player.retaliate = damage;
  const countered = battle.endTurn(counter);
  assert.equal(countered.metrics.damage, damage);
  assert.equal(countered.metrics.peak, counter.turnDamage + damage);
});

test('BEAST can skip phases on a surviving hit and lethal multi-hit takes priority over awakening', () => {
  const { didBeastAwaken } = load(new URL('../src/components/DeckBattle/beastAwakeningEffects.ts', import.meta.url));
  for (const [phase, ratio, card] of [[3, .4, { defId: 'ssh_brute' }], [4, .2, { defId: 'ssh_brute' }],
    [3, .4, { defId: 'ssh_brute', level: 3, branchId: 'ssh_rapid' }]]) {
    const { state } = beastAttackFixture([card]);
    const boss = state.enemies[0];
    const result = strikeBeastFor(state, 'c1', boss.maxHp * (1 - ratio));
    assert.equal(result.accepted, true);
    assert.equal(result.state.enemies[0].phase, phase);
    assert.equal(didBeastAwaken(state, result.state), true);
    assert.equal(didBeastAwaken(result.state, result.state), false);
    if (card.branchId) assert.ok(result.attackFrames.length > 1);
  }
  const { challenge, state } = beastAttackFixture([{ defId: 'ssh_brute', level: 3, branchId: 'ssh_rapid' }]);
  const maxHp = state.enemies[0].maxHp;
  const lethal = strikeBeastFor(state, 'c1', maxHp * 2).state;
  assert.equal(lethal.enemies[0].hp, 0);
  assert.equal(lethal.metrics.damage, maxHp);
  assert.equal(didBeastAwaken(state, lethal), false);
  assert.equal(forbidden.isBeastDefeated(challenge, lethal), true);
  assert.equal(battle.endTurn(lethal), lethal);
  const result = run.applyBattleResult(challenge, lethal, 121);
  assert.equal(result.rewardChoices.length, 0);
  assert.equal(result.run.forbiddenRoot.outcome, 'won');
  const { createEmptyProfile, recordRunResult } = load(new URL('../src/game/deckbattle/profile.ts', import.meta.url));
  assert.ok(recordRunResult(createEmptyProfile(), result.run).achievements.includes('beast_slayer'));
  const { isFormalEndingVictory } = load(new URL('../src/game/deckbattle/ending.ts', import.meta.url));
  assert.equal(isFormalEndingVictory(result.run), true);
});

test('legacy ACT 04 checkpoint preserves HP and ignores the former armor counter', () => {
  const { challenge, state } = beastAttackFixture([{ defId: 'ssh_brute' }]);
  const boss = state.enemies[0];
  boss.hp = boss.maxHp = 550;
  boss.beast.armorPrevented = 75;
  state.turnDamage = 130;
  const { readRunCheckpoint, saveRunCheckpoint } = load(new URL('../src/game/deckbattle/runCheckpoint.ts', import.meta.url));
  let raw;
  const storage = { getItem: () => raw, setItem: (_key, value) => { raw = value; } };
  saveRunCheckpoint({ run: challenge, battle: state, view: { phase: 'battle' } }, storage);
  const restored = readRunCheckpoint(storage).battle;
  assert.equal(restored.enemies[0].maxHp, 550);
  assert.equal(strikeBeastFor(restored, 'c1', 200).state.enemies[0].hp, 350);
});

test('ACT 04 is optional and starts with a single fixed boss, full HP and the ACT 03 loadout', () => {
  const { cleared, challenge, state } = forbiddenChallenge();
  assert.equal(run.canChallengeForbiddenRoot(cleared), true);
  assert.equal(cleared.status, 'won');
  assert.equal(cleared.forbiddenRoot, undefined);
  assert.equal(run.canChallengeForbiddenRoot({ ...cleared, act: 2 }), false);
  assert.equal(challenge.hp, cleared.maxHp);
  for (const field of ['deck', 'tools', 'relics', 'reconCoins', 'maxHp']) assert.equal(challenge[field], cleared[field]);
  assert.equal(Object.keys(challenge.map.nodes).length, 1);
  assert.equal(state.enemies.length, 1);
  assert.equal(state.enemies[0].defId, forbidden.BEAST_ID);
  for (const [level, expected] of [1200, 1250, 1300, 1350, 1400, 1450].entries()) {
    const enemy = forbiddenChallenge(level).state.enemies[0];
    assert.equal(enemy.hp, expected);
    assert.equal(enemy.maxHp, expected);
    assert.equal(enemy.block, forbidden.BEAST_STATS.startFw);
    assert.equal(forbidden.nextBeastPhase({ ...enemy, hp: Math.floor(expected * .75) }), 2);
    assert.equal(forbidden.nextBeastPhase({ ...enemy, hp: expected / 2 }), 2);
    assert.equal(forbidden.nextBeastPhase({ ...enemy, hp: expected / 2 - 1 }), 3);
    assert.equal(forbidden.nextBeastPhase({ ...enemy, hp: Math.floor(expected / 4) }), 4);
  }
  assert.ok(forbiddenChallenge(5).state.enemies[0].beast.level > state.enemies[0].beast.level);
});

test('BEAST presents distinct moves and records the roar without applying HP damage', () => {
  const { beastMotionKind, BEAST_MOTION_TIMING } = load(new URL('../src/components/DeckBattle/beastMotion.ts', import.meta.url));
  const { state } = forbiddenChallenge();
  const enemy = state.enemies[0];
  for (const [phase, moveIndex, kind] of [
    [1, 0, 'boulder'], [1, 2, 'combo'], [2, 2, 'roar'],
    [3, 1, 'rift'], [4, 0, 'meteor'], [4, 2, 'eruption'],
  ]) assert.equal(beastMotionKind({ ...enemy, phase, moveIndex }), kind);
  assert.equal(beastMotionKind({ ...enemy, phase: 4, beast: { ...enemy.beast, judgment: 1 } }), 'judgment');
  assert.equal(BEAST_MOTION_TIMING.judgment.impact + BEAST_MOTION_TIMING.judgment.tail, 3500);

  enemy.phase = 2;
  enemy.moveIndex = 2;
  const next = battle.endTurn(state);
  const event = next.lastEnemyActions.find(({ kind }) => kind === 'beast-roar');
  assert.ok(event?.after.playerConditions.tracking);
  assert.equal(event.after.playerHp, state.player.hp);
  assert.equal(state.lastEnemyActions.length, 0);
});

test('delayed damage preview follows actual turn events, ignores FW, and leaves the input untouched', () => {
  const state = setup([], ['scanner_bot', 'scanner_bot'], []);
  const [first, second] = state.enemies;
  assert.equal(battle.previewDelayedDamage(state).enemies.size, 0);
  first.burn = { amount: 4, turns: 2 };
  first.vulnerable = 1;
  first.block = first.maxHp;
  second.burn = { amount: second.hp + 2, turns: 1 };
  state.player.block = state.player.maxHp;
  state.player.conditions = { erosion: { amount: 4, turns: 1 } };
  const before = JSON.stringify(state);
  const preview = battle.previewDelayedDamage(state);
  assert.equal(preview.player, state.player.conditions.erosion.amount);
  assert.equal(preview.enemies.get(first.uid), Math.floor(first.burn.amount * 1.5));
  assert.equal(preview.enemies.get(second.uid), second.hp);
  assert.equal(JSON.stringify(state), before);
  const resolved = battle.endTurn(state);
  assert.deepEqual(battle.summarizeDelayedDamage(resolved.lastEnemyActions), preview);
  const tick = resolved.lastEnemyActions.find((action) => action.kind === 'burn' && action.enemyUid === second.uid);
  assert.equal(tick.after.enemies.find(({ uid }) => uid === second.uid).burn, undefined);
  const erosion = resolved.lastEnemyActions.find((action) => action.kind === 'erosion');
  assert.equal(erosion.after.playerConditions.erosion, undefined);

  first.burn.amount += 2;
  assert.equal(battle.previewDelayedDamage(state).enemies.get(first.uid), Math.floor(first.burn.amount * 1.5));
  delete first.burn;
  assert.equal(battle.previewDelayedDamage(state).enemies.has(first.uid), false);
});

test('BEAST delayed damage preview retains virus resistance and adaptation after high turn damage', () => {
  const { state } = forbiddenChallenge();
  const boss = state.enemies[0];
  boss.phase = 2;
  boss.moveIndex = 0;
  // ウイルスは BEAST の行動より先に入るので、前の解析で決まった適応が効く
  boss.beast.adaptation = 'virus';
  boss.burn = { amount: 100, turns: 2 };
  const afterResistance = Math.floor(boss.burn.amount * (1 - forbidden.BEAST_STATS.virusResist));
  const withAdaptation = Math.floor(afterResistance * forbidden.beastAdaptScale(boss.beast));
  assert.equal(battle.previewDelayedDamage(state).enemies.get(boss.uid), withAdaptation);
  state.turnDamage = 300;
  assert.equal(battle.previewDelayedDamage(state).enemies.get(boss.uid), withAdaptation);
});

test('ACT 04 archive unlocks lower files without marking their difficulties cleared', () => {
  const ending = load(new URL('../src/game/deckbattle/ending.ts', import.meta.url));
  const { archiveRun } = load(new URL('../src/game/deckbattle/operationReport.ts', import.meta.url));
  const data = new Map();
  const storage = { getItem: (key) => data.get(key), setItem: (key, value) => data.set(key, value) };
  const victory = (level) => {
    const { challenge, state } = forbiddenChallenge(level);
    return run.finishForbiddenRoot(challenge, { ...state, status: 'won' });
  };

  for (const level of [0, 1, 2, 3, 4, 5]) {
    assert.equal(ending.endingMode(level, []), 'first');
    assert.equal(ending.endingMode(level, [level]), 'repeat');
  }
  assert.equal(ending.endingMode(2, [4]), 'new-level');
  assert.equal(ending.endingMode(5, [0, 4]), 'first-max');

  archiveRun(victory(4), 10, storage);
  const fromHistory = ending.readEndingClears(storage);
  assert.equal(fromHistory.join(','), '4');
  assert.equal(ending.unlockedFileCount(fromHistory), 5);
  ending.recordEndingClear({ ...victory(5), tutorial: true }, storage);
  assert.equal(ending.readEndingClears(storage).join(','), '4');
  ending.recordEndingClear(victory(5), storage);
  ending.recordEndingClear(victory(5), storage);
  data.delete('deck-breach:operation-reports');
  const persisted = ending.readEndingClears(storage);
  assert.equal(persisted.join(','), '4,5');
  assert.equal(ending.unlockedFileCount(persisted), 6);
  assert.equal(ending.endingMode(0, persisted), 'new-level');
});

test('Lv.5 ending keeps the final memory and dedicated title separate from ordinary clears', () => {
  const { ACT4_EPILOGUE, ACT4_STORY } = load(new URL('../src/game/story/endingStoryData.ts', import.meta.url));
  const { readEndingPreferences } = load(new URL('../src/game/deckbattle/ending.ts', import.meta.url));
  assert.ok(ACT4_EPILOGUE.scenes.some(({ paragraphs }) => paragraphs.some(({ text }) => text.includes('最終残留記憶'))));
  assert.ok(ACT4_EPILOGUE.scenes.some(({ paragraphs }) => paragraphs.some(({ text }) => text.includes('MEMORY SYSTEM ONLINE'))));
  assert.equal(ACT4_EPILOGUE.finale.title[0], 'BEYOND THE ABSOLUTE');
  assert.equal(ACT4_STORY.finale.title[0], '禁忌領域 完全攻略');
  const defaults = readEndingPreferences({ getItem: () => '{invalid' });
  assert.equal(defaults.instantErase, false);
  assert.equal(defaults.skipRepeat, false);
  const missing = readEndingPreferences({ getItem: () => null });
  assert.equal(missing.instantErase, false);
  assert.equal(missing.skipRepeat, false);
  const skipEnabled = readEndingPreferences({ getItem: () => '{"instantErase":true,"skipRepeat":true}' });
  assert.equal(skipEnabled.instantErase, true);
  assert.equal(skipEnabled.skipRepeat, true);
  const custom = readEndingPreferences({ getItem: () => '{"instantErase":true,"skipRepeat":false}' });
  assert.equal(custom.instantErase, true);
  assert.equal(custom.skipRepeat, false);
});

test('ACT 04 boss defeat always advances to the ending story across all modes and repeat settings', () => {
  const ending = load(new URL('../src/game/deckbattle/ending.ts', import.meta.url));
  const defaults = ending.readEndingPreferences({ getItem: () => null });
  const modes = ['first', 'new-level', 'repeat', 'first-max'];
  for (const level of [0, 1, 2, 3, 4, 5]) {
    const expectedStory = level === 5 ? 'epilogue' : 'story';
    assert.equal(ending.endingStoryStage(level), expectedStory);
    assert.equal(ending.stageAfterCoreDeleted(level), expectedStory);
    for (const mode of modes) {
      assert.equal(ending.initialEndingStage(mode, level, defaults.skipRepeat), 'core');
      for (const skipRepeat of [true, false]) {
        const initial = ending.initialEndingStage(mode, level, skipRepeat);
        if (mode === 'repeat' && skipRepeat) {
          assert.equal(initial, expectedStory);
        } else {
          assert.equal(initial, 'core');
          assert.equal(ending.stageAfterCoreDeleted(level), expectedStory);
        }
      }
    }
  }
  assert.equal(ending.endingStoryStage(5, true), 'story');
  assert.equal(ending.stageAfterCoreDeleted(5, true), 'story');
});

test('BEAST regenerates and never regresses a phase', () => {
  const { state } = forbiddenChallenge();
  let next = state;
  for (const ratio of [.75, .50, .25]) {
    const enemy = next.enemies[0];
    const nextPhase = enemy.phase + 1;
    enemy.hp = Math.floor(enemy.maxHp * ratio) + 1;
    next.player.block = enemy.maxHp;
    enemy.burn = { amount: Math.floor(enemy.maxHp / 8), turns: 1 };
    const prevDamage = next.metrics.damage;
    next = battle.endTurn(next);
    assert.equal(next.metrics.damage - prevDamage, Math.floor(enemy.burn.amount * (1 - forbidden.BEAST_STATS.virusResist)));
    assert.equal(next.enemies[0].phase, nextPhase);
    assert.ok(next.enemies[0].beast.regenerated > 0);
    next.enemies[0].hp = next.enemies[0].maxHp;
    next.player.block = next.enemies[0].maxHp;
    next = battle.endTurn(next);
    assert.equal(next.enemies[0].phase, nextPhase);
    assert.equal(next.enemies[0].hp, next.enemies[0].maxHp);
  }
});

test('BEAST judgment has a countdown and can be absorbed by FW', () => {
  const { state } = forbiddenChallenge();
  const enemy = state.enemies[0];
  enemy.phase = 3;
  enemy.beast.judgment = 2;
  state.player.block = enemy.maxHp;
  const warned = battle.endTurn(state);
  const intent = forbidden.beastAction(warned.enemies[0]);
  assert.equal(warned.enemies[0].beast.judgment, 1);
  assert.equal(intent.name, '最終審判');
  const hp = warned.player.hp;
  warned.player.block = intent.amount + (warned.player.conditions?.tracking?.amount ?? 0);
  const next = battle.endTurn(warned);
  assert.equal(next.player.hp, hp);
  assert.equal(next.enemies[0].beast.judgments, 1);
  assert.ok(next.enemies[0].beast.judgment > 1);
});

test('BEAST takes reduced virus damage and its numbers grow with the security level', () => {
  const { state } = forbiddenChallenge();
  const burn = 40;
  state.enemies[0].burn = { amount: burn, turns: 1 };
  state.player.block = state.enemies[0].maxHp;
  const before = state.metrics.damage;
  const next = battle.endTurn(state);
  assert.equal(next.metrics.damage - before, Math.floor(burn * (1 - forbidden.BEAST_STATS.virusResist)));
  const low = forbiddenChallenge(0).state.enemies[0];
  const high = forbiddenChallenge(5).state.enemies[0];
  assert.equal(low.maxHp, forbidden.beastMaxHp(0));
  assert.equal(high.maxHp, forbidden.BEAST_STATS.maxHp + forbidden.BEAST_STATS.hpPerLevel * 5);
  assert.ok(forbidden.beastAction(high).amount > forbidden.beastAction(low).amount);
  assert.ok(forbidden.beastRegen(low.beast, 2) > forbidden.beastRegen(low.beast, 1));
});

test('BEAST learns from validated card plays and forced erosion respects relics', () => {
  const { state } = forbiddenChallenge();
  const enemy = state.enemies[0];
  enemy.phase = 3;
  enemy.moveIndex = 2;
  enemy.beast.pressure = { defense: 4, attack: 2 };
  const learned = battle.endTurn(state);
  assert.equal(learned.enemies[0].beast.adaptation, 'defense');
  assert.equal(Object.keys(learned.enemies[0].beast.pressure).length, 0);
  for (const protectedByRelic of [false, true]) {
    const { state } = forbiddenChallenge();
    const uid = state.hand.find((id) => !battle.cardNeedsTarget(battle.getCardStats(state.cards[id])));
    assert.ok(uid);
    state.enemies[0].phase = 3;
    state.playedThisTurn = Array(forbidden.BEAST_EROSION_INTERVAL - 1).fill(uid);
    if (protectedByRelic) state.relics.push('infection_isolation');
    const played = battle.playCard(state, uid, state.enemies[0].uid);
    assert.equal(played.accepted, true);
    assert.equal(Boolean(played.state.player.conditions?.erosion), !protectedByRelic);
  }
});

test('ACT 04 checkpoint round-trips and either result keeps the ACT 03 win', () => {
  const { readRunCheckpoint, saveRunCheckpoint } = load(new URL('../src/game/deckbattle/runCheckpoint.ts', import.meta.url));
  const { challenge, state } = forbiddenChallenge();
  let stored;
  const storage = { setItem: (_key, value) => { stored = value; }, getItem: () => stored };
  saveRunCheckpoint({ run: challenge, battle: state, view: { phase: 'forbidden_entry' } }, storage);
  const restored = readRunCheckpoint(storage);
  assert.equal(restored.run.forbiddenRoot.outcome, 'challenging');
  assert.equal(restored.battle.enemies[0].defId, forbidden.BEAST_ID);
  for (const status of ['won', 'lost']) {
    const result = run.applyBattleResult(challenge, { ...state, status }, 1).run;
    assert.equal(result.status, 'won');
    assert.equal(result.forbiddenRoot.outcome, status);
    saveRunCheckpoint({ run: result, battle: { ...state, status }, view: { phase: 'ending' } }, storage);
    assert.equal(readRunCheckpoint(storage).run.forbiddenRoot.outcome, status);
  }
});

test('BEAST advances through its announced moves in order', () => {
  const { state } = forbiddenChallenge();
  let next = state;
  const names = new Set();
  for (let turn = 0; turn < 4; turn++) {
    names.add(forbidden.beastAction(next.enemies[0]).name);
    next.player.block = next.enemies[0].maxHp;
    next = battle.endTurn(next);
  }
  assert.ok(names.size > 1);
  assert.equal(forbidden.beastAction(next.enemies[0]).name, forbidden.beastAction(state.enemies[0]).name);
});

test('BEAST becomes stronger below half HP and keeps the crimson phase after healing', () => {
  const { state } = forbiddenChallenge();
  const enemy = state.enemies[0];
  const half = enemy.maxHp / 2;
  const normal = { ...enemy, hp: half, phase: 2 };
  assert.equal(forbidden.nextBeastPhase(normal), 2);
  const phase = forbidden.nextBeastPhase({ ...normal, hp: half - 1 });
  assert.equal(phase, 3);
  const crimson = { ...enemy, phase };
  assert.equal(forbidden.nextBeastPhase(crimson), 3);
  assert.ok(forbidden.beastAction({ ...crimson, moveIndex: 3 }).amount >
    forbidden.beastAction({ ...enemy, moveIndex: 2 }).amount);
  assert.ok(forbidden.beastAction({ ...crimson, moveIndex: 4 }).block >
    forbidden.beastAction({ ...enemy, moveIndex: 1 }).block);
});

test('BEAST awakening follows the completed virus or counterattack turn and yields to a result', () => {
  const { didBeastAwaken } = load(new URL('../src/components/DeckBattle/beastAwakeningEffects.ts', import.meta.url));
  for (const source of ['virus', 'retaliate']) {
    const { state } = forbiddenChallenge();
    const boss = state.enemies[0];
    boss.hp = Math.ceil(boss.maxHp / 2);
    boss.phase = forbidden.nextBeastPhase(boss);
    boss.moveIndex = 1;
    boss.block = 0;
    state.player.block = boss.maxHp;
    const damage = Math.ceil(boss.maxHp / 20);
    if (source === 'virus') boss.burn = { amount: damage, turns: 1 };
    else state.player.retaliate = damage;
    const after = battle.endTurn(state);
    assert.equal(didBeastAwaken(state, after), true, source);
    assert.equal(didBeastAwaken(after, after), false, 'already awakened or resumed');
    for (const status of ['won', 'lost']) {
      assert.equal(didBeastAwaken(state, { ...after, status }), false);
    }
  }
});

test('ACT 04 preview starts at the selected phase with deterministic hands and no archived result', () => {
  const { createForbiddenPreview } = load(new URL('../src/game/deckbattle/forbiddenPreview.ts', import.meta.url));
  const { archiveRun } = load(new URL('../src/game/deckbattle/operationReport.ts', import.meta.url));
  const { recordRunResult, createEmptyProfile } = load(new URL('../src/game/deckbattle/profile.ts', import.meta.url));
  for (const [start, phase] of [['normal', 1], ['crimson', 3], ['final', 4], ['one_percent', 4]]) {
    const { run: preview, battle: state } = createForbiddenPreview('red_team', 4, start);
    const boss = state.enemies[0];
    assert.equal(preview.act, 4);
    assert.equal(preview.loadoutId, 'red_team');
    assert.equal(preview.securityLevel, 4);
    assert.equal(state.enemies.length, 1);
    assert.equal(boss.phase, phase);
    assert.equal(forbidden.nextBeastPhase(boss), phase);
    if (start === 'one_percent') assert.equal(boss.hp, Math.max(1, Math.floor(boss.maxHp / 100)));
    assert.equal(state.player.hp, state.player.maxHp);
    assert.equal(JSON.stringify(state.hand), JSON.stringify(createForbiddenPreview('red_team', 4, start).battle.hand));
    const result = run.finishForbiddenRoot(preview, { ...state, status: 'lost' });
    const profile = createEmptyProfile();
    assert.equal(recordRunResult(profile, result), profile);
    let wrote = false;
    archiveRun(result, 1, { getItem: () => null, setItem: () => { wrote = true; } });
    assert.equal(wrote, false);
  }
});

test('BEAST defeat sequence can be saved only after the ACT 04 win and the result is archived once', () => {
  const { shouldKeepRunCheckpoint, readRunCheckpoint, saveRunCheckpoint } =
    load(new URL('../src/game/deckbattle/runCheckpoint.ts', import.meta.url));
  const { archiveRun, readRunHistory } = load(new URL('../src/game/deckbattle/operationReport.ts', import.meta.url));
  const { challenge, state } = forbiddenChallenge();
  const lost = { ...state, status: 'lost' };
  const lethal = { ...state, status: 'won', enemies: state.enemies.map((enemy) => ({ ...enemy, hp: 0 })) };
  assert.equal(forbidden.isBeastDefeated(challenge, state), false);
  assert.equal(forbidden.isBeastDefeated(challenge, lost), false);
  assert.equal(forbidden.isBeastDefeated({ act: 3 }, lethal), false);
  assert.equal(forbidden.isBeastDefeated(challenge, lethal), true);
  assert.equal(battle.endTurn(lethal), lethal);
  const result = run.finishForbiddenRoot(challenge, lethal);
  result.report.startedAt = 42;
  const slots = new Map();
  const storage = { getItem: (key) => slots.get(key), setItem: (key, value) => slots.set(key, value) };
  assert.equal(shouldKeepRunCheckpoint('beast_defeat', result), true);
  archiveRun(result, 50, storage);
  saveRunCheckpoint({ run: result, battle: lethal, view: { phase: 'beast_defeat', resultRecorded: true } }, storage);
  const restored = readRunCheckpoint(storage);
  assert.equal(restored.run.forbiddenRoot.outcome, 'won');
  assert.equal(restored.view.resultRecorded, true);
  archiveRun(restored.run, 55, storage);
  assert.equal(readRunHistory(storage).length, 1);
  saveRunCheckpoint({ run: result, battle: lost, view: { phase: 'beast_defeat' } }, storage);
  assert.equal(readRunCheckpoint(storage), null);
});

// ---------- 2026-12 カード改修:新しい効果と追加カード ----------

const cardDefs = load(new URL('../src/game/deckbattle/cards.ts', import.meta.url));
const effectOf = (card, type) => battle.getCardStats(card).effects.find((effect) => effect.type === type);

test('全カードは全Lv・全進化先で戦闘で使え、「敵全体に」と書いた妨害は対象を選ばないカードにだけある', () => {
  for (const def of Object.values(cardDefs.CARD_DEFINITIONS)) {
    if (def.unplayable) continue;
    for (const spec of [{ level: 1 }, { level: 2 }, ...def.branches.map((b) => ({ level: 3, branchId: b.id }))]) {
      const filler = Array.from({ length: 6 }, () => ({ defId: 'ssh_brute' }));
      const s = setup([{ defId: def.id, ...spec }, ...filler], ['argus', 'argus'], ['c1']);
      s.player.energy = 9;
      s.player.block = 6;
      s.player.retaliate = 3;
      s.attacksThisTurn = 2;
      s.discard = ['c5', 'c6', 'c7'];
      s.drawPile = s.drawPile.filter((uid) => !s.discard.includes(uid));
      for (const enemy of s.enemies) enemy.burn = { amount: 5, turns: 2 };
      s.enemies[1].hp = Math.floor(s.enemies[1].maxHp / 2);
      const stats = battle.getCardStats(s.cards.c1);
      s.player.block = Math.max(s.player.block, battle.requiredCardFw(stats));
      const result = battle.playCard(s, 'c1', s.enemies[0].uid);
      assert.equal(result.accepted, true, `${stats.name}: ${result.reason}`);
      if (battle.cardNeedsTarget(stats) && stats.effects.some((effect) => effect.type === 'jam' || effect.type === 'vulnerable')) {
        assert.ok(!/敵全体にジャミング|敵全体に脆弱/.test(stats.text), `${stats.name}: 対象を選ぶカードの妨害は対象だけに付く`);
      }
    }
  }
});

test('同じ効果・同じ数値のカード(名前だけ違うカード)はない', () => {
  const seen = new Map();
  for (const def of Object.values(cardDefs.CARD_DEFINITIONS)) {
    if (def.unplayable) continue;
    const key = JSON.stringify([def.levels[1].cost, def.levels[1].effects]);
    assert.ok(!seen.has(key), `${def.name} と ${seen.get(key)} の Lv.1 が同じ`);
    seen.set(key, def.name);
  }
});

test('浄化:浄化した1種類ごとにカードを引ける', () => {
  const filler = Array.from({ length: 6 }, () => ({ defId: 'ssh_brute' }));
  let s = setup([{ defId: 'purge_protocol' }, ...filler], ['argus'], ['c1']);
  s.player.conditions = { collapse: { amount: 1, turns: 2 }, inhibit: { amount: 1, turns: 2 } };
  const purge = effectOf(s.cards.c1, 'cleanse');
  const drawn = effectOf(s.cards.c1, 'draw').amount + Math.min(purge.amount, 2) * purge.drawPer;
  s = play(s, 'c1');
  assert.equal(s.hand.length, drawn);
  assert.deepEqual(Object.keys(s.player.conditions), []);
});

test('捨て札の枚数で増えるダメージには上限がある', () => {
  let s = setup([{ defId: 'adaptive_packet' }, ...Array.from({ length: 30 }, () => ({ defId: 'ssh_brute' }))], ['argus'], ['c1']);
  const base = effectOf(s.cards.c1, 'damage').amount;
  const scale = effectOf(s.cards.c1, 'discardScale');
  s.discard = s.drawPile.slice(0, 3);
  let few = play(s, 'c1');
  assert.equal(few.enemies[0].hp, hp('argus') - base - 3 * scale.perCard);
  s.discard = s.drawPile.slice(0, 30);
  few = play(s, 'c1');
  assert.equal(few.enemies[0].hp, hp('argus') - base - scale.cap);
});

test('ウイルスの拡散:対象と同じ量のウイルスがほかの敵にも付く', () => {
  let s = setup([{ defId: 'supply_chain' }], ['argus', 'argus'], ['c1']);
  const amount = effectOf(s.cards.c1, 'burn').amount;
  s.enemies[0].burn = { amount: 2, turns: 1 };
  s = play(s, 'c1', s.enemies[0].uid);
  assert.equal(s.enemies[0].burn.amount, 2 + amount);
  assert.equal(s.enemies[1].burn.amount, 2 + amount);
});

// ---------- キーワード(消去・揮発・キャッシュ・ブート) ----------
// どのカードにキーワードを付けるかは調整で変わるので、テスト用のカードを一時的に足して確かめる
function withKeywordCards(fn) {
  const { CARD_DEFINITIONS } = load(new URL('../src/game/deckbattle/cards.ts', import.meta.url));
  const { withKeywords } = load(new URL('../src/game/deckbattle/keywords.ts', import.meta.url));
  const base = CARD_DEFINITIONS.ssh_brute;
  const ids = { exhaust: 'kw_test_exhaust', ethereal: 'kw_test_ethereal', retain: 'kw_test_retain', innate: 'kw_test_innate' };
  for (const [keyword, id] of Object.entries(ids)) {
    CARD_DEFINITIONS[id] = { ...base, id, levels: { 1: withKeywords(base.levels[1], keyword), 2: withKeywords(base.levels[2], keyword) }, branches: [] };
  }
  try {
    fn(ids, CARD_DEFINITIONS);
  } finally {
    for (const id of Object.values(ids)) delete CARD_DEFINITIONS[id];
  }
}

test('キーワード:説明文にブート・キャッシュ・揮発は先頭、消去は最後に入り、用語の説明が付く', () => {
  const { withKeywords } = load(new URL('../src/game/deckbattle/keywords.ts', import.meta.url));
  const { findGlossaryKeys } = load(new URL('../src/game/deckbattle/glossary.ts', import.meta.url));
  const plain = { cost: 1, effects: [], text: '6ダメージ。' };
  const both = withKeywords(plain, 'exhaust', 'innate', 'retain');
  assert.equal(both.text, 'ブート・キャッシュ。6ダメージ。消去。');
  assert.deepEqual([...both.keywords].sort(), ['exhaust', 'innate', 'retain']);
  assert.deepEqual([...findGlossaryKeys(both.text)].filter((k) => ['exhaust', 'innate', 'retain', 'ethereal'].includes(k)), ['innate', 'retain', 'exhaust']);
  assert.ok(findGlossaryKeys(withKeywords(plain, 'ethereal').text).includes('ethereal'));
  // 「ノイズ消去」「FW消去」「データキャッシュ」はキーワードではない
  for (const text of ['FW5＋全ノイズ消去(1枚につきFW+3)。', '復活する(FW消去・攻撃+2)。', 'データキャッシュで回収する。']) {
    assert.ok(!findGlossaryKeys(text).some((k) => ['exhaust', 'retain'].includes(k)), text);
  }
});

test('キーワード:消去のカードは使うと捨て札に戻らず、戦闘が終わるとデッキに戻る', () => {
  withKeywordCards((ids) => {
    let s = setup([{ defId: ids.exhaust }, { defId: 'ssh_brute' }], ['scanner_bot'], ['c1', 'c2']);
    s = play(s, 'c1', s.enemies[0].uid);
    s = play(s, 'c2', s.enemies[0].uid);
    assert.deepEqual([...s.exhausted], ['c1']);
    assert.ok(!s.discard.includes('c1'));
    assert.ok(s.discard.includes('c2'));
    assert.ok(battle.deckAfterBattle(s).some((c) => c.uid === 'c1'));
  });
});

test('キーワード:揮発は手札に残ると消去、キャッシュは手札に残り、ほかは捨て札へ行く', () => {
  withKeywordCards((ids) => {
    const filler = Array.from({ length: 10 }, () => ({ defId: 'ssh_brute' }));
    let s = setup([{ defId: ids.ethereal }, { defId: ids.retain }, { defId: 'ssh_brute' }, ...filler], ['scanner_bot'], ['c1', 'c2', 'c3']);
    s = battle.endTurn(s);
    assert.deepEqual([...s.exhausted], ['c1']);
    assert.ok(![...s.hand, ...s.discard, ...s.drawPile].includes('c1'));
    assert.ok(s.hand.includes('c2'), 'キャッシュは次のターンも手札にある');
    assert.ok(s.discard.includes('c3'));
  });
});

test('キーワード:ブートのカードは、山札のどこにあっても最初の手札に入る', () => {
  withKeywordCards((ids) => {
    const deck = Array.from({ length: battle.DRAW_PER_TURN * 3 }, (_, index) => ({ uid: String(index), defId: 'ssh_brute', level: 1, xp: 0 }));
    deck.push({ uid: 'boot', defId: ids.innate, level: 1, xp: 0 });
    for (const seed of [1, 2, 3, 4, 5]) {
      const s = battle.createBattle({ deck, playerHp: 65, playerMaxHp: 65, seed, enemyIds: ['scanner_bot'] });
      assert.ok(s.hand.includes('boot'), `seed ${seed}`);
    }
  });
});

test('キーワードの表どおりに今あるカードへキーワードが付き、ブートは Lv.2 からになる', () => {
  const { CARD_DEFINITIONS } = load(new URL('../src/game/deckbattle/cards.ts', import.meta.url));
  const { CARD_KEYWORD_ASSIGNMENTS } = load(new URL('../src/game/deckbattle/cardKeywords.ts', import.meta.url));
  const { CARD_KEYWORD_LABEL } = load(new URL('../src/game/deckbattle/keywords.ts', import.meta.url));
  for (const [id, { keyword, from, except = [] }] of Object.entries(CARD_KEYWORD_ASSIGNMENTS)) {
    const def = CARD_DEFINITIONS[id];
    const has = (stats) => Boolean(stats.keywords?.includes(keyword)) && stats.text.includes(CARD_KEYWORD_LABEL[keyword]);
    assert.equal(has(def.levels[1]), from === 'all', `${id} Lv.1`);
    assert.ok(has(def.levels[2]), `${id} Lv.2`);
    // except の進化先には付かない(カード調整 Phase 3:先制突破は揮発なし)
    for (const branch of def.branches) assert.equal(has(branch), !except.includes(branch.id), `${id} ${branch.id}`);
  }
});

test('キーワードを付けたカードがルールどおりに動く(ゼロデイは消去、先制連射は揮発、BAN執行はキャッシュ)', () => {
  const filler = Array.from({ length: 10 }, () => ({ defId: 'ssh_brute' }));
  let s = setup([{ defId: 'zero_day' }, { defId: 'rapid_entry' }, { defId: 'account_ban' }, ...filler], ['argus'], ['c1', 'c2', 'c3']);
  s.player.energy = 2;
  s = play(s, 'c1', s.enemies[0].uid);
  assert.ok(s.exhausted.includes('c1') && !s.discard.includes('c1'));
  s = battle.endTurn(s);
  assert.ok(s.exhausted.includes('c2'), '使わなかった先制連射は消える');
  assert.ok(s.hand.includes('c3'), 'BAN執行は手札に残る');
});

test('熱暴走連鎖:ほかの敵には対象のウイルスの半分(切り上げ)だけが広がり、その後に全員のウイルスが発動する', () => {
  let s = setup([{ defId: 'thermal_runaway' }], ['argus', 'argus', 'argus'], ['c1']);
  const amount = effectOf(s.cards.c1, 'burn').amount;
  const { ratio } = effectOf(s.cards.c1, 'spreadBurn');
  assert.ok(ratio > 0 && ratio < 1, '全部を写さない');
  s.enemies[0].burn = { amount: 6, turns: 3 };
  s.enemies[1].burn = { amount: 3, turns: 3 };
  s.enemies[2].burn = { amount: 3, turns: 3 };
  const targetVirus = 6 + amount;
  const spreadVirus = 3 + Math.ceil(targetVirus * ratio);
  s = play(s, 'c1', s.enemies[0].uid);
  assert.equal(s.enemies[0].burn.amount, targetVirus);
  assert.equal(s.enemies[1].burn.amount, spreadVirus);
  assert.equal(s.enemies[2].burn.amount, spreadVirus);
  // 即時発動:それぞれの敵が、今持っているウイルスの量だけHPを失う
  assert.equal(s.enemies[0].hp, hp('argus') - targetVirus);
  assert.equal(s.enemies[1].hp, hp('argus') - spreadVirus);
});

test('イベント3問目のレアカードは、手に入るレアから決まった枚数だけ重ならずに選ばれる', () => {
  const { CARD_DEFINITIONS, canAcquireCard } = load(new URL('../src/game/deckbattle/cards.ts', import.meta.url));
  const { ALL_LOADOUT_IDS } = load(new URL('../src/game/deckbattle/roguelike.ts', import.meta.url));
  for (const loadoutId of ALL_LOADOUT_IDS) {
    for (const seed of [1, 42, 9001]) {
      const choices = run.pickRareChoices({ loadoutId }, seed);
      const available = run.pickRarePool({ loadoutId }, seed).length;
      assert.equal(choices.length, Math.min(run.RARE_CHOICE_COUNT, available), `${loadoutId} の候補の数`);
      assert.equal(new Set(choices).size, choices.length, '同じカードが2回出ない');
      for (const id of choices) {
        assert.equal(CARD_DEFINITIONS[id].rarity, 'rare');
        assert.ok(canAcquireCard(id, loadoutId), `${id} は ${loadoutId} が手に入れられるカード`);
      }
    }
  }
});

test('FWを反撃に変える効果と、FWをすべて使う攻撃', () => {
  // FWを反撃に変えるのは反射障壁の進化先「反射棘」、FWをすべて使うのは、FWカウンター衝撃波の進化先「重装甲パイルバンカー」
  let s = setup([{ defId: 'mirror_wall', level: 3, branchId: 'mirror_wall_spike' }, { defId: 'shield_slam', level: 3, branchId: 'slam_overdrive' }], ['argus'], ['c1', 'c2']);
  assert.equal(effectOf(s.cards.c2, 'shieldBash').consume, true);
  const add = effectOf(s.cards.c1, 'block').amount;
  const reflect = effectOf(s.cards.c1, 'blockToRetaliate');
  s = play(s, 'c1');
  assert.equal(s.player.retaliate, Math.min(reflect.cap, Math.floor(add * reflect.ratio)));
  s = play(s, 'c2');
  assert.equal(s.player.block, 0);
});

test('「次のターン開始時に」のFWとドローは、次の自分のターンに届く', () => {
  const filler = Array.from({ length: 12 }, () => ({ defId: 'ssh_brute' }));
  let s = setup([{ defId: 'checkpoint_buffer' }, { defId: 'checkpoint_buffer', level: 3, branchId: 'checkpoint_buffer_wide' }, ...filler], ['scanner_bot'], ['c1', 'c2']);
  const carried = effectOf(s.cards.c1, 'nextTurn').block;
  const extra = effectOf(s.cards.c2, 'nextTurn').draw;
  s = play(s, 'c1');
  s = play(s, 'c2');
  s = battle.endTurn(s);
  assert.equal(s.player.block, carried);
  assert.equal(s.hand.length, battle.DRAW_PER_TURN + extra);
  s = battle.endTurn(s);
  assert.equal(s.player.block, 0, '持ち越しは1回だけ');
});

test('HPが半分以下の敵にだけ追加ダメージが入る', () => {
  let s = setup([{ defId: 'buffer_overflow' }, { defId: 'buffer_overflow' }], ['argus', 'argus'], ['c1', 'c2']);
  const base = effectOf(s.cards.c1, 'damage').amount;
  const bonus = effectOf(s.cards.c1, 'executeDamage').amount;
  const half = Math.floor(s.enemies[1].maxHp / 2);
  s.enemies[1].hp = half;
  s = play(s, 'c1', s.enemies[0].uid);
  assert.equal(s.enemies[0].hp, hp('argus') - base);
  s = play(s, 'c2', s.enemies[1].uid);
  assert.equal(s.enemies[1].hp, half - base - bonus);
});

test('呪い「破損コード」は最初の1枚のコストを上げ、「暗号化障害」は効果で引く枚数を減らす', () => {
  const filler = Array.from({ length: 6 }, () => ({ defId: 'ssh_brute' }));
  let s = setup([{ defId: 'ssh_brute' }, { defId: 'ssh_brute' }, { defId: 'corrupt_code' }, ...filler], ['argus'], ['c1', 'c2', 'c3']);
  const cost = battle.getCardStats(s.cards.c1).cost;
  assert.equal(battle.getPlayCost(s, 'c1'), cost + 1);
  s = play(s, 'c1');
  assert.equal(battle.getPlayCost(s, 'c2'), cost);
  let e = setup([{ defId: 'port_scan' }, { defId: 'encryption_fault' }, ...filler], ['argus'], ['c1', 'c2']);
  const drawAmount = effectOf(e.cards.c1, 'draw').amount;
  e = play(e, 'c1');
  assert.equal(e.hand.length, 1 + Math.max(0, drawAmount - 1));
});

test('報酬のカードはレア度の割合で選ばれ、カードの種類の数に左右されない', () => {
  const weights = run.REWARD_RARITY_WEIGHTS;
  const total = Object.values(weights).reduce((sum, w) => sum + w, 0);
  for (const loadoutId of ['balanced', 'thermal_ops']) {
    const counts = { common: 0, uncommon: 0, rare: 0 };
    const trials = 3000;
    for (let seed = 0; seed < trials; seed++) {
      const [id] = run.pickRewardPool({ loadoutId }, seed * 7919, 1);
      counts[cardDefs.CARD_DEFINITIONS[id].rarity] += 1;
    }
    for (const rarity of Object.keys(weights)) {
      const rate = counts[rarity] / trials;
      assert.ok(Math.abs(rate - weights[rarity] / total) < 0.04, `${loadoutId} ${rarity}: ${rate}`);
    }
  }
  // 重ならずに選ぶ
  const many = run.pickWeightedCards(cardDefs.REWARD_CARD_IDS, 20, 5);
  assert.equal(new Set(many).size, 20);
});

test('クイズ出題は標準モードで階層に応じて基礎→中級→上級へ段階出題し、入門/上級モードも優先出題する', () => {
  const base = run.createRun({ quizDifficulty: 'progressive' });
  const findFloorNode = (r, predicate) => Object.values(r.map.nodes).find((n) => predicate(n.floor + 1));
  const earlyNode = findFloorNode(base, (f) => f >= 2 && f <= 5);
  const midNode = findFloorNode(base, (f) => f >= 6 && f <= 10);
  const lateNode = findFloorNode(base, (f) => f >= 11 && f <= 15);
  assert.equal(run.pickEventQuestion({ ...base, currentNodeId: earlyNode.id }, 'vuln_check', 1).difficulty, 'basic');
  assert.equal(run.pickEventQuestion({ ...base, currentNodeId: midNode.id }, 'vuln_check', 2).difficulty, 'standard');
  assert.equal(run.pickEventQuestion({ ...base, currentNodeId: lateNode.id }, 'vuln_check', 3).difficulty, 'advanced');

  const basicRun = run.createRun({ quizDifficulty: 'basic' });
  assert.equal(run.pickEventQuestion({ ...basicRun, currentNodeId: lateNode.id }, 'vuln_check', 4).difficulty, 'basic');

  const advRun = run.createRun({ quizDifficulty: 'advanced' });
  assert.equal(run.pickEventQuestion({ ...advRun, currentNodeId: earlyNode.id }, 'vuln_check', 5).difficulty, 'advanced');
});

test('強化カード選択画面(GENESIS)は、選べるカードと強化後の効果をルールと同じ条件で計算する', () => {
  const picker = load(new URL('../src/game/deckbattle/upgradePicker.ts', import.meta.url));
  const cards = load(new URL('../src/game/deckbattle/cards.ts', import.meta.url));
  const { injectionIssue } = load(new URL('../src/game/deckbattle/injections.ts', import.meta.url));
  const base = run.createRun();
  const proposed = { ...base, act: 2, intermission: { fromAct: 2, step: 'echo',
    choices: ['genesis_evolve', 'genesis_rebuild', 'genesis_guard'] } };
  assert.equal(picker.genesisCardMode(proposed), null, '権限を選ぶまでは一覧を出さない');
  assert.equal(picker.genesisCardMode(run.chooseGenesisRight(proposed, 'genesis_guard')), null, 'カードを選ばない権限では一覧を出さない');

  // 進化の特異点:Lv.3未満で進化先のあるカードだけを並べ、進化先をすべて見せる
  const evolving = run.chooseGenesisRight(proposed, 'genesis_evolve');
  evolving.deck[0] = { ...evolving.deck[0], level: 3, branchId: cards.getEvolutionBranches(evolving.deck[0].defId, base.loadoutId)[0]?.id };
  assert.equal(picker.genesisCardMode(evolving), 'evolve');
  const evolvable = picker.genesisCardCandidates(evolving);
  assert.ok(evolvable.length > 0);
  assert.ok(!evolvable.some((card) => card.uid === evolving.deck[0].uid), 'Lv.3のカードは出さない');
  for (const card of evolvable) {
    assert.notEqual(run.applyGenesisCard(evolving, card.uid), evolving, `${card.uid} は一覧に出したら強化できる`);
  }
  const target = evolvable[0];
  const preview = picker.genesisCardPreview(evolving, target.uid);
  const branches = cards.getEvolutionBranches(target.defId, base.loadoutId);
  assert.equal(preview.before, target);
  assert.deepEqual([...preview.after.map((card) => card.branchId)], [...branches.map((branch) => branch.id)]);
  for (const [index, card] of preview.after.entries()) {
    assert.equal(card.level, 3);
    assert.equal(battle.getCardStats(card).text, branches[index].text, '進化先の効果は定義から計算する');
  }
  assert.equal(picker.genesisCardPreview(evolving, evolving.deck[0].uid), null);
  assert.equal(picker.genesisCardPreview(evolving, null), null);

  // 再構築権限:改造できるカードだけを並べ、防衛拡張を付けた後の効果を見せる
  const rebuilding = run.chooseGenesisRight(proposed, 'genesis_rebuild');
  rebuilding.deck[1] = { ...rebuilding.deck[1], injection: 'fast' };
  const injectable = picker.genesisCardCandidates(rebuilding);
  assert.deepEqual([...injectable.map((card) => card.uid)], [...rebuilding.deck.filter((card) => !injectionIssue(card, 'defend')).map((card) => card.uid)]);
  assert.ok(!injectable.some((card) => card.uid === rebuilding.deck[1].uid), '改造済みのカードは出さない');
  const injected = picker.genesisCardPreview(rebuilding, injectable[0].uid);
  assert.equal(injected.mode, 'inject');
  assert.equal(injected.after.length, 1);
  const applied = run.applyGenesisCard(rebuilding, injectable[0].uid).deck.find((card) => card.uid === injectable[0].uid);
  assert.equal(battle.getCardStats(injected.after[0]).text, battle.getCardStats(applied).text, '強化後の表示は実際の強化結果と同じ');

  // 選べる回数を使い切ったら一覧を閉じる
  const used = run.applyGenesisCard(run.applyGenesisCard(rebuilding, injectable[0].uid), injectable[1].uid);
  assert.equal(used.intermission.remaining, 0);
  assert.equal(picker.genesisCardCandidates(used).length, 0);
});

test('追加ハプニング(裏ルート中継機・隔離サンドボックス・緊急退避バンカー)が正しく解決される', () => {
  // 数値は調整で変わるので、定義(LATE_MYSTERY)から読む
  const { relay: relayDef, sandbox, bunker } = rogue.LATE_MYSTERY;
  const fresh = run.createRun();
  // 回復が最大HPで頭打ちにならず、HPの支払いで1まで削られない残りHPにする
  const base = { ...fresh, hp: fresh.maxHp - Math.max(relayDef.heal, bunker.heal) };
  assert.ok(base.hp > Math.max(relayDef.hpCost, sandbox.hpCost, bunker.overdriveHpCost));
  const relay = run.resolveMysteryChoice(base, 'shadow_relay', 'hijack_cache', 11);
  assert.equal(relay.run.hp, base.hp - relayDef.hpCost);
  assert.equal(relay.run.deck.length, base.deck.length + 1);
  assert.equal(relay.run.reconCoins, base.reconCoins + relayDef.coins);
  assert.equal(run.resolveMysteryChoice(base, 'shadow_relay', 'patch_line', 11).run.hp, base.hp + relayDef.heal);

  const purge = run.resolveMysteryChoice(base, 'purge_sandbox', 'purge_weak', 12);
  assert.equal(purge.run.hp, base.hp - sandbox.hpCost);
  assert.equal(purge.run.deck.length, base.deck.length - 1);

  const heal = run.resolveMysteryChoice(base, 'emergency_bunker', 'full_tune', 13);
  assert.equal(heal.run.hp, base.hp + bunker.heal);

  const train = run.resolveMysteryChoice(base, 'emergency_bunker', 'overdrive_train', 14);
  assert.equal(train.run.hp, base.hp - bunker.overdriveHpCost);
  const xpOf = (r) => r.deck.reduce((sum, c) => sum + c.xp, 0);
  assert.equal(xpOf(train.run) - xpOf(base), bunker.overdriveXp * bunker.overdriveCards);

  // 説明文も同じ数値を使う
  const relayChoice = rogue.MYSTERY_EVENTS.shadow_relay.choices.find((choice) => choice.id === 'hijack_cache');
  assert.ok(relayChoice.label.includes(String(relayDef.hpCost)));
});

test('強化カード選択画面(休憩マス)は、Lv.1→Lv.2と、Lv.2→Lv.3の進化先を実際の強化結果どおりに見せる', () => {
  const picker = load(new URL('../src/game/deckbattle/upgradePicker.ts', import.meta.url));
  const cards = load(new URL('../src/game/deckbattle/cards.ts', import.meta.url));
  const { acquireCurse } = load(new URL('../src/game/deckbattle/curses.ts', import.meta.url));
  const base = acquireCurse(run.createRun(), 'memory_leak');
  const curse = base.deck.at(-1);
  const evolvableIndex = base.deck.findIndex((card) => cards.getEvolutionBranches(card.defId, base.loadoutId).length > 0);
  base.deck[evolvableIndex] = { ...base.deck[evolvableIndex], level: 2 };
  const maxedIndex = base.deck.findIndex((card, index) => index !== evolvableIndex && !battle.getCardDefinition(card.defId).unplayable);
  base.deck[maxedIndex] = { ...base.deck[maxedIndex], level: 3 };

  const candidates = picker.restUpgradeCandidates(base);
  assert.ok(!candidates.some((card) => card.uid === curse.uid), '呪いは強化できない');
  assert.ok(!candidates.some((card) => card.uid === base.deck[maxedIndex].uid), 'Lv.3は強化できない');
  assert.equal(picker.restUpgradePreview(base, curse.uid), null);
  assert.equal(picker.restUpgradePreview(base, null), null);

  // Lv.1:強化後の1枚を、実際に applyRestAction した結果と同じ効果で見せる
  const lv1 = candidates.find((card) => card.level === 1);
  const levelUp = picker.restUpgradePreview(base, lv1.uid);
  const applied = run.applyRestAction(base, { type: 'upgrade', cardUid: lv1.uid }).run.deck.find((card) => card.uid === lv1.uid);
  assert.equal(levelUp.mode, 'levelup');
  assert.equal(levelUp.after.length, 1);
  assert.equal(levelUp.after[0].level, 2);
  assert.equal(battle.getCardStats(levelUp.after[0]).text, battle.getCardStats(applied).text);

  // Lv.2:進化先の候補をすべて見せる
  const lv2 = base.deck[evolvableIndex];
  const evolve = picker.restUpgradePreview(base, lv2.uid);
  const branches = cards.getEvolutionBranches(lv2.defId, base.loadoutId);
  assert.equal(evolve.mode, 'evolve');
  assert.deepEqual([...evolve.after.map((card) => card.branchId)], [...branches.map((branch) => branch.id)]);
  assert.ok(run.applyRestAction(base, { type: 'upgrade', cardUid: lv2.uid }).run.pendingEvolutions.includes(lv2.uid));
  for (const [index, card] of evolve.after.entries()) {
    assert.equal(battle.getCardStats(card).text, branches[index].text);
  }
});

test('経験値を渡す画面は、カードの下の一言と「今 → 後」を実際に経験値を渡した結果どおりに見せる', () => {
  const picker = load(new URL('../src/game/deckbattle/upgradePicker.ts', import.meta.url));
  const cards = load(new URL('../src/game/deckbattle/cards.ts', import.meta.url));
  const { acquireCurse } = load(new URL('../src/game/deckbattle/curses.ts', import.meta.url));
  const reward = run.BATTLE_XP_REWARD;
  const base = { ...acquireCurse(run.createRun(), 'memory_leak'), pendingBattleXp: reward };
  const curse = base.deck.at(-1);
  const playable = base.deck.map((card, index) => ({ card, index }))
    .filter(({ card }) => !battle.getCardDefinition(card.defId).unplayable);
  const evolvable = playable.filter(({ card }) => cards.getEvolutionBranches(card.defId, base.loadoutId).length > 0);
  const [evolveAt, maxedAt] = evolvable.map(({ index }) => index);
  const levelUpAt = playable.find(({ index }) => index !== evolveAt && index !== maxedAt).index;
  // 経験値を渡すとちょうど Lv.2 / Lv.3 に届くカードと、最終進化済みのカードを作る
  base.deck[levelUpAt] = { ...base.deck[levelUpAt], level: 1, xp: Math.max(0, run.XP_TO_LV2 - reward) };
  base.deck[evolveAt] = { ...base.deck[evolveAt], level: 2, xp: Math.max(run.XP_TO_LV2, run.XP_TO_LV3 - reward) };
  const maxedBranch = cards.getEvolutionBranches(base.deck[maxedAt].defId, base.loadoutId)[0];
  base.deck[maxedAt] = { ...base.deck[maxedAt], level: 3, xp: run.XP_TO_LV3, branchId: maxedBranch.id };

  const candidates = picker.battleXpCandidates(base);
  assert.ok(!candidates.some((card) => card.uid === curse.uid), '呪いは一覧に出さない');
  assert.ok(candidates.some((card) => card.uid === base.deck[maxedAt].uid), '最終進化済みは一覧に出す(押せない)');
  assert.equal(picker.battleXpPreview(base, null), null);
  assert.equal(picker.battleXpPreview({ ...base, pendingBattleXp: undefined }, base.deck[levelUpAt].uid), null);

  // どのカードも、一言の色と「今 → 後」が previewBattleXpReward / applyBattleXpReward の結果と一致する
  for (const card of candidates) {
    const expected = run.previewBattleXpReward(base, card.uid);
    const note = picker.battleXpNote(base, card.uid);
    const preview = picker.battleXpPreview(base, card.uid);
    assert.ok(note.text.includes(`${expected.currentXp}→${expected.nextXp}`) || expected.isMaxed);
    if (expected.isMaxed) {
      assert.equal(note.tone, 'max');
      assert.equal(preview, null, '最終進化済みは選べない');
      continue;
    }
    const after = run.applyBattleXpReward(base, card.uid).run;
    const afterCard = after.deck.find((item) => item.uid === card.uid);
    assert.deepEqual({ ...preview.xp }, { from: card.xp, to: afterCard.xp });
    if (expected.willEvolve) {
      assert.equal(note.tone, 'evolve');
      assert.equal(preview.mode, 'evolve');
      assert.ok(after.pendingEvolutions.includes(card.uid));
      const branches = cards.getEvolutionBranches(card.defId, base.loadoutId);
      assert.deepEqual([...preview.after.map((item) => item.branchId)], [...branches.map((branch) => branch.id)]);
    } else if (expected.willLevelUp) {
      assert.equal(note.tone, 'levelup');
      assert.equal(preview.mode, 'levelup');
      assert.equal(preview.after[0].level, afterCard.level);
      assert.ok(note.text.includes(`Lv.${expected.nextLevel}`));
    } else {
      assert.equal(note.tone, 'xp');
      assert.equal(preview.mode, 'xp');
      assert.equal(preview.after[0].level, card.level);
    }
  }
  assert.equal(picker.battleXpNote(base, base.deck[levelUpAt].uid).tone, 'levelup');
  assert.equal(picker.battleXpNote(base, base.deck[evolveAt].uid).tone, 'evolve');
  assert.equal(picker.battleXpNote(base, base.deck[maxedAt].uid).tone, 'max');
  // レベルが変わらないカード:Lv.2 に届かない量だけ渡す場合
  if (run.XP_TO_LV2 > 1) {
    const small = { ...base, pendingBattleXp: run.XP_TO_LV2 - 1 };
    const fresh = { ...base.deck[levelUpAt], xp: 0 };
    small.deck = base.deck.map((card) => (card.uid === fresh.uid ? fresh : card));
    assert.equal(picker.battleXpNote(small, fresh.uid).tone, 'xp');
    assert.equal(picker.battleXpPreview(small, fresh.uid).mode, 'xp');
  }
});

test('デッキを見る画面の分類・並び替えは、元のデッキを変えずにカードの定義どおりに並べる', () => {
  const pile = load(new URL('../src/game/deckbattle/pileView.ts', import.meta.url));
  const { acquireCurse } = load(new URL('../src/game/deckbattle/curses.ts', import.meta.url));
  const deck = acquireCurse(run.createRun(), 'memory_leak').deck.map((card, index) => ({ ...card, level: (index % 3) + 1 }));
  const before = deck.map((card) => card.uid);
  const def = (card) => battle.getCardDefinition(card.defId);
  const uids = (cards) => [...cards.map((card) => card.uid)];

  assert.deepEqual(uids(pile.filterAndSortCards(deck, 'all', 'acquired')), [...before], '獲得順はそのまま');
  for (const kind of ['attack', 'defense', 'utility', 'curse']) {
    assert.deepEqual(uids(pile.filterAndSortCards(deck, kind, 'acquired')), uids(deck.filter((card) => def(card).kind === kind)));
  }
  const costs = pile.filterAndSortCards(deck, 'all', 'cost').map((card) => battle.getCardStats(card).cost);
  assert.deepEqual([...costs], [...costs].sort((a, b) => a - b), 'コストの小さい順');
  const levels = pile.filterAndSortCards(deck, 'all', 'level').map((card) => card.level);
  assert.deepEqual([...levels], [...levels].sort((a, b) => b - a), 'レベルの高い順');
  const rank = { common: 0, uncommon: 1, rare: 2 };
  const rarities = pile.filterAndSortCards(deck, 'all', 'rarity').map((card) => rank[def(card).rarity]);
  assert.deepEqual([...rarities], [...rarities].sort((a, b) => b - a), 'レアリティの高い順');
  const names = pile.filterAndSortCards(deck, 'all', 'name').map((card) => battle.getCardStats(card).name);
  assert.deepEqual([...names], [...names].sort((a, b) => a.localeCompare(b, 'ja')), '名前順');
  assert.deepEqual(uids(deck), [...before], '元のデッキの並びは変えない');
});

test('クイズ正解の経験値を渡す画面は、applyQuizXpReward と同じ条件で選べるカードと「今 → 後」を見せる', () => {
  const picker = load(new URL('../src/game/deckbattle/upgradePicker.ts', import.meta.url));
  const cards = load(new URL('../src/game/deckbattle/cards.ts', import.meta.url));
  const base = run.createRun();
  const evolvable = base.deck.findIndex((card) => cards.getEvolutionBranches(card.defId, base.loadoutId).length > 0);
  const branch = cards.getEvolutionBranches(base.deck[evolvable].defId, base.loadoutId)[0];
  base.deck[evolvable] = { ...base.deck[evolvable], level: 3, xp: run.XP_TO_LV3, branchId: branch.id };
  const maxed = base.deck[evolvable];
  const fresh = base.deck.find((card) => card.uid !== maxed.uid);

  // ほかに渡せるカードがあるうちは、最終進化済みには渡せない
  assert.equal(picker.canPickQuizXpCard(base, maxed.uid), false);
  assert.equal(picker.quizXpPreview(base, maxed.uid), null);
  assert.equal(picker.quizXpNote(base, maxed.uid).tone, 'max');
  assert.throws(() => run.applyQuizXpReward(base, maxed.uid));

  // 渡せるカードは、実際に applyQuizXpReward した結果どおりに見せる
  assert.equal(picker.canPickQuizXpCard(base, fresh.uid), true);
  const expected = run.previewQuizXpReward(base, fresh.uid);
  const after = run.applyQuizXpReward(base, fresh.uid).run.deck.find((card) => card.uid === fresh.uid);
  const preview = picker.quizXpPreview(base, fresh.uid);
  assert.deepEqual({ ...preview.xp }, { from: fresh.xp, to: after.xp });
  assert.equal(preview.mode, expected.willEvolve ? 'evolve' : expected.willLevelUp ? 'levelup' : 'xp');
  assert.ok(picker.quizXpNote(base, fresh.uid).text.includes(`${expected.currentXp}→${expected.nextXp}`));

  // デッキ全部が最終進化済みなら、最終進化済みのカードにも渡せる
  const allMaxed = {
    ...base,
    deck: base.deck.map((card) => {
      const first = cards.getEvolutionBranches(card.defId, base.loadoutId)[0];
      return first ? { ...card, level: 3, xp: run.XP_TO_LV3, branchId: first.id } : card;
    }).filter((card) => card.branchId),
  };
  const target = allMaxed.deck[0];
  assert.equal(picker.canPickQuizXpCard(allMaxed, target.uid), true);
  assert.equal(picker.quizXpPreview(allMaxed, target.uid).mode, 'xp');
});

const eliteModule = load(new URL('../src/game/deckbattle/act1Elites.ts', import.meta.url));
const act1Battle = (enemyIds, deck = []) => battle.createBattle({ deck, playerHp: 1000, playerMaxHp: 1000, enemyIds, seed: 601, act: 1 });

test('OVERDRIVE: 固定初動、予告と4ヒット、冷却、保存復元', () => {
  let state = act1Battle(['overdrive']);
  assert.equal(state.enemies[0].act1Elite.gauge, eliteModule.OVERDRIVE_START_GAUGE);
  for (let i = 0; i < 3; i++) {
    assert.equal(battle.getEnemyIntent(state.enemies[0]).label, eliteModule.ELITE_PATTERNS.overdrive[i].label);
    state = battle.endTurn(state);
  }
  const intent = battle.getEnemyIntent(state.enemies[0]);
  assert.match(intent.label, /オーバードライブ/);
  assert.equal(state.turn, 4);
  const restored = JSON.parse(JSON.stringify(state));
  assert.equal(battle.getEnemyIntent(restored.enemies[0]).label, intent.label);
  state = battle.endTurn(restored);
  const hits = state.lastEnemyActions.filter((action) => action.kind === 'attack');
  assert.equal(hits.length, intent.hits);
  assert.equal(hits.reduce((damage, hit) => damage + hit.damage, 0), intent.amount * intent.hits);
  const hpBefore = state.enemies[0].hp;
  state = battle.endTurn(state);
  assert.ok(state.enemies[0].hp < hpBefore);
  assert.equal(state.enemies[0].act1Elite.gauge, 0);
  assert.equal(state.enemies[0].vulnerable, 2);
});

test('OVERDRIVE: 保存済みの旧ゲージを維持し、高難度の予告を実攻撃に適用する', () => {
  const state = battle.createBattle({ deck:[], playerHp:1000, playerMaxHp:1000,
    enemyIds:['overdrive'], seed:601, act:1, securityLevel:5 });
  state.enemies[0].act1Elite.gauge = 0;
  let restored = JSON.parse(JSON.stringify(state));
  for (let index=0;index<4;index++) restored=battle.endTurn(restored);
  assert.equal(restored.turn,5);
  const intent=battle.getEnemyIntent(restored.enemies[0]);
  assert.match(intent.label,/オーバードライブ/);
  const after=battle.endTurn(restored);
  assert.equal(restored.player.hp-after.player.hp,intent.amount*intent.hits);
});

test('BREAKER: FWを先に処理し、装甲破壊ヒットは軽減なし、補修は一度', () => {
  const deck = [{ uid: 'c1', defId: 'ssh_brute', level: 1, xp: 0 }];
  let state = act1Battle(['breaker'], deck);
  const enemy = state.enemies[0];
  const attack = battle.getCardStats(deck[0]).effects[0].amount;
  enemy.block = 1;
  const armoured = play(state, 'c1');
  assert.equal(enemy.hp - armoured.enemies[0].hp, Math.floor((attack - 1) * (1 - eliteModule.BREAKER_REDUCTION)));
  enemy.act1Elite.armor = 1;
  state = play(state, 'c1');
  assert.equal(enemy.hp - state.enemies[0].hp, attack - 1);
  assert.equal(state.enemies[0].act1Elite.armor, 0);
  for (let i = 0; i < 4; i++) state = battle.endTurn(state);
  assert.equal(state.enemies[0].act1Elite.repaired, true);
  state.enemies[0].act1Elite.armor = 0;
  for (let i = 0; i < 6; i++) state = battle.endTurn(state);
  assert.equal(state.enemies[0].act1Elite.armor, 0);
});

test('TRAPPER: 予告の罠を設置し、該当カードの効果後に一回だけ発動', () => {
  const deck = [{ uid: 'c1', defId: 'firewall', level: 1, xp: 0 }];
  const state = act1Battle(['trapper'], deck);
  const predicted = eliteModule.eliteTrap(state.enemies[0]);
  const next = battle.endTurn(state);
  assert.equal(next.enemies[0].act1Elite.trap, predicted);
  assert.notEqual(eliteModule.eliteTrap(next.enemies[0]), predicted);
  next.enemies[0].act1Elite.trap = 'defense';
  const result = play(next, 'c1');
  assert.equal(result.enemies[0].act1Elite.trap, undefined);
  assert.equal(result.player.block, Math.max(0, battle.getCardStats(deck[0]).effects[0].amount - eliteModule.TRAPPER_FW_LOSS));
});

test('TRAPPER: 復元した攻撃罠は攻撃を1回通した後にFWを得る', () => {
  const deck=['c1','c2'].map(uid=>({uid,defId:'ssh_brute',level:1,xp:0}));
  const state=act1Battle(['trapper'],deck);
  state.enemies[0].act1Elite.trap='attack';
  const restored=JSON.parse(JSON.stringify(state));
  const triggered=play(restored,'c1');
  assert.ok(triggered.enemies[0].hp<restored.enemies[0].hp);
  assert.equal(triggered.enemies[0].block,eliteModule.TRAPPER_ATTACK_FW);
  assert.equal(triggered.enemies[0].act1Elite.trap,undefined);
  const twice=play(triggered,'c2');
  assert.ok(twice.enemies[0].block<triggered.enemies[0].block);
});

test('Phase 4.1: TRAPPERの罠設置とゲートの権限検査は攻撃予告どおりにFWで防げる', () => {
  for (const id of ['trapper', 'zero_trust_gate']) for (let securityLevel = 0; securityLevel <= 5; securityLevel++) {
    let state = battle.createBattle({ enemyIds:[id], deck:[], playerHp:100, playerMaxHp:100, act:1, securityLevel, seed:601 });
    if (id === 'zero_trust_gate') state = battle.endTurn(state);
    const enemy = state.enemies[0];
    const intent = battle.getEnemyIntent(enemy, state.enemies, state);
    const amount = intent.type === 'detect' ? intent.damage : intent.amount;
    assert.ok(amount > 0);
    state.player.block = amount;
    const next = battle.endTurn(JSON.parse(JSON.stringify(state)));
    const attack = next.lastEnemyActions.find(event => event.kind === 'attack');
    assert.equal(attack.blocked, amount, id);
    assert.equal(attack.damage, 0, id);
    if (id === 'trapper') assert.ok(next.enemies[0].act1Elite.trap);
    else assert.ok(next.lastEnemyActions.some(event => event.kind === 'detect'));
  }
});

test('Phase 4.1: 全ACTの実編成プレビューは通常戦・強敵・ボスを含み、全難易度で初期化できる', () => {
  const { getBattleFormations, generateRunMap } = load(new URL('../src/game/deckbattle/map.ts', import.meta.url));
  for (const act of [1,2,3]) {
    const formations = getBattleFormations(act);
    assert.equal(formations.filter(entry => entry.kind === 'boss').length, 3);
    const available = new Set(formations.map(entry => entry.kind + ':' + entry.enemyIds.join('+')));
    for (let seed = 1; seed <= 12; seed++) {
      for (const node of Object.values(generateRunMap(seed, act).nodes)) {
        if (['battle','elite','boss'].includes(node.kind)) assert.ok(available.has(node.kind + ':' + node.enemyIds.join('+')));
      }
    }
    for (const { enemyIds } of formations) for (let securityLevel = 0; securityLevel <= 5; securityLevel++) {
      const state = battle.createBattle({ enemyIds, deck:[], playerHp:1000, playerMaxHp:1000, act, securityLevel, seed:601 });
      for (const enemy of state.enemies) assert.ok(Number.isFinite(enemy.hp) && enemy.hp > 0);
      const restored = JSON.parse(JSON.stringify(state));
      assert.deepEqual(restored.enemies.map(enemy => enemy.hp), Array.from(state.enemies, enemy => enemy.hp));
      const next = battle.endTurn(restored);
      assert.ok(Number.isFinite(next.player.hp) && next.player.hp >= 0);
    }
  }
});

test('HIVE: 護衛復活は一度だけで復活ターンは行動せず、本体撃破で停止', () => {
  const deck = [{ uid: 'c1', defId: 'ssh_brute', level: 1, xp: 0 }];
  let state = act1Battle(eliteModule.act1EliteFormation('hive', ''), deck);
  const [hive, drone] = state.enemies;
  hive.act1Elite.step = 4;
  drone.hp = 0;
  state = battle.endTurn(state);
  assert.equal(state.enemies[1].hp, Math.ceil(drone.maxHp / 2));
  assert.equal(state.enemies[1].act1Elite.step, drone.act1Elite.step);
  state.enemies[1].hp = 0;
  state.enemies[0].act1Elite.step = 4;
  state = battle.endTurn(state);
  assert.equal(state.enemies[1].hp, 0);
  state.enemies[0].hp = 1;
  state.hand = ['c1'];
  state = play(state, 'c1', hive.uid);
  assert.equal(state.status, 'won');
  assert.ok(state.enemies.every((enemy) => enemy.hp === 0));
});

test('ACT1強敵: 全6難易度で初期化、階層と編成の抽選を再現', () => {
  const { generateRunMap } = load(new URL('../src/game/deckbattle/map.ts', import.meta.url));
  for (const id of eliteModule.ACT1_ELITES) {
    for (let securityLevel = 0; securityLevel <= 5; securityLevel++) {
      const enemyIds = eliteModule.act1EliteFormation(id, '');
      const state = battle.createBattle({ deck: [], playerHp: 100, playerMaxHp: 100, enemyIds, seed: 1, securityLevel, act: 1 });
      assert.equal(state.enemies[0].act1Elite.gauge, id === 'overdrive' ? eliteModule.OVERDRIVE_START_GAUGE : 0);
      assert.ok(battle.getEnemyIntent(state.enemies[0], state.enemies).label);
    }
  }
  const seen = new Set();
  for (let seed = 1; seed <= 120; seed++) {
    const map = generateRunMap(seed);
    assert.equal(JSON.stringify(map), JSON.stringify(generateRunMap(seed)));
    for (const node of Object.values(map.nodes).filter((entry) => entry.kind === 'elite')) {
      const id = node.enemyIds[0];
      seen.add(id);
      if (id === 'hive') {
        assert.ok(node.floor >= 8);
        assert.equal(node.enemyIds.join(','), 'hive,hive_drone,hive_drone');
      }
      if (id === 'breaker') assert.ok(node.floor >= 7);
      if (id === 'zero_trust_gate') assert.equal(node.enemyIds.length, node.floor >= 8 ? 2 : 1);
    }
  }
  assert.equal(seen.size, eliteModule.ACT1_ELITES.length);
});

test('ゲート: ACT1だけ新周期を使い、旧状態の予告が読める', () => {
  let state = act1Battle(['zero_trust_gate']);
  const old = JSON.parse(JSON.stringify(state));
  delete old.enemies[0].act1Elite;
  assert.equal(battle.getEnemyIntent(old.enemies[0]).label, undefined);
  assert.equal(battle.getEnemyIntent(state.enemies[0]).label, eliteModule.ELITE_PATTERNS.zero_trust_gate[0].label);
  for (let step = 0; step < 6; step++) {
    assert.equal(battle.getEnemyIntent(state.enemies[0]).label, eliteModule.ELITE_PATTERNS.zero_trust_gate[step].label);
    state = battle.endTurn(state);
  }
  assert.equal(state.enemies[0].block, 0);
  assert.equal(state.enemies[0].vulnerable, 2);
});

test('HIVE: 同期攻撃は残存数を反映し、防衛命令のFWは護衛行動後にも残る', () => {
  let state = act1Battle(eliteModule.act1EliteFormation('hive', ''));
  state = battle.endTurn(state);
  const intact = battle.getEnemyIntent(state.enemies[0], state.enemies);
  state.enemies[2].hp = 0;
  const reduced = battle.getEnemyIntent(state.enemies[0], state.enemies);
  assert.ok(intact.amount > reduced.amount);
  state.enemies[2].hp = state.enemies[2].maxHp;
  state = battle.endTurn(battle.endTurn(state));
  assert.ok(state.enemies.slice(1).every((enemy) => enemy.block > 0));
});

const relicSprites = load(new URL('../src/game/deckbattle/relicSprites.ts', import.meta.url));

test('レリックのドット絵:全レリックに16×16の別々の絵があり、縁取りと陰影が付く', () => {
  const { RELIC_SPRITES, RELIC_SPRITE_SIZE, RELIC_SPRITE_MATERIALS, RELIC_SPRITE_FLAT, RELIC_SPRITE_OUTLINE } = relicSprites;
  const ids = Object.keys(relics.RELIC_DEFINITIONS);
  const known = new Set(['.', ...Object.keys(RELIC_SPRITE_MATERIALS), ...Object.keys(RELIC_SPRITE_FLAT)]);
  const seen = new Map();
  for (const id of ids) {
    const grid = RELIC_SPRITES[id];
    assert.ok(grid, `${id} の絵がない`);
    assert.equal(grid.length, RELIC_SPRITE_SIZE, id);
    for (const row of grid) {
      assert.equal(row.length, RELIC_SPRITE_SIZE, `${id}: ${row}`);
      for (const ch of row) assert.ok(known.has(ch), `${id}: 未定義の文字 ${ch}`);
    }
    // 縁取りが付くよう、外周1マスは空けておく
    assert.equal(grid[0] + grid[RELIC_SPRITE_SIZE - 1], '.'.repeat(RELIC_SPRITE_SIZE * 2), `${id}: 上下の端`);
    assert.ok(grid.every((row) => row[0] === '.' && row[RELIC_SPRITE_SIZE - 1] === '.'), `${id}: 左右の端`);
    const key = grid.join('');
    assert.equal(seen.get(key), undefined, `${id} と ${seen.get(key)} が同じ絵`);
    seen.set(key, id);
  }
  assert.deepEqual(Object.keys(RELIC_SPRITES).sort(), [...ids].sort());

  // 縁取り:絵に接する透明マスは縁取りの色、離れたマスは透明。素材は上の縁が明るく下の縁が暗い
  const [light, mid, dark] = RELIC_SPRITE_MATERIALS.c;
  const row = '.'.repeat(RELIC_SPRITE_SIZE);
  const block = [...Array(RELIC_SPRITE_SIZE)].map((_, y) => (y >= 2 && y <= 4 ? '..ccc' + row.slice(5) : row));
  const shaded = relicSprites.shadeRelicSprite(block);
  assert.equal(shaded[2][1], RELIC_SPRITE_OUTLINE);
  assert.equal(shaded[0][0], null);
  assert.deepEqual([shaded[2][3], shaded[3][3], shaded[4][3]], [light, mid, dark]);
  const runs = relicSprites.relicSpriteRuns(block);
  assert.deepEqual({ ...runs.find((r) => r.y === 3 && r.color === mid) }, { x: 3, y: 3, width: 1, color: mid });
});

const act2 = load(new URL('../src/game/deckbattle/act2Elites.ts', import.meta.url));
const act2Card = (defId, options = {}) => ({ uid: defId, defId, level: 1, xp: 0, ...options });
const act2Battle = (id, deck = [], securityLevel = 0) => battle.createBattle({
  deck, enemyIds: [id], playerHp: 1000, playerMaxHp: 1000, seed: 801, securityLevel, act: 2,
});
const act2IntentFor = (state) => battle.getEnemyIntent(state.enemies[0], state.enemies, state);
const advance = (state, count) => {
  for (let i = 0; i < count; i++) state = battle.endTurn(state);
  return state;
};

test('REFLECTOR: 多段を合算し、反射をFWで防御でき、上限と撃破時の免除が適用される', () => {
  const cards = [act2Card('ssh_brute', { level: 3, branchId: 'ssh_rapid' })];
  let state = advance(act2Battle('reflector', cards), 2);
  const enemy = state.enemies[0];
  assert.equal(enemy.act2Elite.reflection, act2.REFLECTION_CAP);
  enemy.block = 0;
  state.player.block = 2;
  const played = play(state, cards[0].uid);
  const dealt = enemy.hp - played.enemies[0].hp;
  const reflected = Math.floor(dealt * act2.REFLECTION_RATE);
  assert.ok(reflected > 2);
  assert.equal(played.player.hp, state.player.hp - (reflected - 2));
  assert.equal(played.enemies[0].act2Elite.reflection, act2.REFLECTION_CAP - reflected);

  enemy.act2Elite.reflection = 1;
  assert.equal(play(state, cards[0].uid).enemies[0].act2Elite.reflection, 0);
  enemy.hp = 1;
  const won = play(state, cards[0].uid);
  assert.equal(won.status, 'won');
  assert.equal(won.player.hp, state.player.hp);
});

test('REFLECTOR: ウイルスと反撃では反射せず、障壁は次の敵行動までに解除', () => {
  const state = advance(act2Battle('reflector'), 2);
  state.enemies[0].burn = { amount: 20, turns: 1 };
  state.player.retaliate = 20;
  state.player.block = 100;
  const next = battle.endTurn(state);
  assert.equal(next.player.hp, state.player.hp);
  assert.equal(next.enemies[0].act2Elite.reflection, undefined);
  assert.ok(next.enemies[0].hp < state.enemies[0].hp);
  assert.ok(!next.log.some((entry) => entry.message.startsWith('REFLECTOR // 反射 ')));
});

test('PARASITE: 吸収は攻撃より先、回復と蓄積は上限付き、バーストで消費する', () => {
  let state = advance(act2Battle('parasite'), 1);
  state.player.block = act2.PARASITE_ABSORB + 1;
  const absorption = act2IntentFor(state);
  state = battle.endTurn(state);
  assert.equal(state.enemies[0].act2Elite.energy, act2.PARASITE_ABSORB);
  assert.equal(state.lastEnemyActions.find((e) => e.kind === 'attack').damage, absorption.amount - 1);
  state.enemies[0].hp -= 20;
  const hp = state.enemies[0].hp;
  const drain = act2IntentFor(state);
  state = battle.endTurn(state);
  assert.equal(state.enemies[0].hp - hp, Math.min(4, Math.floor(drain.amount / 4)));
  state.player.block = 30;
  state = battle.endTurn(state);
  assert.equal(state.enemies[0].act2Elite.energy, act2.PARASITE_CAP);
  const burst = act2IntentFor(state);
  assert.equal(burst.amount, act2.ACT2_PATTERNS.parasite[4].amount + act2.PARASITE_CAP);
  state = battle.endTurn(state);
  assert.equal(state.enemies[0].act2Elite.energy, 0);
});

test('CHRONOS: 3Tで崩壊、演算中断時は予告変更と再開までの間隔がある', () => {
  let state = advance(act2Battle('chronos'), 2);
  assert.equal(state.enemies[0].act2Elite.countdown, 3);
  state = advance(state, 2);
  assert.equal(state.enemies[0].act2Elite.countdown, 1);
  const collapse = act2IntentFor(state);
  assert.equal(collapse.eliteAction, 'collapse');
  state.player.block = collapse.amount;
  state = battle.endTurn(state);
  assert.equal(state.lastEnemyActions.find((e) => e.kind === 'attack').damage, 0);
  assert.equal(act2IntentFor(state).eliteAction, 'resync');
  state = advance(state, 3);
  assert.equal(state.enemies[0].act2Elite.countdown, 3);
  state.enemies[0].burn = { amount: act2.CHRONOS_STABILITY, turns: 1 };
  state = battle.endTurn(state);
  assert.ok(state.lastEnemyActions.some((e) => e.action === 'interrupt'));
  assert.equal(state.enemies[0].vulnerable, 2);
  assert.equal(act2IntentFor(state).label, act2.ACT2_PATTERNS.chronos[0].label);
});

test('CHRONOS: 実HPダメージ、反撃、新規ジャミングで安定度が下がる', () => {
  const strike = act2Card('ssh_brute');
  const jam = act2Card('rate_limit', { level: 3, branchId: 'rate_throttle' });
  let state = advance(act2Battle('chronos', [strike, jam]), 2);
  state.enemies[0].block = 30;
  state = play(state, strike.uid);
  assert.equal(state.enemies[0].act2Elite.stability, act2.CHRONOS_STABILITY);
  state = play(state, jam.uid);
  assert.equal(state.enemies[0].act2Elite.stability, act2.CHRONOS_STABILITY - 5);
  state.enemies[0].act2Elite.stability = 1;
  state.player.retaliate = 10;
  state = battle.endTurn(state);
  assert.equal(act2IntentFor(state).eliteAction, 'interrupt');
  assert.equal(battle.endTurn(state).enemies[0].vulnerable, 2);
});

test('REPLICATOR: 予告の対象を固定し、召喚ターンは行動せず、総数・同時数を超えない', () => {
  let state = advance(act2Battle('replicator', [], 5), 2);
  const [body, first] = state.enemies;
  const expected = Math.round(Math.round(hp('replicator_clone') * rogue.ACT_ENEMY_SCALE[2].hp) * rogue.getSecurityScale(5).enemyHp);
  assert.equal(first.hp, expected);
  assert.ok(state.lastEnemyActions.every((e) => e.enemyUid === body.uid));
  state = advance(state, 2);
  assert.equal(act2.replicas(state.enemies).length, 2);
  const target = state.enemies.find((e) => e.uid === state.enemies[0].act2Elite.mergeUid);
  assert.ok(act2IntentFor(state).label.includes(target.name));
  target.hp = 0;
  assert.equal(act2IntentFor(state).eliteAction, 'corrupt');
  state = battle.endTurn(state);
  assert.equal(act2.replicas(state.enemies).length, 1);
  for (let i = 0; i < 14; i++) {
    state = battle.endTurn(state);
    assert.ok(act2.replicas(state.enemies).length <= 2);
  }
  assert.equal(state.enemies[0].act2Elite.spawned, act2.REPLICATION_CAP);
  assert.ok(state.enemies[0].attackBonus <= act2.REPLICA_MERGE_ATTACK_CAP);
});

test('REPLICATOR: 本体撃破で分身が消え、再統合は選んだ分身だけを回復と強化に変換', () => {
  const strike = act2Card('ssh_brute');
  let state = advance(act2Battle('replicator', [strike]), 4);
  const body = state.enemies[0];
  body.hp -= 30;
  const target = state.enemies.find((e) => e.uid === body.act2Elite.mergeUid);
  const expected = Math.min(act2.REPLICA_MERGE_HEAL, Math.floor(target.hp / 2));
  const restored = JSON.parse(JSON.stringify(state));
  assert.equal(act2IntentFor(restored).label, act2IntentFor(state).label);
  state = battle.endTurn(restored);
  assert.equal(state.enemies[0].hp, body.hp + expected);
  assert.equal(state.enemies[0].attackBonus, act2.REPLICA_MERGE_ATTACK);
  assert.equal(state.enemies.find((e) => e.uid === target.uid).hp, 0);
  state.enemies[0].hp = 1;
  const won = play(state, strike.uid, body.uid);
  assert.equal(won.status, 'won');
  assert.ok(won.enemies.every((e) => e.hp === 0));
  const operations = load(new URL('../src/game/deckbattle/operationReport.ts', import.meta.url));
  const report = operations.recordReportBattle(run.createRun(), won);
  assert.equal(report.battles.at(-1).defeated.join(','), body.name);
});

test('GUARDIANとMIRROR: 旧行動を維持でき、新モードとカード分類で予告が変化', () => {
  let state = act2Battle('guardian_proxy');
  const legacy = JSON.parse(JSON.stringify(state));
  delete legacy.enemies[0].act2Elite;
  assert.equal(act2IntentFor(legacy).label, undefined);
  for (const [step, move] of act2.ACT2_PATTERNS.guardian_proxy.entries()) {
    assert.equal(act2IntentFor(state).label, move.label);
    state = battle.endTurn(state);
    if (step === 2) {
      assert.equal(state.enemies[0].act2Elite.offensive, true);
      assert.equal(state.enemies[0].block, 0);
    }
  }
  assert.equal(state.enemies[0].act2Elite.offensive, false);
  const cards = [act2Card('ssh_brute'), act2Card('firewall'), act2Card('port_scan')];
  state = act2Battle('mirror_daemon', cards);
  assert.equal(act2IntentFor(state).label, '通常模倣');
  const oldMirror = JSON.parse(JSON.stringify(state));
  delete oldMirror.enemies[0].act2Elite;
  assert.equal(act2IntentFor(oldMirror).label, undefined);
  for (const [card, label] of [['ssh_brute', '攻撃模倣'], ['firewall', '防御模倣'], ['port_scan', '演算模倣']]) {
    state = play(state, card);
    assert.equal(act2IntentFor(state).label, label);
  }
  const amount = act2IntentFor(state).damage;
  const resolved = battle.endTurn(state);
  assert.equal(resolved.lastEnemyActions.find((e) => e.kind === 'attack').damage, amount - state.player.block);
});

test('ACT2: 4チーム×6難易度の初期化と、分身がいる戦闘のチェックポイントを復元', () => {
  const checkpoint = load(new URL('../src/game/deckbattle/runCheckpoint.ts', import.meta.url));
  const maps = load(new URL('../src/game/deckbattle/map.ts', import.meta.url));
  for (const loadoutId of rogue.ALL_LOADOUT_IDS) for (let securityLevel = 0; securityLevel <= 5; securityLevel++) {
    const r = run.createRun({ loadoutId, securityLevel });
    for (const id of act2.ACT2_ELITES) {
      const state = battle.createBattle({
        deck: r.deck, playerHp: r.hp, playerMaxHp: r.maxHp, enemyIds: [id], seed: 801, act: 2, securityLevel,
      });
      assert.equal(state.enemies[0].act2Elite.step, 0);
      assert.ok(act2IntentFor(state).label);
    }
  }
  const map = maps.generateRunMap(801, 2);
  const r = { ...run.createRun(), act: 2, map, currentNodeId: map.startId };
  const battleState = advance(act2Battle('replicator'), 4);
  let serialized = null;
  checkpoint.saveRunCheckpoint({ run: r, battle: battleState, view: { phase: 'battle' } }, {
    setItem: (_key, value) => { serialized = value; },
  });
  const restored = checkpoint.readRunCheckpoint({ getItem: () => serialized });
  assert.ok(restored);
  assert.equal(act2IntentFor(restored.battle).label, act2IntentFor(battleState).label);
  assert.equal(JSON.stringify(battle.endTurn(restored.battle)), JSON.stringify(battle.endTurn(battleState)));
});

const act3 = load(new URL('../src/game/deckbattle/act3Elites.ts', import.meta.url));
const act3Battle = (id, deck = [], securityLevel = 0) => battle.createBattle({
  deck, enemyIds: id === 'archive_guardian' ? act3.ARCHIVE_FORMATION : [id],
  playerHp: 1000, playerMaxHp: 1000, seed: 901, securityLevel, act: 3,
});
const act3Move = (state) => battle.getEnemyIntent(state.enemies[0], state.enemies, state);

test('ADAPT: 実HPダメージから耐性を選び、軽減上限と2ターンの期限を守る', () => {
  const attack = act2Card('ssh_brute');
  let state = act3Battle('adapt', [attack]);
  state = play(state, attack.uid);
  state = advance(state, 2);
  let enemy = state.enemies[0];
  assert.equal(enemy.act3Elite.resistance.source, 'direct');
  enemy.block = 0;
  enemy.act3Elite.resistance.remaining = 1;
  const damage = battle.getCardStats(attack).effects[0].amount;
  const hit = play(state, attack.uid);
  assert.equal(enemy.hp - hit.enemies[0].hp, damage - 1);
  assert.equal(hit.enemies[0].act3Elite.resistance.remaining, 0);
  state = battle.endTurn(hit);
  assert.equal(state.enemies[0].act3Elite.resistance.remaining, act3.ADAPT_CAP);
  state = battle.endTurn(state);
  assert.equal(state.enemies[0].act3Elite.resistance, undefined);
  assert.equal(state.enemies[0].act3Elite.history, undefined);
});

test('ADAPT: 同数では最後に受けた分類を採用', () => {
  const history = [{ turn: 1, source: 'direct', damage: 10 }, { turn: 2, source: 'virus', damage: 10 }];
  assert.equal(act3.adaptSource({ step: 1, history }, 2), 'virus');
  assert.equal(act3.adaptSource({ step: 1, history }, 4), undefined);
});

test('JUDGEMENT: 妨害しても大技は発動し、予告と冷却撃破が一致する', () => {
  const attack = act2Card('ssh_brute');
  const jam = act2Card('rate_limit', { level: 3, branchId: 'rate_throttle' });
  let state = advance(act3Battle('judgement', [attack, jam]), 4);
  assert.equal(state.enemies[0].act3Elite.energy, 100);
  assert.equal(act3Move(state).amount, act3.judgementDamage(100));
  const dealt = battle.getCardStats(attack).effects[0].amount;
  state = play(state, attack.uid);
  assert.equal(state.enemies[0].act3Elite.energy, 100 - Math.floor(dealt / 2));
  state = play(state, jam.uid);
  assert.equal(state.enemies[0].act3Elite.energy, 90 - Math.floor(dealt / 2));
  state.enemies[0].burn = { amount: 120, turns: 1 };
  state = battle.endTurn(state);
  assert.ok(state.lastEnemyActions.some((event) => event.kind === 'elite' && event.label.endsWith('審判40')));
  assert.equal(state.enemies[0].act3Elite.energy, 0);
  state.enemies[0].hp = 1;
  assert.equal(battle.endTurn(state).status, 'won');
});

test('NULL: 4領域を順に使い、割引、攻守、帯域、ドローが解決される', () => {
  const defense = act2Card('firewall');
  const attack = act2Card('ssh_brute');
  const utility = act2Card('port_scan');
  let state = advance(act3Battle('null_overseer', [defense, attack, utility]), 1);
  assert.equal(state.domain.kind, 'compression');
  state = play(state, utility.uid);
  assert.equal(state.domain.discountUsed, undefined);
  assert.equal(battle.getPlayCost(state, attack.uid), 0);
  state = play(state, attack.uid);
  assert.equal(state.domain.discountUsed, true);
  assert.equal(battle.getPlayCost(state, defense.uid), 1);
  state = advance(state, 2);
  assert.equal(state.domain.kind, 'reversal');
  const fw = battle.getCardStats(defense).effects[0].amount;
  const protectedState = play(state, defense.uid);
  assert.equal(protectedState.player.block, fw - Math.floor(fw / 5));
  const enemy = state.enemies[0];
  const strike = battle.getCardStats(attack).effects[0].amount;
  assert.equal(enemy.hp - play(state, attack.uid).enemies[0].hp, strike + Math.floor(strike / 5));
  state = advance(state, 2);
  assert.equal(state.domain.kind, 'stasis');
  assert.equal(state.player.energy, state.player.maxEnergy - 1);
  assert.equal(act3Move(state).amount, Math.floor(Math.round(act3.ACT3_PATTERNS.null_overseer.at(-1).amount * state.enemies[0].attackScale) * .75));
  state = battle.endTurn(state);
  assert.equal(state.domain.kind, 'liberation');
  assert.equal(state.player.energy, state.player.maxEnergy + 1);
  assert.equal(state.enemies[0].vulnerable, 1);
});

test('PHOENIX: 多段の途中で一度復活し、残ヒットを受け、保存後も復活しない', () => {
  const attack = act2Card('ssh_brute', { level: 3, branchId: 'ssh_rapid' });
  let state = act3Battle('phoenix', [attack]);
  const initial = state.enemies[0].maxHp;
  const hit = battle.getCardStats(attack).effects[0];
  state.enemies[0].hp = 1;
  state.enemies[0].burn = { amount: 2, turns: 3 };
  state = play(state, attack.uid);
  assert.equal(state.enemies[0].hp, Math.round(initial * act3.PHOENIX_REVIVE_RATIO) - hit.amount * (hit.hits - 1));
  assert.equal(state.enemies[0].act3Elite.revived, true);
  assert.equal(state.enemies[0].burn.amount, 2);
  state = JSON.parse(JSON.stringify(state));
  state.enemies[0].hp = 1;
  assert.equal(battle.endTurn(state).status, 'won');
});

test('PHOENIX: ウイルスと反撃の初回致死で復活し、復活した行動を二重実行しない', () => {
  for (const cause of ['burn','retaliate']) {
    let state = act3Battle('phoenix');
    state.enemies[0].hp = 1;
    if (cause === 'burn') state.enemies[0].burn = { amount: 100, turns: 1 };
    else state.player.retaliate = 100;
    state = battle.endTurn(state);
    assert.equal(state.status, 'playing');
    assert.equal(state.enemies[0].act3Elite.revived, true);
    assert.equal(state.lastEnemyActions.filter((event) => event.kind === 'attack').length, 1);
  }
});

test('TIMEKEEPER: 5枚と8枚で追撃が変化。旧セーブは元周期', () => {
  const state = act3Battle('timekeeper');
  for (const [played, extra] of [[4,0],[5,act3.TIMEKEEPER_EXTRA.warning],[8,act3.TIMEKEEPER_EXTRA.overload]]) {
    state.playedThisTurn = Array(played).fill('used');
    const move = act3Move(state);
    const predicted = battle.predictConditionalMove(state, move);
    assert.equal(predicted.triggers ? move.extra : 0, extra);
    const next = battle.endTurn(state);
    assert.equal(state.player.hp - next.player.hp, move.amount + extra);
  }
  delete state.enemies[0].act3Elite;
  assert.equal(act3Move(state).label, undefined);
});

test('ARCHIVE GUARDIAN: 防御ネットワーク、修復上限、最終防衛への移行', () => {
  let state = act3Battle('archive_guardian');
  let next = battle.endTurn(state);
  assert.equal(next.lastEnemyActions.find((e) => e.kind === 'block').amount, 8);
  state.enemies[1].hp -= 10;
  state.enemies[0].act3Elite.step = 3;
  assert.equal(act3Move(state).act3Action, 'repair');
  next = battle.endTurn(state);
  assert.equal(next.enemies[0].act3Elite.repairs, 1);
  state.enemies[0].act3Elite.repairs = 2;
  assert.equal(act3Move(state).act3Action, 'sync');
  state.enemies[1].hp = 0;
  state.enemies[2].hp = 0;
  next = battle.endTurn(state);
  assert.equal(next.enemies[0].phase, 2);
  assert.ok(!next.lastEnemyActions.some((event) => event.kind === 'block'));
});

test('PANDEMIC: 汚染上限、廃棄による感染減少、召喚は一度', () => {
  const purge = act2Card('log_tamper', { level: 3, branchId: 'log_purge' });
  let state = advance(act3Battle('pandemic', [purge]), 2);
  assert.equal(state.enemies[0].act3Elite.infection, 2);
  state = play(state, purge.uid);
  assert.equal(state.enemies[0].act3Elite.infection, 0);
  assert.equal(state.enemies[0].act3Elite.generated, 2);
  state.enemies[0].hp = Math.floor(state.enemies[0].maxHp * .55);
  state = battle.endTurn(state);
  assert.equal(state.enemies[0].phase, 2);
  assert.equal(state.enemies.filter((e) => e.defId === 'null_swarm').length, 1);
  state.enemies[0].act3Elite.generated = 8;
  state.enemies[0].act3Elite.step = 0;
  assert.equal(act3Move(state).amount, act3.PANDEMIC_FALLBACK_ATTACK);
  state = advance(state, 4);
  assert.equal(state.enemies.filter((e) => e.defId === 'null_swarm').length, 1);
});

test('ACT3強敵: 全チーム・難易度で初期化し、出現候補と護衛編成がシードで再現する', () => {
  for (const team of rogue.ALL_LOADOUT_IDS) for (let level = 0; level <= 5; level++) {
    const r = run.createRun({ loadoutId: team, securityLevel: level });
    for (const id of act3.ACT3_ELITES) assert.ok(act3Move(act3Battle(id, r.deck, level)).label);
  }
  const maps = load(new URL('../src/game/deckbattle/map.ts', import.meta.url));
  const seen = new Set();
  for (let seed=1; seed<=80; seed++) {
    const map = maps.generateRunMap(seed, 3);
    assert.equal(JSON.stringify(map), JSON.stringify(maps.generateRunMap(seed, 3)));
    for (const node of Object.values(map.nodes).filter((n) => n.kind === 'elite')) {
      const [id] = node.enemyIds;
      seen.add(id);
      if (id === 'phoenix') assert.ok(node.floor >= 11);
      if (['judgement','null_overseer'].includes(id)) assert.ok(node.floor >= 7);
      if (id === 'archive_guardian') assert.equal(node.enemyIds.join(','), act3.ARCHIVE_FORMATION.join(','));
      else assert.equal(node.enemyIds.length, 1);
    }
  }
  assert.equal(seen.size, act3.ACT3_ELITES.length);
});

// ゼロデイ攻撃は消去(2026-12-09)。進化先のエクスプロイト連鎖も、1ターン1回ではなく1戦闘1回になった
test('エクスプロイト連鎖: 個体別に消去され、セーブを経ても戻らず、次ターンにも使えない', () => {
  const cards = ['a','b'].map(uid=>({uid,defId:'zero_day',level:3,branchId:'zd_chain',xp:5}));
  let state = battle.createBattle({deck:cards,enemyIds:['beast_absolute'],act:4,seed:42,playerHp:65,playerMaxHp:65});
  state.hand=['a'];state.drawPile=[];state.discard=['b'];
  const stats=battle.getCardStats(cards[0]);
  assert.equal(stats.cost,0);
  assert.equal(stats.effects[0].pierce,true);
  assert.ok(stats.keywords.includes('exhaust'));
  state = play(state,'a');
  state = play(state,'b');
  assert.deepEqual([...state.exhausted],['a','b']);
  const checkpoints=load(new URL('../src/game/deckbattle/runCheckpoint.ts',import.meta.url));
  let record;
  checkpoints.saveRunCheckpoint({run:run.createRun(),battle:state,view:{phase:'battle'}},{setItem:(_,data)=>record=data});
  state=checkpoints.readRunCheckpoint({getItem:()=>record}).battle;
  const oldRun={...run.createRun(),relics:[],deck:[{uid:'legacy',defId:'ssh_brute',level:1,xp:0}]};
  checkpoints.saveRunCheckpoint({run:oldRun,battle:state,view:{phase:'battle'}},{setItem:(_,data)=>record=data});
  const restoredRun=checkpoints.readRunCheckpoint({getItem:()=>record}).run;
  assert.equal(restoredRun.deck[0].uid,'legacy');
  assert.equal(restoredRun.relics.length,0);
  assert.deepEqual([...state.exhausted],['a','b'],'セーブから戻しても消去されたまま');
  const rejected=battle.playCard(state,'a');
  assert.equal(rejected.accepted,false);
  assert.equal(rejected.state,state);
  state=battle.endTurn(state);
  assert.ok(![...state.hand,...state.drawPile,...state.discard].includes('a'),'次のターンにも戻らない');
});

test('エクスプロイト連鎖: 再帰改造の同一解決内の効果は残り、回収は1ターン1回の使用済みを除外', () => {
  const state = setup([{defId:'zero_day',level:3,branchId:'zd_chain',injection:'recurse'}],['argus'],['c1']);
  const hp = state.enemies[0].hp;
  const after=play(state,'c1');
  const damage=battle.getCardStats(state.cards.c1).effects[0].amount;
  assert.equal(hp-after.enemies[0].hp,Math.floor(damage*1.5)*2);
  assert.ok(after.exhausted.includes('c1'));
  // 回収(バッファ復元)は、このターンに使った「1ターン1回」のカードを戻さない(ポートスキャンで確かめる)
  const recovery=setup([{defId:'port_scan'},{defId:'buffer_restore'}],['argus'],['c2']);
  recovery.discard=['c1'];
  recovery.drawPile=[];
  recovery.playedThisTurn=['c1'];
  assert.ok(!play(recovery,'c2').hand.includes('c1'));
});

test('標準の新規ランに指定デッキと戦術演算コアを付与し、抽選と他チームに混ぜない', () => {
  const standard=run.createRun({loadoutId:'balanced'});
  assert.equal(standard.hp,65);
  assert.deepEqual({...Object.fromEntries([...new Set(standard.deck.map(c=>c.defId))].map(id=>[id,standard.deck.filter(c=>c.defId===id).length]))},
    Object.fromEntries([...new Set(rogue.LOADOUT_DEFINITIONS.balanced.deckIds)].map(id=>[id,rogue.LOADOUT_DEFINITIONS.balanced.deckIds.filter(x=>x===id).length])));
  assert.ok(standard.relics.includes('tactical_processor'));
  assert.ok(!relics.ALL_RELIC_IDS.includes('tactical_processor'));
  for(const id of rogue.ALL_LOADOUT_IDS.filter(id=>id!=='balanced'))assert.ok(!run.createRun({loadoutId:id}).relics.includes('tactical_processor'));
});

test('経路切替: 全レベルと既存分岐の実効果とコスト', () => {
  for(const [level,branchId,damage,fw,draw] of [
    [1,undefined,5,4,0],[2,undefined,7,6,0],[3,'route_switch_shortcut',10,0,1],[3,'route_switch_fallback',7,10,0],
  ]){
    const stats=battle.getCardStats({uid:'route',defId:'route_switch',level,branchId,xp:0});
    assert.equal(stats.cost,1);
    for(const [type,amount] of [['damage',damage],['block',fw],['draw',draw]])assert.equal(stats.effects.find(e=>e.type===type)?.amount??0,amount);
  }
});

const protocol = load(new URL('../src/game/deckbattle/protocol.ts', import.meta.url));
function setupProtocol(cards, hand) {
  const deck = cards.map((c, i) => ({ uid: `c${i + 1}`, level: 1, xp: 0, ...c }));
  const state = battle.createBattle({ deck, playerHp: 65, playerMaxHp: 65, enemyIds: ['scanner_bot'], seed: 1, relics: ['tactical_processor'] });
  const s = JSON.parse(JSON.stringify(state));
  s.hand = hand ?? deck.slice(0, 4).map((c) => c.uid);
  s.drawPile = deck.map((c) => c.uid).filter((u) => !s.hand.includes(u));
  s.player.energy = 9;
  s.enemies[0].block = 0;
  s.enemies[0].hp = s.enemies[0].maxHp = 200;
  return s;
}
const fillers = (n) => Array.from({ length: n }, () => ({ defId: 'ssh_brute' }));
const statOf = (defId, type, level = 1) => battle.getCardStats({ uid: 'x', defId, level, xp: 0 }).effects.find((e) => e.type === type).amount;

test('プロトコル切替:標準だけが持ち、今のモードに合うカードが強くなる', () => {
  const cards = [{ defId: 'ssh_brute' }, { defId: 'firewall' }, { defId: 'port_scan' }, { defId: 'port_scan' }, { defId: 'port_scan' }, ...fillers(8)];
  const hand = ['c1', 'c2', 'c3', 'c4', 'c5'];
  const s = setupProtocol(cards, hand);
  assert.equal(s.player.protocol, protocol.PROTOCOL_START_MODE);
  assert.equal(s.player.protocolSwitches, protocol.PROTOCOL_FREE_SWITCHES);
  assert.equal(setup(cards, ['scanner_bot']).player.protocol, undefined, '標準以外にはモードが無い');
  const withMode = (mode) => ({ ...JSON.parse(JSON.stringify(s)), player: { ...s.player, protocol: mode } });
  // 攻撃モード:攻撃カードのダメージ+3
  const hpLoss = (state) => state.enemies[0].hp - play(state, 'c1', state.enemies[0].uid).enemies[0].hp;
  assert.equal(hpLoss(withMode('attack')) - hpLoss(withMode('defense')), protocol.PROTOCOL_ATTACK_BONUS);
  // 防御モード:防御カードで FW+3
  assert.equal(play(withMode('defense'), 'c2').player.block, statOf('firewall', 'block') + protocol.PROTOCOL_DEFENSE_FW);
  assert.equal(play(withMode('attack'), 'c2').player.block, statOf('firewall', 'block'));
  // 解析モード:補助カードで1枚引く(1ターン2枚まで)
  let recon = withMode('recon');
  const pile = recon.drawPile.length;
  for (const uid of ['c3', 'c4', 'c5']) recon = play(recon, uid);
  assert.equal(pile - recon.drawPile.length, 3 * statOf('port_scan', 'draw') + protocol.PROTOCOL_RECON_DRAW_CAP);
  assert.equal(recon.player.protocolDraws, protocol.PROTOCOL_RECON_DRAW_CAP);
});

test('プロトコル切替:1ターン1回は帯域なしで切り替えられ、モードはターンをまたいで残る', () => {
  const s = setupProtocol([{ defId: 'ssh_brute' }, ...fillers(12)]);
  const other = protocol.PROTOCOL_MODES.find((m) => m !== s.player.protocol);
  const third = protocol.PROTOCOL_MODES.find((m) => m !== s.player.protocol && m !== other);
  assert.equal(battle.switchProtocol(s, s.player.protocol).accepted, false, '同じモードには切り替えない');
  const switched = battle.switchProtocol(s, other);
  assert.equal(switched.accepted, true);
  assert.equal(switched.state.player.protocol, other);
  assert.equal(switched.state.player.energy, s.player.energy, '帯域は使わない');
  assert.equal(switched.state.player.protocolSwitches, protocol.PROTOCOL_FREE_SWITCHES - 1);
  assert.equal(battle.switchProtocol(switched.state, third).accepted, false, '2回目は切り替えられない');
  const next = battle.endTurn(switched.state);
  assert.equal(next.player.protocol, other, 'モードは残る');
  assert.equal(next.player.protocolSwitches, protocol.PROTOCOL_FREE_SWITCHES);
  const plain = setup([{ defId: 'ssh_brute' }], ['scanner_bot']);
  assert.equal(battle.switchProtocol(plain, 'defense').accepted, false, '標準以外は切り替えられない');
});

test('プロトコル切替:切り替えカードは先にモードを変え、自由な切り替えの回数は減らない', () => {
  const s = setupProtocol([{ defId: 'strike_protocol' }, { defId: 'protocol_renegotiate' }, ...fillers(12)], ['c1', 'c2']);
  s.player.protocol = 'defense';
  const struck = play(s, 'c1', s.enemies[0].uid);
  assert.equal(struck.player.protocol, 'attack');
  assert.equal(s.enemies[0].hp - struck.enemies[0].hp, statOf('strike_protocol', 'damage') + protocol.PROTOCOL_ATTACK_BONUS, '切り替えたモードの上乗せが乗る');
  assert.equal(struck.player.protocolSwitches, s.player.protocolSwitches);
  const charged = play(struck, 'c2');
  assert.equal(charged.player.protocolSwitches, s.player.protocolSwitches + statOf('protocol_renegotiate', 'protocolCharge'));
});

test('今ある標準のカードは3つの戦略に振り分けられ、全レベル・進化先にモードの一文が付く', () => {
  const links = load(new URL('../src/game/deckbattle/protocolLinks.ts', import.meta.url));
  const { CARD_DEFINITIONS } = load(new URL('../src/game/deckbattle/cards.ts', import.meta.url));
  const counts = {};
  for (const [id, link] of Object.entries(links.PROTOCOL_LINKS)) {
    const def = CARD_DEFINITIONS[id];
    assert.equal(def.affiliation, 'balanced', `${id} は標準のカード`);
    counts[link.strategy] = (counts[link.strategy] ?? 0) + 1;
    for (const stats of [def.levels[1], def.levels[2], ...def.branches]) {
      // 進化先ごとの例外(branchParts。null なら一文を足さない。カード調整 Phase 2)
      const part = 'id' in stats && link.branchParts && stats.id in link.branchParts ? link.branchParts[stats.id] : link.part;
      if (!part) {
        assert.ok(!stats.text.includes(link.part.text), `${id} / ${stats.id} には一文を足さない`);
        continue;
      }
      // キーワード「消去」は一文のあとに付く(cardKeywords.ts)
      assert.ok(stats.text.replace(/消去。$/, '').endsWith(`${part.text}。`), `${id} の説明文`);
      assert.equal(stats.text.split(part.text).length, 2, `${id} に一文が1回だけ付く`);
      assert.deepEqual(JSON.stringify(stats.effects.slice(-part.effects.length)), JSON.stringify(part.effects));
    }
  }
  assert.deepEqual(Object.keys(counts).sort(), Object.keys(links.PROTOCOL_STRATEGY_LABEL).sort(), '3つの戦略すべてにカードがある');
});

test('モードを参照する効果:「〜モードなら」「切り替えていれば」「切り替えた回数につき」', () => {
  const cards = [{ defId: 'cron_daemon' }, { defId: 'route_switch' }, { defId: 'load_balancer' }, ...fillers(12)];
  const s = setupProtocol(cards, ['c1', 'c2', 'c3']);
  const linkFw = (state) => play(state, 'c1').player.block;
  // 常駐Cronデーモン(解析居座り):解析モードならFWが増える
  s.player.protocol = 'recon';
  const recon = linkFw(s);
  s.player.protocol = 'attack';
  const attack = linkFw(s);
  const cronLink = load(new URL('../src/game/deckbattle/protocolLinks.ts', import.meta.url)).PROTOCOL_LINKS.cron_daemon.part.effects[0];
  assert.equal(recon - attack, cronLink.effects.find((e) => e.type === 'block').amount);
  // 経路切替(切り替え連打):このターンに切り替えていれば1枚引く
  const handAfter = (state) => play(state, 'c2', state.enemies[0].uid).hand.length;
  const switched = battle.switchProtocol(s, 'recon').state; // 解析モードは攻撃・防御カードに影響しない
  assert.equal(handAfter(switched) - handAfter(s), 1);
  // ロードバランサー:切り替えた回数1回につきFW+2(最大6)
  const lbFw = (state) => { const r = play(state, 'c3'); return r.player.block - state.player.block; };
  assert.equal(lbFw(switched) - lbFw(s), 2);
});

test('プロトコル切替の核:オーバーライド・ホットスワップ・デーモン統括', () => {
  // オーバーライド:攻撃モードの上乗せが強くなる
  const s = setupProtocol([{ defId: 'protocol_override' }, { defId: 'ssh_brute' }, { defId: 'hot_swap' }, ...fillers(12)], ['c1', 'c2', 'c3']);
  s.player.protocol = 'attack';
  const overridden = play(s, 'c1');
  const loss = (state) => state.enemies[0].hp - play(state, 'c2', state.enemies[0].uid).enemies[0].hp;
  assert.equal(loss(overridden) - loss({ ...s, hand: ['c2'] }), protocol.PROTOCOL_OVERRIDE_ATTACK_BONUS - protocol.PROTOCOL_ATTACK_BONUS);
  // ホットスワップ:切り替えるたびに引く
  const swapped = play(s, 'c3');
  const handBefore = swapped.hand.length;
  const after = battle.switchProtocol(swapped, 'defense').state;
  assert.equal(after.hand.length - handBefore, statOf('hot_swap', 'hotSwap'));
  // デーモン統括:解析モードのままターンを迎えると、毎ターンの FW がもう1回
  const d = setupProtocol([{ defId: 'daemon_overseer' }, ...fillers(12)], ['c1']);
  d.player.turnBlockBonus = 4;
  const overseen = play(d, 'c1');
  const blockAtNextTurn = (state, mode) => battle.endTurn({ ...state, player: { ...state.player, protocol: mode } }).player.block;
  assert.equal(blockAtNextTurn(overseen, 'recon') - blockAtNextTurn(overseen, 'attack'), d.player.turnBlockBonus);
});

test('Phase 2: 実際に循環した全構成が2枚の使用で止まり、1ターン後に解除される', () => {
  const { PHASE2_REPEAT_LIMITS } = load(new URL('../src/game/deckbattle/phase2Cards.ts', import.meta.url));
  for (const [defId, variants] of Object.entries(PHASE2_REPEAT_LIMITS)) for (const variant of variants) {
    const branchId = typeof variant === 'string' ? variant : undefined;
    const level = branchId ? 3 : variant;
    const deck = ['a', 'b'].map(uid => ({ uid, defId, level, branchId, xp: 0 }));
    let state = battle.createBattle({ deck, enemyIds: ['beast_absolute'], act: 4, seed: 42, playerHp: 65, playerMaxHp: 65 });
    state.hand = ['a']; state.drawPile = []; state.discard = ['b'];
    state = play(state, 'a');
    state = play(state, 'b');
    const rejected = battle.playCard(JSON.parse(JSON.stringify(state)), 'a');
    assert.equal(rejected.accepted, false, defId + '/' + variant);
    assert.match(rejected.reason, /同じターンに1回/);
    assert.equal(battle.hasReachedCardTurnLimit(battle.endTurn(state), deck[0]), false);
  }
});

test('Phase 2: ヒープ破壊は連撃を維持し、HP半分以下で追加6ダメージ', () => {
  const state = setup([{ defId: 'buffer_overflow', level: 3, branchId: 'overflow_heap' }], ['argus'], ['c1']);
  const stats = battle.getCardStats(state.cards.c1);
  assert.equal(stats.effects.find(effect => effect.type === 'damage').hits, 2);
  const full = state.enemies[0].hp;
  assert.equal(full - play(state, 'c1').enemies[0].hp, 6);
  state.enemies[0].hp = Math.floor(full / 2);
  assert.equal(state.enemies[0].hp - play(state, 'c1').enemies[0].hp, 12);
  assert.match(stats.text, /6/);
});

test('Phase 3: 回収・再帰と異なる軽減札で循環できず、復元後も帯域や手札は変化しない', () => {
  const deck = [
    { uid: 'sniff', defId: 'packet_sniff', level: 2, xp: 0, injection: 'retrieve' },
    { uid: 'waf', defId: 'waf_rule', level: 3, branchId: 'waf_cache', xp: 0, injection: 'recurse' },
  ];
  let state = battle.createBattle({ deck, enemyIds: ['beast_absolute'], act: 4, seed: 42,
    playerHp: 65, playerMaxHp: 65, relics: ['tactical_processor', 'packet_cache', 'echo_analysis'] });
  state.hand = ['sniff'];
  state.drawPile = [];
  state.discard = ['waf'];
  state = play(state, 'sniff');
  assert.equal(battle.getPlayCost(state, 'waf'), 0);
  state = play(state, 'waf');
  const restored = JSON.parse(JSON.stringify(state));
  const result = battle.playCard(restored, 'sniff');
  assert.equal(result.accepted, false);
  assert.match(result.reason, /同じターンに1回/);
  assert.equal(result.state, restored);
  assert.equal(battle.hasReachedCardTurnLimit(battle.endTurn(restored), deck[0]), false);
});

test('ホバー説明の位置:上に出し、入らなければ下へ。左右は画面の内側に収め、矢印は対象の中央を指す', () => {
  const place = load(new URL('../src/components/DeckBattle/tooltipPlacement.ts', import.meta.url));
  const bounds = { width: 1280, height: 720 };
  const size = { width: 300, height: 120 };
  const { TIP_GAP: gap, TIP_MARGIN: margin } = place;
  const center = (anchor, p) => anchor.left + anchor.width / 2 - p.left;

  // 画面の中ほど:上に、中央をそろえて出す
  const middle = { left: 600, top: 400, width: 80, height: 30 };
  const above = place.placeTooltip(middle, size, bounds);
  assert.equal(above.side, 'top');
  assert.equal(above.top, middle.top - gap - size.height);
  assert.equal(above.left, middle.left + middle.width / 2 - size.width / 2);
  assert.equal(above.arrowX, size.width / 2);

  // 画面の上端(レリックの帯など):下に出す
  const topEdge = { left: 600, top: 20, width: 80, height: 24 };
  const below = place.placeTooltip(topEdge, size, bounds);
  assert.equal(below.side, 'bottom');
  assert.equal(below.top, topEdge.top + topEdge.height + gap);

  // 左右の端:画面の内側に寄せ、矢印は対象の中央を指したまま
  for (const anchor of [{ left: 0, top: 400, width: 40, height: 30 }, { left: bounds.width - 40, top: 400, width: 40, height: 30 }]) {
    const p = place.placeTooltip(anchor, size, bounds);
    assert.ok(p.left >= margin && p.left + size.width <= bounds.width - margin);
    assert.equal(p.arrowX, Math.min(size.width - 14, Math.max(14, center(anchor, p))));
  }

  // 上にも下にも入らない大きさ:広い方に出し、画面の中に収める
  const tall = { width: 300, height: 700 };
  const p = place.placeTooltip({ left: 600, top: 500, width: 80, height: 30 }, tall, bounds);
  assert.equal(p.side, 'top');
  assert.equal(p.top, margin);
});

// ---------- キャラの戦略カード(ワーム・ロジックボム・脅威ハンティング・要塞・権限昇格の核) ----------
const malware = load(new URL('../src/game/deckbattle/malware.ts', import.meta.url));
const hunting = load(new URL('../src/game/deckbattle/hunting.ts', import.meta.url));
const effectOfCard = (state, uid, type) => battle.getCardStats(state.cards[uid]).effects.find((effect) => effect.type === type);

test('ロジックボム:仕掛ける・数字が減る・爆発するの基本ルール', () => {
  let bombs = [];
  for (let i = 0; i < malware.BOMB_CAP_PER_ENEMY; i++) bombs = malware.plantBomb(bombs, { damage: 5, timer: 2 + i });
  assert.equal(bombs.length, malware.BOMB_CAP_PER_ENEMY);
  const merged = malware.plantBomb(bombs, { damage: 7, timer: 1 });
  assert.equal(merged.length, malware.BOMB_CAP_PER_ENEMY, '上限より増えない');
  assert.equal(merged.at(-1).damage, 5 + 7, 'いちばん遅い爆弾の威力に足す');
  const ticked = malware.tickBombs([{ damage: 4, timer: 1 }, { damage: 9, timer: 3 }], 1);
  assert.equal(ticked.damage, 4);
  assert.equal(ticked.exploded, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(ticked.bombs.map((b) => b.timer))), [2]);
  assert.equal(malware.detonateAllBombs([{ damage: 10, timer: 2 }, { damage: 6, timer: 1 }], 0.5), 8);
  assert.equal(malware.wormScaleValue(2, 10, 7), 7, '上限で止まる');
});

test('ロジックボム:時限爆弾はターンの終わりに数字が減り、0で FW を無視して爆発する', () => {
  let s = setup([{ defId: 'time_bomb' }], ['argus'], ['c1']);
  const planted = effectOfCard(s, 'c1', 'plantBomb');
  s = play(s, 'c1');
  assert.deepEqual(JSON.parse(JSON.stringify(s.enemies[0].bombs)), [{ damage: planted.damage, timer: planted.timer }]);
  for (let turn = 1; turn < planted.timer; turn++) {
    const before = s.enemies[0].hp;
    s = battle.endTurn(s);
    assert.equal(s.enemies[0].hp, before, `${turn}回目のターン終了ではまだ爆発しない`);
  }
  const before = s.enemies[0].hp;
  s.enemies[0].block = 99;
  s = battle.endTurn(s);
  assert.equal(before - s.enemies[0].hp, planted.damage);
  assert.equal(s.enemies[0].bombs, undefined);
});

test('ロジックボム:連鎖起爆は爆発の数だけほかの爆弾を進め、遠隔起爆はすぐ爆発させる', () => {
  let s = setup([{ defId: 'chain_detonation' }, { defId: 'fuse_cut' }], ['argus', 'argus'], ['c1', 'c2']);
  s = play(s, 'c1');
  assert.equal(s.player.chainBombs, true);
  s.enemies[0].bombs = [{ damage: 10, timer: 1 }];
  s.enemies[1].bombs = [{ damage: 12, timer: 1 }];
  const hp0 = s.enemies[0].hp;
  const hp1 = s.enemies[1].hp;
  const cut = effectOfCard(s, 'c2', 'tickBombs');
  assert.equal(cut.amount, 1);
  s = play(s, 'c2', s.enemies[0].uid);
  assert.equal(hp0 - s.enemies[0].hp, 10);
  assert.equal(hp1 - s.enemies[1].hp, 12, '1つの爆発で、もう1体の爆弾も1減って爆発する(対象にしていなくても)');

  let r = setup([{ defId: 'remote_trigger' }], ['argus'], ['c1']);
  const ratio = effectOfCard(r, 'c1', 'detonateBombs').ratio;
  const base = effectOfCard(r, 'c1', 'damage').amount;
  r.enemies[0].bombs = [{ damage: 20, timer: 3 }];
  const before = r.enemies[0].hp;
  r = play(r, 'c1');
  assert.equal(before - r.enemies[0].hp, base + Math.floor(20 * ratio));
  assert.equal(r.enemies[0].bombs, undefined);
});

test('自己増殖ワーム:使うとコピーが捨て札に増え、ワームの数でダメージが伸び、コピーは戦闘後に消える', () => {
  let s = setup([{ defId: 'worm_seed' }], ['argus'], ['c1']);
  const base = effectOfCard(s, 'c1', 'damage').amount;
  const scale = effectOfCard(s, 'c1', 'wormScale');
  const before = s.enemies[0].hp;
  s = play(s, 'c1');
  assert.equal(before - s.enemies[0].hp, base + Math.min(scale.cap, scale.perWorm * 1), '使っているカード自身も1枚と数える');
  const copies = s.discard.filter(malware.isWormCopy);
  assert.equal(copies.length, 1);
  assert.equal(s.cards[copies[0]].defId, 'worm_seed');
  assert.ok(!battle.deckAfterBattle(s).some((card) => malware.isWormCopy(card.uid)), 'コピーはデッキに残らない');

  // コピーが増えた分だけ強くなる(山札・手札・捨て札のワームを数える)
  s.hand = ['c1'];
  s.discard = s.discard.filter((uid) => uid !== 'c1');
  s.player.energy = 3;
  const second = s.enemies[0].hp;
  s = play(s, 'c1');
  assert.equal(second - s.enemies[0].hp, base + Math.min(scale.cap, scale.perWorm * 2));

  // 1戦闘で作れるコピーには上限がある
  for (let i = 0; i < malware.WORM_COPY_CAP; i++) s.cards[`${malware.WORM_COPY_PREFIX}x${i}`] = { uid: `${malware.WORM_COPY_PREFIX}x${i}`, defId: 'worm_seed', level: 1, xp: 0 };
  s.hand = ['c1'];
  s.discard = s.discard.filter((uid) => uid !== 'c1');
  s.player.energy = 3;
  const count = Object.keys(s.cards).length;
  s = play(s, 'c1');
  assert.equal(Object.keys(s.cards).length, count, '上限に達したらコピーは増えない');
});

test('自己増殖ワーム:ワーム回収はコピーを消してダメージにし、ワームエンジンはコピーが増えるたびに引く', () => {
  let s = setup([{ defId: 'worm_purge' }], ['argus'], ['c1']);
  const consume = effectOfCard(s, 'c1', 'consumeWorms');
  const base = effectOfCard(s, 'c1', 'damage').amount;
  for (let i = 0; i < consume.max + 1; i++) {
    const uid = `${malware.WORM_COPY_PREFIX}t${i}`;
    s.cards[uid] = { uid, defId: 'worm_seed', level: 1, xp: 0 };
    s.discard.push(uid);
  }
  const before = s.enemies[0].hp;
  s = play(s, 'c1');
  assert.equal(before - s.enemies[0].hp, base + consume.max * consume.perWorm);
  assert.equal(s.discard.filter(malware.isWormCopy).length, 1, '上限の枚数だけ消える');

  const deck = [{ defId: 'worm_engine' }, { defId: 'net_scan' }, ...Array.from({ length: 6 }, () => ({ defId: 'firewall' }))];
  let e = setup(deck, ['argus'], ['c1', 'c2']);
  const draw = effectOfCard(e, 'c2', 'draw').amount;
  e = play(e, 'c1');
  const hand = e.hand.length;
  e = play(e, 'c2');
  assert.equal(e.hand.length, hand - 1 + draw + effectOfCard(e, 'c1', 'wormEngine').draw, 'カード自身の1枚引く+エンジンの1枚');
});

test('臨界起爆:倒れた敵のウイルスは全量が残りの敵へ移る(感染拡大コアがなくても)', () => {
  let s = setup([{ defId: 'critical_mass' }], ['ids_sensor', 'ids_sensor'], ['c1']);
  for (const enemy of s.enemies) delete enemy.burn;
  s.enemies[0].hp = 3;
  s.enemies[0].burn = { amount: 6, turns: 2 };
  const hp1 = s.enemies[1].hp;
  s = play(s, 'c1');
  assert.equal(s.enemies[0].hp, 0);
  assert.equal(s.enemies[1].burn.amount, 6, '半分ではなく全部');
  assert.equal(hp1 - s.enemies[1].hp, 6, '移ったウイルスもその場で発動する');
  assert.equal(s.fullOutbreak, undefined, 'カードを使い終えたら元に戻る');
});

test('脅威ハンティング:核を使うまで痕跡はたまらず、使うとデコイを殴った敵に痕跡がたまり、特定で1.5倍', () => {
  let s = setupDecoy([{ defId: 'packet_capture' }, { defId: 'threat_intel' }, { defId: 'ssh_brute' }, { defId: 'ssh_brute' }], ['scanner_bot'], ['c1', 'c2']);
  s = play(s, 'c1');
  assert.equal(s.enemies[0].trace, undefined, 'ハンティング前は痕跡がたまらない');
  s = play(s, 'c2');
  assert.equal(s.player.hunting, true);
  s.enemies[0].moveIndex = 0;
  s = battle.endTurn(s);
  assert.equal(s.enemies[0].trace, hunting.TRACE_PER_DECOY_HIT, 'デコイを殴った敵に痕跡');

  const plain = setup([{ defId: 'ssh_brute' }], ['ids_sensor'], ['c1']);
  const amount = effectOfCard(plain, 'c1', 'damage').amount;
  plain.enemies[0].trace = hunting.TRACE_IDENTIFIED_AT;
  const before = plain.enemies[0].hp;
  const hit = play(plain, 'c1');
  assert.equal(before - hit.enemies[0].hp, Math.floor(amount * 1.5));
});

test('脅威ハンティング:BAN執行は特定済みの敵の痕跡をダメージに変えて消す', () => {
  let s = setup([{ defId: 'account_ban' }], ['ids_sensor'], ['c1']);
  const base = effectOfCard(s, 'c1', 'damage').amount;
  const per = effectOfCard(s, 'c1', 'banTrace').perTrace;
  s.player.hunting = true;
  s.enemies[0].trace = hunting.TRACE_IDENTIFIED_AT + 1;
  const before = s.enemies[0].hp;
  s = play(s, 'c1');
  assert.equal(before - s.enemies[0].hp, Math.floor(base * 1.5) + (hunting.TRACE_IDENTIFIED_AT + 1) * per);
  assert.equal(s.enemies[0].trace, undefined);
});

test('完全防御態勢:ターンが変わっても FW の一部が残る', () => {
  let s = setup([{ defId: 'full_defense' }], ['scanner_bot'], ['c1']);
  s = play(s, 'c1');
  const ratio = effectOfCard(s, 'c1', 'retainFw').ratio;
  s.player.block = 20;
  s.enemies[0].moveIndex = 1;
  assert.equal(ENEMY_DEFINITIONS.scanner_bot.pattern[1].type, 'block');
  s = battle.endTurn(s);
  assert.equal(s.player.block, Math.floor(20 * ratio));
});

test('権限昇格の核:sudo・ブルートフォース・カーネル権限奪取・回線焼却・痕跡消去', () => {
  let s = setupPrivilege([{ defId: 'sudo' }, { defId: 'brute_force' }, { defId: 'ssh_brute' }], ['ids_sensor'], ['c1', 'c2', 'c3']);
  s = play(s, 'c1');
  assert.equal(s.player.intrusion, effectOfCard(s, 'c1', 'intrusion').amount);
  const afterSudo = s.player.intrusion;
  s = play(s, 'c2');
  s = play(s, 'c3');
  assert.equal(s.player.intrusion, Math.min(privilege.PRIVILEGE_ROOT_AT, afterSudo + privilege.PRIVILEGE_GAIN_ATTACK + 1), 'ブルートフォース中は攻撃1枚で+1多い');

  const rootState = () => {
    const r = setupPrivilege([{ defId: 'kernel_takeover' }, { defId: 'ssh_brute' }], ['argus'], ['c1', 'c2']);
    r.player.intrusion = privilege.PRIVILEGE_ROOT_AT;
    return r;
  };
  const control = rootState();
  const controlHp = control.enemies[0].hp;
  const plainHit = controlHp - play(control, 'c2').enemies[0].hp;
  let k = play(rootState(), 'c1');
  const hpBefore = k.enemies[0].hp;
  k = play(k, 'c2');
  assert.equal(hpBefore - k.enemies[0].hp - plainHit, effectOfCard(k, 'c2', 'damage').amount, '基本ダメージの分だけ増える');

  const { CARD_DEFINITIONS } = load(new URL('../src/game/deckbattle/cards.ts', import.meta.url));
  const payer = Object.values(CARD_DEFINITIONS).find((def) => def.affiliation === 'red' && def.kind !== 'attack' && def.levels[1].effects.some((e) => e.type === 'selfDamage'));
  let b = setupPrivilege([{ defId: 'line_burnout' }, { defId: payer.id }], ['argus'], ['c1', 'c2']);
  b = play(b, 'c1');
  const paid = payer.levels[1].effects.find((e) => e.type === 'selfDamage').amount;
  const bonus = b.modifiers.nextAttackBonus;
  b = play(b, 'c2', b.enemies[0].uid);
  assert.ok(b.modifiers.nextAttackBonus >= bonus + paid * effectOfCard(b, 'c1', 'burnout').ratio);

  let w = setupPrivilege([{ defId: 'log_wipe' }], ['scanner_bot'], ['c1']);
  w.player.intrusion = privilege.PRIVILEGE_ROOT_AT;
  w = play(w, 'c1');
  w.player.block = 0;
  w.enemies[0].moveIndex = 0;
  const hpBeforeHit = w.player.hp;
  w = battle.endTurn(w);
  assert.ok(w.player.hp < hpBeforeHit, 'HP にダメージを受けた');
  assert.equal(w.player.intrusion, privilege.PRIVILEGE_ROOT_AT, '痕跡消去のターンは降格しない');
});

// ---------- 実績システム(Phase 1) ----------
const achMod = load(new URL('../src/game/deckbattle/achievements.ts', import.meta.url));
const achProfile = load(new URL('../src/game/deckbattle/profile.ts', import.meta.url));
const runRecord = load(new URL('../src/game/deckbattle/runRecord.ts', import.meta.url));
const achNotify = load(new URL('../src/game/deckbattle/achievementNotifications.ts', import.meta.url));
const achRetro = load(new URL('../src/game/deckbattle/achievementRetro.ts', import.meta.url));

function memoryStorage(initial = {}) {
  const mem = new Map(Object.entries(initial));
  return { mem, getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
}
const achDef = (id) => achMod.ACHIEVEMENTS.find((def) => def.id === id);

const PHASE1_IDS = ['first_clear', 'act2_clear', 'elite_slayer', 'quiz_streak_3', 'evo_collector', 'card_collector', 'weakness_cleared'];

test('実績:既存7件のIDを保ち、すべてにレアリティ・カテゴリ・アイコンがある', () => {
  const ids = achMod.ACHIEVEMENTS.map((def) => def.id);
  for (const id of PHASE1_IDS) assert.ok(ids.includes(id), id);
  assert.equal(new Set(ids).size, ids.length, 'IDが重複しない');
  for (const def of achMod.ACHIEVEMENTS) {
    assert.ok(achMod.ACHIEVEMENT_RARITIES.includes(def.rarity), def.id);
    assert.ok(achMod.ACHIEVEMENT_CATEGORIES.includes(def.category), def.id);
    assert.ok(def.icon && def.title && def.description, def.id);
  }
  for (const id of PHASE1_IDS) assert.notEqual(achDef(id).hidden, true, '既存の実績は隠しにしない');
  // 以前の import 先(profile.ts)からも同じ定義が読める
  assert.equal(achProfile.ACHIEVEMENTS, achMod.ACHIEVEMENTS);
});

test('実績:強敵突破はどのエリートでも解除され、説明文も条件どおり', () => {
  const def = achDef('elite_slayer');
  assert.equal(def.description, 'エリートを撃破する。');
  assert.ok(!def.description.includes('ゼロトラスト'));
  const p = achProfile.recordEliteDefeat(achProfile.createEmptyProfile());
  assert.ok(p.achievements.includes('elite_slayer'));
});

test('実績:既存7件がそれぞれの条件で解除される(累計は定義の目標値まで数える)', () => {
  let p = achProfile.createEmptyProfile();
  const evo = achDef('evo_collector').progress(p);
  for (let i = 0; i < evo.target; i += 1) p = achProfile.recordEvolutionUnlocked(p, `branch_${i}`);
  assert.ok(p.achievements.includes('evo_collector'));
  const cards = Object.keys(run.createRun().deck.reduce((acc, c) => ({ ...acc, [c.defId]: 1 }), {}));
  const extra = (load(new URL('../src/game/deckbattle/cards.ts', import.meta.url)).REWARD_CARD_IDS);
  const need = achDef('card_collector').progress(p).target;
  p = achProfile.recordDiscovery(p, [...cards, ...extra].slice(0, need + 4), []);
  assert.ok(p.seenCardIds.length >= need);
  assert.ok(p.achievements.includes('card_collector'));
  // ACT 2 突破:ACT 3 まで進んだランが終わったとき
  const r = run.createRun();
  assert.equal(achProfile.recordRunResult(p, { ...r, act: 2, status: 'lost' }).achievements.includes('act2_clear'), false);
  p = achProfile.recordRunResult(p, { ...r, act: 3, status: 'lost' });
  assert.ok(p.achievements.includes('act2_clear'));
  assert.equal(p.achievements.includes('first_clear'), false, '負けたランではクリアにならない');
  p = achProfile.recordRunResult(p, { ...r, act: 3, status: 'won' });
  assert.ok(p.achievements.includes('first_clear'));
  p = achProfile.recordEliteDefeat(p);
  p = achProfile.recordQuizOutcome(p, 'q1', true, 3);
  p = achProfile.resolveWeaknessReview({ ...p, wrongQuestionIds: ['q2'] }, 'q2', true);
  for (const id of PHASE1_IDS) assert.ok(p.achievements.includes(id), id);
});

test('実績:判定は何度行っても結果が変わらず、解除済みや知らないIDを消さない', () => {
  const base = { ...achProfile.createEmptyProfile(), achievements: ['retired_old_id'], stats: { ...achProfile.createEmptyProfile().stats, runsWon: 1 } };
  const once = achMod.evaluateAchievements(base);
  const twice = achMod.evaluateAchievements(once);
  assert.deepEqual([...twice.achievements], [...once.achievements]);
  assert.ok(once.achievements.includes('retired_old_id'));
  assert.equal(once.achievements.filter((id) => id === 'first_clear').length, 1);
  // 条件を満たしていなくても、解除済みは取り消さない
  const kept = achMod.evaluateAchievements({ ...achProfile.createEmptyProfile(), achievements: ['evo_collector'] });
  assert.ok(kept.achievements.includes('evo_collector'));
});

test('実績:試用高速成長のランは実績・戦績に数えず、途中でOFFにしても・保存し直しても対象外のまま', () => {
  const empty = achProfile.createEmptyProfile();
  const fast = run.createRun({ fastGrowth: true });
  assert.equal(fast.recordStatus, 'excluded');
  assert.equal(achProfile.recordRunResult(empty, { ...fast, act: 3, status: 'won' }), empty);

  const normal = run.createRun();
  assert.equal(normal.recordStatus, 'official');
  assert.equal(runRecord.isOfficialRun(normal), true);
  const toggledBack = runRecord.setRunFastGrowth(runRecord.setRunFastGrowth(normal, true), false);
  assert.equal(toggledBack.fastGrowth, false);
  assert.equal(runRecord.isOfficialRun(toggledBack), false, 'OFFに戻しても対象外');
  const reloaded = JSON.parse(JSON.stringify(toggledBack));
  assert.equal(runRecord.isOfficialRun(reloaded), false, 'セーブ・ロード後も対象外');
  const won = achProfile.recordRunResult(empty, { ...reloaded, act: 3, status: 'won' });
  assert.equal(won.stats.runsPlayed, 0);
  assert.equal(won.achievements.length, 0);

  // チュートリアルも数えない
  assert.equal(runRecord.isOfficialRun({ ...normal, tutorial: true }), false);
  // この仕組みより前に始めたラン:今の設定で判断する。遡及解除には使わない
  const legacy = { ...normal };
  delete legacy.recordStatus;
  assert.equal(runRecord.isOfficialRun(legacy), true);
  assert.equal(runRecord.isOfficialRun({ ...legacy, fastGrowth: true }), false);
  assert.equal(runRecord.isVerifiedOfficialRun(legacy), false);
  assert.equal(runRecord.isVerifiedOfficialRun(normal), true);
});

test('実績:隠し実績は解除前に名前・条件・レアリティ・アイコンを出さず、達成率には数える', () => {
  const secret = { id: 'secret_x', icon: 'boss', title: '本当の名前', description: '本当の条件', rarity: 'legendary', category: 'combat', hidden: true, unlocked: () => false };
  // 本番の定義にも隠し実績があるので、ここでは隠しでない既存7件と見本の1件で確かめる
  const defs = [...PHASE1_IDS.map(achDef), secret];
  const locked = achMod.viewAchievement(secret, achProfile.createEmptyProfile());
  assert.equal(locked.title, achMod.CONCEALED_TEXT);
  assert.equal(locked.description, achMod.CONCEALED_TEXT);
  assert.equal(locked.rarity, null);
  assert.equal(locked.icon, null);
  assert.ok(!JSON.stringify(locked).includes('本当'));
  const open = achMod.viewAchievement(secret, { ...achProfile.createEmptyProfile(), achievements: ['secret_x'] });
  assert.equal(open.title, '本当の名前');
  assert.equal(open.rarity, 'legendary');
  const summary = achMod.summarizeAchievements([], defs);
  assert.equal(summary.total, defs.length);
  // レアリティで絞り込んでも、未解除の隠し実績からはレアリティが分からない
  const legendary = achMod.listAchievements(achProfile.createEmptyProfile(), { ...achMod.DEFAULT_ACHIEVEMENT_QUERY, rarity: 'legendary' }, defs);
  assert.equal(legendary.length, 0);
  const hiddenOnly = achMod.listAchievements(achProfile.createEmptyProfile(), { ...achMod.DEFAULT_ACHIEVEMENT_QUERY, category: 'hidden' }, defs);
  assert.deepEqual([...hiddenOnly.map((v) => v.id)], ['secret_x']);
  const combat = achMod.listAchievements(achProfile.createEmptyProfile(), { ...achMod.DEFAULT_ACHIEVEMENT_QUERY, category: 'combat' }, defs);
  assert.ok(!combat.some((v) => v.id === 'secret_x'), '未解除のうちは本当のカテゴリにも出さない');
});

test('実績:一覧の絞り込み・並べ替え・達成状況', () => {
  const p = { ...achProfile.createEmptyProfile(), achievements: ['card_collector', 'first_clear'] };
  const q = achMod.DEFAULT_ACHIEVEMENT_QUERY;
  assert.deepEqual([...achMod.listAchievements(p, { ...q, status: 'unlocked' }).map((v) => v.id)], ['first_clear', 'card_collector']);
  assert.equal(achMod.listAchievements(p, { ...q, status: 'locked' }).length, achMod.ACHIEVEMENTS.length - 2);
  const byCategory = achMod.listAchievements(p, { ...q, category: 'deck' });
  assert.ok(byCategory.every((v) => achDef(v.id).category === 'deck'));
  const byRarity = achMod.listAchievements(p, { ...q, rarity: achDef('first_clear').rarity });
  assert.ok(byRarity.every((v) => v.rarity === achDef('first_clear').rarity));
  assert.equal(achMod.listAchievements(p, { ...q, sort: 'unlockedFirst' })[0].unlocked, true);
  assert.equal(achMod.listAchievements(p, { ...q, sort: 'lockedFirst' })[0].unlocked, false);
  const ranks = [...achMod.listAchievements(p, { ...q, sort: 'rarity' }).map((v) => achMod.ACHIEVEMENT_RARITIES.indexOf(v.rarity))];
  assert.deepEqual(ranks, [...ranks].sort((a, b) => b - a));
  const summary = achMod.summarizeAchievements(p.achievements);
  assert.equal(summary.unlocked, 2);
  assert.equal(summary.percent, Math.floor((2 / achMod.ACHIEVEMENTS.length) * 100));
  assert.equal(Object.values(summary.byRarity).reduce((n, r) => n + r.total, 0), achMod.ACHIEVEMENTS.length);
  // 進捗は記録から数えられる累計の実績だけ。解除済みには出さない
  const views = achMod.listAchievements(p);
  assert.equal(views.find((v) => v.id === 'evo_collector').progress.target, achDef('evo_collector').progress(p).target);
  assert.equal(views.find((v) => v.id === 'card_collector').progress, null);
  assert.equal(views.find((v) => v.id === 'elite_slayer').progress, null);
});

test('実績:保存できたときだけ新しく解除された実績を知らせ、サーバーからの読み込みや一括解除では知らせない', () => {
  const heard = [];
  achProfile.setAchievementUnlockListener((ids) => heard.push([...ids]));
  try {
    const storage = memoryStorage();
    const p1 = achProfile.recordEliteDefeat(achProfile.createEmptyProfile());
    assert.equal(achProfile.saveDeckProfile(p1, storage), true);
    assert.ok(heard[0].includes('elite_slayer'));
    assert.deepEqual(heard, [[...achMod.newlyUnlocked([], p1.achievements)]]);
    achProfile.saveDeckProfile(p1, storage);
    assert.equal(heard.length, 1, '同じ内容を保存し直しても知らせない');
    const p2 = { ...p1, achievements: [...p1.achievements, 'first_clear'] };
    achProfile.saveDeckProfile(p2, memoryStorage({ [achProfile.DECK_PROFILE_STORAGE_KEY]: JSON.stringify(p1) }), { silent: true });
    achProfile.saveDeckProfile(p2, memoryStorage({ [achProfile.DECK_PROFILE_STORAGE_KEY]: JSON.stringify(p1) }), { announce: false });
    assert.equal(heard.length, 1);
    const broken = { getItem: () => null, setItem: () => { throw new Error('quota'); } };
    assert.equal(achProfile.saveDeckProfile(p2, broken), false);
    assert.equal(heard.length, 1, '保存に失敗したら知らせない');
  } finally {
    achProfile.setAchievementUnlockListener(null);
  }
});

test('実績:過去の記録からの遡及解除は、正式と確かめられたランだけを使い、通知しない', () => {
  const normal = run.createRun();
  const legacy = { ...normal, act: 3, status: 'lost' };
  delete legacy.recordStatus;
  const base = achProfile.createEmptyProfile();
  assert.equal(achMod.evaluateRetroactiveAchievements(base, [legacy].filter(runRecord.isVerifiedOfficialRun)).achievements.includes('act2_clear'), false);
  const verified = { ...normal, act: 3, status: 'lost' };
  assert.ok(achMod.evaluateRetroactiveAchievements(base, [verified]).achievements.includes('act2_clear'));

  const heard = [];
  achProfile.setAchievementUnlockListener((ids) => heard.push(ids));
  try {
    const storage = memoryStorage({
      [achProfile.DECK_PROFILE_STORAGE_KEY]: JSON.stringify({ ...base, stats: { ...base.stats, runsWon: 1, elitesDefeated: 2 } }),
      'deck-breach:operation-reports': JSON.stringify([{ endedAt: 1, run: verified }, { endedAt: 0, run: { ...legacy, act: 4 } }]),
    });
    assert.equal(achRetro.applyRetroactiveAchievements(storage), true);
    const saved = achProfile.loadDeckProfile(storage);
    for (const id of ['first_clear', 'elite_slayer', 'act2_clear']) assert.ok(saved.achievements.includes(id), id);
    assert.equal(heard.length, 0, '一括解除は通知しない');
    assert.equal(achRetro.applyRetroactiveAchievements(storage), false, '2回目は何もしない');
  } finally {
    achProfile.setAchievementUnlockListener(null);
  }
});

test('実績:解除通知は順番に1件ずつ出し、同じ実績を重ねて出さず、演出中は保留する', () => {
  const n = achNotify.createAchievementNotifier();
  n.enqueue(['elite_slayer', 'first_clear', 'elite_slayer', 'unknown_id']);
  assert.equal(n.getSnapshot().current.id, 'elite_slayer');
  assert.equal(n.getSnapshot().waiting, 1);
  n.enqueue(['elite_slayer']);
  assert.equal(n.getSnapshot().waiting, 1, '一度出した実績は足さない');
  n.setHold('cinematic', true);
  n.dismiss();
  assert.equal(n.getSnapshot().current, null, '保留中は次を出さない');
  assert.equal(n.getSnapshot().held, true);
  n.setHold('cinematic', false);
  assert.equal(n.getSnapshot().current.id, 'first_clear');
  const serial = n.getSnapshot().serial;
  n.dismiss();
  assert.equal(n.getSnapshot().current, null);
  n.enqueue(['first_clear']);
  assert.equal(n.getSnapshot().current, null, '同じ起動中に同じ実績を2回出さない');
  assert.equal(n.getSnapshot().serial, serial);
  // 通知の長さ:LEGENDARY は通常より長い
  assert.ok(achMod.toastDurationMs('legendary') > achMod.toastDurationMs('bronze'));
});

// ---------- 実績システム(Phase 2:60件) ----------
const achRules = load(new URL('../src/game/deckbattle/achievementRules.ts', import.meta.url));
const achTrack = load(new URL('../src/game/deckbattle/achievementTracking.ts', import.meta.url));
const TH = achRules.ACHIEVEMENT_THRESHOLDS;
const has = (profile, id) => profile.achievements.includes(id);

/** 戦闘が終わったときの判定(before は戦闘の前のラン) */
function judgeBattle(battleState, before = run.createRun(), after = undefined, profile = achProfile.createEmptyProfile()) {
  return achProfile.recordBattleAchievements(profile, before, battleState, after);
}
/** 記録を書き換えた、終わった戦闘を作る */
function finishedBattle(overrides = {}, feats = {}) {
  const s = setup([{ defId: 'ssh_brute' }, { defId: 'firewall' }], ['scanner_bot']);
  return { ...s, status: 'won', ...overrides, feats: { ...s.feats, ...feats } };
}
const judgeRun = (r, profile = achProfile.createEmptyProfile()) => achProfile.recordRunAchievements(profile, r);
const cleared = (options = {}, extra = {}) => ({ ...run.createRun(options), act: 3, status: 'won', ...extra });

test('実績60件:IDが重複せず、カテゴリ・レアリティの数が企画どおり、LEGENDARY は4件', () => {
  const defs = achMod.ACHIEVEMENTS;
  assert.equal(defs.length, 60);
  assert.equal(new Set(defs.map((d) => d.id)).size, 60);
  const count = (key) => defs.reduce((acc, d) => ({ ...acc, [d[key]]: (acc[d[key]] ?? 0) + 1 }), {});
  assert.deepEqual(count('category'), { progress: 12, combat: 12, character: 12, deck: 8, knowledge: 6, challenge: 6, hidden: 4 });
  assert.equal(count('rarity').legendary, 4);
  const summary = achMod.summarizeAchievements([]);
  assert.equal(Object.values(summary.byRarity).reduce((n, r) => n + r.total, 0), 60);
  // 隠し実績は「隠し」のカテゴリだけ。既存の実績は隠しにしない
  for (const d of defs) assert.equal(Boolean(d.hidden), d.category === 'hidden', d.id);
  // アイコンは1種類に偏らない。キャラクター専用は色がつく
  assert.ok(new Set(defs.map((d) => d.icon)).size >= 30);
  for (const d of defs.filter((x) => x.category === 'character')) assert.ok(d.accent, d.id);
  // 既存7件のレアリティは Phase 1 のまま
  assert.equal(achDef('first_clear').rarity, 'silver');
  for (const id of PHASE1_IDS.filter((x) => x !== 'first_clear')) assert.equal(achDef(id).rarity, 'bronze', id);
});

test('実績の記録:HPの減少は回復しても戻らず、FW・カード枚数は最大値、古い戦闘には記録を足さない', () => {
  const s = setup([{ defId: 'firewall' }, { defId: 'ssh_brute' }, { defId: 'port_scan' }], ['scanner_bot'], ['c1', 'c2', 'c3']);
  assert.deepEqual({ ...s.feats, protocols: [...s.feats.protocols] }, { ...achTrack.emptyBattleFeats(), protocols: [] });
  let w = play(s, 'c1');
  assert.equal(w.feats.maxBlock, w.player.block);
  w = play(w, 'c2', w.enemies[0].uid);
  assert.equal(w.feats.maxCardsInTurn, 2);
  const blockBefore = w.player.block;
  w.player.block = 0;
  const hpBefore = w.player.hp;
  w = battle.endTurn(w);
  const lost = hpBefore - w.player.hp;
  assert.ok(lost > 0, '敵の攻撃でHPが減る');
  assert.equal(w.feats.hpLost, lost);
  assert.equal(w.feats.maxCardsInTurn, 2, '次のターンになっても最大値は残る');
  assert.ok(w.feats.maxBlock >= blockBefore);
  // 回復してHPを戻しても、減った記録は消えない
  w.player.hp = w.player.maxHp;
  assert.equal(achRules.flawlessWin({ ...w, status: 'won' }), false);
  // 記録の無い(この仕組みより前の)戦闘:記録を作らず、無傷とも判断しない
  const old = JSON.parse(JSON.stringify(s));
  delete old.feats;
  const after = battle.endTurn(old);
  assert.equal(after.feats, undefined);
  assert.equal(achRules.flawlessWin({ ...after, status: 'won' }), false);
});

test('実績の記録:ダメージは実際に減ったHPだけ(倒しすぎた分は入らない)、反撃とそれ以外を分けて数える', () => {
  const s = setup([{ defId: 'ssh_brute' }], ['scanner_bot'], ['c1']);
  s.enemies[0].hp = 2;
  s.enemies[0].block = 0;
  const w = play(s, 'c1', s.enemies[0].uid);
  assert.equal(w.metrics.peak, 2, '1ターンのダメージは倒しすぎた分を除く');
  assert.equal(w.feats.otherDamage, 2);
  assert.equal(w.feats.retaliateDamage, 0);
  // 反撃:敵の攻撃を受けたときに返したダメージ
  const r = setup([{ defId: 'firewall' }], ['scanner_bot'], ['c1']);
  r.player.retaliate = 3;
  const t = battle.endTurn(r);
  assert.ok(t.feats.retaliateDamage > 0);
  assert.equal(t.feats.otherDamage, 0);
});

test('実績の記録:ウイルスの即時発動1回で倒した敵の数、プロトコルはカードを使ったときのモード', () => {
  const s = setup([{ defId: 'critical_mass' }], ['scanner_bot', 'scanner_bot'], ['c1']);
  for (const e of s.enemies) { e.hp = 3; e.burn = { amount: 10, turns: 3 }; }
  s.player.energy = 9;
  const w = play(s, 'c1');
  assert.equal(w.feats.maxDetonationKills, 2);
  const one = setup([{ defId: 'critical_mass' }], ['scanner_bot', 'scanner_bot'], ['c1']);
  one.enemies[0].hp = 3; one.enemies[0].burn = { amount: 10, turns: 3 };
  one.player.energy = 9;
  assert.equal(play(one, 'c1').feats.maxDetonationKills, 1);

  const deck = [{ defId: 'ssh_brute' }, { defId: 'firewall' }, { defId: 'port_scan' }].map((c, i) => ({ uid: `c${i + 1}`, level: 1, xp: 0, ...c }));
  let p = battle.createBattle({ deck, playerHp: 65, playerMaxHp: 65, enemyIds: ['scanner_bot'], seed: 1, relics: ['tactical_processor'] });
  p = { ...JSON.parse(JSON.stringify(p)), hand: ['c1', 'c2', 'c3'], drawPile: [] };
  p.player.protocolSwitches = 2;
  p.player.energy = 9;
  p = play(p, 'c1', p.enemies[0].uid);
  assert.deepEqual([...p.feats.protocols], ['attack']);
  p = battle.switchProtocol(p, 'defense').state;
  assert.deepEqual([...p.feats.protocols], ['attack'], '切り替えただけでは数えない');
  p = play(p, 'c2');
  p = battle.switchProtocol(p, 'recon').state;
  p = play(p, 'c3');
  assert.deepEqual([...p.feats.protocols].sort(), ['attack', 'defense', 'recon']);
});

test('実績の記録:BEAST が紅蓮形態に移ったターンを残す', () => {
  const { state } = forbiddenChallenge();
  const s = JSON.parse(JSON.stringify(state));
  const beast = s.enemies[0];
  beast.hp = Math.floor(beast.maxHp / 2) + 1;
  beast.block = 0;
  const uid = s.hand.find((u) => battle.getCardDefinition(s.cards[u].defId).kind === 'attack');
  s.player.energy = 9;
  const w = play(s, uid, beast.uid);
  assert.ok(w.enemies[0].phase >= 3);
  assert.equal(w.feats.crimsonTurn, s.turn);
});

test('実績の記録:ランの行動はラン開始から数え、記録の無い古いランには足さない・保存しても消えない', () => {
  let r = run.createRun();
  assert.deepEqual({ ...r.feats }, { ...achTrack.emptyRunFeats() });
  r = run.grantRelic(r, 'packet_cache');
  assert.equal(r.feats.relicsGained, 1);
  r = run.applyRestAction(r, { type: 'heal' }).run;
  assert.equal(r.feats.restHeals, 1);
  const lv3 = { ...r, deck: r.deck.map((c, i) => (i === 0 ? { ...c, level: 3, xp: 99 } : c)), pendingEvolutions: [r.deck[0].uid] };
  const branch = load(new URL('../src/game/deckbattle/cards.ts', import.meta.url)).getEvolutionBranches(lv3.deck[0].defId, lv3.loadoutId)[0];
  r = run.chooseEvolution(lv3, lv3.deck[0].uid, branch.id);
  assert.equal(r.feats.evolutions, 1);
  const shop = { ...atNode(r, isKind('shop')), reconCoins: 5 };
  const bought = run.spendCoinShop(shop, { type: 'heal' });
  assert.equal(bought.feats.shopPurchases, 1);
  // 進化したカードを消しても、進化した記録は残る
  const removed = run.removeCardFromDeck(bought, bought.deck[0].uid);
  assert.equal(removed.feats.evolutions, 1);
  assert.deepEqual({ ...JSON.parse(JSON.stringify(removed)).feats }, { ...removed.feats });
  // 古いセーブのラン:途中から記録を作らない
  const legacy = { ...run.createRun() };
  delete legacy.feats;
  assert.equal(run.grantRelic(legacy, 'packet_cache').feats, undefined);
});

test('実績:戦闘の実績はしきい値ちょうどで解除され、1足りないと解除されない', () => {
  for (const [i, id] of ['turn_damage_50', 'turn_damage_100', 'turn_damage_200'].entries()) {
    const at = TH.turnDamage[i];
    assert.equal(has(judgeBattle(finishedBattle({ metrics: { ...battle.createBattle({ deck: [], playerHp: 1, playerMaxHp: 1, enemyIds: ['scanner_bot'], seed: 1 }).metrics, peak: at - 1, damage: 0, received: 0, fw: 0, blocked: 0, healed: 0, energy: 0, tools: 0, cards: {} } })), id), false, id);
    assert.equal(has(judgeBattle(finishedBattle({ metrics: { peak: at, damage: at, received: 0, fw: 0, blocked: 0, healed: 0, energy: 0, tools: 0, cards: {} } })), id), true, id);
  }
  for (const [i, id] of ['firewall_50', 'firewall_100', 'firewall_200'].entries()) {
    assert.equal(has(judgeBattle(finishedBattle({}, { maxBlock: TH.firewall[i] - 1 })), id), false, id);
    assert.equal(has(judgeBattle(finishedBattle({}, { maxBlock: TH.firewall[i] })), id), true, id);
  }
  assert.equal(has(judgeBattle(finishedBattle({}, { maxCardsInTurn: TH.cardsInTurn - 1 })), 'cards_in_turn_15'), false);
  assert.equal(has(judgeBattle(finishedBattle({}, { maxCardsInTurn: TH.cardsInTurn })), 'cards_in_turn_15'), true);
  // 負けた戦闘でも、1ターンの記録は残る
  assert.equal(has(judgeBattle(finishedBattle({ status: 'lost' }, { maxBlock: TH.firewall[0] })), 'firewall_50'), true);
});

test('実績:無傷・HP1・1ターン目の勝利は、勝った戦闘と戦闘の種類で決まる', () => {
  const r = run.createRun();
  const elite = { ...atNode(r, isKind('elite')) };
  const boss = { ...r, currentNodeId: r.map.bossId };
  assert.equal(has(judgeBattle(finishedBattle({}, { hpLost: 0 })), 'flawless_battle'), true);
  assert.equal(has(judgeBattle(finishedBattle({}, { hpLost: 1 })), 'flawless_battle'), false);
  assert.equal(has(judgeBattle(finishedBattle({ status: 'lost' }, { hpLost: 0 })), 'flawless_battle'), false);
  assert.equal(has(judgeBattle(finishedBattle(), r), 'flawless_elite'), false);
  assert.equal(has(judgeBattle(finishedBattle(), elite), 'flawless_elite'), true);
  assert.equal(has(judgeBattle(finishedBattle(), boss), 'flawless_boss'), true);
  assert.equal(has(judgeBattle(finishedBattle({}, { hpLost: 3 }), boss), 'flawless_boss'), false);
  assert.equal(has(judgeBattle(finishedBattle({ turn: 1 }), elite), 'elite_turn1'), true);
  assert.equal(has(judgeBattle(finishedBattle({ turn: 2 }), elite), 'elite_turn1'), false);
  assert.equal(has(judgeBattle(finishedBattle({ turn: 1 }), r), 'elite_turn1'), false);
  const hp = (value) => finishedBattle({ player: { ...finishedBattle().player, hp: value } });
  assert.equal(has(judgeBattle(hp(1)), 'hp1_win'), true);
  assert.equal(has(judgeBattle(hp(2)), 'hp1_win'), false);
  assert.equal(has(judgeBattle(hp(1)), 'first_battle'), true);
});

test('実績:キャラクター専用の戦闘実績は、そのキャラクターと記録の条件を両方満たしたときだけ', () => {
  const as = (loadoutId) => run.createRun({ loadoutId });
  // 触れられぬ存在:反撃だけ。反撃以外のダメージが少しでもあれば対象外。敵の自滅だけ(反撃0)も対象外
  assert.equal(has(judgeBattle(finishedBattle({}, { retaliateDamage: 30, otherDamage: 0 }), as('blue_team')), 'blue_retaliation'), true);
  assert.equal(has(judgeBattle(finishedBattle({}, { retaliateDamage: 30, otherDamage: 1 }), as('blue_team')), 'blue_retaliation'), false);
  assert.equal(has(judgeBattle(finishedBattle({}, { retaliateDamage: 0, otherDamage: 0 }), as('blue_team')), 'blue_retaliation'), false);
  assert.equal(has(judgeBattle(finishedBattle({}, { retaliateDamage: 30, otherDamage: 0 }), as('red_team')), 'blue_retaliation'), false);
  // パンデミック
  assert.equal(has(judgeBattle(finishedBattle({}, { maxDetonationKills: TH.detonationKills }), as('thermal_ops')), 'virus_pandemic'), true);
  assert.equal(has(judgeBattle(finishedBattle({}, { maxDetonationKills: TH.detonationKills - 1 }), as('thermal_ops')), 'virus_pandemic'), false);
  assert.equal(has(judgeBattle(finishedBattle({}, { maxDetonationKills: TH.detonationKills }), as('balanced')), 'virus_pandemic'), false);
  // 戦術転換:勝った戦闘で3つのモードすべて
  assert.equal(has(judgeBattle(finishedBattle({}, { protocols: ['attack', 'defense', 'recon'] }), as('balanced')), 'balanced_protocols'), true);
  assert.equal(has(judgeBattle(finishedBattle({}, { protocols: ['attack', 'defense'] }), as('balanced')), 'balanced_protocols'), false);
  assert.equal(has(judgeBattle(finishedBattle({ status: 'lost' }, { protocols: ['attack', 'defense', 'recon'] }), as('balanced')), 'balanced_protocols'), false);
  // 破壊衝動
  const peak = (value) => finishedBattle({ metrics: { peak: value, damage: value, received: 0, fw: 0, blocked: 0, healed: 0, energy: 0, tools: 0, cards: {} } });
  assert.equal(has(judgeBattle(peak(TH.redTurnDamage), as('red_team')), 'red_turn_150'), true);
  assert.equal(has(judgeBattle(peak(TH.redTurnDamage - 1), as('red_team')), 'red_turn_150'), false);
  assert.equal(has(judgeBattle(peak(TH.redTurnDamage), as('blue_team')), 'red_turn_150'), false);
});

test('実績:ACT のクリアと難易度。ACT3 クリア後に第4層で負けても取り消さない', () => {
  assert.equal(has(judgeRun({ ...run.createRun(), act: 2 }), 'act1_clear'), true);
  assert.equal(has(judgeRun(run.createRun()), 'act1_clear'), false);
  let p = judgeRun(cleared({ securityLevel: TH.clearLevels[0] - 1 }));
  assert.ok(has(p, 'act1_clear') && has(p, 'act2_clear') && has(p, 'balanced_clear'));
  assert.equal(has(p, 'clear_lv2'), false);
  p = judgeRun(cleared({ securityLevel: TH.clearLevels[1] }));
  assert.ok(has(p, 'clear_lv2') && has(p, 'clear_lv4'));
  assert.equal(has(p, 'clear_lv5'), false);
  assert.ok(has(judgeRun(cleared({ securityLevel: TH.clearLevels[2] })), 'clear_lv5'));
  // 第4層で負けたラン:クリア・第4層到達・初めての敗北は解除、BEAST 撃破は解除しない
  const lostInAct4 = cleared({ loadoutId: 'red_team' }, { act: 4, forbiddenRoot: { outcome: 'lost' } });
  p = judgeRun(lostInAct4);
  for (const id of ['red_clear', 'act4_reach', 'beast_first_loss']) assert.ok(has(p, id), id);
  assert.equal(has(p, 'beast_slayer'), false);
  assert.equal(has(judgeRun(cleared({ securityLevel: 5 })), 'beast_lv5'), false);
});

test('実績:BEAST 撃破と最高難易度・4人の条件(解除済みの実績から決まる実績も同じ判定で解除される)', () => {
  const beat = (loadoutId, securityLevel) => cleared({ loadoutId, securityLevel }, { act: 4, forbiddenRoot: { outcome: 'won' } });
  let p = judgeRun(beat('blue_team', TH.maxLevel - 1));
  assert.ok(has(p, 'beast_slayer'));
  assert.equal(has(p, 'beast_lv5') || has(p, 'blue_beast_lv5'), false);
  p = achProfile.createEmptyProfile();
  const loadouts = ['balanced', 'red_team', 'blue_team', 'thermal_ops'];
  for (const [i, id] of loadouts.entries()) {
    p = judgeRun(beat(id, TH.maxLevel), p);
    assert.equal(achDef('clear_all_operators').progress(p).current, i + 1);
    assert.equal(has(p, 'beast_lv5_all_operators'), i === loadouts.length - 1);
  }
  for (const id of ['beast_lv5', 'clear_all_operators', 'balanced_beast_lv5', 'red_beast_lv5', 'blue_beast_lv5', 'virus_beast_lv5']) assert.ok(has(p, id), id);
  assert.equal(new Set(p.achievements).size, p.achievements.length, '重ねて足さない');
});

test('実績:BEAST 戦の隠し実績と LEGENDARY(難易度・無傷・HP1・紅蓮形態からのターン数)', () => {
  const beastBattle = (level, overrides = {}, feats = {}) => {
    const { challenge, state } = forbiddenChallenge(level);
    const s = JSON.parse(JSON.stringify(state));
    s.enemies[0].hp = 0;
    return { before: challenge, battle: { ...s, status: 'won', ...overrides, feats: { ...s.feats, ...feats } } };
  };
  const judge = ({ before, battle: b }) => judgeBattle(b, before);
  assert.ok(has(judge(beastBattle(TH.maxLevel, {}, { hpLost: 0 })), 'beast_lv5_flawless'));
  assert.equal(has(judge(beastBattle(TH.maxLevel - 1, {}, { hpLost: 0 })), 'beast_lv5_flawless'), false);
  assert.equal(has(judge(beastBattle(TH.maxLevel, {}, { hpLost: 1 })), 'beast_lv5_flawless'), false);
  const atHp = (level, hp) => { const x = beastBattle(level); x.battle.player.hp = hp; return x; };
  assert.ok(has(judge(atHp(TH.maxLevel, 1)), 'beast_lv5_last_hope'));
  assert.equal(has(judge(atHp(TH.maxLevel, 2)), 'beast_lv5_last_hope'), false);
  assert.equal(has(judge(atHp(TH.maxLevel - 1, 1)), 'beast_lv5_last_hope'), false);
  // 紅蓮形態に移ったターンを1ターン目として beastQuickTurns ターン目まで
  const quick = (turns) => judge(beastBattle(0, { turn: 5 + turns - 1 }, { crimsonTurn: 5 }));
  assert.ok(has(quick(TH.beastQuickTurns), 'beast_quick_kill'));
  assert.equal(has(quick(TH.beastQuickTurns + 1), 'beast_quick_kill'), false);
  assert.equal(has(judge(beastBattle(0, { turn: 5 })), 'beast_quick_kill'), false, '紅蓮形態の記録が無ければ解除しない');
  assert.ok(has(judge(beastBattle(0, {}, { hpLost: 0 })), 'flawless_boss'));
  // 負けた BEAST 戦では解除しない
  assert.equal(has(judge(beastBattle(TH.maxLevel, { status: 'lost' }, { hpLost: 0 })), 'beast_lv5_flawless'), false);
});

test('実績:デッキ・レリック・クイズ・エリート数・ハプニング(ランの状態から判定)', () => {
  const r = run.createRun();
  const small = cleared({}, { deck: r.deck.slice(0, TH.smallDeck) });
  assert.ok(has(judgeRun(small), 'small_deck_clear'));
  assert.equal(has(judgeRun(cleared({}, { deck: [...r.deck, { ...r.deck[0], uid: 'x1' }].slice(0, TH.smallDeck + 1) })), 'small_deck_clear'), false);
  const maxed = r.deck.map((c) => ({ ...c, level: 3, branchId: 'any' }));
  assert.ok(has(judgeRun(cleared({}, { deck: maxed })), 'maxed_deck_clear'));
  assert.equal(has(judgeRun(cleared({}, { deck: [...maxed.slice(1), { ...maxed[0], branchId: undefined }] })), 'maxed_deck_clear'), false);
  assert.equal(has(judgeRun({ ...r, deck: maxed }), 'maxed_deck_clear'), false, 'クリアしていなければ解除しない');
  assert.ok(has(judgeRun({ ...r, deck: [{ ...r.deck[0], injection: 'retain' }, ...r.deck.slice(1)] }), 'first_injection'));
  assert.ok(has(judgeRun({ ...r, deck: maxed }), 'first_evolution'));
  const relics = (n) => ({ ...r, relics: Array.from({ length: n }, (_, i) => `relic_${i}`) });
  assert.equal(has(judgeRun(relics(TH.relics[0] - 1)), 'relics_10'), false);
  assert.ok(has(judgeRun(relics(TH.relics[0])), 'relics_10'));
  assert.equal(has(judgeRun(relics(TH.relics[1] - 1)), 'relics_15'), false);
  assert.ok(has(judgeRun(relics(TH.relics[1])), 'relics_15'));
  const quizzes = (pattern) => ({ ...r, report: { ...r.report, quizzes: pattern.map((correct, i) => ({ id: `q${i}`, correct })) } });
  const streak = (n) => Array.from({ length: n }, () => true);
  assert.ok(has(judgeRun(quizzes(streak(TH.quizStreakInRun))), 'quiz_streak_10'));
  assert.equal(has(judgeRun(quizzes([...streak(TH.quizStreakInRun - 1), false, ...streak(TH.quizStreakInRun - 1)])), 'quiz_streak_10'), false);
  assert.ok(has(judgeRun(quizzes([...streak(TH.quizStreakInRun - 1), false, ...streak(TH.quizStreakInRun - 1)])), 'quiz_run_5'));
  assert.equal(has(judgeRun(quizzes([...streak(TH.quizCorrectInRun - 1), false])), 'quiz_run_5'), false);
  const elites = (n, status = 'playing') => ({ ...r, status, report: { ...r.report, battles: Array.from({ length: n }, () => ({ kind: 'elite', defeated: [], turns: 1, metrics: { peak: 0 } })) } });
  assert.ok(has(judgeRun(elites(TH.elitesInRun)), 'elites_in_run_10'));
  assert.equal(has(judgeRun(elites(TH.elitesInRun - 1)), 'elites_in_run_10'), false);
  assert.equal(has(judgeRun(elites(TH.elitesInRun, 'lost')), 'elites_in_run_10'), false, '負けたランの最後のエリート戦は数えない');
  assert.ok(has(judgeRun({ ...r, seenMysteryIds: ['dark_zero_day'] }), 'first_mystery'));
});

test('実績:縛りの実績はラン開始からの記録で判定し、古いセーブのランでは解除しない', () => {
  const clean = cleared();
  const p = judgeRun(clean);
  for (const id of ['no_shop_clear', 'no_rest_heal_clear', 'no_evolution_clear', 'no_relic_clear']) assert.ok(has(p, id), id);
  for (const [key, id] of [['shopPurchases', 'no_shop_clear'], ['restHeals', 'no_rest_heal_clear'], ['evolutions', 'no_evolution_clear'], ['relicsGained', 'no_relic_clear']]) {
    assert.equal(has(judgeRun({ ...clean, feats: { ...clean.feats, [key]: 1 } }), id), false, id);
  }
  const legacy = { ...clean };
  delete legacy.feats;
  const q = judgeRun(legacy);
  for (const id of ['no_shop_clear', 'no_rest_heal_clear', 'no_evolution_clear', 'no_relic_clear']) assert.equal(has(q, id), false, id);
  assert.ok(has(q, 'balanced_clear'), 'ほかの実績はそのまま判定する');
  // まだクリアしていなければ解除しない
  assert.equal(has(judgeRun({ ...clean, status: 'playing', act: 3 }), 'no_shop_clear'), false);
});

test('実績:不屈の精神は累計の敗北数。隠し実績のうちは進捗も見せない', () => {
  const stats = (runsPlayed, runsWon) => ({ ...achProfile.createEmptyProfile(), stats: { ...achProfile.createEmptyProfile().stats, runsPlayed, runsWon } });
  assert.equal(has(achMod.evaluateAchievements(stats(TH.losses + 2, 3)), 'losses_10'), false);
  assert.ok(has(achMod.evaluateAchievements(stats(TH.losses + 3, 3)), 'losses_10'));
  const view = achMod.viewAchievement(achDef('losses_10'), stats(5, 0));
  assert.equal(view.progress, null);
  assert.equal(view.title, achMod.CONCEALED_TEXT);
  const hiddenViews = achMod.listAchievements(achProfile.createEmptyProfile(), { ...achMod.DEFAULT_ACHIEVEMENT_QUERY, category: 'hidden' });
  assert.equal(hiddenViews.length, 4);
  assert.ok(hiddenViews.every((v) => v.concealed && v.rarity === null && v.icon === null && v.progress === null && v.accent === null));
  for (const r of achMod.ACHIEVEMENT_RARITIES) {
    const views = achMod.listAchievements(achProfile.createEmptyProfile(), { ...achMod.DEFAULT_ACHIEVEMENT_QUERY, rarity: r });
    assert.ok(views.every((v) => !v.concealed), '未解除の隠し実績はレアリティで絞り込んでも出ない');
  }
});

test('実績:試用高速成長・チュートリアルのランでは、戦闘・ランの実績も解除しない', () => {
  const empty = achProfile.createEmptyProfile();
  // 途中でONにして、OFFに戻したラン
  const fast = runRecord.setRunFastGrowth(runRecord.setRunFastGrowth(cleared({ securityLevel: 5 }, { act: 4, forbiddenRoot: { outcome: 'won' } }), true), false);
  assert.equal(achProfile.recordRunAchievements(empty, fast), empty);
  assert.equal(achProfile.recordBattleAchievements(empty, fast, finishedBattle({}, { maxBlock: 999 })), empty);
  const tutorial = { ...cleared(), tutorial: true };
  assert.equal(achProfile.recordRunAchievements(empty, tutorial), empty);
  assert.equal(achProfile.recordBattleAchievements(empty, tutorial, finishedBattle()), empty);
});

test('実績:遡及解除は正式と確かめられた過去のランからだけ。戦闘中だけの記録が要る実績は遡らない', () => {
  const won = { ...cleared({ loadoutId: 'thermal_ops', securityLevel: 5 }, { act: 4, forbiddenRoot: { outcome: 'won' } }) };
  won.report = { ...won.report, battles: [{ kind: 'battle', defeated: ['x'], turns: 2, metrics: { peak: TH.turnDamage[1] } }] };
  delete won.feats;
  const p = achMod.evaluateRetroactiveAchievements(achProfile.createEmptyProfile(), [won]);
  for (const id of ['virus_clear', 'virus_beast_lv5', 'beast_lv5', 'clear_lv5', 'act4_reach', 'turn_damage_100']) assert.ok(has(p, id), id);
  for (const id of ['turn_damage_200', 'no_shop_clear', 'beast_lv5_flawless', 'beast_lv5_last_hope', 'flawless_battle']) assert.equal(has(p, id), false, id);
  // 高速成長を使ったか分からない古いランは渡さない(applyRetroactiveAchievements が isVerifiedOfficialRun で除く)
  const legacy = { ...won };
  delete legacy.recordStatus;
  assert.equal(runRecord.isVerifiedOfficialRun(legacy), false);
});


// ---------- 実績システム(Phase 3:固有アイコン・コンプリート) ----------
const achComplete = load(new URL('../src/game/deckbattle/achievementCompletion.ts', import.meta.url));
const ALL_IDS = () => achMod.ACHIEVEMENTS.map((d) => d.id);

test('実績の固有アイコン:60件で組み合わせが重ならず、LEGENDARY 4件だけが別々の専用紋章を持つ', () => {
  const defs = achMod.ACHIEVEMENTS;
  assert.equal(new Set(defs.map(achMod.glyphKey)).size, defs.length);
  const crests = defs.filter((d) => d.crest);
  assert.deepEqual(crests.map((d) => d.id).sort(), defs.filter((d) => d.rarity === 'legendary').map((d) => d.id).sort());
  assert.equal(new Set(crests.map((d) => d.crest)).size, crests.length);
  // 同じカテゴリの中でも見分けられる(中心の絵+文字+小さな絵の組み合わせが重ならない)
  for (const category of achMod.ACHIEVEMENT_CATEGORIES) {
    const inCategory = defs.filter((d) => d.category === category);
    assert.equal(new Set(inCategory.map(achMod.glyphKey)).size, inCategory.length, category);
  }
});

test('実績の固有アイコン:未解除の隠し実績は、文字・小さな絵・紋章も伏せる', () => {
  const empty = achProfile.createEmptyProfile();
  for (const def of achMod.ACHIEVEMENTS.filter((d) => d.hidden)) {
    const view = achMod.viewAchievement(def, empty);
    assert.deepEqual([view.icon, view.mark, view.badge, view.crest], [null, null, null, null], def.id);
    const unlocked = achMod.viewAchievement(def, { ...empty, achievements: [def.id] });
    assert.equal(unlocked.icon, def.icon);
    assert.equal(unlocked.crest, def.crest ?? null);
  }
  // ふつうの未解除の実績は固有アイコンを出す(暗くして錠前を添えるのは画面の役目)
  const normal = achMod.viewAchievement(achDef('turn_damage_50'), empty);
  assert.equal(normal.mark, achDef('turn_damage_50').mark);
});

test('全実績コンプリート:正式な60件すべてのときだけ。初回だけ自動再生し、見たあとは再読み込みしても出さない', () => {
  const all = ALL_IDS();
  assert.equal(achComplete.isAchievementComplete(all), true);
  assert.equal(achComplete.isAchievementComplete(all.slice(1)), false);
  assert.equal(achComplete.isAchievementComplete([...all.slice(1), 'unknown_extra']), false, '定義に無いIDでは数を埋めない');
  const storage = memoryStorage();
  assert.equal(achComplete.shouldAutoPlayCompletion(all.slice(1), storage), false);
  assert.equal(achComplete.shouldAutoPlayCompletion(all, storage), true);
  achComplete.markCompletionSeen(storage);
  assert.equal(achComplete.shouldAutoPlayCompletion(all, storage), false);
  // 読み込み直したカード基地(同じ解除の一覧)でも出さない。解除の記録は変えない
  const reloaded = memoryStorage(Object.fromEntries(storage.mem));
  assert.equal(achComplete.shouldAutoPlayCompletion([...all], reloaded), false);
  assert.equal(achComplete.hasSeenCompletion(null), false);
});

test('全実績コンプリートの演出:通知を出し終え、止める理由も場面の理由もなくなってから1回だけ出る', () => {
  const notifier = achNotify.createAchievementNotifier((id) => achMod.ACHIEVEMENTS.find((d) => d.id === id));
  notifier.setCompletionBlock('battle', true);
  notifier.enqueue(['first_battle', 'elite_slayer']);
  notifier.requestCompletion();
  notifier.requestCompletion();
  assert.equal(notifier.getSnapshot().current.id, 'first_battle');
  assert.equal(notifier.getSnapshot().completion, null);
  notifier.dismiss();
  notifier.dismiss();
  assert.equal(notifier.getSnapshot().current, null);
  assert.equal(notifier.getSnapshot().completion, null, '戦闘中は出さない');
  notifier.setHold('beast', true);
  notifier.setCompletionBlock('battle', false);
  assert.equal(notifier.getSnapshot().completion, null, 'BEAST の演出中は出さない');
  notifier.setHold('beast', false);
  const shown = notifier.getSnapshot().completion;
  assert.ok(shown && shown.preview === false);
  // 演出中に解除された実績は、演出が終わってから出す
  notifier.enqueue(['act1_clear']);
  assert.equal(notifier.getSnapshot().current, null);
  notifier.finishCompletion();
  assert.equal(notifier.getSnapshot().current.id, 'act1_clear');
  notifier.dismiss();
  assert.equal(notifier.getSnapshot().completion, null, '予約は1回分だけ');
  // 開発用プレビューは何度でも出せる
  notifier.requestCompletion({ preview: true });
  assert.equal(notifier.getSnapshot().completion.preview, true);
  notifier.finishCompletion();
  notifier.requestCompletion({ preview: true });
  assert.ok(notifier.getSnapshot().completion.serial > shown.serial);
  notifier.clear();
  assert.equal(notifier.getSnapshot().completion, null);
});

// ===== カード調整 Phase 1:不具合と無限循環の修正(docs/deckbattle-card-expansion-phase1-report.md) =====
const phase1Defs = load(new URL('../src/game/deckbattle/cards.ts', import.meta.url)).CARD_DEFINITIONS;
/** カードの段階の効果を1つ取り出す(数値は定義から読む) */
const phase1Effect = (id, level, type, branchId) => {
  const def = phase1Defs[id];
  const stats = branchId ? def.branches.find((b) => b.id === branchId) : def.levels[level];
  return stats.effects.find((e) => e.type === type);
};
/** 敵を倒れないようにして、決めた手札・捨て札・帯域で戦闘を作る */
function phase1Battle(cards, { hand, discard = [], enemies = ['watcher'], energy = 3 } = {}) {
  const s = setup(cards, enemies, hand);
  s.discard = discard; s.drawPile = s.drawPile.filter((u) => !discard.includes(u));
  s.player.energy = energy; s.player.block = 0; s.modifiers.nextAttackBonus = 0;
  for (const e of s.enemies) { e.hp = 999; e.maxHp = 999; e.block = 0; }
  return s;
}
/** 使えるカードを order の順に使い続け、使えた枚数を返す(無限循環の確認用) */
function phase1Loop(s, order, { limit = 300, switches = false } = {}) {
  let plays = 0;
  while (plays < limit && s.status === 'playing') {
    const uid = order.map((id) => s.hand.find((u) => s.cards[u].defId === id && !battle.hasReachedCardTurnLimit(s, s.cards[u]) && battle.getPlayCost(s, u) <= s.player.energy)).find(Boolean);
    if (uid) { s = play(s, uid, s.enemies[0].uid); plays++; continue; }
    if (switches && s.player.protocolSwitches > 0) {
      const r = battle.switchProtocol(s, s.player.protocol === 'attack' ? 'recon' : 'attack');
      if (r.accepted) { s = r.state; continue; }
    }
    break;
  }
  return { s, plays };
}
const dealtTotal = (before, after) => before.enemies.reduce((t, e, i) => t + (e.hp - after.enemies[i].hp), 0);

test('Phase1:状態異常の敵への追加ダメージに「次の攻撃+N」は1回だけ乗る(OSコマンド注入)', () => {
  const s = phase1Battle([{ defId: 'cmd_inject' }], { hand: ['c1'] });
  s.enemies[0].jammed = 2; s.modifiers.nextAttackBonus = 5;
  const after = play(s, 'c1', s.enemies[0].uid);
  const base = phase1Effect('cmd_inject', 1, 'damage').amount; const extra = phase1Effect('cmd_inject', 1, 'bonusIfDebuffed').amount;
  assert.equal(dealtTotal(s, after), base + extra + 5);
});

test('Phase1:手札枚数のダメージに「次の攻撃+N」は1回だけ乗る(手札同期バースト)', () => {
  const s = phase1Battle([{ defId: 'packet_burst' }, { defId: 'firewall' }, { defId: 'firewall' }, { defId: 'firewall' }], { hand: ['c1', 'c2', 'c3', 'c4'] });
  s.modifiers.nextAttackBonus = 5;
  const after = play(s, 'c1', s.enemies[0].uid);
  const base = phase1Effect('packet_burst', 1, 'damage').amount; const per = phase1Effect('packet_burst', 1, 'handScaleDamage').perCard;
  assert.equal(dealtTotal(s, after), base + 3 * per + 5);
});

test('Phase1:攻撃後の追加ダメージに「次の攻撃+N」は1回だけ乗る(即時追撃)', () => {
  let s = phase1Battle([{ defId: 'ssh_brute' }, { defId: 'chain_finisher', level: 3, branchId: 'chain_finisher_quick' }], { hand: ['c1', 'c2'] });
  s = play(s, 'c1', s.enemies[0].uid); s.modifiers.nextAttackBonus = 5;
  const after = play(s, 'c2', s.enemies[0].uid);
  const base = phase1Effect('chain_finisher', 3, 'damage', 'chain_finisher_quick').amount;
  const extra = phase1Effect('chain_finisher', 3, 'bonusAfterAttacks', 'chain_finisher_quick').amount;
  assert.equal(dealtTotal(s, after), base + extra + 5);
});

test('Phase1:全体の追加ダメージでも「次の攻撃+N」は1体目の1ヒット目だけ(交差射撃)', () => {
  const s = phase1Battle([{ defId: 'crossfire' }], { hand: ['c1'], enemies: ['watcher', 'watcher', 'watcher'] });
  for (const e of s.enemies) e.jammed = 2;
  s.modifiers.nextAttackBonus = 4;
  const after = play(s, 'c1', s.enemies[0].uid);
  const dmg = phase1Effect('crossfire', 1, 'damage'); const extra = phase1Effect('crossfire', 1, 'bonusIfDebuffed').amount;
  assert.equal(dealtTotal(s, after), 3 * (dmg.amount * dmg.hits + extra) + 4);
});

test('Phase1:単独のダメージ効果(FWの半分のダメージ)には「次の攻撃+N」が1回乗る(弱くしていない)', () => {
  const s = phase1Battle([{ defId: 'shield_lance' }], { hand: ['c1'] });
  s.player.block = 10; s.modifiers.nextAttackBonus = 3;
  const bash = phase1Effect('shield_lance', 1, 'shieldBash');
  const after = play(s, 'c1', s.enemies[0].uid);
  assert.equal(dealtTotal(s, after), Math.min(Math.floor(10 * bash.multiplier), bash.cap) + 3);
});

test('Phase1:深層復元は同じ1枚につき1ターン1回。回収でも戻らず、次のターンには使える', () => {
  const cards = [{ defId: 'buffer_restore', level: 3, branchId: 'buffer_restore_deep' }, { defId: 'buffer_restore', level: 3, branchId: 'buffer_restore_deep' },
    ...Array.from({ length: 6 }, () => ({ defId: 'firewall' }))];
  let s = phase1Battle(cards, { hand: ['c1', 'c2'] });
  s.player.protocol = 'attack';
  assert.match(battle.getCardStats(s.cards.c1).text, /1ターンに1回/);
  s = play(s, 'c1', s.enemies[0].uid);
  assert.equal(battle.hasReachedCardTurnLimit(s, s.cards.c1), true);
  assert.equal(battle.hasReachedCardTurnLimit(s, s.cards.c2), false, '制限はカード1枚ずつ');
  s = play(s, 'c2', s.enemies[0].uid);
  assert.equal(s.hand.includes('c1'), false, '使用済みの深層復元は回収されない');
  s.discard = s.discard.filter((u) => u !== 'c1'); s.hand.push('c1'); s.player.energy = 3;
  assert.equal(battle.playCard(s, 'c1', s.enemies[0].uid).accepted, false, '手札に戻っても同じターンは使えない');
  s.hand = s.hand.filter((u) => u !== 'c1'); s.drawPile.unshift('c1');
  s = battle.endTurn(s);
  assert.equal(battle.playCard(s, 'c1', s.enemies[0].uid).accepted, true);
});

test('Phase1:深層復元2枚+セキュリティパッチ・緊急は帯域0で使い続けられない(無限循環の停止)', () => {
  const cards = [{ defId: 'security_patch', level: 3, branchId: 'security_patch_fast' },
    { defId: 'buffer_restore', level: 3, branchId: 'buffer_restore_deep' }, { defId: 'buffer_restore', level: 3, branchId: 'buffer_restore_deep' }];
  const s = phase1Battle(cards, { hand: ['c1', 'c2', 'c3'], energy: 0 });
  s.player.protocol = 'recon';
  const { plays } = phase1Loop(s, ['security_patch', 'buffer_restore']);
  assert.ok(plays <= 6, `${plays}枚で止まるはず`);
});

test('Phase1:ウォーダイヤリング Lv1/Lv2・標的発信は1枚につき1ターン1回。開門との極小デッキで循環しない', () => {
  for (const variant of [{ level: 1 }, { level: 2 }, { level: 3, branchId: 'dial_target' }]) {
    const dial = { defId: 'war_dialing', ...variant };
    const s = phase1Battle([{ defId: 'port_knock', level: 3, branchId: 'knock_open' }, dial,
      { defId: 'port_knock', level: 3, branchId: 'knock_open' }, dial], { hand: ['c1', 'c2'], discard: ['c3', 'c4'], energy: 0 });
    assert.match(battle.getCardStats(s.cards.c2).text, /1ターンに1回/);
    const { plays } = phase1Loop(s, ['port_knock', 'war_dialing']);
    assert.ok(plays <= 10, `${variant.branchId ?? `Lv${variant.level}`}:${plays}枚で止まるはず`);
  }
  // 標的発信2枚+開門1枚(修正前は183回)
  const t = { defId: 'war_dialing', level: 3, branchId: 'dial_target' };
  const s3 = phase1Battle([{ defId: 'port_knock', level: 3, branchId: 'knock_open' }, t, t], { hand: ['c1', 'c2'], discard: ['c3'], energy: 3 });
  assert.ok(phase1Loop(s3, ['port_knock', 'war_dialing']).plays <= 10);
  // 2枚あれば、それぞれ1回ずつ使える(通常のドロー性能は残る)
  let s = phase1Battle([{ defId: 'war_dialing' }, { defId: 'war_dialing' }, ...Array.from({ length: 10 }, () => ({ defId: 'ssh_brute' }))], { hand: ['c1', 'c2'] });
  s = play(s, 'c1', s.enemies[0].uid); s = play(s, 'c2', s.enemies[0].uid);
  assert.equal(battle.playCard(s, 'c1', s.enemies[0].uid).accepted, false);
});

test('Phase1:ホットスワップ系のドローは何枚置いても合計で1ターン上限まで。切り替え自体は止めず、次のターンに戻る', () => {
  const cap = protocol.HOT_SWAP_DRAW_CAP;
  const cards = Array.from({ length: 30 }, () => ({ defId: 'firewall' }));
  let s = phase1Battle(cards, { hand: ['c1'] });
  s.player.protocol = 'attack'; s.player.hotSwap = 3; // 二重スワップ+軽量スワップを置いた状態
  s.player.protocolSwitches = 10;
  const handBefore = s.hand.length;
  for (let i = 0; i < 5; i++) s = battle.switchProtocol(s, s.player.protocol === 'attack' ? 'recon' : 'attack').state;
  assert.equal(s.player.protocolSwitched, 5, '切り替えは5回とも行える');
  assert.equal(s.hand.length - handBefore, cap);
  assert.equal(s.player.hotSwapDraws, cap);
  s = battle.endTurn(s);
  assert.equal(s.player.hotSwapDraws ?? 0, 0);
  const before = s.hand.length;
  s = battle.switchProtocol(s, s.player.protocol === 'attack' ? 'recon' : 'attack').state;
  assert.equal(s.hand.length - before, 3);
  for (const id of [undefined, 'hot_swap_light', 'hot_swap_dual']) {
    assert.match(battle.getCardStats({ uid: 'x', defId: 'hot_swap', level: id ? 3 : 1, xp: 0, ...(id ? { branchId: id } : {}) }).text, new RegExp(`1ターン${cap}枚まで`));
  }
});

test('Phase1:二重スワップ+解析と再接続+ログ改ざん消去の5枚デッキで循環しない', () => {
  const cards = [{ defId: 'scan_protocol', level: 3, branchId: 'scan_protocol_relink' }, { defId: 'scan_protocol', level: 3, branchId: 'scan_protocol_relink' },
    { defId: 'log_tamper' }, { defId: 'log_tamper' }, { defId: 'log_tamper' }];
  const s = phase1Battle(cards, { hand: ['c1'], discard: ['c2', 'c3', 'c4', 'c5'], energy: 0 });
  s.player.protocol = 'attack'; s.player.hotSwap = 2; s.player.protocolSwitches = 1;
  const { plays, s: end } = phase1Loop(s, ['log_tamper', 'scan_protocol'], { switches: true });
  assert.ok(plays < 20, `${plays}枚で止まるはず`);
  assert.ok(end.player.hotSwapDraws <= protocol.HOT_SWAP_DRAW_CAP);
});

// ---------- カード調整 Phase 2:標準侵入者の新カード10枚・既存8枚の調整 ----------
const p2Cards = load(new URL('../src/game/deckbattle/cards.ts', import.meta.url));
const p2Expansion = load(new URL('../src/game/deckbattle/standardExpansion.ts', import.meta.url));
const p2Builds = load(new URL('../src/game/deckbattle/standardBuilds.ts', import.meta.url));
const p2Progress = load(new URL('../src/game/deckbattle/protocolProgress.ts', import.meta.url));
const p2Defs = p2Cards.CARD_DEFINITIONS;
const P2_IDS = p2Expansion.STANDARD_EXPANSION_LIST.map((def) => def.id);
/** カード1段階の効果(level 1/2、または進化先ID) */
const p2Inst = (defId, stage = 1) => ({ uid: 'x', defId, xp: 0, ...(typeof stage === 'string' ? { level: 3, branchId: stage } : { level: stage }) });
const p2Stats = (defId, stage = 1) => battle.getCardStats(p2Inst(defId, stage));
const p2Eff = (defId, type, stage = 1) => {
  const found = [];
  const walk = (effects) => effects.forEach((e) => {
    if (e.type === type) found.push(e);
    if (e.effects) walk(e.effects);
    if (e.type === 'protocolShift') { walk(e.attack); walk(e.defense); walk(e.recon); }
  });
  walk(p2Stats(defId, stage).effects);
  return found[0];
};
const p2Stages = (defId) => [1, 2, ...p2Defs[defId].branches.map((b) => b.id)];
/** プロトコルありの戦闘(敵は倒れない・弱点なし) */
function p2Battle(cards, { hand, discard = [], enemies = ['watcher'], energy = 9, mode = 'attack' } = {}) {
  const s = phase1Battle(cards, { hand, discard, enemies, energy });
  s.player.protocol = mode; s.player.protocolSwitches = protocol.PROTOCOL_FREE_SWITCHES; s.player.protocolSwitched = 0;
  s.player.protocolDraws = 0;
  return s;
}
const p2Play = (s, uid, options) => {
  const r = battle.playCard(s, uid, s.enemies.find((e) => e.hp > 0)?.uid, options);
  assert.equal(r.accepted, true, r.reason);
  return r.state;
};
const p2Switch = (s, mode) => {
  const r = battle.switchProtocol(s, mode);
  assert.equal(r.accepted, true, r.reason);
  return r.state;
};
const lost = (before, after, i = 0) => before.enemies[i].hp - after.enemies[i].hp;
const p2Fillers = (n, defId = 'ssh_brute') => Array.from({ length: n }, () => ({ defId }));
/** 読み込んだモジュールは別の実行環境で動くので、JSON にしてから比べる */
const p2Same = (actual, expected, message) => assert.deepEqual(JSON.parse(JSON.stringify(actual)), expected, message);

test('Phase2:新カード10枚(コモン2・アンコモン4・レア4)が標準侵入者だけに追加され、IDと進化先IDが重複しない', () => {
  assert.equal(P2_IDS.length, 10);
  const byRarity = (r) => p2Expansion.STANDARD_EXPANSION_LIST.filter((def) => def.rarity === r).length;
  p2Same([byRarity('common'), byRarity('uncommon'), byRarity('rare')], [2, 4, 4]);
  for (const def of p2Expansion.STANDARD_EXPANSION_LIST) {
    assert.equal(p2Defs[def.id].name, def.name, `${def.id} がカード一覧にある`);
    assert.equal(def.affiliation, 'balanced');
    assert.equal(def.branches.length, def.rarity === 'rare' ? 3 : 2, `${def.id} の進化先の数`);
    assert.ok(p2Cards.REWARD_CARD_IDS.includes(def.id), `${def.id} は報酬に出る`);
    assert.equal(p2Cards.canAcquireCard(def.id, 'balanced'), true);
    for (const other of ['red_team', 'blue_team', 'thermal_ops']) assert.equal(p2Cards.canAcquireCard(def.id, other), false, `${def.id} は ${other} の報酬に出ない`);
  }
  const allIds = Object.keys(p2Defs);
  const branchIds = Object.values(p2Defs).flatMap((def) => def.branches.map((b) => b.id));
  assert.equal(new Set(branchIds).size, branchIds.length, '進化先IDは全カードで重複しない');
  assert.equal(branchIds.filter((id) => allIds.includes(id)).length, 0, '進化先IDはカードIDと重ならない');
});

test('Phase2:新カードの全段階で、説明文に効果の数値が出て、進化で効果が変わる', () => {
  const NUMBER_TYPES = { damage: (e) => `${e.amount}`, block: (e) => `FW${e.amount}`, draw: (e) => `${e.amount}枚引く`, nextAttackBonus: (e) => `次の攻撃+${e.amount}` };
  for (const id of P2_IDS) {
    const seen = new Set();
    for (const stage of p2Stages(id)) {
      const st = p2Stats(id, stage);
      assert.ok(st.text.length > 0 && Number.isInteger(st.cost) && st.cost >= 0, `${id}/${stage}`);
      for (const e of st.effects) if (NUMBER_TYPES[e.type]) assert.ok(st.text.includes(NUMBER_TYPES[e.type](e)), `${id}/${stage}:${st.text} に ${NUMBER_TYPES[e.type](e)}`);
      seen.add(JSON.stringify([st.cost, st.effects]));
    }
    assert.equal(seen.size, p2Stages(id).length, `${id} は段階ごとに性能が違う`);
  }
});

test('Phase2:防御特化コンボ(10-2)。適応型Lv1設置・防御モード・帯域3で FW22・ジャミング1T・21ダメージ・次のターン帯域+1', () => {
  let s = p2Battle([{ defId: 'adaptive_security' }, { defId: 'log_tamper' }, { defId: 'multilayer_inspect' }, { defId: 'emergency_reserve' }, { defId: 'defense_reverse' }, ...p2Fillers(6)],
    { hand: ['c1', 'c2', 'c3', 'c4', 'c5'], mode: 'defense' });
  s = p2Play(s, 'c1');
  // 前のターンに設置済みの状態にする(設置した補助カードの「解析コンボ」の帯域+1は含めない)
  s.player.block = 0; s.player.energy = 3; s.playedThisTurn = []; s.modesUsedThisTurn = []; s.modifiers.reconCombo = 'none';
  const before = s;
  for (const uid of ['c2', 'c3', 'c4', 'c5']) s = p2Play(s, uid);
  const fwOf = (id) => p2Eff(id, 'block').amount + protocol.PROTOCOL_DEFENSE_FW;
  const reverse = p2Eff('defense_reverse', 'kindPlayedBonus');
  const expectedFw = fwOf('log_tamper') + fwOf('multilayer_inspect') + fwOf('emergency_reserve');
  const expectedDamage = p2Eff('defense_reverse', 'damage').amount + Math.min(reverse.cap, 3 * reverse.per) + p2Eff('adaptive_security', 'nextAttackBonus').amount;
  assert.equal(s.player.block, expectedFw);
  assert.equal(expectedFw, 22, '企画の想定どおり');
  assert.equal(s.enemies[0].jammed, p2Eff('multilayer_inspect', 'targetJam').amount);
  assert.equal(lost(before, s), expectedDamage);
  assert.equal(expectedDamage, 21, '企画の想定どおり');
  assert.equal(s.injectedEnergyNextTurn, p2Eff('emergency_reserve', 'nextTurn').energy);
  assert.equal(s.player.energy, 0, '帯域3をちょうど使い切る');
  assert.equal(s.player.modeTriggers[0].fired, true);
  assert.equal(s.modifiers.nextAttackBonus, 0, '次の攻撃+6は防衛データ逆解析で使い切る');
});

test('Phase2:防御モードでないときは、多層パケット検査・緊急リソース確保・防衛データ逆解析・適応型の追加効果が出ない', () => {
  let s = p2Battle([{ defId: 'adaptive_security' }, { defId: 'firewall' }, { defId: 'multilayer_inspect' }, { defId: 'emergency_reserve' }, { defId: 'defense_reverse' }, ...p2Fillers(6)],
    { hand: ['c1', 'c2', 'c3', 'c4', 'c5'], mode: 'recon' });
  for (const uid of ['c1', 'c2', 'c3', 'c4']) s = p2Play(s, uid);
  assert.equal(s.enemies[0].jammed ?? 0, 0);
  assert.equal(s.injectedEnergyNextTurn ?? 0, 0);
  assert.equal(s.player.modeTriggers[0].count, 0, '解析モードの防御カードは数えない');
  const before = s;
  s = p2Play(s, 'c5');
  assert.equal(lost(before, s), p2Eff('defense_reverse', 'damage').amount);
  // 攻撃モードなら攻撃カードの上乗せだけ
  let a = p2Battle([{ defId: 'firewall' }, { defId: 'defense_reverse' }, ...p2Fillers(4)], { hand: ['c1', 'c2'], mode: 'attack' });
  a = p2Play(a, 'c1');
  const b = a; a = p2Play(a, 'c2');
  assert.equal(lost(b, a), p2Eff('defense_reverse', 'damage').amount + protocol.PROTOCOL_ATTACK_BONUS);
});

test('Phase2:適応型の常駐は1ターン1回で、ターンの始めに数え直す。進化先の必要枚数・効果も反映される', () => {
  let s = p2Battle([{ defId: 'adaptive_security', level: 3, branchId: 'adaptive_auto' }, ...p2Fillers(6, 'firewall'), ...p2Fillers(10)],
    { hand: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'], mode: 'defense' });
  const trig = p2Eff('adaptive_security', 'modeTrigger', 'adaptive_auto');
  s = p2Play(s, 'c1');
  const energyBefore = s.player.energy;
  for (let i = 0; i < trig.need; i++) s = p2Play(s, `c${i + 2}`);
  assert.equal(s.modifiers.nextAttackBonus, p2Eff('adaptive_security', 'nextAttackBonus', 'adaptive_auto').amount);
  assert.equal(s.player.energy, energyBefore - trig.need * p2Stats('firewall').cost + p2Eff('adaptive_security', 'energy', 'adaptive_auto').amount);
  s = p2Play(s, `c${trig.need + 2}`);
  assert.equal(s.modifiers.nextAttackBonus, p2Eff('adaptive_security', 'nextAttackBonus', 'adaptive_auto').amount, '2回目は発動しない');
  s = battle.endTurn(s);
  p2Same(s.player.modeTriggers.map((t) => [t.count, t.fired]), [[0, false]]);
});

test('Phase2:カーネル・オーバーロードは先に使った攻撃カードだけを数え(自身は数えない)、上限・攻撃モード・2回発動を守る', () => {
  const k = p2Eff('kernel_overload', 'kindPlayedBonus');
  const base = p2Eff('kernel_overload', 'damage').amount;
  let s = p2Battle([{ defId: 'ssh_brute' }, { defId: 'ssh_brute' }, { defId: 'kernel_overload' }, ...p2Fillers(4, 'firewall')], { hand: ['c1', 'c2', 'c3'] });
  s = p2Play(s, 'c1'); s = p2Play(s, 'c2');
  let before = s; s = p2Play(s, 'c3');
  assert.equal(lost(before, s), base + protocol.PROTOCOL_ATTACK_BONUS + 2 * k.per);
  // 上限
  const many = Math.ceil(k.cap / k.per) + 2;
  let m = p2Battle([...p2Fillers(many), { defId: 'kernel_overload' }, ...p2Fillers(3, 'firewall')], { hand: Array.from({ length: many + 1 }, (_, i) => `c${i + 1}`), energy: 99 });
  for (let i = 1; i <= many; i++) m = p2Play(m, `c${i}`);
  before = m; m = p2Play(m, `c${many + 1}`);
  assert.equal(lost(before, m), base + protocol.PROTOCOL_ATTACK_BONUS + k.cap);
  // 攻撃モードでなければ追加なし
  let r = p2Battle([{ defId: 'ssh_brute' }, { defId: 'kernel_overload' }, ...p2Fillers(3, 'firewall')], { hand: ['c1', 'c2'], mode: 'recon' });
  r = p2Play(r, 'c1'); before = r; r = p2Play(r, 'c2');
  assert.equal(lost(before, r), base);
  // 2回発動:同じ枚数で2回(自身は増えない)。モードの上乗せは既存どおり1回目だけ
  const single = p2Battle([{ defId: 'ssh_brute' }, { defId: 'kernel_overload' }, ...p2Fillers(3, 'firewall')], { hand: ['c1', 'c2'] });
  let one = p2Play(single, 'c1'); const oneBefore = one; one = p2Play(one, 'c2');
  let two = p2Play(JSON.parse(JSON.stringify(single)), 'c1'); two.modifiers.repeatNextAttack = true; const twoBefore = two; two = p2Play(two, 'c2');
  assert.equal(lost(oneBefore, one), base + protocol.PROTOCOL_ATTACK_BONUS + k.per);
  assert.equal(lost(twoBefore, two), 2 * (base + k.per) + protocol.PROTOCOL_ATTACK_BONUS);
  // 3EN・1ターン1回
  assert.equal(p2Stats('kernel_overload').cost, 3);
  assert.match(p2Stats('kernel_overload').text, /1ターン1回|1ターンに1回/);
});

test('Phase2:カーネル完全崩壊の追加ダメージも貫通し、広域崩壊は敵全体に乗る', () => {
  let s = p2Battle([{ defId: 'ssh_brute' }, { defId: 'kernel_overload', level: 3, branchId: 'overload_collapse' }, ...p2Fillers(3, 'firewall')], { hand: ['c1', 'c2'] });
  s = p2Play(s, 'c1'); s.enemies[0].block = 50;
  let before = s; s = p2Play(s, 'c2');
  const c = p2Eff('kernel_overload', 'kindPlayedBonus', 'overload_collapse');
  assert.equal(lost(before, s), p2Eff('kernel_overload', 'damage', 'overload_collapse').amount + protocol.PROTOCOL_ATTACK_BONUS + c.per);
  let w = p2Battle([{ defId: 'ssh_brute' }, { defId: 'kernel_overload', level: 3, branchId: 'overload_wide' }, ...p2Fillers(3, 'firewall')], { hand: ['c1', 'c2'], enemies: ['watcher', 'watcher'] });
  w = p2Play(w, 'c1'); before = w; w = p2Play(w, 'c2');
  const per = p2Eff('kernel_overload', 'kindPlayedBonus', 'overload_wide').per;
  assert.ok(lost(before, w, 1) >= p2Eff('kernel_overload', 'damage', 'overload_wide').amount + per, '2体目にも追加が乗る');
});

test('Phase2:ゼロデイ一斉侵攻は攻撃モードでダメージのあとに敵全体へ脆弱を付ける(このカード自身には乗らない)', () => {
  let s = p2Battle([{ defId: 'zeroday_offensive' }, ...p2Fillers(3, 'firewall')], { hand: ['c1'], enemies: ['watcher', 'watcher'] });
  const before = s; s = p2Play(s, 'c1');
  const dmgAmount = p2Eff('zeroday_offensive', 'damage').amount;
  assert.equal(lost(before, s, 0), dmgAmount + protocol.PROTOCOL_ATTACK_BONUS);
  assert.equal(lost(before, s, 1), dmgAmount, '全体攻撃のモード上乗せは既存どおり1体目だけ。脆弱は攻撃のあと');
  for (const e of s.enemies) assert.equal(e.vulnerable, p2Eff('zeroday_offensive', 'vulnerable').amount);
  let d = p2Battle([{ defId: 'zeroday_offensive' }, ...p2Fillers(3, 'firewall')], { hand: ['c1'], mode: 'defense' });
  d = p2Play(d, 'c1');
  assert.equal(d.enemies[0].vulnerable ?? 0, 0);
});

test('Phase2:常駐専用のコスト軽減は解析モードだけ。重ねず大きい方、常駐カードにだけ使われ、ターンの終わりに消える', () => {
  const cards = [{ defId: 'process_preanalysis' }, { defId: 'process_preanalysis', level: 3, branchId: 'preanalysis_parallel' }, { defId: 'ssh_brute' },
    { defId: 'adaptive_security' }, { defId: 'adaptive_security', level: 3, branchId: 'adaptive_tactical' }, ...p2Fillers(10, 'firewall')];
  let s = p2Battle(cards, { hand: ['c1', 'c2', 'c3', 'c4', 'c5'], mode: 'recon' });
  s = p2Play(s, 'c1');
  const small = p2Eff('process_preanalysis', 'nextInstallDiscount').amount;
  const big = p2Eff('process_preanalysis', 'nextInstallDiscount', 'preanalysis_parallel').amount;
  assert.equal(s.modifiers.nextInstallDiscount, small);
  s = p2Play(s, 'c2');
  assert.equal(s.modifiers.nextInstallDiscount, Math.max(small, big), '足さずに大きい方');
  assert.equal(battle.getPlayCost(s, 'c3'), p2Stats('ssh_brute').cost, '常駐でないカードは安くならない');
  s = p2Play(s, 'c3');
  assert.equal(s.modifiers.nextInstallDiscount, Math.max(small, big), '常駐でないカードでは消費しない');
  const cost = battle.getPlayCost(s, 'c4');
  assert.equal(cost, Math.max(0, p2Stats('adaptive_security').cost - Math.max(small, big)));
  const energyBefore = s.player.energy;
  s = p2Play(s, 'c4');
  assert.equal(s.player.energy, energyBefore - cost, '表示と同じだけ帯域を使う');
  assert.equal(s.modifiers.nextInstallDiscount ?? 0, 0, '常駐カード1枚で消費');
  assert.equal(battle.getPlayCost(s, 'c5'), p2Stats('adaptive_security', 'adaptive_tactical').cost, '2枚目には効かない');
  // 0未満にならない・ターンの終わりに消える・解析モード以外では付かない
  let z = p2Battle(cards, { hand: ['c2', 'c5'], mode: 'recon' });
  z = p2Play(z, 'c2');
  assert.equal(battle.getPlayCost(z, 'c5'), 0);
  z = battle.endTurn(z);
  assert.equal(z.modifiers.nextInstallDiscount ?? 0, 0);
  let a = p2Battle(cards, { hand: ['c1'], mode: 'attack' });
  a = p2Play(a, 'c1');
  assert.equal(a.modifiers.nextInstallDiscount ?? 0, 0);
});

test('Phase2:分散演算ネットワークは解析モードの補助カード枚数で1ターン1回発動し、2枚置けば両方動く。デーモン統括で2倍にならない', () => {
  const trig = p2Eff('distributed_compute', 'modeTrigger');
  const amount = p2Eff('distributed_compute', 'bonusDamage').amount;
  const utilities = Array.from({ length: trig.need + 1 }, () => ({ defId: 'overvolt' }));
  const cards = [{ defId: 'distributed_compute' }, { defId: 'distributed_compute' }, { defId: 'daemon_overseer' }, ...utilities, ...p2Fillers(12, 'firewall')];
  const utilUids = utilities.map((_, i) => `c${i + 4}`);
  let s = p2Battle(cards, { hand: ['c1', 'c3', ...utilUids], mode: 'recon', enemies: ['watcher', 'watcher'] });
  s = p2Play(s, 'c1'); s = p2Play(s, 'c3');
  assert.equal(s.player.modeTriggers[0].count, 1, '設置したあとに使った補助カード(デーモン統括)から数える');
  let before = s;
  for (const uid of utilUids.slice(0, trig.need - 1)) s = p2Play(s, uid);
  assert.equal(lost(before, s, 0), amount);
  assert.equal(lost(before, s, 1), amount, '敵全体');
  before = s; s = p2Play(s, utilUids[trig.need - 1]);
  assert.equal(lost(before, s, 0), 0, '1ターン1回');
  s = battle.endTurn(s);
  p2Same(s.player.modeTriggers.map((t) => [t.count, t.fired]), [[0, false]], '次のターンに数え直す');
  // 2枚置くと両方
  let two = p2Battle(cards, { hand: ['c1', 'c2', ...utilUids], mode: 'recon' });
  two = p2Play(two, 'c1'); two = p2Play(two, 'c2');
  assert.equal(two.player.modeTriggers[0].count, 1, '2枚目の設置は1枚目の補助カードとして数える');
  before = two;
  for (const uid of utilUids.slice(0, trig.need)) two = p2Play(two, uid);
  assert.equal(lost(before, two), 2 * amount);
  // とどめを刺したら戦闘が終わる
  let k = p2Battle(cards, { hand: ['c1', ...utilUids], mode: 'recon' });
  k = p2Play(k, 'c1');
  k.enemies[0].hp = amount;
  for (const uid of utilUids.slice(0, trig.need)) k = p2Play(k, uid);
  assert.equal(k.status, 'won');
});

test('Phase2:動的プロトコル最適化は使ったときのモードの効果を出してから選んだモードへ切り替える。選ばなければ使えない', () => {
  const cards = [{ defId: 'dynamic_protocol' }, ...p2Fillers(12, 'firewall')];
  const shift = p2Eff('dynamic_protocol', 'protocolShift');
  // 攻撃モード → 防御
  let s = p2Battle(cards, { hand: ['c1'], mode: 'attack' });
  assert.equal(battle.cardNeedsProtocolChoice(p2Stats('dynamic_protocol'), s), true);
  const rejected = battle.playCard(s, 'c1');
  assert.equal(rejected.accepted, false, '切り替え先が無いと使えない');
  assert.equal(battle.playCard(s, 'c1', undefined, { protocolTarget: 'attack' }).accepted, false, '今と同じモードは選べない');
  const energyBefore = s.player.energy;
  s = p2Play(s, 'c1', { protocolTarget: 'defense' });
  assert.equal(s.modifiers.nextAttackBonus, shift.attack[0].amount);
  assert.equal(s.player.protocol, 'defense');
  assert.equal(s.player.protocolSwitches, protocol.PROTOCOL_FREE_SWITCHES, '自由な切り替えは減らない');
  assert.equal(s.player.protocolSwitched, 1);
  assert.equal(s.player.energy, energyBefore - p2Stats('dynamic_protocol').cost);
  p2Same(s.modesUsedThisTurn, ['attack'], 'モード履歴は使い始めのモード');
  // 防御モード → 解析
  let d = p2Battle(cards, { hand: ['c1'], mode: 'defense' });
  d = p2Play(d, 'c1', { protocolTarget: 'recon' });
  assert.equal(d.player.block, shift.defense[0].amount);
  // 解析モード → 攻撃(解析モードの補助カードのドローは使い始めのモードで決まる)
  let r = p2Battle(cards, { hand: ['c1'], mode: 'recon' });
  const handBefore = r.hand.length;
  r = p2Play(r, 'c1', { protocolTarget: 'attack' });
  assert.equal(r.hand.length - handBefore, shift.recon[0].amount + 1 - 1);
  assert.equal(r.player.protocol, 'attack');
});

test('Phase2:動的プロトコル最適化の切り替えでもホットスワップの1ターン上限を守る', () => {
  const cap = protocol.HOT_SWAP_DRAW_CAP;
  let s = p2Battle([{ defId: 'dynamic_protocol' }, ...p2Fillers(20, 'firewall')], { hand: ['c1'], mode: 'defense' });
  s.player.hotSwap = 1; s.player.hotSwapDraws = cap;
  const handBefore = s.hand.length;
  s = p2Play(s, 'c1', { protocolTarget: 'attack' });
  assert.equal(s.hand.length - handBefore, -1, '上限に達していれば引かない');
  assert.equal(s.player.hotSwapDraws, cap);
});

test('Phase2:3モード達成は各モードでカードを使ったときだけ。切り替えだけ・自身の使用では満たさず、次のターンに戻る', () => {
  const cards = [{ defId: 'ssh_brute' }, { defId: 'firewall' }, { defId: 'overvolt' }, { defId: 'trinity_protocol' }, { defId: 'trinity_protocol' }, ...p2Fillers(12, 'firewall')];
  const base = p2Eff('trinity_protocol', 'damage').amount;
  const bonus = p2Eff('trinity_protocol', 'bonusDamage').amount;
  // 切り替えだけでは達成しない
  let sw = p2Battle(cards, { hand: ['c4'], mode: 'attack' });
  sw.player.protocolSwitches = 5;
  sw = p2Switch(sw, 'defense'); sw = p2Switch(sw, 'recon'); sw = p2Switch(sw, 'attack');
  let before = sw; sw = p2Play(sw, 'c4');
  assert.equal(lost(before, sw), base + protocol.PROTOCOL_ATTACK_BONUS);
  // 攻撃・防御で使い、解析モードでトリニティ自身を使っても未達成(自身は数えない)
  let s = p2Battle(cards, { hand: ['c1', 'c2', 'c3', 'c4', 'c5'], mode: 'attack' });
  s.player.protocolSwitches = 5;
  s = p2Play(s, 'c1'); s = p2Switch(s, 'defense'); s = p2Play(s, 'c2'); s = p2Switch(s, 'recon');
  before = s; s = p2Play(s, 'c4');
  assert.equal(lost(before, s), base, '2モードだけでは追加なし');
  assert.equal(p2Progress.getProtocolProgress(s).trinity.achieved, true, 'トリニティを使ったことで解析モードも記録される');
  // 3モード達成後の2枚目は追加効果が出る
  const blockBefore = s.player.block; before = s; s = p2Play(s, 'c5');
  assert.equal(lost(before, s), base + bonus);
  assert.equal(s.player.block - blockBefore, p2Eff('trinity_protocol', 'block').amount);
  s = battle.endTurn(s);
  p2Same(s.modesUsedThisTurn ?? [], [], 'ターンの始めに戻る');
  assert.equal(p2Progress.getProtocolProgress(s).trinity.used.length, 0);
});

test('Phase2:3モードそろえてからトリニティを使うと追加ダメージ・FW・ドロー。追加ダメージに「次の攻撃+N」は乗らない', () => {
  const cards = [{ defId: 'ssh_brute' }, { defId: 'firewall' }, { defId: 'overvolt' }, { defId: 'trinity_protocol' }, ...p2Fillers(12, 'firewall')];
  let s = p2Battle(cards, { hand: ['c1', 'c2', 'c3', 'c4'], mode: 'attack' });
  s.player.protocolSwitches = 5;
  s = p2Play(s, 'c1'); s = p2Switch(s, 'defense'); s = p2Play(s, 'c2'); s = p2Switch(s, 'recon'); s = p2Play(s, 'c3'); s = p2Switch(s, 'attack');
  s.modifiers.nextAttackBonus = 4;
  const before = s; s = p2Play(s, 'c4');
  assert.equal(lost(before, s), p2Eff('trinity_protocol', 'damage').amount + protocol.PROTOCOL_ATTACK_BONUS + 4 + p2Eff('trinity_protocol', 'bonusDamage').amount);
  assert.equal(s.hand.length - before.hand.length, p2Eff('trinity_protocol', 'draw').amount - 1);
});

test('Phase2:暗号鍵反転砲は奪ったFWの合計を全体ダメージに足す(1体ぶんの上限あり)。次の攻撃+Nは使わない', () => {
  const strike = p2Eff('quantum_decrypt', 'stolenFwStrike', 'qd_crush');
  const card = [{ defId: 'quantum_decrypt', level: 3, branchId: 'qd_crush' }, ...p2Fillers(3, 'firewall')];
  // 攻撃モードだと量子ショアのモード効果(次の攻撃+N)が付くので、防御モードで確かめる
  let s = p2Battle(card, { hand: ['c1'], enemies: ['watcher', 'watcher'], mode: 'defense' });
  s.modifiers.nextAttackBonus = 5;
  let before = s; s = p2Play(s, 'c1');
  assert.equal(lost(before, s, 0), strike.amount, '奪うFWが無ければ基本ダメージだけ');
  assert.equal(s.modifiers.nextAttackBonus, 5);
  let t = p2Battle(card, { hand: ['c1'], enemies: ['watcher', 'watcher'] });
  t.enemies[0].block = 4; t.enemies[1].block = 3;
  before = t; t = p2Play(t, 'c1');
  assert.equal(lost(before, t, 1), strike.amount + 7);
  assert.equal(t.player.block, p2Eff('quantum_decrypt', 'block', 'qd_crush').amount + 7);
  let c = p2Battle(card, { hand: ['c1'] });
  c.enemies[0].block = strike.cap + 20;
  before = c; c = p2Play(c, 'c1');
  assert.equal(lost(before, c), strike.amount + strike.cap);
});

test('Phase2:フルスタック展開→バック特化は防御カードとして扱う(種別・防御モードのFW・次の攻撃を使わない)', () => {
  const back = p2Inst('full_stack', 'fullstack_back');
  assert.equal(battle.getCardKind(back), 'defense');
  assert.equal(battle.getCardKind(p2Inst('full_stack', 'fullstack_front')), p2Defs.full_stack.kind);
  let s = p2Battle([{ defId: 'full_stack', level: 3, branchId: 'fullstack_back' }, ...p2Fillers(4, 'firewall')], { hand: ['c1'], mode: 'defense' });
  s.modifiers.nextAttackBonus = 6; s.modifiers.repeatNextAttack = true;
  s = p2Play(s, 'c1');
  assert.equal(s.player.block, p2Eff('full_stack', 'block', 'fullstack_back').amount + protocol.PROTOCOL_DEFENSE_FW);
  assert.equal(s.modifiers.nextAttackBonus, 6);
  assert.equal(s.modifiers.repeatNextAttack, true);
  assert.equal(s.injectedEnergyNextTurn, 1);
  assert.doesNotMatch(p2Stats('full_stack', 'fullstack_back').text, /攻撃モードなら/);
});

test('Phase2:既存8枚の調整が定義に入っている(バッファ復元・退避・デーモン統括・オーバーボルテージ・マイクロサービス・量子ショア)', () => {
  assert.ok(p2Eff('buffer_restore', 'block', 1), 'バッファ復元Lv1にFW');
  for (const stage of p2Stages('fallback_protocol')) {
    const guard = p2Stats('fallback_protocol', stage).effects.find((e) => e.type === 'ifProtocol' && e.mode === 'defense');
    assert.ok(guard?.effects.some((e) => e.type === 'nextTurn' && e.block > 0), `退避プロトコル ${stage}`);
  }
  for (const stage of p2Stages('daemon_overseer')) {
    const fwAmount = p2Eff('daemon_overseer', 'block', stage)?.amount;
    assert.ok(fwAmount > 0, `デーモン統括 ${stage} に即時FW`);
    let s = p2Battle([(({ uid: _uid, ...rest }) => rest)(p2Inst('daemon_overseer', stage)), ...p2Fillers(3, 'firewall')], { hand: ['c1'], mode: 'attack' });
    s = p2Play(s, 'c1');
    assert.equal(s.player.block, fwAmount);
  }
  assert.ok(p2Eff('microservice', 'block', 'ms_scale'));
  assert.match(p2Stats('overvolt', 'ov_surge').text, /攻撃モードなら:次の攻撃\+/);
  assert.match(p2Stats('overvolt', 'ov_safe').text, /防御モードなら:FW/);
  assert.ok(p2Eff('quantum_decrypt', 'stolenFwStrike', 'qd_crush'));
});

test('Phase2:新カードを加えても無限循環しない(深層復元・パッチ緊急・ホットスワップ・解析と再接続・0EN・コスト軽減・常駐の複数設置)', () => {
  const cards = [
    { defId: 'buffer_restore', level: 3, branchId: 'buffer_restore_deep' }, { defId: 'buffer_restore', level: 3, branchId: 'buffer_restore_deep' },
    { defId: 'security_patch', level: 3, branchId: 'security_patch_fast' }, { defId: 'dynamic_protocol', level: 3, branchId: 'dynamic_instant' },
    { defId: 'process_preanalysis', level: 3, branchId: 'preanalysis_fast' }, { defId: 'scan_protocol', level: 3, branchId: 'scan_protocol_relink' },
    { defId: 'log_tamper' }, { defId: 'microservice', level: 3, branchId: 'ms_scale' },
    { defId: 'distributed_compute', level: 3, branchId: 'distributed_hyper' }, { defId: 'adaptive_security', level: 3, branchId: 'adaptive_tactical' },
    { defId: 'trinity_protocol', level: 3, branchId: 'trinity_omega' },
  ];
  let s = p2Battle(cards, { hand: cards.map((_, i) => `c${i + 1}`), energy: 3, mode: 'recon' });
  s.player.hotSwap = 2; s.player.protocolSwitches = 1;
  for (const e of s.enemies) { e.hp = e.maxHp = 9999; }
  let plays = 0;
  while (plays < 300 && s.status === 'playing') {
    const uid = s.hand.find((u) => !battle.hasReachedCardTurnLimit(s, s.cards[u]) && battle.getPlayCost(s, u) <= s.player.energy && !p2Defs[s.cards[u].defId].unplayable);
    if (!uid) break;
    const options = battle.cardNeedsProtocolChoice(battle.getCardStats(s.cards[uid]), s)
      ? { protocolTarget: protocol.PROTOCOL_MODES.find((m) => m !== s.player.protocol) } : undefined;
    const r = battle.playCard(s, uid, s.enemies[0].uid, options);
    if (!r.accepted) break;
    s = r.state; plays++;
  }
  assert.ok(plays < 60, `${plays}枚で止まるはず`);
  assert.ok((s.player.hotSwapDraws ?? 0) <= protocol.HOT_SWAP_DRAW_CAP);
});

test('Phase2:古いセーブの戦闘(新しい項目なし)でも新カードが使え、ターンの始めに初期化される', () => {
  let s = p2Battle([{ defId: 'trinity_protocol' }, { defId: 'kernel_overload' }, { defId: 'adaptive_security' }, ...p2Fillers(8, 'firewall')], { hand: ['c1', 'c2', 'c3'] });
  delete s.modesUsedThisTurn; delete s.player.modeTriggers; delete s.modifiers.nextInstallDiscount;
  s = p2Play(s, 'c1'); s = p2Play(s, 'c2'); s.player.energy = 9; s = p2Play(s, 'c3');
  s = battle.endTurn(s);
  p2Same(s.modesUsedThisTurn, []);
  assert.equal(s.modifiers.nextInstallDiscount ?? 0, 0);
  assert.equal(s.player.modeTriggers.length, 1);
});

test('Phase2:進み具合の表示(3モード)はトリニティのカードがあり、プロトコルを使うキャラのときだけ出る', () => {
  const plain = p2Battle(p2Fillers(4, 'firewall'), { hand: ['c1'] });
  assert.equal(p2Progress.getProtocolProgress(plain).trinity, undefined);
  const withTrinity = p2Battle([{ defId: 'trinity_protocol' }, ...p2Fillers(4, 'firewall')], { hand: ['c1'] });
  p2Same(p2Progress.getProtocolProgress(withTrinity).trinity, { used: [], achieved: false });
  const noProtocol = JSON.parse(JSON.stringify(withTrinity)); delete noProtocol.player.protocol;
  assert.equal(p2Progress.getProtocolProgress(noProtocol).trinity, undefined, 'プロトコルの無いキャラには出さない');
});

test('Phase2:テスト用デッキ4構築×3段階は、標準侵入者が持てるカードと実在する進化先だけで組まれ、枚数が段階に合う', () => {
  const size = { early: [10, 12], mid: [15, 15], complete: [20, 20] };
  for (const id of p2Builds.STANDARD_BUILD_IDS) {
    const build = p2Builds.STANDARD_BUILDS[id];
    for (const stage of p2Builds.STANDARD_BUILD_STAGES) {
      const deck = p2Builds.createStandardBuildDeck(id, stage);
      assert.ok(deck.length >= size[stage][0] && deck.length <= size[stage][1], `${id}/${stage}:${deck.length}枚`);
      assert.equal(new Set(deck.map((c) => c.uid)).size, deck.length);
      for (const card of deck) {
        assert.ok(p2Cards.canAcquireCard(card.defId, 'balanced'), `${id}/${stage}:${card.defId}`);
        battle.getCardStats(card);
      }
      if (stage === 'early') assert.ok(deck.every((c) => c.level === 1));
      if (stage === 'complete') assert.ok(deck.some((c) => c.level === 3));
      const state = battle.createBattle({ deck, playerHp: 65, playerMaxHp: 65, enemyIds: ['watcher'], seed: 1, relics: [...build.stages[stage].relics] });
      assert.equal(state.status, 'playing');
    }
    const complete = p2Builds.createStandardBuildDeck(id, 'complete').map((c) => c.defId);
    for (const core of build.core) assert.ok(complete.includes(core), `${id} の完成形に ${core}`);
  }
  p2Same(p2Builds.parseStandardBuildPreset('build:trinity:mid'), { buildId: 'trinity', stage: 'mid' });
  assert.equal(p2Builds.parseStandardBuildPreset('late'), undefined);
});

// ---------- カード調整 Phase 3:レッドの新カード10枚・既存10枚の調整 ----------
const p3Red = load(new URL('../src/game/deckbattle/redExpansion.ts', import.meta.url));
const P3_IDS = p3Red.RED_EXPANSION_LIST.map((def) => def.id);
/** レッドの戦闘(プロトコルなし・権限なし・敵は倒れない・弱点なし) */
const p3Battle = (cards, opt = {}) => {
  const s = phase1Battle(cards, { energy: 3, ...opt });
  s.modifiers.reconCombo = 'done'; // 解析コンボの帯域+1 が数値の確認に混ざらないように
  return s;
};
const p3Play = (s, uid, target) => {
  const r = battle.playCard(s, uid, target ?? s.enemies.find((e) => e.hp > 0)?.uid);
  assert.equal(r.accepted, true, r.reason);
  return r.state;
};
const p3Amount = (defId, type, stage = 1) => p2Eff(defId, type, stage).amount;
/** 常駐を設置した状態にする(設置したターンの帯域・解析コンボは戻す) */
function p3Install(s, uid, energy) {
  const next = p3Play(s, uid);
  next.player.energy = energy;
  next.modifiers.reconCombo = 'done';
  return next;
}

test('Phase3:新カード10枚(コモン3・アンコモン4・レア3)がレッドだけに追加され、IDと進化先IDが重複しない', () => {
  assert.equal(P3_IDS.length, 10);
  const byRarity = (r) => p3Red.RED_EXPANSION_LIST.filter((def) => def.rarity === r).length;
  p2Same([byRarity('common'), byRarity('uncommon'), byRarity('rare')], [3, 4, 3]);
  const byKind = (k) => p3Red.RED_EXPANSION_LIST.filter((def) => def.kind === k).length;
  p2Same([byKind('attack'), byKind('defense'), byKind('utility')], [4, 2, 4]);
  for (const def of p3Red.RED_EXPANSION_LIST) {
    assert.equal(p2Defs[def.id].name, def.name);
    assert.equal(def.affiliation, 'red');
    assert.equal(def.branches.length, def.rarity === 'rare' ? 3 : 2, `${def.id} の進化先の数`);
    assert.ok(p2Cards.REWARD_CARD_IDS.includes(def.id), `${def.id} は報酬に出る`);
    assert.equal(p2Cards.canAcquireCard(def.id, 'red_team'), true);
    for (const other of ['balanced', 'blue_team', 'thermal_ops']) assert.equal(p2Cards.canAcquireCard(def.id, other), false, `${def.id} は ${other} に出ない`);
    assert.equal(def.levels[1].keywords, undefined, `${def.id} に指定していないキーワードは付かない`);
  }
  const ids = [...Object.keys(p2Defs), ...Object.values(p2Defs).flatMap((def) => def.branches.map((b) => b.id))];
  assert.equal(new Set(ids).size, ids.length, 'カードIDと進化先IDは全体で重複しない');
});

test('Phase3:新カード全43段階の説明文に数値が出て、段階ごとに性能が違い、使用回数制限と常駐の設定が正しい', () => {
  const NUMBER_TYPES = { damage: (e) => `${e.amount}`, block: (e) => `FW${e.amount}`, draw: (e) => `${e.amount}枚引く`, nextAttackBonus: (e) => `次の攻撃+${e.amount}`, selfDamage: (e) => `HP−${e.amount}` };
  let stages = 0;
  for (const id of P3_IDS) {
    const seen = new Set();
    for (const stage of p2Stages(id)) {
      stages++;
      const st = p2Stats(id, stage);
      for (const e of st.effects) if (NUMBER_TYPES[e.type]) assert.ok(st.text.includes(NUMBER_TYPES[e.type](e)), `${id}/${stage}:${st.text}`);
      seen.add(JSON.stringify([st.cost, st.effects]));
    }
    assert.equal(seen.size, p2Stages(id).length, `${id} は段階ごとに性能が違う`);
  }
  assert.equal(stages, 43);
  const once = (id, stage) => Boolean(p2Defs[id].oncePerTurn || p2Stats(id, stage).oncePerTurn);
  for (const id of ['chain_buffer', 'blood_barrier', 'process_kill']) for (const stage of p2Stages(id)) assert.ok(once(id, stage), `${id}/${stage} は1ターン1回`);
  for (const [id, onlyBranch] of [['offensive_wall', 'wall_reverse'], ['terminal_mark', 'mark_instant']]) {
    for (const stage of p2Stages(id)) assert.equal(once(id, stage), stage === onlyBranch, `${id}/${stage}`);
  }
  for (const id of ['hyper_combo', 'crimson_reactor', 'death_chain']) {
    for (const stage of p2Stages(id)) assert.ok(battle.isInstallCard(p2Stats(id, stage)), `${id}/${stage} は常駐(戦闘中1回)`);
  }
});

test('Phase3:連撃型の固定テスト(11-2):7ヒットで常駐が1回発動し、攻勢防壁はFW18、帯域0、進み具合は1/6', () => {
  const cards = [{ defId: 'hyper_combo' }, { defId: 'rapid_entry' }, { defId: 'fuzz_probe' }, { defId: 'overclock_strike' }, { defId: 'offensive_wall' }, ...p2Fillers(6)];
  let s = p3Battle(cards, { hand: ['c1', 'c2', 'c3', 'c4', 'c5'], energy: 9 });
  s = p3Install(s, 'c1', 3);
  const before = s;
  s = p3Play(s, 'c2'); s = p3Play(s, 'c3'); s = p3Play(s, 'c4');
  const hits = ['rapid_entry', 'fuzz_probe', 'overclock_strike'].reduce((t, id) => t + p2Eff(id, 'damage').hits, 0);
  assert.equal(hits, 7);
  assert.equal(s.hitsThisTurn, hits);
  const trigger = s.player.counterTriggers[0];
  const per = p2Eff('hyper_combo', 'counterTrigger').per;
  assert.equal(trigger.fired, 1);
  assert.equal(trigger.progress, hits - per);
  const cardDamage = ['rapid_entry', 'fuzz_probe', 'overclock_strike'].reduce((t, id) => t + p2Eff(id, 'damage').amount * p2Eff(id, 'damage').hits, 0);
  const auto = p2Eff('hyper_combo', 'bonusDamage').amount;
  assert.equal(auto, 8);
  assert.equal(lost(before, s), cardDamage + auto, '常駐の追加全体ダメージ');
  assert.equal(s.hitsThisTurn, hits, '常駐のダメージはヒット数に入らない');
  const fwBefore = s.player.block;
  s = p3Play(s, 'c5');
  const wall = p3Amount('offensive_wall', 'block') + Math.min(p2Eff('offensive_wall', 'hitsBlock').cap, hits * p2Eff('offensive_wall', 'hitsBlock').per);
  assert.equal(wall, 18);
  assert.equal(s.player.block - fwBefore, wall);
  assert.equal(s.player.energy, 0);
  assert.equal(s.player.counterTriggers[0].progress, 1);
  assert.equal(s.hitsThisTurn, hits, 'FW を得てもヒット数は増えない');
});

test('Phase3:全体連撃(11-3):敵3体への自律ボットネット斉射は9ヒット、ハイパーコンボの各進化先の発動回数、倒れた敵は数えない', () => {
  const expected = { 1: 1, combo_rapid: 2, combo_saturate: 1, combo_adaptive: 1 };
  for (const [stage, fires] of Object.entries(expected)) {
    let s = p3Battle([{ defId: 'hyper_combo', ...(stage === '1' ? {} : { level: 3, branchId: stage }) }, { defId: 'botnet_swarm' }, ...p2Fillers(6)],
      { hand: ['c1', 'c2'], energy: 9, enemies: ['watcher', 'watcher', 'watcher'] });
    s = p3Install(s, 'c1', 3);
    s = p3Play(s, 'c2');
    assert.equal(s.hitsThisTurn, 9, stage);
    assert.equal(s.player.counterTriggers[0].fired, fires, `${stage} の発動回数`);
  }
  let s = p3Battle([{ defId: 'botnet_swarm' }, ...p2Fillers(4)], { hand: ['c1'], enemies: ['watcher', 'watcher', 'watcher'] });
  s.enemies[0].hp = 3; // 1ヒット目で倒れる
  s = p3Play(s, 'c1');
  assert.equal(s.enemies[0].hp, 0);
  assert.equal(s.hitsThisTurn, 1 + 3 + 3, '倒れたあとの攻撃は数えない');
});

test('Phase3:自傷型(11-4):紅蓮永久機関はHP8でFW16・帯域+2・2ドロー、限界損傷解放は44、臨界焼却があれば68', () => {
  const cards = [{ defId: 'crimson_reactor', level: 3, branchId: 'reactor_eternal' }, { defId: 'blood_barrier', level: 3, branchId: 'blood_armor' },
    { defId: 'blood_barrier', level: 3, branchId: 'blood_armor' }, { defId: 'blood_barrier' }, { defId: 'damage_limiter', level: 3, branchId: 'limiter_release' }, ...p2Fillers(8)];
  let s = p3Battle(cards, { hand: ['c1', 'c2', 'c3', 'c4', 'c5'], energy: 9 });
  s = p3Install(s, 'c1', 1);
  const before = s;
  s = p3Play(s, 'c2'); s = p3Play(s, 'c3'); s = p3Play(s, 'c4');
  assert.equal(s.hpPaidThisTurn, 8);
  assert.equal(before.player.hp - s.player.hp, 8);
  assert.equal(s.player.counterTriggers[0].fired, 2);
  const barrierFw = 2 * p3Amount('blood_barrier', 'block', 'blood_armor') + p3Amount('blood_barrier', 'block');
  assert.equal(s.player.block - before.player.block - barrierFw, 2 * p3Amount('crimson_reactor', 'block', 'reactor_eternal'));
  assert.equal(s.player.block - before.player.block - barrierFw, 16);
  assert.equal(s.player.energy - before.player.energy, 2);
  assert.equal(s.hand.length - before.hand.length, 2 - 3, '3枚使って2枚引いた');
  const beforeHit = s;
  s = p3Play(s, 'c5');
  const limiter = p3Amount('damage_limiter', 'damage', 'limiter_release') + Math.min(p2Eff('damage_limiter', 'hpPaidBonus', 'limiter_release').cap, 8 * p2Eff('damage_limiter', 'hpPaidBonus', 'limiter_release').per);
  assert.equal(limiter, 44);
  assert.equal(lost(beforeHit, s), limiter);
  assert.equal(s.hpPaidThisTurn, 8, '使っても払った HP は減らない');

  // 臨界焼却(払った HP×3 を次の攻撃に)。攻撃カードで消費していなければ 44+24=68
  let t = p3Battle([{ defId: 'line_burnout', level: 3, branchId: 'burnout_max' }, ...cards.slice(1), ...p2Fillers(2)], { hand: ['c1', 'c2', 'c3', 'c4', 'c5'], energy: 9 });
  t = p3Install(t, 'c1', 1);
  t = p3Play(t, 'c2'); t = p3Play(t, 'c3'); t = p3Play(t, 'c4');
  assert.equal(t.modifiers.nextAttackBonus, 8 * p2Eff('line_burnout', 'burnout', 'burnout_max').ratio);
  const tb = t;
  t = p3Play(t, 'c5');
  assert.equal(lost(tb, t), 68);
});

test('Phase3:払ったHPの数え方:上限・回復・敵の攻撃・HP1・設置前・ターンをまたぐと数え直し', () => {
  let s = p3Battle([{ defId: 'blood_barrier', level: 3, branchId: 'blood_armor' }, { defId: 'blood_barrier', level: 3, branchId: 'blood_armor' },
    { defId: 'stim_script' }, { defId: 'damage_limiter' }, { defId: 'crimson_reactor' }, ...p2Fillers(8)], { hand: ['c1', 'c2', 'c3', 'c4', 'c5'], energy: 9 });
  s = p3Play(s, 'c1');
  s = p3Install(s, 'c5', 9); // 設置する前に払った HP3 はさかのぼって数えない
  assert.equal(s.player.counterTriggers[0].progress, 0);
  s = p3Play(s, 'c2');
  assert.equal(s.player.counterTriggers[0].progress, 3);
  s = p3Play(s, 'c3'); // 回復しても払った HP は減らない
  assert.equal(s.hpPaidThisTurn, 6);
  const b = s;
  s = p3Play(s, 'c4');
  const lim = p2Eff('damage_limiter', 'hpPaidBonus');
  // 緊急修復スクリプトの「次の攻撃+N」も乗る(追加分には乗らない)
  assert.equal(lost(b, s), p3Amount('damage_limiter', 'damage') + p3Amount('stim_script', 'nextAttackBonus') + Math.min(lim.cap, 6 * lim.per), '上限で止まる');
  s = battle.endTurn(s); // 敵の攻撃で減った HP は数えず、ターンの始めに0
  assert.equal(s.status, 'playing');
  assert.equal(s.hpPaidThisTurn ?? 0, 0);
  assert.equal(s.player.counterTriggers[0].progress, 0);
  assert.equal(s.player.counterTriggers[0].fired, 0);
  // HP1 では払えない(自傷では倒れない既存の仕様)ので数えない
  let low = p3Battle([{ defId: 'blood_barrier' }, ...p2Fillers(4)], { hand: ['c1'] });
  low.player.hp = 1;
  low = p3Play(low, 'c1');
  assert.equal(low.player.hp, 1);
  assert.equal(low.hpPaidThisTurn ?? 0, 0);
  assert.equal(low.status, 'playing');
});

test('Phase3:処刑型(11-5):プロセス強制終了は倒したときだけ報酬、2回発動でも1回', () => {
  const reward = p2Eff('process_kill', 'onKill').effects;
  const energyGain = reward.find((e) => e.type === 'energy').amount;
  const drawGain = reward.find((e) => e.type === 'draw').amount;
  let s = p3Battle([{ defId: 'process_kill' }, ...p2Fillers(6)], { hand: ['c1'], enemies: ['watcher', 'watcher'] });
  s.enemies[0].hp = 5;
  s = p3Play(s, 'c1');
  assert.equal(s.enemies[0].hp, 0);
  assert.equal(s.player.energy, 3 - p2Stats('process_kill').cost + energyGain);
  assert.equal(s.hand.length, drawGain);
  let miss = p3Battle([{ defId: 'process_kill' }, ...p2Fillers(6)], { hand: ['c1'], enemies: ['watcher', 'watcher'] });
  miss = p3Play(miss, 'c1');
  assert.equal(miss.player.energy, 3 - p2Stats('process_kill').cost);
  assert.equal(miss.hand.length, 0);
  let twice = p3Battle([{ defId: 'process_kill' }, ...p2Fillers(6)], { hand: ['c1'], enemies: ['watcher', 'watcher'] });
  twice.enemies[0].hp = 5;
  twice.modifiers.repeatNextAttack = true;
  twice = p3Play(twice, 'c1');
  assert.equal(twice.player.energy, 3 - p2Stats('process_kill').cost + energyGain, '2回発動でも撃破報酬は1回');
  assert.equal(twice.hand.length, drawGain);
  // 致命プロセス破壊:攻撃前に HP が半分以下なら追加貫通と1ドロー
  let fatal = p3Battle([{ defId: 'process_kill', level: 3, branchId: 'kill_fatal' }, ...p2Fillers(6)], { hand: ['c1'] });
  fatal.enemies[0].hp = 400;
  const fb = fatal;
  fatal = p3Play(fatal, 'c1');
  assert.equal(lost(fb, fatal), p3Amount('process_kill', 'damage', 'kill_fatal') + p3Amount('process_kill', 'bonusDamage', 'kill_fatal'));
  assert.equal(fatal.hand.length, 1);
});

test('Phase3:デス・チェインプロトコル:HP半分は各敵に1回、回復・復活・BEASTの形態移行で戻らない、撃破と同時なら両方', () => {
  const cards = [{ defId: 'death_chain' }, ...Array.from({ length: 6 }, () => ({ defId: 'port_knock' })), ...p2Fillers(8)];
  let s = p3Battle(cards, { hand: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7'], energy: 9, enemies: ['watcher', 'watcher'] });
  for (const e of s.enemies) { e.maxHp = 100; e.hp = 100; }
  s.enemies[0].hp = 51;
  s = p3Install(s, 'c1', 9);
  const halfDraw = p2Eff('death_chain', 'deathChain').half.find((e) => e.type === 'draw').amount;
  let hand = s.hand.length;
  s = p3Play(s, 'c2', s.enemies[0].uid); // 51% → 49%
  assert.equal(s.hand.length, hand - 1 + halfDraw, 'HP51%→50%以下で1回');
  hand = s.hand.length;
  s = p3Play(s, 'c3', s.enemies[0].uid); // 49% → 46%
  assert.equal(s.hand.length, hand - 1, '半分以下のままなら出ない');
  s.enemies[0].hp = 70; // 回復・同じ個体の復活
  hand = s.hand.length;
  s = p3Play(s, 'c4', s.enemies[0].uid);
  s.enemies[0].hp = 40;
  s = p3Play(s, 'c5', s.enemies[0].uid);
  assert.equal(s.hand.length, hand - 2, '回復してまた半分以下にしても出ない');
  // 同じ種類の別の個体は別に数える。HP60%→0%なら HP半分と撃破の両方
  s.enemies[1].hp = 60;
  s.modifiers.nextAttackBonus = 100;
  hand = s.hand.length;
  const fw = s.player.block;
  s = p3Play(s, 'c6', s.enemies[1].uid);
  assert.equal(s.enemies[1].hp, 0);
  const kill = p2Eff('death_chain', 'deathChain').kill;
  assert.equal(s.hand.length, hand - 1 + halfDraw);
  assert.equal(s.player.block - fw, kill.find((e) => e.type === 'block').amount);
  assert.equal(s.modifiers.nextAttackBonus, p3Amount('port_knock', 'nextAttackBonus') + kill.find((e) => e.type === 'nextAttackBonus').amount,
    '撃破の「次の攻撃+N」は、撃破した攻撃自身には乗らない');
  // 設置する前に半分以下だった敵からはさかのぼらない
  let pre = p3Battle(cards, { hand: ['c1', 'c2'], energy: 9 });
  pre.enemies[0].maxHp = 100; pre.enemies[0].hp = 30;
  pre = p3Install(pre, 'c1', 9);
  assert.ok(pre.player.deathChains[0].reached.includes(pre.enemies[0].uid));
  // BEAST:形態が変わっても同じ個体なので、到達済みは戻らない
  let beast = p3Battle(cards, { hand: ['c1', 'c2', 'c3'], energy: 9 });
  beast.enemies[0].maxHp = 100; beast.enemies[0].hp = 52;
  beast = p3Install(beast, 'c1', 9);
  beast = p3Play(beast, 'c2');
  beast.enemies[0].phase = 2; beast.enemies[0].hp = 80;
  const bh = beast.hand.length;
  beast.enemies[0].hp = 51;
  beast = p3Play(beast, 'c3');
  assert.equal(beast.hand.length, bh - 1);
  assert.equal(beast.player.deathChains[0].reached.filter((uid) => uid === beast.enemies[0].uid).length, 1);
});

test('Phase3:デス・チェインの進化先:連鎖殲滅命令は自動攻撃で連鎖しない、終末処刑は1ターン4回、リソース捕食は1ターン2回、最後の敵でも解決', () => {
  // 連鎖殲滅命令
  let s = p3Battle([{ defId: 'death_chain', level: 3, branchId: 'chain_annihilate' }, ...p2Fillers(8)], { hand: ['c1', 'c2'], energy: 9, enemies: ['watcher', 'watcher', 'watcher'] });
  s = p3Install(s, 'c1', 9);
  s.enemies[0].hp = 5; s.enemies[1].hp = 10;
  const before = s;
  s = p3Play(s, 'c2', s.enemies[0].uid);
  const rest = p2Eff('death_chain', 'deathChain', 'chain_annihilate').kill.find((e) => e.type === 'bonusDamage').amount;
  assert.equal(s.enemies[1].hp, 0, '残りの敵全体へのダメージで倒れる');
  assert.equal(lost(before, s, 2), rest);
  assert.equal(s.player.deathChains[0].killFired, 1, '自動攻撃での撃破は数えない(再帰しない)');
  // 終末処刑プロトコル:攻撃前に HP 半分以下の敵へ、カード1枚につき1回・1ターン4回まで
  const low = p2Eff('death_chain', 'deathChain', 'chain_doom').lowStrike;
  let d = p3Battle([{ defId: 'death_chain', level: 3, branchId: 'chain_doom' }, ...p2Fillers(8)], { hand: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7'], energy: 9 });
  d.enemies[0].maxHp = 1000; d.enemies[0].hp = 400;
  d = p3Install(d, 'c1', 9);
  const db = d;
  for (const uid of ['c2', 'c3', 'c4', 'c5', 'c6']) d = p3Play(d, uid);
  assert.equal(d.player.deathChains[0].lowFired, low.max);
  assert.equal(lost(db, d), 5 * p3Amount('ssh_brute', 'damage') + low.max * low.amount);
  // 全体攻撃では、攻撃前に半分以下だった敵だけに追加。回数はカード1枚で1回
  let all = p3Battle([{ defId: 'death_chain', level: 3, branchId: 'chain_doom' }, { defId: 'botnet_swarm' }, ...p2Fillers(4)], { hand: ['c1', 'c2'], energy: 9, enemies: ['watcher', 'watcher'] });
  for (const e of all.enemies) e.maxHp = 1000;
  all.enemies[0].hp = 400; all.enemies[1].hp = 900;
  all = p3Install(all, 'c1', 9);
  const ab = all;
  all = p3Play(all, 'c2');
  const swarm = p2Eff('botnet_swarm', 'damage');
  assert.equal(lost(ab, all, 0), swarm.amount * swarm.hits + low.amount);
  assert.equal(lost(ab, all, 1), swarm.amount * swarm.hits);
  assert.equal(all.player.deathChains[0].lowFired, 1);
  // リソース捕食機構:撃破の回復は1ターン2回まで。最後の敵を倒しても回復する
  const heal = p2Eff('death_chain', 'deathChain', 'chain_devour').kill.find((e) => e.type === 'heal').amount;
  let r = p3Battle([{ defId: 'death_chain', level: 3, branchId: 'chain_devour' }, ...p2Fillers(8)], { hand: ['c1', 'c2', 'c3', 'c4'], energy: 9, enemies: ['watcher', 'watcher', 'watcher', 'watcher'] });
  r.player.hp = 20;
  r = p3Install(r, 'c1', 9);
  for (const e of r.enemies) e.hp = 1;
  for (const uid of ['c2', 'c3', 'c4']) r = p3Play(r, uid);
  assert.equal(r.player.hp, 20 + 2 * heal, '3体倒しても回復は2回');
  let last = p3Battle([{ defId: 'death_chain', level: 3, branchId: 'chain_devour' }, ...p2Fillers(4)], { hand: ['c1', 'c2'], energy: 9 });
  last.player.hp = 20;
  last = p3Install(last, 'c1', 9);
  last.enemies[0].hp = 1;
  last = p3Play(last, 'c2');
  assert.equal(last.status, 'won');
  assert.equal(last.player.hp, 20 + heal, '最後の敵を倒したときも回復を取りこぼさない');
});

test('Phase3:権限型(11-6):特権侵攻命令は使い始めの権限で判定し、admin と root を区別する', () => {
  const { PRIVILEGE_ADMIN_AT: admin, PRIVILEGE_ROOT_AT: root } = privilege;
  const fwOf = (stage, intrusion) => {
    let s = p3Battle([{ defId: 'privilege_assault', ...(typeof stage === 'string' ? { level: 3, branchId: stage } : { level: stage }) }, ...p2Fillers(4)], { hand: ['c1'] });
    s.player.intrusion = intrusion;
    const b = s.player.block;
    s = p3Play(s, 'c1');
    return s.player.block - b;
  };
  const rootFw = p2Eff('privilege_assault', 'ifPrivilege').effects[0].amount;
  assert.equal(fwOf(1, 0), 0, 'user$ では FW なし');
  assert.equal(fwOf(1, admin), 0, 'Lv1 は admin# では FW なし');
  assert.equal(fwOf(1, root), rootFw);
  assert.equal(fwOf(1, root - 1), 0, 'このカードで root# に上がっても、あとから条件は成立しない');
  assert.equal(fwOf('privilege_defense', admin), p2Eff('privilege_assault', 'ifPrivilege', 'privilege_defense').effects[0].amount);
  assert.equal(fwOf('privilege_defense', admin - 1), 0);
  let s = p3Battle([{ defId: 'privilege_assault' }, ...p2Fillers(4)], { hand: ['c1'] });
  s.player.intrusion = root;
  const b = s;
  s = p3Play(s, 'c1');
  assert.equal(lost(b, s), p3Amount('privilege_assault', 'damage') + privilege.privilegeAttackBonus(root), '権限の攻撃+は今までどおり');
});

test('Phase3:終端マーキング・連鎖バッファ解放・攻勢防壁の条件と制限', () => {
  // 終端マーキング:攻撃前の HP で判定。このカードで半分以下になっても今回は出ない。脆弱と次の攻撃+は攻撃のあと
  let m = p3Battle([{ defId: 'terminal_mark' }, { defId: 'terminal_mark' }, ...p2Fillers(4)], { hand: ['c1', 'c2'] });
  m.enemies[0].maxHp = 100; m.enemies[0].hp = 53;
  m = p3Play(m, 'c1');
  assert.equal(m.modifiers.nextAttackBonus, 0);
  assert.equal(m.hand.length, 1);
  m = p3Play(m, 'c2');
  assert.equal(m.modifiers.nextAttackBonus, p3Amount('terminal_mark', 'nextAttackBonus'));
  assert.equal(m.hand.length, 1);
  let lethal = p3Battle([{ defId: 'terminal_mark', level: 3, branchId: 'mark_lethal' }, ...p2Fillers(4)], { hand: ['c1'] });
  lethal.enemies[0].maxHp = 100; lethal.enemies[0].hp = 70;
  const lb = lethal;
  lethal = p3Play(lethal, 'c1');
  assert.equal(lost(lb, lethal), p3Amount('terminal_mark', 'damage', 'mark_lethal'), '自分で付けた脆弱は自分のダメージに乗らない');
  assert.equal(lethal.enemies[0].vulnerable, p3Amount('terminal_mark', 'vulnerable', 'mark_lethal'));
  // 連鎖バッファ解放:ヒット数で追加ドロー。ヒット数は減らない。1ターン1回
  let c = p3Battle([{ defId: 'chain_buffer' }, { defId: 'fuzz_probe' }, { defId: 'fuzz_probe' }, ...p2Fillers(8)], { hand: ['c1', 'c2', 'c3'] });
  c = p3Play(c, 'c2'); c = p3Play(c, 'c3');
  const hits = c.hitsThisTurn;
  const hand = c.hand.length;
  c = p3Play(c, 'c1');
  const min = p2Eff('chain_buffer', 'ifHits').min;
  assert.ok(hits >= min);
  assert.equal(c.hand.length, hand - 1 + p3Amount('chain_buffer', 'draw') + p2Eff('chain_buffer', 'ifHits').effects[0].amount);
  assert.equal(c.hitsThisTurn, hits);
  c.hand.push('c1'); c.discard = c.discard.filter((u) => u !== 'c1');
  assert.equal(battle.playCard(c, 'c1').accepted, false, '回収しても同じターンにもう一度は使えない');
  // 攻勢防壁:ヒット数0でも基本の FW
  let w = p3Battle([{ defId: 'offensive_wall' }, ...p2Fillers(4)], { hand: ['c1'] });
  w = p3Play(w, 'c1');
  assert.equal(w.player.block, p3Amount('offensive_wall', 'block'));
  assert.equal(w.hitsThisTurn ?? 0, 0);
});

test('Phase3:既存10枚の調整が定義に入っている', () => {
  assert.equal(p3Amount('expose_route', 'targetVulnerable', 1), 2);
  assert.equal(p3Amount('expose_route', 'targetVulnerable', 2), 2);
  assert.equal(p3Amount('expose_route', 'damage', 'expose_route_persist'), 7);
  assert.equal(p3Amount('expose_route', 'targetVulnerable', 'expose_route_persist'), 3);
  assert.equal(p3Amount('expose_route', 'damage', 'expose_route_instant'), 5);
  p2Same(['stim_script', 1, 2, 'stim_overclock', 'stim_combat'].slice(1).map((st) => p3Amount('stim_script', 'heal', st)), [5, 6, 4, 7]);
  assert.equal(p2Stats('rapid_entry', 'rapid_entry_breach').keywords?.includes('ethereal') ?? false, false, '先制突破は揮発なし');
  assert.ok(p2Stats('rapid_entry', 'rapid_entry_triple').keywords.includes('ethereal'), 'ほかの先制連射は揮発のまま');
  assert.equal(p2Stats('rapid_entry', 'rapid_entry_breach').cost, 1);
  assert.equal(p2Stats('crossfire', 'crossfire_pierce').cost, 1);
  assert.equal(p2Stats('brute_force', 1).cost, 0);
  assert.equal(p2Stats('kernel_takeover', 'kt_strike').cost, 1);
  assert.equal(p3Amount('target_queue', 'nextAttackBonus', 'target_queue_precise'), 8);
  assert.equal(p3Amount('target_queue', 'block', 'target_queue_precise'), 4);
  p2Same([p3Amount('payload_drop', 'damage', 'payload_stage'), p2Eff('payload_drop', 'damage', 'payload_stage').hits], [5, 3]);
  p2Same([p3Amount('overclock_strike', 'damage', 'oc_triple'), p2Eff('overclock_strike', 'damage', 'oc_triple').hits, p3Amount('overclock_strike', 'selfDamage', 'oc_triple')], [5, 3, 2]);
  p2Same([p3Amount('breach_window', 'damage', 1), p3Amount('breach_window', 'damage', 2), p2Stats('breach_window', 1).cost], [18, 22, 2]);
  // 多段ペイロードは3ヒットとして数える
  let s = p3Battle([{ defId: 'payload_drop', level: 3, branchId: 'payload_stage' }, ...p2Fillers(4)], { hand: ['c1'] });
  s = p3Play(s, 'c1');
  assert.equal(s.hitsThisTurn, 3);
});

test('Phase3:無限循環しない(0ENカード・回収・常駐の複数設置・極小デッキ)', () => {
  const decks = [
    ['buffer_cycle', 'mark_instant', 'knock_open', 'dial_auto', 'reactor_eternal'],
    ['wall_reverse', 'blood_cycle', 'chain_devour', 'stim_overclock', 'knock_open'],
    ['combo_rapid', 'combo_rapid', 'knock_sequence', 'rapid_entry_triple', 'buffer_cycle'],
    ['reactor_eternal', 'reactor_critical', 'bc_berserk', 'blood_armor', 'crit_double'],
    ['ai_zero', 'knock_open', 'mark_instant', 'buffer_cycle'],
  ];
  const byBranch = Object.fromEntries(Object.values(p2Defs).flatMap((def) => def.branches.map((b) => [b.id, def.id])));
  for (const deck of decks) {
    const cards = deck.map((id) => ({ defId: byBranch[id], level: 3, branchId: id }));
    let s = p3Battle(cards, { hand: cards.map((_, i) => `c${i + 1}`), energy: 3 });
    for (const e of s.enemies) { e.hp = 100000; e.maxHp = 100000; }
    const order = [...new Set(cards.map((c) => c.defId))];
    const { s: end, plays } = phase1Loop(s, order, { limit: 200 });
    assert.ok(plays < 60, `${deck.join('+')}:${plays}枚で止まる`);
    assert.equal(end.status, 'playing');
    for (const trigger of end.player.counterTriggers ?? []) assert.ok(trigger.fired <= trigger.max);
  }
});

test('Phase3:古いセーブ(新しい項目が無い戦闘)でも使え、ターン開始で数え直す。進み具合の表示はカードがあるときだけ', () => {
  let s = p3Battle([{ defId: 'offensive_wall' }, { defId: 'damage_limiter' }, { defId: 'fuzz_probe' }, ...p2Fillers(6)], { hand: ['c1', 'c2', 'c3'] });
  delete s.hitsThisTurn; delete s.hpPaidThisTurn; delete s.player.counterTriggers; delete s.player.deathChains;
  s = p3Play(s, 'c3'); s = p3Play(s, 'c1'); s = p3Play(s, 'c2');
  assert.equal(s.status, 'playing');
  s = battle.endTurn(s);
  assert.equal(s.status, 'playing');
  assert.equal(s.hitsThisTurn ?? 0, 0);
  const progress = p2Progress.getRedProgress(s);
  assert.equal(progress.hits, 0);
  assert.equal(progress.hpPaid, 0);
  const plain = p2Progress.getRedProgress(p3Battle(p2Fillers(5), { hand: ['c1'] }));
  assert.equal(plain.hits, undefined);
  assert.equal(plain.hpPaid, undefined);
});

test('Phase3:レッドのテスト用デッキ4構築×3段階は、枚数・レッドが持てるカード・中核カードがそろい、標準侵入者の12種類は残る', () => {
  assert.equal(p2Builds.RED_BUILD_IDS.length, 4);
  assert.equal(p2Builds.STANDARD_BUILD_IDS.length, 4);
  p2Same(p2Builds.buildIdsForTeam('red_team'), JSON.parse(JSON.stringify(p2Builds.RED_BUILD_IDS)));
  for (const id of p2Builds.RED_BUILD_IDS) {
    for (const stage of p2Builds.STANDARD_BUILD_STAGES) {
      const deck = p2Builds.createStandardBuildDeck(id, stage);
      const size = deck.length;
      assert.ok(stage === 'early' ? size >= 10 && size <= 12 : stage === 'mid' ? size === 15 : size === 20, `${id}/${stage} ${size}枚`);
      for (const card of deck) assert.ok(p2Cards.canAcquireCard(card.defId, 'red_team'), `${id}/${stage} ${card.defId}`);
      const s = battle.createBattle({ deck, playerHp: 60, playerMaxHp: 60, enemyIds: ['watcher'], seed: 1, relics: [...p2Builds.STANDARD_BUILDS[id].stages[stage].relics] });
      assert.equal(s.status, 'playing');
    }
    const complete = p2Builds.createStandardBuildDeck(id, 'complete').map((c) => c.defId);
    for (const core of p2Builds.STANDARD_BUILDS[id].core) assert.ok(complete.includes(core), `${id} の完成形に ${core}`);
    assert.ok(p2Builds.createStandardBuildDeck(id, 'complete').some((c) => c.level === 3), `${id} の完成形に進化先`);
  }
  p2Same(p2Builds.parseStandardBuildPreset('build:red_combo:mid'), { buildId: 'red_combo', stage: 'mid' });
});

// ---------- カード調整 Phase 3.1:リソース捕食機構の回復上限・致命プロセス破壊の説明文 ----------
const p31Devour = () => p2Eff('death_chain', 'deathChain', 'chain_devour');
/** リソース捕食機構を設置し、HP1 の敵を倒せる状態にする(敵は倒れる HP にしておく) */
function p31Setup({ enemies = 4, hp = 20, hand = 6 } = {}) {
  const cards = [{ defId: 'death_chain', level: 3, branchId: 'chain_devour' }, ...p2Fillers(hand + 4)];
  let s = p3Battle(cards, { hand: cards.slice(0, hand + 1).map((_, i) => `c${i + 1}`), energy: 9, enemies: Array.from({ length: enemies }, () => 'watcher') });
  s.player.hp = hp;
  s = p3Install(s, 'c1', 9);
  for (const e of s.enemies) e.hp = 1;
  return s;
}
const p31Heal = () => p31Devour().kill.find((e) => e.type === 'heal').amount;

test('Phase3.1:リソース捕食機構の回復は1戦闘12まで。ターンをまたいでも累計は残り、上限のあとも帯域とFWは出る', () => {
  const cap = p31Devour().healCap;
  assert.equal(cap, 12);
  assert.ok(p2Stats('death_chain', 'chain_devour').text.includes(`回復は1戦闘合計${cap}まで`));
  const energyGain = p31Devour().kill.find((e) => e.type === 'energy').amount;
  const fwGain = p31Devour().kill.find((e) => e.type === 'block').amount;
  let s = p31Setup({ enemies: 6 });
  s = p3Play(s, 'c2'); s = p3Play(s, 'c3');
  assert.equal(s.player.hp, 20 + 2 * p31Heal());
  assert.equal(s.player.deathChains[0].healed, 2 * p31Heal());
  // 次のターン:撃破の回数は戻るが、回復の累計は戻らない
  s.player.block = 9999; // 敵の攻撃で倒れないように
  s = battle.endTurn(s);
  assert.equal(s.status, 'playing');
  assert.equal(s.player.deathChains[0].killFired, 0);
  assert.equal(s.player.deathChains[0].healed, 2 * p31Heal());
  s.player.hp = 20; s.player.energy = 9; s.player.block = 0;
  s.hand = s.drawPile.splice(0, 3).concat(s.hand).slice(0, 3);
  const [a, b] = s.hand.filter((u) => s.cards[u].defId === 'ssh_brute');
  for (const e of s.enemies) if (e.hp > 0) e.hp = 1;
  const before = s;
  s = p3Play(s, a); s = p3Play(s, b);
  assert.equal(s.player.deathChains[0].healed, cap, '上限で止まる');
  assert.equal(s.player.hp - before.player.hp, cap - 2 * p31Heal());
  assert.equal(s.player.energy - before.player.energy, 2 * energyGain - 2 * p2Stats('ssh_brute').cost, '帯域は上限のあとも出る');
  assert.equal(s.player.block - before.player.block, 2 * fwGain, 'FW は上限のあとも出る');
});

test('Phase3.1:敵の呼び出しを何ターン繰り返しても回復は12を超えない。最大HP付近では実際に増えた分だけ数える', () => {
  const cap = p31Devour().healCap;
  let s = p31Setup({ enemies: 2, hp: 10 });
  let healedTotal = 0;
  for (let turn = 0; turn < 6; turn++) {
    // 呼び出された敵(新しい個体)を毎ターン2体倒す
    s.enemies.push(...[0, 1].map((i) => ({ ...s.enemies[0], uid: `summon-${turn}-${i}`, hp: 1 })));
    s.player.energy = 9;
    for (let i = 0; i < 2; i++) {
      const uid = s.hand.find((u) => s.cards[u].defId === 'ssh_brute') ?? (s.hand.push(s.drawPile.shift() ?? s.discard.shift()), s.hand.at(-1));
      const hpBefore = s.player.hp;
      const r = battle.playCard(s, uid, s.enemies.find((e) => e.hp > 0 && e.uid.startsWith('summon-')).uid);
      assert.equal(r.accepted, true, r.reason);
      s = r.state;
      healedTotal += s.player.hp - hpBefore;
    }
    s.enemies.push({ ...s.enemies[0], uid: `keep-${turn}`, hp: 999 }); // 勝利で戦闘が終わらないように
    s.player.block = 9999; // 敵の攻撃で倒れないように
    s = battle.endTurn(s);
    assert.equal(s.status, 'playing');
    s.player.hp = Math.min(s.player.hp, 10);
  }
  assert.equal(s.player.deathChains[0].healed, cap);
  assert.ok(healedTotal <= cap, `呼び出された敵を倒し続けても ${healedTotal} ≤ ${cap}`);

  // 最大HP の1つ下:回復できたのは1だけなので、上限は1しか使わない
  let full = p31Setup({ enemies: 3, hp: 64 });
  full.player.maxHp = 65;
  full = p3Play(full, 'c2');
  assert.equal(full.player.hp, 65);
  assert.equal(full.player.deathChains[0].healed, 1);
  full.player.hp = 30;
  full = p3Play(full, 'c3');
  assert.equal(full.player.deathChains[0].healed, 1 + p31Heal());
});

test('Phase3.1:次の戦闘では回復の上限が戻り、古いセーブ(累計の項目が無い常駐)でも動く', () => {
  let s = p31Setup({ enemies: 4 });
  s = p3Play(s, 'c2'); s = p3Play(s, 'c3');
  assert.ok(s.player.deathChains[0].healed > 0);
  // 次の戦闘は新しく作るので、常駐ごと消える
  const next = p31Setup({ enemies: 4 });
  assert.equal(next.player.deathChains[0].healed, 0);
  // 古いセーブ:healCap・healed が無い常駐は上限なし(今までどおり)
  let old = p31Setup({ enemies: 4 });
  delete old.player.deathChains[0].healCap; delete old.player.deathChains[0].healed;
  old = p3Play(old, 'c2');
  assert.equal(old.player.hp, 20 + p31Heal());
  // 上限ありで、項目 healed だけ無い場合は0から数える
  let partial = p31Setup({ enemies: 4 });
  delete partial.player.deathChains[0].healed;
  partial = p3Play(partial, 'c2');
  assert.equal(partial.player.deathChains[0].healed, p31Heal());
});

test('Phase3.1:致命プロセス破壊は説明文だけ読みやすくし、性能は変えない', () => {
  const st = p2Stats('process_kill', 'kill_fatal');
  assert.equal(st.text, `貫通${p3Amount('process_kill', 'damage', 'kill_fatal')}ダメージ。攻撃前の敵HPが50%以下なら、追加貫通${p3Amount('process_kill', 'bonusDamage', 'kill_fatal')}ダメージ＋${p2Eff('process_kill', 'ifTargetLow', 'kill_fatal').effects.find((e) => e.type === 'draw').amount}ドロー。撃破時、帯域+${p2Eff('process_kill', 'onKill', 'kill_fatal').effects[0].amount}。同じカードは1ターン1回。`);
  p2Same(st.effects.map((e) => e.type), ['damage', 'ifTargetLow', 'onKill']);
  assert.equal(st.cost, 1);
  assert.ok(p2Defs.process_kill.oncePerTurn, '1ターン1回はそのまま');
  for (const stage of [1, 2, 'kill_chain']) assert.ok(p2Stats('process_kill', stage).text.endsWith('1ターン1回。'));
  assert.equal(st.text.match(/1ターン1回/g).length, 1, '「1ターン1回」は重ねて付けない');
});
