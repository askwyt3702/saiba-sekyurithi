// キャラの戦略(ビルドの方向)ごとのカード(2026-12 キャラの個性づくりの試作)。
// 企画は docs/deckbattle-character-identity-proposal.md の4章。1つの戦略は「核カード(レア1枚)+支えるカード」で作る。
// 新しい仕組みを使う戦略(ワーム・ロジックボム・脅威ハンティング)は、支えるカードも6枚用意して、核がなくても組めるようにする。
// 説明文は cardKit の部品から作る(数値と説明文がずれないようにするため)。
import {
  ban, beacon, bomb, bombFw, branch, bruteForce, burnout, card, cardTable, chainBombs, consumeWorms, counter, daemonOverseer, decoy, detonate,
  detonateBombs, dmg, doubleNextAttack, draw, drawIfIdentified, fullOutbreak, fuse, fw, heal, hotSwap, install, intrusion,
  jamAll, jamBombed, jamOne, nextAtk, persist, privilegeShield, protocolCharge, protocolOverride, repairDecoy, replicate, retainFw,
  setProtocol, startHunting, stats,
  trace, virusAll, vulnAll, vulnOne, wormEngine, wormScale,
} from './cardKit';
import { TRACE_IDENTIFIED_AT, TRACE_PER_DECOY_HIT } from './hunting';
import { WORM_ENGINE_DRAW_CAP } from './malware';
import type { CardDefinition } from './types';

// ---------- ウイルス工作員:感染爆発(メイン)の核 ----------
const OUTBREAK: CardDefinition[] = [
  card({
    id: 'critical_mass', name: '臨界起爆', kind: 'attack', rarity: 'rare', affiliation: 'thermal',
    lore: '感染を限界までため込んだネットワークを一斉に発症させる。倒れた機器から、残りの機器へ一気に燃え移る。',
    l1: stats(2, detonate(1, true), fullOutbreak()),
    l2: stats(2, virusAll(2), detonate(1, true), fullOutbreak()),
    branches: [
      branch('cm_double', '二重起爆', stats(3, detonate(2, true), fullOutbreak())),
      branch('cm_seed', '連鎖の種', stats(2, virusAll(4), detonate(1, true), fullOutbreak())),
    ],
  }),
];

