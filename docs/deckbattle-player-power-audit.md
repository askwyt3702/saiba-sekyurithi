# DECK BREACH カード・レリック・改造監査

- ブランチ `feature/deckbattle-foundation`
- コミット `f385edef144ba09cf56122c6f8a6a7833f37464f`
- 対象はローカルの上記コミット。調査開始時の未追跡 `verification/` は検証画像のため対象外。ゲームソースに未コミット差分なし。
- 参照ソース `frontend/src/game/deckbattle/cards.ts`、`frontend/src/game/deckbattle/operatorCards.ts`、`frontend/src/game/deckbattle/curses.ts`、`frontend/src/game/deckbattle/battle.ts`、`frontend/src/game/deckbattle/run.ts`、`frontend/src/game/deckbattle/roguelike.ts`、`frontend/src/game/deckbattle/relics.ts`、`frontend/src/game/deckbattle/cacheRelics.ts`、`frontend/src/game/deckbattle/injections.ts`、`frontend/src/game/deckbattle/statuses.ts`

## 全カード（151定義）

コストは改造・戦闘内補正前。数値は効果配列、廃棄などのフラグは実際の定義から掲載。Lv.3は基本定義と分岐の所属条件を満たすチームだけ選べる。戦闘で勝利した後に選んだ1枚へ通常+2、強敵／途中ボス+4、経験値増幅器で+1。クイズ正解は原則+2、ラボ所持で+1。累計2でLv.2、5でLv.3。最終進化済みや使用不能カードは経験値対象外。分岐はカード個体ごとに一度選択。試用高速成長は別ルール。

### 破損コード（`corrupt_code`）

呪い · コモン · 無所属。使用不能。 呪いの取得処理・各イベントを参照

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 破損コード | 0 | 手札にある間、そのターンに最初に使うカードのコスト+1。 | `{"effects":[]}` |
| 2 | 破損コード | 0 | 手札にある間、そのターンに最初に使うカードのコスト+1。 | `{"effects":[]}` |

### バックドア（`curse_backdoor`）

呪い · コモン · 無所属。使用不能。 呪いの取得処理・各イベントを参照

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | バックドア | 0 | 手札にあるとターン終了時にHP−2。 | `{"effects":[]}` |
| 2 | バックドア | 0 | 手札にあるとターン終了時にHP−2。 | `{"effects":[]}` |

### メモリリーク（`memory_leak`）

呪い · コモン · 無所属。使用不能。 呪いの取得処理・各イベントを参照

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | メモリリーク | 0 | 手札にあると次ターンの帯域−1。 | `{"effects":[]}` |
| 2 | メモリリーク | 0 | 手札にあると次ターンの帯域−1。 | `{"effects":[]}` |

### 感染ファイル（`infected_file`）

呪い · コモン · 無所属。使用不能。 呪いの取得処理・各イベントを参照

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 感染ファイル | 0 | 手札にあるとターン終了時にノイズ1枚を捨て札へ追加。 | `{"effects":[]}` |
| 2 | 感染ファイル | 0 | 手札にあるとターン終了時にノイズ1枚を捨て札へ追加。 | `{"effects":[]}` |

### 監視タグ（`surveillance_tag`）

呪い · コモン · 無所属。使用不能。 呪いの取得処理・各イベントを参照

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 監視タグ | 0 | 手札にある間、攻撃カードの直接ダメージ−2。 | `{"effects":[]}` |
| 2 | 監視タグ | 0 | 手札にある間、攻撃カードの直接ダメージ−2。 | `{"effects":[]}` |

### 権限喪失（`lost_privilege`）

呪い · コモン · 無所属。使用不能。 呪いの取得処理・各イベントを参照

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 権限喪失 | 0 | 手札にある間、FW獲得量−25%。 | `{"effects":[]}` |
| 2 | 権限喪失 | 0 | 手札にある間、FW獲得量−25%。 | `{"effects":[]}` |

### 暴走プロセス（`runaway_process`）

呪い · コモン · 無所属。使用不能。 呪いの取得処理・各イベントを参照

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 暴走プロセス | 0 | 引くたびにHP−2。 | `{"effects":[]}` |
| 2 | 暴走プロセス | 0 | 引くたびにHP−2。 | `{"effects":[]}` |

### 暗号化障害（`encryption_fault`）

呪い · コモン · 無所属。使用不能。 呪いの取得処理・各イベントを参照

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 暗号化障害 | 0 | 初期手札に優先して加わる。手札にある間、カードの効果で引く枚数−1。 | `{"effects":[]}` |
| 2 | 暗号化障害 | 0 | 初期手札に優先して加わる。手札にある間、カードの効果で引く枚数−1。 | `{"effects":[]}` |

### データ破壊（`data_destruction`）

呪い · コモン · 無所属。使用不能。 呪いの取得処理・各イベントを参照

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | データ破壊 | 0 | 手札にあるとターン終了時にHP−4。 | `{"effects":[]}` |
| 2 | データ破壊 | 0 | 手札にあるとターン終了時にHP−4。 | `{"effects":[]}` |

### ゼロデイ感染（`zero_day_infection`）

呪い · コモン · 無所属。使用不能。 呪いの取得処理・各イベントを参照

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | ゼロデイ感染 | 0 | 手札にあるとターン終了時に侵食+2。 | `{"effects":[]}` |
| 2 | ゼロデイ感染 | 0 | 手札にあるとターン終了時に侵食+2。 | `{"effects":[]}` |

### 浄化プロトコル（`purge_protocol`）

補助 · アンコモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 浄化プロトコル | 1 | 1枚引く＋デバフを2種類浄化(1種類ごとに1枚引く)。 | `{"effects":[{"type":"draw","amount":1},{"type":"cleanse","amount":2,"drawPer":1}]}` |
| 2 | 浄化プロトコル | 0 | 1枚引く＋デバフを2種類浄化(1種類ごとに1枚引く)。 | `{"effects":[{"type":"draw","amount":1},{"type":"cleanse","amount":2,"drawPer":1}]}` |
| 3 | 浄化プロトコル・緊急 / purge_protocol_fast | 0 | 2枚引く＋デバフを全部浄化(1種類ごとに1枚引く)。 | `{"effects":[{"type":"draw","amount":2},{"type":"cleanse","amount":9,"drawPer":1}]}` |
| 3 | 浄化プロトコル・堅牢 / purge_protocol_shield | 1 | 1枚引く＋デバフを全部浄化(1種類ごとにFW5)。 | `{"effects":[{"type":"draw","amount":1},{"type":"cleanse","amount":9,"blockPer":5}]}` |

### セキュリティパッチ（`security_patch`）

補助 · アンコモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | セキュリティパッチ | 1 | 次のデバフを1回防ぐ＋1枚引く。 | `{"effects":[{"type":"statusGuard","amount":1},{"type":"draw","amount":1}]}` |
| 2 | セキュリティパッチ | 1 | 次のデバフを2回防ぐ＋1枚引く。 | `{"effects":[{"type":"statusGuard","amount":2},{"type":"draw","amount":1}]}` |
| 3 | セキュリティパッチ・緊急 / security_patch_fast | 0 | 次のデバフを2回防ぐ＋次のカード−1EN。 | `{"effects":[{"type":"statusGuard","amount":2},{"type":"nextCardDiscount","amount":1}]}` |
| 3 | セキュリティパッチ・堅牢 / security_patch_shield | 1 | 次のデバフを2回防ぐ＋FW8。 | `{"effects":[{"type":"statusGuard","amount":2},{"type":"block","amount":8}]}` |

### 緊急再起動（`emergency_reboot`）

防御 · アンコモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 緊急再起動 | 1 | デバフを1種類浄化＋FW5。 | `{"effects":[{"type":"cleanse","amount":1},{"type":"block","amount":5}]}` |
| 2 | 緊急再起動 | 1 | デバフを2種類浄化＋FW7。 | `{"effects":[{"type":"cleanse","amount":2},{"type":"block","amount":7}]}` |
| 3 | 緊急再起動・緊急 / emergency_reboot_fast | 1 | デバフを2種類浄化＋FW6＋HP3回復。 | `{"effects":[{"type":"cleanse","amount":2},{"type":"block","amount":6},{"type":"heal","amount":3}]}` |
| 3 | 緊急再起動・堅牢 / emergency_reboot_shield | 1 | FW12＋次のデバフを1回防ぐ。 | `{"effects":[{"type":"block","amount":12},{"type":"statusGuard","amount":1}]}` |

### SSH辞書攻撃（`ssh_brute`）

攻撃 · コモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。 初期デッキ balanced、red_team、blue_team、thermal_ops。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | SSH辞書攻撃 | 1 | 6ダメージ。 | `{"effects":[{"type":"damage","amount":6,"target":"single"}]}` |
| 2 | SSH辞書攻撃 | 1 | 9ダメージ。 | `{"effects":[{"type":"damage","amount":9,"target":"single"}]}` |
| 3 | 総当たり連打 / ssh_rapid | 1 | 4ダメージを3回。 | `{"effects":[{"type":"damage","amount":4,"hits":3,"target":"single"}]}` |
| 3 | 認証突破 / ssh_breaker | 2 | 18ダメージ。 | `{"effects":[{"type":"damage","amount":18,"target":"single"}]}` |

### ファイアウォール（`firewall`）

防御 · コモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。 初期デッキ balanced、red_team、blue_team、thermal_ops。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | ファイアウォール | 1 | FW5。 | `{"effects":[{"type":"block","amount":5}]}` |
| 2 | ファイアウォール | 1 | FW8。 | `{"effects":[{"type":"block","amount":8}]}` |
| 3 | 多層防御 / fw_layered | 1 | FW12。 | `{"effects":[{"type":"block","amount":12}]}` |
| 3 | リバーストラップ / fw_trap | 1 | FW7＋次に受ける攻撃に5反撃。 | `{"effects":[{"type":"block","amount":7},{"type":"retaliate","amount":5}]}` |

### DDoSフラッド（`ddos`）

攻撃 · コモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | DDoSフラッド | 1 | 3ダメージを2回。 | `{"effects":[{"type":"damage","amount":3,"hits":2,"target":"single"}]}` |
| 2 | DDoSフラッド | 1 | 4ダメージを2回。 | `{"effects":[{"type":"damage","amount":4,"hits":2,"target":"single"}]}` |
| 3 | ボットネット / ddos_botnet | 2 | 敵全体に12ダメージ。 | `{"effects":[{"type":"damage","amount":12,"target":"all"}]}` |
| 3 | 過負荷 / ddos_overload | 1 | 3ダメージを3回＋ジャミング1T。 | `{"effects":[{"type":"damage","amount":3,"hits":3,"target":"single"},{"type":"jam","amount":1}]}` |

### ポートスキャン（`port_scan`）

補助 · コモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。 初期デッキ balanced、red_team、blue_team。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | ポートスキャン | 0 | 1枚引く。 | `{"effects":[{"type":"draw","amount":1}]}` |
| 2 | ポートスキャン | 0 | 2枚引く。 | `{"effects":[{"type":"draw","amount":2}]}` |
| 3 | 全ポート走査 / scan_full | 1 | 2枚引く＋帯域1回復。 | `{"effects":[{"type":"draw","amount":2},{"type":"energy","amount":1}]}` |
| 3 | 脆弱性特定 / scan_vuln | 1 | 次の攻撃＋8。 | `{"effects":[{"type":"nextAttackBonus","amount":8}]}` |

### セッションハイジャック（`session_hijack`）

攻撃 · アンコモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。 初期デッキ balanced。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | セッションハイジャック | 1 | 5ダメージ＋次のカード−1EN。 | `{"effects":[{"type":"damage","amount":5,"target":"single"},{"type":"nextCardDiscount","amount":1}]}` |
| 2 | セッションハイジャック | 1 | 7ダメージ＋次のカード−1EN。 | `{"effects":[{"type":"damage","amount":7,"target":"single"},{"type":"nextCardDiscount","amount":1}]}` |
| 3 | トークン窃取 / hijack_token | 1 | 8ダメージ＋HP3回復。 | `{"effects":[{"type":"damage","amount":8,"target":"single"},{"type":"heal","amount":3}]}` |
| 3 | 権限奪取 / hijack_priv | 1 | 6ダメージ＋1枚引く＋次のカード−1EN。 | `{"effects":[{"type":"damage","amount":6,"target":"single"},{"type":"draw","amount":1},{"type":"nextCardDiscount","amount":1}]}` |

### SQLインジェクション（`sql_injection`）

攻撃 · コモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。 初期デッキ red_team。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | SQLインジェクション | 1 | FW貫通5ダメージ。 | `{"effects":[{"type":"damage","amount":5,"target":"single","pierce":true}]}` |
| 2 | SQLインジェクション | 1 | FW貫通7＋脆弱2T。 | `{"effects":[{"type":"damage","amount":7,"target":"single","pierce":true},{"type":"vulnerable","amount":2}]}` |
| 3 | UNION抽出 / sqli_union | 1 | FW貫通5×2＋脆弱2T。 | `{"effects":[{"type":"damage","amount":5,"hits":2,"target":"single","pierce":true},{"type":"vulnerable","amount":2}]}` |
| 3 | ブラインドSQLi / sqli_blind | 1 | FW貫通6(状態異常ならさらに+5)＋脆弱2T。 | `{"effects":[{"type":"damage","amount":6,"target":"single","pierce":true},{"type":"bonusIfDebuffed","amount":5,"target":"single"},{"type":"vulnerable","amount":2}]}` |

### WAFルール適用（`waf_rule`）

防御 · コモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。 初期デッキ blue_team。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | WAFルール適用 | 1 | FW4＋1枚引く。 | `{"effects":[{"type":"block","amount":4},{"type":"draw","amount":1}]}` |
| 2 | WAFルール適用 | 1 | FW7＋1枚引く。 | `{"effects":[{"type":"block","amount":7},{"type":"draw","amount":1}]}` |
| 3 | 厳格フィルタ / waf_strict | 1 | FW10＋1枚引く。 | `{"effects":[{"type":"block","amount":10},{"type":"draw","amount":1}]}` |
| 3 | 許可リスト最適化 / waf_cache | 1 | FW6＋1枚引く＋次のカード−1EN。 | `{"effects":[{"type":"block","amount":6},{"type":"draw","amount":1},{"type":"nextCardDiscount","amount":1}]}` |

### ARPスプーフィング（`arp_spoof`）

攻撃 · アンコモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | ARPスプーフィング | 1 | 敵全体に4ダメージ＋次の攻撃+4。 | `{"effects":[{"type":"damage","amount":4,"target":"all"},{"type":"nextAttackBonus","amount":4}]}` |
| 2 | ARPスプーフィング | 1 | 敵全体に6ダメージ＋次の攻撃+5。 | `{"effects":[{"type":"damage","amount":6,"target":"all"},{"type":"nextAttackBonus","amount":5}]}` |
| 3 | 中間者攻撃 / arp_mitm | 1 | 敵全体に5ダメージ＋次の攻撃+6＋敵全体にジャミング1T。 | `{"effects":[{"type":"damage","amount":5,"target":"all"},{"type":"nextAttackBonus","amount":6},{"type":"jam","amount":1}]}` |
| 3 | ブロードキャスト嵐 / arp_storm | 2 | 敵全体に13ダメージ。 | `{"effects":[{"type":"damage","amount":13,"target":"all"}]}` |

### Pingスイープ（`ping_sweep`）

攻撃 · コモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | Pingスイープ | 1 | 4ダメージ＋1枚引く。 | `{"effects":[{"type":"damage","amount":4,"target":"single"},{"type":"draw","amount":1}]}` |
| 2 | Pingスイープ | 1 | 7ダメージ＋1枚引く。 | `{"effects":[{"type":"damage","amount":7,"target":"single"},{"type":"draw","amount":1}]}` |
| 3 | ICMPストーム / ping_flood | 1 | 敵全体8＋1枚引く。 | `{"effects":[{"type":"damage","amount":8,"target":"all"},{"type":"draw","amount":1}]}` |
| 3 | 経路追跡ロック / ping_tracer | 0 | 0EN・6ダメージ＋2枚引く。 | `{"effects":[{"type":"damage","amount":6,"target":"single"},{"type":"draw","amount":2}]}` |

### ディレクトリ遡上（`path_traversal`）

攻撃 · コモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | ディレクトリ遡上 | 1 | 敵FWを全て破壊＋4ダメージ。 | `{"effects":[{"type":"stripBlock","target":"single"},{"type":"damage","amount":4,"target":"single"}]}` |
| 2 | ディレクトリ遡上 | 1 | 敵FWを全て破壊＋7ダメージ。 | `{"effects":[{"type":"stripBlock","target":"single"},{"type":"damage","amount":7,"target":"single"}]}` |
| 3 | 設定ファイル直読 / path_etc | 1 | 敵FW全破壊＋11＋脆弱2T。 | `{"effects":[{"type":"stripBlock","target":"single"},{"type":"damage","amount":11,"target":"single"},{"type":"vulnerable","amount":2}]}` |
| 3 | 全階層アンロック / path_wide | 1 | 敵全体のFW全破壊＋全体8。 | `{"effects":[{"type":"stripBlock","target":"all"},{"type":"damage","amount":8,"target":"all"}]}` |

### パケット盗聴（`packet_sniff`）

補助 · コモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | パケット盗聴 | 1 | 1枚引く＋次のカード−1EN。 | `{"effects":[{"type":"draw","amount":1},{"type":"nextCardDiscount","amount":1}]}` |
| 2 | パケット盗聴 | 1 | 2枚引く＋次のカード−1EN。 | `{"effects":[{"type":"draw","amount":2},{"type":"nextCardDiscount","amount":1}]}` |
| 3 | ディープパケット解析 / sniff_deep | 0 | 0EN・2枚引く＋次カード−1EN。 | `{"effects":[{"type":"draw","amount":2},{"type":"nextCardDiscount","amount":1}]}` |
| 3 | 平文クレデンシャル奪取 / sniff_hijack | 1 | 2枚引く＋次カード−2EN＋次攻撃+4。 | `{"effects":[{"type":"draw","amount":2},{"type":"nextCardDiscount","amount":2},{"type":"nextAttackBonus","amount":4}]}` |

### OSコマンド注入（`cmd_inject`）

攻撃 · コモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。 初期デッキ thermal_ops。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | OSコマンド注入 | 1 | 4ダメージ(敵が状態異常ならさらに+6)。 | `{"effects":[{"type":"damage","amount":4,"target":"single"},{"type":"bonusIfDebuffed","amount":6,"target":"single"}]}` |
| 2 | OSコマンド注入 | 1 | 6ダメージ(状態異常ならさらに+9)。 | `{"effects":[{"type":"damage","amount":6,"target":"single"},{"type":"bonusIfDebuffed","amount":9,"target":"single"}]}` |
| 3 | リバースシェル奪取 / cmd_shell | 1 | 8ダメージ(状態異常ならさらに+14)。 | `{"effects":[{"type":"damage","amount":8,"target":"single"},{"type":"bonusIfDebuffed","amount":14,"target":"single"}]}` |
| 3 | パイプライン連鎖 / cmd_pipe | 1 | 敵全体6(状態異常の敵にはさらに+10)。 | `{"effects":[{"type":"damage","amount":6,"target":"all"},{"type":"bonusIfDebuffed","amount":10,"target":"all"}]}` |

### TLS1.3暗号防壁（`tls_shield`）

防御 · コモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。 初期デッキ blue_team。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | TLS1.3暗号防壁 | 2 | FW12。 | `{"effects":[{"type":"block","amount":12}]}` |
| 2 | TLS1.3暗号防壁 | 2 | FW16。 | `{"effects":[{"type":"block","amount":16}]}` |
| 3 | 相互証明書イージス / tls_mtls | 2 | FW24。 | `{"effects":[{"type":"block","amount":24}]}` |
| 3 | 完全前方秘匿カウンター / tls_pfs | 2 | FW16＋現在のFW値のダメージ。 | `{"effects":[{"type":"block","amount":16},{"type":"shieldBash","target":"single"}]}` |

### DNSキャッシュ汚染（`dns_spoof`）

補助 · コモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。 初期デッキ thermal_ops。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | DNSキャッシュ汚染 | 1 | 敵全体に脆弱2T＋1枚引く。 | `{"effects":[{"type":"vulnerable","amount":2},{"type":"draw","amount":1}]}` |
| 2 | DNSキャッシュ汚染 | 1 | 敵全体に脆弱3T＋1枚引く。 | `{"effects":[{"type":"vulnerable","amount":3},{"type":"draw","amount":1}]}` |
| 3 | ルートDNS掌握 / dns_poison | 0 | 0EN・全体脆弱2T＋ジャミング1T＋1枚引く。 | `{"effects":[{"type":"vulnerable","amount":2},{"type":"jam","amount":1},{"type":"draw","amount":1}]}` |
| 3 | シンクホール誘導 / dns_sinkhole | 1 | 全体脆弱3T＋次の攻撃+5＋1枚引く。 | `{"effects":[{"type":"vulnerable","amount":3},{"type":"nextAttackBonus","amount":5},{"type":"draw","amount":1}]}` |

### サンドボックス隔離（`sandbox_guard`）

防御 · コモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | サンドボックス隔離 | 1 | FW5＋全ノイズ消去(1枚につきFW+3)。 | `{"effects":[{"type":"block","amount":5},{"type":"purgeNoise","blockPerNoise":3}]}` |
| 2 | サンドボックス隔離 | 1 | FW8＋全ノイズ消去(1枚につきFW+4)。 | `{"effects":[{"type":"block","amount":8},{"type":"purgeNoise","blockPerNoise":4}]}` |
| 3 | 隔離検体逆噴射 / sb_detonate | 1 | FW8＋ノイズ消去1枚につきFW+4＆全体6ダメージ。 | `{"effects":[{"type":"block","amount":8},{"type":"purgeNoise","blockPerNoise":4,"damagePerNoise":6}]}` |
| 3 | 検体リバース解析 / sb_analyze | 1 | FW9＋1ドロー＋ノイズ1枚につきFW+4＆1ドロー。 | `{"effects":[{"type":"block","amount":9},{"type":"purgeNoise","blockPerNoise":4,"drawPerNoise":1},{"type":"draw","amount":1}]}` |

### 特権トークン失効（`privilege_reset`）

