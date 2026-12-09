// 共通カード(どのオペレーターでも入手できるカード)をすべてここにまとめる。
// ID はセーブデータ(中断データ・カード基地)の照合に使うので、変えたり消したりしない。
import {
  afterAttacks, branch, card, cardTable, cleanse, clearBuff, custom, discount, dmg, draw, execute, fw, guard, heal, install,
  jam, jamAll, later, nextAtk, persist, repeatNext, stats, steal, vuln, vulnAll, vulnOne,
} from './cardKit';
import type { CardDefinition } from './types';

const BASE_COMMON_CARDS: Record<string, CardDefinition> = {
  purge_protocol: {
    id: 'purge_protocol', affiliation: 'common', kind: 'utility', rarity: 'uncommon', name: '浄化プロトコル',
    lore: '異常な処理を洗い出して止め、止めた分だけ次の手を探す余裕を作る。',
    levels: {
      1: { cost: 1, effects: [{ type: 'draw', amount: 1 }, { type: 'cleanse', amount: 2, drawPer: 1 }], text: '1枚引く＋デバフを2種類浄化(1種類ごとに1枚引く)。' },
      2: { cost: 0, effects: [{ type: 'draw', amount: 1 }, { type: 'cleanse', amount: 2, drawPer: 1 }], text: '1枚引く＋デバフを2種類浄化(1種類ごとに1枚引く)。' },
    },
    branches: [
      { id: 'purge_protocol_fast', name: '浄化プロトコル・緊急', cost: 0, effects: [{ type: 'draw', amount: 2 }, { type: 'cleanse', amount: 9, drawPer: 1 }], text: '2枚引く＋デバフを全部浄化(1種類ごとに1枚引く)。' },
      { id: 'purge_protocol_shield', name: '浄化プロトコル・堅牢', cost: 1, effects: [{ type: 'draw', amount: 1 }, { type: 'cleanse', amount: 9, blockPer: 5 }], text: '1枚引く＋デバフを全部浄化(1種類ごとにFW5)。' },
    ],
  },
  security_patch: {
    id: 'security_patch', affiliation: 'common', kind: 'utility', rarity: 'uncommon', name: 'セキュリティパッチ',
    lore: '既知の弱点を先にふさいでおき、次に来る妨害を受け流す。',
    levels: {
      1: { cost: 1, effects: [{ type: 'statusGuard', amount: 1 }, { type: 'draw', amount: 1 }], text: '次のデバフを1回防ぐ＋1枚引く。' },
      2: { cost: 1, effects: [{ type: 'statusGuard', amount: 2 }, { type: 'draw', amount: 1 }], text: '次のデバフを2回防ぐ＋1枚引く。' },
    },
    branches: [
      { id: 'security_patch_fast', name: 'セキュリティパッチ・緊急', cost: 0, effects: [{ type: 'statusGuard', amount: 2 }, { type: 'nextCardDiscount', amount: 1 }], text: '次のデバフを2回防ぐ＋次のカード−1EN。' },
      { id: 'security_patch_shield', name: 'セキュリティパッチ・堅牢', cost: 1, effects: [{ type: 'statusGuard', amount: 2 }, { type: 'block', amount: 8 }], text: '次のデバフを2回防ぐ＋FW8。' },
    ],
  },
  emergency_reboot: {
    id: 'emergency_reboot', affiliation: 'common', kind: 'defense', rarity: 'uncommon', name: '緊急再起動',
    lore: '汚染された状態を捨てて再起動し、防御を張り直す。',
    levels: {
      1: { cost: 1, effects: [{ type: 'cleanse', amount: 1 }, { type: 'block', amount: 5 }], text: 'デバフを1種類浄化＋FW5。' },
      2: { cost: 1, effects: [{ type: 'cleanse', amount: 2 }, { type: 'block', amount: 7 }], text: 'デバフを2種類浄化＋FW7。' },
    },
    branches: [
      { id: 'emergency_reboot_fast', name: '緊急再起動・緊急', cost: 1, effects: [{ type: 'cleanse', amount: 2 }, { type: 'block', amount: 6 }, { type: 'heal', amount: 3 }], text: 'デバフを2種類浄化＋FW6＋HP3回復。' },
      { id: 'emergency_reboot_shield', name: '緊急再起動・堅牢', cost: 1, effects: [{ type: 'block', amount: 12 }, { type: 'statusGuard', amount: 1 }], text: 'FW12＋次のデバフを1回防ぐ。' },
    ],
  },
  ssh_brute: {
    id: 'ssh_brute',
    affiliation: 'common',
    name: 'SSH辞書攻撃',
    kind: 'attack',
    rarity: 'common',
    lore: 'よく使われるパスワードを端から試してログインを突破する。',
    levels: {
      1: { cost: 1, effects: [{ type: 'damage', amount: 6, target: 'single' }], text: '6ダメージ。' },
      2: { cost: 1, effects: [{ type: 'damage', amount: 9, target: 'single' }], text: '9ダメージ。' },
    },
    branches: [
      { id: 'ssh_rapid', name: '総当たり連打', cost: 1, effects: [{ type: 'damage', amount: 4, hits: 3, target: 'single' }], text: '4ダメージを3回。' },
      { id: 'ssh_breaker', name: '認証突破', cost: 2, effects: [{ type: 'damage', amount: 18, target: 'single' }], text: '18ダメージ。' },
    ],
  },
  firewall: {
    id: 'firewall',
    affiliation: 'common',
    name: 'ファイアウォール',
    kind: 'defense',
    rarity: 'common',
    lore: '通してよい通信だけを許可し、それ以外を遮断する。',
    levels: {
      1: { cost: 1, effects: [{ type: 'block', amount: 5 }], text: 'FW5。' },
      2: { cost: 1, effects: [{ type: 'block', amount: 8 }], text: 'FW8。' },
    },
    branches: [
      { id: 'fw_layered', name: '多層防御', cost: 1, effects: [{ type: 'block', amount: 12 }], text: 'FW12。' },
      { id: 'fw_trap', name: 'リバーストラップ', cost: 1, effects: [{ type: 'block', amount: 7 }, { type: 'retaliate', amount: 5 }], text: 'FW7＋次に受ける攻撃に5反撃。' },
    ],
  },
  ddos: {
    id: 'ddos',
    affiliation: 'common',
    name: 'DDoSフラッド',
    kind: 'attack',
    rarity: 'common',
    lore: '大量の通信を何度も送りつけて、サーバーを応答できなくする。',
    levels: {
      1: { cost: 1, effects: [{ type: 'damage', amount: 3, hits: 2, target: 'single' }], text: '3ダメージを2回。' },
      2: { cost: 1, effects: [{ type: 'damage', amount: 4, hits: 2, target: 'single' }], text: '4ダメージを2回。' },
    },
    branches: [
      { id: 'ddos_botnet', name: 'ボットネット', cost: 2, effects: [{ type: 'damage', amount: 12, target: 'all' }], text: '敵全体に12ダメージ。' },
      { id: 'ddos_overload', name: '過負荷', cost: 1, effects: [{ type: 'damage', amount: 3, hits: 3, target: 'single' }, { type: 'jam', amount: 1 }], text: '3ダメージを3回＋ジャミング1T。' },
    ],
  },
  port_scan: {
    id: 'port_scan',
    affiliation: 'common',
    name: 'ポートスキャン',
    kind: 'utility',
    rarity: 'common',
    lore: 'どのポート(入口)が開いているかを調べて、攻め方を見つける。',
    levels: {
      1: { cost: 0, effects: [{ type: 'draw', amount: 1 }], text: '1枚引く。' },
      2: { cost: 0, effects: [{ type: 'draw', amount: 2 }], text: '2枚引く。' },
    },
    branches: [
      { id: 'scan_full', name: '全ポート走査', cost: 1, effects: [{ type: 'draw', amount: 2 }, { type: 'energy', amount: 1 }], text: '2枚引く＋帯域1回復。' },
      { id: 'scan_vuln', name: '脆弱性特定', cost: 1, effects: [{ type: 'nextAttackBonus', amount: 8 }], text: '次の攻撃＋8。' },
    ],
  },
  session_hijack: {
    id: 'session_hijack',
    affiliation: 'common',
    name: 'セッションハイジャック',
    kind: 'attack',
    rarity: 'uncommon',
    lore: 'ログイン済みの利用者のセッションを乗っ取り、その権限で次の操作を軽くする。',
    levels: {
      1: { cost: 1, effects: [{ type: 'damage', amount: 5, target: 'single' }, { type: 'nextCardDiscount', amount: 1 }], text: '5ダメージ＋次のカード−1EN。' },
      2: { cost: 1, effects: [{ type: 'damage', amount: 7, target: 'single' }, { type: 'nextCardDiscount', amount: 1 }], text: '7ダメージ＋次のカード−1EN。' },
    },
    branches: [
      { id: 'hijack_token', name: 'トークン窃取', cost: 1, effects: [{ type: 'damage', amount: 8, target: 'single' }, { type: 'heal', amount: 3 }], text: '8ダメージ＋HP3回復。' },
      { id: 'hijack_priv', name: '権限奪取', cost: 1, effects: [{ type: 'damage', amount: 6, target: 'single' }, { type: 'draw', amount: 1 }, { type: 'nextCardDiscount', amount: 1 }], text: '6ダメージ＋1枚引く＋次のカード−1EN。' },
    ],
  },
  sql_injection: {
    id: 'sql_injection',
    affiliation: 'common',
    name: 'SQLインジェクション',
    kind: 'attack',
    rarity: 'common',
    lore: '入力欄に不正なSQL文を紛れ込ませ、防御壁の裏側のDBへ直接命令を通す。',
    levels: {
      1: { cost: 1, effects: [{ type: 'damage', amount: 5, target: 'single', pierce: true }], text: 'FW貫通5ダメージ。' },
      2: { cost: 1, effects: [{ type: 'damage', amount: 7, target: 'single', pierce: true }, { type: 'vulnerable', amount: 2 }], text: 'FW貫通7＋脆弱2T。' },
    },
    branches: [
      { id: 'sqli_union', name: 'UNION抽出', cost: 1, effects: [{ type: 'damage', amount: 5, hits: 2, target: 'single', pierce: true }, { type: 'vulnerable', amount: 2 }], text: 'FW貫通5×2＋脆弱2T。' },
      { id: 'sqli_blind', name: 'ブラインドSQLi', cost: 1, effects: [{ type: 'damage', amount: 6, target: 'single', pierce: true }, { type: 'bonusIfDebuffed', amount: 5, target: 'single' }, { type: 'vulnerable', amount: 2 }], text: 'FW貫通6(状態異常ならさらに+5)＋脆弱2T。' },
    ],
  },
  waf_rule: {
    id: 'waf_rule',
    affiliation: 'common',
    name: 'WAFルール適用',
    kind: 'defense',
    rarity: 'common',
    lore: 'Web通信の中身を検査し、怪しいパターンだけを遮断しながら通信を通す。',
    levels: {
      1: { cost: 1, effects: [{ type: 'block', amount: 4 }, { type: 'draw', amount: 1 }], text: 'FW4＋1枚引く。' },
      2: { cost: 1, effects: [{ type: 'block', amount: 7 }, { type: 'draw', amount: 1 }], text: 'FW7＋1枚引く。' },
    },
    branches: [
      { id: 'waf_strict', name: '厳格フィルタ', cost: 1, effects: [{ type: 'block', amount: 10 }, { type: 'draw', amount: 1 }], text: 'FW10＋1枚引く。' },
      { id: 'waf_cache', name: '許可リスト最適化', cost: 1, effects: [{ type: 'block', amount: 6 }, { type: 'draw', amount: 1 }, { type: 'nextCardDiscount', amount: 1 }], text: 'FW6＋1枚引く＋次のカード−1EN。' },
    ],
  },
  arp_spoof: {
    id: 'arp_spoof',
    affiliation: 'common',
    name: 'ARPスプーフィング',
    kind: 'attack',
    rarity: 'uncommon',
    lore: '偽の宛先情報を流してネットワーク全体の通信経路を乗っ取り、次の一撃の通り道を作る。',
    levels: {
      1: { cost: 1, effects: [{ type: 'damage', amount: 4, target: 'all' }, { type: 'nextAttackBonus', amount: 4 }], text: '敵全体に4ダメージ＋次の攻撃+4。' },
      2: { cost: 1, effects: [{ type: 'damage', amount: 6, target: 'all' }, { type: 'nextAttackBonus', amount: 5 }], text: '敵全体に6ダメージ＋次の攻撃+5。' },
    },
    branches: [
      { id: 'arp_mitm', name: '中間者攻撃', cost: 1, effects: [{ type: 'damage', amount: 5, target: 'all' }, { type: 'nextAttackBonus', amount: 6 }, { type: 'jam', amount: 1 }], text: '敵全体に5ダメージ＋次の攻撃+6＋敵全体にジャミング1T。' },
      { id: 'arp_storm', name: 'ブロードキャスト嵐', cost: 2, effects: [{ type: 'damage', amount: 13, target: 'all' }], text: '敵全体に13ダメージ。' },
    ],
  },
  ping_sweep: {
    id: 'ping_sweep',
    affiliation: 'common',
    name: 'Pingスイープ',
    kind: 'attack',
    rarity: 'common',
    lore: '応答確認パケットを連続送信して稼働中のホストを洗い出しながら牽制する。',
    levels: {
      1: { cost: 1, effects: [{ type: 'damage', amount: 4, target: 'single' }, { type: 'draw', amount: 1 }], text: '4ダメージ＋1枚引く。' },
      2: { cost: 1, effects: [{ type: 'damage', amount: 7, target: 'single' }, { type: 'draw', amount: 1 }], text: '7ダメージ＋1枚引く。' },
    },
    branches: [
      { id: 'ping_flood', name: 'ICMPストーム', cost: 1, effects: [{ type: 'damage', amount: 8, target: 'all' }, { type: 'draw', amount: 1 }], text: '敵全体8＋1枚引く。' },
      { id: 'ping_tracer', name: '経路追跡ロック', cost: 0, effects: [{ type: 'damage', amount: 6, target: 'single' }, { type: 'draw', amount: 2 }], text: '0EN・6ダメージ＋2枚引く。' },
    ],
  },
  path_traversal: {
    id: 'path_traversal',
    affiliation: 'common',
    name: 'ディレクトリ遡上',
    kind: 'attack',
    rarity: 'common',
    lore: '../ を重ねて公開フォルダの外へ抜け出し、敵の防御壁を無効化する。',
    levels: {
      1: { cost: 1, effects: [{ type: 'stripBlock', target: 'single' }, { type: 'damage', amount: 4, target: 'single' }], text: '敵FWを全て破壊＋4ダメージ。' },
      2: { cost: 1, effects: [{ type: 'stripBlock', target: 'single' }, { type: 'damage', amount: 7, target: 'single' }], text: '敵FWを全て破壊＋7ダメージ。' },
    },
    branches: [
      { id: 'path_etc', name: '設定ファイル直読', cost: 1, effects: [{ type: 'stripBlock', target: 'single' }, { type: 'damage', amount: 11, target: 'single' }, { type: 'vulnerable', amount: 2 }], text: '敵FW全破壊＋11＋脆弱2T。' },
      { id: 'path_wide', name: '全階層アンロック', cost: 1, effects: [{ type: 'stripBlock', target: 'all' }, { type: 'damage', amount: 8, target: 'all' }], text: '敵全体のFW全破壊＋全体8。' },
    ],
  },
  packet_sniff: {
    id: 'packet_sniff',
    affiliation: 'common',
    name: 'パケット盗聴',
    kind: 'utility',
    rarity: 'common',
    lore: '流れる通信を傍受して次のアクションに必要な帯域コストを削減する。',
    levels: {
      1: { cost: 1, effects: [{ type: 'draw', amount: 1 }, { type: 'nextCardDiscount', amount: 1 }], text: '1枚引く＋次のカード−1EN。' },
      2: { cost: 1, effects: [{ type: 'draw', amount: 2 }, { type: 'nextCardDiscount', amount: 1 }], text: '2枚引く＋次のカード−1EN。' },
    },
    branches: [
      { id: 'sniff_deep', name: 'ディープパケット解析', cost: 0, effects: [{ type: 'draw', amount: 2 }, { type: 'nextCardDiscount', amount: 1 }], text: '0EN・2枚引く＋次カード−1EN。' },
      { id: 'sniff_hijack', name: '平文クレデンシャル奪取', cost: 1, effects: [{ type: 'draw', amount: 2 }, { type: 'nextCardDiscount', amount: 2 }, { type: 'nextAttackBonus', amount: 4 }], text: '2枚引く＋次カード−2EN＋次攻撃+4。' },
    ],
  },
  cmd_inject: {
    id: 'cmd_inject',
    affiliation: 'common',
    name: 'OSコマンド注入',
    kind: 'attack',
    rarity: 'common',
    lore: 'セミコロンでOS命令を連結し、弱っている対象に致命的な追撃を与える。',
    levels: {
      1: { cost: 1, effects: [{ type: 'damage', amount: 4, target: 'single' }, { type: 'bonusIfDebuffed', amount: 6, target: 'single' }], text: '4ダメージ(敵が状態異常ならさらに+6)。' },
      2: { cost: 1, effects: [{ type: 'damage', amount: 6, target: 'single' }, { type: 'bonusIfDebuffed', amount: 9, target: 'single' }], text: '6ダメージ(状態異常ならさらに+9)。' },
    },
    branches: [
      { id: 'cmd_shell', name: 'リバースシェル奪取', cost: 1, effects: [{ type: 'damage', amount: 8, target: 'single' }, { type: 'bonusIfDebuffed', amount: 14, target: 'single' }], text: '8ダメージ(状態異常ならさらに+14)。' },
      { id: 'cmd_pipe', name: 'パイプライン連鎖', cost: 1, effects: [{ type: 'damage', amount: 6, target: 'all' }, { type: 'bonusIfDebuffed', amount: 10, target: 'all' }], text: '敵全体6(状態異常の敵にはさらに+10)。' },
    ],
  },
  tls_shield: {
    id: 'tls_shield',
    affiliation: 'common',
    name: 'TLS1.3暗号防壁',
    kind: 'defense',
    rarity: 'common',
    lore: '最新の暗号スイートで通信を完全保護し、敵の大技を受け止める重装甲を張る。',
    levels: {
      1: { cost: 2, effects: [{ type: 'block', amount: 12 }], text: 'FW12。' },
      2: { cost: 2, effects: [{ type: 'block', amount: 16 }], text: 'FW16。' },
    },
    branches: [
      { id: 'tls_mtls', name: '相互証明書イージス', cost: 2, effects: [{ type: 'block', amount: 24 }], text: 'FW24。' },
      { id: 'tls_pfs', name: '完全前方秘匿カウンター', cost: 2, effects: [{ type: 'block', amount: 16 }, { type: 'shieldBash', target: 'single' }], text: 'FW16＋現在のFW値のダメージ。' },
    ],
  },
  dns_spoof: {
    id: 'dns_spoof',
    affiliation: 'common',
    name: 'DNSキャッシュ汚染',
    kind: 'utility',
    rarity: 'common',
    lore: '名前解決の宛先をすり替えて敵の防御体制を崩し、受けるダメージを1.5倍にする。',
    levels: {
      1: { cost: 1, effects: [{ type: 'vulnerable', amount: 2 }, { type: 'draw', amount: 1 }], text: '敵全体に脆弱2T＋1枚引く。' },
      2: { cost: 1, effects: [{ type: 'vulnerable', amount: 3 }, { type: 'draw', amount: 1 }], text: '敵全体に脆弱3T＋1枚引く。' },
    },
    branches: [
      { id: 'dns_poison', name: 'ルートDNS掌握', cost: 0, effects: [{ type: 'vulnerable', amount: 2 }, { type: 'jam', amount: 1 }, { type: 'draw', amount: 1 }], text: '0EN・全体脆弱2T＋ジャミング1T＋1枚引く。' },
      { id: 'dns_sinkhole', name: 'シンクホール誘導', cost: 1, effects: [{ type: 'vulnerable', amount: 3 }, { type: 'nextAttackBonus', amount: 5 }, { type: 'draw', amount: 1 }], text: '全体脆弱3T＋次の攻撃+5＋1枚引く。' },
    ],
  },
  sandbox_guard: {
    id: 'sandbox_guard',
    affiliation: 'common',
    name: 'サンドボックス隔離',
    kind: 'defense',
    rarity: 'common',
    lore: '不審なノイズ通信を隔離環境へ閉じ込めて無害化し、防御エネルギーへ変換する。',
    levels: {
      1: { cost: 1, effects: [{ type: 'block', amount: 5 }, { type: 'purgeNoise', blockPerNoise: 3 }], text: 'FW5＋全ノイズ消去(1枚につきFW+3)。' },
      2: { cost: 1, effects: [{ type: 'block', amount: 8 }, { type: 'purgeNoise', blockPerNoise: 4 }], text: 'FW8＋全ノイズ消去(1枚につきFW+4)。' },
    },
    branches: [
      { id: 'sb_detonate', name: '隔離検体逆噴射', cost: 1, effects: [{ type: 'block', amount: 8 }, { type: 'purgeNoise', blockPerNoise: 4, damagePerNoise: 6 }], text: 'FW8＋ノイズ消去1枚につきFW+4＆全体6ダメージ。' },
      { id: 'sb_analyze', name: '検体リバース解析', cost: 1, effects: [{ type: 'block', amount: 9 }, { type: 'purgeNoise', blockPerNoise: 4, drawPerNoise: 1 }, { type: 'draw', amount: 1 }], text: 'FW9＋1ドロー＋ノイズ1枚につきFW+4＆1ドロー。' },
    ],
  },
  privilege_reset: {
    id: 'privilege_reset',
    affiliation: 'common',
    name: '特権トークン失効',
    kind: 'utility',
    rarity: 'uncommon',
    lore: '敵が積み上げた攻撃力強化（バフ）を強制リセットし、こちらの防御を固める。',
    levels: {
      1: { cost: 1, effects: [{ type: 'clearEnemyBuff', target: 'all' }, { type: 'block', amount: 6 }, { type: 'draw', amount: 1 }], text: '敵全体の攻撃強化を0に戻す＋FW6＋1枚引く。' },
      2: { cost: 1, effects: [{ type: 'clearEnemyBuff', target: 'all' }, { type: 'block', amount: 9 }, { type: 'draw', amount: 1 }], text: '敵全体の攻撃強化を解除＋FW9＋1枚引く。' },
    },
    branches: [
      { id: 'reset_lockdown', name: '強制アカウント凍結', cost: 1, effects: [{ type: 'clearEnemyBuff', target: 'all' }, { type: 'jam', amount: 2 }, { type: 'block', amount: 11 }, { type: 'draw', amount: 1 }], text: '敵バフ解除＋全体ジャム2T＋FW11＋1ドロー。' },
      { id: 'reset_punish', name: '権限剥奪カウンター', cost: 1, effects: [{ type: 'clearEnemyBuff', target: 'all' }, { type: 'stripBlock', steal: true, target: 'all' }, { type: 'block', amount: 8 }], text: '敵全体のバフ解除＋敵全体のFWを奪う＋FW8。' },
    ],
  },
};

