import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const { outputText } = ts.transpileModule(
  readFileSync(new URL('../src/components/DeckBattle/gameOver.ts', import.meta.url), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
);
const module = { exports: {} };
runInNewContext('(function(module, exports) {' + outputText + '\n})', {})(module, module.exports);
const { GAME_OVER_TIMELINE, GAME_OVER_SKIP_GUARD_MS, gameOverStageAt, isGameOverIntro, showsGameOver } = module.exports;

test('game over sequence runs CRITICAL FAILURE → SYSTEM SHUTDOWN → GAME OVER in about 3.5 seconds', () => {
  const { shutdown, over, ready } = GAME_OVER_TIMELINE;
  assert.ok(shutdown < over && over < ready);
  assert.ok(ready >= 3000 && ready <= 4000, `全体は約3.5秒: ${ready}ms`);
  assert.equal(gameOverStageAt(0), 'failure');
  assert.equal(gameOverStageAt(shutdown - 1), 'failure');
  assert.equal(gameOverStageAt(shutdown), 'shutdown');
  assert.equal(gameOverStageAt(over), 'over');
  assert.equal(gameOverStageAt(ready), 'ready');
  assert.equal(isGameOverIntro('failure'), true);
  assert.equal(isGameOverIntro('shutdown'), true);
  assert.equal(isGameOverIntro('over'), false);
  assert.equal(isGameOverIntro('ready'), false);
  assert.ok(GAME_OVER_SKIP_GUARD_MS > 0 && GAME_OVER_SKIP_GUARD_MS < 1000);
});

test('game over screen appears only for real defeats, not retirements, tutorials or ACT4 clears', () => {
  const lost = { status: 'lost', act: 2 };
  assert.equal(showsGameOver('run_result', lost), true);
  assert.equal(showsGameOver('battle', lost), false);
  assert.equal(showsGameOver('run_result', { ...lost, resultReason: 'retired' }), false);
  assert.equal(showsGameOver('run_result', { ...lost, tutorial: true }), false);
  assert.equal(showsGameOver('run_result', { status: 'won', act: 3 }), false);
  // ACT4(BEAST戦)の敗北はランとしては ACT3 クリアのまま。既存の ACT4 敗北画面(ending)の代わりに出す
  const act4Lost = { status: 'won', act: 4, forbiddenRoot: { outcome: 'lost' } };
  assert.equal(showsGameOver('ending', act4Lost), true);
  assert.equal(showsGameOver('run_result', act4Lost), false, '作戦結果画面は既存のまま');
  assert.equal(showsGameOver('ending', { ...act4Lost, forbiddenRoot: { outcome: 'won' } }), false);
  assert.equal(showsGameOver('ending', { status: 'won', act: 3 }), false);
  assert.equal(showsGameOver('ending', { ...act4Lost, resultReason: 'retired' }), false);
});
