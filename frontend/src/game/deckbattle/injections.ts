import { CARD_DEFINITIONS, getCardKind } from './cards';
import { nextRandom } from './rng';
import type { CardInstance, RunState } from './types';

export const INJECTIONS = {
  fast: ['高速処理', 'コスト−1（最低0）。0ENになった場合はターン中1回まで', 'rare'],
  amplify: ['増幅処理', '直接攻撃ダメージ+25%', 'common'],
  defend: ['防衛拡張', '使用時にFW+3', 'common'],
  retrieve: ['データ回収', '使用時に1枚引く（各ターン、個体ごとに1回）', 'common'],
  repair: ['自己修復', '戦闘中の初回使用時にHP+2', 'common'],
  force: ['強制実行', '初期手札に優先して加える', 'common'],
  recurse: ['再帰処理', '戦闘中の初回使用時に基本効果を追加で1回発動', 'rare'],
  overload: ['過負荷処理', '直接攻撃・FW・回復を+50%。使用後は戦闘中廃棄', 'uncommon'],
  delay: ['遅延実行', '戦闘中の初回使用後、次のターンに帯域+1', 'uncommon'],
  expose: ['脆弱性注入', '攻撃後に、対象へ脆弱を1ターン付与', 'uncommon'],
  residual: ['防衛残留', 'ターン終了時、手札にあればFW+2（同効果は1回）', 'common'],
  retain: ['キャッシュ保持', 'ターン終了時に手札に残る', 'uncommon'],
} as const;

export type InjectionId = keyof typeof INJECTIONS;
export const SHOP_INJECTION_COST = 2;

export function injectionIssue(card: CardInstance, id: InjectionId): string | undefined {
  const def = CARD_DEFINITIONS[card.defId];
  if (card.injection) return '改造済み';
  if (!def || def.unplayable) return '改造できないカード';
  const variants = [...Object.values(def.levels), ...def.branches];
  const dealsBaseDamage = (type: string) => type === 'damage' || type === 'fwBurst' || type === 'statusBurst';
  if ((id === 'amplify' || id === 'expose') && getCardKind(card) !== 'attack') return '攻撃カード専用';
  if (id === 'amplify' && !variants.some((stats) => stats.effects.some((effect) => dealsBaseDamage(effect.type)))) {
    return '直接ダメージ効果が必要';
  }
  if (id === 'overload' && !variants.some((stats) => stats.effects.some((effect) =>
    dealsBaseDamage(effect.type) || effect.type === 'block' || effect.type === 'heal'))) return '直接攻撃・FW・回復のいずれかが必要';
}

export function pickInjection(run: RunState, seed: number): InjectionId | undefined {
  const pool = (Object.keys(INJECTIONS) as InjectionId[]).flatMap((id) => {
    if (!run.deck.some((card) => !injectionIssue(card, id))) return [];
    const rarity = INJECTIONS[id][2];
    const weight = rarity === 'common' ? 5 : rarity === 'uncommon' ? 2 : run.act === 2 ? 2 : 1;
    return Array<InjectionId>(weight).fill(id);
  });
  return pool[Math.floor(nextRandom(seed).value * pool.length)];
}

export function injectCard(run: RunState, uid: string, id: InjectionId): RunState {
  if (run.status !== 'playing') return run;
  const card = run.deck.find((item) => item.uid === uid);
  if (!card || !Object.hasOwn(INJECTIONS, id) || injectionIssue(card, id)) return run;
  return { ...run, deck: run.deck.map((item) => item.uid === uid ? { ...item, injection: id } : item) };
}
