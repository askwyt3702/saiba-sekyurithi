// 分岐マップ(game/deckbattle/map.ts)と、マップを進むランの関数(run.ts)のテスト。
// マップは毎回ランダムなので、たくさんの種で作って「どのマップでも守られる決まり」を確かめる。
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
  runInNewContext('(function(require,module,exports){' + outputText + '\n})', { console, JSON, Math })(localRequire, module, module.exports);
  return module.exports;
}

const mapMod = load(new URL('../src/game/deckbattle/map.ts', import.meta.url));
const run = load(new URL('../src/game/deckbattle/run.ts', import.meta.url));
const { ENEMY_DEFINITIONS } = load(new URL('../src/game/deckbattle/enemies.ts', import.meta.url));
const { FLOOR_PLAN, MAP_FLOORS, MAP_COLUMNS, generateRunMap } = mapMod;

test('深層マップでも分岐の制約と16階層を維持し、通常敵と強敵の候補が分かれる', () => {
  const elites = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const deep = generateRunMap(seed, 2);
    assert.equal(deep.floorCount, 16);
    assert.equal(deep.floorCount, MAP_FLOORS + 1);
    assert.equal(deep.nodes[deep.bossId].floor, 15);
    assert.ok(mapMod.DEEP_BOSS_ENEMY_IDS.includes(deep.nodes[deep.bossId].enemyIds[0]));
    for (const node of Object.values(deep.nodes)) {
      for (const id of node.next) assert.equal(deep.nodes[id].floor, node.floor + 1);
      if (node.kind === 'elite') {
        assert.equal(node.enemyIds.length, 1);
        const [id] = node.enemyIds;
        if (id === 'chronos') assert.ok(node.floor >= 7);
        if (id === 'replicator') assert.ok(node.floor >= 11);
        elites.add(id);
      }
      if (node.kind === 'battle') assert.ok(node.enemyIds.every((id) =>
        ['watcher', 'bulwark', 'repair_node', 'null_process'].includes(id)));
    }
  }
  assert.deepEqual([...elites].sort(), ['chronos', 'guardian_proxy', 'mirror_daemon', 'parasite', 'reflector', 'replicator']);
  assert.equal(JSON.stringify(generateRunMap(1, 2)), JSON.stringify(generateRunMap(1, 2)));
  assert.notEqual(JSON.stringify(generateRunMap(1, 2)), JSON.stringify(generateRunMap(2, 2)));
});

const SEEDS = Array.from({ length: 200 }, (_, i) => i * 7919 + 1);
const nodesOf = (map) => Object.values(map.nodes);
const at = (map, floor) => nodesOf(map).filter((n) => n.floor === floor);

/** 起動ノードからボスまでの道を全部たどる */
function allPaths(map) {
  const paths = [];
  (function walk(id, acc) {
    const n = map.nodes[id];
    if (n.kind === 'boss') return paths.push([...acc, n]);
    for (const next of n.next) walk(next, [...acc, n]);
  })(map.startId, []);
  return paths;
}

test('同じ種なら同じマップ、違う種なら違うマップになる', () => {
  assert.equal(JSON.stringify(generateRunMap(42)), JSON.stringify(generateRunMap(42)));
  assert.notEqual(JSON.stringify(generateRunMap(42)), JSON.stringify(generateRunMap(43)));
});

test('起動ノードは1つ、ボスは1体で、全部の道が起動ノードから始まりボスで終わる', () => {
  for (const seed of SEEDS) {
    const map = generateRunMap(seed);
    assert.equal(at(map, 0).length, 1, `seed ${seed}`);
    assert.equal(map.nodes[map.startId].kind, 'start');
    assert.equal(nodesOf(map).filter((n) => n.kind === 'boss').length, 1);
    assert.equal(map.floorCount, MAP_FLOORS + 1);
    // どのマスもボスへ行ける(行き止まりがない)
    for (const n of nodesOf(map)) {
      if (n.kind === 'boss') continue;
      assert.ok(n.next.length > 0, `seed ${seed} ${n.id} は行き止まり`);
      for (const next of n.next) assert.equal(map.nodes[next].floor, n.floor + 1, `seed ${seed} ${n.id} → ${next}`);
    }
    // どのマスも起動ノードからたどり着ける
    const reached = new Set();
    const stack = [map.startId];
    while (stack.length) {
      const id = stack.pop();
      if (reached.has(id)) continue;
      reached.add(id);
      stack.push(...map.nodes[id].next);
    }
    assert.equal(reached.size, nodesOf(map).length, `seed ${seed}`);
  }
});

test('同じ段の線は交差せず、横は決めた列の中に収まる', () => {
  for (const seed of SEEDS) {
    const map = generateRunMap(seed);
    const edges = [];
    for (const n of nodesOf(map)) {
      assert.ok(n.col >= 0 && n.col < MAP_COLUMNS);
      for (const id of n.next) {
        const m = map.nodes[id];
        if (n.kind === 'start' || m.kind === 'boss') continue;
        edges.push([n.floor, n.col, m.col]);
      }
    }
    for (const a of edges) for (const b of edges) {
      if (a[0] === b[0]) assert.ok(!(a[1] < b[1] && a[2] > b[2]), `seed ${seed} の ${a[0] + 1}段目で線が交差`);
    }
  }
});

