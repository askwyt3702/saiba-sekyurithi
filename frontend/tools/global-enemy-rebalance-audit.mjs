import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
process.env.DECK_BALANCE_PHASE = '4.1';
const versions = {};
for (const id of ['A', 'E']) {
  process.env.DECK_BALANCE_IMPORT_VARIANT = id;
  versions[id] = await import('./balance-audit.mjs?phase41=' + id);
}
const current = versions.E;
const { getBattleFormations } = current.source('map');
const definition = (version, id) => version.source('enemies').ENEMY_DEFINITIONS[id];
const groups = [1,2,3].flatMap(act => getBattleFormations(act).map(formation => ({act,...formation})));
const save = (file, lines) => writeFileSync(new URL('../../docs/'+file+'.md', import.meta.url), lines.join('\n\n') + '\n');
const table = (headers, rows) => [headers, headers.map(()=>'---'), ...rows].map(row => '| '+row.join(' | ')+' |').join('\n');
const baseline = '基準は feature/deckbattle-foundation / 145b522 とPhase 4.1の作業ツリー。対象ファイルは enemies.ts、zeroEnemies.ts、act1Elites.ts、act2Elites.ts、act3Elites.ts、battle.ts、types.ts、map.ts。';
const categories = {battle:'通常',elite:'強敵',boss:'ボス'};
const full = new Map();
for (const {act, enemyIds} of groups) for (const id of enemyIds) full.set(act+':'+id, {act,id});
full.set('1:hive_drone', {act:1,id:'hive_drone'});
full.set('2:replicator_clone', {act:2,id:'replicator_clone'});
const count = new Set([...full.values()].map(x=>x.id)).size;
assert.equal(JSON.stringify(definition(versions.A,'beast_absolute')),JSON.stringify(definition(current,'beast_absolute')));
function create(version, act, enemyIds, securityLevel, playerHp=9000, deck=[]) {
  return version.B.createBattle({act, enemyIds, securityLevel, playerHp, playerMaxHp:playerHp, deck, seed:601});
}
const levels = [0,1,2,3,4,5];
const wholeHp = (version,act,ids) => levels.map(l=>create(version,act,ids,l).enemies.reduce((n,e)=>n+e.maxHp,0)).join('／');
const damage = move => move.type==='attack' ? move.amount*(move.hits??1) :
  move.type==='watch' ? move.amount+move.extra : ['blockAttack','mirror','swarm','pollutionStrike'].includes(move.type) ? move.amount : move.damage??0;
