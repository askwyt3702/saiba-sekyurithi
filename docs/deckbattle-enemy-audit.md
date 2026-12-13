# DECK BREACH 敵性能・行動監査

- ブランチ `feature/deckbattle-foundation`
- コミット `f385edef144ba09cf56122c6f8a6a7833f37464f`
- 対象はローカルの上記コミット。調査開始時の未追跡 `verification/` は検証画像のため対象外。ゲームソースに未コミット差分なし。
- 参照ソース `frontend/src/game/deckbattle/enemies.ts`、`frontend/src/game/deckbattle/map.ts`、`frontend/src/game/deckbattle/battle.ts`、`frontend/src/game/deckbattle/forbiddenRoot.ts`、`frontend/src/game/deckbattle/types.ts`、`frontend/src/game/deckbattle/runCheckpoint.ts`、`frontend/src/game/deckbattle/statuses.ts`、`frontend/src/components/DeckBattle/DeckBattle.tsx`

## 出現・初期化・予告の共通仕様

階層は画面と同じ1始まり。基本HPは定義値。補正後の値と報酬は [戦闘・進行資料](deckbattle-current-balance.md) を参照。敵固有の報酬はなく、マスの区分とACTで決まる。敵の開幕FWはBEASTの30以外0、攻撃強化は0。弱点スキャナー所持時、初期配置の敵に脆弱2T。通常敵は掲載した行動を順番にループし、周回内の各スロットは該当順で固定。行動ごとの確率抽選や独立クールダウンはない。行動は編成の配列順。同IDの複数体は1体ずつ開始位置をずらす。

行動名は予告の種類に対応する表記。各行のJSONはソースの正確な元値。実際の予告は `getEnemyIntent` で倍率、ジャム、強化を反映し、`describeIntent` が攻撃回数や条件を表示する。名称付き固有技はBEASTの項を参照。

| 型 | 処理 |
| --- | --- |
| attack | amount×hits（省略時1） |
| block / blockAttack | 自身にFW。後者は続けて攻撃 |
| buff / detect | 戦闘中の恒久攻撃加算／次ターン帯域の減少を加算 |
| status | 先に状態異常、その後 damage があれば攻撃 |
| watch | 基本攻撃後、そのターンの使用枚数が threshold 以上で extra 攻撃。boost があれば攻撃力も強化 |
| mirror | 攻撃カード数が防御カード数より多ければFW、それ以外は攻撃 |
| support | 他の生存敵全員に回復、FW、恒久攻撃強化。単独の場合は自身にFWのみ |
| swarm / pollutionStrike | 仲間1体ごと+2／当該戦闘で生成した汚染個数を加算 |
| regenerate | 最大HPまで自己回復 |
| pollute / noise / interfere | 指定先に汚染／捨て札にノイズ／山札の先頭にノイズ |

## ZERO WATCHER // 零域監視装置（`zero_watcher`）

基本HP **69** · 弱点 ウイルス

- ACT 3 / 通常 / zero_watcher · 2・3・4階
- ACT 3 / 通常 / zero_watcher + corruptor · 5・6・8・9・10・12階
- ACT 3 / 通常 / zero_watcher + corruptor + restore_daemon · 13・14階

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 状態異常 | `{"type":"status","id":"tracking","amount":2,"turns":2}` |
| 2 | 攻撃 | `{"type":"attack","amount":19}` |
| 3 | 攻撃 | `{"type":"attack","amount":8,"hits":2}` |

## CORRUPTOR // 汚染プログラム（`corruptor`）

基本HP **57** · 弱点 貫通

- ACT 3 / 通常 / corruptor + restore_daemon · 2・3・4階
- ACT 3 / 通常 / zero_watcher + corruptor · 5・6・8・9・10・12階
- ACT 3 / 通常 / zero_watcher + corruptor + restore_daemon · 13・14階

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 状態異常 | `{"type":"status","id":"erosion","amount":3,"turns":3}` |
| 2 | 汚染 | `{"type":"pollute","count":1,"destination":"discard"}` |
| 3 | 攻撃 | `{"type":"attack","amount":13}` |

## BLACK WALL // 黒域防壁（`black_wall`）

