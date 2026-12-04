// カード定義を書くための部品。効果と説明文を同じ部品から作るので、数値と説明文がずれない。
// 例:stats(1, dmg(6), draw(1)) → { cost: 1, effects: [...], text: '6ダメージ＋1枚引く。' }
import type { CardAffiliation, CardBranch, CardDefinition, CardEffect, CardKind, CardRarity, CardStats } from './types';

/** 説明文の一部と、それに対応する効果 */
export interface Part {
  text: string;
  effects: CardEffect[];
}

const part = (text: string, ...effects: CardEffect[]): Part => ({ text, effects });

/** 説明文を自分で書く部品(決まった形に当てはまらないとき) */
export const custom = part;

// ---------- 攻撃 ----------

/** ダメージ。hits 回くり返す。all なら敵全体、pierce なら敵 FW を無視 */
export const dmg = (amount: number, opt: { hits?: number; all?: boolean; pierce?: boolean } = {}): Part => {
  const hits = opt.hits ?? 1;
  return part(
    `${opt.all ? '敵全体に' : ''}${opt.pierce ? 'FW貫通' : ''}${amount}ダメージ${hits > 1 ? `を${hits}回` : ''}`,
    { type: 'damage', amount, hits, target: opt.all ? 'all' : 'single', pierce: Boolean(opt.pierce) },
  );
};
/** 状態異常の敵へ追加ダメージ(直前の部品につなげて書く) */
export const ifDebuffed = (amount: number, all = false): Part =>
  part(`(${all ? '状態異常の敵には' : '状態異常なら'}さらに+${amount})`, { type: 'bonusIfDebuffed', amount, target: all ? 'all' : 'single' });
/** HP が半分以下の敵へ追加ダメージ(直前の部品につなげて書く) */
export const execute = (amount: number, all = false, pierce = false): Part =>
  part(`(HP半分以下の敵にはさらに+${amount})`, { type: 'executeDamage', amount, target: all ? 'all' : 'single', pierce });
export const afterAttacks = (attacks: number, amount: number, all = false): Part =>
  part(`先に攻撃カードを${attacks}枚以上使っていれば${all ? '敵全体に' : ''}追加${amount}`, { type: 'bonusAfterAttacks', attacks, amount, target: all ? 'all' : 'single' });
export const played = (perCard: number, result: 'damage' | 'block', all = false): Part =>
  part(result === 'block' ? `先行使用カード1枚につきFW${perCard}` : `先行使用カード1枚につき${all ? '敵全体に' : ''}${perCard}ダメージ`,
    { type: 'playedThisTurnScale', perCard, result, target: all ? 'all' : 'single' });
export const discard = (perCard: number, result: 'damage' | 'block', cap: number, all = false): Part =>
  part(result === 'block' ? `捨て札1枚につきFW${perCard}(最大${cap})` : `捨て札1枚につき${all ? '敵全体に' : ''}${perCard}ダメージ(最大${cap})`,
    { type: 'discardScale', perCard, result, cap, target: all ? 'all' : 'single' });
export const debuffScale = (perType: number, all = false, pierce = false): Part =>
  part(`${all ? '敵全体に' : ''}状態異常1種類につき${pierce ? '貫通' : ''}${perType}ダメージ`, { type: 'debuffScaleDamage', perType, target: all ? 'all' : 'single', pierce });
export const drain = (amount: number, healRatio: number): Part =>
  part(`${amount}ダメージ＋与えたダメージの${Math.round(healRatio * 100)}%分HP回復`, { type: 'drainDamage', amount, healRatio, target: 'single' });
/** 今の FW をダメージにする。consume なら使った FW は0になる */
export const bash = (opt: { multiplier: number; all?: boolean; cap?: number; consume?: boolean }): Part => {
  const { multiplier, all = false, cap, consume = false } = opt;
  const rate = multiplier === 1 ? 'その分' : `その${multiplier}倍`;
  const text = consume
    ? `FWをすべて使い、${all ? '敵全体に' : ''}${rate}のダメージ${cap ? `(最大${cap})` : ''}`
    : `${all ? '敵全体に' : ''}今のFW${multiplier === 0.5 ? 'の半分' : multiplier === 1 ? 'と同じ値' : `の${multiplier}倍`}のダメージ(FWは残る${cap ? `・最大${cap}` : ''})`;
  return part(text, { type: 'shieldBash', multiplier, cap, target: all ? 'all' : 'single', consume });
};
export const counterBurst = (multiplier: number): Part =>
  part(`現在の反撃×${multiplier}倍のダメージ(反撃は残る)`, { type: 'retaliateBurst', multiplier, target: 'single' });