// ---------- ウイルス工作員:自己増殖ワーム(ウイルスを使わない) ----------
const WORM: CardDefinition[] = [
  card({
    id: 'worm_seed', name: 'ワームの種', kind: 'attack', rarity: 'common', affiliation: 'thermal',
    lore: '侵入した先で自分を複製するプログラムの最初の1匹。仲間が増えるほど食い破る力が強くなる。',
    l1: stats(1, dmg(3), wormScale(1, 'damage', 8), replicate()),
    l2: stats(1, dmg(4), wormScale(1, 'damage', 10), replicate()),
    branches: [
      branch('worm_seed_swarm', '群体', stats(1, dmg(2, { all: true }), wormScale(1, 'damage', 8, true), replicate())),
      branch('worm_seed_fang', '牙', stats(1, dmg(4), wormScale(2, 'damage', 14), replicate())),
    ],
  }),
  card({
    id: 'firewall_worm', name: '防壁ワーム', kind: 'defense', rarity: 'common', affiliation: 'thermal',
    lore: '複製した自分を盾として並べるワーム。数が増えるほど壁が厚くなる。',
    l1: stats(1, fw(3), wormScale(1, 'block', 6), replicate()),
    l2: stats(1, fw(4), wormScale(1, 'block', 8), replicate()),
    branches: [
      branch('fw_worm_thick', '厚い殻', stats(1, fw(5), wormScale(1, 'block', 10), replicate())),
      branch('fw_worm_jam', '攪乱殻', stats(1, fw(3), wormScale(1, 'block', 6), jamOne(1), replicate())),
    ],
  }),
  card({
    id: 'net_scan', name: 'ネットワーク探索', kind: 'utility', rarity: 'common', affiliation: 'thermal', oncePerTurn: true,
    lore: '次に入り込める機器を探して回る小さなワーム。探しながら数を増やす。',
    l1: stats(0, draw(1), replicate()),
    l2: stats(0, draw(1), fw(2), replicate()),
    branches: [
      branch('scan_wide', '広域探索', stats(0, draw(2), replicate())),
      branch('scan_quiet', '静かな探索', stats(0, draw(1), jamOne(1), replicate())),
    ],
  }),
  card({
    id: 'traffic_flood', name: 'トラフィック氾濫', kind: 'utility', rarity: 'uncommon', affiliation: 'thermal',
    lore: '増えたワームが一斉に通信を流し、敵の回線を詰まらせる。',
    l1: stats(1, jamAll(1), wormScale(1, 'block', 6), replicate()),
    l2: stats(1, jamAll(1), wormScale(2, 'block', 10), replicate()),
    branches: [
      branch('flood_expose', '露出', stats(1, jamAll(1), vulnAll(1), replicate())),
      branch('flood_wall', '防波堤', stats(1, jamAll(2), wormScale(1, 'block', 8))),
    ],
  }),
  card({
    id: 'botnet', name: 'ボットネット', kind: 'attack', rarity: 'uncommon', affiliation: 'thermal',
    lore: '乗っ取った機器をまとめて操り、全員で同時に攻撃させる。',
    l1: stats(2, dmg(3, { all: true }), wormScale(2, 'damage', 16, true)),
    l2: stats(2, dmg(4, { all: true }), wormScale(2, 'damage', 20, true)),
    branches: [
      branch('botnet_ddos', '一斉攻撃', stats(2, dmg(3, { all: true }), wormScale(3, 'damage', 24, true))),
      branch('botnet_cnc', '指令サーバー', stats(2, dmg(4, { all: true }), wormScale(2, 'damage', 16, true), replicate())),
    ],
  }),
  card({
    id: 'worm_purge', name: 'ワーム回収', kind: 'attack', rarity: 'uncommon', affiliation: 'thermal',
    lore: '増えすぎたワームを呼び戻し、最後の仕事として敵に体当たりさせる。デッキが詰まったときの掃除にもなる。',
    l1: stats(1, dmg(3), consumeWorms(2, 5)),
    l2: stats(1, dmg(4), consumeWorms(3, 5)),
    branches: [
      branch('purge_heal', '回収・修復', stats(1, dmg(3), consumeWorms(2, 5), heal(3))),
      branch('purge_cycle', '回収・再展開', stats(0, consumeWorms(2, 5), draw(1))),
    ],
  }),
  card({
    id: 'worm_engine', name: 'ワームエンジン', kind: 'utility', rarity: 'rare', affiliation: 'thermal',
    lore: '複製の処理そのものを速くする中枢。ワームが増えるたびに、次の手が回ってくる。',
    l1: install(1, wormEngine(1, WORM_ENGINE_DRAW_CAP)),
    l2: install(0, wormEngine(1, WORM_ENGINE_DRAW_CAP)),
    branches: [
      branch('engine_boot', '高速起動', install(0, wormEngine(1, WORM_ENGINE_DRAW_CAP), draw(2))),
      branch('engine_shell', '装甲エンジン', install(1, wormEngine(1, WORM_ENGINE_DRAW_CAP), persist('turnBlock', 3))),
    ],
  }),
];