基本HP **83** · 弱点 貫通

- ACT 3 / 通常 / black_wall · 2・3・4階
- ACT 3 / 通常 / black_wall + restore_daemon · 5・6・8・9・10・12・13・14階
- ACT 3 / 通常 / black_wall + executioner · 13・14階

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | FW獲得 | `{"type":"block","amount":26}` |
| 2 | 状態異常 | `{"type":"status","id":"collapse","amount":1,"turns":2,"damage":8}` |
| 3 | 攻撃 | `{"type":"attack","amount":22}` |

## EXECUTIONER // 排除執行装置（`executioner`）

基本HP **77** · 弱点 連撃

- ACT 3 / 通常 / executioner + null_swarm · 5・6・8・9・10・12・13・14階
- ACT 3 / 通常 / black_wall + executioner · 13・14階

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 攻撃強化 | `{"type":"buff","amount":2}` |
| 2 | 攻撃 | `{"type":"attack","amount":25}` |
| 3 | 状態異常 | `{"type":"status","id":"lockout","amount":1,"turns":1}` |

## NULL SWARM // 無効化群体（`null_swarm`）

基本HP **29** · 弱点 全体

- ACT 3 / 通常 / null_swarm + null_swarm · 2・3・4階
- ACT 3 / 通常 / executioner + null_swarm · 5・6・8・9・10・12・13・14階
- ACT 3 / 通常 / null_swarm + null_swarm + null_swarm · 5・6・8・9・10・12階

召喚元 pandemic。

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 状態異常 | `{"type":"status","id":"disruption","amount":1,"turns":1}` |
| 2 | 群体攻撃 | `{"type":"swarm","amount":8}` |

## RESTORE DAEMON // 復元デーモン（`restore_daemon`）

基本HP **36** · 弱点 全体

- ACT 3 / 通常 / corruptor + restore_daemon · 2・3・4階
- ACT 3 / 通常 / black_wall + restore_daemon · 5・6・8・9・10・12・13・14階
- ACT 3 / 強敵 / archive_guardian + cerberus_guard + restore_daemon · 5・6・8・9・10・12・13・14階
- ACT 3 / 通常 / zero_watcher + corruptor + restore_daemon · 13・14階

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 味方支援 | `{"type":"support","heal":7,"block":5,"buff":1}` |
| 2 | 攻撃 | `{"type":"attack","amount":9}` |

## TIMEKEEPER // 時間管理演算機（`timekeeper`）

基本HP **174** · 弱点 貫通

- ACT 3 / 強敵 / timekeeper · 5・6・8・9・10・12・13・14階

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 監視反撃 | `{"type":"watch","amount":16,"extra":4,"threshold":5,"boost":2}` |
| 2 | 状態異常 | `{"type":"status","id":"overload","amount":4,"turns":2}` |
| 3 | FW獲得→攻撃 | `{"type":"blockAttack","block":14,"amount":22}` |

## ARCHIVE GUARDIAN // 記録保管守護機（`archive_guardian`）

基本HP **137** · 弱点 貫通

- ACT 3 / 強敵 / archive_guardian + cerberus_guard + restore_daemon · 5・6・8・9・10・12・13・14階

単独になった場合も第2形態へ。

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | FW獲得→攻撃 | `{"type":"blockAttack","block":25,"amount":10}` |
| 2 | 攻撃 | `{"type":"attack","amount":26}` |
| 3 | FW獲得 | `{"type":"block","amount":24}` |
形態 **2** · HP 45%以下、行動番号を初期化

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 攻撃 | `{"type":"attack","amount":14,"hits":2}` |
| 2 | FW獲得→攻撃 | `{"type":"blockAttack","block":19,"amount":15}` |

## PANDEMIC // 自己増殖型感染AI（`pandemic`）

基本HP **156** · 弱点 ウイルス

- ACT 3 / 強敵 / pandemic · 5・6・8・9・10・12・13・14階

