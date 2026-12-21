import { ACT3_PATTERNS, ADAPT_CAP, ADAPT_REDUCTION, PHOENIX_REVIVE_RATIO, act3Intent, adaptSource, archiveGuards, type DamageSource } from './act3Elites';
import { ACT2_PATTERNS, CHRONOS_STABILITY, PARASITE_ABSORB, PARASITE_CAP, REPLICA_MERGE_ATTACK, REPLICA_MERGE_ATTACK_CAP, REPLICA_MERGE_HEAL, REFLECTION_CAP, REFLECTION_RATE, act2Intent, reduceStability, replicas, usedCardKinds, withdrawReplica } from './act2Elites';
import { BREAKER_ARMOR, BREAKER_REDUCTION, BREAKER_REPAIR, ELITE_PATTERNS, HIVE_FW, HIVE_HEAL, OVERDRIVE_START_GAUGE, TRAPPER_ATTACK_FW, TRAPPER_FW_LOSS, TRAPPER_NOISE, TRAP_LABEL, eliteChoice, eliteIntent, eliteRoll, eliteTrap } from './act1Elites';
// 戦闘のルール(docs/deckbattle-plan-v0.3.md の4章・7章・8章)。
// すべて「今の状態を受け取って、新しい状態を返す」純粋な関数。画面からもテストからも同じように呼ぶ。
import { CARD_DEFINITIONS, getCardKind } from './cards';
import { ENEMY_DEFINITIONS } from './enemies';
import { INJECTIONS, type InjectionId } from './injections';
import { exhaustsOnPlay, hasKeyword } from './keywords';
import { addStatus, STATUSES, type StatusId } from './statuses';
import { emptyCombat } from './operationReport';
import { emptyBattleFeats, noteBeastCrimson, noteDetonationKills, noteEnemyDamage, noteHpLoss, notePeaks, noteProtocolUsed } from './achievementTracking';
import { addIntrusion, demotePrivilege, hasPrivilege, PRIVILEGE_PROMPT, privilegeAttackBonus, privilegeGain, privilegeTier } from './privilege';
import { decoyTrapDamage, deployDecoy, hitDecoy, HONEYPOT_KIT_DECOY_HP, repairDecoys } from './decoy';
import { addVirus, disruptionFw, isDisrupted, outbreakSpread } from './infection';
import { detonateAllBombs, isWormCopy, plantBomb, tickBombs, WORM_COPY_CAP, WORM_COPY_PREFIX, WORM_ENGINE_DRAW_CAP, wormScaleValue } from './malware';
import { addTrace, banDamage, isIdentified, TRACE_PER_DECOY_HIT } from './hunting';
import type { BlueReward } from './types';
import { HOT_SWAP_DRAW_CAP, PROTOCOL_DEFENSE_FW, PROTOCOL_FREE_SWITCHES, PROTOCOL_LABEL, PROTOCOL_MODES, PROTOCOL_RECON_DRAW_CAP, PROTOCOL_START_MODE, protocolAttackBonus, type ProtocolMode } from './protocol';
import { ADAPTIVE_FILTER_FW, AUTO_SCRAPER_ATTACK_BONUS, ECHO_OVERCLOCK_HP, RELIC_DEFINITIONS, THERMAL_CORE_BURN, THORN_DAEMON_RETALIATE } from './relics';
import {
  BEAST_ID, BEAST_STATS, beastAction, beastAdaptScale, beastEnrage, beastFwKeep, beastMaxHp, beastRegen, beastState, learnBeast,
  nextBeastPhase, trackBeastCard,
} from './forbiddenRoot';
import { ACT_ENEMY_SCALE, getSecurityScale } from './roguelike';
import { shuffled } from './rng';
import { TOOL_DEFINITIONS } from './tools';
import type {
  Act,
  BattleLogActor,
  BattleState,
  BattleSnapshot,
  CardDefinition,
  CardEffect,
  DeathChainState,
  CardInstance,
  CardKind,
  CardStats,
  EnemyActionEvent,
  EnemyActionKind,
  EnemyMove,
  EnemyState,
  PlayerState,
  RelicId,
  ToolId,
} from './types';

// ---------- 設定(4章) ----------
export const ENERGY_PER_TURN = 3;
export const DRAW_PER_TURN = 5;
export const MAX_HAND_SIZE = 10;
export const BURN_TURNS = 3;

// ---------- カードの性能 ----------

export function getCardDefinition(defId: string): CardDefinition {
  const def = CARD_DEFINITIONS[defId];
  if (!def) throw new Error(`unknown card: ${defId}`);
  return def;
}

/** カード1枚の今の性能(レベルと進化先で決まる) */
export function getCardStats(card: CardInstance): CardStats & { name: string } {
  const stats = getBaseCardStats(card);
  const id = card.injection;
  if (!id || !INJECTIONS[id]) return stats;
  const effects = stats.effects.map((effect): CardEffect => {
    if ((effect.type === 'damage' || effect.type === 'drainDamage') && (id === 'amplify' || id === 'overload')) {
      return { ...effect, amount: Math.ceil(effect.amount * (id === 'amplify' ? 1.25 : 1.5)) };
    }
    if ((effect.type === 'fwBurst' || effect.type === 'statusBurst') && (id === 'amplify' || id === 'overload')) {
      return { ...effect, base: Math.ceil(effect.base * (id === 'amplify' ? 1.25 : 1.5)) };
    }
    if (id === 'overload' && (effect.type === 'block' || effect.type === 'heal')) {
      return { ...effect, amount: Math.ceil(effect.amount * 1.5) };
    }
    return effect;
  });
  return { ...stats, cost: Math.max(0, stats.cost - Number(id === 'fast')), effects,
    text: `${stats.text} / ◆ ${INJECTIONS[id][0]} · ${INJECTIONS[id][1]}` };
}

function getBaseCardStats(card: CardInstance): CardStats & { name: string } {
  const def = getCardDefinition(card.defId);
  if (card.level === 3) {
    const branch = def.branches.find((b) => b.id === card.branchId);
    if (branch) return { ...branch, name: branch.name };
    // 進化先がまだ選ばれていなければ Lv.2 の性能で動く
    return { ...def.levels[2], name: def.name };
  }
  return { ...def.levels[card.level], name: def.name };
}

export { getCardKind };

/** 戦闘中ずっと効く常駐の効果(「次の常駐カード−1EN」の対象を、カード名ではなく効果で決めるため) */
const INSTALL_EFFECT_TYPES: ReadonlySet<CardEffect['type']> = new Set<CardEffect['type']>([
  'persistent', 'daemonOverseer', 'hotSwap', 'protocolOverride', 'wormEngine', 'chainBombs', 'startHunting', 'retainFw', 'burnout', 'blueInstall',
  'disruptionFw', 'modeTrigger', 'counterTrigger', 'deathChain',
]);

/** デス・チェインプロトコル:撃破時の効果は、設置したカード1枚につき1ターンにこの回数まで */
export const DEATH_CHAIN_KILL_CAP = 2;

/** 常駐カードか(使うと戦闘中ずっと効き、捨て札に戻らない「戦闘中1回」のカード) */
export function isInstallCard(stats: Pick<CardStats, 'effects' | 'exhaust'>): boolean {
  return Boolean(stats.exhaust) && stats.effects.some((e) =>
    INSTALL_EFFECT_TYPES.has(e.type) || (e.type === 'deployDecoy' && Boolean(e.everyTurn)));
}

/** 今のモードで働く「〜モードなら:」の中の効果も含めた、カードの効果の一覧 */
function activeEffects(effects: readonly CardEffect[], mode: ProtocolMode | undefined): CardEffect[] {
  return effects.flatMap((e) => e.type === 'ifProtocol' && e.mode === mode ? [e, ...activeEffects(e.effects, mode)] : [e]);
}

/**
 * 対象の敵を選ぶ必要があるカードか(1体を狙うダメージ・ウイルス等を含む)。
 * state を渡すと、今のモードで働く「〜モードなら:敵1体に〜」も数える(モードが合わないときは対象を選ばせない)
 */
export function cardNeedsTarget(stats: Pick<CardStats, 'effects'>, state?: Pick<BattleState, 'player'>): boolean {
  const effects = state ? activeEffects(stats.effects, state.player.protocol) : stats.effects;
  return effects.some(
    (e) =>
      ((e.type === 'damage' ||
        e.type === 'shieldBash' ||
        e.type === 'fwBurst' ||
        e.type === 'statusBurst' ||
        e.type === 'stripBlock' ||
        e.type === 'bonusIfDebuffed' ||
        e.type === 'triggerBurn' ||
        e.type === 'consumeHeat' ||
        e.type === 'bonusAfterAttacks' ||
        e.type === 'bonusAtPrivilege' ||
        e.type === 'handScaleDamage' ||
        e.type === 'clearEnemyBuff' ||
        e.type === 'multiplyBurn' ||
        e.type === 'debuffScaleDamage' ||
        e.type === 'retaliateBurst' ||
        e.type === 'missingHpScaleDamage' ||
        e.type === 'drainDamage' ||
        e.type === 'playedThisTurnScale' ||
        e.type === 'daemonScale' ||
        e.type === 'discardScale' ||
        e.type === 'wormScale' ||
        e.type === 'consumeWorms' ||
        e.type === 'plantBomb' ||
        e.type === 'tickBombs' ||
        e.type === 'detonateBombs' ||
        e.type === 'trace' ||
        e.type === 'banTrace' ||
        e.type === 'executeDamage' ||
        e.type === 'kindPlayedBonus' ||
        e.type === 'bonusDamage') &&
        e.target === 'single') ||
      e.type === 'burn' || e.type === 'targetJam' || e.type === 'targetVulnerable' || e.type === 'spreadBurn',
  );
}

export function hasReachedCardTurnLimit(state: BattleState, card: CardInstance): boolean {
  const def = getCardDefinition(card.defId);
  const stats = getCardStats(card);
  const limited = def.oncePerTurn || stats.oncePerTurn || (card.injection === 'fast' && stats.cost === 0);
  return Boolean(limited && state.playedThisTurn?.includes(card.uid));
}

/** 「次のカード−1EN」を考えた、今このカードを使うのに必要な帯域 */
function getCostBeforeDomain(state: BattleState, uid: string): number {
  const card = state.cards[uid];
  const firstCardDiscount = state.relics.includes('echo_analysis') && !state.playedThisTurn?.length ? 1 : 0;
  // 呪い「破損コード」:手札にある間、毎ターン最初に使うカードのコスト+1
  const corrupted = !state.playedThisTurn?.length && hasInHand(state, 'corrupt_code') ? 1 : 0;
  const stats = getCardStats(card);
  // プロセス事前解析:「次の常駐カード−NEN」は常駐カードにだけ効く
  const installDiscount = isInstallCard(stats) ? state.modifiers.nextInstallDiscount ?? 0 : 0;
  return Math.max(0, stats.cost - state.modifiers.nextCardDiscount - installDiscount - firstCardDiscount) +
    (state.player.conditions?.lockout?.amount ?? 0) + corrupted;
}

export function getPlayCost(state: BattleState, uid: string): number {
  const cost = getCostBeforeDomain(state, uid);
  return state.domain?.kind === 'compression' && !state.domain.discountUsed && getCardStats(state.cards[uid]).cost > 0 ? Math.max(0, cost - 1) : cost;
}

function domainBonus(state: BattleState, key: 'fwBasis' | 'attackBasis', amount: number, cap: number): number {
  if (state.domain?.kind !== 'reversal') return 0;
  const previous = state.domain[key] ?? 0;
  const next = previous + amount;
  state.domain[key] = next;
  return Math.min(cap, Math.floor(next / 5)) - Math.min(cap, Math.floor(previous / 5));
}

// ---------- 敵 ----------

function currentPattern(enemy: EnemyState): EnemyMove[] {
  const def = ENEMY_DEFINITIONS[enemy.defId];
  if (enemy.phase === 3 && def.phase3) return def.phase3.pattern;
  return enemy.phase === 2 && def.phase2 ? def.phase2.pattern : def.pattern;
}

/** カードが指定した敵の弱点を突くか判定する(画面表示とダメージ計算で共通利用) */
export function doesCardHitWeakness(stats: Pick<CardStats, 'effects'>, enemy: Pick<EnemyState, 'weakness'>): boolean {
  if (enemy.weakness === 'burn' && stats.effects.some((x) => x.type === 'burn' || x.type === 'burnAll')) {
    return stats.effects.some((e) => e.type === 'damage' || e.type === 'drainDamage');
  }
  // 弱点の1.5倍は普通のダメージ(と吸収)だけにかかる。状態異常の数や失ったHPで増えるダメージにはかからないので、弱点の表示にも含めない
  return stats.effects.some((e) => {
    if (e.type !== 'damage' && e.type !== 'drainDamage') return false;
    if (enemy.weakness === 'pierce') return Boolean(e.pierce);
    if (enemy.weakness === 'multi') return 'hits' in e && (e.hits ?? 1) >= 2;
    if (enemy.weakness === 'all') return e.target === 'all';
    if (enemy.weakness === 'burn') return stats.effects.some((x) => x.type === 'burn' || x.type === 'burnAll');
    return false;
  });
}

/** 敵が次のターンに行う行動(予告)。攻撃力の上乗せ・ジャミングも反映した値 */
export function getEnemyIntent(enemy: EnemyState, enemies: readonly EnemyState[] = [], state?: BattleState): EnemyMove {
  if (enemy.beast) {
    const move = beastAction(enemy);
    if (move.amount) return { type: 'attack', amount: move.amount, hits: move.hits };
    if (move.block) return { type: 'block', amount: move.block };
    if (move.pollution) return { type: 'pollute', count: move.pollution, destination: 'discard' };
    if (move.energy) return { type: 'detect', amount: 1 + Number(enemy.beast.level >= 3) };
    return { type: 'status', id: move.statuses?.[0] ?? 'tracking', amount: 1, turns: 2 };
  }
  const pattern = currentPattern(enemy);
  const kinds = enemy.defId === 'mirror_daemon' && state ? usedCardKinds(state, CARD_DEFINITIONS) : [];
  const move = act3Intent(enemy, enemies, state) ?? act2Intent(enemy, enemies, kinds) ?? eliteIntent(enemy, enemies) ?? pattern[enemy.moveIndex % pattern.length];
  const factor = enemy.jammed && enemy.jammed > 0 ? 0.7 : 1;
  // ACTによる倍率は行動の元の値にだけかける(強化・高難度の上乗せはそのまま足す)
  const base = (amount: number) => Math.round(amount * (enemy.attackScale ?? 1));
  if (move.type === 'watch') {
    return { ...move, amount: Math.floor((base(move.amount) + enemy.attackBonus + enemy.securityBonus) * factor),
      extra: Math.floor(base(move.extra) * factor) };
  }
  if (move.type === 'attack' || move.type === 'mirror') {
    // 高難度の上乗せは連撃の各ヒットに分配する。
    const gauge = enemy.defId === 'overdrive' && enemy.act1Elite?.gauge !== 6 ? enemy.act1Elite?.gauge ?? 0 : 0;
    const security = Math.ceil(enemy.securityBonus / (move.type === 'attack' ? move.hits ?? 1 : 1));
    const domainFactor = enemy.defId === 'null_overseer' && state?.domain?.kind === 'stasis' ? .75 : 1;
    const amount = base(move.amount);
    return { ...move, amount: Math.floor((amount + enemy.attackBonus + security + (gauge >= 5 ? 2 : Number(gauge >= 3))) * factor * domainFactor) };
  }
  if ((move.type === 'status' || move.type === 'detect') && move.damage) {
    return { ...move, damage: Math.floor((base(move.damage) + enemy.attackBonus + enemy.securityBonus) * factor) };
  }
  if (move.type === 'swarm' || move.type === 'pollutionStrike') {
    const added = move.type === 'swarm'
      ? 2 * enemies.filter(ally => ally.uid !== enemy.uid && ally.hp > 0).length
      : state?.generatedPollution ?? 0;
    return { ...move, amount: Math.floor((base(move.amount) + enemy.attackBonus + enemy.securityBonus) * factor) + added };
  }
  if (move.type === 'blockAttack') {
    return { ...move, amount: Math.floor((base(move.amount) + enemy.attackBonus + enemy.securityBonus) * factor) };
  }
  return move;
}

/** 条件で行動が変わる敵(WATCHER・MIRROR 系)が、今ターンを終えたらどう動くか。画面の予告と実際の行動で同じ判定を使う */
export type ConditionalPrediction =
  | { kind: 'watch'; played: number; threshold: number; triggers: boolean }
  | { kind: 'mirror'; attacks: number; defenses: number; enemyBlocks: boolean };

export function predictConditionalMove(state: BattleState, move: EnemyMove): ConditionalPrediction | null {
  if (move.type === 'watch') {
    const played = state.playedThisTurn?.length ?? 0;
    return { kind: 'watch', played, threshold: move.threshold, triggers: played >= move.threshold };
  }
  if (move.type === 'mirror') {
    const attacks = state.attacksThisTurn ?? 0;
    const defenses = state.playedThisTurn?.filter((uid) => state.cards[uid] && getCardKind(state.cards[uid]) === 'defense').length ?? 0;
    // 攻撃カードが防御カードより多いと FW、それ以外は攻撃
    return { kind: 'mirror', attacks, defenses, enemyBlocks: attacks > defenses };
  }
  return null;
}

export function livingEnemies(state: BattleState): EnemyState[] {
  return state.enemies.filter((e) => e.hp > 0);
}

// ---------- 戦闘の作成 ----------

export interface CreateBattleOptions {
  deck: CardInstance[];
  playerHp: number;
  playerMaxHp: number;
  enemyIds: string[];
  seed: number;
  relics?: RelicId[];
  tools?: ToolId[];
  securityLevel?: number;
  /** 今のACT。ACT_ENEMY_SCALE で敵の最大HPと攻撃を強くする(省略時は ACT 1) */
  act?: Act;
  /** true のとき開始時の山札をデッキ順のまま使う(チュートリアル1戦目の段階ドロー調整用) */
  preserveDeckOrder?: boolean;
  backupUsed?: boolean;
  genesisBackupUsed?: boolean;
}

