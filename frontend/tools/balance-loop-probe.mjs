import assert from 'node:assert/strict';
import { B } from './balance-audit.mjs';

// 二枚が交互に手札と捨て札へ戻る状態を、実戦闘処理で再現する。
const deck = ['a', 'b'].map(uid => ({ uid, defId: 'zero_day', level: 3, branchId: 'zd_chain', xp: 5 }));
let state = B.createBattle({ deck, enemyIds: ['beast_absolute'], act: 4, seed: 42, playerHp: 65, playerMaxHp: 65 });
state.hand = ['a'];
state.drawPile = [];
state.discard = ['b'];
const energy = state.player.energy;
let accepted = 0;
for (let i = 0; i < 100; i++) {
  const result = B.playCard(state, state.hand[0]);
  if (!result.accepted) {
    assert.equal(result.state, state);
    assert.match(result.reason, /同じターンに1回/);
    break;
  }
  accepted++;
  state = result.state;
}
assert.equal(accepted, 2);
assert.equal(state.turn, 1);
assert.equal(state.player.energy, energy);
assert.equal(state.hand.join(','), 'a');
assert.equal(state.discard.join(','), 'b');
console.log(JSON.stringify({ accepted, stopped: true, turn: state.turn, energy, bossHp: state.enemies[0].hp }));
