# DECK BREACH 現行戦闘・進行バランス

- ブランチ `feature/deckbattle-foundation`
- コミット `f385edef144ba09cf56122c6f8a6a7833f37464f`
- 対象はローカルの上記コミット。調査開始時の未追跡 `verification/` は検証画像のため対象外。ゲームソースに未コミット差分なし。
- 参照ソース `frontend/src/game/deckbattle/battle.ts`、`frontend/src/game/deckbattle/run.ts`、`frontend/src/game/deckbattle/map.ts`、`frontend/src/game/deckbattle/roguelike.ts`、`frontend/src/game/deckbattle/statuses.ts`、`frontend/src/game/deckbattle/curses.ts`、`frontend/src/game/deckbattle/forbiddenRoot.ts`、`frontend/src/game/deckbattle/cards.ts`、`frontend/src/game/deckbattle/relics.ts`、`frontend/src/game/deckbattle/cacheRelics.ts`、`frontend/src/game/deckbattle/injections.ts`

## 基本戦闘
- 標準帯域は3。各ターンは精算時に残量を持ち越さず、maxEnergyから再計算。処理遅延を引いた基本帯域の最低は1。常駐加算、初ターンレリック、予約帯域を足し、検知を引く。最終的な下限は通常0、処理遅延中またはBEAST戦で1。補助→攻撃は1ターンに1回だけ帯域+1。
- 初手を含む通常ドローは5、手札の上限10。通信妨害を差し引いた通常枠の下限3。常駐・予約・初手効果で変動し、強制実行や暗号化障害は初手優先。山札はシード付きでシャッフルし、枯渇時に捨て札を再シャッフル。使用札は通常捨て札へ、廃棄札は当該戦闘の循環から除外。保持改造がある未使用札はターンをまたぐ。ノイズ等はランの永久デッキに持ち帰らない。
- 通常の直接攻撃は1ヒットごとに、元値＋攻撃加算 → 弱点なら切り捨てで1.5倍 → 脆弱なら切り捨てで1.5倍 → FW吸収 → 固有耐性・軽減 → HP／装甲の残りで上限処理。貫通はFW吸収のみを省略。カード全体の効果種別で弱点を判定し、連撃は各ヒットで加算と丸めを処理する。追加発動の2回目には「次の攻撃」加算を載せない。変換・反撃などは各効果の個別実装を参照。
- FW獲得は floor(max(0,量) × FW崩壊0.65 × 権限喪失0.75)、条件がなければ倍率1。敵攻撃はヒットごとに追跡を加算し、FWを先に減らす。プレイヤーのFWは自分の次ターン冒頭、敵のFWはその敵が次に行動する直前に0。予約や常駐分はその後に加算。FW自体の共通上限はなく、特定カードの倍率による増加量にはカード定義の上限がある。
- 反撃は敵の攻撃一連の後に一度だけ発動し、全段をFWで防いでも消費される。反撃自体は敵FWで防がれる。毎ターンの自動反撃は既存値と新しい保証値の大きい方を採用し、待ち続けても加算しない。
- ウイルスは基本3ターン。通常付与は量を加算して持続を更新、常駐ウイルスと過熱コアは量を足すが持続を延長しない。敵行動後に残量分がFWを無視して発動する。発動後は残りターン−1、0で解除。量は通常の定期発動では減らず、一部カードで消費する。脆弱、BEASTの耐性・適応は実ダメージへ反映される。ウイルスの直接付与に一律の蓄積上限はない。
- 脆弱は被ダメージ×1.5、ジャミングは通常敵の予告攻撃×0.7、BEASTは×0.85。敵側の持続は敵行動・ウイルス処理後に減る。敵の恒久攻撃強化は次の攻撃から有効。汚染生成は戦闘中8枚まで、手札行きは上限10の2枚手前で捨て札に回る。通常の noise / interfere 行動は別処理。状態異常防止の貯蔵上限2。回復上限は最大HP、修復阻害中は切り捨てで半減。復帰系レリックの復帰HPは最大HPの25%切り捨て、最低1。
- ターン開始順はターン番号／攻撃使用履歴／戦績・実績用のターン与ダメージを更新 → FW初期化・予約・開幕FW → 帯域・予約を精算し遅延／妨害を消費 → 解析コンボ初期化 → 常駐攻撃・ウイルス・反撃・レリック → ドロー。
- ターン終了順は残留改造FW → 手札呪い → 侵食・持続減算 → 未保持札を捨てる → 初ターンの反動 → 生存敵を配列順に行動 → 生存敵のウイルス発動／脆弱・ジャムの減算 → 形態・勝利判定 → 次ターン開始。プレイヤーが敗北した場合、後段の敵ウイルス発動を飛ばす。