export function createBattle({
  deck,
  playerHp,
  playerMaxHp,
  enemyIds,
  seed,
  relics = [],
  tools = [],
  securityLevel = 0,
  act,
  preserveDeckOrder = false,
  backupUsed = false,
  genesisBackupUsed = false,
}: CreateBattleOptions): BattleState {
  const seen: Record<string, number> = {};
  const total = (id: string) => enemyIds.filter((x) => x === id).length;
  const sec = getSecurityScale(securityLevel);
  const enemies: EnemyState[] = enemyIds.map((id, index) => {
    const def = ENEMY_DEFINITIONS[id];
    if (!def) throw new Error(`unknown enemy: ${id}`);
    // 同じ敵が2体いるときは、1ターンずつずらして動かす(8章)
    const offset = seen[id] ?? 0;
    seen[id] = offset + 1;
    // ACTを渡さない呼び出し(テストなど)は、敵の定義の値そのまま。ランの戦闘は必ずACTを渡す
    const scale = act ? ACT_ENEMY_SCALE[act] ?? ACT_ENEMY_SCALE[1] : { hp: 1, attack: 1 };
    // ACTの倍率をかけたあとに、高難度の倍率を重ねる
    let maxHp = Math.round(Math.round(def.maxHp * scale.hp) * sec.enemyHp);
    let securityBonus = sec.attackBonus;
    if (def.phase2) {
      maxHp = Math.round(maxHp * sec.bossHp);
      securityBonus += sec.bossAttackBonus;
    }
    if (id === BEAST_ID) {
      maxHp = beastMaxHp(securityLevel);
      securityBonus = 0;
    }
    // BEAST は高難度の強さを beastState で決めるので、高難度の攻撃倍率はかけない
    const attackScale = scale.attack * (id === BEAST_ID ? 1 : sec.enemyAttack);
    return {
      uid: `e${index + 1}`,
      defId: id,
      name: total(id) > 1 ? `${def.name} ${String.fromCharCode(65 + offset)}` : def.name,
      icon: def.icon,
      hp: maxHp,
      maxHp,
      block: id === BEAST_ID ? BEAST_STATS.startFw : 0,
      beast: id === BEAST_ID ? beastState(securityLevel) : undefined,
      act3Elite: act === 3 && ACT3_PATTERNS[id] ? { step: offset } : undefined,
      act2Elite: act === 2 && ACT2_PATTERNS[id]
        ? { step: offset, rng: eliteRoll((seed ^ Math.imul(index + 1, 2654435761)) >>> 0) } : undefined,
      act1Elite: ELITE_PATTERNS[id] && (id !== 'zero_trust_gate' || act === 1)
        ? { step: offset, rng: eliteRoll((seed ^ Math.imul(index + 1, 2654435761)) >>> 0), gauge: id === 'overdrive' ? OVERDRIVE_START_GAUGE : 0, armor: id === 'breaker' ? BREAKER_ARMOR : 0 }
        : undefined,
      weakness: def.weakness,
      attackBonus: 0,
      securityBonus,
      attackScale: attackScale === 1 ? undefined : attackScale,
      moveIndex: offset % def.pattern.length,
      phase: 1,
      vulnerable: relics.includes('weak_scanner') ? 2 : undefined,
    };
  });
  const cards: Record<string, CardInstance> = {};
  for (const card of deck) cards[card.uid] = { ...card };
  const { items: drawPile, state: rngState } = preserveDeckOrder
    ? { items: deck.map((c) => c.uid), state: (seed >>> 0) || 1 }
    : shuffled(deck.map((c) => c.uid), seed);
  const discard: string[] = [];
  let nextUid = 1;
  for (let i = 0; i < sec.noise; i++) {
    const noiseUid = `n${nextUid++}`;
    cards[noiseUid] = { uid: noiseUid, defId: 'noise', level: 1, xp: 0 };
    discard.push(noiseUid);
  }
  if (relics.includes('echo_analysis')) {
    const uid = `n${nextUid++}`;
    cards[uid] = { uid, defId: 'noise', level: 1, xp: 0 };
    drawPile.unshift(uid);
  }
  // ブート(キーワード)と強制実行(改造)のカードは、最初の手札に優先して入る
  const openingPriority = (uid: string) => cards[uid].defId === 'encryption_fault' ? 2
    : Number(cards[uid].injection === 'force' || hasKeyword(getCardStats(cards[uid]), 'innate'));
  drawPile.sort((a, b) => openingPriority(b) - openingPriority(a));

  const state: BattleState = {
    status: 'playing',
    turn: 0,
    player: {
      hp: playerHp,
      maxHp: playerMaxHp,
      block: 0,
      energy: 0,
      maxEnergy: ENERGY_PER_TURN + Number(relics.includes('echo_bandwidth')) - Number(relics.includes('echo_compression')),
      retaliate: 0,
      energyPenalty: 0,
      turnBlockBonus: (relics.includes('encrypted_vpn') ? 3 : 0) + (relics.includes('echo_defense') ? 6 : 0),
      turnDrawBonus: Number(relics.includes('packet_cache')) + (relics.includes('echo_compression') ? 2 : 0) +
        Number(relics.includes('genesis_compute')),
      turnEnergyBonus: Number(relics.includes('zero_trust_key')) + Number(relics.includes('genesis_bandwidth')),
      turnAttackBonus: relics.includes('auto_scraper') ? AUTO_SCRAPER_ATTACK_BONUS : 0,
      ...(relics.includes('privilege_escalation') ? { intrusion: 0 } : {}),
      ...(relics.includes('honeypot_kit') ? { decoys: deployDecoy([], HONEYPOT_KIT_DECOY_HP) } : {}),
      ...(relics.includes('tactical_processor') ? { protocol: PROTOCOL_START_MODE, protocolSwitches: 0, protocolDraws: 0 } : {}),
    },
    enemies,
    cards,
    drawPile,
    hand: [],
    discard,
    modifiers: { nextAttackBonus: 0, repeatNextAttack: false, nextCardDiscount: 0, reconCombo: 'none' },
    usesThisBattle: {},
    relics: relics.filter((id) => (id !== 'backup_core' || !backupUsed) && (id !== 'genesis_backup' || !genesisBackupUsed)),
    tools: [...tools],
    log: [],
    lastEnemyActions: [],
    nextUid,
    rngState,
    securityLevel: securityLevel || undefined,
    feats: emptyBattleFeats(),
  };
  if (activateRelic(state, 'genesis_bandwidth')) pollute(state, 2, 'discard');
  startPlayerTurn(state);
  addLog(state, `戦闘開始:${enemies.map((e) => e.name).join('・')}`, 'info');
  if (relics.includes('weak_scanner')) {
    addLog(state, '脆弱スキャナー発動: 敵全体に脆弱(2T)!', 'good', 'player');
  }
  if (sec.noise > 0) {
    addLog(state, `セキュリティLv.${securityLevel}: 捨て札にノイズ${sec.noise}枚が混入した。`, 'bad', 'enemy');
  }
  return state;
}

// ---------- 内部の処理(渡された state を書き換える) ----------

function clone(state: BattleState): BattleState {
  return JSON.parse(JSON.stringify(state)) as BattleState;
}

function addLog(
  state: BattleState,
  message: string,
  tone: 'info' | 'good' | 'bad',
  actor: BattleLogActor = 'system',
  effect?: BattleState['log'][number]['effect'],
): void {
  state.log.push({ id: state.log.length + 1, turn: state.turn, message, tone, actor, effect });
}

function drawCards(state: BattleState, count: number): void {
  for (let i = 0; i < count; i++) {
    if (state.hand.length >= MAX_HAND_SIZE) return;
    if (state.drawPile.length === 0) {
      if (state.discard.length === 0) return;
      // 山札が尽きたら、捨て札をシャッフルして山札にする
      const r = shuffled(state.discard, state.rngState);
      state.drawPile = r.items;
      state.rngState = r.state;
      state.discard = [];
    }
    const uid = state.drawPile.shift();
    if (uid) {
      state.hand.push(uid);
      if (state.cards[uid].defId === 'runaway_process') damagePlayerDirect(state, 2, 'curseDamage');
      if (state.status !== 'playing') return;
    }
  }
}

/** カードを消去する(この戦闘中は除外。戦闘が終わるとデッキに戻る) */
function exhaustCard(state: BattleState, uid: string): void {
  state.exhausted = [...(state.exhausted ?? []), uid];
}

function activateRelic(state: BattleState, id: RelicId): boolean {
  if (!state.relics.includes(id)) return false;
  const counts = state.relicActivations ??= {};
  counts[id] = (counts[id] ?? 0) + 1;
  return true;
}

function revivePlayer(state: BattleState): boolean {
  const relic = (['backup_core', 'genesis_backup'] as const).find((id) =>
    state.relics.includes(id) && !state.relicActivations?.[id]);
  if (!relic) return false;
  activateRelic(state, relic);
  state.player.hp = Math.max(1, Math.floor(state.player.maxHp * .25));
  (state.metrics ??= emptyCombat()).healed += state.player.hp;
  addLog(state, `${RELIC_DEFINITIONS[relic].name}で復帰した。`, 'good');
  return true;
}

function damagePlayerDirect(state: BattleState, amount: number, source: 'curseDamage' | 'statusDamage'): number {
  if (state.status !== 'playing' || amount <= 0) return 0;
  const damage = Math.min(state.player.hp, amount);
  state.player.hp -= damage;
  noteHpLoss(state, damage);
  const metrics = state.metrics ??= emptyCombat();
  metrics.received += damage;
  metrics[source] = (metrics[source] ?? 0) + damage;
  addLog(state, `${source === 'curseDamage' ? '呪い' : '状態異常'}でHP−${damage}。`, 'bad', 'system', 'status');
  if (!state.player.hp && !revivePlayer(state)) state.status = 'lost';
  return damage;
}

function hasInHand(state: BattleState, id: string): boolean {
  return state.hand.some((uid) => state.cards[uid].defId === id);
}

function gainBlock(state: BattleState, amount: number): void {
  const collapse = state.player.conditions?.collapse ? .65 : 1;
  const curse = hasInHand(state, 'lost_privilege') ? .75 : 1;
  state.player.block += Math.floor(Math.max(0, amount) * collapse * curse);
}

function grantBlueReward(state: BattleState, reward: BlueReward, recordFw = true): void {
  const before = state.player.block;
  gainBlock(state, reward.fw ?? 0);
  if (recordFw) (state.metrics ??= emptyCombat()).fw += state.player.block - before;
  state.player.energy += reward.energy ?? 0;
  state.player.retaliate += reward.retaliate ?? 0;
  drawCards(state, reward.draw ?? 0);
}

function reserveBlueReward(state: BattleState, reward: BlueReward): void {
  const pending = state.player.blueNextTurn ??= {};
  pending.fw = (pending.fw ?? 0) + (reward.fw ?? 0);
  pending.draw = (pending.draw ?? 0) + (reward.draw ?? 0);
  pending.energy = (pending.energy ?? 0) + (reward.energy ?? 0);
  pending.retaliate = (pending.retaliate ?? 0) + (reward.retaliate ?? 0);
}

function noteFwSpent(state: BattleState, amount: number): void {
  if (!amount) return;
  for (const trigger of state.player.blueTriggers ?? []) {
    if (trigger.trigger !== 'fw' || !trigger.threshold) continue;
    trigger.progress += amount;
    while (trigger.progress >= trigger.threshold && trigger.fired < 2 && state.status === 'playing') {
      trigger.progress -= trigger.threshold;
      trigger.fired++;
      grantBlueReward(state, trigger.reward);
    }
  }
}

function traceEnemy(state: BattleState, enemy: EnemyState, amount: number, timing: 'card' | 'enemy' | 'turnStart' = 'card'): void {
  if (enemy.hp <= 0) return;
  const previouslyIdentified = isIdentified(enemy);
  enemy.trace = addTrace(enemy.trace, amount);
  if (!isIdentified(enemy)) return;
  const seen = state.player.identifiedEnemyUids ??= [];
  if (seen.includes(enemy.uid)) return;
  seen.push(enemy.uid);
  if (previouslyIdentified) return;
  for (const trigger of state.player.blueTriggers ?? []) {
    if (trigger.trigger !== 'identify' || trigger.fired >= 2 || state.status !== 'playing') continue;
    trigger.fired++;
    if (timing === 'enemy') reserveBlueReward(state, trigger.reward);
    else grantBlueReward(state, trigger.reward, timing === 'turnStart');
  }
}

function noteCounterattack(state: BattleState): void {
  const stance = state.player.counterStance;
  if (stance) reserveBlueReward(state, stance);
  delete state.player.counterStance;
  for (const trigger of state.player.blueTriggers ?? []) {
    if (trigger.trigger !== 'counter' || trigger.fired >= 2) continue;
    trigger.fired++;
    reserveBlueReward(state, trigger.reward);
  }
}

export function requiredCardFw(stats: Pick<CardStats, 'effects'>): number {
  return stats.effects.reduce((sum, effect) => sum + (effect.type === 'spendFw' ? effect.amount : 0), 0);
}

function countEnemyDebuffs(enemy: EnemyState): number {
  return Number((enemy.burn?.amount ?? 0) > 0) + Number((enemy.vulnerable ?? 0) > 0) + Number((enemy.jammed ?? 0) > 0);
}

function healPlayer(state: BattleState, amount: number): void {
  const multiplier = state.player.conditions?.inhibit ? .5 : 1;
  state.player.hp = Math.min(state.player.maxHp, state.player.hp + Math.floor(amount * multiplier));
}

function inflictStatus(state: BattleState, id: StatusId, amount: number, turns: number): void {
  const relic = id === 'erosion' ? 'infection_isolation' : id === 'lockout' ? 'permission_core' : undefined;
  if (relic && !state.relicActivations?.[relic] && activateRelic(state, relic)) {
    addLog(state, `${RELIC_DEFINITIONS[relic].name}が${STATUSES[id].name}を防いだ。`, 'good');
    return;
  }
  if (state.player.statusGuard) {
    state.player.statusGuard -= 1;
    addLog(state, `セキュリティパッチが${STATUSES[id].name}を防いだ。`, 'good');
    return;
  }
  state.player.conditions = addStatus(state.player.conditions ?? {}, id, amount, turns);
  const metrics = state.metrics ??= emptyCombat();
  metrics.statusesApplied = (metrics.statusesApplied ?? 0) + 1;
  addLog(state, `${STATUSES[id].name} +${amount}（${turns}T）。`, 'bad', 'enemy', 'status');
}

function cleanse(state: BattleState, count: number): number {
  const conditions = state.player.conditions ?? {};
  const removed = (Object.keys(conditions) as StatusId[]).slice(0, count);
  for (const id of removed) delete conditions[id];
  if (!removed.length) return 0;
  const metrics = state.metrics ??= emptyCombat();
  metrics.statusesCleansed = (metrics.statusesCleansed ?? 0) + removed.length;
  if (activateRelic(state, 'reverse_cpu')) gainBlock(state, 3);
  addLog(state, `${removed.map((id) => STATUSES[id].name).join('・')}を浄化した。`, 'good', 'player', 'status');
  return removed.length;
}

function consumePollution(state: BattleState, uids: readonly string[]): void {
  const elite = livingEnemies(state).find((enemy) => enemy.defId === 'pandemic')?.act3Elite;
  if (elite) elite.infection = Math.max(0, (elite.infection ?? 0) - uids.filter((uid) => uid.startsWith('pollution-')).length);
}

function pollute(state: BattleState, count: number, destination: 'hand' | 'discard'): number {
  const allowed = Math.min(count, 8 - (state.generatedPollution ?? 0));
  for (let i = 0; i < allowed; i++) {
    const uid = `pollution-${state.nextUid++}`;
    state.cards[uid] = { uid, defId: 'noise', level: 1, xp: 0 };
    const canEnterHand = state.hand.length < MAX_HAND_SIZE - 2;
    state[destination === 'hand' && canEnterHand ? 'hand' : 'discard'].push(uid);
    state.generatedPollution = (state.generatedPollution ?? 0) + 1;
  }
  if (allowed > 0) addLog(state, `戦闘限定ノイズが${allowed}枚混入した。`, 'bad', 'enemy', 'status');
  return Math.max(0, allowed);
}

function resolveTurnHazards(state: BattleState): void {
  const beforeCurses = state.player.hp;
  for (const uid of state.hand) {
    if (state.status !== 'playing') break;
    const id = state.cards[uid].defId;
    if (id === 'curse_backdoor') damagePlayerDirect(state, 2, 'curseDamage');
    if (id === 'data_destruction') damagePlayerDirect(state, 4, 'curseDamage');
    if (id === 'memory_leak') state.player.energyPenalty = Math.min(2, state.player.energyPenalty + 1);
    if (id === 'infected_file') pollute(state, 1, 'discard');
    if (id === 'zero_day_infection') inflictStatus(state, 'erosion', 2, 4);
  }
  if (state.player.hp < beforeCurses) recordAction(state, { kind: 'hazard', enemyUid: '', damage: beforeCurses - state.player.hp });
  const erosion = state.player.conditions?.erosion;
  const erosionDamage = erosion ? damagePlayerDirect(state, erosion.amount, 'statusDamage') : 0;
  if (erosion) erosion.amount -= 2;
  const conditions = state.player.conditions ?? {};
  for (const id of Object.keys(conditions) as StatusId[]) {
    const condition = conditions[id];
    if (condition && (--condition.turns <= 0 || condition.amount <= 0)) delete conditions[id];
  }
  if (erosionDamage > 0) recordAction(state, { kind: 'erosion', enemyUid: '', damage: erosionDamage });
}

function recordInjection(state: BattleState, id: InjectionId, count = 1): void {
  const metrics = state.metrics ??= emptyCombat();
  const counts = metrics.injections ??= {};
  counts[id] = (counts[id] ?? 0) + count;
}

