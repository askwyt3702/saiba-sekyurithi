// 全カードの一覧(CARD_DEFINITIONS)。共通カードは commonCards.ts、オペレーター専用カードはこのファイルと
// operatorCards.ts・archetypeCards.ts・expansionCards.ts、呪いは curses.ts にある。数値の考え方は docs/deckbattle-plan-v0.3.md の6章。
import { applyPhase2CardBalance } from './phase2Cards';
import { applyProtocolLinks } from './protocolLinks';
import { applyCardKeywords } from './cardKeywords';
import { ARCHETYPE_CARDS } from './archetypeCards';
import { OPERATOR_CARDS } from './operatorCards';
import { CURSE_DEFINITIONS } from './curses';
import { COMMON_CARDS } from './commonCards';
import { EXPANSION_CARDS } from './expansionCards';
import { STRATEGY_CARDS } from './strategyCards';
import { STANDARD_EXPANSION_CARDS } from './standardExpansion';
import { RED_EXPANSION_CARDS } from './redExpansion';
import { BLUE_EXPANSION_CARDS } from './blueExpansion';
import type { CardAffiliation, CardDefinition, CardInstance, CardKind, LoadoutId } from './types';

export const CARD_DEFINITIONS: Record<string, CardDefinition> = {
  ...CURSE_DEFINITIONS,
  ...COMMON_CARDS,
  script_auto: {
    id: 'script_auto',
    affiliation: 'balanced',
    name: 'スクリプト自動化',
    kind: 'utility',
    rarity: 'uncommon',
    lore: '攻撃の手順をスクリプトにして、速く正確にくり返す。',
    levels: {
      // カード調整 Phase 2(2026-12-10、docs/deckbattle-standard-adjustment-log.md):次の攻撃 +3→+6、+5→+9
      1: { cost: 1, effects: [{ type: 'nextAttackBonus', amount: 6 }], text: '次の攻撃＋6。' },
      2: { cost: 1, effects: [{ type: 'nextAttackBonus', amount: 9 }], text: '次の攻撃＋9。' },
    },
    branches: [
      { id: 'auto_parallel', name: '並列実行', cost: 1, effects: [{ type: 'repeatNextAttack' }], text: '次の攻撃カードを2回発動。' },
      { id: 'auto_macro', name: 'マクロ化', cost: 0, effects: [{ type: 'draw', amount: 1 }, { type: 'nextCardDiscount', amount: 1 }], text: '1枚引く＋次のカード−1EN。' },
    ],
  },
  honeypot: {
    id: 'honeypot',
    affiliation: 'blue',
    name: 'ハニーポット展開',
    kind: 'defense',
    rarity: 'uncommon',
    lore: 'おとりのサーバーを盾として前に出し、敵の攻撃を引きつける。割れたら罠が起動する。',
    levels: {
      1: { cost: 1, effects: [{ type: 'block', amount: 2 }, { type: 'deployDecoy', hp: 7 }], text: 'FW2＋デコイ(HP7)を出す。' },
      2: { cost: 1, effects: [{ type: 'block', amount: 3 }, { type: 'deployDecoy', hp: 9 }], text: 'FW3＋デコイ(HP9)を出す。' },
    },
    branches: [
      { id: 'honey_mirror', name: 'ミラー罠', cost: 1, effects: [{ type: 'deployDecoy', hp: 14 }], text: 'デコイ(HP14)を出す。' },
      { id: 'honey_tar', name: 'タールピット', cost: 1, effects: [{ type: 'block', amount: 3 }, { type: 'deployDecoy', hp: 8 }, { type: 'targetJam', amount: 1 }], text: 'FW3＋デコイ(HP8)を出す＋敵1体にジャミング1T。' },
    ],
  },
  zero_day: {
    id: 'zero_day',
    affiliation: 'red',
    name: 'ゼロデイ攻撃',
    kind: 'attack',
    rarity: 'rare',
    lore: '修正パッチが存在しない未知の脆弱性を突き、防御を根底から突破する。',
    levels: {
      // 消去(cardKeywords.ts)を付けたぶん、1回の威力を上げた(2026-12-09。前は 14 / 20 / 28 / 全体18 / 0EN14)
      1: { cost: 2, effects: [{ type: 'damage', amount: 22, target: 'single', pierce: true }], text: 'FW貫通22ダメージ。' },
      2: { cost: 2, effects: [{ type: 'damage', amount: 28, target: 'single', pierce: true }], text: 'FW貫通28ダメージ。' },
    },
    branches: [
      { id: 'zd_rce', name: 'RCE特化型', cost: 2, effects: [{ type: 'damage', amount: 36, target: 'single', pierce: true }], text: 'FW貫通36ダメージ。' },
      { id: 'zd_worm', name: 'ワーム拡散', cost: 2, effects: [{ type: 'damage', amount: 24, target: 'all', pierce: true }], text: '敵全体にFW貫通24ダメージ。' },
      { id: 'zd_chain', name: 'エクスプロイト連鎖', cost: 0, effects: [{ type: 'damage', amount: 20, target: 'single', pierce: true }, { type: 'draw', amount: 2 }], text: '0EN・FW貫通20＋2枚引く。' },
    ],
  },
  backdoor: {
    id: 'backdoor',
    affiliation: 'balanced',
    name: 'バックドア常駐',
    kind: 'utility',
    rarity: 'rare',
    lore: 'システム内部に秘密の裏口を仕掛け、戦闘中ずっと有利な効果を受け続ける。',
    levels: {
      1: { cost: 2, exhaust: true, effects: [{ type: 'persistent', stat: 'turnBlock', amount: 3 }], text: '戦闘中、毎ターンFW+3。戦闘中1回。' },
      2: { cost: 1, exhaust: true, effects: [{ type: 'persistent', stat: 'turnBlock', amount: 4 }], text: '戦闘中、毎ターンFW+4。戦闘中1回。' },
    },
    branches: [
      { id: 'bd_root', name: 'Root権限常駐', cost: 1, exhaust: true, effects: [{ type: 'persistent', stat: 'turnEnergy', amount: 1 }, { type: 'draw', amount: 1 }], text: '毎ターン帯域+1＋1枚引く。戦闘中1回。' },
      { id: 'bd_beacon', name: 'C2ビーコン', cost: 1, exhaust: true, effects: [{ type: 'persistent', stat: 'turnAttackBonus', amount: 4 }, { type: 'persistent', stat: 'turnDraw', amount: 1 }], text: '毎ターン「次の攻撃+4」＆ドロー+1。戦闘中1回。' },
      { id: 'bd_cloak', name: 'ステルス防壁', cost: 1, exhaust: true, effects: [{ type: 'persistent', stat: 'turnBlock', amount: 6 }], text: '戦闘中、毎ターンFW+6。戦闘中1回。' },
    ],
  },

  // ---------- 追加コモン 14種(計20種) ----------
  syn_ack_shield: {
    id: 'syn_ack_shield',
    affiliation: 'blue',
    name: 'SYNクッキー防御',
    kind: 'defense',
    rarity: 'common',
    lore: '接続要求の状態を保持せずに検証し、リソース枯渇を防ぎつつ反撃態勢を整える。',
    levels: {
      1: { cost: 1, effects: [{ type: 'block', amount: 6 }, { type: 'nextAttackBonus', amount: 2 }], text: 'FW6＋次の攻撃+2。' },
      2: { cost: 1, effects: [{ type: 'block', amount: 9 }, { type: 'nextAttackBonus', amount: 3 }], text: 'FW9＋次の攻撃+3。' },
    },
    branches: [
      { id: 'syn_guard', name: 'コネクション防壁', cost: 1, effects: [{ type: 'block', amount: 11 }, { type: 'nextAttackBonus', amount: 4 }], text: 'FW11＋次の攻撃+4。' },
      { id: 'syn_counter', name: 'ACKリフレクト', cost: 1, effects: [{ type: 'block', amount: 7 }, { type: 'nextAttackBonus', amount: 6 }, { type: 'retaliate', amount: 4 }], text: 'FW7＋次攻撃+6＋反撃4。' },
    ],
  },
  xss_reflect: {
    id: 'xss_reflect',
    affiliation: 'blue',
    name: '反射型XSS',
    kind: 'attack',
    rarity: 'common',
    lore: '悪意あるスクリプトをレスポンスに反射させ、攻撃の跳ね返しを仕掛ける。',
    levels: {
      1: { cost: 1, effects: [{ type: 'damage', amount: 5, target: 'single' }, { type: 'retaliate', amount: 4 }], text: '5ダメージ＋反撃4。' },
      2: { cost: 1, effects: [{ type: 'damage', amount: 8, target: 'single' }, { type: 'retaliate', amount: 6 }], text: '8ダメージ＋反撃6。' },
    },
    branches: [
      { id: 'xss_stored', name: '格納型XSS罠', cost: 1, effects: [{ type: 'damage', amount: 10, target: 'single' }, { type: 'retaliate', amount: 9 }], text: '10ダメージ＋反撃9。' },
      { id: 'xss_dom', name: 'DOM汚染連鎖', cost: 1, effects: [{ type: 'damage', amount: 8, target: 'all' }, { type: 'retaliate', amount: 6 }, { type: 'jam', amount: 1 }], text: '敵全体8＋反撃6＋ジャミング1T。' },
    ],
  },
  log_tamper: {
    id: 'log_tamper',
    affiliation: 'balanced',
    name: 'ログ改ざん消去',
    kind: 'defense',
    rarity: 'common',
    lore: '侵入の痕跡をログから抹消し、コストを使わずに緊急回避を行う。',
    levels: {
      1: { cost: 0, effects: [{ type: 'block', amount: 4 }], text: '0EN・FW4。' },
      2: { cost: 0, effects: [{ type: 'block', amount: 7 }], text: '0EN・FW7。' },
    },
    branches: [
      { id: 'log_ghost', name: '完全ステルス化', cost: 0, effects: [{ type: 'block', amount: 10 }, { type: 'draw', amount: 1 }], text: '0EN・FW10＋1枚引く。' },
      { id: 'log_purge', name: 'ノイズ洗浄防壁', cost: 0, effects: [{ type: 'block', amount: 6 }, { type: 'purgeNoise', blockPerNoise: 5, drawPerNoise: 1 }], text: '0EN・FW6＋全ノイズ消去(1枚ごとFW+5・1ドロー)。' },
    ],
  },
  csrf_forge: {
    id: 'csrf_forge',
    affiliation: 'blue',
    name: 'CSRF偽装要求',
    kind: 'attack',
    rarity: 'common',
    lore: '敵自身の権限で不正リクエストを送らせ、敵のファイアウォールをそのまま奪い取る。',
    levels: {
      1: { cost: 1, effects: [{ type: 'stripBlock', steal: true, target: 'single' }, { type: 'damage', amount: 6, target: 'single' }], text: '敵のFWを奪い取る＋6ダメージ。' },
      2: { cost: 1, effects: [{ type: 'stripBlock', steal: true, target: 'single' }, { type: 'damage', amount: 8, target: 'single' }], text: '敵のFWを奪い取る＋8ダメージ。' },
    },
    branches: [
      { id: 'csrf_admin', name: '管理者権限乗っ取り', cost: 1, effects: [{ type: 'stripBlock', steal: true, target: 'single' }, { type: 'damage', amount: 10, target: 'single' }], text: '敵FWを奪い取る＋10ダメージ。' },
      { id: 'csrf_mass', name: '一斉リクエスト偽造', cost: 1, effects: [{ type: 'stripBlock', steal: true, target: 'all' }, { type: 'damage', amount: 6, target: 'all' }], text: '敵全体のFWを奪い取る＋全体6。' },
    ],
  },
  thermal_spike: {
    id: 'thermal_spike',
    affiliation: 'thermal',
    name: 'CPU熱暴走',
    kind: 'attack',
    rarity: 'common',
    lore: '無限ループ処理を送り込んでCPU温度を急上昇させ、ウイルスダメージを蓄積させる。',
    levels: {
      1: { cost: 1, effects: [{ type: 'damage', amount: 3, target: 'single' }, { type: 'burn', amount: 3 }], text: '3ダメージ＋ウイルス3。' },
      2: { cost: 1, effects: [{ type: 'damage', amount: 5, target: 'single' }, { type: 'burn', amount: 5 }], text: '5ダメージ＋ウイルス5。' },
    },
    branches: [
      { id: 'thermal_melt', name: 'シリコン融解', cost: 1, effects: [{ type: 'damage', amount: 6, target: 'single' }, { type: 'burn', amount: 8 }], text: '6ダメージ＋ウイルス8。' },
      { id: 'thermal_burst', name: 'クロック爆縮', cost: 1, effects: [{ type: 'burn', amount: 4 }, { type: 'triggerBurn', multiplier: 1, target: 'single' }], text: 'ウイルス4を付与し、すぐウイルスダメージを発動。' },
    ],
  },
  rate_limit: {
    id: 'rate_limit',
    affiliation: 'blue',
    name: 'レートリミット制御',
    kind: 'defense',
    rarity: 'common',
    lore: '単位時間あたりの通信回数を制限し、敵の攻撃出力を30%低下させる。',
    levels: {
      1: { cost: 1, effects: [{ type: 'block', amount: 4 }, { type: 'jam', amount: 1 }], text: 'FW4＋敵全体にジャミング1T。' },
      2: { cost: 1, effects: [{ type: 'block', amount: 7 }, { type: 'jam', amount: 1 }], text: 'FW7＋敵全体にジャミング1T。' },
    },
    branches: [
      { id: 'rate_throttle', name: '帯域スロットリング', cost: 1, effects: [{ type: 'block', amount: 10 }, { type: 'jam', amount: 2 }], text: 'FW10＋敵全体にジャミング2T。' },
      { id: 'rate_blackhole', name: 'Nullルート廃棄', cost: 1, effects: [{ type: 'block', amount: 7 }, { type: 'jam', amount: 2 }, { type: 'clearEnemyBuff', target: 'all' }], text: 'FW7＋全体ジャミング2T＋敵の攻撃強化を解除。' },
    ],
  },
  fuzz_probe: {
    id: 'fuzz_probe',
    affiliation: 'red',
    name: 'ファジング連打',
    kind: 'attack',
    rarity: 'common',
    lore: 'ランダムな異常データを高速に3連続で叩き込み、例外処理の穴をこじ開ける。',
    levels: {
      1: { cost: 1, effects: [{ type: 'damage', amount: 2, hits: 3, target: 'single' }], text: '2ダメージを3回。' },
      2: { cost: 1, effects: [{ type: 'damage', amount: 3, hits: 3, target: 'single' }], text: '3ダメージを3回。' },
    },
    branches: [
      { id: 'fuzz_guided', name: 'カバレッジ誘導連撃', cost: 1, effects: [{ type: 'damage', amount: 3, hits: 4, target: 'single' }], text: '3ダメージを4回。' },
      { id: 'fuzz_crash', name: 'メモリ破壊クラッシュ', cost: 1, effects: [{ type: 'damage', amount: 3, hits: 3, target: 'single' }, { type: 'vulnerable', amount: 2 }], text: '3ダメージ×3回＋脆弱2T。' },
    ],
  },

  // ---------- 追加アンコモン 8種(計12種) ----------
  shield_slam: {
    id: 'shield_slam',
    affiliation: 'blue',
    name: 'FWカウンター衝撃波',
    kind: 'attack',
    rarity: 'uncommon',
    lore: '積み上げたファイアウォールの防御出力を衝撃波に変えて叩きつける。進化すると、守りを全部放出する一撃にもできる。',
    levels: {
      1: { cost: 1, effects: [{ type: 'block', amount: 3 }, { type: 'shieldBash', multiplier: 0.5, target: 'single' }], text: 'FW3を得て、現在のFWの半分のダメージ。' },
      2: { cost: 1, effects: [{ type: 'block', amount: 6 }, { type: 'shieldBash', multiplier: 0.5, target: 'single' }], text: 'FW6を得て、現在のFWの半分のダメージ。' },
    },
    branches: [
      { id: 'slam_overdrive', name: '重装甲パイルバンカー', cost: 1, effects: [{ type: 'block', amount: 6 }, { type: 'shieldBash', multiplier: 2.5, cap: 65, target: 'single', consume: true }], text: 'FW6＋FWをすべて使い、その2.5倍のダメージ(最大65)。' },
      { id: 'slam_quake', name: '全方位防壁放出', cost: 1, effects: [{ type: 'block', amount: 5 }, { type: 'shieldBash', target: 'all' }], text: 'FW5＋敵全体に現在のFW値のダメージ(FWは残る)。' },
    ],
  },
  burn_detonate: {
    id: 'burn_detonate',
    affiliation: 'thermal',
    name: 'サーマル起爆剤',
    kind: 'attack',
    rarity: 'uncommon',
    lore: '蓄積したウイルス状態を強制的にトリガーさせ、ターン終了を待たずに即時爆発させる。',
    levels: {
      1: { cost: 1, effects: [{ type: 'damage', amount: 4, target: 'single' }, { type: 'burn', amount: 2 }, { type: 'triggerBurn', target: 'single' }], text: '4ダメージ＋ウイルス2＋ウイルスを即時発動。' },
      2: { cost: 1, effects: [{ type: 'damage', amount: 6, target: 'single' }, { type: 'burn', amount: 3 }, { type: 'triggerBurn', target: 'single' }], text: '6ダメージ＋ウイルス3＋ウイルスを即時発動。' },
    },
    branches: [
      { id: 'det_double', name: '連鎖メルトダウン', cost: 1, effects: [{ type: 'burn', amount: 4 }, { type: 'triggerBurn', multiplier: 2, target: 'single' }], text: 'ウイルス4を足し、ウイルスの2倍ダメージを即時発動。' },
      { id: 'det_all', name: '全域フラッシュオーバー', cost: 1, effects: [{ type: 'damage', amount: 6, target: 'all' }, { type: 'triggerBurn', multiplier: 1.5, target: 'all' }], text: '敵全体6＋全体のウイルス×1.5倍を即時発動。' },
    ],
  },
  packet_burst: {
    id: 'packet_burst',
    affiliation: 'balanced',
    name: '手札同期バースト',
    kind: 'attack',
    rarity: 'uncommon',
    lore: '手元に確保しているカード（通信パケット）が多いほど威力が跳ね上がる一斉射撃。',
    levels: {
      1: { cost: 1, effects: [{ type: 'damage', amount: 4, target: 'single' }, { type: 'handScaleDamage', perCard: 2, target: 'single' }], text: '4＋残り手札枚数×2ダメージ。' },
      2: { cost: 1, effects: [{ type: 'damage', amount: 5, target: 'single' }, { type: 'handScaleDamage', perCard: 3, target: 'single' }], text: '5＋残り手札枚数×3ダメージ。' },
    },
    branches: [
      { id: 'burst_load', name: 'バッファ充填砲', cost: 1, effects: [{ type: 'draw', amount: 2 }, { type: 'damage', amount: 6, target: 'single' }, { type: 'handScaleDamage', perCard: 2, target: 'single' }], text: '2枚引いてから、6＋残り手札×2ダメージ。' },
      { id: 'burst_scatter', name: 'マルチキャスト弾幕', cost: 1, effects: [{ type: 'damage', amount: 5, target: 'all' }, { type: 'handScaleDamage', perCard: 3, target: 'all' }], text: '敵全体に5＋残り手札×3ダメージ。' },
    ],
  },
  overvolt: {
    id: 'overvolt',
    oncePerTurn: true,
    affiliation: 'balanced',
    name: 'オーバーボルテージ',
    kind: 'utility',
    rarity: 'uncommon',
    lore: '回線の安全リミッターを解除し、自身の耐久を少し削って帯域と手札を一気に引き出す。',
    levels: {
      1: { cost: 0, effects: [{ type: 'selfDamage', amount: 3 }, { type: 'energy', amount: 2 }, { type: 'draw', amount: 1 }], text: '0EN・HP−3／帯域+2＋1枚引く。' },
      2: { cost: 0, effects: [{ type: 'selfDamage', amount: 2 }, { type: 'energy', amount: 2 }, { type: 'draw', amount: 2 }], text: '0EN・HP−2／帯域+2＋2枚引く。' },
    },
    branches: [
      { id: 'ov_surge', name: '極限クロック突破', cost: 0, effects: [{ type: 'selfDamage', amount: 3 }, { type: 'energy', amount: 3 }, { type: 'draw', amount: 2 }], text: '0EN・HP−3／帯域+3＋2枚引く。' },
      { id: 'ov_safe', name: '冷却コンデンサ併用', cost: 0, effects: [{ type: 'block', amount: 6 }, { type: 'energy', amount: 2 }, { type: 'draw', amount: 2 }], text: '0EN・自傷なし／FW6＋帯域+2＋2枚引く。' },
    ],
  },
  ransom_lock: {
    id: 'ransom_lock',
    affiliation: 'blue',
    name: 'ランサム暗号ロック',
    kind: 'attack',
    rarity: 'uncommon',
    lore: '敵の制御領域を暗号化して動きを封じ、脆弱とジャミングを同時に叩き込む。',
    levels: {
      1: { cost: 2, effects: [{ type: 'damage', amount: 11, target: 'single' }, { type: 'vulnerable', amount: 2 }, { type: 'jam', amount: 2 }], text: '11ダメージ＋脆弱2T＋ジャミング2T。' },
      2: { cost: 2, effects: [{ type: 'damage', amount: 15, target: 'single' }, { type: 'vulnerable', amount: 2 }, { type: 'jam', amount: 2 }], text: '15ダメージ＋脆弱2T＋ジャミング2T。' },
    },
    branches: [
      { id: 'ransom_extort', name: '二重脅迫ドレイン', cost: 2, effects: [{ type: 'damage', amount: 16, target: 'single' }, { type: 'vulnerable', amount: 2 }, { type: 'jam', amount: 2 }, { type: 'heal', amount: 4 }], text: '16ダメージ＋脆弱2T＋ジャム2T＋HP4回復。' },
      { id: 'ransom_spread', name: 'ネットワーク全域暗号化', cost: 2, effects: [{ type: 'damage', amount: 13, target: 'all' }, { type: 'vulnerable', amount: 2 }, { type: 'jam', amount: 2 }], text: '敵全体13＋全体に脆弱2T＆ジャミング2T。' },
    ],
  },
  fortress_double: {
    id: 'fortress_double',
    affiliation: 'blue',
    name: '冗長化クラスター防壁',
    kind: 'defense',
    rarity: 'uncommon',
    lore: '防御ノードをミラーリングして現在のファイアウォール値を一気に2倍へ増幅する。',
    levels: {
      1: { cost: 1, effects: [{ type: 'block', amount: 3 }, { type: 'doubleBlock', cap: 8 }], text: 'FW+3してから、現在のFWを2倍にする（増えるのは最大8）。' },
      2: { cost: 1, effects: [{ type: 'block', amount: 5 }, { type: 'doubleBlock', cap: 10 }], text: 'FW+5してから、現在のFWを2倍にする（増えるのは最大10）。' },
    },
    branches: [
      { id: 'fort_citadel', name: 'アクティブ・アクティブ要塞', cost: 1, effects: [{ type: 'block', amount: 8 }, { type: 'doubleBlock', cap: 15 }], text: 'FW+8してから、現在のFWを2倍にする（増えるのは最大15）。' },
      { id: 'fort_free', name: '即時フェイルオーバー', cost: 0, effects: [{ type: 'block', amount: 5 }, { type: 'doubleBlock', cap: 6 }, { type: 'draw', amount: 1 }], text: '0EN・FW+5→FW2倍（増えるのは最大6）＋1枚引く。' },
    ],
  },
  ssrf_tunnel: {
    id: 'ssrf_tunnel',
    affiliation: 'red',
    name: 'SSRF内部プロキシ侵入',
    kind: 'attack',
    rarity: 'uncommon',
    lore: 'サーバー自身に内部リクエストを代理送信させ、FWを貫通しつつ敵の防壁も奪う。',
    levels: {
      1: { cost: 1, effects: [{ type: 'stripBlock', steal: true, target: 'single' }, { type: 'damage', amount: 6, target: 'single', pierce: true }], text: '敵FWを奪う＋FW貫通6ダメージ。' },
      2: { cost: 1, effects: [{ type: 'stripBlock', steal: true, target: 'single' }, { type: 'damage', amount: 9, target: 'single', pierce: true }], text: '敵FWを奪う＋FW貫通9ダメージ。' },
    },
    branches: [
      { id: 'ssrf_meta', name: 'クラウドメタデータ奪取', cost: 1, effects: [{ type: 'stripBlock', steal: true, target: 'single' }, { type: 'damage', amount: 12, target: 'single', pierce: true }, { type: 'energy', amount: 1 }], text: '敵FWを奪う＋貫通12＋帯域1回復。' },
      { id: 'ssrf_pivot', name: '内部網ピボット連撃', cost: 1, effects: [{ type: 'stripBlock', steal: true, target: 'single' }, { type: 'damage', amount: 7, hits: 2, target: 'single', pierce: true }], text: '敵FWを奪う＋FW貫通7×2連撃。' },
    ],
  },

  // ---------- 追加レア 6種(計8種・すべて3分岐) ----------
  kernel_panic: {
    id: 'kernel_panic',
    affiliation: 'red',
    name: 'カーネルパニック誘発',
    kind: 'attack',
    rarity: 'rare',
    lore: 'OS中枢のメモリ空間へ直接書き込み、自身の回線にも負荷をかけながら壊滅的打撃を与える。',
    levels: {
      1: { cost: 2, effects: [{ type: 'selfDamage', amount: 3 }, { type: 'damage', amount: 22, target: 'single', pierce: true }], text: 'HP−3／FW貫通22ダメージ。' },
      2: { cost: 2, effects: [{ type: 'selfDamage', amount: 3 }, { type: 'damage', amount: 30, target: 'single', pierce: true }], text: 'HP−3／FW貫通30ダメージ。' },
    },
    branches: [
      { id: 'kp_ring0', name: 'Ring0完全崩壊', cost: 2, effects: [{ type: 'selfDamage', amount: 4 }, { type: 'damage', amount: 42, target: 'single', pierce: true }], text: 'HP−4／FW貫通42ダメージ。' },
      { id: 'kp_broadcast', name: '全ノード連鎖クラッシュ', cost: 2, effects: [{ type: 'selfDamage', amount: 3 }, { type: 'damage', amount: 26, target: 'all', pierce: true }], text: 'HP−3／敵全体にFW貫通26ダメージ。' },
      { id: 'kp_vampire', name: 'メモリダンプ吸収', cost: 2, effects: [{ type: 'damage', amount: 24, target: 'single', pierce: true }, { type: 'heal', amount: 4 }], text: '自傷なし／FW貫通24＋HP4回復。' },
    ],
  },
  botnet_swarm: {
    id: 'botnet_swarm',
    affiliation: 'red',
    name: '自律ボットネット斉射',
    kind: 'attack',
    rarity: 'rare',
    lore: '感染させた多数のIoT機器から一斉に多段攻撃を浴びせ、複数敵も単体強敵も粉砕する。',
    levels: {
      1: { cost: 2, effects: [{ type: 'damage', amount: 5, hits: 3, target: 'all' }], text: '敵全体に5ダメージ×3回。' },
      2: { cost: 2, effects: [{ type: 'damage', amount: 6, hits: 3, target: 'all' }], text: '敵全体に6ダメージ×3回。' },
    },
    branches: [
      { id: 'swarm_mirai', name: 'メガストーム斉射', cost: 2, effects: [{ type: 'damage', amount: 6, hits: 4, target: 'all' }], text: '敵全体に6ダメージ×4回。' },
      { id: 'swarm_jam', name: '通信網飽和ジャミング', cost: 2, effects: [{ type: 'damage', amount: 5, hits: 3, target: 'all' }, { type: 'jam', amount: 2 }, { type: 'vulnerable', amount: 2 }], text: '敵全体5×3回＋全体脆弱2T＆ジャム2T。' },
      { id: 'swarm_overheat', name: '焼夷ボットクラスター', cost: 1, effects: [{ type: 'selfDamage', amount: 3 }, { type: 'damage', amount: 4, hits: 3, target: 'all' }], text: '1EN・HP−3／敵全体に4ダメージ×3回。' },
    ],
  },
  quantum_decrypt: {
    id: 'quantum_decrypt',
    affiliation: 'balanced',
    name: '量子ショア暗号解読',
    kind: 'utility',
    rarity: 'rare',
    lore: '公開鍵暗号と防壁を瞬時に無力化し、敵の盾をすべて自分の防壁へ書き換える。',
    levels: {
      1: { cost: 1, effects: [{ type: 'stripBlock', target: 'all' }, { type: 'vulnerable', amount: 1 }, { type: 'draw', amount: 1 }], text: '敵全体のFWを壊す＋全体脆弱1T＋1枚引く。' },
      2: { cost: 1, effects: [{ type: 'stripBlock', target: 'all' }, { type: 'vulnerable', amount: 2 }, { type: 'draw', amount: 2 }], text: '敵全体のFWを壊す＋全体脆弱2T＋2枚引く。' },
    },
    branches: [
      { id: 'qd_instant', name: 'ゼロレイテンシ復号', cost: 0, effects: [{ type: 'stripBlock', steal: true, target: 'all' }, { type: 'vulnerable', amount: 2 }, { type: 'draw', amount: 1 }, { type: 'nextCardDiscount', amount: 1 }], text: '0EN・敵全体FW強奪＋脆弱2T＋1ドロー＋次−1EN。' },
      // カード調整 Phase 2(2026-12-10、docs/deckbattle-standard-adjustment-log.md):「今のFWの半分を敵全体に」をやめ、「このカードで奪ったFWの合計」を追加ダメージにする
      { id: 'qd_crush', name: '暗号鍵反転砲', cost: 1, effects: [{ type: 'block', amount: 5 }, { type: 'stripBlock', steal: true, target: 'all' }, { type: 'stolenFwStrike', amount: 8, cap: 30 }], text: 'FW5＋敵全体のFWを奪い取る＋敵全体に8ダメージ(奪ったFWの合計を追加・1体最大+30)。' },
      { id: 'qd_total', name: '全方位プロトコル停止', cost: 1, effects: [{ type: 'stripBlock', steal: true, target: 'all' }, { type: 'clearEnemyBuff', target: 'all' }, { type: 'vulnerable', amount: 2 }, { type: 'jam', amount: 2 }], text: '全体FW強奪＋敵バフ解除＋脆弱2T＆ジャム2T。' },
    ],
  },
  supply_chain: {
    id: 'supply_chain',
    affiliation: 'thermal',
    name: 'サプライチェーン汚染',
    kind: 'attack',
    rarity: 'rare',
    lore: '正規の更新プログラムにウイルスを仕込み、同じ部品を使うすべての機器へ一斉に広げる。',
    levels: {
      1: { cost: 1, effects: [{ type: 'damage', amount: 3, target: 'single' }, { type: 'burn', amount: 4 }, { type: 'spreadBurn' }], text: '3ダメージ＋ウイルス4。対象のウイルスと同じ量を他の敵全員にも付ける。' },
      2: { cost: 1, effects: [{ type: 'damage', amount: 4, target: 'single' }, { type: 'burn', amount: 6 }, { type: 'spreadBurn' }], text: '4ダメージ＋ウイルス6。対象のウイルスと同じ量を他の敵全員にも付ける。' },
    },
    branches: [
      { id: 'sc_ignite', name: '深層モジュール爆燃', cost: 1, effects: [{ type: 'burn', amount: 6 }, { type: 'triggerBurn', multiplier: 2, target: 'single' }], text: 'ウイルス6を付与し、ウイルスの2倍ダメージを即時発動。' },
      { id: 'sc_pandemic', name: '全依存ライブラリ感染', cost: 1, effects: [{ type: 'damage', amount: 8, target: 'all' }, { type: 'burn', amount: 5 }, { type: 'triggerBurn', multiplier: 1.5, target: 'all' }], text: '全体8＋ウイルス5＋全体のウイルス×1.5倍を即時発動。' },
      { id: 'sc_stealth', name: '署名偽装アップデート', cost: 0, effects: [{ type: 'burn', amount: 5 }, { type: 'spreadBurn' }, { type: 'draw', amount: 1 }], text: '0EN・ウイルス5。対象のウイルスと同じ量を他の敵全員にも付ける＋1枚引く。' },
    ],
  },
  aegis_core: {
    id: 'aegis_core',
    affiliation: 'blue',
    name: 'イージス防衛マトリクス',
    kind: 'defense',
    rarity: 'rare',
    lore: '多層ファイアウォールを瞬時に倍増させ、絶対防御とカウンター攻撃を同時に成立させる。',
    levels: {
      1: { cost: 2, effects: [{ type: 'block', amount: 10 }, { type: 'doubleBlock', cap: 15 }], text: 'FW+10してから、現在のFWを2倍にする（増えるのは最大15）。' },
      2: { cost: 2, effects: [{ type: 'block', amount: 14 }, { type: 'doubleBlock', cap: 20 }], text: 'FW+14してから、現在のFWを2倍にする（増えるのは最大20）。' },
    },
    branches: [
      { id: 'aegis_bastion', name: '不落の量子防壁', cost: 2, effects: [{ type: 'block', amount: 15 }, { type: 'doubleBlock', cap: 20 }, { type: 'retaliate', amount: 6 }], text: 'FW+15→現在のFWを2倍（増えるのは最大20）＋反撃6。' },
      { id: 'aegis_judgment', name: 'イージス荷電粒子砲', cost: 2, effects: [{ type: 'block', amount: 10 }, { type: 'doubleBlock', cap: 15 }, { type: 'shieldBash', multiplier: 0.5, target: 'single' }], text: 'FW+10→FW2倍（増えるのは最大15）＋現在のFWの半分のダメージ。' },
      { id: 'aegis_daemon', name: '常駐イージス守護核', cost: 1, exhaust: true, effects: [{ type: 'persistent', stat: 'turnBlock', amount: 6 }, { type: 'block', amount: 10 }], text: '1EN・毎ターンFW+6(戦闘中)＋即FW10。戦闘中1回。' },
    ],
  },
  ai_fuzzer: {
    id: 'ai_fuzzer',
    oncePerTurn: true,
    affiliation: 'red',
    name: '自律AIエクスプロイト生成',
    kind: 'utility',
    rarity: 'rare',
    lore: 'AIがリアルタイムに弱点を推論し、ドロー・コスト軽減・火力強化を同時に供給する。',
    levels: {
      1: { cost: 1, effects: [{ type: 'draw', amount: 2 }, { type: 'nextAttackBonus', amount: 4 }, { type: 'nextCardDiscount', amount: 1 }], text: '2枚引く＋次の攻撃+4＋次のカード−1EN。' },
      2: { cost: 1, effects: [{ type: 'draw', amount: 2 }, { type: 'nextAttackBonus', amount: 6 }, { type: 'nextCardDiscount', amount: 1 }], text: '2枚引く＋次の攻撃+6＋次のカード−1EN。' },
    },
    branches: [
      { id: 'ai_zero', name: 'シンギュラリティ推論', cost: 0, effects: [{ type: 'draw', amount: 3 }, { type: 'nextAttackBonus', amount: 6 }, { type: 'nextCardDiscount', amount: 1 }], text: '0EN・3枚引く＋次攻撃+6＋次カード−1EN。' },
      { id: 'ai_twin', name: 'デュアルエージェント実行', cost: 1, effects: [{ type: 'draw', amount: 2 }, { type: 'nextAttackBonus', amount: 5 }, { type: 'repeatNextAttack' }], text: '2枚引く＋次攻撃+5＋次の攻撃カードを2回発動。' },
      { id: 'ai_repurpose', name: 'ノイズ学習逆利用', cost: 0, effects: [{ type: 'purgeNoise', damagePerNoise: 10, blockPerNoise: 5, drawPerNoise: 1 }, { type: 'draw', amount: 2 }, { type: 'energy', amount: 1 }], text: '0EN・全ノイズ消去(1枚ごと全体10＆FW5)＋2ドロー＋帯域+1。' },
    ],
  },
  noise: {
    id: 'noise',
    affiliation: 'colorless',
    name: 'ノイズ',
    kind: 'utility',
    rarity: 'common',
    lore: '監視AIが送り込んだ偽の通信。手札をふさぐ。',
    levels: {
      1: { cost: 0, effects: [], text: '使えない。戦闘が終わると消える。' },
      2: { cost: 0, effects: [], text: '使えない。戦闘が終わると消える。' },
    },
    branches: [],
    unplayable: true,
  },
  ...OPERATOR_CARDS,
  ...ARCHETYPE_CARDS,
  ...EXPANSION_CARDS,
  ...STRATEGY_CARDS,
  ...STANDARD_EXPANSION_CARDS,
  ...RED_EXPANSION_CARDS,
  ...BLUE_EXPANSION_CARDS,
};

