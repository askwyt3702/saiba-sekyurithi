// 初回強制チュートリアルと戦闘中インタラクティブガイドの純粋ロジック。
// 画面(DeckBattle.tsx)から分離してテスト可能に保つ。
import {
  BURN_TURNS,
  DRAW_PER_TURN,
  ENERGY_PER_TURN,
  doesCardHitWeakness,
  getCardDefinition,
  getCardStats,
  getEnemyIntent,
  getPlayCost,
  hasReachedCardTurnLimit,
  livingEnemies,
} from './battle';
import { WEAKNESS_LABEL } from './enemies';
import { markHowToPlaySeen } from './howToPlay';
import type { DeckProfile, StorageLike } from './profile';
import { RELIC_DEFINITIONS } from './relics';
import { MAX_TOOLS, TOOL_DEFINITIONS } from './tools';
import type { BattleState } from './types';
import type { GameIconName } from './icons';

export const TUTORIAL_COMPLETED_KEY = 'cyber_mystery_deck_tutorial_completed_v1';

/**
 * チュートリアル1戦目の固定シード。
 * 初期デッキ(10枚)から1ターン目に必ず
 * ポートスキャン / CPU熱暴走 / ファイアウォール / SQLインジェクション / SSH辞書攻撃 の5種すべてを引く。
 */
export const TUTORIAL_BATTLE_SEED = 3;

export type TutorialSpotlightArea =
  | 'energy'
  | 'relic'
  | 'tool'
  | 'intent'
  | 'weakness'
  | 'piles'
  | 'combo';

export interface TutorialCoach {
  /** guided: 周囲暗転＋指定ボタンのみ操作可 / free: 暗転なしの補助バナー */
  mode: 'guided' | 'free';
  step: number;
  totalSteps: number;
  topic: string;
  title: string;
  detail: string;
  tip?: string;
  highlightCardUid?: string;
  cardBadge?: string;
  highlightToolIndex?: number;
  toolBadge?: string;
  highlightEndTurn?: boolean;
  highlightIntentEnemyUid?: string;
  intentBadge?: string;
  spotlights?: TutorialSpotlightArea[];
}

export interface TutorialCoachOptions {
  isTutorialRun: boolean;
  isBoss: boolean;
  floor: number;
  touchMode?: boolean;
}

export interface TutorialSummaryTopic {
  icon: GameIconName;
  title: string;
  summary: string;
}

export const TUTORIAL_MASTERED_TOPICS: TutorialSummaryTopic[] = [
  {
    icon: 'energy',
    title: '帯域（マナ / EN）',
    summary: `毎ターン${ENERGY_PER_TURN}回復。余りは持ち越さないため、毎ターン使い切るのが基本。`,
  },
  {
    icon: 'battle',
    title: 'ダメージ・FW・弱点×1.5',
    summary: '敵の頭上予告を見てFWで防御。弱点属性や脆弱(×1.5)・FW貫通で一気に削る。',
  },
  {
    icon: 'combo',
    title: '解析コンボ（帯域+1）',
    summary: '1ターンに1回、補助カードの直後に攻撃カードを使うと帯域(マナ)+1回復。',
  },
  {
    icon: 'burn',
    title: 'ウイルス（FW無視DoT）',
    summary: `敵ターン終わりにFWを無視して直接HPダメージ（${BURN_TURNS}T持続・重ねがけで威力加算）。`,
  },
  {
    icon: 'vpn',
    title: 'レリック（常駐強化）',
    summary: '画面上バーに並び、持っているだけで毎戦闘ずっと自動発動する強力装備。',
  },
  {
    icon: 'overclock',
    title: '常備ツール（0EN使い切り）',
    summary: `キャラ下から帯域0で即発動できる緊急道具（最大${MAX_TOOLS}個）。闇市などで補充可能。`,
  },
  {
    icon: 'sprout',
    title: 'カード成長 ＆ Lv.3進化',
    summary: '勝利やクイズで経験値を集めるとLv.2強化→Lv.3で強力な分岐進化を選べる。',
  },
  {
    icon: 'map',
    title: 'マップ・クイズ・闇市',
    summary: '本番は分岐ルートを選択。セキュリティクイズや闇市でデッキを仕上げてボスへ挑む。',
  },
];

