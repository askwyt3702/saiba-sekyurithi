// 1回のラン・成長・進化・報酬・イベント・闇市(docs/deckbattle-plan-v0.3.md の3章・5章・9章・10章)。
// 画面に依存しない純粋な関数で実装し、node --test と画面の両方から使う。
import { getQuizQuestionsByType, type DeckQuizQuestion } from '../data/securityLearningData';
import { createBattle, getCardDefinition } from './battle';
import { canAcquireCard, getEvolutionBranches, RARE_CARD_IDS, REWARD_CARD_IDS } from './cards';
import { ALL_RELIC_IDS, ECHO_HP_COST, ECHO_REPAIR_RATIO, ECHO_RELIC_IDS, FORENSICS_LAB_XP, RELIC_DEFINITIONS, SIPHON_MODULE_HEAL } from './relics';
import { DEEP_QUESTIONS } from './deepQuestions';
import { ZERO_QUESTIONS } from './zeroQuestions';
import { ENEMY_DEFINITIONS } from './enemies';
import { acquireCurse, CURSES, isCurse, type CurseId } from './curses';
import { GENESIS_IDS } from './genesis';
import { ZERO_EVENT_CURSES, ZERO_EVENTS, ZERO_EVENT_IDS, type ZeroEventId } from './zeroEvents';
import { injectCard, pickInjection, SHOP_INJECTION_COST } from './injections';
import { BEAST_ID } from './forbiddenRoot';
import { CACHE_RELICS, type CacheRelicId } from './cacheRelics';
import { emptyReport, recordReportBattle, recordResources, routeEntry } from './operationReport';
import { emptyRunFeats, noteRunFeat } from './achievementTracking';
import { BOSS_ENEMY_IDS, generateRunMap } from './map';
import { nextRandom, shuffled } from './rng';
import {
  ALL_MYSTERY_EVENT_IDS,
  battleWinHealRatio,
  LATE_MYSTERY,
  LOADOUT_DEFINITIONS,
  getSecurityScale,
  MAX_SECURITY_LEVEL,
} from './roguelike';
import { ALL_TOOL_IDS, MAX_TOOLS, TOOL_DEFINITIONS } from './tools';
import type {
  BattleState,
  CardInstance,
  CardLevel,
  CardRarity,
  EnemyDefinition,
  LoadoutId,
  MysteryEventId,
  QuizDifficultyMode,
  RelicId,
  RunEventId,
  RunNode,
  RunState,
  StartBonusId,
  ToolId,
  XpGainEntry,
} from './types';

export const PLAYER_MAX_HP = 65;
export const FINAL_ACT = 3;
export const FORBIDDEN_ROOT_ACT = 4;

export function awaitingIntermission(run: RunState): boolean {
  return Boolean(run.intermission && (run.intermission.fromAct ?? 1) === (run.act ?? 1));
}

export function expansionRewardKey(run: RunState, source: string): string {
  return `${run.act ?? 1}:${run.currentNodeId}:${source}`;
}

export function expansionSeed(run: RunState): number {
  const node = getCurrentNode(run);
  return (run.mapSeed ?? DEFAULT_MAP_SEED) + node.floor * 71 + node.col * 401;
}

export function injectionOffer(run: RunState, source: string) {
  if (run.status !== 'playing' || getCurrentNode(run).kind !== source || (source === 'cache' &&
    !run.claimedExpansionRewards?.[expansionRewardKey(run, 'loot')])) return undefined;
  if (run.claimedExpansionRewards?.[expansionRewardKey(run, source)]) return undefined;
  const seed = expansionSeed(run);
  const compiler = run.claimedExpansionRewards?.[expansionRewardKey(run, 'compiler')];
  if (source === 'mystery' && compiler) {
    return run.deck.some((card) => !getCardDefinition(card.defId).unplayable && !card.injection) ? 'fast' : undefined;
  }
  if ((source === 'cache' || source === 'elite') &&
    nextRandom(seed + 31).value >= (source === 'cache' ? .13 : .25)) return undefined;
  return pickInjection(run, seed + 917);
}

export function claimInjection(run: RunState, source: string, uid: string): RunState {
  const cost = source === 'shop' ? SHOP_INJECTION_COST : 0;
  const offer = injectionOffer(run, source);
  if (!offer || run.reconCoins < cost) return run;
  const next = injectCard(run, uid, offer);
  if (next === run) return run;
  const claimed: RunState = { ...next, reconCoins: run.reconCoins - cost, claimedExpansionRewards: {
    ...run.claimedExpansionRewards, [expansionRewardKey(run, source)]: offer,
  } };
  // 実績用の記録:改造した回数と、闇市でコインを使った回数
  return noteRunFeat(noteRunFeat(claimed, 'injections'), 'shopPurchases', cost > 0 ? 1 : 0);
}

export function openDataCache(run: RunState): RunState {
  const key = expansionRewardKey(run, 'loot');
  if (run.status !== 'playing' || getCurrentNode(run).kind !== 'cache' || run.claimedExpansionRewards?.[key]) return run;
  const seed = expansionSeed(run);
  const relic = pickAvailableRelic(run, seed);
  let next = relic ? grantRelic(run, relic) : { ...run, reconCoins: run.reconCoins + 1 };
  const reward = [relic ? RELIC_DEFINITIONS[relic].name + ' · ' + RELIC_DEFINITIONS[relic].description : '候補回収済み · 解析コイン+1'];
  const roll = nextRandom(seed + 182).value;
  if (roll < .1) {
    next = { ...next, reconCoins: next.reconCoins + 1 };
    reward.push('解析コイン+1');
  } else if (roll < .17 && next.tools.length < getToolLimit(next)) {
    const [tool] = pickShopTools(seed);
    if (tool) {
      next = { ...next, tools: [...next.tools, tool] };
      reward.push(TOOL_DEFINITIONS[tool].name);
    }
  } else if (roll < .21) {
    const [card] = pickRarePool(run, seed);
    if (card) {
      next = pickRewardCard(next, card);
      reward.push(getCardDefinition(card).name);
    }
  }
  return { ...next, claimedExpansionRewards: { ...run.claimedExpansionRewards, [key]: reward.join(' ／ ') } };
}

const SEALED_CURSES: CurseId[] = ['corrupt_code', 'lost_privilege', 'runaway_process', 'data_destruction'];

export function cursedOffer(run: RunState): CurseId | undefined {
  const kind = getCurrentNode(run).kind;
  if (run.status !== 'playing' || run.claimedExpansionRewards?.[expansionRewardKey(run, 'cursed')]) return undefined;
  if (kind === 'shop') return 'encryption_fault';
  if (kind !== 'cache' || !run.claimedExpansionRewards?.[expansionRewardKey(run, 'loot')]) return undefined;
  const value = nextRandom(expansionSeed(run) + 1903).value;
  return value < .35 ? SEALED_CURSES[Math.floor(value / .35 * SEALED_CURSES.length)] : undefined;
}

export function claimCursedOffer(run: RunState): RunState {
  const curse = cursedOffer(run);
  if (!curse) return run;
  const next = acquireCurse(run, curse);
  return recordResources(run, { ...next, reconCoins: next.reconCoins + 3, claimedExpansionRewards: {
    ...next.claimedExpansionRewards, [expansionRewardKey(run, 'cursed')]: next.deck === run.deck
      ? '呪い検疫装置が呪いを防いだ。解析コイン+3。' : `呪いを獲得 · ${CURSES[curse][0]}。解析コイン+3。`,
  } });
}
export const XP_TO_LV2 = 2;
export const XP_TO_LV3 = 5;
/** 戦闘に勝ったとき、プレイヤーが選んだ1枚に渡す経験値。強敵・ボスは多め(5章) */
export const BATTLE_XP_REWARD = 2;
export const BATTLE_XP_REWARD_BIG = 4;
export const QUIZ_XP_REWARD = 2;
// 戦闘勝利時の HP 回復はレッドチームだけの能力(定義は roguelike.ts)
export { BATTLE_WIN_HEAL_LOADOUTS, BATTLE_WIN_HEAL_RATIO, battleWinHealRatio } from './roguelike';
export const VULN_EVENT_FAIL_DAMAGE = 5;
export const PATCH_EVENT_HEAL = 15;
export const MAX_EVENT_STREAK = 3;

export interface QuizDifficultyModeDef {
  id: QuizDifficultyMode;
  label: string;
  shortLabel: string;
  summary: string;
}

export const QUIZ_DIFFICULTY_MODES: readonly QuizDifficultyModeDef[] = [
  {
    id: 'progressive',
    label: '標準（段階的）',
    shortLabel: '段階的',
    summary: '階層が進むにつれて 基礎 → 中級 → 実践・上級 へとステップアップ出題します。',
  },
  {
    id: 'basic',
    label: '入門（基礎中心）',
    shortLabel: '入門',
    summary: 'パスワード・FW・メールなど身近な基礎問題を優先出題します（初心者向け）。',
  },
  {
    id: 'advanced',
    label: '上級（実践・応用）',
    shortLabel: '上級',
    summary: '序盤から暗号・IAM・設定コード解析や実務運用の上級問題を優先出題します。',
  },
] as const;
export const RECON_COIN_DROP_RATE = 0.2;
export const STARTING_RECON_COINS = 2;
export const REST_HEAL_RATIO = 0.35;

/** マップの種を指定しないときに使う種(テストで同じマップにするため。画面では毎回ランダムな種を渡す) */
export const DEFAULT_MAP_SEED = 20261121;

/** 起動ノードで選べる強化の中身(画面に出す名前と説明) */
export const START_BONUS_DEFINITIONS: Record<StartBonusId, { name: string; description: string }> = {
  relic: { name: '常駐ツールを1つ', description: 'ランダムな常駐ツールを1つ持って出発する。' },
  tools: { name: '使い捨てツールを補充', description: `使い捨てツールを上限(${MAX_TOOLS}個)まで補充して出発する。` },
  max_hp: { name: '最大HP +8', description: '最大HPが8増え、HPも8回復する(このランの間)。' },
  coins: { name: '解析コイン +3', description: '闇市やクイズの事前調査で使える解析コインが3枚増える。' },
  rare_card: { name: 'レアカードを1枚', description: 'ランダムなレアカードを1枚デッキに入れる。' },
};
export const ALL_START_BONUS_IDS = Object.keys(START_BONUS_DEFINITIONS) as StartBonusId[];
/** 起動ノードで出す強化の数 */
export const START_BONUS_CHOICES = 3;
const DEEP_MYSTERIES = ['echo_quarantine', 'echo_archive', 'echo_exchange'] as const;

