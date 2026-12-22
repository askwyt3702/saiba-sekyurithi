// 戦闘中のカード実ダメージ・FWプレビュー(previewCardCombatNumbers)のユニットテスト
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

const battle = load(new URL('../src/game/deckbattle/battle.ts', import.meta.url));

test('previewCardCombatNumbers は攻撃モード・弱点・脆弱・防御モードの最終値をカード表示と内訳へ反映する', () => {
  const deck = [
    { uid: 'c1', defId: 'ssh_brute', level: 1, xp: 0 },
    { uid: 'c2', defId: 'firewall', level: 1, xp: 0 },
    { uid: 'c3', defId: 'sql_injection', level: 1, xp: 0 },
  ];
  const state = battle.createBattle({
    deck,
    enemyIds: ['scanner_bot'],
    loadoutId: 'balanced',
    seed: 1,
  });

  // 1. 攻撃モード: 基本6 + 攻撃モード(+3) = 9ダメージ
  state.player.protocol = 'attack';
  state.enemies[0].weakness = 'multi';
  const atk = battle.previewCardCombatNumbers(state, 'c1');
  assert.equal(atk.damageDelta, 'up');
  assert.match(atk.displayText, /9ダメージ/);
  assert.ok(atk.notes.some((n) => n.includes('攻撃モード+3')));

  // 2. 弱点(貫通×1.5) + 攻撃モード(+3): 基本5 + 3 = 8 → ×1.5 = 12ダメージ
  state.enemies[0].weakness = 'pierce';
  const weak = battle.previewCardCombatNumbers(state, 'c3');
  assert.equal(weak.damageDelta, 'up');
  assert.match(weak.displayText, /12ダメージ/);
  assert.ok(weak.notes.some((n) => n.includes('弱点×1.5')));

  // 3. 脆弱(×1.5)重ねがけ: 12 × 1.5 = 18ダメージ
  state.enemies[0].vulnerable = 2;
  const weakVuln = battle.previewCardCombatNumbers(state, 'c3');
  assert.match(weakVuln.displayText, /18ダメージ/);
  assert.ok(weakVuln.notes.some((n) => n.includes('脆弱×1.5')));

  // 4. 防御モード: 基本FW5 + 防御モード(+3) = FW8
  state.player.protocol = 'defense';
  const def = battle.previewCardCombatNumbers(state, 'c2');
  assert.equal(def.blockDelta, 'up');
  assert.match(def.displayText, /FW8/);
  assert.ok(def.notes.some((n) => n.includes('防御モード+3')));
});