function startPlayerTurn(state: BattleState): void {
  state.turn += 1;
  state.turnDamage = 0;
  state.playedThisTurn = [];
  state.attacksThisTurn = 0;
  delete state.player.counterStance;
  for (const trigger of state.player.blueTriggers ?? []) {
    trigger.progress = 0;
    trigger.fired = 0;
  }
  if (state.modesUsedThisTurn) state.modesUsedThisTurn = [];
  if (state.modifiers.nextInstallDiscount) state.modifiers.nextInstallDiscount = 0;
  for (const trigger of state.player.modeTriggers ?? []) {
    trigger.count = 0;
    trigger.fired = false;
  }
  // レッド(カード調整 Phase 3):ヒット数・払った HP・常駐の進み具合はターンごと。HP 半分の到達済みは戦闘中ずっと残す
  if (state.hitsThisTurn) state.hitsThisTurn = 0;
  if (state.hpPaidThisTurn) state.hpPaidThisTurn = 0;
  for (const trigger of state.player.counterTriggers ?? []) {
    trigger.progress = 0;
    trigger.fired = 0;
  }
  for (const chain of state.player.deathChains ?? []) {
    chain.killFired = 0;
    chain.lowFired = 0;
  }
  // 完全防御態勢(ブルー):ターンが変わっても FW の一部が残る
  state.player.block = Math.floor(state.player.block * Math.min(1, state.player.fwRetain ?? 0));
  if (state.player.wormEngineDraws) state.player.wormEngineDraws = 0;
  if (state.player.hotSwapDraws) state.player.hotSwapDraws = 0;
  if (state.player.protocol) {
    state.player.protocolSwitches = PROTOCOL_FREE_SWITCHES;
    state.player.protocolDraws = 0;
    state.player.protocolSwitched = 0;
  }
  // デーモン統括(標準):解析モードのままターンを迎えると、毎ターンの効果がもう1回働く
  const overseer = Boolean(state.player.daemonOverseer && state.player.protocol === 'recon');
  gainBlock(state, state.player.turnBlockBonus * (overseer ? 2 : 1) + (state.nextTurnBlock ?? 0));
  state.nextTurnBlock = 0;
  if (state.turn === 1 && activateRelic(state, 'boot_shield')) gainBlock(state, 6);
  if (state.turn === 1 && activateRelic(state, 'genesis_guard')) gainBlock(state, 18);
  const metrics = state.metrics ??= emptyCombat();
  metrics.fw += state.player.block;
  const firstTurnBonusEnergy = state.turn === 1 ? 2 * (Number(state.relics.includes('overclock_bus')) +
    Number(state.relics.includes('echo_overclock'))) + Number(activateRelic(state, 'reserve_cell')) : 0;
  const firstTurnBonusDraw = state.turn === 1 ? Number(state.relics.includes('overclock_bus')) -
    Number(state.relics.includes('echo_bandwidth')) + Number(activateRelic(state, 'fast_cache')) -
    2 * Number(state.relics.includes('genesis_compute')) : 0;
  const delay = state.player.conditions?.delay?.amount ?? 0;
  const disruption = state.player.conditions?.disruption?.amount ?? 0;
  if (state.player.conditions) {
    delete state.player.conditions.delay;
    delete state.player.conditions.disruption;
  }
  state.player.energy = Math.max(
    delay || state.enemies[0]?.beast ? 1 : 0,
    Math.max(1, state.player.maxEnergy - delay) + state.player.turnEnergyBonus + firstTurnBonusEnergy +
      (state.injectedEnergyNextTurn ?? 0) - state.player.energyPenalty,
  );
  if (state.domain?.kind === 'stasis' && state.player.energy > 1) state.player.energy--;
  if (state.domain?.kind === 'liberation') state.player.energy++;
  state.injectedEnergyNextTurn = 0;
  if (state.player.energyPenalty > 0) addLog(state, `検知されたため、帯域が ${state.player.energyPenalty} 減った。`, 'bad', 'enemy');
  state.player.energyPenalty = 0;
  state.modifiers.reconCombo = 'none';
  if (state.player.turnAttackBonus > 0) {
    state.modifiers.nextAttackBonus += state.player.turnAttackBonus * (overseer ? 2 : 1);
  }
  if ((state.player.turnBurnAllBonus ?? 0) > 0) {
    // 過熱コアと同じく、量は足すが残りターンは延ばさない(延ばすとウイルスが消えずに増え続けるため)
    const bonusBurn = (state.player.turnBurnAllBonus ?? 0) * (overseer ? 2 : 1);
    for (const enemy of livingEnemies(state)) {
      enemy.burn = enemy.burn
        ? { amount: enemy.burn.amount + bonusBurn, turns: enemy.burn.turns }
        : { amount: bonusBurn, turns: BURN_TURNS };
    }
  }
  // 毎ターンの反撃(常駐カード・反撃デーモン)は、足していくと攻撃されないターンが続いたときに
  // 反撃がたまり続けるので、「合計の値より少なければその値にする」
  const turnRetaliate = (state.player.turnRetaliateBonus ?? 0) +
    (state.relics.includes('thorn_daemon') ? THORN_DAEMON_RETALIATE : 0);
  if (turnRetaliate > 0) state.player.retaliate = Math.max(state.player.retaliate, turnRetaliate);
  if ((state.player.turnDecoyHp ?? 0) > 0) state.player.decoys = deployDecoy(state.player.decoys, state.player.turnDecoyHp ?? 0);
  if (state.relics.includes('thermal_core') || state.relics.includes('outbreak_core')) {
    // 量は足すが、残りターンは延ばさない(延ばすと過熱が消えずに増え続けるため)
    for (const enemy of livingEnemies(state)) {
      enemy.burn = enemy.burn
        ? { amount: enemy.burn.amount + THERMAL_CORE_BURN, turns: enemy.burn.turns }
        : { amount: THERMAL_CORE_BURN, turns: BURN_TURNS };
    }
  }
  const periodicDraw = state.turn % 3 === 0 && activateRelic(state, 'auto_analysis') ? 1 : 0;
  const forcedCount = state.turn === 1 ? state.drawPile.filter((uid) => (state.cards[uid].injection === 'force' || state.cards[uid].defId === 'encryption_fault')).length : 0;
  const delayedDraw = state.nextTurnDraw ?? 0;
  state.nextTurnDraw = 0;
  drawCards(state, Math.max(forcedCount, Math.max(3, DRAW_PER_TURN - disruption - Number(state.domain?.kind === 'compression')) + Number(state.domain?.kind === 'liberation') + state.player.turnDrawBonus * (overseer ? 2 : 1) + firstTurnBonusDraw + periodicDraw + delayedDraw));
  const blueReward = state.player.blueNextTurn;
  delete state.player.blueNextTurn;
  if (blueReward && state.status === 'playing') grantBlueReward(state, blueReward);
  for (const trigger of state.player.blueTriggers ?? []) {
    if (trigger.trigger !== 'identify' || !trigger.turnTrace || state.status !== 'playing') continue;
    for (const enemy of livingEnemies(state)) traceEnemy(state, enemy, trigger.turnTrace, 'turnStart');
  }
  if (overseer) addLog(state, '[デーモン統括] 解析モード:毎ターンの効果がもう1回働いた', 'good', 'player');
  if (state.turn === 1) {
    for (const uid of state.hand) if (state.cards[uid].injection === 'force') recordInjection(state, 'force');
  }
  notePeaks(state);
}

/** 敵にダメージ(脆弱1.5倍・FW から先に削る)。実際に HP が減った量を返す */
function damageEnemy(state: BattleState, enemy: EnemyState, amount: number, ignoreBlock = false, virus = false, retaliating = false, damageSource?: DamageSource): number {
  if (enemy.hp <= 0) return 0;
  // 脅威ハンティングで「特定」された敵は、脆弱と同じく1.5倍(脆弱と重ねても1.5倍のまま)
  let rest = (enemy.vulnerable && enemy.vulnerable > 0) || isIdentified(enemy) ? Math.floor(amount * 1.5) : amount;
  if (!ignoreBlock) {
    const absorbed = Math.min(enemy.block, rest);
    enemy.block -= absorbed;
    rest -= absorbed;
  }
  const elite = enemy.act1Elite;
  if (elite && elite.armor > 0 && rest > 0) {
    const piercing = ignoreBlock && !virus;
    elite.armor = Math.max(0, elite.armor - Math.floor(rest * (piercing ? 1.5 : 1)));
    if (!elite.armor) {
      enemy.vulnerable = Math.max(enemy.vulnerable ?? 0, 2);
      addLog(state, `${enemy.name} // 装甲破壊 · 脆弱2`, 'good', 'player', 'status');
    } else if (!piercing && !virus && !retaliating) {
      rest = Math.floor(rest * (1 - BREAKER_REDUCTION));
    }
  }
  const boss = enemy.beast;
  if (boss && virus && BEAST_STATS.virusResist) rest = Math.floor(rest * (1 - BEAST_STATS.virusResist));
  if (boss?.adaptation === (virus ? 'virus' : 'attack')) rest = Math.floor(rest * beastAdaptScale(boss));
  const stage = enemy.act3Elite;
  const source = damageSource ?? (virus ? 'virus' : retaliating ? 'retaliate' : ignoreBlock ? 'pierce' : 'direct');
  if (stage?.resistance?.source === source) {
    const resisted = Math.min(stage.resistance.remaining, Math.floor(rest * ADAPT_REDUCTION));
    stage.resistance.remaining -= resisted;
    rest -= resisted;
    if (resisted) addLog(state, `ADAPT // 軽減 ${resisted}`, 'bad', 'enemy');
  }
  const dealt = Math.min(enemy.hp, rest);
  enemy.hp -= dealt;
  noteEnemyDamage(state, source === 'retaliate', dealt);
  if (stage && dealt > 0) reactToAct3Damage(state, enemy, source, dealt);
  if (!enemy.hp && dealt > 0) spreadOutbreak(state, enemy);
  if (reduceStability(enemy, dealt) && enemy.hp > 0) {
    addLog(state, 'CHRONOS // 時限演算中断', 'good', 'player', 'status');
  }
  if (!enemy.hp && enemy.defId === 'replicator') {
    for (const replica of replicas(state.enemies)) withdrawReplica(replica);
    addLog(state, 'REPLICATOR // 分身消滅', 'good', 'system', 'status');
  }
  if (!enemy.hp && enemy.defId === 'hive') {
    for (const ally of state.enemies) if (ally.defId === 'hive_drone') ally.hp = 0;
    addLog(state, 'HIVE // 指揮系統停止', 'good', 'system', 'status');
  }
  const metrics = state.metrics ??= emptyCombat();
  metrics.damage += dealt;
  state.turnDamage = (state.turnDamage ?? 0) + dealt;
  metrics.peak = Math.max(metrics.peak, state.turnDamage);
  return dealt;
}

/** 感染拡大:ウイルスを持った敵が倒れたら、残りの敵全員にウイルスの半分を移す(感染拡大コア) */
function spreadOutbreak(state: BattleState, fallen: EnemyState): void {
  if (!state.relics.includes('outbreak_core') && !state.fullOutbreak) return;
  // 臨界起爆で倒れた敵は、半分ではなく全部を移す
  const amount = state.fullOutbreak ? fallen.burn?.amount ?? 0 : outbreakSpread(fallen.burn?.amount ?? 0);
  const others = livingEnemies(state).filter((enemy) => enemy !== fallen);
  if (!amount || others.length === 0) return;
  for (const enemy of others) enemy.burn = addVirus(enemy.burn, amount, BURN_TURNS);
  addLog(state, `感染拡大:${fallen.name} のウイルスが残りの敵全員に+${amount}。`, 'good', 'player', 'status');
}

/** 戦闘中のワームのカードの枚数(山札・手札・捨て札。使っている最中のカードは含まない) */
export function wormCount(state: BattleState): number {
  return [...state.drawPile, ...state.hand, ...state.discard]
    .filter((uid) => getCardStats(state.cards[uid]).effects.some((effect) => effect.type === 'wormReplicate')).length;
}

/** ワームの自己複製:同じカードのコピーを捨て札に足す(1戦闘の上限つき)。ワームエンジンがあれば引く */
function replicateWorm(state: BattleState, card: CardInstance): void {
  const copies = Object.keys(state.cards).filter(isWormCopy).length;
  if (copies >= WORM_COPY_CAP) return;
  const uid = `${WORM_COPY_PREFIX}${state.nextUid++}`;
  state.cards[uid] = { uid, defId: card.defId, level: card.level, xp: 0, ...(card.branchId ? { branchId: card.branchId } : {}) };
  state.discard.push(uid);
  const engine = state.player.wormEngine ?? 0;
  if (engine > 0 && (state.player.wormEngineDraws ?? 0) < WORM_ENGINE_DRAW_CAP) {
    state.player.wormEngineDraws = (state.player.wormEngineDraws ?? 0) + 1;
    drawCards(state, engine);
  }
}

/** 爆弾の数字を減らし、0 になった爆弾を爆発させる(FW 無視)。連鎖起爆があれば、爆発の数だけほかの爆弾も減る */
function tickEnemyBombs(state: BattleState, targets: EnemyState[], amount: number, record: boolean): void {
  let wave = targets.map((enemy) => ({ enemy, amount }));
  for (let round = 0; round < 10 && wave.length > 0; round++) {
    let exploded = 0;
    for (const { enemy, amount: ticks } of wave) {
      if (enemy.hp <= 0 || !enemy.bombs?.length) continue;
      const result = tickBombs(enemy.bombs, ticks);
      enemy.bombs = result.bombs.length ? result.bombs : undefined;
      if (!result.exploded) continue;
      exploded += result.exploded;
      const dealt = damageEnemy(state, enemy, result.damage, true, false, false, 'other');
      addLog(state, `ロジックボム起爆:${enemy.name} に${dealt}ダメージ。`, 'good', 'player', 'status');
      if (record) recordAction(state, { kind: 'retaliate', enemyUid: enemy.uid, damage: dealt });
    }
    if (!state.player.chainBombs || !exploded) break;
    wave = livingEnemies(state).filter((enemy) => enemy.bombs?.length).map((enemy) => ({ enemy, amount: exploded }));
  }
}

/** ボスの HP が一定以下になったら行動パターンを切り替える */
function updatePhases(state: BattleState): void {
  for (const enemy of state.enemies) {
    if (enemy.beast) {
      const phase = nextBeastPhase(enemy);
      if (enemy.hp > 0 && phase > enemy.phase) {
        enemy.phase = phase;
        enemy.moveIndex = 0;
        if (phase >= 3 && !enemy.beast.judgment) enemy.beast.judgment = 3;
        if (phase >= 3) noteBeastCrimson(state);
        addLog(state, `BEAST // PHASE ${phase}`, 'bad', 'enemy');
      }
      continue;
    }
    const def = ENEMY_DEFINITIONS[enemy.defId];
    const paired = enemy.defId === 'paradox_alpha' || enemy.defId === 'paradox_beta';
    const partnerDefId = enemy.defId === 'paradox_alpha' ? 'paradox_beta' : 'paradox_alpha';
    const partnerLost = paired && state.enemies.some((ally) => ally.defId === partnerDefId && ally.hp <= 0);
    const archiveAlone = enemy.defId === 'archive_guardian' && livingEnemies(state).length === 1;
    if (enemy.hp > 0 && enemy.phase === 1 && def.phase2 &&
      (partnerLost || archiveAlone || enemy.hp <= enemy.maxHp * def.phase2.hpRatio)) {
      enemy.phase = 2;
      if (enemy.act3Elite) enemy.act3Elite.step = 0;
      enemy.moveIndex = 0;
      if (partnerLost) {
        enemy.attackBonus += 2;
        enemy.block += 10;
      }
      if (def.summon) {
        const support = ENEMY_DEFINITIONS[def.summon];
        state.enemies.push({
          uid: `${enemy.uid}-support`, defId: support.id, name: support.name, icon: support.icon,
          hp: support.maxHp, maxHp: support.maxHp, block: 0, weakness: support.weakness,
          attackBonus: 0, securityBonus: getSecurityScale(state.securityLevel).attackBonus, attackScale: enemy.attackScale,
          moveIndex: 0, phase: 1,
        });
        addLog(state, `${enemy.name} が ${support.name} を召喚した。`, 'bad', 'enemy');
      }
      addLog(state, `${enemy.name} が本気を出した!行動が変わる。`, 'bad', 'enemy');
    }
    if (enemy.hp > 0 && enemy.phase === 2 && def.phase3 && enemy.hp <= enemy.maxHp * def.phase3.hpRatio) {
      enemy.phase = 3;
      enemy.moveIndex = 0;
      addLog(state, `${enemy.name} が最終防衛へ移行した。`, 'bad', 'enemy');
    }
  }
}

function checkVictory(state: BattleState): void {
  if (state.status === 'playing' && livingEnemies(state).length === 0) {
    state.status = 'won';
    addLog(state, '勝利!すべての防御システムを突破した。', 'good');
  }
}

export function getDaemonScore(player: PlayerState): number {
  return (
    player.turnBlockBonus +
    player.turnAttackBonus +
    player.turnDrawBonus * 3 +
    player.turnEnergyBonus * 4 +
    (player.turnRetaliateBonus ?? 0) +
    (player.turnBurnAllBonus ?? 0)
  );
}

function jamEnemy(state: BattleState, enemy: EnemyState, turns: number): void {
  const newlyJammed = !enemy.jammed && turns > 0;
  enemy.jammed = (enemy.jammed ?? 0) + turns;
  const stage = enemy.act3Elite;
  if (enemy.defId === 'judgement' && newlyJammed && stage && stage.step % 6 === 4 && stage.jamTurn !== state.turn) {
    stage.jamTurn = state.turn;
    stage.energy = Math.max(40, (stage.energy ?? 100) - 10);
  }
  const elite = enemy.act2Elite;
  if (enemy.defId !== 'chronos' || !newlyJammed || !elite?.stability || elite.jamTurn === state.turn) return;
  elite.jamTurn = state.turn;
  if (reduceStability(enemy, 5)) addLog(state, 'CHRONOS // 時限演算中断', 'good', 'player', 'status');
}

/** カード1枚を使っている間だけの情報(playCard が作り、applyEffect に渡す) */
interface PlayContext {
  uid: string;
  name: string;
  /** 使い始めたときのモード(切り替えカードで変わる前) */
  startMode?: ProtocolMode;
  /** 動的プロトコル最適化で選んだ切り替え先 */
  protocolTarget?: ProtocolMode;
  /** このカードで奪った敵の FW の合計(暗号鍵反転砲) */
  stolenFw: number;
  /** 使い始めたときの侵入(権限の条件はこの値で判定する。このカードで上がった権限では成立しない) */
  startIntrusion?: number;
  /** 使う前の対象の HP(終端マーキングなどの「攻撃前の敵HP」) */
  targetBefore?: { hp: number; maxHp: number };
  /** 使う前に HP が半分以下だった敵(終末処刑プロトコル) */
  lowBefore: Set<string>;
  /** この攻撃カードがヒットさせた敵 */
  hitEnemies: Set<string>;
  /** この攻撃カードのダメージで HP が半分を超える状態から半分以下になった敵 */
  halved: Set<string>;
  /** この攻撃カードのダメージで倒れた敵(復活した敵は最後に除く) */
  kills: Set<string>;
}

/** 攻撃ヒット数に数える効果か。基本ダメージの効果と、基本ダメージを持たないカードの単独のダメージ効果(条件付きの追加分は数えない) */
function countsAsHit(effect: CardEffect, cardEffects: readonly CardEffect[]): boolean {
  return effect.type === 'damage' || effect.type === 'drainDamage' ||
    !cardEffects.some((e) => e.type === 'damage' || e.type === 'drainDamage');
}

