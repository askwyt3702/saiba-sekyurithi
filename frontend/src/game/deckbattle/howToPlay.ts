// 遊び方の説明(画面は components/DeckBattle/HowToPlayModal.tsx)。
// 数値はルールの定数から作るので、調整しても説明がずれない。
import { GLOSSARY } from './glossary';
import type { GameIconName } from './icons';
import { DRAW_PER_TURN, ENERGY_PER_TURN, MAX_HAND_SIZE } from './battle';
import { FLOOR_PLAN, MAP_TOTAL_FLOORS } from './map';
import type { StorageLike } from './profile';
import {
  BATTLE_WIN_HEAL_RATIO,
  START_BONUS_CHOICES,
  START_BONUS_DEFINITIONS,
  BATTLE_XP_REWARD,
  BATTLE_XP_REWARD_BIG,
  MAX_EVENT_STREAK,
  QUIZ_XP_REWARD,
  REST_HEAL_RATIO,
  RECON_COIN_DROP_RATE,
  STARTING_RECON_COINS,
  VULN_EVENT_FAIL_DAMAGE,
  XP_TO_LV2,
  XP_TO_LV3,
} from './run';
import { LOADOUT_DEFINITIONS, MAX_SECURITY_LEVEL } from './roguelike';
import { MAX_TOOLS } from './tools';

export interface HowToPlayItem {
  /** 用語やアイコン(太字で出す) */
  term: string;
  text: string;
}

export interface HowToPlayPage {
  title: string;
  icon: GameIconName;
  lead: string;
  items: HowToPlayItem[];
}

export const HOW_TO_PLAY_SEEN_KEY = 'cyber_mystery_deck_how_to_play_seen_v1';

const KIND_LABEL: Record<string, string> = {
  start: '起動ノード',
  shop: '全部が闇市',
  rest: '全部が休憩',
};

/** 段の役割の説明(map.ts の FLOOR_PLAN から作る) */
function describeFloorPlan(): string {
  const parts: string[] = [];
  let from = 0;
  for (let i = 1; i <= FLOOR_PLAN.length; i++) {
    const prev = FLOOR_PLAN[from];
    const cur = FLOOR_PLAN[i];
    if (cur && cur.name === prev.name) continue;
    const range = from + 1 === i ? `${from + 1}段目` : `${from + 1}〜${i}段目`;
    const what = prev.fixed ? KIND_LABEL[prev.fixed] ?? prev.fixed : prev.name === 'EARLY' ? '序盤(戦闘・クイズ・ハプニング)' : prev.name === 'MID' ? '中盤(強敵・休憩が出始める)' : '終盤(強敵が増える)';
    parts.push(`${range}:${what}`);
    from = i;
  }
  parts.push(`${MAP_TOTAL_FLOORS}段目:ボス`);
  return parts.join(' → ');
}

