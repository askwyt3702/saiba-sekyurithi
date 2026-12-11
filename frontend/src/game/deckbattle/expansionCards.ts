// オペレーター専用の追加カード(2026-12 カード改修)。標準+9・レッド+9・ブルー+6・ウイルス工作員+12。
// 既存カードの数値違いにならないよう、各カードに「そのカードだけの組み合わせ」を1つ持たせている。
// 説明文は cardKit の部品から作る(数値と説明文がずれないようにするため)。
import {
  bash, branch, card, cardTable, clearBuff, counter, counterBurst, custom, daemonFw, decoy, detonate, discard,
  discount, disruptFw, dmg, draw, execute, fw, guard, heal, inMode, install, jam, jamAll, jamOne, later, multiplyVirus, nextAtk, persist,
  played, recover, repeatNext, self, spread, stats, virus, virusAll, virusOne, vuln, vulnAll, vulnOne,
} from './cardKit';
import type { CardDefinition } from './types';

/** 熱暴走連鎖が他の敵へ広げるウイルスの割合(感染拡大コアと同じく半分・切り上げ) */
export const THERMAL_RUNAWAY_SPREAD_RATIO = 0.5;

/** 敵1体のウイルスを即時発動(ウイルスを付けないカード用の書き方) */
const detonateOne = custom('敵1体のウイルスを即時発動', { type: 'triggerBurn', multiplier: 1, target: 'single' });