const summarize = move => {
  const items = [];
  if ('amount' in move) items.push('値 '+move.amount);
  if ('hits' in move && move.hits>1) items.push('×'+move.hits);
  if ('damage' in move) items.push('攻撃 '+move.damage);
  for (const [key,name] of [['block','FW'],['heal','回復'],['buff','強化'],['extra','追撃'],['count','枚数'],['turns','持続T']]) {
    if (key in move) items.push(name+' '+move[key]);
  }
  if (move.type==='status') items.push(move.id);
  return (move.label??move.type)+' '+items.join(' ');
};
const trace = (version,act,ids,level) => {
  let state=create(version,act,ids,level);
  let max=0, single=0;
  for(let round=0;round<10;round++){
    for (const foe of state.enemies) {
      if (foe.hp<=0) continue;
      const move=version.B.getEnemyIntent(foe,state.enemies,state);
      assert.ok(Number.isFinite(damage(move))&&damage(move)>=0,foe.defId);
      single=Math.max(single,damage(move));
    }
    const saved=JSON.parse(JSON.stringify(state));
    state=version.B.endTurn(saved);
    assert.ok(Number.isFinite(state.player.hp)&&state.player.hp>=0,ids.join('+'));
    max=Math.max(max,state.lastEnemyActions.filter(ev=>ev.kind==='attack').reduce((n,ev)=>n+ev.blocked+ev.damage,0));
  }
  return {max,single};
};
const formations = groups.map(({act,kind,enemyIds})=>{
  const measurements = levels.map(level=>{
    const original=create(versions.A,act,enemyIds,level);
    const saved=JSON.parse(JSON.stringify(original));
    const before=JSON.stringify(saved.enemies);
    versions.E.B.endTurn(saved);
    assert.equal(JSON.stringify(saved.enemies),before,'旧セーブの入力状態を破壊しない');
    return [trace(versions.A,act,enemyIds,level),trace(versions.E,act,enemyIds,level)];
  });
  const row=(v,key)=>measurements.map(pair=>pair[v][key]).join('／');
  return [act,categories[kind],enemyIds.join('+'),wholeHp(versions.A,act,enemyIds),wholeHp(versions.E,act,enemyIds),
    row(0,'single')+' → '+row(1,'single'),row(0,'max')+' → '+row(1,'max')];
});
const rules = [
  ['OVERDRIVE','初期演算2を維持。大技6×4→8×4。冷却・自傷・脆弱は同じ。'],
  ['BREAKER','装甲20→30、直撃軽減25→35%、一度の補修10→15。補修条件は残10以下→15以下。貫通・装甲破壊時の脆弱を維持。'],
  ['TRAPPER','攻撃捕縛のFW6→12、防衛捕縛のFW減少4→8、演算捕縛のノイズ1→2。T1/T3の設置に予告付き8ダメージ。低威力札で罠を踏む対処を維持。'],
  ['HIVE','同期6＋3×護衛数→8＋4×護衛数、集中10＋4×護衛数→14＋5×護衛数。支援FW6→8、修復5→8。復活は1回。'],
  ['ZERO TRUST GATE','初手攻撃8→12、FW24→30。権限検査に6ダメージ、後半攻撃17→25、妨害付き攻撃10→16、FW16→24。'],
  ['REFLECTOR','反射上限10→13。率30%を維持。率35%まで同時に引き上げる設定は採らなかった。'],
  ['PARASITE','FW吸収6→8、蓄積12→16、バースト20＋蓄積。回復固定上限4を維持。'],
  ['CHRONOS','安定度30→36、時限崩壊36→44。3ターンの予告とHPダメージ・ジャミングでの中断を維持。'],
  ['REPLICATOR','分身HP25→30（基礎）、複製障壁で分身FW4→6、再統合のHP上限12→15・攻撃加算2→3・総上限4→6。召喚数は現行。'],
  ['ADAPT','適応軽減25→30%、各ターンの上限15→20。耐性の期限とダメージ分類は現行。'],
  ['JUDGEMENT','審判ダメージを20＋充填×0.30→25＋充填×0.39（切り捨て、満充填64）。妨害、冷却は現行。'],
  ['TIMEKEEPER','監視の基礎18→23、追撃5→8／8→12。強制終了は導入せず。'],
  ['PANDEMIC','感染波16＋感染→20＋floor(感染×1.5)、パンデミック24＋感染×2→30＋感染×3。生成上限8を維持。'],
  ['PHOENIX','復活時40→45%、復活は1回。復活後の技を強化し燃焼崩壊を維持。'],
  ['ARCHIVE GUARDIAN','本体の上昇幅は抑え、護衛1体のFW4は維持。RESTORE DAEMON・CERBERUS GUARDは共有定義の強化が及ぶため編成で再検証。'],
  ['通常敵・ボス全体','ACT1の複数体、ACT3のNULL SWARM、共有護衛は連携で負担が増えるため抑えめ。防壁や味方回復は役割ごとに強化。技順、ノイズ・妨害の回数、形態閾値は維持。'],
];
save('deckbattle-global-enemy-rebalance',[
  '# DECK BREACH 全敵総合強化 Phase 4.1', baseline,
  `対象 ${count}敵ID（護衛・分身を含む）と ${groups.length}実編成。敵ID・状態構造・追加する行動順のスロットは既存どおり。難易度とACT共通補正、BEAST、チュートリアル専用ARGUS、プレイヤー側の性能・報酬は維持。`,
  table(['敵・区分','動的な固有変更と保持した攻略手段'],rules),
  '## 編成と難易度補正後の数値',
  '配列はLv.0〜5の順。最大攻撃は初期状態から10ターン、パスを繰り返したときの敵編成の同一ターン合算。複数体の攻撃、攻撃強化を含む観測値。未発生の形態、カード枚数条件、プレイヤーが削った後に起きる変化は次表の定義や回帰テストを参照。',
  table(['ACT','区分','編成','旧実HP','新実HP','予告単体最大 旧→新','実編成最大 旧→新'],formations),
  '## 定義上の技とHPの変更前後',
  'HPの後にLv.0〜5の実HPを記載。技の値は難易度適用前の定義。動的な罠・蓄積・護衛補正は上の個別表を参照。',
  table(['ACT・敵ID','基礎HP 前→後','実HP 前→後','元の技','強化後の技'],[...full.values()].map(({act,id})=>{
    const old=definition(versions.A,id), next=definition(current,id);
    const describe = version => {
      const {source}=version, def=definition(version,id);
      const state=create(version,act,[id],0), enemy=state.enemies[0];
      const pattern=source('act'+act+'Elites')[['','ELITE_PATTERNS','ACT2_PATTERNS','ACT3_PATTERNS'][act]][id]??def.pattern;
      const phases=[pattern, def.phase2?.pattern, def.phase3?.pattern];
      if(act===3&&['phoenix','pandemic','archive_guardian'].includes(id)){
        enemy.phase=2;
        if(id==='phoenix')enemy.act3Elite.revived=true;
        phases[1]=source('act3Elites').act3Pattern(enemy);
      }
      return phases.filter(Boolean).map((p,i)=>'P'+(i+1)+' '+p.map(summarize).join(' → ')).join(' ／ ');
    };
    return [act+' · '+id,old.maxHp+'→'+next.maxHp,wholeHp(versions.A,act,[id])+' → '+wholeHp(current,act,[id]),describe(versions.A),describe(current)];
  })),
  '## プレイテストの開始',
  '開発サーバーの /?dev=act1-elites を開き、ACT、敵・編成、チーム、難易度、デッキ段階、進入HPを選ぶ。必要なら個体ごとの分岐・改造、レリックを設定して「試戦開始」を押す。「ACT設定へ」から再び「試戦開始」で同じシード601と条件を再現。ACT2・3の強敵には固有行動から始める既存オプションもある。',
  '中盤はスターターの一部をLv.2、終盤は一部を分岐進化した試戦用の構成。実ランの報酬選択を再現した完成デッキとは異なる。レリックは戦闘効果を検証できるが、取得時の最大HP増減やラン進行時の処理は発動しない。',
]);
const teamIds=current.G.ALL_LOADOUT_IDS;
const results=[];
for(const [condition,version] of Object.entries(versions)){
  for(const team of teamIds) for(const level of [0,3,5]){
    results.push({...version.simulate(team,level,'adaptive','focus',level===3?'safe':'elite',12001),condition});
  }
}
const fmt = rows => [rows.length, ...[1,2,3,4].map(act=>rows.filter(r=>r.cleared.includes(act)).length),
  rows.filter(r=>r.reached.includes(4)).length, rows.filter(r=>r.reached.includes(4)&&r.cutoff).length];