### プレイヤー側の特殊状態

| ID | 名称 | 蓄積上限 | 処理 |
| --- | --- | --- | --- |
| erosion | 侵食 | 8 | ターン終了時に蓄積分のHPダメージ。FWを無視し、発動後に蓄積−2。 |
| lockout | 権限封鎖 | 1 | 次に使うカードの帯域コスト+1。使用するかターン終了で解除。 |
| disruption | 通信妨害 | 2 | 次の通常ドローを蓄積分減らす。通常ドローは最低3枚。 |
| overload | 過負荷 | 4 | ターン中の4枚目のカード使用でHP−4。追加発動は数えず、ターンに1回。 |
| collapse | FW崩壊 | 1 | 新たに獲得するFWが35%減少する。 |
| tracking | 追跡 | 3 | 敵の直接攻撃を1ヒットあたり蓄積分強める。 |
| delay | 処理遅延 | 2 | 次ターンの基本帯域を蓄積分減らす。基本帯域は最低1。 |
| inhibit | 修復阻害 | 1 | 戦闘中の回復量が50%減少する。 |

追加付与では量を上限まで加算し、残りターンは現値と新規付与の大きい方。解除条件は説明と個別処理に従う。呪いはカードとして扱う。

| 呪いID | 名称 | 効果 |
| --- | --- | --- |
| corrupt_code | 破損コード | 手札にある間、そのターンに最初に使うカードのコスト+1。 |
| curse_backdoor | バックドア | 手札にあるとターン終了時にHP−2。 |
| memory_leak | メモリリーク | 手札にあると次ターンの帯域−1。 |
| infected_file | 感染ファイル | 手札にあるとターン終了時にノイズ1枚を捨て札へ追加。 |
| surveillance_tag | 監視タグ | 手札にある間、攻撃カードの直接ダメージ−2。 |
| lost_privilege | 権限喪失 | 手札にある間、FW獲得量−25%。 |
| runaway_process | 暴走プロセス | 引くたびにHP−2。 |
| encryption_fault | 暗号化障害 | 初期手札に優先して加わる。手札にある間、カードの効果で引く枚数−1。 |
| data_destruction | データ破壊 | 手札にあるとターン終了時にHP−4。 |
| zero_day_infection | ゼロデイ感染 | 手札にあるとターン終了時に侵食+2。 |

## 4チーム

### 標準侵入者（balanced）

最大HP **65**、基本帯域 **3**。手札温存バースト・常駐デーモン蓄積・高速サイクル連打の3ルートへ柔軟に伸びる万能構成。 初期レリック なし。初期ツール hotfix。

| 初期カード | ID | 枚数 |
| --- | --- | --- |
| SSH辞書攻撃 | ssh_brute | 3 |
| 経路切替 | route_switch | 1 |
| ファイアウォール | firewall | 4 |
| ポートスキャン | port_scan | 1 |
| セッションハイジャック | session_hijack | 1 |

