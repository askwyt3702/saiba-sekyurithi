// カード定義を書くための部品。効果と説明文を同じ部品から作るので、数値と説明文がずれない。
// 例:stats(1, dmg(6), draw(1)) → { cost: 1, effects: [...], text: '6ダメージ＋1枚引く。' }
import type { CardAffiliation, CardBranch, CardDefinition, CardEffect, CardKind, CardRarity, CardStats } from './types';
export { withKeywords } from './keywords';
import { HOT_SWAP_DRAW_CAP, PROTOCOL_ATTACK_BONUS, PROTOCOL_LABEL, PROTOCOL_OVERRIDE_ATTACK_BONUS, type ProtocolMode } from './protocol';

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
/** ブルーのデコイシールドを1枚出す(decoy.ts) */
export const decoy = (hp: number): Part => part(`デコイ(HP${hp})を出す`, { type: 'deployDecoy', hp });
/** 毎ターン開始時にデコイを1枚出す(常駐) */
export const decoyEveryTurn = (hp: number): Part => part(`毎ターン開始時にデコイ(HP${hp})を出す`, { type: 'deployDecoy', hp, everyTurn: true });
export const repairDecoy = (amount: number): Part => part(`デコイのHPを${amount}回復`, { type: 'repairDecoy', amount });
/** 攪乱(常駐):妨害中の敵の数だけ、防御カードの FW が増える(infection.ts) */
export const disruptFw = (amount: number): Part => part(`常駐:ジャミングか脆弱がかかっている敵1体につき、防御カードのFW+${amount}`, { type: 'disruptionFw', amount });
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

// ---------- ウイルス工作員:自己増殖ワーム・ロジックボム(malware.ts) ----------

/** 使うたびに自分のコピーを捨て札に足す(コピーは戦闘中だけ) */
export const replicate = (): Part => part('自分のコピーを捨て札に1枚足す', { type: 'wormReplicate' });
/** 戦闘中のワームのカード1枚ごとのダメージ・FW */
export const wormScale = (perWorm: number, result: 'damage' | 'block', cap: number, all = false): Part =>
  part(result === 'block' ? `ワーム1枚につきFW${perWorm}(最大${cap})` : `ワーム1枚につき${all ? '敵全体に' : ''}${perWorm}ダメージ(最大${cap})`,
    { type: 'wormScale', perWorm, result, cap, target: all || result === 'block' ? 'all' : 'single' });
export const consumeWorms = (max: number, perWorm: number): Part =>
  part(`ワームのコピーを${max}枚まで消し、1枚につき${perWorm}ダメージ`, { type: 'consumeWorms', max, perWorm, target: 'single' });
export const wormEngine = (drawPerCopy: number, cap: number): Part =>
  part(`常駐:ワームのコピーが増えるたびに${drawPerCopy}枚引く(1ターン${cap}回まで)`, { type: 'wormEngine', draw: drawPerCopy });
/** 時限爆弾を仕掛ける */
export const bomb = (damage: number, timer: number, all = false): Part =>
  part(`${all ? '敵全体' : '敵1体'}に爆弾(${damage}ダメージ・残り${timer}T)`, { type: 'plantBomb', damage, timer, target: all ? 'all' : 'single' });
export const fuse = (amount: number, all = false): Part =>
  part(`${all ? '敵全体' : '敵1体'}の爆弾の残りターン−${amount}`, { type: 'tickBombs', amount, target: all ? 'all' : 'single' });
export const detonateBombs = (ratio: number): Part =>
  part(`敵1体の爆弾を今すぐすべて爆発させる${ratio < 1 ? `(威力${Math.round(ratio * 100)}%)` : ''}`, { type: 'detonateBombs', ratio, target: 'single' });
export const jamBombed = (amount: number): Part => part(`爆弾を持つ敵全員にジャミング${amount}T`, { type: 'jamBombed', amount });
export const bombFw = (perBomb: number, cap: number): Part => part(`場の爆弾1個につきFW${perBomb}(最大${cap})`, { type: 'bombScale', perBomb, cap });
export const chainBombs = (): Part => part('常駐:爆弾が爆発するたび、ほかの爆弾の残りターンも1減る', { type: 'chainBombs' });
/** 臨界起爆:このカードで倒れた敵のウイルスは、半分ではなく全部を残りの敵へ移す */
export const fullOutbreak = (): Part => part('(このカードで倒れた敵のウイルスは全量が残りの敵へ移る)', { type: 'fullOutbreak' });

