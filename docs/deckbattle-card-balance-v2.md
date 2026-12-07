# カード・レリック・改造の現状

対象 feature/deckbattle-foundation / 072aa2765933d7200b3ba7238afbd19330381b0a（2026-12-05）。計測と抽出は現行のフロントエンド戦闘定義。

## 効率とリスクの見方

- ゼロデイ攻撃の連鎖分岐2枚を交互に使用する0EN・無限ドロー／攻撃の再現に成功。詳細な条件と対策候補は [調整案](deckbattle-balance-adjustment-proposal.md)。

攻撃効率は直接 damage の1対象分、FW効率は定数 block のみ。状態異常・全体の対象数・弱点・スケール効果は効果欄で評価する。0ENは除算しない。分岐が存在しないカードはLv.3分岐の行を持たない。入手資格は陣営と報酬抽選に依存。

- 優先検証は0EN連鎖のゼロデイ攻撃、手札枚数で伸びるパケットバースト系（通常1EN、全体化とドローは別分岐）、複数ヒットに固定値強化を重ねる連撃、蓄積を即時発動するウイルス、FW依存攻撃。初期デッキに同時に揃う性能ではなく、進化・引き順・報酬の機会費用がある。

- 循環の候補は0ENのドロー札、手札回収、山札枯渇時の捨て札循環。0EN化・廃棄・ターン内使用上限・適用1回の改造を区別する。ターン上限への到達だけで無限と断定しない。

- 進化比較では同一コスト／対象／制約を固定する。単体の最大打点と全体の合計打点は単純な上下関係にはならない。ノイズ消去など編成依存の効果は該当敵で比較する。厳密な支配関係、無限循環の全探索、同条件アブレーションは未計測。

## 全カードとレベル・進化

掲載は 151枚・604構成。

