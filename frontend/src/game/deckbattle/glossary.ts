// カードや敵の説明に出てくる言葉の意味。
// 遊び方の「用語」ページと、カードの説明文の言葉にカーソルを合わせたときの説明で、同じ文を使う。
import { BURN_TURNS } from './battle';
import { PRIVILEGE_ADMIN_AT, PRIVILEGE_ATTACK_BONUS, PRIVILEGE_ROOT_AT } from './privilege';
import { DECOY_MAX } from './decoy';
import { OUTBREAK_SPREAD_RATIO } from './infection';
import { WORM_COPY_CAP } from './malware';
import { TRACE_IDENTIFIED_AT, TRACE_PER_DECOY_HIT } from './hunting';

export type GlossaryKey =
  | 'fw'
  | 'energy'
  | 'burn'
  | 'vulnerable'
  | 'jam'
  | 'retaliate'
  | 'pierce'
  | 'aoe'
  | 'nextAttack'
  | 'repeat'
  | 'persistent'
  | 'noise'
  | 'weakness'
  | 'combo'
  | 'nextTurn'
  | 'execute'
  | 'discardCount'
  | 'spendFw'
  | 'privilege'
  | 'decoy'
  | 'outbreak'
  | 'worm'
  | 'bomb'
  | 'trace'
  | 'exhaust'
  | 'ethereal'
  | 'retain'
  | 'innate';

export interface GlossaryEntry {
  term: string;
  text: string;
}

export const GLOSSARY: Record<GlossaryKey, GlossaryEntry> = {
  fw: { term: 'FW(ファイアウォール)', text: '敵の攻撃を先に受け止める壁。HPより先に減る。次の自分のターン開始時に0に戻る。' },
  energy: { term: '帯域 (EN)', text: 'カードを使うためのコスト(帯域＝EN)。毎ターン開始時に全回復し、余りは持ち越さない。' },
  burn: { term: 'ウイルス', text: `自分のターンが終わったとき、敵が行動する前にダメージ(FWを無視)。${BURN_TURNS}ターン続き、重ねると量が増える。` },
  vulnerable: { term: '脆弱', text: '敵が受けるダメージが1.5倍になる。「2T」なら2ターン続く。' },
  jam: { term: 'ジャミング', text: '敵の攻撃ダメージが30%下がる(予告の数字も下がる)。' },
  retaliate: { term: '反撃', text: '次に受ける攻撃1回で、攻撃してきた敵にダメージを返す。FWで全部防いでも発動する。' },
  pierce: { term: '貫通', text: '敵のFWを無視して、HPに直接ダメージを与える。' },
  aoe: { term: '全体', text: '生きている敵すべてに効く。' },
  nextAttack: { term: '次の攻撃+N', text: '次に使う攻撃カードのダメージが増える。連撃は1ヒット目、全体攻撃は1体目にだけ乗る。使うまで残る。' },
  repeat: { term: '2回発動', text: '次に使う攻撃カードの効果が2回起きる。「次の攻撃+N」は1回目にだけ乗る。' },
  persistent: { term: '毎ターン(常駐効果)', text: 'その戦闘のあいだ、毎ターンの始めに効果が出る。戦闘が終わると消える。' },
  noise: { term: 'ノイズ', text: '敵が入れてくる使えないカード。手札をふさぐ。戦闘が終わると消える。' },
  weakness: { term: '弱点', text: '敵ごとに弱点(連撃・貫通・ウイルス・全体)がある。合う攻撃は1.5倍。狙うときに「WEAK ×1.5」と出る。' },
  combo: { term: '解析コンボ', text: '1ターンに1回、補助カードの後に攻撃カードを使うと帯域+1。' },
  nextTurn: { term: '次のターン開始時', text: '次の自分のターンの始めに効果が出る。FWは0に戻ったあとに足されるので、守りを次のターンへ持ち越せる。' },
  execute: { term: 'HP半分以下', text: '敵のHPが最大HPの半分以下なら、追加のダメージが入る。弱った敵の止めに使う。' },
  discardCount: { term: '捨て札1枚につき', text: '今の捨て札の枚数で効果が大きくなる。山札が尽きて捨て札を混ぜ直すと0枚に戻る。' },
  spendFw: { term: 'FWをすべて使う', text: '今のFWを0にして、その分をダメージに変える。敵の攻撃の前に使うと、守りがなくなる。' },
  outbreak: { term: '感染拡大', text: `ウイルス工作員の仕組み。ウイルスを持った敵が倒れると、残りの敵全員にそのウイルスの${OUTBREAK_SPREAD_RATIO === 0.5 ? '半分(切り上げ)' : `${OUTBREAK_SPREAD_RATIO * 100}%`}が移る。どの敵から倒すかで広がり方が変わる。` },
  worm: { term: 'ワーム', text: `自分のコピーを増やすカード。使うたびに同じカードのコピーが捨て札に1枚増える。「ワーム1枚につき」は、山札・手札・捨て札にあるワームのカード(コピーも含む)の枚数。コピーは戦闘が終わると消え、1戦闘に${WORM_COPY_CAP}枚まで。増やしすぎると、ほかのカードを引きにくくなる。` },
  bomb: { term: '爆弾(ロジックボム)', text: '敵に仕掛ける時限爆弾。自分のターンの終わり(ウイルスのあと)に残りターンが1減り、0になると爆発して、書かれたダメージを与える(FWを無視)。爆発するまでは何も起きない。' },
  trace: { term: '痕跡・特定(脅威ハンティング)', text: `ブルーチームの「脅威インテリジェンス」を使うとハンティングが始まる。デコイを殴った敵に痕跡+${TRACE_PER_DECOY_HIT}。痕跡が${TRACE_IDENTIFIED_AT}以上の敵は「特定」になり、受けるダメージが1.5倍(脆弱とは重ならない)。「ハンティング中:」の効果は、ハンティングを始めるまで働かない。` },
  decoy: { term: 'デコイ', text: `ブルーチームのおとりの盾。敵の攻撃は先頭のデコイが先に受け、HPを超えたぶんだけ自分(FW → HP)に来る。割れると、殴った敵にデコイの最大HPと同じダメージを返す。ターンをまたいで残り、最大${DECOY_MAX}枚。` },
  exhaust: { term: '消去', text: '使うと捨て札に戻らず、その戦闘のあいだ除外される。戦闘が終わるとデッキに戻る。' },
  ethereal: { term: '揮発', text: '自分のターンの終わりに手札に残っていると、消去される(その戦闘のあいだ除外)。使うならそのターンのうちに。' },
  retain: { term: 'キャッシュ', text: '自分のターンの終わりに捨て札へ行かず、手札に残る。大事なカードを次のターンまで握っておける。' },
  innate: { term: 'ブート', text: '戦闘の最初の手札に必ず入る。' },
  privilege: { term: '権限(user$ / admin# / root#)', text: `レッドチームの仕組み。攻撃カードやHPを払うカードで「侵入」がたまり、${PRIVILEGE_ADMIN_AT}で admin#(攻撃カードのダメージ+${PRIVILEGE_ATTACK_BONUS.admin})、${PRIVILEGE_ROOT_AT}で root#(+${PRIVILEGE_ATTACK_BONUS.root})になる。敵のターンにHPへダメージを受けるか検知されると1段下がる。` },
};