// ---------- ブルー:脅威ハンティング(hunting.ts)・完全防御態勢 ----------

export const startHunting = (perHit: number, identifiedAt: number): Part =>
  part(`常駐:脅威ハンティング開始(デコイを殴った敵に痕跡+${perHit}。痕跡${identifiedAt}以上の敵は特定され、受けるダメージ1.5倍)`, { type: 'startHunting' });
export const trace = (amount: number, all = false): Part =>
  part(`ハンティング中:${all ? '敵全体' : '敵1体'}に痕跡+${amount}`, { type: 'trace', amount, target: all ? 'all' : 'single' });
export const ban = (perTrace: number): Part =>
  part(`(ハンティング中:特定済みの敵には痕跡×${perTrace}の追加ダメージを与え、痕跡を消す)`, { type: 'banTrace', perTrace, target: 'single' });
export const drawIfIdentified = (amount: number): Part =>
  part(`ハンティング中:特定済みの敵がいればさらに${amount}枚引く`, { type: 'drawIfIdentified', amount });
export const beacon = (amount: number): Part =>
  part(`ハンティング中:次にデコイを殴った敵に痕跡+${amount}`, { type: 'beaconTrace', amount });
export const retainFw = (ratio: number): Part =>
  part(`常駐:ターンが変わっても${ratio >= 1 ? 'FWがすべて' : 'FWの半分が'}残る`, { type: 'retainFw', ratio });

// ---------- レッド:権限昇格(privilege.ts) ----------

export const intrusion = (amount: number): Part => part(`侵入+${amount}`, { type: 'intrusion', amount });
export const bruteForce = (): Part => part('このターン、攻撃カードを使うたびに侵入がさらに+1', { type: 'bruteForce' });
export const doubleNextAttack = (tier: 'admin' | 'root'): Part =>
  part(`${tier === 'root' ? 'root時' : 'admin以上なら'}、次の攻撃カードの基本ダメージ2倍`, { type: 'doubleNextAttack', tier });
export const burnout = (ratio: number): Part => part(`常駐:HPを払うたび、払ったHPの${ratio}倍を次の攻撃に上乗せ`, { type: 'burnout', ratio });
export const privilegeShield = (): Part => part('このターンは検知されても権限が下がらない', { type: 'privilegeShield' });
/** 権限がその段階以上のときだけ働く効果 */
export const ifPrivilege = (tier: 'admin' | 'root', ...parts: Part[]): Part =>
  part(`${tier === 'root' ? 'root#なら' : 'admin#以上なら'}:${joinText(parts)}`, { type: 'ifPrivilege', tier, effects: parts.flatMap((p) => p.effects) });
/** ためた侵入をダメージに変える(全権掌握) */
export const consumeIntrusion = (perIntrusion: number, opt: { all?: boolean; keep?: boolean } = {}): Part =>
  part(`今の侵入1につき${opt.all ? '敵全体に' : ''}FW貫通${perIntrusion}ダメージ${opt.keep ? '(侵入は減らない)' : '(侵入はすべて使う)'}`,
    { type: 'consumeIntrusion', perIntrusion, target: opt.all ? 'all' : 'single', pierce: true, keep: opt.keep });
/** 先に攻撃カードを何枚か使っていれば、追加で引く */
export const drawAfterAttacks = (attacks: number, amount: number): Part =>
  part(`先に攻撃カードを${attacks}枚以上使っていれば、さらに${amount}枚引く`, { type: 'drawAfterAttacks', attacks, amount });
/** このターンに攻撃カードを使うたびに、このカードのコストが下がる */
export const costDownPerAttack = (amount = 1): Part =>
  part(`このターン攻撃カードを使うたびに、このカードのコスト−${amount}`, { type: 'costDownPerAttack', amount });