export function createCardInstance(defId: string, uid: string): CardInstance {
  return { uid, defId, level: 1, xp: 0 };
}

/** チュートリアルマップ(標準侵入者で1戦目を3ターンに分けて基本・固有能力プロトコル切替・コンボ・貫通・弱点・ツールを実戦学習、2戦目でボスARGUS戦を体験) */
export function createTutorialTrialRun(): RunState {
  const trialDeckIds = [
    // 1T目手札(5枚): 帯域・基本攻撃・レリック・敵予告とFW防御
    'ssh_brute', 'firewall', 'ssh_brute', 'firewall', 'ssh_brute',
    // 2T目手札(5枚): 固有能力「プロトコル切替」(解析モード＆攻撃モード)＋解析コンボ
    'scan_protocol', 'strike_protocol', 'firewall', 'ssh_brute', 'port_scan',
    // 2T目の解析モード発動による追加ドロー(1枚)
    'shield_protocol',
    // 3T目手札の上位3枚: FW貫通＆弱点×1.5＋防御モード手動切替＋常備ツール
    'sql_injection', 'firewall', 'sql_injection',
  ];
  const balanced = LOADOUT_DEFINITIONS.balanced;
  const deck = createStarterDeck(trialDeckIds, 'balanced');
  const lessonNodes: RunNode[] = [
    { id: 't1', floor: 0, col: 3, kind: 'battle', next: ['practice_rest'], enemyIds: ['scanner_tutorial'] },
    { id: 'practice_rest', floor: 1, col: 3, kind: 'rest', next: ['practice_cache'] },
    { id: 'practice_cache', floor: 2, col: 3, kind: 'cache', next: ['practice_shop'] },
    { id: 'practice_shop', floor: 3, col: 3, kind: 'shop', next: ['practice_quiz'] },
    { id: 'practice_quiz', floor: 4, col: 3, kind: 'event', eventId: 'patch', next: ['practice_mystery'] },
    { id: 'practice_mystery', floor: 5, col: 3, kind: 'mystery', next: ['t2'] },
    { id: 't2', floor: 6, col: 3, kind: 'boss', next: [], enemyIds: ['argus_tutorial'] },
  ];
  return {
    status: 'playing',
    act: 1,
    tutorial: true,
    deck,
    hp: balanced.maxHp,
    maxHp: balanced.maxHp,
    map: {
      nodes: Object.fromEntries(lessonNodes.map((node) => [node.id, node])),
      startId: 't1',
      bossId: 't2',
      floorCount: lessonNodes.length,
    },
    currentNodeId: 't1',
    visitedNodeIds: ['t1'],
    startBonusChoices: [],
    relics: ['tactical_processor', 'encrypted_vpn'],
    tools: ['overclock', 'hotfix'],
    reconCoins: STARTING_RECON_COINS,
    currentBattleElite: false,
    pendingEvolutions: [],
    askedQuestionIds: [],
    fastGrowth: false,
    loadoutId: 'balanced',
    securityLevel: 0,
    seenMysteryIds: [],
    nextUid: deck.length + 1,
  };
}

function createStarterDeck(ids: string[], loadoutId: LoadoutId): CardInstance[] {
  return ids.map((defId, i) => {
    if (!canAcquireCard(defId, loadoutId)) throw new Error(`初期デッキの所属が一致しません: ${defId}`);
    return createCardInstance(defId, `c${i + 1}`);
  });
}

export function createRun(
  options: {
    fastGrowth?: boolean;
    loadoutId?: LoadoutId;
    securityLevel?: number;
    quizDifficulty?: QuizDifficultyMode;
    mapSeed?: number;
    startedAt?: number;
  } = {},
): RunState {
  const loadout = LOADOUT_DEFINITIONS[options.loadoutId ?? 'balanced'] ?? LOADOUT_DEFINITIONS.balanced;
  const loadoutId = loadout.id;
  const securityLevel = Math.max(0, Math.min(MAX_SECURITY_LEVEL, Math.floor(options.securityLevel ?? 0)));
  const maxHp = Math.max(25, Math.round(loadout.maxHp * getSecurityScale(securityLevel).playerMaxHp));
  const deck = createStarterDeck(loadout.deckIds, loadoutId);
  const mapSeed = options.mapSeed ?? DEFAULT_MAP_SEED;
  const map = generateRunMap(mapSeed);
  return {
    status: 'playing',
    act: 1,
    report: { ...emptyReport(), startedAt: options.startedAt, seed: mapSeed, zeroCoreMetrics: true },
    deck,
    hp: maxHp,
    maxHp,
    map,
    mapSeed,
    currentNodeId: map.startId,
    visitedNodeIds: [map.startId],
    startBonusChoices: shuffled(ALL_START_BONUS_IDS, mapSeed + 7).items.slice(0, START_BONUS_CHOICES),
    relics: [...loadout.relics],
    tools: [...loadout.tools],
    reconCoins: STARTING_RECON_COINS,
    currentBattleElite: false,
    pendingEvolutions: [],
    askedQuestionIds: [],
    fastGrowth: options.fastGrowth ?? false,
    recordStatus: options.fastGrowth ? 'excluded' : 'official',
    feats: emptyRunFeats(),
    loadoutId,
    securityLevel,
    quizDifficulty: options.quizDifficulty ?? 'progressive',
    seenMysteryIds: [],
    nextUid: deck.length + 1,
  };
}

/** 累計経験値からレベルを計算する */
export function levelForXp(xp: number): CardLevel {
  if (xp >= XP_TO_LV3) return 3;
  if (xp >= XP_TO_LV2) return 2;
  return 1;
}

/** カード上に「Lv.2 → あと1で Lv.3」を出すための表示情報 */
export function getXpProgress(card: CardInstance): { label: string; remainingToNext: number } {
  if (card.level === 1) {
    const remaining = Math.max(0, XP_TO_LV2 - card.xp);
    return { label: `Lv.1 (あと${remaining}でLv.2)`, remainingToNext: remaining };
  }
  if (card.level === 2) {
    const remaining = Math.max(0, XP_TO_LV3 - card.xp);
    return { label: `Lv.2 (あと${remaining}でLv.3)`, remainingToNext: remaining };
  }
  if (!card.branchId) {
    return { label: 'Lv.3 (進化待ち)', remainingToNext: 0 };
  }
  return { label: 'Lv.3 MAX', remainingToNext: 0 };
}

/** 今いるマス */
export function getCurrentNode(run: RunState): RunNode {
  return run.map.nodes[run.currentNodeId];
}

/** 今いるマスから次に進めるマス */
export function getNextNodes(run: RunState): RunNode[] {
  return getCurrentNode(run).next.map((id) => run.map.nodes[id]);
}

/** 今いるマスが何段目か(1から数える。ボスは16) */
export function getCurrentFloor(run: RunState): number {
  return getCurrentNode(run).floor + 1;
}

/** このランのボス(マップの最上階の敵)。ボスはランごとに選ばれるので、画面の名前はここから出す */
export function getRunBoss(run: RunState): EnemyDefinition {
  const id = run.map.nodes[run.map.bossId]?.enemyIds?.[0] ?? BOSS_ENEMY_IDS[0];
  return ENEMY_DEFINITIONS[id];
}

/** ボスの短い呼び名(「監視AI ARGUS」→「ARGUS」)。結果画面の見出しに使う */
export function bossShortName(boss: EnemyDefinition): string {
  if (boss.name.includes(' // ')) return boss.name.split(' // ')[0];
  return boss.name.split(' ').pop() ?? boss.name;
}

/** 次のマスへ進む(線でつながったマスだけ選べる) */
export function moveToNode(run: RunState, nodeId: string): RunState {
  if (awaitingIntermission(run)) throw new Error('ECHO / GENESISの権限を選んでください');
  if (run.pendingEvolutions.length > 0) {
    throw new Error('進化先の選択が終わるまで次のマスに進めません');
  }
  if (run.startBonusChoices.length > 0) {
    throw new Error('起動ノードの強化を選んでから出発してください');
  }
  if (run.status !== 'playing') return run;
  if (!getCurrentNode(run).next.includes(nodeId)) {
    throw new Error(`そのマスには進めません: ${nodeId}`);
  }
  const node = run.map.nodes[nodeId];
  const report = run.report ?? emptyReport();
  return {
    ...run,
    report: { ...report, route: [...report.route, routeEntry(run)] },
    currentNodeId: nodeId,
    visitedNodeIds: [...run.visitedNodeIds, nodeId],
    currentBattleElite: node.kind === 'elite',
  };
}

/** 起動ノードの強化を受け取る(選べる候補の中からだけ) */
export function applyStartBonus(run: RunState, bonusId: StartBonusId, seed: number): RunState {
  if (!run.startBonusChoices.includes(bonusId)) {
    throw new Error(`その強化は選べません: ${bonusId}`);
  }
  const next: RunState = { ...run, startBonusChoices: [] };
  switch (bonusId) {
    case 'relic': {
      const relic = pickAvailableRelic(next, seed);
      return relic ? grantRelic(next, relic) : next;
    }
    case 'tools': {
      const tools = [...next.tools];
      const pool = shuffled(ALL_TOOL_IDS, seed).items;
      for (let i = 0; tools.length < MAX_TOOLS; i++) tools.push(pool[i % pool.length]);
      return { ...next, tools };
    }
    case 'max_hp':
      return { ...next, maxHp: next.maxHp + 8, hp: next.hp + 8 };
    case 'coins':
      return { ...next, reconCoins: next.reconCoins + 3 };
    case 'rare_card':
      return pickRewardCard(next, pickRarePool(next, seed)[0]);
  }
}

