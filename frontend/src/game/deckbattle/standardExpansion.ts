// 標準侵入者の拡張カード10枚(カード調整 Phase 2、2026-12-10)。
// 4つの構築を作る:強襲演算型(攻撃モード)・戦術防衛型(防御モード)・自律演算型(解析モード)・三位一体型(切り替え)。
// 一覧と画像の置き場所は docs/deckbattle-standard-new-cards.md。数値は特に書かない限り、モードの上乗せ(攻撃+3・防御FW+3など)を含まない基本値。
// 説明文は cardKit の部品から作る(数値と説明文がずれないようにするため)。
import {
  bonusHit, branch, card, cardTable, dmg, draw, energy, fw, inMode, install, installDiscount, jamAll, jamOne, kindBonus, later, modeTrigger,
  nextAtk, protocolShift, stats, trinity, vulnAll,
} from './cardKit';
import type { CardDefinition } from './types';

// ---------- 戦術防衛型(防御モード):守りを攻撃の準備と次のターンの帯域につなげる ----------
const DEFENSE: CardDefinition[] = [
  card({
    id: 'multilayer_inspect', name: '多層パケット検査', kind: 'defense', rarity: 'common', affiliation: 'balanced',
    lore: '通信を何層にも分けて中身まで調べる。怪しいパケットは止めて、攻撃の手を鈍らせる。',
    l1: stats(1, fw(5), inMode('defense', jamOne(1))),
    l2: stats(1, fw(8), inMode('defense', jamOne(1))),
    branches: [
      branch('inspect_deep', '深層パケット検査', stats(1, fw(8), inMode('defense', jamOne(2)))),
      branch('inspect_wide', '広域通信遮断', stats(1, fw(6), inMode('defense', jamAll(1)))),
    ],
  }),
  card({
    id: 'defense_reverse', name: '防衛データ逆解析', kind: 'attack', rarity: 'uncommon', affiliation: 'balanced',
    lore: '防いだ攻撃の記録を逆にたどり、相手の弱いところを割り出して撃ち返す。',
    l1: stats(1, dmg(6), kindBonus('defense', 'defense', 3, 12)),
    l2: stats(1, dmg(8), kindBonus('defense', 'defense', 4, 16)),
    branches: [
      branch('reverse_pierce', '防衛演算貫通砲', stats(1, dmg(10, { pierce: true }), kindBonus('defense', 'defense', 5, 25, { pierce: true }))),
      branch('reverse_wide', '広域逆解析', stats(1, dmg(6, { all: true }), kindBonus('defense', 'defense', 3, 15, { all: true }))),
    ],
  }),
  card({
    id: 'emergency_reserve', name: '緊急リソース確保', kind: 'defense', rarity: 'uncommon', affiliation: 'balanced', oncePerTurn: true,
    lore: '守りを固めながら、予備の回線を次の手番のために押さえておく。',
    l1: stats(1, fw(4), inMode('defense', later({ energy: 1 }))),
    l2: stats(1, fw(7), inMode('defense', later({ energy: 1 }))),
    branches: [
      branch('reserve_line', '予備回線解放', stats(1, fw(5), inMode('defense', later({ energy: 2 })))),
      branch('reserve_optimize', '防衛資源最適化', stats(1, fw(8), inMode('defense', later({ energy: 1, draw: 1 })))),
    ],
  }),
  card({
    id: 'adaptive_security', name: 'アダプティブ・セキュリティ', kind: 'utility', rarity: 'rare', affiliation: 'balanced',
    lore: '防御のたびに攻撃側の手口を学習し、守りの合間に反撃の準備を整える。',
    l1: install(2, fw(6), modeTrigger('defense', 'defense', 3, nextAtk(6))),
    l2: install(2, fw(10), modeTrigger('defense', 'defense', 3, nextAtk(9))),
    branches: [
      branch('adaptive_tactical', '戦術適応防衛網', install(1, fw(8), modeTrigger('defense', 'defense', 2, nextAtk(10)))),
      branch('adaptive_unified', '統合防衛システム', install(2, fw(12), modeTrigger('defense', 'defense', 3, nextAtk(12), draw(1)))),
      branch('adaptive_auto', '自律防衛演算', install(2, fw(8), modeTrigger('defense', 'defense', 2, nextAtk(6), energy(1)))),
    ],
  }),
];