test('段の役割どおりの種類になり、戦闘・強敵には敵、クイズには種類が入る', () => {
  for (const seed of SEEDS) {
    const map = generateRunMap(seed);
    for (const n of nodesOf(map)) {
      if (n.kind === 'boss') continue;
      const plan = FLOOR_PLAN[n.floor];
      if (plan.fixed) assert.equal(n.kind, plan.fixed, `seed ${seed} ${n.id}`);
      else assert.ok(n.kind in plan.weights, `seed ${seed} ${n.id} に ${n.kind} は出ない決まり`);
      if (n.kind === 'battle' || n.kind === 'elite') {
        assert.ok(n.enemyIds.length > 0);
        for (const id of n.enemyIds) assert.ok(ENEMY_DEFINITIONS[id], id);
      }
      if (n.kind === 'event') assert.ok(n.eventId === 'vuln_check' || n.eventId === 'patch');
    }
  }
});

test('どの道を通っても:休憩・強敵は続かず、戦闘は3回続かず、闇市の前にクイズを1回は通る', () => {
  for (const seed of SEEDS) {
    for (const path of allPaths(generateRunMap(seed))) {
      let battles = 0;
      let quizzes = 0;
      for (let i = 0; i < path.length; i++) {
        const kind = path[i].kind;
        if (i > 0 && (kind === 'rest' || kind === 'elite')) assert.notEqual(path[i - 1].kind, kind, `seed ${seed}`);
        battles = kind === 'battle' ? battles + 1 : 0;
        assert.ok(battles < 3, `seed ${seed} で戦闘が3回続く`);
        if (kind === 'event') quizzes++;
        if (kind === 'shop') assert.ok(quizzes >= 1, `seed ${seed} で闇市までにクイズがない`);
      }
    }
  }
});

test('ランは起動ノードで強化を選んでから、線でつながったマスにだけ進める', () => {
  let r = run.createRun({ mapSeed: 5 });
  assert.equal(run.getCurrentNode(r).kind, 'start');
  assert.equal(r.startBonusChoices.length, run.START_BONUS_CHOICES);
  const first = run.getNextNodes(r)[0];
  assert.throws(() => run.moveToNode(r, first.id), /強化を選んでから/);
  r = run.applyStartBonus(r, r.startBonusChoices[0], 1);
  assert.equal(r.startBonusChoices.length, 0);
  const far = Object.values(r.map.nodes).find((n) => n.floor === 3);
  assert.throws(() => run.moveToNode(r, far.id), /進めません/);
  r = run.moveToNode(r, first.id);
  assert.equal(r.currentNodeId, first.id);
  assert.deepEqual([...r.visitedNodeIds], [r.map.startId, first.id]);
  assert.equal(run.getCurrentFloor(r), 2);
});

test('強敵マスに入ると強敵の戦闘になり、ボスはマップの最後のマス', () => {
  for (const seed of SEEDS.slice(0, 40)) {
    let r = run.createRun({ mapSeed: seed });
    r = run.applyStartBonus(r, r.startBonusChoices[0], 1);
    const elite = Object.values(r.map.nodes).find((n) => n.kind === 'elite');
    if (!elite) continue;
    // 強敵マスへの道を、ボスからさかのぼらずに起動ノードから探す
    const path = allPaths(r.map).find((p) => p.some((n) => n.id === elite.id));
    for (const n of path.slice(1, path.indexOf(path.find((x) => x.id === elite.id)) + 1)) r = run.moveToNode(r, n.id);
    assert.equal(r.currentBattleElite, true);
    const battle = run.createBattleForCurrentNode(r, 1);
    assert.deepEqual([...battle.enemies.map((e) => e.defId)], [...elite.enemyIds]);
    return;
  }
  assert.fail('強敵マスのあるマップが見つからない');
});

test('起動ノードの強化:それぞれの効果が入り、候補にない強化は選べない', () => {
  const base = run.createRun({ mapSeed: 9 });
  const withChoice = (id) => ({ ...base, startBonusChoices: [id] });
  assert.equal(run.applyStartBonus(withChoice('max_hp'), 'max_hp', 1).maxHp, base.maxHp + 8);
  assert.equal(run.applyStartBonus(withChoice('coins'), 'coins', 1).reconCoins, base.reconCoins + 3);
  assert.equal(run.applyStartBonus(withChoice('relic'), 'relic', 1).relics.length, base.relics.length + 1);
  assert.equal(run.applyStartBonus(withChoice('tools'), 'tools', 1).tools.length, 2);
  assert.equal(run.applyStartBonus(withChoice('rare_card'), 'rare_card', 1).deck.length, base.deck.length + 1);
  assert.throws(() => run.applyStartBonus({ ...base, startBonusChoices: ['coins'] }, 'relic', 1), /選べません/);
  const claimed = run.applyStartBonus(withChoice('coins'), 'coins', 1);
  assert.equal(claimed.startBonusChoices.length, 0);
  assert.throws(() => run.applyStartBonus(claimed, 'coins', 1), /選べません/);
});


