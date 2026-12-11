import type { CardDefinition, CardEffect, CardStats } from './types';

type Target = 'single' | 'all';

const stats = (cost: number, text: string, ...effects: CardEffect[]): CardStats => ({ cost, text, effects });
const branch = (id: string, name: string, data: CardStats) => ({ id, name, ...data });
const hit = (amount: number, hits = 1, target: Target = 'single', pierce = false): CardEffect =>
  ({ type: 'damage', amount, hits, target, pierce });
const combo = (attacks: number, amount: number, target: Target = 'single'): CardEffect =>
  ({ type: 'bonusAfterAttacks', attacks, amount, target });
const priv = (tier: 'admin' | 'root', amount: number, target: Target = 'single'): CardEffect =>
  ({ type: 'bonusAtPrivilege', tier, amount, target });
const heat = (amount: number, result: 'damage' | 'block', multiplier = 1, target: Target = 'single'): CardEffect =>
  ({ type: 'consumeHeat', amount, result, multiplier, target });
const fw = (amount: number): CardEffect => ({ type: 'block', amount });
const draw = (amount: number): CardEffect => ({ type: 'draw', amount });
const energy = (amount: number): CardEffect => ({ type: 'energy', amount });
const self = (amount: number): CardEffect => ({ type: 'selfDamage', amount });
const heal = (amount: number): CardEffect => ({ type: 'heal', amount });
const burn = (amount: number): CardEffect => ({ type: 'burn', amount });
const burnAll = (amount: number): CardEffect => ({ type: 'burnAll', amount });
const jam = (amount: number): CardEffect => ({ type: 'targetJam', amount });
const vuln = (amount: number): CardEffect => ({ type: 'targetVulnerable', amount });
const counter = (amount: number): CardEffect => ({ type: 'retaliate', amount });
const discount = (amount: number): CardEffect => ({ type: 'nextCardDiscount', amount });
const atk = (amount: number): CardEffect => ({ type: 'nextAttackBonus', amount });
const bash = (multiplier: number, target: Target = 'single', cap?: number): CardEffect =>
  ({ type: 'shieldBash', multiplier, target, cap });
const recover: CardEffect = { type: 'recoverDiscard', amount: 1 };
const debuffed = (amount: number, target: Target = 'single'): CardEffect => ({ type: 'bonusIfDebuffed', amount, target });
const discardScale = (perCard: number, result: 'damage' | 'block', target: Target, cap: number): CardEffect =>
  ({ type: 'discardScale', perCard, result, target, cap });
const reflect = (ratio: number, cap: number): CardEffect => ({ type: 'blockToRetaliate', ratio, cap });
const later = (next: { block?: number; draw?: number }): CardEffect => ({ type: 'nextTurn', ...next });
/** 退避プロトコル:防御モードなら次のターン開始時に FW5(カード調整 Phase 2) */
const fallbackGuard: CardEffect = { type: 'ifProtocol', mode: 'defense', effects: [later({ block: 5 })] };
const repairDecoy = (amount: number): CardEffect => ({ type: 'repairDecoy', amount });
const jamAll = (amount: number): CardEffect => ({ type: 'jam', amount });

