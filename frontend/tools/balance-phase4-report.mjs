import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
process.env.DECK_BALANCE_PHASE='4';
const {source,B}=await import('./balance-audit.mjs');
const {ENEMY_DEFINITIONS}=source('enemies');
const teams={balanced:'標準', red_team:'レッド', blue_team:'ブルー', thermal_ops:'ウイルス'};
const pct=(n,d)=>d?(100*n/d).toFixed(1)+'%':'—';
const wins=rows=>rows.filter(r=>r.outcome==='won').length;
const avg=(rows,f)=>rows.length?(rows.reduce((n,r)=>n+f(r),0)/rows.length).toFixed(2):'—';
const count=(rows,p)=>rows.filter(p).length;
const tab=(h,rows)=>[h,h.map(()=> '---'),...rows].map(r=>'| '+r.join(' | ')+' |').join('\n');
const save=(id,parts)=>writeFileSync(new URL('../../docs/'+id+'.md',import.meta.url),parts.join('\n\n')+'\n');
const args=process.argv.slice(2), read=f=>JSON.parse(readFileSync(f,'utf8'));
const fixed=args.filter(f=>/fixed-\d\.json$/.test(f)).map(read).sort((a,b)=>a.act-b.act);
const runs=args.filter(f=>!/fixed-\d\.json$/.test(f)).flatMap(f=>read(f).map(r=>({...r,variant:f.includes('phase3-')?'A':r.variant})));
const rows=fixed.flatMap(d=>d.fights.map(r=>({...r,fixture:d.fixed[r.ref]})));
const index=Object.assign({},...fixed.map(d=>d.actionIndex));
const sourceNote='基準は feature/deckbattle-foundation / 072aa27 とPhase 1〜3を含む作業ツリー。参照は act1Elites.ts、act2Elites.ts、act3Elites.ts、enemies.ts、battle.ts、map.ts、roguelike.ts。通しランは balance-audit.mjs、固定戦は balance-phase4-fixed.mjs。';
const ratings={
  overdrive:['5・6・8〜10・12〜14','初期ゲージ0→2。初回大技T5→T4。ゲージ1はT5のまま。強制冷却は継続。','標準は補助→防御、レッドは温存して冷却時に連撃、ブルーは4ヒットをFWで受ける、ウイルスは防御しながら蓄積。','通常ゲージ上昇1/2、3以上で＋1、5以上で＋2、大技は充填6で6×4相当。次は自傷8と脆弱。HP・敵行動倍率は据え置き。'],
  breaker:['8〜10・12〜14','維持。装甲破壊後に火力を通せるうえ、補修は一度。','標準は貫通札の採用、レッドは装甲破壊後に多段、ブルー・ウイルスは軽減の対象外となる反撃・感染を活用。','装甲20、通常直撃25%軽減、貫通は軽減を回避して耐久を1.5倍削る。補修+10、排熱の隙。'],
  trapper:['5・6・8〜10・12〜14','攻撃捕縛のFW5→6。防御・補助罠を維持。','標準は3種類の順序を変えやすい。レッドは弱い攻撃を先に使うか温存、ブルーは防衛罠を先に踏む札を選ぶ、ウイルスは補助罠による汚染を管理。','T1/T3に設置し、同種の連続抽選なし。攻撃は敵FW6、防御はプレイヤーFW−4、補助は捨て札に汚染1。該当カード解決後に1回。'],
  hive:['9・10・12〜14','維持。護衛先行と全体攻撃に利点があり、復活枠も有限。','標準・レッドは全体札か本体速攻、ブルーは護衛の合算攻撃に必要なFWを用意、ウイルスは全体付与と起爆。','護衛2体。生存数により同期射撃+3／集中砲火+4。各FW6かHP5。護衛復活は半分HPで1回。'],
  zero_trust_gate:['5・6・8は単体／9・10・12〜14は護衛付き','維持。階層により単体と護衛付きの負担が異なる。','標準は護衛への攻撃とFW、レッドは本体の多段弱点、ブルーは検知に備えた札順、ウイルスはFWの外から継続攻撃。','初動でFW24＋攻撃。権限検査、セッション遮断、認証再構築の弱点ターン。共有護衛には手を入れていない。'],
  reflector:['5・6・8〜10・12〜14','維持。反射を避ける手段に差があり、上限と解除がある。','標準は防御・補助で障壁ターンを使う、レッドはFWを用意して攻撃、ブルーは反射をFWで受ける、ウイルスは反射対象外の経路を使う。','T2に障壁FW12。実HPへ与えた直接ダメージの30%、合計10まで。次の敵行動前に解除。'],
  parasite:['5・6・8〜10・12〜14','維持。吸収量に上限があり、吸収と通常攻撃で防御判断が異なる。','標準は攻防混成、レッドは吸収前に削る、ブルーは吸収を見越してFW配分、ウイルスは継続火力を維持。','T2/T4の残存FW吸収は最大6。蓄積上限12。獲得資源はバーストと排出・脆弱へつながる。'],
  chronos:['8〜10・12〜14','安定度30→34を比較。実装は30を維持。','標準はHP攻撃と防御を切替、レッドは多段・貫通、ブルーは中断不能ならFWを積む、ウイルスは継続ダメージで安定度を削る。','T2に3Tのカウントを開始。HPダメージとジャミングが安定度を下げ、中断時は脆弱。時限崩壊は基礎36。'],
  replicator:['12〜14','維持。召喚上限と再統合対象の狙い撃ちが既にある。','標準・レッドは分身撃破か本体速攻、ブルーは同時攻撃に備える、ウイルスは全体感染で分身と本体を削る。','先行して分身を生成。上限3、分身発生時に専用HP。途中で対象を撃破すると再統合を妨害できる。'],
  guardian_proxy:['5・6・8〜10・12〜14','維持。防衛と攻勢で狙うターンが明確に分かれる。','標準・レッドは貫通と攻勢直後、ブルーは重装砲撃にFW、ウイルスは防衛中もFWを迂回。','防衛25/20付近から攻勢転換時に自身のFW解除、基礎28の砲撃と9×3、再構築FW12。'],
  mirror_daemon:['5・6・8〜10・12〜14','維持。使った種類で模倣を誘導でき、表示も同じ判定。','標準は種別を誘導、レッドは攻撃模倣にFW、ブルーは防御模倣のFWを考慮、ウイルスは補助模倣の妨害に注意。','カード最多種を模倣、同数なら最近の種を使用。攻撃22、防御8＋FW20、補助12＋妨害。'],
  adapt:['5・6・8〜10・12〜14','維持。適応の期限と軽減量上限がある。','標準は異なる分類を混ぜ、レッドは貫通と直接を切替、ブルーとウイルスは軽減上限・期限後に再攻勢。','直近のダメージ分類へ適応。行動順に適応解析、進化連撃、適応破砕、構造再編の脆弱。'],
  judgement:['8〜10・12〜14','維持。最終照準中のHPダメージ・ジャミングで大技を弱められる。','標準は妨害か防御、レッドは照準時に連撃、ブルーは照準後にFWを集中、ウイルスは発動順を利用。','充填20／35／20／25、T4に照準、T5の終極審判は充填量で可変。その後に自傷12。'],
  null_overseer:['8〜10・12〜14','維持。領域ごとに有利な行動が既に異なる。','標準は圧縮で有料札から、レッドは逆流で直接火力、ブルーはFW低下時に攻撃寄り、ウイルスは解放で蓄積・起爆。','圧縮ドロー−1・初回有料札割引、逆流FW−20%・直接+20%、停滞帯域−1・敵攻撃−25%、解放帯域/ドロー+1・敵脆弱。'],
  phoenix:['12〜14','維持。一度の復活後に異なる攻撃周期へ移行する。','標準は復活後の手札を確保、レッドは多段で復活をまたぐ、ブルーは連撃と終焉の翼へFW、ウイルスは継続火力。','復活1回、最大HP40%に復帰し攻撃+2。復活後は翼と燃焼崩壊。崩壊で自傷8・脆弱。'],
  timekeeper:['5・6・8〜10・12〜14','維持。枚数による追加攻撃は対処可能で、強制ターン終了なし。','標準は不要札を温存、レッドは低コスト多段の使い過ぎに注意、ブルーは追撃分のFW、ウイルスは少ない手数で起爆を狙う。','T2の過負荷命令、時間防壁、行動監査、時間再調整。予告の閾値に対する使用数を確認。'],
  archive_guardian:['5・6・8〜10・12〜14、常時護衛2','護衛1体につきFW4→3を比較。実装は4を維持。','標準は全体・貫通、レッドは護衛の集中撃破後に本体、ブルーは合算火力をFW処理、ウイルスは全体感染で護衛と本体を並行。','護衛1体につき本体FW4。護衛FW8またはHP6の修復。護衛喪失やHP条件で最終防衛へ。'],
  pandemic:['5・6・8〜10・12〜14','維持。生成上限と汚染対処を保持。','標準は汚染除去と火力、レッドは感染の上昇前に削る、ブルーは攻撃と感染妨害を分ける、ウイルスは召喚込みで全体起爆。','初手侵食4、T2から汚染。生成上限8、形態移行後は手札にも汚染。感染依存攻撃と感染解除の隙。'],
};
const ids=[1,2,3].flatMap(act=>[...source('act'+act+'Elites')['ACT'+act+'_ELITES']].map(id=>[act,id]));
const fmt=group=>[group.length,pct(wins(group),group.length),avg(group,r=>r.turns),avg(group,r=>r.fixture.hp-r.end),
 pct(count(group,r=>r.first),group.length),avg(group.filter(r=>r.first),r=>r.first),
 pct(count(group,r=>r.big),group.length),avg(group.filter(r=>r.big),r=>r.burstLoss)];