// ---------- 標準侵入者(攻防の切り替え・先行カード・捨て札・常駐・次のターンへの持ち越し) ----------
const BALANCED: CardDefinition[] = [
  card({
    id: 'load_balancer', name: 'ロードバランサー', kind: 'defense', rarity: 'common', affiliation: 'balanced',
    lore: '負荷を複数の経路に分けて受け止める。このターンに処理した量が多いほど守りが厚くなる。',
    l1: stats(1, fw(3), played(2, 'block')),
    l2: stats(1, fw(4), played(3, 'block')),
    branches: [
      branch('lb_roundrobin', 'ラウンドロビン', stats(1, fw(3), played(2, 'block'), draw(1))),
      branch('lb_failover', 'フェイルオーバー', stats(1, fw(6), played(2, 'block'), later({ block: 4 }))),
    ],
  }),
  card({
    id: 'config_sync', name: '設定同期', kind: 'attack', rarity: 'common', affiliation: 'balanced',
    lore: '使い終えた設定を読み直して攻撃しながら守りに回す。捨て札が多いほど守りが厚い。',
    l1: stats(1, dmg(4), discard(1, 'block', 6)),
    l2: stats(1, dmg(6), discard(1, 'block', 8)),
    branches: [
      branch('sync_push', 'プッシュ配信', stats(1, dmg(3, { all: true }), discard(1, 'block', 8))),
      branch('sync_pull', 'プル取得', stats(1, dmg(4), recover(1))),
    ],
  }),
  card({
    id: 'job_scheduler', name: 'ジョブスケジューラ', kind: 'utility', rarity: 'common', affiliation: 'balanced',
    lore: '動いている常駐処理をまとめて管理し、その数だけ守りを固める。',
    l1: stats(1, fw(3), daemonFw(8), draw(1)),
    l2: stats(1, fw(3), daemonFw(12), draw(1)),
    branches: [
      branch('sched_cron', '定期実行', stats(1, daemonFw(12), draw(2))),
      branch('sched_batch', 'バッチ処理', stats(1, fw(3), daemonFw(10), nextAtk(4))),
    ],
  }),
  card({
    id: 'microservice', name: 'マイクロサービス分割', kind: 'attack', rarity: 'common', affiliation: 'balanced', oncePerTurn: true,
    lore: '処理を小さく分けて、帯域を使わずに攻撃と防御を少しずつ行う。',
    l1: stats(0, dmg(3), fw(2)),
    l2: stats(0, dmg(4), fw(3)),
    branches: [
      // カード調整 Phase 2(2026-12-10、docs/deckbattle-standard-adjustment-log.md):2×2→3×2、FW2→3
      branch('ms_scale', 'スケールアウト', stats(0, dmg(3, { hits: 2 }), fw(3))),
      branch('ms_mesh', 'サービスメッシュ', stats(0, dmg(3), fw(2), draw(1))),
    ],
  }),
  card({
    id: 'graceful_shutdown', name: 'グレースフル停止', kind: 'attack', rarity: 'uncommon', affiliation: 'balanced',
    lore: '弱った相手の処理を順番に止めていく。守りを残したまま止めを刺す。',
    l1: stats(1, dmg(5), execute(5), fw(3)),
    l2: stats(1, dmg(6), execute(7), fw(4)),
    branches: [
      branch('shutdown_force', '強制終了', stats(1, dmg(7, { pierce: true }), execute(8))),
      branch('shutdown_drain', '順次停止', stats(1, dmg(4, { all: true }), execute(5, true), fw(4))),
    ],
  }),
  card({
    id: 'capacity_plan', name: '容量計画', kind: 'utility', rarity: 'uncommon', affiliation: 'balanced', oncePerTurn: true,
    lore: '今の帯域を守りに使い、その分を次のターンに回せるよう計画しておく。',
    l1: stats(1, fw(4), later({ energy: 1 })),
    l2: stats(1, fw(6), later({ energy: 1 })),
    branches: [
      branch('capacity_burst', 'バースト枠', stats(1, fw(4), later({ energy: 1, draw: 1 }))),
      branch('capacity_reserve', '予約枠', stats(1, fw(5), later({ energy: 2 }))),
    ],
  }),
  card({
    id: 'hybrid_cloud', name: 'ハイブリッドクラウド', kind: 'attack', rarity: 'uncommon', affiliation: 'balanced',
    lore: '手元とクラウドの両方で同じ処理を走らせ、次の攻撃を2回通す。',
    l1: stats(1, dmg(3), repeatNext()),
    l2: stats(1, dmg(5), repeatNext()),
    branches: [
      branch('hybrid_burst', 'クラウドバースト', stats(1, dmg(3, { hits: 2 }), repeatNext())),
      branch('hybrid_edge', 'エッジ連携', stats(1, dmg(4), fw(4), repeatNext())),
    ],
  }),
  card({
    id: 'full_stack', name: 'フルスタック展開', kind: 'attack', rarity: 'rare', affiliation: 'balanced',
    lore: '攻撃・防御・情報収集を1枚でまとめてこなす。何でもできる標準侵入者の切り札。',
    l1: stats(2, dmg(8), fw(8), draw(1), nextAtk(4)),
    l2: stats(2, dmg(10), fw(10), draw(1), nextAtk(4)),
    branches: [
      branch('fullstack_front', 'フロント特化', stats(2, dmg(14), draw(1), nextAtk(6))),
      // カード調整 Phase 2(2026-12-10、docs/deckbattle-standard-adjustment-log.md):防御カードに作り直した(攻撃ダメージを持たないのに「次の攻撃+N」「2回発動」を空振りで使っていたため)。
      // 「攻撃モードなら:次の攻撃+4」は外す(protocolLinks.ts)
      { ...branch('fullstack_back', 'バック特化', stats(2, fw(20), draw(1), later({ block: 10 }), inMode('defense', later({ energy: 1 })))), kind: 'defense' },
      branch('fullstack_devops', 'DevOps統合', stats(1, dmg(6), fw(6), draw(1))),
    ],
  }),
  card({
    id: 'version_control', name: 'バージョン管理', kind: 'utility', rarity: 'rare', affiliation: 'balanced',
    lore: '過去の変更履歴を全部持っている。捨て札を守りに変え、必要なカードを取り戻す。',
    l1: stats(1, discard(1, 'block', 10), recover(1), draw(1)),
    l2: stats(1, discard(1, 'block', 14), recover(1), draw(1)),
    branches: [
      branch('vc_branch', 'ブランチ作成', stats(1, recover(2), discount(1))),
      branch('vc_merge', 'マージ', stats(1, discard(1, 'damage', 14), discard(1, 'block', 14))),
      branch('vc_revert', 'リバート', stats(0, discard(1, 'block', 10), draw(1))),
    ],
  }),
];