第2形態に移ると `null_swarm` を1体召喚。召喚HPは定義値、攻撃倍率は召喚元を継承。

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 状態異常 | `{"type":"status","id":"erosion","amount":4,"turns":3}` |
| 2 | 汚染 | `{"type":"pollute","count":2,"destination":"discard"}` |
| 3 | 攻撃 | `{"type":"attack","amount":23}` |
形態 **2** · HP 55.00000000000001%以下、行動番号を初期化

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 汚染 | `{"type":"pollute","count":2,"destination":"hand"}` |
| 2 | 攻撃 | `{"type":"attack","amount":13,"hits":2}` |
| 3 | 状態異常 | `{"type":"status","id":"inhibit","amount":1,"turns":2}` |

## OMEGA // 最終防衛演算機構（`omega`）

基本HP **368** · 弱点 貫通

- ACT 3 / ボス / omega · 16階

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 攻撃 | `{"type":"attack","amount":24}` |
| 2 | FW獲得→攻撃 | `{"type":"blockAttack","block":25,"amount":13}` |
| 3 | 攻撃強化 | `{"type":"buff","amount":2}` |
形態 **2** · HP 65%以下、行動番号を初期化

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 攻撃 | `{"type":"attack","amount":10,"hits":3}` |
| 2 | 状態異常 | `{"type":"status","id":"collapse","amount":1,"turns":2}` |
| 3 | 攻撃 | `{"type":"attack","amount":34}` |
形態 **3** · HP 27%以下、行動番号を初期化

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | FW獲得→攻撃 | `{"type":"blockAttack","block":24,"amount":16}` |
| 2 | 攻撃強化 | `{"type":"buff","amount":3}` |
| 3 | 攻撃 | `{"type":"attack","amount":38}` |

## ABYSS // 深淵侵食プログラム（`abyss`）

基本HP **365** · 弱点 ウイルス

- ACT 3 / ボス / abyss · 16階

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 状態異常 | `{"type":"status","id":"erosion","amount":4,"turns":4,"damage":9}` |
| 2 | 汚染 | `{"type":"pollute","count":2,"destination":"discard"}` |
| 3 | 攻撃 | `{"type":"attack","amount":25}` |
形態 **2** · HP 55.00000000000001%以下、行動番号を初期化

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 汚染 | `{"type":"pollute","count":2,"destination":"hand"}` |
| 2 | 汚染連動攻撃 | `{"type":"pollutionStrike","amount":25}` |
| 3 | 状態異常 | `{"type":"status","id":"delay","amount":1,"turns":1}` |
| 4 | 状態異常 | `{"type":"status","id":"inhibit","amount":1,"turns":2,"damage":13}` |

## PARADOX-ALPHA // 双極・攻撃（`paradox_alpha`）

基本HP **193** · 弱点 全体

- ACT 3 / ボス / paradox_alpha + paradox_beta · 16階

相方撃破でも形態移行し、その経路の移行でFW+10、攻撃+2。すでに形態移行済みなら再付与しない。

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 攻撃 | `{"type":"attack","amount":16}` |
| 2 | 攻撃強化 | `{"type":"buff","amount":2}` |
| 3 | 攻撃 | `{"type":"attack","amount":11,"hits":2}` |
形態 **2** · HP 0%以下、行動番号を初期化

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 攻撃 | `{"type":"attack","amount":13,"hits":2}` |
| 2 | 攻撃強化 | `{"type":"buff","amount":3}` |
| 3 | 攻撃 | `{"type":"attack","amount":27}` |

## PARADOX-BETA // 双極・防衛（`paradox_beta`）

基本HP **157** · 弱点 全体

- ACT 3 / ボス / paradox_alpha + paradox_beta · 16階

相方撃破でも形態移行し、その経路の移行でFW+10、攻撃+2。すでに形態移行済みなら再付与しない。

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 味方支援 | `{"type":"support","heal":6,"block":9,"buff":1}` |
| 2 | 状態異常 | `{"type":"status","id":"collapse","amount":1,"turns":2}` |
| 3 | FW獲得→攻撃 | `{"type":"blockAttack","block":19,"amount":10}` |
形態 **2** · HP 0%以下、行動番号を初期化

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | FW獲得→攻撃 | `{"type":"blockAttack","block":25,"amount":21}` |
| 2 | 状態異常 | `{"type":"status","id":"delay","amount":2,"turns":1}` |
| 3 | 攻撃 | `{"type":"attack","amount":27}` |

