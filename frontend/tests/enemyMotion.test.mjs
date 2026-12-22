import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const cache = new Map();

const enemyArtworkMeta = {
  getEnemyVisualTier(defId) {
    if (['argus', 'argus_tutorial', 'nexus', 'omega', 'abyss', 'cerberus', 'phantom', 'leviathan', 'mirage', 'paradox_alpha', 'paradox_beta', 'aegis_omega', 'hydra_net'].includes(defId)) {
      return 'boss';
    }
    if (['zero_trust_gate', 'overdrive', 'breaker', 'trapper', 'hive', 'reflector', 'parasite', 'chronos', 'replicator', 'guardian_proxy', 'mirror_daemon', 'timekeeper', 'adapt', 'judgement', 'null_overseer', 'phoenix', 'archive_guardian', 'pandemic'].includes(defId)) {
      return 'elite';
    }
    if (['hive_drone', 'replicator_clone', 'repair_node', 'null_swarm', 'restore_daemon', 'cerberus_guard', 'cerberus_relay'].includes(defId)) {
      return 'minion';
    }
    return 'normal';
  },
};

function load(url) {
  const key = url.href;
  if (cache.has(key)) return cache.get(key);
  const module = { exports: {} };
  cache.set(key, module.exports);
  const { outputText } = ts.transpileModule(readFileSync(url, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  });
  const localRequire = (id) => {
    if (id === './enemyArtworkMeta') return enemyArtworkMeta;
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

const { ENEMY_DEFINITIONS } = load(new URL('../src/game/deckbattle/enemies.ts', import.meta.url));
const { ENEMY_ATTACK_MOTION, enemyAttackMotion, classifyEnemyMotion, ENEMY_MOTION_TIMING } = load(new URL('../src/components/DeckBattle/enemyMotion.ts', import.meta.url));
const css = readFileSync(new URL('../src/components/DeckBattle/EnemyMotion.css', import.meta.url), 'utf8');
const MOTIONS = ['rush', 'shoot', 'slam', 'wave', 'blink'];

test('攻撃モーションの表は、実在する敵だけを、決まった5種類のどれかに割り当てる', () => {
  for (const [id, motion] of Object.entries(ENEMY_ATTACK_MOTION)) {
    assert.ok(ENEMY_DEFINITIONS[id], `${id} は敵の定義に無い`);
    assert.ok(MOTIONS.includes(motion), `${id} の動き ${motion} は5種類に無い`);
  }
});

test('BEAST 以外のすべての敵に動きが決まっていて、5種類とも誰かが使う', () => {
  const ids = Object.keys(ENEMY_DEFINITIONS).filter((id) => id !== 'beast_absolute');
  assert.deepEqual(ids.filter((id) => !ENEMY_ATTACK_MOTION[id]), []);
  for (const motion of MOTIONS) assert.ok(ids.some((id) => enemyAttackMotion(id) === motion), `${motion} を使う敵がいない`);
  assert.equal(enemyAttackMotion('unknown_enemy'), 'rush');
});

test('突進以外の4種類には、それぞれ CSS の動きがある', () => {
  for (const motion of MOTIONS.filter((m) => m !== 'rush')) {
    assert.match(css, new RegExp(`\\.db-enemy__model--motion-${motion}\\s*\\{`));
  }
});

test('防御・強化・妨害の行動にも、全員共通の動きと CSS がある', async () => {
  const { enemyActionMotionClass } = load(new URL('../src/components/DeckBattle/enemyMotion.ts', import.meta.url));
  for (const kind of ['block', 'buff', 'detect', 'noise']) {
    const className = enemyActionMotionClass(kind);
    assert.ok(className, `${kind} の動きが無い`);
    assert.match(css, new RegExp(`\\.${className}\\s*\\{`));
  }
  assert.equal(enemyActionMotionClass('attack'), '');
  assert.equal(enemyActionMotionClass(undefined), '');
});

const VALID_KINDS = new Set([
  'shield_bash', 'slash', 'drill_slam', 'bite', 'swoop',
  'lightning', 'shards', 'needles', 'gravity', 'clockwork', 'swarm', 'optic_beam',
]);

test('classifyEnemyMotion always skips BEAST and non-attack/non-disrupt events', () => {
  const beast = { defId: 'beast_absolute', icon: 'argus', phase: 1, beast: { adaptation: null } };
  assert.equal(classifyEnemyMotion(beast, { kind: 'attack', hits: 1, damage: 20 }), undefined);
  assert.equal(classifyEnemyMotion(beast, { kind: 'detect', amount: 1 }), undefined);

  const normal = { defId: 'scanner_bot', icon: 'scannerBot', phase: 1 };
  assert.equal(classifyEnemyMotion(normal, { kind: 'block', amount: 10 }), undefined);
  assert.equal(classifyEnemyMotion(normal, { kind: 'buff', amount: 2 }), undefined);
});

test('Shield and wall enemies perform shield_bash and never fire beams', () => {
  for (const id of ['proxy_wall', 'bulwark', 'black_wall', 'firewall_ai', 'archive_guardian', 'paradox_beta', 'aegis_omega']) {
    const res = classifyEnemyMotion({ defId: id, icon: 'firewallAi', phase: 1 }, { kind: 'attack', hits: 1, damage: 18 });
    assert.equal(res?.kind, 'shield_bash', `${id} must use shield_bash`);
  }
});

test('Multi-hit melee/beast/flyer enemies preserve their weapon instead of turning into beams', () => {
  assert.equal(classifyEnemyMotion({ defId: 'brute_rusher', icon: 'scannerBot', phase: 1 }, { kind: 'attack', hits: 2, damage: 5 })?.kind, 'slash');
  assert.equal(classifyEnemyMotion({ defId: 'phantom', icon: 'zeroTrustGate', phase: 2 }, { kind: 'attack', hits: 2, damage: 19 })?.kind, 'slash');
  assert.equal(classifyEnemyMotion({ defId: 'hydra_net', icon: 'idsSensor', phase: 1 }, { kind: 'attack', hits: 3, damage: 7 })?.kind, 'bite');
  assert.equal(classifyEnemyMotion({ defId: 'overdrive', icon: 'scannerBot', phase: 1 }, { kind: 'attack', hits: 4, damage: 6 })?.kind, 'swoop');
  assert.equal(classifyEnemyMotion({ defId: 'breaker', icon: 'firewallAi', phase: 1 }, { kind: 'attack', hits: 1, damage: 16 })?.kind, 'drill_slam');
});

test('Team-variant bosses match their sword/lance/scythe artwork', () => {
  const red = classifyEnemyMotion({ defId: 'argus', icon: 'argus', phase: 1 }, { kind: 'attack', hits: 1, damage: 19 }, { loadoutId: 'red_team' });
  const blue = classifyEnemyMotion({ defId: 'omega', icon: 'argus', phase: 1 }, { kind: 'attack', hits: 1, damage: 31 }, { loadoutId: 'blue_team' });
  const virus = classifyEnemyMotion({ defId: 'nexus', icon: 'argus', phase: 1 }, { kind: 'attack', hits: 1, damage: 23 }, { loadoutId: 'thermal_ops' });
  const bal = classifyEnemyMotion({ defId: 'argus', icon: 'argus', phase: 1 }, { kind: 'attack', hits: 1, damage: 19 }, { loadoutId: 'balanced' });

  assert.equal(red?.kind, 'slash');
  assert.equal(blue?.kind, 'slash');
  assert.equal(blue?.variant, 'spear');
  assert.equal(virus?.kind, 'slash');
  assert.equal(virus?.variant, 'scythe');
  assert.equal(bal?.kind, 'slash');
});

test('True optic/beam enemies use optic_beam with distinct sprite colors, while specialty casters match sprites', () => {
  const scanner = classifyEnemyMotion({ defId: 'scanner_bot', icon: 'scannerBot', phase: 1 }, { kind: 'attack', hits: 1, damage: 8 });
  const timekeeper = classifyEnemyMotion({ defId: 'timekeeper', icon: 'zeroTrustGate', phase: 1 }, { kind: 'attack', hits: 1, damage: 21 });
  const gate = classifyEnemyMotion({ defId: 'zero_trust_gate', icon: 'zeroTrustGate', phase: 1 }, { kind: 'attack', hits: 1, damage: 21 });
  const abyss = classifyEnemyMotion({ defId: 'abyss', icon: 'argus', phase: 1 }, { kind: 'attack', hits: 1, damage: 32 });
  const chronos = classifyEnemyMotion({ defId: 'chronos', icon: 'zeroTrustGate', phase: 1 }, { kind: 'attack', hits: 1, damage: 20 });
  const pandemic = classifyEnemyMotion({ defId: 'pandemic', icon: 'idsSensor', phase: 1 }, { kind: 'attack', hits: 1, damage: 29 });

  assert.equal(scanner?.kind, 'optic_beam');
  assert.equal(timekeeper?.kind, 'optic_beam');
  assert.equal(timekeeper?.variant, 'twin');
  assert.notEqual(scanner?.palette.edge, timekeeper?.palette.edge);
  assert.equal(gate?.kind, 'optic_beam');
  assert.equal(gate?.variant, 'gate');
  assert.equal(abyss?.kind, 'gravity');
  assert.equal(chronos?.kind, 'clockwork');
  assert.equal(pandemic?.kind, 'needles');
});

test('Every ENEMY_MOTION_TIMING keeps windup/release/impact order and snappy multi-hit pace', () => {
  for (const kind of VALID_KINDS) {
    const t = ENEMY_MOTION_TIMING[kind];
    assert.ok(t, `missing timing for ${kind}`);
    assert.ok(t.release > 0 && t.release < t.impact, `${kind} release < impact`);
    assert.ok(t.tail > 0, `${kind} tail > 0`);
    assert.ok(t.multiRelease + t.multiFlight <= 220, `${kind} multi-hit pace stays <= 220ms`);
  }
});