function applyEffect(
  state: BattleState,
  effect: CardEffect,
  target: EnemyState | undefined,
  attackBonus: number,
  cardEffects: CardEffect[],
  attackFrames: BattleSnapshot[],
  directHits?: Map<EnemyState, number>,
  attackCard = false,
  ctx?: PlayContext,
): void {
  // 基本ダメージを含むカードでは二重加算を避けるためスケーリング側の攻撃加算を0にする
  const hit = (enemy: EnemyState, amount: number, piercing = false, virus = false) => {
    const isVirus = virus || effect.type === 'consumeHeat';
    // 常駐が自動で与える追加ダメージ(分散演算ネットワーク)はカードの攻撃ではない
    const source = isVirus ? 'virus' : effect.type === 'purgeNoise' || (effect.type === 'bonusDamage' && !attackCard) ? 'other' : piercing ? 'pierce' : 'direct';
    const extra = attackCard && (source === 'direct' || source === 'pierce') ? domainBonus(state, 'attackBasis', amount, 12) : 0;
    const hpBefore = enemy.hp;
    const dealt = damageEnemy(state, enemy, amount + extra, piercing, virus, false, source);
    // 攻撃カード自身のダメージだけを数える(常駐の自動攻撃・ウイルス・反撃は数えない)。FW に吸収されてもヒットは1回
    if (ctx && attackCard && hpBefore > 0 && (source === 'direct' || source === 'pierce')) {
      if (countsAsHit(effect, cardEffects)) {
        state.hitsThisTurn = (state.hitsThisTurn ?? 0) + 1;
        ctx.hitEnemies.add(enemy.uid);
      }
      if (hpBefore * 2 > enemy.maxHp && enemy.hp * 2 <= enemy.maxHp) ctx.halved.add(enemy.uid);
      if (enemy.hp <= 0) ctx.kills.add(enemy.uid);
    }
    if (directHits && enemy.act2Elite?.reflection && !virus && effect.type !== 'consumeHeat') {
      directHits.set(enemy, (directHits.get(enemy) ?? 0) + dealt);
    }
    return dealt;
  };
  const scaleAttackBonus = cardEffects.some((e) => e.type === 'damage') ? 0 : attackBonus;
  switch (effect.type) {
    case 'cleanse': {
      const removed = cleanse(state, effect.amount);
      if (removed > 0 && effect.blockPer) gainBlock(state, removed * effect.blockPer);
      if (removed > 0 && effect.drawPer) drawCards(state, removed * effect.drawPer);
      break;
    }
    case 'statusGuard':
      state.player.statusGuard = Math.min(2, (state.player.statusGuard ?? 0) + effect.amount);
      break;
    case 'recoverDiscard': {
      let remaining = Math.min(effect.amount, MAX_HAND_SIZE - state.hand.length);
      for (let index = state.discard.length - 1; index >= 0 && remaining > 0; index--) {
        const uid = state.discard[index];
        const card = state.cards[uid];
        if (!card || getCardDefinition(card.defId).unplayable || hasReachedCardTurnLimit(state, card)) continue;
        state.discard.splice(index, 1);
        state.hand.push(uid);
        remaining--;
      }
      break;
    }
    case 'bonusAfterAttacks': {
      if ((state.attacksThisTurn ?? 0) < effect.attacks) break;
      const targets = effect.target === 'all' ? livingEnemies(state) : target && target.hp > 0 ? [target] : [];
      // 追加分。基本ダメージに乗せた「次の攻撃+N」などはもう乗せない(二重加算の防止)
      for (const enemy of targets) hit(enemy, effect.amount + scaleAttackBonus);
      if (targets.length > 0) attackFrames.push(battleSnapshot(state));
      break;
    }
    case 'bonusAtPrivilege': {
      if (!hasPrivilege(state.player.intrusion, effect.tier)) break;
      const targets = effect.target === 'all' ? livingEnemies(state) : target && target.hp > 0 ? [target] : [];
      for (const enemy of targets) hit(enemy, effect.amount + scaleAttackBonus);
      if (targets.length > 0) attackFrames.push(battleSnapshot(state));
      break;
    }
    case 'deployDecoy':
      if (effect.everyTurn) state.player.turnDecoyHp = (state.player.turnDecoyHp ?? 0) + effect.hp;
      else state.player.decoys = deployDecoy(state.player.decoys, effect.hp);
      break;
    case 'repairDecoy':
      state.player.decoys = repairDecoys(state.player.decoys, effect.amount);
      break;
    case 'disruptionFw':
      state.player.disruptFw = (state.player.disruptFw ?? 0) + effect.amount;
      break;
    case 'wormReplicate':
    case 'fullOutbreak':
      // カード1枚につき1回だけ働くので、playCard で扱う
      break;
    case 'wormScale': {
      const worms = wormCount(state) + Number(cardEffects.some((e) => e.type === 'wormReplicate'));
      const value = wormScaleValue(effect.perWorm, worms, effect.cap);
      if (value <= 0) break;
      if (effect.result === 'block') {
        gainBlock(state, value);
        break;
      }
      const targets = effect.target === 'all' ? livingEnemies(state) : target && target.hp > 0 ? [target] : [];
      for (const enemy of targets) hit(enemy, value + scaleAttackBonus);
      if (targets.length > 0) attackFrames.push(battleSnapshot(state));
      break;
    }
    case 'consumeWorms': {
      // 捨て札のコピーから先に消し、足りなければ山札のコピーを消す
      const copies = [...state.discard, ...state.drawPile].filter(isWormCopy).slice(0, effect.max);
      if (!copies.length) break;
      state.discard = state.discard.filter((uid) => !copies.includes(uid));
      state.drawPile = state.drawPile.filter((uid) => !copies.includes(uid));
      for (const uid of copies) delete state.cards[uid];
      if (target && target.hp > 0) {
        hit(target, copies.length * effect.perWorm + scaleAttackBonus);
        attackFrames.push(battleSnapshot(state));
      }
      break;
    }
    case 'wormEngine':
      state.player.wormEngine = (state.player.wormEngine ?? 0) + effect.draw;
      break;
    case 'plantBomb': {
      const targets = effect.target === 'all' ? livingEnemies(state) : target && target.hp > 0 ? [target] : [];
      for (const enemy of targets) enemy.bombs = plantBomb(enemy.bombs, { damage: effect.damage, timer: effect.timer });
      break;
    }
    case 'tickBombs': {
      const targets = effect.target === 'all' ? livingEnemies(state) : target && target.hp > 0 ? [target] : [];
      tickEnemyBombs(state, targets, effect.amount, false);
      attackFrames.push(battleSnapshot(state));
      break;
    }
    case 'detonateBombs': {
      if (!target || target.hp <= 0 || !target.bombs?.length) break;
      const damage = detonateAllBombs(target.bombs, effect.ratio);
      const count = target.bombs.length;
      delete target.bombs;
      const dealt = damageEnemy(state, target, damage, true, false, false, 'other');
      addLog(state, `遠隔起爆:${target.name} の爆弾${count}個が爆発し、${dealt}ダメージ。`, 'good', 'player', 'status');
      attackFrames.push(battleSnapshot(state));
      break;
    }
    case 'jamBombed':
      for (const enemy of livingEnemies(state)) if (enemy.bombs?.length) jamEnemy(state, enemy, effect.amount);
      break;
    case 'bombScale': {
      const bombs = livingEnemies(state).reduce((sum, enemy) => sum + (enemy.bombs?.length ?? 0), 0);
      gainBlock(state, Math.min(effect.cap, bombs * effect.perBomb));
      break;
    }
    case 'chainBombs':
      state.player.chainBombs = true;
      break;
    case 'trace': {
      if (!state.player.hunting) break;
      const targets = effect.target === 'all' ? livingEnemies(state) : target && target.hp > 0 ? [target] : [];
      for (const enemy of targets) traceEnemy(state, enemy, effect.amount);
      break;
    }
    case 'banTrace': {
      if (!state.player.hunting || !target || target.hp <= 0 || !isIdentified(target)) break;
      const damage = banDamage(target.trace, effect.perTrace);
      const seen = state.player.identifiedEnemyUids ??= [];
      if (!seen.includes(target.uid)) seen.push(target.uid);
      delete target.trace;
      hit(target, damage);
      addLog(state, `BAN執行:特定済みの ${target.name} の痕跡をダメージに変えた。`, 'good', 'player', 'status');
      attackFrames.push(battleSnapshot(state));
      break;
    }
    case 'drawIfIdentified':
      if (state.player.hunting && livingEnemies(state).some(isIdentified)) drawCards(state, effect.amount);
      break;
    case 'beaconTrace':
      if (state.player.hunting) state.player.beaconTrace = (state.player.beaconTrace ?? 0) + effect.amount;
      break;
    case 'startHunting':
      state.player.hunting = true;
      break;
    case 'retainFw':
      state.player.fwRetain = Math.max(state.player.fwRetain ?? 0, effect.ratio);
      break;
    case 'intrusion':
      if (state.player.intrusion !== undefined) {
        const before = privilegeTier(state.player.intrusion);
        state.player.intrusion = addIntrusion(state.player.intrusion, effect.amount);
        const after = privilegeTier(state.player.intrusion);
        if (after !== before) addLog(state, `権限昇格:${PRIVILEGE_PROMPT[after]} になった。`, 'good', 'player');
      }
      break;
    case 'bruteForce':
      state.bruteForceTurn = state.turn;
      break;
    case 'doubleNextAttack':
      if (hasPrivilege(state.player.intrusion, effect.tier)) state.modifiers.doubleNextAttack = true;
      break;
    case 'burnout':
      state.player.burnout = (state.player.burnout ?? 0) + effect.ratio;
      break;
    case 'privilegeShield':
      state.privilegeShieldTurn = state.turn;
      break;
    case 'setProtocol':
      // playCard で効果の前に切り替え済み
      break;
    case 'protocolCharge':
      if (state.player.protocol) state.player.protocolSwitches = (state.player.protocolSwitches ?? 0) + effect.amount;
      break;
    case 'protocolOverride':
      state.player.protocolOverride = true;
      break;
    case 'daemonOverseer':
      state.player.daemonOverseer = true;
      break;
    case 'hotSwap':
      state.player.hotSwap = (state.player.hotSwap ?? 0) + effect.amount;
      break;
    case 'ifProtocol':
    case 'ifSwitched': {
      const active = effect.type === 'ifProtocol'
        ? state.player.protocol === effect.mode
        : (state.player.protocolSwitched ?? 0) > 0;
      if (active) {
        for (const inner of effect.effects) {
          if (state.status !== 'playing') break;
          applyEffect(state, inner, target, 0, cardEffects, attackFrames, directHits, attackCard, ctx);
        }
      }
      break;
    }
    case 'kindPlayedBonus': {
      if (state.player.protocol !== effect.mode) break;
      // playCard が先にこのカードを playedThisTurn の最後に入れているので、最後の1枚(自分)は数えない
      const prior = (state.playedThisTurn ?? []).slice(0, -1)
        .filter((uid) => state.cards[uid] && getCardKind(state.cards[uid]) === effect.kind).length;
      const extra = Math.min(effect.cap, prior * effect.per);
      const targets = effect.target === 'all' ? livingEnemies(state) : target && target.hp > 0 ? [target] : [];
      if (extra <= 0 || targets.length === 0) break;
      // 追加分。基本ダメージに乗せた「次の攻撃+N」などはもう乗せない(Phase 1 の二重加算の防止と同じ)
      for (const enemy of targets) hit(enemy, extra + scaleAttackBonus, Boolean(effect.pierce));
      attackFrames.push(battleSnapshot(state));
      break;
    }
    case 'bonusDamage': {
      const targets = effect.target === 'all' ? livingEnemies(state) : target && target.hp > 0 ? [target] : [];
      if (targets.length === 0) break;
      for (const enemy of targets) hit(enemy, effect.amount + scaleAttackBonus, Boolean(effect.pierce));
      attackFrames.push(battleSnapshot(state));
      break;
    }
    case 'ifTrinity': {
      // このカード自身のモードは、playCard の最後に記録するので数えない
      const used = state.modesUsedThisTurn ?? [];
      if (!state.player.protocol || !PROTOCOL_MODES.every((mode) => used.includes(mode))) break;
      addLog(state, 'トリニティ:3モード達成', 'good', 'player');
      for (const inner of effect.effects) {
        if (state.status !== 'playing') break;
        applyEffect(state, inner, target, 0, cardEffects, attackFrames, directHits, attackCard, ctx);
      }
      break;
    }
    case 'modeTrigger': {
      if (!ctx || !state.player.protocol) break;
      const triggers = state.player.modeTriggers ??= [];
      // 再帰処理などで同じカードの効果が2回働いても、設置は1枚につき1つ
      if (triggers.some((trigger) => trigger.uid === ctx.uid)) break;
      triggers.push({ uid: ctx.uid, name: ctx.name, mode: effect.mode, kind: effect.kind, need: effect.need, effects: effect.effects, count: 0, fired: false });
      break;
    }
    case 'nextInstallDiscount':
      // 重ねて足さず、大きい方を残す
      state.modifiers.nextInstallDiscount = Math.max(state.modifiers.nextInstallDiscount ?? 0, effect.amount);
      break;
    case 'protocolShift': {
      const mode = ctx?.startMode;
      if (!mode) break;
      // 使ったときのモードの効果だけ。切り替えは効果のあと(切り替え先の効果は働かない)
      for (const inner of effect[mode]) {
        if (state.status !== 'playing') break;
        applyEffect(state, inner, target, 0, cardEffects, attackFrames, directHits, attackCard, ctx);
      }
      if (ctx.protocolTarget && ctx.protocolTarget !== state.player.protocol) changeProtocol(state, ctx.protocolTarget);
      break;
    }
    case 'stolenFwStrike': {
      const extra = Math.min(effect.cap, ctx?.stolenFw ?? 0);
      const targets = livingEnemies(state);
      if (targets.length === 0) break;
      for (const enemy of targets) hit(enemy, effect.amount + extra + scaleAttackBonus);
      attackFrames.push(battleSnapshot(state));
      break;
    }
    case 'ifPrivilege':
      // 使い始めたときの権限で判定する(このカードで上がった権限では成立しない)
      if (!hasPrivilege(ctx?.startIntrusion ?? state.player.intrusion, effect.tier)) break;
      for (const inner of effect.effects) {
        if (state.status !== 'playing') break;
        applyEffect(state, inner, target, 0, cardEffects, attackFrames, directHits, attackCard, ctx);
      }
      break;
    case 'ifHits':
      if ((state.hitsThisTurn ?? 0) < effect.min) break;
      for (const inner of effect.effects) {
        if (state.status !== 'playing') break;
        applyEffect(state, inner, target, 0, cardEffects, attackFrames, directHits, attackCard, ctx);
      }
      break;
    case 'hitsBlock':
      gainBlock(state, Math.min(effect.cap, (state.hitsThisTurn ?? 0) * effect.per));
      break;
    case 'hpPaidBlock':
      gainBlock(state, Math.min(effect.cap, (state.hpPaidThisTurn ?? 0) * effect.per));
      break;
    case 'hpPaidBonus': {
      const extra = Math.min(effect.cap, (state.hpPaidThisTurn ?? 0) * effect.per);
      const targets = effect.target === 'all' ? livingEnemies(state) : target && target.hp > 0 ? [target] : [];
      if (extra <= 0 || targets.length === 0) break;
      // 追加分。基本ダメージに乗せた「次の攻撃+N」などはもう乗せない(Phase 1 の二重加算の防止と同じ)
      for (const enemy of targets) hit(enemy, extra + scaleAttackBonus, Boolean(effect.pierce));
      attackFrames.push(battleSnapshot(state));
      break;
    }
    case 'ifTargetLow': {
      const before = ctx?.targetBefore;
      if (!before || before.hp <= 0 || before.hp > before.maxHp * effect.ratio) break;
      for (const inner of effect.effects) {
        if (state.status !== 'playing') break;
        applyEffect(state, inner, target, 0, cardEffects, attackFrames, directHits, attackCard, ctx);
      }
      break;
    }
    case 'onKill':
      // カード1枚につき1回だけ働くので、playCard の最後(runRedTriggers)で扱う
      break;
    case 'counterTrigger': {
      if (!ctx) break;
      const triggers = state.player.counterTriggers ??= [];
      if (triggers.some((trigger) => trigger.uid === ctx.uid)) break;
      triggers.push({ uid: ctx.uid, name: ctx.name, counter: effect.counter, per: effect.per, max: effect.max, effects: effect.effects, progress: 0, fired: 0 });
      break;
    }
    case 'deathChain': {
      if (!ctx) break;
      const chains = state.player.deathChains ??= [];
      if (chains.some((chain) => chain.uid === ctx.uid)) break;
      // 設置する前に HP が半分以下だった敵からは、さかのぼって効果を出さない
      const reached = livingEnemies(state).filter((enemy) => enemy.hp * 2 <= enemy.maxHp).map((enemy) => enemy.uid);
      chains.push({
        uid: ctx.uid, name: ctx.name, kill: effect.kill, half: effect.half, ...(effect.lowStrike ? { lowStrike: effect.lowStrike } : {}),
        ...(effect.healCap ? { healCap: effect.healCap, healed: 0 } : {}), killFired: 0, lowFired: 0, reached,
      });
      break;
    }
    case 'perSwitchFw':
      gainBlock(state, Math.min(effect.cap, effect.per * (state.player.protocolSwitched ?? 0)));
      break;
    case 'consumeHeat': {
      const targets = effect.target === 'all' ? livingEnemies(state) : target && target.hp > 0 ? [target] : [];
      let dealt = 0;
      for (const enemy of targets) {
        if (enemy.hp <= 0 || !enemy.burn) continue;
        const consumed = Math.min(enemy.burn.amount, effect.amount);
        // FWへの変換はウイルスを減らさない(減らすと毎ターンのダメージを捨てることになり、使うほど損になるため)。ダメージへの変換だけ消費する
        if (effect.result === 'damage') {
          enemy.burn.amount -= consumed;
          if (enemy.burn.amount === 0) delete enemy.burn;
        }
        const converted = consumed * effect.multiplier;
        if (effect.result === 'block') gainBlock(state, converted);
        else dealt += hit(enemy, converted, true);
      }
      if (dealt > 0) attackFrames.push({ ...battleSnapshot(state), damageKind: 'burn' });
      break;
    }
    case 'targetJam':
      if (target && target.hp > 0) jamEnemy(state, target, effect.amount);
      break;
    case 'targetVulnerable':
      if (target && target.hp > 0) target.vulnerable = (target.vulnerable ?? 0) + effect.amount;
      break;
    case 'damage': {
      const hits = effect.hits ?? 1;
      for (let i = 0; i < hits; i++) {
        const targets = effect.target === 'all' ? livingEnemies(state) : target && target.hp > 0 ? [target] : [];
        for (const enemy of targets) {
          // 「次の攻撃+N」は連撃なら1ヒット目、全体攻撃なら1体目にだけ乗る(ヒット数・敵の数の分だけ掛け算で増えないように)
          const baseDmg = effect.amount + (i === 0 && enemy === targets[0] ? attackBonus : 0);
          const weakDmg = doesCardHitWeakness({ effects: cardEffects }, enemy) ? Math.floor(baseDmg * 1.5) : baseDmg;
          hit(enemy, weakDmg, Boolean(effect.pierce));
        }
        if (targets.length > 0) attackFrames.push(battleSnapshot(state));
      }
      break;
    }
    case 'block':
      gainBlock(state, effect.amount);
      break;
    case 'draw':
      // 呪い「暗号化障害」:手札にある間、カードの効果で引く枚数−1
      drawCards(state, Math.max(0, effect.amount - Number(hasInHand(state, 'encryption_fault'))));
      break;
    case 'energy':
      state.player.energy += effect.amount;
      break;
    case 'nextAttackBonus':
      state.modifiers.nextAttackBonus += effect.amount;
      break;
    case 'repeatNextAttack':
      state.modifiers.repeatNextAttack = true;
      break;
    case 'nextCardDiscount':
      state.modifiers.nextCardDiscount += effect.amount;
      break;
    case 'heal':
      healPlayer(state, effect.amount);
      break;
    case 'burn':
      if (target && target.hp > 0) {
        // 重ねると量を足し、残りターンは3に戻る(7章)
        target.burn = { amount: (target.burn?.amount ?? 0) + effect.amount, turns: BURN_TURNS };
      }
      break;
    case 'retaliate':
      state.player.retaliate += effect.amount;
      break;
    case 'vulnerable': {
      // 対象を選ぶカードはその敵だけ(先に倒していたら付けない)。対象のないカードは敵全体
      const targets = target ? (target.hp > 0 ? [target] : []) : livingEnemies(state);
      for (const enemy of targets) {
        enemy.vulnerable = (enemy.vulnerable ?? 0) + effect.amount;
      }
      break;
    }
    case 'jam': {
      // 対象を選ぶカードはその敵だけ(先に倒していたら付けない)。対象のないカードは敵全体
      const targets = target ? (target.hp > 0 ? [target] : []) : livingEnemies(state);
      for (const enemy of targets) {
        jamEnemy(state, enemy, effect.amount);
      }
      break;
    }
    case 'persistent':
      if (effect.stat === 'turnBlock') state.player.turnBlockBonus += effect.amount;
      else if (effect.stat === 'turnDraw') state.player.turnDrawBonus += effect.amount;
      else if (effect.stat === 'turnEnergy') state.player.turnEnergyBonus += effect.amount;
      else if (effect.stat === 'turnAttackBonus') state.player.turnAttackBonus += effect.amount;
      else if (effect.stat === 'turnRetaliate') {
        state.player.turnRetaliateBonus = (state.player.turnRetaliateBonus ?? 0) + effect.amount;
      } else if (effect.stat === 'turnBurnAll') {
        state.player.turnBurnAllBonus = (state.player.turnBurnAllBonus ?? 0) + effect.amount;
      }
      break;
    case 'burnAll':
      for (const enemy of livingEnemies(state)) {
        enemy.burn = { amount: (enemy.burn?.amount ?? 0) + effect.amount, turns: BURN_TURNS };
      }
      break;
    case 'multiplyBurn': {
      const targets = effect.target === 'all' ? livingEnemies(state) : target && target.hp > 0 ? [target] : [];
      for (const enemy of targets) {
        if (!enemy.burn || enemy.burn.amount <= 0) continue;
        const rawGain = Math.floor(enemy.burn.amount * effect.multiplier) - enemy.burn.amount;
        const gain = Math.min(effect.cap ?? Infinity, Math.max(0, rawGain));
        if (gain > 0) {
          enemy.burn = { amount: enemy.burn.amount + gain, turns: BURN_TURNS };
        }
      }
      break;
    }
    case 'debuffScaleDamage': {
      const targets = effect.target === 'all' ? livingEnemies(state) : target && target.hp > 0 ? [target] : [];
      let hitAny = false;
      for (const enemy of targets) {
        const types = countEnemyDebuffs(enemy);
        if (types > 0) {
          hit(enemy, types * effect.perType + scaleAttackBonus, Boolean(effect.pierce));
          hitAny = true;
        }
      }
      if (hitAny) attackFrames.push(battleSnapshot(state));
      break;
    }
    case 'spendFw':
      if (state.player.block < effect.amount) break;
      state.player.block -= effect.amount;
      noteFwSpent(state, effect.amount);
      break;
    case 'afterDefenses':
      if ((state.playedThisTurn ?? []).filter((uid) => getCardKind(state.cards[uid]) === 'defense').length >= effect.count) {
        gainBlock(state, effect.fw);
        drawCards(state, effect.draw);
      }
      break;
    case 'counterStance': {
      const previous = state.player.counterStance;
      if (!previous || (effect.reward.energy ?? 0) * 10 + (effect.reward.draw ?? 0) >
        (previous.energy ?? 0) * 10 + (previous.draw ?? 0)) state.player.counterStance = { ...effect.reward };
      break;
    }
    case 'blueInstall': {
      if (!ctx) break;
      const triggers = state.player.blueTriggers ??= [];
      if (triggers.some((trigger) => trigger.uid === ctx.uid)) break;
      triggers.push({ ...effect, uid: ctx.uid, name: ctx.name, progress: 0, fired: 0 });
      if (effect.trigger === 'identify') {
        const seen = state.player.identifiedEnemyUids ??= [];
        for (const enemy of state.enemies) if (isIdentified(enemy) && !seen.includes(enemy.uid)) seen.push(enemy.uid);
      }
      break;
    }
    case 'fwBurst':
    case 'statusBurst': {
      const spent = effect.type === 'fwBurst' ? Math.min(state.player.block, effect.max) : 0;
      state.player.block -= spent;
      const targets = effect.target === 'all' ? livingEnemies(state) : target && target.hp > 0 ? [target] : [];
      for (const [index, enemy] of targets.entries()) {
        const extra = effect.type === 'fwBurst' ? spent * effect.multiplier : Math.min(effect.cap, countEnemyDebuffs(enemy) * effect.perType);
        hit(enemy, effect.base + extra + (index === 0 ? attackBonus : 0), effect.pierce);
      }
      if (targets.length) attackFrames.push(battleSnapshot(state));
      noteFwSpent(state, spent);
      break;
    }
    case 'retaliateBurst': {
      const targets = effect.target === 'all' ? livingEnemies(state) : target && target.hp > 0 ? [target] : [];
      if (state.player.retaliate > 0 && targets.length > 0) {
        const dmg = Math.floor(state.player.retaliate * (effect.multiplier ?? 1)) + attackBonus;
        if (dmg > 0) {
          for (const enemy of targets) hit(enemy, dmg);
          attackFrames.push(battleSnapshot(state));
        }
        if (effect.consume) state.player.retaliate = 0;
      }
      break;
    }
    case 'missingHpScaleDamage': {
      const missing = Math.max(0, state.player.maxHp - state.player.hp);
      const bonus = Math.min(effect.cap ?? Infinity, Math.floor(missing * effect.perMissingHp));
      const targets = effect.target === 'all' ? livingEnemies(state) : target && target.hp > 0 ? [target] : [];
      if (bonus > 0 && targets.length > 0) {
        for (const enemy of targets) hit(enemy, bonus + scaleAttackBonus, Boolean(effect.pierce));
        attackFrames.push(battleSnapshot(state));
      }
      break;
    }
    case 'drainDamage': {
      const targets = effect.target === 'all' ? livingEnemies(state) : target && target.hp > 0 ? [target] : [];
      let totalDealt = 0;
      for (const enemy of targets) {
        const baseDmg = effect.amount + (enemy === targets[0] ? attackBonus : 0);
        const weakDmg = doesCardHitWeakness({ effects: cardEffects }, enemy) ? Math.floor(baseDmg * 1.5) : baseDmg;
        totalDealt += hit(enemy, weakDmg, Boolean(effect.pierce));
      }
      if (targets.length > 0) attackFrames.push(battleSnapshot(state));
      if (totalDealt > 0) {
        if (effect.healRatio) healPlayer(state, Math.floor(totalDealt * effect.healRatio));
        if (effect.blockRatio) gainBlock(state, Math.floor(totalDealt * effect.blockRatio));
      }
      break;
    }
    case 'playedThisTurnScale': {
      // playCard が applyEffect より先に現在のカードを playedThisTurn に追加するため -1 する
      const prior = Math.max(0, (state.playedThisTurn?.length ?? 1) - 1);
      if (prior > 0) {
        const val = prior * effect.perCard;
        if (effect.result === 'block') {
          gainBlock(state, val);
        } else {
          const targets = effect.target === 'all' ? livingEnemies(state) : target && target.hp > 0 ? [target] : [];
          if (targets.length > 0) {
            for (const enemy of targets) hit(enemy, val + scaleAttackBonus);
            attackFrames.push(battleSnapshot(state));
          }
        }
      }
      break;
    }
    case 'daemonScale': {
      const score = getDaemonScore(state.player);
      if (score > 0) {
        const val = Math.min(effect.cap ?? Infinity, score * effect.perBonus);
        if (effect.result === 'block') {
          gainBlock(state, val);
        } else {
          const targets = effect.target === 'all' ? livingEnemies(state) : target && target.hp > 0 ? [target] : [];
          if (targets.length > 0) {
            for (const enemy of targets) hit(enemy, val + scaleAttackBonus);
            attackFrames.push(battleSnapshot(state));
          }
        }
      }
      break;
    }
    case 'shieldBash': {
      const mult = effect.multiplier ?? 1;
      const dmg = Math.min(Math.floor(state.player.block * mult), effect.cap ?? Infinity) + attackBonus;
      const targets = effect.target === 'all' ? livingEnemies(state) : target && target.hp > 0 ? [target] : [];
      if (dmg > 0 && targets.length > 0) {
        for (const enemy of targets) hit(enemy, dmg);
        attackFrames.push(battleSnapshot(state));
      }
      if (effect.consume) {
        const spent = state.player.block;
        state.player.block = 0;
        noteFwSpent(state, spent);
      }
      break;
    }
    case 'discardScale': {
      const val = Math.min(effect.cap ?? Infinity, state.discard.length * effect.perCard);
      if (val <= 0) break;
      if (effect.result === 'block') {
        gainBlock(state, val);
      } else {
        const targets = effect.target === 'all' ? livingEnemies(state) : target && target.hp > 0 ? [target] : [];
        if (targets.length > 0) {
          for (const enemy of targets) hit(enemy, val + scaleAttackBonus);
          attackFrames.push(battleSnapshot(state));
        }
      }
      break;
    }
    case 'spreadBurn': {
      const total = target?.burn?.amount ?? 0;
      const amount = effect.ratio === undefined ? total : Math.ceil(total * effect.ratio);
      if (amount <= 0) break;
      for (const enemy of livingEnemies(state)) {
        if (enemy === target) continue;
        enemy.burn = { amount: (enemy.burn?.amount ?? 0) + amount, turns: BURN_TURNS };
      }
      break;
    }
    case 'blockToRetaliate':
      state.player.retaliate += Math.min(effect.cap ?? Infinity, Math.floor(state.player.block * effect.ratio));
      break;
    case 'nextTurn':
      state.nextTurnBlock = (state.nextTurnBlock ?? 0) + (effect.block ?? 0);
      state.nextTurnDraw = (state.nextTurnDraw ?? 0) + (effect.draw ?? 0);
      state.injectedEnergyNextTurn = (state.injectedEnergyNextTurn ?? 0) + (effect.energy ?? 0);
      break;
    case 'executeDamage': {
      const targets = effect.target === 'all' ? livingEnemies(state) : target && target.hp > 0 ? [target] : [];
      const low = targets.filter((enemy) => enemy.hp * 2 <= enemy.maxHp);
      for (const enemy of low) hit(enemy, effect.amount + scaleAttackBonus, Boolean(effect.pierce));
      if (low.length > 0) attackFrames.push(battleSnapshot(state));
      break;
    }
    case 'stripBlock': {
      const targets = effect.target === 'all' ? livingEnemies(state) : target && target.hp > 0 ? [target] : [];
      for (const enemy of targets) {
        const stolen = enemy.block;
        enemy.block = 0;
        if (effect.steal && stolen > 0) {
          gainBlock(state, stolen);
          if (ctx) ctx.stolenFw += stolen;
        }
      }
      break;
    }
    case 'bonusIfDebuffed': {
      const targets = effect.target === 'all' ? livingEnemies(state) : target && target.hp > 0 ? [target] : [];
      const debuffed = targets.filter((enemy) => enemy.burn || (enemy.vulnerable && enemy.vulnerable > 0) || (enemy.jammed && enemy.jammed > 0));
      // 追加分。基本ダメージに乗せた「次の攻撃+N」などはもう乗せない(敵ごと・二重の加算を防ぐ)
      for (const enemy of debuffed) hit(enemy, effect.amount + scaleAttackBonus);
      if (debuffed.length > 0) attackFrames.push(battleSnapshot(state));
      break;
    }
    case 'triggerBurn': {
      const mult = effect.multiplier ?? 1;
      const targets = effect.target === 'all' ? livingEnemies(state) : target && target.hp > 0 ? [target] : [];
      let damaged = false;
      let kills = 0;
      for (const enemy of targets) {
        if (enemy.burn && enemy.burn.amount > 0) {
          const dealt = hit(enemy, Math.floor(enemy.burn.amount * mult), true, true);
          damaged = damaged || dealt > 0;
          if (dealt > 0 && enemy.hp <= 0) kills += 1;
        }
      }
      noteDetonationKills(state, kills);
      if (damaged) attackFrames.push({ ...battleSnapshot(state), damageKind: 'burn' });
      break;
    }
    case 'selfDamage': {
      const before = state.player.hp;
      state.player.hp = Math.max(1, state.player.hp - effect.amount);
      noteHpLoss(state, before - state.player.hp);
      // レッド(カード調整 Phase 3):実際に減った分だけを「このターンに払った HP」に足す
      if (before > state.player.hp) state.hpPaidThisTurn = (state.hpPaidThisTurn ?? 0) + before - state.player.hp;
      // 回線焼却(レッド):払った HP の何倍かを次の攻撃に上乗せ
      if (state.player.burnout) state.modifiers.nextAttackBonus += (before - state.player.hp) * state.player.burnout;
      break;
    }
    case 'handScaleDamage': {
      // 手札枚数の分。基本ダメージに乗せた「次の攻撃+N」などはもう乗せない(二重加算の防止)
      const dmg = state.hand.length * effect.perCard + scaleAttackBonus;
      const targets = effect.target === 'all' ? livingEnemies(state) : target && target.hp > 0 ? [target] : [];
      if (dmg > 0 && targets.length > 0) {
        for (const enemy of targets) hit(enemy, dmg);
        attackFrames.push(battleSnapshot(state));
      }
      break;
    }
    case 'purgeNoise': {
      const isNoise = (uid: string) => state.cards[uid]?.defId === 'noise';
      const handNoises = state.hand.filter(isNoise);
      const discardNoises = state.discard.filter(isNoise);
      const drawNoises = state.drawPile.filter(isNoise);
      const totalPurged = handNoises.length + discardNoises.length + drawNoises.length;
      state.hand = state.hand.filter((id) => !isNoise(id));
      state.discard = state.discard.filter((id) => !isNoise(id));
      state.drawPile = state.drawPile.filter((id) => !isNoise(id));
      const removed = [...handNoises, ...discardNoises, ...drawNoises];
      consumePollution(state, removed);
      for (const uid of removed) delete state.cards[uid];
      if (totalPurged > 0) {
        if (effect.blockPerNoise) gainBlock(state, totalPurged * effect.blockPerNoise);
        if (effect.damagePerNoise) {
          const targets = livingEnemies(state);
          for (const enemy of targets) hit(enemy, totalPurged * effect.damagePerNoise, true);
          if (targets.length > 0) attackFrames.push(battleSnapshot(state));
        }
        if (effect.drawPerNoise) drawCards(state, totalPurged * effect.drawPerNoise);
      }
      break;
    }
    case 'clearEnemyBuff': {
      const targets = effect.target === 'all' ? livingEnemies(state) : target && target.hp > 0 ? [target] : [];
      for (const enemy of targets) {
        enemy.attackBonus = 0;
      }
      break;
    }
    case 'doubleBlock':
      gainBlock(state, Math.min(state.player.block, effect.cap ?? Infinity));
      break;
  }
}