// 説明文の中から言葉を探すときの手がかり(先に書いたものから優先して当てる)
const KEYWORD_PATTERNS: Array<[GlossaryKey, RegExp]> = [
  // キーワード(keywords.ts)。説明文では「揮発。」「ブート・キャッシュ。」「消去。」のように1つの文として書くので、
  // 文の切れ目にはさまれたときだけ当てる(「ノイズ消去」「FW消去」「データキャッシュ」は別の意味)
  ['exhaust', /(?<=^|。|・)消去(?=。|・|$)/],
  ['ethereal', /(?<=^|。|・)揮発(?=。|・|$)/],
  ['retain', /(?<=^|。|・)キャッシュ(?=。|・|$)/],
  ['innate', /(?<=^|。|・)ブート(?=。|・|$)/],
  ['privilege', /root#|admin#/],
  ['decoy', /デコイ/],
  ['outbreak', /感染拡大/],
  ['worm', /ワーム/],
  ['bomb', /爆弾/],
  ['trace', /痕跡|特定済み|ハンティング/],
  ['pierce', /貫通/],
  ['burn', /ウイルス/],
  ['vulnerable', /脆弱/],
  ['jam', /ジャミング|ジャム/],
  ['retaliate', /反撃/],
  ['nextAttack', /次の?攻撃[＋+]/],
  ['repeat', /2回発動/],
  ['persistent', /毎ターン/],
  ['noise', /ノイズ/],
  ['weakness', /弱点/],
  ['combo', /解析コンボ/],
  ['nextTurn', /次のターン開始時/],
  ['execute', /HP半分以下/],
  ['discardCount', /捨て札1枚につき/],
  ['spendFw', /FWをすべて使い/],
  ['aoe', /全体/],
  ['fw', /FW/],
  ['energy', /帯域|\dEN/],
];

/** 文の一部が、どの言葉の説明に当たるか(当たらなければ undefined) */
export function glossaryKeyFor(text: string): GlossaryKey | undefined {
  return KEYWORD_PATTERNS.find(([, re]) => re.test(text))?.[0];
}

/** 文に出てくる言葉を、重なりなく出てきた順に返す(カードのプレビューに説明を並べるため) */
export function findGlossaryKeys(text: string): GlossaryKey[] {
  const found: Array<{ key: GlossaryKey; index: number }> = [];
  for (const [key, re] of KEYWORD_PATTERNS) {
    const m = new RegExp(re.source, 'g').exec(text);
    if (m) found.push({ key, index: m.index });
  }
  return found.sort((a, b) => a.index - b.index).map((f) => f.key);
}

/** 言葉としてそのまま文中に出るもの(数字を含まないので色分けの対象にならない) */
export const PLAIN_KEYWORD_PATTERN = /(?<=^|。|・)(?:消去|揮発|キャッシュ|ブート)(?=。|・|$)|root#|admin#|デコイ|ワーム|爆弾|痕跡|ハンティング中|毎ターン|次のターン開始時|HP半分以下|FWをすべて使い|ノイズ|弱点|解析コンボ|全体|貫通|ウイルス|脆弱|ジャミング|ジャム|反撃/g;
