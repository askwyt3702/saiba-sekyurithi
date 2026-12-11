// 今あるカードに付けるキーワード(2026-12-09)。キーワードの決まりは keywords.ts、付ける表はここにまとめる。
// どの戦略にも1枚は入るようにした。
// - ブート:戦略を決める核カード。Lv.1 から付けると毎回1ターン目に出て強すぎるので、Lv.2 に強化したときから付く(進化先にも残す)
// - キャッシュ:条件がそろうまで握っておきたい締めのカード
// - 消去・揮発:付けると弱くなるので、そのカードの定義で数値を上げてある
import { withKeywords } from './keywords';
import type { CardDefinition, CardKeyword } from './types';

interface KeywordAssignment {
  keyword: CardKeyword;
  /** 'all' は全レベル・全進化先、'lv2' は Lv.2 と進化先だけ */
  from: 'all' | 'lv2';
  /** 付けない進化先 */
  except?: readonly string[];
}

const boot: KeywordAssignment = { keyword: 'innate', from: 'lv2' };
const cache: KeywordAssignment = { keyword: 'retain', from: 'all' };
const exhaust: KeywordAssignment = { keyword: 'exhaust', from: 'all' };
const volatile: KeywordAssignment = { keyword: 'ethereal', from: 'all' };

export const CARD_KEYWORD_ASSIGNMENTS: Readonly<Record<string, KeywordAssignment>> = {
  // ブート(核カード)
  brute_force: boot, // レッド:連撃ラッシュ
  line_burnout: boot, // レッド:強行突破
  active_honeypot: boot, // ブルー:デコイ増殖
  full_defense: boot, // ブルー:要塞FW
  threat_intel: boot, // ブルー:脅威ハンティング
  worm_engine: boot, // ウイルス:自己増殖ワーム
  chain_detonation: boot, // ウイルス:ロジックボム
  protocol_override: boot, // 標準:攻撃居座り
  daemon_overseer: boot, // 標準:解析居座り
  hot_swap: boot, // 標準:切り替え連打
  // キャッシュ(条件がそろうまで握る)
  kernel_takeover: cache, // root# になるまで
  desperate_breach: cache, // HPが減るまで
  phalanx_wall: cache, // FWを積むまで
  account_ban: cache, // 敵が特定されるまで
  critical_mass: cache, // ウイルスをためるまで
  remote_trigger: cache, // 爆弾を並べるまで
  exploit_db: cache, // 大技を引くまで
  // 消去(1回きりのぶん強い)
  zero_day: exhaust,
  burst_budget: exhaust,
  cryptojack: exhaust,
  // 揮発(そのターンに使わないと消えるぶん強い)
  // 先制突破(1EN・貫通)には付けない(2026-12-10、カード調整 Phase 3)
  rapid_entry: { ...volatile, except: ['rapid_entry_breach'] },
  spark_gap: volatile,
  zero_click: volatile,
};

export function applyCardKeywords(definitions: Record<string, CardDefinition>): void {
  for (const [id, { keyword, from, except = [] }] of Object.entries(CARD_KEYWORD_ASSIGNMENTS)) {
    const def = definitions[id];
    if (!def) throw new Error(`card keyword: unknown card ${id}`);
    // 定義そのものを書き換える(applyProtocolLinks と同じやり方)。withKeywords は付いているものを二重に足さない
    def.levels = { 1: from === 'all' ? withKeywords(def.levels[1], keyword) : def.levels[1], 2: withKeywords(def.levels[2], keyword) };
    def.branches = def.branches.map((branch) => (except.includes(branch.id) ? branch : withKeywords(branch, keyword)));
  }
}