// ---------- プレイヤーの操作 ----------

export interface PlayResult {
  state: BattleState;
  accepted: boolean;
  attackFrames?: BattleSnapshot[];
  /** 却下したときの理由 */
  reason?: string;
}

export interface PlayOptions {
  /** 動的プロトコル最適化:効果のあとに切り替えるモード(今のモード以外) */
  protocolTarget?: ProtocolMode;
}

/** このカードを使うときに、切り替え先のモードを選ぶ必要があるか(動的プロトコル最適化) */
export function cardNeedsProtocolChoice(stats: Pick<CardStats, 'effects'>, state: Pick<BattleState, 'player'>): boolean {
  return Boolean(state.player.protocol) && stats.effects.some((effect) => effect.type === 'protocolShift');
}

export function playCard(prev: BattleState, uid: string, targetUid?: string, options: PlayOptions = {}): PlayResult {
  if (prev.status !== 'playing') return { state: prev, accepted: false, reason: '戦闘は終わっています。' };
  if (!prev.hand.includes(uid)) return { state: prev, accepted: false, reason: 'そのカードは手札にありません。' };
  const card = prev.cards[uid];
  const def = getCardDefinition(card.defId);
  if (def.unplayable) return { state: prev, accepted: false, reason: `${def.name} は使えません。` };
  if (hasReachedCardTurnLimit(prev, card)) return { state: prev, accepted: false, reason: 'このカードは同じターンに1回までです（別の同名カードは使用可）。' };
  const stats = getCardStats(card);
  const requiredFw = requiredCardFw(stats);
  if (requiredFw > prev.player.block) return { state: prev, accepted: false, reason: `FWが足りません(必要 ${requiredFw} / 残り ${prev.player.block})。` };
  const cost = getPlayCost(prev, uid);
  if (cost > prev.player.energy) return { state: prev, accepted: false, reason: `帯域が足りません(必要 ${cost} / 残り ${prev.player.energy})。` };
  const kind = getCardKind(card);
  const shift = cardNeedsProtocolChoice(stats, prev);
  if (shift && (!options.protocolTarget || options.protocolTarget === prev.player.protocol || !PROTOCOL_MODES.includes(options.protocolTarget))) {
    return { state: prev, accepted: false, reason: '切り替え先のモードを選んでください。' };
  }

  let target: EnemyState | undefined;
  if (cardNeedsTarget(stats, prev)) {
    const living = livingEnemies(prev);
    const chosen = targetUid ? living.find((e) => e.uid === targetUid) : living.length === 1 ? living[0] : undefined;
    if (!chosen) return { state: prev, accepted: false, reason: '対象の敵を選んでください。' };
    target = chosen;
  }

  const firstUse = !prev.usesThisBattle[uid];
  const state = clone(prev);
  if (target) target = state.enemies.find((e) => e.uid === target!.uid);
  if (state.domain?.kind === 'compression' && stats.cost > 0 && getCostBeforeDomain(state, uid) > 0) state.domain.discountUsed = true;
  state.player.energy -= cost;
  if (state.player.conditions) delete state.player.conditions.lockout;
  // 「次のカード−1EN」は、どのカードを使っても1回で消える
  state.modifiers.nextCardDiscount = 0;
  // 「次の常駐カード−NEN」は常駐カードを使ったときだけ消える
  if (state.modifiers.nextInstallDiscount && isInstallCard(stats)) state.modifiers.nextInstallDiscount = 0;
  state.hand = state.hand.filter((h) => h !== uid);
  state.usesThisBattle[uid] = (state.usesThisBattle[uid] ?? 0) + 1;
  state.playedThisTurn = [...(state.playedThisTurn ?? []), uid];

  const isAttack = kind === 'attack';
  // カードを使い始めたときのモード(モード履歴・常駐の条件はこのモードで数える)
  const startMode = prev.player.protocol;
  const ctx: PlayContext = {
    uid, name: stats.name, startMode, protocolTarget: shift ? options.protocolTarget : undefined, stolenFw: 0,
    startIntrusion: state.player.intrusion,
    targetBefore: target ? { hp: target.hp, maxHp: target.maxHp } : undefined,
    lowBefore: new Set(livingEnemies(state).filter((enemy) => enemy.hp * 2 <= enemy.maxHp).map((enemy) => enemy.uid)),
    hitEnemies: new Set(), halved: new Set(), kills: new Set(),
  };
  const hitsBefore = state.hitsThisTurn ?? 0;
  const paidBefore = state.hpPaidThisTurn ?? 0;
  // ヒット数・払った HP・撃破の常駐も、このカードを使う前から設置してあったものだけが反応する
  const armedCounters = new Set((prev.player.counterTriggers ?? []).map((trigger) => trigger.uid));
  const armedChains = new Set((prev.player.deathChains ?? []).map((chain) => chain.uid));
  // このカードを使う前から設置してあった常駐だけを数える(設置したカード自身は数えない)
  const armedTriggers = new Set((prev.player.modeTriggers ?? []).map((trigger) => trigger.uid));
  // 切り替えカード(標準):効果の前にモードを切り替える。自由な切り替えの回数は減らない
  const setProtocol = stats.effects.find((effect) => effect.type === 'setProtocol');
  if (setProtocol && state.player.protocol) changeProtocol(state, setProtocol.mode);
  noteProtocolUsed(state);
  const strikeChip = isAttack && !state.relicActivations?.strike_chip && activateRelic(state, 'strike_chip');
  const genesisBoost = isAttack && !state.attacksThisTurn && activateRelic(state, 'genesis_forbidden') ? 5 : 0;
  // 権限昇格(レッド)の上乗せは、このカードで侵入が増える前の段階で決まる
  const bonus = isAttack ? state.modifiers.nextAttackBonus + (strikeChip ? 3 : 0) + genesisBoost + privilegeAttackBonus(state.player.intrusion) +
    protocolAttackBonus(state.player.protocol, state.player.protocolOverride) : 0;
  const doubleDefense = kind === 'defense' && !state.relicActivations?.dual_exec && activateRelic(state, 'dual_exec');
  const times = 1 + Number(isAttack && state.modifiers.repeatNextAttack) +
    Number(doubleDefense || (card.injection === 'recurse' && firstUse));
  if (isAttack) {
    // 攻撃カードに乗った修正は、このカードで使い切る(7章)
    state.modifiers.nextAttackBonus = 0;
    state.modifiers.repeatNextAttack = false;
  }
  // カーネル権限奪取(レッド):この攻撃カードの基本ダメージ2倍
  const doubled = isAttack && Boolean(state.modifiers.doubleNextAttack);
  if (isAttack) delete state.modifiers.doubleNextAttack;
  if (stats.effects.some((effect) => effect.type === 'fullOutbreak')) state.fullOutbreak = true;

  const metrics = state.metrics ??= emptyCombat();
  const damageBefore = metrics.damage;
  metrics.energy += cost;
  const attackFrames: BattleSnapshot[] = [];
  const reflectedHits = isAttack && state.enemies.some((enemy) => enemy.act2Elite?.reflection) ? new Map<EnemyState, number>() : undefined;
  for (let t = 0; t < times; t++) {
    if (requiredFw > state.player.block) break;
    for (const effect of stats.effects) {
      if (state.status !== 'playing') break;
      const { hp, block } = state.player;
      const tagged = isAttack && hasInHand(state, 'surveillance_tag');
      const adjusted = effect.type === 'damage' ? {
        ...effect, amount: Math.max(0, effect.amount - (tagged ? 2 : 0)) * (doubled ? 2 : 1),
      } : effect.type === 'fwBurst' || effect.type === 'statusBurst' ? {
        ...effect, base: Math.max(0, effect.base - (tagged ? 2 : 0)) * (doubled ? 2 : 1),
      } : effect;
      const curseDamageBefore = metrics.curseDamage ?? 0;
      // 「次の攻撃+N」は1回目の発動で使い切る(2回発動の2回目には乗せない。乗せると+Nが倍になり、連撃と重なって極端に強くなる)
      applyEffect(state, adjusted, target, t === 0 ? bonus : 0, stats.effects, attackFrames, reflectedHits, isAttack, ctx);
      state.player.block -= domainBonus(state, 'fwBasis', Math.max(0, state.player.block - block), 8);
      metrics.fw += Math.max(0, state.player.block - block);
      metrics.healed += Math.max(0, state.player.hp - hp);
      metrics.received += Math.max(0, hp - state.player.hp - ((metrics.curseDamage ?? 0) - curseDamageBefore));
      notePeaks(state);
    }
  }
  if (kind === 'defense' && (state.player.disruptFw ?? 0) > 0) {
    // 攪乱プロトコル:妨害中の敵の数だけ、防御カードの FW が増える
    const disrupted = livingEnemies(state).filter(isDisrupted).length;
    const before = state.player.block;
    gainBlock(state, disruptionFw(state.player.disruptFw ?? 0, disrupted));
    metrics.fw += Math.max(0, state.player.block - before);
  }
  // 使ったときにモードを切り替えるカード(動的プロトコル最適化)は、使ったときのモードで判定する
  const bonusMode = shift ? startMode : state.player.protocol;
  if (kind === 'defense' && bonusMode === 'defense' && state.status === 'playing') {
    const before = state.player.block;
    gainBlock(state, PROTOCOL_DEFENSE_FW);
    metrics.fw += Math.max(0, state.player.block - before);
  }
  if (kind === 'utility' && bonusMode === 'recon' && state.status === 'playing' &&
    (state.player.protocolDraws ?? 0) < PROTOCOL_RECON_DRAW_CAP) {
    state.player.protocolDraws = (state.player.protocolDraws ?? 0) + 1;
    drawCards(state, 1);
  }
  const { hp: hpAfterEffects, block: blockAfterEffects } = state.player;
  runModeTriggers(state, kind, startMode, armedTriggers, attackFrames);
  runRedTriggers(state, ctx, {
    isAttack, target, cardEffects: stats.effects, armedCounters, armedChains,
    hits: (state.hitsThisTurn ?? 0) - hitsBefore, paid: (state.hpPaidThisTurn ?? 0) - paidBefore,
  }, attackFrames);
  if (isAttack) state.attacksThisTurn = (state.attacksThisTurn ?? 0) + 1;
  if (state.player.intrusion !== undefined) {
    const gain = privilegeGain(kind, stats.effects.some((effect) => effect.type === 'selfDamage')) +
      Number(isAttack && state.bruteForceTurn === state.turn);
    const before = privilegeTier(state.player.intrusion);
    state.player.intrusion = addIntrusion(state.player.intrusion, gain);
    const after = privilegeTier(state.player.intrusion);
    if (after !== before) addLog(state, `権限昇格:${PRIVILEGE_PROMPT[after]} になった。`, 'good', 'player');
  }
  const chainTarget = target?.hp ? target : livingEnemies(state)[0];
  if (isAttack && state.attacksThisTurn === 3 && chainTarget && activateRelic(state, 'chain_cpu')) damageEnemy(state, chainTarget, 4, false, false, false, 'other');
  if (kind === 'defense' && state.playedThisTurn.filter((used) =>
    getCardKind(state.cards[used]) === 'defense').length === 3 && activateRelic(state, 'defense_chip')) {
    gainBlock(state, 6);
  }
  if (card.injection === 'overload' || exhaustsOnPlay(stats)) exhaustCard(state, uid);
  else state.discard.push(uid);
  if (stats.effects.some((effect) => effect.type === 'wormReplicate')) replicateWorm(state, card);
  delete state.fullOutbreak;
  if (card.injection === 'defend') {
    const block = state.player.block;
    gainBlock(state, 3);
    state.player.block -= domainBonus(state, 'fwBasis', Math.max(0, state.player.block - block), 8);
  }
  if (card.injection === 'retrieve' && !prev.playedThisTurn?.includes(uid)) drawCards(state, 1);
  if (card.injection === 'repair' && firstUse) healPlayer(state, 2);
  if (card.injection === 'delay' && firstUse) state.injectedEnergyNextTurn = (state.injectedEnergyNextTurn ?? 0) + 1;
  if (card.injection === 'expose') {
    for (const enemy of target ? [target] : livingEnemies(state)) enemy.vulnerable = Math.max(enemy.vulnerable ?? 0, 1);
  }
  const injection = card.injection;
  if (injection && (
    ['fast', 'amplify', 'defend', 'overload', 'expose'].includes(injection) ||
    (firstUse && ['repair', 'recurse', 'delay'].includes(injection)) ||
    (injection === 'retrieve' && !prev.playedThisTurn?.includes(uid))
  )) recordInjection(state, injection);

  // 解析コンボ(補助 → 攻撃で1ターンに1回 帯域+1)
  if (kind === 'utility' && state.modifiers.reconCombo === 'none') {
    state.modifiers.reconCombo = 'ready';
  } else if (isAttack && state.modifiers.reconCombo === 'ready') {
    state.modifiers.reconCombo = 'done';
    state.player.energy += 1;
    addLog(state, '解析コンボ発動! 帯域 +1', 'good', 'player');
    if (state.relics.includes('adaptive_filter')) {
      gainBlock(state, ADAPTIVE_FILTER_FW);
      addLog(state, `[${RELIC_DEFINITIONS.adaptive_filter.name}] FW+${ADAPTIVE_FILTER_FW}`, 'good', 'player');
    }
  }

  metrics.healed += Math.max(0, state.player.hp - hpAfterEffects);
  metrics.fw += Math.max(0, state.player.block - blockAfterEffects);
  for (const enemy of livingEnemies(state)) {
    const elite = enemy.act1Elite;
    if (elite?.trap !== kind) continue;
    delete elite.trap;
    if (kind === 'attack') enemy.block += TRAPPER_ATTACK_FW;
    if (kind === 'defense') state.player.block = Math.max(0, state.player.block - TRAPPER_FW_LOSS);
    if (kind === 'utility') pollute(state, TRAPPER_NOISE, 'discard');
    addLog(state, `${enemy.name} // ${TRAP_LABEL[kind]} 発動`, 'bad', 'enemy', 'status');
  }
  for (const [enemy, dealt] of reflectedHits ?? []) {
    if (!enemy.hp || state.status !== 'playing') continue;
    const elite = enemy.act2Elite!;
    const amount = Math.min(elite.reflection ?? 0, Math.floor(dealt * REFLECTION_RATE));
    if (!amount) continue;
    elite.reflection! -= amount;
    const absorbed = Math.min(state.player.block, amount);
    const landed = Math.min(state.player.hp, amount - absorbed);
    state.player.block -= absorbed;
    state.player.hp -= landed;
    noteHpLoss(state, landed);
    metrics.blocked += absorbed;
    metrics.received += landed;
    state.damageTaken = (state.damageTaken ?? 0) + landed;
    addLog(state, `REFLECTOR // 反射 ${amount} · HP−${landed} / FW−${absorbed}`, 'bad', 'enemy', 'status');
    if (!state.player.hp && !revivePlayer(state)) state.status = 'lost';
    attackFrames.push(battleSnapshot(state));
  }
  const use = metrics.cards[uid] ??= { defId: card.defId, plays: 0, damage: 0 };
  use.plays += 1;
  use.damage += metrics.damage - damageBefore;

  const hits = state.enemies.flatMap((enemy, index) => {
    if (enemy.act2Elite?.withdrawn) return [];
    const before = prev.enemies[index];
    const hp = before.hp - enemy.hp;
    const fw = before.block - enemy.block;
    const effects = [hp > 0 ? `${hp}ダメージ` : '', fw > 0 ? `FWを${fw}削った` : ''].filter(Boolean);
    return effects.length ? [`あなた → ${enemy.name}：${effects.join('・')}`] : [];
  });
  const recovered = state.player.hp - prev.player.hp;
  const gainedFw = state.player.block - prev.player.block;
  if (recovered > 0) hits.push(`あなた：HPを${recovered}回復`);
  // HP を払う攻撃カード(例:HP−3／貫通22ダメージ)は、敵へのダメージだけでなく自分の HP 減少も残す
  if (recovered < 0 && hits.length > 0) hits.push(`あなた：HPを${-recovered}失った`);
  if (gainedFw > 0) hits.push(`あなた：FWを${gainedFw}獲得`);
  const statusEffect = stats.effects.some((effect) =>
    ['burn', 'burnAll', 'multiplyBurn', 'vulnerable', 'jam', 'consumeHeat', 'targetJam', 'targetVulnerable'].includes(effect.type));
  const detail = hits.length ? hits.join(' ／ ') : `あなた：${stats.text}`;
  addLog(state, `${detail}［${stats.name}${times === 2 ? '×2' : ''}］`, 'info', 'player', recovered > 0 ? 'heal' : statusEffect ? 'status' : undefined);
  const overload = state.player.conditions?.overload;
  if (overload && state.playedThisTurn.length === overload.amount) damagePlayerDirect(state, 4, 'statusDamage');
  if (trackBeastCard(state, kind, cost, stats.effects.some((effect) => /burn|heat/i.test(effect.type)))) {
    inflictStatus(state, 'erosion', 1, 3);
  }
  if (startMode) {
    const modes = state.modesUsedThisTurn ??= [];
    if (!modes.includes(startMode)) modes.push(startMode);
  }
  updatePhases(state);
  checkVictory(state);
  if (state.status !== 'playing' || !livingEnemies(state).some((enemy) => enemy.defId === 'null_overseer')) delete state.domain;
  notePeaks(state);
  return { state, accepted: true, attackFrames };
}