// ---------- レッドチーム(連撃・自傷と回復・止めの一撃) ----------
const RED: CardDefinition[] = [
  card({
    id: 'stim_script', name: '緊急修復スクリプト', kind: 'utility', rarity: 'common', affiliation: 'red',
    lore: '削れた体力をその場で継ぎはぎし、すぐ次の攻撃に移る。',
    // 2026-12-10(カード調整 Phase 3):回復 3/4/3/4 → 5/6/4/7
    l1: stats(1, heal(5), nextAtk(3)),
    l2: stats(1, heal(6), nextAtk(4)),
    branches: [
      branch('stim_overclock', '過給修復', stats(0, heal(4), nextAtk(3))),
      branch('stim_combat', '戦闘修復', stats(1, heal(7), nextAtk(4), draw(1))),
    ],
  }),
  card({
    id: 'port_knock', name: 'ポートノッキング', kind: 'attack', rarity: 'common', affiliation: 'red',
    lore: '決まった順にポートを叩いて隠し扉を開ける。小さな一撃で次の攻撃の道を作る。',
    l1: stats(0, dmg(2), nextAtk(2)),
    l2: stats(0, dmg(3), nextAtk(3)),
    branches: [
      branch('knock_sequence', '連続ノック', stats(0, dmg(2, { hits: 2 }), nextAtk(2))),
      branch('knock_open', '開門', stats(0, dmg(3), discount(1))),
    ],
  }),
  card({
    id: 'payload_drop', name: 'ペイロード投下', kind: 'attack', rarity: 'common', affiliation: 'red',
    lore: '自分の回線が焼けるのも構わず、重い攻撃データを一気に送り込む。',
    l1: stats(1, self(1), dmg(10)),
    l2: stats(1, self(1), dmg(13)),
    branches: [
      // 2026-12-10(カード調整 Phase 3):6×2 → 5×3
      branch('payload_stage', '多段ペイロード', stats(1, self(1), dmg(5, { hits: 3 }))),
      branch('payload_bunker', '貫通弾頭', stats(1, self(2), dmg(11, { pierce: true }))),
    ],
  }),
  card({
    id: 'overclock_strike', name: 'オーバークロック打撃', kind: 'attack', rarity: 'common', affiliation: 'red',
    lore: '処理速度を限界まで上げて連続で殴る。少しだけ自分も熱を持つ。',
    l1: stats(1, self(1), dmg(4, { hits: 2 })),
    l2: stats(1, self(1), dmg(5, { hits: 2 })),
    branches: [
      // 2026-12-10(カード調整 Phase 3):4×3 → 5×3
      branch('oc_triple', '三連打', stats(1, self(2), dmg(5, { hits: 3 }))),
      branch('oc_cooled', '冷却打撃', stats(1, dmg(4, { hits: 2 }), heal(2))),
    ],
  }),
  card({
    id: 'war_dialing', name: 'ウォーダイヤリング', kind: 'utility', rarity: 'common', affiliation: 'red',
    lore: '片っ端から番号にかけて入口を探す。体力を削ってでも手札を増やす。',
    l1: stats(1, self(1), draw(3)),
    l2: stats(1, self(1), draw(3), nextAtk(2)),
    branches: [
      branch('dial_auto', '自動発信', stats(0, self(1), draw(2))),
      branch('dial_target', '標的発信', stats(1, self(1), draw(3), nextAtk(4))),
    ],
  }),
  card({
    id: 'crit_injection', name: 'クリティカル注入', kind: 'utility', rarity: 'uncommon', affiliation: 'red', oncePerTurn: true,
    lore: '体力を代わりに差し出して、次の攻撃をもう一度走らせる。',
    l1: stats(0, self(2), repeatNext()),
    l2: stats(0, self(1), repeatNext()),
    branches: [
      branch('crit_double', '二重注入', stats(0, self(2), repeatNext(), nextAtk(4))),
      branch('crit_safe', '安全注入', stats(1, repeatNext(), heal(2))),
    ],
  }),
  card({
    id: 'exploit_kit', name: 'エクスプロイトキット', kind: 'attack', rarity: 'uncommon', affiliation: 'red',
    lore: '弱った相手を見つけて仕留めるための攻撃道具の詰め合わせ。',
    l1: stats(1, dmg(5, { pierce: true }), execute(8)),
    l2: stats(1, dmg(6, { pierce: true }), execute(10)),
    branches: [
      branch('kit_bundle', '詰め合わせ', stats(1, dmg(4, { pierce: true, hits: 2 }), execute(6))),
      branch('kit_heal', '吸い上げ', stats(1, dmg(6, { pierce: true }), execute(8), heal(3))),
    ],
  }),
  card({
    id: 'rampage_daemon', name: '暴走デーモン', kind: 'utility', rarity: 'uncommon', affiliation: 'red',
    lore: '自分の回線を焼きながら、毎ターン攻撃力を上げ続ける常駐プログラム。',
    l1: install(1, self(3), persist('turnAttackBonus', 3)),
    l2: install(1, self(2), persist('turnAttackBonus', 3)),
    branches: [
      branch('rampage_frenzy', '狂乱暴走', install(1, self(4), persist('turnAttackBonus', 5))),
      branch('rampage_controlled', '制御暴走', install(1, persist('turnAttackBonus', 2), heal(4))),
    ],
  }),
  card({
    id: 'overkill_protocol', name: '過剰殺傷プロトコル', kind: 'attack', rarity: 'rare', affiliation: 'red',
    lore: '弱った相手に必要以上の力を叩き込み、確実に落とす。',
    l1: stats(2, dmg(16), execute(16)),
    l2: stats(2, dmg(20), execute(20)),
    branches: [
      branch('overkill_chain', '連鎖殲滅', stats(2, dmg(10, { all: true }), execute(12, true))),
      branch('overkill_pierce', '装甲無視', stats(2, dmg(18, { pierce: true }), execute(18))),
      branch('overkill_quick', '速攻', stats(1, self(3), dmg(10), execute(10))),
    ],
  }),
];