// ---------- ウイルス工作員:ロジックボム(ウイルスを使わない) ----------
const LOGIC_BOMB: CardDefinition[] = [
  card({
    id: 'time_bomb', name: '時限爆弾', kind: 'utility', rarity: 'common', affiliation: 'thermal',
    lore: '決まった時刻に動き出すように仕込んだ処理。それまでは何も起きない。',
    l1: stats(1, bomb(12, 3)),
    l2: stats(1, bomb(16, 3)),
    branches: [
      branch('tb_short', '短縮信管', stats(1, bomb(12, 2))),
      branch('tb_heavy', '大型爆薬', stats(1, bomb(24, 4))),
    ],
  }),
  card({
    id: 'fuse_cut', name: '信管短縮', kind: 'utility', rarity: 'common', affiliation: 'thermal', oncePerTurn: true,
    lore: '仕掛けた処理の起動時刻を、こっそり早める。',
    l1: stats(0, fuse(1), draw(1)),
    l2: stats(0, fuse(1), draw(1), fw(2)),
    branches: [
      branch('fuse_all', '一斉短縮', stats(0, fuse(1, true))),
      branch('fuse_deep', '深い切断', stats(0, fuse(2))),
    ],
  }),
  card({
    id: 'trojan_patch', name: '偽装パッチ', kind: 'defense', rarity: 'common', affiliation: 'thermal',
    lore: '守りを固める更新に見せかけて、相手の側に爆弾を置いてくる。',
    l1: stats(1, fw(5), bomb(6, 3)),
    l2: stats(1, fw(6), bomb(8, 3)),
    branches: [
      branch('trojan_wide', '偽装配布', stats(1, fw(5), bomb(5, 3, true))),
      branch('trojan_jam', '偽装通信', stats(1, fw(5), bomb(6, 3), jamOne(1))),
    ],
  }),
  card({
    id: 'countdown_jam', name: '起爆予告', kind: 'defense', rarity: 'common', affiliation: 'thermal',
    lore: '爆弾があることだけを相手に知らせる。慌てた敵の攻撃は狙いが狂う。',
    l1: stats(1, fw(4), jamBombed(1)),
    l2: stats(1, fw(6), jamBombed(1)),
    branches: [
      branch('cdj_panic', '混乱', stats(1, fw(5), jamBombed(2))),
      branch('cdj_bunker', '防爆壁', stats(1, fw(4), bombFw(3, 12))),
    ],
  }),
  card({
    id: 'minefield', name: '地雷原', kind: 'utility', rarity: 'uncommon', affiliation: 'thermal',
    lore: '通り道のあちこちに爆弾を仕込む。どの敵もいずれ踏む。',
    l1: stats(2, bomb(8, 3, true)),
    l2: stats(2, bomb(10, 3, true)),
    branches: [
      branch('mine_dense', '高密度', stats(2, bomb(14, 4, true))),
      branch('mine_jam', '足止め', stats(2, bomb(8, 3, true), jamAll(1))),
    ],
  }),
  card({
    id: 'remote_trigger', name: '遠隔起爆', kind: 'attack', rarity: 'uncommon', affiliation: 'thermal',
    lore: '待ちきれないときは、手元のスイッチで今すぐ起動させる。ただし仕込みどおりの威力は出ない。',
    l1: stats(1, dmg(4), detonateBombs(0.5)),
    l2: stats(1, dmg(5), detonateBombs(0.75)),
    branches: [
      branch('rt_full', '完全起爆', stats(2, detonateBombs(1))),
      branch('rt_chain', '誘爆', stats(1, dmg(4), fuse(1, true))),
    ],
  }),
  card({
    id: 'chain_detonation', name: '連鎖起爆', kind: 'utility', rarity: 'rare', affiliation: 'thermal',
    lore: '1つの爆発を合図に、ほかの爆弾の起動を早める仕掛け。うまく並べると一斉に爆ぜる。',
    l1: install(1, chainBombs()),
    l2: install(0, chainBombs()),
    branches: [
      branch('chain_plant', '連鎖の仕込み', install(1, chainBombs(), bomb(8, 3, true))),
      branch('chain_fast', '起爆加速', install(0, chainBombs(), fuse(1, true))),
    ],
  }),
];

