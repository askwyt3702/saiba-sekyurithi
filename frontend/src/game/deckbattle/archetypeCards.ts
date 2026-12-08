import type { CardDefinition, CardEffect, CardStats } from './types';

type Target = 'single' | 'all';

const stats = (cost: number, text: string, ...effects: CardEffect[]): CardStats => ({ cost, text, effects });
const install = (cost: number, text: string, ...effects: CardEffect[]): CardStats => ({
  cost,
  text,
  effects,
  exhaust: true,
});
const branch = (id: string, name: string, data: CardStats) => ({ id, name, ...data });

const hit = (amount: number, hits = 1, target: Target = 'single', pierce = false): CardEffect =>
  ({ type: 'damage', amount, hits, target, pierce });
const fw = (amount: number): CardEffect => ({ type: 'block', amount });
const draw = (amount: number): CardEffect => ({ type: 'draw', amount });
const energy = (amount: number): CardEffect => ({ type: 'energy', amount });
const self = (amount: number): CardEffect => ({ type: 'selfDamage', amount });
const heal = (amount: number): CardEffect => ({ type: 'heal', amount });
const burn = (amount: number): CardEffect => ({ type: 'burn', amount });
const burnAll = (amount: number): CardEffect => ({ type: 'burnAll', amount });
const multBurn = (multiplier: number, target: Target, cap: number): CardEffect =>
  ({ type: 'multiplyBurn', multiplier, target, cap });
const trigBurn = (multiplier = 1, target: Target = 'single'): CardEffect =>
  ({ type: 'triggerBurn', multiplier, target });
const jamSingle = (amount: number): CardEffect => ({ type: 'targetJam', amount });
const jamAll = (amount: number): CardEffect => ({ type: 'jam', amount });
const vulnAll = (amount: number): CardEffect => ({ type: 'vulnerable', amount });
const counter = (amount: number): CardEffect => ({ type: 'retaliate', amount });
const decoy = (hp: number, everyTurn = false): CardEffect => ({ type: 'deployDecoy', hp, ...(everyTurn ? { everyTurn } : {}) });
const atk = (amount: number): CardEffect => ({ type: 'nextAttackBonus', amount });
const repeatAtk: CardEffect = { type: 'repeatNextAttack' };
const recover = (amount = 1): CardEffect => ({ type: 'recoverDiscard', amount });
const debuffBonus = (amount: number, target: Target = 'single'): CardEffect =>
  ({ type: 'bonusIfDebuffed', amount, target });
const debuffScale = (perType: number, target: Target = 'single', pierce = false): CardEffect =>
  ({ type: 'debuffScaleDamage', perType, target, pierce });
const retBurst = (multiplier = 1, target: Target = 'single', consume = false): CardEffect =>
  ({ type: 'retaliateBurst', multiplier, target, consume });
const missingHp = (perMissingHp: number, cap: number, pierce = true): CardEffect =>
  ({ type: 'missingHpScaleDamage', perMissingHp, cap, target: 'single', pierce });
const drain = (amount: number, healRatio: number, target: Target = 'single', pierce = false): CardEffect =>
  ({ type: 'drainDamage', amount, healRatio, target, pierce });
const playedScale = (perCard: number, result: 'damage' | 'block', target: Target = 'single'): CardEffect =>
  ({ type: 'playedThisTurnScale', perCard, result, target });
const daemonScale = (perBonus: number, result: 'damage' | 'block', target: Target = 'single', cap?: number): CardEffect =>
  ({ type: 'daemonScale', perBonus, result, target, cap });
const persist = (
  stat: 'turnBlock' | 'turnDraw' | 'turnEnergy' | 'turnAttackBonus' | 'turnRetaliate' | 'turnBurnAll',
  amount: number,
): CardEffect => ({ type: 'persistent', stat, amount });