const outcome = (version,act,ids,team,level) => {
  const run = version.R.createRun({loadoutId:team, securityLevel:level, mapSeed:601});
  const deck=run.deck.map((c,i)=>({...c,level:act===1&&i>=6?1:2}));
  const state=version.B.createBattle({deck,enemyIds:ids,playerHp:run.hp,playerMaxHp:run.maxHp,relics:run.relics,act,securityLevel:level,seed:601});
  const result=version.fight(state,team,'adaptive');
  return [result.state.status, state.player.hp-result.state.player.hp,result.state.turn];
};
const duels = [
  [1,['scanner_bot','ids_sensor'],['overdrive']],
  [2,['watcher','null_process'],['chronos']],
  [3,['black_wall','restore_daemon'],['archive_guardian','cerberus_guard','restore_daemon']],
];
save('deckbattle-global-enemy-simulation',[
  '# Phase 4.1 技術検証',baseline,
  '人間のACT1試戦を採用判断の根拠とする。Aは旧仕様、Eは全能力の強化後。中間条件B〜Dの全ラン、4,800ラン、AIの勝率による選別は今回の方針から外し、同一条件の少数検証に絞った。',
  `全 ${groups.length} 編成を各6難易度・両バージョンで計 ${groups.length*12} ケース検証。各ケース10ターンまでの予告と戦闘進行、保存形式での復元、有限のダメージ・HPを確認した。旧版の戦闘を新エンジンで再開する ${groups.length*6} ケースも実行した。`,
  '## 固定デッキの比較',
  '比較ごとに同じLv.、シード601、進入時最大HP、スターターの一部を育成した同じデッキ・同じ方針を使用。セルは結果／HP損失／ターン。比較は動作と負荷の例で、人間の難易度評価には用いない。',
  table(['ACT','チーム','Lv.','通常 旧','通常 新','強敵 旧','強敵 新'],duels.flatMap(([act,normal,elite])=>teamIds.map(team=>
    [act,team,0,...[normal,elite].flatMap(ids=>['A','E'].map(v=>outcome(versions[v],act,ids,team,0).join('／')))]))),
  '## 少数通しラン',
  '各チーム・難易度Lv.0/3/5に同一1シード。主にレポートとラン処理の回帰確認に使用。値は件数。途中で敗北したランの後続ACTは未到達。',
  table(['条件','チーム／Lv.','ラン','ACT1突破','ACT2突破','ACT3突破','BEAST勝利','BEAST到達','BEAST打切'],
  ['A','E'].flatMap(v=>[[v,'全条件',...fmt(results.filter(r=>r.condition===v))],
    ...results.filter(r=>r.condition===v).map(r=>[v,r.team+'／'+r.level,...fmt([r])])])),
  '追加の人間試戦では、ACT1の育成前にOVERDRIVEの4ターン目へFWを間に合わせられるか、TRAPPERの罠に応じて札順を変える余地があるか、護衛付きゲートとCERBERUSの連携、ACT3の汚染と護衛編成を優先。Phase 5では報酬・回復と強敵ルートの損耗を対比し、Phase 6はBEAST到達時のデッキ・HPを人間の試戦で採取する。',
  '固有能力・形態変化の全発動率、勝率の母集団推定、全ビルドのクリア可能性は未計測。実戦の生存性をAIの成績から判定しない。',
]);
console.log(JSON.stringify({count,formations:groups.length,traceCases:groups.length*12,runCases:results.length,
  changed:[...new Set([...full.values()].map(x=>x.id))].filter(id=>JSON.stringify(definition(versions.A,id))!==JSON.stringify(definition(current,id))).length}));