| ID | 名称 | 陣営 | レア | 種別 | Lv.／分岐 | EN | 攻撃/EN | FW/EN | 関連効果 | 効果 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| corrupt_code | 破損コード | colorless | common | curse | Lv.1 | 0 | — | — | — | 手札にある間、そのターンに最初に使うカードのコスト+1。 |
| corrupt_code | 破損コード | colorless | common | curse | Lv.2 | 0 | — | — | — | 手札にある間、そのターンに最初に使うカードのコスト+1。 |
| curse_backdoor | バックドア | colorless | common | curse | Lv.1 | 0 | — | — | — | 手札にあるとターン終了時にHP−2。 |
| curse_backdoor | バックドア | colorless | common | curse | Lv.2 | 0 | — | — | — | 手札にあるとターン終了時にHP−2。 |
| memory_leak | メモリリーク | colorless | common | curse | Lv.1 | 0 | — | — | — | 手札にあると次ターンの帯域−1。 |
| memory_leak | メモリリーク | colorless | common | curse | Lv.2 | 0 | — | — | — | 手札にあると次ターンの帯域−1。 |
| infected_file | 感染ファイル | colorless | common | curse | Lv.1 | 0 | — | — | — | 手札にあるとターン終了時にノイズ1枚を捨て札へ追加。 |
| infected_file | 感染ファイル | colorless | common | curse | Lv.2 | 0 | — | — | — | 手札にあるとターン終了時にノイズ1枚を捨て札へ追加。 |
| surveillance_tag | 監視タグ | colorless | common | curse | Lv.1 | 0 | — | — | — | 手札にある間、攻撃カードの直接ダメージ−2。 |
| surveillance_tag | 監視タグ | colorless | common | curse | Lv.2 | 0 | — | — | — | 手札にある間、攻撃カードの直接ダメージ−2。 |
| lost_privilege | 権限喪失 | colorless | common | curse | Lv.1 | 0 | — | — | — | 手札にある間、FW獲得量−25%。 |
| lost_privilege | 権限喪失 | colorless | common | curse | Lv.2 | 0 | — | — | — | 手札にある間、FW獲得量−25%。 |
| runaway_process | 暴走プロセス | colorless | common | curse | Lv.1 | 0 | — | — | — | 引くたびにHP−2。 |
| runaway_process | 暴走プロセス | colorless | common | curse | Lv.2 | 0 | — | — | — | 引くたびにHP−2。 |
| encryption_fault | 暗号化障害 | colorless | common | curse | Lv.1 | 0 | — | — | — | 初期手札に優先して加わる。手札にある間、カードの効果で引く枚数−1。 |
| encryption_fault | 暗号化障害 | colorless | common | curse | Lv.2 | 0 | — | — | — | 初期手札に優先して加わる。手札にある間、カードの効果で引く枚数−1。 |
| data_destruction | データ破壊 | colorless | common | curse | Lv.1 | 0 | — | — | — | 手札にあるとターン終了時にHP−4。 |
| data_destruction | データ破壊 | colorless | common | curse | Lv.2 | 0 | — | — | — | 手札にあるとターン終了時にHP−4。 |
| zero_day_infection | ゼロデイ感染 | colorless | common | curse | Lv.1 | 0 | — | — | — | 手札にあるとターン終了時に侵食+2。 |
| zero_day_infection | ゼロデイ感染 | colorless | common | curse | Lv.2 | 0 | — | — | — | 手札にあるとターン終了時に侵食+2。 |
| purge_protocol | 浄化プロトコル | common | uncommon | utility | Lv.1 | 1 | — | — | draw | 1枚引く＋デバフを2種類浄化(1種類ごとに1枚引く)。 |
| purge_protocol | 浄化プロトコル | common | uncommon | utility | Lv.2 | 0 | — | — | draw | 1枚引く＋デバフを2種類浄化(1種類ごとに1枚引く)。 |
| purge_protocol | 浄化プロトコル | common | uncommon | utility | 浄化プロトコル・緊急 / purge_protocol_fast | 0 | — | — | draw | 2枚引く＋デバフを全部浄化(1種類ごとに1枚引く)。 |
| purge_protocol | 浄化プロトコル | common | uncommon | utility | 浄化プロトコル・堅牢 / purge_protocol_shield | 1 | — | — | draw | 1枚引く＋デバフを全部浄化(1種類ごとにFW5)。 |
| security_patch | セキュリティパッチ | common | uncommon | utility | Lv.1 | 1 | — | — | draw | 次のデバフを1回防ぐ＋1枚引く。 |
| security_patch | セキュリティパッチ | common | uncommon | utility | Lv.2 | 1 | — | — | draw | 次のデバフを2回防ぐ＋1枚引く。 |
| security_patch | セキュリティパッチ | common | uncommon | utility | セキュリティパッチ・緊急 / security_patch_fast | 0 | — | — | — | 次のデバフを2回防ぐ＋次のカード−1EN。 |
| security_patch | セキュリティパッチ | common | uncommon | utility | セキュリティパッチ・堅牢 / security_patch_shield | 1 | — | 8.00 | — | 次のデバフを2回防ぐ＋FW8。 |
| emergency_reboot | 緊急再起動 | common | uncommon | defense | Lv.1 | 1 | — | 5.00 | — | デバフを1種類浄化＋FW5。 |
| emergency_reboot | 緊急再起動 | common | uncommon | defense | Lv.2 | 1 | — | 7.00 | — | デバフを2種類浄化＋FW7。 |
| emergency_reboot | 緊急再起動 | common | uncommon | defense | 緊急再起動・緊急 / emergency_reboot_fast | 1 | — | 6.00 | heal | デバフを2種類浄化＋FW6＋HP3回復。 |
| emergency_reboot | 緊急再起動 | common | uncommon | defense | 緊急再起動・堅牢 / emergency_reboot_shield | 1 | — | 12.00 | — | FW12＋次のデバフを1回防ぐ。 |
| ssh_brute | SSH辞書攻撃 | common | common | attack | Lv.1 | 1 | 6.00 | — | — | 6ダメージ。 |
| ssh_brute | SSH辞書攻撃 | common | common | attack | Lv.2 | 1 | 9.00 | — | — | 9ダメージ。 |
| ssh_brute | SSH辞書攻撃 | common | common | attack | 総当たり連打 / ssh_rapid | 1 | 12.00 | — | — | 4ダメージを3回。 |
| ssh_brute | SSH辞書攻撃 | common | common | attack | 認証突破 / ssh_breaker | 2 | 9.00 | — | — | 18ダメージ。 |
| firewall | ファイアウォール | common | common | defense | Lv.1 | 1 | — | 5.00 | — | FW5。 |
| firewall | ファイアウォール | common | common | defense | Lv.2 | 1 | — | 8.00 | — | FW8。 |
| firewall | ファイアウォール | common | common | defense | 多層防御 / fw_layered | 1 | — | 12.00 | — | FW12。 |
| firewall | ファイアウォール | common | common | defense | リバーストラップ / fw_trap | 1 | — | 7.00 | retaliate | FW7＋次に受ける攻撃に5反撃。 |
| ddos | DDoSフラッド | common | common | attack | Lv.1 | 1 | 6.00 | — | — | 3ダメージを2回。 |
| ddos | DDoSフラッド | common | common | attack | Lv.2 | 1 | 8.00 | — | — | 4ダメージを2回。 |
| ddos | DDoSフラッド | common | common | attack | ボットネット / ddos_botnet | 2 | 6.00 | — | — | 敵全体に12ダメージ。 |
| ddos | DDoSフラッド | common | common | attack | 過負荷 / ddos_overload | 1 | 9.00 | — | — | 3ダメージを3回＋ジャミング1T。 |
| port_scan | ポートスキャン | common | common | utility | Lv.1 | 0 | — | — | draw | 1枚引く。 |
| port_scan | ポートスキャン | common | common | utility | Lv.2 | 0 | — | — | draw | 2枚引く。 |
| port_scan | ポートスキャン | common | common | utility | 全ポート走査 / scan_full | 1 | — | — | draw・energy | 2枚引く＋帯域1回復。 |
| port_scan | ポートスキャン | common | common | utility | 脆弱性特定 / scan_vuln | 1 | — | — | — | 次の攻撃＋8。 |
| session_hijack | セッションハイジャック | common | uncommon | attack | Lv.1 | 1 | 5.00 | — | — | 5ダメージ＋次のカード−1EN。 |
| session_hijack | セッションハイジャック | common | uncommon | attack | Lv.2 | 1 | 7.00 | — | — | 7ダメージ＋次のカード−1EN。 |
| session_hijack | セッションハイジャック | common | uncommon | attack | トークン窃取 / hijack_token | 1 | 8.00 | — | heal | 8ダメージ＋HP3回復。 |
| session_hijack | セッションハイジャック | common | uncommon | attack | 権限奪取 / hijack_priv | 1 | 6.00 | — | draw | 6ダメージ＋1枚引く＋次のカード−1EN。 |
| sql_injection | SQLインジェクション | common | common | attack | Lv.1 | 1 | 5.00 | — | — | FW貫通5ダメージ。 |
| sql_injection | SQLインジェクション | common | common | attack | Lv.2 | 1 | 7.00 | — | — | FW貫通7＋脆弱2T。 |
| sql_injection | SQLインジェクション | common | common | attack | UNION抽出 / sqli_union | 1 | 10.00 | — | — | FW貫通5×2＋脆弱2T。 |
| sql_injection | SQLインジェクション | common | common | attack | ブラインドSQLi / sqli_blind | 1 | 6.00 | — | — | FW貫通6(状態異常ならさらに+5)＋脆弱2T。 |
| waf_rule | WAFルール適用 | common | common | defense | Lv.1 | 1 | — | 4.00 | draw | FW4＋1枚引く。 |
| waf_rule | WAFルール適用 | common | common | defense | Lv.2 | 1 | — | 7.00 | draw | FW7＋1枚引く。 |
| waf_rule | WAFルール適用 | common | common | defense | 厳格フィルタ / waf_strict | 1 | — | 10.00 | draw | FW10＋1枚引く。 |
| waf_rule | WAFルール適用 | common | common | defense | 許可リスト最適化 / waf_cache | 1 | — | 6.00 | draw | FW6＋1枚引く＋次のカード−1EN。 |
| arp_spoof | ARPスプーフィング | common | uncommon | attack | Lv.1 | 1 | 4.00 | — | — | 敵全体に4ダメージ＋次の攻撃+4。 |
| arp_spoof | ARPスプーフィング | common | uncommon | attack | Lv.2 | 1 | 6.00 | — | — | 敵全体に6ダメージ＋次の攻撃+5。 |
| arp_spoof | ARPスプーフィング | common | uncommon | attack | 中間者攻撃 / arp_mitm | 1 | 5.00 | — | — | 敵全体に5ダメージ＋次の攻撃+6＋敵全体にジャミング1T。 |
| arp_spoof | ARPスプーフィング | common | uncommon | attack | ブロードキャスト嵐 / arp_storm | 2 | 6.50 | — | — | 敵全体に13ダメージ。 |
| ping_sweep | Pingスイープ | common | common | attack | Lv.1 | 1 | 4.00 | — | draw | 4ダメージ＋1枚引く。 |
| ping_sweep | Pingスイープ | common | common | attack | Lv.2 | 1 | 7.00 | — | draw | 7ダメージ＋1枚引く。 |
| ping_sweep | Pingスイープ | common | common | attack | ICMPストーム / ping_flood | 1 | 8.00 | — | draw | 敵全体8＋1枚引く。 |
| ping_sweep | Pingスイープ | common | common | attack | 経路追跡ロック / ping_tracer | 0 | 0ENで6 | — | draw | 0EN・6ダメージ＋2枚引く。 |
| path_traversal | ディレクトリ遡上 | common | common | attack | Lv.1 | 1 | 4.00 | — | — | 敵FWを全て破壊＋4ダメージ。 |
| path_traversal | ディレクトリ遡上 | common | common | attack | Lv.2 | 1 | 7.00 | — | — | 敵FWを全て破壊＋7ダメージ。 |
| path_traversal | ディレクトリ遡上 | common | common | attack | 設定ファイル直読 / path_etc | 1 | 11.00 | — | — | 敵FW全破壊＋11＋脆弱2T。 |
| path_traversal | ディレクトリ遡上 | common | common | attack | 全階層アンロック / path_wide | 1 | 8.00 | — | — | 敵全体のFW全破壊＋全体8。 |
| packet_sniff | パケット盗聴 | common | common | utility | Lv.1 | 1 | — | — | draw | 1枚引く＋次のカード−1EN。 |
| packet_sniff | パケット盗聴 | common | common | utility | Lv.2 | 1 | — | — | draw | 2枚引く＋次のカード−1EN。 |
| packet_sniff | パケット盗聴 | common | common | utility | ディープパケット解析 / sniff_deep | 0 | — | — | draw | 0EN・2枚引く＋次カード−1EN。 |
| packet_sniff | パケット盗聴 | common | common | utility | 平文クレデンシャル奪取 / sniff_hijack | 1 | — | — | draw | 2枚引く＋次カード−2EN＋次攻撃+4。 |
| cmd_inject | OSコマンド注入 | common | common | attack | Lv.1 | 1 | 4.00 | — | — | 4ダメージ(敵が状態異常ならさらに+6)。 |
| cmd_inject | OSコマンド注入 | common | common | attack | Lv.2 | 1 | 6.00 | — | — | 6ダメージ(状態異常ならさらに+9)。 |
| cmd_inject | OSコマンド注入 | common | common | attack | リバースシェル奪取 / cmd_shell | 1 | 8.00 | — | — | 8ダメージ(状態異常ならさらに+14)。 |
| cmd_inject | OSコマンド注入 | common | common | attack | パイプライン連鎖 / cmd_pipe | 1 | 6.00 | — | — | 敵全体6(状態異常の敵にはさらに+10)。 |
| tls_shield | TLS1.3暗号防壁 | common | common | defense | Lv.1 | 2 | — | 6.00 | — | FW12。 |
| tls_shield | TLS1.3暗号防壁 | common | common | defense | Lv.2 | 2 | — | 8.00 | — | FW16。 |
| tls_shield | TLS1.3暗号防壁 | common | common | defense | 相互証明書イージス / tls_mtls | 2 | — | 12.00 | — | FW24。 |
| tls_shield | TLS1.3暗号防壁 | common | common | defense | 完全前方秘匿カウンター / tls_pfs | 2 | — | 8.00 | — | FW16＋現在のFW値のダメージ。 |
| dns_spoof | DNSキャッシュ汚染 | common | common | utility | Lv.1 | 1 | — | — | draw | 敵全体に脆弱2T＋1枚引く。 |
| dns_spoof | DNSキャッシュ汚染 | common | common | utility | Lv.2 | 1 | — | — | draw | 敵全体に脆弱3T＋1枚引く。 |
| dns_spoof | DNSキャッシュ汚染 | common | common | utility | ルートDNS掌握 / dns_poison | 0 | — | — | draw | 0EN・全体脆弱2T＋ジャミング1T＋1枚引く。 |
| dns_spoof | DNSキャッシュ汚染 | common | common | utility | シンクホール誘導 / dns_sinkhole | 1 | — | — | draw | 全体脆弱3T＋次の攻撃+5＋1枚引く。 |
| sandbox_guard | サンドボックス隔離 | common | common | defense | Lv.1 | 1 | — | 5.00 | purgeNoise | FW5＋全ノイズ消去(1枚につきFW+3)。 |
| sandbox_guard | サンドボックス隔離 | common | common | defense | Lv.2 | 1 | — | 8.00 | purgeNoise | FW8＋全ノイズ消去(1枚につきFW+4)。 |
| sandbox_guard | サンドボックス隔離 | common | common | defense | 隔離検体逆噴射 / sb_detonate | 1 | — | 8.00 | purgeNoise | FW8＋ノイズ消去1枚につきFW+4＆全体6ダメージ。 |
| sandbox_guard | サンドボックス隔離 | common | common | defense | 検体リバース解析 / sb_analyze | 1 | — | 9.00 | purgeNoise・draw | FW9＋1ドロー＋ノイズ1枚につきFW+4＆1ドロー。 |
| privilege_reset | 特権トークン失効 | common | uncommon | utility | Lv.1 | 1 | — | 6.00 | draw | 敵全体の攻撃強化を0に戻す＋FW6＋1枚引く。 |
| privilege_reset | 特権トークン失効 | common | uncommon | utility | Lv.2 | 1 | — | 9.00 | draw | 敵全体の攻撃強化を解除＋FW9＋1枚引く。 |
| privilege_reset | 特権トークン失効 | common | uncommon | utility | 強制アカウント凍結 / reset_lockdown | 1 | — | 11.00 | draw | 敵バフ解除＋全体ジャム2T＋FW11＋1ドロー。 |
| privilege_reset | 特権トークン失効 | common | uncommon | utility | 権限剥奪カウンター / reset_punish | 1 | — | 8.00 | — | 敵全体のバフ解除＋敵全体のFWを奪う＋FW8。 |
| credential_stuffing | パスワードリスト攻撃 | common | common | attack | Lv.1 | 1 | 4.00 | — | — | 4ダメージ＋先に攻撃カードを1枚以上使っていれば追加4。 |
| credential_stuffing | パスワードリスト攻撃 | common | common | attack | Lv.2 | 1 | 5.00 | — | — | 5ダメージ＋先に攻撃カードを1枚以上使っていれば追加6。 |
| credential_stuffing | パスワードリスト攻撃 | common | common | attack | リスト一斉照合 / stuffing_list | 1 | 6.00 | — | — | 3ダメージを2回＋先に攻撃カードを1枚以上使っていれば追加5。 |
| credential_stuffing | パスワードリスト攻撃 | common | common | attack | 使い回し突破 / stuffing_reuse | 1 | 5.00 | 3.00 | — | 5ダメージ＋先に攻撃カードを1枚以上使っていれば追加6＋FW3。 |
| phishing_mail | フィッシングメール | common | common | attack | Lv.1 | 1 | 4.00 | — | — | 4ダメージ＋ジャミング1T。 |
| phishing_mail | フィッシングメール | common | common | attack | Lv.2 | 1 | 6.00 | — | — | 6ダメージ＋ジャミング1T。 |
| phishing_mail | フィッシングメール | common | common | attack | スピアフィッシング / spear_phishing | 1 | 8.00 | — | — | 8ダメージ＋ジャミング2T。 |
| phishing_mail | フィッシングメール | common | common | attack | 大量配信キット / phishing_kit | 1 | 3.00 | — | — | 敵全体に3ダメージ＋敵全体にジャミング1T。 |
| log_monitor | ログ監視 | common | common | defense | Lv.1 | 1 | — | 5.00 | — | FW5＋次のターン開始時に1枚引く。 |
| log_monitor | ログ監視 | common | common | defense | Lv.2 | 1 | — | 7.00 | — | FW7＋次のターン開始時に1枚引く。 |
| log_monitor | ログ監視 | common | common | defense | SIEM相関分析 / siem_alert | 1 | — | 5.00 | — | FW5＋次のターン開始時に2枚引く。 |
| log_monitor | ログ監視 | common | common | defense | 長期ログ保管 / log_retention | 1 | — | 6.00 | — | FW6＋次のターン開始時にFW4と1枚引く。 |
| vpn_tunnel | VPNトンネル | common | common | defense | Lv.1 | 1 | — | 4.00 | — | FW4＋次のカード−1EN。 |
| vpn_tunnel | VPNトンネル | common | common | defense | Lv.2 | 1 | — | 6.00 | — | FW6＋次のカード−1EN。 |
| vpn_tunnel | VPNトンネル | common | common | defense | スプリットトンネル / vpn_split | 1 | — | 4.00 | draw | FW4＋次のカード−1EN＋1枚引く。 |
| vpn_tunnel | VPNトンネル | common | common | defense | キルスイッチ / vpn_killswitch | 1 | — | 8.00 | — | FW8＋次のデバフを1回防ぐ。 |
| backup_recovery | バックアップ復旧 | common | common | defense | Lv.1 | 1 | — | 4.00 | heal | FW4＋HP2回復。 |
| backup_recovery | バックアップ復旧 | common | common | defense | Lv.2 | 1 | — | 6.00 | heal | FW6＋HP3回復。 |
| backup_recovery | バックアップ復旧 | common | common | defense | 差分バックアップ / backup_incremental | 1 | — | 5.00 | heal・draw | FW5＋HP3回復＋1枚引く。 |
| backup_recovery | バックアップ復旧 | common | common | defense | オフライン保管 / backup_offline | 1 | — | 6.00 | heal | FW6＋HP2回復＋次のターン開始時にFW5。 |
| keylogger | キーロガー | common | common | utility | Lv.1 | 1 | — | — | draw | 次の攻撃+3＋1枚引く。 |
| keylogger | キーロガー | common | common | utility | Lv.2 | 1 | — | — | draw | 次の攻撃+5＋1枚引く。 |
| keylogger | キーロガー | common | common | utility | 入力全記録 / keylog_capture | 1 | — | — | draw | 次の攻撃+4＋2枚引く。 |
| keylogger | キーロガー | common | common | utility | 常駐型ロガー / keylog_resident | 1 | — | — | — | 廃棄。毎ターン攻撃+2。戦闘中1回。 |
| ids_alert | 侵入検知アラート | common | common | defense | Lv.1 | 1 | — | 5.00 | — | FW5＋敵1体の攻撃強化を解除。 |
| ids_alert | 侵入検知アラート | common | common | defense | Lv.2 | 1 | — | 7.00 | — | FW7＋敵1体の攻撃強化を解除。 |
| ids_alert | 侵入検知アラート | common | common | defense | 自動遮断 / ids_autoblock | 1 | — | 6.00 | — | FW6＋敵1体の攻撃強化を解除＋ジャミング1T。 |
| ids_alert | 侵入検知アラート | common | common | defense | センサー網 / ids_sensor_grid | 1 | — | 6.00 | — | FW6＋敵全体の攻撃強化を解除。 |
| password_spray | パスワードスプレー | common | common | attack | Lv.1 | 1 | 2.00 | — | — | 敵全体に2ダメージ＋敵全体に脆弱1T。 |
| password_spray | パスワードスプレー | common | common | attack | Lv.2 | 1 | 3.00 | — | — | 敵全体に3ダメージ＋敵全体に脆弱1T。 |
| password_spray | パスワードスプレー | common | common | attack | 低速スプレー / spray_slow | 1 | 3.00 | — | — | 敵全体に3ダメージ＋敵全体に脆弱2T。 |
| password_spray | パスワードスプレー | common | common | attack | 全アカウント試行 / spray_wide | 1 | 4.00 | — | — | 敵全体に2ダメージを2回＋敵全体に脆弱1T。 |
| buffer_overflow | バッファオーバーフロー | common | common | attack | Lv.1 | 1 | 4.00 | — | — | 4ダメージ(HP半分以下の敵にはさらに+6)。 |
| buffer_overflow | バッファオーバーフロー | common | common | attack | Lv.2 | 1 | 6.00 | — | — | 6ダメージ(HP半分以下の敵にはさらに+8)。 |
| buffer_overflow | バッファオーバーフロー | common | common | attack | ROPチェーン / overflow_rop | 1 | 5.00 | — | — | FW貫通5ダメージ(HP半分以下の敵にはさらに+8)。 |
| buffer_overflow | バッファオーバーフロー | common | common | attack | ヒープ破壊 / overflow_heap | 1 | 6.00 | — | — | 3ダメージを2回(HP半分以下の敵にはさらに+5)。 |
| proxy_relay | プロキシ中継 | common | common | defense | Lv.1 | 1 | — | 3.00 | — | FW3＋敵のFWを奪い取る。 |
| proxy_relay | プロキシ中継 | common | common | defense | Lv.2 | 1 | — | 5.00 | — | FW5＋敵のFWを奪い取る。 |
| proxy_relay | プロキシ中継 | common | common | defense | リバースプロキシ / proxy_reverse | 1 | — | 5.00 | — | FW5＋敵全体のFWを奪い取る。 |
| proxy_relay | プロキシ中継 | common | common | defense | キャッシュ中継 / proxy_cache | 1 | — | 5.00 | draw | FW5＋敵のFWを奪い取る＋1枚引く。 |
| exploit_db | エクスプロイトDB検索 | common | uncommon | utility | Lv.1 | 1 | — | — | — | 次の攻撃カードを2回発動。 |
| exploit_db | エクスプロイトDB検索 | common | uncommon | utility | Lv.2 | 1 | — | — | draw | 次の攻撃カードを2回発動＋1枚引く。 |
| exploit_db | エクスプロイトDB検索 | common | uncommon | utility | PoC即時実行 / exploit_poc | 0 | — | — | — | 次の攻撃カードを2回発動。 |
| exploit_db | エクスプロイトDB検索 | common | uncommon | utility | エクスプロイト武器化 / exploit_weaponize | 1 | — | — | — | 次の攻撃カードを2回発動＋次の攻撃+3。 |
| incident_response | インシデント対応 | common | uncommon | defense | Lv.1 | 1 | — | — | heal | HP4回復＋デバフを1種類浄化。 |
| incident_response | インシデント対応 | common | uncommon | defense | Lv.2 | 1 | — | — | heal | HP6回復＋デバフを1種類浄化。 |
| incident_response | インシデント対応 | common | uncommon | defense | フォレンジック調査 / ir_forensics | 1 | — | — | heal | HP4回復＋デバフを2種類浄化(1種類ごとに1枚引く)。 |
| incident_response | インシデント対応 | common | uncommon | defense | 被害の封じ込め / ir_containment | 1 | — | 8.00 | heal | HP4回復＋FW8。 |
| zero_click | ゼロクリック攻撃 | common | uncommon | attack | Lv.1 | 0 | 0ENで4 | — | — | FW貫通4ダメージ。1ターン1回。 |
| zero_click | ゼロクリック攻撃 | common | uncommon | attack | Lv.2 | 0 | 0ENで6 | — | — | FW貫通6ダメージ。1ターン1回。 |
| zero_click | ゼロクリック攻撃 | common | uncommon | attack | 連鎖侵入 / zero_click_chain | 0 | 0ENで4 | — | draw | FW貫通4ダメージ＋1枚引く。1ターン1回。 |
| zero_click | ゼロクリック攻撃 | common | uncommon | attack | 無通知実行 / zero_click_silent | 0 | 0ENで4 | — | — | FW貫通4ダメージ＋脆弱1T。1ターン1回。 |
| lateral_move | ラテラルムーブメント | common | uncommon | attack | Lv.1 | 1 | 6.00 | — | — | 敵全体に3ダメージ＋対象にさらに+3。 |
| lateral_move | ラテラルムーブメント | common | uncommon | attack | Lv.2 | 1 | 8.00 | — | — | 敵全体に4ダメージ＋対象にさらに+4。 |
| lateral_move | ラテラルムーブメント | common | uncommon | attack | 踏み台侵入 / lateral_pivot | 1 | 9.00 | — | draw | 敵全体に3ダメージ＋対象にさらに+6＋1枚引く。 |
| lateral_move | ラテラルムーブメント | common | uncommon | attack | 自己伝播 / lateral_worm | 1 | 6.00 | — | — | 敵全体に3ダメージを2回。 |
| threat_hunt | 脅威ハンティング | common | uncommon | utility | Lv.1 | 1 | — | — | draw | 2枚引く＋次のターン開始時に1枚引く。 |
| threat_hunt | 脅威ハンティング | common | uncommon | utility | Lv.2 | 1 | — | — | draw | 3枚引く＋次のターン開始時に1枚引く。 |
| threat_hunt | 脅威ハンティング | common | uncommon | utility | 仮説検証 / hunt_hypothesis | 1 | — | — | draw | 2枚引く＋次の攻撃+5。 |
| threat_hunt | 脅威ハンティング | common | uncommon | utility | 全端末調査 / hunt_sweep | 1 | — | — | draw | 2枚引く＋敵全体に脆弱1T。 |
| cryptojack | クリプトジャッキング | common | uncommon | utility | Lv.1 | 1 | — | — | — | 次のターン開始時に帯域+2。1ターン1回。 |
| cryptojack | クリプトジャッキング | common | uncommon | utility | Lv.2 | 1 | — | — | draw | 1枚引く＋次のターン開始時に帯域+2。1ターン1回。 |
| cryptojack | クリプトジャッキング | common | uncommon | utility | マイニングプール / cryptojack_pool | 0 | — | — | — | 次のターン開始時に帯域+1と1枚引く。1ターン1回。 |
| cryptojack | クリプトジャッキング | common | uncommon | utility | 大規模採掘 / cryptojack_farm | 1 | — | — | — | 次のターン開始時に帯域+2と2枚引く。1ターン1回。 |
| rootkit | ルートキット | common | uncommon | utility | Lv.1 | 2 | — | — | — | 廃棄。毎ターンドロー+1。戦闘中1回。 |
| rootkit | ルートキット | common | uncommon | utility | Lv.2 | 1 | — | — | — | 廃棄。毎ターンドロー+1。戦闘中1回。 |
| rootkit | ルートキット | common | uncommon | utility | カーネル常駐 / rootkit_kernel | 1 | — | 6.00 | — | 廃棄。毎ターンドロー+1＋FW6。戦闘中1回。 |
| rootkit | ルートキット | common | uncommon | utility | ブートキット / rootkit_bootkit | 1 | — | — | — | 廃棄。毎ターンドロー+1＋次の攻撃+5。戦闘中1回。 |
| bug_bounty | バグバウンティ | common | uncommon | utility | Lv.1 | 1 | — | — | — | 敵1体に脆弱2T＋次の攻撃+3。 |
| bug_bounty | バグバウンティ | common | uncommon | utility | Lv.2 | 1 | — | — | — | 敵1体に脆弱2T＋次の攻撃+5。 |
| bug_bounty | バグバウンティ | common | uncommon | utility | 優先度判定 / bounty_triage | 1 | — | — | draw | 敵1体に脆弱2T＋次の攻撃+4＋1枚引く。 |
| bug_bounty | バグバウンティ | common | uncommon | utility | 殿堂入り報告 / bounty_hall | 1 | — | — | — | 敵全体に脆弱2T＋次の攻撃+4。 |
| apt_campaign | APT長期潜伏 | common | rare | utility | Lv.1 | 2 | — | — | — | 廃棄。毎ターンドロー+1＋毎ターン攻撃+2。戦闘中1回。 |
| apt_campaign | APT長期潜伏 | common | rare | utility | Lv.2 | 1 | — | — | — | 廃棄。毎ターンドロー+1＋毎ターン攻撃+2。戦闘中1回。 |
| apt_campaign | APT長期潜伏 | common | rare | utility | 休眠潜伏 / apt_dormant | 1 | — | — | — | 廃棄。毎ターンドロー+1＋毎ターンFW+3。戦闘中1回。 |
| apt_campaign | APT長期潜伏 | common | rare | utility | 情報持ち出し / apt_exfil | 1 | — | — | — | 廃棄。毎ターン攻撃+4。戦闘中1回。 |
| apt_campaign | APT長期潜伏 | common | rare | utility | 多段C2 / apt_c2 | 1 | — | — | — | 廃棄。毎ターン攻撃+2＋毎ターン反撃+3。戦闘中1回。 |
| zero_trust | ゼロトラスト移行 | common | rare | defense | Lv.1 | 2 | — | 5.00 | — | FW10＋次のデバフを2回防ぐ＋次のターン開始時にFW5。 |
| zero_trust | ゼロトラスト移行 | common | rare | defense | Lv.2 | 2 | — | 7.00 | — | FW14＋次のデバフを2回防ぐ＋次のターン開始時にFW6。 |
| zero_trust | ゼロトラスト移行 | common | rare | defense | マイクロセグメント / zt_microseg | 2 | — | 5.00 | — | FW10＋敵全体にジャミング1T＋次のデバフを2回防ぐ。 |
| zero_trust | ゼロトラスト移行 | common | rare | defense | 継続的検証 / zt_continuous | 2 | — | 4.00 | — | FW8＋次のターン開始時にFW8と1枚引く。 |
| zero_trust | ゼロトラスト移行 | common | rare | defense | 最小権限 / zt_least | 1 | — | 9.00 | — | FW9＋次のデバフを1回防ぐ。 |
| wormable_exploit | ワーム化エクスプロイト | common | rare | attack | Lv.1 | 2 | 3.00 | — | — | 敵全体にFW貫通6ダメージ(HP半分以下の敵にはさらに+6)。 |
| wormable_exploit | ワーム化エクスプロイト | common | rare | attack | Lv.2 | 2 | 4.00 | — | — | 敵全体にFW貫通8ダメージ(HP半分以下の敵にはさらに+8)。 |
| wormable_exploit | ワーム化エクスプロイト | common | rare | attack | 永続感染 / worm_eternal | 2 | 7.00 | — | — | 敵全体にFW貫通7ダメージを2回。 |
| wormable_exploit | ワーム化エクスプロイト | common | rare | attack | 標的型変異 / worm_targeted | 2 | 8.00 | — | — | FW貫通16ダメージ(HP半分以下の敵にはさらに+12)。 |
| wormable_exploit | ワーム化エクスプロイト | common | rare | attack | 潜伏型 / worm_silent | 1 | 5.00 | — | draw | 敵全体にFW貫通5ダメージ(HP半分以下の敵にはさらに+6)＋1枚引く。 |
| script_auto | スクリプト自動化 | balanced | uncommon | utility | Lv.1 | 1 | — | — | — | 次の攻撃＋3。 |
| script_auto | スクリプト自動化 | balanced | uncommon | utility | Lv.2 | 1 | — | — | — | 次の攻撃＋5。 |
| script_auto | スクリプト自動化 | balanced | uncommon | utility | 並列実行 / auto_parallel | 1 | — | — | — | 次の攻撃カードを2回発動。 |
| script_auto | スクリプト自動化 | balanced | uncommon | utility | マクロ化 / auto_macro | 0 | — | — | draw | 1枚引く＋次のカード−1EN。 |
| honeypot | ハニーポット展開 | blue | uncommon | defense | Lv.1 | 1 | — | 5.00 | retaliate | FW5＋反撃4。 |
| honeypot | ハニーポット展開 | blue | uncommon | defense | Lv.2 | 1 | — | 7.00 | retaliate | FW7＋反撃6。 |
| honeypot | ハニーポット展開 | blue | uncommon | defense | ミラー罠 / honey_mirror | 1 | — | 9.00 | retaliate | FW9＋反撃9。 |
| honeypot | ハニーポット展開 | blue | uncommon | defense | タールピット / honey_tar | 1 | — | 6.00 | retaliate | FW6＋反撃4＋敵1体にジャミング1T。 |
| zero_day | ゼロデイ攻撃 | red | rare | attack | Lv.1 | 2 | 7.00 | — | — | FW貫通14ダメージ。 |
| zero_day | ゼロデイ攻撃 | red | rare | attack | Lv.2 | 2 | 10.00 | — | — | FW貫通20ダメージ。 |
| zero_day | ゼロデイ攻撃 | red | rare | attack | RCE特化型 / zd_rce | 2 | 14.00 | — | — | FW貫通28ダメージ。 |
| zero_day | ゼロデイ攻撃 | red | rare | attack | ワーム拡散 / zd_worm | 2 | 9.00 | — | — | 敵全体にFW貫通18ダメージ。 |
| zero_day | ゼロデイ攻撃 | red | rare | attack | エクスプロイト連鎖 / zd_chain | 0 | 0ENで14 | — | draw | 0EN・FW貫通14＋2枚引く。 |
| backdoor | バックドア常駐 | balanced | rare | utility | Lv.1 | 2 | — | — | — | 廃棄。戦闘中、毎ターンFW+3。戦闘中1回。 |
| backdoor | バックドア常駐 | balanced | rare | utility | Lv.2 | 1 | — | — | — | 廃棄。戦闘中、毎ターンFW+4。戦闘中1回。 |
| backdoor | バックドア常駐 | balanced | rare | utility | Root権限常駐 / bd_root | 1 | — | — | draw | 廃棄。毎ターン帯域+1＋1枚引く。戦闘中1回。 |
| backdoor | バックドア常駐 | balanced | rare | utility | C2ビーコン / bd_beacon | 1 | — | — | — | 廃棄。毎ターン「次の攻撃+4」＆ドロー+1。戦闘中1回。 |
| backdoor | バックドア常駐 | balanced | rare | utility | ステルス防壁 / bd_cloak | 1 | — | — | — | 廃棄。戦闘中、毎ターンFW+6。戦闘中1回。 |
| syn_ack_shield | SYNクッキー防御 | blue | common | defense | Lv.1 | 1 | — | 4.00 | — | FW4＋次の攻撃+2。 |
| syn_ack_shield | SYNクッキー防御 | blue | common | defense | Lv.2 | 1 | — | 7.00 | — | FW7＋次の攻撃+3。 |
| syn_ack_shield | SYNクッキー防御 | blue | common | defense | コネクション防壁 / syn_guard | 1 | — | 11.00 | — | FW11＋次の攻撃+4。 |
| syn_ack_shield | SYNクッキー防御 | blue | common | defense | ACKリフレクト / syn_counter | 1 | — | 7.00 | retaliate | FW7＋次攻撃+6＋反撃4。 |
| xss_reflect | 反射型XSS | blue | common | attack | Lv.1 | 1 | 5.00 | — | retaliate | 5ダメージ＋反撃4。 |
| xss_reflect | 反射型XSS | blue | common | attack | Lv.2 | 1 | 8.00 | — | retaliate | 8ダメージ＋反撃6。 |
| xss_reflect | 反射型XSS | blue | common | attack | 格納型XSS罠 / xss_stored | 1 | 10.00 | — | retaliate | 10ダメージ＋反撃9。 |
| xss_reflect | 反射型XSS | blue | common | attack | DOM汚染連鎖 / xss_dom | 1 | 8.00 | — | retaliate | 敵全体8＋反撃6＋ジャミング1T。 |
| log_tamper | ログ改ざん消去 | balanced | common | defense | Lv.1 | 0 | — | 0ENで4 | — | 0EN・FW4。 |
| log_tamper | ログ改ざん消去 | balanced | common | defense | Lv.2 | 0 | — | 0ENで7 | — | 0EN・FW7。 |
| log_tamper | ログ改ざん消去 | balanced | common | defense | 完全ステルス化 / log_ghost | 0 | — | 0ENで10 | draw | 0EN・FW10＋1枚引く。 |
| log_tamper | ログ改ざん消去 | balanced | common | defense | ノイズ洗浄防壁 / log_purge | 0 | — | 0ENで6 | purgeNoise | 0EN・FW6＋全ノイズ消去(1枚ごとFW+5・1ドロー)。 |
| csrf_forge | CSRF偽装要求 | blue | common | attack | Lv.1 | 1 | 3.00 | — | — | 敵のFWを奪い取る＋3ダメージ。 |
| csrf_forge | CSRF偽装要求 | blue | common | attack | Lv.2 | 1 | 6.00 | — | — | 敵のFWを奪い取る＋6ダメージ。 |
| csrf_forge | CSRF偽装要求 | blue | common | attack | 管理者権限乗っ取り / csrf_admin | 1 | 10.00 | — | — | 敵FWを奪い取る＋10ダメージ。 |
| csrf_forge | CSRF偽装要求 | blue | common | attack | 一斉リクエスト偽造 / csrf_mass | 1 | 6.00 | — | — | 敵全体のFWを奪い取る＋全体6。 |
| thermal_spike | CPU熱暴走 | thermal | common | attack | Lv.1 | 1 | 3.00 | — | burn | 3ダメージ＋ウイルス3。 |
| thermal_spike | CPU熱暴走 | thermal | common | attack | Lv.2 | 1 | 5.00 | — | burn | 5ダメージ＋ウイルス5。 |
| thermal_spike | CPU熱暴走 | thermal | common | attack | シリコン融解 / thermal_melt | 1 | 6.00 | — | burn | 6ダメージ＋ウイルス8。 |
| thermal_spike | CPU熱暴走 | thermal | common | attack | クロック爆縮 / thermal_burst | 1 | — | — | burn・triggerBurn | ウイルス4を付与し、すぐウイルスダメージを発動。 |
| rate_limit | レートリミット制御 | blue | common | defense | Lv.1 | 1 | — | 4.00 | — | FW4＋敵全体にジャミング1T。 |
| rate_limit | レートリミット制御 | blue | common | defense | Lv.2 | 1 | — | 7.00 | — | FW7＋敵全体にジャミング1T。 |
| rate_limit | レートリミット制御 | blue | common | defense | 帯域スロットリング / rate_throttle | 1 | — | 10.00 | — | FW10＋敵全体にジャミング2T。 |
| rate_limit | レートリミット制御 | blue | common | defense | Nullルート廃棄 / rate_blackhole | 1 | — | 7.00 | — | FW7＋全体ジャミング2T＋敵の攻撃強化を解除。 |
| fuzz_probe | ファジング連打 | red | common | attack | Lv.1 | 1 | 6.00 | — | — | 2ダメージを3回。 |
| fuzz_probe | ファジング連打 | red | common | attack | Lv.2 | 1 | 9.00 | — | — | 3ダメージを3回。 |
| fuzz_probe | ファジング連打 | red | common | attack | カバレッジ誘導連撃 / fuzz_guided | 1 | 12.00 | — | — | 3ダメージを4回。 |
| fuzz_probe | ファジング連打 | red | common | attack | メモリ破壊クラッシュ / fuzz_crash | 1 | 9.00 | — | — | 3ダメージ×3回＋脆弱2T。 |
| shield_slam | FWカウンター衝撃波 | blue | uncommon | attack | Lv.1 | 1 | — | 3.00 | — | FW3を得て、現在のFWの半分のダメージ。 |
| shield_slam | FWカウンター衝撃波 | blue | uncommon | attack | Lv.2 | 1 | — | 6.00 | — | FW6を得て、現在のFWの半分のダメージ。 |
| shield_slam | FWカウンター衝撃波 | blue | uncommon | attack | 重装甲パイルバンカー / slam_overdrive | 1 | — | 6.00 | — | FW6＋FWをすべて使い、その2.5倍のダメージ(最大40)。 |
| shield_slam | FWカウンター衝撃波 | blue | uncommon | attack | 全方位防壁放出 / slam_quake | 1 | — | 5.00 | — | FW5＋敵全体に現在のFW値のダメージ(FWは残る)。 |
| burn_detonate | サーマル起爆剤 | thermal | uncommon | attack | Lv.1 | 1 | 4.00 | — | burn・triggerBurn | 4ダメージ＋ウイルス2＋ウイルスを即時発動。 |
| burn_detonate | サーマル起爆剤 | thermal | uncommon | attack | Lv.2 | 1 | 6.00 | — | burn・triggerBurn | 6ダメージ＋ウイルス3＋ウイルスを即時発動。 |
| burn_detonate | サーマル起爆剤 | thermal | uncommon | attack | 連鎖メルトダウン / det_double | 1 | — | — | burn・triggerBurn | ウイルス4を足し、ウイルスの2倍ダメージを即時発動。 |
| burn_detonate | サーマル起爆剤 | thermal | uncommon | attack | 全域フラッシュオーバー / det_all | 1 | 6.00 | — | triggerBurn | 敵全体6＋全体のウイルス×1.5倍を即時発動。 |
| packet_burst | 手札同期バースト | balanced | uncommon | attack | Lv.1 | 1 | 4.00 | — | — | 4＋残り手札枚数×2ダメージ。 |
| packet_burst | 手札同期バースト | balanced | uncommon | attack | Lv.2 | 1 | 5.00 | — | — | 5＋残り手札枚数×3ダメージ。 |
| packet_burst | 手札同期バースト | balanced | uncommon | attack | バッファ充填砲 / burst_load | 1 | 6.00 | — | draw | 2枚引いてから、6＋残り手札×2ダメージ。 |
| packet_burst | 手札同期バースト | balanced | uncommon | attack | マルチキャスト弾幕 / burst_scatter | 1 | 5.00 | — | — | 敵全体に5＋残り手札×3ダメージ。 |
| overvolt | オーバーボルテージ | balanced | uncommon | utility | Lv.1 | 0 | — | — | energy・draw | 0EN・HP−3／帯域+2＋1枚引く。 |
| overvolt | オーバーボルテージ | balanced | uncommon | utility | Lv.2 | 0 | — | — | energy・draw | 0EN・HP−2／帯域+2＋2枚引く。 |
| overvolt | オーバーボルテージ | balanced | uncommon | utility | 極限クロック突破 / ov_surge | 0 | — | — | energy・draw | 0EN・HP−3／帯域+3＋2枚引く。 |
| overvolt | オーバーボルテージ | balanced | uncommon | utility | 冷却コンデンサ併用 / ov_safe | 0 | — | 0ENで6 | energy・draw | 0EN・自傷なし／FW6＋帯域+2＋2枚引く。 |
| ransom_lock | ランサム暗号ロック | blue | uncommon | attack | Lv.1 | 2 | 5.50 | — | — | 11ダメージ＋脆弱2T＋ジャミング2T。 |
| ransom_lock | ランサム暗号ロック | blue | uncommon | attack | Lv.2 | 2 | 7.50 | — | — | 15ダメージ＋脆弱2T＋ジャミング2T。 |
| ransom_lock | ランサム暗号ロック | blue | uncommon | attack | 二重脅迫ドレイン / ransom_extort | 2 | 8.00 | — | heal | 16ダメージ＋脆弱2T＋ジャム2T＋HP4回復。 |
| ransom_lock | ランサム暗号ロック | blue | uncommon | attack | ネットワーク全域暗号化 / ransom_spread | 2 | 6.50 | — | — | 敵全体13＋全体に脆弱2T＆ジャミング2T。 |
| fortress_double | 冗長化クラスター防壁 | blue | uncommon | defense | Lv.1 | 1 | — | 3.00 | — | FW+3してから、現在のFWを2倍にする（増えるのは最大8）。 |
| fortress_double | 冗長化クラスター防壁 | blue | uncommon | defense | Lv.2 | 1 | — | 5.00 | — | FW+5してから、現在のFWを2倍にする（増えるのは最大10）。 |
| fortress_double | 冗長化クラスター防壁 | blue | uncommon | defense | アクティブ・アクティブ要塞 / fort_citadel | 1 | — | 8.00 | — | FW+8してから、現在のFWを2倍にする（増えるのは最大15）。 |
| fortress_double | 冗長化クラスター防壁 | blue | uncommon | defense | 即時フェイルオーバー / fort_free | 0 | — | 0ENで5 | draw | 0EN・FW+5→FW2倍（増えるのは最大6）＋1枚引く。 |
| ssrf_tunnel | SSRF内部プロキシ侵入 | red | uncommon | attack | Lv.1 | 1 | 6.00 | — | — | 敵FWを奪う＋FW貫通6ダメージ。 |
| ssrf_tunnel | SSRF内部プロキシ侵入 | red | uncommon | attack | Lv.2 | 1 | 9.00 | — | — | 敵FWを奪う＋FW貫通9ダメージ。 |
| ssrf_tunnel | SSRF内部プロキシ侵入 | red | uncommon | attack | クラウドメタデータ奪取 / ssrf_meta | 1 | 12.00 | — | energy | 敵FWを奪う＋貫通12＋帯域1回復。 |
| ssrf_tunnel | SSRF内部プロキシ侵入 | red | uncommon | attack | 内部網ピボット連撃 / ssrf_pivot | 1 | 14.00 | — | — | 敵FWを奪う＋FW貫通7×2連撃。 |
| kernel_panic | カーネルパニック誘発 | red | rare | attack | Lv.1 | 2 | 11.00 | — | — | HP−3／FW貫通22ダメージ。 |
| kernel_panic | カーネルパニック誘発 | red | rare | attack | Lv.2 | 2 | 15.00 | — | — | HP−3／FW貫通30ダメージ。 |
| kernel_panic | カーネルパニック誘発 | red | rare | attack | Ring0完全崩壊 / kp_ring0 | 2 | 21.00 | — | — | HP−4／FW貫通42ダメージ。 |
| kernel_panic | カーネルパニック誘発 | red | rare | attack | 全ノード連鎖クラッシュ / kp_broadcast | 2 | 13.00 | — | — | HP−3／敵全体にFW貫通26ダメージ。 |
| kernel_panic | カーネルパニック誘発 | red | rare | attack | メモリダンプ吸収 / kp_vampire | 2 | 12.00 | — | heal | 自傷なし／FW貫通24＋HP4回復。 |
| botnet_swarm | 自律ボットネット斉射 | red | rare | attack | Lv.1 | 2 | 7.50 | — | — | 敵全体に5ダメージ×3回。 |
| botnet_swarm | 自律ボットネット斉射 | red | rare | attack | Lv.2 | 2 | 9.00 | — | — | 敵全体に6ダメージ×3回。 |
| botnet_swarm | 自律ボットネット斉射 | red | rare | attack | メガストーム斉射 / swarm_mirai | 2 | 12.00 | — | — | 敵全体に6ダメージ×4回。 |
| botnet_swarm | 自律ボットネット斉射 | red | rare | attack | 通信網飽和ジャミング / swarm_jam | 2 | 7.50 | — | — | 敵全体5×3回＋全体脆弱2T＆ジャム2T。 |
| botnet_swarm | 自律ボットネット斉射 | red | rare | attack | 焼夷ボットクラスター / swarm_overheat | 1 | 12.00 | — | — | 1EN・HP−3／敵全体に4ダメージ×3回。 |
| quantum_decrypt | 量子ショア暗号解読 | balanced | rare | utility | Lv.1 | 1 | — | — | draw | 敵全体のFWを壊す＋全体脆弱1T＋1枚引く。 |
| quantum_decrypt | 量子ショア暗号解読 | balanced | rare | utility | Lv.2 | 1 | — | — | draw | 敵全体のFWを壊す＋全体脆弱2T＋2枚引く。 |
| quantum_decrypt | 量子ショア暗号解読 | balanced | rare | utility | ゼロレイテンシ復号 / qd_instant | 0 | — | — | draw | 0EN・敵全体FW強奪＋脆弱2T＋1ドロー＋次−1EN。 |
| quantum_decrypt | 量子ショア暗号解読 | balanced | rare | utility | 暗号鍵反転砲 / qd_crush | 1 | — | 5.00 | — | 敵全体FW強奪＋FW5＋現在のFWの半分を敵全体に与える。 |
| quantum_decrypt | 量子ショア暗号解読 | balanced | rare | utility | 全方位プロトコル停止 / qd_total | 1 | — | — | — | 全体FW強奪＋敵バフ解除＋脆弱2T＆ジャム2T。 |
| supply_chain | サプライチェーン汚染 | thermal | rare | attack | Lv.1 | 1 | 3.00 | — | burn | 3ダメージ＋ウイルス4。対象のウイルスと同じ量を他の敵全員にも付ける。 |
| supply_chain | サプライチェーン汚染 | thermal | rare | attack | Lv.2 | 1 | 4.00 | — | burn | 4ダメージ＋ウイルス6。対象のウイルスと同じ量を他の敵全員にも付ける。 |
| supply_chain | サプライチェーン汚染 | thermal | rare | attack | 深層モジュール爆燃 / sc_ignite | 1 | — | — | burn・triggerBurn | ウイルス6を付与し、ウイルスの2倍ダメージを即時発動。 |
| supply_chain | サプライチェーン汚染 | thermal | rare | attack | 全依存ライブラリ感染 / sc_pandemic | 1 | 8.00 | — | burn・triggerBurn | 全体8＋ウイルス5＋全体のウイルス×1.5倍を即時発動。 |
| supply_chain | サプライチェーン汚染 | thermal | rare | attack | 署名偽装アップデート / sc_stealth | 0 | — | — | burn・draw | 0EN・ウイルス5。対象のウイルスと同じ量を他の敵全員にも付ける＋1枚引く。 |
| aegis_core | イージス防衛マトリクス | blue | rare | defense | Lv.1 | 2 | — | 5.00 | — | FW+10してから、現在のFWを2倍にする（増えるのは最大15）。 |
| aegis_core | イージス防衛マトリクス | blue | rare | defense | Lv.2 | 2 | — | 7.00 | — | FW+14してから、現在のFWを2倍にする（増えるのは最大20）。 |
| aegis_core | イージス防衛マトリクス | blue | rare | defense | 不落の量子防壁 / aegis_bastion | 2 | — | 7.50 | retaliate | FW+15→現在のFWを2倍（増えるのは最大20）＋反撃6。 |
| aegis_core | イージス防衛マトリクス | blue | rare | defense | イージス荷電粒子砲 / aegis_judgment | 2 | — | 5.00 | — | FW+10→FW2倍（増えるのは最大15）＋現在のFWの半分のダメージ。 |
| aegis_core | イージス防衛マトリクス | blue | rare | defense | 常駐イージス守護核 / aegis_daemon | 1 | — | 10.00 | — | 廃棄。1EN・毎ターンFW+6(戦闘中)＋即FW10。戦闘中1回。 |
| ai_fuzzer | 自律AIエクスプロイト生成 | red | rare | utility | Lv.1 | 1 | — | — | draw | 2枚引く＋次の攻撃+4＋次のカード−1EN。 |
| ai_fuzzer | 自律AIエクスプロイト生成 | red | rare | utility | Lv.2 | 1 | — | — | draw | 2枚引く＋次の攻撃+6＋次のカード−1EN。 |
| ai_fuzzer | 自律AIエクスプロイト生成 | red | rare | utility | シンギュラリティ推論 / ai_zero | 0 | — | — | draw | 0EN・3枚引く＋次攻撃+6＋次カード−1EN。 |
| ai_fuzzer | 自律AIエクスプロイト生成 | red | rare | utility | デュアルエージェント実行 / ai_twin | 1 | — | — | draw | 2枚引く＋次攻撃+5＋次の攻撃カードを2回発動。 |
| ai_fuzzer | 自律AIエクスプロイト生成 | red | rare | utility | ノイズ学習逆利用 / ai_repurpose | 0 | — | — | purgeNoise・draw・energy | 0EN・全ノイズ消去(1枚ごと全体10＆FW5)＋2ドロー＋帯域+1。 |
| noise | ノイズ | colorless | common | utility | Lv.1 | 0 | — | — | — | 使えない。戦闘が終わると消える。 |
| noise | ノイズ | colorless | common | utility | Lv.2 | 0 | — | — | — | 使えない。戦闘が終わると消える。 |
| route_switch | 経路切替 | balanced | common | attack | Lv.1 | 1 | 4.00 | 3.00 | — | 4ダメージ＋FW3。 |
| route_switch | 経路切替 | balanced | common | attack | Lv.2 | 1 | 6.00 | 4.00 | — | 6ダメージ＋FW4。 |
| route_switch | 経路切替 | balanced | common | attack | 短絡経路 / route_switch_shortcut | 1 | 8.00 | — | draw | 8ダメージ＋1枚引く。 |
| route_switch | 経路切替 | balanced | common | attack | 待避経路 / route_switch_fallback | 1 | 5.00 | 8.00 | — | 5ダメージ＋FW8。 |
| buffer_restore | バッファ復元 | balanced | common | utility | Lv.1 | 1 | — | — | recoverDiscard | 捨て札の最後の使用可能カード1枚を手札へ戻す。 |
| buffer_restore | バッファ復元 | balanced | common | utility | Lv.2 | 1 | — | 3.00 | recoverDiscard | 捨て札の最後の使用可能カード1枚を戻し、FW3。 |
| buffer_restore | バッファ復元 | balanced | common | utility | 深層復元 / buffer_restore_deep | 1 | — | — | recoverDiscard | 捨て札の最後の使用可能カード2枚を手札へ戻す。 |
| buffer_restore | バッファ復元 | balanced | common | utility | 保護付き復元 / buffer_restore_secure | 1 | — | 7.00 | recoverDiscard | 捨て札の最後の使用可能カード1枚を戻し、FW7。 |
| burst_budget | 帯域の前借り | balanced | uncommon | utility | Lv.1 | 1 | — | — | energy | 帯域+2。このカードは1ターン1回。 |
| burst_budget | 帯域の前借り | balanced | uncommon | utility | Lv.2 | 1 | — | 3.00 | energy | 帯域+2、FW3。このカードは1ターン1回。 |
| burst_budget | 帯域の前借り | balanced | uncommon | utility | 瞬間増速 / burst_budget_brief | 1 | — | — | energy | HPを2払い、帯域+3。 |
| burst_budget | 帯域の前借り | balanced | uncommon | utility | 緩衝増速 / burst_budget_buffered | 1 | — | 7.00 | energy | 帯域+2、FW7。 |
| checkpoint_buffer | 中継バッファ | balanced | common | defense | Lv.1 | 1 | — | 4.00 | — | FW4＋次のターン開始時にFW4。 |
| checkpoint_buffer | 中継バッファ | balanced | common | defense | Lv.2 | 1 | — | 5.00 | — | FW5＋次のターン開始時にFW6。 |
| checkpoint_buffer | 中継バッファ | balanced | common | defense | 広域バッファ / checkpoint_buffer_wide | 1 | — | 4.00 | — | FW4＋次のターン開始時に2枚引く。 |
| checkpoint_buffer | 中継バッファ | balanced | common | defense | 固定バッファ / checkpoint_buffer_lock | 1 | — | 8.00 | — | FW8＋次のターン開始時にFW8。 |
| adaptive_packet | 可変パケット | balanced | uncommon | attack | Lv.1 | 1 | 4.00 | — | discardScale | 4ダメージ＋捨て札1枚につき1ダメージ(最大10)。 |
| adaptive_packet | 可変パケット | balanced | uncommon | attack | Lv.2 | 1 | 5.00 | — | discardScale | 5ダメージ＋捨て札1枚につき1ダメージ(最大14)。 |
| adaptive_packet | 可変パケット | balanced | uncommon | attack | 分配パケット / adaptive_packet_spread | 1 | 3.00 | — | discardScale | 敵全体に3ダメージ＋捨て札1枚につき敵全体に1ダメージ(最大10)。 |
| adaptive_packet | 可変パケット | balanced | uncommon | attack | キャッシュ射出 / adaptive_packet_cache | 1 | 5.00 | — | discardScale・discardScale | 5ダメージ＋捨て札1枚につき1ダメージとFW1(各最大12)。 |
| fallback_protocol | 退避プロトコル | balanced | rare | defense | Lv.1 | 2 | — | 5.50 | — | FW11＋次のカード−1EN。 |
| fallback_protocol | 退避プロトコル | balanced | rare | defense | Lv.2 | 2 | — | 7.50 | — | FW15＋次のカード−1EN。 |
| fallback_protocol | 退避プロトコル | balanced | rare | defense | 連続切替 / fallback_protocol_cascade | 2 | — | 7.50 | — | FW15＋次のカード−2EN。 |
| fallback_protocol | 退避プロトコル | balanced | rare | defense | 退避回収 / fallback_protocol_reclaim | 2 | — | 9.00 | recoverDiscard | FW18＋捨て札の最後の使用可能カード1枚を戻す。 |
| rapid_entry | 先制連射 | red | common | attack | Lv.1 | 0 | 0ENで2 | — | — | 1ダメージを2回。 |
| rapid_entry | 先制連射 | red | common | attack | Lv.2 | 0 | 0ENで4 | — | — | 2ダメージを2回。 |
| rapid_entry | 先制連射 | red | common | attack | 三連先制 / rapid_entry_triple | 0 | 0ENで6 | — | — | 2ダメージを3回。 |
| rapid_entry | 先制連射 | red | common | attack | 先制突破 / rapid_entry_breach | 1 | 10.00 | — | — | FW貫通5ダメージを2回。 |
| expose_route | 弱点照準 | red | common | attack | Lv.1 | 1 | 3.00 | — | — | 脆弱1Tを付け、3ダメージ。 |
| expose_route | 弱点照準 | red | common | attack | Lv.2 | 1 | 5.00 | — | — | 脆弱1Tを付け、5ダメージ。 |
| expose_route | 弱点照準 | red | common | attack | 照準保持 / expose_route_persist | 1 | 5.00 | — | — | 脆弱2Tを付け、5ダメージ。 |
| expose_route | 弱点照準 | red | common | attack | 即応照準 / expose_route_instant | 0 | 0ENで3 | — | — | 脆弱1Tを付け、3ダメージ。 |
| chain_finisher | 連撃フィニッシュ | red | uncommon | attack | Lv.1 | 1 | 4.00 | — | — | 4ダメージ。今ターン先に攻撃カードを2枚以上使っていれば追加7。 |
| chain_finisher | 連撃フィニッシュ | red | uncommon | attack | Lv.2 | 1 | 6.00 | — | — | 6ダメージ。攻撃カード2枚以上で追加9。 |
| chain_finisher | 連撃フィニッシュ | red | uncommon | attack | 即時追撃 / chain_finisher_quick | 1 | 6.00 | — | — | 6ダメージ。攻撃カード1枚以上で追加9。 |
| chain_finisher | 連撃フィニッシュ | red | uncommon | attack | 追撃圧縮 / chain_finisher_heavy | 1 | 8.00 | — | — | 8ダメージ。攻撃カード2枚以上で追加14。 |
| target_queue | 照準キュー | red | common | utility | Lv.1 | 1 | — | 4.00 | draw | FW4、次の攻撃+2、1枚引く。 |
| target_queue | 照準キュー | red | common | utility | Lv.2 | 1 | — | 6.00 | draw | FW6、次の攻撃+3、1枚引く。 |
| target_queue | 照準キュー | red | common | utility | 即応キュー / target_queue_quick | 1 | — | 8.00 | draw | FW8、次の攻撃+3、2枚引く。 |
| target_queue | 照準キュー | red | common | utility | 高出力キュー / target_queue_precise | 1 | — | 4.00 | draw | FW4、次の攻撃+5、1枚引く。 |
| crossfire | 交差射撃 | red | uncommon | attack | Lv.1 | 1 | 4.00 | — | — | 敵全体に2ダメージを2回(状態異常の敵にはさらに+4)。 |
| crossfire | 交差射撃 | red | uncommon | attack | Lv.2 | 1 | 6.00 | — | — | 敵全体に3ダメージを2回(状態異常の敵にはさらに+5)。 |
| crossfire | 交差射撃 | red | uncommon | attack | 散開射撃 / crossfire_spread | 1 | 6.00 | — | — | 敵全体に2ダメージを3回(状態異常の敵にはさらに+5)。 |
| crossfire | 交差射撃 | red | uncommon | attack | 貫通射線 / crossfire_pierce | 2 | 5.00 | — | — | 敵全体にFW貫通5ダメージを2回。 |
| breach_window | 突破の窓 | red | rare | attack | Lv.1 | 2 | 7.00 | — | — | 14ダメージ。攻撃カード2枚以上で追加8。 |
| breach_window | 突破の窓 | red | rare | attack | Lv.2 | 2 | 9.00 | — | — | 18ダメージ。攻撃カード2枚以上で追加10。 |
| breach_window | 突破の窓 | red | rare | attack | 単独突破 / breach_window_solo | 2 | 13.00 | — | — | FW貫通26ダメージ。 |
| breach_window | 突破の窓 | red | rare | attack | 連携突破 / breach_window_sync | 2 | 8.00 | — | — | 16ダメージ。攻撃カード2枚以上で敵全体に追加10。 |
| mirror_wall | 反射障壁 | blue | common | defense | Lv.1 | 1 | — | 4.00 | — | FW4＋今のFWの半分を反撃に加える(最大5)。 |
| mirror_wall | 反射障壁 | blue | common | defense | Lv.2 | 1 | — | 6.00 | — | FW6＋今のFWの半分を反撃に加える(最大7)。 |
| mirror_wall | 反射障壁 | blue | common | defense | 強化反射板 / mirror_wall_plate | 1 | — | 10.00 | retaliate | FW10＋反撃3。 |
| mirror_wall | 反射障壁 | blue | common | defense | 反射棘 / mirror_wall_spike | 1 | — | 4.00 | — | FW4＋今のFWと同じ値を反撃に加える(最大12)。 |
| shield_lance | 防壁ランス | blue | common | attack | Lv.1 | 0 | — | — | — | 現在のFWの半分をダメージに加える（最大4）。 |
| shield_lance | 防壁ランス | blue | common | attack | Lv.2 | 0 | — | — | — | 現在のFWの半分をダメージに加える（最大6）。 |
| shield_lance | 防壁ランス | blue | common | attack | 尖鋭防壁 / shield_lance_sharp | 1 | — | — | — | 現在のFWの1.2倍のダメージ。 |
| shield_lance | 防壁ランス | blue | common | attack | 防壁掃射 / shield_lance_sweep | 0 | — | — | — | 敵全体に現在のFWの半分のダメージ（各敵最大5）。 |
| isolation_field | 隔離フィールド | blue | uncommon | defense | Lv.1 | 1 | — | 5.00 | — | 敵1体にジャミング1T＋FW5。 |
| isolation_field | 隔離フィールド | blue | uncommon | defense | Lv.2 | 1 | — | 8.00 | — | 敵1体にジャミング1T＋FW8。 |
| isolation_field | 隔離フィールド | blue | uncommon | defense | 長期隔離 / isolation_field_wired | 1 | — | 8.00 | — | 敵1体にジャミング2T＋FW8。 |
| isolation_field | 隔離フィールド | blue | uncommon | defense | 多層隔離 / isolation_field_shield | 1 | — | 12.00 | — | 敵1体にジャミング1T＋FW12。 |
| recovery_wall | 復旧防壁 | blue | common | defense | Lv.1 | 2 | — | 4.00 | heal | FW8＋HP4回復。 |
| recovery_wall | 復旧防壁 | blue | common | defense | Lv.2 | 2 | — | 5.50 | heal | FW11＋HP5回復。 |
| recovery_wall | 復旧防壁 | blue | common | defense | 応急防壁 / recovery_wall_triage | 2 | — | 5.00 | heal | FW10＋HP8回復。 |
| recovery_wall | 復旧防壁 | blue | common | defense | 固着防壁 / recovery_wall_brace | 2 | — | 8.50 | heal | FW17＋HP4回復。 |
| counter_signal | 反撃信号 | blue | uncommon | utility | Lv.1 | 1 | — | — | retaliate・draw | 反撃5＋1枚引く。 |
| counter_signal | 反撃信号 | blue | uncommon | utility | Lv.2 | 1 | — | — | retaliate・draw | 反撃7＋1枚引く。 |
| counter_signal | 反撃信号 | blue | uncommon | utility | 反響信号 / counter_signal_echo | 1 | — | — | retaliate・draw | 反撃11＋1枚引く。 |
| counter_signal | 反撃信号 | blue | uncommon | utility | 中継信号 / counter_signal_relay | 1 | — | — | retaliate・draw | 反撃7＋2枚引く。 |
| siege_plate | 攻城装甲 | blue | rare | defense | Lv.1 | 2 | — | 6.00 | retaliate | FW12＋反撃7＋敵全体にジャミング1T。 |
| siege_plate | 攻城装甲 | blue | rare | defense | Lv.2 | 2 | — | 8.00 | retaliate | FW16＋反撃9＋敵全体にジャミング1T。 |
| siege_plate | 攻城装甲 | blue | rare | defense | 固定装甲 / siege_plate_fortify | 2 | — | 10.00 | retaliate | FW20＋反撃7＋次のターン開始時にFW8。 |
| siege_plate | 攻城装甲 | blue | rare | defense | 迎撃装甲 / siege_plate_riposte | 2 | — | 7.50 | retaliate | FW15＋反撃15。 |
| heat_sink | 放熱器 | thermal | common | defense | Lv.1 | 1 | — | 3.00 | — | FW3。敵1体のウイルスの量(最大3)だけFWを得る。ウイルスは減らない。 |
| heat_sink | 放熱器 | thermal | common | defense | Lv.2 | 1 | — | 4.00 | — | FW4。敵1体のウイルスの量(最大4)だけFWを得る。ウイルスは減らない。 |
| heat_sink | 放熱器 | thermal | common | defense | 高密度放熱 / heat_sink_dense | 1 | — | 4.00 | — | FW4。敵1体のウイルスの量(最大4)の2倍のFWを得る。ウイルスは減らない。 |
| heat_sink | 放熱器 | thermal | common | defense | 冷却隔離 / heat_sink_cool | 1 | — | 4.00 | — | FW4。敵1体のウイルスの量(最大4)だけFWを得て、ジャミング1T。ウイルスは減らない。 |
| ember_tag | 蓄熱マーカー | thermal | common | utility | Lv.1 | 1 | — | — | burn | 敵1体にウイルス4。 |
| ember_tag | 蓄熱マーカー | thermal | common | utility | Lv.2 | 1 | — | — | burn | 敵1体にウイルス6。 |
| ember_tag | 蓄熱マーカー | thermal | common | utility | 高温マーカー / ember_tag_violet | 1 | — | — | burn | 敵1体にウイルス9。 |
| ember_tag | 蓄熱マーカー | thermal | common | utility | 弱点マーカー / ember_tag_tagged | 1 | — | — | burn | 敵1体にウイルス6＋脆弱1T。 |
| thermal_siphon | 熱量吸引 | thermal | uncommon | attack | Lv.1 | 1 | — | — | burn | 敵1体にウイルス3を付与してから、ウイルスを最大4消費し、消費の2倍のFW貫通ダメージ。 |
| thermal_siphon | 熱量吸引 | thermal | uncommon | attack | Lv.2 | 1 | — | — | burn | 敵1体にウイルス4を付与してから、ウイルスを最大6消費し、消費の2倍のFW貫通ダメージ。 |
| thermal_siphon | 熱量吸引 | thermal | uncommon | attack | 圧縮放出 / thermal_siphon_press | 1 | — | — | burn | 敵1体にウイルス3を付与してから、ウイルスを最大5消費し、消費の3倍のFW貫通ダメージ。 |
| thermal_siphon | 熱量吸引 | thermal | uncommon | attack | 目くらまし放出 / thermal_siphon_blind | 1 | — | — | burn | 敵1体にウイルス4を付与してから、ウイルスを最大6消費し、消費の2倍のFW貫通ダメージ＋ジャミング1T。 |
| clock_haze | クロック霞 | thermal | common | utility | Lv.1 | 1 | — | — | burn | 敵1体にウイルス2＋ジャミング1T。 |
| clock_haze | クロック霞 | thermal | common | utility | Lv.2 | 1 | — | — | burn | 敵1体にウイルス3＋ジャミング2T。 |
| clock_haze | クロック霞 | thermal | common | utility | 遅延クロック / clock_haze_stall | 1 | — | — | burn | 敵1体にウイルス4＋ジャミング3T。 |
| clock_haze | クロック霞 | thermal | common | utility | 焼損クロック / clock_haze_scorch | 1 | — | — | burn | 敵1体にウイルス7＋ジャミング1T。 |
| heat_exchange | 熱交換回線 | thermal | uncommon | utility | Lv.1 | 1 | — | 4.00 | draw | 敵1体にジャミング1T＋FW4＋1枚引く。 |
| heat_exchange | 熱交換回線 | thermal | uncommon | utility | Lv.2 | 1 | — | 6.00 | draw | 敵1体にジャミング1T＋FW6＋1枚引く。 |
| heat_exchange | 熱交換回線 | thermal | uncommon | utility | 更新回線 / heat_exchange_refresh | 1 | — | 4.00 | draw | 敵1体にジャミング1T＋FW4＋2枚引く。 |
| heat_exchange | 熱交換回線 | thermal | uncommon | utility | 耐熱回線 / heat_exchange_skin | 1 | — | 8.00 | — | 敵1体にジャミング2T＋FW8。 |
| thermal_front | 熱波前線 | thermal | rare | attack | Lv.1 | 2 | 3.00 | — | burnAll | 敵全体に6ダメージ＋ウイルス3。各敵のウイルスを最大4消費し、消費の2倍のFW貫通ダメージ。 |
| thermal_front | 熱波前線 | thermal | rare | attack | Lv.2 | 2 | 4.00 | — | burnAll | 敵全体に8ダメージ＋ウイルス4。各敵のウイルスを最大5消費し、消費の2倍のFW貫通ダメージ。 |
| thermal_front | 熱波前線 | thermal | rare | attack | 飽和熱波 / thermal_front_flash | 2 | 4.00 | — | burnAll | 敵全体に8ダメージ＋ウイルス4。各敵のウイルスを最大5消費し、消費の3倍のFW貫通ダメージ。 |
| thermal_front | 熱波前線 | thermal | rare | attack | 遮熱前線 / thermal_front_blanket | 2 | 4.00 | — | burnAll | 敵全体に8ダメージ＋ウイルス3。各敵のウイルスの量(最大5)だけFWを得る。ウイルスは減らない。 |
| cron_daemon | 常駐Cronデーモン | balanced | common | utility | Lv.1 | 1 | — | 3.00 | — | 廃棄。毎ターンFW+1＋毎ターン攻撃+1＋即FW3。戦闘中1回。 |
| cron_daemon | 常駐Cronデーモン | balanced | common | utility | Lv.2 | 1 | — | 4.00 | — | 廃棄。毎ターンFW+2＋毎ターン攻撃+1＋即FW4。戦闘中1回。 |
| cron_daemon | 常駐Cronデーモン | balanced | common | utility | 多重Cron常駐 / cron_overdrive | 1 | — | 4.00 | draw | 廃棄。毎ターンFW+2＆攻撃+2＋即FW4＋1枚引く。戦闘中1回。 |
| cron_daemon | 常駐Cronデーモン | balanced | common | utility | 守護デーモン常駐 / cron_fortress | 1 | — | 7.00 | — | 廃棄。毎ターンFW+4＋即FW7。戦闘中1回。 |
| daemon_orchestrator | 常駐プロセス統括砲 | balanced | uncommon | attack | Lv.1 | 1 | 5.00 | — | — | 5ダメージ＋常駐合計値分のダメージ(最大14)。 |
| daemon_orchestrator | 常駐プロセス統括砲 | balanced | uncommon | attack | Lv.2 | 1 | 7.00 | — | — | 7ダメージ＋常駐合計値分のダメージ(最大16)。 |
| daemon_orchestrator | 常駐プロセス統括砲 | balanced | uncommon | attack | 一斉デーモン指令 / orch_swarm | 1 | 6.00 | — | — | 敵全体6＋敵全体に常駐合計値分のダメージ(最大14)。 |
| daemon_orchestrator | 常駐プロセス統括砲 | balanced | uncommon | attack | 攻防統括プロトコル / orch_fort | 1 | 7.00 | — | — | 7ダメージ＋常駐合計値分のダメージ(最大16)とFW(最大10)。 |
| pipeline_loop | パイプライン連鎖 | balanced | uncommon | attack | Lv.1 | 1 | 4.00 | — | — | 4ダメージ＋先行使用カード1枚につき3ダメージ。 |
| pipeline_loop | パイプライン連鎖 | balanced | uncommon | attack | Lv.2 | 1 | 5.00 | — | — | 5ダメージ＋先行使用カード1枚につき3ダメージ。 |
| pipeline_loop | パイプライン連鎖 | balanced | uncommon | attack | ハイパーパイプ連打 / pipe_storm | 1 | 4.00 | — | — | 敵全体に4ダメージ＋先行使用カード1枚につき敵全体に2ダメージ。 |
| pipeline_loop | パイプライン連鎖 | balanced | uncommon | attack | 二重パイプライン防壁 / pipe_guard | 1 | 5.00 | — | — | 5ダメージ＋先行カード1枚につき3ダメージ＆FW3。 |
| root_hypervisor | Rootハイパーバイザ | balanced | rare | utility | Lv.1 | 2 | — | 2.00 | recoverDiscard | 廃棄。毎ターン帯域+1＋捨て札から1枚回収＋FW4。戦闘中1回。 |
| root_hypervisor | Rootハイパーバイザ | balanced | rare | utility | Lv.2 | 2 | — | 3.00 | recoverDiscard・draw | 廃棄。毎ターン帯域+1＋捨て札から1枚回収＋FW6＋1枚引く。戦闘中1回。 |
| root_hypervisor | Rootハイパーバイザ | balanced | rare | utility | オメガ仮想基盤 / hv_omega | 2 | — | 2.50 | — | 廃棄。2EN・毎ターン帯域+1＆ドロー+1＋即FW5。戦闘中1回。 |
| root_hypervisor | Rootハイパーバイザ | balanced | rare | utility | スナップショット複製 / hv_mirror | 0 | — | — | recoverDiscard | 0EN・捨て札から1枚回収＋次の攻撃カードを2回発動。1ターン1回。 |
| root_hypervisor | Rootハイパーバイザ | balanced | rare | utility | カーネル統括デーモン / hv_kernel | 1 | — | 5.00 | draw | 廃棄。毎ターンFW+3＆攻撃+2＋即FW5＋1枚引く。戦闘中1回。 |
| blood_clock | 限界過負荷クロック | red | common | utility | Lv.1 | 0 | — | — | energy・draw | 0EN・HP−2／帯域+1＋次の攻撃+3＋1枚引く。1ターン1回。 |
| blood_clock | 限界過負荷クロック | red | common | utility | Lv.2 | 0 | — | — | energy・draw | 0EN・HP−2／帯域+1＋次の攻撃+4＋1枚引く。1ターン1回。 |
| blood_clock | 限界過負荷クロック | red | common | utility | 狂乱オーバークロック / bc_berserk | 0 | — | — | energy・draw | 0EN・HP−3／帯域+2＋次の攻撃+5＋1枚引く。1ターン1回。 |
| blood_clock | 限界過負荷クロック | red | common | utility | 一点殺意フォーカス / bc_focus | 0 | — | — | — | 0EN・HP−2／次の攻撃+7＋次の攻撃カードを2回発動。1ターン1回。 |
| crimson_siphon | クリムゾン・サイフォン | red | uncommon | attack | Lv.1 | 1 | — | — | — | 8ダメージ＋与えたダメージの50%分HP回復。 |
| crimson_siphon | クリムゾン・サイフォン | red | uncommon | attack | Lv.2 | 1 | — | — | — | 10ダメージ＋与えたダメージの50%分HP回復。 |
| crimson_siphon | クリムゾン・サイフォン | red | uncommon | attack | 深層ドレイン貫通 / cs_vamp | 1 | — | — | — | FW貫通12ダメージ＋与えたダメージの50%分HP回復。 |
| crimson_siphon | クリムゾン・サイフォン | red | uncommon | attack | 全域リソース刈取 / cs_reap | 1 | — | — | — | 敵全体8ダメージ＋与えたダメージの40%分HP回復。 |
| desperate_breach | 背水のリミットブレイク | red | uncommon | attack | Lv.1 | 1 | 6.00 | — | — | FW貫通6ダメージ＋失ったHPの50%を追加貫通(最大14)。 |
| desperate_breach | 背水のリミットブレイク | red | uncommon | attack | Lv.2 | 1 | 8.00 | — | — | FW貫通8ダメージ＋失ったHPの60%を追加貫通(最大18)。 |
| desperate_breach | 背水のリミットブレイク | red | uncommon | attack | 臨界背水ゼロブレイク / db_laststand | 1 | 9.00 | — | — | FW貫通9ダメージ＋失ったHPの75%を追加貫通(最大24)。 |
| desperate_breach | 背水のリミットブレイク | red | uncommon | attack | 捨て身の特攻解放 / db_reckless | 1 | 8.00 | — | — | HP−4／FW貫通8ダメージ＋失ったHPの60%を追加貫通(最大22)。 |
| railgun_exploit | 精密レールガン狙撃 | red | rare | attack | Lv.1 | 2 | 6.00 | — | — | FW貫通12ダメージ(状態異常ならさらに+8)＋脆弱2T。 |
| railgun_exploit | 精密レールガン狙撃 | red | rare | attack | Lv.2 | 2 | 8.00 | — | — | FW貫通16ダメージ(状態異常ならさらに+10)＋脆弱2T。 |
| railgun_exploit | 精密レールガン狙撃 | red | rare | attack | 零距離コア貫通砲 / rg_headshot | 2 | 11.00 | — | — | FW貫通22ダメージ(状態異常ならさらに+14)＋脆弱2T。 |
| railgun_exploit | 精密レールガン狙撃 | red | rare | attack | 跳弾フラグメント砲 / rg_ricochet | 2 | 7.00 | — | — | 敵全体FW貫通14(状態異常ならさらに+8)＋全体脆弱2T。 |
| railgun_exploit | 精密レールガン狙撃 | red | rare | attack | 高速スナイプ装填 / rg_zero | 1 | 12.00 | — | — | 1EN・FW貫通12＋脆弱2T＋次の攻撃+6。 |
| active_honeypot | 能動型ハニーネット | blue | common | utility | Lv.1 | 1 | — | 4.00 | — | 廃棄。毎ターン反撃+3＋即FW4。戦闘中1回。 |
| active_honeypot | 能動型ハニーネット | blue | common | utility | Lv.2 | 1 | — | 6.00 | — | 廃棄。毎ターン反撃+4＋即FW6。戦闘中1回。 |
| active_honeypot | 能動型ハニーネット | blue | common | utility | 要塞トラップ網 / ah_fortress | 1 | — | 6.00 | — | 廃棄。毎ターン反撃+4＆FW+3＋即FW6。戦闘中1回。 |
| active_honeypot | 能動型ハニーネット | blue | common | utility | 超高圧スパイク網 / ah_needle | 1 | — | — | retaliate | 廃棄。毎ターン反撃+6＋即反撃6。戦闘中1回。 |
| counter_discharge | 反撃エネルギー放電 | blue | uncommon | attack | Lv.1 | 1 | — | — | retaliate | 反撃3＋現在の反撃×1倍のダメージ(反撃は残る)。 |
| counter_discharge | 反撃エネルギー放電 | blue | uncommon | attack | Lv.2 | 1 | — | — | retaliate | 反撃4＋現在の反撃×1倍のダメージ(反撃は残る)。 |
| counter_discharge | 反撃エネルギー放電 | blue | uncommon | attack | 全方位カウンター波 / cd_nova | 1 | — | — | retaliate | 反撃4＋敵全体に現在の反撃×1倍のダメージ(反撃は残る)。 |
| counter_discharge | 反撃エネルギー放電 | blue | uncommon | attack | 全反撃オーバーロード砲 / cd_overcharge | 1 | — | — | retaliate | 反撃6＋現在の反撃×2倍のダメージ(使用後反撃0)。 |
| zero_trust_audit | ゼロトラスト制裁監査 | blue | uncommon | attack | Lv.1 | 1 | 2.00 | — | — | 2ダメージ＋状態異常1種類につき2ダメージ＋ジャミング1T。 |
| zero_trust_audit | ゼロトラスト制裁監査 | blue | uncommon | attack | Lv.2 | 1 | 3.00 | — | — | 3ダメージ＋状態異常1種類につき3ダメージ＋ジャミング1T。 |
| zero_trust_audit | ゼロトラスト制裁監査 | blue | uncommon | attack | 完全封鎖オーディット / zta_lockdown | 1 | 2.00 | — | — | 敵全体2＋状態異常1種類につき3ダメージ＋全体ジャム1T。 |
| zero_trust_audit | ゼロトラスト制裁監査 | blue | uncommon | attack | 特権剥奪エクスキュート / zta_purge | 1 | 3.00 | 3.00 | — | FW貫通3＋状態異常1種類につき貫通4ダメージ＋ジャム1T＋FW3。 |
| sentinel_protocol | センチネル制圧プロトコル | blue | rare | defense | Lv.1 | 2 | — | 4.00 | retaliate | FW8＋全体ジャム1T＆脆弱1T＋反撃4。 |
| sentinel_protocol | センチネル制圧プロトコル | blue | rare | defense | Lv.2 | 2 | — | 5.00 | retaliate | FW10＋全体ジャム2T＆脆弱1T＋反撃6。 |
| sentinel_protocol | センチネル制圧プロトコル | blue | rare | defense | 永続シタデル要塞 / sp_citadel | 2 | — | 4.00 | — | 廃棄。毎ターンFW+3＆反撃+2＋即FW8＋全体ジャム1T。戦闘中1回。 |
| sentinel_protocol | センチネル制圧プロトコル | blue | rare | defense | 制圧ジャッジメント / sp_verdict | 2 | — | 3.00 | — | 全体ジャム1T＆脆弱1T＋FW6＋敵全体に状態異常1種類につき4ダメージ。 |
| sentinel_protocol | センチネル制圧プロトコル | blue | rare | defense | 高機動センチネル展開 / sp_repair | 1 | — | 7.00 | heal・retaliate | 1EN・FW7＋HP3回復＋全体ジャム1T＋反撃3。 |
| worm_broadcast | ワーム一斉感染 | thermal | common | attack | Lv.1 | 1 | 2.00 | — | burnAll | 敵全体に2ダメージ＋敵全体にウイルス2。 |
| worm_broadcast | ワーム一斉感染 | thermal | common | attack | Lv.2 | 1 | 2.00 | — | burnAll | 敵全体に2ダメージ＋敵全体にウイルス3。 |
| worm_broadcast | ワーム一斉感染 | thermal | common | attack | パンデミック拡散 / wb_plague | 1 | 3.00 | — | burnAll | 敵全体に3ダメージ＋敵全体にウイルス5。 |
| worm_broadcast | ワーム一斉感染 | thermal | common | attack | 妨害ワーム散布 / wb_jam | 1 | 2.00 | — | burnAll | 敵全体に2ダメージ＋敵全体にウイルス3＋全体ジャミング1T。 |
| mutation_catalyst | 変異触媒ペイロード | thermal | uncommon | utility | Lv.1 | 1 | — | — | draw | 敵1体のウイルスを1.5倍(増加最大5)＋1枚引く。 |
| mutation_catalyst | 変異触媒ペイロード | thermal | uncommon | utility | Lv.2 | 1 | — | — | draw | 敵1体のウイルスを1.5倍(増加最大8)＋1枚引く。 |
| mutation_catalyst | 変異触媒ペイロード | thermal | uncommon | utility | 臨界変異バースト / mc_omega | 1 | — | — | triggerBurn | 敵1体のウイルスを1.5倍(増加最大12)＋ウイルスを即時発動。 |
| mutation_catalyst | 変異触媒ペイロード | thermal | uncommon | utility | 全域パンデミック変異 / mc_pandemic | 1 | — | — | draw | 敵全体のウイルスを1.5倍(増加最大8)＋1枚引く。 |
| parasite_trojan | 寄生トロイの木馬 | thermal | uncommon | attack | Lv.1 | 1 | — | 2.00 | burn | ウイルス2＋状態異常1種類につきFW貫通2ダメージ＋FW2。 |
| parasite_trojan | 寄生トロイの木馬 | thermal | uncommon | attack | Lv.2 | 1 | — | 3.00 | burn | ウイルス2＋状態異常1種類につきFW貫通3ダメージ＋FW3。 |
| parasite_trojan | 寄生トロイの木馬 | thermal | uncommon | attack | 深層リーチ寄生体 / pt_leech | 1 | — | 3.00 | burn・heal | ウイルス2＋状態異常1種類につきFW貫通4ダメージ＋HP2回復＋FW3。 |
| parasite_trojan | 寄生トロイの木馬 | thermal | uncommon | attack | 複合デバフ混入 / pt_cocktail | 1 | — | — | burn | ウイルス2＋状態異常1種類につきFW貫通3ダメージ＋脆弱1T＋ジャム1T。 |
| zero_day_pandemic | ゼロデイ・パンデミック | thermal | rare | utility | Lv.1 | 1 | — | — | burnAll | 廃棄。毎ターン敵全体にウイルス+1＋敵全体にウイルス3。戦闘中1回。 |
| zero_day_pandemic | ゼロデイ・パンデミック | thermal | rare | utility | Lv.2 | 1 | — | — | burnAll | 廃棄。毎ターン敵全体にウイルス+2＋敵全体にウイルス3。戦闘中1回。 |
| zero_day_pandemic | ゼロデイ・パンデミック | thermal | rare | utility | 自己増殖バイオハザード / zdp_biohazard | 1 | — | — | — | 廃棄。毎ターン敵全体にウイルス+3＋敵全体のウイルスを1.5倍(増加最大6)。戦闘中1回。 |
| zero_day_pandemic | ゼロデイ・パンデミック | thermal | rare | utility | 連鎖ゼロデイ起爆 / zdp_detonate | 1 | — | — | burnAll・triggerBurn | 廃棄。毎ターン敵全体にウイルス+2＋敵全体にウイルス3＋全体のウイルスを即時発動。戦闘中1回。 |
| zero_day_pandemic | ゼロデイ・パンデミック | thermal | rare | utility | 感染封鎖ネットワーク / zdp_lock | 1 | — | — | — | 廃棄。毎ターン敵全体にウイルス+2＆FW+3＋全体ジャム1T。戦闘中1回。 |
| load_balancer | ロードバランサー | balanced | common | defense | Lv.1 | 1 | — | 3.00 | — | FW3＋先行使用カード1枚につきFW2。 |
| load_balancer | ロードバランサー | balanced | common | defense | Lv.2 | 1 | — | 4.00 | — | FW4＋先行使用カード1枚につきFW3。 |
| load_balancer | ロードバランサー | balanced | common | defense | ラウンドロビン / lb_roundrobin | 1 | — | 3.00 | draw | FW3＋先行使用カード1枚につきFW2＋1枚引く。 |
| load_balancer | ロードバランサー | balanced | common | defense | フェイルオーバー / lb_failover | 1 | — | 6.00 | — | FW6＋先行使用カード1枚につきFW2＋次のターン開始時にFW4。 |
| config_sync | 設定同期 | balanced | common | attack | Lv.1 | 1 | 4.00 | — | discardScale | 4ダメージ＋捨て札1枚につきFW1(最大6)。 |
| config_sync | 設定同期 | balanced | common | attack | Lv.2 | 1 | 6.00 | — | discardScale | 6ダメージ＋捨て札1枚につきFW1(最大8)。 |
| config_sync | 設定同期 | balanced | common | attack | プッシュ配信 / sync_push | 1 | 3.00 | — | discardScale | 敵全体に3ダメージ＋捨て札1枚につきFW1(最大8)。 |
| config_sync | 設定同期 | balanced | common | attack | プル取得 / sync_pull | 1 | 4.00 | — | recoverDiscard | 4ダメージ＋捨て札の最後の使用可能カード1枚を手札へ戻す。 |
| job_scheduler | ジョブスケジューラ | balanced | common | utility | Lv.1 | 1 | — | 3.00 | draw | FW3＋常駐合計値分のFW(最大8)＋1枚引く。 |
| job_scheduler | ジョブスケジューラ | balanced | common | utility | Lv.2 | 1 | — | 3.00 | draw | FW3＋常駐合計値分のFW(最大12)＋1枚引く。 |
| job_scheduler | ジョブスケジューラ | balanced | common | utility | 定期実行 / sched_cron | 1 | — | — | draw | 常駐合計値分のFW(最大12)＋2枚引く。 |
| job_scheduler | ジョブスケジューラ | balanced | common | utility | バッチ処理 / sched_batch | 1 | — | 3.00 | — | FW3＋常駐合計値分のFW(最大10)＋次の攻撃+4。 |
| microservice | マイクロサービス分割 | balanced | common | attack | Lv.1 | 0 | 0ENで3 | 0ENで2 | — | 3ダメージ＋FW2。1ターン1回。 |
| microservice | マイクロサービス分割 | balanced | common | attack | Lv.2 | 0 | 0ENで4 | 0ENで3 | — | 4ダメージ＋FW3。1ターン1回。 |
| microservice | マイクロサービス分割 | balanced | common | attack | スケールアウト / ms_scale | 0 | 0ENで4 | 0ENで2 | — | 2ダメージを2回＋FW2。1ターン1回。 |
| microservice | マイクロサービス分割 | balanced | common | attack | サービスメッシュ / ms_mesh | 0 | 0ENで3 | 0ENで2 | draw | 3ダメージ＋FW2＋1枚引く。1ターン1回。 |
| graceful_shutdown | グレースフル停止 | balanced | uncommon | attack | Lv.1 | 1 | 5.00 | 3.00 | — | 5ダメージ(HP半分以下の敵にはさらに+5)＋FW3。 |
| graceful_shutdown | グレースフル停止 | balanced | uncommon | attack | Lv.2 | 1 | 6.00 | 4.00 | — | 6ダメージ(HP半分以下の敵にはさらに+7)＋FW4。 |
| graceful_shutdown | グレースフル停止 | balanced | uncommon | attack | 強制終了 / shutdown_force | 1 | 7.00 | — | — | FW貫通7ダメージ(HP半分以下の敵にはさらに+8)。 |
| graceful_shutdown | グレースフル停止 | balanced | uncommon | attack | 順次停止 / shutdown_drain | 1 | 4.00 | 4.00 | — | 敵全体に4ダメージ(HP半分以下の敵にはさらに+5)＋FW4。 |
| capacity_plan | 容量計画 | balanced | uncommon | utility | Lv.1 | 1 | — | 4.00 | — | FW4＋次のターン開始時に帯域+1。1ターン1回。 |
| capacity_plan | 容量計画 | balanced | uncommon | utility | Lv.2 | 1 | — | 6.00 | — | FW6＋次のターン開始時に帯域+1。1ターン1回。 |
| capacity_plan | 容量計画 | balanced | uncommon | utility | バースト枠 / capacity_burst | 1 | — | 4.00 | — | FW4＋次のターン開始時に帯域+1と1枚引く。1ターン1回。 |
| capacity_plan | 容量計画 | balanced | uncommon | utility | 予約枠 / capacity_reserve | 1 | — | 5.00 | — | FW5＋次のターン開始時に帯域+2。1ターン1回。 |
| hybrid_cloud | ハイブリッドクラウド | balanced | uncommon | attack | Lv.1 | 1 | 3.00 | — | — | 3ダメージ＋次の攻撃カードを2回発動。 |
| hybrid_cloud | ハイブリッドクラウド | balanced | uncommon | attack | Lv.2 | 1 | 5.00 | — | — | 5ダメージ＋次の攻撃カードを2回発動。 |
| hybrid_cloud | ハイブリッドクラウド | balanced | uncommon | attack | クラウドバースト / hybrid_burst | 1 | 6.00 | — | — | 3ダメージを2回＋次の攻撃カードを2回発動。 |
| hybrid_cloud | ハイブリッドクラウド | balanced | uncommon | attack | エッジ連携 / hybrid_edge | 1 | 4.00 | 4.00 | — | 4ダメージ＋FW4＋次の攻撃カードを2回発動。 |
| full_stack | フルスタック展開 | balanced | rare | attack | Lv.1 | 2 | 4.00 | 4.00 | draw | 8ダメージ＋FW8＋1枚引く＋次の攻撃+4。 |
| full_stack | フルスタック展開 | balanced | rare | attack | Lv.2 | 2 | 5.00 | 5.00 | draw | 10ダメージ＋FW10＋1枚引く＋次の攻撃+4。 |
| full_stack | フルスタック展開 | balanced | rare | attack | フロント特化 / fullstack_front | 2 | 7.00 | — | draw | 14ダメージ＋1枚引く＋次の攻撃+6。 |
| full_stack | フルスタック展開 | balanced | rare | attack | バック特化 / fullstack_back | 2 | — | 8.00 | draw | FW16＋1枚引く＋次のターン開始時にFW6。 |
| full_stack | フルスタック展開 | balanced | rare | attack | DevOps統合 / fullstack_devops | 1 | 6.00 | 6.00 | draw | 6ダメージ＋FW6＋1枚引く。 |
| version_control | バージョン管理 | balanced | rare | utility | Lv.1 | 1 | — | — | discardScale・recoverDiscard・draw | 捨て札1枚につきFW1(最大10)＋捨て札の最後の使用可能カード1枚を手札へ戻す＋1枚引く。 |
| version_control | バージョン管理 | balanced | rare | utility | Lv.2 | 1 | — | — | discardScale・recoverDiscard・draw | 捨て札1枚につきFW1(最大14)＋捨て札の最後の使用可能カード1枚を手札へ戻す＋1枚引く。 |
| version_control | バージョン管理 | balanced | rare | utility | ブランチ作成 / vc_branch | 1 | — | — | recoverDiscard | 捨て札の最後の使用可能カード2枚を手札へ戻す＋次のカード−1EN。 |
| version_control | バージョン管理 | balanced | rare | utility | マージ / vc_merge | 1 | — | — | discardScale・discardScale | 捨て札1枚につき1ダメージ(最大14)＋捨て札1枚につきFW1(最大14)。 |
| version_control | バージョン管理 | balanced | rare | utility | リバート / vc_revert | 0 | — | — | discardScale・draw | 捨て札1枚につきFW1(最大10)＋1枚引く。 |
| stim_script | 緊急修復スクリプト | red | common | utility | Lv.1 | 1 | — | — | heal | HP3回復＋次の攻撃+3。 |
| stim_script | 緊急修復スクリプト | red | common | utility | Lv.2 | 1 | — | — | heal | HP4回復＋次の攻撃+4。 |
| stim_script | 緊急修復スクリプト | red | common | utility | 過給修復 / stim_overclock | 0 | — | — | heal | HP3回復＋次の攻撃+3。 |
| stim_script | 緊急修復スクリプト | red | common | utility | 戦闘修復 / stim_combat | 1 | — | — | heal・draw | HP4回復＋次の攻撃+4＋1枚引く。 |
| port_knock | ポートノッキング | red | common | attack | Lv.1 | 0 | 0ENで2 | — | — | 2ダメージ＋次の攻撃+2。 |
| port_knock | ポートノッキング | red | common | attack | Lv.2 | 0 | 0ENで3 | — | — | 3ダメージ＋次の攻撃+3。 |
| port_knock | ポートノッキング | red | common | attack | 連続ノック / knock_sequence | 0 | 0ENで4 | — | — | 2ダメージを2回＋次の攻撃+2。 |
| port_knock | ポートノッキング | red | common | attack | 開門 / knock_open | 0 | 0ENで3 | — | — | 3ダメージ＋次のカード−1EN。 |
| payload_drop | ペイロード投下 | red | common | attack | Lv.1 | 1 | 10.00 | — | — | HP−1／10ダメージ。 |
| payload_drop | ペイロード投下 | red | common | attack | Lv.2 | 1 | 13.00 | — | — | HP−1／13ダメージ。 |
| payload_drop | ペイロード投下 | red | common | attack | 多段ペイロード / payload_stage | 1 | 12.00 | — | — | HP−1／6ダメージを2回。 |
| payload_drop | ペイロード投下 | red | common | attack | 貫通弾頭 / payload_bunker | 1 | 11.00 | — | — | HP−2／FW貫通11ダメージ。 |
| overclock_strike | オーバークロック打撃 | red | common | attack | Lv.1 | 1 | 8.00 | — | — | HP−1／4ダメージを2回。 |
| overclock_strike | オーバークロック打撃 | red | common | attack | Lv.2 | 1 | 10.00 | — | — | HP−1／5ダメージを2回。 |
| overclock_strike | オーバークロック打撃 | red | common | attack | 三連打 / oc_triple | 1 | 12.00 | — | — | HP−2／4ダメージを3回。 |
| overclock_strike | オーバークロック打撃 | red | common | attack | 冷却打撃 / oc_cooled | 1 | 8.00 | — | heal | 4ダメージを2回＋HP2回復。 |
| war_dialing | ウォーダイヤリング | red | common | utility | Lv.1 | 1 | — | — | draw | HP−1／3枚引く。 |
| war_dialing | ウォーダイヤリング | red | common | utility | Lv.2 | 1 | — | — | draw | HP−1／3枚引く＋次の攻撃+2。 |
| war_dialing | ウォーダイヤリング | red | common | utility | 自動発信 / dial_auto | 0 | — | — | draw | HP−1／2枚引く。 |
| war_dialing | ウォーダイヤリング | red | common | utility | 標的発信 / dial_target | 1 | — | — | draw | HP−1／3枚引く＋次の攻撃+4。 |
| crit_injection | クリティカル注入 | red | uncommon | utility | Lv.1 | 0 | — | — | — | HP−2／次の攻撃カードを2回発動。1ターン1回。 |
| crit_injection | クリティカル注入 | red | uncommon | utility | Lv.2 | 0 | — | — | — | HP−1／次の攻撃カードを2回発動。1ターン1回。 |
| crit_injection | クリティカル注入 | red | uncommon | utility | 二重注入 / crit_double | 0 | — | — | — | HP−2／次の攻撃カードを2回発動＋次の攻撃+4。1ターン1回。 |
| crit_injection | クリティカル注入 | red | uncommon | utility | 安全注入 / crit_safe | 1 | — | — | heal | 次の攻撃カードを2回発動＋HP2回復。1ターン1回。 |
| exploit_kit | エクスプロイトキット | red | uncommon | attack | Lv.1 | 1 | 5.00 | — | — | FW貫通5ダメージ(HP半分以下の敵にはさらに+8)。 |
| exploit_kit | エクスプロイトキット | red | uncommon | attack | Lv.2 | 1 | 6.00 | — | — | FW貫通6ダメージ(HP半分以下の敵にはさらに+10)。 |
| exploit_kit | エクスプロイトキット | red | uncommon | attack | 詰め合わせ / kit_bundle | 1 | 8.00 | — | — | FW貫通4ダメージを2回(HP半分以下の敵にはさらに+6)。 |
| exploit_kit | エクスプロイトキット | red | uncommon | attack | 吸い上げ / kit_heal | 1 | 6.00 | — | heal | FW貫通6ダメージ(HP半分以下の敵にはさらに+8)＋HP3回復。 |
| rampage_daemon | 暴走デーモン | red | uncommon | utility | Lv.1 | 1 | — | — | — | 廃棄。HP−3／毎ターン攻撃+3。戦闘中1回。 |
| rampage_daemon | 暴走デーモン | red | uncommon | utility | Lv.2 | 1 | — | — | — | 廃棄。HP−2／毎ターン攻撃+3。戦闘中1回。 |
| rampage_daemon | 暴走デーモン | red | uncommon | utility | 狂乱暴走 / rampage_frenzy | 1 | — | — | — | 廃棄。HP−4／毎ターン攻撃+5。戦闘中1回。 |
| rampage_daemon | 暴走デーモン | red | uncommon | utility | 制御暴走 / rampage_controlled | 1 | — | — | heal | 廃棄。毎ターン攻撃+2＋HP4回復。戦闘中1回。 |
| overkill_protocol | 過剰殺傷プロトコル | red | rare | attack | Lv.1 | 2 | 8.00 | — | — | 16ダメージ(HP半分以下の敵にはさらに+16)。 |
| overkill_protocol | 過剰殺傷プロトコル | red | rare | attack | Lv.2 | 2 | 10.00 | — | — | 20ダメージ(HP半分以下の敵にはさらに+20)。 |
| overkill_protocol | 過剰殺傷プロトコル | red | rare | attack | 連鎖殲滅 / overkill_chain | 2 | 5.00 | — | — | 敵全体に10ダメージ(HP半分以下の敵にはさらに+12)。 |
| overkill_protocol | 過剰殺傷プロトコル | red | rare | attack | 装甲無視 / overkill_pierce | 2 | 9.00 | — | — | FW貫通18ダメージ(HP半分以下の敵にはさらに+18)。 |
| overkill_protocol | 過剰殺傷プロトコル | red | rare | attack | 速攻 / overkill_quick | 1 | 10.00 | — | — | HP−3／10ダメージ(HP半分以下の敵にはさらに+10)。 |
| quarantine_zone | 検疫ゾーン | blue | common | defense | Lv.1 | 1 | — | 5.00 | — | FW5＋敵1体に脆弱1T。 |
| quarantine_zone | 検疫ゾーン | blue | common | defense | Lv.2 | 1 | — | 7.00 | — | FW7＋敵1体に脆弱1T。 |
| quarantine_zone | 検疫ゾーン | blue | common | defense | 厳格検疫 / quarantine_strict | 1 | — | 6.00 | — | FW6＋敵1体に脆弱2T。 |
| quarantine_zone | 検疫ゾーン | blue | common | defense | 広域検疫 / quarantine_wide | 1 | — | 6.00 | — | FW6＋敵全体に脆弱1T。 |
| tarpit_net | 遅延ネット | blue | common | utility | Lv.1 | 1 | — | — | draw | 敵全体にジャミング1T＋1枚引く。 |
| tarpit_net | 遅延ネット | blue | common | utility | Lv.2 | 1 | — | — | draw | 敵全体にジャミング2T＋1枚引く。 |
| tarpit_net | 遅延ネット | blue | common | utility | 深層遅延 / tarpit_deep | 1 | — | 5.00 | — | 敵全体にジャミング2T＋FW5。 |
| tarpit_net | 遅延ネット | blue | common | utility | 足止め罠 / tarpit_snare | 0 | — | — | — | 敵1体にジャミング2T。 |
| deadman_switch | デッドマンスイッチ | blue | uncommon | defense | Lv.1 | 1 | — | 6.00 | retaliate | FW6＋反撃4＋次のターン開始時にFW4。 |
| deadman_switch | デッドマンスイッチ | blue | uncommon | defense | Lv.2 | 1 | — | 8.00 | retaliate | FW8＋反撃5＋次のターン開始時にFW5。 |
| deadman_switch | デッドマンスイッチ | blue | uncommon | defense | 起爆式 / deadman_trigger | 1 | — | 6.00 | retaliate | FW6＋反撃4＋現在の反撃×1倍のダメージ(反撃は残る)。 |
| deadman_switch | デッドマンスイッチ | blue | uncommon | defense | 保持式 / deadman_hold | 1 | — | 9.00 | — | FW9＋次のターン開始時にFW9。 |
| counter_intel | 防諜カウンター | blue | uncommon | utility | Lv.1 | 1 | — | — | retaliate・draw | 敵全体の攻撃強化を解除＋反撃5＋1枚引く。 |
| counter_intel | 防諜カウンター | blue | uncommon | utility | Lv.2 | 1 | — | — | retaliate・draw | 敵全体の攻撃強化を解除＋反撃7＋1枚引く。 |
| counter_intel | 防諜カウンター | blue | uncommon | utility | 二重スパイ / ci_double | 1 | — | — | retaliate | 敵全体の攻撃強化を解除＋反撃5＋次の攻撃+5。 |
| counter_intel | 防諜カウンター | blue | uncommon | utility | 情報封鎖 / ci_lockdown | 1 | — | — | retaliate | 敵全体の攻撃強化を解除＋敵全体にジャミング1T＋反撃4。 |
| phalanx_wall | ファランクス防壁 | blue | rare | attack | Lv.1 | 2 | — | 5.00 | — | FW10＋FWをすべて使い、敵全体にその1.5倍のダメージ(最大30)。 |
| phalanx_wall | ファランクス防壁 | blue | rare | attack | Lv.2 | 2 | — | 7.00 | — | FW14＋FWをすべて使い、敵全体にその1.5倍のダメージ(最大40)。 |
| phalanx_wall | ファランクス防壁 | blue | rare | attack | 陣形維持 / phalanx_hold | 2 | — | 5.00 | — | FW10＋敵全体に今のFWの半分のダメージ(FWは残る)。 |
| phalanx_wall | ファランクス防壁 | blue | rare | attack | 突撃陣形 / phalanx_charge | 2 | — | 4.00 | — | FW8＋FWをすべて使い、その2倍のダメージ(最大40)。 |
| phalanx_wall | ファランクス防壁 | blue | rare | attack | 交代陣形 / phalanx_rotate | 1 | — | 6.00 | — | FW6＋FWをすべて使い、敵全体にその分のダメージ(最大20)＋次のターン開始時にFW6。 |
| air_gap | エアギャップ隔離 | blue | rare | defense | Lv.1 | 2 | — | 7.50 | — | FW15＋敵全体にジャミング2T＋次のデバフを1回防ぐ。 |
| air_gap | エアギャップ隔離 | blue | rare | defense | Lv.2 | 2 | — | 10.00 | — | FW20＋敵全体にジャミング2T＋次のデバフを1回防ぐ。 |
| air_gap | エアギャップ隔離 | blue | rare | defense | 金庫室 / airgap_vault | 2 | — | 10.00 | — | FW20＋次のターン開始時にFW10。 |
| air_gap | エアギャップ隔離 | blue | rare | defense | データダイオード / airgap_diode | 2 | — | 6.00 | retaliate | FW12＋敵全体にジャミング2T＋反撃8。 |
| air_gap | エアギャップ隔離 | blue | rare | defense | 緊急切断 / airgap_quick | 1 | — | 10.00 | — | FW10＋敵全体にジャミング1T。 |
| fan_failure | 冷却ファン停止 | thermal | common | utility | Lv.1 | 1 | — | — | burnAll・draw | 敵全体にウイルス2＋1枚引く。 |
| fan_failure | 冷却ファン停止 | thermal | common | utility | Lv.2 | 1 | — | — | burnAll・draw | 敵全体にウイルス3＋1枚引く。 |
| fan_failure | 冷却ファン停止 | thermal | common | utility | 軸固着 / fan_seize | 1 | — | — | burnAll・draw | 敵全体にウイルス3＋2枚引く。 |
| fan_failure | 冷却ファン停止 | thermal | common | utility | 粉塵詰まり / fan_dust | 1 | — | — | burnAll | 敵全体にウイルス3＋敵全体にジャミング1T。 |
| coolant_loop | 冷却ループ | thermal | common | defense | Lv.1 | 1 | — | 5.00 | burn | FW5＋敵1体にウイルス2。 |
| coolant_loop | 冷却ループ | thermal | common | defense | Lv.2 | 1 | — | 7.00 | burn | FW7＋敵1体にウイルス3。 |
| coolant_loop | 冷却ループ | thermal | common | defense | 冷却液噴射 / coolant_flush | 1 | — | 6.00 | burn | FW6＋敵1体にウイルス3＋ジャミング1T。 |
| coolant_loop | 冷却ループ | thermal | common | defense | 予備冷却 / coolant_reserve | 1 | — | 6.00 | burn | FW6＋敵1体にウイルス2＋次のターン開始時にFW4。 |
| spark_gap | 放電ギャップ | thermal | common | attack | Lv.1 | 0 | 0ENで2 | — | burn | 2ダメージ＋ウイルス2。 |
| spark_gap | 放電ギャップ | thermal | common | attack | Lv.2 | 0 | 0ENで3 | — | burn | 3ダメージ＋ウイルス2。 |
| spark_gap | 放電ギャップ | thermal | common | attack | アーク放電 / spark_arc | 0 | 0ENで2 | — | burn・draw | 2ダメージ＋ウイルス2＋1枚引く。 |
| spark_gap | 放電ギャップ | thermal | common | attack | 連鎖放電 / spark_chain | 0 | 0ENで1 | — | burnAll | 敵全体に1ダメージ＋敵全体にウイルス2。 |
| malware_sample | マルウェア検体 | thermal | common | utility | Lv.1 | 1 | — | — | triggerBurn・draw | 敵1体のウイルスを即時発動＋1枚引く。 |
| malware_sample | マルウェア検体 | thermal | common | utility | Lv.2 | 0 | — | — | triggerBurn・draw | 敵1体のウイルスを即時発動＋1枚引く。 |
| malware_sample | マルウェア検体 | thermal | common | utility | 検体解析 / sample_analyze | 0 | — | — | triggerBurn・draw | 敵1体のウイルスを即時発動＋2枚引く。 |
| malware_sample | マルウェア検体 | thermal | common | utility | 変異検体 / sample_mutate | 1 | — | — | triggerBurn・draw | 敵1体のウイルスを即時発動＋脆弱1T＋1枚引く。 |
| heat_shield | 耐熱シールド | thermal | common | defense | Lv.1 | 1 | — | 4.00 | draw | FW4＋1枚引く＋次のターン開始時に1枚引く。 |
| heat_shield | 耐熱シールド | thermal | common | defense | Lv.2 | 1 | — | 6.00 | draw | FW6＋1枚引く＋次のターン開始時に1枚引く。 |
| heat_shield | 耐熱シールド | thermal | common | defense | セラミック層 / shield_ceramic | 1 | — | 9.00 | — | FW9＋次のターン開始時に1枚引く。 |
| heat_shield | 耐熱シールド | thermal | common | defense | 排熱口 / shield_vent | 1 | — | 4.00 | draw | FW4＋2枚引く＋次のターン開始時に1枚引く。 |
| fever_pitch | 臨界熱 | thermal | uncommon | attack | Lv.1 | 1 | 2.00 | — | burnAll | 敵全体に2ダメージ(HP半分以下の敵にはさらに+5)＋敵全体にウイルス2。 |
| fever_pitch | 臨界熱 | thermal | uncommon | attack | Lv.2 | 1 | 3.00 | — | burnAll | 敵全体に3ダメージ(HP半分以下の敵にはさらに+6)＋敵全体にウイルス3。 |
| fever_pitch | 臨界熱 | thermal | uncommon | attack | 突沸 / fever_spike | 1 | 2.00 | — | burnAll | 敵全体に2ダメージ(HP半分以下の敵にはさらに+8)＋敵全体にウイルス2。 |
| fever_pitch | 臨界熱 | thermal | uncommon | attack | 解熱失敗 / fever_break | 1 | 2.00 | — | burnAll・triggerBurn | 敵全体に2ダメージ＋敵全体にウイルス3＋全体のウイルスを即時発動。 |
| incubation | 潜伏期間 | thermal | uncommon | utility | Lv.1 | 1 | — | — | burn | 敵1体にウイルス4＋次のターン開始時に1枚引く。 |
| incubation | 潜伏期間 | thermal | uncommon | utility | Lv.2 | 1 | — | — | burn | 敵1体にウイルス6＋次のターン開始時に1枚引く。 |
| incubation | 潜伏期間 | thermal | uncommon | utility | 長期潜伏 / incubation_long | 1 | — | — | burn | 敵1体にウイルス6＋次のターン開始時に2枚引く。 |
| incubation | 潜伏期間 | thermal | uncommon | utility | 一斉発症 / incubation_outbreak | 1 | — | — | burnAll | 敵全体にウイルス3＋次のターン開始時に1枚引く。 |
| meltdown_core | 炉心溶融 | thermal | uncommon | attack | Lv.1 | 1 | — | — | triggerBurn | HP−2／ウイルスの2倍ダメージを即時発動。 |
| meltdown_core | 炉心溶融 | thermal | uncommon | attack | Lv.2 | 1 | — | — | triggerBurn | HP−1／ウイルスの2倍ダメージを即時発動。 |
| meltdown_core | 炉心溶融 | thermal | uncommon | attack | 封じ込め溶融 / meltdown_contained | 1 | — | 5.00 | triggerBurn | ウイルスの2倍ダメージを即時発動＋FW5。 |
| meltdown_core | 炉心溶融 | thermal | uncommon | attack | 連鎖溶融 / meltdown_chain | 1 | — | — | burnAll・triggerBurn | HP−3／敵全体にウイルス2＋全体のウイルスを即時発動。 |
| exhaust_vent | 排気ダクト | thermal | uncommon | defense | Lv.1 | 1 | — | 6.00 | burnAll・draw | FW6＋敵全体にウイルス1＋1枚引く。 |
| exhaust_vent | 排気ダクト | thermal | uncommon | defense | Lv.2 | 1 | — | 8.00 | burnAll・draw | FW8＋敵全体にウイルス2＋1枚引く。 |
| exhaust_vent | 排気ダクト | thermal | uncommon | defense | 排気洗浄 / vent_purge | 1 | — | 10.00 | burnAll | FW10＋敵全体にウイルス1。 |
| exhaust_vent | 排気ダクト | thermal | uncommon | defense | 循環排気 / vent_cycle | 1 | — | 6.00 | burnAll | FW6＋敵全体にウイルス2＋次のターン開始時に1枚引く。 |
| fork_bomb | フォークボム | thermal | uncommon | attack | Lv.1 | 1 | 3.00 | — | — | 3ダメージ＋敵1体のウイルスを2倍(増加最大5)。 |
| fork_bomb | フォークボム | thermal | uncommon | attack | Lv.2 | 1 | 4.00 | — | — | 4ダメージ＋敵1体のウイルスを2倍(増加最大8)。 |
| fork_bomb | フォークボム | thermal | uncommon | attack | 増殖の嵐 / fork_storm | 1 | 2.00 | — | — | 敵全体に2ダメージ＋敵全体のウイルスを2倍(増加最大5)。 |
| fork_bomb | フォークボム | thermal | uncommon | attack | 増殖起爆 / fork_detonate | 1 | — | — | triggerBurn | 敵1体のウイルスを2倍(増加最大6)＋ウイルスを即時発動。 |
| thermal_runaway | 熱暴走連鎖 | thermal | rare | attack | Lv.1 | 2 | — | — | burn・triggerBurn | ウイルス4＋対象のウイルスと同じ量を他の敵全員にも付ける＋全体のウイルスを即時発動。 |
| thermal_runaway | 熱暴走連鎖 | thermal | rare | attack | Lv.2 | 2 | — | — | burn・triggerBurn | ウイルス6＋対象のウイルスと同じ量を他の敵全員にも付ける＋全体のウイルスを即時発動。 |
| thermal_runaway | 熱暴走連鎖 | thermal | rare | attack | カスケード崩壊 / runaway_cascade | 2 | — | — | burn・triggerBurn | ウイルス6＋対象のウイルスと同じ量を他の敵全員にも付ける＋全体のウイルス×1.5倍を即時発動。 |
| thermal_runaway | 熱暴走連鎖 | thermal | rare | attack | 制御暴走 / runaway_contain | 1 | — | 8.00 | burn | ウイルス4＋対象のウイルスと同じ量を他の敵全員にも付ける＋FW8。 |
| thermal_runaway | 熱暴走連鎖 | thermal | rare | attack | 帰還熱 / runaway_feedback | 2 | — | — | burn・triggerBurn・heal | ウイルス5＋全体のウイルスを即時発動＋HP5回復。 |
| virus_lab | ウイルス研究所 | thermal | rare | utility | Lv.1 | 2 | — | — | — | 廃棄。毎ターンドロー+1＋毎ターン敵全体にウイルス+1。戦闘中1回。 |
| virus_lab | ウイルス研究所 | thermal | rare | utility | Lv.2 | 1 | — | — | — | 廃棄。毎ターンドロー+1＋毎ターン敵全体にウイルス+1。戦闘中1回。 |
| virus_lab | ウイルス研究所 | thermal | rare | utility | 封じ込め実験室 / lab_bsl4 | 1 | — | — | — | 廃棄。毎ターンドロー+1＋毎ターンFW+3。戦闘中1回。 |
| virus_lab | ウイルス研究所 | thermal | rare | utility | 兵器化研究 / lab_weapon | 1 | — | — | — | 廃棄。毎ターン敵全体にウイルス+1＋毎ターン攻撃+2。戦闘中1回。 |
| virus_lab | ウイルス研究所 | thermal | rare | utility | 公開研究 / lab_open | 2 | — | — | — | 廃棄。毎ターンドロー+2。戦闘中1回。 |

