# DECK BREACH イラスト素材調査

カードは CardArtwork.tsx の SVG を参照する。個別の画像ファイルはなく、以下のカードが同じ主モチーフを共有する。進化では元モチーフを残し、Lv.3の分岐で回路線を変えている。写実のカード素材を追加する際は、被写体を中央に収めた 600×380 WebP を推奨する。既存の第4層ボス画像はそのまま使用する。

## radar

| ID | カード | Lv.1の効果 | イラスト案 | ファイル名 |
| --- | --- | --- | --- | --- |
| corrupt_code | 破損コード | 手札にある間、そのターンに最初に使うカードのコスト+1。 | 破損コードを題材に端末の異常と侵食箇所を描く | corrupt_code.webp |
| curse_backdoor | バックドア | 手札にあるとターン終了時にHP−2。 | バックドアを題材に端末の異常と侵食箇所を描く | curse_backdoor.webp |
| memory_leak | メモリリーク | 手札にあると次ターンの帯域−1。 | メモリリークを題材に端末の異常と侵食箇所を描く | memory_leak.webp |
| infected_file | 感染ファイル | 手札にあるとターン終了時にノイズ1枚を捨て札へ追加。 | 感染ファイルを題材に端末の異常と侵食箇所を描く | infected_file.webp |
| surveillance_tag | 監視タグ | 手札にある間、攻撃カードの直接ダメージ−2。 | 監視タグを題材に端末の異常と侵食箇所を描く | surveillance_tag.webp |
| lost_privilege | 権限喪失 | 手札にある間、FW獲得量−25%。 | 権限喪失を題材に端末の異常と侵食箇所を描く | lost_privilege.webp |
| runaway_process | 暴走プロセス | 引くたびにHP−2。 | 暴走プロセスを題材に端末の異常と侵食箇所を描く | runaway_process.webp |
| encryption_fault | 暗号化障害 | 初期手札に優先して加わる。手札にある間、カードの効果で引く枚数−1。 | 暗号化障害を題材に端末の異常と侵食箇所を描く | encryption_fault.webp |
| data_destruction | データ破壊 | 手札にあるとターン終了時にHP−4。 | データ破壊を題材に端末の異常と侵食箇所を描く | data_destruction.webp |
| zero_day_infection | ゼロデイ感染 | 手札にあるとターン終了時に侵食+2。 | ゼロデイ感染を題材に端末の異常と侵食箇所を描く | zero_day_infection.webp |
| purge_protocol | 浄化プロトコル | デバフを1種類浄化。 | 浄化プロトコルを題材に操作端末と処理結果を描く | purge_protocol.webp |
| security_patch | セキュリティパッチ | 次のデバフを1回防ぐ。 | セキュリティパッチを題材に操作端末と処理結果を描く | security_patch.webp |
| emergency_reboot | 緊急再起動 | デバフを1種類浄化。FW+5。 | 緊急再起動を題材に防壁と遮断箇所を描く | emergency_reboot.webp |
| port_scan | ポートスキャン | 1枚引く。 | ポートスキャンを題材に操作端末と処理結果を描く | port_scan.webp |
| rate_limit | レートリミット制御 | FW4＋敵全体にジャミング1T。 | レートリミット制御を題材に防壁と遮断箇所を描く | rate_limit.webp |
| dns_spoof | DNSキャッシュ汚染 | 敵全体に脆弱2T＋1枚引く。 | DNSキャッシュ汚染を題材に操作端末と処理結果を描く | dns_spoof.webp |
| target_queue | 照準キュー | FW4、次の攻撃+2、1枚引く。 | 照準キューを題材に操作端末と処理結果を描く | target_queue.webp |
| zero_trust_audit | ゼロトラスト制裁監査 | 2ダメージ＋状態異常1種類につき2ダメージ＋ジャミング1T。 | ゼロトラスト制裁監査を題材に攻撃対象と命中箇所を描く | zero_trust_audit.webp |

## keyblade

