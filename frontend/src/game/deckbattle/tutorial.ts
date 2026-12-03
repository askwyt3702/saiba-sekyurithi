// 初回強制チュートリアルと戦闘中インタラクティブガイド・段階式ポップアップ解説の純粋ロジック。
// 画面(DeckBattle.tsx 等)から分離し、1ステップ1トピックの短文でテスト可能に保つ。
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
import type { BattleState, RunNodeKind } from './types';
import type { GameIconName } from './icons';

export const TUTORIAL_COMPLETED_KEY = 'cyber_mystery_deck_tutorial_completed_v1';

/** 同じセッション内で既に閉じた段階式ポップアップのキーを記憶し、演出中の再マウントで再表示されるのを防ぐ */
const seenTutorialSlides = new Set<string>();

export function hasSeenTutorialSlide(key: string): boolean {
  return seenTutorialSlides.has(key);
}

export function markTutorialSlideSeen(key: string): void {
  seenTutorialSlides.add(key);
}

export function clearSeenTutorialSlides(): void {
  seenTutorialSlides.clear();
}

/**
 * チュートリアル1戦目の固定シード。
 * 初期デッキ(10枚)から1ターン目に必ず
 * ポートスキャン / CPU熱暴走 / ファイアウォール / SQLインジェクション / SSH辞書攻撃 の5種すべてを引く。
 */
export const TUTORIAL_BATTLE_SEED = 3;

export type TutorialSpotlightArea =
  | 'energy'
  | 'relic'
  | 'playerFw'
  | 'tool'
  | 'intent'
  | 'weakness'
  | 'burn'
  | 'piles'
  | 'combo';

export interface TutorialCoach {
  /** guided: 周囲暗転＋指定ボタンのみ操作可 / free: 暗転なしの補助バナー */
  mode: 'guided' | 'free';
  /** next: 「次へ」を押して進む説明ステップ / action: カード・ツール・ターン終了の実行ステップ */
  actionType?: 'next' | 'card' | 'tool' | 'endTurn';
  /** warning: ボスPHASE 2形態変化など重要な状態変化の強調 */
  tone?: 'normal' | 'warning';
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

export interface TutorialSlide {
  title: string;
  body: string;
  highlight?: string;
}

export interface TutorialSlideDeck {
  badge: string;
  reopenLabel: string;
  ctaLabel: string;
  tone?: 'normal' | 'warning';
  slides: TutorialSlide[];
}

export type TutorialFacilityKey =
  | 'battle_free'
  | 'post_battle'
  | 'reward'
  | 'rest'
  | 'evolve'
  | 'cache'
  | 'shop'
  | 'event'
  | 'mystery'
  | 'boss_p1'
  | 'boss_p2';

export interface TutorialCoachOptions {
  isTutorialRun: boolean;
  isBoss: boolean;
  floor: number;
  touchMode?: boolean;
  /** 1T目ガイド内の「次へ」確認済み回数 (0: 帯域前, 1: 帯域済, 2: ウイルス済, 3: レリック済) */
  ackStep?: number;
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
    summary: `ターン終了後に敵が動く前へFW無視で直接HPダメージ（${BURN_TURNS}T持続・重ねがけで威力加算）。`,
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
    summary: '本番は分岐ルートを選択。休憩・キャッシュ・闇市・クイズで仕上げてボスへ挑む。',
  },
];