専用カード スクリプト自動化（script_auto）、バックドア常駐（backdoor）、ログ改ざん消去（log_tamper）、手札同期バースト（packet_burst）、オーバーボルテージ（overvolt）、量子ショア暗号解読（quantum_decrypt）、経路切替（route_switch）、バッファ復元（buffer_restore）、帯域の前借り（burst_budget）、中継バッファ（checkpoint_buffer）、可変パケット（adaptive_packet）、退避プロトコル（fallback_protocol）、常駐Cronデーモン（cron_daemon）、常駐プロセス統括砲（daemon_orchestrator）、パイプライン連鎖（pipeline_loop）、Rootハイパーバイザ（root_hypervisor）、ロードバランサー（load_balancer）、設定同期（config_sync）、ジョブスケジューラ（job_scheduler）、マイクロサービス分割（microservice）、グレースフル停止（graceful_shutdown）、容量計画（capacity_plan）、ハイブリッドクラウド（hybrid_cloud）、フルスタック展開（full_stack）、バージョン管理（version_control）。

序盤はFW4枚で安定しやすい。中盤以降は攻撃と補助を循環、大技の保持、常駐蓄積のいずれにも伸びる。戦術を混ぜすぎると終盤の瞬間火力が不足する。攻撃・防御・継戦はいずれも中庸。

### レッドチーム（速攻連撃）（red_team）

最大HP **60**、基本帯域 **3**。速攻チェイン連撃・背水HP吸収・脆弱一点狙撃の3戦術で押し切る攻撃特化構成。毎ターン「次の攻撃+3」。 初期レリック 自動スクレイパー（auto_scraper）。初期ツール overclock。

| 初期カード | ID | 枚数 |
| --- | --- | --- |
| SSH辞書攻撃 | ssh_brute | 2 |
| 照準キュー | target_queue | 1 |
| ファジング連打 | fuzz_probe | 2 |
| SQLインジェクション | sql_injection | 1 |
| ファイアウォール | firewall | 2 |
| ポートスキャン | port_scan | 1 |
| 先制連射 | rapid_entry | 1 |

専用カード ゼロデイ攻撃（zero_day）、ファジング連打（fuzz_probe）、SSRF内部プロキシ侵入（ssrf_tunnel）、カーネルパニック誘発（kernel_panic）、自律ボットネット斉射（botnet_swarm）、自律AIエクスプロイト生成（ai_fuzzer）、先制連射（rapid_entry）、弱点照準（expose_route）、連撃フィニッシュ（chain_finisher）、照準キュー（target_queue）、交差射撃（crossfire）、突破の窓（breach_window）、限界過負荷クロック（blood_clock）、クリムゾン・サイフォン（crimson_siphon）、背水のリミットブレイク（desperate_breach）、精密レールガン狙撃（railgun_exploit）、緊急修復スクリプト（stim_script）、ポートノッキング（port_knock）、ペイロード投下（payload_drop）、オーバークロック打撃（overclock_strike）、ウォーダイヤリング（war_dialing）、クリティカル注入（crit_injection）、エクスプロイトキット（exploit_kit）、暴走デーモン（rampage_daemon）、過剰殺傷プロトコル（overkill_protocol）。

序盤から攻撃加算で押す。中盤は脆弱、連撃、低コスト行動を繋ぎ、終盤は狙撃やHP吸収を組み込む。FWと最大HPが比較的薄く、速攻が止まる再生・多段攻撃戦では消耗しやすい。攻撃高、防御低、継戦は吸収依存。

### ブルーチーム（重装甲反撃）（blue_team）

最大HP **65**、基本帯域 **3**。要塞FW砲・純反撃トラップ放電・状態異常制圧監査の3戦術を使い分ける防衛構成。毎ターン反撃3。 初期レリック 反撃デーモン（thorn_daemon）。初期ツール hotfix。