## BEAST // THE ABSOLUTE（`beast_absolute`）

基本HP **1200** · 弱点 全体

- ACT 4 / ボス / beast_absolute · 1階

専用AI。下表は各周期の元値。最終審判はカウント1で周期を上書き。

| 形態 | 手順 | 技 | 元値・追加効果 |
| --- | --- | --- | --- |
| 1 | 1 | 圧倒的投擲 | `{"name":"圧倒的投擲","amount":13,"hits":2}` |
| 1 | 2 | 絶対防衛 | `{"name":"絶対防衛","block":40}` |
| 1 | 3 | 破砕連撃 | `{"name":"破砕連撃","amount":5,"hits":5}` |
| 1 | 4 | 絶対防衛 | `{"name":"絶対防衛","block":40}` |
| 2 | 1 | 完全解析 | `{"name":"完全解析","analyze":true,"block":24}` |
| 2 | 2 | 圧倒的投擲 | `{"name":"圧倒的投擲","amount":13,"hits":2}` |
| 2 | 3 | 支配者の咆哮 | `{"name":"支配者の咆哮","statuses":["tracking","inhibit"]}` |
| 2 | 4 | 破砕連撃 | `{"name":"破砕連撃","amount":5,"hits":5}` |
| 2 | 5 | 強制書換 | `{"name":"強制書換","pollution":3}` |
| 2 | 6 | 絶対防衛 | `{"name":"絶対防衛","block":40}` |
| 3 | 1 | 権限強奪 | `{"name":"権限強奪","energy":true,"statuses":["lockout"]}` |
| 3 | 2 | 防衛粉砕 | `{"name":"防衛粉砕","strip":true,"amount":21}` |
| 3 | 3 | 完全解析 | `{"name":"完全解析","analyze":true,"block":24}` |
| 3 | 4 | 破砕連撃 | `{"name":"破砕連撃","amount":5,"hits":5}` |
| 3 | 5 | 絶対防衛 | `{"name":"絶対防衛","block":40}` |
| 3 | 6 | 世界の崩壊 | `{"name":"世界の崩壊","amount":15,"hits":2,"statuses":["collapse","inhibit","erosion"]}` |
| 4 | 1 | 終末投擲 | `{"name":"終末投擲","amount":7,"hits":5}` |
| 4 | 2 | 完全解析 | `{"name":"完全解析","analyze":true,"block":24}` |
| 4 | 3 | 世界の崩壊 | `{"name":"世界の崩壊","amount":15,"hits":2,"statuses":["collapse","inhibit","erosion"]}` |
| 4 | 4 | 防衛粉砕 | `{"name":"防衛粉砕","strip":true,"amount":21}` |
| 4 | 5 | 終末投擲 | `{"name":"終末投擲","amount":7,"hits":5}` |
| 4 | 6 | 絶対防衛 | `{"name":"絶対防衛","block":40}` |

| 専用定数 | 値 |
| --- | --- |
| maxHp | 1200 |
| hpPerLevel | 50 |
| startFw | 30 |
| 1ターンの実HPダメージ上限 | なし |
| crimsonAttack | 1.1 |
| calmAttack | 0.9 |
| crimsonBlock | 5 |
| calmBlock | -5 |
| crimsonRegen | 2 |
| regen | 10 |
| regenPerPhase | 2 |
| regenPerLevel | 0 |
| attackPerLevel | 1 |
| blockPerLevel | 1 |
| enrageTurn | 10 |
| enrage | 2 |
| enragePhase4 | 4 |
| enragePerLevel | 0 |
| virusResist | 0.5 |
| adaptReduction | 0.15 |
| adaptReductionPerLevel | 0.01 |
| adaptFwKeep | 0.9 |
| judgment | 55 |
| judgmentPerLevel | 2 |

## CERBERUS // 三重防衛・攻撃（`cerberus`）

基本HP **112** · 弱点 全体

