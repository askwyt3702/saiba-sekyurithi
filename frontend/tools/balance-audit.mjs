import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
const isMain = Boolean(process.argv[1]) && fileURLToPath(import.meta.url) === resolve(process.argv[1]);
const variant = isMain ? process.argv[5] ?? 'E' : process.env.DECK_BALANCE_IMPORT_VARIANT ?? 'E';
const phase2 = process.env.DECK_BALANCE_PHASE === '2';
const phase4 = process.env.DECK_BALANCE_PHASE === '4';
const phase41 = process.env.DECK_BALANCE_PHASE === '4.1';
const phase3 = phase4 || phase41 || process.env.DECK_BALANCE_PHASE === '3';
if (!(phase4 ? /^[ABCDEQ]$/ : phase3 ? /^(A|B|C[123]|D|E|R|S|P)$/ : /^[A-G]$/).test(variant)) throw Error('Invalid balance variant');
const baselineCommit = '072aa2765933d7200b3ba7238afbd19330381b0a';
const phase4Commit = '145b522c5e45f2d33ecc7dddab5c982339431bc3';
const phase41Sources = new Set(['act1Elites.ts','act2Elites.ts','act3Elites.ts','battle.ts','enemies.ts','zeroEnemies.ts','map.ts','types.ts']);
const repo = fileURLToPath(new URL('../../', import.meta.url));
function variantSource(url) {
  const name = url.pathname.split('/').at(-1);
  const currentSource = () => phase41Sources.has(name) && (!phase41 || variant === 'A')
    ? execFileSync('git', ['show', phase4Commit + ':frontend/src/game/deckbattle/' + name], { cwd: repo, encoding: 'utf8' })
    : readFileSync(url,'utf8');
  if (phase41) return currentSource();
  if (name === 'act1Elites.ts' && !phase4) return currentSource()
    .replace(/OVERDRIVE_START_GAUGE = \d+/, 'OVERDRIVE_START_GAUGE = 0')
    .replace(/TRAPPER_ATTACK_FW = \d+/, 'TRAPPER_ATTACK_FW = 5');
  if (phase3) {
    let code = currentSource().replaceAll('\r\n','\n');
    const replace = (before, after) => {
      if (!(typeof before === 'string' ? code.includes(before) : before.test(code))) throw Error('Missing benchmark source in ' + name + ': ' + before);
      code = code.replace(before, after);
    };
    if (phase4) {
      if (name === 'act1Elites.ts' && ['A','C','D','Q'].includes(variant)) {
        replace(/OVERDRIVE_START_GAUGE = \d+/, 'OVERDRIVE_START_GAUGE = '+(variant==='Q'?1:0));
        if (variant !== 'Q') replace(/TRAPPER_ATTACK_FW = \d+/, 'TRAPPER_ATTACK_FW = 5');
      }
      if (name === 'act2Elites.ts' && variant === 'C') {
        replace('CHRONOS_STABILITY = 30', 'CHRONOS_STABILITY = 34');
      }
      if (name === 'battle.ts' && variant === 'D') {
        replace('const fw = 4 * archiveGuards', 'const fw = 3 * archiveGuards');
      }
      return code;
    }
    if (name === 'phase2Cards.ts' && ['A','P'].includes(variant)) {
      replace('  applyRepeatLimits(definitions, PHASE3_REPEAT_LIMITS);', '');
    }
    if (name === 'relics.ts' && variant === 'C1') replace('THORN_DAEMON_RETALIATE = 3', 'THORN_DAEMON_RETALIATE = 5');
    if (name === 'battle.ts' && variant === 'C2') {
      replace('  state.player.block = 0;\n  gainBlock(state, state.player.turnBlockBonus', '  const carry = state.turn > 1 && state.relics.includes("thorn_daemon") ? Math.min(8, Math.floor(state.player.block / 4)) : 0;\n  state.player.block = 0;\n  gainBlock(state, carry);\n  gainBlock(state, state.player.turnBlockBonus');
    }
    if (name === 'battle.ts' && variant === 'C3') {
      replace('      applyEffect(state, adjusted, target,', `      const boost = isAttack && adjusted.type === 'shieldBash' && state.relics.includes('thorn_daemon') &&
        !state.playedThisTurn.slice(0, -1).some(previous => getCardDefinition(state.cards[previous].defId).kind === 'attack' &&
          getCardStats(state.cards[previous]).effects.some(effect => effect.type === 'shieldBash'));
      const candidate = boost ? { ...adjusted, multiplier: (adjusted.multiplier ?? 1) * 1.2 } : adjusted;
      applyEffect(state, candidate, target,`);
    }
    if (name === 'battle.ts' && variant === 'R') replace('healPlayer(state, 2);', 'healPlayer(state, 3);');
    if (name === 'battle.ts' && variant === 'S') replace("gainBlock(state, 2);\n    metrics.fw += state.player.block - previous;", "gainBlock(state, 3);\n    metrics.fw += state.player.block - previous;");
    return code;
  }
  if (name === 'phase2Cards.ts' && (!phase2 || variant === 'A')) return 'export function applyPhase2CardBalance() {}';
  if (name === 'phase2Cards.ts') return readFileSync(url, 'utf8').replace('  applyRepeatLimits(definitions, PHASE3_REPEAT_LIMITS);', '');
  if (name === 'commonCards.ts' && (!phase2 || ['A','B'].includes(variant))) {
    return readFileSync(url, 'utf8').replace("branch('overflow_heap', 'ヒープ破壊', stats(1, dmg(3, { hits: 2 }), execute(6)))",
      "branch('overflow_heap', 'ヒープ破壊', stats(1, dmg(3, { hits: 2 }), execute(5)))");
  }
  if (phase2) return readFileSync(url, 'utf8');
  const old = () => execFileSync('git', ['show', baselineCommit + ':frontend/src/game/deckbattle/' + name], { cwd: repo, encoding: 'utf8' });
  if (name === 'operatorCards.ts' && ['A','B','C','D','F'].includes(variant)) return old();
  if (name === 'roguelike.ts' && ['A','B','C'].includes(variant)) return old();
  if (name === 'cards.ts' && ['A','B','F'].includes(variant)) {
    const code = old();
    const marker = "id: 'zd_chain', name:";
    if (!code.includes(marker)) throw Error('Missing baseline branch');
    return variant === 'A' ? code : code.replace(marker, "id: 'zd_chain', oncePerTurn: true, name:");
  }
  const current = currentSource();
  return current;
}
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const cache = new Map();