| 初期カード | ID | 枚数 |
| --- | --- | --- |
| ファイアウォール | firewall | 2 |
| 反射障壁 | mirror_wall | 1 |
| TLS1.3暗号防壁 | tls_shield | 1 |
| ハニーポット展開 | honeypot | 1 |
| FWカウンター衝撃波 | shield_slam | 1 |
| WAFルール適用 | waf_rule | 1 |
| ポートスキャン | port_scan | 1 |
| SSH辞書攻撃 | ssh_brute | 2 |

専用カード ハニーポット展開（honeypot）、SYNクッキー防御（syn_ack_shield）、反射型XSS（xss_reflect）、CSRF偽装要求（csrf_forge）、レートリミット制御（rate_limit）、FWカウンター衝撃波（shield_slam）、ランサム暗号ロック（ransom_lock）、冗長化クラスター防壁（fortress_double）、イージス防衛マトリクス（aegis_core）、反射障壁（mirror_wall）、防壁ランス（shield_lance）、隔離フィールド（isolation_field）、復旧防壁（recovery_wall）、反撃信号（counter_signal）、攻城装甲（siege_plate）、能動型ハニーネット（active_honeypot）、反撃エネルギー放電（counter_discharge）、ゼロトラスト制裁監査（zero_trust_audit）、センチネル制圧プロトコル（sentinel_protocol）、検疫ゾーン（quarantine_zone）、遅延ネット（tarpit_net）、デッドマンスイッチ（deadman_switch）、防諜カウンター（counter_intel）、ファランクス防壁（phalanx_wall）、エアギャップ隔離（air_gap）。

序盤はFWと反撃、手数を受ける間に盤面を作る。中盤・終盤はFW変換、反撃特化、状態対策が軸。FW崩壊やBEASTの防衛粉砕、攻撃しない敵では出力が落ちる。防御・継戦高、攻撃は変換札と敵行動に依存。

### ウイルス工作員（ウイルス＆妨害）（thermal_ops）

最大HP **58**、基本帯域 **3**。単体蓄積起爆・パンデミック指数増殖・寄生デバフ吸収の3戦術を操る技巧構成。毎ターン敵全体にウイルス+1。 初期レリック ウイルスコア（thermal_core）。初期ツール jammer_pulse。

| 初期カード | ID | 枚数 |
| --- | --- | --- |
| CPU熱暴走 | thermal_spike | 2 |
| サーマル起爆剤 | burn_detonate | 1 |
| DNSキャッシュ汚染 | dns_spoof | 1 |
| OSコマンド注入 | cmd_inject | 1 |
| ファイアウォール | firewall | 3 |
| 放熱器 | heat_sink | 1 |
| SSH辞書攻撃 | ssh_brute | 1 |

専用カード CPU熱暴走（thermal_spike）、サーマル起爆剤（burn_detonate）、サプライチェーン汚染（supply_chain）、放熱器（heat_sink）、蓄熱マーカー（ember_tag）、熱量吸引（thermal_siphon）、クロック霞（clock_haze）、熱交換回線（heat_exchange）、熱波前線（thermal_front）、ワーム一斉感染（worm_broadcast）、変異触媒ペイロード（mutation_catalyst）、寄生トロイの木馬（parasite_trojan）、ゼロデイ・パンデミック（zero_day_pandemic）、冷却ファン停止（fan_failure）、冷却ループ（coolant_loop）、放電ギャップ（spark_gap）、マルウェア検体（malware_sample）、耐熱シールド（heat_shield）、臨界熱（fever_pitch）、潜伏期間（incubation）、炉心溶融（meltdown_core）、排気ダクト（exhaust_vent）、フォークボム（fork_bomb）、熱暴走連鎖（thermal_runaway）、ウイルス研究所（virus_lab）。

序盤からウイルスを付け、FWを迂回。中盤は蓄積・拡散、終盤は即時発動・消費・デバフ防御を組む。低HPで速攻には弱く、BEASTのウイルス耐性や撃破前の敵行動に注意。継続火力高、即時火力は起爆札、防御は妨害に依存。