// ---------- ブルー:脅威ハンティング ----------
const HUNTING: CardDefinition[] = [
  card({
    id: 'threat_intel', name: '脅威インテリジェンス', kind: 'utility', rarity: 'rare', affiliation: 'blue',
    lore: 'デコイに残った攻撃の痕跡を集めて照合し、攻撃者を特定する仕組みを動かす。',
    l1: install(1, startHunting(TRACE_PER_DECOY_HIT, TRACE_IDENTIFIED_AT), decoy(5)),
    l2: install(0, startHunting(TRACE_PER_DECOY_HIT, TRACE_IDENTIFIED_AT), decoy(5)),
    branches: [
      branch('intel_sweep', '初動調査', install(0, startHunting(TRACE_PER_DECOY_HIT, TRACE_IDENTIFIED_AT), trace(2, true))),
      branch('intel_lure', '囮監視', install(1, startHunting(TRACE_PER_DECOY_HIT, TRACE_IDENTIFIED_AT), decoy(8))),
    ],
  }),
  card({
    id: 'account_ban', name: 'BAN執行', kind: 'attack', rarity: 'uncommon', affiliation: 'blue',
    lore: '特定した攻撃者のアカウントを止める。集めた証拠が多いほど、深く止められる。',
    l1: stats(2, dmg(11), ban(3)),
    l2: stats(2, dmg(14), ban(3)),
    branches: [
      branch('ban_permanent', '永久凍結', stats(2, dmg(11), ban(4))),
      branch('ban_quick', '即時凍結', stats(1, dmg(7), ban(3))),
    ],
  }),
  card({
    id: 'log_correlation', name: 'ログ相関分析', kind: 'defense', rarity: 'common', affiliation: 'blue',
    lore: 'ばらばらのログを突き合わせ、守りを固めながら攻撃者の足跡をつなげる。',
    l1: stats(1, fw(6), trace(1, true)),
    l2: stats(1, fw(8), trace(1, true)),
    branches: [
      branch('log_deep', '深掘り', stats(1, fw(7), trace(2, true))),
      branch('log_decoy', 'おとり連携', stats(1, fw(4), decoy(5), trace(1, true))),
    ],
  }),
  card({
    id: 'packet_capture', name: 'パケットキャプチャ', kind: 'attack', rarity: 'common', affiliation: 'blue',
    lore: '通信を丸ごと記録しながら反撃する。記録は後で証拠になる。',
    l1: stats(1, dmg(7), trace(2)),
    l2: stats(1, dmg(9), trace(2)),
    branches: [
      branch('capture_full', '全量キャプチャ', stats(1, dmg(7), trace(3))),
      branch('capture_wide', '広域キャプチャ', stats(1, dmg(4, { all: true }), trace(1, true))),
    ],
  }),
  card({
    id: 'ioc_share', name: 'IOC共有', kind: 'utility', rarity: 'common', affiliation: 'blue', oncePerTurn: true,
    lore: '見つけた攻撃の目印(IOC)を仲間と共有する。特定済みの相手がいれば、次の手が早く回る。',
    l1: stats(0, draw(1), drawIfIdentified(1)),
    l2: stats(0, draw(1), drawIfIdentified(1), fw(3)),
    branches: [
      branch('ioc_feed', '脅威フィード', stats(0, draw(1), drawIfIdentified(2))),
      branch('ioc_patch', '即時反映', stats(0, draw(1), drawIfIdentified(1), repairDecoy(3))),
    ],
  }),
  card({
    id: 'tracking_beacon', name: '追跡ビーコン', kind: 'defense', rarity: 'uncommon', affiliation: 'blue',
    lore: 'デコイに目印を仕込む。殴った相手に目印が付き、どこへ逃げても追える。',
    l1: stats(1, fw(5), repairDecoy(3), beacon(3)),
    l2: stats(1, fw(7), repairDecoy(4), beacon(4)),
    branches: [
      branch('beacon_lure', 'おとりビーコン', stats(1, decoy(6), beacon(3))),
      branch('beacon_mesh', '監視網', stats(1, fw(6), repairDecoy(3), beacon(5))),
    ],
  }),
  card({
    id: 'threat_lookup', name: '脅威照会', kind: 'utility', rarity: 'common', affiliation: 'blue',
    lore: '攻撃元を脅威データベースで調べ、弱いところを洗い出す。',
    l1: stats(1, vulnOne(1), draw(1), trace(2)),
    l2: stats(1, vulnOne(2), draw(1), trace(2)),
    branches: [
      branch('lookup_bulk', '一括照会', stats(1, vulnAll(1), draw(1), trace(1, true))),
      branch('lookup_rush', '緊急照会', stats(0, vulnOne(1), trace(2))),
    ],
  }),
];

// ---------- ブルー:要塞FW の核 ----------
const FORTRESS: CardDefinition[] = [
  card({
    id: 'full_defense', name: '完全防御態勢', kind: 'defense', rarity: 'rare', affiliation: 'blue',
    lore: '一度築いた防壁を崩さずに維持する体制。ターンをまたいで壁が積み上がっていく。',
    l1: install(2, fw(5), retainFw(0.5)),
    l2: install(1, fw(5), retainFw(0.5)),
    branches: [
      branch('fd_iron', '鉄壁', install(2, fw(5), retainFw(1))),
      branch('fd_cycle', '防壁循環', install(1, retainFw(0.5), persist('turnBlock', 3))),
    ],
  }),
];