補助 · アンコモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 特権トークン失効 | 1 | 敵全体の攻撃強化を0に戻す＋FW6＋1枚引く。 | `{"effects":[{"type":"clearEnemyBuff","target":"all"},{"type":"block","amount":6},{"type":"draw","amount":1}]}` |
| 2 | 特権トークン失効 | 1 | 敵全体の攻撃強化を解除＋FW9＋1枚引く。 | `{"effects":[{"type":"clearEnemyBuff","target":"all"},{"type":"block","amount":9},{"type":"draw","amount":1}]}` |
| 3 | 強制アカウント凍結 / reset_lockdown | 1 | 敵バフ解除＋全体ジャム2T＋FW11＋1ドロー。 | `{"effects":[{"type":"clearEnemyBuff","target":"all"},{"type":"jam","amount":2},{"type":"block","amount":11},{"type":"draw","amount":1}]}` |
| 3 | 権限剥奪カウンター / reset_punish | 1 | 敵全体のバフ解除＋敵全体のFWを奪う＋FW8。 | `{"effects":[{"type":"clearEnemyBuff","target":"all"},{"type":"stripBlock","steal":true,"target":"all"},{"type":"block","amount":8}]}` |

### パスワードリスト攻撃（`credential_stuffing`）

攻撃 · コモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | パスワードリスト攻撃 | 1 | 4ダメージ＋先に攻撃カードを1枚以上使っていれば追加4。 | `{"effects":[{"type":"damage","amount":4,"hits":1,"target":"single","pierce":false},{"type":"bonusAfterAttacks","attacks":1,"amount":4,"target":"single"}]}` |
| 2 | パスワードリスト攻撃 | 1 | 5ダメージ＋先に攻撃カードを1枚以上使っていれば追加6。 | `{"effects":[{"type":"damage","amount":5,"hits":1,"target":"single","pierce":false},{"type":"bonusAfterAttacks","attacks":1,"amount":6,"target":"single"}]}` |
| 3 | リスト一斉照合 / stuffing_list | 1 | 3ダメージを2回＋先に攻撃カードを1枚以上使っていれば追加5。 | `{"effects":[{"type":"damage","amount":3,"hits":2,"target":"single","pierce":false},{"type":"bonusAfterAttacks","attacks":1,"amount":5,"target":"single"}]}` |
| 3 | 使い回し突破 / stuffing_reuse | 1 | 5ダメージ＋先に攻撃カードを1枚以上使っていれば追加6＋FW3。 | `{"effects":[{"type":"damage","amount":5,"hits":1,"target":"single","pierce":false},{"type":"bonusAfterAttacks","attacks":1,"amount":6,"target":"single"},{"type":"block","amount":3}]}` |

### フィッシングメール（`phishing_mail`）

攻撃 · コモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | フィッシングメール | 1 | 4ダメージ＋ジャミング1T。 | `{"effects":[{"type":"damage","amount":4,"hits":1,"target":"single","pierce":false},{"type":"jam","amount":1}]}` |
| 2 | フィッシングメール | 1 | 6ダメージ＋ジャミング1T。 | `{"effects":[{"type":"damage","amount":6,"hits":1,"target":"single","pierce":false},{"type":"jam","amount":1}]}` |
| 3 | スピアフィッシング / spear_phishing | 1 | 8ダメージ＋ジャミング2T。 | `{"effects":[{"type":"damage","amount":8,"hits":1,"target":"single","pierce":false},{"type":"jam","amount":2}]}` |
| 3 | 大量配信キット / phishing_kit | 1 | 敵全体に3ダメージ＋敵全体にジャミング1T。 | `{"effects":[{"type":"damage","amount":3,"hits":1,"target":"all","pierce":false},{"type":"jam","amount":1}]}` |

### ログ監視（`log_monitor`）

防御 · コモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | ログ監視 | 1 | FW5＋次のターン開始時に1枚引く。 | `{"effects":[{"type":"block","amount":5},{"type":"nextTurn","draw":1}]}` |
| 2 | ログ監視 | 1 | FW7＋次のターン開始時に1枚引く。 | `{"effects":[{"type":"block","amount":7},{"type":"nextTurn","draw":1}]}` |
| 3 | SIEM相関分析 / siem_alert | 1 | FW5＋次のターン開始時に2枚引く。 | `{"effects":[{"type":"block","amount":5},{"type":"nextTurn","draw":2}]}` |
| 3 | 長期ログ保管 / log_retention | 1 | FW6＋次のターン開始時にFW4と1枚引く。 | `{"effects":[{"type":"block","amount":6},{"type":"nextTurn","block":4,"draw":1}]}` |

### VPNトンネル（`vpn_tunnel`）

防御 · コモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | VPNトンネル | 1 | FW4＋次のカード−1EN。 | `{"effects":[{"type":"block","amount":4},{"type":"nextCardDiscount","amount":1}]}` |
| 2 | VPNトンネル | 1 | FW6＋次のカード−1EN。 | `{"effects":[{"type":"block","amount":6},{"type":"nextCardDiscount","amount":1}]}` |
| 3 | スプリットトンネル / vpn_split | 1 | FW4＋次のカード−1EN＋1枚引く。 | `{"effects":[{"type":"block","amount":4},{"type":"nextCardDiscount","amount":1},{"type":"draw","amount":1}]}` |
| 3 | キルスイッチ / vpn_killswitch | 1 | FW8＋次のデバフを1回防ぐ。 | `{"effects":[{"type":"block","amount":8},{"type":"statusGuard","amount":1}]}` |

### バックアップ復旧（`backup_recovery`）

防御 · コモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | バックアップ復旧 | 1 | FW4＋HP2回復。 | `{"effects":[{"type":"block","amount":4},{"type":"heal","amount":2}]}` |
| 2 | バックアップ復旧 | 1 | FW6＋HP3回復。 | `{"effects":[{"type":"block","amount":6},{"type":"heal","amount":3}]}` |
| 3 | 差分バックアップ / backup_incremental | 1 | FW5＋HP3回復＋1枚引く。 | `{"effects":[{"type":"block","amount":5},{"type":"heal","amount":3},{"type":"draw","amount":1}]}` |
| 3 | オフライン保管 / backup_offline | 1 | FW6＋HP2回復＋次のターン開始時にFW5。 | `{"effects":[{"type":"block","amount":6},{"type":"heal","amount":2},{"type":"nextTurn","block":5}]}` |

### キーロガー（`keylogger`）

補助 · コモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | キーロガー | 1 | 次の攻撃+3＋1枚引く。 | `{"effects":[{"type":"nextAttackBonus","amount":3},{"type":"draw","amount":1}]}` |
| 2 | キーロガー | 1 | 次の攻撃+5＋1枚引く。 | `{"effects":[{"type":"nextAttackBonus","amount":5},{"type":"draw","amount":1}]}` |
| 3 | 入力全記録 / keylog_capture | 1 | 次の攻撃+4＋2枚引く。 | `{"effects":[{"type":"nextAttackBonus","amount":4},{"type":"draw","amount":2}]}` |
| 3 | 常駐型ロガー / keylog_resident | 1 | 毎ターン攻撃+2。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnAttackBonus","amount":2}],"exhaust":true}` |

### 侵入検知アラート（`ids_alert`）

防御 · コモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 侵入検知アラート | 1 | FW5＋敵1体の攻撃強化を解除。 | `{"effects":[{"type":"block","amount":5},{"type":"clearEnemyBuff","target":"single"}]}` |
| 2 | 侵入検知アラート | 1 | FW7＋敵1体の攻撃強化を解除。 | `{"effects":[{"type":"block","amount":7},{"type":"clearEnemyBuff","target":"single"}]}` |
| 3 | 自動遮断 / ids_autoblock | 1 | FW6＋敵1体の攻撃強化を解除＋ジャミング1T。 | `{"effects":[{"type":"block","amount":6},{"type":"clearEnemyBuff","target":"single"},{"type":"jam","amount":1}]}` |
| 3 | センサー網 / ids_sensor_grid | 1 | FW6＋敵全体の攻撃強化を解除。 | `{"effects":[{"type":"block","amount":6},{"type":"clearEnemyBuff","target":"all"}]}` |

### パスワードスプレー（`password_spray`）

攻撃 · コモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | パスワードスプレー | 1 | 敵全体に2ダメージ＋敵全体に脆弱1T。 | `{"effects":[{"type":"damage","amount":2,"hits":1,"target":"all","pierce":false},{"type":"vulnerable","amount":1}]}` |
| 2 | パスワードスプレー | 1 | 敵全体に3ダメージ＋敵全体に脆弱1T。 | `{"effects":[{"type":"damage","amount":3,"hits":1,"target":"all","pierce":false},{"type":"vulnerable","amount":1}]}` |
| 3 | 低速スプレー / spray_slow | 1 | 敵全体に3ダメージ＋敵全体に脆弱2T。 | `{"effects":[{"type":"damage","amount":3,"hits":1,"target":"all","pierce":false},{"type":"vulnerable","amount":2}]}` |
| 3 | 全アカウント試行 / spray_wide | 1 | 敵全体に2ダメージを2回＋敵全体に脆弱1T。 | `{"effects":[{"type":"damage","amount":2,"hits":2,"target":"all","pierce":false},{"type":"vulnerable","amount":1}]}` |

### バッファオーバーフロー（`buffer_overflow`）

攻撃 · コモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | バッファオーバーフロー | 1 | 4ダメージ(HP半分以下の敵にはさらに+6)。 | `{"effects":[{"type":"damage","amount":4,"hits":1,"target":"single","pierce":false},{"type":"executeDamage","amount":6,"target":"single","pierce":false}]}` |
| 2 | バッファオーバーフロー | 1 | 6ダメージ(HP半分以下の敵にはさらに+8)。 | `{"effects":[{"type":"damage","amount":6,"hits":1,"target":"single","pierce":false},{"type":"executeDamage","amount":8,"target":"single","pierce":false}]}` |
| 3 | ROPチェーン / overflow_rop | 1 | FW貫通5ダメージ(HP半分以下の敵にはさらに+8)。 | `{"effects":[{"type":"damage","amount":5,"hits":1,"target":"single","pierce":true},{"type":"executeDamage","amount":8,"target":"single","pierce":false}]}` |
| 3 | ヒープ破壊 / overflow_heap | 1 | 3ダメージを2回(HP半分以下の敵にはさらに+5)。 | `{"effects":[{"type":"damage","amount":3,"hits":2,"target":"single","pierce":false},{"type":"executeDamage","amount":5,"target":"single","pierce":false}]}` |

### プロキシ中継（`proxy_relay`）

防御 · コモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | プロキシ中継 | 1 | FW3＋敵のFWを奪い取る。 | `{"effects":[{"type":"block","amount":3},{"type":"stripBlock","steal":true,"target":"single"}]}` |
| 2 | プロキシ中継 | 1 | FW5＋敵のFWを奪い取る。 | `{"effects":[{"type":"block","amount":5},{"type":"stripBlock","steal":true,"target":"single"}]}` |
| 3 | リバースプロキシ / proxy_reverse | 1 | FW5＋敵全体のFWを奪い取る。 | `{"effects":[{"type":"block","amount":5},{"type":"stripBlock","steal":true,"target":"all"}]}` |
| 3 | キャッシュ中継 / proxy_cache | 1 | FW5＋敵のFWを奪い取る＋1枚引く。 | `{"effects":[{"type":"block","amount":5},{"type":"stripBlock","steal":true,"target":"single"},{"type":"draw","amount":1}]}` |

### エクスプロイトDB検索（`exploit_db`）

補助 · アンコモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | エクスプロイトDB検索 | 1 | 次の攻撃カードを2回発動。 | `{"effects":[{"type":"repeatNextAttack"}]}` |
| 2 | エクスプロイトDB検索 | 1 | 次の攻撃カードを2回発動＋1枚引く。 | `{"effects":[{"type":"repeatNextAttack"},{"type":"draw","amount":1}]}` |
| 3 | PoC即時実行 / exploit_poc | 0 | 次の攻撃カードを2回発動。 | `{"effects":[{"type":"repeatNextAttack"}]}` |
| 3 | エクスプロイト武器化 / exploit_weaponize | 1 | 次の攻撃カードを2回発動＋次の攻撃+3。 | `{"effects":[{"type":"repeatNextAttack"},{"type":"nextAttackBonus","amount":3}]}` |

### インシデント対応（`incident_response`）

防御 · アンコモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | インシデント対応 | 1 | HP4回復＋デバフを1種類浄化。 | `{"effects":[{"type":"heal","amount":4},{"type":"cleanse","amount":1}]}` |
| 2 | インシデント対応 | 1 | HP6回復＋デバフを1種類浄化。 | `{"effects":[{"type":"heal","amount":6},{"type":"cleanse","amount":1}]}` |
| 3 | フォレンジック調査 / ir_forensics | 1 | HP4回復＋デバフを2種類浄化(1種類ごとに1枚引く)。 | `{"effects":[{"type":"heal","amount":4},{"type":"cleanse","amount":2,"drawPer":1}]}` |
| 3 | 被害の封じ込め / ir_containment | 1 | HP4回復＋FW8。 | `{"effects":[{"type":"heal","amount":4},{"type":"block","amount":8}]}` |

### ゼロクリック攻撃（`zero_click`）

攻撃 · アンコモン · 共通。同じカード個体を1ターンに1回まで。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | ゼロクリック攻撃 | 0 | FW貫通4ダメージ。1ターン1回。 | `{"effects":[{"type":"damage","amount":4,"hits":1,"target":"single","pierce":true}]}` |
| 2 | ゼロクリック攻撃 | 0 | FW貫通6ダメージ。1ターン1回。 | `{"effects":[{"type":"damage","amount":6,"hits":1,"target":"single","pierce":true}]}` |
| 3 | 連鎖侵入 / zero_click_chain | 0 | FW貫通4ダメージ＋1枚引く。1ターン1回。 | `{"effects":[{"type":"damage","amount":4,"hits":1,"target":"single","pierce":true},{"type":"draw","amount":1}]}` |
| 3 | 無通知実行 / zero_click_silent | 0 | FW貫通4ダメージ＋脆弱1T。1ターン1回。 | `{"effects":[{"type":"damage","amount":4,"hits":1,"target":"single","pierce":true},{"type":"vulnerable","amount":1}]}` |

### ラテラルムーブメント（`lateral_move`）

攻撃 · アンコモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | ラテラルムーブメント | 1 | 敵全体に3ダメージ＋対象にさらに+3。 | `{"effects":[{"type":"damage","amount":3,"hits":1,"target":"all","pierce":false},{"type":"damage","amount":3,"hits":1,"target":"single","pierce":false}]}` |
| 2 | ラテラルムーブメント | 1 | 敵全体に4ダメージ＋対象にさらに+4。 | `{"effects":[{"type":"damage","amount":4,"hits":1,"target":"all","pierce":false},{"type":"damage","amount":4,"hits":1,"target":"single","pierce":false}]}` |
| 3 | 踏み台侵入 / lateral_pivot | 1 | 敵全体に3ダメージ＋対象にさらに+6＋1枚引く。 | `{"effects":[{"type":"damage","amount":3,"hits":1,"target":"all","pierce":false},{"type":"damage","amount":6,"hits":1,"target":"single","pierce":false},{"type":"draw","amount":1}]}` |
| 3 | 自己伝播 / lateral_worm | 1 | 敵全体に3ダメージを2回。 | `{"effects":[{"type":"damage","amount":3,"hits":2,"target":"all","pierce":false}]}` |

### 脅威ハンティング（`threat_hunt`）

補助 · アンコモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 脅威ハンティング | 1 | 2枚引く＋次のターン開始時に1枚引く。 | `{"effects":[{"type":"draw","amount":2},{"type":"nextTurn","draw":1}]}` |
| 2 | 脅威ハンティング | 1 | 3枚引く＋次のターン開始時に1枚引く。 | `{"effects":[{"type":"draw","amount":3},{"type":"nextTurn","draw":1}]}` |
| 3 | 仮説検証 / hunt_hypothesis | 1 | 2枚引く＋次の攻撃+5。 | `{"effects":[{"type":"draw","amount":2},{"type":"nextAttackBonus","amount":5}]}` |
| 3 | 全端末調査 / hunt_sweep | 1 | 2枚引く＋敵全体に脆弱1T。 | `{"effects":[{"type":"draw","amount":2},{"type":"vulnerable","amount":1}]}` |

### クリプトジャッキング（`cryptojack`）

補助 · アンコモン · 共通。同じカード個体を1ターンに1回まで。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | クリプトジャッキング | 1 | 次のターン開始時に帯域+2。1ターン1回。 | `{"effects":[{"type":"nextTurn","energy":2}]}` |
| 2 | クリプトジャッキング | 1 | 1枚引く＋次のターン開始時に帯域+2。1ターン1回。 | `{"effects":[{"type":"draw","amount":1},{"type":"nextTurn","energy":2}]}` |
| 3 | マイニングプール / cryptojack_pool | 0 | 次のターン開始時に帯域+1と1枚引く。1ターン1回。 | `{"effects":[{"type":"nextTurn","energy":1,"draw":1}]}` |
| 3 | 大規模採掘 / cryptojack_farm | 1 | 次のターン開始時に帯域+2と2枚引く。1ターン1回。 | `{"effects":[{"type":"nextTurn","energy":2,"draw":2}]}` |

### ルートキット（`rootkit`）

補助 · アンコモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | ルートキット | 2 | 毎ターンドロー+1。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnDraw","amount":1}],"exhaust":true}` |
| 2 | ルートキット | 1 | 毎ターンドロー+1。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnDraw","amount":1}],"exhaust":true}` |
| 3 | カーネル常駐 / rootkit_kernel | 1 | 毎ターンドロー+1＋FW6。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnDraw","amount":1},{"type":"block","amount":6}],"exhaust":true}` |
| 3 | ブートキット / rootkit_bootkit | 1 | 毎ターンドロー+1＋次の攻撃+5。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnDraw","amount":1},{"type":"nextAttackBonus","amount":5}],"exhaust":true}` |

### バグバウンティ（`bug_bounty`）

補助 · アンコモン · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | バグバウンティ | 1 | 敵1体に脆弱2T＋次の攻撃+3。 | `{"effects":[{"type":"targetVulnerable","amount":2},{"type":"nextAttackBonus","amount":3}]}` |
| 2 | バグバウンティ | 1 | 敵1体に脆弱2T＋次の攻撃+5。 | `{"effects":[{"type":"targetVulnerable","amount":2},{"type":"nextAttackBonus","amount":5}]}` |
| 3 | 優先度判定 / bounty_triage | 1 | 敵1体に脆弱2T＋次の攻撃+4＋1枚引く。 | `{"effects":[{"type":"targetVulnerable","amount":2},{"type":"nextAttackBonus","amount":4},{"type":"draw","amount":1}]}` |
| 3 | 殿堂入り報告 / bounty_hall | 1 | 敵全体に脆弱2T＋次の攻撃+4。 | `{"effects":[{"type":"vulnerable","amount":2},{"type":"nextAttackBonus","amount":4}]}` |

### APT長期潜伏（`apt_campaign`）

補助 · レア · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | APT長期潜伏 | 2 | 毎ターンドロー+1＋毎ターン攻撃+2。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnDraw","amount":1},{"type":"persistent","stat":"turnAttackBonus","amount":2}],"exhaust":true}` |
| 2 | APT長期潜伏 | 1 | 毎ターンドロー+1＋毎ターン攻撃+2。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnDraw","amount":1},{"type":"persistent","stat":"turnAttackBonus","amount":2}],"exhaust":true}` |
| 3 | 休眠潜伏 / apt_dormant | 1 | 毎ターンドロー+1＋毎ターンFW+3。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnDraw","amount":1},{"type":"persistent","stat":"turnBlock","amount":3}],"exhaust":true}` |
| 3 | 情報持ち出し / apt_exfil | 1 | 毎ターン攻撃+4。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnAttackBonus","amount":4}],"exhaust":true}` |
| 3 | 多段C2 / apt_c2 | 1 | 毎ターン攻撃+2＋毎ターン反撃+3。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnAttackBonus","amount":2},{"type":"persistent","stat":"turnRetaliate","amount":3}],"exhaust":true}` |

### ゼロトラスト移行（`zero_trust`）

防御 · レア · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | ゼロトラスト移行 | 2 | FW10＋次のデバフを2回防ぐ＋次のターン開始時にFW5。 | `{"effects":[{"type":"block","amount":10},{"type":"statusGuard","amount":2},{"type":"nextTurn","block":5}]}` |
| 2 | ゼロトラスト移行 | 2 | FW14＋次のデバフを2回防ぐ＋次のターン開始時にFW6。 | `{"effects":[{"type":"block","amount":14},{"type":"statusGuard","amount":2},{"type":"nextTurn","block":6}]}` |
| 3 | マイクロセグメント / zt_microseg | 2 | FW10＋敵全体にジャミング1T＋次のデバフを2回防ぐ。 | `{"effects":[{"type":"block","amount":10},{"type":"jam","amount":1},{"type":"statusGuard","amount":2}]}` |
| 3 | 継続的検証 / zt_continuous | 2 | FW8＋次のターン開始時にFW8と1枚引く。 | `{"effects":[{"type":"block","amount":8},{"type":"nextTurn","block":8,"draw":1}]}` |
| 3 | 最小権限 / zt_least | 1 | FW9＋次のデバフを1回防ぐ。 | `{"effects":[{"type":"block","amount":9},{"type":"statusGuard","amount":1}]}` |

### ワーム化エクスプロイト（`wormable_exploit`）

攻撃 · レア · 共通。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | ワーム化エクスプロイト | 2 | 敵全体にFW貫通6ダメージ(HP半分以下の敵にはさらに+6)。 | `{"effects":[{"type":"damage","amount":6,"hits":1,"target":"all","pierce":true},{"type":"executeDamage","amount":6,"target":"all","pierce":false}]}` |
| 2 | ワーム化エクスプロイト | 2 | 敵全体にFW貫通8ダメージ(HP半分以下の敵にはさらに+8)。 | `{"effects":[{"type":"damage","amount":8,"hits":1,"target":"all","pierce":true},{"type":"executeDamage","amount":8,"target":"all","pierce":false}]}` |
| 3 | 永続感染 / worm_eternal | 2 | 敵全体にFW貫通7ダメージを2回。 | `{"effects":[{"type":"damage","amount":7,"hits":2,"target":"all","pierce":true}]}` |
| 3 | 標的型変異 / worm_targeted | 2 | FW貫通16ダメージ(HP半分以下の敵にはさらに+12)。 | `{"effects":[{"type":"damage","amount":16,"hits":1,"target":"single","pierce":true},{"type":"executeDamage","amount":12,"target":"single","pierce":false}]}` |
| 3 | 潜伏型 / worm_silent | 1 | 敵全体にFW貫通5ダメージ(HP半分以下の敵にはさらに+6)＋1枚引く。 | `{"effects":[{"type":"damage","amount":5,"hits":1,"target":"all","pierce":true},{"type":"executeDamage","amount":6,"target":"all","pierce":false},{"type":"draw","amount":1}]}` |