/** HP を払ったぶんだけ強くなる追加ダメージ */
export const missingHp = (perMissingHp: number, cap: number, pierce = true): Part =>
  part(`失ったHP1につき${pierce ? '貫通' : ''}+${perMissingHp}(最大${cap})`, { type: 'missingHpScaleDamage', perMissingHp, cap, target: 'single', pierce });
/** 与えたダメージの一部を回復・FWにするダメージ */
export const drainHit = (amount: number, opt: { heal?: number; block?: number; pierce?: boolean }): Part => {
  const tail = [
    opt.heal ? `与えたダメージの${Math.round(opt.heal * 100)}%分HP回復` : '',
    opt.block ? (opt.block === 1 ? '与えたダメージと同じだけFW' : `与えたダメージの${Math.round(opt.block * 100)}%分FW`) : '',
  ].filter(Boolean).join('＋');
  return part(`${opt.pierce ? 'FW貫通' : ''}${amount}ダメージ＋${tail}`,
    { type: 'drainDamage', amount, healRatio: opt.heal, blockRatio: opt.block, target: 'single', pierce: Boolean(opt.pierce) });
};

// ---------- 標準:プロトコル切替(protocol.ts) ----------

export const setProtocol = (mode: ProtocolMode): Part =>
  part(`先に${PROTOCOL_LABEL[mode]}モードへ切り替え`, { type: 'setProtocol', mode });
export const protocolCharge = (amount: number): Part =>
  part(`このターン、モードをあと${amount}回切り替えられる`, { type: 'protocolCharge', amount });
export const protocolOverride = (): Part =>
  part(`常駐:攻撃モードの上乗せが+${PROTOCOL_ATTACK_BONUS}から+${PROTOCOL_OVERRIDE_ATTACK_BONUS}になる`, { type: 'protocolOverride' });
export const daemonOverseer = (): Part =>
  part('常駐:解析モードのままターンを迎えると、「毎ターン〜」のFW・攻撃・ウイルス・ドローがもう1回働く', { type: 'daemonOverseer' });
export const hotSwap = (amount: number): Part =>
  part(`常駐:モードを切り替えるたびに${amount}枚引く(ホットスワップ系の合計で1ターン${HOT_SWAP_DRAW_CAP}枚まで)`, { type: 'hotSwap', amount });
/** 「攻撃モードなら:〜」。中の部品は対象を選ばない効果にする(FW・ドロー・次の攻撃など) */
export const inMode = (mode: ProtocolMode, ...parts: Part[]): Part =>
  part(`${PROTOCOL_LABEL[mode]}モードなら:${joinText(parts)}`, { type: 'ifProtocol', mode, effects: parts.flatMap((p) => p.effects) });
export const ifSwitched = (...parts: Part[]): Part =>
  part(`このターンに切り替えていれば:${joinText(parts)}`, { type: 'ifSwitched', effects: parts.flatMap((p) => p.effects) });
export const switchFw = (per: number, cap: number): Part =>
  part(`このターンに切り替えた回数1回につきFW${per}(最大${cap})`, { type: 'perSwitchFw', per, cap });

// ---------- 標準:カード調整 Phase 2(docs/deckbattle-standard-new-cards.md) ----------

const KIND_WORD = { attack: '攻撃', defense: '防御', utility: '補助' } as const;

/** 「防御モードなら:先に使った防御カード1枚につき+3(最大+12)」。追加ダメージで、使ったときのモードは問わない */
export const kindBonus = (kind: 'attack' | 'defense', mode: ProtocolMode, per: number, cap: number, opt: { all?: boolean; pierce?: boolean } = {}): Part =>
  part(`${PROTOCOL_LABEL[mode]}モードなら:先に使った${KIND_WORD[kind]}カード1枚につき${opt.all ? '敵全体に' : ''}${opt.pierce ? '貫通' : ''}+${per}(最大+${cap})`,
    { type: 'kindPlayedBonus', kind, mode, per, cap, target: opt.all ? 'all' : 'single', pierce: opt.pierce });