// ---------- レッド:権限昇格の核と道具 ----------
const PRIVILEGE: CardDefinition[] = [
  card({
    id: 'sudo', name: 'sudo', kind: 'utility', rarity: 'common', affiliation: 'red', oncePerTurn: true,
    lore: '管理者の権限で1回だけコマンドを通す。権限を一気に押し上げる。',
    l1: stats(0, intrusion(2)),
    l2: stats(0, intrusion(2), draw(1)),
    branches: [
      branch('sudo_su', 'su -', stats(0, intrusion(3))),
      branch('sudo_guard', 'sudo -k', stats(0, intrusion(2), fw(3))),
    ],
  }),
  card({
    id: 'log_wipe', name: '痕跡消去', kind: 'defense', rarity: 'common', affiliation: 'red',
    lore: '侵入の記録を消して、見つかっても気づかれないようにする。',
    l1: stats(1, fw(6), privilegeShield()),
    l2: stats(1, fw(8), privilegeShield()),
    branches: [
      branch('wipe_full', '完全消去', stats(1, fw(6), privilegeShield(), draw(1))),
      branch('wipe_quick', '高速消去', stats(0, fw(4), privilegeShield())),
    ],
  }),
  card({
    id: 'brute_force', name: 'ブルートフォース', kind: 'utility', rarity: 'rare', affiliation: 'red',
    lore: 'あらゆる組み合わせを総当たりで試す。手数を重ねるほど、権限の扉が早く開く。',
    // 2026-12-10(カード調整 Phase 3):Lv1 1EN→0EN
    l1: stats(0, bruteForce()),
    l2: stats(0, bruteForce()),
    branches: [
      branch('bf_dictionary', '辞書攻撃', stats(0, bruteForce(), draw(2))),
      branch('bf_parallel', '並列試行', stats(1, bruteForce(), draw(1), nextAtk(3))),
    ],
  }),
  card({
    id: 'kernel_takeover', name: 'カーネル権限奪取', kind: 'attack', rarity: 'rare', affiliation: 'red',
    lore: 'OS の中心を乗っ取る。root を握っていれば、次の一撃はすべての守りを越える。',
    l1: stats(1, dmg(6), doubleNextAttack('root')),
    l2: stats(1, dmg(8), doubleNextAttack('root')),
    branches: [
      branch('kt_admin', '権限の横取り', stats(1, dmg(6), doubleNextAttack('admin'))),
      // 2026-12-10(カード調整 Phase 3):2EN→1EN。指示書は「SSRF内部プロキシ侵入の奪取打撃」だったが、奪取打撃はこのカードの進化先。Phase 3.1 でこの実装を正式採用
      branch('kt_strike', '奪取打撃', stats(1, dmg(12), doubleNextAttack('root'))),
    ],
  }),
  card({
    id: 'line_burnout', name: '回線焼却', kind: 'utility', rarity: 'rare', affiliation: 'red',
    lore: '自分の回線を焼き切る覚悟で出力を上げる。削った分だけ、次の一撃が重くなる。',
    l1: install(1, burnout(2)),
    l2: install(0, burnout(2)),
    branches: [
      branch('burnout_max', '臨界焼却', install(1, burnout(3))),
      branch('burnout_cool', '焼却と冷却', install(0, burnout(2), heal(4))),
    ],
  }),
];

