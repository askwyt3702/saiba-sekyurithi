// カードを強化する画面(CardUpgradePicker)の表示用の判定。
// - GENESIS の「再構築権限」「進化の特異点」
// - 休憩マスの「カード即チューニング」
// - 戦闘後・クイズ正解後に経験値を渡すカードを選ぶ画面
// 選べるカードの条件は、それぞれのルール(applyGenesisCard / applyRestAction)と同じにする(画面に出したカードは必ず強化できる)。
// 強化後の見た目は、カードの定義から getCardStats で計算できる形(CardInstance)で返す。
import { getCardDefinition } from './battle';
import { getEvolutionBranches } from './cards';
import { injectionIssue } from './injections';
import { applyBattleXpReward, applyQuizXpReward, applyRestAction, previewBattleXpReward, previewQuizXpReward, type QuizXpPreview } from './run';
import type { CardInstance, RunState } from './types';

/** inject:防衛拡張を付与 / levelup:次のレベルへ / evolve:Lv.3 にして分岐進化を選ぶ / xp:レベルは変わらず経験値だけ増える */
export type UpgradePreviewMode = 'inject' | 'levelup' | 'evolve' | 'xp';

export interface CardUpgradePreview {
  mode: UpgradePreviewMode;
  /** 今のカード */
  before: CardInstance;
  /** 強化後のカード。evolve のときは進化先の候補をすべて並べる */
  after: CardInstance[];
  /** 経験値の変化(経験値を渡す画面のときだけ) */
  xp?: { from: number; to: number };
}

/** GENESIS でカードを選んで強化できる場面なら、その種類を返す */
export function genesisCardMode(run: RunState): 'inject' | 'evolve' | null {
  const mid = run.intermission;
  if (run.act !== 2 || mid?.fromAct !== 2 || mid.step !== 'accepted' || !mid.remaining) return null;
  if (mid.relicId === 'genesis_rebuild') return 'inject';
  if (mid.relicId === 'genesis_evolve') return 'evolve';
  return null;
}

/** GENESIS で強化できるカード(デッキの並び順のまま) */
export function genesisCardCandidates(run: RunState): CardInstance[] {
  const mode = genesisCardMode(run);
  if (!mode) return [];
  return run.deck.filter((card) => mode === 'inject'
    ? !injectionIssue(card, 'defend')
    : card.level < 3 && getEvolutionBranches(card.defId, run.loadoutId).length > 0);
}

function evolutionChoices(run: RunState, card: CardInstance): CardInstance[] {
  return getEvolutionBranches(card.defId, run.loadoutId).map((branch) => ({ ...card, level: 3, branchId: branch.id }));
}

/** GENESIS で選んだカードの「今 → 強化後」。選べないカードなら null */
export function genesisCardPreview(run: RunState, uid: string | null | undefined): CardUpgradePreview | null {
  const mode = genesisCardMode(run);
  const before = uid ? genesisCardCandidates(run).find((card) => card.uid === uid) : undefined;
  if (!mode || !before) return null;
  if (mode === 'inject') return { mode, before, after: [{ ...before, injection: 'defend' }] };
  return { mode, before, after: evolutionChoices(run, before) };
}

/** 休憩マスで強化できるカード(呪い・妨害カードと Lv.3 は除く) */
export function restUpgradeCandidates(run: RunState): CardInstance[] {
  return run.deck.filter((card) => card.level < 3 && !getCardDefinition(card.defId).unplayable);
}

/** 休憩マスで選んだカードの「今 → 強化後」。実際の強化(applyRestAction)の結果から作る */
export function restUpgradePreview(run: RunState, uid: string | null | undefined): CardUpgradePreview | null {
  const before = uid ? restUpgradeCandidates(run).find((card) => card.uid === uid) : undefined;
  if (!before) return null;
  const result = applyRestAction(run, { type: 'upgrade', cardUid: before.uid }).run;
  const upgraded = result.deck.find((card) => card.uid === before.uid);
  if (!upgraded || upgraded.level === before.level) return null;
  const branches = result.pendingEvolutions.includes(before.uid) ? evolutionChoices(run, upgraded) : [];
  if (branches.length) return { mode: 'evolve', before, after: branches };
  return { mode: 'levelup', before, after: [upgraded] };
}