### スクリプト自動化（`script_auto`）

補助 · アンコモン · 標準専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | スクリプト自動化 | 1 | 次の攻撃＋3。 | `{"effects":[{"type":"nextAttackBonus","amount":3}]}` |
| 2 | スクリプト自動化 | 1 | 次の攻撃＋5。 | `{"effects":[{"type":"nextAttackBonus","amount":5}]}` |
| 3 | 並列実行 / auto_parallel | 1 | 次の攻撃カードを2回発動。 | `{"effects":[{"type":"repeatNextAttack"}]}` |
| 3 | マクロ化 / auto_macro | 0 | 1枚引く＋次のカード−1EN。 | `{"effects":[{"type":"draw","amount":1},{"type":"nextCardDiscount","amount":1}]}` |

### ハニーポット展開（`honeypot`）

防御 · アンコモン · ブルー専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。 初期デッキ blue_team。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | ハニーポット展開 | 1 | FW5＋反撃4。 | `{"effects":[{"type":"block","amount":5},{"type":"retaliate","amount":4}]}` |
| 2 | ハニーポット展開 | 1 | FW7＋反撃6。 | `{"effects":[{"type":"block","amount":7},{"type":"retaliate","amount":6}]}` |
| 3 | ミラー罠 / honey_mirror | 1 | FW9＋反撃9。 | `{"effects":[{"type":"block","amount":9},{"type":"retaliate","amount":9}]}` |
| 3 | タールピット / honey_tar | 1 | FW6＋反撃4＋敵1体にジャミング1T。 | `{"effects":[{"type":"block","amount":6},{"type":"retaliate","amount":4},{"type":"targetJam","amount":1}]}` |

### ゼロデイ攻撃（`zero_day`）

攻撃 · レア · レッド専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | ゼロデイ攻撃 | 2 | FW貫通14ダメージ。 | `{"effects":[{"type":"damage","amount":14,"target":"single","pierce":true}]}` |
| 2 | ゼロデイ攻撃 | 2 | FW貫通20ダメージ。 | `{"effects":[{"type":"damage","amount":20,"target":"single","pierce":true}]}` |
| 3 | RCE特化型 / zd_rce | 2 | FW貫通28ダメージ。 | `{"effects":[{"type":"damage","amount":28,"target":"single","pierce":true}]}` |
| 3 | ワーム拡散 / zd_worm | 2 | 敵全体にFW貫通18ダメージ。 | `{"effects":[{"type":"damage","amount":18,"target":"all","pierce":true}]}` |
| 3 | エクスプロイト連鎖 / zd_chain | 0 | 0EN・FW貫通14＋2枚引く。 | `{"effects":[{"type":"damage","amount":14,"target":"single","pierce":true},{"type":"draw","amount":2}]}` |

### バックドア常駐（`backdoor`）

補助 · レア · 標準専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | バックドア常駐 | 2 | 戦闘中、毎ターンFW+3。戦闘中1回。 | `{"exhaust":true,"effects":[{"type":"persistent","stat":"turnBlock","amount":3}]}` |
| 2 | バックドア常駐 | 1 | 戦闘中、毎ターンFW+4。戦闘中1回。 | `{"exhaust":true,"effects":[{"type":"persistent","stat":"turnBlock","amount":4}]}` |
| 3 | Root権限常駐 / bd_root | 1 | 毎ターン帯域+1＋1枚引く。戦闘中1回。 | `{"exhaust":true,"effects":[{"type":"persistent","stat":"turnEnergy","amount":1},{"type":"draw","amount":1}]}` |
| 3 | C2ビーコン / bd_beacon | 1 | 毎ターン「次の攻撃+4」＆ドロー+1。戦闘中1回。 | `{"exhaust":true,"effects":[{"type":"persistent","stat":"turnAttackBonus","amount":4},{"type":"persistent","stat":"turnDraw","amount":1}]}` |
| 3 | ステルス防壁 / bd_cloak | 1 | 戦闘中、毎ターンFW+6。戦闘中1回。 | `{"exhaust":true,"effects":[{"type":"persistent","stat":"turnBlock","amount":6}]}` |

### SYNクッキー防御（`syn_ack_shield`）

防御 · コモン · ブルー専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | SYNクッキー防御 | 1 | FW4＋次の攻撃+2。 | `{"effects":[{"type":"block","amount":4},{"type":"nextAttackBonus","amount":2}]}` |
| 2 | SYNクッキー防御 | 1 | FW7＋次の攻撃+3。 | `{"effects":[{"type":"block","amount":7},{"type":"nextAttackBonus","amount":3}]}` |
| 3 | コネクション防壁 / syn_guard | 1 | FW11＋次の攻撃+4。 | `{"effects":[{"type":"block","amount":11},{"type":"nextAttackBonus","amount":4}]}` |
| 3 | ACKリフレクト / syn_counter | 1 | FW7＋次攻撃+6＋反撃4。 | `{"effects":[{"type":"block","amount":7},{"type":"nextAttackBonus","amount":6},{"type":"retaliate","amount":4}]}` |

### 反射型XSS（`xss_reflect`）

攻撃 · コモン · ブルー専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 反射型XSS | 1 | 5ダメージ＋反撃4。 | `{"effects":[{"type":"damage","amount":5,"target":"single"},{"type":"retaliate","amount":4}]}` |
| 2 | 反射型XSS | 1 | 8ダメージ＋反撃6。 | `{"effects":[{"type":"damage","amount":8,"target":"single"},{"type":"retaliate","amount":6}]}` |
| 3 | 格納型XSS罠 / xss_stored | 1 | 10ダメージ＋反撃9。 | `{"effects":[{"type":"damage","amount":10,"target":"single"},{"type":"retaliate","amount":9}]}` |
| 3 | DOM汚染連鎖 / xss_dom | 1 | 敵全体8＋反撃6＋ジャミング1T。 | `{"effects":[{"type":"damage","amount":8,"target":"all"},{"type":"retaliate","amount":6},{"type":"jam","amount":1}]}` |

### ログ改ざん消去（`log_tamper`）

防御 · コモン · 標準専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | ログ改ざん消去 | 0 | 0EN・FW4。 | `{"effects":[{"type":"block","amount":4}]}` |
| 2 | ログ改ざん消去 | 0 | 0EN・FW7。 | `{"effects":[{"type":"block","amount":7}]}` |
| 3 | 完全ステルス化 / log_ghost | 0 | 0EN・FW10＋1枚引く。 | `{"effects":[{"type":"block","amount":10},{"type":"draw","amount":1}]}` |
| 3 | ノイズ洗浄防壁 / log_purge | 0 | 0EN・FW6＋全ノイズ消去(1枚ごとFW+5・1ドロー)。 | `{"effects":[{"type":"block","amount":6},{"type":"purgeNoise","blockPerNoise":5,"drawPerNoise":1}]}` |

### CSRF偽装要求（`csrf_forge`）

攻撃 · コモン · ブルー専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | CSRF偽装要求 | 1 | 敵のFWを奪い取る＋3ダメージ。 | `{"effects":[{"type":"stripBlock","steal":true,"target":"single"},{"type":"damage","amount":3,"target":"single"}]}` |
| 2 | CSRF偽装要求 | 1 | 敵のFWを奪い取る＋6ダメージ。 | `{"effects":[{"type":"stripBlock","steal":true,"target":"single"},{"type":"damage","amount":6,"target":"single"}]}` |
| 3 | 管理者権限乗っ取り / csrf_admin | 1 | 敵FWを奪い取る＋10ダメージ。 | `{"effects":[{"type":"stripBlock","steal":true,"target":"single"},{"type":"damage","amount":10,"target":"single"}]}` |
| 3 | 一斉リクエスト偽造 / csrf_mass | 1 | 敵全体のFWを奪い取る＋全体6。 | `{"effects":[{"type":"stripBlock","steal":true,"target":"all"},{"type":"damage","amount":6,"target":"all"}]}` |

### CPU熱暴走（`thermal_spike`）

攻撃 · コモン · ウイルス工作員専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。 初期デッキ thermal_ops。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | CPU熱暴走 | 1 | 3ダメージ＋ウイルス3。 | `{"effects":[{"type":"damage","amount":3,"target":"single"},{"type":"burn","amount":3}]}` |
| 2 | CPU熱暴走 | 1 | 5ダメージ＋ウイルス5。 | `{"effects":[{"type":"damage","amount":5,"target":"single"},{"type":"burn","amount":5}]}` |
| 3 | シリコン融解 / thermal_melt | 1 | 6ダメージ＋ウイルス8。 | `{"effects":[{"type":"damage","amount":6,"target":"single"},{"type":"burn","amount":8}]}` |
| 3 | クロック爆縮 / thermal_burst | 1 | ウイルス4を付与し、すぐウイルスダメージを発動。 | `{"effects":[{"type":"burn","amount":4},{"type":"triggerBurn","multiplier":1,"target":"single"}]}` |

### レートリミット制御（`rate_limit`）

防御 · コモン · ブルー専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | レートリミット制御 | 1 | FW4＋敵全体にジャミング1T。 | `{"effects":[{"type":"block","amount":4},{"type":"jam","amount":1}]}` |
| 2 | レートリミット制御 | 1 | FW7＋敵全体にジャミング1T。 | `{"effects":[{"type":"block","amount":7},{"type":"jam","amount":1}]}` |
| 3 | 帯域スロットリング / rate_throttle | 1 | FW10＋敵全体にジャミング2T。 | `{"effects":[{"type":"block","amount":10},{"type":"jam","amount":2}]}` |
| 3 | Nullルート廃棄 / rate_blackhole | 1 | FW7＋全体ジャミング2T＋敵の攻撃強化を解除。 | `{"effects":[{"type":"block","amount":7},{"type":"jam","amount":2},{"type":"clearEnemyBuff","target":"all"}]}` |

### ファジング連打（`fuzz_probe`）

攻撃 · コモン · レッド専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。 初期デッキ red_team。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | ファジング連打 | 1 | 2ダメージを3回。 | `{"effects":[{"type":"damage","amount":2,"hits":3,"target":"single"}]}` |
| 2 | ファジング連打 | 1 | 3ダメージを3回。 | `{"effects":[{"type":"damage","amount":3,"hits":3,"target":"single"}]}` |
| 3 | カバレッジ誘導連撃 / fuzz_guided | 1 | 3ダメージを4回。 | `{"effects":[{"type":"damage","amount":3,"hits":4,"target":"single"}]}` |
| 3 | メモリ破壊クラッシュ / fuzz_crash | 1 | 3ダメージ×3回＋脆弱2T。 | `{"effects":[{"type":"damage","amount":3,"hits":3,"target":"single"},{"type":"vulnerable","amount":2}]}` |

### FWカウンター衝撃波（`shield_slam`）

攻撃 · アンコモン · ブルー専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。 初期デッキ blue_team。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | FWカウンター衝撃波 | 1 | FW3を得て、現在のFWの半分のダメージ。 | `{"effects":[{"type":"block","amount":3},{"type":"shieldBash","multiplier":0.5,"target":"single"}]}` |
| 2 | FWカウンター衝撃波 | 1 | FW6を得て、現在のFWの半分のダメージ。 | `{"effects":[{"type":"block","amount":6},{"type":"shieldBash","multiplier":0.5,"target":"single"}]}` |
| 3 | 重装甲パイルバンカー / slam_overdrive | 1 | FW6＋FWをすべて使い、その2.5倍のダメージ(最大40)。 | `{"effects":[{"type":"block","amount":6},{"type":"shieldBash","multiplier":2.5,"cap":40,"target":"single","consume":true}]}` |
| 3 | 全方位防壁放出 / slam_quake | 1 | FW5＋敵全体に現在のFW値のダメージ(FWは残る)。 | `{"effects":[{"type":"block","amount":5},{"type":"shieldBash","target":"all"}]}` |

### サーマル起爆剤（`burn_detonate`）

攻撃 · アンコモン · ウイルス工作員専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。 初期デッキ thermal_ops。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | サーマル起爆剤 | 1 | 4ダメージ＋ウイルス2＋ウイルスを即時発動。 | `{"effects":[{"type":"damage","amount":4,"target":"single"},{"type":"burn","amount":2},{"type":"triggerBurn","target":"single"}]}` |
| 2 | サーマル起爆剤 | 1 | 6ダメージ＋ウイルス3＋ウイルスを即時発動。 | `{"effects":[{"type":"damage","amount":6,"target":"single"},{"type":"burn","amount":3},{"type":"triggerBurn","target":"single"}]}` |
| 3 | 連鎖メルトダウン / det_double | 1 | ウイルス4を足し、ウイルスの2倍ダメージを即時発動。 | `{"effects":[{"type":"burn","amount":4},{"type":"triggerBurn","multiplier":2,"target":"single"}]}` |
| 3 | 全域フラッシュオーバー / det_all | 1 | 敵全体6＋全体のウイルス×1.5倍を即時発動。 | `{"effects":[{"type":"damage","amount":6,"target":"all"},{"type":"triggerBurn","multiplier":1.5,"target":"all"}]}` |

### 手札同期バースト（`packet_burst`）

攻撃 · アンコモン · 標準専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 手札同期バースト | 1 | 4＋残り手札枚数×2ダメージ。 | `{"effects":[{"type":"damage","amount":4,"target":"single"},{"type":"handScaleDamage","perCard":2,"target":"single"}]}` |
| 2 | 手札同期バースト | 1 | 5＋残り手札枚数×3ダメージ。 | `{"effects":[{"type":"damage","amount":5,"target":"single"},{"type":"handScaleDamage","perCard":3,"target":"single"}]}` |
| 3 | バッファ充填砲 / burst_load | 1 | 2枚引いてから、6＋残り手札×2ダメージ。 | `{"effects":[{"type":"draw","amount":2},{"type":"damage","amount":6,"target":"single"},{"type":"handScaleDamage","perCard":2,"target":"single"}]}` |
| 3 | マルチキャスト弾幕 / burst_scatter | 1 | 敵全体に5＋残り手札×3ダメージ。 | `{"effects":[{"type":"damage","amount":5,"target":"all"},{"type":"handScaleDamage","perCard":3,"target":"all"}]}` |

### オーバーボルテージ（`overvolt`）

補助 · アンコモン · 標準専用。同じカード個体を1ターンに1回まで。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | オーバーボルテージ | 0 | 0EN・HP−3／帯域+2＋1枚引く。 | `{"effects":[{"type":"selfDamage","amount":3},{"type":"energy","amount":2},{"type":"draw","amount":1}]}` |
| 2 | オーバーボルテージ | 0 | 0EN・HP−2／帯域+2＋2枚引く。 | `{"effects":[{"type":"selfDamage","amount":2},{"type":"energy","amount":2},{"type":"draw","amount":2}]}` |
| 3 | 極限クロック突破 / ov_surge | 0 | 0EN・HP−3／帯域+3＋2枚引く。 | `{"effects":[{"type":"selfDamage","amount":3},{"type":"energy","amount":3},{"type":"draw","amount":2}]}` |
| 3 | 冷却コンデンサ併用 / ov_safe | 0 | 0EN・自傷なし／FW6＋帯域+2＋2枚引く。 | `{"effects":[{"type":"block","amount":6},{"type":"energy","amount":2},{"type":"draw","amount":2}]}` |

### ランサム暗号ロック（`ransom_lock`）

攻撃 · アンコモン · ブルー専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | ランサム暗号ロック | 2 | 11ダメージ＋脆弱2T＋ジャミング2T。 | `{"effects":[{"type":"damage","amount":11,"target":"single"},{"type":"vulnerable","amount":2},{"type":"jam","amount":2}]}` |
| 2 | ランサム暗号ロック | 2 | 15ダメージ＋脆弱2T＋ジャミング2T。 | `{"effects":[{"type":"damage","amount":15,"target":"single"},{"type":"vulnerable","amount":2},{"type":"jam","amount":2}]}` |
| 3 | 二重脅迫ドレイン / ransom_extort | 2 | 16ダメージ＋脆弱2T＋ジャム2T＋HP4回復。 | `{"effects":[{"type":"damage","amount":16,"target":"single"},{"type":"vulnerable","amount":2},{"type":"jam","amount":2},{"type":"heal","amount":4}]}` |
| 3 | ネットワーク全域暗号化 / ransom_spread | 2 | 敵全体13＋全体に脆弱2T＆ジャミング2T。 | `{"effects":[{"type":"damage","amount":13,"target":"all"},{"type":"vulnerable","amount":2},{"type":"jam","amount":2}]}` |

### 冗長化クラスター防壁（`fortress_double`）

防御 · アンコモン · ブルー専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 冗長化クラスター防壁 | 1 | FW+3してから、現在のFWを2倍にする（増えるのは最大8）。 | `{"effects":[{"type":"block","amount":3},{"type":"doubleBlock","cap":8}]}` |
| 2 | 冗長化クラスター防壁 | 1 | FW+5してから、現在のFWを2倍にする（増えるのは最大10）。 | `{"effects":[{"type":"block","amount":5},{"type":"doubleBlock","cap":10}]}` |
| 3 | アクティブ・アクティブ要塞 / fort_citadel | 1 | FW+8してから、現在のFWを2倍にする（増えるのは最大15）。 | `{"effects":[{"type":"block","amount":8},{"type":"doubleBlock","cap":15}]}` |
| 3 | 即時フェイルオーバー / fort_free | 0 | 0EN・FW+5→FW2倍（増えるのは最大6）＋1枚引く。 | `{"effects":[{"type":"block","amount":5},{"type":"doubleBlock","cap":6},{"type":"draw","amount":1}]}` |

### SSRF内部プロキシ侵入（`ssrf_tunnel`）

攻撃 · アンコモン · レッド専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | SSRF内部プロキシ侵入 | 1 | 敵FWを奪う＋FW貫通6ダメージ。 | `{"effects":[{"type":"stripBlock","steal":true,"target":"single"},{"type":"damage","amount":6,"target":"single","pierce":true}]}` |
| 2 | SSRF内部プロキシ侵入 | 1 | 敵FWを奪う＋FW貫通9ダメージ。 | `{"effects":[{"type":"stripBlock","steal":true,"target":"single"},{"type":"damage","amount":9,"target":"single","pierce":true}]}` |
| 3 | クラウドメタデータ奪取 / ssrf_meta | 1 | 敵FWを奪う＋貫通12＋帯域1回復。 | `{"effects":[{"type":"stripBlock","steal":true,"target":"single"},{"type":"damage","amount":12,"target":"single","pierce":true},{"type":"energy","amount":1}]}` |
| 3 | 内部網ピボット連撃 / ssrf_pivot | 1 | 敵FWを奪う＋FW貫通7×2連撃。 | `{"effects":[{"type":"stripBlock","steal":true,"target":"single"},{"type":"damage","amount":7,"hits":2,"target":"single","pierce":true}]}` |

### カーネルパニック誘発（`kernel_panic`）

攻撃 · レア · レッド専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | カーネルパニック誘発 | 2 | HP−3／FW貫通22ダメージ。 | `{"effects":[{"type":"selfDamage","amount":3},{"type":"damage","amount":22,"target":"single","pierce":true}]}` |
| 2 | カーネルパニック誘発 | 2 | HP−3／FW貫通30ダメージ。 | `{"effects":[{"type":"selfDamage","amount":3},{"type":"damage","amount":30,"target":"single","pierce":true}]}` |
| 3 | Ring0完全崩壊 / kp_ring0 | 2 | HP−4／FW貫通42ダメージ。 | `{"effects":[{"type":"selfDamage","amount":4},{"type":"damage","amount":42,"target":"single","pierce":true}]}` |
| 3 | 全ノード連鎖クラッシュ / kp_broadcast | 2 | HP−3／敵全体にFW貫通26ダメージ。 | `{"effects":[{"type":"selfDamage","amount":3},{"type":"damage","amount":26,"target":"all","pierce":true}]}` |
| 3 | メモリダンプ吸収 / kp_vampire | 2 | 自傷なし／FW貫通24＋HP4回復。 | `{"effects":[{"type":"damage","amount":24,"target":"single","pierce":true},{"type":"heal","amount":4}]}` |

### 自律ボットネット斉射（`botnet_swarm`）

攻撃 · レア · レッド専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 自律ボットネット斉射 | 2 | 敵全体に5ダメージ×3回。 | `{"effects":[{"type":"damage","amount":5,"hits":3,"target":"all"}]}` |
| 2 | 自律ボットネット斉射 | 2 | 敵全体に6ダメージ×3回。 | `{"effects":[{"type":"damage","amount":6,"hits":3,"target":"all"}]}` |
| 3 | メガストーム斉射 / swarm_mirai | 2 | 敵全体に6ダメージ×4回。 | `{"effects":[{"type":"damage","amount":6,"hits":4,"target":"all"}]}` |
| 3 | 通信網飽和ジャミング / swarm_jam | 2 | 敵全体5×3回＋全体脆弱2T＆ジャム2T。 | `{"effects":[{"type":"damage","amount":5,"hits":3,"target":"all"},{"type":"jam","amount":2},{"type":"vulnerable","amount":2}]}` |
| 3 | 焼夷ボットクラスター / swarm_overheat | 1 | 1EN・HP−3／敵全体に4ダメージ×3回。 | `{"effects":[{"type":"selfDamage","amount":3},{"type":"damage","amount":4,"hits":3,"target":"all"}]}` |

### 量子ショア暗号解読（`quantum_decrypt`）