## 難易度とACT倍率

| Lv. | 敵HP | 攻撃倍率 | 攻撃加算 | プレイヤーHP | 初期ノイズ | 形態持ちHP | 形態持ち攻撃加算 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | 1 | 1 | 0 | 1 | 0 | 1 | 0 |
| 1 | 1.15 | 1 | 0 | 1 | 0 | 1 | 0 |
| 2 | 1.15 | 1.08 | 0 | 1 | 0 | 1 | 0 |
| 3 | 1.15 | 1.1 | 0 | 0.95 | 0 | 1 | 0 |
| 4 | 1.25 | 1.1 | 0 | 0.9 | 1 | 1 | 0 |
| 5 | 1.25 | 1.15 | 0 | 0.9 | 1 | 1.15 | 0 |

| ACT | HP倍率 | 攻撃倍率 |
| --- | --- | --- |
| 1 | 0.7 | 0.8 |
| 2 | 0.95 | 1 |
| 3 | 1.05 | 1.1 |
| 4 | 1 | 1 |

HPは元HP×ACT倍率を丸め、高難度倍率をかけて再度丸める。追加ボス倍率の対象はマス区分ではなく phase2 を持つ定義なので、一部の強敵にもかかる。攻撃は元攻撃×ACT倍率×難度倍率を丸め、強化と難度加算を加え、ジャム倍率をかけて切り捨て。連撃の場合、高難度加算は段数で按分して切り上げ（現テーブルでは0）。FW・状態異常・報酬率への共通難易度倍率はなく、回復割合の絶対値は最大HP低下の影響を受ける。BEASTは専用式。

| Lv. | ACT1 スキャナーHP／初手 | ACT2 門番代理HP／初手 | ACT3 OMEGA HP／初手 | ACT4 BEAST HP／初手 |
| --- | --- | --- | --- | --- |
| 0 | 29 / 6×1 | 131 / {"type":"blockAttack","block":25,"amount":11} | 386 / 26×1 | 1200 / 12×2 |
| 1 | 33 / 6×1 | 151 / {"type":"blockAttack","block":25,"amount":11} | 444 / 26×1 | 1250 / 12×2 |
| 2 | 33 / 6×1 | 151 / {"type":"blockAttack","block":25,"amount":12} | 444 / 29×1 | 1300 / 13×2 |
| 3 | 33 / 6×1 | 151 / {"type":"blockAttack","block":25,"amount":12} | 444 / 29×1 | 1350 / 13×2 |
| 4 | 36 / 6×1 | 164 / {"type":"blockAttack","block":25,"amount":12} | 483 / 29×1 | 1400 / 14×2 |
| 5 | 36 / 6×1 | 164 / {"type":"blockAttack","block":25,"amount":13} | 555 / 30×1 | 1450 / 14×2 |

## マップと攻略進行

ACT 1〜3は各16階、ACT 4は固定のBEAST戦1階。各ACTで7列・5経路をシードから生成。7階は闇市、11階は宝箱、15階は休憩、16階はボス。下表の値はノード種別の重み。親のルートによる候補除外およびクイズ保証後に再正規化するため、画面上の頻度やプレイヤーの選択率とは異なる。休憩・強敵の連続と通常戦3連続を抑制する。同一敵IDの連続遭遇を直接禁止する処理はない。各候補編成とボス候補は対応プール内で等確率の抽選。

### ACT 1