- ACT 1 / ボス / cerberus + cerberus_guard + cerberus_relay · 16階

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 攻撃 | `{"type":"attack","amount":14}` |
| 2 | FW獲得→攻撃 | `{"type":"blockAttack","block":9,"amount":11}` |
形態 **2** · HP 45%以下、行動番号を初期化

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 攻撃 | `{"type":"attack","amount":9,"hits":2}` |
| 2 | 攻撃 | `{"type":"attack","amount":17}` |

## CERBERUS // 防御モジュール（`cerberus_guard`）

基本HP **48** · 弱点 貫通

- ACT 1 / ボス / cerberus + cerberus_guard + cerberus_relay · 16階
- ACT 3 / 強敵 / archive_guardian + cerberus_guard + restore_daemon · 5・6・8・9・10・12・13・14階

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 味方支援 | `{"type":"support","heal":0,"block":9,"buff":0}` |
| 2 | FW獲得→攻撃 | `{"type":"blockAttack","block":9,"amount":6}` |

## CERBERUS // 支援モジュール（`cerberus_relay`）

基本HP **37** · 弱点 全体

- ACT 1 / ボス / cerberus + cerberus_guard + cerberus_relay · 16階

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 味方支援 | `{"type":"support","heal":5,"block":0,"buff":1}` |
| 2 | 攻撃 | `{"type":"attack","amount":6}` |

## PHANTOM // 潜伏型侵入監視AI（`phantom`）

基本HP **191** · 弱点 ウイルス

- ACT 1 / ボス / phantom · 16階

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | FW獲得 | `{"type":"block","amount":24}` |
| 2 | 攻撃 | `{"type":"attack","amount":25}` |
| 3 | 山札先頭にノイズ | `{"type":"interfere","count":2}` |
形態 **2** · HP 50%以下、行動番号を初期化

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 攻撃 | `{"type":"attack","amount":15,"hits":2}` |
| 2 | FW獲得 | `{"type":"block","amount":23}` |
| 3 | 山札先頭にノイズ | `{"type":"interfere","count":2}` |

## LEVIATHAN // 自己進化型防衛AI（`leviathan`）

基本HP **284** · 弱点 ウイルス

- ACT 2 / ボス / leviathan · 16階

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 攻撃 | `{"type":"attack","amount":21}` |
| 2 | 自己回復 | `{"type":"regenerate","amount":11}` |
| 3 | 攻撃強化 | `{"type":"buff","amount":3}` |
形態 **2** · HP 54%以下、行動番号を初期化

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 攻撃 | `{"type":"attack","amount":14,"hits":2}` |
| 2 | 自己回復 | `{"type":"regenerate","amount":13}` |
| 3 | 攻撃強化 | `{"type":"buff","amount":3}` |
| 4 | 攻撃 | `{"type":"attack","amount":28}` |

## MIRAGE // 模倣演算システム（`mirage`）

基本HP **273** · 弱点 貫通

- ACT 2 / ボス / mirage · 16階

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 模倣 | `{"type":"mirror","amount":25,"block":22}` |
| 2 | 攻撃 | `{"type":"attack","amount":11,"hits":2}` |
| 3 | 山札先頭にノイズ | `{"type":"interfere","count":1}` |
形態 **2** · HP 47%以下、行動番号を初期化

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 模倣 | `{"type":"mirror","amount":30,"block":26}` |
| 2 | FW獲得→攻撃 | `{"type":"blockAttack","block":14,"amount":19}` |
| 3 | 攻撃 | `{"type":"attack","amount":14,"hits":2}` |

## WATCHER // 監視ドローン（`watcher`）

基本HP **48** · 弱点 ウイルス

- ACT 2 / 通常 / watcher · 2・3・4階
- ACT 2 / 通常 / watcher + repair_node · 2・3・4階
- ACT 2 / 通常 / watcher + null_process · 5・6・8・9・10・12階
- ACT 2 / 通常 / bulwark + watcher · 5・6・8・9・10・12・13・14階
- ACT 2 / 通常 / watcher + watcher + repair_node · 13・14階

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 監視反撃 | `{"type":"watch","amount":9,"extra":6,"threshold":4}` |
| 2 | 攻撃 | `{"type":"attack","amount":12}` |

## BULWARK // 防衛ユニット（`bulwark`）

基本HP **68** · 弱点 貫通