// ---------- 標準侵入者:プロトコル切替(protocol.ts)----------
// 核:オーバーライド(攻撃モードに居座る)・デーモン統括(解析モードに居座る)・ホットスワップ(切り替え連打)。
// 支えるカードは「先にモードを切り替えてから効く」カード。自由な切り替え(1ターン1回)とは別に切り替えられる。
const PROTOCOL: CardDefinition[] = [
  card({
    id: 'protocol_override', name: 'オーバーライド', kind: 'utility', rarity: 'rare', affiliation: 'balanced',
    lore: '安全装置を書き換えて、攻撃用の通信に帯域を全部回す。切り替えずに殴り続けるほど強い。',
    l1: install(1, protocolOverride()),
    l2: install(0, protocolOverride()),
    branches: [
      branch('override_force', '強制オーバーライド', install(0, setProtocol('attack'), protocolOverride(), nextAtk(3))),
      branch('override_guard', '装甲オーバーライド', install(1, protocolOverride(), fw(8))),
    ],
  }),
  card({
    id: 'daemon_overseer', name: 'デーモン統括', kind: 'utility', rarity: 'rare', affiliation: 'balanced',
    lore: '裏で動く常駐プログラムをまとめて監視し、空いた処理時間でもう一周回す。',
    // カード調整 Phase 2(2026-12-10、docs/deckbattle-standard-adjustment-log.md):即時FWを追加(5 / 8 / 統括起動5 / 統括キャッシュ8)。即時FWは「毎ターン」ではないので2倍にならない
    l1: install(1, fw(5), daemonOverseer()),
    l2: install(1, fw(8), daemonOverseer(), persist('turnBlock', 2)),
    branches: [
      branch('overseer_boot', '統括起動', install(0, setProtocol('recon'), fw(5), daemonOverseer())),
      branch('overseer_cache', '統括キャッシュ', install(1, fw(8), daemonOverseer(), persist('turnDraw', 1))),
    ],
  }),
  card({
    id: 'hot_swap', name: 'ホットスワップ', kind: 'utility', rarity: 'rare', affiliation: 'balanced',
    lore: '動かしたまま部品を差し替える。差し替えるたびに新しい情報が流れ込んでくる。',
    l1: install(1, hotSwap(1)),
    l2: install(1, hotSwap(1), protocolCharge(1)),
    branches: [
      branch('hot_swap_light', '軽量スワップ', install(0, hotSwap(1))),
      branch('hot_swap_dual', '二重スワップ', install(2, hotSwap(2))),
    ],
  }),
  card({
    id: 'strike_protocol', name: '強襲プロトコル', kind: 'attack', rarity: 'common', affiliation: 'balanced',
    lore: '攻撃用の設定に切り替えながら、そのまま最初の一撃を打ち込む。',
    l1: stats(1, setProtocol('attack'), dmg(5)),
    l2: stats(1, setProtocol('attack'), dmg(7)),
    branches: [
      branch('strike_protocol_wide', '広域強襲', stats(1, setProtocol('attack'), dmg(4, { all: true }))),
      branch('strike_protocol_relink', '強襲と再接続', stats(1, setProtocol('attack'), dmg(5), protocolCharge(1))),
    ],
  }),
  card({
    id: 'shield_protocol', name: '防壁プロトコル', kind: 'defense', rarity: 'common', affiliation: 'balanced',
    lore: '守りの設定に切り替えて、すぐに壁を立てる。',
    l1: stats(1, setProtocol('defense'), fw(5)),
    l2: stats(1, setProtocol('defense'), fw(7)),
    branches: [
      branch('shield_protocol_trap', '反撃防壁', stats(1, setProtocol('defense'), fw(5), counter(4))),
      branch('shield_protocol_relink', '防壁と再接続', stats(1, setProtocol('defense'), fw(5), protocolCharge(1))),
    ],
  }),
  card({
    id: 'scan_protocol', name: '解析プロトコル', kind: 'utility', rarity: 'common', affiliation: 'balanced',
    lore: '解析用の設定に切り替えて、相手の動きを見ながら身を守る。',
    l1: stats(0, setProtocol('recon'), fw(3)),
    l2: stats(0, setProtocol('recon'), fw(5)),
    branches: [
      branch('scan_protocol_deep', '深層解析', stats(0, setProtocol('recon'), draw(1))),
      branch('scan_protocol_relink', '解析と再接続', stats(0, setProtocol('recon'), protocolCharge(1))),
    ],
  }),
  card({
    id: 'protocol_renegotiate', name: '再ネゴシエーション', kind: 'utility', rarity: 'uncommon', affiliation: 'balanced', oncePerTurn: true,
    lore: '通信の取り決めをその場でやり直す。何度でも設定を変えられるようになる。',
    l1: stats(0, protocolCharge(1), draw(1)),
    l2: stats(0, protocolCharge(2), draw(1)),
    branches: [
      branch('renegotiate_guard', '守りの再交渉', stats(0, protocolCharge(1), fw(5))),
      branch('renegotiate_scan', '探りの再交渉', stats(0, protocolCharge(1), draw(2))),
    ],
  }),
];

export const STRATEGY_CARDS: Record<string, CardDefinition> = cardTable([
  ...OUTBREAK, ...WORM, ...LOGIC_BOMB, ...HUNTING, ...FORTRESS, ...PRIVILEGE, ...PROTOCOL,
]);