// ---------- 強襲演算型(攻撃モード):攻撃を重ねて大技につなげる ----------
const ASSAULT: CardDefinition[] = [
  card({
    id: 'zeroday_offensive', name: 'ゼロデイ一斉侵攻', kind: 'attack', rarity: 'uncommon', affiliation: 'balanced',
    lore: '未公開の穴を複数の機器へ同時に突く。崩れた防御に、後続の攻撃がなだれ込む。',
    l1: stats(2, dmg(10, { all: true }), inMode('attack', vulnAll(1))),
    l2: stats(2, dmg(14, { all: true }), inMode('attack', vulnAll(1))),
    branches: [
      branch('offensive_wide', '広域ゼロデイ侵攻', stats(2, dmg(18, { all: true }), inMode('attack', vulnAll(2)))),
      branch('offensive_rapid', '高速侵攻シーケンス', stats(1, dmg(10, { all: true }), inMode('attack', vulnAll(1)))),
    ],
  }),
  card({
    id: 'kernel_overload', name: 'カーネル・オーバーロード', kind: 'attack', rarity: 'rare', affiliation: 'balanced', oncePerTurn: true,
    lore: '攻撃で揺さぶった中枢に処理を流し込み、限界を超えさせて落とす。',
    l1: stats(3, dmg(24), kindBonus('attack', 'attack', 5, 25)),
    l2: stats(3, dmg(32), kindBonus('attack', 'attack', 6, 30)),
    branches: [
      branch('overload_collapse', 'カーネル完全崩壊', stats(3, dmg(40, { pierce: true }), kindBonus('attack', 'attack', 8, 40, { pierce: true }))),
      branch('overload_rapid', '高速演算破壊砲', stats(2, dmg(25), kindBonus('attack', 'attack', 5, 25))),
      branch('overload_wide', '広域システム崩壊', stats(3, dmg(22, { all: true }), kindBonus('attack', 'attack', 4, 20, { all: true }))),
    ],
  }),
];

// ---------- 自律演算型(解析モード):常駐を早く置き、補助カードを回して攻撃する ----------
const AUTONOMOUS: CardDefinition[] = [
  card({
    id: 'process_preanalysis', name: 'プロセス事前解析', kind: 'utility', rarity: 'common', affiliation: 'balanced', oncePerTurn: true,
    lore: '常駐させるプログラムの動きを先に調べ、置くまでの手間を減らす。',
    l1: stats(1, draw(2), inMode('recon', installDiscount(1))),
    l2: stats(1, draw(3), inMode('recon', installDiscount(1))),
    branches: [
      branch('preanalysis_fast', '高速プロセス解析', stats(0, draw(2), inMode('recon', installDiscount(1)))),
      branch('preanalysis_parallel', '並列事前コンパイル', stats(1, draw(3), inMode('recon', installDiscount(2)))),
    ],
  }),
  card({
    id: 'distributed_compute', name: '分散演算ネットワーク', kind: 'utility', rarity: 'rare', affiliation: 'balanced',
    lore: '乗っ取った機器の空き時間を束ね、解析が進むたびに一斉に負荷をかける。',
    l1: install(2, modeTrigger('recon', 'utility', 3, bonusHit(6, { all: true }))),
    l2: install(2, modeTrigger('recon', 'utility', 3, bonusHit(9, { all: true }))),
    branches: [
      branch('distributed_hyper', '超並列演算網', install(1, modeTrigger('recon', 'utility', 3, bonusHit(12, { all: true })))),
      branch('distributed_cluster', '自律演算クラスター', install(2, modeTrigger('recon', 'utility', 2, bonusHit(8, { all: true }), fw(5)))),
      branch('distributed_quantum', '量子分散コンピューティング', install(2, modeTrigger('recon', 'utility', 3, bonusHit(10, { all: true }), energy(1)))),
    ],
  }),
];

// ---------- 三位一体型(切り替え):3つのモードを使いこなす ----------
const TRINITY: CardDefinition[] = [
  card({
    id: 'dynamic_protocol', name: '動的プロトコル最適化', kind: 'utility', rarity: 'uncommon', affiliation: 'balanced', oncePerTurn: true,
    lore: '今の構えを使い切ってから、次に必要な構えへ組み替える。',
    l1: stats(1, protocolShift({ attack: nextAtk(6), defense: fw(8), recon: draw(2) })),
    l2: stats(1, protocolShift({ attack: nextAtk(9), defense: fw(11), recon: draw(3) })),
    branches: [
      branch('dynamic_instant', '瞬間プロトコル再構築', stats(0, protocolShift({ attack: nextAtk(6), defense: fw(8), recon: draw(2) }))),
      branch('dynamic_full', '完全適応アルゴリズム', stats(1, protocolShift({ attack: nextAtk(12), defense: fw(15), recon: draw(4) }))),
    ],
  }),
  card({
    id: 'trinity_protocol', name: 'トリニティ・プロトコル', kind: 'attack', rarity: 'rare', affiliation: 'balanced', oncePerTurn: true,
    lore: '攻め・守り・解析をひと巡りした者だけが組める一撃。標準侵入者の切り札。',
    l1: stats(2, dmg(12), trinity(bonusHit(18), fw(12), draw(2))),
    l2: stats(2, dmg(16), trinity(bonusHit(24), fw(15), draw(2))),
    branches: [
      branch('trinity_breaker', 'トリニティ・ブレイカー', stats(2, dmg(20), trinity(bonusHit(40), fw(15), draw(2)))),
      branch('trinity_guardian', 'トリニティ・ガーディアン', stats(2, dmg(16), trinity(bonusHit(24), fw(35), draw(2)))),
      branch('trinity_omega', 'トリニティ・オメガ', stats(1, dmg(12), trinity(bonusHit(24), fw(15), draw(3)))),
    ],
  }),
];

export const STANDARD_EXPANSION_LIST: CardDefinition[] = [...DEFENSE, ...ASSAULT, ...AUTONOMOUS, ...TRINITY];
export const STANDARD_EXPANSION_CARDS: Record<string, CardDefinition> = cardTable(STANDARD_EXPANSION_LIST);
