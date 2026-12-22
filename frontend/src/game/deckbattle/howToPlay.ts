// 遊び方の説明(画面は components/DeckBattle/HowToPlayModal.tsx)。
// 数値はルールの定数から作るので、調整しても説明がずれない。
import { GLOSSARY } from './glossary';
import type { GameIconName } from './icons';
import { BURN_TURNS, DRAW_PER_TURN, ENERGY_PER_TURN, MAX_HAND_SIZE } from './battle';
import { FLOOR_PLAN, MAP_TOTAL_FLOORS } from './map';
import type { StorageLike } from './profile';
import { ADAPTIVE_FILTER_FW } from './relics';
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
  SHOP_CARD_COST,
  STARTING_RECON_COINS,
  VULN_EVENT_FAIL_DAMAGE,
  XP_TO_LV2,
  XP_TO_LV3,
} from './run';
import { LOADOUT_DEFINITIONS, MAX_SECURITY_LEVEL } from './roguelike';
import { MAX_TOOLS, TOOL_DEFINITIONS } from './tools';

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
  const toolSummary = Object.values(TOOL_DEFINITIONS)
    .map((t) => `${t.name}(${t.description.replace(/。$/, '')})`)
    .join(' ／ ');

  return [
    {
      title: 'このゲームの目的',
      icon: 'target',
      lead: `分岐マップは各ACT ${MAP_TOTAL_FLOORS}段。ACT 1突破後は強化イベント「ECHO」、ACT 2(深層ネットワークのボス撃破後)は「GENESIS」に遭遇する。ACT 3の最終ボスを倒すと作戦完了。`,
      items: [
        { term: 'マップ', text: `マスを終えるたびにマップが出て、線でつながった次のマスから行き先を選ぶ。マップは毎回ランダムに作られるが、段ごとの役割は決まっている(${describeFloorPlan()})。全部の道が最後は1体のボスに集まる。` },
        { term: '起動ノード', text: `スタート地点。出発前の強化を${START_BONUS_CHOICES}つから1つ選ぶ(${bonusNames}のどれかが出る)。` },
        { term: '道の選び方', text: 'HPが少なければ休憩のある道、デッキが強ければ強敵のある道、など状況で選ぶ。上のバーの「マップを見る」でいつでも確認できる。' },
        { term: '初期ビルド', text: `ランを始める前に${loadouts.length}種類から選ぶ(${loadouts.map((l) => l.name).join('・')})。HP・デッキ・最初のレリック(常駐ツール)が変わる。` },
        { term: 'HP(回線耐久)', text: `最大HPは初期ビルドで${Math.min(...hps)}〜${Math.max(...hps)}。次のマスにも引き継ぐ。戦闘に勝っても回復しないので、休憩・クイズ・緊急パッチで回復する(レッドチームだけは、通常の戦闘に勝つと最大HPの${healPercent}%回復する)。` },
        { term: '高難度モード', text: `セキュリティLv.0〜${MAX_SECURITY_LEVEL}を選べる。Lvが上がるほど敵が強くなり、Lv.3以上は自分の最大HPも減る(内容は出撃画面に表示)。まずはLv.0から。` },
        { term: 'デッキと自動保存', text: '攻撃・防御・補助のカードの山を戦闘報酬や闇市で強化・圧縮する。進行はこのブラウザに自動保存され、読み込み直しても再開できる。' },
      ],
    },
    {
      title: '戦闘と帯域(マナ)',
      icon: 'energy',
      lead: '自分のターンに帯域(マナ/EN)を使ってカードを出し、「ターン終了」を押すと敵が動く。敵を全部倒せば勝利。',
      items: [
        { term: '帯域(マナ/EN)', text: `カードを使うためのエネルギー(マナ)。毎ターン${ENERGY_PER_TURN}に戻り、余った分は次のターンに持ち越さない。カード左上の数字が必要なコスト。解析コンボや常備ツール・レリックで増やせる。` },
        { term: '手札・山札・捨て札', text: `毎ターン${DRAW_PER_TURN}枚引く(最大${MAX_HAND_SIZE}枚)。使わなかった手札はターン終了で捨て札へ。山札が0になると捨て札を自動でシャッフルして山札に戻す。` },
        { term: '操作方法(PC/スマホ)', text: 'PCはカードにカーソルで詳細拡大、クリックで使用（敵が複数なら対象をクリック、Escで解除）。スマホ横画面は1回目タップで拡大確認、もう1回タップ（または敵タップ）で発動。' },
        { term: 'FW(ファイアウォール)', text: '受けるダメージをHPより先に受け止める盾。次の自分のターン開始時に0に戻るため、敵が攻撃してくるターンに張るのが基本。' },
        { term: '敵の行動予告', text: '敵の頭上に次の行動が出る。攻撃(赤) / FW防御(青) / 強化・検知・ノイズ混入(紫)。予告を見て「守るターン」と「攻めるターン」を判断しよう。' },
        { term: 'ノイズと検知', text: '敵が混ぜる「ノイズ」は使えないお邪魔カードで手札をふさぐ(戦闘後に消滅)。「検知」を受けると次のターンの帯域(マナ)が減る。' },
      ],
    },
    {
      title: 'ダメージ・コンボ・ウイルス',
      icon: 'burn',
      lead: 'ただ殴るだけでなく、解析コンボ・弱点倍率・ウイルス・FW貫通を組み合わせると大ダメージを狙える。',
      items: [
        { term: 'ダメージの基本', text: '通常攻撃はまず敵のFW(盾)を削り、残りがHPに届く。攻撃強化「次の攻撃+N」や「2回発動」を乗せると一気に火力が伸びる。' },
        { term: '弱点(×1.5)と脆弱(×1.5)', text: '敵ごとに弱点(連撃・貫通・ウイルス・全体)があり、合う攻撃は1.5倍ダメージ(狙う時に「WEAK ×1.5」表示)。さらに「脆弱」状態の敵は受けるダメージが1.5倍になる。' },
        { term: 'FW貫通', text: '敵がどれだけ厚いFW(盾)を張っていても無視して、HPに直接ダメージを与える。高防御の敵やボス対策の要。' },
        { term: '解析コンボ', text: `1ターンに1回、補助カード(青)のあとに攻撃カード(赤)を使うと発動し、帯域(マナ)が +1 回復する。レリック「適応型フィルター」があればさらにFW+${ADAPTIVE_FILTER_FW}も付く。` },
        { term: 'ウイルス(継続ダメージ)', text: `敵に付与すると、毎ターン自分のターン終了時(敵が行動する前)にFWを無視して直接HPダメージ。${BURN_TURNS}ターン続き、重ねがけするとダメージ量が加算され残りターンも延長される。` },
        { term: 'ジャミング・反撃・常駐', text: '「ジャミング」は敵の攻撃を30%低下、「反撃」は攻撃を受けたときに自動で反撃ダメージ(FWで完封しても発動)。「毎ターン(常駐効果)」カードは戦闘中ずっと自動発動する。' },
        { term: 'ACT 04のBEAST', text: '残りHPの割合で行動が変わる。1ターンに与えられるHPダメージに上限はなく、FW・適応・ウイルス耐性による軽減は適用される。' },
      ],
    },
    {
      title: 'レリックと常備ツール',
      icon: 'tools',
      lead: 'カード以外にも「自動で効き続けるレリック」と「0ENで即使える常備ツール」が攻略のカギ。',
      items: [
        { term: 'レリック(常駐ツール)', text: '手に入れると画面上部のバーに並び、以後の戦闘でずっと自動で発動する強力装備（毎ターンFW+3、毎ターン帯域+1、開幕全体脆弱など）。' },
        { term: 'レリックの入手先', text: '起動ノードの強化、セキュリティクイズ3問連続正解、データキャッシュ、闇市(コイン3枚)、ACT突破時のECHO/GENESISなどで獲得できる。' },
        { term: '常備ツール(使い切り)', text: `戦闘中に画面上部のバー(レリックの右)から帯域(マナ)0でいつでも発動できる切り札（最大${MAX_TOOLS}個まで所持）。使うと消費されるが、帯域を温存したまま攻守を立て直せる。` },
        { term: '主な常備ツール一覧', text: toolSummary },
        { term: '使い分けのコツ', text: '「帯域ブースト」は1ターンで一気に倒し切りたいときに、「緊急パッチ」は強敵戦やボス戦のピンチに、「ノイズ破棄」は手札詰まり解消に温存しておくと強力。' },
      ],
    },
    {
      title: 'カードが育つ・進化',
      icon: 'sprout',
      lead: 'このゲームの最大の特徴。カード1枚ごとに経験値をためて、Lv.2強化 → Lv.3の分岐進化で自分だけの切り札を作る。',
      items: [
        { term: '経験値', text: `戦闘に勝つと、選んだ1枚に経験値+${BATTLE_XP_REWARD}(強敵・ボスは+${BATTLE_XP_REWARD_BIG})。1枚を集中して進化させるか、何枚かを広く強くするかを選ぶ。クイズの正解や休憩マスでも強くできる。` },
        { term: 'Lv.2(自動強化)', text: `経験値${XP_TO_LV2}で自動で強くなる。ダメージ・FW量や追加効果が強化される。` },
        { term: 'Lv.3(分岐進化)', text: `経験値${XP_TO_LV3}で、2〜3種類の進化先から1つを選ぶ。同じ名前のカードでも、1枚ずつ別々の進化先にできる。` },
        { term: '報酬とデッキ圧縮', text: '戦闘に勝つと「カード3枚から1枚追加」「不要カード1枚削除」「スキップ」から選べる。不要カードを減らすと強いカードを引きやすくなる。' },
        { term: 'カード改造・変換', text: `強敵・キャッシュ・闇市ではカードに特殊効果(初手確定・コスト減など)を付ける「改造」や、闇市(コイン${SHOP_CARD_COST}枚)でのカード購入・変換もできる。` },
      ],
    },
    {
      title: 'イベント・コイン・マップ',
      icon: 'map',
      lead: '戦闘以外のマスを活用して、HP回復・デッキ圧縮・レリック収集を進めよう。',
      items: [
        { term: 'クイズのマス', text: `セキュリティの3択クイズ。正解すると次の問題に挑める(最大${MAX_EVENT_STREAK}問)。1問目:経験値+${QUIZ_XP_REWARD} → 2問目:回復・カード追加・削除 → 3問目:レリックかレアカード。脆弱性診断の不正解はHP−${VULN_EVENT_FAIL_DAMAGE}。` },
        { term: '解析コイン', text: `${STARTING_RECON_COINS}枚で始まり、通常敵から${Math.round(RECON_COIN_DROP_RATE * 100)}%でドロップ・強敵撃破で確定+1・データキャッシュや弱点ノート復習でも入手できる。クイズの「事前調査」と闇市で使う。` },
        { term: '闇市', text: '解析コインでHP回復・常備ツール補充・カード購入/変換・不要カード削除・レリック購入ができる重要補給マス。' },
        { term: '休憩・保守', text: `道中とボス直前にある整備マス。HPを最大の${Math.round(REST_HEAL_RATIO * 100)}%回復する・カードを1つ上のレベルに強化・不要カードを1枚削除、から1つ選ぶ。` },
        { term: 'ECHO / GENESIS', text: 'ACT 1突破後に遭遇する「ECHO」では特殊権限やレリックを獲得でき、ACT 2ボス撃破後の「GENESIS」ではカードの改造・再構築を行える。' },
        { term: 'ハプニング・キャッシュ', text: 'ハプニングはHPと引き換えに大きな見返りを狙う選択マス。データキャッシュはレリック等を回収できる保管領域(呪い付き封印取引が出ることもある)。' },
        { term: '呪いカード', text: '封印取引などで入るマイナス効果カード。戦闘後もデッキに残り続けるが、闇市で削除(浄化)できる。' },
      ],
    },
    {
      title: '用語集とカード基地',
      icon: 'book',
      lead: '戦闘中の用語一覧と、ランをやり直しても引き継がれるカード基地の仕組み。',
      items: [
        // 意味の文は glossary.ts と共通(カードの言葉にカーソルを合わせたときの説明と同じ)
        ...(['exhaust', 'ethereal', 'retain', 'innate', 'weakness', 'vulnerable', 'jam', 'burn', 'retaliate', 'pierce', 'nextAttack', 'combo', 'noise', 'nextTurn', 'execute', 'discardCount', 'spendFw'] as const).map((key) => ({
          term: GLOSSARY[key].term,
          text: GLOSSARY[key].text,
        })),
        { term: 'カード基地', text: 'ミッション画面から開ける。図鑑(出会ったカード・敵)、弱点ノート(間違えたクイズの復習)、戦績、実績を確認できる。' },
        { term: '弱点ノート', text: '間違えたクイズを復習して正解すると、次のランの開始時に解析コインが増える。' },
        { term: 'プレイヤー登録', text: '名前を登録するとカード基地の記録がサーバーにも保存される(パスワード不要)。' },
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