/** 追加ダメージ(弱点の1.5倍・「次の攻撃+N」は乗らない) */
export const bonusHit = (amount: number, opt: { all?: boolean; pierce?: boolean } = {}): Part =>
  part(`${opt.all ? '敵全体に' : ''}追加${opt.pierce ? '貫通' : ''}${amount}ダメージ`, { type: 'bonusDamage', amount, target: opt.all ? 'all' : 'single', pierce: opt.pierce });
/** 「3モード達成なら:〜」(このターンに攻撃・防御・解析の各モードでカードを1枚以上使っていれば。このカード自身は数えない) */
export const trinity = (...parts: Part[]): Part =>
  part(`3モード達成なら:${joinText(parts)}`, { type: 'ifTrinity', effects: parts.flatMap((p) => p.effects) });
/** 常駐:「防御モードで防御カードを3枚使うと(1ターン1回):〜」 */
export const modeTrigger = (mode: ProtocolMode, kind: 'attack' | 'defense' | 'utility', need: number, ...parts: Part[]): Part =>
  part(`常駐:${PROTOCOL_LABEL[mode]}モードで${KIND_WORD[kind]}カードを${need}枚使うと${joinText(parts)}(1ターン1回)`,
    { type: 'modeTrigger', mode, kind, need, effects: parts.flatMap((p) => p.effects) });
/** 次に使う常駐カード1枚のコスト軽減(重ねず大きい方。ターン終了で消える) */
export const installDiscount = (amount: number): Part => part(`次の常駐カード−${amount}EN`, { type: 'nextInstallDiscount', amount });
/** 使ったときのモードの効果を1つ働かせ、そのあと選んだ別のモードへ切り替える */
export const protocolShift = (by: Record<ProtocolMode, Part>): Part =>
  part(`攻撃モードなら${by.attack.text}／防御モードなら${by.defense.text}／解析モードなら${by.recon.text}。そのあと選んだ別のモードへ切り替える`,
    { type: 'protocolShift', attack: by.attack.effects, defense: by.defense.effects, recon: by.recon.effects });
// ---------- レッドの拡張(カード調整 Phase 3) ----------

/** 「このターン N ヒット以上なら:〜」(攻撃ヒット数は減らない) */
export const ifHits = (min: number, ...parts: Part[]): Part =>
  part(`このターン${min}ヒット以上なら:${joinText(parts)}`, { type: 'ifHits', min, effects: parts.flatMap((p) => p.effects) });
/** このターンの攻撃ヒット数×per の FW(最大 cap) */
export const hitsFw = (per: number, cap: number): Part =>
  part(`このターンのヒット数×${per}のFW(最大${cap})`, { type: 'hitsBlock', per, cap });
/** 常駐:攻撃ヒット数・カードで払った HP が per たまるごとに(1ターン max 回) */
export const counterTrigger = (counter: 'hits' | 'hpPaid', per: number, max: number, ...parts: Part[]): Part =>
  part(`常駐:${counter === 'hits' ? `攻撃が${per}ヒットするごとに` : `カードでHPを${per}払うごとに`}${joinText(parts)}(1ターン${max}回)`,
    { type: 'counterTrigger', counter, per, max, effects: parts.flatMap((p) => p.effects) });
/** 常駐の自動攻撃(敵全体。カードの攻撃ではないので、弱点・「次の攻撃+N」は乗らず、ヒット数にも数えない) */
export const autoStrike = (amount: number, pierce = false): Part =>
  part(`敵全体に${pierce ? '貫通' : ''}${amount}ダメージ`, { type: 'bonusDamage', amount, target: 'all', pierce });
/** このターンにカードで払った HP×per の追加ダメージ(最大 cap) */
export const hpPaidBonus = (per: number, cap: number, opt: { pierce?: boolean } = {}): Part =>
  part(`このターンに払ったHP1につき${opt.pierce ? '貫通' : ''}+${per}(最大+${cap})`, { type: 'hpPaidBonus', per, cap, target: 'single', pierce: opt.pierce });
/** このターンにカードで払った HP×per の FW(最大 cap) */
export const hpPaidFw = (per: number, cap: number): Part =>
  part(`払ったHP1につきFW${per}(最大${cap})`, { type: 'hpPaidBlock', per, cap });