function load(url) {
  const key = url.href;
  if (cache.has(key)) return cache.get(key);
  const module = { exports: {} };
  cache.set(key, module.exports);
  const { outputText } = ts.transpileModule(variantSource(url), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  });
  const localRequire = (id) => {
    if (id.startsWith('.')) {
      const target = new URL(id + '.ts', url);
      if (!existsSync(target)) target.pathname += 'x';
      return load(target);
    }
    return require(id);
  };
  runInNewContext('(function(require,module,exports){' + outputText + '\n})', { console })(localRequire, module, module.exports);
  return module.exports;
}


const source = name => load(new URL('../src/game/deckbattle/' + name + '.ts', import.meta.url));
export const B = source('battle'), R = source('run'), G = source('roguelike'), C = source('cards');
export { source };
const tactics = ['attack','survive','team','adaptive'];
const decks = ['focus','broad'];
const routes = ['elite','safe'];
const n = Number(process.argv[2] ?? 5);
const seedStart = Number(process.argv[3] ?? 12001);
const output = process.argv[4];
const effects = (card, co = {}) => {
  const { damage = 1, block = 1, virus = 1, draw = 1 } = co;
  return B.getCardStats(card).effects.reduce((score,e) => score + ({
    damage: (e.amount??0)*(e.hits??1)*damage*(e.pierce?1.35:1)*(e.target==='all'?1.35:1),
    block: (e.amount??0)*block, burn: (e.amount??0)*1.8*virus, burnAll: (e.amount??0)*2.5*virus,
    triggerBurn: 3*virus, retaliate: (e.amount??0)*block, heal:(e.amount??0)*1.7,
    energy:(e.amount??0)*6, draw:(e.amount??0)*3*draw, daemon:7, cleanse:3, purgeNoise:4,
    deployDecoy:(e.hp??0)*block*(e.everyTurn?3:1), repairDecoy:(e.amount??0)*block*.6, disruptionFw:(e.amount??0)*block*2,
    wormReplicate:3, wormScale:Math.min(e.cap??0,(e.perWorm??0)*3)*(e.result==='block'?block:damage)*(e.target==='all'&&e.result!=='block'?1.35:1),
    consumeWorms:(e.max??0)*(e.perWorm??0)*.6*damage, wormEngine:6*draw,
    plantBomb:(e.damage??0)*.8*damage*(e.target==='all'?1.35:1), tickBombs:3, detonateBombs:8*(e.ratio??1)*damage, jamBombed:3*block,
    bombScale:(e.perBomb??0)*1.5*block, chainBombs:7, fullOutbreak:3*virus,
    // 「ハンティング中:」の効果は核(脅威インテリジェンス)を使うまで働かないので、低く見積もる
    trace:(e.amount??0)*.3, banTrace:(e.perTrace??0)*.5*damage, drawIfIdentified:(e.amount??0)*.5*draw, beaconTrace:(e.amount??0)*.2,
    startHunting:8, retainFw:(e.ratio??0)*12*block,
    intrusion:(e.amount??0)*3, bruteForce:6, doubleNextAttack:6*damage, burnout:(e.ratio??0)*4, privilegeShield:4,
    setProtocol:2, protocolCharge:(e.amount??0)*2, protocolOverride:10*damage, daemonOverseer:8, hotSwap:(e.amount??0)*6*draw,
  }[e.type] ?? 2),0);
};
const params = (team, tactic) => tactic==='attack'?{damage:1.65,block:.55} : tactic==='survive'?{damage:1,block:1.65}
  : team==='thermal_ops'?{virus:1.8,draw:1.2} : team==='blue_team'?{block:1.45} : team==='red_team'?{damage:1.45} : {draw:1.4};
