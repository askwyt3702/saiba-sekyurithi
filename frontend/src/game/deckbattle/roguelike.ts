// ローグライク拡張データ: 初期ビルド(ロードアウト)・セキュリティレベル(高難度)・ハプニングイベント。
import type { GameIconName } from './icons';
import { PROTOCOL_ATTACK_BONUS, PROTOCOL_DEFENSE_FW } from './protocol';
import { THERMAL_CORE_BURN } from './relics';
import { HONEYPOT_KIT_DECOY_HP } from './decoy';
import { OUTBREAK_SPREAD_RATIO } from './infection';
import { PRIVILEGE_ATTACK_BONUS } from './privilege';
import type { Act, LoadoutId, MysteryEventId, RelicId, ToolId } from './types';
import { ZERO_EVENTS } from './zeroEvents';

export interface LoadoutDefinition {
  id: LoadoutId;
  name: string;
  tag: string;
  icon: GameIconName;
  description: string;
  maxHp: number;
  deckIds: string[];
  relics: RelicId[];
  tools: ToolId[];
}

/** 通常の戦闘に勝ったときの HP 回復(最大 HP に対する割合)。レッドチームだけの能力(HP を払うカードが多いため) */
export const BATTLE_WIN_HEAL_RATIO = 0.1;
/** 戦闘勝利時に HP が回復する初期ビルド。ほかのキャラは休憩・クイズ・緊急パッチなどで回復する */
export const BATTLE_WIN_HEAL_LOADOUTS: readonly LoadoutId[] = ['red_team'];
export function battleWinHealRatio(loadoutId: LoadoutId): number {
  return BATTLE_WIN_HEAL_LOADOUTS.includes(loadoutId) ? BATTLE_WIN_HEAL_RATIO : 0;
}

export const LOADOUT_DEFINITIONS: Record<LoadoutId, LoadoutDefinition> = {
  balanced: {
    id: 'balanced',
    name: '標準侵入者',
    tag: 'BALANCED',
    icon: 'balanced',
    description: `攻撃・防御・解析の3つのモードを切り替えて戦う構成。攻撃モードは攻撃カードのダメージ+${PROTOCOL_ATTACK_BONUS}、防御モードは防御カードでFW+${PROTOCOL_DEFENSE_FW}、解析モードは補助カードで1枚引く。モードはターンをまたいで残り、1ターン1回は帯域なしで切り替えられる。`,
    maxHp: 65,
    // 基本の攻撃・防御と、モードを切り替えながら効く切り替えカード3枚
    deckIds: [
      'ssh_brute', 'ssh_brute', 'ssh_brute', 'ssh_brute',
      'firewall', 'firewall', 'firewall', 'firewall',
      'strike_protocol', 'shield_protocol', 'scan_protocol',
    ],
    relics: ['tactical_processor'],
    tools: ['hotfix'],
  },
  red_team: {
    id: 'red_team',
    name: 'レッドチーム（速攻連撃）',
    tag: 'RED TEAM',
    icon: 'redTeam',
    description: `攻撃とHPを払うカードで侵入をため、user$ → admin# → root# と権限を上げて押し切る攻撃特化構成。root# で攻撃カードのダメージ+${PRIVILEGE_ATTACK_BONUS.root}。被弾すると権限が下がる。通常の戦闘に勝つとHPが最大HPの${Math.round(BATTLE_WIN_HEAL_RATIO * 100)}%回復する(レッドだけ)。`,
    maxHp: 60,
    // 攻撃を使うほど侵入がたまるので、攻撃を多めにする
    deckIds: [
      'ssh_brute', 'ssh_brute', 'ssh_brute', 'ssh_brute', 'ssh_brute',
      'firewall', 'firewall', 'firewall',
      'sudo', 'rapid_entry', 'log_wipe',
    ],
    relics: ['privilege_escalation'],
    tools: ['overclock'],
  },
  blue_team: {
    id: 'blue_team',
    name: 'ブルーチーム（おとり防衛）',
    tag: 'BLUE TEAM',
    icon: 'blueTeam',
    description: `おとりの盾「デコイシールド」に敵の攻撃を引きつけ、割れたら罠で返す防衛構成。戦闘開始時にデコイ(HP${HONEYPOT_KIT_DECOY_HP})を1枚出す。デコイはターンをまたいで残る。`,
    maxHp: 65,
    deckIds: [
      'ssh_brute', 'ssh_brute', 'ssh_brute',
      'firewall', 'firewall', 'firewall', 'firewall', 'firewall',
      'honeypot', 'mirror_wall', 'shield_slam',
    ],
    relics: ['honeypot_kit'],
    tools: ['hotfix'],
  },
  thermal_ops: {
    id: 'thermal_ops',
    name: 'ウイルス工作員（ウイルス＆妨害）',
    tag: 'VIRUS OPS',
    icon: 'thermalOps',
    description: `ウイルスをばらまいて起爆し、倒した敵のウイルスを残りの敵へ広げる技巧構成。毎ターン敵全体にウイルス+${THERMAL_CORE_BURN}。ウイルスを持った敵が倒れると、残りの敵全員にそのウイルスの${OUTBREAK_SPREAD_RATIO === 0.5 ? '半分' : `${OUTBREAK_SPREAD_RATIO * 100}%`}が移る。守りは妨害(ジャミング)で補う。`,
    maxHp: 58,
    deckIds: [
      'ssh_brute', 'ssh_brute', 'ssh_brute', 'ssh_brute',
      'firewall', 'firewall', 'firewall',
      'thermal_spike', 'packet_tamper', 'heat_sink',
    ],
    relics: ['outbreak_core'],
    tools: ['jammer_pulse'],
  },
};

