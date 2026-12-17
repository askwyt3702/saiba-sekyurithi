import { writeFileSync } from 'node:fs';
import { B, G, R, C, source } from './balance-audit.mjs';
const head='対象 feature/deckbattle-foundation / 072aa2765933d7200b3ba7238afbd19330381b0a（2026-12-05）。計測と抽出は現行のフロントエンド戦闘定義。';
const wd = (f,s) => writeFileSync(new URL('../../docs/'+f+'.md',import.meta.url),s+'\n');
const esc=x=>String(x??'—').replaceAll('|','／').replaceAll('\n',' ');
const row=xs=>'| '+xs.map(esc).join(' | ')+' |';
const table=(h,xs)=>[row(h),row(h.map(()=> '---')),...xs.map(row)].join('\n');
const teamIds=G.ALL_LOADOUT_IDS;
const cardRows=[];
for(const def of Object.values(C.CARD_DEFINITIONS)){
  const revisions=[[1,undefined],[2,undefined],...(def.branches??[]).map(b=>[3,b.id])];
  for(const [level,branchId] of revisions){
    const data=B.getCardStats({defId:def.id,uid:'audit',level,branchId,xp:0});
    const damage=data.effects.filter(e=>e.type==='damage').reduce((n,e)=>n+e.amount*(e.hits??1),0);
    const block=data.effects.filter(e=>e.type==='block').reduce((n,e)=>n+e.amount,0);
    const cycle=data.effects.filter(e=>['draw','energy','recoverDiscard','discardScale','triggerBurn','burn','burnAll','retaliate','daemon','heal','purgeNoise'].includes(e.type)).map(e=>e.type).join('・');
    const b=def.branches?.find(b=>b.id===branchId);
    cardRows.push([def.id,def.name,def.affiliation,def.rarity,def.kind,branchId?b.name+' / '+branchId:'Lv.'+level,data.cost,damage?data.cost? (damage/data.cost).toFixed(2):'0ENで'+damage:'—',block?data.cost?(block/data.cost).toFixed(2):'0ENで'+block:'—',cycle||'—',(data.exhaust?'廃棄。':'')+data.text]);
  }
}
const cadence = description => /最初|初手|1ターン目|戦闘の開始|戦闘開始/.test(description) ? '開幕・初回'
  : /毎ターン|ターン開始/.test(description) ? 'ターン継続' : /クイズ|イベント|闇市|報酬|勝利|ショップ|戦闘後|攻略/.test(description) ? '進行時' : '条件付き';
