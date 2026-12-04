// GENESIS の「再構築権限」「進化の特異点」で、強化するカードを選ぶ画面の表示用の判定。
// 選べるカードの条件は run.ts の applyGenesisCard と同じにする(画面に出したカードは必ず強化できる)。
// 強化後の見た目は、カードの定義から getCardStats で計算できる形(CardInstance)で返す。
import { getEvolutionBranches } from './cards';
import { injectionIssue } from './injections';
import type { CardInstance, RunState } from './types';

/** inject:防衛拡張を付与(再構築権限) / evolve:Lv.3 にして分岐進化を選ぶ(進化の特異点) */
export type GenesisCardMode = 'inject' | 'evolve';

export interface GenesisCardPreview {
  mode: GenesisCardMode;
  /** 今のカード */
  before: CardInstance;
  /** 強化後のカード。evolve のときは進化先の候補をすべて並べる */
  after: CardInstance[];
}

/** いまカードを選んで強化できる場面なら、その種類を返す */
export function genesisCardMode(run: RunState): GenesisCardMode | null {
  const mid = run.intermission;
  if (run.act !== 2 || mid?.fromAct !== 2 || mid.step !== 'accepted' || !mid.remaining) return null;
  if (mid.relicId === 'genesis_rebuild') return 'inject';
  if (mid.relicId === 'genesis_evolve') return 'evolve';
  return null;
}

/** 強化できるカード(デッキの並び順のまま) */
export function genesisCardCandidates(run: RunState): CardInstance[] {
  const mode = genesisCardMode(run);
  if (!mode) return [];
  return run.deck.filter((card) => mode === 'inject'
    ? !injectionIssue(card, 'defend')
    : card.level < 3 && getEvolutionBranches(card.defId, run.loadoutId).length > 0);
}

/** 選んだカードの「今 → 強化後」。選べないカードなら null */
export function genesisCardPreview(run: RunState, uid: string | null | undefined): GenesisCardPreview | null {
  const mode = genesisCardMode(run);
  const before = uid ? genesisCardCandidates(run).find((card) => card.uid === uid) : undefined;
  if (!mode || !before) return null;
  if (mode === 'inject') return { mode, before, after: [{ ...before, injection: 'defend' }] };
  return {
    mode,
    before,
    after: getEvolutionBranches(before.defId, run.loadoutId).map((branch) => ({ ...before, level: 3, branchId: branch.id })),
  };
}
