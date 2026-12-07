# Phase 2 カード調整ログ

基準は feature/deckbattle-foundation の 072aa27 と作業ツリー上の Phase 1。Phase 1の調査資料7本は当時の数値として扱い、今回の抽出は現行ソースを優先。

151種・604構成を再抽出。変更は15種、18構成の循環対策と1分岐の強化。弱体化目的の数値変更なし。

| ID | カード | 陣営 | レア | 構成 | 前 | 後 | 理由 | 比較 | 構築と波及 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| purge_protocol | 浄化プロトコル | common | uncommon | Lv.2 | 反復可・0EN | 各個体につき毎T1回・0EN | 再ドローで山札と捨て札が復元 | 100回受理→2回で停止 | 各陣営のドロー循環。1回目の性能と再発動は同じ |
| purge_protocol | 浄化プロトコル | common | uncommon | 浄化プロトコル・緊急 / purge_protocol_fast | 反復可・0EN | 各個体につき毎T1回・0EN | 再ドローで山札と捨て札が復元 | 100回受理→2回で停止 | 各陣営のドロー循環。1回目の性能と再発動は同じ |
| port_scan | ポートスキャン | common | common | Lv.1 | 反復可・0EN | 各個体につき毎T1回・0EN | 再ドローで山札と捨て札が復元 | 100回受理→2回で停止 | 各陣営のドロー循環。1回目の性能と再発動は同じ |
| port_scan | ポートスキャン | common | common | Lv.2 | 反復可・0EN | 各個体につき毎T1回・0EN | 再ドローで山札と捨て札が復元 | 100回受理→2回で停止 | 各陣営のドロー循環。1回目の性能と再発動は同じ |
| port_scan | ポートスキャン | common | common | 全ポート走査 / scan_full | 反復可・1EN | 各個体につき毎T1回・1EN | 再ドローで山札と捨て札が復元 | 100回受理→2回で停止 | 各陣営のドロー循環。1回目の性能と再発動は同じ |
| ping_sweep | Pingスイープ | common | common | 経路追跡ロック / ping_tracer | 反復可・0EN | 各個体につき毎T1回・0EN | 再ドローで山札と捨て札が復元 | 100回受理→2回で停止 | 各陣営のドロー循環。1回目の性能と再発動は同じ |
| packet_sniff | パケット盗聴 | common | common | ディープパケット解析 / sniff_deep | 反復可・0EN | 各個体につき毎T1回・0EN | 再ドローで山札と捨て札が復元 | 100回受理→2回で停止 | 各陣営のドロー循環。1回目の性能と再発動は同じ |
| dns_spoof | DNSキャッシュ汚染 | common | common | ルートDNS掌握 / dns_poison | 反復可・0EN | 各個体につき毎T1回・0EN | 再ドローで山札と捨て札が復元 | 100回受理→2回で停止 | 各陣営のドロー循環。1回目の性能と再発動は同じ |
| buffer_overflow | バッファオーバーフロー | common | common | ヒープ破壊 / overflow_heap | HP半分以下の追加5 | HP半分以下の追加6 | Lv.2の処刑8に対し、連撃分岐でも無補正時の落差が大きい | FW0・処刑条件を満たす敵に11→12、2打後も半分より上なら6 | 連撃・固定加算。ROPの貫通とLv.2の処刑8を保持 |
| script_auto | スクリプト自動化 | balanced | uncommon | マクロ化 / auto_macro | 反復可・0EN | 各個体につき毎T1回・0EN | 再ドローで山札と捨て札が復元 | 100回受理→2回で停止 | 各陣営のドロー循環。1回目の性能と再発動は同じ |
| log_tamper | ログ改ざん消去 | balanced | common | 完全ステルス化 / log_ghost | 反復可・0EN | 各個体につき毎T1回・0EN | 再ドローで山札と捨て札が復元 | 100回受理→2回で停止 | 各陣営のドロー循環。1回目の性能と再発動は同じ |
| fortress_double | 冗長化クラスター防壁 | blue | uncommon | 即時フェイルオーバー / fort_free | 反復可・0EN | 各個体につき毎T1回・0EN | 再ドローで山札と捨て札が復元 | 100回受理→2回で停止 | 各陣営のドロー循環。1回目の性能と再発動は同じ |
| quantum_decrypt | 量子ショア暗号解読 | balanced | rare | ゼロレイテンシ復号 / qd_instant | 反復可・0EN | 各個体につき毎T1回・0EN | 再ドローで山札と捨て札が復元 | 100回受理→2回で停止 | 各陣営のドロー循環。1回目の性能と再発動は同じ |
| supply_chain | サプライチェーン汚染 | thermal | rare | 署名偽装アップデート / sc_stealth | 反復可・0EN | 各個体につき毎T1回・0EN | 再ドローで山札と捨て札が復元 | 100回受理→2回で停止 | 各陣営のドロー循環。1回目の性能と再発動は同じ |
| version_control | バージョン管理 | balanced | rare | リバート / vc_revert | 反復可・0EN | 各個体につき毎T1回・0EN | 再ドローで山札と捨て札が復元 | 100回受理→2回で停止 | 各陣営のドロー循環。1回目の性能と再発動は同じ |
| war_dialing | ウォーダイヤリング | red | common | 自動発信 / dial_auto | 反復可・0EN | 各個体につき毎T1回・0EN | 再ドローで山札と捨て札が復元 | 100回受理→2回で停止 | 各陣営のドロー循環。1回目の性能と再発動は同じ |
| spark_gap | 放電ギャップ | thermal | common | アーク放電 / spark_arc | 反復可・0EN | 各個体につき毎T1回・0EN | 再ドローで山札と捨て札が復元 | 100回受理→2回で停止 | 各陣営のドロー循環。1回目の性能と再発動は同じ |
| malware_sample | マルウェア検体 | thermal | common | Lv.2 | 反復可・0EN | 各個体につき毎T1回・0EN | 再ドローで山札と捨て札が復元 | 100回受理→2回で停止 | 各陣営のドロー循環。1回目の性能と再発動は同じ |
| malware_sample | マルウェア検体 | thermal | common | 検体解析 / sample_analyze | 反復可・0EN | 各個体につき毎T1回・0EN | 再ドローで山札と捨て札が復元 | 100回受理→2回で停止 | 各陣営のドロー循環。1回目の性能と再発動は同じ |

## 全構成の一次判定

直接HPダメージとFW欄は定数部分の素値。対象数、補正、弱点、状態異常は効果欄を参照。相乗効果や最適構築の全探索とは区別する。分類は変更前に確認した問題を含む。Aは十分な再現・対照がなく確定0件。ノイズ・呪いは対策札との関係を含む用途評価。回収や常駐は他のカードや改造による強度の差がある。

- S 循環を実戦闘処理で確認

- B 条件・運用に依存して調整余地あり

- C 今回の明確な問題を確認せず

- D 条件を満たす構築で伸びる。弱体候補扱いしない