const synergy = description => /ウイルス|過熱/.test(description)?'ウイルス':/反撃|FW|防御/.test(description)?'ブルー／防御':/攻撃|連撃/.test(description)?'レッド／攻撃':/ドロー|帯域|引く/.test(description)?'資源全般':'全般・条件依存';
const relicRows=Object.entries(source('relics').RELIC_DEFINITIONS).map(([id,x])=>[id,x.name,x.rarity,cadence(x.description),synergy(x.description),x.description]);
const injectionRows=Object.entries(source('injections').INJECTIONS).map(([id,x])=>[id,x[0],x[1],x[2]]);
wd('deckbattle-card-balance-v2',[
  '# カード・レリック・改造の現状',head,
  '## 効率とリスクの見方',
  '- ゼロデイ攻撃の連鎖分岐2枚を交互に使用する0EN・無限ドロー／攻撃の再現に成功。詳細な条件と対策候補は [調整案](deckbattle-balance-adjustment-proposal.md)。',
  '攻撃効率は直接 damage の1対象分、FW効率は定数 block のみ。状態異常・全体の対象数・弱点・スケール効果は効果欄で評価する。0ENは除算しない。分岐が存在しないカードはLv.3分岐の行を持たない。入手資格は陣営と報酬抽選に依存。',
  '- 優先検証は0EN連鎖のゼロデイ攻撃、手札枚数で伸びるパケットバースト系（通常1EN、全体化とドローは別分岐）、複数ヒットに固定値強化を重ねる連撃、蓄積を即時発動するウイルス、FW依存攻撃。初期デッキに同時に揃う性能ではなく、進化・引き順・報酬の機会費用がある。',
  '- 循環の候補は0ENのドロー札、手札回収、山札枯渇時の捨て札循環。0EN化・廃棄・ターン内使用上限・適用1回の改造を区別する。ターン上限への到達だけで無限と断定しない。',
  '- 進化比較では同一コスト／対象／制約を固定する。単体の最大打点と全体の合計打点は単純な上下関係にはならない。ノイズ消去など編成依存の効果は該当敵で比較する。厳密な支配関係、無限循環の全探索、同条件アブレーションは未計測。',
  '## 全カードとレベル・進化','掲載は '+Object.keys(C.CARD_DEFINITIONS).length+'枚・'+cardRows.length+'構成。',
  table(['ID','名称','陣営','レア','種別','Lv.／分岐','EN','攻撃/EN','FW/EN','関連効果','効果'],cardRows),
  '## 全レリック',
  '初期装備、闇市・宝箱等の入手機会、ECHO・GENESISやACT3強敵の枠差がある。再現性が高いのは毎ターンの蓄積、開幕帯域・FWは短期戦や引き順の安定に寄与。反撃やウイルスの支援は対応チームで高相性。発動回数や複数所持の因果強度は未測定。獲得時期・同時所持はバイアスを生む。',
  table(['ID','名称','定義レア','発動区分の目安','相性の仮説','効果'],relicRows),
  '## 全CODE INJECTION',
  '同一個体への重複や進化を跨いだ成長はソース側の適用条件を使う。fastは周回ごとのコスト、recurseは初回の高価値札、defendは循環する低コスト札で価値が高まる。効果が飽和する場面と取得機会の差を別々に測る必要がある。',
  table(['ID','名称','説明','レア'],injectionRows),
  '出典: frontend/src/game/deckbattle/{cards,commonCards,operatorCards,battle,relics,injections,run}.ts'
].join('\n\n'));
const roster=[];
const catalogue=source('enemies').ENEMY_DEFINITIONS;
const maps=source('map');
const formations = new Map();
for(let act=1;act<=3;act++)for(let seed=12001;seed<12201;seed++)for(const node of Object.values(maps.generateRunMap(seed,act).nodes)){
  if(!node.enemyIds) continue;
  const key=act+'/'+node.kind+'/'+node.enemyIds.join('+');
  if(!formations.has(key)) formations.set(key,{act,kind:node.kind,ids:node.enemyIds,floors:new Set()});
  formations.get(key).floors.add(node.floor+1);
}
formations.set('4/boss/beast_absolute',{act:4,kind:'boss',ids:['beast_absolute'],floors:new Set([1])});
for(const f of formations.values()){
  const hp=Array.from({length:6},(_,securityLevel)=>B.createBattle({deck:[],playerHp:100,playerMaxHp:100,enemyIds:f.ids,act:f.act,seed:1,securityLevel}).enemies.map(e=>e.hp).reduce((a,b)=>a+b,0));
  roster.push([f.act,f.kind,f.ids.join(' + '),[...f.floors].sort((a,b)=>a-b).join('・'),...hp]);
}
const elites=Array.from({length:3},(_,i)=>source('act'+(i+1)+'Elites')['ACT'+(i+1)+'_ELITES']).flat();
if(elites.length!==18||new Set(elites).size!==18||elites.some(id=>!catalogue[id]||![...formations.values()].some(f=>f.kind==='elite'&&f.ids[0]===id)))throw Error('elite roster mismatch');
const sequenceRows=[];
for(const f of formations.values()){
  let fight=B.createBattle({deck:[],playerHp:100000,playerMaxHp:100000,enemyIds:f.ids,act:f.act,seed:1});
  let total=0,max=0,first=0,fw=0;
  for(let turn=0;turn<18&&fight.status==='playing';turn++){
    const next=B.endTurn(fight);
    const attacks=next.lastEnemyActions.filter(e=>e.kind==='attack').reduce((n,e)=>n+e.damage,0);
    total+=attacks;max=Math.max(max,attacks);if(!turn)first=attacks;
    fw+=next.lastEnemyActions.filter(e=>e.kind==='block').reduce((n,e)=>n+e.amount,0);
    fight=next;
  }
  sequenceRows.push([f.act,f.kind,f.ids.join(' + '),first,(total/18).toFixed(1),max,(fw/18).toFixed(1)]);
}
const definitions=Object.values(catalogue).map(e=>[e.id,e.name,e.maxHp,e.weakness,e.phase2?.hpRatio,e.summon,JSON.stringify(e.pattern),JSON.stringify(e.phase2?.pattern),JSON.stringify(e.phase3?.pattern)]);
wd('deckbattle-enemy-balance-v2',[
  '# 敵・編成の現状',head,'## 編成と難易度別初期HP',
  'ACT1〜3の200シードのマップとACT4の入口を列挙。編成初期HPは個体の合計。復活・召喚・回復・強化は別。強敵18種すべてが定義と抽選で確認できた。',
  table(['ACT','種別','編成','階','Lv.0','Lv.1','Lv.2','Lv.3','Lv.4','Lv.5'],roster.sort((a,b)=>a[0]-b[0]||a[1].localeCompare(b[1])||a[2].localeCompare(b[2]))),
  '## 強敵の全行動・仕組み',
  '強敵の現行固有AIは各ACTの実装仕様と総覧に掲載。基礎定義の旧周期は戦闘途中の旧セーブ用に残るため、下表で新周期と混同しない。',
  '- [ACT1の5種](deckbattle-act1-elite-expansion.md)・[ACT2の6種](deckbattle-act2-elite-expansion.md)・[ACT3の7種](deckbattle-act3-elite-expansion.md)・[18種総覧](deckbattle-all-elites-summary.md)',
  '- 実質耐久は被ダメージ経路に依存。Lv.0 PHOENIXは168＋再構築67＋最大修復16（修復タイミングが成立した場合）。HIVEは70＋21×2、再起動は最大11相当で本体撃破時に護衛停止。REPLICATORは分身を無視して本体を倒す経路と、分身を倒して回復を阻止する経路で違う。ARCHIVEは護衛が本体撃破後も残り、FW供給により実質耐久が変わる。',
  '- BEASTは専用のHP計算、再生、適応、単ターンダメージ制限、段階移行を持つ。Lv.5追加HPの通常適用はphase2の定義の有無で分かれ、PHOENIXは復活フラグ、BEASTは専用算定。前半の手数制御と後半の継戦能力を別に評価する。',
  '- ボスより難しい強敵、初手が危険な編成は開始HPと構成を揃えた比較が必要。通しランの観測勝率には到達者選別がある。敵の技回数については既存各ACT計測と今回の通しランを別々に参照。',
  '## 18ターンの固定条件比較',
  'ACT補正あり・Lv.0、プレイヤー無操作／FW0／HP10万。実戦闘関数で攻撃イベントのHPダメージのみを集計。状態異常の別ダメージは含まない。FWは防御イベントに出た分のみ。敵の被弾依存の相移行・PHOENIX復活・罠反応・適応などは起こらない。最大はこの条件での観測で、理論上限とは区別する。',
  table(['ACT','種別','編成','初手','毎T平均','単T最大','FW表示平均/T'],sequenceRows.sort((a,b)=>a[0]-b[0]||a[1].localeCompare(b[1])||a[2].localeCompare(b[2]))),
  '## マスター定義の全個体',
  '攻撃の数値はACT／難易度補正前。固定周期の平均は非攻撃を0として扱う場合と攻撃手だけの平均が異なる。条件付き・召喚・複数体の最大と平均を固定手順には還元していない。',
  table(['ID','名称','基本HP','弱点','第2相HP','召喚','基本周期','第2相','第3相'],definitions),
  '出典: frontend/src/game/deckbattle/{map,enemies,zeroEnemies,act1Elites,act2Elites,act3Elites,battle,forbiddenRoot,roguelike}.ts'
].join('\n\n'));
const teams=teamIds.map(id=>{const x=G.LOADOUT_DEFINITIONS[id],r=R.createRun({loadoutId:id});return [id,x.name,r.maxHp,r.deck.map(c=>B.getCardDefinition(c.defId).name+(c.injection?'〔'+c.injection+'〕':'')).join('・'),r.relics.join('・'),r.tools.join('・')];});
wd('deckbattle-team-balance-v2',[
'# 4チームの戦力比較',head,'## 初期構成',
table(['ID','名称','HP Lv.0','デッキ（重複を含む）','レリック','ツール'],teams),
'## 個性と構築',
table(['チーム','攻撃・資源','防御・回復','構築例','苦手'],[
['標準','低コスト補助から攻撃への帯域還元、ドローで手札を整える。瞬間火力はレッドより組み合わせ依存','FWと妨害の折衷。回復は施設と共通カードの比重が高い','軽量循環＋貫通、全体攻撃＋ドロー','装甲や護衛付き長期戦。低出力のまま数を増やすと手札が薄まる'],
['レッド','多段と追加攻撃で瞬間火力。貫通は防御型を短期で落とす','火力を優先して被ダメージを減らす。HP消費と反射がリスク','固定加算＋多段、貫通＋軽量ドロー','REFLECTOR、先手で削り切れない編成'],
['ブルー','反撃・FWから攻撃に転換。敵の行動順と残FWが火力を左右','FWは高適性。直接ダメージや継戦のHP回復は別資源','FW蓄積＋変換、反撃＋防御循環','FW吸収、非攻撃が長い敵、複数体を処理する打点不足'],
['ウイルス','付与と即時発動、複数体への拡散。通常FWを迂回','攻撃準備中にFWを確保する必要。状態異常を付与する能力と浄化耐性は別','継続＋起爆、全体感染＋防御','短期大技のJUDGEMENT、ADAPTのウイルス耐性中、単独での準備不足']
]),
'初期CODE INJECTIONは現行のcreateRun結果で確認。デッキ欄に〔改造ID〕がないカードは未改造。',
'相性は機構からの推定。仮想構成・部分試走の数値を人間の相性順位に使わない。ACT別成長とチーム・難易度別突破率は [通しラン計測](deckbattle-full-run-simulation.md)。',
'出典: frontend/src/game/deckbattle/{roguelike,run,battle,operatorCards,cards}.ts'
].join('\n\n'));
