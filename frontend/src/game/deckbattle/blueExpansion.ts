import { branch, card, cardTable, draw, energy, fw, install, oncePerTurn, stats } from './cardKit';
import type { BlueReward, CardEffect, CardStats } from './types';

const effect = (text: string, value: CardEffect) => ({ text, effects: [value] });
const limited = (data: CardStats) => oncePerTurn(data);
const counter = (amount: number) => effect(`反撃${amount}`, { type: 'retaliate', amount });
const decoy = (hp: number) => effect(`デコイHP${hp}`, { type: 'deployDecoy', hp });
const hunt = effect('ハンティング開始', { type: 'startHunting' });
const trace = (amount: number) => effect(`ハンティング中は敵全体に痕跡+${amount}`, { type: 'trace', amount, target: 'all' });
const rewardText = (reward: BlueReward) => [
  reward.fw && `FW${reward.fw}`, reward.energy && `EN+${reward.energy}`,
  reward.draw && `${reward.draw}ドロー`, reward.retaliate && `反撃${reward.retaliate}`,
].filter(Boolean).join('＋');
const recycle = (amount: number, gain: number, draws = 0) => limited(stats(0,
  effect(`FW${amount}を消費（不足時は使用不可）`, { type: 'spendFw', amount }),
  energy(gain), ...(draws ? [draw(draws)] : [])));
const analytics = (cost: number, base: number, extra: number, block = 0) => limited(stats(cost, draw(base),
  effect(`このターンに防御カードを2枚以上使用済みなら追加${extra}ドロー${block ? `＋FW${block}` : ''}`,
    { type: 'afterDefenses', count: 2, draw: extra, fw: block })));
const stance = (block: number, amount: number, reward: BlueReward) => limited(stats(1, fw(block), counter(amount),
  effect(`次の反撃時、次ターンに${rewardText(reward)}。敵ターン終了で失効し、最も強い待機効果だけを保持`,
    { type: 'counterStance', reward })));
const intercept = (cost: number, amount: number, reward: BlueReward) => install(cost, counter(amount),
  effect(`反撃時、次ターンに${rewardText(reward)}（1ラウンド2回まで）`, { type: 'blueInstall', trigger: 'counter', reward }));
const cannon = (base: number, max: number, multiplier: number, target: 'single' | 'all' = 'single', pierce = false) =>
  limited(stats(1, effect(`FWを最大${max}消費し、${target === 'all' ? '敵全体に' : ''}${base}＋消費FW×${multiplier}の${pierce ? '貫通' : ''}ダメージ`,
    { type: 'fwBurst', base, max, multiplier, target, pierce })));
const reactor = (cost: number, block: number, threshold: number, reward: BlueReward) => install(cost, fw(block),
  effect(`カードでFWを計${threshold}消費するごとに${rewardText(reward)}（1ターン2回まで、進捗はターンごとにリセット）`,
    { type: 'blueInstall', trigger: 'fw', threshold, reward }));
const mirror = (block: number, hp: number, amount: number) => stats(1, fw(block), decoy(hp), trace(amount));
const soc = (cost: number, hp: number, reward: BlueReward, setupTrace = 0, turnTrace = 0, boot = false): CardStats => {
  const data = install(cost, decoy(hp), hunt, effect(
    `敵を初特定すると${rewardText(reward)}（個体ごとに戦闘中1回、1ラウンド2回まで。敵ターンなら次ターンに獲得）${turnTrace ? `。毎ターン開始時に敵全体に痕跡+${turnTrace}` : ''}`,
    { type: 'blueInstall', trigger: 'identify', reward, turnTrace }), ...(setupTrace ? [trace(setupTrace)] : []));
  return boot ? { ...data, keywords: ['innate'], text: 'ブート。' + data.text } : data;
};
const sanction = (base: number, perType: number, cap: number, target: 'single' | 'all' = 'single', pierce = false) =>
  effect(`${target === 'all' ? '敵全体に' : ''}${base}＋状態異常1種類につき${perType}（追加上限${cap}）の${pierce ? '貫通' : ''}ダメージ`,
    { type: 'statusBurst', base, perType, cap, target, pierce });
const isolate = (cost: number, jam: number, vuln: number, base: number, extra: number, cap: number, block = 0) => stats(cost,
  ...(block ? [fw(block)] : []), effect(`敵全体にジャミング${jam}T`, { type: 'jam', amount: jam }),
  effect(`敵全体に脆弱${vuln}T`, { type: 'vulnerable', amount: vuln }), sanction(base, extra, cap, 'all'));