/** 標準侵入者の初期デッキ */
// 初期デッキは「基本の攻撃・防御+キャラの固有カード3枚」にそろえる(2026-12-08)。
// 固有カードは仕組みを教える役。強いカードは報酬で集め、基本カードを削ってデッキを育てる。
export const STARTER_DECK_IDS: string[] = [
  'ssh_brute', 'ssh_brute', 'ssh_brute', 'ssh_brute',
  'firewall', 'firewall', 'firewall', 'firewall',
  'load_balancer', 'session_hijack', 'port_scan',
];

applyPhase2CardBalance(CARD_DEFINITIONS);
// 今ある標準のカードを、プロトコル切替の3つの戦略に振り分ける(各カードに「攻撃モードなら:〜」などを足す)
applyProtocolLinks(CARD_DEFINITIONS);
// 今あるカードにキーワード(消去・揮発・キャッシュ・ブート)を付ける。説明文に言葉を足すので、ほかの書き換えのあとに行う
applyCardKeywords(CARD_DEFINITIONS);

/** 図鑑・入手候補の全カード(ノイズを除く) */
export const REWARD_CARD_IDS: string[] = Object.keys(CARD_DEFINITIONS).filter((id) => !CARD_DEFINITIONS[id].unplayable);

export const RARE_CARD_IDS: string[] = REWARD_CARD_IDS.filter((id) => CARD_DEFINITIONS[id].rarity === 'rare');

