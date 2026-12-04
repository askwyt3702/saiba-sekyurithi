// カードを強化する画面(CardUpgradePicker)の表示用の判定。
// - GENESIS の「再構築権限」「進化の特異点」
// - 休憩マスの「カード即チューニング」
// 選べるカードの条件は、それぞれのルール(applyGenesisCard / applyRestAction)と同じにする(画面に出したカードは必ず強化できる)。
// 強化後の見た目は、カードの定義から getCardStats で計算できる形(CardInstance)で返す。
import { getCardDefinition } from './battle';
import { getEvolutionBranches } from './cards';
import { injectionIssue } from './injections';
import { applyRestAction } from './run';
import type { CardInstance, RunState } from './types';

/** inject:防衛拡張を付与 / levelup:次のレベルへ / evolve:Lv.3 にして分岐進化を選ぶ */
export type UpgradePreviewMode = 'inject' | 'levelup' | 'evolve';

export interface CardUpgradePreview {
  mode: UpgradePreviewMode;
  /** 今のカード */
  before: CardInstance;
  /** 強化後のカード。evolve のときは進化先の候補をすべて並べる */
  after: CardInstance[];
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