// ---------- 防御・補助 ----------

export const fw = (amount: number): Part => part(`FW${amount}`, { type: 'block', amount });
export const draw = (amount: number): Part => part(`${amount}枚引く`, { type: 'draw', amount });
export const energy = (amount: number): Part => part(`帯域+${amount}`, { type: 'energy', amount });
export const nextAtk = (amount: number): Part => part(`次の攻撃+${amount}`, { type: 'nextAttackBonus', amount });
export const discount = (amount: number): Part => part(`次のカード−${amount}EN`, { type: 'nextCardDiscount', amount });
export const repeatNext = (): Part => part('次の攻撃カードを2回発動', { type: 'repeatNextAttack' });
export const heal = (amount: number): Part => part(`HP${amount}回復`, { type: 'heal', amount });
/** 自分の HP を払う(後ろの部品とは「／」でつなぐ) */
export const self = (amount: number): Part => part(`HP−${amount}`, { type: 'selfDamage', amount });
export const counter = (amount: number): Part => part(`反撃${amount}`, { type: 'retaliate', amount });
export const reflect = (ratio: number, cap: number): Part =>
  part(`今のFW${ratio === 0.5 ? 'の半分' : 'と同じ値'}を反撃に加える(最大${cap})`, { type: 'blockToRetaliate', ratio, cap });
export const steal = (all = false): Part =>
  part(`${all ? '敵全体' : '敵'}のFWを奪い取る`, { type: 'stripBlock', steal: true, target: all ? 'all' : 'single' });
export const clearBuff = (all = false): Part =>
  part(`${all ? '敵全体' : '敵1体'}の攻撃強化を解除`, { type: 'clearEnemyBuff', target: all ? 'all' : 'single' });
export const cleanse = (amount: number, per: { drawPer?: number; blockPer?: number } = {}): Part => {
  const reward = per.drawPer ? `(1種類ごとに${per.drawPer}枚引く)` : per.blockPer ? `(1種類ごとにFW${per.blockPer})` : '';
  return part(`デバフを${amount >= 9 ? '全部' : `${amount}種類`}浄化${reward}`, { type: 'cleanse', amount, ...per });
};
export const guard = (amount: number): Part => part(`次のデバフを${amount}回防ぐ`, { type: 'statusGuard', amount });
export const recover = (amount: number): Part =>
  part(`捨て札の最後の使用可能カード${amount}枚を手札へ戻す`, { type: 'recoverDiscard', amount });
export const daemonFw = (cap: number): Part =>
  part(`常駐合計値分のFW(最大${cap})`, { type: 'daemonScale', perBonus: 1, result: 'block', cap });
/** 次の自分のターンの始めに得るもの */
export const later = (next: { block?: number; draw?: number; energy?: number }): Part => {
  const items = [next.block ? `FW${next.block}` : '', next.energy ? `帯域+${next.energy}` : '', next.draw ? `${next.draw}枚引く` : ''].filter(Boolean);
  return part(`次のターン開始時に${items.join('と')}`, { type: 'nextTurn', ...next });
};

// ---------- 状態異常 ----------