// ---------- 追加の共通カード(2026-12 カード改修) ----------
// 説明文は cardKit の部品から作る(数値と説明文がずれないようにするため)。
const NEW_COMMON_CARDS = cardTable([
  card({
    id: 'credential_stuffing', name: 'パスワードリスト攻撃', kind: 'attack', rarity: 'common', affiliation: 'common',
    lore: '別のサービスから漏れたIDとパスワードの組を、そのまま次々に試す。連続攻撃の途中で使うほど当たりやすい。',
    l1: stats(1, dmg(4), afterAttacks(1, 4)),
    l2: stats(1, dmg(5), afterAttacks(1, 6)),
    branches: [
      branch('stuffing_list', 'リスト一斉照合', stats(1, dmg(3, { hits: 2 }), afterAttacks(1, 5))),
      branch('stuffing_reuse', '使い回し突破', stats(1, dmg(5), afterAttacks(1, 6), fw(3))),
    ],
  }),
  card({
    id: 'phishing_mail', name: 'フィッシングメール', kind: 'attack', rarity: 'common', affiliation: 'common',
    lore: '本物そっくりのメールで相手をだまし、偽の指示で動きを鈍らせる。',
    l1: stats(1, dmg(4), jam(1)),
    l2: stats(1, dmg(6), jam(1)),
    branches: [
      branch('spear_phishing', 'スピアフィッシング', stats(1, dmg(8), jam(2))),
      branch('phishing_kit', '大量配信キット', stats(1, dmg(3, { all: true }), jamAll(1))),
    ],
  }),
  card({
    id: 'log_monitor', name: 'ログ監視', kind: 'defense', rarity: 'common', affiliation: 'common',
    lore: '通信の記録を見張り、次に来る攻撃の兆しを先に拾っておく。',
    l1: stats(1, fw(5), later({ draw: 1 })),
    l2: stats(1, fw(7), later({ draw: 1 })),
    branches: [
      branch('siem_alert', 'SIEM相関分析', stats(1, fw(5), later({ draw: 2 }))),
      branch('log_retention', '長期ログ保管', stats(1, fw(6), later({ block: 4, draw: 1 }))),
    ],
  }),
  card({
    id: 'vpn_tunnel', name: 'VPNトンネル', kind: 'defense', rarity: 'common', affiliation: 'common',
    lore: '暗号化した専用の通り道を作り、守りながら次の操作を軽くする。',
    l1: stats(1, fw(4), discount(1)),
    l2: stats(1, fw(6), discount(1)),
    branches: [
      branch('vpn_split', 'スプリットトンネル', stats(1, fw(4), discount(1), draw(1))),
      branch('vpn_killswitch', 'キルスイッチ', stats(1, fw(8), guard(1))),
    ],
  }),
  card({
    id: 'backup_recovery', name: 'バックアップ復旧', kind: 'defense', rarity: 'common', affiliation: 'common',
    lore: '壊された部分をバックアップから戻し、守りと体力を立て直す。',
    l1: stats(1, fw(4), heal(2)),
    l2: stats(1, fw(6), heal(3)),
    branches: [
      branch('backup_incremental', '差分バックアップ', stats(1, fw(5), heal(3), draw(1))),
      branch('backup_offline', 'オフライン保管', stats(1, fw(6), heal(2), later({ block: 5 }))),
    ],
  }),
  card({
    id: 'keylogger', name: 'キーロガー', kind: 'utility', rarity: 'common', affiliation: 'common',
    lore: 'キー入力を盗み見て、次の一撃に使う情報を集める。',
    l1: stats(1, nextAtk(3), draw(1)),
    l2: stats(1, nextAtk(5), draw(1)),
    branches: [
      branch('keylog_capture', '入力全記録', stats(1, nextAtk(4), draw(2))),
      branch('keylog_resident', '常駐型ロガー', install(1, persist('turnAttackBonus', 2))),
    ],
  }),
  card({
    id: 'ids_alert', name: '侵入検知アラート', kind: 'defense', rarity: 'common', affiliation: 'common',
    lore: '不審な動きを検知して警報を出し、敵が高めた攻撃力を元に戻す。',
    l1: stats(1, fw(5), clearBuff()),
    l2: stats(1, fw(7), clearBuff()),
    branches: [
      branch('ids_autoblock', '自動遮断', stats(1, fw(6), clearBuff(), jam(1))),
      branch('ids_sensor_grid', 'センサー網', stats(1, fw(6), clearBuff(true))),
    ],
  }),
  card({
    id: 'password_spray', name: 'パスワードスプレー', kind: 'attack', rarity: 'common', affiliation: 'common',
    lore: 'よくあるパスワードを、たくさんのアカウントに少しずつ試す。',
    l1: stats(1, dmg(2, { all: true }), vulnAll(1)),
    l2: stats(1, dmg(3, { all: true }), vulnAll(1)),
    branches: [
      branch('spray_slow', '低速スプレー', stats(1, dmg(3, { all: true }), vulnAll(2))),
      branch('spray_wide', '全アカウント試行', stats(1, dmg(2, { all: true, hits: 2 }), vulnAll(1))),
    ],
  }),
  card({
    id: 'buffer_overflow', name: 'バッファオーバーフロー', kind: 'attack', rarity: 'common', affiliation: 'common',
    lore: '決められた大きさを超えるデータを送り込み、弱った相手の処理を壊す。',
    l1: stats(1, dmg(4), execute(6)),
    l2: stats(1, dmg(6), execute(8)),
    branches: [
      branch('overflow_rop', 'ROPチェーン', stats(1, dmg(5, { pierce: true }), execute(8))),
      branch('overflow_heap', 'ヒープ破壊', stats(1, dmg(3, { hits: 2 }), execute(6))),
    ],
  }),
  card({
    id: 'proxy_relay', name: 'プロキシ中継', kind: 'defense', rarity: 'common', affiliation: 'common',
    lore: '相手の通信を中継点で横取りし、相手の防壁をこちらの守りに使う。',
    l1: stats(1, fw(3), steal()),
    l2: stats(1, fw(5), steal()),
    branches: [
      branch('proxy_reverse', 'リバースプロキシ', stats(1, fw(5), steal(true))),
      branch('proxy_cache', 'キャッシュ中継', stats(1, fw(5), steal(), draw(1))),
    ],
  }),
  card({
    id: 'exploit_db', name: 'エクスプロイトDB検索', kind: 'utility', rarity: 'uncommon', affiliation: 'common',
    lore: '公開された攻撃コードの中から使えるものを探し、次の攻撃を2回通す。',
    l1: stats(1, repeatNext()),
    l2: stats(1, repeatNext(), draw(1)),
    branches: [
      branch('exploit_poc', 'PoC即時実行', stats(0, repeatNext())),
      branch('exploit_weaponize', 'エクスプロイト武器化', stats(1, repeatNext(), nextAtk(3))),
    ],
  }),
  card({
    id: 'incident_response', name: 'インシデント対応', kind: 'defense', rarity: 'uncommon', affiliation: 'common',
    lore: '被害を受けた部分を手早く手当てし、残った異常を取り除く。',
    l1: stats(1, heal(4), cleanse(1)),
    l2: stats(1, heal(6), cleanse(1)),
    branches: [
      branch('ir_forensics', 'フォレンジック調査', stats(1, heal(4), cleanse(2, { drawPer: 1 }))),
      branch('ir_containment', '被害の封じ込め', stats(1, heal(4), fw(8))),
    ],
  }),
  card({
    id: 'zero_click', name: 'ゼロクリック攻撃', kind: 'attack', rarity: 'uncommon', affiliation: 'common', oncePerTurn: true,
    lore: '相手が何も操作しなくても入り込む。帯域を使わずに防壁の裏を突く。',
    // 揮発(cardKeywords.ts)を付けたぶん、ダメージを+2した(2026-12-09)
    l1: stats(0, dmg(6, { pierce: true })),
    l2: stats(0, dmg(8, { pierce: true })),
    branches: [
      branch('zero_click_chain', '連鎖侵入', stats(0, dmg(6, { pierce: true }), draw(1))),
      branch('zero_click_silent', '無通知実行', stats(0, dmg(6, { pierce: true }), vuln(1))),
    ],
  }),
  card({
    id: 'lateral_move', name: 'ラテラルムーブメント', kind: 'attack', rarity: 'uncommon', affiliation: 'common',
    lore: '1台に入り込んだ足場から、同じネットワークの機器へ次々に広がる。',
    l1: stats(1, dmg(3, { all: true }), custom('対象にさらに+3', { type: 'damage', amount: 3, hits: 1, target: 'single', pierce: false })),
    l2: stats(1, dmg(4, { all: true }), custom('対象にさらに+4', { type: 'damage', amount: 4, hits: 1, target: 'single', pierce: false })),
    branches: [
      branch('lateral_pivot', '踏み台侵入', stats(1, dmg(3, { all: true }), custom('対象にさらに+6', { type: 'damage', amount: 6, hits: 1, target: 'single', pierce: false }), draw(1))),
      branch('lateral_worm', '自己伝播', stats(1, dmg(3, { all: true, hits: 2 }))),
    ],
  }),
  card({
    id: 'threat_hunt', name: '脅威ハンティング', kind: 'utility', rarity: 'uncommon', affiliation: 'common',
    lore: '警報を待たずに自分から痕跡を探し、次のターンの手札まで用意しておく。',
    l1: stats(1, draw(2), later({ draw: 1 })),
    l2: stats(1, draw(3), later({ draw: 1 })),
    branches: [
      branch('hunt_hypothesis', '仮説検証', stats(1, draw(2), nextAtk(5))),
      branch('hunt_sweep', '全端末調査', stats(1, draw(2), vulnAll(1))),
    ],
  }),
  card({
    id: 'cryptojack', name: 'クリプトジャッキング', kind: 'utility', rarity: 'uncommon', affiliation: 'common',
    lore: '相手の計算資源をこっそり借りて、次のターンの帯域をためておく。',
    // 消去(cardKeywords.ts)を付けたので、1ターン1回の制限をなくし、ためる帯域を+1した(2026-12-09)
    l1: stats(1, later({ energy: 3 })),
    l2: stats(1, draw(1), later({ energy: 3 })),
    branches: [
      branch('cryptojack_pool', 'マイニングプール', stats(0, later({ energy: 2, draw: 1 }))),
      branch('cryptojack_farm', '大規模採掘', stats(1, later({ energy: 3, draw: 2 }))),
    ],
  }),
  card({
    id: 'rootkit', name: 'ルートキット', kind: 'utility', rarity: 'uncommon', affiliation: 'common',
    lore: 'システムの奥に隠れて居座り、毎ターン情報を運んでくる。',
    l1: install(2, persist('turnDraw', 1)),
    l2: install(1, persist('turnDraw', 1)),
    branches: [
      branch('rootkit_kernel', 'カーネル常駐', install(1, persist('turnDraw', 1), fw(6))),
      branch('rootkit_bootkit', 'ブートキット', install(1, persist('turnDraw', 1), nextAtk(5))),
    ],
  }),
  card({
    id: 'bug_bounty', name: 'バグバウンティ', kind: 'utility', rarity: 'uncommon', affiliation: 'common',
    lore: '見つけた弱点を報告して報酬を得る仕組み。敵1体の弱点をはっきりさせる。',
    l1: stats(1, vulnOne(2), nextAtk(3)),
    l2: stats(1, vulnOne(2), nextAtk(5)),
    branches: [
      branch('bounty_triage', '優先度判定', stats(1, vulnOne(2), nextAtk(4), draw(1))),
      branch('bounty_hall', '殿堂入り報告', stats(1, vulnAll(2), nextAtk(4))),
    ],
  }),
  card({
    id: 'apt_campaign', name: 'APT長期潜伏', kind: 'utility', rarity: 'rare', affiliation: 'common',
    lore: '国家規模の攻撃者のように長く潜み、戦闘のあいだずっと情報と力を集め続ける。',
    l1: install(2, persist('turnDraw', 1), persist('turnAttackBonus', 2)),
    l2: install(1, persist('turnDraw', 1), persist('turnAttackBonus', 2)),
    branches: [
      branch('apt_dormant', '休眠潜伏', install(1, persist('turnDraw', 1), persist('turnBlock', 3))),
      branch('apt_exfil', '情報持ち出し', install(1, persist('turnAttackBonus', 4))),
      branch('apt_c2', '多段C2', install(1, persist('turnAttackBonus', 2), persist('turnRetaliate', 3))),
    ],
  }),
  card({
    id: 'zero_trust', name: 'ゼロトラスト移行', kind: 'defense', rarity: 'rare', affiliation: 'common',
    lore: '「誰も信用しない」前提で守りを組み直し、妨害を受け付けず、次のターンまで守りを残す。',
    l1: stats(2, fw(10), guard(2), later({ block: 5 })),
    l2: stats(2, fw(14), guard(2), later({ block: 6 })),
    branches: [
      branch('zt_microseg', 'マイクロセグメント', stats(2, fw(10), jamAll(1), guard(2))),
      branch('zt_continuous', '継続的検証', stats(2, fw(8), later({ block: 8, draw: 1 }))),
      branch('zt_least', '最小権限', stats(1, fw(9), guard(1))),
    ],
  }),
  card({
    id: 'wormable_exploit', name: 'ワーム化エクスプロイト', kind: 'attack', rarity: 'rare', affiliation: 'common',
    lore: '自分で次の標的を探して広がる攻撃コード。弱った機器から順に落としていく。',
    l1: stats(2, dmg(6, { all: true, pierce: true }), execute(6, true)),
    l2: stats(2, dmg(8, { all: true, pierce: true }), execute(8, true)),
    branches: [
      branch('worm_eternal', '永続感染', stats(2, dmg(7, { all: true, pierce: true, hits: 2 }))),
      branch('worm_targeted', '標的型変異', stats(2, dmg(16, { pierce: true }), execute(12))),
      branch('worm_silent', '潜伏型', stats(1, dmg(5, { all: true, pierce: true }), execute(6, true), draw(1))),
    ],
  }),
]);

export const COMMON_CARDS: Record<string, CardDefinition> = { ...BASE_COMMON_CARDS, ...NEW_COMMON_CARDS };