- ACT 2 / 通常 / bulwark · 2・3・4階
- ACT 2 / 通常 / bulwark + repair_node · 5・6・8・9・10・12・13・14階
- ACT 2 / 通常 / bulwark + watcher · 5・6・8・9・10・12・13・14階
- ACT 2 / 通常 / bulwark + null_process · 13・14階

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | FW獲得 | `{"type":"block","amount":15}` |
| 2 | FW獲得→攻撃 | `{"type":"blockAttack","block":13,"amount":8}` |
| 3 | FW獲得→攻撃 | `{"type":"blockAttack","block":10,"amount":20}` |

## REPAIR NODE // 修復プロセス（`repair_node`）

基本HP **31** · 弱点 全体

- ACT 2 / 通常 / watcher + repair_node · 2・3・4階
- ACT 2 / 通常 / bulwark + repair_node · 5・6・8・9・10・12・13・14階
- ACT 2 / 通常 / null_process + repair_node · 5・6・8・9・10・12階
- ACT 2 / 通常 / watcher + watcher + repair_node · 13・14階

召喚元 nexus。

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 味方支援 | `{"type":"support","heal":7,"block":4,"buff":1}` |
| 2 | 攻撃 | `{"type":"attack","amount":7}` |

## NULL PROCESS // 無効化プロセス（`null_process`）

基本HP **42** · 弱点 貫通

- ACT 2 / 通常 / null_process · 2・3・4階
- ACT 2 / 通常 / watcher + null_process · 5・6・8・9・10・12階
- ACT 2 / 通常 / null_process + repair_node · 5・6・8・9・10・12階
- ACT 2 / 通常 / bulwark + null_process · 13・14階

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 山札先頭にノイズ | `{"type":"interfere","count":1}` |
| 2 | 攻撃 | `{"type":"attack","amount":12}` |
| 3 | 捨て札にノイズ | `{"type":"noise","count":2}` |

## GUARDIAN PROXY // 門番代理（`guardian_proxy`）

基本HP **138** · 弱点 貫通

- ACT 2 / 強敵 / guardian_proxy · 5・6・8・9・10・12・13・14階

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | FW獲得→攻撃 | `{"type":"blockAttack","block":25,"amount":11}` |
| 2 | FW獲得 | `{"type":"block","amount":20}` |
| 3 | FW獲得→攻撃 | `{"type":"blockAttack","block":12,"amount":28}` |

## MIRROR DAEMON // 模倣デーモン（`mirror_daemon`）

基本HP **126** · 弱点 連撃

- ACT 2 / 強敵 / mirror_daemon · 5・6・8・9・10・12・13・14階

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 模倣 | `{"type":"mirror","amount":19,"block":19}` |
| 2 | 攻撃 | `{"type":"attack","amount":13,"hits":2}` |

## NEXUS // 統合防衛中枢（`nexus`）

基本HP **305** · 弱点 全体

- ACT 2 / ボス / nexus · 16階

第2形態に移ると `repair_node` を1体召喚。召喚HPは定義値、攻撃倍率は召喚元を継承。

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 攻撃 | `{"type":"attack","amount":18}` |
| 2 | FW獲得→攻撃 | `{"type":"blockAttack","block":24,"amount":10}` |
| 3 | 山札先頭にノイズ | `{"type":"interfere","count":1}` |
形態 **2** · HP 65%以下、行動番号を初期化

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 攻撃 | `{"type":"attack","amount":11,"hits":2}` |
| 2 | 山札先頭にノイズ | `{"type":"interfere","count":2}` |
| 3 | FW獲得→攻撃 | `{"type":"blockAttack","block":18,"amount":14}` |
形態 **3** · HP 28.000000000000004%以下、行動番号を初期化

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 攻撃 | `{"type":"attack","amount":33}` |
| 2 | FW獲得 | `{"type":"block","amount":26}` |
| 3 | 攻撃 | `{"type":"attack","amount":12,"hits":2}` |

## スキャナーbot（`scanner_bot`）

基本HP **42** · 弱点 ウイルス