export const ALL_LOADOUT_IDS: LoadoutId[] = ['balanced', 'red_team', 'blue_team', 'thermal_ops'];

export const MAX_SECURITY_LEVEL = 5;

export interface SecurityLevelInfo {
  level: number;
  label: string;
  summary: string;
}

/** 高難度の1レベルぶんの強さ。値はそのレベルまでの合計(前のレベルの効果も含む) */
export interface SecurityScale {
  /** 全敵の最大HPにかける倍率 */
  enemyHp: number;
  /** 全敵の攻撃の元の値にかける倍率 */
  enemyAttack: number;
  /** 全敵の1回の攻撃に足す攻撃力。連撃では1発あたりに分ける(切り上げ) */
  attackBonus: number;
  /** 自分の最大HPにかける倍率 */
  playerMaxHp: number;
  /** 戦闘開始時に捨て札へ混ぜるノイズの枚数 */
  noise: number;
  /** ボス(第2形態がある敵)の最大HPにさらにかける倍率 */
  bossHp: number;
  /** ボスの1回の攻撃にさらに足す攻撃力。連撃では1発あたりに分ける(切り上げ) */
  bossAttackBonus: number;
}

/** 高難度 Lv.0〜5 の強さ。上手いプレイ(先読みボット)で Lv.0 から順に下がり、Lv.5 で勝率10〜15%を目標にする */
export const SECURITY_SCALE: SecurityScale[] = [
  { enemyHp: 1, enemyAttack: 1, attackBonus: 0, playerMaxHp: 1, noise: 0, bossHp: 1, bossAttackBonus: 0 },
  { enemyHp: 1.15, enemyAttack: 1, attackBonus: 0, playerMaxHp: 1, noise: 0, bossHp: 1, bossAttackBonus: 0 },
  { enemyHp: 1.15, enemyAttack: 1.08, attackBonus: 0, playerMaxHp: 1, noise: 0, bossHp: 1, bossAttackBonus: 0 },
  { enemyHp: 1.15, enemyAttack: 1.1, attackBonus: 0, playerMaxHp: 0.95, noise: 0, bossHp: 1, bossAttackBonus: 0 },
  { enemyHp: 1.25, enemyAttack: 1.1, attackBonus: 0, playerMaxHp: 0.9, noise: 1, bossHp: 1, bossAttackBonus: 0 },
  { enemyHp: 1.25, enemyAttack: 1.15, attackBonus: 0, playerMaxHp: 0.9, noise: 1, bossHp: 1.15, bossAttackBonus: 0 },
];

/** 高難度レベルの強さ(範囲外のレベルは端に寄せる) */
export function getSecurityScale(level: number | undefined): SecurityScale {
  const lv = Math.max(0, Math.min(SECURITY_SCALE.length - 1, Math.floor(level ?? 0)));
  return SECURITY_SCALE[lv];
}