/** 今のマスが戦闘・強敵・ボスなら、その戦闘を作る */
export function createBattleForCurrentNode(run: RunState, seed: number): BattleState {
  const node = getCurrentNode(run);
  if ((node.kind !== 'battle' && node.kind !== 'elite' && node.kind !== 'boss') || !node.enemyIds) {
    throw new Error('current node is not a battle');
  }
  const enemyIds = node.enemyIds;
  return createBattle({
    deck: run.deck,
    playerHp: run.hp,
    playerMaxHp: run.maxHp,
    enemyIds,
    seed,
    relics: run.relics,
    tools: run.tools,
    securityLevel: run.securityLevel,
    act: run.act ?? 1,
    preserveDeckOrder: Boolean(run.tutorial && node.id === 't1'),
    backupUsed: run.backupUsed,
    genesisBackupUsed: run.genesisBackupUsed,
  });
}

function addXp(
  deck: CardInstance[],
  pendingEvolutions: string[],
  cardUid: string,
  xpDelta: number,
): { deck: CardInstance[]; pendingEvolutions: string[]; entry: XpGainEntry | null } {
  if (xpDelta <= 0) return { deck, pendingEvolutions, entry: null };
  let entry: XpGainEntry | null = null;
  const nextPending = [...pendingEvolutions];

  const nextDeck = deck.map((card) => {
    if (card.uid !== cardUid) return card;
    const def = getCardDefinition(card.defId);
    if (def.unplayable) return card;

    const previousXp = card.xp;
    const previousLevel = card.level;
    const newXp = previousXp + xpDelta;
    const newLevel = levelForXp(newXp);
    if (newLevel === 3 && !card.branchId && !nextPending.includes(card.uid)) {
      nextPending.push(card.uid);
    }
    entry = {
      uid: card.uid,
      defId: card.defId,
      xpAdded: xpDelta,
      previousLevel,
      newLevel,
      previousXp,
      newXp,
    };
    return { ...card, xp: newXp, level: newLevel };
  });

  return { deck: nextDeck, pendingEvolutions: nextPending, entry };
}

export interface BattleResolutionResult {
  run: RunState;
  xpGains: XpGainEntry[];
  rewardChoices: string[];
  healed: number;
  coinsDropped: number;
}

/** 戦闘終了時(勝利/敗北)に HP・経験値・進化待ち・報酬3択・解析コインドロップを反映する */
export function canChallengeForbiddenRoot(run: RunState): boolean {
  return run.act === FINAL_ACT && run.status === 'won' && !run.tutorial;
}

export function enterForbiddenRoot(run: RunState): RunState {
  if (!canChallengeForbiddenRoot(run)) throw new Error('第3層のクリアが必要です');
  const node: RunNode = { id: BEAST_ID, kind: 'boss', floor: 0, col: 0, next: [], enemyIds: [BEAST_ID] };
  const report = run.report ?? emptyReport();
  return recordResources(run, {
    ...run, act: FORBIDDEN_ROOT_ACT, status: 'playing', hp: run.maxHp, intermission: undefined,
    currentNodeId: node.id, currentBattleElite: false, visitedNodeIds: [node.id],
    map: { nodes: { [node.id]: node }, startId: node.id, bossId: node.id, floorCount: 1 },
    forbiddenRoot: { outcome: 'challenging' },
    report: { ...report, route: [...report.route, routeEntry(run)] },
  });
}

export function finishForbiddenRoot(run: RunState, battle: BattleState): RunState {
  const enemy = battle.enemies.find((enemy) => enemy.defId === BEAST_ID);
  if (!enemy?.beast || run.forbiddenRoot?.outcome !== 'challenging') throw new Error('第4層の戦闘がありません');
  return { ...run, hp: battle.player.hp, status: 'won', tools: [...battle.tools],
    report: recordReportBattle(run, battle),
    forbiddenRoot: {
      outcome: battle.status === 'won' ? 'won' : 'lost', bossHp: enemy.hp, bossMaxHp: enemy.maxHp,
      phase: enemy.phase, turns: battle.turn, damage: battle.metrics?.damage ?? 0,
      armorPrevented: enemy.beast.armorPrevented, regenerated: enemy.beast.regenerated, judgments: enemy.beast.judgments,
    },
  };
}

export function applyBattleResult(run: RunState, battle: BattleState, rewardSeed: number): BattleResolutionResult {
  if (run.status !== 'playing' || awaitingIntermission(run)) throw new Error('戦闘結果は処理済みです');
  const battleKey = expansionRewardKey(run, 'battle');
  if (run.lastResolvedBattleKey === battleKey) throw new Error('戦闘結果は処理済みです');
  if (run.act === FORBIDDEN_ROOT_ACT && battle.status !== 'playing') {
    return { run: finishForbiddenRoot(run, battle), xpGains: [], rewardChoices: [], healed: 0, coinsDropped: 0 };
  }
  if (battle.status === 'lost') {
    return {
      run: { ...run, hp: 0, status: 'lost', report: recordReportBattle(run, battle) },
      xpGains: [],
      rewardChoices: [],
      healed: 0,
      coinsDropped: 0,
    };
  }
  if (battle.status !== 'won') {
    throw new Error('battle is not finished');
  }

  const isBoss = getCurrentNode(run).kind === 'boss';
  const act = run.act ?? 1;
  const actCleared = isBoss && !run.tutorial && act < FINAL_ACT;
  const finalBoss = isBoss && !actCleared;
  const eliteRelic = run.act === 3 && run.currentBattleElite ? pickAvailableRelic(run, rewardSeed + 733) : null;
  const baseHp = Math.max(1, Math.min(run.maxHp, battle.player.hp));
  const siphonBonus = run.relics.includes('siphon_module') ? SIPHON_MODULE_HEAL : 0;
  const repairBonus = run.relics.includes('echo_repair') ? Math.floor(run.maxHp * ECHO_REPAIR_RATIO) : 0;
  const nanites = run.relics.includes('repair_nanites') && baseHp <= run.maxHp / 2 ? 2 : 0;
  const healAmount = (isBoss ? 0 : Math.floor(run.maxHp * battleWinHealRatio(run.loadoutId)) + siphonBonus) + repairBonus + nanites;
  const nextHp = Math.min(run.maxHp, baseHp + healAmount);
  const healed = nextHp - baseHp;
  const report = recordReportBattle(run, battle);
  report.battles[report.battles.length - 1].metrics = {
    ...report.battles[report.battles.length - 1].metrics,
    healed: (battle.metrics?.healed ?? 0) + healed,
  };

  let deck = run.deck.map((c) => ({ ...c }));
  let pendingEvolutions = [...run.pendingEvolutions];
  const xpGains: XpGainEntry[] = [];
  // 試用高速成長では、使ったカードすべてにすぐ経験値が入る(進化を試すための設定)
  if (run.fastGrowth) {
    for (const card of run.deck) {
      const uses = battle.usesThisBattle[card.uid] ?? 0;
      if (uses <= 0) continue;
      const res = addXp(deck, pendingEvolutions, card.uid, (uses * 3 + 2) * (run.currentBattleElite ? 2 : 1));
      deck = res.deck;
      pendingEvolutions = res.pendingEvolutions;
      if (res.entry) xpGains.push(res.entry);
    }
  }
  // 通常は、勝ったあとにプレイヤーが選んだ1枚にだけ経験値を渡す(applyBattleXpReward)
  const canGrow = deck.some((c) => !getCardDefinition(c.defId).unplayable && !(c.level === 3 && c.branchId));
  const pendingBattleXp = run.fastGrowth || finalBoss || !canGrow ? undefined
    : (run.currentBattleElite || isBoss ? BATTLE_XP_REWARD_BIG : BATTLE_XP_REWARD) + (run.relics.includes('xp_amp') ? 1 : 0);

  let rewardChoices: string[] = [];
  if (!finalBoss) {
    if (run.currentBattleElite || actCleared) {
      const rare = pickRarePool(run, rewardSeed)[0];
      const others = pickRewardPool(run, rewardSeed + 1, REWARD_CARD_IDS.length).filter((id) => id !== rare)
        .slice(0, 2 + Number(run.relics.includes('full_analysis')));
      rewardChoices = [rare, ...others];
    } else {
      rewardChoices = pickRewardPool(run, rewardSeed, 3 + Number(run.relics.includes('full_analysis')));
    }
  }
  // 倒した敵1体ごとに20%で解析コインがドロップ(エリート敵は確定1枚)
  let coinsDropped = 0;
  if (!isBoss) {
    if (run.currentBattleElite) {
      coinsDropped = 1;
    } else {
      let rng = rewardSeed + 97;
      for (const enemy of battle.enemies) {
        if (enemy.hp > 0) continue;
        const roll = nextRandom(rng);
        rng = roll.state;
        if (roll.value < RECON_COIN_DROP_RATE) {
          coinsDropped += 1;
        }
      }
    }
    if (!run.currentBattleElite && coinsDropped === 0 && run.relics.includes('collector')) coinsDropped += 1;
    if (run.relics.includes('coin_miner')) {
      coinsDropped += 1;
    }
  }
  if (run.relics.includes('echo_defense')) coinsDropped = Math.max(0, coinsDropped - 1);
  if (run.relics.includes('evolution_catalyst') &&
    xpGains.some((entry) => entry.newLevel > entry.previousLevel)) coinsDropped += 1;

  return {
    run: recordResources(run, {
      ...run,
      report,
      lastResolvedBattleKey: battleKey,
      status: finalBoss ? 'won' : run.status,
      relics: eliteRelic ? [...run.relics, eliteRelic] : run.relics,
      ...(eliteRelic && run.feats ? { feats: { ...run.feats, relicsGained: run.feats.relicsGained + 1 } } : {}),
      backupUsed: run.backupUsed || Boolean(battle.relicActivations?.backup_core),
      genesisBackupUsed: run.genesisBackupUsed || Boolean(battle.relicActivations?.genesis_backup),
      intermission: actCleared ? { step: 'cleared', fromAct: act === 2 ? 2 : 1 } : run.intermission,
      hp: nextHp,
      deck,
      tools: [...battle.tools],
      reconCoins: run.reconCoins + coinsDropped,
      currentBattleElite: false,
      // ボスに勝てばランは終わりなので、Lv.3 に届いても進化先は選ばせない(結果画面へそのまま進む)
      pendingEvolutions: finalBoss ? [] : pendingEvolutions,
      pendingBattleXp,
    }, false),
    xpGains,
    rewardChoices,
    healed,
    coinsDropped,
  };
}