| 階 | 固定または重み | クイズ |
| --- | --- | --- |
| 1 | start | — |
| 2 | {"battle":70,"event":30} | vuln_check |
| 3 | {"battle":55,"event":25,"mystery":20} | vuln_check |
| 4 | {"battle":55,"event":25,"mystery":20} | vuln_check |
| 5 | {"battle":45,"event":15,"mystery":15,"elite":12,"rest":13} | vuln_check |
| 6 | {"battle":45,"event":15,"mystery":15,"elite":12,"rest":13} | vuln_check |
| 7 | shop | — |
| 8 | {"battle":45,"event":16,"mystery":19,"elite":20} | patch |
| 9 | {"battle":42,"event":14,"mystery":14,"elite":16,"rest":14} | patch |
| 10 | {"battle":42,"event":14,"mystery":14,"elite":16,"rest":14} | patch |
| 11 | cache | — |
| 12 | {"battle":42,"event":14,"mystery":16,"elite":16,"rest":12} | patch |
| 13 | {"battle":40,"event":14,"mystery":18,"elite":16,"rest":12} | patch |
| 14 | {"battle":42,"event":16,"mystery":22,"elite":20} | patch |
| 15 | rest | — |
| 16 | boss | — |

### ACT 2

| 階 | 固定または重み | クイズ |
| --- | --- | --- |
| 1 | start | — |
| 2 | {"battle":70,"event":30} | vuln_check |
| 3 | {"battle":55,"event":25,"mystery":20} | vuln_check |
| 4 | {"battle":55,"event":25,"mystery":20} | vuln_check |
| 5 | {"battle":45,"event":15,"mystery":19,"elite":22,"rest":13} | vuln_check |
| 6 | {"battle":45,"event":15,"mystery":19,"elite":22,"rest":13} | vuln_check |
| 7 | shop | — |
| 8 | {"battle":45,"event":16,"mystery":19,"elite":22} | patch |
| 9 | {"battle":42,"event":14,"mystery":19,"elite":22,"rest":14} | patch |
| 10 | {"battle":42,"event":14,"mystery":19,"elite":22,"rest":14} | patch |
| 11 | cache | — |
| 12 | {"battle":42,"event":14,"mystery":19,"elite":22,"rest":12} | patch |
| 13 | {"battle":40,"event":14,"mystery":19,"elite":22,"rest":12} | patch |
| 14 | {"battle":42,"event":16,"mystery":19,"elite":22} | patch |
| 15 | rest | — |
| 16 | boss | — |

### ACT 3

| 階 | 固定または重み | クイズ |
| --- | --- | --- |
| 1 | start | — |
| 2 | {"battle":70,"event":30} | vuln_check |
| 3 | {"battle":55,"event":25,"mystery":20} | vuln_check |
| 4 | {"battle":55,"event":25,"mystery":20} | vuln_check |
| 5 | {"battle":45,"event":15,"mystery":19,"elite":22,"rest":13} | vuln_check |
| 6 | {"battle":45,"event":15,"mystery":19,"elite":22,"rest":13} | vuln_check |
| 7 | shop | — |
| 8 | {"battle":45,"event":16,"mystery":19,"elite":22} | patch |
| 9 | {"battle":42,"event":14,"mystery":19,"elite":22,"rest":14} | patch |
| 10 | {"battle":42,"event":14,"mystery":19,"elite":22,"rest":14} | patch |
| 11 | cache | — |
| 12 | {"battle":42,"event":14,"mystery":19,"elite":22,"rest":12} | patch |
| 13 | {"battle":40,"event":14,"mystery":19,"elite":22,"rest":12} | patch |
| 14 | {"battle":42,"event":16,"mystery":19,"elite":22} | patch |
| 15 | rest | — |
| 16 | boss | — |

ACT 1突破後はECHO、ACT 2突破後はGENESISの選択を経て次のマップへ。デッキ、レリック、コインなどを継承し、ECHO・GENESIS到達時にHPを全回復し、その後の権限選択で最大HPが動く場合がある。ACT 3クリアで通常作戦完了、希望すればHPを満タンにしてACT 4へ。ACT 4の敗北でもACT 3の完了を保持する。

## 報酬と経済