| ID | 名称 | 陣営 | レア | 構成 | EN | 定数攻撃 | 定数FW | 分類 | 効果種別 | カード説明 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| corrupt_code | 破損コード | colorless | common | Lv.1 | 0 | 0 | 0 | B |  | 手札にある間、そのターンに最初に使うカードのコスト+1。 |
| corrupt_code | 破損コード | colorless | common | Lv.2 | 0 | 0 | 0 | B |  | 手札にある間、そのターンに最初に使うカードのコスト+1。 |
| curse_backdoor | バックドア | colorless | common | Lv.1 | 0 | 0 | 0 | B |  | 手札にあるとターン終了時にHP−2。 |
| curse_backdoor | バックドア | colorless | common | Lv.2 | 0 | 0 | 0 | B |  | 手札にあるとターン終了時にHP−2。 |
| memory_leak | メモリリーク | colorless | common | Lv.1 | 0 | 0 | 0 | B |  | 手札にあると次ターンの帯域−1。 |
| memory_leak | メモリリーク | colorless | common | Lv.2 | 0 | 0 | 0 | B |  | 手札にあると次ターンの帯域−1。 |
| infected_file | 感染ファイル | colorless | common | Lv.1 | 0 | 0 | 0 | B |  | 手札にあるとターン終了時にノイズ1枚を捨て札へ追加。 |
| infected_file | 感染ファイル | colorless | common | Lv.2 | 0 | 0 | 0 | B |  | 手札にあるとターン終了時にノイズ1枚を捨て札へ追加。 |
| surveillance_tag | 監視タグ | colorless | common | Lv.1 | 0 | 0 | 0 | B |  | 手札にある間、攻撃カードの直接ダメージ−2。 |
| surveillance_tag | 監視タグ | colorless | common | Lv.2 | 0 | 0 | 0 | B |  | 手札にある間、攻撃カードの直接ダメージ−2。 |
| lost_privilege | 権限喪失 | colorless | common | Lv.1 | 0 | 0 | 0 | B |  | 手札にある間、FW獲得量−25%。 |
| lost_privilege | 権限喪失 | colorless | common | Lv.2 | 0 | 0 | 0 | B |  | 手札にある間、FW獲得量−25%。 |
| runaway_process | 暴走プロセス | colorless | common | Lv.1 | 0 | 0 | 0 | B |  | 引くたびにHP−2。 |
| runaway_process | 暴走プロセス | colorless | common | Lv.2 | 0 | 0 | 0 | B |  | 引くたびにHP−2。 |
| encryption_fault | 暗号化障害 | colorless | common | Lv.1 | 0 | 0 | 0 | B |  | 初期手札に優先して加わる。手札にある間、カードの効果で引く枚数−1。 |
| encryption_fault | 暗号化障害 | colorless | common | Lv.2 | 0 | 0 | 0 | B |  | 初期手札に優先して加わる。手札にある間、カードの効果で引く枚数−1。 |
| data_destruction | データ破壊 | colorless | common | Lv.1 | 0 | 0 | 0 | B |  | 手札にあるとターン終了時にHP−4。 |
| data_destruction | データ破壊 | colorless | common | Lv.2 | 0 | 0 | 0 | B |  | 手札にあるとターン終了時にHP−4。 |
| zero_day_infection | ゼロデイ感染 | colorless | common | Lv.1 | 0 | 0 | 0 | B |  | 手札にあるとターン終了時に侵食+2。 |
| zero_day_infection | ゼロデイ感染 | colorless | common | Lv.2 | 0 | 0 | 0 | B |  | 手札にあるとターン終了時に侵食+2。 |
| purge_protocol | 浄化プロトコル | common | uncommon | Lv.1 | 1 | 0 | 0 | C | draw・cleanse | 1枚引く＋デバフを2種類浄化(1種類ごとに1枚引く)。 |
| purge_protocol | 浄化プロトコル | common | uncommon | Lv.2 | 0 | 0 | 0 | S | draw・cleanse | 1枚引く＋デバフを2種類浄化(1種類ごとに1枚引く)。 同じカードは1ターンに1回。 |
| purge_protocol | 浄化プロトコル | common | uncommon | 浄化プロトコル・緊急 / purge_protocol_fast | 0 | 0 | 0 | S | draw・cleanse | 2枚引く＋デバフを全部浄化(1種類ごとに1枚引く)。 同じカードは1ターンに1回。 |
| purge_protocol | 浄化プロトコル | common | uncommon | 浄化プロトコル・堅牢 / purge_protocol_shield | 1 | 0 | 0 | C | draw・cleanse | 1枚引く＋デバフを全部浄化(1種類ごとにFW5)。 |
| security_patch | セキュリティパッチ | common | uncommon | Lv.1 | 1 | 0 | 0 | C | statusGuard・draw | 次のデバフを1回防ぐ＋1枚引く。 |
| security_patch | セキュリティパッチ | common | uncommon | Lv.2 | 1 | 0 | 0 | C | statusGuard・draw | 次のデバフを2回防ぐ＋1枚引く。 |
| security_patch | セキュリティパッチ | common | uncommon | セキュリティパッチ・緊急 / security_patch_fast | 0 | 0 | 0 | C | statusGuard・nextCardDiscount | 次のデバフを2回防ぐ＋次のカード−1EN。 |
| security_patch | セキュリティパッチ | common | uncommon | セキュリティパッチ・堅牢 / security_patch_shield | 1 | 0 | 8 | C | statusGuard・block | 次のデバフを2回防ぐ＋FW8。 |
| emergency_reboot | 緊急再起動 | common | uncommon | Lv.1 | 1 | 0 | 5 | C | cleanse・block | デバフを1種類浄化＋FW5。 |
| emergency_reboot | 緊急再起動 | common | uncommon | Lv.2 | 1 | 0 | 7 | C | cleanse・block | デバフを2種類浄化＋FW7。 |
| emergency_reboot | 緊急再起動 | common | uncommon | 緊急再起動・緊急 / emergency_reboot_fast | 1 | 0 | 6 | C | cleanse・block・heal | デバフを2種類浄化＋FW6＋HP3回復。 |
| emergency_reboot | 緊急再起動 | common | uncommon | 緊急再起動・堅牢 / emergency_reboot_shield | 1 | 0 | 12 | C | block・statusGuard | FW12＋次のデバフを1回防ぐ。 |
| ssh_brute | SSH辞書攻撃 | common | common | Lv.1 | 1 | 6 | 0 | C | damage | 6ダメージ。 |
| ssh_brute | SSH辞書攻撃 | common | common | Lv.2 | 1 | 9 | 0 | C | damage | 9ダメージ。 |
| ssh_brute | SSH辞書攻撃 | common | common | 総当たり連打 / ssh_rapid | 1 | 12 | 0 | C | damage | 4ダメージを3回。 |
| ssh_brute | SSH辞書攻撃 | common | common | 認証突破 / ssh_breaker | 2 | 18 | 0 | C | damage | 18ダメージ。 |
| firewall | ファイアウォール | common | common | Lv.1 | 1 | 0 | 5 | C | block | FW5。 |
| firewall | ファイアウォール | common | common | Lv.2 | 1 | 0 | 8 | C | block | FW8。 |
| firewall | ファイアウォール | common | common | 多層防御 / fw_layered | 1 | 0 | 12 | C | block | FW12。 |
| firewall | ファイアウォール | common | common | リバーストラップ / fw_trap | 1 | 0 | 7 | C | block・retaliate | FW7＋次に受ける攻撃に5反撃。 |
| ddos | DDoSフラッド | common | common | Lv.1 | 1 | 6 | 0 | C | damage | 3ダメージを2回。 |
| ddos | DDoSフラッド | common | common | Lv.2 | 1 | 8 | 0 | C | damage | 4ダメージを2回。 |
| ddos | DDoSフラッド | common | common | ボットネット / ddos_botnet | 2 | 12 | 0 | C | damage | 敵全体に12ダメージ。 |
| ddos | DDoSフラッド | common | common | 過負荷 / ddos_overload | 1 | 9 | 0 | C | damage・jam | 3ダメージを3回＋ジャミング1T。 |
| port_scan | ポートスキャン | common | common | Lv.1 | 0 | 0 | 0 | S | draw | 1枚引く。 同じカードは1ターンに1回。 |
| port_scan | ポートスキャン | common | common | Lv.2 | 0 | 0 | 0 | S | draw | 2枚引く。 同じカードは1ターンに1回。 |
| port_scan | ポートスキャン | common | common | 全ポート走査 / scan_full | 1 | 0 | 0 | S | draw・energy | 2枚引く＋帯域1回復。 同じカードは1ターンに1回。 |
| port_scan | ポートスキャン | common | common | 脆弱性特定 / scan_vuln | 1 | 0 | 0 | C | nextAttackBonus | 次の攻撃＋8。 |
| session_hijack | セッションハイジャック | common | uncommon | Lv.1 | 1 | 5 | 0 | C | damage・nextCardDiscount | 5ダメージ＋次のカード−1EN。 |
| session_hijack | セッションハイジャック | common | uncommon | Lv.2 | 1 | 7 | 0 | C | damage・nextCardDiscount | 7ダメージ＋次のカード−1EN。 |
| session_hijack | セッションハイジャック | common | uncommon | トークン窃取 / hijack_token | 1 | 8 | 0 | C | damage・heal | 8ダメージ＋HP3回復。 |
| session_hijack | セッションハイジャック | common | uncommon | 権限奪取 / hijack_priv | 1 | 6 | 0 | C | damage・draw・nextCardDiscount | 6ダメージ＋1枚引く＋次のカード−1EN。 |
| sql_injection | SQLインジェクション | common | common | Lv.1 | 1 | 5 | 0 | C | damage | FW貫通5ダメージ。 |
| sql_injection | SQLインジェクション | common | common | Lv.2 | 1 | 7 | 0 | C | damage・vulnerable | FW貫通7＋脆弱2T。 |
| sql_injection | SQLインジェクション | common | common | UNION抽出 / sqli_union | 1 | 10 | 0 | C | damage・vulnerable | FW貫通5×2＋脆弱2T。 |
| sql_injection | SQLインジェクション | common | common | ブラインドSQLi / sqli_blind | 1 | 6 | 0 | C | damage・bonusIfDebuffed・vulnerable | FW貫通6(状態異常ならさらに+5)＋脆弱2T。 |
| waf_rule | WAFルール適用 | common | common | Lv.1 | 1 | 0 | 4 | C | block・draw | FW4＋1枚引く。 |
| waf_rule | WAFルール適用 | common | common | Lv.2 | 1 | 0 | 7 | C | block・draw | FW7＋1枚引く。 |
| waf_rule | WAFルール適用 | common | common | 厳格フィルタ / waf_strict | 1 | 0 | 10 | C | block・draw | FW10＋1枚引く。 |
| waf_rule | WAFルール適用 | common | common | 許可リスト最適化 / waf_cache | 1 | 0 | 6 | C | block・draw・nextCardDiscount | FW6＋1枚引く＋次のカード−1EN。 |
| arp_spoof | ARPスプーフィング | common | uncommon | Lv.1 | 1 | 4 | 0 | C | damage・nextAttackBonus | 敵全体に4ダメージ＋次の攻撃+4。 |
| arp_spoof | ARPスプーフィング | common | uncommon | Lv.2 | 1 | 6 | 0 | C | damage・nextAttackBonus | 敵全体に6ダメージ＋次の攻撃+5。 |
| arp_spoof | ARPスプーフィング | common | uncommon | 中間者攻撃 / arp_mitm | 1 | 5 | 0 | C | damage・nextAttackBonus・jam | 敵全体に5ダメージ＋次の攻撃+6＋敵全体にジャミング1T。 |
| arp_spoof | ARPスプーフィング | common | uncommon | ブロードキャスト嵐 / arp_storm | 2 | 13 | 0 | C | damage | 敵全体に13ダメージ。 |
| ping_sweep | Pingスイープ | common | common | Lv.1 | 1 | 4 | 0 | C | damage・draw | 4ダメージ＋1枚引く。 |
| ping_sweep | Pingスイープ | common | common | Lv.2 | 1 | 7 | 0 | C | damage・draw | 7ダメージ＋1枚引く。 |
| ping_sweep | Pingスイープ | common | common | ICMPストーム / ping_flood | 1 | 8 | 0 | C | damage・draw | 敵全体8＋1枚引く。 |
| ping_sweep | Pingスイープ | common | common | 経路追跡ロック / ping_tracer | 0 | 6 | 0 | S | damage・draw | 0EN・6ダメージ＋2枚引く。 同じカードは1ターンに1回。 |
| path_traversal | ディレクトリ遡上 | common | common | Lv.1 | 1 | 4 | 0 | C | stripBlock・damage | 敵FWを全て破壊＋4ダメージ。 |
| path_traversal | ディレクトリ遡上 | common | common | Lv.2 | 1 | 7 | 0 | C | stripBlock・damage | 敵FWを全て破壊＋7ダメージ。 |
| path_traversal | ディレクトリ遡上 | common | common | 設定ファイル直読 / path_etc | 1 | 11 | 0 | C | stripBlock・damage・vulnerable | 敵FW全破壊＋11＋脆弱2T。 |
| path_traversal | ディレクトリ遡上 | common | common | 全階層アンロック / path_wide | 1 | 8 | 0 | C | stripBlock・damage | 敵全体のFW全破壊＋全体8。 |
| packet_sniff | パケット盗聴 | common | common | Lv.1 | 1 | 0 | 0 | C | draw・nextCardDiscount | 1枚引く＋次のカード−1EN。 |
| packet_sniff | パケット盗聴 | common | common | Lv.2 | 1 | 0 | 0 | C | draw・nextCardDiscount | 2枚引く＋次のカード−1EN。 |
| packet_sniff | パケット盗聴 | common | common | ディープパケット解析 / sniff_deep | 0 | 0 | 0 | S | draw・nextCardDiscount | 0EN・2枚引く＋次カード−1EN。 同じカードは1ターンに1回。 |
| packet_sniff | パケット盗聴 | common | common | 平文クレデンシャル奪取 / sniff_hijack | 1 | 0 | 0 | C | draw・nextCardDiscount・nextAttackBonus | 2枚引く＋次カード−2EN＋次攻撃+4。 |
| cmd_inject | OSコマンド注入 | common | common | Lv.1 | 1 | 4 | 0 | C | damage・bonusIfDebuffed | 4ダメージ(敵が状態異常ならさらに+6)。 |
| cmd_inject | OSコマンド注入 | common | common | Lv.2 | 1 | 6 | 0 | C | damage・bonusIfDebuffed | 6ダメージ(状態異常ならさらに+9)。 |
| cmd_inject | OSコマンド注入 | common | common | リバースシェル奪取 / cmd_shell | 1 | 8 | 0 | C | damage・bonusIfDebuffed | 8ダメージ(状態異常ならさらに+14)。 |
| cmd_inject | OSコマンド注入 | common | common | パイプライン連鎖 / cmd_pipe | 1 | 6 | 0 | C | damage・bonusIfDebuffed | 敵全体6(状態異常の敵にはさらに+10)。 |
| tls_shield | TLS1.3暗号防壁 | common | common | Lv.1 | 2 | 0 | 12 | C | block | FW12。 |
| tls_shield | TLS1.3暗号防壁 | common | common | Lv.2 | 2 | 0 | 16 | C | block | FW16。 |
| tls_shield | TLS1.3暗号防壁 | common | common | 相互証明書イージス / tls_mtls | 2 | 0 | 24 | C | block | FW24。 |
| tls_shield | TLS1.3暗号防壁 | common | common | 完全前方秘匿カウンター / tls_pfs | 2 | 0 | 16 | D | block・shieldBash | FW16＋現在のFW値のダメージ。 |
| dns_spoof | DNSキャッシュ汚染 | common | common | Lv.1 | 1 | 0 | 0 | C | vulnerable・draw | 敵全体に脆弱2T＋1枚引く。 |
| dns_spoof | DNSキャッシュ汚染 | common | common | Lv.2 | 1 | 0 | 0 | C | vulnerable・draw | 敵全体に脆弱3T＋1枚引く。 |
| dns_spoof | DNSキャッシュ汚染 | common | common | ルートDNS掌握 / dns_poison | 0 | 0 | 0 | S | vulnerable・jam・draw | 0EN・全体脆弱2T＋ジャミング1T＋1枚引く。 同じカードは1ターンに1回。 |
| dns_spoof | DNSキャッシュ汚染 | common | common | シンクホール誘導 / dns_sinkhole | 1 | 0 | 0 | C | vulnerable・nextAttackBonus・draw | 全体脆弱3T＋次の攻撃+5＋1枚引く。 |
| sandbox_guard | サンドボックス隔離 | common | common | Lv.1 | 1 | 0 | 5 | C | block・purgeNoise | FW5＋全ノイズ消去(1枚につきFW+3)。 |
| sandbox_guard | サンドボックス隔離 | common | common | Lv.2 | 1 | 0 | 8 | C | block・purgeNoise | FW8＋全ノイズ消去(1枚につきFW+4)。 |
| sandbox_guard | サンドボックス隔離 | common | common | 隔離検体逆噴射 / sb_detonate | 1 | 0 | 8 | C | block・purgeNoise | FW8＋ノイズ消去1枚につきFW+4＆全体6ダメージ。 |
| sandbox_guard | サンドボックス隔離 | common | common | 検体リバース解析 / sb_analyze | 1 | 0 | 9 | C | block・purgeNoise・draw | FW9＋1ドロー＋ノイズ1枚につきFW+4＆1ドロー。 |
| privilege_reset | 特権トークン失効 | common | uncommon | Lv.1 | 1 | 0 | 6 | C | clearEnemyBuff・block・draw | 敵全体の攻撃強化を0に戻す＋FW6＋1枚引く。 |
| privilege_reset | 特権トークン失効 | common | uncommon | Lv.2 | 1 | 0 | 9 | C | clearEnemyBuff・block・draw | 敵全体の攻撃強化を解除＋FW9＋1枚引く。 |
| privilege_reset | 特権トークン失効 | common | uncommon | 強制アカウント凍結 / reset_lockdown | 1 | 0 | 11 | C | clearEnemyBuff・jam・block・draw | 敵バフ解除＋全体ジャム2T＋FW11＋1ドロー。 |
| privilege_reset | 特権トークン失効 | common | uncommon | 権限剥奪カウンター / reset_punish | 1 | 0 | 8 | C | clearEnemyBuff・stripBlock・block | 敵全体のバフ解除＋敵全体のFWを奪う＋FW8。 |
| credential_stuffing | パスワードリスト攻撃 | common | common | Lv.1 | 1 | 4 | 0 | C | damage・bonusAfterAttacks | 4ダメージ＋先に攻撃カードを1枚以上使っていれば追加4。 |
| credential_stuffing | パスワードリスト攻撃 | common | common | Lv.2 | 1 | 5 | 0 | C | damage・bonusAfterAttacks | 5ダメージ＋先に攻撃カードを1枚以上使っていれば追加6。 |
| credential_stuffing | パスワードリスト攻撃 | common | common | リスト一斉照合 / stuffing_list | 1 | 6 | 0 | C | damage・bonusAfterAttacks | 3ダメージを2回＋先に攻撃カードを1枚以上使っていれば追加5。 |
| credential_stuffing | パスワードリスト攻撃 | common | common | 使い回し突破 / stuffing_reuse | 1 | 5 | 3 | C | damage・bonusAfterAttacks・block | 5ダメージ＋先に攻撃カードを1枚以上使っていれば追加6＋FW3。 |
| phishing_mail | フィッシングメール | common | common | Lv.1 | 1 | 4 | 0 | C | damage・jam | 4ダメージ＋ジャミング1T。 |
| phishing_mail | フィッシングメール | common | common | Lv.2 | 1 | 6 | 0 | C | damage・jam | 6ダメージ＋ジャミング1T。 |
| phishing_mail | フィッシングメール | common | common | スピアフィッシング / spear_phishing | 1 | 8 | 0 | C | damage・jam | 8ダメージ＋ジャミング2T。 |
| phishing_mail | フィッシングメール | common | common | 大量配信キット / phishing_kit | 1 | 3 | 0 | C | damage・jam | 敵全体に3ダメージ＋敵全体にジャミング1T。 |
| log_monitor | ログ監視 | common | common | Lv.1 | 1 | 0 | 5 | C | block・nextTurn | FW5＋次のターン開始時に1枚引く。 |
| log_monitor | ログ監視 | common | common | Lv.2 | 1 | 0 | 7 | C | block・nextTurn | FW7＋次のターン開始時に1枚引く。 |
| log_monitor | ログ監視 | common | common | SIEM相関分析 / siem_alert | 1 | 0 | 5 | C | block・nextTurn | FW5＋次のターン開始時に2枚引く。 |
| log_monitor | ログ監視 | common | common | 長期ログ保管 / log_retention | 1 | 0 | 6 | C | block・nextTurn | FW6＋次のターン開始時にFW4と1枚引く。 |
| vpn_tunnel | VPNトンネル | common | common | Lv.1 | 1 | 0 | 4 | C | block・nextCardDiscount | FW4＋次のカード−1EN。 |
| vpn_tunnel | VPNトンネル | common | common | Lv.2 | 1 | 0 | 6 | C | block・nextCardDiscount | FW6＋次のカード−1EN。 |
| vpn_tunnel | VPNトンネル | common | common | スプリットトンネル / vpn_split | 1 | 0 | 4 | C | block・nextCardDiscount・draw | FW4＋次のカード−1EN＋1枚引く。 |
| vpn_tunnel | VPNトンネル | common | common | キルスイッチ / vpn_killswitch | 1 | 0 | 8 | C | block・statusGuard | FW8＋次のデバフを1回防ぐ。 |
| backup_recovery | バックアップ復旧 | common | common | Lv.1 | 1 | 0 | 4 | C | block・heal | FW4＋HP2回復。 |
| backup_recovery | バックアップ復旧 | common | common | Lv.2 | 1 | 0 | 6 | C | block・heal | FW6＋HP3回復。 |
| backup_recovery | バックアップ復旧 | common | common | 差分バックアップ / backup_incremental | 1 | 0 | 5 | C | block・heal・draw | FW5＋HP3回復＋1枚引く。 |
| backup_recovery | バックアップ復旧 | common | common | オフライン保管 / backup_offline | 1 | 0 | 6 | C | block・heal・nextTurn | FW6＋HP2回復＋次のターン開始時にFW5。 |
| keylogger | キーロガー | common | common | Lv.1 | 1 | 0 | 0 | C | nextAttackBonus・draw | 次の攻撃+3＋1枚引く。 |
| keylogger | キーロガー | common | common | Lv.2 | 1 | 0 | 0 | C | nextAttackBonus・draw | 次の攻撃+5＋1枚引く。 |
| keylogger | キーロガー | common | common | 入力全記録 / keylog_capture | 1 | 0 | 0 | C | nextAttackBonus・draw | 次の攻撃+4＋2枚引く。 |
| keylogger | キーロガー | common | common | 常駐型ロガー / keylog_resident | 1 | 0 | 0 | D | persistent | 毎ターン攻撃+2。戦闘中1回。 |
| ids_alert | 侵入検知アラート | common | common | Lv.1 | 1 | 0 | 5 | C | block・clearEnemyBuff | FW5＋敵1体の攻撃強化を解除。 |
| ids_alert | 侵入検知アラート | common | common | Lv.2 | 1 | 0 | 7 | C | block・clearEnemyBuff | FW7＋敵1体の攻撃強化を解除。 |
| ids_alert | 侵入検知アラート | common | common | 自動遮断 / ids_autoblock | 1 | 0 | 6 | C | block・clearEnemyBuff・jam | FW6＋敵1体の攻撃強化を解除＋ジャミング1T。 |
| ids_alert | 侵入検知アラート | common | common | センサー網 / ids_sensor_grid | 1 | 0 | 6 | C | block・clearEnemyBuff | FW6＋敵全体の攻撃強化を解除。 |
| password_spray | パスワードスプレー | common | common | Lv.1 | 1 | 2 | 0 | C | damage・vulnerable | 敵全体に2ダメージ＋敵全体に脆弱1T。 |
| password_spray | パスワードスプレー | common | common | Lv.2 | 1 | 3 | 0 | C | damage・vulnerable | 敵全体に3ダメージ＋敵全体に脆弱1T。 |
| password_spray | パスワードスプレー | common | common | 低速スプレー / spray_slow | 1 | 3 | 0 | C | damage・vulnerable | 敵全体に3ダメージ＋敵全体に脆弱2T。 |
| password_spray | パスワードスプレー | common | common | 全アカウント試行 / spray_wide | 1 | 4 | 0 | C | damage・vulnerable | 敵全体に2ダメージを2回＋敵全体に脆弱1T。 |
| buffer_overflow | バッファオーバーフロー | common | common | Lv.1 | 1 | 4 | 0 | C | damage・executeDamage | 4ダメージ(HP半分以下の敵にはさらに+6)。 |
| buffer_overflow | バッファオーバーフロー | common | common | Lv.2 | 1 | 6 | 0 | C | damage・executeDamage | 6ダメージ(HP半分以下の敵にはさらに+8)。 |
| buffer_overflow | バッファオーバーフロー | common | common | ROPチェーン / overflow_rop | 1 | 5 | 0 | C | damage・executeDamage | FW貫通5ダメージ(HP半分以下の敵にはさらに+8)。 |
| buffer_overflow | バッファオーバーフロー | common | common | ヒープ破壊 / overflow_heap | 1 | 6 | 0 | B | damage・executeDamage | 3ダメージを2回(HP半分以下の敵にはさらに+6)。 |
| proxy_relay | プロキシ中継 | common | common | Lv.1 | 1 | 0 | 3 | C | block・stripBlock | FW3＋敵のFWを奪い取る。 |
| proxy_relay | プロキシ中継 | common | common | Lv.2 | 1 | 0 | 5 | C | block・stripBlock | FW5＋敵のFWを奪い取る。 |
| proxy_relay | プロキシ中継 | common | common | リバースプロキシ / proxy_reverse | 1 | 0 | 5 | C | block・stripBlock | FW5＋敵全体のFWを奪い取る。 |
| proxy_relay | プロキシ中継 | common | common | キャッシュ中継 / proxy_cache | 1 | 0 | 5 | C | block・stripBlock・draw | FW5＋敵のFWを奪い取る＋1枚引く。 |
| exploit_db | エクスプロイトDB検索 | common | uncommon | Lv.1 | 1 | 0 | 0 | D | repeatNextAttack | 次の攻撃カードを2回発動。 |
| exploit_db | エクスプロイトDB検索 | common | uncommon | Lv.2 | 1 | 0 | 0 | D | repeatNextAttack・draw | 次の攻撃カードを2回発動＋1枚引く。 |
| exploit_db | エクスプロイトDB検索 | common | uncommon | PoC即時実行 / exploit_poc | 0 | 0 | 0 | D | repeatNextAttack | 次の攻撃カードを2回発動。 |
| exploit_db | エクスプロイトDB検索 | common | uncommon | エクスプロイト武器化 / exploit_weaponize | 1 | 0 | 0 | D | repeatNextAttack・nextAttackBonus | 次の攻撃カードを2回発動＋次の攻撃+3。 |
| incident_response | インシデント対応 | common | uncommon | Lv.1 | 1 | 0 | 0 | C | heal・cleanse | HP4回復＋デバフを1種類浄化。 |
| incident_response | インシデント対応 | common | uncommon | Lv.2 | 1 | 0 | 0 | C | heal・cleanse | HP6回復＋デバフを1種類浄化。 |
| incident_response | インシデント対応 | common | uncommon | フォレンジック調査 / ir_forensics | 1 | 0 | 0 | C | heal・cleanse | HP4回復＋デバフを2種類浄化(1種類ごとに1枚引く)。 |
| incident_response | インシデント対応 | common | uncommon | 被害の封じ込め / ir_containment | 1 | 0 | 8 | C | heal・block | HP4回復＋FW8。 |
| zero_click | ゼロクリック攻撃 | common | uncommon | Lv.1 | 0 | 4 | 0 | C | damage | FW貫通4ダメージ。1ターン1回。 |
| zero_click | ゼロクリック攻撃 | common | uncommon | Lv.2 | 0 | 6 | 0 | C | damage | FW貫通6ダメージ。1ターン1回。 |
| zero_click | ゼロクリック攻撃 | common | uncommon | 連鎖侵入 / zero_click_chain | 0 | 4 | 0 | C | damage・draw | FW貫通4ダメージ＋1枚引く。1ターン1回。 |
| zero_click | ゼロクリック攻撃 | common | uncommon | 無通知実行 / zero_click_silent | 0 | 4 | 0 | C | damage・vulnerable | FW貫通4ダメージ＋脆弱1T。1ターン1回。 |
| lateral_move | ラテラルムーブメント | common | uncommon | Lv.1 | 1 | 6 | 0 | C | damage・damage | 敵全体に3ダメージ＋対象にさらに+3。 |
| lateral_move | ラテラルムーブメント | common | uncommon | Lv.2 | 1 | 8 | 0 | C | damage・damage | 敵全体に4ダメージ＋対象にさらに+4。 |
| lateral_move | ラテラルムーブメント | common | uncommon | 踏み台侵入 / lateral_pivot | 1 | 9 | 0 | C | damage・damage・draw | 敵全体に3ダメージ＋対象にさらに+6＋1枚引く。 |
| lateral_move | ラテラルムーブメント | common | uncommon | 自己伝播 / lateral_worm | 1 | 6 | 0 | C | damage | 敵全体に3ダメージを2回。 |
| threat_hunt | 脅威ハンティング | common | uncommon | Lv.1 | 1 | 0 | 0 | C | draw・nextTurn | 2枚引く＋次のターン開始時に1枚引く。 |
| threat_hunt | 脅威ハンティング | common | uncommon | Lv.2 | 1 | 0 | 0 | C | draw・nextTurn | 3枚引く＋次のターン開始時に1枚引く。 |
| threat_hunt | 脅威ハンティング | common | uncommon | 仮説検証 / hunt_hypothesis | 1 | 0 | 0 | C | draw・nextAttackBonus | 2枚引く＋次の攻撃+5。 |
| threat_hunt | 脅威ハンティング | common | uncommon | 全端末調査 / hunt_sweep | 1 | 0 | 0 | C | draw・vulnerable | 2枚引く＋敵全体に脆弱1T。 |
| cryptojack | クリプトジャッキング | common | uncommon | Lv.1 | 1 | 0 | 0 | C | nextTurn | 次のターン開始時に帯域+2。1ターン1回。 |
| cryptojack | クリプトジャッキング | common | uncommon | Lv.2 | 1 | 0 | 0 | C | draw・nextTurn | 1枚引く＋次のターン開始時に帯域+2。1ターン1回。 |
| cryptojack | クリプトジャッキング | common | uncommon | マイニングプール / cryptojack_pool | 0 | 0 | 0 | C | nextTurn | 次のターン開始時に帯域+1と1枚引く。1ターン1回。 |
| cryptojack | クリプトジャッキング | common | uncommon | 大規模採掘 / cryptojack_farm | 1 | 0 | 0 | C | nextTurn | 次のターン開始時に帯域+2と2枚引く。1ターン1回。 |
| rootkit | ルートキット | common | uncommon | Lv.1 | 2 | 0 | 0 | D | persistent | 毎ターンドロー+1。戦闘中1回。 |
| rootkit | ルートキット | common | uncommon | Lv.2 | 1 | 0 | 0 | D | persistent | 毎ターンドロー+1。戦闘中1回。 |
| rootkit | ルートキット | common | uncommon | カーネル常駐 / rootkit_kernel | 1 | 0 | 6 | D | persistent・block | 毎ターンドロー+1＋FW6。戦闘中1回。 |
| rootkit | ルートキット | common | uncommon | ブートキット / rootkit_bootkit | 1 | 0 | 0 | D | persistent・nextAttackBonus | 毎ターンドロー+1＋次の攻撃+5。戦闘中1回。 |
| bug_bounty | バグバウンティ | common | uncommon | Lv.1 | 1 | 0 | 0 | C | targetVulnerable・nextAttackBonus | 敵1体に脆弱2T＋次の攻撃+3。 |
| bug_bounty | バグバウンティ | common | uncommon | Lv.2 | 1 | 0 | 0 | C | targetVulnerable・nextAttackBonus | 敵1体に脆弱2T＋次の攻撃+5。 |
| bug_bounty | バグバウンティ | common | uncommon | 優先度判定 / bounty_triage | 1 | 0 | 0 | C | targetVulnerable・nextAttackBonus・draw | 敵1体に脆弱2T＋次の攻撃+4＋1枚引く。 |
| bug_bounty | バグバウンティ | common | uncommon | 殿堂入り報告 / bounty_hall | 1 | 0 | 0 | C | vulnerable・nextAttackBonus | 敵全体に脆弱2T＋次の攻撃+4。 |
| apt_campaign | APT長期潜伏 | common | rare | Lv.1 | 2 | 0 | 0 | D | persistent・persistent | 毎ターンドロー+1＋毎ターン攻撃+2。戦闘中1回。 |
| apt_campaign | APT長期潜伏 | common | rare | Lv.2 | 1 | 0 | 0 | D | persistent・persistent | 毎ターンドロー+1＋毎ターン攻撃+2。戦闘中1回。 |
| apt_campaign | APT長期潜伏 | common | rare | 休眠潜伏 / apt_dormant | 1 | 0 | 0 | D | persistent・persistent | 毎ターンドロー+1＋毎ターンFW+3。戦闘中1回。 |
| apt_campaign | APT長期潜伏 | common | rare | 情報持ち出し / apt_exfil | 1 | 0 | 0 | D | persistent | 毎ターン攻撃+4。戦闘中1回。 |
| apt_campaign | APT長期潜伏 | common | rare | 多段C2 / apt_c2 | 1 | 0 | 0 | D | persistent・persistent | 毎ターン攻撃+2＋毎ターン反撃+3。戦闘中1回。 |
| zero_trust | ゼロトラスト移行 | common | rare | Lv.1 | 2 | 0 | 10 | C | block・statusGuard・nextTurn | FW10＋次のデバフを2回防ぐ＋次のターン開始時にFW5。 |
| zero_trust | ゼロトラスト移行 | common | rare | Lv.2 | 2 | 0 | 14 | C | block・statusGuard・nextTurn | FW14＋次のデバフを2回防ぐ＋次のターン開始時にFW6。 |
| zero_trust | ゼロトラスト移行 | common | rare | マイクロセグメント / zt_microseg | 2 | 0 | 10 | C | block・jam・statusGuard | FW10＋敵全体にジャミング1T＋次のデバフを2回防ぐ。 |
| zero_trust | ゼロトラスト移行 | common | rare | 継続的検証 / zt_continuous | 2 | 0 | 8 | C | block・nextTurn | FW8＋次のターン開始時にFW8と1枚引く。 |
| zero_trust | ゼロトラスト移行 | common | rare | 最小権限 / zt_least | 1 | 0 | 9 | C | block・statusGuard | FW9＋次のデバフを1回防ぐ。 |
| wormable_exploit | ワーム化エクスプロイト | common | rare | Lv.1 | 2 | 6 | 0 | C | damage・executeDamage | 敵全体にFW貫通6ダメージ(HP半分以下の敵にはさらに+6)。 |
| wormable_exploit | ワーム化エクスプロイト | common | rare | Lv.2 | 2 | 8 | 0 | C | damage・executeDamage | 敵全体にFW貫通8ダメージ(HP半分以下の敵にはさらに+8)。 |
| wormable_exploit | ワーム化エクスプロイト | common | rare | 永続感染 / worm_eternal | 2 | 14 | 0 | C | damage | 敵全体にFW貫通7ダメージを2回。 |
| wormable_exploit | ワーム化エクスプロイト | common | rare | 標的型変異 / worm_targeted | 2 | 16 | 0 | C | damage・executeDamage | FW貫通16ダメージ(HP半分以下の敵にはさらに+12)。 |
| wormable_exploit | ワーム化エクスプロイト | common | rare | 潜伏型 / worm_silent | 1 | 5 | 0 | C | damage・executeDamage・draw | 敵全体にFW貫通5ダメージ(HP半分以下の敵にはさらに+6)＋1枚引く。 |
| script_auto | スクリプト自動化 | balanced | uncommon | Lv.1 | 1 | 0 | 0 | C | nextAttackBonus | 次の攻撃＋3。 |
| script_auto | スクリプト自動化 | balanced | uncommon | Lv.2 | 1 | 0 | 0 | C | nextAttackBonus | 次の攻撃＋5。 |
| script_auto | スクリプト自動化 | balanced | uncommon | 並列実行 / auto_parallel | 1 | 0 | 0 | D | repeatNextAttack | 次の攻撃カードを2回発動。 |
| script_auto | スクリプト自動化 | balanced | uncommon | マクロ化 / auto_macro | 0 | 0 | 0 | S | draw・nextCardDiscount | 1枚引く＋次のカード−1EN。 同じカードは1ターンに1回。 |
| honeypot | ハニーポット展開 | blue | uncommon | Lv.1 | 1 | 0 | 5 | C | block・retaliate | FW5＋反撃4。 |
| honeypot | ハニーポット展開 | blue | uncommon | Lv.2 | 1 | 0 | 7 | C | block・retaliate | FW7＋反撃6。 |
| honeypot | ハニーポット展開 | blue | uncommon | ミラー罠 / honey_mirror | 1 | 0 | 9 | C | block・retaliate | FW9＋反撃9。 |
| honeypot | ハニーポット展開 | blue | uncommon | タールピット / honey_tar | 1 | 0 | 6 | C | block・retaliate・targetJam | FW6＋反撃4＋敵1体にジャミング1T。 |
| zero_day | ゼロデイ攻撃 | red | rare | Lv.1 | 2 | 14 | 0 | C | damage | FW貫通14ダメージ。 |
| zero_day | ゼロデイ攻撃 | red | rare | Lv.2 | 2 | 20 | 0 | C | damage | FW貫通20ダメージ。 |
| zero_day | ゼロデイ攻撃 | red | rare | RCE特化型 / zd_rce | 2 | 28 | 0 | C | damage | FW貫通28ダメージ。 |
| zero_day | ゼロデイ攻撃 | red | rare | ワーム拡散 / zd_worm | 2 | 18 | 0 | C | damage | 敵全体にFW貫通18ダメージ。 |
| zero_day | ゼロデイ攻撃 | red | rare | エクスプロイト連鎖 / zd_chain | 0 | 14 | 0 | S | damage・draw | 0EN・FW貫通14＋2枚引く。同じカードは1ターンに1回。 |
| backdoor | バックドア常駐 | balanced | rare | Lv.1 | 2 | 0 | 0 | D | persistent | 戦闘中、毎ターンFW+3。戦闘中1回。 |
| backdoor | バックドア常駐 | balanced | rare | Lv.2 | 1 | 0 | 0 | D | persistent | 戦闘中、毎ターンFW+4。戦闘中1回。 |
| backdoor | バックドア常駐 | balanced | rare | Root権限常駐 / bd_root | 1 | 0 | 0 | D | persistent・draw | 毎ターン帯域+1＋1枚引く。戦闘中1回。 |
| backdoor | バックドア常駐 | balanced | rare | C2ビーコン / bd_beacon | 1 | 0 | 0 | D | persistent・persistent | 毎ターン「次の攻撃+4」＆ドロー+1。戦闘中1回。 |
| backdoor | バックドア常駐 | balanced | rare | ステルス防壁 / bd_cloak | 1 | 0 | 0 | D | persistent | 戦闘中、毎ターンFW+6。戦闘中1回。 |
| syn_ack_shield | SYNクッキー防御 | blue | common | Lv.1 | 1 | 0 | 4 | C | block・nextAttackBonus | FW4＋次の攻撃+2。 |
| syn_ack_shield | SYNクッキー防御 | blue | common | Lv.2 | 1 | 0 | 7 | C | block・nextAttackBonus | FW7＋次の攻撃+3。 |
| syn_ack_shield | SYNクッキー防御 | blue | common | コネクション防壁 / syn_guard | 1 | 0 | 11 | C | block・nextAttackBonus | FW11＋次の攻撃+4。 |
| syn_ack_shield | SYNクッキー防御 | blue | common | ACKリフレクト / syn_counter | 1 | 0 | 7 | C | block・nextAttackBonus・retaliate | FW7＋次攻撃+6＋反撃4。 |
| xss_reflect | 反射型XSS | blue | common | Lv.1 | 1 | 5 | 0 | C | damage・retaliate | 5ダメージ＋反撃4。 |
| xss_reflect | 反射型XSS | blue | common | Lv.2 | 1 | 8 | 0 | C | damage・retaliate | 8ダメージ＋反撃6。 |
| xss_reflect | 反射型XSS | blue | common | 格納型XSS罠 / xss_stored | 1 | 10 | 0 | C | damage・retaliate | 10ダメージ＋反撃9。 |
| xss_reflect | 反射型XSS | blue | common | DOM汚染連鎖 / xss_dom | 1 | 8 | 0 | C | damage・retaliate・jam | 敵全体8＋反撃6＋ジャミング1T。 |
| log_tamper | ログ改ざん消去 | balanced | common | Lv.1 | 0 | 0 | 4 | C | block | 0EN・FW4。 |
| log_tamper | ログ改ざん消去 | balanced | common | Lv.2 | 0 | 0 | 7 | C | block | 0EN・FW7。 |
| log_tamper | ログ改ざん消去 | balanced | common | 完全ステルス化 / log_ghost | 0 | 0 | 10 | S | block・draw | 0EN・FW10＋1枚引く。 同じカードは1ターンに1回。 |
| log_tamper | ログ改ざん消去 | balanced | common | ノイズ洗浄防壁 / log_purge | 0 | 0 | 6 | C | block・purgeNoise | 0EN・FW6＋全ノイズ消去(1枚ごとFW+5・1ドロー)。 |
| csrf_forge | CSRF偽装要求 | blue | common | Lv.1 | 1 | 3 | 0 | C | stripBlock・damage | 敵のFWを奪い取る＋3ダメージ。 |
| csrf_forge | CSRF偽装要求 | blue | common | Lv.2 | 1 | 6 | 0 | C | stripBlock・damage | 敵のFWを奪い取る＋6ダメージ。 |
| csrf_forge | CSRF偽装要求 | blue | common | 管理者権限乗っ取り / csrf_admin | 1 | 10 | 0 | C | stripBlock・damage | 敵FWを奪い取る＋10ダメージ。 |
| csrf_forge | CSRF偽装要求 | blue | common | 一斉リクエスト偽造 / csrf_mass | 1 | 6 | 0 | C | stripBlock・damage | 敵全体のFWを奪い取る＋全体6。 |
| thermal_spike | CPU熱暴走 | thermal | common | Lv.1 | 1 | 3 | 0 | C | damage・burn | 3ダメージ＋ウイルス3。 |
| thermal_spike | CPU熱暴走 | thermal | common | Lv.2 | 1 | 5 | 0 | C | damage・burn | 5ダメージ＋ウイルス5。 |
| thermal_spike | CPU熱暴走 | thermal | common | シリコン融解 / thermal_melt | 1 | 6 | 0 | C | damage・burn | 6ダメージ＋ウイルス8。 |
| thermal_spike | CPU熱暴走 | thermal | common | クロック爆縮 / thermal_burst | 1 | 0 | 0 | D | burn・triggerBurn | ウイルス4を付与し、すぐウイルスダメージを発動。 |
| rate_limit | レートリミット制御 | blue | common | Lv.1 | 1 | 0 | 4 | C | block・jam | FW4＋敵全体にジャミング1T。 |
| rate_limit | レートリミット制御 | blue | common | Lv.2 | 1 | 0 | 7 | C | block・jam | FW7＋敵全体にジャミング1T。 |
| rate_limit | レートリミット制御 | blue | common | 帯域スロットリング / rate_throttle | 1 | 0 | 10 | C | block・jam | FW10＋敵全体にジャミング2T。 |
| rate_limit | レートリミット制御 | blue | common | Nullルート廃棄 / rate_blackhole | 1 | 0 | 7 | C | block・jam・clearEnemyBuff | FW7＋全体ジャミング2T＋敵の攻撃強化を解除。 |
| fuzz_probe | ファジング連打 | red | common | Lv.1 | 1 | 6 | 0 | C | damage | 2ダメージを3回。 |
| fuzz_probe | ファジング連打 | red | common | Lv.2 | 1 | 9 | 0 | C | damage | 3ダメージを3回。 |
| fuzz_probe | ファジング連打 | red | common | カバレッジ誘導連撃 / fuzz_guided | 1 | 12 | 0 | C | damage | 3ダメージを4回。 |
| fuzz_probe | ファジング連打 | red | common | メモリ破壊クラッシュ / fuzz_crash | 1 | 9 | 0 | C | damage・vulnerable | 3ダメージ×3回＋脆弱2T。 |
| shield_slam | FWカウンター衝撃波 | blue | uncommon | Lv.1 | 1 | 0 | 3 | D | block・shieldBash | FW3を得て、現在のFWの半分のダメージ。 |
| shield_slam | FWカウンター衝撃波 | blue | uncommon | Lv.2 | 1 | 0 | 6 | D | block・shieldBash | FW6を得て、現在のFWの半分のダメージ。 |
| shield_slam | FWカウンター衝撃波 | blue | uncommon | 重装甲パイルバンカー / slam_overdrive | 1 | 0 | 6 | D | block・shieldBash | FW6＋FWをすべて使い、その2.5倍のダメージ(最大40)。 |
| shield_slam | FWカウンター衝撃波 | blue | uncommon | 全方位防壁放出 / slam_quake | 1 | 0 | 5 | D | block・shieldBash | FW5＋敵全体に現在のFW値のダメージ(FWは残る)。 |
| burn_detonate | サーマル起爆剤 | thermal | uncommon | Lv.1 | 1 | 4 | 0 | D | damage・burn・triggerBurn | 4ダメージ＋ウイルス2＋ウイルスを即時発動。 |
| burn_detonate | サーマル起爆剤 | thermal | uncommon | Lv.2 | 1 | 6 | 0 | D | damage・burn・triggerBurn | 6ダメージ＋ウイルス3＋ウイルスを即時発動。 |
| burn_detonate | サーマル起爆剤 | thermal | uncommon | 連鎖メルトダウン / det_double | 1 | 0 | 0 | D | burn・triggerBurn | ウイルス4を足し、ウイルスの2倍ダメージを即時発動。 |
| burn_detonate | サーマル起爆剤 | thermal | uncommon | 全域フラッシュオーバー / det_all | 1 | 6 | 0 | D | damage・triggerBurn | 敵全体6＋全体のウイルス×1.5倍を即時発動。 |
| packet_burst | 手札同期バースト | balanced | uncommon | Lv.1 | 1 | 4 | 0 | D | damage・handScaleDamage | 4＋残り手札枚数×2ダメージ。 |
| packet_burst | 手札同期バースト | balanced | uncommon | Lv.2 | 1 | 5 | 0 | D | damage・handScaleDamage | 5＋残り手札枚数×3ダメージ。 |
| packet_burst | 手札同期バースト | balanced | uncommon | バッファ充填砲 / burst_load | 1 | 6 | 0 | D | draw・damage・handScaleDamage | 2枚引いてから、6＋残り手札×2ダメージ。 |
| packet_burst | 手札同期バースト | balanced | uncommon | マルチキャスト弾幕 / burst_scatter | 1 | 5 | 0 | D | damage・handScaleDamage | 敵全体に5＋残り手札×3ダメージ。 |
| overvolt | オーバーボルテージ | balanced | uncommon | Lv.1 | 0 | 0 | 0 | C | selfDamage・energy・draw | 0EN・HP−3／帯域+2＋1枚引く。 |
| overvolt | オーバーボルテージ | balanced | uncommon | Lv.2 | 0 | 0 | 0 | C | selfDamage・energy・draw | 0EN・HP−2／帯域+2＋2枚引く。 |
| overvolt | オーバーボルテージ | balanced | uncommon | 極限クロック突破 / ov_surge | 0 | 0 | 0 | C | selfDamage・energy・draw | 0EN・HP−3／帯域+3＋2枚引く。 |
| overvolt | オーバーボルテージ | balanced | uncommon | 冷却コンデンサ併用 / ov_safe | 0 | 0 | 6 | C | block・energy・draw | 0EN・自傷なし／FW6＋帯域+2＋2枚引く。 |
| ransom_lock | ランサム暗号ロック | blue | uncommon | Lv.1 | 2 | 11 | 0 | C | damage・vulnerable・jam | 11ダメージ＋脆弱2T＋ジャミング2T。 |
| ransom_lock | ランサム暗号ロック | blue | uncommon | Lv.2 | 2 | 15 | 0 | C | damage・vulnerable・jam | 15ダメージ＋脆弱2T＋ジャミング2T。 |
| ransom_lock | ランサム暗号ロック | blue | uncommon | 二重脅迫ドレイン / ransom_extort | 2 | 16 | 0 | C | damage・vulnerable・jam・heal | 16ダメージ＋脆弱2T＋ジャム2T＋HP4回復。 |
| ransom_lock | ランサム暗号ロック | blue | uncommon | ネットワーク全域暗号化 / ransom_spread | 2 | 13 | 0 | C | damage・vulnerable・jam | 敵全体13＋全体に脆弱2T＆ジャミング2T。 |
| fortress_double | 冗長化クラスター防壁 | blue | uncommon | Lv.1 | 1 | 0 | 3 | C | block・doubleBlock | FW+3してから、現在のFWを2倍にする（増えるのは最大8）。 |
| fortress_double | 冗長化クラスター防壁 | blue | uncommon | Lv.2 | 1 | 0 | 5 | C | block・doubleBlock | FW+5してから、現在のFWを2倍にする（増えるのは最大10）。 |
| fortress_double | 冗長化クラスター防壁 | blue | uncommon | アクティブ・アクティブ要塞 / fort_citadel | 1 | 0 | 8 | C | block・doubleBlock | FW+8してから、現在のFWを2倍にする（増えるのは最大15）。 |
| fortress_double | 冗長化クラスター防壁 | blue | uncommon | 即時フェイルオーバー / fort_free | 0 | 0 | 5 | S | block・doubleBlock・draw | 0EN・FW+5→FW2倍（増えるのは最大6）＋1枚引く。 同じカードは1ターンに1回。 |
| ssrf_tunnel | SSRF内部プロキシ侵入 | red | uncommon | Lv.1 | 1 | 6 | 0 | C | stripBlock・damage | 敵FWを奪う＋FW貫通6ダメージ。 |
| ssrf_tunnel | SSRF内部プロキシ侵入 | red | uncommon | Lv.2 | 1 | 9 | 0 | C | stripBlock・damage | 敵FWを奪う＋FW貫通9ダメージ。 |
| ssrf_tunnel | SSRF内部プロキシ侵入 | red | uncommon | クラウドメタデータ奪取 / ssrf_meta | 1 | 12 | 0 | C | stripBlock・damage・energy | 敵FWを奪う＋貫通12＋帯域1回復。 |
| ssrf_tunnel | SSRF内部プロキシ侵入 | red | uncommon | 内部網ピボット連撃 / ssrf_pivot | 1 | 14 | 0 | C | stripBlock・damage | 敵FWを奪う＋FW貫通7×2連撃。 |
| kernel_panic | カーネルパニック誘発 | red | rare | Lv.1 | 2 | 22 | 0 | C | selfDamage・damage | HP−3／FW貫通22ダメージ。 |
| kernel_panic | カーネルパニック誘発 | red | rare | Lv.2 | 2 | 30 | 0 | C | selfDamage・damage | HP−3／FW貫通30ダメージ。 |
| kernel_panic | カーネルパニック誘発 | red | rare | Ring0完全崩壊 / kp_ring0 | 2 | 42 | 0 | C | selfDamage・damage | HP−4／FW貫通42ダメージ。 |
| kernel_panic | カーネルパニック誘発 | red | rare | 全ノード連鎖クラッシュ / kp_broadcast | 2 | 26 | 0 | C | selfDamage・damage | HP−3／敵全体にFW貫通26ダメージ。 |
| kernel_panic | カーネルパニック誘発 | red | rare | メモリダンプ吸収 / kp_vampire | 2 | 24 | 0 | C | damage・heal | 自傷なし／FW貫通24＋HP4回復。 |
| botnet_swarm | 自律ボットネット斉射 | red | rare | Lv.1 | 2 | 15 | 0 | C | damage | 敵全体に5ダメージ×3回。 |
| botnet_swarm | 自律ボットネット斉射 | red | rare | Lv.2 | 2 | 18 | 0 | C | damage | 敵全体に6ダメージ×3回。 |
| botnet_swarm | 自律ボットネット斉射 | red | rare | メガストーム斉射 / swarm_mirai | 2 | 24 | 0 | C | damage | 敵全体に6ダメージ×4回。 |
| botnet_swarm | 自律ボットネット斉射 | red | rare | 通信網飽和ジャミング / swarm_jam | 2 | 15 | 0 | C | damage・jam・vulnerable | 敵全体5×3回＋全体脆弱2T＆ジャム2T。 |
| botnet_swarm | 自律ボットネット斉射 | red | rare | 焼夷ボットクラスター / swarm_overheat | 1 | 12 | 0 | C | selfDamage・damage | 1EN・HP−3／敵全体に4ダメージ×3回。 |
| quantum_decrypt | 量子ショア暗号解読 | balanced | rare | Lv.1 | 1 | 0 | 0 | C | stripBlock・vulnerable・draw | 敵全体のFWを壊す＋全体脆弱1T＋1枚引く。 |
| quantum_decrypt | 量子ショア暗号解読 | balanced | rare | Lv.2 | 1 | 0 | 0 | C | stripBlock・vulnerable・draw | 敵全体のFWを壊す＋全体脆弱2T＋2枚引く。 |
| quantum_decrypt | 量子ショア暗号解読 | balanced | rare | ゼロレイテンシ復号 / qd_instant | 0 | 0 | 0 | S | stripBlock・vulnerable・draw・nextCardDiscount | 0EN・敵全体FW強奪＋脆弱2T＋1ドロー＋次−1EN。 同じカードは1ターンに1回。 |
| quantum_decrypt | 量子ショア暗号解読 | balanced | rare | 暗号鍵反転砲 / qd_crush | 1 | 0 | 5 | D | stripBlock・block・shieldBash | 敵全体FW強奪＋FW5＋現在のFWの半分を敵全体に与える。 |
| quantum_decrypt | 量子ショア暗号解読 | balanced | rare | 全方位プロトコル停止 / qd_total | 1 | 0 | 0 | C | stripBlock・clearEnemyBuff・vulnerable・jam | 全体FW強奪＋敵バフ解除＋脆弱2T＆ジャム2T。 |
| supply_chain | サプライチェーン汚染 | thermal | rare | Lv.1 | 1 | 3 | 0 | C | damage・burn・spreadBurn | 3ダメージ＋ウイルス4。対象のウイルスと同じ量を他の敵全員にも付ける。 |
| supply_chain | サプライチェーン汚染 | thermal | rare | Lv.2 | 1 | 4 | 0 | C | damage・burn・spreadBurn | 4ダメージ＋ウイルス6。対象のウイルスと同じ量を他の敵全員にも付ける。 |
| supply_chain | サプライチェーン汚染 | thermal | rare | 深層モジュール爆燃 / sc_ignite | 1 | 0 | 0 | D | burn・triggerBurn | ウイルス6を付与し、ウイルスの2倍ダメージを即時発動。 |
| supply_chain | サプライチェーン汚染 | thermal | rare | 全依存ライブラリ感染 / sc_pandemic | 1 | 8 | 0 | D | damage・burn・triggerBurn | 全体8＋ウイルス5＋全体のウイルス×1.5倍を即時発動。 |
| supply_chain | サプライチェーン汚染 | thermal | rare | 署名偽装アップデート / sc_stealth | 0 | 0 | 0 | S | burn・spreadBurn・draw | 0EN・ウイルス5。対象のウイルスと同じ量を他の敵全員にも付ける＋1枚引く。 同じカードは1ターンに1回。 |
| aegis_core | イージス防衛マトリクス | blue | rare | Lv.1 | 2 | 0 | 10 | C | block・doubleBlock | FW+10してから、現在のFWを2倍にする（増えるのは最大15）。 |
| aegis_core | イージス防衛マトリクス | blue | rare | Lv.2 | 2 | 0 | 14 | C | block・doubleBlock | FW+14してから、現在のFWを2倍にする（増えるのは最大20）。 |
| aegis_core | イージス防衛マトリクス | blue | rare | 不落の量子防壁 / aegis_bastion | 2 | 0 | 15 | C | block・doubleBlock・retaliate | FW+15→現在のFWを2倍（増えるのは最大20）＋反撃6。 |
| aegis_core | イージス防衛マトリクス | blue | rare | イージス荷電粒子砲 / aegis_judgment | 2 | 0 | 10 | D | block・doubleBlock・shieldBash | FW+10→FW2倍（増えるのは最大15）＋現在のFWの半分のダメージ。 |
| aegis_core | イージス防衛マトリクス | blue | rare | 常駐イージス守護核 / aegis_daemon | 1 | 0 | 10 | D | persistent・block | 1EN・毎ターンFW+6(戦闘中)＋即FW10。戦闘中1回。 |
| ai_fuzzer | 自律AIエクスプロイト生成 | red | rare | Lv.1 | 1 | 0 | 0 | C | draw・nextAttackBonus・nextCardDiscount | 2枚引く＋次の攻撃+4＋次のカード−1EN。 |
| ai_fuzzer | 自律AIエクスプロイト生成 | red | rare | Lv.2 | 1 | 0 | 0 | C | draw・nextAttackBonus・nextCardDiscount | 2枚引く＋次の攻撃+6＋次のカード−1EN。 |
| ai_fuzzer | 自律AIエクスプロイト生成 | red | rare | シンギュラリティ推論 / ai_zero | 0 | 0 | 0 | C | draw・nextAttackBonus・nextCardDiscount | 0EN・3枚引く＋次攻撃+6＋次カード−1EN。 |
| ai_fuzzer | 自律AIエクスプロイト生成 | red | rare | デュアルエージェント実行 / ai_twin | 1 | 0 | 0 | D | draw・nextAttackBonus・repeatNextAttack | 2枚引く＋次攻撃+5＋次の攻撃カードを2回発動。 |
| ai_fuzzer | 自律AIエクスプロイト生成 | red | rare | ノイズ学習逆利用 / ai_repurpose | 0 | 0 | 0 | C | purgeNoise・draw・energy | 0EN・全ノイズ消去(1枚ごと全体10＆FW5)＋2ドロー＋帯域+1。 |
| noise | ノイズ | colorless | common | Lv.1 | 0 | 0 | 0 | B |  | 使えない。戦闘が終わると消える。 |
| noise | ノイズ | colorless | common | Lv.2 | 0 | 0 | 0 | B |  | 使えない。戦闘が終わると消える。 |
| route_switch | 経路切替 | balanced | common | Lv.1 | 1 | 5 | 4 | C | damage・block | 5ダメージ＋FW4。 |
| route_switch | 経路切替 | balanced | common | Lv.2 | 1 | 7 | 6 | C | damage・block | 7ダメージ＋FW6。 |
| route_switch | 経路切替 | balanced | common | 短絡経路 / route_switch_shortcut | 1 | 10 | 0 | C | damage・draw | 10ダメージ＋1枚引く。 |
| route_switch | 経路切替 | balanced | common | 待避経路 / route_switch_fallback | 1 | 7 | 10 | C | damage・block | 7ダメージ＋FW10。 |
| buffer_restore | バッファ復元 | balanced | common | Lv.1 | 1 | 0 | 0 | D | recoverDiscard | 捨て札の最後の使用可能カード1枚を手札へ戻す。 |
| buffer_restore | バッファ復元 | balanced | common | Lv.2 | 1 | 0 | 3 | D | recoverDiscard・block | 捨て札の最後の使用可能カード1枚を戻し、FW3。 |
| buffer_restore | バッファ復元 | balanced | common | 深層復元 / buffer_restore_deep | 1 | 0 | 0 | D | recoverDiscard | 捨て札の最後の使用可能カード2枚を手札へ戻す。 |
| buffer_restore | バッファ復元 | balanced | common | 保護付き復元 / buffer_restore_secure | 1 | 0 | 7 | D | recoverDiscard・block | 捨て札の最後の使用可能カード1枚を戻し、FW7。 |
| burst_budget | 帯域の前借り | balanced | uncommon | Lv.1 | 1 | 0 | 0 | C | energy | 帯域+2。このカードは1ターン1回。 |
| burst_budget | 帯域の前借り | balanced | uncommon | Lv.2 | 1 | 0 | 3 | C | energy・block | 帯域+2、FW3。このカードは1ターン1回。 |
| burst_budget | 帯域の前借り | balanced | uncommon | 瞬間増速 / burst_budget_brief | 1 | 0 | 0 | C | selfDamage・energy | HPを2払い、帯域+3。 |
| burst_budget | 帯域の前借り | balanced | uncommon | 緩衝増速 / burst_budget_buffered | 1 | 0 | 7 | C | energy・block | 帯域+2、FW7。 |
| checkpoint_buffer | 中継バッファ | balanced | common | Lv.1 | 1 | 0 | 4 | C | block・nextTurn | FW4＋次のターン開始時にFW4。 |
| checkpoint_buffer | 中継バッファ | balanced | common | Lv.2 | 1 | 0 | 5 | C | block・nextTurn | FW5＋次のターン開始時にFW6。 |
| checkpoint_buffer | 中継バッファ | balanced | common | 広域バッファ / checkpoint_buffer_wide | 1 | 0 | 4 | C | block・nextTurn | FW4＋次のターン開始時に2枚引く。 |
| checkpoint_buffer | 中継バッファ | balanced | common | 固定バッファ / checkpoint_buffer_lock | 1 | 0 | 8 | C | block・nextTurn | FW8＋次のターン開始時にFW8。 |
| adaptive_packet | 可変パケット | balanced | uncommon | Lv.1 | 1 | 4 | 0 | D | damage・discardScale | 4ダメージ＋捨て札1枚につき1ダメージ(最大10)。 |
| adaptive_packet | 可変パケット | balanced | uncommon | Lv.2 | 1 | 5 | 0 | D | damage・discardScale | 5ダメージ＋捨て札1枚につき1ダメージ(最大14)。 |
| adaptive_packet | 可変パケット | balanced | uncommon | 分配パケット / adaptive_packet_spread | 1 | 3 | 0 | D | damage・discardScale | 敵全体に3ダメージ＋捨て札1枚につき敵全体に1ダメージ(最大10)。 |
| adaptive_packet | 可変パケット | balanced | uncommon | キャッシュ射出 / adaptive_packet_cache | 1 | 5 | 0 | D | damage・discardScale・discardScale | 5ダメージ＋捨て札1枚につき1ダメージとFW1(各最大12)。 |
| fallback_protocol | 退避プロトコル | balanced | rare | Lv.1 | 2 | 0 | 11 | C | block・nextCardDiscount | FW11＋次のカード−1EN。 |
| fallback_protocol | 退避プロトコル | balanced | rare | Lv.2 | 2 | 0 | 15 | C | block・nextCardDiscount | FW15＋次のカード−1EN。 |
| fallback_protocol | 退避プロトコル | balanced | rare | 連続切替 / fallback_protocol_cascade | 2 | 0 | 15 | C | block・nextCardDiscount | FW15＋次のカード−2EN。 |
| fallback_protocol | 退避プロトコル | balanced | rare | 退避回収 / fallback_protocol_reclaim | 2 | 0 | 18 | D | block・recoverDiscard | FW18＋捨て札の最後の使用可能カード1枚を戻す。 |
| rapid_entry | 先制連射 | red | common | Lv.1 | 0 | 2 | 0 | C | damage | 1ダメージを2回。 |
| rapid_entry | 先制連射 | red | common | Lv.2 | 0 | 4 | 0 | C | damage | 2ダメージを2回。 |
| rapid_entry | 先制連射 | red | common | 三連先制 / rapid_entry_triple | 0 | 6 | 0 | C | damage | 2ダメージを3回。 |
| rapid_entry | 先制連射 | red | common | 先制突破 / rapid_entry_breach | 1 | 10 | 0 | C | damage | FW貫通5ダメージを2回。 |
| expose_route | 弱点照準 | red | common | Lv.1 | 1 | 3 | 0 | C | targetVulnerable・damage | 脆弱1Tを付け、3ダメージ。 |
| expose_route | 弱点照準 | red | common | Lv.2 | 1 | 5 | 0 | C | targetVulnerable・damage | 脆弱1Tを付け、5ダメージ。 |
| expose_route | 弱点照準 | red | common | 照準保持 / expose_route_persist | 1 | 5 | 0 | C | targetVulnerable・damage | 脆弱2Tを付け、5ダメージ。 |
| expose_route | 弱点照準 | red | common | 即応照準 / expose_route_instant | 0 | 3 | 0 | C | targetVulnerable・damage | 脆弱1Tを付け、3ダメージ。 |
| chain_finisher | 連撃フィニッシュ | red | uncommon | Lv.1 | 1 | 4 | 0 | C | damage・bonusAfterAttacks | 4ダメージ。今ターン先に攻撃カードを2枚以上使っていれば追加7。 |
| chain_finisher | 連撃フィニッシュ | red | uncommon | Lv.2 | 1 | 6 | 0 | C | damage・bonusAfterAttacks | 6ダメージ。攻撃カード2枚以上で追加9。 |
| chain_finisher | 連撃フィニッシュ | red | uncommon | 即時追撃 / chain_finisher_quick | 1 | 6 | 0 | C | damage・bonusAfterAttacks | 6ダメージ。攻撃カード1枚以上で追加9。 |
| chain_finisher | 連撃フィニッシュ | red | uncommon | 追撃圧縮 / chain_finisher_heavy | 1 | 8 | 0 | C | damage・bonusAfterAttacks | 8ダメージ。攻撃カード2枚以上で追加14。 |
| target_queue | 照準キュー | red | common | Lv.1 | 1 | 0 | 4 | C | block・nextAttackBonus・draw | FW4、次の攻撃+2、1枚引く。 |
| target_queue | 照準キュー | red | common | Lv.2 | 1 | 0 | 6 | C | block・nextAttackBonus・draw | FW6、次の攻撃+3、1枚引く。 |
| target_queue | 照準キュー | red | common | 即応キュー / target_queue_quick | 1 | 0 | 8 | C | block・nextAttackBonus・draw | FW8、次の攻撃+3、2枚引く。 |
| target_queue | 照準キュー | red | common | 高出力キュー / target_queue_precise | 1 | 0 | 4 | C | block・nextAttackBonus・draw | FW4、次の攻撃+5、1枚引く。 |
| crossfire | 交差射撃 | red | uncommon | Lv.1 | 1 | 4 | 0 | C | damage・bonusIfDebuffed | 敵全体に2ダメージを2回(状態異常の敵にはさらに+4)。 |
| crossfire | 交差射撃 | red | uncommon | Lv.2 | 1 | 6 | 0 | C | damage・bonusIfDebuffed | 敵全体に3ダメージを2回(状態異常の敵にはさらに+5)。 |
| crossfire | 交差射撃 | red | uncommon | 散開射撃 / crossfire_spread | 1 | 6 | 0 | C | damage・bonusIfDebuffed | 敵全体に2ダメージを3回(状態異常の敵にはさらに+5)。 |
| crossfire | 交差射撃 | red | uncommon | 貫通射線 / crossfire_pierce | 2 | 10 | 0 | C | damage | 敵全体にFW貫通5ダメージを2回。 |
| breach_window | 突破の窓 | red | rare | Lv.1 | 2 | 14 | 0 | C | damage・bonusAfterAttacks | 14ダメージ。攻撃カード2枚以上で追加8。 |
| breach_window | 突破の窓 | red | rare | Lv.2 | 2 | 18 | 0 | C | damage・bonusAfterAttacks | 18ダメージ。攻撃カード2枚以上で追加10。 |
| breach_window | 突破の窓 | red | rare | 単独突破 / breach_window_solo | 2 | 26 | 0 | C | damage | FW貫通26ダメージ。 |
| breach_window | 突破の窓 | red | rare | 連携突破 / breach_window_sync | 2 | 16 | 0 | C | damage・bonusAfterAttacks | 16ダメージ。攻撃カード2枚以上で敵全体に追加10。 |
| mirror_wall | 反射障壁 | blue | common | Lv.1 | 1 | 0 | 4 | C | block・blockToRetaliate | FW4＋今のFWの半分を反撃に加える(最大5)。 |
| mirror_wall | 反射障壁 | blue | common | Lv.2 | 1 | 0 | 6 | C | block・blockToRetaliate | FW6＋今のFWの半分を反撃に加える(最大7)。 |
| mirror_wall | 反射障壁 | blue | common | 強化反射板 / mirror_wall_plate | 1 | 0 | 10 | C | block・retaliate | FW10＋反撃3。 |
| mirror_wall | 反射障壁 | blue | common | 反射棘 / mirror_wall_spike | 1 | 0 | 4 | C | block・blockToRetaliate | FW4＋今のFWと同じ値を反撃に加える(最大12)。 |
| shield_lance | 防壁ランス | blue | common | Lv.1 | 0 | 0 | 0 | D | shieldBash | 現在のFWの半分をダメージに加える（最大4）。 |
| shield_lance | 防壁ランス | blue | common | Lv.2 | 0 | 0 | 0 | D | shieldBash | 現在のFWの半分をダメージに加える（最大6）。 |
| shield_lance | 防壁ランス | blue | common | 尖鋭防壁 / shield_lance_sharp | 1 | 0 | 0 | D | shieldBash | 現在のFWの1.2倍のダメージ。 |
| shield_lance | 防壁ランス | blue | common | 防壁掃射 / shield_lance_sweep | 0 | 0 | 0 | D | shieldBash | 敵全体に現在のFWの半分のダメージ（各敵最大5）。 |
| isolation_field | 隔離フィールド | blue | uncommon | Lv.1 | 1 | 0 | 5 | C | targetJam・block | 敵1体にジャミング1T＋FW5。 |
| isolation_field | 隔離フィールド | blue | uncommon | Lv.2 | 1 | 0 | 8 | C | targetJam・block | 敵1体にジャミング1T＋FW8。 |
| isolation_field | 隔離フィールド | blue | uncommon | 長期隔離 / isolation_field_wired | 1 | 0 | 8 | C | targetJam・block | 敵1体にジャミング2T＋FW8。 |
| isolation_field | 隔離フィールド | blue | uncommon | 多層隔離 / isolation_field_shield | 1 | 0 | 12 | C | targetJam・block | 敵1体にジャミング1T＋FW12。 |
| recovery_wall | 復旧防壁 | blue | common | Lv.1 | 2 | 0 | 8 | C | block・heal | FW8＋HP4回復。 |
| recovery_wall | 復旧防壁 | blue | common | Lv.2 | 2 | 0 | 11 | C | block・heal | FW11＋HP5回復。 |
| recovery_wall | 復旧防壁 | blue | common | 応急防壁 / recovery_wall_triage | 2 | 0 | 10 | C | block・heal | FW10＋HP8回復。 |
| recovery_wall | 復旧防壁 | blue | common | 固着防壁 / recovery_wall_brace | 2 | 0 | 17 | C | block・heal | FW17＋HP4回復。 |
| counter_signal | 反撃信号 | blue | uncommon | Lv.1 | 1 | 0 | 0 | C | retaliate・draw | 反撃5＋1枚引く。 |
| counter_signal | 反撃信号 | blue | uncommon | Lv.2 | 1 | 0 | 0 | C | retaliate・draw | 反撃7＋1枚引く。 |
| counter_signal | 反撃信号 | blue | uncommon | 反響信号 / counter_signal_echo | 1 | 0 | 0 | C | retaliate・draw | 反撃11＋1枚引く。 |
| counter_signal | 反撃信号 | blue | uncommon | 中継信号 / counter_signal_relay | 1 | 0 | 0 | C | retaliate・draw | 反撃7＋2枚引く。 |
| siege_plate | 攻城装甲 | blue | rare | Lv.1 | 2 | 0 | 12 | C | block・retaliate・jam | FW12＋反撃7＋敵全体にジャミング1T。 |
| siege_plate | 攻城装甲 | blue | rare | Lv.2 | 2 | 0 | 16 | C | block・retaliate・jam | FW16＋反撃9＋敵全体にジャミング1T。 |
| siege_plate | 攻城装甲 | blue | rare | 固定装甲 / siege_plate_fortify | 2 | 0 | 20 | C | block・retaliate・nextTurn | FW20＋反撃7＋次のターン開始時にFW8。 |
| siege_plate | 攻城装甲 | blue | rare | 迎撃装甲 / siege_plate_riposte | 2 | 0 | 15 | C | block・retaliate | FW15＋反撃15。 |
| heat_sink | 放熱器 | thermal | common | Lv.1 | 1 | 0 | 3 | D | block・consumeHeat | FW3。敵1体のウイルスの量(最大3)だけFWを得る。ウイルスは減らない。 |
| heat_sink | 放熱器 | thermal | common | Lv.2 | 1 | 0 | 4 | D | block・consumeHeat | FW4。敵1体のウイルスの量(最大4)だけFWを得る。ウイルスは減らない。 |
| heat_sink | 放熱器 | thermal | common | 高密度放熱 / heat_sink_dense | 1 | 0 | 4 | D | block・consumeHeat | FW4。敵1体のウイルスの量(最大4)の2倍のFWを得る。ウイルスは減らない。 |
| heat_sink | 放熱器 | thermal | common | 冷却隔離 / heat_sink_cool | 1 | 0 | 4 | D | block・consumeHeat・targetJam | FW4。敵1体のウイルスの量(最大4)だけFWを得て、ジャミング1T。ウイルスは減らない。 |
| ember_tag | 蓄熱マーカー | thermal | common | Lv.1 | 1 | 0 | 0 | C | burn | 敵1体にウイルス4。 |
| ember_tag | 蓄熱マーカー | thermal | common | Lv.2 | 1 | 0 | 0 | C | burn | 敵1体にウイルス6。 |
| ember_tag | 蓄熱マーカー | thermal | common | 高温マーカー / ember_tag_violet | 1 | 0 | 0 | C | burn | 敵1体にウイルス9。 |
| ember_tag | 蓄熱マーカー | thermal | common | 弱点マーカー / ember_tag_tagged | 1 | 0 | 0 | C | burn・targetVulnerable | 敵1体にウイルス6＋脆弱1T。 |
| thermal_siphon | 熱量吸引 | thermal | uncommon | Lv.1 | 1 | 0 | 0 | D | burn・consumeHeat | 敵1体にウイルス3を付与してから、ウイルスを最大4消費し、消費の2倍のFW貫通ダメージ。 |
| thermal_siphon | 熱量吸引 | thermal | uncommon | Lv.2 | 1 | 0 | 0 | D | burn・consumeHeat | 敵1体にウイルス4を付与してから、ウイルスを最大6消費し、消費の2倍のFW貫通ダメージ。 |
| thermal_siphon | 熱量吸引 | thermal | uncommon | 圧縮放出 / thermal_siphon_press | 1 | 0 | 0 | D | burn・consumeHeat | 敵1体にウイルス3を付与してから、ウイルスを最大5消費し、消費の3倍のFW貫通ダメージ。 |
| thermal_siphon | 熱量吸引 | thermal | uncommon | 目くらまし放出 / thermal_siphon_blind | 1 | 0 | 0 | D | burn・consumeHeat・targetJam | 敵1体にウイルス4を付与してから、ウイルスを最大6消費し、消費の2倍のFW貫通ダメージ＋ジャミング1T。 |
| clock_haze | クロック霞 | thermal | common | Lv.1 | 1 | 0 | 0 | C | burn・targetJam | 敵1体にウイルス2＋ジャミング1T。 |
| clock_haze | クロック霞 | thermal | common | Lv.2 | 1 | 0 | 0 | C | burn・targetJam | 敵1体にウイルス3＋ジャミング2T。 |
| clock_haze | クロック霞 | thermal | common | 遅延クロック / clock_haze_stall | 1 | 0 | 0 | C | burn・targetJam | 敵1体にウイルス4＋ジャミング3T。 |
| clock_haze | クロック霞 | thermal | common | 焼損クロック / clock_haze_scorch | 1 | 0 | 0 | C | burn・targetJam | 敵1体にウイルス7＋ジャミング1T。 |
| heat_exchange | 熱交換回線 | thermal | uncommon | Lv.1 | 1 | 0 | 4 | C | targetJam・block・draw | 敵1体にジャミング1T＋FW4＋1枚引く。 |
| heat_exchange | 熱交換回線 | thermal | uncommon | Lv.2 | 1 | 0 | 6 | C | targetJam・block・draw | 敵1体にジャミング1T＋FW6＋1枚引く。 |
| heat_exchange | 熱交換回線 | thermal | uncommon | 更新回線 / heat_exchange_refresh | 1 | 0 | 4 | C | targetJam・block・draw | 敵1体にジャミング1T＋FW4＋2枚引く。 |
| heat_exchange | 熱交換回線 | thermal | uncommon | 耐熱回線 / heat_exchange_skin | 1 | 0 | 8 | C | targetJam・block | 敵1体にジャミング2T＋FW8。 |
| thermal_front | 熱波前線 | thermal | rare | Lv.1 | 2 | 6 | 0 | D | damage・burnAll・consumeHeat | 敵全体に6ダメージ＋ウイルス3。各敵のウイルスを最大4消費し、消費の2倍のFW貫通ダメージ。 |
| thermal_front | 熱波前線 | thermal | rare | Lv.2 | 2 | 8 | 0 | D | damage・burnAll・consumeHeat | 敵全体に8ダメージ＋ウイルス4。各敵のウイルスを最大5消費し、消費の2倍のFW貫通ダメージ。 |
| thermal_front | 熱波前線 | thermal | rare | 飽和熱波 / thermal_front_flash | 2 | 8 | 0 | D | damage・burnAll・consumeHeat | 敵全体に8ダメージ＋ウイルス4。各敵のウイルスを最大5消費し、消費の3倍のFW貫通ダメージ。 |
| thermal_front | 熱波前線 | thermal | rare | 遮熱前線 / thermal_front_blanket | 2 | 8 | 0 | D | damage・burnAll・consumeHeat | 敵全体に8ダメージ＋ウイルス3。各敵のウイルスの量(最大5)だけFWを得る。ウイルスは減らない。 |
| cron_daemon | 常駐Cronデーモン | balanced | common | Lv.1 | 1 | 0 | 3 | D | persistent・persistent・block | 毎ターンFW+1＋毎ターン攻撃+1＋即FW3。戦闘中1回。 |
| cron_daemon | 常駐Cronデーモン | balanced | common | Lv.2 | 1 | 0 | 4 | D | persistent・persistent・block | 毎ターンFW+2＋毎ターン攻撃+1＋即FW4。戦闘中1回。 |
| cron_daemon | 常駐Cronデーモン | balanced | common | 多重Cron常駐 / cron_overdrive | 1 | 0 | 4 | D | persistent・persistent・block・draw | 毎ターンFW+2＆攻撃+2＋即FW4＋1枚引く。戦闘中1回。 |
| cron_daemon | 常駐Cronデーモン | balanced | common | 守護デーモン常駐 / cron_fortress | 1 | 0 | 7 | D | persistent・block | 毎ターンFW+4＋即FW7。戦闘中1回。 |
| daemon_orchestrator | 常駐プロセス統括砲 | balanced | uncommon | Lv.1 | 1 | 5 | 0 | D | damage・daemonScale | 5ダメージ＋常駐合計値分のダメージ(最大14)。 |
| daemon_orchestrator | 常駐プロセス統括砲 | balanced | uncommon | Lv.2 | 1 | 7 | 0 | D | damage・daemonScale | 7ダメージ＋常駐合計値分のダメージ(最大16)。 |
| daemon_orchestrator | 常駐プロセス統括砲 | balanced | uncommon | 一斉デーモン指令 / orch_swarm | 1 | 6 | 0 | D | damage・daemonScale | 敵全体6＋敵全体に常駐合計値分のダメージ(最大14)。 |
| daemon_orchestrator | 常駐プロセス統括砲 | balanced | uncommon | 攻防統括プロトコル / orch_fort | 1 | 7 | 0 | D | damage・daemonScale・daemonScale | 7ダメージ＋常駐合計値分のダメージ(最大16)とFW(最大10)。 |
| pipeline_loop | パイプライン連鎖 | balanced | uncommon | Lv.1 | 1 | 4 | 0 | D | damage・playedThisTurnScale | 4ダメージ＋先行使用カード1枚につき3ダメージ。 |
| pipeline_loop | パイプライン連鎖 | balanced | uncommon | Lv.2 | 1 | 5 | 0 | D | damage・playedThisTurnScale | 5ダメージ＋先行使用カード1枚につき3ダメージ。 |
| pipeline_loop | パイプライン連鎖 | balanced | uncommon | ハイパーパイプ連打 / pipe_storm | 1 | 4 | 0 | D | damage・playedThisTurnScale | 敵全体に4ダメージ＋先行使用カード1枚につき敵全体に2ダメージ。 |
| pipeline_loop | パイプライン連鎖 | balanced | uncommon | 二重パイプライン防壁 / pipe_guard | 1 | 5 | 0 | D | damage・playedThisTurnScale・playedThisTurnScale | 5ダメージ＋先行カード1枚につき3ダメージ＆FW3。 |
| root_hypervisor | Rootハイパーバイザ | balanced | rare | Lv.1 | 2 | 0 | 4 | D | persistent・recoverDiscard・block | 毎ターン帯域+1＋捨て札から1枚回収＋FW4。戦闘中1回。 |
| root_hypervisor | Rootハイパーバイザ | balanced | rare | Lv.2 | 2 | 0 | 6 | D | persistent・recoverDiscard・block・draw | 毎ターン帯域+1＋捨て札から1枚回収＋FW6＋1枚引く。戦闘中1回。 |
| root_hypervisor | Rootハイパーバイザ | balanced | rare | オメガ仮想基盤 / hv_omega | 2 | 0 | 5 | D | persistent・persistent・block | 2EN・毎ターン帯域+1＆ドロー+1＋即FW5。戦闘中1回。 |
| root_hypervisor | Rootハイパーバイザ | balanced | rare | スナップショット複製 / hv_mirror | 0 | 0 | 0 | D | recoverDiscard・repeatNextAttack | 0EN・捨て札から1枚回収＋次の攻撃カードを2回発動。1ターン1回。 |
| root_hypervisor | Rootハイパーバイザ | balanced | rare | カーネル統括デーモン / hv_kernel | 1 | 0 | 5 | D | persistent・persistent・block・draw | 毎ターンFW+3＆攻撃+2＋即FW5＋1枚引く。戦闘中1回。 |
| blood_clock | 限界過負荷クロック | red | common | Lv.1 | 0 | 0 | 0 | C | selfDamage・energy・nextAttackBonus・draw | 0EN・HP−2／帯域+1＋次の攻撃+3＋1枚引く。1ターン1回。 |
| blood_clock | 限界過負荷クロック | red | common | Lv.2 | 0 | 0 | 0 | C | selfDamage・energy・nextAttackBonus・draw | 0EN・HP−2／帯域+1＋次の攻撃+4＋1枚引く。1ターン1回。 |
| blood_clock | 限界過負荷クロック | red | common | 狂乱オーバークロック / bc_berserk | 0 | 0 | 0 | C | selfDamage・energy・nextAttackBonus・draw | 0EN・HP−3／帯域+2＋次の攻撃+5＋1枚引く。1ターン1回。 |
| blood_clock | 限界過負荷クロック | red | common | 一点殺意フォーカス / bc_focus | 0 | 0 | 0 | D | selfDamage・nextAttackBonus・repeatNextAttack | 0EN・HP−2／次の攻撃+7＋次の攻撃カードを2回発動。1ターン1回。 |
| crimson_siphon | クリムゾン・サイフォン | red | uncommon | Lv.1 | 1 | 0 | 0 | D | drainDamage | 8ダメージ＋与えたダメージの50%分HP回復。 |
| crimson_siphon | クリムゾン・サイフォン | red | uncommon | Lv.2 | 1 | 0 | 0 | D | drainDamage | 10ダメージ＋与えたダメージの50%分HP回復。 |
| crimson_siphon | クリムゾン・サイフォン | red | uncommon | 深層ドレイン貫通 / cs_vamp | 1 | 0 | 0 | D | drainDamage | FW貫通12ダメージ＋与えたダメージの50%分HP回復。 |
| crimson_siphon | クリムゾン・サイフォン | red | uncommon | 全域リソース刈取 / cs_reap | 1 | 0 | 0 | D | drainDamage | 敵全体8ダメージ＋与えたダメージの40%分HP回復。 |
| desperate_breach | 背水のリミットブレイク | red | uncommon | Lv.1 | 1 | 6 | 0 | D | damage・missingHpScaleDamage | FW貫通6ダメージ＋失ったHPの50%を追加貫通(最大14)。 |
| desperate_breach | 背水のリミットブレイク | red | uncommon | Lv.2 | 1 | 8 | 0 | D | damage・missingHpScaleDamage | FW貫通8ダメージ＋失ったHPの60%を追加貫通(最大18)。 |
| desperate_breach | 背水のリミットブレイク | red | uncommon | 臨界背水ゼロブレイク / db_laststand | 1 | 9 | 0 | D | damage・missingHpScaleDamage | FW貫通9ダメージ＋失ったHPの75%を追加貫通(最大24)。 |
| desperate_breach | 背水のリミットブレイク | red | uncommon | 捨て身の特攻解放 / db_reckless | 1 | 8 | 0 | D | selfDamage・damage・missingHpScaleDamage | HP−4／FW貫通8ダメージ＋失ったHPの60%を追加貫通(最大22)。 |
| railgun_exploit | 精密レールガン狙撃 | red | rare | Lv.1 | 2 | 12 | 0 | C | damage・bonusIfDebuffed・vulnerable | FW貫通12ダメージ(状態異常ならさらに+8)＋脆弱2T。 |
| railgun_exploit | 精密レールガン狙撃 | red | rare | Lv.2 | 2 | 16 | 0 | C | damage・bonusIfDebuffed・vulnerable | FW貫通16ダメージ(状態異常ならさらに+10)＋脆弱2T。 |
| railgun_exploit | 精密レールガン狙撃 | red | rare | 零距離コア貫通砲 / rg_headshot | 2 | 22 | 0 | C | damage・bonusIfDebuffed・vulnerable | FW貫通22ダメージ(状態異常ならさらに+14)＋脆弱2T。 |
| railgun_exploit | 精密レールガン狙撃 | red | rare | 跳弾フラグメント砲 / rg_ricochet | 2 | 14 | 0 | C | damage・bonusIfDebuffed・vulnerable | 敵全体FW貫通14(状態異常ならさらに+8)＋全体脆弱2T。 |
| railgun_exploit | 精密レールガン狙撃 | red | rare | 高速スナイプ装填 / rg_zero | 1 | 12 | 0 | C | damage・vulnerable・nextAttackBonus | 1EN・FW貫通12＋脆弱2T＋次の攻撃+6。 |
| active_honeypot | 能動型ハニーネット | blue | common | Lv.1 | 1 | 0 | 4 | D | persistent・block | 毎ターン反撃+3＋即FW4。戦闘中1回。 |
| active_honeypot | 能動型ハニーネット | blue | common | Lv.2 | 1 | 0 | 6 | D | persistent・block | 毎ターン反撃+4＋即FW6。戦闘中1回。 |
| active_honeypot | 能動型ハニーネット | blue | common | 要塞トラップ網 / ah_fortress | 1 | 0 | 6 | D | persistent・persistent・block | 毎ターン反撃+4＆FW+3＋即FW6。戦闘中1回。 |
| active_honeypot | 能動型ハニーネット | blue | common | 超高圧スパイク網 / ah_needle | 1 | 0 | 0 | D | persistent・retaliate | 毎ターン反撃+6＋即反撃6。戦闘中1回。 |
| counter_discharge | 反撃エネルギー放電 | blue | uncommon | Lv.1 | 1 | 0 | 0 | D | retaliate・retaliateBurst | 反撃3＋現在の反撃×1倍のダメージ(反撃は残る)。 |
| counter_discharge | 反撃エネルギー放電 | blue | uncommon | Lv.2 | 1 | 0 | 0 | D | retaliate・retaliateBurst | 反撃4＋現在の反撃×1倍のダメージ(反撃は残る)。 |
| counter_discharge | 反撃エネルギー放電 | blue | uncommon | 全方位カウンター波 / cd_nova | 1 | 0 | 0 | D | retaliate・retaliateBurst | 反撃4＋敵全体に現在の反撃×1倍のダメージ(反撃は残る)。 |
| counter_discharge | 反撃エネルギー放電 | blue | uncommon | 全反撃オーバーロード砲 / cd_overcharge | 1 | 0 | 0 | D | retaliate・retaliateBurst | 反撃6＋現在の反撃×2倍のダメージ(使用後反撃0)。 |
| zero_trust_audit | ゼロトラスト制裁監査 | blue | uncommon | Lv.1 | 1 | 2 | 0 | D | damage・debuffScaleDamage・targetJam | 2ダメージ＋状態異常1種類につき2ダメージ＋ジャミング1T。 |
| zero_trust_audit | ゼロトラスト制裁監査 | blue | uncommon | Lv.2 | 1 | 3 | 0 | D | damage・debuffScaleDamage・targetJam | 3ダメージ＋状態異常1種類につき3ダメージ＋ジャミング1T。 |
| zero_trust_audit | ゼロトラスト制裁監査 | blue | uncommon | 完全封鎖オーディット / zta_lockdown | 1 | 2 | 0 | D | damage・debuffScaleDamage・jam | 敵全体2＋状態異常1種類につき3ダメージ＋全体ジャム1T。 |
| zero_trust_audit | ゼロトラスト制裁監査 | blue | uncommon | 特権剥奪エクスキュート / zta_purge | 1 | 3 | 3 | D | damage・debuffScaleDamage・targetJam・block | FW貫通3＋状態異常1種類につき貫通4ダメージ＋ジャム1T＋FW3。 |
| sentinel_protocol | センチネル制圧プロトコル | blue | rare | Lv.1 | 2 | 0 | 8 | C | block・jam・vulnerable・retaliate | FW8＋全体ジャム1T＆脆弱1T＋反撃4。 |
| sentinel_protocol | センチネル制圧プロトコル | blue | rare | Lv.2 | 2 | 0 | 10 | C | block・jam・vulnerable・retaliate | FW10＋全体ジャム2T＆脆弱1T＋反撃6。 |
| sentinel_protocol | センチネル制圧プロトコル | blue | rare | 永続シタデル要塞 / sp_citadel | 2 | 0 | 8 | D | persistent・persistent・block・jam | 毎ターンFW+3＆反撃+2＋即FW8＋全体ジャム1T。戦闘中1回。 |
| sentinel_protocol | センチネル制圧プロトコル | blue | rare | 制圧ジャッジメント / sp_verdict | 2 | 0 | 6 | D | jam・vulnerable・block・debuffScaleDamage | 全体ジャム1T＆脆弱1T＋FW6＋敵全体に状態異常1種類につき4ダメージ。 |
| sentinel_protocol | センチネル制圧プロトコル | blue | rare | 高機動センチネル展開 / sp_repair | 1 | 0 | 7 | C | block・heal・jam・retaliate | 1EN・FW7＋HP3回復＋全体ジャム1T＋反撃3。 |
| worm_broadcast | ワーム一斉感染 | thermal | common | Lv.1 | 1 | 2 | 0 | C | damage・burnAll | 敵全体に2ダメージ＋敵全体にウイルス2。 |
| worm_broadcast | ワーム一斉感染 | thermal | common | Lv.2 | 1 | 2 | 0 | C | damage・burnAll | 敵全体に2ダメージ＋敵全体にウイルス3。 |
| worm_broadcast | ワーム一斉感染 | thermal | common | パンデミック拡散 / wb_plague | 1 | 3 | 0 | C | damage・burnAll | 敵全体に3ダメージ＋敵全体にウイルス5。 |
| worm_broadcast | ワーム一斉感染 | thermal | common | 妨害ワーム散布 / wb_jam | 1 | 2 | 0 | C | damage・burnAll・jam | 敵全体に2ダメージ＋敵全体にウイルス3＋全体ジャミング1T。 |
| mutation_catalyst | 変異触媒ペイロード | thermal | uncommon | Lv.1 | 1 | 0 | 0 | D | multiplyBurn・draw | 敵1体のウイルスを1.5倍(増加最大5)＋1枚引く。 |
| mutation_catalyst | 変異触媒ペイロード | thermal | uncommon | Lv.2 | 1 | 0 | 0 | D | multiplyBurn・draw | 敵1体のウイルスを1.5倍(増加最大8)＋1枚引く。 |
| mutation_catalyst | 変異触媒ペイロード | thermal | uncommon | 臨界変異バースト / mc_omega | 1 | 0 | 0 | D | multiplyBurn・triggerBurn | 敵1体のウイルスを1.5倍(増加最大12)＋ウイルスを即時発動。 |
| mutation_catalyst | 変異触媒ペイロード | thermal | uncommon | 全域パンデミック変異 / mc_pandemic | 1 | 0 | 0 | D | multiplyBurn・draw | 敵全体のウイルスを1.5倍(増加最大8)＋1枚引く。 |
| parasite_trojan | 寄生トロイの木馬 | thermal | uncommon | Lv.1 | 1 | 0 | 2 | D | burn・debuffScaleDamage・block | ウイルス2＋状態異常1種類につきFW貫通2ダメージ＋FW2。 |
| parasite_trojan | 寄生トロイの木馬 | thermal | uncommon | Lv.2 | 1 | 0 | 3 | D | burn・debuffScaleDamage・block | ウイルス2＋状態異常1種類につきFW貫通3ダメージ＋FW3。 |
| parasite_trojan | 寄生トロイの木馬 | thermal | uncommon | 深層リーチ寄生体 / pt_leech | 1 | 0 | 3 | D | burn・debuffScaleDamage・heal・block | ウイルス2＋状態異常1種類につきFW貫通4ダメージ＋HP2回復＋FW3。 |
| parasite_trojan | 寄生トロイの木馬 | thermal | uncommon | 複合デバフ混入 / pt_cocktail | 1 | 0 | 0 | D | burn・debuffScaleDamage・vulnerable・jam | ウイルス2＋状態異常1種類につきFW貫通3ダメージ＋脆弱1T＋ジャム1T。 |
| zero_day_pandemic | ゼロデイ・パンデミック | thermal | rare | Lv.1 | 1 | 0 | 0 | D | persistent・burnAll | 毎ターン敵全体にウイルス+1＋敵全体にウイルス3。戦闘中1回。 |
| zero_day_pandemic | ゼロデイ・パンデミック | thermal | rare | Lv.2 | 1 | 0 | 0 | D | persistent・burnAll | 毎ターン敵全体にウイルス+2＋敵全体にウイルス3。戦闘中1回。 |
| zero_day_pandemic | ゼロデイ・パンデミック | thermal | rare | 自己増殖バイオハザード / zdp_biohazard | 1 | 0 | 0 | D | persistent・multiplyBurn | 毎ターン敵全体にウイルス+3＋敵全体のウイルスを1.5倍(増加最大6)。戦闘中1回。 |
| zero_day_pandemic | ゼロデイ・パンデミック | thermal | rare | 連鎖ゼロデイ起爆 / zdp_detonate | 1 | 0 | 0 | D | persistent・burnAll・triggerBurn | 毎ターン敵全体にウイルス+2＋敵全体にウイルス3＋全体のウイルスを即時発動。戦闘中1回。 |
| zero_day_pandemic | ゼロデイ・パンデミック | thermal | rare | 感染封鎖ネットワーク / zdp_lock | 1 | 0 | 0 | D | persistent・persistent・jam | 毎ターン敵全体にウイルス+2＆FW+3＋全体ジャム1T。戦闘中1回。 |
| load_balancer | ロードバランサー | balanced | common | Lv.1 | 1 | 0 | 3 | D | block・playedThisTurnScale | FW3＋先行使用カード1枚につきFW2。 |
| load_balancer | ロードバランサー | balanced | common | Lv.2 | 1 | 0 | 4 | D | block・playedThisTurnScale | FW4＋先行使用カード1枚につきFW3。 |
| load_balancer | ロードバランサー | balanced | common | ラウンドロビン / lb_roundrobin | 1 | 0 | 3 | D | block・playedThisTurnScale・draw | FW3＋先行使用カード1枚につきFW2＋1枚引く。 |
| load_balancer | ロードバランサー | balanced | common | フェイルオーバー / lb_failover | 1 | 0 | 6 | D | block・playedThisTurnScale・nextTurn | FW6＋先行使用カード1枚につきFW2＋次のターン開始時にFW4。 |
| config_sync | 設定同期 | balanced | common | Lv.1 | 1 | 4 | 0 | D | damage・discardScale | 4ダメージ＋捨て札1枚につきFW1(最大6)。 |
| config_sync | 設定同期 | balanced | common | Lv.2 | 1 | 6 | 0 | D | damage・discardScale | 6ダメージ＋捨て札1枚につきFW1(最大8)。 |
| config_sync | 設定同期 | balanced | common | プッシュ配信 / sync_push | 1 | 3 | 0 | D | damage・discardScale | 敵全体に3ダメージ＋捨て札1枚につきFW1(最大8)。 |
| config_sync | 設定同期 | balanced | common | プル取得 / sync_pull | 1 | 4 | 0 | D | damage・recoverDiscard | 4ダメージ＋捨て札の最後の使用可能カード1枚を手札へ戻す。 |
| job_scheduler | ジョブスケジューラ | balanced | common | Lv.1 | 1 | 0 | 3 | D | block・daemonScale・draw | FW3＋常駐合計値分のFW(最大8)＋1枚引く。 |
| job_scheduler | ジョブスケジューラ | balanced | common | Lv.2 | 1 | 0 | 3 | D | block・daemonScale・draw | FW3＋常駐合計値分のFW(最大12)＋1枚引く。 |
| job_scheduler | ジョブスケジューラ | balanced | common | 定期実行 / sched_cron | 1 | 0 | 0 | D | daemonScale・draw | 常駐合計値分のFW(最大12)＋2枚引く。 |
| job_scheduler | ジョブスケジューラ | balanced | common | バッチ処理 / sched_batch | 1 | 0 | 3 | D | block・daemonScale・nextAttackBonus | FW3＋常駐合計値分のFW(最大10)＋次の攻撃+4。 |
| microservice | マイクロサービス分割 | balanced | common | Lv.1 | 0 | 3 | 2 | C | damage・block | 3ダメージ＋FW2。1ターン1回。 |
| microservice | マイクロサービス分割 | balanced | common | Lv.2 | 0 | 4 | 3 | C | damage・block | 4ダメージ＋FW3。1ターン1回。 |
| microservice | マイクロサービス分割 | balanced | common | スケールアウト / ms_scale | 0 | 4 | 2 | C | damage・block | 2ダメージを2回＋FW2。1ターン1回。 |
| microservice | マイクロサービス分割 | balanced | common | サービスメッシュ / ms_mesh | 0 | 3 | 2 | C | damage・block・draw | 3ダメージ＋FW2＋1枚引く。1ターン1回。 |
| graceful_shutdown | グレースフル停止 | balanced | uncommon | Lv.1 | 1 | 5 | 3 | C | damage・executeDamage・block | 5ダメージ(HP半分以下の敵にはさらに+5)＋FW3。 |
| graceful_shutdown | グレースフル停止 | balanced | uncommon | Lv.2 | 1 | 6 | 4 | C | damage・executeDamage・block | 6ダメージ(HP半分以下の敵にはさらに+7)＋FW4。 |
| graceful_shutdown | グレースフル停止 | balanced | uncommon | 強制終了 / shutdown_force | 1 | 7 | 0 | C | damage・executeDamage | FW貫通7ダメージ(HP半分以下の敵にはさらに+8)。 |
| graceful_shutdown | グレースフル停止 | balanced | uncommon | 順次停止 / shutdown_drain | 1 | 4 | 4 | C | damage・executeDamage・block | 敵全体に4ダメージ(HP半分以下の敵にはさらに+5)＋FW4。 |
| capacity_plan | 容量計画 | balanced | uncommon | Lv.1 | 1 | 0 | 4 | C | block・nextTurn | FW4＋次のターン開始時に帯域+1。1ターン1回。 |
| capacity_plan | 容量計画 | balanced | uncommon | Lv.2 | 1 | 0 | 6 | C | block・nextTurn | FW6＋次のターン開始時に帯域+1。1ターン1回。 |
| capacity_plan | 容量計画 | balanced | uncommon | バースト枠 / capacity_burst | 1 | 0 | 4 | C | block・nextTurn | FW4＋次のターン開始時に帯域+1と1枚引く。1ターン1回。 |
| capacity_plan | 容量計画 | balanced | uncommon | 予約枠 / capacity_reserve | 1 | 0 | 5 | C | block・nextTurn | FW5＋次のターン開始時に帯域+2。1ターン1回。 |
| hybrid_cloud | ハイブリッドクラウド | balanced | uncommon | Lv.1 | 1 | 3 | 0 | D | damage・repeatNextAttack | 3ダメージ＋次の攻撃カードを2回発動。 |
| hybrid_cloud | ハイブリッドクラウド | balanced | uncommon | Lv.2 | 1 | 5 | 0 | D | damage・repeatNextAttack | 5ダメージ＋次の攻撃カードを2回発動。 |
| hybrid_cloud | ハイブリッドクラウド | balanced | uncommon | クラウドバースト / hybrid_burst | 1 | 6 | 0 | D | damage・repeatNextAttack | 3ダメージを2回＋次の攻撃カードを2回発動。 |
| hybrid_cloud | ハイブリッドクラウド | balanced | uncommon | エッジ連携 / hybrid_edge | 1 | 4 | 4 | D | damage・block・repeatNextAttack | 4ダメージ＋FW4＋次の攻撃カードを2回発動。 |
| full_stack | フルスタック展開 | balanced | rare | Lv.1 | 2 | 8 | 8 | C | damage・block・draw・nextAttackBonus | 8ダメージ＋FW8＋1枚引く＋次の攻撃+4。 |
| full_stack | フルスタック展開 | balanced | rare | Lv.2 | 2 | 10 | 10 | C | damage・block・draw・nextAttackBonus | 10ダメージ＋FW10＋1枚引く＋次の攻撃+4。 |
| full_stack | フルスタック展開 | balanced | rare | フロント特化 / fullstack_front | 2 | 14 | 0 | C | damage・draw・nextAttackBonus | 14ダメージ＋1枚引く＋次の攻撃+6。 |
| full_stack | フルスタック展開 | balanced | rare | バック特化 / fullstack_back | 2 | 0 | 16 | C | block・draw・nextTurn | FW16＋1枚引く＋次のターン開始時にFW6。 |
| full_stack | フルスタック展開 | balanced | rare | DevOps統合 / fullstack_devops | 1 | 6 | 6 | C | damage・block・draw | 6ダメージ＋FW6＋1枚引く。 |
| version_control | バージョン管理 | balanced | rare | Lv.1 | 1 | 0 | 0 | D | discardScale・recoverDiscard・draw | 捨て札1枚につきFW1(最大10)＋捨て札の最後の使用可能カード1枚を手札へ戻す＋1枚引く。 |
| version_control | バージョン管理 | balanced | rare | Lv.2 | 1 | 0 | 0 | D | discardScale・recoverDiscard・draw | 捨て札1枚につきFW1(最大14)＋捨て札の最後の使用可能カード1枚を手札へ戻す＋1枚引く。 |
| version_control | バージョン管理 | balanced | rare | ブランチ作成 / vc_branch | 1 | 0 | 0 | D | recoverDiscard・nextCardDiscount | 捨て札の最後の使用可能カード2枚を手札へ戻す＋次のカード−1EN。 |
| version_control | バージョン管理 | balanced | rare | マージ / vc_merge | 1 | 0 | 0 | D | discardScale・discardScale | 捨て札1枚につき1ダメージ(最大14)＋捨て札1枚につきFW1(最大14)。 |
| version_control | バージョン管理 | balanced | rare | リバート / vc_revert | 0 | 0 | 0 | S | discardScale・draw | 捨て札1枚につきFW1(最大10)＋1枚引く。 同じカードは1ターンに1回。 |
| stim_script | 緊急修復スクリプト | red | common | Lv.1 | 1 | 0 | 0 | C | heal・nextAttackBonus | HP3回復＋次の攻撃+3。 |
| stim_script | 緊急修復スクリプト | red | common | Lv.2 | 1 | 0 | 0 | C | heal・nextAttackBonus | HP4回復＋次の攻撃+4。 |
| stim_script | 緊急修復スクリプト | red | common | 過給修復 / stim_overclock | 0 | 0 | 0 | C | heal・nextAttackBonus | HP3回復＋次の攻撃+3。 |
| stim_script | 緊急修復スクリプト | red | common | 戦闘修復 / stim_combat | 1 | 0 | 0 | C | heal・nextAttackBonus・draw | HP4回復＋次の攻撃+4＋1枚引く。 |
| port_knock | ポートノッキング | red | common | Lv.1 | 0 | 2 | 0 | C | damage・nextAttackBonus | 2ダメージ＋次の攻撃+2。 |
| port_knock | ポートノッキング | red | common | Lv.2 | 0 | 3 | 0 | C | damage・nextAttackBonus | 3ダメージ＋次の攻撃+3。 |
| port_knock | ポートノッキング | red | common | 連続ノック / knock_sequence | 0 | 4 | 0 | C | damage・nextAttackBonus | 2ダメージを2回＋次の攻撃+2。 |
| port_knock | ポートノッキング | red | common | 開門 / knock_open | 0 | 3 | 0 | C | damage・nextCardDiscount | 3ダメージ＋次のカード−1EN。 |
| payload_drop | ペイロード投下 | red | common | Lv.1 | 1 | 10 | 0 | C | selfDamage・damage | HP−1／10ダメージ。 |
| payload_drop | ペイロード投下 | red | common | Lv.2 | 1 | 13 | 0 | C | selfDamage・damage | HP−1／13ダメージ。 |
| payload_drop | ペイロード投下 | red | common | 多段ペイロード / payload_stage | 1 | 12 | 0 | C | selfDamage・damage | HP−1／6ダメージを2回。 |
| payload_drop | ペイロード投下 | red | common | 貫通弾頭 / payload_bunker | 1 | 11 | 0 | C | selfDamage・damage | HP−2／FW貫通11ダメージ。 |
| overclock_strike | オーバークロック打撃 | red | common | Lv.1 | 1 | 8 | 0 | C | selfDamage・damage | HP−1／4ダメージを2回。 |
| overclock_strike | オーバークロック打撃 | red | common | Lv.2 | 1 | 10 | 0 | C | selfDamage・damage | HP−1／5ダメージを2回。 |
| overclock_strike | オーバークロック打撃 | red | common | 三連打 / oc_triple | 1 | 12 | 0 | C | selfDamage・damage | HP−2／4ダメージを3回。 |
| overclock_strike | オーバークロック打撃 | red | common | 冷却打撃 / oc_cooled | 1 | 8 | 0 | C | damage・heal | 4ダメージを2回＋HP2回復。 |
| war_dialing | ウォーダイヤリング | red | common | Lv.1 | 1 | 0 | 0 | C | selfDamage・draw | HP−1／3枚引く。 |
| war_dialing | ウォーダイヤリング | red | common | Lv.2 | 1 | 0 | 0 | C | selfDamage・draw・nextAttackBonus | HP−1／3枚引く＋次の攻撃+2。 |
| war_dialing | ウォーダイヤリング | red | common | 自動発信 / dial_auto | 0 | 0 | 0 | S | selfDamage・draw | HP−1／2枚引く。 同じカードは1ターンに1回。 |
| war_dialing | ウォーダイヤリング | red | common | 標的発信 / dial_target | 1 | 0 | 0 | C | selfDamage・draw・nextAttackBonus | HP−1／3枚引く＋次の攻撃+4。 |
| crit_injection | クリティカル注入 | red | uncommon | Lv.1 | 0 | 0 | 0 | D | selfDamage・repeatNextAttack | HP−2／次の攻撃カードを2回発動。1ターン1回。 |
| crit_injection | クリティカル注入 | red | uncommon | Lv.2 | 0 | 0 | 0 | D | selfDamage・repeatNextAttack | HP−1／次の攻撃カードを2回発動。1ターン1回。 |
| crit_injection | クリティカル注入 | red | uncommon | 二重注入 / crit_double | 0 | 0 | 0 | D | selfDamage・repeatNextAttack・nextAttackBonus | HP−2／次の攻撃カードを2回発動＋次の攻撃+4。1ターン1回。 |
| crit_injection | クリティカル注入 | red | uncommon | 安全注入 / crit_safe | 1 | 0 | 0 | D | repeatNextAttack・heal | 次の攻撃カードを2回発動＋HP2回復。1ターン1回。 |
| exploit_kit | エクスプロイトキット | red | uncommon | Lv.1 | 1 | 5 | 0 | C | damage・executeDamage | FW貫通5ダメージ(HP半分以下の敵にはさらに+8)。 |
| exploit_kit | エクスプロイトキット | red | uncommon | Lv.2 | 1 | 6 | 0 | C | damage・executeDamage | FW貫通6ダメージ(HP半分以下の敵にはさらに+10)。 |
| exploit_kit | エクスプロイトキット | red | uncommon | 詰め合わせ / kit_bundle | 1 | 8 | 0 | C | damage・executeDamage | FW貫通4ダメージを2回(HP半分以下の敵にはさらに+6)。 |
| exploit_kit | エクスプロイトキット | red | uncommon | 吸い上げ / kit_heal | 1 | 6 | 0 | C | damage・executeDamage・heal | FW貫通6ダメージ(HP半分以下の敵にはさらに+8)＋HP3回復。 |
| rampage_daemon | 暴走デーモン | red | uncommon | Lv.1 | 1 | 0 | 0 | D | selfDamage・persistent | HP−3／毎ターン攻撃+3。戦闘中1回。 |
| rampage_daemon | 暴走デーモン | red | uncommon | Lv.2 | 1 | 0 | 0 | D | selfDamage・persistent | HP−2／毎ターン攻撃+3。戦闘中1回。 |
| rampage_daemon | 暴走デーモン | red | uncommon | 狂乱暴走 / rampage_frenzy | 1 | 0 | 0 | D | selfDamage・persistent | HP−4／毎ターン攻撃+5。戦闘中1回。 |
| rampage_daemon | 暴走デーモン | red | uncommon | 制御暴走 / rampage_controlled | 1 | 0 | 0 | D | persistent・heal | 毎ターン攻撃+2＋HP4回復。戦闘中1回。 |
| overkill_protocol | 過剰殺傷プロトコル | red | rare | Lv.1 | 2 | 16 | 0 | C | damage・executeDamage | 16ダメージ(HP半分以下の敵にはさらに+16)。 |
| overkill_protocol | 過剰殺傷プロトコル | red | rare | Lv.2 | 2 | 20 | 0 | C | damage・executeDamage | 20ダメージ(HP半分以下の敵にはさらに+20)。 |
| overkill_protocol | 過剰殺傷プロトコル | red | rare | 連鎖殲滅 / overkill_chain | 2 | 10 | 0 | C | damage・executeDamage | 敵全体に10ダメージ(HP半分以下の敵にはさらに+12)。 |
| overkill_protocol | 過剰殺傷プロトコル | red | rare | 装甲無視 / overkill_pierce | 2 | 18 | 0 | C | damage・executeDamage | FW貫通18ダメージ(HP半分以下の敵にはさらに+18)。 |
| overkill_protocol | 過剰殺傷プロトコル | red | rare | 速攻 / overkill_quick | 1 | 10 | 0 | C | selfDamage・damage・executeDamage | HP−3／10ダメージ(HP半分以下の敵にはさらに+10)。 |
| quarantine_zone | 検疫ゾーン | blue | common | Lv.1 | 1 | 0 | 5 | C | block・targetVulnerable | FW5＋敵1体に脆弱1T。 |
| quarantine_zone | 検疫ゾーン | blue | common | Lv.2 | 1 | 0 | 7 | C | block・targetVulnerable | FW7＋敵1体に脆弱1T。 |
| quarantine_zone | 検疫ゾーン | blue | common | 厳格検疫 / quarantine_strict | 1 | 0 | 6 | C | block・targetVulnerable | FW6＋敵1体に脆弱2T。 |
| quarantine_zone | 検疫ゾーン | blue | common | 広域検疫 / quarantine_wide | 1 | 0 | 6 | C | block・vulnerable | FW6＋敵全体に脆弱1T。 |
| tarpit_net | 遅延ネット | blue | common | Lv.1 | 1 | 0 | 0 | C | jam・draw | 敵全体にジャミング1T＋1枚引く。 |
| tarpit_net | 遅延ネット | blue | common | Lv.2 | 1 | 0 | 0 | C | jam・draw | 敵全体にジャミング2T＋1枚引く。 |
| tarpit_net | 遅延ネット | blue | common | 深層遅延 / tarpit_deep | 1 | 0 | 5 | C | jam・block | 敵全体にジャミング2T＋FW5。 |
| tarpit_net | 遅延ネット | blue | common | 足止め罠 / tarpit_snare | 0 | 0 | 0 | C | targetJam | 敵1体にジャミング2T。 |
| deadman_switch | デッドマンスイッチ | blue | uncommon | Lv.1 | 1 | 0 | 6 | C | block・retaliate・nextTurn | FW6＋反撃4＋次のターン開始時にFW4。 |
| deadman_switch | デッドマンスイッチ | blue | uncommon | Lv.2 | 1 | 0 | 8 | C | block・retaliate・nextTurn | FW8＋反撃5＋次のターン開始時にFW5。 |
| deadman_switch | デッドマンスイッチ | blue | uncommon | 起爆式 / deadman_trigger | 1 | 0 | 6 | D | block・retaliate・retaliateBurst | FW6＋反撃4＋現在の反撃×1倍のダメージ(反撃は残る)。 |
| deadman_switch | デッドマンスイッチ | blue | uncommon | 保持式 / deadman_hold | 1 | 0 | 9 | C | block・nextTurn | FW9＋次のターン開始時にFW9。 |
| counter_intel | 防諜カウンター | blue | uncommon | Lv.1 | 1 | 0 | 0 | C | clearEnemyBuff・retaliate・draw | 敵全体の攻撃強化を解除＋反撃5＋1枚引く。 |
| counter_intel | 防諜カウンター | blue | uncommon | Lv.2 | 1 | 0 | 0 | C | clearEnemyBuff・retaliate・draw | 敵全体の攻撃強化を解除＋反撃7＋1枚引く。 |
| counter_intel | 防諜カウンター | blue | uncommon | 二重スパイ / ci_double | 1 | 0 | 0 | C | clearEnemyBuff・retaliate・nextAttackBonus | 敵全体の攻撃強化を解除＋反撃5＋次の攻撃+5。 |
| counter_intel | 防諜カウンター | blue | uncommon | 情報封鎖 / ci_lockdown | 1 | 0 | 0 | C | clearEnemyBuff・jam・retaliate | 敵全体の攻撃強化を解除＋敵全体にジャミング1T＋反撃4。 |
| phalanx_wall | ファランクス防壁 | blue | rare | Lv.1 | 2 | 0 | 10 | D | block・shieldBash | FW10＋FWをすべて使い、敵全体にその1.5倍のダメージ(最大30)。 |
| phalanx_wall | ファランクス防壁 | blue | rare | Lv.2 | 2 | 0 | 14 | D | block・shieldBash | FW14＋FWをすべて使い、敵全体にその1.5倍のダメージ(最大40)。 |
| phalanx_wall | ファランクス防壁 | blue | rare | 陣形維持 / phalanx_hold | 2 | 0 | 10 | D | block・shieldBash | FW10＋敵全体に今のFWの半分のダメージ(FWは残る)。 |
| phalanx_wall | ファランクス防壁 | blue | rare | 突撃陣形 / phalanx_charge | 2 | 0 | 8 | D | block・shieldBash | FW8＋FWをすべて使い、その2倍のダメージ(最大40)。 |
| phalanx_wall | ファランクス防壁 | blue | rare | 交代陣形 / phalanx_rotate | 1 | 0 | 6 | D | block・shieldBash・nextTurn | FW6＋FWをすべて使い、敵全体にその分のダメージ(最大20)＋次のターン開始時にFW6。 |
| air_gap | エアギャップ隔離 | blue | rare | Lv.1 | 2 | 0 | 15 | C | block・jam・statusGuard | FW15＋敵全体にジャミング2T＋次のデバフを1回防ぐ。 |
| air_gap | エアギャップ隔離 | blue | rare | Lv.2 | 2 | 0 | 20 | C | block・jam・statusGuard | FW20＋敵全体にジャミング2T＋次のデバフを1回防ぐ。 |
| air_gap | エアギャップ隔離 | blue | rare | 金庫室 / airgap_vault | 2 | 0 | 20 | C | block・nextTurn | FW20＋次のターン開始時にFW10。 |
| air_gap | エアギャップ隔離 | blue | rare | データダイオード / airgap_diode | 2 | 0 | 12 | C | block・jam・retaliate | FW12＋敵全体にジャミング2T＋反撃8。 |
| air_gap | エアギャップ隔離 | blue | rare | 緊急切断 / airgap_quick | 1 | 0 | 10 | C | block・jam | FW10＋敵全体にジャミング1T。 |
| fan_failure | 冷却ファン停止 | thermal | common | Lv.1 | 1 | 0 | 0 | C | burnAll・draw | 敵全体にウイルス2＋1枚引く。 |
| fan_failure | 冷却ファン停止 | thermal | common | Lv.2 | 1 | 0 | 0 | C | burnAll・draw | 敵全体にウイルス3＋1枚引く。 |
| fan_failure | 冷却ファン停止 | thermal | common | 軸固着 / fan_seize | 1 | 0 | 0 | C | burnAll・draw | 敵全体にウイルス3＋2枚引く。 |
| fan_failure | 冷却ファン停止 | thermal | common | 粉塵詰まり / fan_dust | 1 | 0 | 0 | C | burnAll・jam | 敵全体にウイルス3＋敵全体にジャミング1T。 |
| coolant_loop | 冷却ループ | thermal | common | Lv.1 | 1 | 0 | 5 | C | block・burn | FW5＋敵1体にウイルス2。 |
| coolant_loop | 冷却ループ | thermal | common | Lv.2 | 1 | 0 | 7 | C | block・burn | FW7＋敵1体にウイルス3。 |
| coolant_loop | 冷却ループ | thermal | common | 冷却液噴射 / coolant_flush | 1 | 0 | 6 | C | block・burn・jam | FW6＋敵1体にウイルス3＋ジャミング1T。 |
| coolant_loop | 冷却ループ | thermal | common | 予備冷却 / coolant_reserve | 1 | 0 | 6 | C | block・burn・nextTurn | FW6＋敵1体にウイルス2＋次のターン開始時にFW4。 |
| spark_gap | 放電ギャップ | thermal | common | Lv.1 | 0 | 2 | 0 | C | damage・burn | 2ダメージ＋ウイルス2。 |
| spark_gap | 放電ギャップ | thermal | common | Lv.2 | 0 | 3 | 0 | C | damage・burn | 3ダメージ＋ウイルス2。 |
| spark_gap | 放電ギャップ | thermal | common | アーク放電 / spark_arc | 0 | 2 | 0 | S | damage・burn・draw | 2ダメージ＋ウイルス2＋1枚引く。 同じカードは1ターンに1回。 |
| spark_gap | 放電ギャップ | thermal | common | 連鎖放電 / spark_chain | 0 | 1 | 0 | C | damage・burnAll | 敵全体に1ダメージ＋敵全体にウイルス2。 |
| malware_sample | マルウェア検体 | thermal | common | Lv.1 | 1 | 0 | 0 | D | triggerBurn・draw | 敵1体のウイルスを即時発動＋1枚引く。 |
| malware_sample | マルウェア検体 | thermal | common | Lv.2 | 0 | 0 | 0 | S | triggerBurn・draw | 敵1体のウイルスを即時発動＋1枚引く。 同じカードは1ターンに1回。 |
| malware_sample | マルウェア検体 | thermal | common | 検体解析 / sample_analyze | 0 | 0 | 0 | S | triggerBurn・draw | 敵1体のウイルスを即時発動＋2枚引く。 同じカードは1ターンに1回。 |
| malware_sample | マルウェア検体 | thermal | common | 変異検体 / sample_mutate | 1 | 0 | 0 | D | triggerBurn・vulnerable・draw | 敵1体のウイルスを即時発動＋脆弱1T＋1枚引く。 |
| heat_shield | 耐熱シールド | thermal | common | Lv.1 | 1 | 0 | 4 | C | block・draw・nextTurn | FW4＋1枚引く＋次のターン開始時に1枚引く。 |
| heat_shield | 耐熱シールド | thermal | common | Lv.2 | 1 | 0 | 6 | C | block・draw・nextTurn | FW6＋1枚引く＋次のターン開始時に1枚引く。 |
| heat_shield | 耐熱シールド | thermal | common | セラミック層 / shield_ceramic | 1 | 0 | 9 | C | block・nextTurn | FW9＋次のターン開始時に1枚引く。 |
| heat_shield | 耐熱シールド | thermal | common | 排熱口 / shield_vent | 1 | 0 | 4 | C | block・draw・nextTurn | FW4＋2枚引く＋次のターン開始時に1枚引く。 |
| fever_pitch | 臨界熱 | thermal | uncommon | Lv.1 | 1 | 2 | 0 | C | damage・executeDamage・burnAll | 敵全体に2ダメージ(HP半分以下の敵にはさらに+5)＋敵全体にウイルス2。 |
| fever_pitch | 臨界熱 | thermal | uncommon | Lv.2 | 1 | 3 | 0 | C | damage・executeDamage・burnAll | 敵全体に3ダメージ(HP半分以下の敵にはさらに+6)＋敵全体にウイルス3。 |
| fever_pitch | 臨界熱 | thermal | uncommon | 突沸 / fever_spike | 1 | 2 | 0 | C | damage・executeDamage・burnAll | 敵全体に2ダメージ(HP半分以下の敵にはさらに+8)＋敵全体にウイルス2。 |
| fever_pitch | 臨界熱 | thermal | uncommon | 解熱失敗 / fever_break | 1 | 2 | 0 | D | damage・burnAll・triggerBurn | 敵全体に2ダメージ＋敵全体にウイルス3＋全体のウイルスを即時発動。 |
| incubation | 潜伏期間 | thermal | uncommon | Lv.1 | 1 | 0 | 0 | C | burn・nextTurn | 敵1体にウイルス4＋次のターン開始時に1枚引く。 |
| incubation | 潜伏期間 | thermal | uncommon | Lv.2 | 1 | 0 | 0 | C | burn・nextTurn | 敵1体にウイルス6＋次のターン開始時に1枚引く。 |
| incubation | 潜伏期間 | thermal | uncommon | 長期潜伏 / incubation_long | 1 | 0 | 0 | C | burn・nextTurn | 敵1体にウイルス6＋次のターン開始時に2枚引く。 |
| incubation | 潜伏期間 | thermal | uncommon | 一斉発症 / incubation_outbreak | 1 | 0 | 0 | C | burnAll・nextTurn | 敵全体にウイルス3＋次のターン開始時に1枚引く。 |
| meltdown_core | 炉心溶融 | thermal | uncommon | Lv.1 | 1 | 0 | 0 | D | selfDamage・triggerBurn | HP−2／ウイルスの2倍ダメージを即時発動。 |
| meltdown_core | 炉心溶融 | thermal | uncommon | Lv.2 | 1 | 0 | 0 | D | selfDamage・triggerBurn | HP−1／ウイルスの2倍ダメージを即時発動。 |
| meltdown_core | 炉心溶融 | thermal | uncommon | 封じ込め溶融 / meltdown_contained | 1 | 0 | 5 | D | triggerBurn・block | ウイルスの2倍ダメージを即時発動＋FW5。 |
| meltdown_core | 炉心溶融 | thermal | uncommon | 連鎖溶融 / meltdown_chain | 1 | 0 | 0 | D | selfDamage・burnAll・triggerBurn | HP−3／敵全体にウイルス2＋全体のウイルスを即時発動。 |
| exhaust_vent | 排気ダクト | thermal | uncommon | Lv.1 | 1 | 0 | 6 | C | block・burnAll・draw | FW6＋敵全体にウイルス1＋1枚引く。 |
| exhaust_vent | 排気ダクト | thermal | uncommon | Lv.2 | 1 | 0 | 8 | C | block・burnAll・draw | FW8＋敵全体にウイルス2＋1枚引く。 |
| exhaust_vent | 排気ダクト | thermal | uncommon | 排気洗浄 / vent_purge | 1 | 0 | 10 | C | block・burnAll | FW10＋敵全体にウイルス1。 |
| exhaust_vent | 排気ダクト | thermal | uncommon | 循環排気 / vent_cycle | 1 | 0 | 6 | C | block・burnAll・nextTurn | FW6＋敵全体にウイルス2＋次のターン開始時に1枚引く。 |
| fork_bomb | フォークボム | thermal | uncommon | Lv.1 | 1 | 3 | 0 | D | damage・multiplyBurn | 3ダメージ＋敵1体のウイルスを2倍(増加最大5)。 |
| fork_bomb | フォークボム | thermal | uncommon | Lv.2 | 1 | 4 | 0 | D | damage・multiplyBurn | 4ダメージ＋敵1体のウイルスを2倍(増加最大8)。 |
| fork_bomb | フォークボム | thermal | uncommon | 増殖の嵐 / fork_storm | 1 | 2 | 0 | D | damage・multiplyBurn | 敵全体に2ダメージ＋敵全体のウイルスを2倍(増加最大5)。 |
| fork_bomb | フォークボム | thermal | uncommon | 増殖起爆 / fork_detonate | 1 | 0 | 0 | D | multiplyBurn・triggerBurn | 敵1体のウイルスを2倍(増加最大6)＋ウイルスを即時発動。 |
| thermal_runaway | 熱暴走連鎖 | thermal | rare | Lv.1 | 2 | 0 | 0 | D | burn・spreadBurn・triggerBurn | ウイルス4＋対象のウイルスと同じ量を他の敵全員にも付ける＋全体のウイルスを即時発動。 |
| thermal_runaway | 熱暴走連鎖 | thermal | rare | Lv.2 | 2 | 0 | 0 | D | burn・spreadBurn・triggerBurn | ウイルス6＋対象のウイルスと同じ量を他の敵全員にも付ける＋全体のウイルスを即時発動。 |
| thermal_runaway | 熱暴走連鎖 | thermal | rare | カスケード崩壊 / runaway_cascade | 2 | 0 | 0 | D | burn・spreadBurn・triggerBurn | ウイルス6＋対象のウイルスと同じ量を他の敵全員にも付ける＋全体のウイルス×1.5倍を即時発動。 |
| thermal_runaway | 熱暴走連鎖 | thermal | rare | 制御暴走 / runaway_contain | 1 | 0 | 8 | C | burn・spreadBurn・block | ウイルス4＋対象のウイルスと同じ量を他の敵全員にも付ける＋FW8。 |
| thermal_runaway | 熱暴走連鎖 | thermal | rare | 帰還熱 / runaway_feedback | 2 | 0 | 0 | D | burn・triggerBurn・heal | ウイルス5＋全体のウイルスを即時発動＋HP5回復。 |
| virus_lab | ウイルス研究所 | thermal | rare | Lv.1 | 2 | 0 | 0 | D | persistent・persistent | 毎ターンドロー+1＋毎ターン敵全体にウイルス+1。戦闘中1回。 |
| virus_lab | ウイルス研究所 | thermal | rare | Lv.2 | 1 | 0 | 0 | D | persistent・persistent | 毎ターンドロー+1＋毎ターン敵全体にウイルス+1。戦闘中1回。 |
| virus_lab | ウイルス研究所 | thermal | rare | 封じ込め実験室 / lab_bsl4 | 1 | 0 | 0 | D | persistent・persistent | 毎ターンドロー+1＋毎ターンFW+3。戦闘中1回。 |
| virus_lab | ウイルス研究所 | thermal | rare | 兵器化研究 / lab_weapon | 1 | 0 | 0 | D | persistent・persistent | 毎ターン敵全体にウイルス+1＋毎ターン攻撃+2。戦闘中1回。 |
| virus_lab | ウイルス研究所 | thermal | rare | 公開研究 / lab_open | 2 | 0 | 0 | D | persistent | 毎ターンドロー+2。戦闘中1回。 |
