// レッドチームの拡張カード10枚(カード調整 Phase 3、2026-12-10)。
// 4つの構築を作る:権限・瞬間火力型・連撃特化型・自傷・狂戦士型・処刑・撃破連鎖型。攻撃することで守りと手札を得る。
// 一覧と画像の置き場所は docs/deckbattle-red-new-cards.md。数値は特に書かない限り、権限・レリック・改造の上乗せを含まない基本値。
// 説明文は cardKit の部品から作る(数値と説明文がずれないようにするため)。
import {
  autoStrike, bonusHit, branch, card, cardTable, counterTrigger, deathChain, dmg, draw, energy, fw, heal, hitsFw, hpPaidBonus, hpPaidFw,
  ifHits, ifLow, ifPrivilege, install, nextAtk, note, onKill, oncePerTurn, restStrike, retext, self, sentences, stats, vuln,
} from './cardKit';
import type { CardDefinition } from './types';

/** 致命プロセス破壊の数値。説明文は読みやすいよう文を分けて書く(カード調整 Phase 3.1。性能は Phase 3 のまま) */
const FATAL = { damage: 14, bonus: 8, draw: 1, energy: 1 };

// ---------- 権限・瞬間火力型:権限を上げ、攻撃しながら守る ----------
const PRIVILEGE: CardDefinition[] = [
  card({
    id: 'privilege_assault', name: '特権侵攻命令', kind: 'attack', rarity: 'uncommon', affiliation: 'red',
    lore: '奪った管理者権限で、攻撃と同時に防御システムを味方に付ける。',
    l1: stats(1, dmg(8), ifPrivilege('root', fw(10))),
    l2: stats(1, dmg(11), ifPrivilege('root', fw(13))),
    branches: [
      branch('privilege_defense', '特権防衛命令', stats(1, dmg(11), ifPrivilege('admin', fw(16)))),
      branch('privilege_supreme', '最高権限強襲', stats(1, dmg(14), ifPrivilege('root', fw(8), draw(1)))),
    ],
  }),
];

// ---------- 連撃特化型:ヒット数を稼いで、守り・手札・追加攻撃に変える ----------
const COMBO: CardDefinition[] = [
  card({
    id: 'chain_buffer', name: '連鎖バッファ解放', kind: 'utility', rarity: 'common', affiliation: 'red', oncePerTurn: true,
    lore: '連撃でためた通信バッファを一気に開放し、次の手を引き寄せる。',
    l1: stats(1, draw(2), ifHits(4, draw(1))),
    l2: stats(1, draw(2), ifHits(3, draw(2))),
    branches: [
      branch('buffer_cycle', '高速バッファ循環', stats(0, draw(1), ifHits(3, draw(2)))),
      branch('buffer_accel', '連撃演算加速', stats(1, draw(3), ifHits(4, nextAtk(8)))),
    ],
  }),
  card({
    id: 'offensive_wall', name: '攻勢防壁', kind: 'defense', rarity: 'uncommon', affiliation: 'red',
    lore: '撃ち込んだ攻撃の反動を集めて、そのまま装甲に変える。',
    l1: stats(1, fw(4), hitsFw(2, 16)),
    l2: stats(1, fw(6), hitsFw(2, 20)),
    branches: [
      branch('wall_fortress', '連撃要塞', stats(1, fw(6), hitsFw(3, 30))),
      branch('wall_reverse', '攻勢反転装甲', oncePerTurn(stats(0, fw(2), hitsFw(2, 14)))),
    ],
  }),
  card({
    id: 'hyper_combo', name: 'ハイパーコンボエンジン', kind: 'utility', rarity: 'rare', affiliation: 'red',
    lore: '多重の演算コアが連撃の数を数え、一定の数ごとに全方位へ追撃を放つ。',
    l1: install(2, counterTrigger('hits', 6, 2, autoStrike(8))),
    l2: install(1, counterTrigger('hits', 6, 2, autoStrike(10))),
    branches: [
      branch('combo_rapid', '超高速連鎖演算', install(1, counterTrigger('hits', 4, 3, autoStrike(10)))),
      branch('combo_saturate', '飽和殲滅エンジン', install(1, counterTrigger('hits', 8, 2, autoStrike(24, true)))),
      branch('combo_adaptive', '戦闘適応エンジン', install(1, counterTrigger('hits', 6, 2, autoStrike(10), fw(8), draw(1)))),
    ],
  }),
];