| 項目 | 現行処理 |
| --- | --- |
| 通常戦 | 候補3枚からカード1枚またはスキップ、選んだカードにXP+2。撃破敵1体ごとに20%で解析コイン1枚。勝利時に最大HPの10%切り捨て回復 |
| 強敵 | レア確定枠1＋一般候補2、XP+4、コイン1枚確定。ACT 3では未所持の汎用レリックも付与。改造の提示判定25% |
| ACT 1・2ボス | レア確定枠1＋一般候補2、XP+4。通常のコイン落下や戦闘勝利の基礎回復なし。次ACTで移行特典あり |
| ACT 3最終ボス／ACT 4 | ラン結果を確定。通常のカード・経験値カード選択、コイン報酬なし |
| 闇市 | HP+12が1枚、ツール1枚、カード削除2枚、購入／同レア変換2枚（どちらか1回）、レリック3枚、改造2枚 |
| 休憩 | 最大HPの35%回復、カード1枚を次の段階へ強化、または削除の選択 |
| DATA CACHE | 未所持の汎用レリック1個。候補なしならコイン+1。分岐抽選はコイン10%、ツール次の7ポイント、レア札次の4ポイント。所持枠と条件で変動 |
| クイズ | 最大3問。第1問の正解は選択したカードへのXP、第2問は回復・カード追加・削除から選択、第3問はレリック・レア札。脆弱性診断の不正解はHP−5、パッチでは基本ペナルティなし。事前調査は1コイン |
| ハプニング | 未遭遇優先。ACTと終盤候補、改造ラボの条件でプールが変化。個別効果は下表 |

通常の汎用レリックは未所持のみ。レア度別の重みは5／3／1（未分類は5）。カードはレア度50／35／15から先に選び、レア度内では均等・重複なし。候補がある場合、2枚以上の提示では専用札を最低1枚入れる。完全解析は候補+1。初期コイン2枚。取得・支出にはコインマイナー、データ収集器、進化触媒などの個別補正がある。

強敵の固定コイン増分は、通常戦の敵1〜3体を基準にすれば、補正前期待値で0.4〜0.8枚。主な見返りは確定レア、選択1枚への追加XP+2、ACT 3のレリック。勝利時の基礎回復率は通常戦と同じなので、長期戦で増えた被害は別途見積もる必要がある。