- ACT 1 / 通常 / scanner_bot · 2・3・4階
- ACT 1 / 通常 / scanner_bot + ids_sensor · 5・6・8階
- ACT 1 / 通常 / firewall_ai + scanner_bot · 9・10・12・13・14階
- ACT 1 / 通常 / ids_sensor + scanner_bot + ids_sensor · 9・10・12・13・14階
- ACT 1 / 強敵 / zero_trust_gate + scanner_bot · 9・10・12・13・14階

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 攻撃 | `{"type":"attack","amount":7}` |
| 2 | FW獲得 | `{"type":"block","amount":9}` |
| 3 | 攻撃 | `{"type":"attack","amount":10}` |

## IDSセンサー（`ids_sensor`）

基本HP **32** · 弱点 貫通

- ACT 1 / 通常 / ids_sensor + ids_sensor · 3・4階
- ACT 1 / 通常 / scanner_bot + ids_sensor · 5・6・8階
- ACT 1 / 通常 / firewall_ai + ids_sensor · 9・10・12・13・14階
- ACT 1 / 通常 / ids_sensor + scanner_bot + ids_sensor · 9・10・12・13・14階
- ACT 1 / 強敵 / zero_trust_gate + ids_sensor · 9・10・12・13・14階

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 攻撃 | `{"type":"attack","amount":6,"hits":2}` |
| 2 | 検知 | `{"type":"detect","amount":1}` |

## ファイアウォールAI（`firewall_ai`）

基本HP **80** · 弱点 貫通

- ACT 1 / 通常 / firewall_ai · 5・6・8階
- ACT 1 / 通常 / firewall_ai + scanner_bot · 9・10・12・13・14階
- ACT 1 / 通常 / firewall_ai + ids_sensor · 9・10・12・13・14階
- ACT 1 / 通常 / firewall_ai + firewall_ai · 14階

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | FW獲得→攻撃 | `{"type":"blockAttack","block":20,"amount":8}` |
| 2 | 攻撃強化 | `{"type":"buff","amount":3}` |
| 3 | 攻撃 | `{"type":"attack","amount":18}` |

## 監視AI ARGUS（`argus`）

基本HP **240** · 弱点 貫通

- ACT 1 / ボス / argus · 16階

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 攻撃 | `{"type":"attack","amount":15}` |
| 2 | FW獲得 | `{"type":"block","amount":24}` |
| 3 | 捨て札にノイズ | `{"type":"noise","count":2}` |
形態 **2** · HP 50%以下、行動番号を初期化

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 攻撃 | `{"type":"attack","amount":10,"hits":2}` |
| 2 | 攻撃 | `{"type":"attack","amount":28}` |
| 3 | 捨て札にノイズ | `{"type":"noise","count":2}` |

## 監視AI ARGUS（訓練機）（`argus_tutorial`）

基本HP **150** · 弱点 貫通

通常マップの抽選候補外。練習用ボス。

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 攻撃 | `{"type":"attack","amount":6}` |
| 2 | FW獲得 | `{"type":"block","amount":10}` |
| 3 | 捨て札にノイズ | `{"type":"noise","count":1}` |
形態 **2** · HP 50%以下、行動番号を初期化

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 攻撃 | `{"type":"attack","amount":5,"hits":2}` |
| 2 | 攻撃 | `{"type":"attack","amount":11}` |
| 3 | 捨て札にノイズ | `{"type":"noise","count":1}` |

## 自律要塞 AEGIS-OMEGA（`aegis_omega`）

基本HP **230** · 弱点 ウイルス

通常マップの抽選候補外。

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | FW獲得→攻撃 | `{"type":"blockAttack","block":20,"amount":12}` |
| 2 | 攻撃強化 | `{"type":"buff","amount":2}` |
| 3 | 攻撃 | `{"type":"attack","amount":18}` |
形態 **2** · HP 50%以下、行動番号を初期化

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | FW獲得→攻撃 | `{"type":"blockAttack","block":24,"amount":14}` |
| 2 | 攻撃強化 | `{"type":"buff","amount":2}` |
| 3 | 攻撃 | `{"type":"attack","amount":12,"hits":2}` |

## 分散群知能 HYDRA-NET（`hydra_net`）

基本HP **240** · 弱点 連撃