/** メニューから途中でやめる(リタイア)。負けとして扱い、戦績に記録できる形にする(途中でやめて勝率を守れないように) */
export function abandonRun(run: RunState): RunState {
  if (run.status !== 'playing') return run;
  return { ...run, status: 'lost' };
}

export function arriveAtEcho(run: RunState, seed: number): RunState {
  if ((run.act ?? 1) !== 1) throw new Error('ECHOは第1層突破後に遭遇します');
  if (run.intermission?.step !== 'cleared' || run.pendingEvolutions.length || run.pendingBattleXp) throw new Error('第1層の報酬処理を完了してください');
  const choices = shuffled(ECHO_RELIC_IDS.filter((id) => !run.relics.includes(id)), seed).items.slice(0, 3);
  const report = run.report ?? emptyReport();
  return recordResources(run, { ...run, hp: run.maxHp, intermission: { step: 'echo', choices, previousHp: run.hp },
    report: { ...report, route: [...report.route, routeEntry(run)] } });
}

export function arriveAtGenesis(run: RunState, seed: number): RunState {
  if (run.act !== 2 || run.intermission?.fromAct !== 2 || run.intermission.step !== 'cleared' ||
    run.pendingEvolutions.length || run.pendingBattleXp) throw new Error('第2層の報酬処理を完了してください');
  const choices = shuffled(GENESIS_IDS, seed).items.slice(0, 3);
  const report = run.report ?? emptyReport();
  const healed = { ...run, hp: run.maxHp };
  return recordResources(run, { ...healed, intermission: { step: 'echo', fromAct: 2, choices, previousHp: run.hp },
    report: { ...report, route: [...report.route, routeEntry(run), routeEntry(healed, 'genesis')] } });
}

export function chooseGenesisRight(run: RunState, id: RelicId): RunState {
  const mid = run.intermission;
  if (run.act !== 2 || mid?.fromAct !== 2 || mid.step !== 'echo' || !mid.choices?.includes(id) ||
    !id.startsWith('genesis_')) return run;
  let next = grantRelic(run, id);
  if (id === 'genesis_purge') {
    const deck = next.deck.filter((card) => !isCurse(card.defId));
    next = { ...next, deck, cursesRemoved: (next.cursesRemoved ?? 0) + next.deck.length - deck.length,
      maxHp: next.maxHp + 7, hp: next.hp + 7 };
  }
  if (id === 'genesis_guard') {
    const maxHp = Math.max(1, next.maxHp - 9);
    next = { ...next, maxHp, hp: Math.min(next.hp, maxHp) };
  }
  if (id === 'genesis_forbidden') next = acquireCurse(next, 'zero_day_infection');
  return { ...next, intermission: { ...mid, step: 'accepted', relicId: id,
    remaining: id === 'genesis_rebuild' || id === 'genesis_evolve' ? 2 : 0 } };
}

export function applyGenesisCard(run: RunState, uid: string): RunState {
  const mid = run.intermission;
  if (run.act !== 2 || mid?.fromAct !== 2 || mid.step !== 'accepted' || !mid.remaining) return run;
  let next: RunState;
  if (mid.relicId === 'genesis_rebuild') next = injectCard(run, uid, 'defend');
  else if (mid.relicId === 'genesis_evolve') {
    const card = run.deck.find((item) => item.uid === uid);
    if (!card || card.level === 3 || !getEvolutionBranches(card.defId, run.loadoutId).length) return run;
    const result = addXp(run.deck, run.pendingEvolutions, uid, Math.max(1, XP_TO_LV3 - card.xp));
    next = { ...run, deck: result.deck, pendingEvolutions: result.pendingEvolutions };
  } else return run;
  return next === run ? run : { ...next, intermission: { ...mid, remaining: mid.remaining - 1 } };
}

export function enterZeroCore(run: RunState, seed = nextRandom((run.mapSeed ?? DEFAULT_MAP_SEED) + 3863).state): RunState {
  if (run.act !== 2 || run.intermission?.fromAct !== 2 || run.intermission.step !== 'accepted' ||
    run.pendingEvolutions.length) throw new Error('GENESISの選択と進化を完了してください');
  const map = generateRunMap(seed, 3);
  return { ...run, act: 3, map, mapSeed: seed, currentNodeId: map.startId,
    visitedNodeIds: [map.startId], shopCardActionNodeIds: [], startBonusChoices: [] };
}

export function selectEchoRelic(run: RunState, relicId: RelicId): RunState {
  if ((run.act ?? 1) !== 1 || run.intermission?.step !== 'echo' || !run.intermission.choices?.includes(relicId)) {
    throw new Error('ECHOの権限はこのイベントで1回だけ選べます');
  }
  const selected = grantRelic(run, relicId);
  const maxHp = relicId === 'echo_repair' ? Math.max(1, run.maxHp - ECHO_HP_COST) : run.maxHp;
  return { ...selected, maxHp, hp: Math.min(maxHp, run.hp), intermission: { ...run.intermission, step: 'accepted', relicId } };
}

export function enterDeepNetwork(run: RunState, seed = nextRandom((run.mapSeed ?? DEFAULT_MAP_SEED) + 1627).state): RunState {
  if ((run.act ?? 1) !== 1 || run.intermission?.step !== 'accepted') throw new Error('ECHOの権限を選んでください');
  const map = generateRunMap(seed, 2);
  const report = run.report ?? emptyReport();
  return { ...run, act: 2, map, mapSeed: seed, currentNodeId: map.startId,
    report: { ...report, route: [...report.route, routeEntry(run, 'echo')] },
    visitedNodeIds: [map.startId], shopCardActionNodeIds: [], startBonusChoices: [] };
}

/** 解析コインを1枚消費してイベントの事前調査を実行する */
export function spendReconCoin(run: RunState): RunState {
  if (run.reconCoins <= 0) {
    throw new Error('解析コインが足りません');
  }
  return {
    ...run,
    reconCoins: run.reconCoins - 1,
  };
}

export type CoinShopAction =
  | { type: 'heal' }
  | { type: 'tool'; toolId: ToolId }
  | { type: 'remove'; cardUid: string }
  | { type: 'card'; defId: string }
  | { type: 'transform'; cardUid: string }
  | { type: 'relic'; relicId: RelicId };

export const SHOP_CARD_COST = 2;

export function hasUsedShopCardService(run: RunState): boolean {
  return run.shopCardActionNodeIds?.includes(run.currentNodeId) ?? false;
}

export function pickShopCards(run: RunState): string[] {
  return pickRewardPool(run, (run.mapSeed ?? DEFAULT_MAP_SEED) + getCurrentNode(run).floor * 37);
}

/** 解析コインの闇市ショップで交換する */
export function spendCoinShop(run: RunState, action: CoinShopAction): RunState {
  // 実績用の記録:闇市でコインを使った回数(買えなかったときは例外になるので数えない)
  return noteRunFeat(spendCoinShopAction(run, action), 'shopPurchases');
}

function spendCoinShopAction(run: RunState, action: CoinShopAction): RunState {
  if (run.status !== 'playing' || getCurrentNode(run).kind !== 'shop') {
    throw new Error('闇市マスでのみ交換できます');
  }
  switch (action.type) {
    case 'card':
    case 'transform': {
      if (hasUsedShopCardService(run)) throw new Error('この闇市のカード購入・変換は利用済みです');
      if (run.reconCoins < SHOP_CARD_COST) throw new Error('解析コインが足りません');
      let next: RunState;
      if (action.type === 'card') {
        if (!pickShopCards(run).includes(action.defId)) throw new Error('このカードは販売対象外です');
        next = pickRewardCard(run, action.defId);
      } else {
        const target = run.deck.find((card) => card.uid === action.cardUid);
        if (!target) throw new Error('変換するカードが見つかりません');
        if (isCurse(target.defId)) throw new Error('呪いは変換できません。カード除去を使用してください');
        const rarity = getCardDefinition(target.defId).rarity;
        const pool = REWARD_CARD_IDS.filter((id) => id !== target.defId && canAcquireCard(id, run.loadoutId) &&
          getCardDefinition(id).rarity === rarity);
        const [replacement] = shuffled(pool, (run.mapSeed ?? DEFAULT_MAP_SEED) + run.nextUid * 53).items;
        if (!replacement) throw new Error('変換できるカードがありません');
        next = removeCardFromDeck(pickRewardCard(run, replacement), target.uid);
      }
      return {
        ...next,
        reconCoins: run.reconCoins - SHOP_CARD_COST,
        shopCardActionNodeIds: [...(run.shopCardActionNodeIds ?? []), run.currentNodeId],
      };
    }
    case 'heal':
      if (run.reconCoins < 1) throw new Error('解析コインが足りません');
      return {
        ...run,
        reconCoins: run.reconCoins - 1,
        hp: Math.min(run.maxHp, run.hp + 12),
      };
    case 'tool':
      if (run.reconCoins < 1) throw new Error('解析コインが足りません');
      if (run.tools.length >= getToolLimit(run)) throw new Error('ツール枠がいっぱいです');
      return {
        ...run,
        reconCoins: run.reconCoins - 1,
        tools: [...run.tools, action.toolId],
      };
    case 'remove':
      if (run.reconCoins < 2) throw new Error('解析コインが足りません');
      if (!canRemoveCard(run, action.cardUid)) throw new Error('最後に残る使用可能カードは削除できません');
      return {
        ...removeCardFromDeck(run, action.cardUid),
        reconCoins: run.reconCoins - 2,
      };
    case 'relic':
      if (!ALL_RELIC_IDS.includes(action.relicId)) throw new Error('ACT移行専用の権限です');
      if (run.reconCoins < 3) throw new Error('解析コインが足りません');
      if (run.relics.includes(action.relicId)) throw new Error('すでに所持しています');
      return {
        ...grantRelic(run, action.relicId),
        reconCoins: run.reconCoins - 3,
      };
  }
}

