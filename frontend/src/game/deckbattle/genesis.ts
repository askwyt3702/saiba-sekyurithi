export const GENESIS_RIGHTS = {
  genesis_bandwidth: ['完全帯域解放', '毎ターン帯域+1。初戦闘手順で捨て札にノイズ2枚。', 'bus'],
  genesis_guard: ['最終防衛権限', '戦闘開始時FW+18。獲得時に最大HP−9。', 'shield'],
  genesis_compute: ['無限演算プロトコル', '毎ターン通常ドロー+1。初手は合計1枚減る。', 'cache'],
  genesis_rebuild: ['再構築権限', '未改造のカードを最大2枚選び、防衛拡張（使用時FW+3）を付与。', 'filter'],
  genesis_purge: ['完全浄化', '呪いをすべて除去し、最大HPと現在HPを+7。', 'heal'],
  genesis_forbidden: ['禁断の管理者権限', '各ターンの最初の攻撃に+5。代償はゼロデイ感染1枚。', 'key'],
  genesis_backup: ['最終バックアップ', 'ラン中1回、致死ダメージから最大HPの25%で復帰。バックアップコアが先に発動。', 'siphon'],
  genesis_evolve: ['進化の特異点', 'カードを最大2枚選んでLv.3にし、通常の分岐進化を選択。', 'forensics'],
} as const;

export type GenesisId = keyof typeof GENESIS_RIGHTS;
export const GENESIS_IDS = Object.keys(GENESIS_RIGHTS) as GenesisId[];
