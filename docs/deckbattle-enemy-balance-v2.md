# 敵・編成の現状

対象 feature/deckbattle-foundation / 072aa2765933d7200b3ba7238afbd19330381b0a（2026-12-05）。計測と抽出は現行のフロントエンド戦闘定義。

## 編成と難易度別初期HP

ACT1〜3の200シードのマップとACT4の入口を列挙。編成初期HPは個体の合計。復活・召喚・回復・強化は別。強敵18種すべてが定義と抽選で確認できた。

| ACT | 種別 | 編成 | 階 | Lv.0 | Lv.1 | Lv.2 | Lv.3 | Lv.4 | Lv.5 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | battle | firewall_ai | 5・6・8 | 56 | 64 | 64 | 64 | 70 | 70 |
| 1 | battle | firewall_ai + firewall_ai | 14 | 112 | 128 | 128 | 128 | 140 | 140 |
| 1 | battle | firewall_ai + ids_sensor | 9・10・12・13・14 | 78 | 89 | 89 | 89 | 98 | 98 |
| 1 | battle | firewall_ai + scanner_bot | 9・10・12・13・14 | 85 | 97 | 97 | 97 | 106 | 106 |
| 1 | battle | ids_sensor + ids_sensor | 3・4 | 44 | 50 | 50 | 50 | 56 | 56 |
| 1 | battle | ids_sensor + scanner_bot + ids_sensor | 9・10・12・13・14 | 73 | 83 | 83 | 83 | 92 | 92 |
| 1 | battle | scanner_bot | 2・3・4 | 29 | 33 | 33 | 33 | 36 | 36 |
| 1 | battle | scanner_bot + ids_sensor | 5・6・8 | 51 | 58 | 58 | 58 | 64 | 64 |
| 1 | boss | argus | 16 | 168 | 193 | 193 | 193 | 210 | 241 |
| 1 | boss | cerberus + cerberus_guard + cerberus_relay | 16 | 138 | 159 | 159 | 159 | 174 | 189 |
| 1 | boss | phantom | 16 | 134 | 154 | 154 | 154 | 168 | 193 |
| 1 | elite | breaker | 8・9・10・12・13・14 | 98 | 113 | 113 | 113 | 123 | 123 |
| 1 | elite | hive + hive_drone + hive_drone | 9・10・12・13・14 | 112 | 129 | 129 | 129 | 140 | 140 |
| 1 | elite | overdrive | 5・6・8・9・10・12・13・14 | 84 | 97 | 97 | 97 | 105 | 105 |
| 1 | elite | trapper | 5・6・8・9・10・12・13・14 | 77 | 89 | 89 | 89 | 96 | 96 |
| 1 | elite | zero_trust_gate | 5・6・8 | 87 | 100 | 100 | 100 | 109 | 109 |
| 1 | elite | zero_trust_gate + ids_sensor | 9・10・12・13・14 | 109 | 125 | 125 | 125 | 137 | 137 |
| 2 | battle | bulwark | 2・3・4 | 65 | 75 | 75 | 75 | 81 | 81 |
| 2 | battle | bulwark + null_process | 13・14 | 105 | 121 | 121 | 121 | 131 | 131 |
| 2 | battle | bulwark + repair_node | 5・6・8・9・10・12・13・14 | 94 | 108 | 108 | 108 | 117 | 117 |
| 2 | battle | bulwark + watcher | 5・6・8・9・10・12・13・14 | 111 | 128 | 128 | 128 | 139 | 139 |
| 2 | battle | null_process | 2・3・4 | 40 | 46 | 46 | 46 | 50 | 50 |
| 2 | battle | null_process + repair_node | 5・6・8・9・10・12 | 69 | 79 | 79 | 79 | 86 | 86 |
| 2 | battle | watcher | 2・3・4 | 46 | 53 | 53 | 53 | 58 | 58 |
| 2 | battle | watcher + null_process | 5・6・8・9・10・12 | 86 | 99 | 99 | 99 | 108 | 108 |
| 2 | battle | watcher + repair_node | 2・3・4 | 75 | 86 | 86 | 86 | 94 | 94 |
| 2 | battle | watcher + watcher + repair_node | 13・14 | 121 | 139 | 139 | 139 | 152 | 152 |
| 2 | boss | leviathan | 16 | 270 | 311 | 311 | 311 | 338 | 389 |
| 2 | boss | mirage | 16 | 259 | 298 | 298 | 298 | 324 | 373 |
| 2 | boss | nexus | 16 | 290 | 334 | 334 | 334 | 363 | 417 |
| 2 | elite | chronos | 8・9・10・12・13・14 | 147 | 169 | 169 | 169 | 184 | 184 |
| 2 | elite | guardian_proxy | 5・6・8・9・10・12・13・14 | 131 | 151 | 151 | 151 | 164 | 164 |
| 2 | elite | mirror_daemon | 5・6・8・9・10・12・13・14 | 120 | 138 | 138 | 138 | 150 | 150 |
| 2 | elite | parasite | 5・6・8・9・10・12・13・14 | 133 | 153 | 153 | 153 | 166 | 166 |
| 2 | elite | reflector | 5・6・8・9・10・12・13・14 | 143 | 164 | 164 | 164 | 179 | 179 |
| 2 | elite | replicator | 12・13・14 | 124 | 143 | 143 | 143 | 155 | 155 |
| 3 | battle | black_wall | 2・3・4 | 87 | 100 | 100 | 100 | 109 | 109 |
| 3 | battle | black_wall + executioner | 13・14 | 168 | 193 | 193 | 193 | 210 | 210 |
| 3 | battle | black_wall + restore_daemon | 5・6・8・9・10・12・13・14 | 125 | 144 | 144 | 144 | 157 | 157 |
| 3 | battle | corruptor + restore_daemon | 2・3・4 | 98 | 113 | 113 | 113 | 123 | 123 |
| 3 | battle | executioner + null_swarm | 5・6・8・9・10・12・13・14 | 111 | 128 | 128 | 128 | 139 | 139 |
| 3 | battle | null_swarm + null_swarm | 2・3・4 | 60 | 70 | 70 | 70 | 76 | 76 |
| 3 | battle | null_swarm + null_swarm + null_swarm | 5・6・8・9・10・12 | 90 | 105 | 105 | 105 | 114 | 114 |
| 3 | battle | zero_watcher | 2・3・4 | 72 | 83 | 83 | 83 | 90 | 90 |
| 3 | battle | zero_watcher + corruptor | 5・6・8・9・10・12 | 132 | 152 | 152 | 152 | 165 | 165 |
| 3 | battle | zero_watcher + corruptor + restore_daemon | 13・14 | 170 | 196 | 196 | 196 | 213 | 213 |
| 3 | boss | abyss | 16 | 383 | 440 | 440 | 440 | 479 | 551 |
| 3 | boss | omega | 16 | 386 | 444 | 444 | 444 | 483 | 555 |
| 3 | boss | paradox_alpha + paradox_beta | 16 | 368 | 423 | 423 | 423 | 460 | 529 |
| 3 | elite | adapt | 5・6・8・9・10・12・13・14 | 200 | 230 | 230 | 230 | 250 | 250 |
| 3 | elite | archive_guardian + cerberus_guard + restore_daemon | 5・6・8・9・10・12・13・14 | 232 | 267 | 267 | 267 | 291 | 318 |
| 3 | elite | judgement | 8・9・10・12・13・14 | 221 | 254 | 254 | 254 | 276 | 276 |
| 3 | elite | null_overseer | 8・9・10・12・13・14 | 189 | 217 | 217 | 217 | 236 | 236 |
| 3 | elite | pandemic | 5・6・8・9・10・12・13・14 | 164 | 189 | 189 | 189 | 205 | 236 |
| 3 | elite | phoenix | 12・13・14 | 168 | 193 | 193 | 193 | 210 | 210 |
| 3 | elite | timekeeper | 5・6・8・9・10・12・13・14 | 183 | 210 | 210 | 210 | 229 | 229 |
| 4 | boss | beast_absolute | 1 | 1200 | 1250 | 1300 | 1350 | 1400 | 1450 |

