// 実績の判定に使う記録。戦闘(battle.ts)とラン(run.ts)の処理の中から呼んで、起きたことを数えるだけにする。
// ここの値はゲームのルールには使わない(記録を足しても、戦闘の結果や報酬は変わらない)。
//
// 記録は戦闘・ランを作ったときにだけ用意する(createBattle / createRun)。途中から記録を作ると、
// 記録が始まる前の出来事(HPが減った・ショップで買ったなど)が「無かった」ように見えてしまうため、
// 記録の無い古いセーブには足さない。
import type { ProtocolMode } from './protocol';
import type { BattleState, RunState } from './types';

/** 1回の戦闘の記録 */
export interface BattleFeats {
  /** HPが減った量の合計(敵の攻撃・状態異常・呪い・自傷すべて。回復しても減らさない) */
  hpLost: number;
  /** 同時に持っていたFWの最大値 */
  maxBlock: number;
  /** 1ターンに使ったカードの枚数の最大値(プレイヤーが使ったカードだけ) */
  maxCardsInTurn: number;
  /** 反撃(反撃の効果・デコイの罠)で敵のHPを減らした量 */
  retaliateDamage: number;
  /** 反撃以外で敵のHPを減らした量 */
  otherDamage: number;
  /** ウイルスの即時発動1回で倒した敵の数の最大値 */
  maxDetonationKills: number;
  /** カードを使ったときに働いていたプロトコル(標準侵入者) */
  protocols: ProtocolMode[];
  /** BEAST が紅蓮形態(第二形態)に移ったターン */
  crimsonTurn?: number;
}

export const emptyBattleFeats = (): BattleFeats => ({
  hpLost: 0, maxBlock: 0, maxCardsInTurn: 0, retaliateDamage: 0, otherDamage: 0, maxDetonationKills: 0, protocols: [],
});

/** HPが減ったとき */
export function noteHpLoss(state: BattleState, amount: number): void {
  if (state.feats && amount > 0) state.feats.hpLost += amount;
}

/** 敵のHPを実際に減らしたとき(dealt はFWや装甲で減ったあと、倒しすぎた分を除いた量) */
export function noteEnemyDamage(state: BattleState, retaliating: boolean, dealt: number): void {
  if (!state.feats || dealt <= 0) return;
  if (retaliating) state.feats.retaliateDamage += dealt;
  else state.feats.otherDamage += dealt;
}

/** 今のFWと、このターンに使ったカードの枚数で、最大値を更新する */
export function notePeaks(state: BattleState): void {
  const feats = state.feats;
  if (!feats) return;
  feats.maxBlock = Math.max(feats.maxBlock, state.player.block);
  feats.maxCardsInTurn = Math.max(feats.maxCardsInTurn, state.playedThisTurn?.length ?? 0);
}

/** カードを使ったときに働いていたプロトコルを残す */
export function noteProtocolUsed(state: BattleState): void {
  const mode = state.player.protocol;
  if (state.feats && mode && !state.feats.protocols.includes(mode)) state.feats.protocols.push(mode);
}

/** ウイルスの即時発動1回で倒した敵の数 */
export function noteDetonationKills(state: BattleState, kills: number): void {
  if (state.feats) state.feats.maxDetonationKills = Math.max(state.feats.maxDetonationKills, kills);
}

/** BEAST が紅蓮形態に移ったターン(最初の1回だけ) */
export function noteBeastCrimson(state: BattleState): void {
  if (state.feats && state.feats.crimsonTurn === undefined) state.feats.crimsonTurn = state.turn;
}

/** 1回のランの記録(ラン開始からの行動の回数) */
export interface RunFeats {
  /** 闇市で解析コインを使った回数(カード・ツール・回復・削除・変換・レリック・改造) */
  shopPurchases: number;
  /** 休憩マスで回復を選んだ回数 */
  restHeals: number;
  /** Lv.3 の分岐進化を選んだ回数 */
  evolutions: number;
  /** カードを改造した回数 */
  injections: number;
  /** 初期レリックのほかに手に入れたレリックの数 */
  relicsGained: number;
}

export type RunFeatKey = keyof RunFeats;

export const emptyRunFeats = (): RunFeats => ({ shopPurchases: 0, restHeals: 0, evolutions: 0, injections: 0, relicsGained: 0 });

/** ランの記録を1つ数える。記録の無い古いランには足さない */
export function noteRunFeat(run: RunState, key: RunFeatKey, amount = 1): RunState {
  if (!run.feats || amount <= 0) return run;
  return { ...run, feats: { ...run.feats, [key]: run.feats[key] + amount } };
}