/** 各オペレーターに3通りの攻略戦略をもたらす追加アーキタイプ中核カード16種 */
export const ARCHETYPE_CARDS: Record<string, CardDefinition> = {
  // ========== 標準侵入者 (balanced) ==========
  cron_daemon: {
    id: 'cron_daemon',
    affiliation: 'balanced',
    kind: 'utility',
    rarity: 'common',
    name: '常駐Cronデーモン',
    lore: '定期実行デーモンを標的OSに組み込み、毎ターンの防壁と攻撃準備を自動化する。',
    levels: {
      1: install(1, '毎ターンFW+1＋毎ターン攻撃+1＋即FW3。戦闘中1回。', persist('turnBlock', 1), persist('turnAttackBonus', 1), fw(3)),
      2: install(1, '毎ターンFW+2＋毎ターン攻撃+1＋即FW4。戦闘中1回。', persist('turnBlock', 2), persist('turnAttackBonus', 1), fw(4)),
    },
    branches: [
      branch('cron_overdrive', '多重Cron常駐', install(1, '毎ターンFW+2＆攻撃+2＋即FW4＋1枚引く。戦闘中1回。', persist('turnBlock', 2), persist('turnAttackBonus', 2), fw(4), draw(1))),
      branch('cron_fortress', '守護デーモン常駐', install(1, '毎ターンFW+4＋即FW7。戦闘中1回。', persist('turnBlock', 4), fw(7))),
    ],
  },
  daemon_orchestrator: {
    id: 'daemon_orchestrator',
    affiliation: 'balanced',
    kind: 'attack',
    rarity: 'uncommon',
    name: '常駐プロセス統括砲',
    lore: '稼働中のすべての常駐デーモンの出力を束ね、圧倒的な一撃へ変換する。',
    levels: {
      1: stats(1, '5ダメージ＋常駐合計値分のダメージ(最大14)。', hit(5), daemonScale(1, 'damage', 'single', 14)),
      2: stats(1, '7ダメージ＋常駐合計値分のダメージ(最大16)。', hit(7), daemonScale(1, 'damage', 'single', 16)),
    },
    branches: [
      branch('orch_swarm', '一斉デーモン指令', stats(1, '敵全体6＋敵全体に常駐合計値分のダメージ(最大14)。', hit(6, 1, 'all'), daemonScale(1, 'damage', 'all', 14))),
      branch('orch_fort', '攻防統括プロトコル', stats(1, '7ダメージ＋常駐合計値分のダメージ(最大16)とFW(最大10)。', hit(7), daemonScale(1, 'damage', 'single', 16), daemonScale(1, 'block', 'single', 10))),
    ],
  },
  pipeline_loop: {
    id: 'pipeline_loop',
    affiliation: 'balanced',
    kind: 'attack',
    rarity: 'uncommon',
    name: 'パイプライン連鎖',
    lore: '同じターン中に先行実行したコマンドの数に比例してスループットが跳ね上がる。',
    levels: {
      1: stats(1, '4ダメージ＋先行使用カード1枚につき3ダメージ。', hit(4), playedScale(3, 'damage', 'single')),
      2: stats(1, '5ダメージ＋先行使用カード1枚につき3ダメージ。', hit(5), playedScale(3, 'damage', 'single')),
    },
    branches: [
      branch('pipe_storm', 'ハイパーパイプ連打', stats(1, '敵全体に4ダメージ＋先行使用カード1枚につき敵全体に2ダメージ。', hit(4, 1, 'all'), playedScale(2, 'damage', 'all'))),
      branch('pipe_guard', '二重パイプライン防壁', stats(1, '5ダメージ＋先行カード1枚につき3ダメージ＆FW3。', hit(5), playedScale(3, 'damage', 'single'), playedScale(3, 'block', 'single'))),
    ],
  },
  root_hypervisor: {
    id: 'root_hypervisor',
    affiliation: 'balanced',
    kind: 'utility',
    rarity: 'rare',
    oncePerTurn: true,
    name: 'Rootハイパーバイザ',
    lore: '最深層の仮想化基盤を掌握し、毎ターンの帯域増設と捨て札の高速再利用を可能にする。',
    levels: {
      1: install(2, '毎ターン帯域+1＋捨て札から1枚回収＋FW4。戦闘中1回。', persist('turnEnergy', 1), recover(1), fw(4)),
      2: install(2, '毎ターン帯域+1＋捨て札から1枚回収＋FW6＋1枚引く。戦闘中1回。', persist('turnEnergy', 1), recover(1), fw(6), draw(1)),
    },
    branches: [
      branch('hv_omega', 'オメガ仮想基盤', install(2, '2EN・毎ターン帯域+1＆ドロー+1＋即FW5。戦闘中1回。', persist('turnEnergy', 1), persist('turnDraw', 1), fw(5))),
      branch('hv_mirror', 'スナップショット複製', stats(0, '0EN・捨て札から1枚回収＋次の攻撃カードを2回発動。1ターン1回。', recover(1), repeatAtk)),
      branch('hv_kernel', 'カーネル統括デーモン', install(1, '毎ターンFW+3＆攻撃+2＋即FW5＋1枚引く。戦闘中1回。', persist('turnBlock', 3), persist('turnAttackBonus', 2), fw(5), draw(1))),
    ],
  },

  // ========== レッドチーム (red) ==========
  blood_clock: {
    id: 'blood_clock',
    affiliation: 'red',
    kind: 'utility',
    rarity: 'common',
    oncePerTurn: true,
    name: '限界過負荷クロック',
    lore: '自らの回線耐久を焼き切る代償に、帯域・火力・ドローを同時加速する禁断の駆動回路。',
    levels: {
      1: stats(0, '0EN・HP−2／帯域+1＋次の攻撃+3＋1枚引く。1ターン1回。', self(2), energy(1), atk(3), draw(1)),
      2: stats(0, '0EN・HP−2／帯域+1＋次の攻撃+4＋1枚引く。1ターン1回。', self(2), energy(1), atk(4), draw(1)),
    },
    branches: [
      branch('bc_berserk', '狂乱オーバークロック', stats(0, '0EN・HP−3／帯域+2＋次の攻撃+5＋1枚引く。1ターン1回。', self(3), energy(2), atk(5), draw(1))),
      branch('bc_focus', '一点殺意フォーカス', stats(0, '0EN・HP−2／次の攻撃+7＋次の攻撃カードを2回発動。1ターン1回。', self(2), atk(7), repeatAtk)),
    ],
  },
  crimson_siphon: {
    id: 'crimson_siphon',
    affiliation: 'red',
    kind: 'attack',
    rarity: 'uncommon',
    name: 'クリムゾン・サイフォン',
    lore: '敵のメモリ領域へ与えたダメージの一部を修復リソースとして吸い上げ、継戦能力を確保する。',
    levels: {
      1: stats(1, '8ダメージ＋与えたダメージの50%分HP回復。', drain(8, 0.5, 'single', false)),
      2: stats(1, '10ダメージ＋与えたダメージの50%分HP回復。', drain(10, 0.5, 'single', false)),
    },
    branches: [
      branch('cs_vamp', '深層ドレイン貫通', stats(1, 'FW貫通12ダメージ＋与えたダメージの50%分HP回復。', drain(12, 0.5, 'single', true))),
      branch('cs_reap', '全域リソース刈取', stats(1, '敵全体8ダメージ＋与えたダメージの40%分HP回復。', drain(8, 0.4, 'all', false))),
    ],
  },
  desperate_breach: {
    id: 'desperate_breach',
    affiliation: 'red',
    kind: 'attack',
    rarity: 'uncommon',
    name: '背水のリミットブレイク',
    lore: '自身の回線が削れているほど暴走エネルギーが高まり、敵の防御壁を貫く致命打になる。',
    levels: {
      1: stats(1, 'FW貫通6ダメージ＋失ったHPの50%を追加貫通(最大14)。', hit(6, 1, 'single', true), missingHp(0.5, 14, true)),
      2: stats(1, 'FW貫通8ダメージ＋失ったHPの60%を追加貫通(最大18)。', hit(8, 1, 'single', true), missingHp(0.6, 18, true)),
    },
    branches: [
      branch('db_laststand', '臨界背水ゼロブレイク', stats(1, 'FW貫通9ダメージ＋失ったHPの75%を追加貫通(最大24)。', hit(9, 1, 'single', true), missingHp(0.75, 24, true))),
      branch('db_reckless', '捨て身の特攻解放', stats(1, 'HP−4／FW貫通8ダメージ＋失ったHPの60%を追加貫通(最大22)。', self(4), hit(8, 1, 'single', true), missingHp(0.6, 22, true))),
    ],
  },
  railgun_exploit: {
    id: 'railgun_exploit',
    affiliation: 'red',
    kind: 'attack',
    rarity: 'rare',
    name: '精密レールガン狙撃',
    lore: '敵の脆弱箇所をロックオンした直後に超高初速ペイロードを撃ち込み、一撃で核を貫く。',
    levels: {
      1: stats(2, 'FW貫通12ダメージ(状態異常ならさらに+8)＋脆弱2T。', hit(12, 1, 'single', true), debuffBonus(8, 'single'), vulnAll(2)),
      2: stats(2, 'FW貫通16ダメージ(状態異常ならさらに+10)＋脆弱2T。', hit(16, 1, 'single', true), debuffBonus(10, 'single'), vulnAll(2)),
    },
    branches: [
      branch('rg_headshot', '零距離コア貫通砲', stats(2, 'FW貫通22ダメージ(状態異常ならさらに+14)＋脆弱2T。', hit(22, 1, 'single', true), debuffBonus(14, 'single'), vulnAll(2))),
      branch('rg_ricochet', '跳弾フラグメント砲', stats(2, '敵全体FW貫通14(状態異常ならさらに+8)＋全体脆弱2T。', hit(14, 1, 'all', true), debuffBonus(8, 'all'), vulnAll(2))),
      branch('rg_zero', '高速スナイプ装填', stats(1, '1EN・FW貫通12＋脆弱2T＋次の攻撃+6。', hit(12, 1, 'single', true), vulnAll(2), atk(6))),
    ],
  },

  // ========== ブルーチーム (blue) ==========
  active_honeypot: {
    id: 'active_honeypot',
    affiliation: 'blue',
    kind: 'utility',
    rarity: 'common',
    name: '能動型ハニーネット',
    lore: 'おとりのサーバーをネットワーク全体に常駐させ、割れても毎ターン自動で補充する。',
    levels: {
      1: install(1, '毎ターン開始時にデコイ(HP4)を出す＋今すぐデコイ(HP4)を出す。戦闘中1回。', decoy(4, true), decoy(4)),
      2: install(1, '毎ターン開始時にデコイ(HP5)を出す＋今すぐデコイ(HP5)を出す。戦闘中1回。', decoy(5, true), decoy(5)),
    },
    branches: [
      branch('ah_fortress', '要塞トラップ網', install(1, '毎ターン開始時にデコイ(HP5)を出す＆毎ターンFW+3＋即FW4。戦闘中1回。', decoy(5, true), persist('turnBlock', 3), fw(4))),
      branch('ah_needle', '超高圧スパイク網', install(1, '毎ターン反撃+6＋即反撃6。戦闘中1回。', persist('turnRetaliate', 6), counter(6))),
    ],
  },
  counter_discharge: {
    id: 'counter_discharge',
    affiliation: 'blue',
    kind: 'attack',
    rarity: 'uncommon',
    name: '反撃エネルギー放電',
    lore: '蓄積したカウンター電力を敵の攻撃を待たずに前方へ放出し、守りをそのまま攻撃へ転じる。',
    levels: {
      1: stats(1, '反撃3＋現在の反撃×1倍のダメージ(反撃は残る)。', counter(3), retBurst(1, 'single', false)),
      2: stats(1, '反撃4＋現在の反撃×1倍のダメージ(反撃は残る)。', counter(4), retBurst(1, 'single', false)),
    },
    branches: [
      branch('cd_nova', '全方位カウンター波', stats(1, '反撃4＋敵全体に現在の反撃×1倍のダメージ(反撃は残る)。', counter(4), retBurst(1, 'all', false))),
      branch('cd_overcharge', '全反撃オーバーロード砲', stats(1, '反撃6＋現在の反撃×2倍のダメージ(使用後反撃0)。', counter(6), retBurst(2, 'single', true))),
    ],
  },
  zero_trust_audit: {
    id: 'zero_trust_audit',
    affiliation: 'blue',
    kind: 'attack',
    rarity: 'uncommon',
    name: 'ゼロトラスト制裁監査',
    lore: '敵に与えた妨害・脆弱・ウイルス等の異常が多いほど監査スコアが跳ね上がり、厳しい制裁を下す。',
    levels: {
      1: stats(1, '2ダメージ＋状態異常1種類につき2ダメージ＋ジャミング1T。', hit(2), debuffScale(2, 'single'), jamSingle(1)),
      2: stats(1, '3ダメージ＋状態異常1種類につき3ダメージ＋ジャミング1T。', hit(3), debuffScale(3, 'single'), jamSingle(1)),
    },
    branches: [
      branch('zta_lockdown', '完全封鎖オーディット', stats(1, '敵全体2＋状態異常1種類につき3ダメージ＋全体ジャム1T。', hit(2, 1, 'all'), debuffScale(3, 'all'), jamAll(1))),
      branch('zta_purge', '特権剥奪エクスキュート', stats(1, 'FW貫通3＋状態異常1種類につき貫通4ダメージ＋ジャム1T＋FW3。', hit(3, 1, 'single', true), debuffScale(4, 'single', true), jamSingle(1), fw(3))),
    ],
  },
  sentinel_protocol: {
    id: 'sentinel_protocol',
    affiliation: 'blue',
    kind: 'defense',
    rarity: 'rare',
    name: 'センチネル制圧プロトコル',
    lore: '多層防壁・全体ジャミング・脆弱化・迎撃反撃を同時に起動し、戦場を完全に支配する。',
    levels: {
      1: stats(2, 'FW8＋全体ジャム1T＆脆弱1T＋反撃4。', fw(8), jamAll(1), vulnAll(1), counter(4)),
      2: stats(2, 'FW10＋全体ジャム2T＆脆弱1T＋反撃6。', fw(10), jamAll(2), vulnAll(1), counter(6)),
    },
    branches: [
      branch('sp_citadel', '永続シタデル要塞', install(2, '毎ターンFW+3＆反撃+2＋即FW8＋全体ジャム1T。戦闘中1回。', persist('turnBlock', 3), persist('turnRetaliate', 2), fw(8), jamAll(1))),
      branch('sp_verdict', '制圧ジャッジメント', stats(2, '全体ジャム1T＆脆弱1T＋FW6＋敵全体に状態異常1種類につき4ダメージ。', jamAll(1), vulnAll(1), fw(6), debuffScale(4, 'all'))),
      branch('sp_repair', '高機動センチネル展開', stats(1, '1EN・FW7＋HP3回復＋全体ジャム1T＋反撃3。', fw(7), heal(3), jamAll(1), counter(3))),
    ],
  },

  // ========== ウイルス工作員 (thermal) ==========
  worm_broadcast: {
    id: 'worm_broadcast',
    affiliation: 'thermal',
    kind: 'attack',
    rarity: 'common',
    name: 'ワーム一斉感染',
    lore: 'サブネット全体へ自己複製ワームをばら撒き、接続中の全ノードを同時にウイルス感染させる。',
    levels: {
      1: stats(1, '敵全体に2ダメージ＋敵全体にウイルス2。', hit(2, 1, 'all'), burnAll(2)),
      2: stats(1, '敵全体に2ダメージ＋敵全体にウイルス3。', hit(2, 1, 'all'), burnAll(3)),
    },
    branches: [
      branch('wb_plague', 'パンデミック拡散', stats(1, '敵全体に3ダメージ＋敵全体にウイルス5。', hit(3, 1, 'all'), burnAll(5))),
      branch('wb_jam', '妨害ワーム散布', stats(1, '敵全体に2ダメージ＋敵全体にウイルス3＋全体ジャミング1T。', hit(2, 1, 'all'), burnAll(3), jamAll(1))),
    ],
  },
  mutation_catalyst: {
    id: 'mutation_catalyst',
    affiliation: 'thermal',
    kind: 'utility',
    rarity: 'uncommon',
    name: '変異触媒ペイロード',
    lore: 'すでに感染したウイルスの複製速度を急上昇させ、指数関数的に感染量を増大させる。',
    levels: {
      1: stats(1, '敵1体のウイルスを1.5倍(増加最大5)＋1枚引く。', multBurn(1.5, 'single', 5), draw(1)),
      2: stats(1, '敵1体のウイルスを1.5倍(増加最大8)＋1枚引く。', multBurn(1.5, 'single', 8), draw(1)),
    },
    branches: [
      branch('mc_omega', '臨界変異バースト', stats(1, '敵1体のウイルスを1.5倍(増加最大12)＋ウイルスを即時発動。', multBurn(1.5, 'single', 12), trigBurn(1, 'single'))),
      branch('mc_pandemic', '全域パンデミック変異', stats(1, '敵全体のウイルスを1.5倍(増加最大8)＋1枚引く。', multBurn(1.5, 'all', 8), draw(1))),
    ],
  },
  parasite_trojan: {
    id: 'parasite_trojan',
    affiliation: 'thermal',
    kind: 'attack',
    rarity: 'uncommon',
    name: '寄生トロイの木馬',
    lore: '敵が抱える状態異常の隙に深く寄生し、防御壁を貫きながら自身の耐久を補強する。',
    levels: {
      1: stats(1, 'ウイルス2＋状態異常1種類につきFW貫通2ダメージ＋FW2。', burn(2), debuffScale(2, 'single', true), fw(2)),
      2: stats(1, 'ウイルス2＋状態異常1種類につきFW貫通3ダメージ＋FW3。', burn(2), debuffScale(3, 'single', true), fw(3)),
    },
    branches: [
      branch('pt_leech', '深層リーチ寄生体', stats(1, 'ウイルス2＋状態異常1種類につきFW貫通4ダメージ＋HP2回復＋FW3。', burn(2), debuffScale(4, 'single', true), heal(2), fw(3))),
      branch('pt_cocktail', '複合デバフ混入', stats(1, 'ウイルス2＋状態異常1種類につきFW貫通3ダメージ＋脆弱1T＋ジャム1T。', burn(2), debuffScale(3, 'single', true), vulnAll(1), jamAll(1))),
    ],
  },
  zero_day_pandemic: {
    id: 'zero_day_pandemic',
    affiliation: 'thermal',
    kind: 'utility',
    rarity: 'rare',
    name: 'ゼロデイ・パンデミック',
    lore: 'ゼロデイ感染を常駐型としてネットワーク全体に埋め込み、毎ターン止まらない感染拡大を引き起こす。',
    levels: {
      1: install(1, '毎ターン敵全体にウイルス+1＋敵全体にウイルス3。戦闘中1回。', persist('turnBurnAll', 1), burnAll(3)),
      2: install(1, '毎ターン敵全体にウイルス+2＋敵全体にウイルス3。戦闘中1回。', persist('turnBurnAll', 2), burnAll(3)),
    },
    branches: [
      branch('zdp_biohazard', '自己増殖バイオハザード', install(1, '毎ターン敵全体にウイルス+3＋敵全体のウイルスを1.5倍(増加最大6)。戦闘中1回。', persist('turnBurnAll', 3), multBurn(1.5, 'all', 6))),
      branch('zdp_detonate', '連鎖ゼロデイ起爆', install(1, '毎ターン敵全体にウイルス+2＋敵全体にウイルス3＋全体のウイルスを即時発動。戦闘中1回。', persist('turnBurnAll', 2), burnAll(3), trigBurn(1, 'all'))),
      branch('zdp_lock', '感染封鎖ネットワーク', install(1, '毎ターン敵全体にウイルス+2＆FW+3＋全体ジャム1T。戦闘中1回。', persist('turnBurnAll', 2), persist('turnBlock', 3), jamAll(1))),
    ],
  },
};