/** 「攻撃前の敵HPが N% 以下なら:〜」 */
export const ifLow = (ratio: number, ...parts: Part[]): Part =>
  part(`攻撃前の敵HPが${Math.round(ratio * 100)}%以下なら:${joinText(parts)}`, { type: 'ifTargetLow', ratio, effects: parts.flatMap((p) => p.effects) });
/** 「この攻撃で倒したら:〜」(カード1枚につき1回) */
export const onKill = (...parts: Part[]): Part =>
  part(`この攻撃で倒したら:${joinText(parts)}`, { type: 'onKill', effects: parts.flatMap((p) => p.effects) });
/** 常駐:撃破・HP 半分の到達・弱った敵への攻撃に反応する(デス・チェインプロトコル) */
export const deathChain = (opt: { kill?: Part[]; half: Part[]; lowStrike?: { amount: number; max: number }; healCap?: number }): Part => {
  const texts = [
    opt.lowStrike ? `HP50%以下の敵に攻撃カードを使うたびその敵に追加貫通${opt.lowStrike.amount}(1ターン${opt.lowStrike.max}回)` : '',
    opt.kill?.length ? `攻撃カードで敵を倒すたび${joinText(opt.kill)}(1ターン2回${opt.healCap ? `。回復は1戦闘合計${opt.healCap}まで` : ''})` : '',
    `敵のHPを初めて50%以下にするたび${joinText(opt.half)}`,
  ].filter(Boolean);
  return part(`常駐:${texts.join('、')}`, {
    type: 'deathChain', kill: (opt.kill ?? []).flatMap((p) => p.effects), half: opt.half.flatMap((p) => p.effects),
    ...(opt.lowStrike ? { lowStrike: opt.lowStrike } : {}),
    ...(opt.healCap ? { healCap: opt.healCap } : {}),
  });
};
/** 撃破時の「残りの敵全体に N ダメージ」(常駐の自動攻撃) */
export const restStrike = (amount: number): Part =>
  part(`残りの敵全体に${amount}ダメージ`, { type: 'bonusDamage', amount, target: 'all' });
/** この進化先だけ1ターン1回(説明文の最後に「1ターン1回。」を付ける) */
export function oncePerTurn<T extends CardStats>(data: T): T {
  return { ...data, oncePerTurn: true, text: `${data.text}1ターン1回。` };
}

/** 敵全体に amount ダメージ+このカードで奪った FW の合計(1体 cap まで) */
export const stolenStrike = (amount: number, cap: number): Part =>
  part(`敵全体に${amount}ダメージ(奪ったFWの合計を追加・1体最大+${cap})`, { type: 'stolenFwStrike', amount, cap });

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
export const spread = (ratio?: number): Part => ratio === undefined
  ? part('対象のウイルスと同じ量を他の敵全員にも付ける', { type: 'spreadBurn' })
  : part(`対象のウイルスの${ratio === 0.5 ? '半分' : `${Math.round(ratio * 100)}%`}(切り上げ)を他の敵全員にも付ける`, { type: 'spreadBurn', ratio });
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
/** 部品の効果はそのままに、説明文だけ言い換える(読みやすさのために文を分けるとき) */
export const retext = (p: Part, text: string): Part => ({ text, effects: p.effects });
/** 効果を持たない説明文だけの部品 */
export const note = (text: string): Part => ({ text, effects: [] });
/** stats と同じだが、部品ごとに文を区切る(「A。B。C。」)(カード調整 Phase 3.1) */
export function sentences(cost: number, ...parts: Part[]): CardStats {
  return { cost, effects: parts.flatMap((p) => p.effects), text: `${parts.map((p) => p.text).join('。')}。` };
}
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
  // 説明文がすでに「〜1ターン1回。」で終わる段階(言い回しを変えた進化先)には重ねて付けない
  const once = <T extends CardStats>(s: T): T => (spec.oncePerTurn && !s.text.endsWith('1ターン1回。') ? { ...s, text: `${s.text}1ターン1回。` } : s);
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