export const BLUE_EXPANSION_LIST = [
  card({ id: 'defense_bandwidth_reuse', name: '防衛帯域再利用', kind: 'utility', rarity: 'common', affiliation: 'blue',
    lore: '防壁の余剰を帯域へ変換する。', l1: recycle(6, 1), l2: recycle(4, 1), branches: [
      branch('efficient_bandwidth_conversion', '高効率帯域変換', recycle(8, 2)),
      branch('defense_resource_rebuild', '防衛資源再構築', recycle(4, 1, 2)),
    ] }),
  card({ id: 'defense_log_analysis', name: '防衛ログ解析', kind: 'utility', rarity: 'common', affiliation: 'blue',
    lore: '防御の記録から次の手を選ぶ。', l1: analytics(1, 2, 1), l2: analytics(1, 3, 1), branches: [
      branch('fast_defense_log', '高速防衛ログ処理', analytics(0, 2, 1)),
      branch('integrated_defense_analysis', '統合防衛データ解析', analytics(1, 3, 2, 5)),
    ] }),
  card({ id: 'intercept_stance', name: '迎撃スタンス', kind: 'defense', rarity: 'uncommon', affiliation: 'blue',
    lore: '敵の攻撃を受けて次の手の資源を確保する。', l1: stance(6, 5, { energy: 1 }), l2: stance(9, 7, { energy: 1 }), branches: [
      branch('high_output_intercept', '高出力迎撃態勢', stance(10, 12, { energy: 1 })),
      branch('intercept_resource_recovery', '迎撃資源回収態勢', stance(8, 6, { energy: 2, draw: 1 })),
    ] }),
  card({ id: 'autonomous_interception', name: '自律迎撃システム', kind: 'utility', rarity: 'rare', affiliation: 'blue',
    lore: '迎撃のたびに防御網を強化する。', l1: intercept(2, 4, { fw: 5, draw: 1 }), l2: intercept(2, 7, { fw: 8, draw: 1 }), branches: [
      branch('fast_autonomous_interception', '高速自律迎撃網', intercept(1, 6, { fw: 6, draw: 1 })),
      branch('intercept_energy_reactor', '迎撃エネルギー回収炉', intercept(2, 8, { fw: 5, draw: 1, energy: 1 })),
      branch('absolute_reflection_defense', '絶対反射防衛機構', intercept(2, 12, { fw: 10, retaliate: 5 })),
    ] }),
  card({ id: 'compressed_firewall_cannon', name: '圧縮防壁砲', kind: 'attack', rarity: 'uncommon', affiliation: 'blue',
    lore: '防壁を圧縮し、一撃に変える。', l1: cannon(6, 10, 2), l2: cannon(8, 12, 2), branches: [
      branch('hypercompressed_piercer', '超圧縮貫通砲', cannon(10, 15, 3, 'single', true)),
      branch('wide_firewall_blast', '広域防壁炸裂砲', cannon(6, 12, 2, 'all')),
    ] }),
  card({ id: 'firewall_cycle_reactor', name: '防壁循環リアクター', kind: 'utility', rarity: 'rare', affiliation: 'blue',
    lore: '使った防壁から新たな稼働資源を回収する。', l1: reactor(2, 8, 10, { energy: 1, draw: 1 }), l2: reactor(2, 12, 8, { energy: 1, draw: 1 }), branches: [
      branch('compact_cycle_reactor', '小型高効率リアクター', reactor(1, 10, 8, { energy: 1, draw: 1 })),
      branch('supercritical_reactor', '超臨界エネルギー炉', reactor(2, 15, 12, { energy: 2, draw: 1 })),
      branch('perpetual_firewall_cycle', '永久防壁循環機関', reactor(2, 12, 10, { energy: 1, draw: 2, fw: 5 })),
    ] }),
  card({ id: 'camouflage_mirror_node', name: '偽装ミラーノード', kind: 'defense', rarity: 'common', affiliation: 'blue',
    lore: '偽装したノードに攻撃を誘い込む。', l1: mirror(4, 6, 1), l2: mirror(6, 9, 1), branches: [
      branch('multi_camouflage_server', '多重偽装サーバー', mirror(8, 15, 1)),
      branch('backtrace_mirror_node', '逆探知ミラーノード', mirror(5, 8, 3)),
    ] }),
  card({ id: 'integrated_soc', name: '統合SOC監視網', kind: 'utility', rarity: 'rare', affiliation: 'blue',
    lore: '個体の初特定を防衛資源へつなげる。', l1: soc(2, 8, { fw: 8, draw: 1, energy: 1 }),
    l2: soc(2, 12, { fw: 12, draw: 2, energy: 1 }), branches: [
      branch('rapid_soc_network', '即応型SOC監視網', soc(1, 10, { fw: 10, draw: 1, energy: 1 }, 0, 0, true)),
      branch('wide_threat_center', '全域脅威分析センター', soc(2, 15, { fw: 15, draw: 2, energy: 2 }, 2)),
      branch('autonomous_defense_command', '自律サイバー防衛司令部', soc(2, 12, { fw: 10, draw: 1, energy: 1 }, 0, 1)),
    ] }),
  card({ id: 'sanction_packet', name: '制裁パケット', kind: 'attack', rarity: 'uncommon', affiliation: 'blue',
    lore: '敵に残る妨害をまとめて突く。', l1: stats(1, sanction(6, 5, 20)), l2: stats(1, sanction(9, 7, 28)), branches: [
      branch('privileged_sanction', '特権制裁パケット', stats(1, sanction(12, 10, 40, 'single', true))),
      branch('wide_sanction_packet', '広域制裁パケット', stats(1, sanction(8, 7, 28, 'all'))),
    ] }),
  card({ id: 'absolute_isolation_protocol', name: '絶対隔離プロトコル', kind: 'attack', rarity: 'rare', affiliation: 'blue',
    lore: '敵ネットワークを封鎖し、弱点へ一斉に攻撃する。', l1: isolate(3, 2, 2, 10, 6, 24),
    l2: isolate(3, 2, 2, 15, 8, 32), branches: [
      branch('complete_suppression_judgment', '完全制圧ジャッジメント', isolate(3, 3, 3, 20, 12, 48)),
      branch('rapid_isolation_sequence', '高速隔離シーケンス', isolate(2, 2, 2, 12, 7, 28)),
      branch('absolute_lockdown_zone', '絶対封鎖防衛領域', isolate(3, 3, 2, 15, 8, 32, 25)),
    ] }),
];

export const BLUE_EXPANSION_CARDS = cardTable(BLUE_EXPANSION_LIST);