## 強敵の全行動・仕組み

強敵の現行固有AIは各ACTの実装仕様と総覧に掲載。基礎定義の旧周期は戦闘途中の旧セーブ用に残るため、下表で新周期と混同しない。

- [ACT1の5種](deckbattle-act1-elite-expansion.md)・[ACT2の6種](deckbattle-act2-elite-expansion.md)・[ACT3の7種](deckbattle-act3-elite-expansion.md)・[18種総覧](deckbattle-all-elites-summary.md)

- 実質耐久は被ダメージ経路に依存。Lv.0 PHOENIXは168＋再構築67＋最大修復16（修復タイミングが成立した場合）。HIVEは70＋21×2、再起動は最大11相当で本体撃破時に護衛停止。REPLICATORは分身を無視して本体を倒す経路と、分身を倒して回復を阻止する経路で違う。ARCHIVEは護衛が本体撃破後も残り、FW供給により実質耐久が変わる。

- BEASTは専用のHP計算、再生、適応、単ターンダメージ制限、段階移行を持つ。Lv.5追加HPの通常適用はphase2の定義の有無で分かれ、PHOENIXは復活フラグ、BEASTは専用算定。前半の手数制御と後半の継戦能力を別に評価する。

- ボスより難しい強敵、初手が危険な編成は開始HPと構成を揃えた比較が必要。通しランの観測勝率には到達者選別がある。敵の技回数については既存各ACT計測と今回の通しランを別々に参照。

