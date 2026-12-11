import { readFileSync, writeFileSync } from 'node:fs';
const all = process.argv.slice(2).flatMap(file=>JSON.parse(readFileSync(file,'utf8')));
if(!all.length) throw Error('Pass the JSON shards from balance-audit.mjs');
const records = new Map(all.map(r=>[r.team+'/'+r.level+'/'+r.seed,r]));
if(records.size!==all.length)throw Error('Duplicate team/level/seed');
const x=all;
const acts=[1,2,3,4], levels=[0,1,2,3,4,5];
const teams={balanced:'標準',red_team:'レッド',blue_team:'ブルー',thermal_ops:'ウイルス'};
const pc=(n,d)=>d?(100*n/d).toFixed(1)+'%':'—';
const table=(h,rows)=>[h,h.map(()=> '---'),...rows].map(r=>'| '+r.join(' | ')+' |').join('\n');
const count=(a,k)=>a.filter(r=>r.cleared.includes(k)).length;
const rates=a=>acts.map(k=>pc(count(a,k),a.length)+' ('+count(a,k)+'/'+a.length+')');
const mean=(a,fn)=>a.length?(a.reduce((sum,r)=>sum+fn(r),0)/a.length).toFixed(2):'—';
const sumMap=(rows,prop)=>Object.entries(rows.reduce((m,r)=>{
 for(const [key,v] of Object.entries(r[prop])) m[key]=(m[key]??0)+v;
 return m;
},{})).sort((a,b)=>b[1]-a[1]);
const save=(file,lines)=>writeFileSync(new URL('../../docs/'+file+'.md',import.meta.url),lines.join('\n\n')+'\n');
const battles=x.flatMap(r=>r.battles);
const groups=new Map();
for(const b of battles){
 const key=b.act+'/'+b.kind+'/'+b.id;
 if(!groups.has(key))groups.set(key,[]);
 groups.get(key).push(b);
}
const lost=x.filter(r=>!r.cutoff&&r.battles.at(-1)?.outcome==='lost');
const deaths=Object.entries(lost.reduce((m,r)=>{
 const b=r.battles.at(-1),key=b.act+'/'+r.floor+'/'+r.reason;
 m[key]=(m[key]??0)+1;return m;
},{})).sort((a,b)=>b[1]-a[1]);
const bResult=(g)=>[g.length,pc(g.filter(b=>b.outcome==='won').length,g.length),pc(g.filter(b=>b.outcome==='lost').length,g.length),
 g.filter(b=>b.outcome==='playing').length,mean(g,b=>b.turns),mean(g,b=>b.start),mean(g.filter(b=>b.outcome==='won'),b=>b.end),mean(g,b=>b.start-b.end),
 g[0].kind==='elite'?pc(g.filter(b=>b.ability).length,g.length):'—',
 g[0].kind==='elite'?pc(g.filter(b=>b.outcome==='won'&&!b.ability).length,g.filter(b=>b.outcome==='won').length):'—'];