| ID | カード | Lv.1の効果 | イラスト案 | ファイル名 |
| --- | --- | --- | --- | --- |
| ssh_brute | SSH辞書攻撃 | 6ダメージ。 | SSH辞書攻撃を題材に攻撃対象と命中箇所を描く | ssh_brute.webp |
| ransom_lock | ランサム暗号ロック | 11ダメージ＋脆弱2T＋ジャミング2T。 | ランサム暗号ロックを題材に攻撃対象と命中箇所を描く | ransom_lock.webp |
| privilege_reset | 特権トークン失効 | 敵全体の攻撃強化を0に戻す＋FW6＋1枚引く。 | 特権トークン失効を題材に操作端末と処理結果を描く | privilege_reset.webp |
| expose_route | 弱点照準 | 脆弱1Tを付け、3ダメージ。 | 弱点照準を題材に攻撃対象と命中箇所を描く | expose_route.webp |
| chain_finisher | 連撃フィニッシュ | 4ダメージ。今ターン先に攻撃カードを2枚以上使っていれば追加7。 | 連撃フィニッシュを題材に攻撃対象と命中箇所を描く | chain_finisher.webp |
| breach_window | 突破の窓 | 14ダメージ。攻撃カード2枚以上で追加8。 | 突破の窓を題材に攻撃対象と命中箇所を描く | breach_window.webp |
| shield_lance | 防壁ランス | 現在のFWの半分をダメージに加える（最大4）。 | 防壁ランスを題材に攻撃対象と命中箇所を描く | shield_lance.webp |
| railgun_exploit | 精密レールガン狙撃 | FW貫通12ダメージ(状態異常ならさらに+8)＋脆弱2T。 | 精密レールガン狙撃を題材に攻撃対象と命中箇所を描く | railgun_exploit.webp |

## hexshield

| ID | カード | Lv.1の効果 | イラスト案 | ファイル名 |
| --- | --- | --- | --- | --- |
| firewall | ファイアウォール | FW5。 | ファイアウォールを題材に防壁と遮断箇所を描く | firewall.webp |
| waf_rule | WAFルール適用 | FW4＋1枚引く。 | WAFルール適用を題材に防壁と遮断箇所を描く | waf_rule.webp |
| syn_ack_shield | SYNクッキー防御 | FW4＋次の攻撃+2。 | SYNクッキー防御を題材に防壁と遮断箇所を描く | syn_ack_shield.webp |
| tls_shield | TLS1.3暗号防壁 | FW12。 | TLS1.3暗号防壁を題材に防壁と遮断箇所を描く | tls_shield.webp |
| fortress_double | 冗長化クラスター防壁 | FW+3してから、現在のFWを2倍にする（増えるのは最大8）。 | 冗長化クラスター防壁を題材に防壁と遮断箇所を描く | fortress_double.webp |
| aegis_core | イージス防衛マトリクス | FW+10してから、現在のFWを2倍にする（増えるのは最大15）。 | イージス防衛マトリクスを題材に防壁と遮断箇所を描く | aegis_core.webp |
| mirror_wall | 反射障壁 | FW4＋反撃2。 | 反射障壁を題材に防壁と遮断箇所を描く | mirror_wall.webp |
| isolation_field | 隔離フィールド | 敵1体にジャミング1T＋FW5。 | 隔離フィールドを題材に防壁と遮断箇所を描く | isolation_field.webp |
| recovery_wall | 復旧防壁 | FW8＋HP4回復。 | 復旧防壁を題材に防壁と遮断箇所を描く | recovery_wall.webp |
| siege_plate | 攻城装甲 | FW12＋反撃7。 | 攻城装甲を題材に防壁と遮断箇所を描く | siege_plate.webp |
| sentinel_protocol | センチネル制圧プロトコル | FW8＋全体ジャム1T＆脆弱1T＋反撃4。 | センチネル制圧プロトコルを題材に防壁と遮断箇所を描く | sentinel_protocol.webp |

## tidalwave