| イベントID | 名称 | 選択肢 |
| --- | --- | --- |
| forbidden_vault | 禁断のデータ保管庫 | 装備を回収 未所持の希少レリック1個。代償は「メモリリーク」。手札にあると次ターンの帯域−1。 ／ 端末だけ調べる 解析コイン1枚。 ／ 立ち去る 何も変更しない。 |
| tainted_compiler | 汚染されたコンパイラー | コードを入手 高速処理でカードを1枚改造可能。代償は「監視タグ」。手札にある間、攻撃カードの直接ダメージ−2。 ／ 安全に抽出 2コインで高速処理を1回使用可能。 ／ 立ち去る 何も変更しない。 |
| quarantine_sector | 隔離領域 | 回線を使う HP−6で先頭の呪いを1枚除去。 ／ 専用回線を使う 2コインで先頭の呪いを1枚除去。 ／ 立ち去る 何も変更しない。 |
| lost_admin | 失われた管理者権限 | 管理資材を引き継ぐ 最大HP−6と引き換えに未所持の希少レリック1個。 ／ 手順を学ぶ 先頭の成長可能なカードにXP+2。 ／ 立ち去る 何も変更しない。 |
| infected_terminal | 感染端末 | カードを完全復元 レアカード1枚。代償は「感染ファイル」。手札にあるとターン終了時にノイズ1枚を捨て札へ追加。 ／ 安全な領域を回収 解析コイン1枚。 ／ 立ち去る 何も変更しない。 |
| final_backup_sector | 最終バックアップ領域 | 回線を復元 HP+18。 ／ 呪いを隔離 先頭の呪いを1枚除去。 ／ カードを復元 先頭の成長可能なカードにXP+2。 ／ 立ち去る 何も変更しない。 |
| malicious_deal | 悪意のある取引 | 契約を受諾 解析コイン4枚。代償は「バックドア」。手札にあるとターン終了時にHP−2。 ／ 浄化パッチを回収 ツール1個。 ／ 立ち去る 何も変更しない。 |
| zero_resonance | 零域の残響 | 記録を解放 レアカード1枚と解析コイン2枚。代償は「データ破壊」。手札にあるとターン終了時にHP−4。 ／ 部分的に復元 先頭の成長可能なカードにXP+2。 ／ 立ち去る 何も変更しない。 |
| injection_lab | 隔離コンパイラー | 端末を調べる 改造プログラムを確認する。 |
| echo_quarantine | 隔離区画の分岐 | 保守端末を利用 HPを最大12回復。 ／ 区画を封鎖 解析コイン2枚。 |
| echo_archive | 残響アーカイブ | カードを復元 HPを最大8支払い、入手可能なカードを1枚獲得。 ／ 立ち去る 回線耐久を消費しない。 |
| echo_exchange | 深層の修理交換所 | 回線を修復 解析コイン1枚でHPを最大18回復。 ／ 温存する 解析コインを消費しない。 |
| dark_zero_day | 闇ブローカーのゼロデイ取引 | HP −12 を払って取引する レアカード1枚をデッキに追加＋解析コイン +1（HPは最低1残る）。 ／ 通信ログだけ抜き取って撤収する ノーダメージで解析コイン +1 を獲得。 |
| overclock_terminal | 違法オーバークロック端末 | HP −8 を覚悟で常駐装備を抽出する 未所持の常駐装備（レリック）をランダムで1つ獲得（全所持時は解析コイン+2）。 ／ 冷却回路だけ流用して修復する 安全に HP を +8 回復する。 |
| corrupted_forge | 暴走した自動最適化サーバー | HP −10 でカード1枚を強制 Lv.3 進化させる 未進化のカード1枚を一気に Lv.3 進化待ちにする（進化先をすぐ選べる）。 ／ 解析コイン 1枚を使って安全にチューニング ノーダメージで未最大カード1枚に EXP +3 を付与。 ／ 危険なので接続を切る 何もせず次のマスへ進む。 |
| abandoned_cache | 放棄された緊急キャッシュ | 緊急ツールと解析コインを回収する 緊急ツールが2個未満なら1個獲得＋解析コイン +1。 ／ 学習データを主力カードへ注入する デッキ内のカード1枚に EXP +3 を付与する。 |
| shadow_relay | 裏ルートの暗号中継機 | HP −6 で高価値キャッシュを強制取得する レアカード1枚と解析コイン +2 を獲得（HPは最低1残る）。 ／ 中継回線だけ保守して回復する 安全に HP を +10 回復する。 |
| purge_sandbox | 隔離サンドボックス | HP −6 で不要なカード1枚を自動パージする 呪いがあれば優先除去、なければ初期・コモンカード1枚をデッキから削除（HPは最低1残る）。 ／ 解析ログだけ安全に回収する 育成可能なカード1枚に EXP +2 と解析コイン +1 を獲得。 |
| emergency_bunker | 緊急退避バンカー | 応急整備で回線耐久を回復する 安全に HP を +14 回復する。 ／ 緊急ツールと予備コインを補充する ツール枠に空きがあればランダムな緊急ツール1個＋解析コイン +1（満杯なら解析コイン +2）。 ／ HP −8 で実戦負荷テストを実行する 育成可能なカード最大2枚に EXP +2 ずつ付与（HPは最低1残る）。 |

## 定義と実装の確認先

初期補給は3候補から1件。消費ツールの所持上限は基本2、予備ツールケースで+1。ツールは戦闘中の使用で消費し、戦闘後は未使用分を継承する。個別定義は `frontend/src/game/deckbattle/tools.ts`。カード効果の表示と実行値に差が疑われる場合は `CardEffect` の配列と `applyEffect` を優先する。
