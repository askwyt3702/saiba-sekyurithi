// 戦闘中に帯域0で使える使い捨て緊急ツール(ポーション枠・最大2個)。
import type { ToolDefinition, ToolId } from './types';

export const MAX_TOOLS = 2;

export const TOOL_DEFINITIONS: Record<ToolId, ToolDefinition> = {
  cleanse_patch: { id: 'cleanse_patch', name: '浄化パッチ', icon: 'patch', description: 'デバフを2種類まで浄化する。' },
  status_shield: { id: 'status_shield', name: '状態異常防止モジュール', icon: 'filter', description: '次に受けるデバフを1回防ぐ。' },
  hotfix: {
    id: 'hotfix',
    name: '緊急パッチ',
    icon: 'patch',
    description: '回線耐久(HP)を 12 回復する。',
  },
  overclock: {
    id: 'overclock',
    name: '帯域ブースト',
    icon: 'overclock',
    description: 'このターンの帯域を +2 する。',
  },
  packet_purge: {
    id: 'packet_purge',
    name: 'ノイズ破棄',
    icon: 'packetPurge',
    description: '手札の「ノイズ」をすべて消し、カードを 2 枚引く。',
  },
  jammer_pulse: {
    id: 'jammer_pulse',
    name: 'ジャミング波',
    icon: 'jammer',
    description: '敵全体に「脆弱(2T)」と「ジャミング(2T)」を付与する。',
  },
};

export const ALL_TOOL_IDS: ToolId[] = ['hotfix', 'overclock', 'packet_purge', 'jammer_pulse', 'cleanse_patch', 'status_shield'];
