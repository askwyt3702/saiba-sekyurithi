import { readFileSync, writeFileSync } from 'node:fs';
process.env.DECK_BALANCE_PHASE='4';
process.env.DECK_BALANCE_IMPORT_VARIANT='A';
const base=await import('./balance-audit.mjs');
const {source,simulate,R}=base;
const act=Number(process.argv[2]);
const output=process.argv[3];
const phase3=process.argv.slice(4).flatMap(file=>JSON.parse(readFileSync(file,'utf8')));
const ids=source('act'+act+'Elites')['ACT'+act+'_ELITES'];
const stages=['entry','5-6','8-10','12-14'];
const assembly=(id,stage)=>id==='archive_guardian'?[source('act3Elites').ARCHIVE_FORMATION]:
 id==='hive'?[[id,'hive_drone','hive_drone']]:id==='zero_trust_gate'&&stage!=='entry'&&stage!=='5-6'?
 [[id],[id,'scanner_bot'],[id,'ids_sensor']]:[[id]];
const rules={
 overdrive:[/オーバードライブ/,/オーバードライブ/], breaker:[/装甲補修|緊急排熱|装甲破壊/,/リミットブレイク/],
 trapper:[/捕縛 発動/,/拘束放電/], hive:[/護衛指令|修復命令|ドローン再起動/,/集中砲火/],
 zero_trust_gate:[/権限検査|セッション遮断/,/不正接続排除/], reflector:[/反射障壁展開/,/スペクトルバースト/],
 parasite:[/防壁吸収|寄生増殖/,/エネルギーバースト/], chronos:[/時限演算開始/,/時限崩壊/],
 replicator:[/自己複製|再統合/,/コピーバースト/], guardian_proxy:[/攻勢移行/,/重装砲撃/],
 mirror_daemon:[/攻撃模倣|防御模倣|演算模倣|通常模倣/,/模倣過負荷/],
 adapt:[/適応解析.*耐性/,/適応破砕/], judgement:[/最終照準/,/終極審判/],
 null_overseer:[/零域展開|法則反転|時空停滞|領域崩壊/,/領域崩壊/],
 phoenix:[/再構築/,/終焉の翼/], timekeeper:[/過負荷命令|行動監査/,/時間断絶/],
 archive_guardian:[/護衛同期|護衛修復/,/最終防衛砲/], pandemic:[/汚染生成|強制感染/,/パンデミック/],
};
const variants={A:base};
for(const v of ({1:['Q','E'],2:['C'],3:['D']}[act])) {
 process.env.DECK_BALANCE_IMPORT_VARIANT=v;
 variants[v]=await import('./balance-audit.mjs?fixed='+v);
}
const only={Q:['overdrive'],E:['overdrive','trapper'],C:['chronos'],D:['archive_guardian']};
const fixed=[], fights=[], actionIndex={};
for(const team of source('roguelike').ALL_LOADOUT_IDS)for(let level=0;level<=5;level++){
 const match=phase3.filter(r=>r.team===team&&r.level===level).sort((a,b)=>b.cleared.length-a.cleared.length||b.floor-a.floor);
 const fixtures={};
 for(const route of match.slice(0,2)){
  if(stages.every(stage=>fixtures[stage]))break;
  simulate(team,level,route.tactic,route.deck,route.route,route.seed,(run,stage)=>{
   if(run.act===act&&stages.includes(stage)&&!fixtures[stage])fixtures[stage]={deck:run.deck,relics:run.relics,tools:run.tools,
    hp:run.hp,maxHp:run.maxHp,seed:route.seed,floor:R.getCurrentNode(run).floor+1};
  });
 }
 for(const [index,stage] of stages.entries()){
  const actual=fixtures[stage], nearest=fixtures[stages.slice(0,index).reverse().find(s=>fixtures[s])];
  const fallback=R.createRun({loadoutId:team,securityLevel:level,mapSeed:12001});
  const setup=actual??nearest??{deck:fallback.deck,relics:fallback.relics,tools:fallback.tools,hp:fallback.hp,maxHp:fallback.maxHp,seed:12001,floor:1};
  const ref=fixed.length;
  fixed.push({team,level,stage,quality:actual?'実ルート':nearest?'前段の実ルート':'初期構成で代用',...setup});
  for(const id of ids)for(const formation of assembly(id,stage)){
   for(const policy of ['attack','adaptive','survive','team']){
    for(const [v,engine] of Object.entries(variants)){
     if(v!=='A'&&!only[v].includes(id))continue;
     const {B,fight}=engine;
     const initial=B.createBattle({deck:setup.deck,enemyIds:formation,playerHp:setup.hp,playerMaxHp:setup.maxHp,
        relics:setup.relics,tools:setup.tools,act,securityLevel:level,seed:setup.seed+421+index});
     const [mechanic,burst]=rules[id];
     let first=0,big=0,blocked=0,burstLoss=0,stopped=0,firstGuard=0,revivedAt=0,reflected=0,absorbed=0;
     let trapSet=0,trapFired=0,armorBreak=false,maxInfection=0,clones=0;
     const domains=new Set();
     const {state}=fight(initial,team,policy,(kind,before,after)=>{
      const enemy=after.enemies[0], former=before.enemies[0];
      const delta=after.log.slice(before.log.length).map(entry=>entry.message);
      const logged=pattern=>delta.some(line=>pattern.test(line));
      if(!first&&logged(mechanic))first=before.turn;
      if(!first&&id==='archive_guardian'&&kind==='enemy'&&after.enemies.filter(e=>e.hp>0).length>1)first=before.turn;
      if(!first&&id==='breaker'&&former.act1Elite.armor!==enemy.act1Elite.armor)first=before.turn;
      if(kind==='enemy'){
       const intent=B.getEnemyIntent(former,before.enemies,before);
       const attacks=after.lastEnemyActions.filter(e=>e.enemyUid===former.uid&&e.kind==='attack');
       if(former.hp>0&&(logged(burst)||attacks.length>0&&burst.test(intent.label??''))){
        big++;
        blocked+=attacks.reduce((n,e)=>n+(e.blocked??0),0);
        burstLoss+=attacks.reduce((n,e)=>n+(e.damage??0),0);
       }
       if(logged(/演算障害|演算中断/))stopped++;
       if(!former.act1Elite?.trap&&enemy.act1Elite?.trap||kind==='enemy'&&logged(/捕縛/))trapSet++;
       if(after.domain)domains.add(after.domain.kind);
       if(v==='A'&&former.hp>0){
        const key=id+'@'+level;
        const list=actionIndex[key]??={};
        const name=intent.label??intent.type;
        const action=list[name]??={range:[],block:[],count:0};
        const damage=intent.type==='attack'?intent.amount*(intent.hits??1):
          ['blockAttack','watch','swarm','pollutionStrike'].includes(intent.type)?intent.amount:intent.damage??0;
        if(!action.range.includes(damage))action.range.push(damage);
        const fw=intent.type==='block'?intent.amount:intent.block??0;
        if(!action.block.includes(fw))action.block.push(fw);
        action.count++;
       }
      } else {
       if(logged(/捕縛 発動/))trapFired++;
       reflected+=Math.max(0,(former.act2Elite?.reflection??0)-(enemy.act2Elite?.reflection??0));
      }
      if(!firstGuard&&after.enemies.slice(1).some(e=>e.hp===0))firstGuard=enemy.hp===0?2:1;
      if(!revivedAt&&enemy.act3Elite?.revived)revivedAt=before.turn;
      if(former.act1Elite?.armor>0&&enemy.act1Elite?.armor===0)armorBreak=true;
      maxInfection=Math.max(maxInfection,enemy.act3Elite?.infection??0);
      clones=Math.max(clones,enemy.act2Elite?.spawned??0);
      if(kind==='enemy'&&id==='parasite'&&/防壁吸収/.test(B.getEnemyIntent(former,before.enemies,before).label??'')&&
          after.lastEnemyActions.some(e=>e.enemyUid===former.uid&&e.kind==='attack'))absorbed+=Math.min(6,before.player.block);
     });
     fights.push({ref,id,formation:formation.join('+'),policy,v,outcome:state.status,turns:state.turn,end:state.player.hp,
       first,big,blocked,burstLoss,stopped,firstGuard,revivedAt,reflected,absorbed,trapSet,trapFired,armorBreak,
       maxInfection,clones,domains:[...domains],generated:state.enemies[0].act3Elite?.generated??0});
    }
   }
  }
 }
}
writeFileSync(output,JSON.stringify({act,fixed,fights,actionIndex}));