## 18ターンの固定条件比較

ACT補正あり・Lv.0、プレイヤー無操作／FW0／HP10万。実戦闘関数で攻撃イベントのHPダメージのみを集計。状態異常の別ダメージは含まない。FWは防御イベントに出た分のみ。敵の被弾依存の相移行・PHOENIX復活・罠反応・適応などは起こらない。最大はこの条件での観測で、理論上限とは区別する。

| ACT | 種別 | 編成 | 初手 | 毎T平均 | 単T最大 | FW表示平均/T |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | battle | firewall_ai | 6 | 12.7 | 32 | 6.7 |
| 1 | battle | firewall_ai + firewall_ai | 6 | 26.3 | 56 | 13.3 |
| 1 | battle | firewall_ai + ids_sensor | 16 | 17.7 | 39 | 6.7 |
| 1 | battle | firewall_ai + scanner_bot | 12 | 17.3 | 40 | 9.7 |
| 1 | battle | ids_sensor + ids_sensor | 10 | 10.0 | 10 | 0.0 |
| 1 | battle | ids_sensor + scanner_bot + ids_sensor | 16 | 14.7 | 18 | 3.0 |
| 1 | battle | scanner_bot | 6 | 4.7 | 8 | 3.0 |
| 1 | battle | scanner_bot + ids_sensor | 16 | 9.7 | 18 | 3.0 |
| 1 | boss | argus | 12 | 4.0 | 12 | 8.0 |
| 1 | boss | cerberus + cerberus_guard + cerberus_relay | 11 | 22.0 | 37 | 18.0 |
| 1 | boss | phantom | 0 | 6.7 | 20 | 8.0 |
| 1 | elite | breaker | 12 | 8.3 | 22 | 2.0 |
| 1 | elite | hive + hive_drone + hive_drone | 12 | 14.8 | 27 | 2.7 |
| 1 | elite | overdrive | 10 | 9.4 | 24 | 0.0 |
| 1 | elite | trapper | 0 | 4.9 | 15 | 1.3 |
| 1 | elite | zero_trust_gate | 8 | 5.8 | 17 | 6.7 |
| 1 | elite | zero_trust_gate + ids_sensor | 18 | 10.8 | 27 | 6.7 |
| 2 | battle | bulwark | 0 | 9.3 | 20 | 12.7 |
| 2 | battle | bulwark + null_process | 0 | 13.3 | 20 | 12.7 |
| 2 | battle | bulwark + repair_node | 0 | 16.0 | 36 | 14.7 |
| 2 | battle | bulwark + watcher | 9 | 19.8 | 32 | 12.7 |
| 2 | battle | null_process | 0 | 4.0 | 12 | 0.0 |
| 2 | battle | null_process + repair_node | 0 | 9.0 | 26 | 2.0 |
| 2 | battle | watcher | 9 | 10.5 | 12 | 0.0 |
| 2 | battle | watcher + null_process | 9 | 14.5 | 24 | 0.0 |
| 2 | battle | watcher + repair_node | 9 | 18.5 | 28 | 2.0 |
| 2 | battle | watcher + watcher + repair_node | 21 | 33.5 | 46 | 4.0 |
| 2 | boss | leviathan | 21 | 9.5 | 36 | 0.0 |
| 2 | boss | mirage | 25 | 15.7 | 25 | 0.0 |
| 2 | boss | nexus | 18 | 9.3 | 18 | 8.0 |
| 2 | elite | chronos | 16 | 11.0 | 36 | 2.0 |
| 2 | elite | guardian_proxy | 11 | 12.7 | 28 | 9.5 |
| 2 | elite | mirror_daemon | 16 | 13.7 | 26 | 2.3 |
| 2 | elite | parasite | 14 | 10.7 | 18 | 0.0 |
| 2 | elite | reflector | 16 | 10.3 | 24 | 5.0 |
| 2 | elite | replicator | 17 | 15.1 | 36 | 2.5 |
| 3 | battle | black_wall | 0 | 11.0 | 24 | 8.7 |
| 3 | battle | black_wall + executioner | 0 | 22.7 | 49 | 8.7 |
| 3 | battle | black_wall + restore_daemon | 0 | 19.2 | 43 | 11.2 |
| 3 | battle | corruptor + restore_daemon | 0 | 11.3 | 33 | 2.5 |
| 3 | battle | executioner + null_swarm | 0 | 17.2 | 49 | 0.0 |
| 3 | battle | null_swarm + null_swarm | 11 | 11.0 | 11 | 0.0 |
| 3 | battle | null_swarm + null_swarm + null_swarm | 13 | 19.5 | 26 | 0.0 |
| 3 | battle | zero_watcher | 0 | 13.7 | 23 | 0.0 |
| 3 | battle | zero_watcher + corruptor | 0 | 18.3 | 32 | 0.0 |
| 3 | battle | zero_watcher + corruptor + restore_daemon | 0 | 30.5 | 69 | 5.0 |
| 3 | boss | abyss | 10 | 12.7 | 28 | 0.0 |
| 3 | boss | omega | 26 | 16.7 | 36 | 8.3 |
| 3 | boss | paradox_alpha + paradox_beta | 18 | 27.2 | 71 | 9.3 |
| 3 | elite | adapt | 22 | 15.5 | 32 | 5.3 |
| 3 | elite | archive_guardian + cerberus_guard + restore_daemon | 11 | 28.1 | 61 | 37.4 |
| 3 | elite | judgement | 24 | 19.3 | 50 | 3.3 |
| 3 | elite | null_overseer | 0 | 14.3 | 26 | 4.7 |
| 3 | elite | pandemic | 0 | 8.9 | 25 | 2.7 |
| 3 | elite | phoenix | 20 | 15.6 | 28 | 4.4 |
| 3 | elite | timekeeper | 18 | 14.3 | 30 | 2.3 |
| 4 | boss | beast_absolute | 24 | 13.9 | 38 | 17.5 |

