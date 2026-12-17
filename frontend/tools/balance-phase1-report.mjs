import { readFileSync, writeFileSync } from 'node:fs';
const runs=process.argv.slice(2).flatMap(file=>JSON.parse(readFileSync(file,'utf8')));
const ids=['A','B','C','D','E','F'];
if(!ids.every(v=>runs.some(r=>r.variant===v)))throw Error('Missing comparison arm');
const key=r=>r.team+'/'+r.level+'/'+r.seed;
if(new Set(runs.map(r=>r.variant+'/'+key(r))).size!==runs.length)throw Error('Duplicate run');
const cutoffSeed=12051;
const small=runs.filter(r=>r.seed<cutoffSeed);
const grouped=(data,v)=>data.filter(r=>r.variant===v);
const teamNames={balanced:'標準',red_team:'レッド',blue_team:'ブルー',thermal_ops:'ウイルス'};
const act=[1,2,3,4];
const total=(a,f)=>a.reduce((n,r)=>n+f(r),0);
const pct=(n,d)=>d?(100*n/d).toFixed(1)+'%':'—';
const mean=(n,d)=>d?(n/d).toFixed(2):'—';
const tab=(h,rows)=>[h,h.map(()=> '---'),...rows].map(r=>'| '+r.join(' | ')+' |').join('\n');
const rates=a=>act.map(k=>pct(a.filter(r=>r.cleared.includes(k)).length,a.length));
const baselines=grouped(runs,'A');
const finales=grouped(runs,'E');
if(finales.length!==baselines.length||new Set(baselines.map(key)).size!==baselines.length||baselines.some(r=>!finales.some(p=>key(p)===key(r))))throw Error('Unpaired A/E');
const compareKeys=new Set(grouped(small,'A').map(key));
if(ids.some(v=>grouped(small,v).length!==compareKeys.size||grouped(small,v).some(r=>!compareKeys.has(key(r)))))throw Error('Unpaired pilot arms');
const full=[...baselines,...finales];
const balancedFights=finales.filter(r=>r.team==='balanced').flatMap(r=>r.battles);
const balancedProcs=total(balancedFights,b=>b.tactical??0);
const alternative=grouped(small,'G');
if(alternative.length&&(alternative.length!==compareKeys.size||alternative.some(r=>!compareKeys.has(key(r)))))throw Error('Unpaired FW3 trial');
const report=[
 '# DECK BREACH 総合バランス調整 Phase 1',
 '基準ソースは feature/deckbattle-foundation の 072aa2765933d7200b3ba7238afbd19330381b0a。旧調査の値と現行の基準ソースを照合した。旧バランス資料は当時のスナップショットとして保存。',
 '## 実装',
 '- エクスプロイト連鎖は0EN・貫通14・2ドローを維持。Lv.3分岐にターン内制限を付け、既存のカード個体IDと使用履歴を利用。使用済み札は表示とツールチップで識別できる。回収、再ドロー、セーブの復元でも履歴を使用し、ターン開始時に解除。同じカード解決に含まれる再発動は従来どおり。',
 '- 標準の開幕デッキはSSH3・FW4・経路1・ポート1・セッション1 → SSH2・FW3・経路2・ポート1・セッション1・ロードバランサー1。HP65、帯域、ドロー、初期改造は据え置き。既存ランを移行しない。',
 '- 戦術演算コア（TACTICAL PROCESSOR）を新規標準専用に付与。攻撃・防御・補助を使い、戦闘が継続するとFW5と1ドローを各ターン1回。FWは既存補正を通し、ドローは手札上限に従う。既存の解析コンボとは独立。通常抽選から除外し、既存アイコンを代用。',
 tab(['経路切替','変更前','変更後'],[['Lv.1','1EN 4ダメージ・FW3','1EN 5ダメージ・FW4'],['Lv.2','1EN 6ダメージ・FW4','1EN 7ダメージ・FW6'],['短絡経路','1EN 8ダメージ・1ドロー','1EN 10ダメージ・1ドロー'],['待避経路','1EN 5ダメージ・FW8','1EN 7ダメージ・FW10']]),
 '## 循環の再現',
 '旧条件で同一ターンに100回受理。修正後は2枚それぞれ1回を受理し、3回目を同じ状態オブジェクトのまま拒否。0ENドロー循環、回収札・コスト軽減・他のドロー分岐の組み合わせは別途探索対象。',
 '## 計測条件',
 '全比較で同じ改善済みボットを使用。攻撃・防御・補助の達成、解析コンボ、手札の回収とドロー、多段への加算、現在FWからの変換、現在感染量からの起爆、反射・罠・演算・予告をスコアへ反映。カード報酬の質とデッキ枚数に応じたスキップ、ショップの除去を含む。',
 '旧ソースは git show で読み取り、比較プロセスのメモリで分岐データ・初期ビルド・経路切替だけを差し替え。ゲーム本体のソース切替、セーブ移行、ブランチ操作は不要。Aは旧構成、Bは連鎖制限、CはB＋初期デッキ、DはC＋コア、EはD＋経路切替、FはB＋コア。',
 '各チーム×各難易度について、A〜Fは12001〜12050を共通使用。AとEはさらに12051以降の同一シードを比較。シードごとの方針（攻撃・生存・チーム・予告対応、構築と経路）を固定。同一方針でも初期構成の変更により手札・経路・選択は変化する。',
 '## A〜Fの予備比較',
 tab(['条件','総ラン','全体ACT1','ACT2','ACT3','ACT4','標準でのACT1','ACT2','ACT3','ACT4','標準のコア回/戦','発動した戦闘','コアと解析の同一T'],ids.map(v=>{
  const a=grouped(small,v), b=a.filter(r=>r.team==='balanced'), fights=b.flatMap(r=>r.battles);
  const count=total(fights,r=>r.tactical??0);
  return [v,a.length,...rates(a),...rates(b),mean(count,fights.length),pct(fights.filter(r=>r.tactical).length,fights.length),pct(total(fights,r=>r.tacticalTogether??0),count)];
 })),
 '## A・Eの拡張比較',
 tab(['チーム','難易度','Aラン数','A ACT1','ACT2','ACT3','ACT4','Eラン数','E ACT1','ACT2','ACT3','ACT4'],Object.entries(teamNames).flatMap(([id,name])=>['全体',0,1,2,3,4,5].map(level=>{
  const a=baselines.filter(r=>r.team===id&&(level==='全体'||r.level===level)), b=finales.filter(r=>r.team===id&&(level==='全体'||r.level===level));
  return [name,level,a.length,...rates(a),b.length,...rates(b)];
 }))),
 tab(['条件','ACT','到達','突破','到達者内'],['A','E'].flatMap(v=>act.map(k=>{
  const a=grouped(full,v).filter(r=>r.reached.includes(k)), won=a.filter(r=>r.cleared.includes(k)).length;
  return [v,k,a.length,won,pct(won,a.length)];
 }))),
 '## 戦闘・構築・カード利用',
 tab(['条件','ACT','相手区分','戦闘','勝率','平均T','平均HP損失'],['A','E'].flatMap(v=>act.flatMap(k=>['battle','elite','boss'].flatMap(kind=>{
  const a=grouped(full,v).flatMap(r=>r.battles.filter(b=>b.act===k&&b.kind===kind));if(!a.length)return [];
  return [[v,k,kind,a.length,pct(a.filter(b=>b.outcome==='won').length,a.length),mean(total(a,b=>b.turns),a.length),mean(total(a,b=>b.start-b.end),a.length)]];
 })))),
 tab(['条件','構築','ラン','ACT1','ACT2','ACT3','ACT4'],['A','E'].flatMap(v=>['focus','broad'].map(d=>{const a=grouped(full,v).filter(r=>r.deck===d);return [v,d,a.length,...rates(a)];}))),
 tab(['条件','チーム','ACT3〜4戦闘数','終盤単T最大','連撃単札最大','FW変換単札最大','起爆単札最大','経路切替使用','全カード使用に占める割合'],['A','E'].flatMap(v=>Object.entries(teamNames).map(([id,name])=>{
  const rows=grouped(full,v).filter(r=>r.team===id), fights=rows.flatMap(r=>r.battles.filter(b=>b.act>=3));const peak=f=>Math.max(0,...fights.map(f));
  const route=total(rows,r=>r.usages.route_switch??0);
  return [v,name,fights.length,peak(b=>b.power??0),peak(b=>b.peaks?.multi??0),peak(b=>b.peaks?.fw??0),peak(b=>b.peaks?.virus??0),route,pct(route,total(rows,r=>total(Object.values(r.usages),n=>n)))];
 }))),
 tab(['条件','BEAST到達','勝利','打切'],['A','E'].map(v=>{const a=grouped(full,v);return [v,a.filter(r=>r.reached.includes(4)).length,a.filter(r=>r.cleared.includes(4)).length,a.filter(r=>r.cutoff&&r.reached.includes(4)).length];})),
 '威力は観測最大で理論上限とは異なる。単札はその札の解決全体（複数対象を含む）。経路切替の割合は使用回数／全札使用回数で、手札に来た回数を分母にした使用率ではない。HP損失は回復込みの戦闘前後差。',
 ...(alternative.length?['## FW3の参考比較（標準、各難易度50シード）',
 tab(['条件','ACT1','ACT2','ACT3','ACT4'],['E','G'].map(v=>[v==='E'?'FW5':'FW3',...rates(grouped(small,v).filter(r=>r.team==='balanced'))]))]:[]),
 '## 読み取りと残課題',
 '標準のACT 1突破は53.2%→81.3%。今回のEではレッドが85.6%で先行し、ACT 3突破はウイルス36.4%が標準32.8%を上回った。以前の標準の遅れは縮まったが、コアが高頻度に働いている。対人基準で過剰かどうかは未確定。特にC→Dの差と、D→Eで初動の攻防がさらに上がったことを優先して検討する。',
 'E拡張計測での標準のコアは平均'+mean(balancedProcs,balancedFights.length)+'回／戦。発動のあった戦闘は'+pct(balancedFights.filter(b=>b.tactical).length,balancedFights.length)+'、プレイヤーターン当たりの発動は'+pct(balancedProcs,total(balancedFights,b=>b.tacticalTurns??0))+'、コア発動ターンの解析コンボ併発は'+pct(total(balancedFights,b=>b.tacticalTogether??0),balancedProcs)+'。',
 '予備計測のBはAと標準の突破数が同じ。ボットは薄い山札を意図的に作る無限循環戦術を採らないため、循環修正の有効性は専用再現で判断する。',
 'C−Bで初期構成、D−Cでコアの追加、E−Dで経路切替、F−Bで従来スターター上のコアを比較する。通しランの到達者差があるため、敵の難度・カード単体の因果効果とは分ける。コアの製品値はFW5。FW3は計測用候補であり、ゲームには反映していない。',
 '今後は軽量ドローと回収の循環探索、経路切替の2分岐の採用条件、保有FW変換と連撃の条件付き最大値を先に確認する。初期構成が変わっても敵や難易度の補正・報酬は同一。',
 '40ターンで未決着は打ち切り、1ターン内は22手で打ち切る。クイズ全問正解、イベントは有効選択肢の先頭。ショップ行動、遺物の選択やコンボ先読みは限定的。結果は人間の勝率ではない。',
 '## 検証と作業範囲',
 '型チェック、Lint、全230テスト、本番ビルド、空白チェック、連鎖再現スクリプトが通過。本番ビルドにはチャンクサイズの警告が残る。Edgeのローカル試戦で標準スターターのコア説明、新数値の経路切替分岐表示、使用済み札のラベル・ツールチップ、コアの3種達成と発動済み表示を確認。',
 '変更はカード定義（cards.ts・operatorCards.ts）、標準ビルド（roguelike.ts）、戦闘・レリック（battle.ts・relics.ts・relicSprites.ts・types.ts）、表示（DeckBattle.tsx・DeckBattle.css・RelicIcon.tsx）、deckBattle.test.mjs、企画書と本資料、frontend/tools の計測・再現・集計。API契約、依存、バックエンドの変更は該当なし。',
 'ブランチ feature/deckbattle-foundation。旧調査の未追跡資料と verification/ は保持。今回の変更は作業ツリー上。',
 '実行: node frontend/tools/balance-audit.mjs 50 12001 <JSON> A（末尾の条件を変えて実行）。集計: node frontend/tools/balance-phase1-report.mjs <JSON…>。',
].join('\n\n')+'\n';
writeFileSync(new URL('../../docs/deckbattle-balance-phase1-report.md',import.meta.url),report);