通常マップの抽選候補外。

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 攻撃 | `{"type":"attack","amount":7,"hits":3}` |
| 2 | 検知 | `{"type":"detect","amount":1}` |
| 3 | 攻撃 | `{"type":"attack","amount":9,"hits":2}` |
形態 **2** · HP 50%以下、行動番号を初期化

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | 攻撃 | `{"type":"attack","amount":7,"hits":4}` |
| 2 | 検知 | `{"type":"detect","amount":1}` |
| 3 | 攻撃 | `{"type":"attack","amount":12,"hits":2}` |

## ゼロトラストゲート(強敵)（`zero_trust_gate`）

基本HP **124** · 弱点 連撃

- ACT 1 / 強敵 / zero_trust_gate · 5・6・8階
- ACT 1 / 強敵 / zero_trust_gate + scanner_bot · 9・10・12・13・14階
- ACT 1 / 強敵 / zero_trust_gate + ids_sensor · 9・10・12・13・14階

形態 **1**

| 順番 | 行動 | 定義値 |
| --- | --- | --- |
| 1 | FW獲得→攻撃 | `{"type":"blockAttack","block":24,"amount":10}` |
| 2 | 検知 | `{"type":"detect","amount":1}` |
| 3 | 攻撃 | `{"type":"attack","amount":21}` |


### BEAST専用の補正と進行

- HPは1200＋50×難易度、開幕FW30。HP75%以下で第2、50%未満で紅蓮の第3、25%以下で第4。回復しても前の形態に戻らない。形態移行で周期を先頭に戻す。
- 行動前に再生。再生量は基本10＋2×（形態−1）＋紅蓮時2。通常攻撃の元値を通常0.9／紅蓮1.1で丸め、難易度加算と戦闘内強化をヒット数で按分（切り捨て）して加算する。ジャム時は×0.85切り捨て。FWは元値に通常−5／紅蓮+5、さらに難易度を加算する。
- 最終審判は紅蓮移行でカウント3。カウント1の敵行動が審判に置換され、基本55＋難易度×2。FWで吸収可能。発動後は第4形態4、それ以外6から始まり、高難度Lv.3以上で1短縮、最低3。通常周期のカウントも進む。
- 1ターンに受ける実HPダメージに上限はない。ウイルスは50%軽減し、対応する攻撃／ウイルス適応があればさらに耐性。防御適応は敵攻撃前にプレイヤーFWを減らし、低コスト適応は権限封鎖を付与する。
- 完全解析は攻撃・防御・ウイルス・低コストの観測から2以上で最大の項目を選ぶ。同点の優先順はウイルス、防御、攻撃、低コスト。観測をクリア。その他の通常手順の終了で適応は解除。紅蓮では同一ターンの使用札4枚ごと、低コスト適応中3枚ごとに侵食1・3T。10ターン目以降の行動後は恒久攻撃+2、第4形態は+4。
- 支配者の咆哮は追跡と修復阻害、権限強奪は権限封鎖と検知（Lv.3以上2、それ未満1）、世界の崩壊はFW崩壊・修復阻害・侵食を付与。これらの状態付与は各量1、2T。防衛粉砕は攻撃前にプレイヤーFWを切り上げ半減。

## 拡張箇所と互換性

- 定義は ENEMY_DEFINITIONS、配置は generateRunMap。既存行動を組み合わせれば型追加は不要。固有条件は現在 getEnemyIntent / predictConditionalMove / runEnemyMove / updatePhases、BEASTは別モジュール。条件と予告で判定関数を共有するとズレを防げる。
- 戦闘画面は EnemyActionEvent と BattleSnapshot を再生してHP・FW・ウイルスを同期する。新しいイベント型を増やす場合は fxForEvent、bannerForEnemyEvent、行動予告、状態チップ、EnemyArtwork も確認対象。
- チェックポイントは敵IDを既知の定義に照合し、戦闘中のHP・行動番号・形態を保存する。既存IDの削除・意味変更や行動配列の並べ替えは旧セーブ再開時の挙動に影響する。追加フィールドは旧セーブの既定値が必要。
- 現行の復帰はプレイヤー側のレリック。敵の支援・再生は生存中の回復で、死亡した個体の復活処理は確認できない。