| ID | カード | Lv.1の効果 | イラスト案 | ファイル名 |
| --- | --- | --- | --- | --- |
| ddos | DDoSフラッド | 7ダメージ。 | DDoSフラッドを題材に攻撃対象と命中箇所を描く | ddos.webp |
| ping_sweep | Pingスイープ | 4ダメージ＋1枚引く。 | Pingスイープを題材に攻撃対象と命中箇所を描く | ping_sweep.webp |
| packet_burst | 手札同期バースト | 4＋残り手札枚数×2ダメージ。 | 手札同期バーストを題材に攻撃対象と命中箇所を描く | packet_burst.webp |
| adaptive_packet | 可変パケット | 残り手札1枚につき敵1体に3ダメージ。 | 可変パケットを題材に攻撃対象と命中箇所を描く | adaptive_packet.webp |
| crossfire | 交差射撃 | 敵全体に3ダメージを2回。 | 交差射撃を題材に攻撃対象と命中箇所を描く | crossfire.webp |
| thermal_front | 熱波前線 | 敵全体に6ダメージ＋ウイルス3。各敵のウイルスを最大4消費し、消費の2倍のFW貫通ダメージ。 | 熱波前線を題材に攻撃対象と命中箇所を描く | thermal_front.webp |

## token

| ID | カード | Lv.1の効果 | イラスト案 | ファイル名 |
| --- | --- | --- | --- | --- |
| session_hijack | セッションハイジャック | 5ダメージ。 | セッションハイジャックを題材に攻撃対象と命中箇所を描く | session_hijack.webp |
| packet_sniff | パケット盗聴 | 1枚引く＋次のカード−1EN。 | パケット盗聴を題材に操作端末と処理結果を描く | packet_sniff.webp |
| csrf_forge | CSRF偽装要求 | 敵のFWを奪い取る＋3ダメージ。 | CSRF偽装要求を題材に攻撃対象と命中箇所を描く | csrf_forge.webp |
| buffer_restore | バッファ復元 | 捨て札の最後の使用可能カード1枚を手札へ戻す。 | バッファ復元を題材に操作端末と処理結果を描く | buffer_restore.webp |

## gears

| ID | カード | Lv.1の効果 | イラスト案 | ファイル名 |
| --- | --- | --- | --- | --- |
| script_auto | スクリプト自動化 | 次の攻撃＋3。 | スクリプト自動化を題材に操作端末と処理結果を描く | script_auto.webp |
| fuzz_probe | ファジング連打 | 2ダメージを3回。 | ファジング連打を題材に攻撃対象と命中箇所を描く | fuzz_probe.webp |
| ai_fuzzer | 自律AIエクスプロイト生成 | 2枚引く＋次の攻撃+4＋次のカード−1EN。 | 自律AIエクスプロイト生成を題材に操作端末と処理結果を描く | ai_fuzzer.webp |
| route_switch | 経路切替 | 4ダメージ＋FW3。 | 経路切替を題材に攻撃対象と命中箇所を描く | route_switch.webp |
| checkpoint_buffer | 中継バッファ | FW4＋1枚引く。 | 中継バッファを題材に防壁と遮断箇所を描く | checkpoint_buffer.webp |
| heat_exchange | 熱交換回線 | FW2。敵1体のウイルスの量(最大4)だけFWを得る＋1枚引く。ウイルスは減らない。 | 熱交換回線を題材に操作端末と処理結果を描く | heat_exchange.webp |

## inject

| ID | カード | Lv.1の効果 | イラスト案 | ファイル名 |
| --- | --- | --- | --- | --- |
| sql_injection | SQLインジェクション | FW貫通5ダメージ。 | SQLインジェクションを題材に攻撃対象と命中箇所を描く | sql_injection.webp |
| path_traversal | ディレクトリ遡上 | 敵FWを全て破壊＋4ダメージ。 | ディレクトリ遡上を題材に攻撃対象と命中箇所を描く | path_traversal.webp |
| cmd_inject | OSコマンド注入 | 4ダメージ(敵が状態異常ならさらに+6)。 | OSコマンド注入を題材に攻撃対象と命中箇所を描く | cmd_inject.webp |
| crimson_siphon | クリムゾン・サイフォン | 8ダメージ＋与えたダメージの50%分HP回復。 | クリムゾン・サイフォンを題材に攻撃対象と命中箇所を描く | crimson_siphon.webp |