補助 · レア · 標準専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 量子ショア暗号解読 | 1 | 敵全体のFWを壊す＋全体脆弱1T＋1枚引く。 | `{"effects":[{"type":"stripBlock","target":"all"},{"type":"vulnerable","amount":1},{"type":"draw","amount":1}]}` |
| 2 | 量子ショア暗号解読 | 1 | 敵全体のFWを壊す＋全体脆弱2T＋2枚引く。 | `{"effects":[{"type":"stripBlock","target":"all"},{"type":"vulnerable","amount":2},{"type":"draw","amount":2}]}` |
| 3 | ゼロレイテンシ復号 / qd_instant | 0 | 0EN・敵全体FW強奪＋脆弱2T＋1ドロー＋次−1EN。 | `{"effects":[{"type":"stripBlock","steal":true,"target":"all"},{"type":"vulnerable","amount":2},{"type":"draw","amount":1},{"type":"nextCardDiscount","amount":1}]}` |
| 3 | 暗号鍵反転砲 / qd_crush | 1 | 敵全体FW強奪＋FW5＋現在のFWの半分を敵全体に与える。 | `{"effects":[{"type":"stripBlock","steal":true,"target":"all"},{"type":"block","amount":5},{"type":"shieldBash","multiplier":0.5,"target":"all"}]}` |
| 3 | 全方位プロトコル停止 / qd_total | 1 | 全体FW強奪＋敵バフ解除＋脆弱2T＆ジャム2T。 | `{"effects":[{"type":"stripBlock","steal":true,"target":"all"},{"type":"clearEnemyBuff","target":"all"},{"type":"vulnerable","amount":2},{"type":"jam","amount":2}]}` |

### サプライチェーン汚染（`supply_chain`）

攻撃 · レア · ウイルス工作員専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | サプライチェーン汚染 | 1 | 3ダメージ＋ウイルス4。対象のウイルスと同じ量を他の敵全員にも付ける。 | `{"effects":[{"type":"damage","amount":3,"target":"single"},{"type":"burn","amount":4},{"type":"spreadBurn"}]}` |
| 2 | サプライチェーン汚染 | 1 | 4ダメージ＋ウイルス6。対象のウイルスと同じ量を他の敵全員にも付ける。 | `{"effects":[{"type":"damage","amount":4,"target":"single"},{"type":"burn","amount":6},{"type":"spreadBurn"}]}` |
| 3 | 深層モジュール爆燃 / sc_ignite | 1 | ウイルス6を付与し、ウイルスの2倍ダメージを即時発動。 | `{"effects":[{"type":"burn","amount":6},{"type":"triggerBurn","multiplier":2,"target":"single"}]}` |
| 3 | 全依存ライブラリ感染 / sc_pandemic | 1 | 全体8＋ウイルス5＋全体のウイルス×1.5倍を即時発動。 | `{"effects":[{"type":"damage","amount":8,"target":"all"},{"type":"burn","amount":5},{"type":"triggerBurn","multiplier":1.5,"target":"all"}]}` |
| 3 | 署名偽装アップデート / sc_stealth | 0 | 0EN・ウイルス5。対象のウイルスと同じ量を他の敵全員にも付ける＋1枚引く。 | `{"effects":[{"type":"burn","amount":5},{"type":"spreadBurn"},{"type":"draw","amount":1}]}` |

### イージス防衛マトリクス（`aegis_core`）

防御 · レア · ブルー専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | イージス防衛マトリクス | 2 | FW+10してから、現在のFWを2倍にする（増えるのは最大15）。 | `{"effects":[{"type":"block","amount":10},{"type":"doubleBlock","cap":15}]}` |
| 2 | イージス防衛マトリクス | 2 | FW+14してから、現在のFWを2倍にする（増えるのは最大20）。 | `{"effects":[{"type":"block","amount":14},{"type":"doubleBlock","cap":20}]}` |
| 3 | 不落の量子防壁 / aegis_bastion | 2 | FW+15→現在のFWを2倍（増えるのは最大20）＋反撃6。 | `{"effects":[{"type":"block","amount":15},{"type":"doubleBlock","cap":20},{"type":"retaliate","amount":6}]}` |
| 3 | イージス荷電粒子砲 / aegis_judgment | 2 | FW+10→FW2倍（増えるのは最大15）＋現在のFWの半分のダメージ。 | `{"effects":[{"type":"block","amount":10},{"type":"doubleBlock","cap":15},{"type":"shieldBash","multiplier":0.5,"target":"single"}]}` |
| 3 | 常駐イージス守護核 / aegis_daemon | 1 | 1EN・毎ターンFW+6(戦闘中)＋即FW10。戦闘中1回。 | `{"exhaust":true,"effects":[{"type":"persistent","stat":"turnBlock","amount":6},{"type":"block","amount":10}]}` |

### 自律AIエクスプロイト生成（`ai_fuzzer`）

補助 · レア · レッド専用。同じカード個体を1ターンに1回まで。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 自律AIエクスプロイト生成 | 1 | 2枚引く＋次の攻撃+4＋次のカード−1EN。 | `{"effects":[{"type":"draw","amount":2},{"type":"nextAttackBonus","amount":4},{"type":"nextCardDiscount","amount":1}]}` |
| 2 | 自律AIエクスプロイト生成 | 1 | 2枚引く＋次の攻撃+6＋次のカード−1EN。 | `{"effects":[{"type":"draw","amount":2},{"type":"nextAttackBonus","amount":6},{"type":"nextCardDiscount","amount":1}]}` |
| 3 | シンギュラリティ推論 / ai_zero | 0 | 0EN・3枚引く＋次攻撃+6＋次カード−1EN。 | `{"effects":[{"type":"draw","amount":3},{"type":"nextAttackBonus","amount":6},{"type":"nextCardDiscount","amount":1}]}` |
| 3 | デュアルエージェント実行 / ai_twin | 1 | 2枚引く＋次攻撃+5＋次の攻撃カードを2回発動。 | `{"effects":[{"type":"draw","amount":2},{"type":"nextAttackBonus","amount":5},{"type":"repeatNextAttack"}]}` |
| 3 | ノイズ学習逆利用 / ai_repurpose | 0 | 0EN・全ノイズ消去(1枚ごと全体10＆FW5)＋2ドロー＋帯域+1。 | `{"effects":[{"type":"purgeNoise","damagePerNoise":10,"blockPerNoise":5,"drawPerNoise":1},{"type":"draw","amount":2},{"type":"energy","amount":1}]}` |

### ノイズ（`noise`）

補助 · コモン · 無所属。使用不能。 敵の妨害などで戦闘中に生成

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | ノイズ | 0 | 使えない。戦闘が終わると消える。 | `{"effects":[]}` |
| 2 | ノイズ | 0 | 使えない。戦闘が終わると消える。 | `{"effects":[]}` |

### 経路切替（`route_switch`）

攻撃 · コモン · 標準専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。 初期デッキ balanced。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 経路切替 | 1 | 4ダメージ＋FW3。 | `{"effects":[{"type":"damage","amount":4,"hits":1,"target":"single","pierce":false},{"type":"block","amount":3}]}` |
| 2 | 経路切替 | 1 | 6ダメージ＋FW4。 | `{"effects":[{"type":"damage","amount":6,"hits":1,"target":"single","pierce":false},{"type":"block","amount":4}]}` |
| 3 | 短絡経路 / route_switch_shortcut | 1 | 8ダメージ＋1枚引く。 | `{"effects":[{"type":"damage","amount":8,"hits":1,"target":"single","pierce":false},{"type":"draw","amount":1}]}` |
| 3 | 待避経路 / route_switch_fallback | 1 | 5ダメージ＋FW8。 | `{"effects":[{"type":"damage","amount":5,"hits":1,"target":"single","pierce":false},{"type":"block","amount":8}]}` |

### バッファ復元（`buffer_restore`）

補助 · コモン · 標準専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | バッファ復元 | 1 | 捨て札の最後の使用可能カード1枚を手札へ戻す。 | `{"effects":[{"type":"recoverDiscard","amount":1}]}` |
| 2 | バッファ復元 | 1 | 捨て札の最後の使用可能カード1枚を戻し、FW3。 | `{"effects":[{"type":"recoverDiscard","amount":1},{"type":"block","amount":3}]}` |
| 3 | 深層復元 / buffer_restore_deep | 1 | 捨て札の最後の使用可能カード2枚を手札へ戻す。 | `{"effects":[{"type":"recoverDiscard","amount":2}]}` |
| 3 | 保護付き復元 / buffer_restore_secure | 1 | 捨て札の最後の使用可能カード1枚を戻し、FW7。 | `{"effects":[{"type":"recoverDiscard","amount":1},{"type":"block","amount":7}]}` |

### 帯域の前借り（`burst_budget`）

補助 · アンコモン · 標準専用。同じカード個体を1ターンに1回まで。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 帯域の前借り | 1 | 帯域+2。このカードは1ターン1回。 | `{"effects":[{"type":"energy","amount":2}]}` |
| 2 | 帯域の前借り | 1 | 帯域+2、FW3。このカードは1ターン1回。 | `{"effects":[{"type":"energy","amount":2},{"type":"block","amount":3}]}` |
| 3 | 瞬間増速 / burst_budget_brief | 1 | HPを2払い、帯域+3。 | `{"effects":[{"type":"selfDamage","amount":2},{"type":"energy","amount":3}]}` |
| 3 | 緩衝増速 / burst_budget_buffered | 1 | 帯域+2、FW7。 | `{"effects":[{"type":"energy","amount":2},{"type":"block","amount":7}]}` |

### 中継バッファ（`checkpoint_buffer`）

防御 · コモン · 標準専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 中継バッファ | 1 | FW4＋次のターン開始時にFW4。 | `{"effects":[{"type":"block","amount":4},{"type":"nextTurn","block":4}]}` |
| 2 | 中継バッファ | 1 | FW5＋次のターン開始時にFW6。 | `{"effects":[{"type":"block","amount":5},{"type":"nextTurn","block":6}]}` |
| 3 | 広域バッファ / checkpoint_buffer_wide | 1 | FW4＋次のターン開始時に2枚引く。 | `{"effects":[{"type":"block","amount":4},{"type":"nextTurn","draw":2}]}` |
| 3 | 固定バッファ / checkpoint_buffer_lock | 1 | FW8＋次のターン開始時にFW8。 | `{"effects":[{"type":"block","amount":8},{"type":"nextTurn","block":8}]}` |

### 可変パケット（`adaptive_packet`）

攻撃 · アンコモン · 標準専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 可変パケット | 1 | 4ダメージ＋捨て札1枚につき1ダメージ(最大10)。 | `{"effects":[{"type":"damage","amount":4,"hits":1,"target":"single","pierce":false},{"type":"discardScale","perCard":1,"result":"damage","target":"single","cap":10}]}` |
| 2 | 可変パケット | 1 | 5ダメージ＋捨て札1枚につき1ダメージ(最大14)。 | `{"effects":[{"type":"damage","amount":5,"hits":1,"target":"single","pierce":false},{"type":"discardScale","perCard":1,"result":"damage","target":"single","cap":14}]}` |
| 3 | 分配パケット / adaptive_packet_spread | 1 | 敵全体に3ダメージ＋捨て札1枚につき敵全体に1ダメージ(最大10)。 | `{"effects":[{"type":"damage","amount":3,"hits":1,"target":"all","pierce":false},{"type":"discardScale","perCard":1,"result":"damage","target":"all","cap":10}]}` |
| 3 | キャッシュ射出 / adaptive_packet_cache | 1 | 5ダメージ＋捨て札1枚につき1ダメージとFW1(各最大12)。 | `{"effects":[{"type":"damage","amount":5,"hits":1,"target":"single","pierce":false},{"type":"discardScale","perCard":1,"result":"damage","target":"single","cap":12},{"type":"discardScale","perCard":1,"result":"block","target":"single","cap":12}]}` |

### 退避プロトコル（`fallback_protocol`）

防御 · レア · 標準専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 退避プロトコル | 2 | FW11＋次のカード−1EN。 | `{"effects":[{"type":"block","amount":11},{"type":"nextCardDiscount","amount":1}]}` |
| 2 | 退避プロトコル | 2 | FW15＋次のカード−1EN。 | `{"effects":[{"type":"block","amount":15},{"type":"nextCardDiscount","amount":1}]}` |
| 3 | 連続切替 / fallback_protocol_cascade | 2 | FW15＋次のカード−2EN。 | `{"effects":[{"type":"block","amount":15},{"type":"nextCardDiscount","amount":2}]}` |
| 3 | 退避回収 / fallback_protocol_reclaim | 2 | FW18＋捨て札の最後の使用可能カード1枚を戻す。 | `{"effects":[{"type":"block","amount":18},{"type":"recoverDiscard","amount":1}]}` |

### 先制連射（`rapid_entry`）

攻撃 · コモン · レッド専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。 初期デッキ red_team。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 先制連射 | 0 | 1ダメージを2回。 | `{"effects":[{"type":"damage","amount":1,"hits":2,"target":"single","pierce":false}]}` |
| 2 | 先制連射 | 0 | 2ダメージを2回。 | `{"effects":[{"type":"damage","amount":2,"hits":2,"target":"single","pierce":false}]}` |
| 3 | 三連先制 / rapid_entry_triple | 0 | 2ダメージを3回。 | `{"effects":[{"type":"damage","amount":2,"hits":3,"target":"single","pierce":false}]}` |
| 3 | 先制突破 / rapid_entry_breach | 1 | FW貫通5ダメージを2回。 | `{"effects":[{"type":"damage","amount":5,"hits":2,"target":"single","pierce":true}]}` |

### 弱点照準（`expose_route`）

攻撃 · コモン · レッド専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 弱点照準 | 1 | 脆弱1Tを付け、3ダメージ。 | `{"effects":[{"type":"targetVulnerable","amount":1},{"type":"damage","amount":3,"hits":1,"target":"single","pierce":false}]}` |
| 2 | 弱点照準 | 1 | 脆弱1Tを付け、5ダメージ。 | `{"effects":[{"type":"targetVulnerable","amount":1},{"type":"damage","amount":5,"hits":1,"target":"single","pierce":false}]}` |
| 3 | 照準保持 / expose_route_persist | 1 | 脆弱2Tを付け、5ダメージ。 | `{"effects":[{"type":"targetVulnerable","amount":2},{"type":"damage","amount":5,"hits":1,"target":"single","pierce":false}]}` |
| 3 | 即応照準 / expose_route_instant | 0 | 脆弱1Tを付け、3ダメージ。 | `{"effects":[{"type":"targetVulnerable","amount":1},{"type":"damage","amount":3,"hits":1,"target":"single","pierce":false}]}` |

### 連撃フィニッシュ（`chain_finisher`）

攻撃 · アンコモン · レッド専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 連撃フィニッシュ | 1 | 4ダメージ。今ターン先に攻撃カードを2枚以上使っていれば追加7。 | `{"effects":[{"type":"damage","amount":4,"hits":1,"target":"single","pierce":false},{"type":"bonusAfterAttacks","attacks":2,"amount":7,"target":"single"}]}` |
| 2 | 連撃フィニッシュ | 1 | 6ダメージ。攻撃カード2枚以上で追加9。 | `{"effects":[{"type":"damage","amount":6,"hits":1,"target":"single","pierce":false},{"type":"bonusAfterAttacks","attacks":2,"amount":9,"target":"single"}]}` |
| 3 | 即時追撃 / chain_finisher_quick | 1 | 6ダメージ。攻撃カード1枚以上で追加9。 | `{"effects":[{"type":"damage","amount":6,"hits":1,"target":"single","pierce":false},{"type":"bonusAfterAttacks","attacks":1,"amount":9,"target":"single"}]}` |
| 3 | 追撃圧縮 / chain_finisher_heavy | 1 | 8ダメージ。攻撃カード2枚以上で追加14。 | `{"effects":[{"type":"damage","amount":8,"hits":1,"target":"single","pierce":false},{"type":"bonusAfterAttacks","attacks":2,"amount":14,"target":"single"}]}` |

### 照準キュー（`target_queue`）

補助 · コモン · レッド専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。 初期デッキ red_team。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 照準キュー | 1 | FW4、次の攻撃+2、1枚引く。 | `{"effects":[{"type":"block","amount":4},{"type":"nextAttackBonus","amount":2},{"type":"draw","amount":1}]}` |
| 2 | 照準キュー | 1 | FW6、次の攻撃+3、1枚引く。 | `{"effects":[{"type":"block","amount":6},{"type":"nextAttackBonus","amount":3},{"type":"draw","amount":1}]}` |
| 3 | 即応キュー / target_queue_quick | 1 | FW8、次の攻撃+3、2枚引く。 | `{"effects":[{"type":"block","amount":8},{"type":"nextAttackBonus","amount":3},{"type":"draw","amount":2}]}` |
| 3 | 高出力キュー / target_queue_precise | 1 | FW4、次の攻撃+5、1枚引く。 | `{"effects":[{"type":"block","amount":4},{"type":"nextAttackBonus","amount":5},{"type":"draw","amount":1}]}` |

### 交差射撃（`crossfire`）

攻撃 · アンコモン · レッド専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 交差射撃 | 1 | 敵全体に2ダメージを2回(状態異常の敵にはさらに+4)。 | `{"effects":[{"type":"damage","amount":2,"hits":2,"target":"all","pierce":false},{"type":"bonusIfDebuffed","amount":4,"target":"all"}]}` |
| 2 | 交差射撃 | 1 | 敵全体に3ダメージを2回(状態異常の敵にはさらに+5)。 | `{"effects":[{"type":"damage","amount":3,"hits":2,"target":"all","pierce":false},{"type":"bonusIfDebuffed","amount":5,"target":"all"}]}` |
| 3 | 散開射撃 / crossfire_spread | 1 | 敵全体に2ダメージを3回(状態異常の敵にはさらに+5)。 | `{"effects":[{"type":"damage","amount":2,"hits":3,"target":"all","pierce":false},{"type":"bonusIfDebuffed","amount":5,"target":"all"}]}` |
| 3 | 貫通射線 / crossfire_pierce | 2 | 敵全体にFW貫通5ダメージを2回。 | `{"effects":[{"type":"damage","amount":5,"hits":2,"target":"all","pierce":true}]}` |

### 突破の窓（`breach_window`）

攻撃 · レア · レッド専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 突破の窓 | 2 | 14ダメージ。攻撃カード2枚以上で追加8。 | `{"effects":[{"type":"damage","amount":14,"hits":1,"target":"single","pierce":false},{"type":"bonusAfterAttacks","attacks":2,"amount":8,"target":"single"}]}` |
| 2 | 突破の窓 | 2 | 18ダメージ。攻撃カード2枚以上で追加10。 | `{"effects":[{"type":"damage","amount":18,"hits":1,"target":"single","pierce":false},{"type":"bonusAfterAttacks","attacks":2,"amount":10,"target":"single"}]}` |
| 3 | 単独突破 / breach_window_solo | 2 | FW貫通26ダメージ。 | `{"effects":[{"type":"damage","amount":26,"hits":1,"target":"single","pierce":true}]}` |
| 3 | 連携突破 / breach_window_sync | 2 | 16ダメージ。攻撃カード2枚以上で敵全体に追加10。 | `{"effects":[{"type":"damage","amount":16,"hits":1,"target":"single","pierce":false},{"type":"bonusAfterAttacks","attacks":2,"amount":10,"target":"all"}]}` |

### 反射障壁（`mirror_wall`）

防御 · コモン · ブルー専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。 初期デッキ blue_team。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 反射障壁 | 1 | FW4＋今のFWの半分を反撃に加える(最大5)。 | `{"effects":[{"type":"block","amount":4},{"type":"blockToRetaliate","ratio":0.5,"cap":5}]}` |
| 2 | 反射障壁 | 1 | FW6＋今のFWの半分を反撃に加える(最大7)。 | `{"effects":[{"type":"block","amount":6},{"type":"blockToRetaliate","ratio":0.5,"cap":7}]}` |
| 3 | 強化反射板 / mirror_wall_plate | 1 | FW10＋反撃3。 | `{"effects":[{"type":"block","amount":10},{"type":"retaliate","amount":3}]}` |
| 3 | 反射棘 / mirror_wall_spike | 1 | FW4＋今のFWと同じ値を反撃に加える(最大12)。 | `{"effects":[{"type":"block","amount":4},{"type":"blockToRetaliate","ratio":1,"cap":12}]}` |

### 防壁ランス（`shield_lance`）

攻撃 · コモン · ブルー専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 防壁ランス | 0 | 現在のFWの半分をダメージに加える（最大4）。 | `{"effects":[{"type":"shieldBash","multiplier":0.5,"target":"single","cap":4}]}` |
| 2 | 防壁ランス | 0 | 現在のFWの半分をダメージに加える（最大6）。 | `{"effects":[{"type":"shieldBash","multiplier":0.5,"target":"single","cap":6}]}` |
| 3 | 尖鋭防壁 / shield_lance_sharp | 1 | 現在のFWの1.2倍のダメージ。 | `{"effects":[{"type":"shieldBash","multiplier":1.2,"target":"single"}]}` |
| 3 | 防壁掃射 / shield_lance_sweep | 0 | 敵全体に現在のFWの半分のダメージ（各敵最大5）。 | `{"effects":[{"type":"shieldBash","multiplier":0.5,"target":"all","cap":5}]}` |

### 隔離フィールド（`isolation_field`）

防御 · アンコモン · ブルー専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 隔離フィールド | 1 | 敵1体にジャミング1T＋FW5。 | `{"effects":[{"type":"targetJam","amount":1},{"type":"block","amount":5}]}` |
| 2 | 隔離フィールド | 1 | 敵1体にジャミング1T＋FW8。 | `{"effects":[{"type":"targetJam","amount":1},{"type":"block","amount":8}]}` |
| 3 | 長期隔離 / isolation_field_wired | 1 | 敵1体にジャミング2T＋FW8。 | `{"effects":[{"type":"targetJam","amount":2},{"type":"block","amount":8}]}` |
| 3 | 多層隔離 / isolation_field_shield | 1 | 敵1体にジャミング1T＋FW12。 | `{"effects":[{"type":"targetJam","amount":1},{"type":"block","amount":12}]}` |

### 復旧防壁（`recovery_wall`）

防御 · コモン · ブルー専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 復旧防壁 | 2 | FW8＋HP4回復。 | `{"effects":[{"type":"block","amount":8},{"type":"heal","amount":4}]}` |
| 2 | 復旧防壁 | 2 | FW11＋HP5回復。 | `{"effects":[{"type":"block","amount":11},{"type":"heal","amount":5}]}` |
| 3 | 応急防壁 / recovery_wall_triage | 2 | FW10＋HP8回復。 | `{"effects":[{"type":"block","amount":10},{"type":"heal","amount":8}]}` |
| 3 | 固着防壁 / recovery_wall_brace | 2 | FW17＋HP4回復。 | `{"effects":[{"type":"block","amount":17},{"type":"heal","amount":4}]}` |