/**
 * ACTごとの敵の強さ。敵の定義の最大HPと攻撃の値にかける倍率。
 * ACT 1 は易しめにし、ACT 2・3 で強くする。ACT 1 で育てたカードが、ACT 2・3 を越える力になるようにするため
 */
export const ACT_ENEMY_SCALE: Record<Act, { hp: number; attack: number }> = {
  1: { hp: 0.7, attack: 0.8 },
  2: { hp: 0.95, attack: 1 },
  3: { hp: 1.05, attack: 1.1 },
  // ACT 4(禁忌領域)は BEAST との1戦だけ。BEAST の強さは forbiddenRoot.ts で決める
  4: { hp: 1, attack: 1 },
};

const percent = (ratio: number) => Math.round((ratio - 1) * 100);
const signed = (n: number) => (n >= 0 ? `+${n}` : `−${-n}`);

/** 前のレベルから増えた効果を、画面に出す文にする(数値は SECURITY_SCALE から作る) */
export function describeSecurityChanges(level: number): string[] {
  const now = getSecurityScale(level);
  const prev = getSecurityScale(level - 1);
  const lines: string[] = [];
  if (now.enemyHp !== prev.enemyHp) lines.push(`全敵の最大HP ${signed(percent(now.enemyHp))}%`);
  if (now.enemyAttack !== prev.enemyAttack) lines.push(`全敵の攻撃 ${signed(percent(now.enemyAttack))}%`);
  if (now.attackBonus !== prev.attackBonus) lines.push(`全敵の攻撃力 +${now.attackBonus}(連撃は1発あたりに分ける)`);
  if (now.playerMaxHp !== prev.playerMaxHp) lines.push(`開始時の最大HP ${signed(percent(now.playerMaxHp))}%`);
  if (now.noise !== prev.noise) lines.push(`戦闘開始時に「ノイズ」${now.noise}枚が捨て札に混入`);
  if (now.bossHp !== prev.bossHp) lines.push(`ボスの最大HPさらに ${signed(percent(now.bossHp))}%`);
  if (now.bossAttackBonus !== prev.bossAttackBonus) lines.push(`ボスの攻撃力さらに +${now.bossAttackBonus}`);
  return lines;
}

const SECURITY_LABELS = ['Lv.0 標準', 'Lv.1 警戒', 'Lv.2 厳戒', 'Lv.3 遮断', 'Lv.4 攪乱', 'Lv.5 極限'];

export const SECURITY_LEVELS: SecurityLevelInfo[] = SECURITY_LABELS.map((label, level) => ({
  level,
  label,
  summary: level === 0
    ? '通常の難易度。まずはここから。'
    : `${level >= 2 ? `Lv.${level - 1}に加え、` : ''}${describeSecurityChanges(level).join('、')}。`,
}));

export interface MysteryChoiceDef {
  id: string;
  label: string;
  riskTag: string;
  tone: 'risk' | 'safe' | 'neutral';
  description: string;
}

export interface MysteryEventDefinition {
  id: MysteryEventId;
  icon: GameIconName;
  title: string;
  lead: string;
  choices: MysteryChoiceDef[];
}

/** 終盤のハプニング3種(裏ルート中継機・隔離サンドボックス・緊急退避バンカー)の数値。説明文・処理(run.ts)・テストはここから読む */
export const LATE_MYSTERY = {
  relay: { hpCost: 6, coins: 2, heal: 10 },
  sandbox: { hpCost: 6, xp: 2, coins: 1 },
  bunker: { heal: 14, toolCoins: 1, overdriveHpCost: 8, overdriveXp: 2, overdriveCards: 2 },
  /** 対象のカードや空き枠が無かったときの代わりの解析コイン */
  fallbackCoins: 2,
} as const;
const { relay: RELAY, sandbox: SANDBOX, bunker: BUNKER } = LATE_MYSTERY;