## spiderweb

| ID | カード | Lv.1の効果 | イラスト案 | ファイル名 |
| --- | --- | --- | --- | --- |
| arp_spoof | ARPスプーフィング | 敵全体4＋次攻撃+3＋ジャミング1T。 | ARPスプーフィングを題材に攻撃対象と命中箇所を描く | arp_spoof.webp |
| ssrf_tunnel | SSRF内部プロキシ侵入 | 敵FWを奪う＋FW貫通6ダメージ。 | SSRF内部プロキシ侵入を題材に攻撃対象と命中箇所を描く | ssrf_tunnel.webp |

## honeycomb

| ID | カード | Lv.1の効果 | イラスト案 | ファイル名 |
| --- | --- | --- | --- | --- |
| honeypot | ハニーポット展開 | FW5＋反撃4。 | ハニーポット展開を題材に防壁と遮断箇所を描く | honeypot.webp |
| xss_reflect | 反射型XSS | 5ダメージ＋反撃4。 | 反射型XSSを題材に攻撃対象と命中箇所を描く | xss_reflect.webp |
| log_tamper | ログ改ざん消去 | 0EN・FW4。 | ログ改ざん消去を題材に防壁と遮断箇所を描く | log_tamper.webp |
| sandbox_guard | サンドボックス隔離 | FW5＋全ノイズ消去(1枚につきFW+3)。 | サンドボックス隔離を題材に防壁と遮断箇所を描く | sandbox_guard.webp |
| counter_signal | 反撃信号 | 反撃5＋1枚引く。 | 反撃信号を題材に操作端末と処理結果を描く | counter_signal.webp |
| heat_sink | 放熱器 | FW3。敵1体のウイルスの量(最大3)だけFWを得る。ウイルスは減らない。 | 放熱器を題材に防壁と遮断箇所を描く | heat_sink.webp |
| active_honeypot | 能動型ハニーネット | 毎ターン反撃+3＋即FW4。戦闘中1回。 | 能動型ハニーネットを題材に操作端末と処理結果を描く | active_honeypot.webp |

## nuke

| ID | カード | Lv.1の効果 | イラスト案 | ファイル名 |
| --- | --- | --- | --- | --- |
| zero_day | ゼロデイ攻撃 | FW貫通14ダメージ。 | ゼロデイ攻撃を題材に攻撃対象と命中箇所を描く | zero_day.webp |
| zero_day_pandemic | ゼロデイ・パンデミック | 毎ターン敵全体にウイルス+1＋敵全体にウイルス3。戦闘中1回。 | ゼロデイ・パンデミックを題材に操作端末と処理結果を描く | zero_day_pandemic.webp |

## portal

| ID | カード | Lv.1の効果 | イラスト案 | ファイル名 |
| --- | --- | --- | --- | --- |
| backdoor | バックドア常駐 | 戦闘中、毎ターンFW+3。戦闘中1回。 | バックドア常駐を題材に操作端末と処理結果を描く | backdoor.webp |
| fallback_protocol | 退避プロトコル | FW11＋次のカード−1EN。 | 退避プロトコルを題材に防壁と遮断箇所を描く | fallback_protocol.webp |
| cron_daemon | 常駐Cronデーモン | 毎ターンFW+1＋毎ターン攻撃+1＋即FW3。戦闘中1回。 | 常駐Cronデーモンを題材に操作端末と処理結果を描く | cron_daemon.webp |
| root_hypervisor | Rootハイパーバイザ | 毎ターン帯域+1＋捨て札から1枚回収＋FW4。戦闘中1回。 | Rootハイパーバイザを題材に操作端末と処理結果を描く | root_hypervisor.webp |

## flame