### 反撃信号（`counter_signal`）

補助 · アンコモン · ブルー専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 反撃信号 | 1 | 反撃5＋1枚引く。 | `{"effects":[{"type":"retaliate","amount":5},{"type":"draw","amount":1}]}` |
| 2 | 反撃信号 | 1 | 反撃7＋1枚引く。 | `{"effects":[{"type":"retaliate","amount":7},{"type":"draw","amount":1}]}` |
| 3 | 反響信号 / counter_signal_echo | 1 | 反撃11＋1枚引く。 | `{"effects":[{"type":"retaliate","amount":11},{"type":"draw","amount":1}]}` |
| 3 | 中継信号 / counter_signal_relay | 1 | 反撃7＋2枚引く。 | `{"effects":[{"type":"retaliate","amount":7},{"type":"draw","amount":2}]}` |

### 攻城装甲（`siege_plate`）

防御 · レア · ブルー専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 攻城装甲 | 2 | FW12＋反撃7＋敵全体にジャミング1T。 | `{"effects":[{"type":"block","amount":12},{"type":"retaliate","amount":7},{"type":"jam","amount":1}]}` |
| 2 | 攻城装甲 | 2 | FW16＋反撃9＋敵全体にジャミング1T。 | `{"effects":[{"type":"block","amount":16},{"type":"retaliate","amount":9},{"type":"jam","amount":1}]}` |
| 3 | 固定装甲 / siege_plate_fortify | 2 | FW20＋反撃7＋次のターン開始時にFW8。 | `{"effects":[{"type":"block","amount":20},{"type":"retaliate","amount":7},{"type":"nextTurn","block":8}]}` |
| 3 | 迎撃装甲 / siege_plate_riposte | 2 | FW15＋反撃15。 | `{"effects":[{"type":"block","amount":15},{"type":"retaliate","amount":15}]}` |

### 放熱器（`heat_sink`）

防御 · コモン · ウイルス工作員専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。 初期デッキ thermal_ops。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 放熱器 | 1 | FW3。敵1体のウイルスの量(最大3)だけFWを得る。ウイルスは減らない。 | `{"effects":[{"type":"block","amount":3},{"type":"consumeHeat","amount":3,"result":"block","multiplier":1,"target":"single"}]}` |
| 2 | 放熱器 | 1 | FW4。敵1体のウイルスの量(最大4)だけFWを得る。ウイルスは減らない。 | `{"effects":[{"type":"block","amount":4},{"type":"consumeHeat","amount":4,"result":"block","multiplier":1,"target":"single"}]}` |
| 3 | 高密度放熱 / heat_sink_dense | 1 | FW4。敵1体のウイルスの量(最大4)の2倍のFWを得る。ウイルスは減らない。 | `{"effects":[{"type":"block","amount":4},{"type":"consumeHeat","amount":4,"result":"block","multiplier":2,"target":"single"}]}` |
| 3 | 冷却隔離 / heat_sink_cool | 1 | FW4。敵1体のウイルスの量(最大4)だけFWを得て、ジャミング1T。ウイルスは減らない。 | `{"effects":[{"type":"block","amount":4},{"type":"consumeHeat","amount":4,"result":"block","multiplier":1,"target":"single"},{"type":"targetJam","amount":1}]}` |

### 蓄熱マーカー（`ember_tag`）

補助 · コモン · ウイルス工作員専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 蓄熱マーカー | 1 | 敵1体にウイルス4。 | `{"effects":[{"type":"burn","amount":4}]}` |
| 2 | 蓄熱マーカー | 1 | 敵1体にウイルス6。 | `{"effects":[{"type":"burn","amount":6}]}` |
| 3 | 高温マーカー / ember_tag_violet | 1 | 敵1体にウイルス9。 | `{"effects":[{"type":"burn","amount":9}]}` |
| 3 | 弱点マーカー / ember_tag_tagged | 1 | 敵1体にウイルス6＋脆弱1T。 | `{"effects":[{"type":"burn","amount":6},{"type":"targetVulnerable","amount":1}]}` |

### 熱量吸引（`thermal_siphon`）

攻撃 · アンコモン · ウイルス工作員専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 熱量吸引 | 1 | 敵1体にウイルス3を付与してから、ウイルスを最大4消費し、消費の2倍のFW貫通ダメージ。 | `{"effects":[{"type":"burn","amount":3},{"type":"consumeHeat","amount":4,"result":"damage","multiplier":2,"target":"single"}]}` |
| 2 | 熱量吸引 | 1 | 敵1体にウイルス4を付与してから、ウイルスを最大6消費し、消費の2倍のFW貫通ダメージ。 | `{"effects":[{"type":"burn","amount":4},{"type":"consumeHeat","amount":6,"result":"damage","multiplier":2,"target":"single"}]}` |
| 3 | 圧縮放出 / thermal_siphon_press | 1 | 敵1体にウイルス3を付与してから、ウイルスを最大5消費し、消費の3倍のFW貫通ダメージ。 | `{"effects":[{"type":"burn","amount":3},{"type":"consumeHeat","amount":5,"result":"damage","multiplier":3,"target":"single"}]}` |
| 3 | 目くらまし放出 / thermal_siphon_blind | 1 | 敵1体にウイルス4を付与してから、ウイルスを最大6消費し、消費の2倍のFW貫通ダメージ＋ジャミング1T。 | `{"effects":[{"type":"burn","amount":4},{"type":"consumeHeat","amount":6,"result":"damage","multiplier":2,"target":"single"},{"type":"targetJam","amount":1}]}` |

### クロック霞（`clock_haze`）

補助 · コモン · ウイルス工作員専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | クロック霞 | 1 | 敵1体にウイルス2＋ジャミング1T。 | `{"effects":[{"type":"burn","amount":2},{"type":"targetJam","amount":1}]}` |
| 2 | クロック霞 | 1 | 敵1体にウイルス3＋ジャミング2T。 | `{"effects":[{"type":"burn","amount":3},{"type":"targetJam","amount":2}]}` |
| 3 | 遅延クロック / clock_haze_stall | 1 | 敵1体にウイルス4＋ジャミング3T。 | `{"effects":[{"type":"burn","amount":4},{"type":"targetJam","amount":3}]}` |
| 3 | 焼損クロック / clock_haze_scorch | 1 | 敵1体にウイルス7＋ジャミング1T。 | `{"effects":[{"type":"burn","amount":7},{"type":"targetJam","amount":1}]}` |

### 熱交換回線（`heat_exchange`）

補助 · アンコモン · ウイルス工作員専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 熱交換回線 | 1 | 敵1体にジャミング1T＋FW4＋1枚引く。 | `{"effects":[{"type":"targetJam","amount":1},{"type":"block","amount":4},{"type":"draw","amount":1}]}` |
| 2 | 熱交換回線 | 1 | 敵1体にジャミング1T＋FW6＋1枚引く。 | `{"effects":[{"type":"targetJam","amount":1},{"type":"block","amount":6},{"type":"draw","amount":1}]}` |
| 3 | 更新回線 / heat_exchange_refresh | 1 | 敵1体にジャミング1T＋FW4＋2枚引く。 | `{"effects":[{"type":"targetJam","amount":1},{"type":"block","amount":4},{"type":"draw","amount":2}]}` |
| 3 | 耐熱回線 / heat_exchange_skin | 1 | 敵1体にジャミング2T＋FW8。 | `{"effects":[{"type":"targetJam","amount":2},{"type":"block","amount":8}]}` |

### 熱波前線（`thermal_front`）

攻撃 · レア · ウイルス工作員専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 熱波前線 | 2 | 敵全体に6ダメージ＋ウイルス3。各敵のウイルスを最大4消費し、消費の2倍のFW貫通ダメージ。 | `{"effects":[{"type":"damage","amount":6,"hits":1,"target":"all","pierce":false},{"type":"burnAll","amount":3},{"type":"consumeHeat","amount":4,"result":"damage","multiplier":2,"target":"all"}]}` |
| 2 | 熱波前線 | 2 | 敵全体に8ダメージ＋ウイルス4。各敵のウイルスを最大5消費し、消費の2倍のFW貫通ダメージ。 | `{"effects":[{"type":"damage","amount":8,"hits":1,"target":"all","pierce":false},{"type":"burnAll","amount":4},{"type":"consumeHeat","amount":5,"result":"damage","multiplier":2,"target":"all"}]}` |
| 3 | 飽和熱波 / thermal_front_flash | 2 | 敵全体に8ダメージ＋ウイルス4。各敵のウイルスを最大5消費し、消費の3倍のFW貫通ダメージ。 | `{"effects":[{"type":"damage","amount":8,"hits":1,"target":"all","pierce":false},{"type":"burnAll","amount":4},{"type":"consumeHeat","amount":5,"result":"damage","multiplier":3,"target":"all"}]}` |
| 3 | 遮熱前線 / thermal_front_blanket | 2 | 敵全体に8ダメージ＋ウイルス3。各敵のウイルスの量(最大5)だけFWを得る。ウイルスは減らない。 | `{"effects":[{"type":"damage","amount":8,"hits":1,"target":"all","pierce":false},{"type":"burnAll","amount":3},{"type":"consumeHeat","amount":5,"result":"block","multiplier":1,"target":"all"}]}` |

### 常駐Cronデーモン（`cron_daemon`）

補助 · コモン · 標準専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 常駐Cronデーモン | 1 | 毎ターンFW+1＋毎ターン攻撃+1＋即FW3。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnBlock","amount":1},{"type":"persistent","stat":"turnAttackBonus","amount":1},{"type":"block","amount":3}],"exhaust":true}` |
| 2 | 常駐Cronデーモン | 1 | 毎ターンFW+2＋毎ターン攻撃+1＋即FW4。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnBlock","amount":2},{"type":"persistent","stat":"turnAttackBonus","amount":1},{"type":"block","amount":4}],"exhaust":true}` |
| 3 | 多重Cron常駐 / cron_overdrive | 1 | 毎ターンFW+2＆攻撃+2＋即FW4＋1枚引く。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnBlock","amount":2},{"type":"persistent","stat":"turnAttackBonus","amount":2},{"type":"block","amount":4},{"type":"draw","amount":1}],"exhaust":true}` |
| 3 | 守護デーモン常駐 / cron_fortress | 1 | 毎ターンFW+4＋即FW7。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnBlock","amount":4},{"type":"block","amount":7}],"exhaust":true}` |

### 常駐プロセス統括砲（`daemon_orchestrator`）

攻撃 · アンコモン · 標準専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 常駐プロセス統括砲 | 1 | 5ダメージ＋常駐合計値分のダメージ(最大14)。 | `{"effects":[{"type":"damage","amount":5,"hits":1,"target":"single","pierce":false},{"type":"daemonScale","perBonus":1,"result":"damage","target":"single","cap":14}]}` |
| 2 | 常駐プロセス統括砲 | 1 | 7ダメージ＋常駐合計値分のダメージ(最大16)。 | `{"effects":[{"type":"damage","amount":7,"hits":1,"target":"single","pierce":false},{"type":"daemonScale","perBonus":1,"result":"damage","target":"single","cap":16}]}` |
| 3 | 一斉デーモン指令 / orch_swarm | 1 | 敵全体6＋敵全体に常駐合計値分のダメージ(最大14)。 | `{"effects":[{"type":"damage","amount":6,"hits":1,"target":"all","pierce":false},{"type":"daemonScale","perBonus":1,"result":"damage","target":"all","cap":14}]}` |
| 3 | 攻防統括プロトコル / orch_fort | 1 | 7ダメージ＋常駐合計値分のダメージ(最大16)とFW(最大10)。 | `{"effects":[{"type":"damage","amount":7,"hits":1,"target":"single","pierce":false},{"type":"daemonScale","perBonus":1,"result":"damage","target":"single","cap":16},{"type":"daemonScale","perBonus":1,"result":"block","target":"single","cap":10}]}` |

### パイプライン連鎖（`pipeline_loop`）

攻撃 · アンコモン · 標準専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | パイプライン連鎖 | 1 | 4ダメージ＋先行使用カード1枚につき3ダメージ。 | `{"effects":[{"type":"damage","amount":4,"hits":1,"target":"single","pierce":false},{"type":"playedThisTurnScale","perCard":3,"result":"damage","target":"single"}]}` |
| 2 | パイプライン連鎖 | 1 | 5ダメージ＋先行使用カード1枚につき3ダメージ。 | `{"effects":[{"type":"damage","amount":5,"hits":1,"target":"single","pierce":false},{"type":"playedThisTurnScale","perCard":3,"result":"damage","target":"single"}]}` |
| 3 | ハイパーパイプ連打 / pipe_storm | 1 | 敵全体に4ダメージ＋先行使用カード1枚につき敵全体に2ダメージ。 | `{"effects":[{"type":"damage","amount":4,"hits":1,"target":"all","pierce":false},{"type":"playedThisTurnScale","perCard":2,"result":"damage","target":"all"}]}` |
| 3 | 二重パイプライン防壁 / pipe_guard | 1 | 5ダメージ＋先行カード1枚につき3ダメージ＆FW3。 | `{"effects":[{"type":"damage","amount":5,"hits":1,"target":"single","pierce":false},{"type":"playedThisTurnScale","perCard":3,"result":"damage","target":"single"},{"type":"playedThisTurnScale","perCard":3,"result":"block","target":"single"}]}` |

### Rootハイパーバイザ（`root_hypervisor`）

補助 · レア · 標準専用。同じカード個体を1ターンに1回まで。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | Rootハイパーバイザ | 2 | 毎ターン帯域+1＋捨て札から1枚回収＋FW4。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnEnergy","amount":1},{"type":"recoverDiscard","amount":1},{"type":"block","amount":4}],"exhaust":true}` |
| 2 | Rootハイパーバイザ | 2 | 毎ターン帯域+1＋捨て札から1枚回収＋FW6＋1枚引く。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnEnergy","amount":1},{"type":"recoverDiscard","amount":1},{"type":"block","amount":6},{"type":"draw","amount":1}],"exhaust":true}` |
| 3 | オメガ仮想基盤 / hv_omega | 2 | 2EN・毎ターン帯域+1＆ドロー+1＋即FW5。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnEnergy","amount":1},{"type":"persistent","stat":"turnDraw","amount":1},{"type":"block","amount":5}],"exhaust":true}` |
| 3 | スナップショット複製 / hv_mirror | 0 | 0EN・捨て札から1枚回収＋次の攻撃カードを2回発動。1ターン1回。 | `{"effects":[{"type":"recoverDiscard","amount":1},{"type":"repeatNextAttack"}]}` |
| 3 | カーネル統括デーモン / hv_kernel | 1 | 毎ターンFW+3＆攻撃+2＋即FW5＋1枚引く。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnBlock","amount":3},{"type":"persistent","stat":"turnAttackBonus","amount":2},{"type":"block","amount":5},{"type":"draw","amount":1}],"exhaust":true}` |

### 限界過負荷クロック（`blood_clock`）

補助 · コモン · レッド専用。同じカード個体を1ターンに1回まで。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 限界過負荷クロック | 0 | 0EN・HP−2／帯域+1＋次の攻撃+3＋1枚引く。1ターン1回。 | `{"effects":[{"type":"selfDamage","amount":2},{"type":"energy","amount":1},{"type":"nextAttackBonus","amount":3},{"type":"draw","amount":1}]}` |
| 2 | 限界過負荷クロック | 0 | 0EN・HP−2／帯域+1＋次の攻撃+4＋1枚引く。1ターン1回。 | `{"effects":[{"type":"selfDamage","amount":2},{"type":"energy","amount":1},{"type":"nextAttackBonus","amount":4},{"type":"draw","amount":1}]}` |
| 3 | 狂乱オーバークロック / bc_berserk | 0 | 0EN・HP−3／帯域+2＋次の攻撃+5＋1枚引く。1ターン1回。 | `{"effects":[{"type":"selfDamage","amount":3},{"type":"energy","amount":2},{"type":"nextAttackBonus","amount":5},{"type":"draw","amount":1}]}` |
| 3 | 一点殺意フォーカス / bc_focus | 0 | 0EN・HP−2／次の攻撃+7＋次の攻撃カードを2回発動。1ターン1回。 | `{"effects":[{"type":"selfDamage","amount":2},{"type":"nextAttackBonus","amount":7},{"type":"repeatNextAttack"}]}` |

### クリムゾン・サイフォン（`crimson_siphon`）

攻撃 · アンコモン · レッド専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | クリムゾン・サイフォン | 1 | 8ダメージ＋与えたダメージの50%分HP回復。 | `{"effects":[{"type":"drainDamage","amount":8,"healRatio":0.5,"target":"single","pierce":false}]}` |
| 2 | クリムゾン・サイフォン | 1 | 10ダメージ＋与えたダメージの50%分HP回復。 | `{"effects":[{"type":"drainDamage","amount":10,"healRatio":0.5,"target":"single","pierce":false}]}` |
| 3 | 深層ドレイン貫通 / cs_vamp | 1 | FW貫通12ダメージ＋与えたダメージの50%分HP回復。 | `{"effects":[{"type":"drainDamage","amount":12,"healRatio":0.5,"target":"single","pierce":true}]}` |
| 3 | 全域リソース刈取 / cs_reap | 1 | 敵全体8ダメージ＋与えたダメージの40%分HP回復。 | `{"effects":[{"type":"drainDamage","amount":8,"healRatio":0.4,"target":"all","pierce":false}]}` |

### 背水のリミットブレイク（`desperate_breach`）

攻撃 · アンコモン · レッド専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 背水のリミットブレイク | 1 | FW貫通6ダメージ＋失ったHPの50%を追加貫通(最大14)。 | `{"effects":[{"type":"damage","amount":6,"hits":1,"target":"single","pierce":true},{"type":"missingHpScaleDamage","perMissingHp":0.5,"cap":14,"target":"single","pierce":true}]}` |
| 2 | 背水のリミットブレイク | 1 | FW貫通8ダメージ＋失ったHPの60%を追加貫通(最大18)。 | `{"effects":[{"type":"damage","amount":8,"hits":1,"target":"single","pierce":true},{"type":"missingHpScaleDamage","perMissingHp":0.6,"cap":18,"target":"single","pierce":true}]}` |
| 3 | 臨界背水ゼロブレイク / db_laststand | 1 | FW貫通9ダメージ＋失ったHPの75%を追加貫通(最大24)。 | `{"effects":[{"type":"damage","amount":9,"hits":1,"target":"single","pierce":true},{"type":"missingHpScaleDamage","perMissingHp":0.75,"cap":24,"target":"single","pierce":true}]}` |
| 3 | 捨て身の特攻解放 / db_reckless | 1 | HP−4／FW貫通8ダメージ＋失ったHPの60%を追加貫通(最大22)。 | `{"effects":[{"type":"selfDamage","amount":4},{"type":"damage","amount":8,"hits":1,"target":"single","pierce":true},{"type":"missingHpScaleDamage","perMissingHp":0.6,"cap":22,"target":"single","pierce":true}]}` |

### 精密レールガン狙撃（`railgun_exploit`）

攻撃 · レア · レッド専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 精密レールガン狙撃 | 2 | FW貫通12ダメージ(状態異常ならさらに+8)＋脆弱2T。 | `{"effects":[{"type":"damage","amount":12,"hits":1,"target":"single","pierce":true},{"type":"bonusIfDebuffed","amount":8,"target":"single"},{"type":"vulnerable","amount":2}]}` |
| 2 | 精密レールガン狙撃 | 2 | FW貫通16ダメージ(状態異常ならさらに+10)＋脆弱2T。 | `{"effects":[{"type":"damage","amount":16,"hits":1,"target":"single","pierce":true},{"type":"bonusIfDebuffed","amount":10,"target":"single"},{"type":"vulnerable","amount":2}]}` |
| 3 | 零距離コア貫通砲 / rg_headshot | 2 | FW貫通22ダメージ(状態異常ならさらに+14)＋脆弱2T。 | `{"effects":[{"type":"damage","amount":22,"hits":1,"target":"single","pierce":true},{"type":"bonusIfDebuffed","amount":14,"target":"single"},{"type":"vulnerable","amount":2}]}` |
| 3 | 跳弾フラグメント砲 / rg_ricochet | 2 | 敵全体FW貫通14(状態異常ならさらに+8)＋全体脆弱2T。 | `{"effects":[{"type":"damage","amount":14,"hits":1,"target":"all","pierce":true},{"type":"bonusIfDebuffed","amount":8,"target":"all"},{"type":"vulnerable","amount":2}]}` |
| 3 | 高速スナイプ装填 / rg_zero | 1 | 1EN・FW貫通12＋脆弱2T＋次の攻撃+6。 | `{"effects":[{"type":"damage","amount":12,"hits":1,"target":"single","pierce":true},{"type":"vulnerable","amount":2},{"type":"nextAttackBonus","amount":6}]}` |

### 能動型ハニーネット（`active_honeypot`）

補助 · コモン · ブルー専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 能動型ハニーネット | 1 | 毎ターン反撃+3＋即FW4。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnRetaliate","amount":3},{"type":"block","amount":4}],"exhaust":true}` |
| 2 | 能動型ハニーネット | 1 | 毎ターン反撃+4＋即FW6。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnRetaliate","amount":4},{"type":"block","amount":6}],"exhaust":true}` |
| 3 | 要塞トラップ網 / ah_fortress | 1 | 毎ターン反撃+4＆FW+3＋即FW6。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnRetaliate","amount":4},{"type":"persistent","stat":"turnBlock","amount":3},{"type":"block","amount":6}],"exhaust":true}` |
| 3 | 超高圧スパイク網 / ah_needle | 1 | 毎ターン反撃+6＋即反撃6。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnRetaliate","amount":6},{"type":"retaliate","amount":6}],"exhaust":true}` |

### 反撃エネルギー放電（`counter_discharge`）

