import assert from 'node:assert/strict';
process.env.DECK_BALANCE_PHASE = '3';
process.env.DECK_BALANCE_IMPORT_VARIANT = 'A';
const { B, C, source } = await import('./balance-audit.mjs');
const { nextBeastPhase } = source('forbiddenRoot');
const probeRelics = ['tactical_processor', 'adaptive_filter', 'echo_analysis', 'zero_trust_key', 'packet_cache'];
const candidates = [];
for (const definition of Object.values(C.CARD_DEFINITIONS)) {
  if (definition.unplayable) continue;
  for (const [level, branchId] of [[1], [2], ...definition.branches.map(({ id }) => [3, id])]) {
    const card = { defId: definition.id, level, branchId, xp: 0 };
    const { effects, cost, oncePerTurn } = B.getCardStats(card);
    if (oncePerTurn || definition.oncePerTurn || cost > 2) continue;
    const draw = effects.some(e => e.type === 'draw' || e.type === 'recoverDiscard');
    const refund = effects.some(e => ['energy', 'energyOnWeakness', 'nextCardDiscount'].includes(e.type));
    if (draw && (cost === 0 || refund)) candidates.push(card);
  }
}

function probe(engine, a, b, relics) {
  let state = engine.createBattle({ deck: [{ ...a, uid: 'a' }, { ...b, uid: 'b' }],
    enemyIds: ['beast_absolute'], playerHp: 65, playerMaxHp: 65, relics, act: 4, seed: 42 });
  state.hand = ['a'];
  state.discard = ['b'];
  state.drawPile = [];
  const seen = new Map();
  const enemy = state.enemies[0];
  const phase = nextBeastPhase(enemy);
  let recurrence;
  let plays = 0;
  for (; plays < 100; plays++) {
    const key = JSON.stringify([state.player.energy, state.hand, state.discard, state.drawPile, state.exhausted,
      state.modifiers.nextCardDiscount, state.modifiers.reconCombo, state.tacticalProcessorUsed]);
    const old = seen.get(key);
    if (old && !recurrence) recurrence = { from: old.turn, to: plays, hpDelta: state.enemies[0].hp-old.hp };
    else seen.set(key, { turn: plays, hp: state.enemies[0].hp });
    const result = engine.playCard(state, state.hand[0], enemy.uid);
    if (!result.accepted) break;
    state = result.state;
    if (state.status !== 'playing' || nextBeastPhase(state.enemies[0]) !== phase) break;
  }
  return { plays, recurrence };
}

const label = card => card.defId + '/' + (card.branchId ?? card.level) + (card.injection ? '+'+card.injection : '');
const names = candidates.map(label);
const confirmed = [];
const at = Date.now();
let trials = 0;
process.env.DECK_BALANCE_IMPORT_VARIANT = 'E';
const { B: fixed } = await import('./balance-audit.mjs?fixed');
for (const a of candidates) for (const b of candidates) {
  for (const [left,right,relics] of [
    [a,b,[]], [a,b,probeRelics],
    [{ ...a, injection:'retrieve' },{ ...b, injection:'recurse' },probeRelics],
    [{ ...a, injection:'fast' },{ ...b, injection:'defend' },probeRelics],
  ]) {
    trials++;
    const result = probe(B,left,right,relics);
    if (result.recurrence && result.plays >= 20) {
      const after = probe(fixed,left,right,relics);
      assert.ok(after.plays <= 2, label(left)+' / '+label(right));
      confirmed.push([label(left),label(right),relics.length,result.plays,result.recurrence,after.plays]);
    }
  }
}
assert.equal(probe(fixed,{ defId:'zero_day',level:3,branchId:'zd_chain',xp:0 }, { defId:'zero_day',level:3,branchId:'zd_chain',xp:0 }, []).plays,2);
console.log(JSON.stringify({ names, trials, durationMs:Date.now()-at, confirmed },null,2));