export function pickShopTools(seed: number): ToolId[] {
  return shuffled(ALL_TOOL_IDS, seed).items.slice(0, 2);
}

/** Lv.3 に到達したカードの進化先を1つ選ぶ */
export function chooseEvolution(run: RunState, cardUid: string, branchId: string): RunState {
  const target = run.deck.find((c) => c.uid === cardUid);
  if (!target) throw new Error(`card not found: ${cardUid}`);
  if (target.level < 3) throw new Error(`card is not Lv.3: ${cardUid}`);
  const valid = getEvolutionBranches(target.defId, run.loadoutId).some((b) => b.id === branchId);
  if (!valid) throw new Error(`invalid branch ${branchId} for ${target.defId}`);

  return noteRunFeat({
    ...run,
    deck: run.deck.map((c) => (c.uid === cardUid ? { ...c, branchId } : c)),
    pendingEvolutions: run.pendingEvolutions.filter((id) => id !== cardUid),
  }, 'evolutions');
}

/** 戦闘報酬のカードを受け取る(null ならスキップ) */
export function pickRewardCard(run: RunState, defId: string | null): RunState {
  if (defId === null) return run.relics.includes('reseller') ? { ...run, reconCoins: run.reconCoins + 1 } : run;
  if (!canAcquireCard(defId, run.loadoutId)) throw new Error('このオペレーターはそのカードを入手できません');
  const newCard = createCardInstance(defId, `c${run.nextUid}`);
  return {
    ...run,
    deck: [...run.deck, newCard],
    nextUid: run.nextUid + 1,
  };
}

/** イベントマスの問題を1問選ぶ(同じランで同じ問題は出さない) */
export function pickEventQuestion(run: RunState, eventId: RunEventId, seed: number): DeckQuizQuestion {
  const prefix = eventId === 'vuln_check' ? 'TYPE A' : 'TYPE B';
  const mode: QuizDifficultyMode = run.quizDifficulty ?? 'progressive';
  const asked = new Set(run.askedQuestionIds);
  const pickFirstNonEmpty = (groups: DeckQuizQuestion[][]): DeckQuizQuestion | null => {
    for (const group of groups) {
      if (group.length > 0) return shuffled(group, seed).items[0];
    }
    return null;
  };

  if (mode === 'basic') {
    const act1Preferred = getQuizQuestionsByType(prefix).filter((q) => !asked.has(q.id));
    const act1All = [...getQuizQuestionsByType('TYPE A'), ...getQuizQuestionsByType('TYPE B')].filter((q) => !asked.has(q.id));
    const deepUnused = DEEP_QUESTIONS.filter((q) => !asked.has(q.id));
    const zeroUnused = ZERO_QUESTIONS.filter((q) => !asked.has(q.id));
    const chosen = pickFirstNonEmpty([
      act1Preferred.filter((q) => q.difficulty === 'basic'),
      act1All.filter((q) => q.difficulty === 'basic'),
      act1Preferred.filter((q) => q.difficulty === 'standard'),
      act1All.filter((q) => q.difficulty === 'standard'),
      deepUnused.filter((q) => q.difficulty === 'standard'),
      act1All,
      deepUnused,
      zeroUnused,
    ]);
    if (chosen) return chosen;
  }

  if (mode === 'advanced') {
    const act1All = [...getQuizQuestionsByType('TYPE B'), ...getQuizQuestionsByType('TYPE A')].filter((q) => !asked.has(q.id));
    const deepUnused = DEEP_QUESTIONS.filter((q) => !asked.has(q.id));
    const zeroUnused = ZERO_QUESTIONS.filter((q) => !asked.has(q.id));
    const chosen = pickFirstNonEmpty(
      run.act === 3
        ? [zeroUnused, deepUnused.filter((q) => q.difficulty === 'advanced'), act1All.filter((q) => q.difficulty === 'advanced'), act1All]
        : run.act === 2
          ? [deepUnused.filter((q) => q.difficulty === 'advanced'), zeroUnused, deepUnused, act1All]
          : [
              act1All.filter((q) => q.difficulty === 'advanced'),
              deepUnused.filter((q) => q.difficulty === 'advanced'),
              zeroUnused,
              act1All.filter((q) => q.difficulty === 'standard'),
              act1All,
            ],
    );
    if (chosen) return chosen;
  }

  // 標準（progressive）: 階層とACTに合わせて 基礎 → 中級 → 実践・上級 へ段階的に出題
  if (run.act === 3) {
    const candidates = ZERO_QUESTIONS.filter((question) => !asked.has(question.id));
    if (candidates.length) return shuffled(candidates, seed).items[0];
  }
  if (run.act === 2) {
    const unused = DEEP_QUESTIONS.filter((question) => !asked.has(question.id));
    const advanced = unused.filter((question) => DEEP_QUESTIONS.indexOf(question) >= 5);
    const early = unused.filter((question) => DEEP_QUESTIONS.indexOf(question) < 5);
    const preferred = getCurrentFloor(run) >= 7 ? advanced : early;
    if (unused.length) return shuffled(preferred.length ? preferred : unused, seed).items[0];
  }

  const pool = getQuizQuestionsByType(prefix).filter((q) => !asked.has(q.id));
  const fallbackAll = [...getQuizQuestionsByType('TYPE A'), ...getQuizQuestionsByType('TYPE B')].filter((q) => !asked.has(q.id));
  const floor = getCurrentFloor(run);
  const tierOrder: Array<DeckQuizQuestion['difficulty']> =
    floor <= 5
      ? ['basic', 'standard', 'advanced']
      : floor <= 10
        ? ['standard', 'basic', 'advanced']
        : ['advanced', 'standard', 'basic'];

  const chosen = pickFirstNonEmpty([
    ...tierOrder.map((tier) => pool.filter((q) => q.difficulty === tier)),
    ...tierOrder.map((tier) => fallbackAll.filter((q) => q.difficulty === tier)),
  ]);
  if (!chosen) {
    throw new Error(`no quiz questions found for ${prefix}`);
  }
  return chosen;
}

/** イベントの回答結果を反映する(出題済み記録 + 不正解ペナルティ) */
export function resolveEventQuiz(
  run: RunState,
  eventId: RunEventId,
  questionId: string,
  isCorrect: boolean,
): { run: RunState; hpLost: number } {
  const askedQuestionIds = run.askedQuestionIds.includes(questionId)
    ? run.askedQuestionIds
    : [...run.askedQuestionIds, questionId];

  if (isCorrect || eventId === 'patch') {
    const hp = isCorrect && run.relics.includes('study_ai') ? Math.min(run.maxHp, run.hp + 2) : run.hp;
    return { run: { ...run, hp, askedQuestionIds }, hpLost: 0 };
  }

  const damageHp = Math.max(0, run.hp - VULN_EVENT_FAIL_DAMAGE);
  const backup = damageHp === 0 && !run.backupUsed && run.relics.includes('backup_core');
  const genesis = damageHp === 0 && !backup && !run.genesisBackupUsed && run.relics.includes('genesis_backup');
  const restored = backup || genesis;
  const nextHp = restored ? Math.max(1, Math.floor(run.maxHp * .25)) : damageHp;
  return {
    run: {
      ...run,
      hp: nextHp,
      backupUsed: run.backupUsed || backup,
      genesisBackupUsed: run.genesisBackupUsed || genesis,
      status: nextHp <= 0 ? 'lost' : run.status,
      askedQuestionIds,
    },
    hpLost: run.hp - damageHp,
  };
}

/** イベントの事前調査(ディープスキャン)で除外されるダミー選択肢IDを1つ返す */
export function getFilteredOutQuizChoiceId(question: DeckQuizQuestion): string | null {
  return [...question.choices].reverse().find((c) => !c.isCorrect)?.id ?? null;
}

export interface QuizXpPreview {
  isMaxed: boolean;
  currentLevel: CardLevel;
  nextLevel: CardLevel;
  currentXp: number;
  nextXp: number;
  xpDelta: number;
  willLevelUp: boolean;
  willEvolve: boolean;
}

/** 戦闘の勝利報酬の経験値を、選んだカードに渡したときの変化 */
export function previewBattleXpReward(run: RunState, cardUid: string): QuizXpPreview {
  return previewXpGain(run, cardUid, run.pendingBattleXp ?? 0);
}

/** 戦闘の勝利報酬:選んだ1枚に経験値を渡す。進化触媒があれば、レベルが上がったとき解析コイン+1 */
export function applyBattleXpReward(run: RunState, cardUid: string): { run: RunState; gain: XpGainEntry | null } {
  const amount = run.pendingBattleXp ?? 0;
  if (amount <= 0) return { run, gain: null };
  const target = run.deck.find((c) => c.uid === cardUid);
  if (!target) throw new Error(`card not found: ${cardUid}`);
  if (getCardDefinition(target.defId).unplayable || (target.level === 3 && target.branchId)) {
    throw new Error('最終進化済みのカードや、使えないカードには経験値を渡せません');
  }
  const res = addXp(run.deck, run.pendingEvolutions, cardUid, amount);
  const leveled = Boolean(res.entry && res.entry.newLevel > res.entry.previousLevel);
  return {
    run: {
      ...run,
      deck: res.deck,
      pendingEvolutions: res.pendingEvolutions,
      pendingBattleXp: undefined,
      reconCoins: run.reconCoins + (leveled && run.relics.includes('evolution_catalyst') ? 1 : 0),
    },
    gain: res.entry,
  };
}

export function getQuizXpReward(run: RunState): number {
  if (run.fastGrowth) return XP_TO_LV3;
  return QUIZ_XP_REWARD + (run.relics.includes('forensics_lab') ? FORENSICS_LAB_XP : 0);
}

/** クイズ正解報酬のEXPをカードに与えた場合の変化(進化・強化プレビューおよびLv.3 MAX判定)を返す */
export function previewQuizXpReward(run: RunState, cardUid: string): QuizXpPreview {
  return previewXpGain(run, cardUid, getQuizXpReward(run));
}