const cols=['戦闘','勝率','平均T','平均HP差','固有観測率','観測初回T','大技率','大技戦のHP損失'];
const samples=(id,v,p)=>rows.filter(r=>r.id===id&&r.v===v&&(!p||r.policy===p));
const hp=(act,ids)=>Array.from({length:6},(_,securityLevel)=>{
  const state=B.createBattle({enemyIds:ids,act,securityLevel,deck:[],seed:601,playerHp:100,playerMaxHp:100});
  return state.enemies.reduce((n,e)=>n+e.maxHp,0);
}).join('／');
const formation=id=>id==='hive'?[id,'hive_drone','hive_drone']:id==='archive_guardian'?[...source('act3Elites').ARCHIVE_FORMATION]:[id];
save('deckbattle-elite-adjustment-log',[
 '# Phase 4 強敵18種類の調整ログ',sourceNote,
 '基礎HPと弱点は定義から取得。実HPは戦闘生成後、難易度Lv.0〜5の順。編成型の合計に戦闘中の召喚・復活は含めない。発動率の分母は勝敗・打ち切りを含む固定戦すべて。変更したのはOVERDRIVEとTRAPPER。通常敵、共有護衛、ボスへの性能変更なし。',
 tableForEnemies(),
 '## 個別比較',
 ...ids.map(([,id])=>{
  const alternatives=({overdrive:['A','Q','E'],trapper:['A','E'],chronos:['A','C'],archive_guardian:['A','D']})[id]??['A'];
  const [floors,decision,teamNotes,mechanics]=ratings[id];
  return ['### '+ENEMY_DEFINITIONS[id].name,'出現 '+floors+'。'+mechanics,decision,teamNotes,
   tab(['条件',...cols],alternatives.map(v=>[v,...fmt(samples(id,v))]))].join('\n\n');
 }),
 'CHRONOSの安定度34は中断側に余分な負担を増やす候補。ARCHIVE GUARDIANは護衛を優先して削る判断と、現行の護衛ごとのFWを比較した。編成の負担、固定戦と通しランの一致も参照し、両者の候補はPhase 4では保留。',
]);
function tableForEnemies(){
 return tab(['ACT','ID','基礎HP／弱点','本体実HP Lv.0…5','編成','編成実HP Lv.0…5'],ids.flatMap(([act,id])=>{
  const base=formation(id);
  const found=id==='zero_trust_gate'?[base,[id,'scanner_bot'],[id,'ids_sensor']]:[base];
  return found.map(f=>[act,id,ENEMY_DEFINITIONS[id].maxHp+'／'+ENEMY_DEFINITIONS[id].weakness,hp(act,[id]),f.join('＋'),hp(act,f)]);
 }));
}
save('deckbattle-elite-combat-verification',[
 '# Phase 4 固定デッキ戦闘試験',sourceNote,
 'Phase 3最終条件の成績からチーム・難易度ごとに最高到達の実ランを最大2件再実行し、ACT進入、5〜6階、8〜10階、12〜14階のデッキ、カードID・進化・改造、所持レリック、ツール、残HPを採取。欠損は直前帯の実デッキ、それもなければ初期構成で代用。強い到達例を選ぶため、平均的な人間ランとは異なる。実出現前の階層で試したケースは補助試験。',
 tab(['ACT','実ルート','前段の実ルート','初期構成で代用','固定戦'],fixed.map(d=>[d.act,...['実ルート','前段の実ルート','初期構成で代用'].map(q=>count(d.fixed,r=>r.quality===q)),d.fights.length])),
 '基準・候補で同一デッキ、HP、レリック、編成、難易度、戦闘乱数。各帯で攻撃優先、防御優先、固有対処、チームの戦術を重視する方針の4種類を比較。固有対処は罠、反射、装甲、照準、耐性、汚染の一部を評価するヒューリスティック。編成ごとの最適解探索は含まない。',
 tab(['敵','攻撃優先 戦闘／勝率／HP差','固有対処 戦闘／勝率／HP差','防御 勝率','チーム戦術 勝率'],ids.map(([,id])=>{
  const group=p=>samples(id,'A',p);
  const label=p=>{const s=group(p);return [s.length,pct(wins(s),s.length),avg(s,r=>r.fixture.hp-r.end)].join('／');};
  return [id,label('attack'),label('adaptive'),...['survive','team'].map(p=>pct(wins(group(p)),group(p).length))];
 })),
 '固有対処の組では戦闘手順全体が変わるため、勝率差を単一ギミックの効果とは断定できない。',
 '## チーム・進入帯別の結果',
 '各セルは固定戦の勝率と平均HP損失。進入帯は採取したデッキの成長段階を表し、その敵の出現範囲は調整ログを参照。',
 tab(['敵',...Object.values(teams),'ACT進入','5〜6階','8〜10階','12〜14階'],ids.map(([,id])=>{
  const r=samples(id,'A');
  const cell=f=>{const g=r.filter(f);return pct(wins(g),g.length)+'／'+avg(g,x=>x.fixture.hp-x.end);};
  return [id,...Object.keys(teams).map(t=>cell(x=>x.fixture.team===t)),...['entry','5-6','8-10','12-14'].map(s=>cell(x=>x.fixture.stage===s))];
 })),
 '## 観測した予告と変動幅',
 'Lv.0／Lv.5の固定戦で観測した予告。攻撃値は多段を合算し、敵強化・ジャミング・領域込みの範囲を記載。FW欄は予告に載る直接FW。特殊な吸収・加算・護衛への付与などは調整ログ参照。現行の大技と個別対応は同ログに記載。',
 ...ids.map(([,id])=>{
  const low=index[id+'@0']??{}, high=index[id+'@5']??{};
  const range=values=>values?.length?Math.min(...values)+(values.length>1?'〜'+Math.max(...values):''):'—';
  return '### '+id+'\n\n'+tab(['予告名','Lv.0 ダメージ／FW','Lv.5 ダメージ／FW'],
   [...new Set([...Object.keys(low),...Object.keys(high)])].map(k=>[k,...[low[k],high[k]].map(a=>range(a?.range)+'／'+range(a?.block))]));
 }),
 '## 固有指標',
 tab(['敵','大技戦','大技FW吸収平均','中断観測','装甲破壊','罠発動／設置','反射量平均','吸収推定平均','護衛先落ち','分身最大','復活後平均T','汚染生成平均','領域観測'],ids.map(([,id])=>{
  const r=samples(id,'A'), big=r.filter(x=>x.big), rev=r.filter(x=>x.revivedAt);
  const sum=f=>r.reduce((n,x)=>n+f(x),0);
  return [id,big.length,avg(big,x=>x.blocked),count(r,x=>x.stopped),count(r,x=>x.armorBreak),sum(x=>x.trapFired)+'／'+sum(x=>x.trapSet),
   avg(r,x=>x.reflected),avg(r,x=>x.absorbed),count(r,x=>x.firstGuard===1),Math.max(0,...r.map(x=>x.clones)),
   avg(rev,x=>x.turns-x.revivedAt),avg(r,x=>x.generated),[...new Set(r.flatMap(x=>x.domains))].join('・')||'—'];
 })),
 '初回はログまたは固有状態の観測ターン。予告時と実際で状態が変わる場合があるため、実行ログ・攻撃イベントで補足した。護衛先落ちは同ターン内で本体より先に観測した件数。反射量は反射残量の消費で、FW吸収後のHP損失とは異なる。寄生の吸収は行動前FWと上限6を使った近似。ADAPTの実軽減量、汚染の除去数、全模倣との交互作用は未集計。',
 '## セーブ互換性・回帰',
 '敵ID、行動ID、保存構造は共通。OVERDRIVEの開始ゲージ変更は新規戦闘に適用され、旧セーブの現在ゲージを維持する。保存済みのTRAPPER罠は復元後に現行のFW6を1回適用。回帰テストで初回大技、難易度Lv.5の予告と実ダメージ、強制冷却、旧ゲージおよび罠の復元を確認。',
 '## 固定デッキの再現用データ',
 '札の形式はカードID/Lv.、続いて分岐IDと改造IDがある場合に追記。並び順を保持。乱数は採取元のランシード＋421＋進入帯の添字（ACT進入は0）。',
 ...fixed.map(d=>[
   '### ACT '+d.act,
   tab(['チーム','Lv.','採取帯・階','採取元','ランシード','HP','デッキ','レリック','ツール数'],d.fixed.map(f=>[
     teams[f.team],f.level,f.stage+'・'+f.floor,f.quality,f.seed,f.hp+'/'+f.maxHp,
     f.deck.map(c=>[c.defId,c.level,c.branchId,c.injection].filter(x=>x!==undefined).join('/')).join('、'),
     f.relics.join('、')||'—',f.tools.length,
   ])),
 ].join('\n\n')),
]);
const group=(v,all=false)=>runs.filter(r=>r.variant===(v==='B'?'E':v)&&(all||r.seed<12051));
const clear=(r,a)=>count(r,x=>x.cleared.includes(a)), acts=[1,2,3,4];
const rates=r=>acts.map(a=>pct(clear(r,a),r.length)).join('／');
const within=r=>acts.map(a=>pct(clear(r,a),count(r,x=>x.reached.includes(a)))).join('／');
const beast=r=>[count(r,x=>x.reached.includes(4)),clear(r,4),count(r,x=>x.reached.includes(4)&&x.cutoff)].join('／');
const keys=r=>r.map(x=>[x.team,x.level,x.seed,x.tactic,x.deck,x.route].join('/')).sort();
assert.equal(group('A',true).length,4800);
assert.equal(group('E',true).length,4800);
assert.deepEqual(keys(group('A',true)),keys(group('E',true)));
for(const v of ['B','C','D','E'])assert.deepEqual(keys(group('A')),keys(group(v)));
const runTable=(vs,full)=>tab(['条件','ラン','ACT1〜4突破率','到達者内','BEAST 到達／勝利／打切'],
 vs.map(v=>{const r=group(v,full);return [v,r.length,rates(r),within(r),beast(r)];}));