const allGroups=[...groups].sort((a,b)=>a[0].localeCompare(b[0]));
const checkpoint=x.flatMap(r=>r.checkpoints.map(c=>({...c,route:r.route})));
const properties=['deck','evolved','lv3','relic','injection','coin','maxHp','hp','battle','elite','rest','shop','event','quiz','removed'];
const growthRows=[];
for(const act of acts)for(const loc of ['entry','5-6','8-10','12-14','boss'])for(const route of ['elite','safe']){
 const sample=checkpoint.filter(c=>c.act===act&&c.label===loc&&c.route===route);
 if(sample.length)growthRows.push([act,loc,route,sample.length,...properties.map(k=>mean(sample,c=>c[k]))]);
}
const ranges=[Math.min(...x.map(r=>r.seed)),Math.max(...x.map(r=>r.seed))];
const runHeader='feature/deckbattle-foundation / 072aa2765933d7200b3ba7238afbd19330381b0a（2026-12-05）。';
save('deckbattle-full-run-simulation',[
 '# 通しラン シミュレーション',runHeader,
 '## 計測条件',
 '- 4チーム、Lv.0〜5、シード'+ranges.join('〜')+'。'+x.length.toLocaleString('ja-JP')+'ラン、'+battles.length.toLocaleString('ja-JP')+'戦。初期デッキ、前戦終了時のHP、報酬、経験値と進化は実際の進行関数で継承。',
 '- 攻撃・生存・チーム固有・予告対応の4戦術、主力集中と異種札優先の2ドラフト、強敵優先と安全優先の2経路をシード番号で割当。各組み合わせは同一シードの対試験ではない。方針間に技能差・交互作用・シード差が交じる。',
 '- 施設は回復・強化、カード購入、クイズ正解と経験値、DATA CACHEと改造、実イベントから選べる最初の選択肢、ECHO／GENESIS、ACT4入口を実処理。クイズ誤答、全ショップ用途、緊急ツール、最適な遺物選択やイベント最適化は未モデル化。',
 '- 反射残量、罠の種類、CHRONOSの残り1、JUDGEMENTの確定、ADAPTの直接耐性を対応方針の優先度に反映。復活・領域・感染は戦闘処理と予告に反映されるが、専用の行動最適化は未実装。1ターン最大22手、40ターンで未決着は打ち切り。通常敗北と別集計。',
 '- 施設や下層の残HPなどが違うため、同条件の単戦結果・人間の勝率とは区別する。レリック件数は獲得率ではなく勝利後時点の所持記録。',
 '## ACT突破',
 table(['区分','開始','ACT1','ACT2','ACT3','ACT4'],[['全体',x.length,...rates(x)],
 ...levels.map(l=>{const a=x.filter(r=>r.level===l);return ['Lv.'+l,a.length,...rates(a)];}),
 ...Object.keys(teams).map(t=>{const a=x.filter(r=>r.team===t);return [teams[t],a.length,...rates(a)];})]),
 table(['チーム','Lv.','開始','ACT1','ACT2','ACT3','ACT4'],Object.keys(teams).flatMap(t=>levels.map(l=>{const a=x.filter(r=>r.team===t&&r.level===l);return [teams[t],l,a.length,...rates(a)];}))),
 table(['ACT','到達','突破','到達者内'],acts.map(k=>{const a=x.filter(r=>r.reached.includes(k));return [k,a.length,count(a,k),pc(count(a,k),a.length)];})),
 '打ち切り '+x.filter(r=>r.cutoff).length+'、戦闘敗北 '+lost.length+'、ACT4勝利 '+count(x,4)+'。到達者内率はそのACTに進んだ者だけを分母とする。',
 '## 方針別の突破率',
 table(['方針','開始','ACT1','ACT2','ACT3','ACT4'],['tactic','deck','route'].flatMap(k=>[...new Set(x.map(r=>r[k]))].map(v=>{const a=x.filter(r=>r[k]===v);return [v,a.length,...rates(a)];}))),
 '## 成長と施設利用',
 '到達者のみ、各範囲の最初のマスに着いた時点（マス処理前）。施設・戦闘数は当該ACTの累積。除去はイベントで確認したデッキ純減で、ショップ・休憩の除去方針は未モデル化。高層ほど生存したランだけが残る。',
 table(['ACT','階','経路','件数','デッキ','進化済','Lv.3','レリック','改造','コイン','最大HP','現在HP','通常戦闘','強敵','休憩','闇市','イベント','クイズ','除去純減'],growthRows),
 '### チーム別のACT突入時',
 table(['チーム','ACT','件数','デッキ','Lv.3','レリック','改造','HP'],Object.entries(teams).flatMap(([id,name])=>acts.map(act=>{
 const a=x.filter(run=>run.team===id).flatMap(run=>run.checkpoints.filter(c=>c.act===act&&c.label==='entry'));
 return [name,act,a.length,...['deck','lv3','relic','injection','hp'].map(key=>mean(a,c=>c[key]))];
 }))),
 '## 敵編成別の観測値',
 '無遭遇編成は静的カタログを参照。開始HPは戦闘前、勝利残HPは戦闘直後かつ報酬回復前、HP差は開始−終了。能力は敵ごとの代表状態／固有イベントに基づく代理指標で、技すべての使用率は未計測。',
 table(['ACT/種別/編成','戦闘数','勝率','敗北率','打切','平均T','平均開始HP','勝利残HP','平均HP差','能力観測','勝利中未観測'],allGroups.map(([k,g])=>[k,...bResult(g)])),
 '### 強敵とチーム別の勝率',
 table(['ACT/種別/編成',...Object.values(teams)],allGroups.filter(([,g])=>g[0].kind==='elite').map(([key])=>[key,
 ...Object.keys(teams).map(team=>{const a=x.filter(run=>run.team===team).flatMap(run=>run.battles.filter(b=>b.act+'/'+b.kind+'/'+b.id===key));return pc(a.filter(b=>b.outcome==='won').length,a.length)+'（'+a.length+'戦）';})])),
 '## 敗北と利用の上位',
 table(['ACT/階/敗北編成','件数'],deaths.slice(0,30)),
 ...[['獲得カード','selected'],['カード使用','usages'],['分岐の選択','branches'],['勝利時点のレリック所持','relics']].flatMap(([label,key])=>['### '+label,table(['ID','カウント'],sumMap(x,key).slice(0,25))]),
 '選択・使用・分岐は回数。提示された回数や手札に来た回数を分母にした選択率／使用率は未計測。長く生き残る構成ほど利用回数が増える。',
 '## 再実行',
 'node frontend/tools/balance-audit.mjs 200 12001 <出力JSON>。集計は node frontend/tools/balance-report.mjs <JSON…>。同一シードと方針を保つには同じ枝を使う。ゲーム本体の書き換えや保存データは不要。'
]);
const elites=allGroups.filter(([,g])=>g[0].kind==='elite'&&g.length>=20).sort((a,b)=>a[1].filter(q=>q.outcome==='won').length/a[1].length-b[1].filter(q=>q.outcome==='won').length/b[1].length);
save('deckbattle-balance-overview-v2',[
 '# DECK BREACH 総合バランス 現状概要',runHeader,
 '強敵18種を定義・抽選で確認。現行フィールドはACT 1に5、ACT 2に6、ACT 3に7。ACT 4は任意のBEAST戦。過去資料は比較用とし、現在の定義・進行関数を優先した。',
 '## 基本ルールと難易度',
 '- 帯域の標準は毎ターン3、基本ドロー5、手札上限10。山札枯渇時は捨て札を再シャッフルする。使用後の移動は通常捨て札、廃棄・戦闘限定カードは別処理。固有領域、常駐、予約帯域、レリック、状態で変動。',
 '- ダメージはカードごとの条件とヒット数、弱点・脆弱、FW、個別耐性の順序で変化。貫通・ウイルスは通常FWを回避。反撃は敵の攻撃を契機とする。ウイルスはプレイヤーターン終了後、敵の行動前に解決。',
 '- ACT 1〜3のHP倍率は0.70／0.95／1.05、攻撃は0.80／1.00／1.10。Lv.1の敵HP×1.15、Lv.4の×1.25、Lv.5の攻撃×1.15に加え既存phase2敵のHP×1.15。Lv.3からプレイヤー最大HP低下、Lv.4からノイズ。BEASTは独自の計算。',
 '- 非ボス勝利後は最大HPに応じて回復。強敵はレア確定枠、経験値の増加、コイン確定、ACT 3のみ未所持レリックが付く。ACT間とACT4進入時の回復のため、到達直後のHPと前ボス勝利直後のHPは別の指標。',
 '## 成長と評価',
 table(['区分','開始','ACT1','ACT2','ACT3','ACT4'],[['全体',x.length,...rates(x)],...Object.keys(teams).map(t=>{const a=x.filter(r=>r.team===t);return [teams[t],a.length,...rates(a)];})]),
 '敵の性能差に加え、経路、報酬の選択、進化、残HPが後半の結果を左右する。強敵を避けた経路でもクイズや施設で成長するため、強敵数だけを成長の代理にしない。',
 ...(elites.length?['観測20戦以上の強敵における最低／最高勝率（開始戦力や到達選別は調整していない）。',table(['編成','戦闘数','勝率'],[elites[0],elites.at(-1)].map(([k,g])=>[k,g.length,pc(g.filter(b=>b.outcome==='won').length,g.length)]))]:[]),
 '## 参照資料',
 '- [旧全体調査](deckbattle-current-balance.md)・[旧敵監査](deckbattle-enemy-audit.md)・[旧カード監査](deckbattle-player-power-audit.md)・[旧限定計測](deckbattle-balance-simulation.md)',
 '- [ACT1仕様](deckbattle-act1-elite-expansion.md)・[ACT1計測](deckbattle-act1-elite-balance-report.md)・[ACT2仕様](deckbattle-act2-elite-expansion.md)・[ACT2計測](deckbattle-act2-elite-balance-report.md)・[ACT3仕様](deckbattle-act3-elite-expansion.md)・[ACT3計測](deckbattle-act3-elite-balance-report.md)・[強敵総覧](deckbattle-all-elites-summary.md)',
 '- [通しラン](deckbattle-full-run-simulation.md)・[敵比較](deckbattle-enemy-balance-v2.md)・[カード比較](deckbattle-card-balance-v2.md)・[調整提案](deckbattle-balance-adjustment-proposal.md)',
 'ソースは frontend/src/game/deckbattle/{battle,run,map,roguelike,forbiddenRoot}.ts。ゲームのルール・演出・セーブは現行のまま。'
]);