function previewXpGain(run: RunState, cardUid: string, xpDelta: number): QuizXpPreview {
  const card = run.deck.find((c) => c.uid === cardUid);
  if (!card) throw new Error(`card not found: ${cardUid}`);
  const isMaxed = getCardDefinition(card.defId).unplayable || (card.level === 3 && Boolean(card.branchId));
  if (isMaxed) {
    return {
      isMaxed: true,
      currentLevel: card.level,
      nextLevel: card.level,
      currentXp: card.xp,
      nextXp: card.xp,
      xpDelta: 0,
      willLevelUp: false,
      willEvolve: false,
    };
  }
  const nextXp = card.xp + xpDelta;
  const nextLevel = levelForXp(nextXp);
  return {
    isMaxed: false,
    currentLevel: card.level,
    nextLevel,
    currentXp: card.xp,
    nextXp,
    xpDelta,
    willLevelUp: nextLevel > card.level,
    willEvolve: nextLevel === 3 && !card.branchId,
  };
}

/** クイズ正解報酬を選んだカードに適用する */
export function applyQuizXpReward(run: RunState, cardUid: string): { run: RunState; gain: XpGainEntry | null } {
  const target = run.deck.find((c) => c.uid === cardUid);
  if (!target) throw new Error(`card not found: ${cardUid}`);
  if (getCardDefinition(target.defId).unplayable) return { run, gain: null };
  const hasNonMaxedCard = run.deck.some((c) => !getCardDefinition(c.defId).unplayable &&
    !(c.level === 3 && Boolean(c.branchId)));
  if (target.level === 3 && Boolean(target.branchId) && hasNonMaxedCard) {
    throw new Error('すでに最終進化(Lv.3 MAX)済みのカードには経験値を付与できません');
  }
  const res = addXp(run.deck, run.pendingEvolutions, cardUid, getQuizXpReward(run));
  return {
    run: {
      ...run,
      deck: res.deck,
      pendingEvolutions: res.pendingEvolutions,
    },
    gain: res.entry,
  };
}

/** イベント2(パッチ適用)正解時の追加報酬:HP 15回復 または カード1枚削除 */
export function applyPatchBonus(
  run: RunState,
  choice: { type: 'heal'; amount?: number } | { type: 'remove'; cardUid: string },
): RunState {
  if (choice.type === 'heal') {
    const amount = choice.amount ?? PATCH_EVENT_HEAL;
    return { ...run, hp: Math.min(run.maxHp, run.hp + amount) };
  }
  return removeCardFromDeck(run, choice.cardUid);
}

/** デッキから不要なカードを1枚削除する(圧縮用) */
export function canRemoveCard(run: RunState, cardUid: string): boolean {
  return run.deck.some((card) => card.uid === cardUid) &&
    run.deck.some((card) => card.uid !== cardUid && !getCardDefinition(card.defId).unplayable);
}

export function removeCardFromDeck(run: RunState, cardUid: string): RunState {
  const card = run.deck.find((item) => item.uid === cardUid);
  if (!card || !canRemoveCard(run, cardUid)) return run;
  return {
    ...run,
    cursesRemoved: isCurse(card.defId) ? (run.cursesRemoved ?? 0) + 1 : run.cursesRemoved,
    deck: run.deck.filter((c) => c.uid !== cardUid),
    pendingEvolutions: run.pendingEvolutions.filter((id) => id !== cardUid),
  };
}

/** 未所持のパッシブ装備を1つランダムに選ぶ(全部所持済みなら null) */
export function pickAvailableRelic(run: RunState, seed: number): RelicId | null {
  const available = ALL_RELIC_IDS.filter((id) => !run.relics.includes(id));
  if (available.length === 0) return null;
  const weighted = available.flatMap((id) => {
    const rarity = CACHE_RELICS[id as CacheRelicId]?.[2] ?? 'common';
    return Array<RelicId>(rarity === 'common' ? 5 : rarity === 'uncommon' ? 3 : 1).fill(id);
  });
  return weighted[Math.floor(nextRandom(seed).value * weighted.length)];
}

export function getToolLimit(run: Pick<RunState, 'relics'>): number {
  return MAX_TOOLS + Number(run.relics.includes('tool_case'));
}

/** パッシブ装備をランに追加する */
export function grantRelic(run: RunState, relicId: RelicId): RunState {
  if (run.relics.includes(relicId)) return run;
  return noteRunFeat({ ...run, relics: [...run.relics, relicId] }, 'relicsGained');
}

/** 報酬・闇市でカードの各レア度が出る割合。
 * カードを1枚ずつ同じ確率で選ぶと、カードの種類が増えるたびにレアの出やすさが変わってしまうので、先にレア度を決めてからその中で選ぶ */
export const REWARD_RARITY_WEIGHTS: Record<CardRarity, number> = { common: 50, uncommon: 35, rare: 15 };

/** レア度の重みを付けて、候補から重ならないように count 枚選ぶ(その候補に無いレア度は除いて割合を計算する) */
export function pickWeightedCards(ids: readonly string[], count: number, seed: number): string[] {
  const left = [...ids];
  const picked: string[] = [];
  let state = seed;
  while (picked.length < count && left.length > 0) {
    const rarities = (Object.keys(REWARD_RARITY_WEIGHTS) as CardRarity[])
      .filter((rarity) => left.some((id) => getCardDefinition(id).rarity === rarity));
    const total = rarities.reduce((sum, rarity) => sum + REWARD_RARITY_WEIGHTS[rarity], 0);
    let roll = nextRandom(state);
    state = roll.state;
    let rest = roll.value * total;
    const rarity = rarities.find((r) => (rest -= REWARD_RARITY_WEIGHTS[r]) < 0) ?? rarities[rarities.length - 1];
    const pool = left.filter((id) => getCardDefinition(id).rarity === rarity);
    roll = nextRandom(state);
    state = roll.state;
    const id = pool[Math.floor(roll.value * pool.length)];
    picked.push(id);
    left.splice(left.indexOf(id), 1);
  }
  return picked;
}

/** 戦闘報酬・闇市用:使用可能なカードから指定枚数選ぶ。所属専用カードを最低1枚含めて戦略を広げやすくする */
export function pickRewardPool(run: Pick<RunState, 'loadoutId'>, seed: number, count = 3): string[] {
  const eligible = REWARD_CARD_IDS.filter((id) => canAcquireCard(id, run.loadoutId));
  if (count >= 2) {
    const specialists = eligible.filter((id) => {
      const aff = getCardDefinition(id).affiliation;
      return aff !== 'common' && aff !== 'colorless';
    });
    if (specialists.length > 0) {
      const [pickedSpecial] = pickWeightedCards(specialists, 1, seed + 17);
      const rest = pickWeightedCards(eligible.filter((id) => id !== pickedSpecial), count - 1, seed);
      return shuffled([pickedSpecial, ...rest], seed + 31).items;
    }
  }
  return pickWeightedCards(eligible, count, seed);
}

/** 手に入るレアカードを全部、ランダムな順番で返す(先頭の1枚を報酬にする処理で使う) */
export function pickRarePool(run: Pick<RunState, 'loadoutId'>, seed: number): string[] {
  return shuffled(RARE_CARD_IDS.filter((id) => canAcquireCard(id, run.loadoutId)), seed).items;
}

/** イベント3問目に正解したときに選べるレアカードの枚数。
 * 全部を並べるとレアが「いつでも選べる一覧」になって、出たときの嬉しさが無くなるので、ランダムな数枚から選ぶ */
export const RARE_CHOICE_COUNT = 3;

/** イベント3問目報酬用:レアカードの候補を RARE_CHOICE_COUNT 枚返す */
export function pickRareChoices(run: Pick<RunState, 'loadoutId'>, seed: number): string[] {
  return pickRarePool(run, seed).slice(0, RARE_CHOICE_COUNT);
}

export type RestAction =
  | { type: 'heal' }
  | { type: 'upgrade'; cardUid: string }
  | { type: 'remove'; cardUid: string };

/** 休憩・システム保守マスの処理(大幅回復 / カード即強化・進化 / 不要カード削除) */
export function applyRestAction(run: RunState, action: RestAction): { run: RunState; summary: string } {
  if (action.type === 'heal') {
    const amount = Math.floor(run.maxHp * REST_HEAL_RATIO) + (run.relics.includes('rebuild') ? 5 : 0);
    const nextHp = Math.min(run.maxHp, run.hp + amount);
    const gained = nextHp - run.hp;
    return {
      run: noteRunFeat({ ...run, hp: nextHp }, 'restHeals'),
      summary: `回線を保守し、HP を +${gained} 回復した（${nextHp}/${run.maxHp}）。`,
    };
  }
  if (action.type === 'remove') {
    const target = run.deck.find((c) => c.uid === action.cardUid);
    if (!target || !canRemoveCard(run, target.uid)) return { run, summary: 'このカードは削除できません。' };
    const def = getCardDefinition(target.defId);
    return {
      run: removeCardFromDeck(run, action.cardUid),
      summary: `${def.name} (${target.uid}) をデッキから削除した。`,
    };
  }
  const card = run.deck.find((c) => c.uid === action.cardUid);
  if (!card) return { run, summary: '強化対象が見つかりません。' };
  const def = getCardDefinition(card.defId);
  if (def.unplayable) return { run, summary: '呪いと妨害カードは強化できません。' };
  const delta = card.level === 1 ? Math.max(1, XP_TO_LV2 - card.xp) : card.level === 2 ? Math.max(1, XP_TO_LV3 - card.xp) : 0;
  if (delta <= 0) return { run, summary: `${def.name} はすでに最大レベルです。` };
  const res = addXp(run.deck, run.pendingEvolutions, card.uid, delta);
  const nextLv = res.entry?.newLevel ?? card.level;
  return {
    run: { ...run, deck: res.deck, pendingEvolutions: res.pendingEvolutions },
    summary:
      nextLv === 3
        ? `${def.name} が Lv.3 に到達！分岐進化を選べます。`
        : `${def.name} を Lv.${nextLv} に即チューニングした！`,
  };
}

