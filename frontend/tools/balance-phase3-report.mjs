import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
process.env.DECK_BALANCE_PHASE = '3';
const { source, R } = await import('./balance-audit.mjs');
const { RELIC_DEFINITIONS, ECHO_RELIC_IDS } = source('relics');
const { CACHE_RELICS } = source('cacheRelics');
const { INJECTIONS } = source('injections');

const docs = (name, content) => writeFileSync(new URL('../../docs/' + name + '.md', import.meta.url), content.join('\n\n')+'\n');
const table = (header, rows) => [header, header.map(()=>'---'), ...rows].map(row=>'| '+row.join(' | ')+' |').join('\n');
const groups = [
  ['帯域・ドロー','zero_trust_key packet_cache overclock_bus reserve_cell fast_cache auto_analysis echo_bandwidth echo_analysis echo_overclock echo_compression genesis_bandwidth genesis_compute','全チーム。標準は戦術演算コアの3種を揃えやすい。','低コスト攻撃、retrieve。初手だけの効果は短期向け。毎ターンの効果は長期やACT後半で累積。'],
  ['FW・反撃','thorn_daemon encrypted_vpn adaptive_filter boot_shield defense_chip panic_shield adaptive_ai dual_exec echo_defense genesis_guard genesis_rebuild','ブルーのFW変換・反撃、標準の解析コンボ。','防衛拡張と重装甲パイルバンカー。開幕FWは短期、毎ターンFWは長期。被弾条件とFW消費の順序に依存。'],
  ['攻撃','auto_scraper weak_scanner strike_chip chain_cpu genesis_forbidden','レッドの多段・早期撃破。','増幅処理、先制連射。開幕効果は短期ほど比重が高い。反射・多段罰に注意。'],
  ['感染','thermal_core','ウイルス工作員。','変異触媒ペイロード、サーマル起爆剤。短期は小さく、長期は持続と起爆の手順で伸びる。'],
  ['回復・保険','siphon_module repair_nanites study_ai rebuild backup_core echo_repair genesis_backup genesis_purge','全チーム。防御が薄くHP損失の多いランでは価値が上がる。','自己修復と補完。勝利・施設・致死条件で実効回復が変わる。序盤取得は利用機会が多い。'],
  ['経済・成長','forensics_lab coin_miner collector tool_case xp_amp reseller full_analysis evolution_catalyst genesis_evolve','全チーム。少数中核札を育てる構築で成長系が活きる。','早期の取得ほど残り遭遇数が多い。分岐後も改造は継承。コインは利用できる店の残数に依存。'],
  ['状態対策','curse_quarantine infection_isolation permission_core reverse_cpu','全チーム。対象ギミックを持つ敵・イベントで活きる。','浄化札、FW変換。付与のない短期戦での直接効果は小さく、同じ状態の繰り返しは初回限定効果の対象外。'],
];
const starter = new Map(source('roguelike').ALL_LOADOUT_IDS.flatMap(id=>R.createRun({ loadoutId:id }).relics.map(relic=>[relic,id])));
const names = { balanced:'標準', red_team:'レッド', blue_team:'ブルー', thermal_ops:'ウイルス' };
const injectionAdvice = {
  fast:'高コスト札の取り回し。0EN化すると個体制限。1EN札は0EN連携。複合循環を再調査。',
  amplify:'多段の各直接ダメージ。単発との差は丸めと対象数に依存。純FW変換は別効果。',
  defend:'ブルーのFW変換の下準備や全陣営の生存。カード解決後の付与なので同じ札の変換へ先乗せしない。',
  retrieve:'手札循環と3種連携。各ターン各個体1回。ドロー・軽減札と複合試験済み。',
  repair:'各戦闘の初回。短期戦でも発動可。満タンなら実効回復0。2→3は比較限定。',
  force:'常駐札や初手連携を安定化。強制札が多いほど通常札を引ける枠が減る。',
  recurse:'初回のみ。高効果・再発動向け。付随する改造を再度発動する仕組みではない。',
  overload:'高数値の直接攻撃・FW・回復に有効。長期で使い直す主力より、決着札や初動向き。',
  delay:'初回の次ターンに1EN。短期で終わると回収不可。次ターンの高コスト連携向け。',
  expose:'攻撃後に付与。同ターンの後続攻撃と合わせる。敵の耐性と牌順に依存。',
  residual:'手札に温存したターンに効果。複数枚でも1回。2→3は比較限定。保持札とは役割が異なる。',
  retain:'FW変換・起爆・多段バフを必要なターンまで持つ。手札枠を消費。1個体へ残留との二重改造は不可。',
};
const args=process.argv.slice(2);
const probeFile=args.find(file=>file.endsWith('-probe.json'));
const json=file=>JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,''));
const probe=probeFile?json(probeFile):null;
const relRows=Object.values(RELIC_DEFINITIONS).map(({id,name,description})=>{
  const group=groups.find(([,ids])=>ids.split(' ').includes(id));
  const sourceLabel=id.startsWith('genesis_')?'ACT2→3のGENESIS':ECHO_RELIC_IDS.includes(id)?'ACT1→2のECHO':
    id==='tactical_processor'?'新規標準専用':starter.has(id)?'新規'+names[starter.get(id)]+'・通常枠':
      CACHE_RELICS[id]?'通常枠・レア度付き抽選':'通常枠・個別条件';
  return [id,name,CACHE_RELICS[id]?.[2]??'定義なし',sourceLabel,description,group?.[2]??'全チーム',group?.[3]??'条件依存'];
});
docs('deckbattle-relic-injection-audit',[
  '# Phase 3 レリック・CODE INJECTION監査',
  '参照は `relics.ts`、`cacheRelics.ts`、`genesis.ts`、`injections.ts`、`run.ts`、`battle.ts`。調査点は feature/deckbattle-foundation / 072aa27＋Phase 1・2の作業ツリー。',
  '## レリック '+relRows.length+'種',
  'レアリティは定義に明示される場合のみ記載。通常抽選は未所持を対象に common 5、uncommon 3、rare 1、未定義は common 扱い。ECHO・GENESISはACT移行時の選択。取得経路にはイベント、闇市、強敵報酬などがあり、ソースごとに候補と抽選条件が異なる。右2列は効果の仕組みからの評価。',
  table(['ID','名称','レアリティ','取得区分','発動条件・頻度と効果','相性','組合せ・戦闘期間'],relRows),
  '## CODE INJECTION '+Object.keys(INJECTIONS).length+'種',
  '各カード1枠。候補の重みは common 5、uncommon 2、rare 1（ACT2のみ2）。現在のデッキに適用可能な札がある候補から抽選。ソース判定はDATA CACHE 13%、強敵25%、闇市は適用可能な候補があれば2コイン。イベント固有の提示やGENESISによる付与もある。増幅・脆弱性注入は攻撃専用で、増幅と過負荷は適用可能な効果を持つ構成が必要。進化は改造を引き継ぐ。',
  table(['ID','名称','レアリティ','効果','相性・条件'],Object.entries(INJECTIONS).map(([id,[name,desc,rarity]])=>[id,name,rarity,desc,injectionAdvice[id]])),
  '## 循環の再現と対策',
  probe ? `候補 ${probe.names.length}構成、順序付き2枚と4条件で${probe.trials}試行。修正前に${probe.confirmed.length}試行が再現条件を満たし、最大${Math.max(...probe.confirmed.map(row=>row[3]))}手。修正後の再検証ではすべて2手以内（探索と再検証 ${probe.durationMs} ms）。` : '探索結果は未集計。',
  probe ? table(['候補構成','旧仕様の再現試行への出現数'],probe.names.map(id=>[id,probe.confirmed.filter(row=>row.slice(0,2).some(label=>label.split('+')[0]===id)).length])) : '',
  '同じ手札・山札・捨て札・廃棄札、帯域、軽減、解析コンボ、戦術演算コア使用フラグへの再訪を記録。代表例はパケット盗聴Lv.2（回収）と許可リスト最適化（再帰）。次札のコストを払い戻す形で循環し、FWなどが増える場合もある。確認対象の7構成だけに個体別毎ターン1回制限を追加。前は同ターンの個体別制限なし、変更後は各1回。コスト、ドロー、軽減値、カード本体の効果を維持する。再帰の同じ解決内での再発動を維持し、使用済み個体の回収では解除しない。',
  '初期手札1枚、捨て札1枚、最大100操作。素の組合せ、戦術演算コア等5レリック、回収＋再帰、高速＋防衛拡張を比較。一時生成札、3枚以上の循環、ノイズ、回復、妨害、FW変換、起爆を含む任意長の探索は範囲外。旧仕様で検出できなかった条件も成立の可能性を残す。',
]);

