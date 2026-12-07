import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
process.env.DECK_BALANCE_PHASE = '2';
const { B, C, source } = await import('./balance-audit.mjs');
const { PHASE2_REPEAT_LIMITS } = source('phase2Cards');
const save=(name,lines)=>writeFileSync(new URL('../../docs/'+name+'.md',import.meta.url),lines.join('\n\n')+'\n');
const cell=x=>String(x).replaceAll('|','／').replaceAll('\n',' ');
const tab=(h,rows)=>[h,h.map(()=> '---'),...rows].map(r=>'| '+r.map(cell).join(' | ')+' |').join('\n');
const revision='基準は feature/deckbattle-foundation の 072aa27 と作業ツリー上の Phase 1。Phase 1の調査資料7本は当時の数値として扱い、今回の抽出は現行ソースを優先。';
const changes=[], all=[];
const tiers={S:'循環を実戦闘処理で確認',B:'条件・運用に依存して調整余地あり',C:'今回の明確な問題を確認せず',D:'条件を満たす構築で伸びる。弱体候補扱いしない'};
function probe(defId,level,branchId,limit){
  const deck=['a','b'].map(uid=>({uid,defId,level,branchId,xp:0}));
  let s=B.createBattle({deck,enemyIds:['beast_absolute'],playerHp:65,playerMaxHp:65,act:4,seed:42});
  s.hand=['a'];s.discard=['b'];s.drawPile=[];
  const energy=s.player.energy;
  let accepted=0;
  for(;accepted<limit;accepted++){
    const r=B.playCard(s,s.hand[0]);if(!r.accepted)break;s=r.state;
  }
  return {accepted,energy:s.player.energy-energy,hand:s.hand.join(),discard:s.discard.join(),hp:s.player.hp,fw:s.player.block};
}
for(const def of Object.values(C.CARD_DEFINITIONS)){
  for(const [level,branch] of [[1,null],[2,null],...def.branches.map(b=>[3,b])]){
    const stats=B.getCardStats({defId:def.id,level,branchId:branch?.id,uid:'audit'});
    const config=branch?.id??level;
    const label=branch?branch.name+' / '+branch.id:'Lv.'+level;
    const fixed=PHASE2_REPEAT_LIMITS[def.id]?.includes(config);
    const heap=config==='overflow_heap';
    const effects=stats.effects.map(e=>e.type);
    const special=effects.some(x=>/Scale|shieldBash|Burst|persistent|repeat|multiply|recoverDiscard|drainDamage|triggerBurn|consumeHeat/.test(x));
    const type= fixed||config==='zd_chain'?'S':heap||def.unplayable?'B':special?'D':'C';
    const damage=stats.effects.filter(x=>x.type==='damage').reduce((a,e)=>a+e.amount*(e.hits??1),0);
    const fw=stats.effects.filter(x=>x.type==='block').reduce((a,e)=>a+e.amount,0);
    all.push([def.id,def.name,def.affiliation,def.rarity,label,stats.cost,damage,fw,type,effects.join('・'),stats.text]);
    if(fixed){
      const definition=branch??def.levels[level];
      const saved=definition.oncePerTurn;
      let before;
      try {delete definition.oncePerTurn;before=probe(def.id,level,branch?.id,100);}
      finally{definition.oncePerTurn=saved;}
      const after=probe(def.id,level,branch?.id,100);
      assert.equal(before.accepted,100,def.id+'/'+config);
      assert.equal(before.energy,0);
      assert.equal(before.hand,'a');assert.equal(before.discard,'b');
      assert.equal(after.accepted,2,def.id+'/'+config);
      changes.push([def.id,def.name,def.affiliation,def.rarity,label,'反復可・'+stats.cost+'EN','各個体につき毎T1回・'+stats.cost+'EN',
        '再ドローで山札と捨て札が復元','100回受理→2回で停止','各陣営のドロー循環。1回目の性能と再発動は同じ']);
    }
    if(heap)changes.push([def.id,def.name,def.affiliation,def.rarity,label,'HP半分以下の追加5','HP半分以下の追加6',
      'Lv.2の処刑8に対し、連撃分岐でも無補正時の落差が大きい','FW0・処刑条件を満たす敵に11→12、2打後も半分より上なら6','連撃・固定加算。ROPの貫通とLv.2の処刑8を保持']);
  }
}
const fixedCount=changes.length-1;
assert.equal(probe('zero_day',3,'zd_chain',100).accepted,2);
save('deckbattle-card-adjustment-log',[
'# Phase 2 カード調整ログ',revision,
Object.keys(C.CARD_DEFINITIONS).length+'種・'+all.length+'構成を再抽出。変更は'+new Set(changes.map(x=>x[0])).size+'種、'+fixedCount+'構成の循環対策と1分岐の強化。弱体化目的の数値変更なし。',
tab(['ID','カード','陣営','レア','構成','前','後','理由','比較','構築と波及'],changes),
'## 全構成の一次判定',
'直接HPダメージとFW欄は定数部分の素値。対象数、補正、弱点、状態異常は効果欄を参照。相乗効果や最適構築の全探索とは区別する。分類は変更前に確認した問題を含む。Aは十分な再現・対照がなく確定0件。ノイズ・呪いは対策札との関係を含む用途評価。回収や常駐は他のカードや改造による強度の差がある。',
...Object.entries(tiers).map(([k,v])=>'- '+k+' '+v),
tab(['ID','名称','陣営','レア','構成','EN','定数攻撃','定数FW','分類','効果種別','カード説明'],all)
]);
const runs=process.argv.slice(2).flatMap(file=>JSON.parse(readFileSync(file,'utf8')));
if(!runs.length)process.exit(0);
const keys=a=>a.map(r=>[r.team,r.level,r.seed].join('/')).sort().join(';');
const arms='ABCE'.split('');
const group=(v,full=false)=>runs.filter(r=>r.variant===v&&(full||r.seed<12051));
const pilot=keys(group('A'));
assert.ok(arms.every(v=>keys(group(v))===pilot),'予備計測のシード集合が一致しない');
const acts=[1,2,3,4], team={balanced:'標準',red_team:'レッド',blue_team:'ブルー',thermal_ops:'ウイルス'};
const pct=(n,d)=>d?(100*n/d).toFixed(1)+'%':'—';
const avg=(a,f)=>a.length?(a.reduce((s,x)=>s+f(x),0)/a.length).toFixed(2):'—';
const rates=a=>acts.map(k=>pct(a.filter(r=>r.cleared.includes(k)).length,a.length));
const battleStats=(a)=>a.flatMap(r=>r.battles);
const skill=group('E',true);
const baseline=group('A');
assert.equal(baseline.length,1200);
assert.equal(skill.length,4800);
assert.equal(new Set(skill.map(r=>[r.team,r.level,r.seed].join('/'))).size,4800);
save('deckbattle-balance-phase2-report',[
'# DECK BREACH 総合バランス調整 Phase 2',revision,
'## 実装の要点',
'- Phase 1の連鎖制限、標準初期構成、戦術演算コア（FW5＋1ドロー）、経路切替は維持。',
'- 2枚循環が再現した'+fixedCount+'構成を、同じカード個体につき毎ターン1回に制限。カードID、コスト、効果量、改造と解決内の再発動は従来どおり。',
'- ヒープ破壊の処刑5→6。通常部分は3×2、1EN。明確な不均衡を確認できなかった低採用札・高火力札に追加調整は入れていない。',
'- 標準の手札循環、レッドの多段加算、ブルーのFW変換、ウイルス起爆は維持。制限は共通・専用カードの実際に再現した構成に限定。',
'## 同一シードの予備計測',
 '4チーム×6難易度、各50シード（12001〜12050）。Phase 1改善済みボットとルート割当を使用。AはPhase 1、Bは循環対策、CはB＋ヒープ破壊。低採用札・過剰性能への追加調整がないためDとEはCと同一仕様。同一条件のEで同じ指標を再確認し、Dは同一の結果を参照。',
 tab(['条件','ラン','ACT1','ACT2','ACT3','ACT4','戦闘','平均T','平均HP差'],['A','B','C','D','E'].map(v=>{
  const s=group(v==='D'?'C':v), fights=battleStats(s);
  return [v,s.length,...rates(s),fights.length,avg(fights,x=>x.turns),avg(fights,x=>x.start-x.end)];
 })),
 '## チーム・難易度別の予備比較、最終候補の拡張',
 'AとEの数値は同一シードのみ。末尾にEの200シード拡張値を記載し、Aの50シードと直接比較しない。各セルは開始時を分母としたACT1／2／3／4の突破率。',
 tab(['チーム','Lv.','A（50シード）','E（50シード）','E拡張'],Object.entries(team).flatMap(([id,name])=>['全体',0,1,2,3,4,5].map(l=>{
  const f=r=>r.team===id&&(l==='全体'||r.level===l);
  return [name,l,rates(baseline.filter(f)).join('／'),rates(group('E').filter(f)).join('／'),rates(skill.filter(f)).join('／')];
 }))),
 'E拡張は計'+skill.length+'ラン。チーム・難易度あたり'+(skill.length/24)+'シード。',
 tab(['条件','ACT','到達','突破','到達者内','BEAST打切'],[...arms,'E拡張'].flatMap(v=>acts.map(k=>{
  const a=(v==='E拡張'?skill:group(v)).filter(r=>r.reached.includes(k));
  const won=a.filter(r=>r.cleared.includes(k)).length;
  return [v,k,a.length,won,pct(won,a.length),k===4?a.filter(r=>r.cutoff).length:'—'];
 }))),
 '## 構築と戦闘の指標',
 tab(['条件','戦闘区分','戦闘数','勝利','勝率','平均T','平均HP差'],['A','E'].flatMap(v=>['battle','elite','boss'].map(kind=>{
  const fights=battleStats(group(v)).filter(f=>f.kind===kind);
  const wins=fights.filter(f=>f.outcome==='won').length;
  return [v,{battle:'通常',elite:'強敵',boss:'ボス'}[kind],fights.length,wins,pct(wins,fights.length),avg(fights,x=>x.turns),avg(fights,x=>x.start-x.end)];
 }))),
 tab(['条件','標準の計測ターン','コア発動','発動／計測ターン','解析コンボと同時'],['A','E'].map(v=>{
  const fights=battleStats(group(v).filter(r=>r.team==='balanced'));
  const total=key=>fights.reduce((s,f)=>s+(f[key]??0),0);
  return [v,total('tacticalTurns'),total('tactical'),pct(total('tactical'),total('tacticalTurns')),pct(total('tacticalTogether'),total('tactical'))];
 })),
 tab(['条件','構築','ラン','ACT1','ACT2','ACT3','ACT4'],['A','E'].flatMap(v=>['focus','broad'].map(d=>{const a=group(v).filter(r=>r.deck===d);return [v,d,a.length,...rates(a)];}))),
 tab(['条件','チーム','戦闘数','平均T','平均HP差','単T最大','連撃札最大','FW変換札最大','起爆札最大','コア回／戦'],['A','E'].flatMap(v=>Object.entries(team).map(([id,name])=>{
  const b=battleStats(group(v).filter(r=>r.team===id));
  const max=f=>Math.max(0,...b.map(f));
  return [v,name,b.length,avg(b,x=>x.turns),avg(b,x=>x.start-x.end),max(x=>x.power??0),max(x=>x.peaks?.multi??0),max(x=>x.peaks?.fw??0),max(x=>x.peaks?.virus??0),avg(b,x=>x.tactical??0)];
 }))),
 'カード選択・使用・分岐はそれぞれ回数。札が提示された回数は保存していないため選択率の分母にできない。',
 ...[['selected','報酬等での選択'],['usages','戦闘使用'],['branches','進化選択']].flatMap(([key,label])=>{
 const top=v=>Object.entries(group(v).reduce((m,r)=>{for(const [k,n] of Object.entries(r[key]))m[k]=(m[k]??0)+n;return m;},{})).sort((a,b)=>b[1]-a[1]).slice(0,8);
 return ['### '+label,tab(['条件','ID','回数'],['A','E'].flatMap(v=>top(v).map(row=>[v,...row])))];
 }),
 '## 制約と残課題',
 '- 同一シードでACT4突破率はAの4.1%からEの4.2%。BとCの集計差は観測できず、ヒープ破壊の+1は個別の再現試験で確認。E拡張ではブルーのACT4突破が0件。FW変換の火力不足と断定する前に、ボットが防御保持、反撃、変換の順序を敵ごとに選べているかを確認する。',
 '- 戦闘は40ターンを上限とし、1ターンのボット操作も22手で区切る。無限循環はこの上限と別に100手の再現で評価。ACT到達者の構成は選別される。数値は人間の勝率ではない。',
 '- 反射・罠・演算・行動予告はPhase 1の評価規則を使用。個別の敵への最適化、FW獲得総量・反撃内訳・ウイルス最大蓄積・捨て札周回数は通しランでは未計測。単札最大は札の解決全体で、複数対象を含み得る。',
 '- 難易度補正、敵、レリック、改造自体は現行仕様。回収、改造、追加生成、状態異常を組み合わせた任意長の循環は全探索していない。',
 '- [全604構成と変更前後](deckbattle-card-adjustment-log.md)・[コンボ監査](deckbattle-card-combo-audit.md)。',
 '## 検証と作業ツリー',
 '- フロントエンド全232テスト、型チェック、Lint、本番ビルド、git diff --check が通過。本番ビルドでは500 kB超のチャンク警告あり。',
 '- Edgeの開発用データで、ポートスキャンの同名2個体を使用後、戻った個体に「使用済み」と理由が表示されることを確認。ヒープ破壊の進化プレビューで1EN、3×2、HP半分以下で追加6を確認。全18構成の画面・図鑑をEdgeで個別には検証していない。',
 '- ゲームロジックは phase2Cards.ts、cards.ts、commonCards.ts、types.ts、battle.ts。回帰テストは deckBattle.test.mjs。計測・集計は balance-audit.mjs、balance-phase2-report.mjs。企画書 deckbattle-plan-v0.3.md に循環対策と処刑値を記載。',
 '- ブランチは feature/deckbattle-foundation、HEADは072aa27。既存のPhase 1作業と検証ファイルを保存した状態で、今回の差分も未コミット。API契約・バックエンド・依存ライブラリは該当なし。',
 '再実行: PowerShellで DECK_BALANCE_PHASE を 2 に設定し、node frontend/tools/balance-audit.mjs 50 12001 <JSON> A。条件B、C、Eも同様。生成JSONを node frontend/tools/balance-phase2-report.mjs <JSON…> へ渡す。'
]);