/** ハプニングマスで発生するイベントを1つ選ぶ(同じラン内では重複を避ける) */
export function pickMysteryEvent(run: RunState, seed: number): MysteryEventId {
  if (!run.seenMysteryIds.includes('injection_lab') && nextRandom(seed + 71).value < .25 &&
    injectionOffer(run, 'mystery')) return 'injection_lab';
  const act = run.act ?? 1;
  const additions = ZERO_EVENT_IDS.slice(act === 1 ? 0 : act === 2 ? 2 : 4, act === 1 ? 4 : act === 2 ? 7 : 8);
  const unusedAdditions = additions.filter((id) => !run.seenMysteryIds.includes(id));
  if (getCurrentNode(run).kind === 'mystery' && unusedAdditions.length &&
    (act === 3 || nextRandom(seed + 59).value < .45)) return shuffled(unusedAdditions, seed).items[0];
  const events: readonly MysteryEventId[] = run.act === 2 ? DEEP_MYSTERIES : ALL_MYSTERY_EVENT_IDS;
  const unseen = events.filter((id) => !run.seenMysteryIds.includes(id));
  const pool = unseen.length > 0 ? unseen : [...events];
  return shuffled(pool, seed).items[0];
}

function rareRelics(run: RunState): RelicId[] {
  return ALL_RELIC_IDS.filter((id) => CACHE_RELICS[id as CacheRelicId]?.[2] === 'rare' && !run.relics.includes(id));
}

export function mysteryRestriction(run: RunState, event: MysteryEventId, choice: string): string | undefined {
  if (event === 'echo_exchange' && choice === 'exchange' && run.reconCoins < 1) return '解析コインが1枚必要です';
  if (!Object.hasOwn(ZERO_EVENTS, event)) return;
  if (choice === 'leave') return;
  if ((choice === 'pay' || choice === 'safe') && run.reconCoins < 2) return '解析コインが2枚必要です';
  if (['remove', 'pay', 'hp'].includes(choice) && !run.deck.some((card) => isCurse(card.defId))) return '除去できる呪いがありません';
  if (choice === 'hp' && run.hp <= 6) return '支払いにはHPが7以上必要です';
  if (choice === 'relic' && run.maxHp <= 6) return '最大HPが7以上必要です';
  if ((choice === 'relic' || (event === 'forbidden_vault' && choice === 'risk')) &&
    !rareRelics(run).length) return '未所持の希少レリックがありません';
  if (choice === 'tool' && run.tools.length >= getToolLimit(run)) return 'ツール枠がいっぱいです';
  if (choice === 'xp' && !run.deck.some((card) => card.level < 3 && !getCardDefinition(card.defId).unplayable)) {
    return '育成可能なカードがありません';
  }
  if (event === 'tainted_compiler' && !run.deck.some((card) => !card.injection && !getCardDefinition(card.defId).unplayable)) {
    return '改造可能なカードがありません';
  }
}

function resolveZeroEvent(run: RunState, event: ZeroEventId, choice: string, seed: number) {
  const reason = mysteryRestriction(run, event, choice);
  if (reason) return { run, summary: reason };
  if (choice === 'leave') return { run, summary: '何も変更せず立ち去った。' };
  if (choice === 'coin') return { run: { ...run, reconCoins: run.reconCoins + 1 }, summary: '解析コインを1枚回収した。' };
  if (choice === 'heal') return { run: { ...run, hp: Math.min(run.maxHp, run.hp + 18) }, summary: 'HPを最大18回復した。' };
  if (choice === 'tool') return { run: { ...run, tools: [...run.tools, 'cleanse_patch' as const] }, summary: '浄化パッチを回収した。' };
  if (['remove', 'pay', 'hp'].includes(choice)) {
    const curse = run.deck.find((card) => isCurse(card.defId));
    if (!curse) return { run, summary: '除去できる呪いがありません。' };
    return { run: removeCardFromDeck({ ...run, hp: run.hp - (choice === 'hp' ? 6 : 0),
      reconCoins: run.reconCoins - (choice === 'pay' ? 2 : 0) }, curse.uid),
      summary: `浄化完了 · ${getCardDefinition(curse.defId).name}を除去した。` };
  }
  if (choice === 'xp') {
    const card = run.deck.find((item) => item.level < 3 && !getCardDefinition(item.defId).unplayable);
    if (!card) return { run, summary: '育成可能なカードがありません。' };
    const growth = addXp(run.deck, run.pendingEvolutions, card.uid, 2);
    return { run: { ...run, deck: growth.deck, pendingEvolutions: growth.pendingEvolutions },
      summary: `${getCardDefinition(card.defId).name}に経験値+2。` };
  }
  if (choice === 'relic') {
    const [relic] = shuffled(rareRelics(run), seed).items;
    const maxHp = run.maxHp - 6;
    return { run: grantRelic({ ...run, maxHp, hp: Math.min(run.hp, maxHp) }, relic),
      summary: `${RELIC_DEFINITIONS[relic].name}を獲得。最大HP−6。` };
  }
  if (choice === 'safe' && event === 'tainted_compiler') {
    return { run: { ...run, reconCoins: run.reconCoins - 2, claimedExpansionRewards: { ...run.claimedExpansionRewards,
      [expansionRewardKey(run, 'compiler')]: 'fast' } }, summary: '高速処理を適用できる。' };
  }
  const curse = ZERO_EVENT_CURSES[event];
  if (!curse || choice !== 'risk') return { run, summary: '利用できる報酬がありません。' };
  let next = acquireCurse(run, curse);
  const summary = next.deck === run.deck ? '呪い検疫装置が呪いを防いだ。' : `呪いを獲得 · ${CURSES[curse][0]}。`;
  if (event === 'tainted_compiler') return { run: { ...next, claimedExpansionRewards: { ...next.claimedExpansionRewards,
    [expansionRewardKey(next, 'compiler')]: 'fast' } }, summary: summary + '高速処理を適用できる。' };
  if (event === 'forbidden_vault') {
    const [relic] = shuffled(rareRelics(run), seed).items;
    return { run: grantRelic(next, relic), summary: summary + `${RELIC_DEFINITIONS[relic].name}を獲得。` };
  }
  if (event === 'malicious_deal') return { run: { ...next, reconCoins: next.reconCoins + 4 }, summary: summary + '解析コイン+4。' };
  const [card] = pickRarePool(run, seed);
  next = pickRewardCard(next, card);
  if (event === 'zero_resonance') next = { ...next, reconCoins: next.reconCoins + 2 };
  return { run: next, summary: summary + `${getCardDefinition(card).name}を獲得。`, discoveredCardId: card };
}