## 全レリック

初期装備、闇市・宝箱等の入手機会、ECHO・GENESISやACT3強敵の枠差がある。再現性が高いのは毎ターンの蓄積、開幕帯域・FWは短期戦や引き順の安定に寄与。反撃やウイルスの支援は対応チームで高相性。発動回数や複数所持の因果強度は未測定。獲得時期・同時所持はバイアスを生む。

| ID | 名称 | 定義レア | 発動区分の目安 | 相性の仮説 | 効果 |
| --- | --- | --- | --- | --- | --- |
| genesis_bandwidth | 完全帯域解放 | — | ターン継続 | 資源全般 | 毎ターン帯域+1。初戦闘手順で捨て札にノイズ2枚。 |
| genesis_guard | 最終防衛権限 | — | 開幕・初回 | ブルー／防御 | 戦闘開始時FW+18。獲得時に最大HP−9。 |
| genesis_compute | 無限演算プロトコル | — | 開幕・初回 | 資源全般 | 毎ターン通常ドロー+1。初手は合計1枚減る。 |
| genesis_rebuild | 再構築権限 | — | 条件付き | ブルー／防御 | 未改造のカードを最大2枚選び、防衛拡張（使用時FW+3）を付与。 |
| genesis_purge | 完全浄化 | — | 条件付き | 全般・条件依存 | 呪いをすべて除去し、最大HPと現在HPを+7。 |
| genesis_forbidden | 禁断の管理者権限 | — | 開幕・初回 | レッド／攻撃 | 各ターンの最初の攻撃に+5。代償はゼロデイ感染1枚。 |
| genesis_backup | 最終バックアップ | — | 条件付き | 全般・条件依存 | ラン中1回、致死ダメージから最大HPの25%で復帰。バックアップコアが先に発動。 |
| genesis_evolve | 進化の特異点 | — | 条件付き | 全般・条件依存 | カードを最大2枚選んでLv.3にし、通常の分岐進化を選択。 |
| curse_quarantine | 呪い検疫装置 | — | 開幕・初回 | 全般・条件依存 | ラン中に最初に獲得する呪いを防ぐ。 |
| infection_isolation | 感染隔離装置 | — | 開幕・初回 | 全般・条件依存 | 各戦闘で最初の侵食付与を防ぐ。 |
| permission_core | 権限保護コア | — | 開幕・初回 | 全般・条件依存 | 各戦闘で最初の権限封鎖を防ぐ。 |
| reverse_cpu | 逆転演算機 | — | 条件付き | ブルー／防御 | デバフを浄化するとFW+3。 |
| boot_shield | 初期防衛プロトコル | — | 開幕・初回 | ブルー／防御 | 戦闘開始時にFW+6 |
| reserve_cell | 予備バッテリー | — | 条件付き | 資源全般 | 初ターンの帯域+1 |
| fast_cache | 高速キャッシュ | — | 開幕・初回 | 資源全般 | 戦闘開始時に1枚引く |
| repair_nanites | 修復ナノマシン | — | 進行時 | 全般・条件依存 | 勝利時、HPが半分以下ならHP+2 |
| collector | データ収集器 | — | 条件付き | 全般・条件依存 | 通常戦でコインが落ちなければ解析コイン+1 |
| strike_chip | 攻撃補助チップ | — | 条件付き | レッド／攻撃 | 戦闘中の初攻撃にダメージ+3 |
| tool_case | 予備ツールケース | — | 条件付き | 全般・条件依存 | ツール所持上限+1 |
| study_ai | 学習補助AI | — | 進行時 | 全般・条件依存 | クイズ正解時にHP+2 |
| chain_cpu | 連鎖演算装置 | — | 条件付き | レッド／攻撃 | ターン中の3枚目の攻撃後に敵1体へ4ダメージ |
| defense_chip | 防衛同期チップ | — | 条件付き | ブルー／防御 | ターン中の3枚目の防御でFW+6 |
| auto_analysis | 自動解析エンジン | — | 条件付き | 資源全般 | 3ターンごとに追加ドロー1枚 |
| rebuild | 再構築モジュール | — | 条件付き | 全般・条件依存 | 休憩での回復量+5 |
| xp_amp | 経験値増幅器 | — | 条件付き | 全般・条件依存 | 戦闘に勝ったあとカードに渡す経験値+1 |
| panic_shield | 緊急防衛装置 | — | 条件付き | ブルー／防御 | 被弾でHPが30%以下になったときFW+8（戦闘に1回） |
| reseller | データ転売装置 | — | 進行時 | 全般・条件依存 | カード報酬を見送ると解析コイン+1 |
| dual_exec | 二重実行コア | — | 条件付き | ブルー／防御 | 戦闘中の初めての防御カードの基本効果を追加で1回発動 |
| adaptive_ai | 適応型防衛AI | — | 条件付き | ブルー／防御 | 実HPへの累計被ダメージが15以上になったときFW+10（戦闘に1回） |
| full_analysis | 完全解析システム | — | 進行時 | 全般・条件依存 | 戦闘のカード報酬候補+1 |
| evolution_catalyst | 進化触媒 | — | 条件付き | 全般・条件依存 | 戦闘に勝ったあと経験値を渡したカードがレベルアップすると解析コイン+1 |
| backup_core | バックアップコア | — | 条件付き | 全般・条件依存 | 初めて致死ダメージを受けたとき最大HPの25%で復帰 |
| echo_bandwidth | 帯域拡張コア | — | 条件付き | 資源全般 | 最大帯域+1。初回ドロー−1。 |
| echo_repair | 自動修復モジュール | — | 進行時 | 全般・条件依存 | 戦闘勝利時に最大HPの16%を追加回復。獲得時に最大HP−8。 |
| echo_analysis | 深層解析エンジン | — | 開幕・初回 | 全般・条件依存 | 毎ターン最初のカード−1EN。初手にノイズ1枚が入る。 |
| echo_overclock | オーバークロック装置 | — | 条件付き | 資源全般 | 戦闘の初ターンの帯域+2。初ターン終了時にHP−4（最低1）。 |
| echo_compression | データ圧縮装置 | — | ターン継続 | 資源全般 | 毎ターンドロー+2。最大帯域−1。 |
| echo_defense | 防衛同期システム | — | ターン継続 | ブルー／防御 | 毎ターン開始時にFW+6。戦闘ごとのコイン獲得−1（最低0）。 |
| encrypted_vpn | 暗号化VPN | — | ターン継続 | ブルー／防御 | 毎ターン開始時に FW+3 を得る。 |
| auto_scraper | 自動スクレイパー | — | ターン継続 | レッド／攻撃 | 毎ターン開始時に「次の攻撃+3」を得る。 |
| packet_cache | パケットキャッシュ | — | ターン継続 | 資源全般 | 毎ターンのドロー枚数 +1。 |
| zero_trust_key | ゼロトラスト鍵 | — | ターン継続 | 資源全般 | 毎ターン開始時の帯域 +1。 |
| adaptive_filter | 適応型フィルター | — | 条件付き | ブルー／防御 | 解析コンボが発動すると、帯域に加えて FW+3 を得る。 |
| forensics_lab | 証跡ラボ | — | 進行時 | 全般・条件依存 | 通常成長時、イベントの1問目に正解してカードに与える経験値が +1 増える。 |
| thermal_core | ウイルスコア | — | ターン継続 | ウイルス | 毎ターン開始時、敵全体にウイルス+1を付与する(残りターンは延びない)。 |
| thorn_daemon | 反撃デーモン | — | ターン継続 | ブルー／防御 | 毎ターン開始時、反撃が3より少なければ3にする。 |
| siphon_module | 吸収モジュール | — | 進行時 | 全般・条件依存 | 戦闘勝利時のHP回復量が +6 増える。 |
| overclock_bus | オーバークロックバス | — | 開幕・初回 | 資源全般 | 各戦闘の1ターン目だけ帯域+2・ドロー+1を得る。 |
| weak_scanner | 脆弱スキャナー | — | 開幕・初回 | 全般・条件依存 | 各戦闘の開始時、敵全体に「脆弱(2T)」を付与する。 |
| coin_miner | コインマイナー | — | 進行時 | 全般・条件依存 | 戦闘に勝利するたび、必ず解析コイン+1を追加獲得する。 |

