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
import {
  PROTOCOL_ATTACK_BONUS,
  PROTOCOL_DEFENSE_FW,
  type ProtocolMode,
} from './protocol';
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
 * 1戦目は preserveDeckOrder により1〜3Tの教材カードを順番どおり引き、
 * 山札1周後のリシャッフルもこのシードで決定的に再現する。
 */
export const TUTORIAL_BATTLE_SEED = 3;

/** チュートリアル1戦目で段階ガイド（暗転スポットライト）を行うターン数 */
export const TUTORIAL_GUIDED_TURNS = 3;

export type TutorialSpotlightArea =
  | 'energy'
  | 'relic'
  | 'playerFw'
  | 'protocol'
  | 'tool'
  | 'intent'
  | 'weakness'
  | 'burn'
  | 'piles'
  | 'combo';

export interface TutorialCoach {
  /** guided: 周囲暗転＋指定ボタンのみ操作可 / free: 暗転なしの補助バナー */
  mode: 'guided' | 'free';
  /** next: 「次へ」を押して進む説明ステップ / card・tool・protocol・endTurn: 実行ステップ */
  actionType?: 'next' | 'card' | 'tool' | 'protocol' | 'endTurn';
  /** warning: ボスPHASE 2形態変化など重要な状態変化の強調 */
  tone?: 'normal' | 'warning';
  /** 段階ガイドのターン表示（例: TURN 1/3） */
  phaseLabel?: string;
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
  highlightProtocolMode?: ProtocolMode;
  protocolBadge?: string;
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
  /** ガイド内の「次へ」確認済み回数 (0: 帯域前, 1: 帯域済, 2: レリック済, 3: 固有能力済) */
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
    icon: 'balanced',
    title: '固有能力（プロトコル切替）',
    summary: `キャラごとの固有能力。標準侵入者は攻撃(+${PROTOCOL_ATTACK_BONUS})・防御(FW+${PROTOCOL_DEFENSE_FW})・解析(補助で+1枚)を切替！`,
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
    summary: `画面上部のバー(レリックの右)から帯域0で即発動できる緊急道具（最大${MAX_TOOLS}個）。闇市などで補充可能。`,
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
            body: '攻撃・防御・解析の3モード切替と、敵の盾を無視する「FW貫通」で一気に押し切ろう！',
            highlight: '補助→攻撃の「解析コンボ（帯域+1）」も毎ターン1回使えます',
          },
          {
            title: 'HPが減ったら「緊急パッチ」',
            body: '画面上部のバー(レリックの右)の常備ツール「緊急パッチ」は帯域0でHP+12回復できます。',
            highlight: '学んだ技を使って訓練機を倒してみよう！',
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
            highlight: '※この練習問題は間違えてもノーリスクです（ログや説明を読んで選んでみよう）',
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
            body: `弱点は「${bossWeak}」（SQLインジェクションで 1.5倍！）。モード切替とFW貫通で削り切ろう。`,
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
            body: '大きい攻撃予告は防御モード＋FWで防御！混ぜられる「ノイズ」は使えませんが戦闘後に消えます。',
            highlight: `弱点の「${bossWeak} ×1.5」・モード切替・常備ツールで押し切ろう！`,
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

function cardHasPierce(state: BattleState, uid: string): boolean {
  const card = state.cards[uid];
  if (!card) return false;
  return getCardStats(card).effects.some((e) => e.type === 'damage' && Boolean(e.pierce));
}

export function computeTutorialCoach(
  state: BattleState,
  { isTutorialRun, isBoss, floor, touchMode = false, ackStep = 0 }: TutorialCoachOptions,
): TutorialCoach | null {
  if (!isTutorialRun || state.status !== 'playing') return null;

  // ボス戦・自由バトル（4ターン目以降）は段階ポップアップ（TutorialStepperModal）＋コンパクトな1行ガイドで案内する
  if (isBoss) {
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
          : `大ダメージは防御モード＋FW！弱点「${weaknessName} ×1.5」で押し切ろう`,
        detail: '敵の攻撃予告を見ながら、プロトコル切替・FW貫通・常備ツールで撃破しよう！',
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
      detail: '敵がFWを張ったら「FW貫通」が有効！攻撃・防御・解析モードも活用しよう。',
    };
  }

  if (state.turn > TUTORIAL_GUIDED_TURNS) {
    return {
      mode: 'free',
      step: 1,
      totalSteps: 1,
      topic: '実践バトル // 自由操作',
      title: 'ここからは自由操作！学んだ技で敵を倒そう',
      detail: 'プロトコル切替・解析コンボ・FW貫通、HP減少時は0EN「緊急パッチ」が有効！',
    };
  }

  // ガイド付きステップは1戦目の1〜3ターン目
  if (floor > 2 || state.turn < 1 || state.turn > TUTORIAL_GUIDED_TURNS) return null;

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

  const basicAttack = affordable.find((c) => c.def.id === 'ssh_brute') ?? affordable.find((c) => c.def.kind === 'attack');
  const scanProtocolCard =
    affordable.find((c) => c.def.id === 'scan_protocol') ??
    affordable.find((c) => c.def.id === 'port_scan') ??
    affordable.find((c) => c.def.kind === 'utility');
  const strikeProtocolCard =
    affordable.find((c) => c.def.id === 'strike_protocol') ??
    affordable.find((c) => c.def.kind === 'attack');
  const anyDefense = affordable.find((c) => c.def.id === 'firewall') ?? affordable.find((c) => c.def.kind === 'defense');
  const pierceAttack =
    (target
      ? affordable.find((c) => c.def.kind === 'attack' && cardHasPierce(state, c.uid) && doesCardHitWeakness(c.stats, target))
      : undefined) ?? affordable.find((c) => c.def.kind === 'attack' && cardHasPierce(state, c.uid));

  const playedDefense = playedIds.some((uid) => {
    const c = state.cards[uid];
    return c && getCardDefinition(c.defId).kind === 'defense';
  });
  const playedPierceCount = playedIds.filter((uid) => cardHasPierce(state, uid)).length;
  const overclockIdx = state.tools.indexOf('overclock');
  const enemyMove = target ? getEnemyIntent(target) : null;
  const enemyAttacking = enemyMove?.type === 'attack' || enemyMove?.type === 'blockAttack';
  const incoming =
    enemyMove && enemyAttacking
      ? enemyMove.type === 'attack' && enemyMove.hits && enemyMove.hits > 1
        ? `${enemyMove.amount}×${enemyMove.hits}`
        : `${enemyMove.amount}`
      : null;

  const controlTip = touchMode
    ? 'スマホ操作：1回タップで確認、もう1回タップで発動'
    : 'PC操作：カーソルで詳細拡大、クリックで発動';

  // ==================== TURN 1: 帯域・基本攻撃・レリック・敵予告＆FW防御・ターン終了 ====================
  if (state.turn === 1) {
    const totalSteps = 5;
    const phaseLabel = 'TURN 1/3';

    // T1 STEP 1 (説明): マナ（帯域 EN）
    if (playsThisTurn === 0 && ackStep < 1) {
      return {
        mode: 'guided',
        actionType: 'next',
        phaseLabel,
        step: 1,
        totalSteps,
        topic: '帯域（マナ / EN）',
        spotlights: ['energy'],
        title: '左下の青いコア（EN）が「帯域（マナ）」です',
        detail: `カードを使うエネルギー。毎ターン ${ENERGY_PER_TURN} まで全回復します（余りは持ち越しません）。`,
      };
    }

    // T1 STEP 2: 基本攻撃カード（SSH辞書攻撃）
    if (playsThisTurn === 0 && basicAttack) {
      return {
        mode: 'guided',
        actionType: 'card',
        phaseLabel,
        step: 2,
        totalSteps,
        topic: 'カードで攻撃する',
        highlightCardUid: basicAttack.uid,
        cardBadge: `攻撃モード +${PROTOCOL_ATTACK_BONUS}`,
        spotlights: ['energy'],
        title: `まずは「${basicAttack.stats.name}」で攻撃してみよう！`,
        detail: `左上が消費帯域。今は攻撃モード中なのでダメージ+${PROTOCOL_ATTACK_BONUS}（計9ダメージ）で削れます！`,
        tip: controlTip,
      };
    }

    // T1 STEP 3 (説明): レリック（自動発動）
    if (playsThisTurn >= 1 && !playedDefense && state.relics.length > 0 && ackStep < 2) {
      const vpnId = state.relics.includes('encrypted_vpn') ? 'encrypted_vpn' : state.relics[0];
      const vpnRelic = RELIC_DEFINITIONS[vpnId];
      return {
        mode: 'guided',
        actionType: 'next',
        phaseLabel,
        step: 3,
        totalSteps,
        topic: 'レリック（常駐強化）',
        spotlights: ['relic', 'playerFw'],
        title: `画面上バーの「${vpnRelic.name}」がレリック！`,
        detail: '持っているだけで毎戦闘ずっと自動発動！今は自動で毎ターン FW+3 されています。',
      };
    }

    // T1 STEP 4: 敵の攻撃予告 ＆ FW（防御）
    if (target && enemyAttacking && !playedDefense && anyDefense) {
      return {
        mode: 'guided',
        actionType: 'card',
        phaseLabel,
        step: 4,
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

    // T1 STEP 5: ターン終了 ＆ 山札・捨て札
    return {
      mode: 'guided',
      actionType: 'endTurn',
      phaseLabel,
      step: totalSteps,
      totalSteps,
      topic: 'ターン終了 ＆ 山札',
      highlightEndTurn: true,
      spotlights: ['piles'],
      title: '「ターン終了」で敵の行動と次の手札を見よう！',
      detail: `残り手札は捨て札へ行き、次は山札から${DRAW_PER_TURN}枚引きます。2ターン目は固有能力を学ぼう！`,
    };
  }

  // ==================== TURN 2: 標準侵入者の固有能力「プロトコル切替」＆ 解析コンボ ====================
  if (state.turn === 2) {
    const totalSteps = 4;
    const phaseLabel = 'TURN 2/3';

    // T2 STEP 1 (説明): 固有能力「プロトコル切替」
    if (playsThisTurn === 0 && ackStep < 3) {
      return {
        mode: 'guided',
        actionType: 'next',
        phaseLabel,
        step: 1,
        totalSteps,
        topic: '固有能力：プロトコル切替',
        spotlights: ['protocol'],
        title: '標準侵入者の固有能力「プロトコル切替」！',
        detail: `攻撃(+${PROTOCOL_ATTACK_BONUS})・防御(FW+${PROTOCOL_DEFENSE_FW})・解析(補助で1枚引く)の3モードを切替えて戦います。`,
        tip: 'モードはターンをまたいで残ります。まずは切替カードで試してみよう！',
      };
    }

    // T2 STEP 2: 解析プロトコルで「解析モード」へ切替＋追加ドロー＋コンボ始動
    if (playsThisTurn === 0 && scanProtocolCard) {
      return {
        mode: 'guided',
        actionType: 'card',
        phaseLabel,
        step: 2,
        totalSteps,
        topic: '解析モード ＆ コンボ始動',
        highlightCardUid: scanProtocolCard.uid,
        cardBadge: scanProtocolCard.cost === 0 ? '0EN・解析モードへ' : '解析モードへ',
        spotlights: ['protocol'],
        title: `「${scanProtocolCard.stats.name}」で解析モードへ切り替えよう！`,
        detail: '解析モード中は補助カードで山札から1枚追加ドロー！同時に「解析コンボ」も準備完了。',
      };
    }

    // T2 STEP 3: 強襲プロトコルで「攻撃モード」へ戻しつつ解析コンボ発動
    if (state.modifiers.reconCombo === 'ready' && strikeProtocolCard) {
      return {
        mode: 'guided',
        actionType: 'card',
        phaseLabel,
        step: 3,
        totalSteps,
        topic: '攻撃モード切替 ＆ コンボ',
        highlightCardUid: strikeProtocolCard.uid,
        cardBadge: '攻撃モード＋EN+1',
        spotlights: ['combo', 'protocol'],
        title: `「${strikeProtocolCard.stats.name}」で攻撃モード＆コンボ発動！`,
        detail: `補助→攻撃の「解析コンボ」で帯域+1回復！同時に攻撃モードへ戻し威力+${PROTOCOL_ATTACK_BONUS}で追撃！`,
      };
    }

    // T2 STEP 4: ターン終了（敵がFWを張る）
    return {
      mode: 'guided',
      actionType: 'endTurn',
      phaseLabel,
      step: totalSteps,
      totalSteps,
      topic: '敵のFW予告 ＆ ターン終了',
      highlightEndTurn: true,
      highlightIntentEnemyUid: target?.uid,
      intentBadge: '敵がFWを張る番',
      spotlights: ['intent', 'piles'],
      title: '敵がFWを張る番！「ターン終了」で3ターン目へ',
      detail: '敵が硬い盾（FW）を張ってきます。次の3ターン目で「貫通・弱点・手動切替」を体験しよう！',
    };
  }

  // ==================== TURN 3: FW貫通＆弱点×1.5・手動防御モード切替・常備ツール ====================
  const totalSteps = 6;
  const phaseLabel = 'TURN 3/3';

  // T3 STEP 1: FW貫通 ＆ 弱点×1.5（攻撃モード中）
  if (playedPierceCount === 0 && pierceAttack) {
    const hitsWeak = target ? doesCardHitWeakness(pierceAttack.stats, target) : false;
    return {
      mode: 'guided',
      actionType: 'card',
      phaseLabel,
      step: 1,
      totalSteps,
      topic: hitsWeak ? 'FW貫通 ＆ 弱点×1.5' : 'ダメージ ＆ FW貫通',
      highlightCardUid: pierceAttack.uid,
      cardBadge: hitsWeak ? '貫通＋弱点×1.5' : 'FW貫通ダメージ！',
      spotlights: hitsWeak ? ['weakness'] : ['energy'],
      title: `「${pierceAttack.stats.name}」でFW貫通＆弱点1.5倍！`,
      detail: '敵の盾（FW）を無視してHPに直接ダメージ！さらに弱点「貫通」で1.5倍＋攻撃モード加算！',
    };
  }

  // T3 STEP 2: 固有能力（ボタンで手動「防御モード」切替）
  if (
    state.player.protocol &&
    state.player.protocol !== 'defense' &&
    (state.player.protocolSwitches ?? 0) > 0 &&
    !playedDefense
  ) {
    return {
      mode: 'guided',
      actionType: 'protocol',
      phaseLabel,
      step: 2,
      totalSteps,
      topic: '固有能力：手動モード切替',
      highlightProtocolMode: 'defense',
      protocolBadge: '0ENで防御モードへ！',
      highlightIntentEnemyUid: target?.uid,
      intentBadge: incoming ? `強攻撃 (${incoming}) に備える` : '攻撃に備える',
      spotlights: ['protocol', 'intent'],
      title: 'HPバー下のボタンで「防御モード」に切り替えよう！',
      detail: `1ターン1回、帯域0で自由に切替OK！防御モードにすると防御カードのFWが+${PROTOCOL_DEFENSE_FW}されます。`,
    };
  }

  // T3 STEP 3: 防御モード強化FWで敵の強攻撃を完全防御
  if (target && enemyAttacking && !playedDefense && anyDefense) {
    return {
      mode: 'guided',
      actionType: 'card',
      phaseLabel,
      step: 3,
      totalSteps,
      topic: '防御モードで完全防御',
      highlightCardUid: anyDefense.uid,
      cardBadge: `防御モード FW+${PROTOCOL_DEFENSE_FW}！`,
      highlightIntentEnemyUid: target.uid,
      intentBadge: `攻撃 (${incoming}) を完封`,
      spotlights: ['intent', 'playerFw'],
      title: `防御モード中に「${anyDefense.stats.name}」で完全防御！`,
      detail: `防御モードでFW5+${PROTOCOL_DEFENSE_FW}＝FW8！レリック分と合わせ攻撃${incoming}をダメージ0で完封！`,
    };
  }

  // T3 STEP 4: 常備ツール（0EN即時発動）
  if (overclockIdx >= 0) {
    const tool = TOOL_DEFINITIONS.overclock;
    return {
      mode: 'guided',
      actionType: 'tool',
      phaseLabel,
      step: 4,
      totalSteps,
      topic: '常備ツール（0EN）',
      highlightToolIndex: overclockIdx,
      toolBadge: '0ENで発動！',
      spotlights: ['tool', 'energy'],
      title: `画面上部の「${tool.name}」を帯域0で使おう！`,
      detail: `常備ツールは帯域0でいつでも即発動（最大${MAX_TOOLS}個）。押して帯域 +2 を体験しよう！`,
      tip: '隣の「緊急パッチ（HP+12）」はHPが減った時用に温存してOK',
    };
  }

  // T3 STEP 5: 増えた帯域で2発目のFW貫通追撃
  if (playedPierceCount < 2 && pierceAttack) {
    return {
      mode: 'guided',
      actionType: 'card',
      phaseLabel,
      step: 5,
      totalSteps,
      topic: '増えた帯域で追撃',
      highlightCardUid: pierceAttack.uid,
      cardBadge: '貫通追撃！',
      spotlights: ['energy', 'weakness'],
      title: `増えた帯域で「${pierceAttack.stats.name}」をもう1発！`,
      detail: '防御モード中でも貫通＋弱点1.5倍でしっかり削れます！次ターンから自由バトルです。',
    };
  }

  // T3 STEP 6: ターン終了 → 4ターン目から自由操作
  return {
    mode: 'guided',
    actionType: 'endTurn',
    phaseLabel,
    step: totalSteps,
    totalSteps,
    topic: '基本訓練クリア！',
    highlightEndTurn: true,
    spotlights: ['piles'],
    title: '「ターン終了」で完全防御＆自由バトルへ！',
    detail: '防御モードのFWで敵の攻撃を完封！次の4ターン目からは自由操作でトドメを刺そう！',
  };
}
