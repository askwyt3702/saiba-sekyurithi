export const CACHE_RELICS = {
  boot_shield: ['初期防衛プロトコル', '戦闘開始時にFW+6', 'common', 'filter'],
  reserve_cell: ['予備バッテリー', '初ターンの帯域+1', 'common', 'energy'],
  fast_cache: ['高速キャッシュ', '戦闘開始時に1枚引く', 'common', 'cache'],
  repair_nanites: ['修復ナノマシン', '勝利時、HPが半分以下ならHP+2', 'common', 'heal'],
  collector: ['データ収集器', '通常戦でコインが落ちなければ解析コイン+1', 'common', 'miner'],
  strike_chip: ['攻撃補助チップ', '戦闘中の初攻撃にダメージ+3', 'common', 'scraper'],
  tool_case: ['予備ツールケース', 'ツール所持上限+1', 'common', 'cache'],
  study_ai: ['学習補助AI', 'クイズ正解時にHP+2', 'common', 'forensics'],
  chain_cpu: ['連鎖演算装置', 'ターン中の3枚目の攻撃後に敵1体へ4ダメージ', 'uncommon', 'scraper'],
  defense_chip: ['防衛同期チップ', 'ターン中の3枚目の防御でFW+6', 'uncommon', 'filter'],
  auto_analysis: ['自動解析エンジン', '3ターンごとに追加ドロー1枚', 'uncommon', 'forensics'],
  rebuild: ['再構築モジュール', '休憩での回復量+5', 'uncommon', 'heal'],
  xp_amp: ['経験値増幅器', '戦闘に勝ったあとカードに渡す経験値+1', 'uncommon', 'forensics'],
  panic_shield: ['緊急防衛装置', '被弾でHPが30%以下になったときFW+8（戦闘に1回）', 'uncommon', 'filter'],
  reseller: ['データ転売装置', 'カード報酬を見送ると解析コイン+1', 'uncommon', 'miner'],
  dual_exec: ['二重実行コア', '戦闘中の初めての防御カードの基本効果を追加で1回発動', 'rare', 'bus'],
  adaptive_ai: ['適応型防衛AI', '実HPへの累計被ダメージが15以上になったときFW+10（戦闘に1回）', 'rare', 'filter'],
  full_analysis: ['完全解析システム', '戦闘のカード報酬候補+1', 'rare', 'forensics'],
  evolution_catalyst: ['進化触媒', '戦闘に勝ったあと経験値を渡したカードがレベルアップすると解析コイン+1', 'rare', 'energy'],
  backup_core: ['バックアップコア', '初めて致死ダメージを受けたとき最大HPの25%で復帰', 'rare', 'heal'],
} as const;

export type CacheRelicId = keyof typeof CACHE_RELICS;