export function buildHowToPlayPages(): HowToPlayPage[] {
  const bonusNames = Object.values(START_BONUS_DEFINITIONS).map((b) => b.name).join('・');
  const loadouts = Object.values(LOADOUT_DEFINITIONS);
  const hps = loadouts.map((l) => l.maxHp);
  const healPercent = Math.round(BATTLE_WIN_HEAL_RATIO * 100);
  return [
    {
      title: 'このゲームの目的',
      icon: 'target',
      lead: `分岐マップは各ACT ${MAP_TOTAL_FLOORS}段。ACT 1突破後はECHO、深層ネットワークのボス撃破後はGENESISに遭遇する。ACT 3の最終ボスを倒すと作戦完了。`,
      items: [
        { term: 'マップ', text: `マスを終えるたびにマップが出て、線でつながった次のマスから行き先を選ぶ。マップは毎回ランダムに作られるが、段ごとの役割は決まっている(${describeFloorPlan()})。全部の道が最後は1体のボスに集まる。` },
        { term: '起動ノード', text: `スタート地点。出発前の強化を${START_BONUS_CHOICES}つから1つ選ぶ(${bonusNames}のどれかが出る)。` },
        { term: '道の選び方', text: 'HPが少なければ休憩のある道、デッキが強ければ強敵のある道、など状況で選ぶ。上のバーの「マップを見る」でいつでも確認できる。' },
        { term: '初期ビルド', text: `ランを始める前に${loadouts.length}種類から選ぶ(${loadouts.map((l) => l.name).join('・')})。HP・デッキ・最初の常駐ツールが変わる。` },
        { term: 'HP(回線耐久)', text: `最大HPは初期ビルドで${Math.min(...hps)}〜${Math.max(...hps)}。次のマスにも引き継ぐ。通常の戦闘に勝つと最大HPの${healPercent}%回復する。` },
        { term: '高難度モード', text: `セキュリティLv.0〜${MAX_SECURITY_LEVEL}を選べる。Lvが上がるほど敵が強くなり、Lv.3以上は自分の最大HPも減る(内容は出撃画面に表示)。まずはLv.0から。` },
        { term: 'デッキ', text: '攻撃・防御・補助のカードの山。戦闘の報酬や闇市で、カードを足したり減らしたりできる。' },
        { term: '自動保存', text: '確定したランの進行はこのブラウザに保存され、読み込み直しても再開できる。' },
      ],
    },
    {
      title: '戦闘の流れ',
      icon: 'battle',
      lead: '自分のターンにカードを使い、「ターン終了」を押すと敵が動く。これをくり返して、敵を全部倒せば勝ち。',
      items: [
        { term: '帯域(EN)', text: `カードを使うのに必要なエネルギー。毎ターン${ENERGY_PER_TURN}に戻り、余った分は次のターンに持ち越さない。カードの左上の数字が必要な帯域。` },
        { term: '手札', text: `毎ターン${DRAW_PER_TURN}枚引く(最大${MAX_HAND_SIZE}枚)。使わなかったカードはターン終了で捨て札へ。山札が尽きたら捨て札を混ぜて戻す。` },
        { term: '使い方', text: 'カードをクリックすると使う。敵が2体以上いるときは、攻撃カードを選んでから狙う敵をクリックする(Escでやめる)。' },
        { term: 'FW(ファイアウォール)', text: '受けるダメージを先に引いてくれる盾。次の自分のターンが始まると0に戻る。' },
        { term: '敵の予告', text: '敵の頭の上に、次のターンにすることが出る。攻撃 / FWを張る / 攻撃力アップ / 検知(次のターンの帯域−1) / ノイズを入れる。予告を見て、守るか攻めるかを決める。' },
      ],
    },
    {
      title: 'カードが育つ',
      icon: 'sprout',
      lead: 'このゲームのいちばんの特徴。カードは1枚ずつ経験値を持ち、経験値を渡したカードが強くなる。どのカードを伸ばすかを選ぶ。',
      items: [
        { term: '経験値', text: `戦闘に勝つと、選んだ1枚に経験値+${BATTLE_XP_REWARD}(強敵・ボスは+${BATTLE_XP_REWARD_BIG})。1枚を集中して進化させるか、何枚かを広く強くするかを選ぶ。クイズの正解や休憩マスでも強くできる。` },
        { term: 'Lv.2', text: `経験値${XP_TO_LV2}で自動で強くなる。` },
        { term: 'Lv.3(進化)', text: `経験値${XP_TO_LV3}で、2〜3種類の進化先から1つを選ぶ。同じ名前のカードでも、別々の進化先にできる。` },
        { term: '報酬', text: '戦闘に勝つと、カード3枚から1枚をもらう・デッキのカードを1枚消す・スキップ、から選べる。' },
      ],
    },
    {
      title: '用語',
      icon: 'book',
      lead: 'カードや敵の説明に出てくる言葉。敵の下に出る印も同じ意味。',
      items: [
        // 意味の文は glossary.ts と共通(カードの言葉にカーソルを合わせたときの説明と同じ)
        ...(['weakness', 'vulnerable', 'jam', 'burn', 'retaliate', 'pierce', 'nextAttack', 'combo', 'noise'] as const).map((key) => ({
          term: GLOSSARY[key].term,
          text: GLOSSARY[key].text,
        })),
      ],
    },
    {
      title: 'イベント・コイン・ツール',
      icon: 'tools',
      lead: '戦闘以外のマスと、戦いを助ける道具。',
      items: [
        { term: 'クイズのマス', text: `セキュリティの3択クイズ。正解すると次の問題に挑める(最大${MAX_EVENT_STREAK}問)。正解するほど報酬が良くなる(1問目:経験値+${QUIZ_XP_REWARD} → 2問目:回復・カード追加・カード削除のどれか → 3問目:常駐ツールかレアカード)。脆弱性診断で間違えるとHP−${VULN_EVENT_FAIL_DAMAGE}。` },
        { term: '解析コイン', text: `${STARTING_RECON_COINS}枚で始まり、倒した敵から${Math.round(RECON_COIN_DROP_RATE * 100)}%で出る。クイズの「事前調査」(はずれの選択肢を1つ消す)と闇市で使う。` },
        { term: '闇市', text: 'コインで回復・使い捨てツール・カードの削除・常駐ツールと交換できるマス。' },
        { term: 'ハプニング', text: 'ランダムな出来事。HPを払って大きな見返りを狙うか、安全な方を選ぶ。' },
        { term: '休憩・保守', text: `道中とボスの直前の段にある整備マス。HPを最大の${Math.round(REST_HEAL_RATIO * 100)}%回復する・カードを1つ上のレベルにする・カードを1枚消す、から1つ選ぶ。` },
        { term: '使い捨てツール', text: `戦闘中に帯域0で使える道具(最大${MAX_TOOLS}個)。最初に「緊急パッチ」(HP回復)を1個持っている。` },
        { term: '常駐ツール', text: '手に入れると、その後の戦闘でずっと効く(毎ターンFW+3など)。' },
      ],
    },
    {
      title: 'カード基地と記録',
      icon: 'layers',
      lead: 'ランをやり直しても残る記録。ミッション選択画面から開く。',
      items: [
        { term: 'カード基地', text: '図鑑(出会ったカード・敵)、弱点ノート(間違えたクイズの復習)、戦績、実績が見られる。' },
        { term: '弱点ノート', text: '間違えたクイズを復習して正解すると、次のランの開始時に解析コインが増える。' },
        { term: 'プレイヤー登録', text: '名前を登録すると、カード基地の記録がサーバーにも保存される(パスワードは使わない)。登録しなくても遊べる。' },
        { term: '試用高速成長', text: '試作用の設定。ONにすると経験値が多く入り、すぐ進化を試せる。普段はOFF。' },
      ],
    },
  ];
}

function browserStorage(): StorageLike | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

/** 遊び方をもう見たか(初めて戦闘画面を開いたときだけ自動で出すため) */
export function hasSeenHowToPlay(storage: StorageLike | null = browserStorage()): boolean {
  try {
    return storage?.getItem(HOW_TO_PLAY_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function markHowToPlaySeen(storage: StorageLike | null = browserStorage()): void {
  try {
    storage?.setItem(HOW_TO_PLAY_SEEN_KEY, '1');
  } catch {
    // 保存できない環境では、毎回出るだけなので無視する
  }
}