## マスター定義の全個体

攻撃の数値はACT／難易度補正前。固定周期の平均は非攻撃を0として扱う場合と攻撃手だけの平均が異なる。条件付き・召喚・複数体の最大と平均を固定手順には還元していない。

| ID | 名称 | 基本HP | 弱点 | 第2相HP | 召喚 | 基本周期 | 第2相 | 第3相 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| overdrive | OVERDRIVE // 暴走型高速処理機構 | 120 | burn | — | — | [{"type":"attack","amount":6,"hits":2,"label":"高速打撃"},{"type":"attack","amount":8,"hits":1,"label":"加速演算"},{"type":"attack","amount":5,"hits":3,"label":"突進連撃"},{"type":"block","amount":0,"label":"限界駆動"}] | — | — |
| breaker | BREAKER // 重装突破兵器 | 140 | pierce | — | — | [{"type":"attack","amount":15,"hits":1,"label":"装甲打撃"},{"type":"block","amount":12,"label":"防壁展開"},{"type":"attack","amount":20,"hits":1,"label":"破砕拳"},{"type":"block","amount":0,"label":"装甲補修"},{"type":"attack","amount":28,"hits":1,"label":"リミットブレイク"},{"type":"block","amount":0,"label":"緊急排熱"}] | — | — |
| trapper | TRAPPER // 電子捕縛装置 | 110 | multi | — | — | [{"type":"block","amount":0,"label":"罠設置"},{"type":"attack","amount":14,"hits":1,"label":"電磁射撃"},{"type":"block","amount":0,"label":"罠設置"},{"type":"attack","amount":19,"hits":1,"label":"拘束放電"},{"type":"block","amount":8,"label":"罠再構築"}] | — | — |
| hive | HIVE // 群体制御中枢 | 100 | all | — | — | [{"type":"attack","amount":10,"hits":1,"label":"指揮射撃"},{"type":"attack","amount":8,"hits":1,"label":"同期攻撃"},{"type":"block","amount":0,"label":"護衛指令"},{"type":"attack","amount":13,"hits":1,"label":"集中砲火"},{"type":"block","amount":0,"label":"再起動"}] | — | — |
| hive_drone | HIVE DRONE | 30 | all | — | — | [{"type":"attack","amount":5,"hits":1,"label":"小型レーザー"},{"type":"block","amount":4,"label":"同期防御"},{"type":"attack","amount":6,"hits":1,"label":"支援射撃"}] | — | — |
| reflector | REFLECTOR // 反射型防衛機構 | 150 | burn | — | — | [{"type":"attack","amount":16,"hits":1,"label":"プリズム射撃"},{"type":"block","amount":12,"label":"反射障壁展開","eliteAction":"reflect"},{"type":"attack","amount":22,"hits":1,"label":"反転光線"},{"type":"block","amount":18,"label":"光子防衛"},{"type":"attack","amount":8,"hits":3,"label":"スペクトルバースト"},{"type":"block","amount":0,"label":"障壁再調整 · 脆弱2T","eliteAction":"recalibrate"}] | — | — |
| parasite | PARASITE // 寄生型資源吸収体 | 140 | multi | — | — | [{"type":"attack","amount":14,"hits":1,"label":"寄生触手"},{"type":"attack","amount":8,"hits":1,"label":"防壁吸収 · 最大FW6","eliteAction":"absorb"},{"type":"attack","amount":18,"hits":1,"label":"ドレインバイト · 最大HP+4","eliteAction":"drain"},{"type":"attack","amount":8,"hits":1,"label":"防壁吸収 · 最大FW6","eliteAction":"absorb"},{"type":"attack","amount":16,"hits":1,"label":"エネルギーバースト","eliteAction":"burst"},{"type":"block","amount":0,"label":"寄生体排出 · 脆弱2T","eliteAction":"purge"}] | — | — |
| chronos | CHRONOS // 時限演算兵器 | 155 | pierce | — | — | [{"type":"attack","amount":16,"hits":1,"label":"時空射撃"},{"type":"block","amount":0,"label":"時限演算開始 · 3T / 安定度30","eliteAction":"charge"},{"type":"attack","amount":7,"hits":2,"label":"時間圧縮"},{"type":"block","amount":12,"label":"演算防衛"},{"type":"attack","amount":36,"hits":1,"label":"時限崩壊","eliteAction":"collapse"},{"type":"block","amount":0,"label":"時間再同期","eliteAction":"resync"}] | — | — |
| replicator | REPLICATOR // 自己複製型戦闘AI | 130 | all | — | — | [{"type":"attack","amount":17,"hits":1,"label":"データブレード"},{"type":"block","amount":0,"label":"自己複製","eliteAction":"summon"},{"type":"attack","amount":10,"hits":1,"label":"同時演算"},{"type":"block","amount":0,"label":"自己複製","eliteAction":"summon"},{"type":"block","amount":0,"label":"再統合","eliteAction":"merge"},{"type":"attack","amount":8,"hits":3,"label":"コピーバースト"}] | — | — |
| replicator_clone | REPLICA | 25 | all | — | — | [{"type":"attack","amount":6,"hits":1,"label":"複製射撃"},{"type":"block","amount":5,"label":"データ防御"},{"type":"attack","amount":4,"hits":1,"label":"支援攻撃"}] | — | — |
| adapt | ADAPT // 自己進化型適応機構 | 190 | pierce | — | — | [{"type":"attack","label":"解析打撃","amount":20,"hits":1},{"type":"block","label":"適応解析","amount":14,"act3Action":"adaptation"},{"type":"attack","label":"進化連撃","amount":8.181818181818182,"hits":3},{"type":"blockAttack","label":"反応最適化","amount":10.909090909090908,"block":18},{"type":"attack","label":"適応破砕","amount":29.09090909090909,"hits":1},{"type":"block","label":"構造再編 · 脆弱2T","amount":0,"act3Action":"refactor"}] | — | — |
| judgement | JUDGEMENT // 最終審判執行兵器 | 210 | multi | — | — | [{"type":"attack","label":"執行砲撃 · 審判+20","amount":21.818181818181817,"hits":1,"act3Action":"charge20"},{"type":"block","label":"審判充填 · 審判+35","amount":20,"act3Action":"charge35"},{"type":"attack","label":"制圧連射 · 審判+20","amount":9.09090909090909,"hits":3,"act3Action":"charge20"},{"type":"attack","label":"最終照準 · 審判+25","amount":10.909090909090908,"hits":1,"act3Action":"charge25"},{"type":"attack","label":"終極審判","amount":45.45454545454545,"hits":1,"act3Action":"judgement"},{"type":"block","label":"炉心冷却 · 自傷12 / 脆弱2T","amount":0,"act3Action":"cooldown"}] | — | — |
| null_overseer | NULL // 零域支配演算体 | 180 | burn | — | — | [{"type":"block","label":"零域展開 · 圧縮","amount":12,"act3Action":"compression"},{"type":"attack","label":"空間断裂","amount":23.636363636363633,"hits":1},{"type":"attack","label":"法則反転 · 逆流","amount":12.727272727272727,"hits":1,"act3Action":"reversal"},{"type":"attack","label":"零式連撃","amount":7.2727272727272725,"hits":3},{"type":"block","label":"時空停滞","amount":16,"act3Action":"stasis"},{"type":"attack","label":"領域崩壊 · 解放","amount":27.27272727272727,"hits":1,"act3Action":"liberation"}] | — | — |
| phoenix | PHOENIX // 不死鳥型再構築AI | 160 | pierce | — | — | [{"type":"attack","label":"フレアショット","amount":18.18181818181818,"hits":1},{"type":"block","label":"再生障壁","amount":20},{"type":"attack","label":"熱線連射","amount":7.2727272727272725,"hits":3},{"type":"block","label":"自己修復 · HP+8","amount":0,"act3Action":"restore"},{"type":"attack","label":"フレイムバースト","amount":25.454545454545453,"hits":1}] | — | — |
| zero_watcher | ZERO WATCHER // 零域監視装置 | 69 | burn | — | — | [{"type":"status","id":"tracking","amount":2,"turns":2},{"type":"attack","amount":19},{"type":"attack","amount":8,"hits":2}] | — | — |
| corruptor | CORRUPTOR // 汚染プログラム | 57 | pierce | — | — | [{"type":"status","id":"erosion","amount":3,"turns":3},{"type":"pollute","count":1,"destination":"discard"},{"type":"attack","amount":13}] | — | — |
| black_wall | BLACK WALL // 黒域防壁 | 83 | pierce | — | — | [{"type":"block","amount":26},{"type":"status","id":"collapse","amount":1,"turns":2,"damage":8},{"type":"attack","amount":22}] | — | — |
| executioner | EXECUTIONER // 排除執行装置 | 77 | multi | — | — | [{"type":"buff","amount":2},{"type":"attack","amount":25},{"type":"status","id":"lockout","amount":1,"turns":1}] | — | — |
| null_swarm | NULL SWARM // 無効化群体 | 29 | all | — | — | [{"type":"status","id":"disruption","amount":1,"turns":1},{"type":"swarm","amount":8}] | — | — |
| restore_daemon | RESTORE DAEMON // 復元デーモン | 36 | all | — | — | [{"type":"support","heal":7,"block":5,"buff":1},{"type":"attack","amount":9}] | — | — |
| timekeeper | TIMEKEEPER // 時間管理演算機 | 174 | pierce | — | — | [{"type":"watch","amount":16,"extra":4,"threshold":5,"boost":2},{"type":"status","id":"overload","amount":4,"turns":2},{"type":"blockAttack","block":14,"amount":22}] | — | — |
| archive_guardian | ARCHIVE GUARDIAN // 記録保管守護機 | 137 | pierce | 0.45 | — | [{"type":"blockAttack","block":25,"amount":10},{"type":"attack","amount":26},{"type":"block","amount":24}] | [{"type":"attack","amount":14,"hits":2},{"type":"blockAttack","block":19,"amount":15}] | — |
| pandemic | PANDEMIC // 自己増殖型感染AI | 156 | burn | 0.55 | null_swarm | [{"type":"status","id":"erosion","amount":4,"turns":3},{"type":"pollute","count":2,"destination":"discard"},{"type":"attack","amount":23}] | [{"type":"pollute","count":2,"destination":"hand"},{"type":"attack","amount":13,"hits":2},{"type":"status","id":"inhibit","amount":1,"turns":2}] | — |
| omega | OMEGA // 最終防衛演算機構 | 368 | pierce | 0.65 | — | [{"type":"attack","amount":24},{"type":"blockAttack","block":25,"amount":13},{"type":"buff","amount":2}] | [{"type":"attack","amount":10,"hits":3},{"type":"status","id":"collapse","amount":1,"turns":2},{"type":"attack","amount":34}] | [{"type":"blockAttack","block":24,"amount":16},{"type":"buff","amount":3},{"type":"attack","amount":38}] |
| abyss | ABYSS // 深淵侵食プログラム | 365 | burn | 0.55 | — | [{"type":"status","id":"erosion","amount":4,"turns":4,"damage":9},{"type":"pollute","count":2,"destination":"discard"},{"type":"attack","amount":25}] | [{"type":"pollute","count":2,"destination":"hand"},{"type":"pollutionStrike","amount":25},{"type":"status","id":"delay","amount":1,"turns":1},{"type":"status","id":"inhibit","amount":1,"turns":2,"damage":13}] | — |
| paradox_alpha | PARADOX-ALPHA // 双極・攻撃 | 193 | all | 0 | — | [{"type":"attack","amount":16},{"type":"buff","amount":2},{"type":"attack","amount":11,"hits":2}] | [{"type":"attack","amount":13,"hits":2},{"type":"buff","amount":3},{"type":"attack","amount":27}] | — |
| paradox_beta | PARADOX-BETA // 双極・防衛 | 157 | all | 0 | — | [{"type":"support","heal":6,"block":9,"buff":1},{"type":"status","id":"collapse","amount":1,"turns":2},{"type":"blockAttack","block":19,"amount":10}] | [{"type":"blockAttack","block":25,"amount":21},{"type":"status","id":"delay","amount":2,"turns":1},{"type":"attack","amount":27}] | — |
| beast_absolute | BEAST // THE ABSOLUTE | 1200 | all | — | — | [{"type":"attack","amount":13,"hits":2}] | — | — |
| cerberus | CERBERUS // 三重防衛・攻撃 | 112 | all | 0.45 | — | [{"type":"attack","amount":14},{"type":"blockAttack","block":9,"amount":11}] | [{"type":"attack","amount":9,"hits":2},{"type":"attack","amount":17}] | — |
| cerberus_guard | CERBERUS // 防御モジュール | 48 | pierce | — | — | [{"type":"support","heal":0,"block":9,"buff":0},{"type":"blockAttack","block":9,"amount":6}] | — | — |
| cerberus_relay | CERBERUS // 支援モジュール | 37 | all | — | — | [{"type":"support","heal":5,"block":0,"buff":1},{"type":"attack","amount":6}] | — | — |
| phantom | PHANTOM // 潜伏型侵入監視AI | 191 | burn | 0.5 | — | [{"type":"block","amount":24},{"type":"attack","amount":25},{"type":"interfere","count":2}] | [{"type":"attack","amount":15,"hits":2},{"type":"block","amount":23},{"type":"interfere","count":2}] | — |
| leviathan | LEVIATHAN // 自己進化型防衛AI | 284 | burn | 0.54 | — | [{"type":"attack","amount":21},{"type":"regenerate","amount":11},{"type":"buff","amount":3}] | [{"type":"attack","amount":14,"hits":2},{"type":"regenerate","amount":13},{"type":"buff","amount":3},{"type":"attack","amount":28}] | — |
| mirage | MIRAGE // 模倣演算システム | 273 | pierce | 0.47 | — | [{"type":"mirror","amount":25,"block":22},{"type":"attack","amount":11,"hits":2},{"type":"interfere","count":1}] | [{"type":"mirror","amount":30,"block":26},{"type":"blockAttack","block":14,"amount":19},{"type":"attack","amount":14,"hits":2}] | — |
| watcher | WATCHER // 監視ドローン | 48 | burn | — | — | [{"type":"watch","amount":9,"extra":6,"threshold":4},{"type":"attack","amount":12}] | — | — |
| bulwark | BULWARK // 防衛ユニット | 68 | pierce | — | — | [{"type":"block","amount":15},{"type":"blockAttack","block":13,"amount":8},{"type":"blockAttack","block":10,"amount":20}] | — | — |
| repair_node | REPAIR NODE // 修復プロセス | 31 | all | — | — | [{"type":"support","heal":7,"block":4,"buff":1},{"type":"attack","amount":7}] | — | — |
| null_process | NULL PROCESS // 無効化プロセス | 42 | pierce | — | — | [{"type":"interfere","count":1},{"type":"attack","amount":12},{"type":"noise","count":2}] | — | — |
| guardian_proxy | GUARDIAN PROXY // 門番代理 | 138 | pierce | — | — | [{"type":"blockAttack","block":25,"amount":11},{"type":"block","amount":20},{"type":"blockAttack","block":12,"amount":28}] | — | — |
| mirror_daemon | MIRROR DAEMON // 模倣デーモン | 126 | multi | — | — | [{"type":"mirror","amount":19,"block":19},{"type":"attack","amount":13,"hits":2}] | — | — |
| nexus | NEXUS // 統合防衛中枢 | 305 | all | 0.65 | repair_node | [{"type":"attack","amount":18},{"type":"blockAttack","block":24,"amount":10},{"type":"interfere","count":1}] | [{"type":"attack","amount":11,"hits":2},{"type":"interfere","count":2},{"type":"blockAttack","block":18,"amount":14}] | [{"type":"attack","amount":33},{"type":"block","amount":26},{"type":"attack","amount":12,"hits":2}] |
| scanner_bot | スキャナーbot | 42 | burn | — | — | [{"type":"attack","amount":7},{"type":"block","amount":9},{"type":"attack","amount":10}] | — | — |
| ids_sensor | IDSセンサー | 32 | pierce | — | — | [{"type":"attack","amount":6,"hits":2},{"type":"detect","amount":1}] | — | — |
| firewall_ai | ファイアウォールAI | 80 | pierce | — | — | [{"type":"blockAttack","block":20,"amount":8},{"type":"buff","amount":3},{"type":"attack","amount":18}] | — | — |
| argus | 監視AI ARGUS | 240 | pierce | 0.5 | — | [{"type":"attack","amount":15},{"type":"block","amount":24},{"type":"noise","count":2}] | [{"type":"attack","amount":10,"hits":2},{"type":"attack","amount":28},{"type":"noise","count":2}] | — |
| argus_tutorial | 監視AI ARGUS（訓練機） | 150 | pierce | 0.5 | — | [{"type":"attack","amount":6},{"type":"block","amount":10},{"type":"noise","count":1}] | [{"type":"attack","amount":5,"hits":2},{"type":"attack","amount":11},{"type":"noise","count":1}] | — |
| aegis_omega | 自律要塞 AEGIS-OMEGA | 230 | burn | 0.5 | — | [{"type":"blockAttack","block":20,"amount":12},{"type":"buff","amount":2},{"type":"attack","amount":18}] | [{"type":"blockAttack","block":24,"amount":14},{"type":"buff","amount":2},{"type":"attack","amount":12,"hits":2}] | — |
| hydra_net | 分散群知能 HYDRA-NET | 240 | multi | 0.5 | — | [{"type":"attack","amount":7,"hits":3},{"type":"detect","amount":1},{"type":"attack","amount":9,"hits":2}] | [{"type":"attack","amount":7,"hits":4},{"type":"detect","amount":1},{"type":"attack","amount":12,"hits":2}] | — |
| zero_trust_gate | ゼロトラストゲート(強敵) | 124 | multi | — | — | [{"type":"blockAttack","block":24,"amount":10},{"type":"detect","amount":1},{"type":"attack","amount":21}] | — | — |

出典: frontend/src/game/deckbattle/{map,enemies,zeroEnemies,act1Elites,act2Elites,act3Elites,battle,forbiddenRoot,roguelike}.ts
