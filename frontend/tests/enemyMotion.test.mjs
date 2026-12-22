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

const { ENEMY_DEFINITIONS } = load(new URL('../src/game/deckbattle/enemies.ts', import.meta.url));
const { ENEMY_ATTACK_MOTION, enemyAttackMotion } = load(new URL('../src/components/DeckBattle/enemyMotion.ts', import.meta.url));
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