function browserStorage(): StorageLike | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function hasCompletedTutorial(storage: StorageLike | null = browserStorage()): boolean {
  try {
    return storage?.getItem(TUTORIAL_COMPLETED_KEY) === '1';
  } catch {
    return false;
  }
}

export function markTutorialCompleted(storage: StorageLike | null = browserStorage()): void {
  try {
    storage?.setItem(TUTORIAL_COMPLETED_KEY, '1');
  } catch {
    // ストレージ不可環境では無視
  }
  markHowToPlaySeen(storage);
}

/**
 * 初回プレイヤーを強制的にチュートリアルへ案内すべきか判定する。
 * - 中断セーブ(checkpoint)がある場合は再開を優先
 * - チュートリアル完了済み、または既に通常ランをプレイ済みならスキップ
 */
export function shouldForceFirstTimeTutorial({
  storage = browserStorage(),
  profile,
  hasCheckpoint = false,
}: {
  storage?: StorageLike | null;
  profile: Pick<DeckProfile, 'stats'>;
  hasCheckpoint?: boolean;
}): boolean {
  if (hasCheckpoint) return false;
  if (hasCompletedTutorial(storage)) return false;
  if ((profile.stats?.runsPlayed ?? 0) > 0) return false;
  return true;
}

function cardHasBurn(state: BattleState, uid: string): boolean {
  const card = state.cards[uid];
  if (!card) return false;
  return getCardStats(card).effects.some((e) => e.type === 'burn' || e.type === 'burnAll');
}

function cardHasPierce(state: BattleState, uid: string): boolean {
  const card = state.cards[uid];
  if (!card) return false;
  return getCardStats(card).effects.some((e) => e.type === 'damage' && Boolean(e.pierce));
}

