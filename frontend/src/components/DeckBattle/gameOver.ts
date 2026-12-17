// ゲームオーバー演出の時間割と、演出を出す条件。画面に依存しない純粋な関数だけを置く。
// 敗北の判定・記録・セーブはここでは扱わない(既存の処理がそのまま行う)。

/** 演出の段階。failure → shutdown → over と進み、ボタンが押せるようになると ready */
export type GameOverStage = 'failure' | 'shutdown' | 'over' | 'ready';

/** 各段階が始まる時刻(ミリ秒)。全体で約3.5秒 */
export const GAME_OVER_TIMELINE = { failure: 0, shutdown: 800, over: 2000, ready: 3500 } as const;

/** スキップした直後の入力でボタンが押されないよう、ボタンを有効にするまで待つ時間(ミリ秒) */
export const GAME_OVER_SKIP_GUARD_MS = 350;

export function gameOverStageAt(elapsedMs: number): GameOverStage {
  if (elapsedMs >= GAME_OVER_TIMELINE.ready) return 'ready';
  if (elapsedMs >= GAME_OVER_TIMELINE.over) return 'over';
  if (elapsedMs >= GAME_OVER_TIMELINE.shutdown) return 'shutdown';
  return 'failure';
}

/** 戦闘画面を背後に残して暗転させる段階か */
export function isGameOverIntro(stage: GameOverStage): boolean {
  return stage === 'failure' || stage === 'shutdown';
}

interface GameOverRun {
  status: 'playing' | 'won' | 'lost';
  act?: number;
  tutorial?: boolean;
  resultReason?: 'retired';
  forbiddenRoot?: { outcome: string };
}

const FORBIDDEN_ROOT_ACT = 4;

/**
 * ゲームオーバー画面を出す場面か。
 * - 通常の敗北(回線耐久0):作戦結果画面(run_result)の手前
 * - ACT4(BEAST戦)の敗北:既存の ACT4 敗北画面(ending)の代わり。ACT3 のクリア記録はそのまま
 * チュートリアルと、プレイヤーが自分で作戦を中止した場合は出さない。
 */
export function showsGameOver(phase: string, run: GameOverRun): boolean {
  if (run.tutorial || run.resultReason === 'retired') return false;
  if (phase === 'run_result') return run.status === 'lost';
  if (phase === 'ending') return run.act === FORBIDDEN_ROOT_ACT && run.forbiddenRoot?.outcome === 'lost';
  return false;
}