/** 脆弱・ジャミング:対象を選ぶカードではその敵、選ばないカードでは敵全体 */
export const vuln = (amount: number): Part => part(`脆弱${amount}T`, { type: 'vulnerable', amount });
export const vulnAll = (amount: number): Part => part(`敵全体に脆弱${amount}T`, { type: 'vulnerable', amount });
export const vulnOne = (amount: number): Part => part(`敵1体に脆弱${amount}T`, { type: 'targetVulnerable', amount });
export const jam = (amount: number): Part => part(`ジャミング${amount}T`, { type: 'jam', amount });
export const jamAll = (amount: number): Part => part(`敵全体にジャミング${amount}T`, { type: 'jam', amount });
export const jamOne = (amount: number): Part => part(`敵1体にジャミング${amount}T`, { type: 'targetJam', amount });
export const virus = (amount: number): Part => part(`ウイルス${amount}`, { type: 'burn', amount });
export const virusOne = (amount: number): Part => part(`敵1体にウイルス${amount}`, { type: 'burn', amount });
export const virusAll = (amount: number): Part => part(`敵全体にウイルス${amount}`, { type: 'burnAll', amount });
export const detonate = (multiplier = 1, all = false): Part => {
  const text = all
    ? multiplier === 1 ? '全体のウイルスを即時発動' : `全体のウイルス×${multiplier}倍を即時発動`
    : multiplier === 1 ? 'ウイルスを即時発動' : `ウイルスの${multiplier}倍ダメージを即時発動`;
  return part(text, { type: 'triggerBurn', multiplier, target: all ? 'all' : 'single' });
};
export const spread = (): Part => part('対象のウイルスと同じ量を他の敵全員にも付ける', { type: 'spreadBurn' });
export const multiplyVirus = (multiplier: number, cap: number, all = false): Part =>
  part(`${all ? '敵全体' : '敵1体'}のウイルスを${multiplier}倍(増加最大${cap})`, { type: 'multiplyBurn', multiplier, cap, target: all ? 'all' : 'single' });

// ---------- 常駐(戦闘中ずっと続く) ----------

const PERSIST_TEXT = {
  turnBlock: (n: number) => `毎ターンFW+${n}`,
  turnDraw: (n: number) => `毎ターンドロー+${n}`,
  turnEnergy: (n: number) => `毎ターン帯域+${n}`,
  turnAttackBonus: (n: number) => `毎ターン攻撃+${n}`,
  turnRetaliate: (n: number) => `毎ターン反撃+${n}`,
  turnBurnAll: (n: number) => `毎ターン敵全体にウイルス+${n}`,
} as const;
export const persist = (stat: keyof typeof PERSIST_TEXT, amount: number): Part =>
  part(PERSIST_TEXT[stat](amount), { type: 'persistent', stat, amount });

// ---------- カード ----------

function joinText(parts: Part[]): string {
  return parts.reduce((text, current, i) => {
    if (i === 0) return current.text;
    if (current.text.startsWith('(')) return text + current.text;
    return text + (parts[i - 1].effects[0]?.type === 'selfDamage' ? '／' : '＋') + current.text;
  }, '');
}

/** あるレベル(または進化先)の性能 */
export function stats(cost: number, ...parts: Part[]): CardStats {
  return { cost, effects: parts.flatMap((p) => p.effects), text: `${joinText(parts)}。` };
}

/** 常駐カード:使うと戦闘中ずっと効き、捨て札に戻らない */
export function install(cost: number, ...parts: Part[]): CardStats {
  const base = stats(cost, ...parts);
  return { ...base, exhaust: true, text: `${base.text}戦闘中1回。` };
}

export const branch = (id: string, name: string, data: CardStats): CardBranch => ({ id, name, ...data });

export interface CardSpec {
  id: string;
  name: string;
  kind: CardKind;
  rarity: CardRarity;
  affiliation: CardAffiliation;
  lore: string;
  /** 同じターンに1回しか使えない(説明文の最後に「1ターン1回。」を付ける) */
  oncePerTurn?: boolean;
  l1: CardStats;
  l2: CardStats;
  branches: CardBranch[];
}

export function card(spec: CardSpec): CardDefinition {
  const once = <T extends CardStats>(s: T): T => (spec.oncePerTurn ? { ...s, text: `${s.text}1ターン1回。` } : s);
  return {
    id: spec.id,
    name: spec.name,
    kind: spec.kind,
    rarity: spec.rarity,
    affiliation: spec.affiliation,
    ...(spec.oncePerTurn ? { oncePerTurn: true } : {}),
    lore: spec.lore,
    levels: { 1: once(spec.l1), 2: once(spec.l2) },
    branches: spec.branches.map(once),
  };
}

/** 定義の一覧を ID をキーにした表にする */
export function cardTable(defs: CardDefinition[]): Record<string, CardDefinition> {
  return Object.fromEntries(defs.map((def) => [def.id, def]));
}