攻撃 · アンコモン · ブルー専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 反撃エネルギー放電 | 1 | 反撃3＋現在の反撃×1倍のダメージ(反撃は残る)。 | `{"effects":[{"type":"retaliate","amount":3},{"type":"retaliateBurst","multiplier":1,"target":"single","consume":false}]}` |
| 2 | 反撃エネルギー放電 | 1 | 反撃4＋現在の反撃×1倍のダメージ(反撃は残る)。 | `{"effects":[{"type":"retaliate","amount":4},{"type":"retaliateBurst","multiplier":1,"target":"single","consume":false}]}` |
| 3 | 全方位カウンター波 / cd_nova | 1 | 反撃4＋敵全体に現在の反撃×1倍のダメージ(反撃は残る)。 | `{"effects":[{"type":"retaliate","amount":4},{"type":"retaliateBurst","multiplier":1,"target":"all","consume":false}]}` |
| 3 | 全反撃オーバーロード砲 / cd_overcharge | 1 | 反撃6＋現在の反撃×2倍のダメージ(使用後反撃0)。 | `{"effects":[{"type":"retaliate","amount":6},{"type":"retaliateBurst","multiplier":2,"target":"single","consume":true}]}` |

### ゼロトラスト制裁監査（`zero_trust_audit`）

攻撃 · アンコモン · ブルー専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | ゼロトラスト制裁監査 | 1 | 2ダメージ＋状態異常1種類につき2ダメージ＋ジャミング1T。 | `{"effects":[{"type":"damage","amount":2,"hits":1,"target":"single","pierce":false},{"type":"debuffScaleDamage","perType":2,"target":"single","pierce":false},{"type":"targetJam","amount":1}]}` |
| 2 | ゼロトラスト制裁監査 | 1 | 3ダメージ＋状態異常1種類につき3ダメージ＋ジャミング1T。 | `{"effects":[{"type":"damage","amount":3,"hits":1,"target":"single","pierce":false},{"type":"debuffScaleDamage","perType":3,"target":"single","pierce":false},{"type":"targetJam","amount":1}]}` |
| 3 | 完全封鎖オーディット / zta_lockdown | 1 | 敵全体2＋状態異常1種類につき3ダメージ＋全体ジャム1T。 | `{"effects":[{"type":"damage","amount":2,"hits":1,"target":"all","pierce":false},{"type":"debuffScaleDamage","perType":3,"target":"all","pierce":false},{"type":"jam","amount":1}]}` |
| 3 | 特権剥奪エクスキュート / zta_purge | 1 | FW貫通3＋状態異常1種類につき貫通4ダメージ＋ジャム1T＋FW3。 | `{"effects":[{"type":"damage","amount":3,"hits":1,"target":"single","pierce":true},{"type":"debuffScaleDamage","perType":4,"target":"single","pierce":true},{"type":"targetJam","amount":1},{"type":"block","amount":3}]}` |

### センチネル制圧プロトコル（`sentinel_protocol`）

防御 · レア · ブルー専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | センチネル制圧プロトコル | 2 | FW8＋全体ジャム1T＆脆弱1T＋反撃4。 | `{"effects":[{"type":"block","amount":8},{"type":"jam","amount":1},{"type":"vulnerable","amount":1},{"type":"retaliate","amount":4}]}` |
| 2 | センチネル制圧プロトコル | 2 | FW10＋全体ジャム2T＆脆弱1T＋反撃6。 | `{"effects":[{"type":"block","amount":10},{"type":"jam","amount":2},{"type":"vulnerable","amount":1},{"type":"retaliate","amount":6}]}` |
| 3 | 永続シタデル要塞 / sp_citadel | 2 | 毎ターンFW+3＆反撃+2＋即FW8＋全体ジャム1T。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnBlock","amount":3},{"type":"persistent","stat":"turnRetaliate","amount":2},{"type":"block","amount":8},{"type":"jam","amount":1}],"exhaust":true}` |
| 3 | 制圧ジャッジメント / sp_verdict | 2 | 全体ジャム1T＆脆弱1T＋FW6＋敵全体に状態異常1種類につき4ダメージ。 | `{"effects":[{"type":"jam","amount":1},{"type":"vulnerable","amount":1},{"type":"block","amount":6},{"type":"debuffScaleDamage","perType":4,"target":"all","pierce":false}]}` |
| 3 | 高機動センチネル展開 / sp_repair | 1 | 1EN・FW7＋HP3回復＋全体ジャム1T＋反撃3。 | `{"effects":[{"type":"block","amount":7},{"type":"heal","amount":3},{"type":"jam","amount":1},{"type":"retaliate","amount":3}]}` |

### ワーム一斉感染（`worm_broadcast`）

攻撃 · コモン · ウイルス工作員専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | ワーム一斉感染 | 1 | 敵全体に2ダメージ＋敵全体にウイルス2。 | `{"effects":[{"type":"damage","amount":2,"hits":1,"target":"all","pierce":false},{"type":"burnAll","amount":2}]}` |
| 2 | ワーム一斉感染 | 1 | 敵全体に2ダメージ＋敵全体にウイルス3。 | `{"effects":[{"type":"damage","amount":2,"hits":1,"target":"all","pierce":false},{"type":"burnAll","amount":3}]}` |
| 3 | パンデミック拡散 / wb_plague | 1 | 敵全体に3ダメージ＋敵全体にウイルス5。 | `{"effects":[{"type":"damage","amount":3,"hits":1,"target":"all","pierce":false},{"type":"burnAll","amount":5}]}` |
| 3 | 妨害ワーム散布 / wb_jam | 1 | 敵全体に2ダメージ＋敵全体にウイルス3＋全体ジャミング1T。 | `{"effects":[{"type":"damage","amount":2,"hits":1,"target":"all","pierce":false},{"type":"burnAll","amount":3},{"type":"jam","amount":1}]}` |

### 変異触媒ペイロード（`mutation_catalyst`）

補助 · アンコモン · ウイルス工作員専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 変異触媒ペイロード | 1 | 敵1体のウイルスを1.5倍(増加最大5)＋1枚引く。 | `{"effects":[{"type":"multiplyBurn","multiplier":1.5,"target":"single","cap":5},{"type":"draw","amount":1}]}` |
| 2 | 変異触媒ペイロード | 1 | 敵1体のウイルスを1.5倍(増加最大8)＋1枚引く。 | `{"effects":[{"type":"multiplyBurn","multiplier":1.5,"target":"single","cap":8},{"type":"draw","amount":1}]}` |
| 3 | 臨界変異バースト / mc_omega | 1 | 敵1体のウイルスを1.5倍(増加最大12)＋ウイルスを即時発動。 | `{"effects":[{"type":"multiplyBurn","multiplier":1.5,"target":"single","cap":12},{"type":"triggerBurn","multiplier":1,"target":"single"}]}` |
| 3 | 全域パンデミック変異 / mc_pandemic | 1 | 敵全体のウイルスを1.5倍(増加最大8)＋1枚引く。 | `{"effects":[{"type":"multiplyBurn","multiplier":1.5,"target":"all","cap":8},{"type":"draw","amount":1}]}` |

### 寄生トロイの木馬（`parasite_trojan`）

攻撃 · アンコモン · ウイルス工作員専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 寄生トロイの木馬 | 1 | ウイルス2＋状態異常1種類につきFW貫通2ダメージ＋FW2。 | `{"effects":[{"type":"burn","amount":2},{"type":"debuffScaleDamage","perType":2,"target":"single","pierce":true},{"type":"block","amount":2}]}` |
| 2 | 寄生トロイの木馬 | 1 | ウイルス2＋状態異常1種類につきFW貫通3ダメージ＋FW3。 | `{"effects":[{"type":"burn","amount":2},{"type":"debuffScaleDamage","perType":3,"target":"single","pierce":true},{"type":"block","amount":3}]}` |
| 3 | 深層リーチ寄生体 / pt_leech | 1 | ウイルス2＋状態異常1種類につきFW貫通4ダメージ＋HP2回復＋FW3。 | `{"effects":[{"type":"burn","amount":2},{"type":"debuffScaleDamage","perType":4,"target":"single","pierce":true},{"type":"heal","amount":2},{"type":"block","amount":3}]}` |
| 3 | 複合デバフ混入 / pt_cocktail | 1 | ウイルス2＋状態異常1種類につきFW貫通3ダメージ＋脆弱1T＋ジャム1T。 | `{"effects":[{"type":"burn","amount":2},{"type":"debuffScaleDamage","perType":3,"target":"single","pierce":true},{"type":"vulnerable","amount":1},{"type":"jam","amount":1}]}` |

### ゼロデイ・パンデミック（`zero_day_pandemic`）

補助 · レア · ウイルス工作員専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | ゼロデイ・パンデミック | 1 | 毎ターン敵全体にウイルス+1＋敵全体にウイルス3。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnBurnAll","amount":1},{"type":"burnAll","amount":3}],"exhaust":true}` |
| 2 | ゼロデイ・パンデミック | 1 | 毎ターン敵全体にウイルス+2＋敵全体にウイルス3。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnBurnAll","amount":2},{"type":"burnAll","amount":3}],"exhaust":true}` |
| 3 | 自己増殖バイオハザード / zdp_biohazard | 1 | 毎ターン敵全体にウイルス+3＋敵全体のウイルスを1.5倍(増加最大6)。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnBurnAll","amount":3},{"type":"multiplyBurn","multiplier":1.5,"target":"all","cap":6}],"exhaust":true}` |
| 3 | 連鎖ゼロデイ起爆 / zdp_detonate | 1 | 毎ターン敵全体にウイルス+2＋敵全体にウイルス3＋全体のウイルスを即時発動。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnBurnAll","amount":2},{"type":"burnAll","amount":3},{"type":"triggerBurn","multiplier":1,"target":"all"}],"exhaust":true}` |
| 3 | 感染封鎖ネットワーク / zdp_lock | 1 | 毎ターン敵全体にウイルス+2＆FW+3＋全体ジャム1T。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnBurnAll","amount":2},{"type":"persistent","stat":"turnBlock","amount":3},{"type":"jam","amount":1}],"exhaust":true}` |

### ロードバランサー（`load_balancer`）

防御 · コモン · 標準専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | ロードバランサー | 1 | FW3＋先行使用カード1枚につきFW2。 | `{"effects":[{"type":"block","amount":3},{"type":"playedThisTurnScale","perCard":2,"result":"block","target":"single"}]}` |
| 2 | ロードバランサー | 1 | FW4＋先行使用カード1枚につきFW3。 | `{"effects":[{"type":"block","amount":4},{"type":"playedThisTurnScale","perCard":3,"result":"block","target":"single"}]}` |
| 3 | ラウンドロビン / lb_roundrobin | 1 | FW3＋先行使用カード1枚につきFW2＋1枚引く。 | `{"effects":[{"type":"block","amount":3},{"type":"playedThisTurnScale","perCard":2,"result":"block","target":"single"},{"type":"draw","amount":1}]}` |
| 3 | フェイルオーバー / lb_failover | 1 | FW6＋先行使用カード1枚につきFW2＋次のターン開始時にFW4。 | `{"effects":[{"type":"block","amount":6},{"type":"playedThisTurnScale","perCard":2,"result":"block","target":"single"},{"type":"nextTurn","block":4}]}` |

### 設定同期（`config_sync`）

攻撃 · コモン · 標準専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 設定同期 | 1 | 4ダメージ＋捨て札1枚につきFW1(最大6)。 | `{"effects":[{"type":"damage","amount":4,"hits":1,"target":"single","pierce":false},{"type":"discardScale","perCard":1,"result":"block","cap":6,"target":"single"}]}` |
| 2 | 設定同期 | 1 | 6ダメージ＋捨て札1枚につきFW1(最大8)。 | `{"effects":[{"type":"damage","amount":6,"hits":1,"target":"single","pierce":false},{"type":"discardScale","perCard":1,"result":"block","cap":8,"target":"single"}]}` |
| 3 | プッシュ配信 / sync_push | 1 | 敵全体に3ダメージ＋捨て札1枚につきFW1(最大8)。 | `{"effects":[{"type":"damage","amount":3,"hits":1,"target":"all","pierce":false},{"type":"discardScale","perCard":1,"result":"block","cap":8,"target":"single"}]}` |
| 3 | プル取得 / sync_pull | 1 | 4ダメージ＋捨て札の最後の使用可能カード1枚を手札へ戻す。 | `{"effects":[{"type":"damage","amount":4,"hits":1,"target":"single","pierce":false},{"type":"recoverDiscard","amount":1}]}` |

### ジョブスケジューラ（`job_scheduler`）

補助 · コモン · 標準専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | ジョブスケジューラ | 1 | FW3＋常駐合計値分のFW(最大8)＋1枚引く。 | `{"effects":[{"type":"block","amount":3},{"type":"daemonScale","perBonus":1,"result":"block","cap":8},{"type":"draw","amount":1}]}` |
| 2 | ジョブスケジューラ | 1 | FW3＋常駐合計値分のFW(最大12)＋1枚引く。 | `{"effects":[{"type":"block","amount":3},{"type":"daemonScale","perBonus":1,"result":"block","cap":12},{"type":"draw","amount":1}]}` |
| 3 | 定期実行 / sched_cron | 1 | 常駐合計値分のFW(最大12)＋2枚引く。 | `{"effects":[{"type":"daemonScale","perBonus":1,"result":"block","cap":12},{"type":"draw","amount":2}]}` |
| 3 | バッチ処理 / sched_batch | 1 | FW3＋常駐合計値分のFW(最大10)＋次の攻撃+4。 | `{"effects":[{"type":"block","amount":3},{"type":"daemonScale","perBonus":1,"result":"block","cap":10},{"type":"nextAttackBonus","amount":4}]}` |

### マイクロサービス分割（`microservice`）

攻撃 · コモン · 標準専用。同じカード個体を1ターンに1回まで。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | マイクロサービス分割 | 0 | 3ダメージ＋FW2。1ターン1回。 | `{"effects":[{"type":"damage","amount":3,"hits":1,"target":"single","pierce":false},{"type":"block","amount":2}]}` |
| 2 | マイクロサービス分割 | 0 | 4ダメージ＋FW3。1ターン1回。 | `{"effects":[{"type":"damage","amount":4,"hits":1,"target":"single","pierce":false},{"type":"block","amount":3}]}` |
| 3 | スケールアウト / ms_scale | 0 | 2ダメージを2回＋FW2。1ターン1回。 | `{"effects":[{"type":"damage","amount":2,"hits":2,"target":"single","pierce":false},{"type":"block","amount":2}]}` |
| 3 | サービスメッシュ / ms_mesh | 0 | 3ダメージ＋FW2＋1枚引く。1ターン1回。 | `{"effects":[{"type":"damage","amount":3,"hits":1,"target":"single","pierce":false},{"type":"block","amount":2},{"type":"draw","amount":1}]}` |

### グレースフル停止（`graceful_shutdown`）

攻撃 · アンコモン · 標準専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | グレースフル停止 | 1 | 5ダメージ(HP半分以下の敵にはさらに+5)＋FW3。 | `{"effects":[{"type":"damage","amount":5,"hits":1,"target":"single","pierce":false},{"type":"executeDamage","amount":5,"target":"single","pierce":false},{"type":"block","amount":3}]}` |
| 2 | グレースフル停止 | 1 | 6ダメージ(HP半分以下の敵にはさらに+7)＋FW4。 | `{"effects":[{"type":"damage","amount":6,"hits":1,"target":"single","pierce":false},{"type":"executeDamage","amount":7,"target":"single","pierce":false},{"type":"block","amount":4}]}` |
| 3 | 強制終了 / shutdown_force | 1 | FW貫通7ダメージ(HP半分以下の敵にはさらに+8)。 | `{"effects":[{"type":"damage","amount":7,"hits":1,"target":"single","pierce":true},{"type":"executeDamage","amount":8,"target":"single","pierce":false}]}` |
| 3 | 順次停止 / shutdown_drain | 1 | 敵全体に4ダメージ(HP半分以下の敵にはさらに+5)＋FW4。 | `{"effects":[{"type":"damage","amount":4,"hits":1,"target":"all","pierce":false},{"type":"executeDamage","amount":5,"target":"all","pierce":false},{"type":"block","amount":4}]}` |

### 容量計画（`capacity_plan`）

補助 · アンコモン · 標準専用。同じカード個体を1ターンに1回まで。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 容量計画 | 1 | FW4＋次のターン開始時に帯域+1。1ターン1回。 | `{"effects":[{"type":"block","amount":4},{"type":"nextTurn","energy":1}]}` |
| 2 | 容量計画 | 1 | FW6＋次のターン開始時に帯域+1。1ターン1回。 | `{"effects":[{"type":"block","amount":6},{"type":"nextTurn","energy":1}]}` |
| 3 | バースト枠 / capacity_burst | 1 | FW4＋次のターン開始時に帯域+1と1枚引く。1ターン1回。 | `{"effects":[{"type":"block","amount":4},{"type":"nextTurn","energy":1,"draw":1}]}` |
| 3 | 予約枠 / capacity_reserve | 1 | FW5＋次のターン開始時に帯域+2。1ターン1回。 | `{"effects":[{"type":"block","amount":5},{"type":"nextTurn","energy":2}]}` |

### ハイブリッドクラウド（`hybrid_cloud`）

攻撃 · アンコモン · 標準専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | ハイブリッドクラウド | 1 | 3ダメージ＋次の攻撃カードを2回発動。 | `{"effects":[{"type":"damage","amount":3,"hits":1,"target":"single","pierce":false},{"type":"repeatNextAttack"}]}` |
| 2 | ハイブリッドクラウド | 1 | 5ダメージ＋次の攻撃カードを2回発動。 | `{"effects":[{"type":"damage","amount":5,"hits":1,"target":"single","pierce":false},{"type":"repeatNextAttack"}]}` |
| 3 | クラウドバースト / hybrid_burst | 1 | 3ダメージを2回＋次の攻撃カードを2回発動。 | `{"effects":[{"type":"damage","amount":3,"hits":2,"target":"single","pierce":false},{"type":"repeatNextAttack"}]}` |
| 3 | エッジ連携 / hybrid_edge | 1 | 4ダメージ＋FW4＋次の攻撃カードを2回発動。 | `{"effects":[{"type":"damage","amount":4,"hits":1,"target":"single","pierce":false},{"type":"block","amount":4},{"type":"repeatNextAttack"}]}` |

### フルスタック展開（`full_stack`）

攻撃 · レア · 標準専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | フルスタック展開 | 2 | 8ダメージ＋FW8＋1枚引く＋次の攻撃+4。 | `{"effects":[{"type":"damage","amount":8,"hits":1,"target":"single","pierce":false},{"type":"block","amount":8},{"type":"draw","amount":1},{"type":"nextAttackBonus","amount":4}]}` |
| 2 | フルスタック展開 | 2 | 10ダメージ＋FW10＋1枚引く＋次の攻撃+4。 | `{"effects":[{"type":"damage","amount":10,"hits":1,"target":"single","pierce":false},{"type":"block","amount":10},{"type":"draw","amount":1},{"type":"nextAttackBonus","amount":4}]}` |
| 3 | フロント特化 / fullstack_front | 2 | 14ダメージ＋1枚引く＋次の攻撃+6。 | `{"effects":[{"type":"damage","amount":14,"hits":1,"target":"single","pierce":false},{"type":"draw","amount":1},{"type":"nextAttackBonus","amount":6}]}` |
| 3 | バック特化 / fullstack_back | 2 | FW16＋1枚引く＋次のターン開始時にFW6。 | `{"effects":[{"type":"block","amount":16},{"type":"draw","amount":1},{"type":"nextTurn","block":6}]}` |
| 3 | DevOps統合 / fullstack_devops | 1 | 6ダメージ＋FW6＋1枚引く。 | `{"effects":[{"type":"damage","amount":6,"hits":1,"target":"single","pierce":false},{"type":"block","amount":6},{"type":"draw","amount":1}]}` |

### バージョン管理（`version_control`）

補助 · レア · 標準専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | バージョン管理 | 1 | 捨て札1枚につきFW1(最大10)＋捨て札の最後の使用可能カード1枚を手札へ戻す＋1枚引く。 | `{"effects":[{"type":"discardScale","perCard":1,"result":"block","cap":10,"target":"single"},{"type":"recoverDiscard","amount":1},{"type":"draw","amount":1}]}` |
| 2 | バージョン管理 | 1 | 捨て札1枚につきFW1(最大14)＋捨て札の最後の使用可能カード1枚を手札へ戻す＋1枚引く。 | `{"effects":[{"type":"discardScale","perCard":1,"result":"block","cap":14,"target":"single"},{"type":"recoverDiscard","amount":1},{"type":"draw","amount":1}]}` |
| 3 | ブランチ作成 / vc_branch | 1 | 捨て札の最後の使用可能カード2枚を手札へ戻す＋次のカード−1EN。 | `{"effects":[{"type":"recoverDiscard","amount":2},{"type":"nextCardDiscount","amount":1}]}` |
| 3 | マージ / vc_merge | 1 | 捨て札1枚につき1ダメージ(最大14)＋捨て札1枚につきFW1(最大14)。 | `{"effects":[{"type":"discardScale","perCard":1,"result":"damage","cap":14,"target":"single"},{"type":"discardScale","perCard":1,"result":"block","cap":14,"target":"single"}]}` |
| 3 | リバート / vc_revert | 0 | 捨て札1枚につきFW1(最大10)＋1枚引く。 | `{"effects":[{"type":"discardScale","perCard":1,"result":"block","cap":10,"target":"single"},{"type":"draw","amount":1}]}` |

### 緊急修復スクリプト（`stim_script`）

補助 · コモン · レッド専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 緊急修復スクリプト | 1 | HP3回復＋次の攻撃+3。 | `{"effects":[{"type":"heal","amount":3},{"type":"nextAttackBonus","amount":3}]}` |
| 2 | 緊急修復スクリプト | 1 | HP4回復＋次の攻撃+4。 | `{"effects":[{"type":"heal","amount":4},{"type":"nextAttackBonus","amount":4}]}` |
| 3 | 過給修復 / stim_overclock | 0 | HP3回復＋次の攻撃+3。 | `{"effects":[{"type":"heal","amount":3},{"type":"nextAttackBonus","amount":3}]}` |
| 3 | 戦闘修復 / stim_combat | 1 | HP4回復＋次の攻撃+4＋1枚引く。 | `{"effects":[{"type":"heal","amount":4},{"type":"nextAttackBonus","amount":4},{"type":"draw","amount":1}]}` |

### ポートノッキング（`port_knock`）