/** 「〜モードで〜カードを〜枚使うと」の常駐を数え、そろったら発動する(カードの使用としては数えない) */
function runModeTriggers(state: BattleState, kind: CardKind, startMode: ProtocolMode | undefined, armed: ReadonlySet<string>, attackFrames: BattleSnapshot[]): void {
  if (!startMode || state.status !== 'playing') return;
  for (const trigger of state.player.modeTriggers ?? []) {
    if (!armed.has(trigger.uid) || trigger.fired || trigger.mode !== startMode || trigger.kind !== kind) continue;
    trigger.count += 1;
    if (trigger.count < trigger.need) continue;
    trigger.fired = true;
    addLog(state, `[${trigger.name}] ${PROTOCOL_LABEL[trigger.mode]}モードで${trigger.need}枚:発動`, 'good', 'player');
    for (const effect of trigger.effects) {
      if (state.status !== 'playing') break;
      applyEffect(state, effect, undefined, 0, trigger.effects, attackFrames);
    }
  }
}

/** 常駐などの効果をまとめて働かせる(常駐の自動攻撃はカードの攻撃ではないので、ヒット・撃破には数えない) */
function applyTriggered(state: BattleState, effects: CardEffect[], attackFrames: BattleSnapshot[]): void {
  for (const effect of effects) {
    if (state.status !== 'playing') break;
    applyEffect(state, effect, undefined, 0, effects, attackFrames);
  }
}

/**
 * デス・チェインの撃破時の効果を出す。回復に1戦闘の上限(healCap)があるときは、残りの分だけ回復し、
 * 実際に増えた HP だけを記録する(最大 HP で回復できなかった分は上限を使わない)。回復以外の効果は上限のあとも出る(カード調整 Phase 3.1)
 */
function applyChainKill(state: BattleState, chain: DeathChainState, attackFrames: BattleSnapshot[]): void {
  for (const effect of chain.kill) {
    if (state.status !== 'playing') break;
    if (effect.type === 'heal' && chain.healCap !== undefined) {
      const room = Math.max(0, chain.healCap - (chain.healed ?? 0));
      if (room <= 0) continue;
      const before = state.player.hp;
      healPlayer(state, Math.min(effect.amount, room));
      chain.healed = (chain.healed ?? 0) + (state.player.hp - before);
      continue;
    }
    applyEffect(state, effect, undefined, 0, chain.kill, attackFrames);
  }
}

interface RedPlay {
  isAttack: boolean;
  target?: EnemyState;
  cardEffects: CardEffect[];
  armedCounters: ReadonlySet<string>;
  armedChains: ReadonlySet<string>;
  /** このカードで増えた攻撃ヒット数・払った HP */
  hits: number;
  paid: number;
}

/**
 * レッド(カード調整 Phase 3):カードの効果をすべて解決したあとで、撃破時の効果・デス・チェイン・ヒット数と払った HP の常駐を働かせる。
 * 連撃の途中に割り込まない。ここで起きたダメージや撃破は、ヒット数・撃破・HP 半分の到達に数えない(無限連鎖の防止)
 */
function runRedTriggers(state: BattleState, ctx: PlayContext, play: RedPlay, attackFrames: BattleSnapshot[]): void {
  if (state.status !== 'playing') return;
  // 倒れたあとに復活した敵(フェニックスの再構築など)は撃破に数えない
  const kills = [...ctx.kills].filter((uid) => state.enemies.some((enemy) => enemy.uid === uid && enemy.hp <= 0));
  // このカード自身の撃破時の効果(プロセス強制終了):対象を倒したときだけ。2回発動でも1回
  if (play.target && kills.includes(play.target.uid)) {
    for (const effect of play.cardEffects) if (effect.type === 'onKill') applyTriggered(state, effect.effects, attackFrames);
  }
  if (play.isAttack) {
    for (const chain of state.player.deathChains ?? []) {
      if (!play.armedChains.has(chain.uid) || state.status !== 'playing') continue;
      for (const uid of ctx.halved) {
        if (chain.reached.includes(uid)) continue;
        chain.reached.push(uid);
        if (!chain.half.length) continue;
        addLog(state, `[${chain.name}] 敵のHPを半分以下にした`, 'good', 'player');
        applyTriggered(state, chain.half, attackFrames);
      }
      for (let n = 0; n < kills.length; n++) {
        if (chain.killFired >= DEATH_CHAIN_KILL_CAP || !chain.kill.length) break;
        chain.killFired += 1;
        addLog(state, `[${chain.name}] 撃破:発動`, 'good', 'player');
        applyChainKill(state, chain, attackFrames);
      }
      const low = chain.lowStrike;
      if (low && chain.lowFired < low.max && state.status === 'playing') {
        const targets = livingEnemies(state).filter((enemy) => ctx.hitEnemies.has(enemy.uid) && ctx.lowBefore.has(enemy.uid));
        if (targets.length > 0) {
          chain.lowFired += 1;
          for (const enemy of targets) damageEnemy(state, enemy, low.amount, true, false, false, 'other');
          addLog(state, `[${chain.name}] 弱った敵に追加貫通${low.amount}`, 'good', 'player');
          attackFrames.push(battleSnapshot(state));
        }
      }
    }
  }
  for (const trigger of state.player.counterTriggers ?? []) {
    if (!play.armedCounters.has(trigger.uid)) continue;
    const gained = trigger.counter === 'hits' ? play.hits : play.paid;
    if (gained <= 0) continue;
    trigger.progress += gained;
    while (trigger.progress >= trigger.per && trigger.fired < trigger.max && state.status === 'playing') {
      trigger.progress -= trigger.per;
      trigger.fired += 1;
      addLog(state, `[${trigger.name}] ${trigger.counter === 'hits' ? `${trigger.per}ヒット` : `HP${trigger.per}`}:発動`, 'good', 'player');
      applyTriggered(state, trigger.effects, attackFrames);
    }
  }
}

/** ターン終了:手札を捨て、敵が予告どおりに動き、次のターンを始める */
export function endTurn(prev: BattleState): BattleState {
  if (prev.status !== 'playing') return prev;
  const state = clone(prev);
  const metrics = state.metrics ??= emptyCombat();
  if (state.hand.some((uid) => state.cards[uid].injection === 'residual')) {
    const previous = state.player.block;
    gainBlock(state, 2);
    metrics.fw += state.player.block - previous;
    recordInjection(state, 'residual');
  }
  state.lastEnemyActions = [];
  resolveTurnHazards(state);
  // 揮発は手札に残っていたら消去。キャッシュ(キーワード)とキャッシュ保持(改造)は手札に残る。ほかは捨て札へ
  const volatile = (uid: string) => hasKeyword(getCardStats(state.cards[uid]), 'ethereal');
  const kept = (uid: string) => !volatile(uid) &&
    (state.cards[uid].injection === 'retain' || hasKeyword(getCardStats(state.cards[uid]), 'retain'));
  for (const uid of state.hand.filter(volatile)) exhaustCard(state, uid);
  state.discard.push(...state.hand.filter((uid) => !volatile(uid) && !kept(uid)));
  state.hand = state.hand.filter(kept);
  const retainedByInjection = state.hand.filter((uid) => state.cards[uid].injection === 'retain').length;
  if (retainedByInjection) recordInjection(state, 'retain', retainedByInjection);
  if (state.turn === 1 && state.relics.includes('echo_overclock')) {
    const damage = Math.min(Math.max(0, state.player.hp - 1), ECHO_OVERCLOCK_HP);
    state.player.hp -= damage;
    noteHpLoss(state, damage);
    metrics.received += damage;
    if (damage) {
      recordAction(state, { kind: 'hazard', enemyUid: '', damage });
      addLog(state, `オーバークロック装置: HP−${damage}。`, 'bad');
    }
  }

  if (state.status === 'playing') {
    // ウイルス:自分のターンの終わり、敵が行動する前にダメージ(FW 無視)、3ターンで消える
    for (const enemy of livingEnemies(state)) {
      if (!enemy.hp || !enemy.burn) continue;
      const dealt = damageEnemy(state, enemy, enemy.burn.amount, true, true);
      addLog(state, `あなた → ${enemy.name}：ウイルスで${dealt}ダメージ`, 'good', 'player', 'status');
      enemy.burn.turns -= 1;
      if (enemy.burn.turns <= 0) delete enemy.burn;
      recordAction(state, { kind: 'burn', enemyUid: enemy.uid, damage: dealt });
    }
    // ロジックボム:ウイルスのあとで数字が1減り、0 になった爆弾が爆発する
    tickEnemyBombs(state, livingEnemies(state).filter((enemy) => enemy.bombs?.length), 1, true);
    updatePhases(state);
    checkVictory(state);
  }

  // 権限昇格(レッド):敵の行動で HP が減るか検知されたら、1段下がる(1ターンに1回まで)
  const hpBeforeEnemies = state.player.hp;
  const penaltyBeforeEnemies = state.player.energyPenalty;
  const coordinatedEncounter = state.enemies.some((enemy) => enemy.defId === 'hive' || enemy.defId === 'replicator' || enemy.defId === 'archive_guardian' && Boolean(enemy.act3Elite));
  const actors = coordinatedEncounter ? livingEnemies(state) : [...state.enemies];
  if (coordinatedEncounter) for (const enemy of actors) enemy.block = 0;
  for (const enemy of actors) {
    if (enemy.hp <= 0 || state.status !== 'playing') continue;
    // 敵のファイアウォールは、その敵の次の行動の前に消える
    if (!coordinatedEncounter) enemy.block = 0;
    const phase = enemy.phase;
    const stage = enemy.act3Elite;
    const elite = enemy.act2Elite;
    if (elite?.countdown) elite.countdown--;
    if (elite?.reflection !== undefined) delete elite.reflection;
    const move = getEnemyIntent(enemy, state.enemies, state);
    if (stage) runAct3EliteMove(state, enemy, move);
    else if (enemy.act2Elite) runAct2EliteMove(state, enemy, move);
    else if (enemy.act1Elite) runAct1EliteMove(state, enemy, move);
    else if (enemy.beast) runBeastMove(state, enemy);
    else runEnemyMove(state, enemy, move);
    const pattern = currentPattern(enemy);
    if (enemy.phase === phase) enemy.moveIndex = enemy.beast ? enemy.moveIndex + 1 : (enemy.moveIndex + 1) % pattern.length;
    if (enemy.act1Elite || enemy.act2Elite || stage) checkVictory(state);
    if (state.player.hp <= 0) {
      state.player.hp = 0;
      state.status = 'lost';
      addLog(state, '回線を切断された…ラン失敗。', 'bad');
    }
  }

  const intrusion = state.player.intrusion;
  if (state.status === 'playing' && intrusion !== undefined && state.privilegeShieldTurn !== state.turn &&
    (state.player.hp < hpBeforeEnemies || state.player.energyPenalty > penaltyBeforeEnemies)) {
    const demoted = demotePrivilege(intrusion);
    if (demoted !== intrusion) {
      state.player.intrusion = demoted;
      state.privilegeDetectedTurn = state.turn + 1;
      addLog(state, `DETECTED // 侵入を検知された。権限が ${PRIVILEGE_PROMPT[privilegeTier(demoted)]}(侵入${demoted})に下がった。`, 'bad', 'enemy');
    }
  }

  if (state.status === 'playing') {
    for (const enemy of livingEnemies(state)) {
      if (enemy.vulnerable) {
        enemy.vulnerable -= 1;
        if (enemy.vulnerable <= 0) delete enemy.vulnerable;
      }
      if (enemy.jammed) {
        enemy.jammed -= 1;
        if (enemy.jammed <= 0) delete enemy.jammed;
      }
    }
    updatePhases(state);
    checkVictory(state);
  }

  if (state.status === 'playing') {
    for (const enemy of livingEnemies(state)) {
      const elite = enemy.act3Elite;
      if (!elite) continue;
      elite.interference = 0;
      if (elite.resistance) {
        if (state.turn >= elite.resistance.until) {
          delete elite.resistance;
          delete elite.history;
        } else elite.resistance.remaining = ADAPT_CAP;
      }
    }
    startPlayerTurn(state);
  } else delete state.domain;
  notePeaks(state);
  return state;
}

