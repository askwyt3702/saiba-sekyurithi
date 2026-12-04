// 戦闘中の山札・捨て札確認(game/deckbattle/pileView.ts)のテスト。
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

const pileView = load(new URL('../src/game/deckbattle/pileView.ts', import.meta.url));
const battle = load(new URL('../src/game/deckbattle/battle.ts', import.meta.url));
const run = load(new URL('../src/game/deckbattle/run.ts', import.meta.url));

test('山札一覧は引く順番を漏らさず、同じ構成ならシャッフル順が違っても同じ並びになる', () => {
  const cards = {
    c1: { uid: 'c1', defId: 'firewall', level: 1, xp: 0 },
    c2: { uid: 'c2', defId: 'ssh_brute', level: 1, xp: 0 },
    c3: { uid: 'c3', defId: 'port_scan', level: 1, xp: 0 },
    c4: { uid: 'c4', defId: 'sql_injection', level: 1, xp: 0 },
  };
  const orderA = pileView.getDrawPileCards({ cards, drawPile: ['c1', 'c2', 'c3', 'c4'] }).map((c) => c.uid);
  const orderB = pileView.getDrawPileCards({ cards, drawPile: ['c4', 'c3', 'c1', 'c2'] }).map((c) => c.uid);
  assert.deepEqual([...orderA], [...orderB]);
  assert.equal(orderA.length, 4);
  // 攻撃(c2, c4) -> 防御(c1) -> 補助(c3) の順に並ぶ
  assert.equal(orderA[2], 'c1');
  assert.equal(orderA[3], 'c3');
});

test('捨て札一覧は最近捨てられた順(新しい順)で返り、戦闘中に増えたノイズも含まれる', () => {
  const trial = run.createRun();
  let state = battle.createBattle({
    deck: trial.deck,
    playerHp: trial.hp,
    playerMaxHp: trial.maxHp,
    enemyIds: ['scanner_bot'],
    seed: 1,
  });
  state = {
    ...state,
    cards: {
      ...state.cards,
      noise_1: { uid: 'noise_1', defId: 'noise', level: 1, xp: 0 },
    },
    discard: [state.hand[0], state.hand[1], 'noise_1'],
  };
  const discardCards = pileView.getDiscardPileCards(state);
  assert.deepEqual(
    [...discardCards.map((c) => c.uid)],
    ['noise_1', state.hand[1], state.hand[0]],
  );
  assert.equal(discardCards[0].defId, 'noise');
});

test('空の山札・捨て札でも例外にならず空配列を返す', () => {
  assert.deepEqual([...pileView.getDrawPileCards({ cards: {}, drawPile: [] })], []);
  assert.deepEqual([...pileView.getDiscardPileCards({ cards: {}, discard: [] })], []);
});