## 全CODE INJECTION

同一個体への重複や進化を跨いだ成長はソース側の適用条件を使う。fastは周回ごとのコスト、recurseは初回の高価値札、defendは循環する低コスト札で価値が高まる。効果が飽和する場面と取得機会の差を別々に測る必要がある。

| ID | 名称 | 説明 | レア |
| --- | --- | --- | --- |
| fast | 高速処理 | コスト−1（最低0）。0ENになった場合はターン中1回まで | rare |
| amplify | 増幅処理 | 直接攻撃ダメージ+25% | common |
| defend | 防衛拡張 | 使用時にFW+3 | common |
| retrieve | データ回収 | 使用時に1枚引く（各ターン、個体ごとに1回） | common |
| repair | 自己修復 | 戦闘中の初回使用時にHP+2 | common |
| force | 強制実行 | 初期手札に優先して加える | common |
| recurse | 再帰処理 | 戦闘中の初回使用時に基本効果を追加で1回発動 | rare |
| overload | 過負荷処理 | 直接攻撃・FW・回復を+50%。使用後は戦闘中廃棄 | uncommon |
| delay | 遅延実行 | 戦闘中の初回使用後、次のターンに帯域+1 | uncommon |
| expose | 脆弱性注入 | 攻撃後に、対象へ脆弱を1ターン付与 | uncommon |
| residual | 防衛残留 | ターン終了時、手札にあればFW+2（同効果は1回） | common |
| retain | キャッシュ保持 | ターン終了時に手札に残る | uncommon |

出典: frontend/src/game/deckbattle/{cards,commonCards,operatorCards,battle,relics,injections,run}.ts