// ---------- ブルーチーム(弱点作り・妨害・次のターンへの守り・FWを使う攻撃) ----------
const BLUE: CardDefinition[] = [
  card({
    id: 'quarantine_zone', name: '検疫ゾーン', kind: 'defense', rarity: 'common', affiliation: 'blue',
    lore: '怪しい相手を隔離区画に閉じ込め、守りながら弱点をさらけ出させる。',
    l1: stats(1, fw(5), vulnOne(1)),
    l2: stats(1, fw(7), vulnOne(1)),
    branches: [
      branch('quarantine_strict', '厳格検疫', stats(1, fw(6), vulnOne(2))),
      branch('quarantine_wide', '広域検疫', stats(1, fw(6), vulnAll(1))),
    ],
  }),
  card({
    id: 'tarpit_net', name: '遅延ネット', kind: 'utility', rarity: 'common', affiliation: 'blue',
    lore: '応答をわざと遅らせる網を張り、敵全体の攻撃を鈍らせる。',
    l1: stats(1, jamAll(1), draw(1)),
    l2: stats(1, jamAll(2), draw(1)),
    branches: [
      branch('tarpit_deep', '深層遅延', stats(1, jamAll(2), fw(5))),
      branch('tarpit_snare', '足止め罠', stats(0, jamOne(2))),
    ],
  }),
  card({
    id: 'deadman_switch', name: 'デッドマンスイッチ', kind: 'defense', rarity: 'uncommon', affiliation: 'blue',
    lore: '守りが破られても動く仕掛け。おとりを置き、次のターンの守りまで残す。',
    l1: stats(1, fw(5), decoy(5), later({ block: 4 })),
    l2: stats(1, fw(7), decoy(6), later({ block: 5 })),
    branches: [
      branch('deadman_trigger', '起爆式', stats(1, fw(6), counter(4), counterBurst(1))),
      branch('deadman_hold', '保持式', stats(1, fw(9), later({ block: 9 }))),
    ],
  }),
  card({
    id: 'counter_intel', name: '防諜カウンター', kind: 'utility', rarity: 'uncommon', affiliation: 'blue',
    lore: '敵の強化を見破って無効にし、仕掛けてきた相手に反撃を用意する。',
    l1: stats(1, clearBuff(true), counter(5), draw(1)),
    l2: stats(1, clearBuff(true), counter(7), draw(1)),
    branches: [
      branch('ci_double', '二重スパイ', stats(1, clearBuff(true), counter(5), nextAtk(5))),
      branch('ci_lockdown', '情報封鎖', stats(1, clearBuff(true), jamAll(1), counter(4))),
    ],
  }),
  card({
    id: 'phalanx_wall', name: 'ファランクス防壁', kind: 'attack', rarity: 'rare', affiliation: 'blue',
    lore: '分厚い防壁を盾の列のように押し出し、敵全体にぶつける。押し出した守りは残らない。',
    l1: stats(2, fw(10), bash({ multiplier: 1.5, all: true, cap: 30, consume: true })),
    l2: stats(2, fw(14), bash({ multiplier: 1.5, all: true, cap: 40, consume: true })),
    branches: [
      branch('phalanx_hold', '陣形維持', stats(2, fw(10), bash({ multiplier: 0.5, all: true }))),
      branch('phalanx_charge', '突撃陣形', stats(2, fw(8), bash({ multiplier: 2, cap: 40, consume: true }))),
      branch('phalanx_rotate', '交代陣形', stats(1, fw(6), bash({ multiplier: 1, all: true, cap: 20, consume: true }), later({ block: 6 }))),
    ],
  }),
  card({
    id: 'air_gap', name: 'エアギャップ隔離', kind: 'defense', rarity: 'rare', affiliation: 'blue',
    lore: 'ネットワークから物理的に切り離して守る。敵の攻撃も妨害も届きにくくなる。',
    l1: stats(2, fw(15), jamAll(2), guard(1)),
    l2: stats(2, fw(20), jamAll(2), guard(1)),
    branches: [
      branch('airgap_vault', '金庫室', stats(2, fw(20), later({ block: 10 }))),
      branch('airgap_diode', 'データダイオード', stats(2, fw(12), jamAll(2), counter(8))),
      branch('airgap_quick', '緊急切断', stats(1, fw(10), jamAll(1))),
    ],
  }),
];