const files=args.filter(file=>file!==probeFile);
if(!files.length) process.exit(0);
const runs=files.flatMap(json);
const variants=['P','A','B','C1','C2','C3','D','E','R','S'];
const pool=(v,full=false)=>runs.filter(r=>r.variant===({B:'E',D:'E'}[v]??v)&&(full||r.seed<12051));
const pct=(n,d)=>d?(n/d*100).toFixed(1)+'%':'—';
const acts=[1,2,3,4];
const clear=(r,a)=>r.filter(x=>x.cleared.includes(a)).length;
const rates=r=>acts.map(a=>pct(clear(r,a),r.length)).join('／');
const reachable=r=>acts.map(a=>pct(clear(r,a),r.filter(x=>x.reached.includes(a)).length)).join('／');
const battles=r=>r.flatMap(x=>x.battles);
const wins=r=>[r.filter(x=>x.reached.includes(4)).length,clear(r,4),r.filter(x=>x.reached.includes(4)&&x.cutoff).length].join('／');
const avg=(r,f)=>r.length?(r.reduce((s,x)=>s+f(x),0)/r.length).toFixed(2):'—';
const keys = rows=>rows.map(r=>[r.team,r.level,r.seed,r.tactic,r.deck,r.route].join('/')).sort();
assert.equal(pool('A',true).length,4800);
assert.equal(new Set(keys(pool('A',true))).size,4800);
assert.deepEqual(keys(pool('A',true)),keys(pool('E',true)));
for (const v of variants) assert.deepEqual(keys(pool(v)),keys(pool('A')));
const observed=(sample,field,keys)=>Object.fromEntries(keys.map(key=>[key,battles(sample).reduce((n,b)=>n+(b[field]?.[key]??0),0)]));
const controlledRows=[];
for(const v of ['A','E','C1','C2','C3']){
  process.env.DECK_BALANCE_IMPORT_VARIANT=v;
  const {B,fight}=await import('./balance-audit.mjs?controlled='+v);
  const cards=[
    ['shield_slam','slam_overdrive'],['shield_slam','slam_overdrive'],['mirror_wall','mirror_wall_spike'],
    ['mirror_wall','mirror_wall_plate'],['firewall'],['firewall'],['port_scan'],['deadman_switch','deadman_trigger'],
    ['ssh_brute','ssh_rapid'],['ssh_brute','ssh_rapid'],
  ];
  for(const [act,enemy] of [[1,'argus'],[4,'beast_absolute']]){
    for(const tactic of ['survive','team','attack']){
      const sample=Array.from({length:12},(_,i)=>{
        const deck=cards.map(([defId,branchId],index)=>({uid:'fixed-'+index,defId,level:branchId?3:2,branchId,xp:0}));
        return fight(B.createBattle({deck,enemyIds:[enemy],playerHp:58,playerMaxHp:68,act,
          relics:['thorn_daemon','encrypted_vpn'],seed:83001+i}), 'blue_team', tactic);
      });
      controlledRows.push([v,enemy,{survive:'防御',team:'反撃',attack:'FW変換'}[tactic],sample.filter(x=>x.state.status==='won').length,
        sample.filter(x=>x.state.status==='lost').length,sample.filter(x=>x.state.status==='playing').length,
        avg(sample,x=>x.state.player.hp),avg(sample,x=>x.state.enemies[0].hp),avg(sample,x=>x.combat.counter)]);
    }
  }
}
docs('deckbattle-balance-phase3-report',[
  '# DECK BREACH 総合バランス調整 Phase 3',
  '基準は feature/deckbattle-foundation / 072aa27＋Phase 2の作業ツリー。AとEは同一シード集合を用いる。Pは旧ボットに揃えた参考条件。試行のルート、構築と方針はシードから固定。',
  'ゲーム本体では、ドローと次札軽減で循環した7構成に個体別毎ターン1回制限を追加。反撃デーモンの最低保証3、自己修復2、防衛残留2、遅延実行の次ターン帯域+1を維持。',
  '## 比較条件とACT突破',
  'A 現行。B 循環修正。C1 反撃3→5、C2 残存FWの25%（切捨て・上限8）、C3 最初のFW依存攻撃でFW由来部分1.2倍（元の上限内）。C2の相互作用は予約FW・平常FWと独立した追加量として検証。D 通常レリック調整なし、E 改造調整なしのためBと同一仕様。R 自己修復2→3、S 防衛残留2→3の独立参考候補。候補は計測用ソース変換のみ。',
  table(['条件','ラン','全ACT突破率','到達者内','BEAST 到達／勝利／打切','ブルー同指標'],variants.map(v=>{
    const r=pool(v), blue=r.filter(x=>x.team==='blue_team');
    return [v,r.length,rates(r),reachable(r),wins(r),wins(blue)];
  })),
  table(['条件','総ラン','全ACT突破率','到達者内','BEAST 到達／勝利／打切'],['A','E'].map(v=>{
    const r=pool(v,true);
    return [v,r.length,rates(r),reachable(r),wins(r)];
  })),
  'P→AではブルーのBEAST到達が48→53件。C1・C2・C3は62・83・53件で、C2の前半〜ACT3の伸びが最大。一方、ブルーのBEAST勝利は全候補で0件。固定デッキのBEAST戦でもC2の敵残HPは方針ごとに現行との差が小さく、長期火力改善の根拠が不足したため今回は採用を見送った。C2は次回比較の優先候補。RとSでも候補を確定できる差は観測しなかった。',
  '## チーム・難易度別',
  table(['チーム','難易度','A ラン数','E ラン数','A ACT1〜4','E ACT1〜4','A／E BEAST 到達・勝利・打切'],Object.entries(names).flatMap(([id,name])=>['全体',0,1,2,3,4,5].map(level=>{
    const f=x=>x.team===id&&(level==='全体'||x.level===level);
    const a=pool('A',true).filter(f), e=pool('E',true).filter(f);
    return [name,level,a.length,e.length,rates(a),rates(e),wins(a)+' → '+wins(e)];
  }))),
  '## ブルーの方針と候補',
  '予告の合計攻撃量に応じてFWの過剰獲得を抑え、FW変換候補のコストと変換後の防御損失を評価。攻撃のないターンやBEASTの回復がある場面では攻撃札を積極的に評価。防御、反撃、FW変換の重みを変えて比較。ボットは敵を完全先読みせず、BEASTの累積適応を最適化していない。',
  table(['条件','方針','ラン','ACT1〜4','BEAST 到達／勝利／打切','戦闘あたりFW記録','吸収','反撃HPダメージ','FW変換札の戦闘内最大・平均'],['A','E','C1','C2','C3'].flatMap(v=>['survive','team','convert'].map(style=>{
    const r=pool(v).filter(x=>x.team==='blue_team' && (style==='convert'?['attack','adaptive'].includes(x.tactic):x.tactic===style));
    const fs=battles(r);
    return [v,{survive:'防御',team:'反撃',convert:'FW変換'}[style],r.length,rates(r),wins(r),avg(fs,x=>x.fw??0),avg(fs,x=>x.combat?.absorbed??0),avg(fs,x=>x.combat?.counter??0),avg(fs,x=>x.peaks?.fw??0)];
  }))),
  '## 同じデッキ・進入HPでの個別戦闘',
  '反撃デーモンと暗号化VPN、固定10枚のデッキ、進入HP58/68、各行12シード。ARGUSとBEASTを比較し、勝利・敗北・打ち切りを分離。',
  table(['条件','敵','方針','勝','敗','打切','最終プレイヤーHP','最終敵HP','反撃平均'],controlledRows),
  '## 指標と制約',
  table(['条件','BEAST 形態2／3／4到達戦','FW記録平均','FW吸収平均','反撃平均','ウイルス最大','起爆札の最大','実効回復平均','コア発動率'],['A','E','R','S'].map(v=>{
    const r=pool(v,v==='A'||v==='E'), fs=battles(r), beast=fs.filter(f=>f.act===4);
    const max=f=>fs.reduce((n,x)=>Math.max(n,f(x)),0);
    const total=key=>fs.reduce((n,x)=>n+(x[key]??0),0);
    return [v,[2,3,4].map(p=>beast.filter(x=>(x.combat?.beastPhase??1)>=p).length).join('／'),avg(fs,x=>x.fw??0),avg(fs,x=>x.combat?.absorbed??0),avg(fs,x=>x.combat?.counter??0),max(x=>x.combat?.maxVirus??0),max(x=>x.peaks?.virus??0),avg(fs,x=>x.combat?.healing??0),pct(total('tactical'),battles(r.filter(x=>x.team==='balanced')).reduce((n,x)=>n+x.tacticalTurns,0))];
  })),
  'FWは既存の操作測定値で、ターン開始とプレイ解決の純増などを合算する。吸収は攻撃イベントのblocked、反撃は反撃イベントの実HPダメージ。起爆とFW変換の最大は対象札の解決全体。ウイルスは観測時点の最大。回復はカード使用前後の正の差。未使用FW、候補C2の実付与量、帯域・追加ドローの由来別内訳、個別装備の提示・選択率は未集計。BEAST到達者にはデッキの選別がかかる。',
  '## 発動カウンター',
  '戦闘エンジンが記録する発動回数の合計。常時有効・戦闘外・個別のカウンターがないレリックは0から発動頻度を推定できない。改造は保持・強制ドロー等のイベントも含む。',
  ...[['relicActivations',Object.keys(RELIC_DEFINITIONS),'レリック'],['injections',Object.keys(INJECTIONS),'改造']].map(([field,keys,kind])=>{
    const a=observed(pool('A',true),field,keys), e=observed(pool('E',true),field,keys);
    return table([kind,'A 発動','E 発動'],keys.map(k=>[k,a[k],e[k]]));
  }),
  '1ターン22操作、最大60ターン。打ち切りを敗北とは区別。プレイヤーの実際の成績には換算できない。候補ごとの試行数と対象範囲は表を参照。',
  '## 検証',
  '型チェック、Lint、フロント全233テスト、本番ビルド、git diff --checkを実施。本番ビルドで500 kB超のチャンク警告。Edgeでパケット盗聴Lv.2の軽減・ドロー表記、使用後に再ドローした札の使用済み表示と理由を確認。',
  '開始・終了の画像ファイルと画像周辺コードのGit差分を照合。画像は追跡済みファイルの追加変更・削除なし。DeckBattle.css、DeckBattle.tsx、RelicIcon.tsx、relicSprites.tsの既存差分はPhase 1に由来し、Phase 3の編集対象外。Phase 2の報告と利用可能なGit差分には画像ファイル変更なし。Phase 1終了時点の全画像ハッシュ記録はなく、当時のファイルを別途復元して比較していない。',
  '企画書の循環対策欄を更新。API契約・依存ライブラリ・バックエンドは該当なし。ブランチ feature/deckbattle-foundation、HEAD 072aa27、Phase 1〜3の差分は未コミット。',
  '再実行は DECK_BALANCE_PHASE=3 で node frontend/tools/balance-audit.mjs 50 12001 <JSON> A、条件ごとに繰り返す。循環探索は node frontend/tools/balance-phase3-probe.mjs。通しランJSONと探索JSONを balance-phase3-report.mjs に渡す。',
  '[全装備・改造の監査と循環再現](deckbattle-relic-injection-audit.md)',
]);