/** 経験値を渡せるカード(使えないカードは出さない。最終進化済みは出すが、ほかに渡せるカードがあれば選べない) */
export function battleXpCandidates(run: RunState): CardInstance[] {
  return run.deck.filter((card) => !getCardDefinition(card.defId).unplayable);
}

export type BattleXpTone = 'evolve' | 'levelup' | 'max' | 'xp';

function xpNote(preview: QuizXpPreview): { tone: BattleXpTone; text: string } {
  const exp = `EXP ${preview.currentXp}→${preview.nextXp}`;
  if (preview.isMaxed) return { tone: 'max', text: 'Lv.3 MAX(最大進化済)' };
  if (preview.willEvolve) return { tone: 'evolve', text: `選ぶと Lv.3 分岐進化！(${exp})` };
  if (preview.willLevelUp) return { tone: 'levelup', text: `選ぶと Lv.${preview.nextLevel} に強化！(${exp})` };
  return { tone: 'xp', text: exp };
}

/** 経験値を渡した結果(after)から「今 → 後」を作る */
function xpPreview(run: RunState, before: CardInstance, after: RunState): CardUpgradePreview | null {
  const card = after.deck.find((item) => item.uid === before.uid);
  if (!card) return null;
  const xp = { from: before.xp, to: card.xp };
  const branches = after.pendingEvolutions.includes(before.uid) ? evolutionChoices(run, card) : [];
  if (branches.length) return { mode: 'evolve', before, after: branches, xp };
  return { mode: card.level > before.level ? 'levelup' : 'xp', before, after: [card], xp };
}

/** 戦闘後に経験値を渡す画面で、カードの下に出す色付きの一言 */
export function battleXpNote(run: RunState, uid: string): { tone: BattleXpTone; text: string } {
  return xpNote(previewBattleXpReward(run, uid));
}

/** 戦闘後に経験値を渡したときの「今 → 後」。実際の処理(applyBattleXpReward)の結果から作る。選べないカードなら null */
export function battleXpPreview(run: RunState, uid: string | null | undefined): CardUpgradePreview | null {
  if (!uid || !run.pendingBattleXp) return null;
  const before = battleXpCandidates(run).find((card) => card.uid === uid);
  if (!before || previewBattleXpReward(run, uid).isMaxed) return null;
  return xpPreview(run, before, applyBattleXpReward(run, uid).run);
}

/** クイズの経験値は、デッキ全部が最終進化済みのときだけ最終進化済みのカードにも渡せる(applyQuizXpReward と同じ条件) */
function quizMaxedSelectable(run: RunState): boolean {
  return battleXpCandidates(run).every((card) => previewQuizXpReward(run, card.uid).isMaxed);
}

/** クイズ正解の経験値を渡すカードを選べるか */
export function canPickQuizXpCard(run: RunState, uid: string): boolean {
  const card = battleXpCandidates(run).find((item) => item.uid === uid);
  return Boolean(card) && (!previewQuizXpReward(run, uid).isMaxed || quizMaxedSelectable(run));
}

/** クイズ正解の経験値を渡す画面で、カードの下に出す色付きの一言 */
export function quizXpNote(run: RunState, uid: string): { tone: BattleXpTone; text: string } {
  return xpNote(previewQuizXpReward(run, uid));
}

/** クイズ正解の経験値を渡したときの「今 → 後」。実際の処理(applyQuizXpReward)の結果から作る。選べないカードなら null */
export function quizXpPreview(run: RunState, uid: string | null | undefined): CardUpgradePreview | null {
  if (!uid || !canPickQuizXpCard(run, uid)) return null;
  const before = battleXpCandidates(run).find((card) => card.uid === uid);
  return before ? xpPreview(run, before, applyQuizXpReward(run, uid).run) : null;
}