| ID | カード | Lv.1の効果 | イラスト案 | ファイル名 |
| --- | --- | --- | --- | --- |
| thermal_spike | CPU熱暴走 | 3ダメージ＋ウイルス3。 | CPU熱暴走を題材に攻撃対象と命中箇所を描く | thermal_spike.webp |
| burn_detonate | サーマル起爆剤 | 4ダメージ＋ウイルス2＋ウイルスを即時発動。 | サーマル起爆剤を題材に攻撃対象と命中箇所を描く | burn_detonate.webp |
| supply_chain | サプライチェーン汚染 | 3ダメージ＋ウイルス3＋ウイルスを即時発動。 | サプライチェーン汚染を題材に攻撃対象と命中箇所を描く | supply_chain.webp |
| ember_tag | 蓄熱マーカー | 敵1体にウイルス4。 | 蓄熱マーカーを題材に操作端末と処理結果を描く | ember_tag.webp |
| thermal_siphon | 熱量吸引 | 敵1体にウイルス3を付与してから、ウイルスを最大4消費し、消費の2倍のFW貫通ダメージ。 | 熱量吸引を題材に攻撃対象と命中箇所を描く | thermal_siphon.webp |
| clock_haze | クロック霞 | 敵1体にウイルス2＋ジャミング1T。 | クロック霞を題材に操作端末と処理結果を描く | clock_haze.webp |

## lightning

| ID | カード | Lv.1の効果 | イラスト案 | ファイル名 |
| --- | --- | --- | --- | --- |
| shield_slam | FWカウンター衝撃波 | FW3を得て、現在のFWの半分のダメージ。 | FWカウンター衝撃波を題材に攻撃対象と命中箇所を描く | shield_slam.webp |
| overvolt | オーバーボルテージ | 0EN・HP−3／帯域+2＋1枚引く。 | オーバーボルテージを題材に操作端末と処理結果を描く | overvolt.webp |
| burst_budget | 帯域の前借り | 帯域+2。このカードは1ターン1回。 | 帯域の前借りを題材に操作端末と処理結果を描く | burst_budget.webp |
| rapid_entry | 先制連射 | 1ダメージを2回。 | 先制連射を題材に攻撃対象と命中箇所を描く | rapid_entry.webp |
| blood_clock | 限界過負荷クロック | 0EN・HP−2／帯域+1＋次の攻撃+3＋1枚引く。1ターン1回。 | 限界過負荷クロックを題材に操作端末と処理結果を描く | blood_clock.webp |
| desperate_breach | 背水のリミットブレイク | FW貫通6ダメージ＋失ったHPの50%を追加貫通(最大14)。 | 背水のリミットブレイクを題材に攻撃対象と命中箇所を描く | desperate_breach.webp |
| counter_discharge | 反撃エネルギー放電 | 反撃3＋現在の反撃×1倍のダメージ(反撃は残る)。 | 反撃エネルギー放電を題材に攻撃対象と命中箇所を描く | counter_discharge.webp |

## skull

| ID | カード | Lv.1の効果 | イラスト案 | ファイル名 |
| --- | --- | --- | --- | --- |
| kernel_panic | カーネルパニック誘発 | HP−3／FW貫通22ダメージ。 | カーネルパニック誘発を題材に攻撃対象と命中箇所を描く | kernel_panic.webp |
| parasite_trojan | 寄生トロイの木馬 | ウイルス2＋状態異常1種類につきFW貫通2ダメージ＋FW2。 | 寄生トロイの木馬を題材に攻撃対象と命中箇所を描く | parasite_trojan.webp |

## swarm

| ID | カード | Lv.1の効果 | イラスト案 | ファイル名 |
| --- | --- | --- | --- | --- |
| botnet_swarm | 自律ボットネット斉射 | 敵全体に5ダメージ×3回。 | 自律ボットネット斉射を題材に攻撃対象と命中箇所を描く | botnet_swarm.webp |
| pipeline_loop | パイプライン連鎖 | 4ダメージ＋先行使用カード1枚につき3ダメージ。 | パイプライン連鎖を題材に攻撃対象と命中箇所を描く | pipeline_loop.webp |
| worm_broadcast | ワーム一斉感染 | 敵全体に2ダメージ＋敵全体にウイルス2。 | ワーム一斉感染を題材に攻撃対象と命中箇所を描く | worm_broadcast.webp |

## atom