攻撃 · コモン · レッド専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | ポートノッキング | 0 | 2ダメージ＋次の攻撃+2。 | `{"effects":[{"type":"damage","amount":2,"hits":1,"target":"single","pierce":false},{"type":"nextAttackBonus","amount":2}]}` |
| 2 | ポートノッキング | 0 | 3ダメージ＋次の攻撃+3。 | `{"effects":[{"type":"damage","amount":3,"hits":1,"target":"single","pierce":false},{"type":"nextAttackBonus","amount":3}]}` |
| 3 | 連続ノック / knock_sequence | 0 | 2ダメージを2回＋次の攻撃+2。 | `{"effects":[{"type":"damage","amount":2,"hits":2,"target":"single","pierce":false},{"type":"nextAttackBonus","amount":2}]}` |
| 3 | 開門 / knock_open | 0 | 3ダメージ＋次のカード−1EN。 | `{"effects":[{"type":"damage","amount":3,"hits":1,"target":"single","pierce":false},{"type":"nextCardDiscount","amount":1}]}` |

### ペイロード投下（`payload_drop`）

攻撃 · コモン · レッド専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | ペイロード投下 | 1 | HP−1／10ダメージ。 | `{"effects":[{"type":"selfDamage","amount":1},{"type":"damage","amount":10,"hits":1,"target":"single","pierce":false}]}` |
| 2 | ペイロード投下 | 1 | HP−1／13ダメージ。 | `{"effects":[{"type":"selfDamage","amount":1},{"type":"damage","amount":13,"hits":1,"target":"single","pierce":false}]}` |
| 3 | 多段ペイロード / payload_stage | 1 | HP−1／6ダメージを2回。 | `{"effects":[{"type":"selfDamage","amount":1},{"type":"damage","amount":6,"hits":2,"target":"single","pierce":false}]}` |
| 3 | 貫通弾頭 / payload_bunker | 1 | HP−2／FW貫通11ダメージ。 | `{"effects":[{"type":"selfDamage","amount":2},{"type":"damage","amount":11,"hits":1,"target":"single","pierce":true}]}` |

### オーバークロック打撃（`overclock_strike`）

攻撃 · コモン · レッド専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | オーバークロック打撃 | 1 | HP−1／4ダメージを2回。 | `{"effects":[{"type":"selfDamage","amount":1},{"type":"damage","amount":4,"hits":2,"target":"single","pierce":false}]}` |
| 2 | オーバークロック打撃 | 1 | HP−1／5ダメージを2回。 | `{"effects":[{"type":"selfDamage","amount":1},{"type":"damage","amount":5,"hits":2,"target":"single","pierce":false}]}` |
| 3 | 三連打 / oc_triple | 1 | HP−2／4ダメージを3回。 | `{"effects":[{"type":"selfDamage","amount":2},{"type":"damage","amount":4,"hits":3,"target":"single","pierce":false}]}` |
| 3 | 冷却打撃 / oc_cooled | 1 | 4ダメージを2回＋HP2回復。 | `{"effects":[{"type":"damage","amount":4,"hits":2,"target":"single","pierce":false},{"type":"heal","amount":2}]}` |

### ウォーダイヤリング（`war_dialing`）

補助 · コモン · レッド専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | ウォーダイヤリング | 1 | HP−1／3枚引く。 | `{"effects":[{"type":"selfDamage","amount":1},{"type":"draw","amount":3}]}` |
| 2 | ウォーダイヤリング | 1 | HP−1／3枚引く＋次の攻撃+2。 | `{"effects":[{"type":"selfDamage","amount":1},{"type":"draw","amount":3},{"type":"nextAttackBonus","amount":2}]}` |
| 3 | 自動発信 / dial_auto | 0 | HP−1／2枚引く。 | `{"effects":[{"type":"selfDamage","amount":1},{"type":"draw","amount":2}]}` |
| 3 | 標的発信 / dial_target | 1 | HP−1／3枚引く＋次の攻撃+4。 | `{"effects":[{"type":"selfDamage","amount":1},{"type":"draw","amount":3},{"type":"nextAttackBonus","amount":4}]}` |

### クリティカル注入（`crit_injection`）

補助 · アンコモン · レッド専用。同じカード個体を1ターンに1回まで。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | クリティカル注入 | 0 | HP−2／次の攻撃カードを2回発動。1ターン1回。 | `{"effects":[{"type":"selfDamage","amount":2},{"type":"repeatNextAttack"}]}` |
| 2 | クリティカル注入 | 0 | HP−1／次の攻撃カードを2回発動。1ターン1回。 | `{"effects":[{"type":"selfDamage","amount":1},{"type":"repeatNextAttack"}]}` |
| 3 | 二重注入 / crit_double | 0 | HP−2／次の攻撃カードを2回発動＋次の攻撃+4。1ターン1回。 | `{"effects":[{"type":"selfDamage","amount":2},{"type":"repeatNextAttack"},{"type":"nextAttackBonus","amount":4}]}` |
| 3 | 安全注入 / crit_safe | 1 | 次の攻撃カードを2回発動＋HP2回復。1ターン1回。 | `{"effects":[{"type":"repeatNextAttack"},{"type":"heal","amount":2}]}` |

### エクスプロイトキット（`exploit_kit`）

攻撃 · アンコモン · レッド専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | エクスプロイトキット | 1 | FW貫通5ダメージ(HP半分以下の敵にはさらに+8)。 | `{"effects":[{"type":"damage","amount":5,"hits":1,"target":"single","pierce":true},{"type":"executeDamage","amount":8,"target":"single","pierce":false}]}` |
| 2 | エクスプロイトキット | 1 | FW貫通6ダメージ(HP半分以下の敵にはさらに+10)。 | `{"effects":[{"type":"damage","amount":6,"hits":1,"target":"single","pierce":true},{"type":"executeDamage","amount":10,"target":"single","pierce":false}]}` |
| 3 | 詰め合わせ / kit_bundle | 1 | FW貫通4ダメージを2回(HP半分以下の敵にはさらに+6)。 | `{"effects":[{"type":"damage","amount":4,"hits":2,"target":"single","pierce":true},{"type":"executeDamage","amount":6,"target":"single","pierce":false}]}` |
| 3 | 吸い上げ / kit_heal | 1 | FW貫通6ダメージ(HP半分以下の敵にはさらに+8)＋HP3回復。 | `{"effects":[{"type":"damage","amount":6,"hits":1,"target":"single","pierce":true},{"type":"executeDamage","amount":8,"target":"single","pierce":false},{"type":"heal","amount":3}]}` |

### 暴走デーモン（`rampage_daemon`）

補助 · アンコモン · レッド専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 暴走デーモン | 1 | HP−3／毎ターン攻撃+3。戦闘中1回。 | `{"effects":[{"type":"selfDamage","amount":3},{"type":"persistent","stat":"turnAttackBonus","amount":3}],"exhaust":true}` |
| 2 | 暴走デーモン | 1 | HP−2／毎ターン攻撃+3。戦闘中1回。 | `{"effects":[{"type":"selfDamage","amount":2},{"type":"persistent","stat":"turnAttackBonus","amount":3}],"exhaust":true}` |
| 3 | 狂乱暴走 / rampage_frenzy | 1 | HP−4／毎ターン攻撃+5。戦闘中1回。 | `{"effects":[{"type":"selfDamage","amount":4},{"type":"persistent","stat":"turnAttackBonus","amount":5}],"exhaust":true}` |
| 3 | 制御暴走 / rampage_controlled | 1 | 毎ターン攻撃+2＋HP4回復。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnAttackBonus","amount":2},{"type":"heal","amount":4}],"exhaust":true}` |

### 過剰殺傷プロトコル（`overkill_protocol`）

攻撃 · レア · レッド専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 過剰殺傷プロトコル | 2 | 16ダメージ(HP半分以下の敵にはさらに+16)。 | `{"effects":[{"type":"damage","amount":16,"hits":1,"target":"single","pierce":false},{"type":"executeDamage","amount":16,"target":"single","pierce":false}]}` |
| 2 | 過剰殺傷プロトコル | 2 | 20ダメージ(HP半分以下の敵にはさらに+20)。 | `{"effects":[{"type":"damage","amount":20,"hits":1,"target":"single","pierce":false},{"type":"executeDamage","amount":20,"target":"single","pierce":false}]}` |
| 3 | 連鎖殲滅 / overkill_chain | 2 | 敵全体に10ダメージ(HP半分以下の敵にはさらに+12)。 | `{"effects":[{"type":"damage","amount":10,"hits":1,"target":"all","pierce":false},{"type":"executeDamage","amount":12,"target":"all","pierce":false}]}` |
| 3 | 装甲無視 / overkill_pierce | 2 | FW貫通18ダメージ(HP半分以下の敵にはさらに+18)。 | `{"effects":[{"type":"damage","amount":18,"hits":1,"target":"single","pierce":true},{"type":"executeDamage","amount":18,"target":"single","pierce":false}]}` |
| 3 | 速攻 / overkill_quick | 1 | HP−3／10ダメージ(HP半分以下の敵にはさらに+10)。 | `{"effects":[{"type":"selfDamage","amount":3},{"type":"damage","amount":10,"hits":1,"target":"single","pierce":false},{"type":"executeDamage","amount":10,"target":"single","pierce":false}]}` |

### 検疫ゾーン（`quarantine_zone`）

防御 · コモン · ブルー専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 検疫ゾーン | 1 | FW5＋敵1体に脆弱1T。 | `{"effects":[{"type":"block","amount":5},{"type":"targetVulnerable","amount":1}]}` |
| 2 | 検疫ゾーン | 1 | FW7＋敵1体に脆弱1T。 | `{"effects":[{"type":"block","amount":7},{"type":"targetVulnerable","amount":1}]}` |
| 3 | 厳格検疫 / quarantine_strict | 1 | FW6＋敵1体に脆弱2T。 | `{"effects":[{"type":"block","amount":6},{"type":"targetVulnerable","amount":2}]}` |
| 3 | 広域検疫 / quarantine_wide | 1 | FW6＋敵全体に脆弱1T。 | `{"effects":[{"type":"block","amount":6},{"type":"vulnerable","amount":1}]}` |

### 遅延ネット（`tarpit_net`）

補助 · コモン · ブルー専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 遅延ネット | 1 | 敵全体にジャミング1T＋1枚引く。 | `{"effects":[{"type":"jam","amount":1},{"type":"draw","amount":1}]}` |
| 2 | 遅延ネット | 1 | 敵全体にジャミング2T＋1枚引く。 | `{"effects":[{"type":"jam","amount":2},{"type":"draw","amount":1}]}` |
| 3 | 深層遅延 / tarpit_deep | 1 | 敵全体にジャミング2T＋FW5。 | `{"effects":[{"type":"jam","amount":2},{"type":"block","amount":5}]}` |
| 3 | 足止め罠 / tarpit_snare | 0 | 敵1体にジャミング2T。 | `{"effects":[{"type":"targetJam","amount":2}]}` |

### デッドマンスイッチ（`deadman_switch`）

防御 · アンコモン · ブルー専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | デッドマンスイッチ | 1 | FW6＋反撃4＋次のターン開始時にFW4。 | `{"effects":[{"type":"block","amount":6},{"type":"retaliate","amount":4},{"type":"nextTurn","block":4}]}` |
| 2 | デッドマンスイッチ | 1 | FW8＋反撃5＋次のターン開始時にFW5。 | `{"effects":[{"type":"block","amount":8},{"type":"retaliate","amount":5},{"type":"nextTurn","block":5}]}` |
| 3 | 起爆式 / deadman_trigger | 1 | FW6＋反撃4＋現在の反撃×1倍のダメージ(反撃は残る)。 | `{"effects":[{"type":"block","amount":6},{"type":"retaliate","amount":4},{"type":"retaliateBurst","multiplier":1,"target":"single"}]}` |
| 3 | 保持式 / deadman_hold | 1 | FW9＋次のターン開始時にFW9。 | `{"effects":[{"type":"block","amount":9},{"type":"nextTurn","block":9}]}` |

### 防諜カウンター（`counter_intel`）

補助 · アンコモン · ブルー専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 防諜カウンター | 1 | 敵全体の攻撃強化を解除＋反撃5＋1枚引く。 | `{"effects":[{"type":"clearEnemyBuff","target":"all"},{"type":"retaliate","amount":5},{"type":"draw","amount":1}]}` |
| 2 | 防諜カウンター | 1 | 敵全体の攻撃強化を解除＋反撃7＋1枚引く。 | `{"effects":[{"type":"clearEnemyBuff","target":"all"},{"type":"retaliate","amount":7},{"type":"draw","amount":1}]}` |
| 3 | 二重スパイ / ci_double | 1 | 敵全体の攻撃強化を解除＋反撃5＋次の攻撃+5。 | `{"effects":[{"type":"clearEnemyBuff","target":"all"},{"type":"retaliate","amount":5},{"type":"nextAttackBonus","amount":5}]}` |
| 3 | 情報封鎖 / ci_lockdown | 1 | 敵全体の攻撃強化を解除＋敵全体にジャミング1T＋反撃4。 | `{"effects":[{"type":"clearEnemyBuff","target":"all"},{"type":"jam","amount":1},{"type":"retaliate","amount":4}]}` |

### ファランクス防壁（`phalanx_wall`）

攻撃 · レア · ブルー専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | ファランクス防壁 | 2 | FW10＋FWをすべて使い、敵全体にその1.5倍のダメージ(最大30)。 | `{"effects":[{"type":"block","amount":10},{"type":"shieldBash","multiplier":1.5,"cap":30,"target":"all","consume":true}]}` |
| 2 | ファランクス防壁 | 2 | FW14＋FWをすべて使い、敵全体にその1.5倍のダメージ(最大40)。 | `{"effects":[{"type":"block","amount":14},{"type":"shieldBash","multiplier":1.5,"cap":40,"target":"all","consume":true}]}` |
| 3 | 陣形維持 / phalanx_hold | 2 | FW10＋敵全体に今のFWの半分のダメージ(FWは残る)。 | `{"effects":[{"type":"block","amount":10},{"type":"shieldBash","multiplier":0.5,"target":"all","consume":false}]}` |
| 3 | 突撃陣形 / phalanx_charge | 2 | FW8＋FWをすべて使い、その2倍のダメージ(最大40)。 | `{"effects":[{"type":"block","amount":8},{"type":"shieldBash","multiplier":2,"cap":40,"target":"single","consume":true}]}` |
| 3 | 交代陣形 / phalanx_rotate | 1 | FW6＋FWをすべて使い、敵全体にその分のダメージ(最大20)＋次のターン開始時にFW6。 | `{"effects":[{"type":"block","amount":6},{"type":"shieldBash","multiplier":1,"cap":20,"target":"all","consume":true},{"type":"nextTurn","block":6}]}` |

### エアギャップ隔離（`air_gap`）

防御 · レア · ブルー専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | エアギャップ隔離 | 2 | FW15＋敵全体にジャミング2T＋次のデバフを1回防ぐ。 | `{"effects":[{"type":"block","amount":15},{"type":"jam","amount":2},{"type":"statusGuard","amount":1}]}` |
| 2 | エアギャップ隔離 | 2 | FW20＋敵全体にジャミング2T＋次のデバフを1回防ぐ。 | `{"effects":[{"type":"block","amount":20},{"type":"jam","amount":2},{"type":"statusGuard","amount":1}]}` |
| 3 | 金庫室 / airgap_vault | 2 | FW20＋次のターン開始時にFW10。 | `{"effects":[{"type":"block","amount":20},{"type":"nextTurn","block":10}]}` |
| 3 | データダイオード / airgap_diode | 2 | FW12＋敵全体にジャミング2T＋反撃8。 | `{"effects":[{"type":"block","amount":12},{"type":"jam","amount":2},{"type":"retaliate","amount":8}]}` |
| 3 | 緊急切断 / airgap_quick | 1 | FW10＋敵全体にジャミング1T。 | `{"effects":[{"type":"block","amount":10},{"type":"jam","amount":1}]}` |

### 冷却ファン停止（`fan_failure`）

補助 · コモン · ウイルス工作員専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 冷却ファン停止 | 1 | 敵全体にウイルス2＋1枚引く。 | `{"effects":[{"type":"burnAll","amount":2},{"type":"draw","amount":1}]}` |
| 2 | 冷却ファン停止 | 1 | 敵全体にウイルス3＋1枚引く。 | `{"effects":[{"type":"burnAll","amount":3},{"type":"draw","amount":1}]}` |
| 3 | 軸固着 / fan_seize | 1 | 敵全体にウイルス3＋2枚引く。 | `{"effects":[{"type":"burnAll","amount":3},{"type":"draw","amount":2}]}` |
| 3 | 粉塵詰まり / fan_dust | 1 | 敵全体にウイルス3＋敵全体にジャミング1T。 | `{"effects":[{"type":"burnAll","amount":3},{"type":"jam","amount":1}]}` |

### 冷却ループ（`coolant_loop`）

防御 · コモン · ウイルス工作員専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 冷却ループ | 1 | FW5＋敵1体にウイルス2。 | `{"effects":[{"type":"block","amount":5},{"type":"burn","amount":2}]}` |
| 2 | 冷却ループ | 1 | FW7＋敵1体にウイルス3。 | `{"effects":[{"type":"block","amount":7},{"type":"burn","amount":3}]}` |
| 3 | 冷却液噴射 / coolant_flush | 1 | FW6＋敵1体にウイルス3＋ジャミング1T。 | `{"effects":[{"type":"block","amount":6},{"type":"burn","amount":3},{"type":"jam","amount":1}]}` |
| 3 | 予備冷却 / coolant_reserve | 1 | FW6＋敵1体にウイルス2＋次のターン開始時にFW4。 | `{"effects":[{"type":"block","amount":6},{"type":"burn","amount":2},{"type":"nextTurn","block":4}]}` |

### 放電ギャップ（`spark_gap`）

攻撃 · コモン · ウイルス工作員専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 放電ギャップ | 0 | 2ダメージ＋ウイルス2。 | `{"effects":[{"type":"damage","amount":2,"hits":1,"target":"single","pierce":false},{"type":"burn","amount":2}]}` |
| 2 | 放電ギャップ | 0 | 3ダメージ＋ウイルス2。 | `{"effects":[{"type":"damage","amount":3,"hits":1,"target":"single","pierce":false},{"type":"burn","amount":2}]}` |
| 3 | アーク放電 / spark_arc | 0 | 2ダメージ＋ウイルス2＋1枚引く。 | `{"effects":[{"type":"damage","amount":2,"hits":1,"target":"single","pierce":false},{"type":"burn","amount":2},{"type":"draw","amount":1}]}` |
| 3 | 連鎖放電 / spark_chain | 0 | 敵全体に1ダメージ＋敵全体にウイルス2。 | `{"effects":[{"type":"damage","amount":1,"hits":1,"target":"all","pierce":false},{"type":"burnAll","amount":2}]}` |

### マルウェア検体（`malware_sample`）

補助 · コモン · ウイルス工作員専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | マルウェア検体 | 1 | 敵1体のウイルスを即時発動＋1枚引く。 | `{"effects":[{"type":"triggerBurn","multiplier":1,"target":"single"},{"type":"draw","amount":1}]}` |
| 2 | マルウェア検体 | 0 | 敵1体のウイルスを即時発動＋1枚引く。 | `{"effects":[{"type":"triggerBurn","multiplier":1,"target":"single"},{"type":"draw","amount":1}]}` |
| 3 | 検体解析 / sample_analyze | 0 | 敵1体のウイルスを即時発動＋2枚引く。 | `{"effects":[{"type":"triggerBurn","multiplier":1,"target":"single"},{"type":"draw","amount":2}]}` |
| 3 | 変異検体 / sample_mutate | 1 | 敵1体のウイルスを即時発動＋脆弱1T＋1枚引く。 | `{"effects":[{"type":"triggerBurn","multiplier":1,"target":"single"},{"type":"vulnerable","amount":1},{"type":"draw","amount":1}]}` |

### 耐熱シールド（`heat_shield`）

防御 · コモン · ウイルス工作員専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 耐熱シールド | 1 | FW4＋1枚引く＋次のターン開始時に1枚引く。 | `{"effects":[{"type":"block","amount":4},{"type":"draw","amount":1},{"type":"nextTurn","draw":1}]}` |
| 2 | 耐熱シールド | 1 | FW6＋1枚引く＋次のターン開始時に1枚引く。 | `{"effects":[{"type":"block","amount":6},{"type":"draw","amount":1},{"type":"nextTurn","draw":1}]}` |
| 3 | セラミック層 / shield_ceramic | 1 | FW9＋次のターン開始時に1枚引く。 | `{"effects":[{"type":"block","amount":9},{"type":"nextTurn","draw":1}]}` |
| 3 | 排熱口 / shield_vent | 1 | FW4＋2枚引く＋次のターン開始時に1枚引く。 | `{"effects":[{"type":"block","amount":4},{"type":"draw","amount":2},{"type":"nextTurn","draw":1}]}` |

### 臨界熱（`fever_pitch`）

攻撃 · アンコモン · ウイルス工作員専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 臨界熱 | 1 | 敵全体に2ダメージ(HP半分以下の敵にはさらに+5)＋敵全体にウイルス2。 | `{"effects":[{"type":"damage","amount":2,"hits":1,"target":"all","pierce":false},{"type":"executeDamage","amount":5,"target":"all","pierce":false},{"type":"burnAll","amount":2}]}` |
| 2 | 臨界熱 | 1 | 敵全体に3ダメージ(HP半分以下の敵にはさらに+6)＋敵全体にウイルス3。 | `{"effects":[{"type":"damage","amount":3,"hits":1,"target":"all","pierce":false},{"type":"executeDamage","amount":6,"target":"all","pierce":false},{"type":"burnAll","amount":3}]}` |
| 3 | 突沸 / fever_spike | 1 | 敵全体に2ダメージ(HP半分以下の敵にはさらに+8)＋敵全体にウイルス2。 | `{"effects":[{"type":"damage","amount":2,"hits":1,"target":"all","pierce":false},{"type":"executeDamage","amount":8,"target":"all","pierce":false},{"type":"burnAll","amount":2}]}` |
| 3 | 解熱失敗 / fever_break | 1 | 敵全体に2ダメージ＋敵全体にウイルス3＋全体のウイルスを即時発動。 | `{"effects":[{"type":"damage","amount":2,"hits":1,"target":"all","pierce":false},{"type":"burnAll","amount":3},{"type":"triggerBurn","multiplier":1,"target":"all"}]}` |

### 潜伏期間（`incubation`）