const LOADOUT_AFFILIATION: Record<LoadoutId, CardAffiliation> = {
  balanced: 'balanced', red_team: 'red', blue_team: 'blue', thermal_ops: 'thermal',
};

export const CARD_AFFILIATION_LABEL: Record<CardAffiliation, string> = {
  common: '共通', balanced: '標準専用', red: 'レッド専用', blue: 'ブルー専用',
  thermal: 'ウイルス工作員専用', colorless: '無所属',
};

function affiliationMatches(affiliation: CardAffiliation, loadoutId: LoadoutId): boolean {
  return affiliation === 'common' || affiliation === 'colorless' || affiliation === LOADOUT_AFFILIATION[loadoutId];
}

export function canAcquireCard(defId: string, loadoutId: LoadoutId): boolean {
  const def = CARD_DEFINITIONS[defId];
  return Boolean(def && !def.unplayable && affiliationMatches(def.affiliation, loadoutId));
}

/** カード1枚の種類。進化先で種類が変わるカード(フルスタック展開→バック特化など)は進化先の種類(カード調整 Phase 2) */
export function getCardKind(card: Pick<CardInstance, 'defId' | 'level' | 'branchId'>): CardKind {
  const def = CARD_DEFINITIONS[card.defId];
  if (!def) throw new Error(`unknown card: ${card.defId}`);
  if (card.level !== 3) return def.kind;
  return def.branches.find((b) => b.id === card.branchId)?.kind ?? def.kind;
}

export function getEvolutionBranches(defId: string, loadoutId: LoadoutId) {
  return CARD_DEFINITIONS[defId].branches.filter((branch) => !branch.affiliation || affiliationMatches(branch.affiliation, loadoutId));
}