// ---------- 自傷・狂戦士型:HP を払って、帯域・火力・守りを得る ----------
const BERSERK: CardDefinition[] = [
  card({
    id: 'blood_barrier', name: '血の障壁', kind: 'defense', rarity: 'common', affiliation: 'red', oncePerTurn: true,
    lore: '自分の回線を削って、帯域を使わずに防壁を張る。',
    l1: stats(0, self(2), fw(8)),
    l2: stats(0, self(2), fw(11)),
    branches: [
      branch('blood_armor', '鮮血装甲', stats(0, self(3), fw(18))),
      branch('blood_cycle', '血液循環防壁', stats(0, self(1), fw(9), draw(1))),
    ],
  }),
  card({
    id: 'damage_limiter', name: '損傷リミッター解除', kind: 'attack', rarity: 'uncommon', affiliation: 'red',
    lore: '受けた損傷の分だけ出力の上限を外す。削れた体力が、そのまま一撃の重さになる。',
    l1: stats(1, dmg(7), hpPaidBonus(3, 18)),
    l2: stats(1, dmg(10), hpPaidBonus(3, 24)),
    branches: [
      branch('limiter_release', '限界損傷解放', stats(1, dmg(12), hpPaidBonus(4, 32))),
      branch('limiter_convert', '損傷エネルギー転換', stats(1, dmg(8, { pierce: true }), hpPaidBonus(2, 16, { pierce: true }), hpPaidFw(2, 16))),
    ],
  }),
  card({
    id: 'crimson_reactor', name: 'クリムゾン・リアクター', kind: 'utility', rarity: 'rare', affiliation: 'red',
    lore: '流れ出た分の出力を回収する危険な動力炉。体力を払うほど、守りと手札が湧いてくる。',
    l1: install(2, counterTrigger('hpPaid', 4, 2, fw(6), draw(1))),
    l2: install(1, counterTrigger('hpPaid', 4, 2, fw(8), draw(1))),
    branches: [
      branch('reactor_eternal', '紅蓮永久機関', install(1, counterTrigger('hpPaid', 4, 2, fw(8), energy(1), draw(1)))),
      branch('reactor_crystal', '血晶防衛炉', install(1, counterTrigger('hpPaid', 3, 2, fw(12), draw(1)))),
      branch('reactor_critical', '臨界暴走炉', install(0, counterTrigger('hpPaid', 3, 2, nextAtk(10), draw(1)))),
    ],
  }),
];

// ---------- 処刑・撃破連鎖型:弱った敵を狙い、撃破を次の攻撃につなげる ----------
const EXECUTE: CardDefinition[] = [
  card({
    id: 'terminal_mark', name: '終端マーキング', kind: 'attack', rarity: 'common', affiliation: 'red',
    lore: '弱った敵に終了の印を付ける。次の一撃は、迷わずそこへ吸い込まれる。',
    l1: stats(1, dmg(5), ifLow(0.5, draw(1), nextAtk(4))),
    l2: stats(1, dmg(8), ifLow(0.5, draw(1), nextAtk(6))),
    branches: [
      branch('mark_instant', '即時処刑照準', oncePerTurn(stats(0, dmg(5), ifLow(0.5, draw(1), nextAtk(4))))),
      branch('mark_lethal', '致命領域マーキング', stats(1, dmg(10), ifLow(0.7, vuln(2), draw(1), nextAtk(6)))),
    ],
  }),
  card({
    id: 'process_kill', name: 'プロセス強制終了', kind: 'attack', rarity: 'uncommon', affiliation: 'red', oncePerTurn: true,
    lore: '敵のプログラムを強制的に終了させる処刑コード。止めた分の資源は自分のものになる。',
    l1: stats(1, dmg(10, { pierce: true }), onKill(energy(1), draw(2))),
    l2: stats(1, dmg(14, { pierce: true }), onKill(energy(1), draw(2))),
    branches: [
      branch('kill_chain', '連続プロセス抹殺', stats(1, dmg(18, { pierce: true }), onKill(energy(2), draw(2)))),
      branch('kill_fatal', '致命プロセス破壊', sentences(1,
        retext(dmg(FATAL.damage, { pierce: true }), `貫通${FATAL.damage}ダメージ`),
        retext(ifLow(0.5, bonusHit(FATAL.bonus, { pierce: true }), draw(FATAL.draw)), `攻撃前の敵HPが50%以下なら、追加貫通${FATAL.bonus}ダメージ＋${FATAL.draw}ドロー`),
        retext(onKill(energy(FATAL.energy)), `撃破時、帯域+${FATAL.energy}`),
        note('同じカードは1ターン1回'))),
    ],
  }),
  card({
    id: 'death_chain', name: 'デス・チェインプロトコル', kind: 'utility', rarity: 'rare', affiliation: 'red',
    lore: '倒れた敵の接続をたどって、残りの敵へ破壊を連鎖させる赤いネットワーク。',
    l1: install(1, deathChain({ kill: [nextAtk(8), fw(8)], half: [draw(1)] })),
    l2: install(1, deathChain({ kill: [nextAtk(12), fw(10)], half: [draw(2)] })),
    branches: [
      branch('chain_annihilate', '連鎖殲滅命令', install(1, deathChain({ kill: [restStrike(12), nextAtk(12), fw(10)], half: [draw(2)] }))),
      branch('chain_doom', '終末処刑プロトコル', install(1, deathChain({ lowStrike: { amount: 5, max: 4 }, half: [nextAtk(10), draw(2)] }))),
      branch('chain_devour', 'リソース捕食機構', install(0, deathChain({ kill: [heal(4), energy(1), fw(10)], half: [draw(2), fw(8)], healCap: 12 }))),
    ],
  }),
];

export const RED_EXPANSION_LIST: CardDefinition[] = [...PRIVILEGE, ...COMBO, ...BERSERK, ...EXECUTE];
export const RED_EXPANSION_CARDS: Record<string, CardDefinition> = cardTable(RED_EXPANSION_LIST);