// ---------- ウイルス工作員(ウイルスを広げる・増やす・起爆する。ウイルスに頼らない守りとドローも) ----------
const THERMAL: CardDefinition[] = [
  // 守りは妨害で補う(ウイルスを使わない戦略でも使える)。企画は docs/deckbattle-character-identity-proposal.md
  card({
    id: 'packet_tamper', name: 'パケット改ざん', kind: 'defense', rarity: 'common', affiliation: 'thermal',
    lore: '敵の通信を書き換えて狙いを狂わせ、そのすきに守りを固める。',
    l1: stats(1, fw(4), jamOne(1)),
    l2: stats(1, fw(6), jamOne(1)),
    branches: [
      branch('packet_tamper_flood', '改ざん拡散', stats(1, fw(5), jamAll(1))),
      branch('packet_tamper_expose', '改ざん露出', stats(1, fw(5), jamOne(1), vulnOne(1))),
    ],
  }),
  card({
    id: 'disruption_protocol', name: '攪乱プロトコル', kind: 'utility', rarity: 'common', affiliation: 'thermal',
    lore: '妨害を受けて混乱している敵ほど、こちらの守りを崩せなくなる。',
    l1: install(1, disruptFw(2)),
    l2: install(1, disruptFw(3)),
    branches: [
      branch('disruption_protocol_jam', '妨害常駐', install(1, disruptFw(2), jamAll(1))),
      branch('disruption_protocol_lite', '軽量常駐', install(0, disruptFw(2))),
    ],
  }),
  card({
    id: 'fan_failure', name: '冷却ファン停止', kind: 'utility', rarity: 'common', affiliation: 'thermal',
    lore: '冷却ファンを止めて、敵全体の機器をじわじわ熱くする。',
    l1: stats(1, virusAll(2), draw(1)),
    l2: stats(1, virusAll(3), draw(1)),
    branches: [
      branch('fan_seize', '軸固着', stats(1, virusAll(3), draw(2))),
      branch('fan_dust', '粉塵詰まり', stats(1, virusAll(3), jamAll(1))),
    ],
  }),
  card({
    id: 'coolant_loop', name: '冷却ループ', kind: 'defense', rarity: 'common', affiliation: 'thermal',
    lore: '自分の回線を冷やして守りながら、熱を相手側へ流し込む。',
    l1: stats(1, fw(5), virusOne(2)),
    l2: stats(1, fw(7), virusOne(3)),
    branches: [
      branch('coolant_flush', '冷却液噴射', stats(1, fw(6), virusOne(3), jam(1))),
      branch('coolant_reserve', '予備冷却', stats(1, fw(6), virusOne(2), later({ block: 4 }))),
    ],
  }),
  card({
    id: 'spark_gap', name: '放電ギャップ', kind: 'attack', rarity: 'common', affiliation: 'thermal',
    lore: '小さな火花を飛ばして、帯域を使わずにウイルスを植え付ける。',
    // 揮発(cardKeywords.ts)を付けたぶん、ダメージとウイルスを+1した(2026-12-09)
    l1: stats(0, dmg(3), virus(3)),
    l2: stats(0, dmg(4), virus(3)),
    branches: [
      branch('spark_arc', 'アーク放電', stats(0, dmg(3), virus(3), draw(1))),
      branch('spark_chain', '連鎖放電', stats(0, dmg(2, { all: true }), virusAll(3))),
    ],
  }),
  card({
    id: 'malware_sample', name: 'マルウェア検体', kind: 'utility', rarity: 'common', affiliation: 'thermal',
    lore: '集めた検体を解析し、敵1体にたまったウイルスをその場で発症させる。',
    l1: stats(1, detonateOne, draw(1)),
    l2: stats(0, detonateOne, draw(1)),
    branches: [
      branch('sample_analyze', '検体解析', stats(0, detonateOne, draw(2))),
      branch('sample_mutate', '変異検体', stats(1, detonateOne, vuln(1), draw(1))),
    ],
  }),
  card({
    id: 'heat_shield', name: '耐熱シールド', kind: 'defense', rarity: 'common', affiliation: 'thermal',
    lore: 'ウイルスの量に頼らずに守る耐熱の壁。次のターンの手札も用意する。',
    l1: stats(1, fw(4), draw(1), later({ draw: 1 })),
    l2: stats(1, fw(6), draw(1), later({ draw: 1 })),
    branches: [
      branch('shield_ceramic', 'セラミック層', stats(1, fw(9), later({ draw: 1 }))),
      branch('shield_vent', '排熱口', stats(1, fw(4), draw(2), later({ draw: 1 }))),
    ],
  }),
  card({
    id: 'fever_pitch', name: '臨界熱', kind: 'attack', rarity: 'uncommon', affiliation: 'thermal',
    lore: '敵全体の温度を一気に上げ、弱った機器から壊していく。',
    l1: stats(1, dmg(2, { all: true }), execute(5, true), virusAll(2)),
    l2: stats(1, dmg(3, { all: true }), execute(6, true), virusAll(3)),
    branches: [
      branch('fever_spike', '突沸', stats(1, dmg(2, { all: true }), execute(8, true), virusAll(2))),
      branch('fever_break', '解熱失敗', stats(1, dmg(2, { all: true }), virusAll(3), detonate(1, true))),
    ],
  }),
  card({
    id: 'incubation', name: '潜伏期間', kind: 'utility', rarity: 'uncommon', affiliation: 'thermal',
    lore: 'ウイルスを植え付けて静かに待つ。発症するころには次の手がそろっている。',
    l1: stats(1, virusOne(4), later({ draw: 1 })),
    l2: stats(1, virusOne(6), later({ draw: 1 })),
    branches: [
      branch('incubation_long', '長期潜伏', stats(1, virusOne(6), later({ draw: 2 }))),
      branch('incubation_outbreak', '一斉発症', stats(1, virusAll(3), later({ draw: 1 }))),
    ],
  }),
  card({
    id: 'meltdown_core', name: '炉心溶融', kind: 'attack', rarity: 'uncommon', affiliation: 'thermal',
    lore: '自分の回線ごと熱を暴走させ、敵1体のウイルスを2倍の力で発症させる。',
    l1: stats(1, self(2), detonate(2)),
    l2: stats(1, self(1), detonate(2)),
    branches: [
      branch('meltdown_contained', '封じ込め溶融', stats(1, detonate(2), fw(5))),
      branch('meltdown_chain', '連鎖溶融', stats(1, self(3), virusAll(2), detonate(1, true))),
    ],
  }),
  card({
    id: 'exhaust_vent', name: '排気ダクト', kind: 'defense', rarity: 'uncommon', affiliation: 'thermal',
    lore: '自分の熱を外へ逃がして守り、その排気を敵全体に浴びせる。',
    l1: stats(1, fw(6), virusAll(1), draw(1)),
    l2: stats(1, fw(8), virusAll(2), draw(1)),
    branches: [
      branch('vent_purge', '排気洗浄', stats(1, fw(10), virusAll(1))),
      branch('vent_cycle', '循環排気', stats(1, fw(6), virusAll(2), later({ draw: 1 }))),
    ],
  }),
  card({
    id: 'fork_bomb', name: 'フォークボム', kind: 'attack', rarity: 'uncommon', affiliation: 'thermal',
    lore: '自分を複製し続けるプログラム。敵1体のウイルスを倍に増やす。',
    l1: stats(1, dmg(3), multiplyVirus(2, 5)),
    l2: stats(1, dmg(4), multiplyVirus(2, 8)),
    branches: [
      branch('fork_storm', '増殖の嵐', stats(1, dmg(2, { all: true }), multiplyVirus(2, 5, true))),
      branch('fork_detonate', '増殖起爆', stats(1, multiplyVirus(2, 6), detonate())),
    ],
  }),
  card({
    id: 'thermal_runaway', name: '熱暴走連鎖', kind: 'attack', rarity: 'rare', affiliation: 'thermal',
    lore: '1台の熱暴走を周りの機器へ次々に飛び火させ、まとめて発症させる。',
    // 広げる量は対象のウイルスの半分(感染拡大コアと同じ)。全部を写すと、敵が多い戦闘で他のコスト2のレアの3倍以上の威力になっていた
    l1: stats(2, virus(4), spread(THERMAL_RUNAWAY_SPREAD_RATIO), detonate(1, true)),
    l2: stats(2, virus(6), spread(THERMAL_RUNAWAY_SPREAD_RATIO), detonate(1, true)),
    branches: [
      branch('runaway_cascade', 'カスケード崩壊', stats(2, virus(6), spread(THERMAL_RUNAWAY_SPREAD_RATIO), detonate(1.5, true))),
      branch('runaway_contain', '制御暴走', stats(1, virus(4), spread(THERMAL_RUNAWAY_SPREAD_RATIO), fw(8))),
      branch('runaway_feedback', '帰還熱', stats(2, virus(5), detonate(1, true), heal(5))),
    ],
  }),
  card({
    id: 'virus_lab', name: 'ウイルス研究所', kind: 'utility', rarity: 'rare', affiliation: 'thermal',
    lore: '戦闘のあいだずっと新しい株を作り続け、敵全体に送り込みながら情報も集める。',
    l1: install(2, persist('turnDraw', 1), persist('turnBurnAll', 1)),
    l2: install(1, persist('turnDraw', 1), persist('turnBurnAll', 1)),
    branches: [
      branch('lab_bsl4', '封じ込め実験室', install(1, persist('turnDraw', 1), persist('turnBlock', 3))),
      branch('lab_weapon', '兵器化研究', install(1, persist('turnBurnAll', 1), persist('turnAttackBonus', 2))),
      branch('lab_open', '公開研究', install(2, persist('turnDraw', 2))),
    ],
  }),
];

export const EXPANSION_CARDS: Record<string, CardDefinition> = cardTable([...BALANCED, ...RED, ...BLUE, ...THERMAL]);