export function computeTutorialCoach(
  state: BattleState,
  { isTutorialRun, isBoss, floor, touchMode = false }: TutorialCoachOptions,
): TutorialCoach | null {
  if (state.status !== 'playing') return null;

  // チュートリアル2戦目（ボス訓練）は暗転なしの自由操作ガイド
  if (isTutorialRun && isBoss) {
    const boss = livingEnemies(state)[0];
    const weaknessName = boss ? WEAKNESS_LABEL[boss.weakness] : '貫通';
    return {
      mode: 'free',
      step: 1,
      totalSteps: 1,
      topic: 'ボス訓練 // 監視AI ARGUS',
      title: `弱点「${weaknessName} ×1.5」を突いてボスを撃破しよう！`,
      detail:
        'ARGUSは「SQLインジェクション（FW貫通）」が1.5倍の弱点！HP50%以下でPHASE 2へ移行し、使えないお邪魔カード「ノイズ」も混ぜてきます。コンボ・ウイルス・FW・常備ツールを活かして撃破しよう！',
      tip: '行動予告を見て、大ダメージが来るときはFWでガード。勝てばチュートリアル完了です！',
    };
  }

  // チュートリアル1戦目の2ターン目以降は暗転なしの自由操作ガイド
  if (isTutorialRun && !isBoss && state.turn >= 2) {
    return {
      mode: 'free',
      step: 1,
      totalSteps: 1,
      topic: '実践バトル // 自由操作',
      title: 'ここからは自由操作！学んだ技で敵を倒そう',
      detail:
        '敵がFW（盾）を張ったときは、FWを無視する「SQLインジェクション（FW貫通）」や「CPU熱暴走（ウイルス）」が効果的！HPが減ったらキャラ下の0EN常備ツール「緊急パッチ」で回復できます。',
      tip: '補助→攻撃の「解析コンボ（帯域+1）」も毎ターン1回使えます！',
    };
  }

  // ガイド付きステップは1戦目の1ターン目のみ
  if (isBoss || floor > 2 || state.turn !== 1) return null;

  const target = livingEnemies(state)[0];
  const playedIds = state.playedThisTurn ?? [];
  const playsThisTurn = playedIds.length;
  const affordable = state.hand
    .map((uid) => {
      const card = state.cards[uid];
      const def = getCardDefinition(card.defId);
      const stats = getCardStats(card);
      const cost = getPlayCost(state, uid);
      return { uid, card, def, stats, cost, reachedTurnLimit: hasReachedCardTurnLimit(state, card) };
    })
    .filter((c) => !c.def.unplayable && !c.reachedTurnLimit && c.cost <= state.player.energy);

  const anyUtility = affordable.find((c) => c.def.id === 'port_scan') ?? affordable.find((c) => c.def.kind === 'utility');
  const burnWeakAttack = target
    ? affordable.find((c) => c.def.kind === 'attack' && doesCardHitWeakness(c.stats, target) && cardHasBurn(state, c.uid))
    : undefined;
  const weakAttack = target
    ? affordable.find((c) => c.def.kind === 'attack' && doesCardHitWeakness(c.stats, target))
    : undefined;
  const anyAttack = affordable.find((c) => c.def.kind === 'attack');
  const anyDefense = affordable.find((c) => c.def.id === 'firewall') ?? affordable.find((c) => c.def.kind === 'defense');
  const pierceAttack = affordable.find((c) => c.def.kind === 'attack' && cardHasPierce(state, c.uid));

  const playedDefense = playedIds.some((uid) => {
    const c = state.cards[uid];
    return c && getCardDefinition(c.defId).kind === 'defense';
  });
  const playedPierce = playedIds.some((uid) => cardHasPierce(state, uid));
  const overclockIdx = state.tools.indexOf('overclock');
  const enemyMove = target ? getEnemyIntent(target) : null;
  const enemyAttacking = enemyMove?.type === 'attack' || enemyMove?.type === 'blockAttack';
  const incoming =
    enemyMove && enemyAttacking
      ? enemyMove.type === 'attack' && enemyMove.hits && enemyMove.hits > 1
        ? `${enemyMove.amount}×${enemyMove.hits}`
        : `${enemyMove.amount}`
      : null;

  const totalSteps = isTutorialRun ? 6 : 3;
  const controlTip = touchMode
    ? 'スマホ操作：カードを1回タップで拡大確認、もう1回タップで発動します。'
    : 'PC操作：カードにカーソルを合わせると詳細拡大、クリックで発動します。';

  // STEP 1: マナ(帯域) ＆ 解析コンボ始動
  if (playsThisTurn === 0) {
    if (anyUtility && state.modifiers.reconCombo === 'none' && anyAttack) {
      return {
        mode: 'guided',
        step: 1,
        totalSteps,
        topic: '帯域（マナ / EN）＆ 解析コンボ',
        highlightCardUid: anyUtility.uid,
        cardBadge: anyUtility.cost === 0 ? '0EN・コンボ始動' : 'コンボ始動',
        spotlights: ['energy'],
        title: `左下の帯域（マナ）を確認し、「${anyUtility.stats.name}」でコンボ始動！`,
        detail: `左下の青い球が「帯域（マナ/EN）」（毎ターン${ENERGY_PER_TURN}回復）。カード左上の数字が消費コストです。まず補助カードを使って1枚引き、「解析コンボ」を準備しよう！`,
        tip: controlTip,
      };
    }
    if (weakAttack) {
      return {
        mode: 'guided',
        step: 1,
        totalSteps,
        topic: '帯域（マナ）＆ 弱点×1.5',
        highlightCardUid: weakAttack.uid,
        cardBadge: '弱点 ×1.5',
        spotlights: ['energy', 'weakness'],
        title: '光っているカードで弱点を突こう！',
        detail: `左下の「帯域（マナ/EN）」を使ってカードを発動します。敵の弱点に合う攻撃は1.5倍ダメージ！まずは光っているカードを使ってみよう。`,
        tip: controlTip,
      };
    }
    const pick = anyAttack ?? affordable[0];
    if (pick) {
      return {
        mode: 'guided',
        step: 1,
        totalSteps,
        topic: '帯域（マナ / EN）',
        highlightCardUid: pick.uid,
        cardBadge: touchMode ? 'ここをタップ' : 'ここをクリック',
        spotlights: ['energy'],
        title: '帯域（マナ）を使って最初の一手を打とう！',
        detail: `左下の青い球が「帯域（マナ/EN）」（毎ターン${ENERGY_PER_TURN}回復）。光っているカードを使うと左上の数字ぶん帯域を消費して発動します。`,
        tip: controlTip,
      };
    }
  }

  // STEP 2: 解析コンボ発動 ＋ ウイルス ＋ 弱点×1.5
  if (state.modifiers.reconCombo === 'ready' && (burnWeakAttack ?? weakAttack ?? anyAttack)) {
    const pick = burnWeakAttack ?? weakAttack ?? anyAttack!;
    const hasBurn = cardHasBurn(state, pick.uid);
    const hitsWeak = target ? doesCardHitWeakness(pick.stats, target) : false;
    return {
      mode: 'guided',
      step: 2,
      totalSteps,
      topic: hasBurn ? '解析コンボ ＆ ウイルス ＆ 弱点×1.5' : '解析コンボ発動（帯域+1）',
      highlightCardUid: pick.uid,
      cardBadge: hasBurn && hitsWeak ? 'コンボ＋ウイルス弱点×1.5' : 'コンボ発動！EN+1',
      spotlights: hitsWeak ? ['combo', 'weakness'] : ['combo'],
      title: hasBurn
        ? `「${pick.stats.name}」で解析コンボ＋ウイルス弱点攻撃！`
        : `「${pick.stats.name}」で解析コンボを決めよう！`,
      detail: hasBurn
        ? `補助の直後に攻撃すると「解析コンボ」で帯域（マナ）が+1回復！さらに敵の弱点「ウイルス」を突くためダメージ1.5倍！付与したウイルスは${BURN_TURNS}ターン、毎ターン敵のFW（盾）を無視してHPを削り続けます。`
        : '補助カードの直後に攻撃カードを使うと「解析コンボ」が発動し、帯域（マナ）が+1回復します（1ターン1回）！',
      tip: 'ウイルスは重ねがけするほど毎ターンのダメージが増えて残りターンも延長されます。',
    };
  }

  // STEP 3 (チュートリアルラン専用): 常備ツール（0EN即時発動）
  if (isTutorialRun && playsThisTurn >= 2 && overclockIdx >= 0) {
    const tool = TOOL_DEFINITIONS.overclock;
    return {
      mode: 'guided',
      step: 3,
      totalSteps,
      topic: '常備ツール（帯域0の切り札）',
      highlightToolIndex: overclockIdx,
      toolBadge: '0ENで発動！',
      spotlights: ['tool', 'energy'],
      title: `キャラ下の常備ツール「${tool.name}」を帯域0で使おう！`,
      detail: `「${tool.name}」は${tool.description} 常備ツール（使い切り道具）は帯域（マナ）を0でいつでも即発動でき、最大${MAX_TOOLS}個まで持てます！押して帯域が増えるのを見てみよう。`,
      tip: '隣の「緊急パッチ（HP+12回復）」はHPが減ったときの切り札。今は温存してOK！',
    };
  }

  // STEP 4: レリック（常駐強化）＆ 敵の攻撃予告 ＆ FW（防御）
  if (target && enemyAttacking && !playedDefense && anyDefense) {
    const starterRelicId = state.relics[0];
    const starterRelic = starterRelicId ? RELIC_DEFINITIONS[starterRelicId] : null;
    const stepNum = isTutorialRun ? 4 : 2;
    return {
      mode: 'guided',
      step: stepNum,
      totalSteps,
      topic: starterRelic ? 'レリック ＆ FW（防御）＆ 敵の予告' : 'FW（防御）＆ 敵の攻撃予告',
      highlightCardUid: anyDefense.uid,
      cardBadge: 'FWで完全防御！',
      highlightIntentEnemyUid: target.uid,
      intentBadge: `次の敵の攻撃 (${incoming})`,
      spotlights: starterRelic ? ['intent', 'relic'] : ['intent'],
      title: starterRelic
        ? '上バーの「レリック」と防御カードで敵の攻撃を防ごう！'
        : '敵の攻撃予告を FW（ファイアウォール）で防ごう！',
      detail: starterRelic
        ? `画面上バーの「${starterRelic.name}」がレリック（常駐強化）で、持っているだけで毎ターン自動発動中（${starterRelic.description.replace(/。$/, '')}）。敵の次の攻撃は${incoming}！防御カード「${anyDefense.stats.name}」でFWを足せばHPダメージ0で防げます。`
        : `敵の頭上に次の攻撃（${incoming}ダメージ）が予告されています。防御カードでFW（盾）を張ると、HPより先にダメージを受け止めてくれます！`,
      tip: 'FWは敵の攻撃を防いだあと、次の自分のターン開始時に0へ戻ります。',
    };
  }

  // STEP 5 (チュートリアルラン): ダメージ ＆ FW貫通攻撃（余ったマナを使い切る）
  if (isTutorialRun && !playedPierce && pierceAttack && playsThisTurn < 4) {
    return {
      mode: 'guided',
      step: 5,
      totalSteps,
      topic: 'ダメージ ＆ FW貫通',
      highlightCardUid: pierceAttack.uid,
      cardBadge: 'FW貫通ダメージ！',
      spotlights: ['energy'],
      title: `「${pierceAttack.stats.name}」でFW貫通ダメージを与えよう！`,
      detail:
        '通常ダメージは敵のFW（盾）に防がれますが、「FW貫通」は敵の盾を無視して直接HPを削ります！余った帯域（マナ）は次のターンに持ち越されないので、攻め切ろう。',
      tip: 'ダメージは「弱点×1.5」「脆弱×1.5」「次の攻撃+N」を重ねるとさらに大きく伸びます！',
    };
  }

  // 非チュートリアル1T目の追加1枚
  if (!isTutorialRun && playsThisTurn < 2 && affordable.length > 0) {
    const nextPick = weakAttack ?? anyAttack ?? anyDefense ?? affordable[0];
    return {
      mode: 'guided',
      step: 2,
      totalSteps,
      topic: '帯域を使い切る',
      highlightCardUid: nextPick.uid,
      cardBadge: '続けて使う',
      spotlights: ['energy'],
      title: 'もう1枚カードを使ってみよう！',
      detail: '帯域（マナ/EN）が残っているうちは何枚でもカードを使えます。余った帯域は次ターンに持ち越されないので使い切ろう！',
    };
  }

  // STEP 6 (最終ステップ): ターン終了 ＆ 山札・捨て札・ウイルス発動
  return {
    mode: 'guided',
    step: totalSteps,
    totalSteps,
    topic: 'ターン終了 ＆ 山札・ウイルス発動',
    highlightEndTurn: true,
    spotlights: ['piles'],
    title: '「ターン終了」を押して敵の行動とウイルスを見よう！',
    detail: `右下の「ターン終了」を押すと、残った手札は捨て札へ行き敵が動きます。青い盾は現在のFW、HPバーの緑はウイルス・侵食で失う予定のHPです。敵の行動後にウイルスが発動し、次の自分のターンに帯域は全回復＆山札から${DRAW_PER_TURN}枚引きます！`,
    tip: '山札が0枚になると、捨て札が自動でシャッフルされて山札に戻ります。',
  };
}