| ID | カード | Lv.1の効果 | イラスト案 | ファイル名 |
| --- | --- | --- | --- | --- |
| quantum_decrypt | 量子ショア暗号解読 | 敵全体のFWを壊す＋全体脆弱1T＋1枚引く。 | 量子ショア暗号解読を題材に操作端末と処理結果を描く | quantum_decrypt.webp |
| daemon_orchestrator | 常駐プロセス統括砲 | 5ダメージ＋常駐合計値分のダメージ(最大14)。 | 常駐プロセス統括砲を題材に攻撃対象と命中箇所を描く | daemon_orchestrator.webp |
| mutation_catalyst | 変異触媒ペイロード | 敵1体のウイルスを1.5倍(増加最大5)＋1枚引く。 | 変異触媒ペイロードを題材に操作端末と処理結果を描く | mutation_catalyst.webp |

## レリック

同じアイコンを参照しているレリック。差し替え候補は効果が分かるシルエットの 128×128 透過素材。

- bus · 完全帯域解放（genesis_bandwidth.webp）、二重実行コア（dual_exec.webp）、帯域拡張コア（echo_bandwidth.webp）、オーバークロックバス（overclock_bus.webp）

- shield · 最終防衛権限（genesis_guard.webp）、逆転演算機（reverse_cpu.webp）

- cache · 無限演算プロトコル（genesis_compute.webp）、高速キャッシュ（fast_cache.webp）、予備ツールケース（tool_case.webp）、データ圧縮装置（echo_compression.webp）、パケットキャッシュ（packet_cache.webp）

- filter · 再構築権限（genesis_rebuild.webp）、呪い検疫装置（curse_quarantine.webp）、感染隔離装置（infection_isolation.webp）、初期防衛プロトコル（boot_shield.webp）、防衛同期チップ（defense_chip.webp）、緊急防衛装置（panic_shield.webp）、適応型防衛AI（adaptive_ai.webp）、防衛同期システム（echo_defense.webp）、適応型フィルター（adaptive_filter.webp）

- heal · 完全浄化（genesis_purge.webp）、修復ナノマシン（repair_nanites.webp）、再構築モジュール（rebuild.webp）、バックアップコア（backup_core.webp）

- key · 禁断の管理者権限（genesis_forbidden.webp）、権限保護コア（permission_core.webp）、ゼロトラスト鍵（zero_trust_key.webp）

- siphon · 最終バックアップ（genesis_backup.webp）、自動修復モジュール（echo_repair.webp）、吸収モジュール（siphon_module.webp）

- forensics · 進化の特異点（genesis_evolve.webp）、学習補助AI（study_ai.webp）、自動解析エンジン（auto_analysis.webp）、経験値増幅器（xp_amp.webp）、完全解析システム（full_analysis.webp）、深層解析エンジン（echo_analysis.webp）、証跡ラボ（forensics_lab.webp）

- energy · 予備バッテリー（reserve_cell.webp）、進化触媒（evolution_catalyst.webp）、オーバークロック装置（echo_overclock.webp）

- miner · データ収集器（collector.webp）、データ転売装置（reseller.webp）、コインマイナー（coin_miner.webp）

- scraper · 攻撃補助チップ（strike_chip.webp）、連鎖演算装置（chain_cpu.webp）、自動スクレイパー（auto_scraper.webp）

## イベントと背景

ハプニングはイベント定義のアイコンを暫定使用。個別素材にはイベント中に選ぶ対象物を描き、戦闘背景と同じ寒色光を基調とする。

## 仮のイラスト(2026-12-03 追加の57種)

2026-12-03 のカード改修で追加した57種(`commonCards.ts` の新規21種と `expansionCards.ts` の36種)には、専用のモチーフがまだ無い。
`CardArtwork.tsx` の `placeholderMotif` が、カードの種類(攻撃・防御・補助)ごとに用意した既存モチーフの中から、カードIDで1つを選んで表示している(同じカードはいつも同じ絵になる)。
専用のイラストができたら、`CARD_MOTIFS` にそのカードIDを足せば、仮の絵より優先される。