test('Seeded ACT boss pools each cover three formations', () => {
  for (const [act, pool] of [[1, mapMod.BOSS_ENEMY_IDS], [2, mapMod.DEEP_BOSS_ENEMY_IDS], [3, mapMod.ZERO_BOSS_ENEMY_IDS]]) {
    const seen = new Set();
    for (const seed of SEEDS.slice(0, 60)) {
      const map = generateRunMap(seed, act);
      const boss = map.nodes[map.bossId];
      assert.equal(JSON.stringify(boss), JSON.stringify(generateRunMap(seed, act).nodes[map.bossId]));
      assert.ok(ENEMY_DEFINITIONS[boss.enemyIds[0]].phase2);
      assert.ok(boss.enemyIds.every((id) => ENEMY_DEFINITIONS[id]));
      assert.equal(boss.enemyIds.length, boss.enemyIds[0] === 'cerberus' ? 3 : boss.enemyIds[0] === 'paradox_alpha' ? 2 : 1);
      seen.add(boss.enemyIds[0]);
    }
    assert.equal(seen.size, 3);
    assert.ok(pool.every((id) => seen.has(id)));
  }
});

test('画面に出すボスの名前は、そのランで選ばれたボスのもの', () => {
  for (const seed of SEEDS.slice(0, 30)) {
    const r = run.createRun({ mapSeed: seed });
    const bossId = r.map.nodes[r.map.bossId].enemyIds[0];
    const boss = run.getRunBoss(r);
    assert.equal(boss.id, bossId);
    const short = run.bossShortName(boss);
    assert.ok(short.length > 0 && boss.name.includes(short), `${boss.name} → ${short}`);
  }
  // チュートリアルは訓練機
  assert.equal(run.getRunBoss(run.createTutorialTrialRun()).id, 'argus_tutorial');
});

test('固定階(7F闇市・11Fキャッシュ・15F休憩・16Fボス)と8F・12〜14Fランダム配置が守られる', () => {
  const kinds8 = new Set();
  const kinds12 = new Set();
  const kinds13 = new Set();
  const kinds14 = new Set();
  for (const seed of SEEDS.slice(0, 80)) {
    const map = generateRunMap(seed);
    assert.ok(at(map, 6).every((n) => n.kind === 'shop'), '7Fは闇市');
    assert.ok(at(map, 10).every((n) => n.kind === 'cache'), '11Fはキャッシュ');
    assert.ok(at(map, 14).every((n) => n.kind === 'rest'), '15Fは休憩');
    for (const n of at(map, 7)) kinds8.add(n.kind);
    for (const n of at(map, 11)) kinds12.add(n.kind);
    for (const n of at(map, 12)) kinds13.add(n.kind);
    for (const n of at(map, 13)) kinds14.add(n.kind);
    const bosses = at(map, 15);
    assert.equal(bosses.length, 1);
    assert.equal(bosses[0].kind, 'boss');
  }
  for (const expected of ['battle', 'mystery', 'event', 'elite']) {
    assert.ok(kinds8.has(expected), `8Fに ${expected} が出現しない`);
    assert.ok(kinds14.has(expected), `14Fに ${expected} が出現しない`);
  }
  for (const expected of ['battle', 'mystery', 'event', 'elite', 'rest']) {
    assert.ok(kinds12.has(expected), `12Fに ${expected} が出現しない`);
    assert.ok(kinds13.has(expected), `13Fに ${expected} が出現しない`);
  }
});

test('ACT1に新通常敵4種が登場し、全ACTで直前の通常戦と同じ編成が連続しにくい', () => {
  const seenAct1 = new Set();
  for (const seed of SEEDS.slice(0, 60)) {
    const map = generateRunMap(seed, 1);
    for (const n of nodesOf(map)) {
      if (n.kind === 'battle') for (const id of n.enemyIds) seenAct1.add(id);
    }
  }
  for (const id of ['packet_jammer', 'patch_drone', 'brute_rusher', 'proxy_wall']) {
    assert.ok(seenAct1.has(id), `ACT1通常戦に ${id} が出現すること`);
  }
  for (const act of [1, 2, 3]) {
    let consecutivePairs = 0;
    let sameFormation = 0;
    for (const seed of SEEDS.slice(0, 40)) {
      for (const path of allPaths(generateRunMap(seed, act))) {
        let prevKey = null;
        for (const node of path) {
          if (node.kind !== 'battle') continue;
          const key = node.enemyIds.join('+');
          if (prevKey !== null) {
            consecutivePairs++;
            if (prevKey === key) sameFormation++;
          }
          prevKey = key;
        }
      }
    }
    assert.ok(consecutivePairs > 0);
    assert.ok(sameFormation / consecutivePairs < 0.05, `ACT${act}の通常戦連続重複率が高すぎる: ${sameFormation}/${consecutivePairs}`);
  }
});