/** 各施設・節目で段階式ポップアップ（1枚1トピックの短文）として出す説明スライド */
export function getTutorialFacilitySlides(
  key: TutorialFacilityKey,
  options: { cacheOpened?: boolean; restHealPercent?: number; maxQuizStreak?: number; bossWeakness?: string } = {},
): TutorialSlideDeck {
  const healPct = options.restHealPercent ?? 35;
  const maxStreak = options.maxQuizStreak ?? 3;
  const bossWeak = options.bossWeakness ?? '貫通';

  switch (key) {
    case 'battle_free':
      return {
        badge: 'TUTORIAL // 自由バトル',
        reopenLabel: 'バトルのコツを見直す',
        ctaLabel: 'OK！戦う！',
        slides: [
          {
            title: 'ここからは自由操作！',
            body: '敵がFW（盾）を張ったら「FW貫通」や「ウイルス」で直接HPを削れます。',
            highlight: '補助→攻撃の「解析コンボ（帯域+1）」も毎ターン1回使えます',
          },
          {
            title: 'HPが減ったら「緊急パッチ」',
            body: 'キャラ下の常備ツール「緊急パッチ」は帯域0でHP+12回復できます。',
            highlight: '学んだ技を使って敵を倒してみよう！',
          },
        ],
      };

    case 'post_battle':
      return {
        badge: 'TUTORIAL // カード成長',
        reopenLabel: 'カード成長の説明を見直す',
        ctaLabel: '強化するカードを選ぶ',
        slides: [
          {
            title: '選んだカードに経験値が入る！',
            body: '戦闘に勝つと好きなカード1枚に経験値を渡せます。経験値がたまると Lv.2 へ自動強化！',
          },
          {
            title: 'Lv.3 で強力な「分岐進化」へ',
            body: 'さらに育てると Lv.3 で2〜3種の進化先を選べます。まずは好きな1枚を選んでみよう！',
          },
        ],
      };

    case 'reward':
      return {
        badge: 'TUTORIAL // 報酬ドラフト',
        reopenLabel: '報酬の説明を見直す',
        ctaLabel: '報酬を選ぶ',
        slides: [
          {
            title: '新しいカードを1枚追加！',
            body: '勝利報酬として、候補3枚から好きな1枚をデッキに加えられます。',
          },
          {
            title: '「削除して圧縮」も強い戦略',
            body: 'あえて不要カードを1枚消すと、主力カードを引きやすくなります（スキップも可能）。',
          },
        ],
      };

    case 'rest':
      return {
        badge: 'TUTORIAL // 休憩・保守',
        reopenLabel: '休憩マスの説明を見直す',
        ctaLabel: 'メンテナンスを選ぶ',
        slides: [
          {
            title: '休憩マス：3択から1つ整備！',
            body: `①HP${healPct}%回復 ②カードを即レベルアップ ③不要カード削除 から1つ選べます。`,
          },
          {
            title: 'ここで Lv.3 分岐進化を体験しよう！',
            body: 'さっき Lv.2 にしたカードを「即チューニング」で選ぶと、今すぐ Lv.3 に進化できます！',
            highlight: '本番でもボスの直前に必ず休憩マスがあります',
          },
        ],
      };

    case 'evolve':
      return {
        badge: 'TUTORIAL // Lv.3 分岐進化',
        reopenLabel: '分岐進化の説明を見直す',
        ctaLabel: '進化先を選ぶ',
        slides: [
          {
            title: 'Lv.3 分岐進化に到達！',
            body: '2〜3種類の進化先から好きなルートを1つ選べます。火力・防御・ウイルスなど方針に合わせよう！',
          },
          {
            title: '同じカードでも別性能にできる',
            body: '同名カードを2枚持っていても、1枚ずつ違う進化ルートに育てられます。',
          },
        ],
      };

    case 'cache':
      return options.cacheOpened
        ? {
            badge: 'TUTORIAL // 宝箱の追加要素',
            reopenLabel: '封印取引の説明を見直す',
            ctaLabel: 'OK！確認する',
            slides: [
              {
                title: 'レリックを回収しました！',
                body: '手に入れたレリックは画面上バーに並び、クリックでいつでも効果を見られます。',
              },
              {
                title: '「封印取引（呪い）」と「改造」',
                body: 'まれに「呪い＋解析コイン+3」の取引やカード改造が出ます。呪いは次の闇市で消せます。',
                highlight: '不要なら取引せず「マップへ戻る」でOK！',
              },
            ],
          }
        : {
            badge: 'TUTORIAL // データキャッシュ',
            reopenLabel: 'データキャッシュの説明を見直す',
            ctaLabel: '宝箱を開けてみる',
            slides: [
              {
                title: 'データキャッシュ（宝箱）に到着！',
                body: '「宝箱を開ける」を押すと、毎戦闘自動で発動する装備「レリック」が手に入ります！',
              },
              {
                title: 'まれに追加報酬もドロップ',
                body: '運が良いと解析コイン・常備ツール・レアカードも一緒に回収できます。開けてみよう！',
              },
            ],
          };

    case 'shop':
      return {
        badge: 'TUTORIAL // 闇市',
        reopenLabel: '闇市の説明を見直す',
        ctaLabel: '闇市を見てみる',
        slides: [
          {
            title: '解析コインで装備と回復を補給！',
            body: 'コインを使って「HP回復」「常備ツール」「レリック」「カード購入・変換」ができます。',
          },
          {
            title: '不要カード削除＆呪い浄化',
            body: 'コイン2枚で不要カードや呪いをデッキから消せます。',
            highlight: '次のクイズのヒント用にコインを1枚残すのもおすすめ！',
          },
        ],
      };

    case 'event':
      return {
        badge: 'TUTORIAL // セキュリティクイズ',
        reopenLabel: 'クイズの説明を見直す',
        ctaLabel: 'OK！クイズに挑戦する',
        slides: [
          {
            title: 'セキュリティ3択クイズに挑戦！',
            body: '実際のサイバーセキュリティ知識を問う3択クイズです。まずは問題とログを読んでみよう。',
          },
          {
            title: `連続正解で報酬が豪華に（最大${maxStreak}問）`,
            body: '1問目：カード経験値 → 2問目：回復/追加/削除 → 3問目：レリックorレアカード！',
          },
          {
            title: '迷ったら右上の「事前調査」',
            body: '解析コイン1枚で不正解を1つ消してヒントを表示できます！',
            highlight: '※この練習問題（パッチ適用）は間違えてもノーリスクです',
          },
        ],
      };

    case 'mystery':
      return {
        badge: 'TUTORIAL // ハプニング',
        reopenLabel: 'ハプニングの説明を見直す',
        ctaLabel: '選択肢を見る',
        slides: [
          {
            title: 'ハプニング発生！',
            body: 'ランダムなイベントが起きます。HPやコインを払って強い見返りを狙うか、安全策を選ぶか判断しよう！',
          },
          {
            title: '次はいよいよ最終ボス戦！',
            body: 'ハイリスクな選択肢ほど報酬も大きくなりますが、HP残量に注意して選ぼう。',
          },
        ],
      };

    case 'boss_p1':
      return {
        badge: 'TUTORIAL // ボス戦',
        reopenLabel: 'ボス戦の説明を見直す',
        ctaLabel: 'OK！ボス戦開始！',
        slides: [
          {
            title: '最終訓練：監視AI ARGUS',
            body: `弱点は「${bossWeak}」（SQLインジェクションで 1.5倍！）。敵がFWを張っても貫通とウイルスで削れます。`,
          },
          {
            title: 'HP半分以下で「状態変化」する！',
            body: 'ボスのHPを半分以下まで削ると本気モード（PHASE 2）へ変化します。まずは前半戦を削っていこう！',
            highlight: '休憩・キャッシュ・闇市で強化した力を総動員しよう！',
          },
        ],
      };

    case 'boss_p2':
      return {
        badge: 'PHASE CHANGE // ボス形態変化！',
        reopenLabel: 'PHASE 2 の説明を見直す',
        ctaLabel: 'OK！迎え撃つ！',
        tone: 'warning',
        slides: [
          {
            title: 'ボスの状態が変化（PHASE 2）！',
            body: 'HPが半分以下になり、ボスが本気モードへ移行！攻撃が「2連撃」や「高火力バースト」へ強化されます。',
          },
          {
            title: 'FW防御 ＆ ノイズに注意して撃破！',
            body: '大きい攻撃予告はFWでしっかり防御！混ぜられる「ノイズ」は使えませんが戦闘後に消えます。',
            highlight: `弱点の「${bossWeak} ×1.5」・ウイルス・常備ツールで押し切ろう！`,
          },
        ],
      };
  }
}