const value = (c,weight) => effects(c,weight)/(1+B.getCardStats(c).cost);
const best = (items,score) => [...items].sort((a,b)=>score(b)-score(a))[0];
const growth = (run,weight) => best(run.deck.filter(c=>c.level<3&&!B.getCardDefinition(c.defId).unplayable), c=>value(c,weight)+(c.level===2?1:0));
const draft = (ids,run,weight,deck) => best(ids, id=>value(R.createCardInstance(id,'draft'),weight)+(deck==='broad'&&!run.deck.some(c=>c.defId===id)?2:0));
function finishEvolutions(run,weight,counts) {
  for(const uid of run.pendingEvolutions ?? []) {
    const card=run.deck.find(c=>c.uid===uid);
    if(!card)continue;
    const branch=best(C.getEvolutionBranches(card.defId,run.loadoutId),b=>value({...card,branchId:b.id},weight));
    if(branch){run=R.chooseEvolution(run,uid,branch.id);counts[branch.id]=(counts[branch.id]??0)+1;}
  }
  return run;
}
export function fight(state,team,tactic,observe) {
  let actions=0, tacticalTogether=0, tacticalTurns=0, power=0; const labels=new Set();
  const peaks={multi:0,fw:0,virus:0};
  const weight=params(team,tactic);
  const blue = phase3 && variant !== 'P' && team === 'blue_team';
  const blueStyle = tactic === 'survive' ? 'guard' : tactic === 'team' ? 'counter' : 'convert';
  const combat = { absorbed: 0, counter: 0, maxVirus: 0, beastPhase: 1, healing: 0 };
  const turnLimit = phase3 ? 60 : 40;
  while(state.status==='playing'&&state.turn<=turnLimit) {
    const procBefore=state.relicActivations?.tactical_processor??0;
    tacticalTurns++;
    // 標準のプロトコル切替:ターンの最初に、敵の予告と手札を見てモードを選ぶ(大きな攻撃なら防御、補助が多ければ解析、それ以外は攻撃)
    if(state.player.protocol&&(state.player.protocolSwitches??0)>0){
      const living=B.livingEnemies(state);
      const threat=living.map(e=>B.getEnemyIntent(e,living,state)).reduce((n,m)=>n+(m.type==='attack'?m.amount*(m.hits??1):0),0);
      const count=(kind)=>state.hand.filter(uid=>B.getCardDefinition(state.cards[uid].defId).kind===kind).length;
      const mode=threat>=state.player.maxHp*.15&&count('defense')>=2?'defense':count('utility')>=2?'recon':count('attack')>0?'attack':'defense';
      if(mode!==state.player.protocol){const res=B.switchProtocol(state,mode);if(res.accepted)state=res.state;}
    }
    for(let i=0;i<22&&state.status==='playing';i++){
      const living=B.livingEnemies(state);
      const intents=living.map(e=>B.getEnemyIntent(e,living,state));
      const threat=intents.reduce((n,m)=>n+(m.type==='attack'?m.amount*(m.hits??1):m.damage??(m.type==='blockAttack'||m.type==='watch'?m.amount:0)),0);
      const usedKinds=new Set((state.playedThisTurn??[]).map(uid=>B.getCardDefinition(state.cards[uid]?.defId??'noise').kind));
      const otherKinds=new Set(state.hand.map(uid=>B.getCardDefinition(state.cards[uid].defId).kind));
      const hasTactical=false; // 戦術演算コアはプロトコル切替に置き換えた
      const candidates=state.hand.flatMap(uid=>{
        const c=state.cards[uid], def=B.getCardDefinition(c.defId), cost=B.getPlayCost(state,uid);
        if(def.unplayable||cost>state.player.energy||B.hasReachedCardTurnLimit(state,c))return [];
        const score=effects(c,{...weight,block:(weight.block??1)*(Math.max(0,threat-state.player.block)>0?1.3:.12)});
        const target=best(living,e=>{
          if(tactic!=='adaptive')return -e.hp-e.block;
          return -e.hp-e.block + (B.doesCardHitWeakness(B.getCardStats(c),e)?24:0) + (e.defId==='hive'||e.defId==='replicator'?55:0);
        });
        let penalty=0;
        if(tactic==='adaptive'){
          if(def.kind==='attack'&&target?.act2Elite?.reflection>0&&state.player.block<target.act2Elite.reflection)penalty+=5;
          if(living.some(e=>e.act1Elite?.trap===def.kind))penalty+=3;
          if(def.kind==='attack'&&target?.act3Elite?.resistance?.source==='direct')penalty+=2;
          if(target?.act2Elite?.countdown===1&&def.kind==='attack')penalty-=5;
          if(target?.defId==='judgement'&&target.act3Elite?.step%6===4)penalty-=def.kind==='defense'?3:1;
        }
        const stats=B.getCardStats(c);
        const bonus=stats.effects.reduce((n,e)=>n+({
          damage: (e.hits??1)>1?(state.modifiers.nextAttackBonus??0)*((e.hits??1)-1)*.65:0,
          triggerBurn: (target?.burn?.amount??0)*1.25,
          shieldBash: Math.min(e.cap??Infinity,state.player.block*(e.multiplier??1))*(e.consume&&threat>state.player.block?.8:.9),
          consumeHeat: e.result==='damage'?Math.min(e.amount,target?.burn?.amount??0)*e.multiplier:0,
          nextAttackBonus: state.hand.some(other=>other!==uid&&B.getCardStats(state.cards[other]).effects.some(hit=>hit.type==='damage'&&hit.hits>1))?4:0,
        }[e.type]??0),0);
        const draw=stats.effects.some(e=>e.type==='draw'||e.type==='recoverDiscard');
        const synergy=(def.kind==='attack'&&state.modifiers.reconCombo==='ready'?5:0)+
          (def.kind==='utility'&&state.modifiers.reconCombo==='none'&&otherKinds.has('attack')?4:0)+
          (hasTactical&&def.kind!=='curse'&&!usedKinds.has(def.kind)?usedKinds.size===2?7:2:0)+
          (draw&&state.hand.length<8?1.5:0);
        let blueAdjustment = 0;
        if (blue) {
          const defense = stats.effects.filter(e=>e.type==='block').reduce((sum,e)=>sum+e.amount,0);
          const counter = stats.effects.some(e=>['retaliate','blockToRetaliate','retaliateBurst','persistent'].includes(e.type));
          const bash = stats.effects.find(e=>e.type==='shieldBash');
          const regeneration = target?.beast && target.hp < target.maxHp;
          const missing = Math.max(0, threat - state.player.block);
          const availableBash = state.hand.some(other=>other!==uid && B.getCardStats(state.cards[other]).effects.some(e=>e.type==='shieldBash') &&
            B.getPlayCost(state, other)+cost<=state.player.energy);
          blueAdjustment += defense ? (Math.min(missing,defense) - defense * (missing>0?1:.15)) * 1.3 : 0;
          if (defense && availableBash) blueAdjustment += blueStyle==='convert'?8:4;
          if (counter) blueAdjustment += threat>0 ? (blueStyle==='counter'?8:3) : 0;
          if (bash) {
            const projected = Math.min(bash.cap??Infinity, (state.player.block+defense)*(bash.multiplier??1));
            const safe = Math.min(threat, state.player.block+defense);
            if (bash.consume && safe>0 && projected<(target?.hp??Infinity)+(target?.block??0)) {
              blueAdjustment -= safe*(blueStyle==='guard'?1.9:1.15);
            }
            if (regeneration && projected>0) blueAdjustment += blueStyle==='convert'?6:3;
          }
          if (regeneration && def.kind==='attack' && !bash) blueAdjustment += 4;
          if (blueStyle==='guard' && stats.effects.some(e=>e.type==='nextTurn')) blueAdjustment += 3;
        }
        let mechanicAdjustment = 0;
        if (observe && tactic === 'adaptive') {
          if (target?.act1Elite?.trap===def.kind) mechanicAdjustment-=score*.4;
          const dirty=living.some(e=>e.defId==='pandemic');
          const interrupt=living.some(e=>e.act2Elite?.countdown || e.defId==='judgement'&&e.act3Elite?.step%6===4);
          if (interrupt && stats.effects.some(e=>['jam','targetJam'].includes(e.type))) mechanicAdjustment+=12;
          if (dirty && stats.effects.some(e=>['purgeNoise','reducePolling'].includes(e.type))) mechanicAdjustment+=6;
          if (target?.act3Elite?.resistance?.source==='direct' && stats.effects.some(e=>e.type==='damage'&&!e.pierce)) mechanicAdjustment-=5;
          if (living.some(e=>e.defId==='overdrive'&&e.act1Elite?.gauge===6)) mechanicAdjustment+=Math.min(Math.max(0,threat-state.player.block),
            stats.effects.filter(e=>e.type==='block').reduce((sum,e)=>sum+e.amount,0))*1.2;
        }
        return [{uid,target:target?.uid, score:(score+bonus+synergy-penalty+blueAdjustment+mechanicAdjustment)/Math.max(.55,cost)}];
      }).sort((a,b)=>b.score-a.score);
      let played=false;
      for(const c of candidates){if(c.score<=0)break;const res=B.playCard(state,c.uid,c.target);if(res.accepted){const effects=B.getCardStats(state.cards[c.uid]).effects;const damage=(res.state.metrics?.damage??0)-(state.metrics?.damage??0);
        if(effects.some(e=>e.type==='damage'&&e.hits>1))peaks.multi=Math.max(peaks.multi,damage);
        if(effects.some(e=>e.type==='shieldBash'))peaks.fw=Math.max(peaks.fw,damage);
        if(effects.some(e=>e.type==='triggerBurn'||e.type==='consumeHeat'&&e.result==='damage'))peaks.virus=Math.max(peaks.virus,damage);
        if (phase3) {
          combat.healing+=Math.max(0,res.state.player.hp-state.player.hp);
          combat.maxVirus=Math.max(combat.maxVirus,...res.state.enemies.map(e=>e.burn?.amount??0));
          combat.beastPhase=Math.max(combat.beastPhase,...res.state.enemies.map(e=>e.phase??1));
        }
        observe?.('card',state,res.state);
        state=res.state;actions++;played=true;break;}}
      if(!played)break;
    }
    if((state.relicActivations?.tactical_processor??0)>procBefore&&state.modifiers.reconCombo==='done')tacticalTogether++;
    power=Math.max(power,state.turnDamage??0);
    if(state.status==='playing'){
      const before=state;
      state=B.endTurn(state);
      observe?.('enemy',before,state);
      if (phase3) {
        combat.absorbed+=state.lastEnemyActions.filter(e=>e.kind==='attack').reduce((sum,e)=>sum+(e.blocked??0),0);
        combat.counter+=state.lastEnemyActions.filter(e=>e.kind==='retaliate').reduce((sum,e)=>sum+(e.damage??0),0);
        combat.maxVirus=Math.max(combat.maxVirus,...state.enemies.map(e=>e.burn?.amount??0));
        combat.beastPhase=Math.max(combat.beastPhase,...state.enemies.map(e=>e.phase??1));
      }
      for(const e of state.lastEnemyActions) if(e.kind==='elite') labels.add(e.action??e.label);
    }
  }
  return {state,actions,tacticalTogether,tacticalTurns,power,peaks,combat,labels:[...labels]};
}
function snapshot(run,label,counts) {
  return {act:run.act,label,deck:run.deck.length,evolved:run.deck.filter(c=>c.branchId).length,lv3:run.deck.filter(c=>c.level===3).length,
    relic:run.relics.length,injection:run.deck.filter(c=>c.injection).length,coin:run.reconCoins,hp:run.hp,maxHp:run.maxHp,...counts};
}
export function simulate(team,level,tactic,deck,route,seed,capture) {
  const weight=params(team,tactic), battles=[], checkpoints=[], selected={}, usages={}, branches={}, relics={};
  let run=R.createRun({loadoutId:team,securityLevel:level,mapSeed:seed});
  run=R.applyStartBonus(run,run.startBonusChoices[0],seed);
  const reached=[1], cleared=[];
  let cutoff=false, reason='', floor=0, count={battle:0,elite:0,rest:0,shop:0,event:0,quiz:0,removed:0};
  checkpoints.push(snapshot(run,'entry',count));
  capture?.(run,'entry');
  for(let step=0;step<53&&run.status==='playing';step++){
    const random=seed+Math.imul(step+1,7919);
    if(run.act<4){
      const choices=R.getNextNodes(run);
      if(!choices.length){reason='route-end';break;}
      const node=best(choices,x=>{
        const low=run.hp/run.maxHp<.56;
        const priorities=route==='elite'?{elite:7,battle:4,event:4,mystery:3,rest:low?10:1,shop:5,cache:8}
          : {elite:0,battle:2,event:7,mystery:4,rest:low?10:3,shop:5,cache:8};
        return (priorities[x.kind]??13)+(x.col+random%7)%5*.08;
      });
      run=R.moveToNode(run,node.id);
    }
    const node=R.getCurrentNode(run);
    floor=node.floor+1;
    const group=floor<=6&&floor>=5?'5-6':floor>=8&&floor<=10?'8-10':floor>=12&&floor<=14?'12-14':node.kind==='boss'?'boss':null;
    if(group&&!checkpoints.some(c=>c.act===run.act&&c.label===group)){
      checkpoints.push(snapshot(run,group,count));
      capture?.(run,group);
    }
    if(node.kind==='battle'||node.kind==='boss'||node.kind==='elite'){
      if(node.kind!=='boss')count[node.kind]++;
      const start=run.hp, initial=R.createBattleForCurrentNode(run,random), {state,labels,tacticalTogether,tacticalTurns,power,peaks,actions,combat}=fight(initial,team,tactic);
      const id=node.enemyIds.join('+');
      const revived=state.enemies[0]?.act3Elite?.revived;
      const foe=state.enemies[0];
      const mechanics = {overdrive:()=>foe.act1Elite?.cooling||state.log.some(e=>e.message.endsWith('オーバードライブ')),breaker:()=>foe.act1Elite?.armor<20,trapper:()=>!!foe.act1Elite?.lastTrap,hive:()=>foe.act1Elite?.step>=2,zero_trust_gate:()=>foe.act1Elite?.step>=2,phoenix:()=>revived,timekeeper:()=>foe.act3Elite?.step>=1,archive_guardian:()=>foe.act3Elite?.step>=1,mirror_daemon:()=>foe.act2Elite?.step>=1};
      const ability = mechanics[foe.defId] ? Boolean(mechanics[foe.defId]()) : labels.length>0;
      for (const card of Object.values(state.metrics?.cards??{})) usages[card.defId]=(usages[card.defId]??0)+card.plays;
      battles.push({act:run.act,kind:node.kind,id,start,end:state.player.hp,turns:state.turn,outcome:state.status,labels,revived,ability,
        received:state.metrics?.received??0,tactical:state.relicActivations?.tactical_processor??0,tacticalTogether,tacticalTurns,power,peaks,actions,
        ...(phase3 ? { combat, fw:state.metrics?.fw??0, relicActivations:state.relicActivations, injections:state.metrics?.injections } : {})});
      if(state.status==='playing'){cutoff=true;reason=id;break;}
      const result=R.applyBattleResult(run,state,random+11);
      run=result.run;
      if(state.status==='lost'){reason=id;break;}
      for(const id of run.relics)relics[id]=(relics[id]??0)+1;
      if(run.pendingBattleXp){const c=growth(run,weight);if(c)run=R.applyBattleXpReward(run,c.uid).run;}
      run=finishEvolutions(run,weight,branches);
      const reward=draft(result.rewardChoices,run,weight,deck);
      const average=run.deck.reduce((sum,c)=>sum+value(c,weight),0)/run.deck.length;
      const pick=reward&&(run.deck.length<12||value(R.createCardInstance(reward,'draft'),weight)>Math.max(4,average))?reward:null;
      if(result.rewardChoices.length){run=R.pickRewardCard(run,pick);if(pick)selected[pick]=(selected[pick]??0)+1;}
      if(node.kind==='boss'){
        cleared.push(run.act);
        if(run.act===1){run=R.arriveAtEcho(run,random);run=R.enterDeepNetwork(R.selectEchoRelic(run,run.intermission.choices[0]),random+2);}
        else if(run.act===2){run=R.arriveAtGenesis(run,random);run=R.chooseGenesisRight(run,run.intermission.choices[0]);
          for(let k=0;k<2&&run.intermission.remaining;k++){const c=growth(run,weight);if(c)run=finishEvolutions(R.applyGenesisCard(run,c.uid),weight,branches);}
          run=R.enterZeroCore(run,random+2);}
        else if(run.act===3)run=R.enterForbiddenRoot(run);
        else break;
        reached.push(run.act);count={battle:0,elite:0,rest:0,shop:0,event:0,quiz:0,removed:0};checkpoints.push(snapshot(run,'entry',count));
        capture?.(run,'entry');
      }
    } else if(node.kind==='rest'){
      count.rest++;const c=growth(run,weight);
      run=R.applyRestAction(run,run.hp/run.maxHp<.78||!c?{type:'heal'}:{type:'upgrade',cardUid:c.uid}).run;
    } else if(node.kind==='shop'){
      count.shop++;const id=draft(R.pickShopCards(run),run,weight,deck);
      const weak=best(run.deck.filter(c=>R.canRemoveCard(run,c.uid)),c=>-value(c,weight));
      if(run.reconCoins>=2&&weak&&(run.deck.length>12||B.getCardDefinition(weak.defId).unplayable)){run=R.spendCoinShop(run,{type:'remove',cardUid:weak.uid});count.removed++;}
      else if(run.reconCoins>=R.SHOP_CARD_COST&&id){run=R.spendCoinShop(run,{type:'card',defId:id});selected[id]=(selected[id]??0)+1;}
    } else if(node.kind==='event'){
      count.event++;count.quiz++;const q=R.pickEventQuestion(run,node.eventId,random);
      run=R.resolveEventQuiz(run,node.eventId,q.id,true).run;
      const c=growth(run,weight);if(c)run=R.applyQuizXpReward(run,c.uid).run;
    } else if(node.kind==='cache'){
      run=R.openDataCache(run);
      const c=growth(run,weight);if(c&&R.injectionOffer(run,'cache'))run=R.claimInjection(run,'cache',c.uid);
    } else if(node.kind==='mystery'){
      count.event++;
      const id=R.pickMysteryEvent(run,random);
      const beforeSize=run.deck.length;
      const catalogue={...source('zeroEvents').ZERO_EVENTS,...(G.MYSTERY_EVENTS??{})};
      const choice=catalogue[id]?.choices.find(c=>!R.mysteryRestriction(run,id,c.id));
      if(choice)run=R.resolveMysteryChoice(run,id,choice.id,random).run;
      count.removed+=Math.max(0,beforeSize-run.deck.length);
    }
    run=finishEvolutions(run,weight,branches);
  }
  return {variant,team,level,tactic,deck,route,seed,reached,cleared,cutoff,reason,floor,battles,checkpoints,selected,usages,branches,relics};
}
if(isMain && output){
 const data=[];
 for(const team of G.ALL_LOADOUT_IDS)for(let level=0;level<=5;level++)for(let i=0;i<n;i++){
   const bucket = i + seedStart - 12001;
   const policy=((bucket%4)+4)%4;
   data.push(simulate(team,level,tactics[policy],decks[Math.floor(bucket/4)%2],routes[Math.floor(bucket/8)%2],seedStart+i));
 }
 writeFileSync(output,JSON.stringify(data));
}
