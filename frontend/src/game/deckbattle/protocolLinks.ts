// 今ある標準侵入者のカードを、プロトコル切替の3つの戦略に振り分ける(2026-12-08)。
// 各カードの全レベル・全進化先の最後に、戦略に合う一文(「攻撃モードなら:〜」など)を足す。
// 足す効果は対象を選ばないもの(FW・ドロー・次の攻撃・帯域)だけにする(全体攻撃の進化先でも対象選びが変わらないように)。
// 企画は docs/deckbattle-character-identity-proposal.md の4-4・4-6。
import { draw, energy, fw, ifSwitched, inMode, later, nextAtk, protocolCharge, switchFw, type Part } from './cardKit';
import type { CardDefinition, CardStats } from './types';

export type ProtocolStrategy = 'attack_stay' | 'recon_stay' | 'switch_chain';

export const PROTOCOL_STRATEGY_LABEL: Record<ProtocolStrategy, string> = {
  attack_stay: '攻撃居座り',
  recon_stay: '解析居座り',
  switch_chain: '切り替え連打',
};

interface ProtocolLink {
  strategy: ProtocolStrategy;
  part: Part;
  /** 進化先ごとの例外。null ならその進化先には足さない(カード調整 Phase 2) */
  branchParts?: Readonly<Record<string, Part | null>>;
}

export const PROTOCOL_LINKS: Record<string, ProtocolLink> = {
  // 攻撃居座り(手札温存バースト):攻撃モードのまま大技をためて撃つ
  packet_burst: { strategy: 'attack_stay', part: inMode('attack', draw(1)) },
  hybrid_cloud: { strategy: 'attack_stay', part: inMode('attack', nextAtk(3)) },
  // バック特化は防御カードに作り直したので、攻撃モードの一文を足さない(カード調整 Phase 2)
  full_stack: { strategy: 'attack_stay', part: inMode('attack', nextAtk(4)), branchParts: { fullstack_back: null } },
  script_auto: { strategy: 'attack_stay', part: inMode('attack', draw(1)) },
  graceful_shutdown: { strategy: 'attack_stay', part: inMode('attack', nextAtk(3)) },
  // カード調整 Phase 2:極限クロック突破は攻撃モードの上乗せ+4→+8、冷却コンデンサ併用は「防御モードなら:FW4」に替える
  overvolt: { strategy: 'attack_stay', part: inMode('attack', nextAtk(4)), branchParts: { ov_surge: inMode('attack', nextAtk(8)), ov_safe: inMode('defense', fw(4)) } },
  burst_budget: { strategy: 'attack_stay', part: inMode('attack', draw(1)) },
  quantum_decrypt: { strategy: 'attack_stay', part: inMode('attack', nextAtk(5)) },
  // 解析居座り(常駐デーモン):解析モードで引きながら常駐を積む
  backdoor: { strategy: 'recon_stay', part: inMode('recon', energy(1)) },
  cron_daemon: { strategy: 'recon_stay', part: inMode('recon', fw(3)) },
  daemon_orchestrator: { strategy: 'recon_stay', part: inMode('recon', fw(5)) },
  job_scheduler: { strategy: 'recon_stay', part: inMode('recon', later({ draw: 1 })) },
  root_hypervisor: { strategy: 'recon_stay', part: inMode('recon', energy(1)) },
  capacity_plan: { strategy: 'recon_stay', part: inMode('recon', later({ draw: 1 })) },
  checkpoint_buffer: { strategy: 'recon_stay', part: inMode('recon', later({ draw: 1 })) },
  buffer_restore: { strategy: 'recon_stay', part: inMode('recon', fw(3)) },
  // 切り替え連打(高速サイクル):毎ターン切り替えて、切り替えた回数で強くなる
  route_switch: { strategy: 'switch_chain', part: ifSwitched(draw(1)) },
  pipeline_loop: { strategy: 'switch_chain', part: ifSwitched(draw(1)) },
  config_sync: { strategy: 'switch_chain', part: ifSwitched(draw(1)) },
  microservice: { strategy: 'switch_chain', part: ifSwitched(draw(1)) },
  adaptive_packet: { strategy: 'switch_chain', part: switchFw(2, 6) },
  load_balancer: { strategy: 'switch_chain', part: switchFw(2, 6) },
  version_control: { strategy: 'switch_chain', part: switchFw(2, 8) },
  log_tamper: { strategy: 'switch_chain', part: switchFw(1, 4) },
  fallback_protocol: { strategy: 'switch_chain', part: protocolCharge(1) },
};

function linked<T extends CardStats>(stats: T, part: Part): T {
  return { ...stats, effects: [...stats.effects, ...part.effects], text: `${stats.text}${part.text}。` };
}

/** カード定義の表に、戦略の一文を足す(cards.ts で1回だけ呼ぶ) */
export function applyProtocolLinks(definitions: Record<string, CardDefinition>): void {
  for (const [id, link] of Object.entries(PROTOCOL_LINKS)) {
    const def = definitions[id];
    if (!def) throw new Error(`protocol link: unknown card ${id}`);
    // 開発中の再読み込みで2回呼ばれても、一文を二重に足さない
    if (def.levels[1].text.endsWith(`${link.part.text}。`)) continue;
    // 定義そのものを書き換える(ほかの表から同じ定義を参照しているため。applyPhase2CardBalance と同じやり方)
    def.levels = { 1: linked(def.levels[1], link.part), 2: linked(def.levels[2], link.part) };
    def.branches = def.branches.map((branch) => {
      const part = link.branchParts && branch.id in link.branchParts ? link.branchParts[branch.id] : link.part;
      return part ? linked(branch, part) : branch;
    });
  }
}