const brief=(id,v)=>fmt(samples(id,v));
const blue=v=>group(v,true).filter(r=>r.team==='blue_team');
save('deckbattle-balance-phase4-report',[
 '# DECK BREACH 総合バランス調整 Phase 4',sourceNote,
 '18種類を監査し、2種類を強化、16種類を維持。OVERDRIVEはゲージ0→2、TRAPPERは攻撃捕縛FW5→6。HP、難易度補正、カード、共有護衛、通常敵、ボス、BEAST、マップ、報酬は現行仕様。',
 '## 通しラン',
 'AはPhase 3の最終条件をそのまま使用。BはACT1の2変更、CはACT2のCHRONOS安定度30→34のみ、DはACT3のARCHIVE護衛FW4→3のみ、Eは採用変更（Bと同じ実装）。CとDは比較専用。全条件でチーム・難易度各50シード、A/Eは各200シードを同じ方針で比較。',
 runTable(['A','B','C','D','E'],false),runTable(['A','E'],true),
 tab(['チーム','難易度','A ACT1〜4','E ACT1〜4','A→E BEAST 到達／勝利／打切'],Object.entries(teams).flatMap(([team,name])=>
  ['全体',0,1,2,3,4,5].map(level=>{
   const filter=x=>x.team===team&&(level==='全体'||x.level===level);
   const a=group('A',true).filter(filter),e=group('E',true).filter(filter);
   return [name,level,rates(a),rates(e),beast(a)+' → '+beast(e)];
  }))),
 tab(['条件','ルート','ラン','強敵戦／ラン','強敵勝率','ACT1〜4','BEAST 到達／勝利／打切'],
  ['A','E'].flatMap(v=>['elite','safe'].map(route=>{
   const r=group(v,true).filter(x=>x.route===route), f=r.flatMap(x=>x.battles).filter(b=>b.kind==='elite');
   return [v,route==='elite'?'強敵優先':'安全優先',r.length,(f.length/r.length).toFixed(2),pct(wins(f),f.length),rates(r),beast(r)];
  }))),
 'ルートは探索方針で、強敵の出現や通過を保証しない。カード取得、クイズ、休憩の機会も異なる。報酬の価値は次段階で、進入HPと難易度を揃えた比較を優先する。',
 '## 採用判断と次の計測',
 `OVERDRIVEはゲージ1でもT5だったため、T4に到達する2を採用。固定戦の大技率は ${brief('overdrive','A')[6]} → ${brief('overdrive','E')[6]}、平均HP損失は ${brief('overdrive','A')[3]} → ${brief('overdrive','E')[3]}。TRAPPERの罠発動を観測した割合は ${brief('trapper','E')[4]}、平均HP損失は ${brief('trapper','A')[3]} → ${brief('trapper','E')[3]}。FW+1の影響は小さく、罠を複数回踏ませたり使用を禁止する変更は入れていない。`,
 `CHRONOSの安定度34では大技率が ${brief('chronos','A')[6]} → ${brief('chronos','C')[6]} に増えた。中断しやすいという観測は次回の再試験候補。完走率の差が出ず、中断しづらい構築への追加負担を評価し切れていないため30を維持。ARCHIVEのFW3では固定戦勝率 ${brief('archive_guardian','A')[1]} → ${brief('archive_guardian','D')[1]}、平均HP損失 ${brief('archive_guardian','A')[3]} → ${brief('archive_guardian','D')[3]}。護衛を倒す価値を薄めるだけの改善が確認できずFW4を維持。`,
 `ブルーのBEAST到達／勝利／打ち切りは ${beast(blue('A'))} → ${beast(blue('E'))}。強敵調整と通しラン経路の選別も含む差で、BEAST本体への効果ではない。`,
 'Phase 5では強敵ルートの追加経験値・カード候補を進入HPとセットで評価し、同階層の通常敵の消耗と比較する。特に護衛付きゲート、ARCHIVEと同ACTの複数体通常戦、ブルーの進入HPと最終盤デッキの違いを優先する。',
 '通しランは1ターン22操作、戦闘最大60ターン。打ち切りは別に集計。ボットの結果から人間の突破率は推定しない。固定戦の選択バイアスと詳細指標の限界は検証資料を参照。',
 '## 実機確認と差分',
 'Edgeの既存ACT1強敵プレビューでOVERDRIVEの開始2/6、4ターン目のオーバードライブ6×4と次の強制冷却を確認。TRAPPERでは攻撃罠のFW+6説明と、攻撃後の罠解除を確認。全テスト、型チェック、Lint、本番ビルド、git diff --checkを実行。本番ビルドは500 kB超のチャンク警告あり。',
 '開始時と終了時の追跡済み画像・CSS・関連コンポーネントのSHA-256を比較。差分はDeckBattle.tsxの攻撃捕縛ツールチップとその定数参照。画像、既存の配置、視覚演出、音響の変更はない。企画書に数値を追記。API契約、バックエンド、依存追加は該当なし。',
 '変更対象は act1Elites.ts、battle.ts、DeckBattle.tsx、deckBattle.test.mjs、balance-audit.mjs、balance-phase4-fixed.mjs、balance-phase4-report.mjs、企画書と今回の資料3本。HEAD 072aa27。Phase 1〜3の既存差分を保持して未コミット。',
 '[強敵調整ログ](deckbattle-elite-adjustment-log.md)・[固定デッキ検証](deckbattle-elite-combat-verification.md)',
]);