export const MYSTERY_EVENTS: Record<MysteryEventId, MysteryEventDefinition> = {
  ...ZERO_EVENTS,
  injection_lab: {
    id: 'injection_lab', icon: 'forensics', title: '隔離コンパイラー',
    lead: '保守端末に未使用のプログラムが残っている。デッキのカード1枚に組み込める。',
    choices: [{ id: 'access', label: '端末を調べる', riskTag: '改造', tone: 'safe', description: '改造プログラムを確認する。' }],
  },
  echo_quarantine: { id: 'echo_quarantine', icon: 'shield', title: '隔離区画の分岐',
    lead: '隔離された保守区画に電力が残っている。回線を修復するか、区画を封鎖して報酬を得るか。',
    choices: [
      { id: 'repair', label: '保守端末を利用', riskTag: '回復', tone: 'safe', description: 'HPを最大12回復。' },
      { id: 'seal', label: '区画を封鎖', riskTag: '補給', tone: 'neutral', description: '解析コイン2枚。' },
    ] },
  echo_archive: { id: 'echo_archive', icon: 'cache', title: '残響アーカイブ',
    lead: '破損した保管庫には復元できそうなカードがある。復元には回線耐久を使う。',
    choices: [
      { id: 'restore', label: 'カードを復元', riskTag: '負荷', tone: 'risk', description: 'HPを最大8支払い、入手可能なカードを1枚獲得。' },
      { id: 'leave', label: '立ち去る', riskTag: '安全', tone: 'safe', description: '回線耐久を消費しない。' },
    ] },
  echo_exchange: { id: 'echo_exchange', icon: 'heal', title: '深層の修理交換所',
    lead: '旧式の設備が一度だけ回線を修復できる。決済には解析コインが必要だ。',
    choices: [
      { id: 'exchange', label: '回線を修復', riskTag: 'コイン1枚', tone: 'neutral', description: '解析コイン1枚でHPを最大18回復。' },
      { id: 'leave', label: '温存する', riskTag: '安全', tone: 'safe', description: '解析コインを消費しない。' },
    ] },
  dark_zero_day: {
    id: 'dark_zero_day',
    icon: 'zeroDay',
    title: '闇ブローカーのゼロデイ取引',
    lead: '地下ネットワークの仲介人から暗号化メッセージが届いた。「未公開のレア・エクスプロイトを譲ってやろう。ただし代償は回線耐久だ」',
    choices: [
      {
        id: 'buy_rare',
        label: 'HP −12 を払って取引する',
        riskTag: 'HIGH RISK',
        tone: 'risk',
        description: 'レアカード1枚をデッキに追加＋解析コイン +1（HPは最低1残る）。',
      },
      {
        id: 'skim_coin',
        label: '通信ログだけ抜き取って撤収する',
        riskTag: 'SAFE',
        tone: 'safe',
        description: 'ノーダメージで解析コイン +1 を獲得。',
      },
    ],
  },
  overclock_terminal: {
    id: 'overclock_terminal',
    icon: 'terminal',
    title: '違法オーバークロック端末',
    lead: '放置された監視サーバーの奥で、未知の常駐モジュールが稼働している。強制抽出すれば大きな力になるが、逆流ダメージは避けられない。',
    choices: [
      {
        id: 'extract_relic',
        label: 'HP −8 を覚悟で常駐装備を抽出する',
        riskTag: 'HIGH RISK',
        tone: 'risk',
        description: '未所持の常駐装備（レリック）をランダムで1つ獲得（全所持時は解析コイン+2）。',
      },
      {
        id: 'siphon_coolant',
        label: '冷却回路だけ流用して修復する',
        riskTag: 'SAFE',
        tone: 'safe',
        description: '安全に HP を +8 回復する。',
      },
    ],
  },
  corrupted_forge: {
    id: 'corrupted_forge',
    icon: 'forge',
    title: '暴走した自動最適化サーバー',
    lead: '学習用AIが制御を失い、接続したプログラムを強制的に最終形態へ書き換えている。うまく使えば主力カードが一気に進化するが…。',
    choices: [
      {
        id: 'force_evolve',
        label: 'HP −10 でカード1枚を強制 Lv.3 進化させる',
        riskTag: 'HIGH RISK',
        tone: 'risk',
        description: '未進化のカード1枚を一気に Lv.3 進化待ちにする（進化先をすぐ選べる）。',
      },
      {
        id: 'coin_tune',
        label: '解析コイン 1枚を使って安全にチューニング',
        riskTag: 'COST: 1 COIN',
        tone: 'neutral',
        description: 'ノーダメージで未最大カード1枚に EXP +3 を付与。',
      },
      {
        id: 'leave',
        label: '危険なので接続を切る',
        riskTag: 'SAFE',
        tone: 'safe',
        description: '何もせず次のマスへ進む。',
      },
    ],
  },
  abandoned_cache: {
    id: 'abandoned_cache',
    icon: 'package',
    title: '放棄された緊急キャッシュ',
    lead: '先代の侵入者が隠した隠しコンテナを発見した。物資を回収するか、残された学習データで手持ちのカードを強化するかを選べる。',
    choices: [
      {
        id: 'take_supplies',
        label: '緊急ツールと解析コインを回収する',
        riskTag: 'SUPPLIES',
        tone: 'safe',
        description: '緊急ツールが2個未満なら1個獲得＋解析コイン +1。',
      },
      {
        id: 'inject_xp',
        label: '学習データを主力カードへ注入する',
        riskTag: 'UPGRADE',
        tone: 'neutral',
        description: 'デッキ内のカード1枚に EXP +3 を付与する。',
      },
    ],
  },
  shadow_relay: {
    id: 'shadow_relay',
    icon: 'vpn',
    title: '裏ルートの暗号中継機',
    lead: 'ボス区画の直前に隠された非公式の中継ノードを発見した。強引に機密パケットを抜き取るか、回線を修復して進むか選べる。',
    choices: [
      {
        id: 'hijack_cache',
        label: `HP −${RELAY.hpCost} で高価値キャッシュを強制取得する`,
        riskTag: 'HIGH RISK',
        tone: 'risk',
        description: `レアカード1枚と解析コイン +${RELAY.coins} を獲得（HPは最低1残る）。`,
      },
      {
        id: 'patch_line',
        label: '中継回線だけ保守して回復する',
        riskTag: 'SAFE',
        tone: 'safe',
        description: `安全に HP を +${RELAY.heal} 回復する。`,
      },
    ],
  },
  purge_sandbox: {
    id: 'purge_sandbox',
    icon: 'purge',
    title: '隔離サンドボックス',
    lead: '廃棄された検疫装置がまだ稼働している。不要なコードをデッキから切り離して回転率を上げるか、残存ログを回収できる。',
    choices: [
      {
        id: 'purge_weak',
        label: `HP −${SANDBOX.hpCost} で不要なカード1枚を自動パージする`,
        riskTag: 'TRIM DECK',
        tone: 'risk',
        description: '呪いがあれば優先除去、なければ初期・コモンカード1枚をデッキから削除（HPは最低1残る）。',
      },
      {
        id: 'salvage_xp',
        label: '解析ログだけ安全に回収する',
        riskTag: 'SAFE',
        tone: 'safe',
        description: `育成可能なカード1枚に EXP +${SANDBOX.xp} と解析コイン +${SANDBOX.coins} を獲得。`,
      },
    ],
  },
  emergency_bunker: {
    id: 'emergency_bunker',
    icon: 'shield',
    title: '緊急退避バンカー',
    lead: '最終防衛線の裏に、先代オペレーターが残した整備用シェルターがあった。決戦前の最後の調整ができる。',
    choices: [
      {
        id: 'full_tune',
        label: '応急整備で回線耐久を回復する',
        riskTag: 'HEAL',
        tone: 'safe',
        description: `安全に HP を +${BUNKER.heal} 回復する。`,
      },
      {
        id: 'arm_tools',
        label: '緊急ツールと予備コインを補充する',
        riskTag: 'SUPPLIES',
        tone: 'neutral',
        description: `ツール枠に空きがあればランダムな緊急ツール1個＋解析コイン +${BUNKER.toolCoins}（満杯なら解析コイン +${LATE_MYSTERY.fallbackCoins}）。`,
      },
      {
        id: 'overdrive_train',
        label: `HP −${BUNKER.overdriveHpCost} で実戦負荷テストを実行する`,
        riskTag: 'HIGH RISK',
        tone: 'risk',
        description: `育成可能なカード最大${BUNKER.overdriveCards}枚に EXP +${BUNKER.overdriveXp} ずつ付与（HPは最低1残る）。`,
      },
    ],
  },
};

export const ALL_MYSTERY_EVENT_IDS: MysteryEventId[] = [
  'dark_zero_day',
  'overclock_terminal',
  'corrupted_forge',
  'abandoned_cache',
  'shadow_relay',
  'purge_sandbox',
  'emergency_bunker',
];