/** 現在の状態でターンを終えた場合の、実際の遅延ダメージイベントを使う。 */
export function previewDelayedDamage(state: BattleState) {
  if (state.status !== 'playing' || (!state.player.conditions?.erosion &&
    !state.hand.some((uid) => state.cards[uid]?.defId === 'zero_day_infection') &&
    !state.enemies.some((enemy) => enemy.hp > 0 && enemy.burn))) return summarizeDelayedDamage([]);
  return summarizeDelayedDamage(endTurn(state).lastEnemyActions);
}

export function summarizeDelayedDamage(events: readonly EnemyActionEvent[]) {
  const enemies = new Map<string, number>();
  let player = 0;
  for (const event of events) {
    if (event.kind === 'erosion') player += event.damage;
    if (event.kind === 'burn') enemies.set(event.enemyUid, (enemies.get(event.enemyUid) ?? 0) + event.damage);
  }
  return { player, enemies };
}

/** 敵のターンの出来事を、その直後の HP・FW と一緒に記録する */
function recordAction(state: BattleState, event: EnemyActionKind): void {
  state.lastEnemyActions.push({ ...event, after: battleSnapshot(state) });
}

function battleSnapshot(state: BattleState): BattleSnapshot {
  return {
    playerHp: Math.max(0, state.player.hp),
    playerBlock: state.player.block,
    ...(state.player.decoys ? { playerDecoys: state.player.decoys.map((d) => ({ ...d })) } : {}),
    turnDamage: state.turnDamage,
    domain: state.domain ? { ...state.domain } : undefined,
    playerConditions: Object.fromEntries(Object.entries(state.player.conditions ?? {}).map(([id, condition]) => [id, { ...condition }])),
    enemies: state.enemies.map((e) => ({ uid: e.uid, hp: e.hp, block: e.block, ...(e.act3Elite ? { act3Elite: { ...e.act3Elite, resistance: e.act3Elite.resistance ? { ...e.act3Elite.resistance } : undefined } } : {}), ...(e.act2Elite ? { act2Elite: { ...e.act2Elite } } : {}), ...(e.defId === 'replicator_clone' ? { summoned: { ...e, act2Elite: { ...e.act2Elite! } } } : {}), ...(e.act1Elite ? { act1Elite: { ...e.act1Elite } } : {}), ...(e.burn ? { burn: { ...e.burn } } : {}) })),
  };
}

function runBeastMove(state: BattleState, enemy: EnemyState): void {
  const boss = enemy.beast!;
  const move = beastAction(enemy);
  const recovered = Math.min(enemy.maxHp - enemy.hp, beastRegen(boss, enemy.phase));
  enemy.hp += recovered;
  boss.regenerated += recovered;
  addLog(state, `${move.name} · 超速再生 +${recovered}`, 'bad', 'enemy');
  if (move.block) {
    enemy.block += move.block;
    recordAction(state, { kind: 'block', enemyUid: enemy.uid, amount: move.block });
  }
  for (const status of move.statuses ?? []) inflictStatus(state, status, 1, 2);
  if (move.statuses && !move.amount && !move.energy) recordAction(state, { kind: 'beast-roar', enemyUid: enemy.uid });
  if (move.pollution) {
    pollute(state, move.pollution, 'discard');
    recordAction(state, { kind: 'noise', enemyUid: enemy.uid, count: move.pollution });
  }
  if (move.energy) {
    const amount = 1 + Number(boss.level >= 3);
    state.player.energyPenalty = Math.max(state.player.energyPenalty, amount);
    recordAction(state, { kind: 'detect', enemyUid: enemy.uid, amount });
  }
  if (move.strip) state.player.block = Math.ceil(state.player.block / 2);
  else if (boss.adaptation === 'defense' && move.amount) {
    state.player.block = Math.ceil(state.player.block * beastFwKeep(boss));
  }
  if (boss.adaptation === 'cheap' && move.amount) inflictStatus(state, 'lockout', 1, 2);
  if (boss.judgment === 1) {
    boss.judgments += 1;
    boss.judgment = Math.max(3, (enemy.phase === 4 ? 4 : 6) - Number(boss.level >= 3));
  } else if (boss.judgment > 1) boss.judgment -= 1;
  if (move.amount) enemyAttack(state, enemy, move.amount, move.hits);
  if (state.status !== 'playing') return;
  if (move.analyze) learnBeast(boss);
  else {
    boss.adaptation = undefined;
    if (state.turn % 3 === 0) boss.pressure = {};
  }
  if (state.turn >= BEAST_STATS.enrageTurn) enemy.attackBonus += beastEnrage(boss, enemy.phase);
}

function runAct1EliteMove(state: BattleState, enemy: EnemyState, move: EnemyMove): void {
  const elite = enemy.act1Elite!;
  const step = elite.step % ELITE_PATTERNS[enemy.defId].length;
  addLog(state, `${enemy.name} // ${move.label}`, 'bad', 'enemy');
  switch (enemy.defId) {
    case 'overdrive': {
      if (elite.cooling) {
        enemy.hp = Math.max(0, enemy.hp - 8);
        enemy.vulnerable = Math.max(enemy.vulnerable ?? 0, 3);
        elite.gauge = 0;
        elite.cooling = false;
        recordAction(state, { kind: 'elite', enemyUid: enemy.uid, label: '強制冷却' });
        return;
      }
      if (elite.gauge === 6) {
        elite.cooling = true;
        runEnemyMove(state, enemy, move);
        return;
      }
      const choice = eliteChoice(enemy);
      elite.gauge = Math.min(6, elite.gauge + (choice % 2 === 0 ? 1 : 2));
      elite.lastNormal = choice;
      elite.rng = eliteRoll(elite.rng);
      break;
    }
    case 'breaker':
      if (step === 3 && elite.repairPlanned) {
        elite.armor = Math.min(BREAKER_ARMOR, elite.armor + BREAKER_REPAIR);
        elite.repaired = true;
      } else if (step === 3 || step === 5) enemy.vulnerable = Math.max(enemy.vulnerable ?? 0, 2);
      break;
    case 'trapper':
      delete elite.trap;
      if (step === 0 || step === 2) {
        elite.trap = eliteTrap(enemy);
        elite.lastTrap = elite.trap;
        elite.rng = eliteRoll(elite.rng);
      }
      break;
    case 'hive':
      if (move.type === 'block' && move.amount === 0) {
        const drones = state.enemies.filter((ally) => ally.defId === 'hive_drone');
        if (step === 4) {
          const drone = drones.find((ally) => ally.hp === 0);
          if (drone) {
            drone.hp = Math.ceil(drone.maxHp / 2);
            drone.block = 0;
            delete drone.burn;
            delete drone.vulnerable;
            delete drone.jammed;
            elite.revived = true;
          }
        } else {
          const live = drones.filter((ally) => ally.hp > 0);
          if (live.some((ally) => ally.hp < ally.maxHp)) {
            for (const drone of live) drone.hp = Math.min(drone.maxHp, drone.hp + HIVE_HEAL);
          } else {
            for (const drone of live) drone.block += HIVE_FW;
          }

        }
      }
      break;
    case 'zero_trust_gate':
      if (step === 5) enemy.vulnerable = Math.max(enemy.vulnerable ?? 0, 3);
      break;
  }
  elite.step++;
  if (move.type === 'block' && !move.amount) recordAction(state, { kind: 'elite', enemyUid: enemy.uid, label: move.label ?? '' });
  else runEnemyMove(state, enemy, move);
  if (enemy.defId === 'breaker' && step === 2) elite.repairPlanned = !elite.repaired && elite.armor <= BREAKER_ARMOR - BREAKER_REPAIR;
}

function reactToAct3Damage(state: BattleState, enemy: EnemyState, source: DamageSource, damage: number): void {
  const elite = enemy.act3Elite!;
  if (enemy.defId === 'adapt') {
    elite.history = (elite.history ?? []).filter((hit) => hit.turn >= state.turn - 1);
    const prior = elite.history.findIndex((hit) => hit.turn === state.turn && hit.source === source);
    const total = prior < 0 ? damage : elite.history.splice(prior, 1)[0].damage + damage;
    elite.history.push({ turn: state.turn, source, damage: total });
  }
  if (enemy.defId === 'judgement' && elite.step % 6 === 4) {
    const previous = elite.interference ?? 0;
    elite.interference = previous + damage;
    elite.energy = Math.max(40, (elite.energy ?? 100) - Math.floor(elite.interference / 2) + Math.floor(previous / 2));
  }
  if (enemy.defId === 'phoenix' && enemy.hp === 0 && !elite.revived) {
    elite.revived = true;
    elite.step = 0;
    enemy.hp = Math.max(1, Math.round(enemy.maxHp * PHOENIX_REVIVE_RATIO));
    enemy.block = 0;
    enemy.attackBonus += 2;
    addLog(state, `PHOENIX // 再構築 · HP+${enemy.hp}`, 'bad', 'enemy', 'heal');
  }
}

function runAct3EliteMove(state: BattleState, enemy: EnemyState, move: EnemyMove): void {
  const elite = enemy.act3Elite!;
  elite.step++;
  const action = move.act3Action;
  let detail = move.label ?? '';
  let boostAfter = 0;
  if (enemy.defId === 'null_overseer') delete state.domain;
  if (enemy.defId === 'archive_guardian' && enemy.phase === 1) {
    const fw = 4 * archiveGuards(state.enemies, enemy).length;
    if (fw > 0) {
      enemy.block += fw;
      recordAction(state, { kind: 'block', enemyUid: enemy.uid, amount: fw });
    }
  }

  switch (action) {
    case 'adaptation': {
      const source = adaptSource(elite, state.turn);
      if (source) elite.resistance = { source, until: state.turn + 2, remaining: ADAPT_CAP };
      break;
    }
    case 'refactor':
      delete elite.resistance;
      delete elite.history;
      enemy.vulnerable = Math.max(enemy.vulnerable ?? 0, 3);
      break;
    case 'charge20':
    case 'charge25':
    case 'charge35':
      elite.energy = Math.min(100, (elite.energy ?? 0) + (action === 'charge35' ? 35 : action === 'charge25' ? 25 : 20));
      break;
    case 'judgement':
      detail += ` · 審判${elite.energy ?? 100}`;
      elite.energy = 0;
      break;
    case 'cooldown':
    case 'ember':
      enemy.hp = Math.max(0, enemy.hp - (action === 'cooldown' ? 12 : 8));
      enemy.vulnerable = Math.max(enemy.vulnerable ?? 0, 3);
      break;
    case 'compression':
    case 'reversal':
    case 'stasis':
    case 'liberation':
      state.domain = { kind: action };
      if (action === 'liberation') enemy.vulnerable = Math.max(enemy.vulnerable ?? 0, 2);
      break;
    case 'restore':
      enemy.hp = Math.min(enemy.maxHp, enemy.hp + 8);
      elite.repairs = (elite.repairs ?? 0) + 1;
      break;
    case 'ignite':
      if ((elite.boost ?? 0) < 2) boostAfter = 1;
      break;
    case 'audit':
      if ((state.playedThisTurn?.length ?? 0) >= 5 && (elite.boost ?? 0) < 4) boostAfter = 2;
      break;
    case 'expose':
    case 'purgeInfection':
      if (action === 'purgeInfection') elite.infection = 0;
      enemy.vulnerable = Math.max(enemy.vulnerable ?? 0, 3);
      break;
    case 'sync':
      for (const guard of archiveGuards(state.enemies, enemy)) guard.block += 8;
      break;
    case 'repair':
      for (const guard of archiveGuards(state.enemies, enemy)) guard.hp = Math.min(guard.maxHp, guard.hp + 6);
      elite.repairs = (elite.repairs ?? 0) + 1;
      break;
    case 'infect': {
      const generated = pollute(state, Math.min(2, 8 - (elite.generated ?? 0)), enemy.phase === 2 ? 'hand' : 'discard');
      elite.generated = (elite.generated ?? 0) + generated;
      elite.infection = Math.min(8, (elite.infection ?? 0) + generated);
      detail += ` · 生成${generated}`;
      break;
    }
  }
  addLog(state, `${enemy.name} // ${detail}`, 'bad', 'enemy');
  if (action) recordAction(state, { kind: 'elite', enemyUid: enemy.uid, label: detail, action });
  if (move.type !== 'block' || move.amount) runEnemyMove(state, enemy, move);
  if (boostAfter && enemy.hp > 0) {
    elite.boost = (elite.boost ?? 0) + boostAfter;
    enemy.attackBonus += boostAfter;
    recordAction(state, { kind: 'buff', enemyUid: enemy.uid, amount: boostAfter });
  }
}

function runAct2EliteMove(state: BattleState, enemy: EnemyState, move: EnemyMove): void {
  const elite = enemy.act2Elite!;
  const action = move.eliteAction;
  const energy = elite.energy ?? 0;
  let detail = move.label ?? '';
  let handled = false;
  addLog(state, `${enemy.name} // ${detail}`, 'bad', 'enemy');
  switch (action) {
    case 'reflect':
      elite.reflection = REFLECTION_CAP;
      break;
    case 'absorb': {
      const absorbed = Math.min(PARASITE_ABSORB, state.player.block);
      state.player.block -= absorbed;
      elite.energy = Math.min(PARASITE_CAP, energy + absorbed);
      detail = `防壁吸収 · FW−${absorbed}`;
      addLog(state, detail, 'bad', 'enemy', 'status');
      break;
    }
    case 'drain':
      if (move.type === 'attack') {
        const damage = enemyAttack(state, enemy, move.amount, move.hits ?? 1);
        if (enemy.hp > 0) {
          const recovered = Math.min(enemy.maxHp - enemy.hp, 4, Math.floor(damage / 4));
          enemy.hp += recovered;
          detail = `ドレインバイト · HP+${recovered}`;
        }
        handled = true;
      }
      break;
    case 'burst':
    case 'grow':
      elite.energy = 0;
      detail += ` · 寄生エネルギー${energy}消費`;
      break;
    case 'purge':
      elite.energy = 0;
      enemy.vulnerable = Math.max(enemy.vulnerable ?? 0, 3);
      break;
    case 'charge':
      elite.countdown = 3;
      elite.stability = CHRONOS_STABILITY;
      break;
    case 'collapse':
      delete elite.stability;
      delete elite.countdown;
      break;
    case 'interrupt':
      delete elite.interrupted;
      delete elite.stability;
      enemy.vulnerable = Math.max(enemy.vulnerable ?? 0, 3);
      elite.step = -1;
      break;
    case 'summon': {
      const cloneDef = ENEMY_DEFINITIONS.replicator_clone;
      const scale = getSecurityScale(state.securityLevel ?? 0);
      const maxHp = Math.round(Math.round(cloneDef.maxHp * ACT_ENEMY_SCALE[2].hp) * scale.enemyHp);
      const ordinal = (elite.spawned ?? 0) + 1;
      const offset = (ordinal - 1) % cloneDef.pattern.length;
      elite.spawned = ordinal;
      state.enemies.push({
        uid: `replica-${ordinal}`, defId: cloneDef.id, name: `REPLICA ${ordinal}`, icon: cloneDef.icon,
        hp: maxHp, maxHp, block: 0, weakness: cloneDef.weakness, attackBonus: 0, phase: 1, moveIndex: offset,
        attackScale: ACT_ENEMY_SCALE[2].attack * scale.enemyAttack, securityBonus: scale.attackBonus,
        act2Elite: { step: offset, rng: 0 },
      });
      detail = `自己複製 · REPLICA ${ordinal}`;
      break;
    }
    case 'cloneGuard':
      for (const clone of replicas(state.enemies)) clone.block += 6;
      break;
    case 'merge': {
      const clone = replicas(state.enemies).find((ally) => ally.uid === elite.mergeUid);
      if (clone) {
        const recovered = Math.min(enemy.maxHp - enemy.hp, REPLICA_MERGE_HEAL, Math.floor(clone.hp / 2));
        enemy.hp += recovered;
        withdrawReplica(clone);
        const bonus = Math.max(0, Math.min(REPLICA_MERGE_ATTACK, REPLICA_MERGE_ATTACK_CAP - (elite.mergeBonus ?? 0)));
        enemy.attackBonus += bonus;
        elite.mergeBonus = (elite.mergeBonus ?? 0) + bonus;
        detail = `再統合 · ${clone.name} / HP+${recovered} / 攻撃+${bonus}`;
      }
      break;
    }
    case 'offense':
      enemy.block = 0;
      elite.offensive = true;
      break;
    case 'defense':
      elite.offensive = false;
      break;
    case 'recalibrate':
      enemy.vulnerable = Math.max(enemy.vulnerable ?? 0, 3);
      break;
    case 'corrupt':
    case 'overload':
      enemy.vulnerable = Math.max(enemy.vulnerable ?? 0, 2);
      break;
  }

  const step = elite.step % ACT2_PATTERNS[enemy.defId].length;
  if (enemy.defId === 'parasite' && step === 2) elite.rng = eliteRoll(elite.rng);
  if (enemy.defId === 'replicator') {
    if (step === 3 && elite.step < 6 || step === 2 && elite.step >= 6) {
      elite.mergeUid = replicas(state.enemies)[0]?.uid;
    } else if (action === 'merge' || action === 'corrupt') {
      delete elite.mergeUid;
      if (step === 3) elite.step++;
    }
  }
  elite.step++;
  if (action) recordAction(state, { kind: 'elite', enemyUid: enemy.uid, label: detail, action });
  if (!handled && (move.type !== 'block' || move.amount)) runEnemyMove(state, enemy, move);
}