/** ハプニングマスの選択肢を解決する */
export function resolveMysteryChoice(
  run: RunState,
  eventId: MysteryEventId,
  choiceId: string,
  seed: number,
): { run: RunState; summary: string; discoveredCardId?: string } {
  const key = expansionRewardKey(run, `event:${eventId}`);
  const oneShot = Object.hasOwn(ZERO_EVENTS, eventId);
  const previous = run.claimedExpansionRewards?.[key];
  if (oneShot && previous) return { run, summary: previous };
  if (oneShot && !ZERO_EVENTS[eventId as ZeroEventId].choices.some((choice) => choice.id === choiceId)) {
    return { run, summary: '選択肢が無効です。' };
  }
  const restriction = oneShot ? mysteryRestriction(run, eventId, choiceId) : undefined;
  if (restriction) return { run, summary: restriction };
  const baseRun: RunState = {
    ...run,
    seenMysteryIds: run.seenMysteryIds.includes(eventId) ? run.seenMysteryIds : [...run.seenMysteryIds, eventId],
  };
  if (oneShot) {
    const result = resolveZeroEvent(baseRun, eventId as ZeroEventId, choiceId, seed);
    return { ...result, run: { ...result.run, claimedExpansionRewards: {
      ...result.run.claimedExpansionRewards, [key]: result.summary,
    } } };
  }
  if (eventId === 'injection_lab') return { run: baseRun, summary: '隔離コンパイラーで改造プログラムを確認できる。' };
  if (eventId === 'echo_quarantine') return choiceId === 'repair'
    ? { run: { ...baseRun, hp: Math.min(run.maxHp, run.hp + 12) }, summary: '隔離区画で回線耐久を最大12修復した。' }
    : { run: { ...baseRun, reconCoins: run.reconCoins + 2 }, summary: '区画を封鎖し、解析コイン2枚を回収した。' };
  if (eventId === 'echo_archive') {
    if (choiceId !== 'restore') return { run: baseRun, summary: 'アーカイブを閉じた。' };
    const id = pickRewardPool(run, seed, 1)[0];
    return { run: pickRewardCard({ ...baseRun, hp: Math.max(1, run.hp - 8) }, id),
      summary: `HPを最大8支払い、「${getCardDefinition(id).name}」を入手した。`, discoveredCardId: id };
  }
  if (eventId === 'echo_exchange') return choiceId === 'exchange' && run.reconCoins > 0
    ? { run: { ...baseRun, reconCoins: run.reconCoins - 1, hp: Math.min(run.maxHp, run.hp + 18) }, summary: '解析コイン1枚で回線耐久を最大18修復した。' }
    : { run: baseRun, summary: '交換せずに立ち去った。' };

  if (eventId === 'dark_zero_day') {
    if (choiceId === 'buy_rare') {
      const nextHp = Math.max(1, baseRun.hp - 12);
      const rareId = pickRarePool(baseRun, seed)[0];
      const def = getCardDefinition(rareId);
      const withCard = pickRewardCard({ ...baseRun, hp: nextHp, reconCoins: baseRun.reconCoins + 1 }, rareId);
      return {
        run: withCard,
        summary: `HP−12の代償にレアカード「${def.name}」と解析コイン+1を入手した！`,
        discoveredCardId: rareId,
      };
    }
    return {
      run: { ...baseRun, reconCoins: baseRun.reconCoins + 1 },
      summary: '安全に通信ログだけ抜き取り、解析コイン +1 を獲得した。',
    };
  }

  if (eventId === 'overclock_terminal') {
    if (choiceId === 'extract_relic') {
      const nextHp = Math.max(1, baseRun.hp - 8);
      const relicId = pickAvailableRelic(baseRun, seed);
      if (relicId) {
        const relic = RELIC_DEFINITIONS[relicId];
        return {
          run: grantRelic({ ...baseRun, hp: nextHp }, relicId),
          summary: `HP−8と引き換えに常駐装備 「${relic.name}」を抽出した！`,
        };
      }
      return {
        run: { ...baseRun, hp: nextHp, reconCoins: baseRun.reconCoins + 2 },
        summary: 'すべての常駐装備を所持済みだったため、代わりに解析コイン +2 を抽出した！',
      };
    }
    const nextHp = Math.min(baseRun.maxHp, baseRun.hp + 8);
    return {
      run: { ...baseRun, hp: nextHp },
      summary: `冷却回路を流用し、HP を +${nextHp - baseRun.hp} 回復した。`,
    };
  }

  if (eventId === 'corrupted_forge') {
    const upgradable = baseRun.deck.filter((c) => c.level < 3 && !getCardDefinition(c.defId).unplayable);
    if (choiceId === 'force_evolve') {
      const nextHp = Math.max(1, baseRun.hp - 10);
      if (upgradable.length === 0) {
        return {
          run: { ...baseRun, hp: nextHp, reconCoins: baseRun.reconCoins + 1 },
          summary: '未進化カードがなかったため、代わりに解析コイン +1 を回収した（HP−10）。',
        };
      }
      const picked = shuffled(upgradable, seed).items[0];
      const def = getCardDefinition(picked.defId);
      const delta = Math.max(1, XP_TO_LV3 - picked.xp);
      const res = addXp(baseRun.deck, baseRun.pendingEvolutions, picked.uid, delta);
      return {
        run: { ...baseRun, hp: nextHp, deck: res.deck, pendingEvolutions: res.pendingEvolutions },
        summary: `HP−10の負荷と引き換えに 「${def.name}」が即座に Lv.3 進化待ちになった！`,
      };
    }
    if (choiceId === 'coin_tune') {
      if (baseRun.reconCoins < 1) {
        return { run: baseRun, summary: '解析コインが足りないため実行できなかった。' };
      }
      const nextCoins = baseRun.reconCoins - 1;
      if (upgradable.length === 0) {
        return { run: { ...baseRun, reconCoins: nextCoins }, summary: 'すでに全カードが最大レベルだった。' };
      }
      const picked = shuffled(upgradable, seed).items[0];
      const def = getCardDefinition(picked.defId);
      const res = addXp(baseRun.deck, baseRun.pendingEvolutions, picked.uid, 3);
      return {
        run: { ...baseRun, reconCoins: nextCoins, deck: res.deck, pendingEvolutions: res.pendingEvolutions },
        summary: `コイン1枚で 「${def.name}」に EXP+3 を安全に注入した！`,
      };
    }
    return { run: baseRun, summary: '危険を察知してサーバーから切断した。' };
  }

  if (eventId === 'shadow_relay') {
    if (choiceId === 'hijack_cache') {
      const nextHp = Math.max(1, baseRun.hp - LATE_MYSTERY.relay.hpCost);
      const rareId = pickRarePool(baseRun, seed)[0];
      const def = getCardDefinition(rareId);
      const withCard = pickRewardCard({ ...baseRun, hp: nextHp, reconCoins: baseRun.reconCoins + LATE_MYSTERY.relay.coins }, rareId);
      return {
        run: withCard,
        summary: `HP−${LATE_MYSTERY.relay.hpCost}で中継機を突破し、レアカード「${def.name}」と解析コイン +${LATE_MYSTERY.relay.coins} を獲得した！`,
        discoveredCardId: rareId,
      };
    }
    const nextHp = Math.min(baseRun.maxHp, baseRun.hp + LATE_MYSTERY.relay.heal);
    return {
      run: { ...baseRun, hp: nextHp },
      summary: `暗号中継機を保守し、HP を +${nextHp - baseRun.hp} 回復した。`,
    };
  }

  if (eventId === 'purge_sandbox') {
    if (choiceId === 'purge_weak') {
      const nextHp = Math.max(1, baseRun.hp - LATE_MYSTERY.sandbox.hpCost);
      const curse = baseRun.deck.find((card) => isCurse(card.defId));
      const removable = curse ?? (baseRun.deck.length > 5
        ? baseRun.deck.find((card) => getCardDefinition(card.defId).rarity === 'common') ?? baseRun.deck[0]
        : undefined);
      if (removable) {
        const def = getCardDefinition(removable.defId);
        return {
          run: removeCardFromDeck({ ...baseRun, hp: nextHp }, removable.uid),
          summary: `HP−${LATE_MYSTERY.sandbox.hpCost}で「${def.name}」をデッキからパージした！`,
        };
      }
      return {
        run: { ...baseRun, hp: nextHp, reconCoins: baseRun.reconCoins + LATE_MYSTERY.fallbackCoins },
        summary: `デッキ枚数が最小だったため削除を見送り、代わりに解析コイン +${LATE_MYSTERY.fallbackCoins} を回収した（HP−${LATE_MYSTERY.sandbox.hpCost}）。`,
      };
    }
    const candidates = baseRun.deck.filter((c) => c.level < 3 && !getCardDefinition(c.defId).unplayable);
    if (candidates.length === 0) {
      return {
        run: { ...baseRun, reconCoins: baseRun.reconCoins + LATE_MYSTERY.fallbackCoins },
        summary: `全カードが最大強化済みだったため、代わりに解析コイン +${LATE_MYSTERY.fallbackCoins} を回収した。`,
      };
    }
    const picked = shuffled(candidates, seed).items[0];
    const def = getCardDefinition(picked.defId);
    const res = addXp(baseRun.deck, baseRun.pendingEvolutions, picked.uid, LATE_MYSTERY.sandbox.xp);
    return {
      run: { ...baseRun, reconCoins: baseRun.reconCoins + LATE_MYSTERY.sandbox.coins, deck: res.deck, pendingEvolutions: res.pendingEvolutions },
      summary: `解析ログを回収し、「${def.name}」に EXP+${LATE_MYSTERY.sandbox.xp} と解析コイン +${LATE_MYSTERY.sandbox.coins} を獲得した。`,
    };
  }

  if (eventId === 'emergency_bunker') {
    if (choiceId === 'full_tune') {
      const nextHp = Math.min(baseRun.maxHp, baseRun.hp + LATE_MYSTERY.bunker.heal);
      return {
        run: { ...baseRun, hp: nextHp },
        summary: `退避バンカーで応急整備を行い、HP を +${nextHp - baseRun.hp} 回復した。`,
      };
    }
    if (choiceId === 'arm_tools') {
      if (baseRun.tools.length < getToolLimit(run)) {
        const toolId = shuffled(ALL_TOOL_IDS, seed).items[0];
        return {
          run: { ...baseRun, tools: [...baseRun.tools, toolId], reconCoins: baseRun.reconCoins + LATE_MYSTERY.bunker.toolCoins },
          summary: `緊急ツール「${TOOL_DEFINITIONS[toolId].name}」と解析コイン +${LATE_MYSTERY.bunker.toolCoins} を補充した！`,
        };
      }
      return {
        run: { ...baseRun, reconCoins: baseRun.reconCoins + LATE_MYSTERY.fallbackCoins },
        summary: `ツール枠が満杯だったため、代わりに解析コイン +${LATE_MYSTERY.fallbackCoins} を補充した！`,
      };
    }
    const nextHp = Math.max(1, baseRun.hp - LATE_MYSTERY.bunker.overdriveHpCost);
    const candidates = baseRun.deck.filter((c) => c.level < 3 && !getCardDefinition(c.defId).unplayable);
    if (candidates.length === 0) {
      return {
        run: { ...baseRun, hp: nextHp, reconCoins: baseRun.reconCoins + LATE_MYSTERY.fallbackCoins },
        summary: `全カードが最大強化済みだったため、代わりに解析コイン +${LATE_MYSTERY.fallbackCoins} を獲得した（HP−${LATE_MYSTERY.bunker.overdriveHpCost}）。`,
      };
    }
    const targets = shuffled(candidates, seed).items.slice(0, LATE_MYSTERY.bunker.overdriveCards);
    let deck = baseRun.deck;
    let pending = baseRun.pendingEvolutions;
    for (const card of targets) {
      const res = addXp(deck, pending, card.uid, LATE_MYSTERY.bunker.overdriveXp);
      deck = res.deck;
      pending = res.pendingEvolutions;
    }
    const names = targets.map((c) => `「${getCardDefinition(c.defId).name}」`).join('・');
    return {
      run: { ...baseRun, hp: nextHp, deck, pendingEvolutions: pending },
      summary: `HP−${LATE_MYSTERY.bunker.overdriveHpCost}の実戦負荷テストで ${names} に EXP+${LATE_MYSTERY.bunker.overdriveXp} ずつ付与した！`,
    };
  }

  // abandoned_cache
  if (choiceId === 'take_supplies') {
    let tools = [...baseRun.tools];
    let toolMsg = '';
    if (tools.length < getToolLimit(run)) {
      const toolId = shuffled(ALL_TOOL_IDS, seed).items[0];
      tools = [...tools, toolId];
      toolMsg = `緊急ツール 「${TOOL_DEFINITIONS[toolId].name}」と`;
    }
    return {
      run: { ...baseRun, tools, reconCoins: baseRun.reconCoins + 1 },
      summary: `${toolMsg}解析コイン +1 を回収した！`,
    };
  }
  const candidates = baseRun.deck.filter((c) => c.level < 3 && !getCardDefinition(c.defId).unplayable);
  if (candidates.length === 0) {
    return {
      run: { ...baseRun, reconCoins: baseRun.reconCoins + 1 },
      summary: '全カードが最大強化済みだったため、代わりに解析コイン +1 を獲得した。',
    };
  }
  const picked = shuffled(candidates, seed).items[0];
  const def = getCardDefinition(picked.defId);
  const res = addXp(baseRun.deck, baseRun.pendingEvolutions, picked.uid, 3);
  return {
    run: { ...baseRun, deck: res.deck, pendingEvolutions: res.pendingEvolutions },
    summary: `学習データを注入し、「${def.name}」に EXP+3 を付与した！`,
  };
}
