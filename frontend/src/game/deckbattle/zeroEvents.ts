import { CURSES, type CurseId } from './curses';
import type { MysteryEventDefinition } from './roguelike';

export const ZERO_EVENT_IDS = ['forbidden_vault', 'tainted_compiler', 'quarantine_sector', 'lost_admin',
  'infected_terminal', 'final_backup_sector', 'malicious_deal', 'zero_resonance'] as const;
export type ZeroEventId = typeof ZERO_EVENT_IDS[number];

export const ZERO_EVENT_CURSES: Partial<Record<ZeroEventId, CurseId>> = {
  forbidden_vault: 'memory_leak', tainted_compiler: 'surveillance_tag', infected_terminal: 'infected_file',
  malicious_deal: 'curse_backdoor', zero_resonance: 'data_destruction',
};

const leave = { id: 'leave', label: '立ち去る', riskTag: '安全', tone: 'safe', description: '何も変更しない。' } as const;
const safe = (id: string, label: string, description: string) =>
  ({ id, label, riskTag: '選択', tone: 'neutral' as const, description });
function risky(id: ZeroEventId, label: string, benefit: string) {
  const curse = ZERO_EVENT_CURSES[id];
  return { id: 'risk', label, riskTag: '呪い', tone: 'risk' as const,
    description: curse ? `${benefit}。代償は「${CURSES[curse][0]}」。${CURSES[curse][1]}` : benefit };
}

export const ZERO_EVENTS: Record<ZeroEventId, MysteryEventDefinition> = {
  forbidden_vault: { id: 'forbidden_vault', icon: 'cache', title: '禁断のデータ保管庫', lead: '封印された装備を解析する。',
    choices: [risky('forbidden_vault', '装備を回収', '未所持の希少レリック1個'), safe('coin', '端末だけ調べる', '解析コイン1枚。'), leave] },
  tainted_compiler: { id: 'tainted_compiler', icon: 'forensics', title: '汚染されたコンパイラー', lead: '改造に使えるコードが残っている。',
    choices: [risky('tainted_compiler', 'コードを入手', '高速処理でカードを1枚改造可能'), safe('safe', '安全に抽出', '2コインで高速処理を1回使用可能。'), leave] },
  quarantine_sector: { id: 'quarantine_sector', icon: 'filter', title: '隔離領域', lead: '隔離処理でデッキから呪いを取り除ける。',
    choices: [safe('hp', '回線を使う', 'HP−6で先頭の呪いを1枚除去。'), safe('pay', '専用回線を使う', '2コインで先頭の呪いを1枚除去。'), leave] },
  lost_admin: { id: 'lost_admin', icon: 'key', title: '失われた管理者権限', lead: '管理者の保守領域を発見した。',
    choices: [safe('relic', '管理資材を引き継ぐ', '最大HP−6と引き換えに未所持の希少レリック1個。'),
      safe('xp', '手順を学ぶ', '先頭の成長可能なカードにXP+2。'), leave] },
  infected_terminal: { id: 'infected_terminal', icon: 'noise', title: '感染端末', lead: '隔離された端末にカードのバックアップが残る。',
    choices: [risky('infected_terminal', 'カードを完全復元', 'レアカード1枚'), safe('coin', '安全な領域を回収', '解析コイン1枚。'), leave] },
  final_backup_sector: { id: 'final_backup_sector', icon: 'heal', title: '最終バックアップ領域', lead: '復元処理を1回だけ実行できる。',
    choices: [safe('heal', '回線を復元', 'HP+18。'), safe('remove', '呪いを隔離', '先頭の呪いを1枚除去。'),
      safe('xp', 'カードを復元', '先頭の成長可能なカードにXP+2。'), leave] },
  malicious_deal: { id: 'malicious_deal', icon: 'shop', title: '悪意のある取引', lead: '古い取引端末が報酬を提示している。',
    choices: [risky('malicious_deal', '契約を受諾', '解析コイン4枚'), safe('tool', '浄化パッチを回収', 'ツール1個。'), leave] },
  zero_resonance: { id: 'zero_resonance', icon: 'thermal', title: '零域の残響', lead: '中枢に残った記録を再構成する。',
    choices: [risky('zero_resonance', '記録を解放', 'レアカード1枚と解析コイン2枚'),
      safe('xp', '部分的に復元', '先頭の成長可能なカードにXP+2。'), leave] },
};