export function getTutorialMapSlides(nextNodeKind: RunNodeKind | undefined, totalMainFloors: number): TutorialSlideDeck {
  switch (nextNodeKind) {
    case 'rest':
      return {
        badge: 'TUTORIAL // マップ移動',
        reopenLabel: 'マップの説明を見直す',
        ctaLabel: 'OK！マップを見る',
        slides: [
          {
            title: 'マップで次のマスを選ぼう！',
            body: `本番は全${totalMainFloors}段の分岐マップを進み、HPやデッキ状況に合わせてルートを選びます。`,
          },
          {
            title: '次は「休憩」マスへ進もう！',
            body: '光っている「休憩」をクリックすると、回復やカードの即レベルアップ（Lv.3進化）を体験できます。',
          },
        ],
      };
    case 'cache':
      return {
        badge: 'TUTORIAL // 次のマス',
        reopenLabel: '次のマス案内を見る',
        ctaLabel: 'OK！進む',
        slides: [
          {
            title: '次は「データキャッシュ（宝箱）」！',
            body: '光っている宝箱マスをクリックして、自動発動する装備「レリック」を回収してみよう！',
          },
        ],
      };
    case 'shop':
      return {
        badge: 'TUTORIAL // 次のマス',
        reopenLabel: '次のマス案内を見る',
        ctaLabel: 'OK！進む',
        slides: [
          {
            title: '次は「闇市」マス！',
            body: '光っている闇市マスをクリック。解析コインを使って回復・ツール・カード削除を体験しよう！',
          },
        ],
      };
    case 'event':
      return {
        badge: 'TUTORIAL // 次のマス',
        reopenLabel: '次のマス案内を見る',
        ctaLabel: 'OK！進む',
        slides: [
          {
            title: '次は「セキュリティクイズ」マス！',
            body: '光っているクイズマスをクリック。連続正解で経験値やレア報酬を狙えます！',
          },
        ],
      };
    case 'mystery':
      return {
        badge: 'TUTORIAL // 次のマス',
        reopenLabel: '次のマス案内を見る',
        ctaLabel: 'OK！進む',
        slides: [
          {
            title: '次は「ハプニング」マス！',
            body: '光っているハプニングマスをクリック。リスク＆リターンの選択を体験しよう！',
          },
        ],
      };
    case 'boss':
      return {
        badge: 'TUTORIAL // 最終訓練',
        reopenLabel: 'ボス戦案内を見る',
        ctaLabel: 'OK！ボスへ挑む',
        slides: [
          {
            title: 'いよいよ最終訓練「ボス戦」！',
            body: '光っている「ボス（監視AI ARGUS 訓練機）」をクリック！勝てばチュートリアル完了です！',
          },
        ],
      };
    default:
      return {
        badge: 'TUTORIAL // マップ移動',
        reopenLabel: 'マップの説明を見直す',
        ctaLabel: 'OK！進む',
        slides: [
          {
            title: '光っている次のマスを選ぼう！',
            body: `本番は全${totalMainFloors}段の分岐マップを進みます。光っているマスをクリックして進もう！`,
          },
        ],
      };
  }
}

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
  { isTutorialRun, isBoss, floor, touchMode = false, ackStep = 0 }: TutorialCoachOptions,
): TutorialCoach | null {
  if (state.status !== 'playing') return null;

  // ボス戦・2ターン目以降は段階ポップアップ（TutorialStepperModal）＋コンパクトな1行ガイドで案内する
  if (isTutorialRun && isBoss) {
    const boss = livingEnemies(state)[0];
    const weaknessName = boss ? WEAKNESS_LABEL[boss.weakness] : '貫通';
    const hasNoiseInHand = state.hand.some((uid) => Boolean(getCardDefinition(state.cards[uid]?.defId ?? '').unplayable));

    if (boss && boss.phase >= 2) {
      return {
        mode: 'free',
        tone: 'warning',
        step: 2,
        totalSteps: 2,
        topic: 'PHASE 2 形態変化中',
        title: hasNoiseInHand
          ? '連撃・強攻撃に注意！ノイズは戦闘後に消えます'
          : `大ダメージはFW防御！弱点「${weaknessName} ×1.5」で押し切ろう`,
        detail: '敵の攻撃予告を見ながら、FW・貫通・ウイルス・常備ツールで撃破しよう！',
      };
    }

    return {
      mode: 'free',
      tone: 'normal',
      step: 1,
      totalSteps: 2,
      topic: 'ボス戦 // PHASE 1',
      title: hasNoiseInHand
        ? 'ノイズは使えないお邪魔カード（戦闘後に消滅）'
        : `弱点「${weaknessName} ×1.5」で削り、HP半分以下の形態変化に備えよう`,
      detail: '敵がFWを張ったら「FW貫通」や「ウイルス」が有効です！',
    };
  }

  if (isTutorialRun && !isBoss && state.turn >= 2) {
    return {
      mode: 'free',
      step: 1,
      totalSteps: 1,
      topic: '実践バトル // 自由操作',
      title: 'ここからは自由操作！学んだ技で敵を倒そう',
      detail: '敵のFWには「FW貫通」や「ウイルス」、HP減少時は0EN「緊急パッチ」が有効！',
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
  const enemyHasBurn = Boolean(target?.burn && target.burn.amount > 0);
  const enemyMove = target ? getEnemyIntent(target) : null;
  const enemyAttacking = enemyMove?.type === 'attack' || enemyMove?.type === 'blockAttack';
  const incoming =
    enemyMove && enemyAttacking
      ? enemyMove.type === 'attack' && enemyMove.hits && enemyMove.hits > 1
        ? `${enemyMove.amount}×${enemyMove.hits}`
        : `${enemyMove.amount}`
      : null;

  const totalSteps = isTutorialRun ? 9 : 3;
  const controlTip = touchMode
    ? 'スマホ操作：1回タップで確認、もう1回タップで発動'
    : 'PC操作：カーソルで詳細拡大、クリックで発動';

  // STEP 1 (チュートリアル専用・説明のみ): マナ（帯域 EN）
  if (isTutorialRun && playsThisTurn === 0 && ackStep < 1) {
    return {
      mode: 'guided',
      actionType: 'next',
      step: 1,
      totalSteps,
      topic: '帯域（マナ / EN）',
      spotlights: ['energy'],
      title: '左下の青い球が「帯域（マナ）」です',
      detail: `カードを使うエネルギー。毎ターン ${ENERGY_PER_TURN} まで全回復します（余りは次ターンに持ち越しません）。`,
    };
  }

  // STEP 2: 解析コンボ始動（ポートスキャン）
  if (playsThisTurn === 0) {
    if (anyUtility && state.modifiers.reconCombo === 'none' && anyAttack) {
      return {
        mode: 'guided',
        actionType: 'card',
        step: isTutorialRun ? 2 : 1,
        totalSteps,
        topic: '解析コンボ（始動）',
        highlightCardUid: anyUtility.uid,
        cardBadge: anyUtility.cost === 0 ? '0EN・コンボ始動' : 'コンボ始動',
        spotlights: ['energy'],
        title: `まずは「${anyUtility.stats.name}」を使ってみよう！`,
        detail: 'カード左上が消費マナ。補助カードの直後に攻撃すると「解析コンボ」が発動します！',
        tip: controlTip,
      };
    }
    const pick = weakAttack ?? anyAttack ?? affordable[0];
    if (pick) {
      return {
        mode: 'guided',
        actionType: 'card',
        step: isTutorialRun ? 2 : 1,
        totalSteps,
        topic: 'カードを使う',
        highlightCardUid: pick.uid,
        cardBadge: touchMode ? 'ここをタップ' : 'ここをクリック',
        spotlights: ['energy'],
        title: '光っているカードを使ってみよう！',
        detail: 'カード左上の数字ぶん帯域（マナ）を使って発動します。',
        tip: controlTip,
      };
    }
  }

  // STEP 3: 解析コンボ発動 ＋ 弱点×1.5
  if (state.modifiers.reconCombo === 'ready' && (burnWeakAttack ?? weakAttack ?? anyAttack)) {
    const pick = burnWeakAttack ?? weakAttack ?? anyAttack!;
    const hitsWeak = target ? doesCardHitWeakness(pick.stats, target) : false;
    return {
      mode: 'guided',
      actionType: 'card',
      step: isTutorialRun ? 3 : 2,
      totalSteps,
      topic: hitsWeak ? '解析コンボ ＆ 弱点×1.5' : '解析コンボ発動',
      highlightCardUid: pick.uid,
      cardBadge: hitsWeak ? 'コンボ＋弱点×1.5' : 'コンボ発動！EN+1',
      spotlights: hitsWeak ? ['combo', 'weakness'] : ['combo'],
      title: hitsWeak
        ? `「${pick.stats.name}」でコンボ＆弱点1.5倍！`
        : `「${pick.stats.name}」で解析コンボ発動！`,
      detail: hitsWeak
        ? '補助→攻撃で帯域が +1 回復！さらに敵の弱点「ウイルス」を突くのでダメージ 1.5倍 です。'
        : '補助→攻撃で「解析コンボ」発動！帯域（マナ）が +1 回復します（1ターン1回）。',
    };
  }

  // STEP 4 (チュートリアル専用・説明のみ): ウイルス（FW無視DoT）
  if (isTutorialRun && playsThisTurn >= 2 && enemyHasBurn && ackStep < 2) {
    return {
      mode: 'guided',
      actionType: 'next',
      step: 4,
      totalSteps,
      topic: 'ウイルス（継続ダメージ）',
      spotlights: ['burn'],
      title: '敵に「ウイルス」が付きました！',
      detail: `毎ターン敵の盾（FW）を無視してHPを削ります（${BURN_TURNS}T持続・重ねるほど威力UP＆延長）。`,
    };
  }

  // STEP 5 (チュートリアル専用): 常備ツール（0EN即時発動）
  if (isTutorialRun && playsThisTurn >= 2 && overclockIdx >= 0) {
    const tool = TOOL_DEFINITIONS.overclock;
    return {
      mode: 'guided',
      actionType: 'tool',
      step: 5,
      totalSteps,
      topic: '常備ツール（0EN）',
      highlightToolIndex: overclockIdx,
      toolBadge: '0ENで発動！',
      spotlights: ['tool', 'energy'],
      title: `キャラ下の「${tool.name}」をマナ0で使おう！`,
      detail: `常備ツールはマナ0でいつでも即発動（最大${MAX_TOOLS}個）。押して帯域 +2 を体験しよう！`,
      tip: '隣の「緊急パッチ（HP+12）」はHPが減った時用に温存してOK',
    };
  }

  // STEP 6 (チュートリアル専用・説明のみ): レリック（自動発動）
  if (isTutorialRun && playsThisTurn >= 2 && overclockIdx < 0 && !playedDefense && state.relics.length > 0 && ackStep < 3) {
    const starterRelic = RELIC_DEFINITIONS[state.relics[0]];
    return {
      mode: 'guided',
      actionType: 'next',
      step: 6,
      totalSteps,
      topic: 'レリック（常駐強化）',
      spotlights: ['relic', 'playerFw'],
      title: `画面上バーの「${starterRelic.name}」がレリック！`,
      detail: `持っているだけで毎戦闘ずっと自動発動！今は自動で FW+3 されています。`,
    };
  }

  // STEP 7: 敵の攻撃予告 ＆ FW（防御）
  if (target && enemyAttacking && !playedDefense && anyDefense) {
    return {
      mode: 'guided',
      actionType: 'card',
      step: isTutorialRun ? 7 : 2,
      totalSteps,
      topic: '敵の予告 ＆ FW（防御）',
      highlightCardUid: anyDefense.uid,
      cardBadge: 'FWで完全防御！',
      highlightIntentEnemyUid: target.uid,
      intentBadge: `次の敵の攻撃 (${incoming})`,
      spotlights: ['intent'],
      title: `敵の攻撃予告（${incoming}）をFW（盾）で防ごう！`,
      detail: `「${anyDefense.stats.name}」でFWを足せばHPダメージ 0 で完封！（FWは次ターン0に戻ります）`,
    };
  }

  // STEP 8 (チュートリアル専用): ダメージ ＆ FW貫通
  if (isTutorialRun && !playedPierce && pierceAttack && playsThisTurn < 4) {
    return {
      mode: 'guided',
      actionType: 'card',
      step: 8,
      totalSteps,
      topic: 'ダメージ ＆ FW貫通',
      highlightCardUid: pierceAttack.uid,
      cardBadge: 'FW貫通ダメージ！',
      spotlights: ['energy'],
      title: `「${pierceAttack.stats.name}」は敵の盾を無視！`,
      detail: '「FW貫通」は敵のFWを無視してHPに直接ダメージ！余った帯域で攻め切ろう。',
    };
  }

  // 非チュートリアル1T目の追加1枚
  if (!isTutorialRun && playsThisTurn < 2 && affordable.length > 0) {
    const nextPick = weakAttack ?? anyAttack ?? anyDefense ?? affordable[0];
    return {
      mode: 'guided',
      actionType: 'card',
      step: 2,
      totalSteps,
      topic: '帯域を使い切る',
      highlightCardUid: nextPick.uid,
      cardBadge: '続けて使う',
      spotlights: ['energy'],
      title: 'もう1枚カードを使ってみよう！',
      detail: '余った帯域（マナ）は次ターンに持ち越されないので使い切ろう！',
    };
  }

  // STEP 9 (最終ステップ): ターン終了 ＆ 山札・捨て札・ウイルス発動
  return {
    mode: 'guided',
    actionType: 'endTurn',
    step: totalSteps,
    totalSteps,
    topic: 'ターン終了 ＆ 山札',
    highlightEndTurn: true,
    spotlights: ['piles'],
    title: '「ターン終了」でウイルスと敵の行動を見よう！',
    detail: `残り手札は捨て札へ行き、敵が動く前にウイルス発動！次ターンは帯域全回復＆山札から${DRAW_PER_TURN}枚引きます。`,
  };
}