補助 · アンコモン · ウイルス工作員専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 潜伏期間 | 1 | 敵1体にウイルス4＋次のターン開始時に1枚引く。 | `{"effects":[{"type":"burn","amount":4},{"type":"nextTurn","draw":1}]}` |
| 2 | 潜伏期間 | 1 | 敵1体にウイルス6＋次のターン開始時に1枚引く。 | `{"effects":[{"type":"burn","amount":6},{"type":"nextTurn","draw":1}]}` |
| 3 | 長期潜伏 / incubation_long | 1 | 敵1体にウイルス6＋次のターン開始時に2枚引く。 | `{"effects":[{"type":"burn","amount":6},{"type":"nextTurn","draw":2}]}` |
| 3 | 一斉発症 / incubation_outbreak | 1 | 敵全体にウイルス3＋次のターン開始時に1枚引く。 | `{"effects":[{"type":"burnAll","amount":3},{"type":"nextTurn","draw":1}]}` |

### 炉心溶融（`meltdown_core`）

攻撃 · アンコモン · ウイルス工作員専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 炉心溶融 | 1 | HP−2／ウイルスの2倍ダメージを即時発動。 | `{"effects":[{"type":"selfDamage","amount":2},{"type":"triggerBurn","multiplier":2,"target":"single"}]}` |
| 2 | 炉心溶融 | 1 | HP−1／ウイルスの2倍ダメージを即時発動。 | `{"effects":[{"type":"selfDamage","amount":1},{"type":"triggerBurn","multiplier":2,"target":"single"}]}` |
| 3 | 封じ込め溶融 / meltdown_contained | 1 | ウイルスの2倍ダメージを即時発動＋FW5。 | `{"effects":[{"type":"triggerBurn","multiplier":2,"target":"single"},{"type":"block","amount":5}]}` |
| 3 | 連鎖溶融 / meltdown_chain | 1 | HP−3／敵全体にウイルス2＋全体のウイルスを即時発動。 | `{"effects":[{"type":"selfDamage","amount":3},{"type":"burnAll","amount":2},{"type":"triggerBurn","multiplier":1,"target":"all"}]}` |

### 排気ダクト（`exhaust_vent`）

防御 · アンコモン · ウイルス工作員専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 排気ダクト | 1 | FW6＋敵全体にウイルス1＋1枚引く。 | `{"effects":[{"type":"block","amount":6},{"type":"burnAll","amount":1},{"type":"draw","amount":1}]}` |
| 2 | 排気ダクト | 1 | FW8＋敵全体にウイルス2＋1枚引く。 | `{"effects":[{"type":"block","amount":8},{"type":"burnAll","amount":2},{"type":"draw","amount":1}]}` |
| 3 | 排気洗浄 / vent_purge | 1 | FW10＋敵全体にウイルス1。 | `{"effects":[{"type":"block","amount":10},{"type":"burnAll","amount":1}]}` |
| 3 | 循環排気 / vent_cycle | 1 | FW6＋敵全体にウイルス2＋次のターン開始時に1枚引く。 | `{"effects":[{"type":"block","amount":6},{"type":"burnAll","amount":2},{"type":"nextTurn","draw":1}]}` |

### フォークボム（`fork_bomb`）

攻撃 · アンコモン · ウイルス工作員専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | フォークボム | 1 | 3ダメージ＋敵1体のウイルスを2倍(増加最大5)。 | `{"effects":[{"type":"damage","amount":3,"hits":1,"target":"single","pierce":false},{"type":"multiplyBurn","multiplier":2,"cap":5,"target":"single"}]}` |
| 2 | フォークボム | 1 | 4ダメージ＋敵1体のウイルスを2倍(増加最大8)。 | `{"effects":[{"type":"damage","amount":4,"hits":1,"target":"single","pierce":false},{"type":"multiplyBurn","multiplier":2,"cap":8,"target":"single"}]}` |
| 3 | 増殖の嵐 / fork_storm | 1 | 敵全体に2ダメージ＋敵全体のウイルスを2倍(増加最大5)。 | `{"effects":[{"type":"damage","amount":2,"hits":1,"target":"all","pierce":false},{"type":"multiplyBurn","multiplier":2,"cap":5,"target":"all"}]}` |
| 3 | 増殖起爆 / fork_detonate | 1 | 敵1体のウイルスを2倍(増加最大6)＋ウイルスを即時発動。 | `{"effects":[{"type":"multiplyBurn","multiplier":2,"cap":6,"target":"single"},{"type":"triggerBurn","multiplier":1,"target":"single"}]}` |

### 熱暴走連鎖（`thermal_runaway`）

攻撃 · レア · ウイルス工作員専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | 熱暴走連鎖 | 2 | ウイルス4＋対象のウイルスと同じ量を他の敵全員にも付ける＋全体のウイルスを即時発動。 | `{"effects":[{"type":"burn","amount":4},{"type":"spreadBurn"},{"type":"triggerBurn","multiplier":1,"target":"all"}]}` |
| 2 | 熱暴走連鎖 | 2 | ウイルス6＋対象のウイルスと同じ量を他の敵全員にも付ける＋全体のウイルスを即時発動。 | `{"effects":[{"type":"burn","amount":6},{"type":"spreadBurn"},{"type":"triggerBurn","multiplier":1,"target":"all"}]}` |
| 3 | カスケード崩壊 / runaway_cascade | 2 | ウイルス6＋対象のウイルスと同じ量を他の敵全員にも付ける＋全体のウイルス×1.5倍を即時発動。 | `{"effects":[{"type":"burn","amount":6},{"type":"spreadBurn"},{"type":"triggerBurn","multiplier":1.5,"target":"all"}]}` |
| 3 | 制御暴走 / runaway_contain | 1 | ウイルス4＋対象のウイルスと同じ量を他の敵全員にも付ける＋FW8。 | `{"effects":[{"type":"burn","amount":4},{"type":"spreadBurn"},{"type":"block","amount":8}]}` |
| 3 | 帰還熱 / runaway_feedback | 2 | ウイルス5＋全体のウイルスを即時発動＋HP5回復。 | `{"effects":[{"type":"burn","amount":5},{"type":"triggerBurn","multiplier":1,"target":"all"},{"type":"heal","amount":5}]}` |

### ウイルス研究所（`virus_lab`）

補助 · レア · ウイルス工作員専用。帯域と対象条件を満たせば使用可。 所属対象の戦闘・クイズ・闇市・イベント抽選。レアはレア確定枠の候補。

| 段階 | 名前・分岐ID | 帯域 | 効果 | 機械定義・特殊条件 |
| --- | --- | --- | --- | --- |
| 1 | ウイルス研究所 | 2 | 毎ターンドロー+1＋毎ターン敵全体にウイルス+1。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnDraw","amount":1},{"type":"persistent","stat":"turnBurnAll","amount":1}],"exhaust":true}` |
| 2 | ウイルス研究所 | 1 | 毎ターンドロー+1＋毎ターン敵全体にウイルス+1。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnDraw","amount":1},{"type":"persistent","stat":"turnBurnAll","amount":1}],"exhaust":true}` |
| 3 | 封じ込め実験室 / lab_bsl4 | 1 | 毎ターンドロー+1＋毎ターンFW+3。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnDraw","amount":1},{"type":"persistent","stat":"turnBlock","amount":3}],"exhaust":true}` |
| 3 | 兵器化研究 / lab_weapon | 1 | 毎ターン敵全体にウイルス+1＋毎ターン攻撃+2。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnBurnAll","amount":1},{"type":"persistent","stat":"turnAttackBonus","amount":2}],"exhaust":true}` |
| 3 | 公開研究 / lab_open | 2 | 毎ターンドロー+2。戦闘中1回。 | `{"effects":[{"type":"persistent","stat":"turnDraw","amount":2}],"exhaust":true}` |

## レリック（50定義）

カードのような共通レアリティ属性はなく、DATA CACHEの分類やイベントの専用プールで区別する。同じIDは重複取得不可。異なるIDの複合は各処理の加算・上限・条件に従う。回数とタイミングは説明と実装参照を併記。

| ID | 正式名称 | 効果・発動条件 | 入手機会 | 数値・制限の実装 |
| --- | --- | --- | --- | --- |
| genesis_bandwidth | 完全帯域解放 | 毎ターン帯域+1。初戦闘手順で捨て札にノイズ2枚。 | ACT 2クリア後のGENESIS権限 | battle.ts:306、battle.ts:324 |
| genesis_guard | 最終防衛権限 | 戦闘開始時FW+18。獲得時に最大HP−9。 | ACT 2クリア後のGENESIS権限 | battle.ts:496、run.ts:648 |
| genesis_compute | 無限演算プロトコル | 毎ターン通常ドロー+1。初手は合計1枚減る。 | ACT 2クリア後のGENESIS権限 | battle.ts:305、battle.ts:503 |
| genesis_rebuild | 再構築権限 | 未改造のカードを最大2枚選び、防衛拡張（使用時FW+3）を付与。 | ACT 2クリア後のGENESIS権限 | run.ts:654、run.ts:661 |
| genesis_purge | 完全浄化 | 呪いをすべて除去し、最大HPと現在HPを+7。 | ACT 2クリア後のGENESIS権限 | run.ts:643 |
| genesis_forbidden | 禁断の管理者権限 | 各ターンの最初の攻撃に+5。代償はゼロデイ感染1枚。 | ACT 2クリア後のGENESIS権限 | battle.ts:1046、run.ts:652 |
| genesis_backup | 最終バックアップ | ラン中1回、致死ダメージから最大HPの25%で復帰。バックアップコアが先に発動。 | ACT 2クリア後のGENESIS権限 | battle.ts:316、battle.ts:380、run.ts:922 |
| genesis_evolve | 進化の特異点 | カードを最大2枚選んでLv.3にし、通常の分岐進化を選択。 | ACT 2クリア後のGENESIS権限 | run.ts:654、run.ts:662 |
| curse_quarantine | 呪い検疫装置 | ラン中に最初に獲得する呪いを防ぐ。 | 闇市・イベントなどの汎用抽選 | 定義・汎用付与 |
| infection_isolation | 感染隔離装置 | 各戦闘で最初の侵食付与を防ぐ。 | 闇市・イベントなどの汎用抽選 | battle.ts:418 |
| permission_core | 権限保護コア | 各戦闘で最初の権限封鎖を防ぐ。 | 闇市・イベントなどの汎用抽選 | battle.ts:418 |
| reverse_cpu | 逆転演算機 | デバフを浄化するとFW+3。 | 闇市・イベントなどの汎用抽選 | battle.ts:441 |
| boot_shield | 初期防衛プロトコル | 戦闘開始時にFW+6 | DATA CACHE・闇市・イベントなどの汎用抽選 | battle.ts:495 |
| reserve_cell | 予備バッテリー | 初ターンの帯域+1 | DATA CACHE・闇市・イベントなどの汎用抽選 | battle.ts:500 |
| fast_cache | 高速キャッシュ | 戦闘開始時に1枚引く | DATA CACHE・闇市・イベントなどの汎用抽選 | battle.ts:502 |
| repair_nanites | 修復ナノマシン | 勝利時、HPが半分以下ならHP+2 | DATA CACHE・闇市・イベントなどの汎用抽選 | run.ts:522 |
| collector | データ収集器 | 通常戦でコインが落ちなければ解析コイン+1 | DATA CACHE・闇市・イベントなどの汎用抽選 | run.ts:578 |
| strike_chip | 攻撃補助チップ | 戦闘中の初攻撃にダメージ+3 | DATA CACHE・闇市・イベントなどの汎用抽選 | battle.ts:1045 |
| tool_case | 予備ツールケース | ツール所持上限+1 | DATA CACHE・闇市・イベントなどの汎用抽選 | run.ts:1084 |
| study_ai | 学習補助AI | クイズ正解時にHP+2 | DATA CACHE・闇市・イベントなどの汎用抽選 | run.ts:916 |
| chain_cpu | 連鎖演算装置 | ターン中の3枚目の攻撃後に敵1体へ4ダメージ | DATA CACHE・闇市・イベントなどの汎用抽選 | battle.ts:1078 |
| defense_chip | 防衛同期チップ | ターン中の3枚目の防御でFW+6 | DATA CACHE・闇市・イベントなどの汎用抽選 | battle.ts:1080 |
| auto_analysis | 自動解析エンジン | 3ターンごとに追加ドロー1枚 | DATA CACHE・闇市・イベントなどの汎用抽選 | battle.ts:544 |
| rebuild | 再構築モジュール | 休憩での回復量+5 | DATA CACHE・闇市・イベントなどの汎用抽選 | run.ts:1150 |
| xp_amp | 経験値増幅器 | 戦闘に勝ったあとカードに渡す経験値+1 | DATA CACHE・闇市・イベントなどの汎用抽選 | run.ts:549 |
| panic_shield | 緊急防衛装置 | 被弾でHPが30%以下になったときFW+8（戦闘に1回） | DATA CACHE・闇市・イベントなどの汎用抽選 | battle.ts:1407 |
| reseller | データ転売装置 | カード報酬を見送ると解析コイン+1 | DATA CACHE・闇市・イベントなどの汎用抽選 | run.ts:811 |
| dual_exec | 二重実行コア | 戦闘中の初めての防御カードの基本効果を追加で1回発動 | DATA CACHE・闇市・イベントなどの汎用抽選 | battle.ts:1048 |
| adaptive_ai | 適応型防衛AI | 実HPへの累計被ダメージが15以上になったときFW+10（戦闘に1回） | DATA CACHE・闇市・イベントなどの汎用抽選 | battle.ts:1413 |
| full_analysis | 完全解析システム | 戦闘のカード報酬候補+1 | DATA CACHE・闇市・イベントなどの汎用抽選 | run.ts:556、run.ts:559 |
| evolution_catalyst | 進化触媒 | 戦闘に勝ったあと経験値を渡したカードがレベルアップすると解析コイン+1 | DATA CACHE・闇市・イベントなどの汎用抽選 | run.ts:584、run.ts:976 |
| backup_core | バックアップコア | 初めて致死ダメージを受けたとき最大HPの25%で復帰 | DATA CACHE・闇市・イベントなどの汎用抽選 | battle.ts:316、battle.ts:380、run.ts:921 |
| echo_bandwidth | 帯域拡張コア | 最大帯域+1。初回ドロー−1。 | ACT 1クリア後のECHO | battle.ts:300、battle.ts:502 |
| echo_repair | 自動修復モジュール | 戦闘勝利時に最大HPの16%を追加回復。獲得時に最大HP−8。 | ACT 1クリア後のECHO | run.ts:521、run.ts:684 |
| echo_analysis | 深層解析エンジン | 毎ターン最初のカード−1EN。初手にノイズ1枚が入る。 | ACT 1クリア後のECHO | battle.ts:112、battle.ts:284 |
| echo_overclock | オーバークロック装置 | 戦闘の初ターンの帯域+2。初ターン終了時にHP−4（最低1）。 | ACT 1クリア後のECHO | battle.ts:500、battle.ts:1160 |
| echo_compression | データ圧縮装置 | 毎ターンドロー+2。最大帯域−1。 | ACT 1クリア後のECHO | battle.ts:300、battle.ts:304 |
| echo_defense | 防衛同期システム | 毎ターン開始時にFW+6。戦闘ごとのコイン獲得−1（最低0）。 | ACT 1クリア後のECHO | battle.ts:303、run.ts:583 |
| encrypted_vpn | 暗号化VPN | 毎ターン開始時に FW+3 を得る。 | 闇市・イベントなどの汎用抽選 | battle.ts:303、run.ts:231 |
| auto_scraper | 自動スクレイパー | 毎ターン開始時に「次の攻撃+3」を得る。 | 初期 red_team、闇市・イベントなどの汎用抽選 | battle.ts:307 |
| packet_cache | パケットキャッシュ | 毎ターンのドロー枚数 +1。 | 闇市・イベントなどの汎用抽選 | battle.ts:304 |
| zero_trust_key | ゼロトラスト鍵 | 毎ターン開始時の帯域 +1。 | 闇市・イベントなどの汎用抽選 | battle.ts:306 |
| adaptive_filter | 適応型フィルター | 解析コンボが発動すると、帯域に加えて FW+3 を得る。 | 闇市・イベントなどの汎用抽選 | battle.ts:1105 |
| forensics_lab | 証跡ラボ | 通常成長時、イベントの1問目に正解してカードに与える経験値が +1 増える。 | 闇市・イベントなどの汎用抽選 | run.ts:984 |
| thermal_core | ウイルスコア | 毎ターン開始時、敵全体にウイルス+1を付与する(残りターンは延びない)。 | 初期 thermal_ops、闇市・イベントなどの汎用抽選 | battle.ts:536 |
| thorn_daemon | 反撃デーモン | 毎ターン開始時、反撃が3より少なければ3にする。 | 初期 blue_team、闇市・イベントなどの汎用抽選 | battle.ts:534 |
| siphon_module | 吸収モジュール | 戦闘勝利時のHP回復量が +6 増える。 | 闇市・イベントなどの汎用抽選 | run.ts:520 |
| overclock_bus | オーバークロックバス | 各戦闘の1ターン目だけ帯域+2・ドロー+1を得る。 | 闇市・イベントなどの汎用抽選 | battle.ts:499、battle.ts:501 |
| weak_scanner | 脆弱スキャナー | 各戦闘の開始時、敵全体に「脆弱(2T)」を付与する。 | 闇市・イベントなどの汎用抽選 | battle.ts:271、battle.ts:327 |
| coin_miner | コインマイナー | 戦闘に勝利するたび、必ず解析コイン+1を追加獲得する。 | 闇市・イベントなどの汎用抽選 | run.ts:579 |

### DATA CACHE用分類・重み

以下の各エントリは名称・効果・レア度・アイコン。通常の汎用レリック抽選の重みは common 5、uncommon 3、rare 1。専用権限を除き、この表にない汎用レリックは common 扱い。

| 定義 |
| --- |
| `["boot_shield",["初期防衛プロトコル","戦闘開始時にFW+6","common","filter"]]` |
| `["reserve_cell",["予備バッテリー","初ターンの帯域+1","common","energy"]]` |
| `["fast_cache",["高速キャッシュ","戦闘開始時に1枚引く","common","cache"]]` |
| `["repair_nanites",["修復ナノマシン","勝利時、HPが半分以下ならHP+2","common","heal"]]` |
| `["collector",["データ収集器","通常戦でコインが落ちなければ解析コイン+1","common","miner"]]` |
| `["strike_chip",["攻撃補助チップ","戦闘中の初攻撃にダメージ+3","common","scraper"]]` |
| `["tool_case",["予備ツールケース","ツール所持上限+1","common","cache"]]` |
| `["study_ai",["学習補助AI","クイズ正解時にHP+2","common","forensics"]]` |
| `["chain_cpu",["連鎖演算装置","ターン中の3枚目の攻撃後に敵1体へ4ダメージ","uncommon","scraper"]]` |
| `["defense_chip",["防衛同期チップ","ターン中の3枚目の防御でFW+6","uncommon","filter"]]` |
| `["auto_analysis",["自動解析エンジン","3ターンごとに追加ドロー1枚","uncommon","forensics"]]` |
| `["rebuild",["再構築モジュール","休憩での回復量+5","uncommon","heal"]]` |
| `["xp_amp",["経験値増幅器","戦闘に勝ったあとカードに渡す経験値+1","uncommon","forensics"]]` |
| `["panic_shield",["緊急防衛装置","被弾でHPが30%以下になったときFW+8（戦闘に1回）","uncommon","filter"]]` |
| `["reseller",["データ転売装置","カード報酬を見送ると解析コイン+1","uncommon","miner"]]` |
| `["dual_exec",["二重実行コア","戦闘中の初めての防御カードの基本効果を追加で1回発動","rare","bus"]]` |
| `["adaptive_ai",["適応型防衛AI","実HPへの累計被ダメージが15以上になったときFW+10（戦闘に1回）","rare","filter"]]` |
| `["full_analysis",["完全解析システム","戦闘のカード報酬候補+1","rare","forensics"]]` |
| `["evolution_catalyst",["進化触媒","戦闘に勝ったあと経験値を渡したカードがレベルアップすると解析コイン+1","rare","energy"]]` |
| `["backup_core",["バックアップコア","初めて致死ダメージを受けたとき最大HPの25%で復帰","rare","heal"]]` |

## CODE INJECTION

| ID | 名称 | 効果 | 抽選区分 |
| --- | --- | --- | --- |
| fast | 高速処理 | コスト−1（最低0）。0ENになった場合はターン中1回まで | レア |
| amplify | 増幅処理 | 直接攻撃ダメージ+25% | コモン |
| defend | 防衛拡張 | 使用時にFW+3 | コモン |
| retrieve | データ回収 | 使用時に1枚引く（各ターン、個体ごとに1回） | コモン |
| repair | 自己修復 | 戦闘中の初回使用時にHP+2 | コモン |
| force | 強制実行 | 初期手札に優先して加える | コモン |
| recurse | 再帰処理 | 戦闘中の初回使用時に基本効果を追加で1回発動 | レア |
| overload | 過負荷処理 | 直接攻撃・FW・回復を+50%。使用後は戦闘中廃棄 | アンコモン |
| delay | 遅延実行 | 戦闘中の初回使用後、次のターンに帯域+1 | アンコモン |
| expose | 脆弱性注入 | 攻撃後に、対象へ脆弱を1ターン付与 | アンコモン |
| residual | 防衛残留 | ターン終了時、手札にあればFW+2（同効果は1回） | コモン |
| retain | キャッシュ保持 | ターン終了時に手札に残る | アンコモン |

1カード1個。既改造・使用不能は不可。増幅と脆弱性注入は攻撃カードのみ。増幅は直接ダメージ効果を、過負荷は直接攻撃・FW・回復のいずれかを含む定義に限定（Lv.1、Lv.2、分岐を通覧）。改造は個体に付くため通常の進化で保持し、変換で新しいカードになると失われる。

DATA CACHEの開封後13%、強敵に25%の提示判定。闇市は提示がある場合2解析コイン、コンパイラ系ハプニングは別の入手機会。適合カードがあるIDのみ、コモン5／アンコモン2／レア1（ACT 2ではレア2）で重み付け。マス単位で取得済みを記録。

設計上の相性は、高コスト札の高速処理、直接多段攻撃の増幅、初回に大きい効果を持つ札の再帰、防衛残留＋保持札を利用する構築など。保持と防衛残留を同じ個体に重ねることはできない。再帰と防御の追加発動は重複加算されない条件があり、次の攻撃ボーナスは初回発動にのみ載る。