function runEnemyMove(state: BattleState, enemy: EnemyState, move: EnemyMove): void {
  const push = (event: EnemyActionKind) => recordAction(state, event);
  switch (move.type) {
    case 'status':
      inflictStatus(state, move.id, move.amount, move.turns);
      if (move.damage) enemyAttack(state, enemy, move.damage, 1);
      break;
    case 'swarm':
    case 'pollutionStrike':
      enemyAttack(state, enemy, move.amount, 1);
      break;
    case 'pollute':
      pollute(state, move.count, move.destination);
      break;
    case 'regenerate': {
      const recovered = Math.min(enemy.maxHp - enemy.hp, move.amount);
      enemy.hp += recovered;
      addLog(state, `${enemy.name} がHPを${recovered}回復した。`, 'bad', 'enemy', 'heal');
      break;
    }
    case 'watch': {
      enemyAttack(state, enemy, move.amount, 1);
      const prediction = predictConditionalMove(state, move);
      if (enemy.hp > 0 && state.player.hp > 0 && prediction?.kind === 'watch' && prediction.triggers) {
        if (move.boost) {
          enemy.attackBonus += move.boost;
          push({ kind: 'buff', enemyUid: enemy.uid, amount: move.boost });
        }
        enemyAttack(state, enemy, move.extra, 1);
      }
      break;
    }
    case 'mirror': {
      const prediction = predictConditionalMove(state, move);
      if (prediction?.kind === 'mirror' && !prediction.enemyBlocks) enemyAttack(state, enemy, move.amount, 1);
      else runEnemyMove(state, enemy, { type: 'block', amount: move.block });
      break;
    }
    case 'support': {
      const allies = livingEnemies(state).filter((ally) => ally.uid !== enemy.uid);
      if (!allies.length) {
        runEnemyMove(state, enemy, { type: 'block', amount: move.block });
        break;
      }
      for (const ally of allies) {
        ally.hp = Math.min(ally.maxHp, ally.hp + move.heal);
        ally.block += move.block;
        ally.attackBonus += move.buff;
        push({ kind: 'block', enemyUid: ally.uid, amount: move.block });
      }
      addLog(state, `${enemy.name} が味方を修復・強化した。`, 'bad', 'enemy');
      break;
    }
    case 'blockAttack':
      enemy.block += move.block;
      push({ kind: 'block', enemyUid: enemy.uid, amount: move.block });
      enemyAttack(state, enemy, move.amount, 1);
      break;
    case 'attack':
      enemyAttack(state, enemy, move.amount, move.hits ?? 1, enemy.act2Elite || enemy.act3Elite ? move.label : undefined);
      break;
    case 'block':
      enemy.block += move.amount;
      push({ kind: 'block', enemyUid: enemy.uid, amount: move.amount });
      addLog(state, `${enemy.name} がFW${move.amount}を張った。`, 'info', 'enemy');
      break;
    case 'buff':
      enemy.attackBonus += move.amount;
      push({ kind: 'buff', enemyUid: enemy.uid, amount: move.amount });
      addLog(state, `${enemy.name} の攻撃力が+${move.amount}された。`, 'bad', 'enemy');
      break;
    case 'detect':
      if (move.damage) enemyAttack(state, enemy, move.damage, 1, move.label);
      state.player.energyPenalty += move.amount;
      push({ kind: 'detect', enemyUid: enemy.uid, amount: move.amount });
      addLog(state, `${enemy.name} → あなた：検知、次のターンの帯域−${move.amount}`, 'bad', 'enemy', 'status');
      break;
    case 'interfere':
    case 'noise':
      for (let i = 0; i < move.count; i++) {
        const uid = `noise-${state.nextUid++}`;
        state.cards[uid] = { uid, defId: 'noise', level: 1, xp: 0 };
        if (move.type === 'interfere') state.drawPile.unshift(uid);
        else state.discard.push(uid);
      }
      push({ kind: 'noise', enemyUid: enemy.uid, count: move.count });
      addLog(state, `${enemy.name} → あなた：ノイズ${move.count}枚`, 'bad', 'enemy', 'status');
      break;
  }
}

/** 敵の攻撃。amount は攻撃力の上乗せを含んだ値 */
function enemyAttack(state: BattleState, enemy: EnemyState, amount: number, hits: number, label?: string): number {
  const metrics = state.metrics ??= emptyCombat();
  const tracking = state.player.conditions?.tracking?.amount ?? 0;
  let damage = 0;
  let blocked = 0;
  let decoyTotal = 0;
  for (let i = 0; i < hits; i++) {
    // ブルーのデコイシールド:先頭のデコイが先に受け、超えたぶんだけ FW → HP に来る
    const decoyHit = hitDecoy(state.player.decoys, amount + tracking);
    if (state.player.decoys) state.player.decoys = decoyHit.decoys;
    if (state.player.hunting && decoyHit.absorbed > 0) {
      // 脅威ハンティング:デコイを殴った敵に痕跡がたまる
      traceEnemy(state, enemy, TRACE_PER_DECOY_HIT + (state.player.beaconTrace ?? 0), 'enemy');
      delete state.player.beaconTrace;
    }
    const incoming = amount + tracking - decoyHit.absorbed;
    const base = Math.max(0, amount - decoyHit.absorbed);
    const absorbed = Math.min(state.player.block, incoming);
    const landed = Math.min(state.player.hp, incoming - absorbed);
    const trackedDamage = landed - Math.min(state.player.hp, Math.max(0, base - state.player.block));
    if (trackedDamage > 0) metrics.statusDamage = (metrics.statusDamage ?? 0) + trackedDamage;
    state.player.block -= absorbed;
    state.player.hp -= landed;
    noteHpLoss(state, landed);
    state.damageTaken = (state.damageTaken ?? 0) + landed;
    metrics.blocked += absorbed;
    metrics.received += landed;
    blocked += absorbed;
    damage += landed;
    decoyTotal += decoyHit.absorbed;
    recordAction(state, { kind: 'attack', enemyUid: enemy.uid, ...(label ? { label } : {}), damage: landed, blocked: absorbed, hits, hit: i + 1, ...(decoyHit.absorbed ? { decoy: decoyHit.absorbed } : {}) });
    if (decoyHit.broken && enemy.hp > 0) {
      const dealt = damageEnemy(state, enemy, decoyTrapDamage(decoyHit.broken), false, false, true);
      recordAction(state, { kind: 'retaliate', enemyUid: enemy.uid, damage: dealt });
      addLog(state, `デコイが割れて罠が起動。${enemy.name} に${dealt}ダメージ。`, 'good', 'player');
      updatePhases(state);
      checkVictory(state);
      if (enemy.hp <= 0 || state.status !== 'playing') break;
    }
    if (state.player.hp <= 0) break;
    if (landed > 0 && state.player.hp <= state.player.maxHp * .3 &&
      !state.relicActivations?.panic_shield && activateRelic(state, 'panic_shield')) {
      const previous = state.player.block;
      gainBlock(state, 8);
      metrics.fw += state.player.block - previous;
    }
    if (state.damageTaken >= 15 && !state.relicActivations?.adaptive_ai &&
      activateRelic(state, 'adaptive_ai')) {
      const previous = state.player.block;
      gainBlock(state, 10);
      metrics.fw += state.player.block - previous;
    }
    notePeaks(state);
  }
  if (state.player.hp <= 0 && !revivePlayer(state)) state.status = 'lost';
  addLog(state, `${enemy.name} → あなた：${damage}ダメージ${decoyTotal ? `（デコイが${decoyTotal}受け止め）` : ''}${blocked ? `（FWで${blocked}防御）` : ''}`, damage > 0 ? 'bad' : 'info', 'enemy');

  // 反撃:次に受ける攻撃1回で、攻撃してきた敵にダメージ(FW で全部防いでも発動する)
  if (state.player.retaliate > 0 && enemy.hp > 0) {
    noteCounterattack(state);
    const dealt = damageEnemy(state, enemy, state.player.retaliate, false, false, true);
    recordAction(state, { kind: 'retaliate', enemyUid: enemy.uid, damage: dealt });
    addLog(state, `反撃で ${enemy.name} に${dealt}ダメージ。`, 'good', 'player');
    state.player.retaliate = 0;
    updatePhases(state);
    checkVictory(state);
  }
  return damage;
}

/** 戦闘中に帯域0で緊急ツールを使う */
/** モードを変える(切り替えの回数は数えない)。ホットスワップがあれば引く */
function changeProtocol(state: BattleState, mode: ProtocolMode): boolean {
  if (!state.player.protocol || state.player.protocol === mode) return false;
  state.player.protocol = mode;
  state.player.protocolSwitched = (state.player.protocolSwitched ?? 0) + 1;
  addLog(state, `プロトコル切替:${PROTOCOL_LABEL[mode]}モード`, 'info', 'player');
  // ホットスワップ系(何枚置いても合計で)のドローは1ターン HOT_SWAP_DRAW_CAP 枚まで。切り替え自体は制限しない
  const hotSwap = Math.min(state.player.hotSwap ?? 0, HOT_SWAP_DRAW_CAP - (state.player.hotSwapDraws ?? 0));
  if (hotSwap > 0) {
    state.player.hotSwapDraws = (state.player.hotSwapDraws ?? 0) + hotSwap;
    drawCards(state, hotSwap);
    addLog(state, `[ホットスワップ] ${hotSwap}枚引いた${state.player.hotSwapDraws >= HOT_SWAP_DRAW_CAP ? `(このターンの上限${HOT_SWAP_DRAW_CAP}枚)` : ''}`, 'good', 'player');
  }
  return true;
}

/** 標準のプロトコル切替:エネルギーなしでモードを変える(1ターン1回+切り替えカードで増えた分) */
export function switchProtocol(prev: BattleState, mode: ProtocolMode): PlayResult {
  if (prev.status !== 'playing') return { state: prev, accepted: false, reason: '戦闘は終わっています。' };
  if (!prev.player.protocol) return { state: prev, accepted: false, reason: 'プロトコル切替は標準侵入者だけが使えます。' };
  if (prev.player.protocol === mode) return { state: prev, accepted: false, reason: `すでに${PROTOCOL_LABEL[mode]}モードです。` };
  if ((prev.player.protocolSwitches ?? 0) <= 0) return { state: prev, accepted: false, reason: 'このターンはもう切り替えられません。' };
  const state = clone(prev);
  state.player.protocolSwitches = (state.player.protocolSwitches ?? 0) - 1;
  changeProtocol(state, mode);
  return { state, accepted: true };
}

export function activateBattleTool(prev: BattleState, toolIndex: number): PlayResult {
  if (prev.status !== 'playing') return { state: prev, accepted: false, reason: '戦闘は終わっています。' };
  const toolId = prev.tools[toolIndex];
  if (!toolId) return { state: prev, accepted: false, reason: 'ツールがありません。' };
  const def = TOOL_DEFINITIONS[toolId];
  const state = clone(prev);
  state.tools.splice(toolIndex, 1);
  const metrics = state.metrics ??= emptyCombat();
  metrics.tools += 1;

  switch (toolId) {
    case 'cleanse_patch': {
      const previous = state.player.block;
      cleanse(state, 2);
      metrics.fw += state.player.block - previous;
      break;
    }
    case 'status_shield':
      state.player.statusGuard = Math.min(2, (state.player.statusGuard ?? 0) + 1);
      addLog(state, '次のデバフを防ぐ。', 'good', 'player', 'status');
      break;
    case 'hotfix':
      healPlayer(state, 12);
      metrics.healed += state.player.hp - prev.player.hp;
      addLog(state, `あなた：HPを${state.player.hp - prev.player.hp}回復［${def.name}］`, 'good', 'player', 'heal');
      break;
    case 'overclock':
      state.player.energy += 2;
      addLog(state, `[ツール:${def.name}] 帯域 +2`, 'good', 'player');
      break;
    case 'packet_purge': {
      const removedNoise = state.hand.filter((uid) => state.cards[uid]?.defId === 'noise');
      consumePollution(state, removedNoise);
      const removed = removedNoise.length;
      state.hand = state.hand.filter((uid) => state.cards[uid]?.defId !== 'noise');
      drawCards(state, 2);
      addLog(state, `[ツール:${def.name}] ノイズ${removed}枚破棄＋2枚ドロー`, 'good', 'player');
      break;
    }
    case 'jammer_pulse':
      for (const enemy of livingEnemies(state)) {
        enemy.vulnerable = (enemy.vulnerable ?? 0) + 2;
        jamEnemy(state, enemy, 2);
      }
      addLog(state, `あなた → 敵全体：脆弱・ジャミング各2ターン［${def.name}］`, 'good', 'player', 'status');
      break;
  }
  notePeaks(state);
  return { state, accepted: true };
}

export interface CardCombatPreview {
  displayText: string;
  damageDelta: 'up' | 'down' | 'same';
  blockDelta: 'up' | 'down' | 'same';
  notes: string[];
}

/**
 * 現在の戦闘状態(モード補正・バフ・弱点・脆弱・デバフ)を反映した、手札カードの最終ダメージ/FWと計算内訳を返す。
 * 実際の playCard の計算式と一致させ、カード面とホバー詳細で「なぜその数値になるか」を可視化する。
 */
export function previewCardCombatNumbers(
  state: BattleState,
  uid: string,
  targetEnemyUid?: string,
): CardCombatPreview {
  const card = state.cards[uid];
  if (!card) return { displayText: '', damageDelta: 'same', blockDelta: 'same', notes: [] };
  const stats = getCardStats(card);
  const kind = getCardKind(card);
  const isAttack = kind === 'attack';
  let displayText = stats.text;
  let damageDelta: 'up' | 'down' | 'same' = 'same';
  let blockDelta: 'up' | 'down' | 'same' = 'same';
  const notes: string[] = [];

  const setProtocol = stats.effects.find((e) => e.type === 'setProtocol');
  const effectiveProtocol = setProtocol && state.player.protocol ? setProtocol.mode : state.player.protocol;
  const living = livingEnemies(state);

  // 1. 攻撃ダメージの最終値と内訳
  const dmgEffect = stats.effects.find((e) => e.type === 'damage');
  if (dmgEffect && isAttack) {
    const nextBonus = state.modifiers.nextAttackBonus;
    const strikeChip = state.relics.includes('strike_chip') && !state.relicActivations?.strike_chip ? 3 : 0;
    const genesisBoost = state.relics.includes('genesis_forbidden') && !state.attacksThisTurn ? 5 : 0;
    const privBonus = privilegeAttackBonus(state.player.intrusion);
    const protoAtk = protocolAttackBonus(effectiveProtocol, state.player.protocolOverride);
    const totalBonus = nextBonus + strikeChip + genesisBoost + privBonus + protoAtk;
    const tagged = hasInHand(state, 'surveillance_tag') ? 2 : 0;
    const doubled = Boolean(state.modifiers.doubleNextAttack);

    const rawAmount = dmgEffect.amount;
    const hits = dmgEffect.hits ?? 1;
    const afterBase = Math.max(0, rawAmount - tagged) * (doubled ? 2 : 1);
    const firstBase = afterBase + totalBonus;
    const restBase = afterBase;

    const targetEnemy =
      dmgEffect.target === 'all'
        ? living.length === 1
          ? living[0]
          : undefined
        : targetEnemyUid
          ? living.find((e) => e.uid === targetEnemyUid)
          : living.length === 1
            ? living[0]
            : undefined;

    const allWeak =
      dmgEffect.target === 'all' && living.length > 1 && living.every((e) => doesCardHitWeakness(stats, e));
    const allVuln =
      dmgEffect.target === 'all' &&
      living.length > 1 &&
      living.every((e) => (e.vulnerable ?? 0) > 0 || isIdentified(e));

    const isWeak = targetEnemy ? doesCardHitWeakness(stats, targetEnemy) : allWeak;
    const isVuln = targetEnemy ? (targetEnemy.vulnerable ?? 0) > 0 || isIdentified(targetEnemy) : allVuln;

    const applyMultipliers = (val: number) => {
      const afterWeak = isWeak ? Math.floor(val * 1.5) : val;
      return isVuln ? Math.floor(afterWeak * 1.5) : afterWeak;
    };

    const firstFinal = applyMultipliers(firstBase);
    const restFinal = applyMultipliers(restBase);

    if (firstFinal !== rawAmount || restFinal !== rawAmount) {
      damageDelta = firstFinal > rawAmount ? 'up' : 'down';
      const parts: string[] = [`基本${rawAmount}`];
      if (tagged > 0) parts.push(`監視タグ-${tagged}`);
      if (doubled) parts.push('2倍');
      if (protoAtk > 0) parts.push(`攻撃モード+${protoAtk}`);
      if (privBonus > 0) parts.push(`権限+${privBonus}`);
      if (nextBonus > 0) parts.push(`次攻撃+${nextBonus}`);
      if (strikeChip > 0) parts.push(`強襲チップ+${strikeChip}`);
      if (genesisBoost > 0) parts.push(`禁域+${genesisBoost}`);
      const mults: string[] = [];
      if (isWeak) mults.push('弱点×1.5');
      if (isVuln) mults.push('脆弱×1.5');

      if (hits === 1 || firstFinal === restFinal) {
        displayText = displayText.replace(new RegExp(`${rawAmount}(?=ダメージ)`), String(firstFinal));
        const total = firstFinal * hits;
        const resultLabel = hits > 1 ? `${firstFinal}×${hits}(計${total})` : `${firstFinal}`;
        notes.push(
          `実ダメージ ${resultLabel}（${parts.join(' ')}${mults.length ? ` → ${mults.join('・')}` : ''}）`,
        );
      } else {
        const hitSummary = hits === 2 ? `${firstFinal}+${restFinal}` : `${firstFinal}+${restFinal}×${hits - 1}`;
        const total = firstFinal + restFinal * (hits - 1);
        const multiRe = new RegExp(`${rawAmount}ダメージ(?:×${hits}|を${hits}回)?`);
        displayText = displayText.replace(multiRe, `${hitSummary}ダメージ`);
        notes.push(
          `実ダメージ 計${total}（1撃目${firstFinal} / 以降${restFinal}：${parts.join(' ')}${mults.length ? ` → ${mults.join('・')}` : ''}）`,
        );
      }
    }
  }

  // 2. 防御FWの最終値と内訳
  const blockEffects = stats.effects.filter((e) => e.type === 'block');
  if (blockEffects.length === 1) {
    const rawFw = blockEffects[0].amount;
    const collapse = state.player.conditions?.collapse ? 0.65 : 1;
    const curse = hasInHand(state, 'lost_privilege') ? 0.75 : 1;
    const shift = cardNeedsProtocolChoice(stats, state);
    const bonusMode = shift ? state.player.protocol : effectiveProtocol;
    const protoFw = kind === 'defense' && bonusMode === 'defense' ? PROTOCOL_DEFENSE_FW : 0;
    const disruptFw =
      kind === 'defense' && (state.player.disruptFw ?? 0) > 0
        ? disruptionFw(state.player.disruptFw ?? 0, living.filter(isDisrupted).length)
        : 0;
    const finalFw =
      Math.floor(Math.max(0, rawFw) * collapse * curse) +
      Math.floor(protoFw * collapse * curse) +
      Math.floor(disruptFw * collapse * curse);

    if (finalFw !== rawFw) {
      blockDelta = finalFw > rawFw ? 'up' : 'down';
      displayText = displayText.replace(new RegExp(`FW(\\+?)${rawFw}(?!\\d)`), `FW$1${finalFw}`);
      const parts: string[] = [`基本${rawFw}`];
      if (protoFw > 0) parts.push(`防御モード+${protoFw}`);
      if (disruptFw > 0) parts.push(`攪乱+${disruptFw}`);
      if (collapse < 1) parts.push('崩壊×0.65');
      if (curse < 1) parts.push('権限喪失×0.75');
      notes.push(`実FW ${finalFw}（${parts.join(' ')}）`);
    }
  }

  return { displayText, damageDelta, blockDelta, notes };
}

/** 戦闘が終わった後のデッキ(戦闘中に入ったノイズは消える) */
export function deckAfterBattle(state: BattleState): CardInstance[] {
  return Object.values(state.cards).filter((c) => c.defId !== 'noise' && !isWormCopy(c.uid));
}