export const OPERATOR_CARDS: Record<string, CardDefinition> = {
  route_switch: {
    id: 'route_switch', affiliation: 'balanced', kind: 'attack', rarity: 'common',
    name: "経路切替", lore: "通信路を切り替え、攻撃と防御を同時に行う。",
    levels: {
      1: stats(1, "5ダメージ＋FW4。", hit(5), fw(4)),
      2: stats(1, "7ダメージ＋FW6。", hit(7), fw(6)),
    },
    branches: [
      branch('route_switch_shortcut', "短絡経路", stats(1, "10ダメージ＋1枚引く。", hit(10), draw(1))),
      branch('route_switch_fallback', "待避経路", stats(1, "7ダメージ＋FW10。", hit(7), fw(10))),
    ],
  },
  buffer_restore: {
    id: 'buffer_restore', affiliation: 'balanced', kind: 'utility', rarity: 'common',
    name: "バッファ復元", lore: "直前に使ったカードを再利用する。",
    // カード調整 Phase 2(2026-12-10、docs/deckbattle-standard-adjustment-log.md):基本FW 0→3、3→6、保護付き復元 7→10(深層復元は変えない。1ターン1回は phase2Cards.ts)
    levels: {
      1: stats(1, "捨て札の最後の使用可能カード1枚を戻し、FW3。", recover, fw(3)),
      2: stats(1, "捨て札の最後の使用可能カード1枚を戻し、FW6。", recover, fw(6)),
    },
    branches: [
      branch('buffer_restore_deep', "深層復元", stats(1, "捨て札の最後の使用可能カード2枚を手札へ戻す。", { type: 'recoverDiscard', amount: 2 })),
      branch('buffer_restore_secure', "保護付き復元", stats(1, "捨て札の最後の使用可能カード1枚を戻し、FW10。", recover, fw(10))),
    ],
  },
  burst_budget: {
    id: 'burst_budget', affiliation: 'balanced', kind: 'utility', rarity: 'uncommon',
    // 消去(cardKeywords.ts)を付けたので、1ターン1回の制限をなくし、帯域を+1した(2026-12-09)
    name: "帯域の前借り", lore: "予備帯域を取り出し、次の操作に回す。",
    levels: {
      1: stats(1, "帯域+3。", energy(3)),
      2: stats(1, "帯域+3、FW3。", energy(3), fw(3)),
    },
    branches: [
      branch('burst_budget_brief', "瞬間増速", stats(1, "HPを2払い、帯域+4。", self(2), energy(4))),
      branch('burst_budget_buffered', "緩衝増速", stats(1, "帯域+3、FW7。", energy(3), fw(7))),
    ],
  },
  checkpoint_buffer: {
    id: 'checkpoint_buffer', affiliation: 'balanced', kind: 'defense', rarity: 'common',
    name: "中継バッファ", lore: "防御用の通信を中継点にためておき、次のターンまで持ち越す。",
    levels: {
      1: stats(1, "FW4＋次のターン開始時にFW4。", fw(4), later({ block: 4 })),
      2: stats(1, "FW5＋次のターン開始時にFW6。", fw(5), later({ block: 6 })),
    },
    branches: [
      branch('checkpoint_buffer_wide', "広域バッファ", stats(1, "FW4＋次のターン開始時に2枚引く。", fw(4), later({ draw: 2 }))),
      branch('checkpoint_buffer_lock', "固定バッファ", stats(1, "FW8＋次のターン開始時にFW8。", fw(8), later({ block: 8 }))),
    ],
  },
  adaptive_packet: {
    id: 'adaptive_packet', affiliation: 'balanced', kind: 'attack', rarity: 'uncommon',
    name: "可変パケット", lore: "使い終えた通信を組み直して、捨て札が多いほど大きなパケットにする。",
    levels: {
      1: stats(1, "4ダメージ＋捨て札1枚につき1ダメージ(最大10)。", hit(4), discardScale(1, 'damage', 'single', 10)),
      2: stats(1, "5ダメージ＋捨て札1枚につき1ダメージ(最大14)。", hit(5), discardScale(1, 'damage', 'single', 14)),
    },
    branches: [
      branch('adaptive_packet_spread', "分配パケット", stats(1, "敵全体に3ダメージ＋捨て札1枚につき敵全体に1ダメージ(最大10)。", hit(3, 1, 'all'), discardScale(1, 'damage', 'all', 10))),
      branch('adaptive_packet_cache', "キャッシュ射出", stats(1, "5ダメージ＋捨て札1枚につき1ダメージとFW1(各最大12)。", hit(5), discardScale(1, 'damage', 'single', 12), discardScale(1, 'block', 'single', 12))),
    ],
  },
  fallback_protocol: {
    id: 'fallback_protocol', affiliation: 'balanced', kind: 'defense', rarity: 'rare',
    name: "退避プロトコル", lore: "防御を固め、次に使うカードへ帯域を回す。",
    // カード調整 Phase 2(2026-12-10、docs/deckbattle-standard-adjustment-log.md):FW 11→15、15→19、連続切替 15→22、退避回収 18→25。全段階に「防御モードなら次のターン開始時にFW5」
    levels: {
      1: stats(2, "FW15＋次のカード−1EN。防御モードなら:次のターン開始時にFW5。", fw(15), discount(1), fallbackGuard),
      2: stats(2, "FW19＋次のカード−1EN。防御モードなら:次のターン開始時にFW5。", fw(19), discount(1), fallbackGuard),
    },
    branches: [
      branch('fallback_protocol_cascade', "連続切替", stats(2, "FW22＋次のカード−2EN。防御モードなら:次のターン開始時にFW5。", fw(22), discount(2), fallbackGuard)),
      branch('fallback_protocol_reclaim', "退避回収", stats(2, "FW25＋捨て札の最後の使用可能カード1枚を戻す。防御モードなら:次のターン開始時にFW5。", fw(25), recover, fallbackGuard)),
    ],
  },
  rapid_entry: {
    id: 'rapid_entry', affiliation: 'red', kind: 'attack', rarity: 'common',
    // 揮発(cardKeywords.ts)を付けたぶん、1ヒットの威力を+1した(2026-12-09)
    name: "先制連射", lore: "安いが単独では威力が低い。攻撃強化と組み合わせる。",
    levels: {
      1: stats(0, "2ダメージを2回。", hit(2, 2)),
      2: stats(0, "3ダメージを2回。", hit(3, 2)),
    },
    branches: [
      branch('rapid_entry_triple', "三連先制", stats(0, "3ダメージを3回。", hit(3, 3))),
      // 先制突破だけは揮発を付けない(2026-12-10、カード調整 Phase 3。cardKeywords.ts の except)
      branch('rapid_entry_breach', "先制突破", stats(1, "FW貫通6ダメージを2回。", hit(6, 2, 'single', true))),
    ],
  },
  expose_route: {
    id: 'expose_route', affiliation: 'red', kind: 'attack', rarity: 'common',
    name: "弱点照準", lore: "先に敵の装甲の弱点を狙い、後続の攻撃に備える。",
    levels: {
      // 2026-12-10(カード調整 Phase 3):脆弱 1T→2T、照準保持 5→7・脆弱3T、即応照準 3→5
      1: stats(1, "脆弱2Tを付け、3ダメージ。", vuln(2), hit(3)),
      2: stats(1, "脆弱2Tを付け、5ダメージ。", vuln(2), hit(5)),
    },
    branches: [
      branch('expose_route_persist', "照準保持", stats(1, "脆弱3Tを付け、7ダメージ。", vuln(3), hit(7))),
      branch('expose_route_instant', "即応照準", stats(0, "脆弱1Tを付け、5ダメージ。", vuln(1), hit(5))),
    ],
  },
  chain_finisher: {
    id: 'chain_finisher', affiliation: 'red', kind: 'attack', rarity: 'uncommon',
    name: "連撃フィニッシュ", lore: "管理者権限を取ったあとに、奪った権限で追撃する。",
    levels: {
      1: stats(1, "4ダメージ。admin#以上なら追加7。", hit(4), priv('admin', 7)),
      2: stats(1, "6ダメージ。admin#以上なら追加9。", hit(6), priv('admin', 9)),
    },
    branches: [
      branch('chain_finisher_quick', "即時追撃", stats(1, "6ダメージ。攻撃カード1枚以上で追加9。", hit(6), combo(1, 9))),
      branch('chain_finisher_heavy', "追撃圧縮", stats(1, "8ダメージ。root#なら追加14。", hit(8), priv('root', 14))),
    ],
  },
  target_queue: {
    id: 'target_queue', affiliation: 'red', kind: 'utility', rarity: 'common',
    name: "照準キュー", lore: "防御を張りながら、このターンの最初の連撃に備える。",
    levels: {
      1: stats(1, "FW4、次の攻撃+2、1枚引く。", fw(4), atk(2), draw(1)),
      2: stats(1, "FW6、次の攻撃+3、1枚引く。", fw(6), atk(3), draw(1)),
    },
    branches: [
      branch('target_queue_quick', "即応キュー", stats(1, "FW8、次の攻撃+3、2枚引く。", fw(8), atk(3), draw(2))),
      // 2026-12-10(カード調整 Phase 3):次の攻撃 +5→+8
      branch('target_queue_precise', "高出力キュー", stats(1, "FW4、次の攻撃+8、1枚引く。", fw(4), atk(8), draw(1))),
    ],
  },
  crossfire: {
    id: 'crossfire', affiliation: 'red', kind: 'attack', rarity: 'uncommon',
    name: "交差射撃", lore: "弱った標的に射線を集め、状態異常の敵ほど深く撃ち抜く。",
    levels: {
      1: stats(1, "敵全体に2ダメージを2回(状態異常の敵にはさらに+4)。", hit(2, 2, 'all'), debuffed(4, 'all')),
      2: stats(1, "敵全体に3ダメージを2回(状態異常の敵にはさらに+5)。", hit(3, 2, 'all'), debuffed(5, 'all')),
    },
    branches: [
      branch('crossfire_spread', "散開射撃", stats(1, "敵全体に2ダメージを3回(状態異常の敵にはさらに+5)。", hit(2, 3, 'all'), debuffed(5, 'all'))),
      // 2026-12-10(カード調整 Phase 3):2EN→1EN
      branch('crossfire_pierce', "貫通射線", stats(1, "敵全体にFW貫通5ダメージを2回。", hit(5, 2, 'all', true))),
    ],
  },
  breach_window: {
    id: 'breach_window', affiliation: 'red', kind: 'attack', rarity: 'rare',
    name: "突破の窓", lore: "root権限を取った瞬間だけ開く窓から、重い一撃を通す。",
    levels: {
      // 2026-12-10(カード調整 Phase 3):14→18、18→22
      1: stats(2, "18ダメージ。root#なら追加8。", hit(18), priv('root', 8)),
      2: stats(2, "22ダメージ。root#なら追加10。", hit(22), priv('root', 10)),
    },
    branches: [
      branch('breach_window_solo', "単独突破", stats(2, "FW貫通26ダメージ。", hit(26, 1, 'single', true))),
      branch('breach_window_sync', "連携突破", stats(2, "16ダメージ。root#なら敵全体に追加10。", hit(16), priv('root', 10, 'all'))),
    ],
  },
  mirror_wall: {
    id: 'mirror_wall', affiliation: 'blue', kind: 'defense', rarity: 'common',
    name: "反射障壁", lore: "防壁を張り直し、傷ついたおとりの盾も修理する。",
    levels: {
      1: stats(1, "FW5＋デコイのHPを3回復。", fw(5), repairDecoy(3)),
      2: stats(1, "FW7＋デコイのHPを4回復。", fw(7), repairDecoy(4)),
    },
    branches: [
      branch('mirror_wall_plate', "強化反射板", stats(1, "FW10＋反撃3。", fw(10), counter(3))),
      branch('mirror_wall_spike', "反射棘", stats(1, "FW4＋今のFWと同じ値を反撃に加える(最大12)。", fw(4), reflect(1, 12))),
    ],
  },
  shield_lance: {
    id: 'shield_lance', affiliation: 'blue', kind: 'attack', rarity: 'common',
    name: "防壁ランス", lore: "防御を積んだ後に撃つと有効。",
    levels: {
      1: stats(0, "現在のFWの半分のダメージ（最大8）。", bash(.5, 'single', 8)),
      2: stats(0, "現在のFWの半分のダメージ（最大12）。", bash(.5, 'single', 12)),
    },
    branches: [
      branch('shield_lance_sharp', "尖鋭防壁", stats(1, "現在のFWの1.2倍のダメージ。", bash(1.2))),
      branch('shield_lance_sweep', "防壁掃射", stats(0, "敵全体に現在のFWの半分のダメージ（各敵最大10）。", bash(.5, 'all', 10))),
    ],
  },
  isolation_field: {
    id: 'isolation_field', affiliation: 'blue', kind: 'defense', rarity: 'uncommon',
    name: "隔離フィールド", lore: "敵1体の攻撃を弱め、残る攻撃にFWで備える。",
    levels: {
      1: stats(1, "敵1体にジャミング1T＋FW8。", jam(1), fw(8)),
      2: stats(1, "敵1体にジャミング1T＋FW11。", jam(1), fw(11)),
    },
    branches: [
      branch('isolation_field_wired', "長期隔離", stats(1, "敵1体にジャミング2T＋FW12。", jam(2), fw(12))),
      branch('isolation_field_shield', "多層隔離", stats(1, "敵1体にジャミング1T＋FW16。", jam(1), fw(16))),
    ],
  },
  recovery_wall: {
    id: 'recovery_wall', affiliation: 'blue', kind: 'defense', rarity: 'common',
    name: "復旧防壁", lore: "攻撃を受けた後に回線を立て直す。",
    levels: {
      1: stats(2, "FW14＋HP4回復。", fw(14), heal(4)),
      2: stats(2, "FW18＋HP5回復。", fw(18), heal(5)),
    },
    branches: [
      branch('recovery_wall_triage', "応急防壁", stats(2, "FW16＋HP8回復。", fw(16), heal(8))),
      branch('recovery_wall_brace', "固着防壁", stats(2, "FW25＋HP4回復。", fw(25), heal(4))),
    ],
  },
  counter_signal: {
    id: 'counter_signal', affiliation: 'blue', kind: 'utility', rarity: 'uncommon',
    name: "反撃信号", lore: "FWを追加するより、次の被攻撃への反撃に特化する。",
    levels: {
      1: stats(1, "反撃5＋1枚引く。", counter(5), draw(1)),
      2: stats(1, "反撃7＋1枚引く。", counter(7), draw(1)),
    },
    branches: [
      branch('counter_signal_echo', "反響信号", stats(1, "反撃11＋1枚引く。", counter(11), draw(1))),
      branch('counter_signal_relay', "中継信号", stats(1, "反撃7＋2枚引く。", counter(7), draw(2))),
    ],
  },
  siege_plate: {
    id: 'siege_plate', affiliation: 'blue', kind: 'defense', rarity: 'rare',
    name: "攻城装甲", lore: "厚い装甲で攻撃を受け止め、敵全体の通信を鈍らせる。",
    levels: {
      1: stats(2, "FW12＋反撃7＋敵全体にジャミング1T。", fw(12), counter(7), jamAll(1)),
      2: stats(2, "FW16＋反撃9＋敵全体にジャミング1T。", fw(16), counter(9), jamAll(1)),
    },
    branches: [
      branch('siege_plate_fortify', "固定装甲", stats(2, "FW20＋反撃7＋次のターン開始時にFW8。", fw(20), counter(7), later({ block: 8 }))),
      branch('siege_plate_riposte', "迎撃装甲", stats(2, "FW15＋反撃15。", fw(15), counter(15))),
    ],
  },
  heat_sink: {
    id: 'heat_sink', affiliation: 'thermal', kind: 'defense', rarity: 'common',
    name: "放熱器", lore: "敵のウイルスが出す熱を利用して、防御を組み立てる。",
    levels: {
      1: stats(1, "FW3。敵1体のウイルスの量(最大3)だけFWを得る。ウイルスは減らない。", fw(3), heat(3, 'block')),
      2: stats(1, "FW4。敵1体のウイルスの量(最大4)だけFWを得る。ウイルスは減らない。", fw(4), heat(4, 'block')),
    },
    branches: [
      branch('heat_sink_dense', "高密度放熱", stats(1, "FW4。敵1体のウイルスの量(最大4)の2倍のFWを得る。ウイルスは減らない。", fw(4), heat(4, 'block', 2))),
      branch('heat_sink_cool', "冷却隔離", stats(1, "FW4。敵1体のウイルスの量(最大4)だけFWを得て、ジャミング1T。ウイルスは減らない。", fw(4), heat(4, 'block'), jam(1))),
    ],
  },
  ember_tag: {
    id: 'ember_tag', affiliation: 'thermal', kind: 'utility', rarity: 'common',
    name: "蓄熱マーカー", lore: "直接ダメージを出さず、起爆の準備をする。",
    levels: {
      1: stats(1, "敵1体にウイルス4。", burn(4)),
      2: stats(1, "敵1体にウイルス6。", burn(6)),
    },
    branches: [
      branch('ember_tag_violet', "高温マーカー", stats(1, "敵1体にウイルス9。", burn(9))),
      branch('ember_tag_tagged', "弱点マーカー", stats(1, "敵1体にウイルス6＋脆弱1T。", burn(6), vuln(1))),
    ],
  },
  thermal_siphon: {
    id: 'thermal_siphon', affiliation: 'thermal', kind: 'attack', rarity: 'uncommon',
    name: "熱量吸引", lore: "蓄積したウイルスを一撃へ変換する。",
    levels: {
      1: stats(1, "敵1体にウイルス3を付与してから、ウイルスを最大4消費し、消費の2倍のFW貫通ダメージ。", burn(3), heat(4, 'damage', 2)),
      2: stats(1, "敵1体にウイルス4を付与してから、ウイルスを最大6消費し、消費の2倍のFW貫通ダメージ。", burn(4), heat(6, 'damage', 2)),
    },
    branches: [
      branch('thermal_siphon_press', "圧縮放出", stats(1, "敵1体にウイルス3を付与してから、ウイルスを最大5消費し、消費の3倍のFW貫通ダメージ。", burn(3), heat(5, 'damage', 3))),
      branch('thermal_siphon_blind', "目くらまし放出", stats(1, "敵1体にウイルス4を付与してから、ウイルスを最大6消費し、消費の2倍のFW貫通ダメージ＋ジャミング1T。", burn(4), heat(6, 'damage', 2), jam(1))),
    ],
  },
  clock_haze: {
    id: 'clock_haze', affiliation: 'thermal', kind: 'utility', rarity: 'common',
    name: "クロック霞", lore: "ウイルスを積みながら、直近の攻撃の威力を落とす。",
    levels: {
      1: stats(1, "敵1体にウイルス2＋ジャミング1T。", burn(2), jam(1)),
      2: stats(1, "敵1体にウイルス3＋ジャミング2T。", burn(3), jam(2)),
    },
    branches: [
      branch('clock_haze_stall', "遅延クロック", stats(1, "敵1体にウイルス4＋ジャミング3T。", burn(4), jam(3))),
      branch('clock_haze_scorch', "焼損クロック", stats(1, "敵1体にウイルス7＋ジャミング1T。", burn(7), jam(1))),
    ],
  },
  heat_exchange: {
    id: 'heat_exchange', affiliation: 'thermal', kind: 'utility', rarity: 'uncommon',
    name: "熱交換回線", lore: "回線の熱を相手側へ逃がし、敵の処理を鈍らせながら守りを固める。",
    levels: {
      1: stats(1, "敵1体にジャミング1T＋FW4＋1枚引く。", jam(1), fw(4), draw(1)),
      2: stats(1, "敵1体にジャミング1T＋FW6＋1枚引く。", jam(1), fw(6), draw(1)),
    },
    branches: [
      branch('heat_exchange_refresh', "更新回線", stats(1, "敵1体にジャミング1T＋FW4＋2枚引く。", jam(1), fw(4), draw(2))),
      branch('heat_exchange_skin', "耐熱回線", stats(1, "敵1体にジャミング2T＋FW8。", jam(2), fw(8))),
    ],
  },
  thermal_front: {
    id: 'thermal_front', affiliation: 'thermal', kind: 'attack', rarity: 'rare',
    name: "熱波前線", lore: "複数の敵に蓄えた熱をまとめて使う。",
    levels: {
      1: stats(2, "敵全体に6ダメージ＋ウイルス3。各敵のウイルスを最大4消費し、消費の2倍のFW貫通ダメージ。", hit(6, 1, 'all'), burnAll(3), heat(4, 'damage', 2, 'all')),
      2: stats(2, "敵全体に8ダメージ＋ウイルス4。各敵のウイルスを最大5消費し、消費の2倍のFW貫通ダメージ。", hit(8, 1, 'all'), burnAll(4), heat(5, 'damage', 2, 'all')),
    },
    branches: [
      branch('thermal_front_flash', "飽和熱波", stats(2, "敵全体に8ダメージ＋ウイルス4。各敵のウイルスを最大5消費し、消費の3倍のFW貫通ダメージ。", hit(8, 1, 'all'), burnAll(4), heat(5, 'damage', 3, 'all'))),
      branch('thermal_front_blanket', "遮熱前線", stats(2, "敵全体に8ダメージ＋ウイルス3。各敵のウイルスの量(最大5)だけFWを得る。ウイルスは減らない。", hit(8, 1, 'all'), burnAll(3), heat(5, 'block', 1, 'all'))),
    ],
  },
};
