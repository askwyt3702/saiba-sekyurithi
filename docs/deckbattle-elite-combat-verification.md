# Phase 4 固定デッキ戦闘試験

基準は feature/deckbattle-foundation / 072aa27 とPhase 1〜3を含む作業ツリー。参照は act1Elites.ts、act2Elites.ts、act3Elites.ts、enemies.ts、battle.ts、map.ts、roguelike.ts。通しランは balance-audit.mjs、固定戦は balance-phase4-fixed.mjs。

Phase 3最終条件の成績からチーム・難易度ごとに最高到達の実ランを最大2件再実行し、ACT進入、5〜6階、8〜10階、12〜14階のデッキ、カードID・進化・改造、所持レリック、ツール、残HPを採取。欠損は直前帯の実デッキ、それもなければ初期構成で代用。強い到達例を選ぶため、平均的な人間ランとは異なる。実出現前の階層で試したケースは補助試験。

| ACT | 実ルート | 前段の実ルート | 初期構成で代用 | 固定戦 |
| --- | --- | --- | --- | --- |
| 1 | 96 | 0 | 0 | 3456 |
| 2 | 96 | 0 | 0 | 2688 |
| 3 | 96 | 0 | 0 | 3072 |

基準・候補で同一デッキ、HP、レリック、編成、難易度、戦闘乱数。各帯で攻撃優先、防御優先、固有対処、チームの戦術を重視する方針の4種類を比較。固有対処は罠、反射、装甲、照準、耐性、汚染の一部を評価するヒューリスティック。編成ごとの最適解探索は含まない。

| 敵 | 攻撃優先 戦闘／勝率／HP差 | 固有対処 戦闘／勝率／HP差 | 防御 勝率 | チーム戦術 勝率 |
| --- | --- | --- | --- | --- |
| zero_trust_gate | 192／99.0%／13.92 | 192／99.5%／10.67 | 99.0% | 99.0% |
| overdrive | 96／99.0%／10.64 | 96／100.0%／9.46 | 100.0% | 100.0% |
| trapper | 96／100.0%／6.93 | 96／100.0%／5.69 | 100.0% | 100.0% |
| breaker | 96／100.0%／14.22 | 96／100.0%／9.14 | 100.0% | 100.0% |
| hive | 96／100.0%／14.45 | 96／100.0%／12.90 | 100.0% | 100.0% |
| guardian_proxy | 96／99.0%／9.77 | 96／99.0%／7.38 | 97.9% | 99.0% |
| mirror_daemon | 96／97.9%／16.68 | 96／96.9%／14.84 | 99.0% | 96.9% |
| reflector | 96／99.0%／12.20 | 96／99.0%／9.93 | 99.0% | 99.0% |
| parasite | 96／99.0%／10.39 | 96／99.0%／8.55 | 99.0% | 99.0% |
| chronos | 96／100.0%／5.90 | 96／100.0%／5.70 | 100.0% | 100.0% |
| replicator | 96／99.0%／10.73 | 96／99.0%／8.14 | 99.0% | 99.0% |
| timekeeper | 96／100.0%／10.93 | 96／100.0%／9.65 | 100.0% | 100.0% |
| archive_guardian | 96／96.9%／23.42 | 96／94.8%／20.73 | 96.9% | 94.8% |
| pandemic | 96／100.0%／13.77 | 96／100.0%／13.29 | 100.0% | 100.0% |
| adapt | 96／100.0%／12.01 | 96／100.0%／9.56 | 100.0% | 100.0% |
| judgement | 96／100.0%／15.75 | 96／100.0%／13.13 | 100.0% | 100.0% |
| null_overseer | 96／100.0%／11.15 | 96／100.0%／9.22 | 100.0% | 100.0% |
| phoenix | 96／99.0%／16.94 | 96／100.0%／15.74 | 99.0% | 100.0% |

固有対処の組では戦闘手順全体が変わるため、勝率差を単一ギミックの効果とは断定できない。

## チーム・進入帯別の結果

各セルは固定戦の勝率と平均HP損失。進入帯は採取したデッキの成長段階を表し、その敵の出現範囲は調整ログを参照。

| 敵 | 標準 | レッド | ブルー | ウイルス | ACT進入 | 5〜6階 | 8〜10階 | 12〜14階 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| zero_trust_gate | 100.0%／7.72 | 100.0%／8.41 | 96.4%／16.32 | 100.0%／13.09 | 100.0%／16.39 | 100.0%／10.05 | 98.3%／11.18 | 99.3%／10.36 |
| overdrive | 100.0%／7.23 | 100.0%／10.20 | 99.0%／11.10 | 100.0%／9.15 | 100.0%／13.53 | 100.0%／9.86 | 99.0%／9.71 | 100.0%／4.57 |
| trapper | 100.0%／3.41 | 100.0%／6.65 | 100.0%／4.67 | 100.0%／6.84 | 100.0%／8.74 | 100.0%／6.42 | 100.0%／4.99 | 100.0%／1.42 |
| breaker | 100.0%／7.42 | 100.0%／8.07 | 100.0%／15.02 | 100.0%／10.42 | 100.0%／16.14 | 100.0%／10.93 | 100.0%／8.25 | 100.0%／5.61 |
| hive | 100.0%／4.24 | 100.0%／16.11 | 100.0%／9.94 | 100.0%／18.10 | 100.0%／19.30 | 100.0%／13.46 | 100.0%／8.05 | 100.0%／7.58 |
| guardian_proxy | 94.8%／12.84 | 100.0%／6.81 | 100.0%／6.02 | 100.0%／5.89 | 94.8%／12.44 | 100.0%／9.08 | 100.0%／6.39 | 100.0%／3.66 |
| mirror_daemon | 93.8%／14.49 | 96.9%／19.89 | 100.0%／4.01 | 100.0%／21.79 | 95.8%／19.42 | 97.9%／16.15 | 96.9%／14.82 | 100.0%／9.79 |
| reflector | 95.8%／12.50 | 100.0%／17.20 | 100.0%／3.45 | 100.0%／8.15 | 99.0%／16.28 | 96.9%／11.18 | 100.0%／7.95 | 100.0%／5.89 |
| parasite | 95.8%／10.84 | 100.0%／11.09 | 100.0%／3.04 | 100.0%／10.54 | 97.9%／11.90 | 97.9%／9.71 | 100.0%／8.67 | 100.0%／5.25 |
| chronos | 100.0%／7.72 | 100.0%／10.17 | 100.0%／1.11 | 100.0%／2.56 | 100.0%／4.40 | 100.0%／7.36 | 100.0%／5.80 | 100.0%／4.00 |
| replicator | 95.8%／11.98 | 100.0%／12.05 | 100.0%／5.97 | 100.0%／5.33 | 95.8%／11.04 | 100.0%／10.36 | 100.0%／8.21 | 100.0%／5.72 |
| timekeeper | 100.0%／12.55 | 100.0%／11.38 | 100.0%／5.21 | 100.0%／8.56 | 100.0%／11.16 | 100.0%／11.35 | 100.0%／7.53 | 100.0%／7.66 |
| archive_guardian | 96.9%／20.18 | 100.0%／21.28 | 86.5%／22.74 | 100.0%／22.44 | 94.8%／24.48 | 88.5%／30.42 | 100.0%／17.40 | 100.0%／14.34 |
| pandemic | 100.0%／15.58 | 100.0%／11.21 | 100.0%／18.34 | 100.0%／9.99 | 100.0%／15.92 | 100.0%／15.46 | 100.0%／12.53 | 100.0%／11.22 |
| adapt | 100.0%／12.14 | 100.0%／12.60 | 100.0%／4.69 | 100.0%／9.65 | 100.0%／11.78 | 100.0%／14.05 | 100.0%／6.68 | 100.0%／6.56 |
| judgement | 100.0%／15.66 | 100.0%／14.75 | 100.0%／10.85 | 100.0%／12.45 | 100.0%／16.35 | 100.0%／17.66 | 100.0%／10.18 | 100.0%／9.52 |
| null_overseer | 100.0%／10.53 | 100.0%／12.92 | 100.0%／4.24 | 100.0%／10.30 | 100.0%／8.95 | 100.0%／12.15 | 100.0%／7.44 | 100.0%／9.46 |
| phoenix | 99.0%／15.55 | 100.0%／20.81 | 100.0%／9.46 | 99.0%／15.40 | 99.0%／15.18 | 99.0%／23.99 | 100.0%／12.28 | 100.0%／9.77 |

## 観測した予告と変動幅

Lv.0／Lv.5の固定戦で観測した予告。攻撃値は多段を合算し、敵強化・ジャミング・領域込みの範囲を記載。FW欄は予告に載る直接FW。特殊な吸収・加算・護衛への付与などは調整ログ参照。現行の大技と個別対応は同ログに記載。

### zero_trust_gate

| 予告名 | Lv.0 ダメージ／FW | Lv.5 ダメージ／FW |
| --- | --- | --- |
| アクセス拒否 | 5〜8／24 | 6〜9／24 |
| 権限検査 | 0／0 | 0／0 |
| 不正接続排除 | 11〜17／0 | 13〜19／0 |
| 多層認証 | 0／16 | 0／16 |
| セッション遮断 | 7〜10／0 | 8〜12／0 |
| 認証再構築 · 脆弱2 | 0／0 | 0／0 |

### overdrive

| 予告名 | Lv.0 ダメージ／FW | Lv.5 ダメージ／FW |
| --- | --- | --- |
| 高速打撃 | 6〜10／0 | 8〜12／0 |
| 加速演算 | 6／0 | 4〜7／0 |
| 突進連撃 | 9〜15／0 | 12〜18／0 |
| 限界駆動 | 0／0 | 0／0 |
| オーバードライブ | 16〜24／0 | 16〜28／0 |
| 強制冷却 · 自傷8 / 脆弱2 | 0／0 | 0／0 |

### trapper

| 予告名 | Lv.0 ダメージ／FW | Lv.5 ダメージ／FW |
| --- | --- | --- |
| 防衛捕縛 | 0／0 | 0／0 |
| 電磁射撃 | 7〜11／0 | 9〜13／0 |
| 攻撃捕縛 | 0／0 | 0／0 |
| 拘束放電 | 10〜15／0 | 11〜17／0 |
| 罠再構築 | 0／8 | 0／8 |
| 演算捕縛 | 0／0 | 0／0 |

### breaker

| 予告名 | Lv.0 ダメージ／FW | Lv.5 ダメージ／FW |
| --- | --- | --- |
| 装甲打撃 | 8〜12／0 | 9〜14／0 |
| 防壁展開 | 0／12 | 0／12 |
| 破砕拳 | 11〜16／0 | 12〜18／0 |
| 装甲補修 +10 | 0／0 | 0／0 |
| リミットブレイク | 22／0 | 26／0 |
| 緊急排熱 · 脆弱1 | 0／0 | 0／0 |

### hive

| 予告名 | Lv.0 ダメージ／FW | Lv.5 ダメージ／FW |
| --- | --- | --- |
| 指揮射撃 | 5〜8／0 | 6〜9／0 |
| 同期攻撃 | 4〜12／0 | 7〜14／0 |
| 修復命令 · 各HP +5 | 0／0 | 0／0 |
| 集中砲火 | 7〜18／0 | 8〜21／0 |
| ドローン再起動 | 0／0 | 0／0 |
| 護衛指令 · 各FW +6 | 0／0 | 0／0 |

### guardian_proxy

| 予告名 | Lv.0 ダメージ／FW | Lv.5 ダメージ／FW |
| --- | --- | --- |
| 防衛打撃 | 7〜11／25 | 9〜13／25 |
| 完全防衛 | 0／20 | 0／20 |
| 攻勢移行 · FW解除 | 7〜10／0 | 8〜12／0 |
| 重装砲撃 | 19〜28／0 | 22〜32／0 |
| 連続制圧 | 18〜27／0 | 21〜30／0 |
| 防衛再構築 | 0／12 | 0／12 |

### mirror_daemon

| 予告名 | Lv.0 ダメージ／FW | Lv.5 ダメージ／FW |
| --- | --- | --- |
| 演算模倣 | 8／0 | 9〜14／0 |
| ミラー連撃 | 18〜26／0 | 20〜30／0 |
| 解析障壁 | 0／14 | 0／14 |
| 攻撃模倣 | 15〜22／0 | 17〜25／0 |
| 模倣過負荷 · 脆弱1T | 15〜24／0 | 18〜27／0 |
| 再解析 | 0／0 | 0／0 |
| 防御模倣 | 5〜8／20 | 6〜9／20 |

### reflector

| 予告名 | Lv.0 ダメージ／FW | Lv.5 ダメージ／FW |
| --- | --- | --- |
| プリズム射撃 | 11〜16／0 | 12〜18／0 |
| 反射障壁展開 | 0／12 | 0／12 |
| 反転光線 | 15〜22／0 | 17〜25／0 |
| 光子防衛 | 0／18 | 0／18 |
| スペクトルバースト | 15〜24／0 | 18〜27／0 |
| 障壁再調整 · 脆弱2T | 0／0 | 0／0 |

### parasite

| 予告名 | Lv.0 ダメージ／FW | Lv.5 ダメージ／FW |
| --- | --- | --- |
| 寄生触手 | 9〜14／0 | 11〜16／0 |
| 防壁吸収 · 最大FW6 | 5〜8／0 | 6〜9／0 |
| ドレインバイト · 最大HP+4 | 12〜18／0 | 14〜21／0 |
| エネルギーバースト | 19〜28／0 | 21〜32／0 |
| 寄生体排出 · 脆弱2T | 0／0 | 0／0 |
| 寄生増殖 | —／— | 0／6 |

### chronos

| 予告名 | Lv.0 ダメージ／FW | Lv.5 ダメージ／FW |
| --- | --- | --- |
| 時空射撃 | 11〜16／0 | 12〜18／0 |
| 時限演算開始 · 3T / 安定度30 | 0／0 | 0／0 |
| 演算障害 · 脆弱2T | 0／0 | 0／0 |
| 時間圧縮 | 8〜14／0 | 10〜16／0 |
| 演算防衛 | 0／12 | 0／12 |
| 時限崩壊 | 25／0 | —／— |
| 時間再同期 | 0／0 | —／— |

### replicator

| 予告名 | Lv.0 ダメージ／FW | Lv.5 ダメージ／FW |
| --- | --- | --- |
| データブレード | 11〜19／0 | 14〜22／0 |
| 自己複製 | 0／0 | 0／0 |
| 同時演算 | 7〜14／0 | 8〜21／0 |
| 再統合 · REPLICA 2（HP+3） | 0／0 | 0／0 |
| コピーバースト | 15〜30／0 | 18〜39／0 |
| 再統合 · REPLICA 2（HP+12） | 0／0 | 0／0 |
| 再統合 · REPLICA 2（HP+1） | 0／0 | 0／0 |
| 再統合 · REPLICA 2（HP+0） | 0／0 | 0／0 |
| 再統合 · REPLICA 2（HP+4） | 0／0 | 0／0 |
| 再統合 · REPLICA 2（HP+5） | 0／0 | 0／0 |
| 再統合 · REPLICA 1（HP+12） | 0／0 | —／— |
| データ欠損 · 脆弱1T | 0／0 | 0／0 |
| 再統合 · REPLICA 3（HP+0） | 0／0 | —／— |
| 再統合 · REPLICA 1（HP+9） | 0／0 | —／— |
| 再統合 · REPLICA 1（HP+1） | 0／0 | 0／0 |
| 再統合 · REPLICA 3（HP+9） | 0／0 | 0／0 |
| 再統合 · REPLICA 1（HP+3） | 0／0 | 0／0 |
| 再統合 · REPLICA 3（HP+1） | 0／0 | —／— |
| 再統合 · REPLICA 1（HP+10） | 0／0 | 0／0 |
| 再統合 · REPLICA 2（HP+11） | —／— | 0／0 |
| 再統合 · REPLICA 3（HP+12） | —／— | 0／0 |
| 複製障壁 · 分身FW4 | —／— | 0／10 |
| 再統合 · REPLICA 1（HP+7） | —／— | 0／0 |
| 再統合 · REPLICA 1（HP+6） | —／— | 0／0 |
| 再統合 · REPLICA 2（HP+9） | —／— | 0／0 |
| 再統合 · REPLICA 3（HP+8） | —／— | 0／0 |
| 再統合 · REPLICA 3（HP+10） | —／— | 0／0 |

### timekeeper

| 予告名 | Lv.0 ダメージ／FW | Lv.5 ダメージ／FW |
| --- | --- | --- |
| 時間監視 | 12〜20／0 | 14〜23／0 |
| 過負荷命令 | 0／0 | 0／0 |
| 時間防壁 | 16〜24／14 | 19〜30／14 |
| 時間断絶 | 21〜30／0 | 21〜33／0 |
| 行動監査 | 9〜14／0 | 11〜16／0 |
| 時間再調整 · 脆弱2T | 0／0 | 0／0 |
| 行動監査 · 攻撃+2 | 9／0 | 11〜16／0 |

### archive_guardian

| 予告名 | Lv.0 ダメージ／FW | Lv.5 ダメージ／FW |
| --- | --- | --- |
| 記録防壁 | 7〜13／25 | 9〜14／25 |
| 防衛射撃 | 20〜30／0 | 23〜34／0 |
| 多層保護 | 0／24 | 0／24 |
| 記録修復 · 護衛HP+6 | 0／0 | 0／0 |
| 排除命令 | 15〜27／0 | 18〜30／0 |
| 記録抹消連撃 | 20〜32／0 | 22〜36／0 |
| 緊急防壁 | 11〜18／19 | 14〜21／19 |
| 最終防衛砲 | 23〜34／0 | 27〜40／0 |
| 記録解放 · 脆弱2T | 0／0 | 0／0 |
| 強制排除 | 18〜27／0 | 21〜33／0 |
| 護衛同期 · 各FW+8 | 0／0 | 0／0 |

### pandemic

| 予告名 | Lv.0 ダメージ／FW | Lv.5 ダメージ／FW |
| --- | --- | --- |
| 侵食散布 | 0／0 | 0／0 |
| 汚染生成 · 捨て札に汚染2 | 0／0 | 0／0 |
| 感染打撃 | 17〜25／0 | 20〜29／0 |
| 強制感染 · 手札に汚染2 | 0／0 | 0／0 |
| 感染連撃 | 18〜28／0 | 22〜32／0 |
| 感染阻害 | 7〜10／0 | 7〜11／0 |
| パンデミック | 16〜32／0 | 25〜37／0 |
| 感染体崩壊 · 感染解除 / 脆弱2T | 0／0 | 0／0 |
| 感染防壁 | 0／12〜14 | 0／12〜14 |
| 感染波 | 11〜18／0 | 14〜21／0 |
| 強制感染 · 手札に汚染1 | 0／0 | —／— |

### adapt

| 予告名 | Lv.0 ダメージ／FW | Lv.5 ダメージ／FW |
| --- | --- | --- |
| 解析打撃 | 15〜22／0 | 17〜25／0 |
| 適応解析 · 直接耐性 | 0／14 | 0／14 |
| 進化連撃 | 18〜27／0 | 21〜30／0 |
| 反応最適化 | 8〜12／18 | 9〜14／18 |
| 適応破砕 | 22〜32／0 | 25〜37／0 |
| 構造再編 · 脆弱2T | 0／0 | 0／0 |
| 適応解析 · 貫通耐性 | 0／14 | 0／14 |
| 適応解析 · 反撃耐性 | 0／14 | 0／14 |
| 適応解析 · ウイルス耐性 | 0／14 | 0／14 |

### judgement

| 予告名 | Lv.0 ダメージ／FW | Lv.5 ダメージ／FW |
| --- | --- | --- |
| 執行砲撃 · 審判+20 | 16〜24／0 | 19〜28／0 |
| 審判充填 · 審判+35 | 0／20 | 0／20 |
| 制圧連射 · 審判+20 | 21〜30／0 | 21〜33／0 |
| 最終照準 · 審判+25 | 8〜12／0 | 9〜14／0 |
| 終極審判 | 29〜47／0 | 25〜57／0 |
| 炉心冷却 · 自傷12 / 脆弱2T | 0／0 | 0／0 |

### null_overseer

| 予告名 | Lv.0 ダメージ／FW | Lv.5 ダメージ／FW |
| --- | --- | --- |
| 零域展開 · 圧縮 | 0／12 | 0／12 |
| 空間断裂 | 18〜26／0 | 21〜30／0 |
| 法則反転 · 逆流 | 9〜14／0 | 11〜16／0 |
| 零式連撃 | 15〜24／0 | 18〜27／0 |
| 時空停滞 | 0／16 | 0／16 |
| 領域崩壊 · 解放 | 15〜22／0 | 17〜25／0 |

### phoenix

| 予告名 | Lv.0 ダメージ／FW | Lv.5 ダメージ／FW |
| --- | --- | --- |
| フレアショット | 14〜20／0 | 16〜23／0 |
| 再生障壁 | 0／20 | 0／20 |
| 熱線連射 | 15〜24／0 | 18〜27／0 |
| 自己修復 · HP+8 | 0／0 | 0／0 |
| フレイムバースト | 19〜28／0 | 22〜32／0 |
| 紅蓮突撃 | 16〜26／0 | 19〜30／0 |
| 不死鳥連撃 | 16〜36／0 | 20〜40／0 |
| 燃焼加速 | 11〜18／0 | 12〜20／0 |
| 終焉の翼 | 23〜24／0 | 28〜42／0 |

## 固有指標

| 敵 | 大技戦 | 大技FW吸収平均 | 中断観測 | 装甲破壊 | 罠発動／設置 | 反射量平均 | 吸収推定平均 | 護衛先落ち | 分身最大 | 復活後平均T | 汚染生成平均 | 領域観測 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| zero_trust_gate | 608 | 13.91 | 0 | 0 | 0／0 | 0.00 | 0.00 | 377 | 0 | — | 0.00 | — |
| overdrive | 169 | 17.16 | 0 | 0 | 0／0 | 0.00 | 0.00 | 0 | 0 | — | 0.00 | — |
| trapper | 189 | 14.69 | 0 | 0 | 469／1598 | 0.00 | 0.00 | 0 | 0 | — | 0.00 | — |
| breaker | 186 | 17.74 | 0 | 384 | 0／0 | 0.00 | 0.00 | 0 | 0 | — | 0.00 | — |
| hive | 297 | 15.01 | 0 | 0 | 0／0 | 0.00 | 0.00 | 358 | 0 | — | 0.00 | — |
| guardian_proxy | 205 | 30.00 | 0 | 0 | 0／0 | 0.00 | 0.00 | 0 | 0 | — | 0.00 | — |
| mirror_daemon | 168 | 19.68 | 0 | 0 | 0／0 | 0.00 | 0.00 | 0 | 0 | — | 0.00 | — |
| reflector | 193 | 20.54 | 0 | 0 | 0／0 | 2.21 | 0.00 | 0 | 0 | — | 0.00 | — |
| parasite | 165 | 22.21 | 0 | 0 | 0／0 | 0.00 | 8.58 | 0 | 0 | — | 0.00 | — |
| chronos | 8 | 22.38 | 228 | 0 | 0／0 | 0.00 | 0.00 | 0 | 0 | — | 0.00 | — |
| replicator | 163 | 28.21 | 0 | 0 | 0／0 | 0.00 | 0.00 | 241 | 3 | — | 0.00 | — |
| timekeeper | 171 | 26.03 | 0 | 0 | 0／0 | 0.00 | 0.00 | 0 | 0 | — | 0.00 | — |
| archive_guardian | 173 | 29.84 | 0 | 0 | 0／0 | 0.00 | 0.00 | 383 | 0 | — | 0.00 | — |
| pandemic | 136 | 22.45 | 0 | 0 | 0／0 | 0.00 | 0.00 | 360 | 0 | — | 3.23 | — |
| adapt | 166 | 31.05 | 0 | 0 | 0／0 | 0.00 | 0.00 | 0 | 0 | — | 0.00 | — |
| judgement | 168 | 34.26 | 0 | 0 | 0／0 | 0.00 | 0.00 | 0 | 0 | — | 0.00 | — |
| null_overseer | 151 | 20.49 | 0 | 0 | 0／0 | 0.00 | 0.00 | 0 | 0 | — | 0.00 | compression・reversal・stasis・liberation |
| phoenix | 46 | 28.20 | 0 | 0 | 0／0 | 0.00 | 0.00 | 0 | 0 | 1.73 | 0.00 | — |

初回はログまたは固有状態の観測ターン。予告時と実際で状態が変わる場合があるため、実行ログ・攻撃イベントで補足した。護衛先落ちは同ターン内で本体より先に観測した件数。反射量は反射残量の消費で、FW吸収後のHP損失とは異なる。寄生の吸収は行動前FWと上限6を使った近似。ADAPTの実軽減量、汚染の除去数、全模倣との交互作用は未集計。

## セーブ互換性・回帰

敵ID、行動ID、保存構造は共通。OVERDRIVEの開始ゲージ変更は新規戦闘に適用され、旧セーブの現在ゲージを維持する。保存済みのTRAPPER罠は復元後に現行のFW6を1回適用。回帰テストで初回大技、難易度Lv.5の予告と実ダメージ、強制冷却、旧ゲージおよび罠の復元を確認。

## 固定デッキの再現用データ

札の形式はカードID/Lv.、続いて分岐IDと改造IDがある場合に追記。並び順を保持。乱数は採取元のランシード＋421＋進入帯の添字（ACT進入は0）。

### ACT 1

| チーム | Lv. | 採取帯・階 | 採取元 | ランシード | HP | デッキ | レリック | ツール数 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 標準 | 0 | entry・1 | 実ルート | 12004 | 73/73 | ssh_brute/1、ssh_brute/1、route_switch/1、route_switch/1、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1 | tactical_processor | 1 |
| 標準 | 0 | 5-6・5 | 実ルート | 12004 | 73/73 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/1、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、route_switch/1 | tactical_processor | 1 |
| 標準 | 0 | 8-10・8 | 実ルート | 12004 | 73/73 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/2、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、route_switch/1、privilege_reset/1、daemon_orchestrator/1 | tactical_processor | 1 |
| 標準 | 0 | 12-14・12 | 実ルート | 12004 | 73/73 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、route_switch/1、privilege_reset/3/reset_lockdown、daemon_orchestrator/1、incident_response/1、graceful_shutdown/1/repair | tactical_processor、auto_analysis | 1 |
| 標準 | 1 | entry・1 | 実ルート | 12004 | 73/73 | ssh_brute/1、ssh_brute/1、route_switch/1、route_switch/1、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1 | tactical_processor | 1 |
| 標準 | 1 | 5-6・5 | 実ルート | 12004 | 73/73 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/1、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、route_switch/1 | tactical_processor | 1 |
| 標準 | 1 | 8-10・8 | 実ルート | 12004 | 73/73 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/2、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、route_switch/1、privilege_reset/1、daemon_orchestrator/1 | tactical_processor | 1 |
| 標準 | 1 | 12-14・12 | 実ルート | 12004 | 73/73 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、route_switch/1、privilege_reset/3/reset_lockdown、daemon_orchestrator/1、incident_response/1、graceful_shutdown/1/repair | tactical_processor、auto_analysis | 1 |
| 標準 | 2 | entry・1 | 実ルート | 12052 | 65/65 | ssh_brute/1、ssh_brute/1、route_switch/1、route_switch/1、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、quantum_decrypt/1 | tactical_processor | 1 |
| 標準 | 2 | 5-6・5 | 実ルート | 12052 | 57/65 | ssh_brute/1、ssh_brute/1、route_switch/2、route_switch/1、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、quantum_decrypt/1、graceful_shutdown/1、route_switch/1 | tactical_processor、xp_amp | 1 |
| 標準 | 2 | 8-10・8 | 実ルート | 12052 | 63/65 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、quantum_decrypt/1、graceful_shutdown/3/shutdown_force、route_switch/1、zero_trust/1 | tactical_processor、xp_amp | 1 |
| 標準 | 2 | 12-14・12 | 実ルート | 12052 | 65/65 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、quantum_decrypt/1、graceful_shutdown/3/shutdown_force、route_switch/1、zero_trust/2、full_stack/3/fullstack_devops | tactical_processor、xp_amp、packet_cache | 1 |
| 標準 | 3 | entry・1 | 実ルート | 12041 | 62/62 | ssh_brute/1、ssh_brute/1、route_switch/1、route_switch/1、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1 | tactical_processor | 1 |
| 標準 | 3 | 5-6・5 | 実ルート | 12041 | 62/62 | ssh_brute/1、ssh_brute/1、route_switch/2、route_switch/1、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1 | tactical_processor | 2 |
| 標準 | 3 | 8-10・8 | 実ルート | 12041 | 62/62 | ssh_brute/1、ssh_brute/1、route_switch/2、route_switch/1、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、full_stack/1 | tactical_processor | 2 |
| 標準 | 3 | 12-14・12 | 実ルート | 12041 | 54/62 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_shortcut、route_switch/1、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、full_stack/2 | tactical_processor、defense_chip、forensics_lab | 2 |
| 標準 | 4 | entry・1 | 実ルート | 12052 | 59/59 | ssh_brute/1、ssh_brute/1、route_switch/1、route_switch/1、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、quantum_decrypt/1 | tactical_processor | 1 |
| 標準 | 4 | 5-6・5 | 実ルート | 12052 | 51/59 | ssh_brute/1、ssh_brute/1、route_switch/2、route_switch/1、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、quantum_decrypt/1、graceful_shutdown/1、route_switch/1 | tactical_processor、xp_amp | 1 |
| 標準 | 4 | 8-10・8 | 実ルート | 12052 | 55/59 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、quantum_decrypt/1、graceful_shutdown/3/shutdown_force、route_switch/1、zero_trust/1 | tactical_processor、xp_amp | 1 |
| 標準 | 4 | 12-14・12 | 実ルート | 12052 | 59/59 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、quantum_decrypt/1、graceful_shutdown/3/shutdown_force、route_switch/1、zero_trust/2、full_stack/3/fullstack_devops | tactical_processor、xp_amp、packet_cache | 1 |
| 標準 | 5 | entry・1 | 実ルート | 12075 | 59/59 | ssh_brute/1、ssh_brute/1、route_switch/1、route_switch/1、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1 | tactical_processor | 2 |
| 標準 | 5 | 5-6・5 | 実ルート | 12075 | 59/59 | ssh_brute/1、ssh_brute/1、route_switch/2、route_switch/1、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、cron_daemon/1、quantum_decrypt/1 | tactical_processor | 2 |
| 標準 | 5 | 8-10・8 | 実ルート | 12075 | 59/59 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/2、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、cron_daemon/1、quantum_decrypt/1、sandbox_guard/1 | tactical_processor | 2 |
| 標準 | 5 | 12-14・12 | 実ルート | 12075 | 59/59 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、cron_daemon/1、quantum_decrypt/1、sandbox_guard/1、port_scan/1 | tactical_processor、defense_chip | 2 |
| レッド | 0 | entry・1 | 実ルート | 12004 | 68/68 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/1、firewall/1、firewall/1、port_scan/1、rapid_entry/1 | auto_scraper | 1 |
| レッド | 0 | 5-6・5 | 実ルート | 12004 | 68/68 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、rapid_entry/1、session_hijack/1 | auto_scraper | 1 |
| レッド | 0 | 8-10・8 | 実ルート | 12004 | 68/68 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、rapid_entry/1、session_hijack/2、blood_clock/2、desperate_breach/1 | auto_scraper | 1 |
| レッド | 0 | 12-14・12 | 実ルート | 12004 | 54/68 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、rapid_entry/1、session_hijack/3/hijack_token、blood_clock/3/bc_berserk、desperate_breach/1/repair | auto_scraper、defense_chip | 1 |
| レッド | 1 | entry・1 | 実ルート | 12022 | 60/60 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/1、firewall/1、firewall/1、port_scan/1、rapid_entry/1、railgun_exploit/1 | auto_scraper | 1 |
| レッド | 1 | 5-6・5 | 実ルート | 12022 | 54/60 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/1、firewall/1、firewall/1、port_scan/1、rapid_entry/1、railgun_exploit/2、war_dialing/1、ids_alert/1、botnet_swarm/1 | auto_scraper | 1 |
| レッド | 1 | 8-10・8 | 実ルート | 12022 | 54/60 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/1、firewall/1、firewall/1、port_scan/1、railgun_exploit/3/rg_headshot、war_dialing/1、ids_alert/1、botnet_swarm/2 | auto_scraper | 1 |
| レッド | 1 | 12-14・12 | 実ルート | 12022 | 44/60 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、railgun_exploit/3/rg_headshot、war_dialing/1、ids_alert/1、botnet_swarm/2、surveillance_tag/1 | auto_scraper、zero_trust_key | 1 |
| レッド | 2 | entry・1 | 実ルート | 12022 | 60/60 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/1、firewall/1、firewall/1、port_scan/1、rapid_entry/1、railgun_exploit/1 | auto_scraper | 1 |
| レッド | 2 | 5-6・5 | 実ルート | 12022 | 54/60 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/1、firewall/1、firewall/1、port_scan/1、rapid_entry/1、railgun_exploit/2、war_dialing/1、ids_alert/1、botnet_swarm/1 | auto_scraper | 1 |
| レッド | 2 | 8-10・8 | 実ルート | 12022 | 54/60 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/1、firewall/1、firewall/1、port_scan/1、railgun_exploit/3/rg_headshot、war_dialing/1、ids_alert/1、botnet_swarm/2 | auto_scraper | 1 |
| レッド | 2 | 12-14・12 | 実ルート | 12022 | 44/60 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、railgun_exploit/3/rg_headshot、war_dialing/1、ids_alert/1、botnet_swarm/2、surveillance_tag/1 | auto_scraper、zero_trust_key | 1 |
| レッド | 3 | entry・1 | 実ルート | 12004 | 65/65 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/1、firewall/1、firewall/1、port_scan/1、rapid_entry/1 | auto_scraper | 1 |
| レッド | 3 | 5-6・5 | 実ルート | 12004 | 65/65 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、rapid_entry/1、session_hijack/1 | auto_scraper | 1 |
| レッド | 3 | 8-10・8 | 実ルート | 12004 | 65/65 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、rapid_entry/1、session_hijack/2、blood_clock/2、desperate_breach/1 | auto_scraper | 1 |
| レッド | 3 | 12-14・12 | 実ルート | 12004 | 50/65 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、rapid_entry/1、session_hijack/3/hijack_token、blood_clock/3/bc_berserk、desperate_breach/1/repair | auto_scraper、defense_chip | 1 |
| レッド | 4 | entry・1 | 実ルート | 12167 | 54/54 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/1、firewall/1、firewall/1、port_scan/1、rapid_entry/1 | auto_scraper、reserve_cell | 1 |
| レッド | 4 | 5-6・5 | 実ルート | 12167 | 46/54 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/2、firewall/1、firewall/1、port_scan/1、rapid_entry/1、zero_click/1 | auto_scraper、reserve_cell、overclock_bus | 1 |
| レッド | 4 | 8-10・8 | 実ルート | 12167 | 46/54 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、rapid_entry/1、zero_click/2、zero_day/1 | auto_scraper、reserve_cell、overclock_bus | 1 |
| レッド | 4 | 12-14・12 | 実ルート | 12167 | 51/54 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、rapid_entry/1、zero_click/3/zero_click_chain、zero_day/2 | auto_scraper、reserve_cell、overclock_bus、backup_core | 1 |
| レッド | 5 | entry・1 | 実ルート | 12167 | 54/54 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/1、firewall/1、firewall/1、port_scan/1、rapid_entry/1 | auto_scraper、reserve_cell | 1 |
| レッド | 5 | 5-6・5 | 実ルート | 12167 | 46/54 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/2、firewall/1、firewall/1、port_scan/1、rapid_entry/1、zero_click/1 | auto_scraper、reserve_cell、overclock_bus | 1 |
| レッド | 5 | 8-10・8 | 実ルート | 12167 | 46/54 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、rapid_entry/1、zero_click/2、zero_day/1 | auto_scraper、reserve_cell、overclock_bus | 1 |
| レッド | 5 | 12-14・12 | 実ルート | 12167 | 51/54 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、rapid_entry/1、zero_click/3/zero_click_chain、zero_day/2 | auto_scraper、reserve_cell、overclock_bus、backup_core | 1 |
| ブルー | 0 | entry・1 | 実ルート | 12004 | 73/73 | firewall/1、firewall/1、mirror_wall/1、tls_shield/1、honeypot/1、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1 | thorn_daemon | 1 |
| ブルー | 0 | 5-6・5 | 実ルート | 12004 | 73/73 | firewall/1、firewall/1、mirror_wall/1、tls_shield/1、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1、xss_reflect/1 | thorn_daemon | 1 |
| ブルー | 0 | 8-10・8 | 実ルート | 12004 | 71/73 | firewall/1、firewall/1、mirror_wall/1、tls_shield/2、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1、xss_reflect/1、privilege_reset/1、counter_signal/1 | thorn_daemon | 1 |
| ブルー | 0 | 12-14・12 | 実ルート | 12004 | 67/73 | firewall/1、firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1、xss_reflect/1、privilege_reset/3/reset_lockdown、counter_signal/1、sandbox_guard/1、siege_plate/1/repair | thorn_daemon、defense_chip | 1 |
| ブルー | 1 | entry・1 | 実ルート | 12003 | 73/73 | firewall/1、firewall/1、mirror_wall/1、tls_shield/1、honeypot/1、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1 | thorn_daemon | 1 |
| ブルー | 1 | 5-6・5 | 実ルート | 12003 | 73/73 | firewall/1、firewall/1、mirror_wall/1、tls_shield/1、honeypot/2、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1、deadman_switch/1、emergency_reboot/1、surveillance_tag/1 | thorn_daemon | 1 |
| ブルー | 1 | 8-10・8 | 実ルート | 12003 | 73/73 | firewall/1、firewall/1、mirror_wall/1、tls_shield/1、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1、deadman_switch/2、emergency_reboot/1 | thorn_daemon | 1 |
| ブルー | 1 | 12-14・12 | 実ルート | 12003 | 60/73 | firewall/1、firewall/1、mirror_wall/1、tls_shield/2、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1、deadman_switch/3/deadman_trigger、emergency_reboot/1、xss_reflect/1、air_gap/1 | thorn_daemon、fast_cache | 1 |
| ブルー | 2 | entry・1 | 実ルート | 12003 | 73/73 | firewall/1、firewall/1、mirror_wall/1、tls_shield/1、honeypot/1、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1 | thorn_daemon | 1 |
| ブルー | 2 | 5-6・5 | 実ルート | 12003 | 73/73 | firewall/1、firewall/1、mirror_wall/1、tls_shield/1、honeypot/2、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1、deadman_switch/1、emergency_reboot/1、surveillance_tag/1 | thorn_daemon | 1 |
| ブルー | 2 | 8-10・8 | 実ルート | 12003 | 73/73 | firewall/1、firewall/1、mirror_wall/1、tls_shield/1、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1、deadman_switch/2、emergency_reboot/1 | thorn_daemon | 1 |
| ブルー | 2 | 12-14・12 | 実ルート | 12003 | 59/73 | firewall/1、firewall/1、mirror_wall/1、tls_shield/2、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1、deadman_switch/3/deadman_trigger、emergency_reboot/1、xss_reflect/1、air_gap/1 | thorn_daemon、fast_cache | 1 |
| ブルー | 3 | entry・1 | 実ルート | 12003 | 70/70 | firewall/1、firewall/1、mirror_wall/1、tls_shield/1、honeypot/1、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1 | thorn_daemon | 1 |
| ブルー | 3 | 5-6・5 | 実ルート | 12003 | 70/70 | firewall/1、firewall/1、mirror_wall/1、tls_shield/1、honeypot/2、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1、deadman_switch/1、emergency_reboot/1、surveillance_tag/1 | thorn_daemon | 1 |
| ブルー | 3 | 8-10・8 | 実ルート | 12003 | 70/70 | firewall/1、firewall/1、mirror_wall/1、tls_shield/1、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1、deadman_switch/2、emergency_reboot/1 | thorn_daemon | 1 |
| ブルー | 3 | 12-14・12 | 実ルート | 12003 | 56/70 | firewall/1、firewall/1、mirror_wall/1、tls_shield/2、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1、deadman_switch/3/deadman_trigger、emergency_reboot/1、xss_reflect/1、air_gap/1 | thorn_daemon、fast_cache | 1 |
| ブルー | 4 | entry・1 | 実ルート | 12014 | 59/59 | firewall/1、firewall/1、mirror_wall/1、tls_shield/1、honeypot/1、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1 | thorn_daemon、permission_core | 1 |
| ブルー | 4 | 5-6・5 | 実ルート | 12014 | 59/59 | firewall/1、firewall/1、mirror_wall/1、tls_shield/1、honeypot/2、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1、isolation_field/1 | thorn_daemon、permission_core | 1 |
| ブルー | 4 | 8-10・8 | 実ルート | 12014 | 56/59 | firewall/1、firewall/1、mirror_wall/1、tls_shield/2、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1、isolation_field/1、syn_ack_shield/1、air_gap/1 | thorn_daemon、permission_core | 1 |
| ブルー | 4 | 12-14・12 | 実ルート | 12014 | 54/59 | firewall/1、firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1、isolation_field/1、syn_ack_shield/3/syn_guard、air_gap/1、siege_plate/2 | thorn_daemon、permission_core、thermal_core | 1 |
| ブルー | 5 | entry・1 | 実ルート | 12024 | 67/67 | firewall/1、firewall/1、mirror_wall/1、tls_shield/1、honeypot/1、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1 | thorn_daemon | 1 |
| ブルー | 5 | 5-6・5 | 実ルート | 12024 | 61/67 | firewall/1、mirror_wall/1、tls_shield/1、honeypot/2、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1、emergency_reboot/1、backup_recovery/1 | thorn_daemon | 1 |
| ブルー | 5 | 8-10・8 | 実ルート | 12024 | 21/67 | firewall/1、mirror_wall/1、tls_shield/1、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1、emergency_reboot/1、backup_recovery/1、sentinel_protocol/2、aegis_core/1 | thorn_daemon | 1 |
| ブルー | 5 | 12-14・12 | 実ルート | 12024 | 48/67 | firewall/1、mirror_wall/1、tls_shield/1、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1、emergency_reboot/1、backup_recovery/1、sentinel_protocol/3/sp_repair、aegis_core/1、counter_intel/2 | thorn_daemon、infection_isolation | 1 |
| ウイルス | 0 | entry・1 | 実ルート | 12003 | 66/66 | thermal_spike/1、thermal_spike/1、burn_detonate/1、dns_spoof/1、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1 | thermal_core | 1 |
| ウイルス | 0 | 5-6・5 | 実ルート | 12003 | 66/66 | thermal_spike/1、thermal_spike/1、burn_detonate/2、dns_spoof/1、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/1、malware_sample/1、surveillance_tag/1 | thermal_core | 1 |
| ウイルス | 0 | 8-10・8 | 実ルート | 12003 | 66/66 | thermal_spike/1、thermal_spike/1、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/2、malware_sample/1 | thermal_core | 1 |
| ウイルス | 0 | 12-14・12 | 実ルート | 12003 | 56/66 | thermal_spike/2、thermal_spike/1、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/3/vent_cycle、malware_sample/1、incubation/1 | thermal_core、fast_cache | 1 |
| ウイルス | 1 | entry・1 | 実ルート | 12003 | 66/66 | thermal_spike/1、thermal_spike/1、burn_detonate/1、dns_spoof/1、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1 | thermal_core | 1 |
| ウイルス | 1 | 5-6・5 | 実ルート | 12003 | 66/66 | thermal_spike/1、thermal_spike/1、burn_detonate/2、dns_spoof/1、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/1、malware_sample/1、surveillance_tag/1 | thermal_core | 1 |
| ウイルス | 1 | 8-10・8 | 実ルート | 12003 | 66/66 | thermal_spike/1、thermal_spike/1、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/2、malware_sample/1 | thermal_core | 1 |
| ウイルス | 1 | 12-14・12 | 実ルート | 12003 | 56/66 | thermal_spike/2、thermal_spike/1、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/3/vent_cycle、malware_sample/1、incubation/1 | thermal_core、fast_cache | 1 |
| ウイルス | 2 | entry・1 | 実ルート | 12003 | 66/66 | thermal_spike/1、thermal_spike/1、burn_detonate/1、dns_spoof/1、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1 | thermal_core | 1 |
| ウイルス | 2 | 5-6・5 | 実ルート | 12003 | 66/66 | thermal_spike/1、thermal_spike/1、burn_detonate/2、dns_spoof/1、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/1、malware_sample/1、surveillance_tag/1 | thermal_core | 1 |
| ウイルス | 2 | 8-10・8 | 実ルート | 12003 | 66/66 | thermal_spike/1、thermal_spike/1、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/2、malware_sample/1 | thermal_core | 1 |
| ウイルス | 2 | 12-14・12 | 実ルート | 12003 | 55/66 | thermal_spike/2、thermal_spike/1、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/3/vent_cycle、malware_sample/1、incubation/1 | thermal_core、fast_cache | 1 |
| ウイルス | 3 | entry・1 | 実ルート | 12003 | 63/63 | thermal_spike/1、thermal_spike/1、burn_detonate/1、dns_spoof/1、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1 | thermal_core | 1 |
| ウイルス | 3 | 5-6・5 | 実ルート | 12003 | 63/63 | thermal_spike/1、thermal_spike/1、burn_detonate/2、dns_spoof/1、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/1、malware_sample/1、surveillance_tag/1 | thermal_core | 1 |
| ウイルス | 3 | 8-10・8 | 実ルート | 12003 | 63/63 | thermal_spike/1、thermal_spike/1、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/2、malware_sample/1 | thermal_core | 1 |
| ウイルス | 3 | 12-14・12 | 実ルート | 12003 | 52/63 | thermal_spike/2、thermal_spike/1、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/3/vent_cycle、malware_sample/1、incubation/1 | thermal_core、fast_cache | 1 |
| ウイルス | 4 | entry・1 | 実ルート | 12034 | 60/60 | thermal_spike/1、thermal_spike/1、burn_detonate/1、dns_spoof/1、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1 | thermal_core | 1 |
| ウイルス | 4 | 5-6・5 | 実ルート | 12034 | 60/60 | thermal_spike/1、thermal_spike/1、burn_detonate/3/det_all、dns_spoof/1、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、emergency_reboot/1 | thermal_core | 1 |
| ウイルス | 4 | 8-10・8 | 実ルート | 12034 | 60/60 | thermal_spike/1、thermal_spike/1、burn_detonate/3/det_all、dns_spoof/1、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、emergency_reboot/3/emergency_reboot_shield、thermal_front/1、emergency_reboot/1 | thermal_core | 1 |
| ウイルス | 4 | 12-14・12 | 実ルート | 12034 | 60/60 | thermal_spike/1、thermal_spike/1、burn_detonate/3/det_all、dns_spoof/1、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、emergency_reboot/3/emergency_reboot_shield、thermal_front/2、emergency_reboot/1、zero_trust/1 | thermal_core、packet_cache | 1 |
| ウイルス | 5 | entry・1 | 実ルート | 12038 | 60/60 | thermal_spike/1、thermal_spike/1、burn_detonate/1、dns_spoof/1、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1 | thermal_core | 1 |
| ウイルス | 5 | 5-6・5 | 実ルート | 12038 | 53/60 | thermal_spike/1、thermal_spike/1、burn_detonate/2、dns_spoof/1、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、thermal_runaway/1、zero_day_pandemic/1、heat_shield/1 | thermal_core | 1 |
| ウイルス | 5 | 8-10・8 | 実ルート | 12038 | 53/60 | thermal_spike/1、thermal_spike/1、burn_detonate/3/det_all、dns_spoof/1、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、thermal_runaway/1、zero_day_pandemic/1、heat_shield/1 | thermal_core、full_analysis | 1 |
| ウイルス | 5 | 12-14・12 | 実ルート | 12038 | 35/60 | thermal_spike/1、thermal_spike/1、burn_detonate/3/det_all、dns_spoof/1、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、thermal_runaway/1、zero_day_pandemic/1、heat_shield/3/shield_ceramic、waf_rule/1、coolant_loop/1、zero_trust/1 | thermal_core、full_analysis、overclock_bus | 1 |

### ACT 2

| チーム | Lv. | 採取帯・階 | 採取元 | ランシード | HP | デッキ | レリック | ツール数 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 標準 | 0 | entry・1 | 実ルート | 12004 | 73/73 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、route_switch/1、privilege_reset/3/reset_lockdown、daemon_orchestrator/1、incident_response/1、graceful_shutdown/3/shutdown_force/repair、zero_trust/1、graceful_shutdown/3/shutdown_force、zero_trust/1 | tactical_processor、auto_analysis、echo_defense | 1 |
| 標準 | 0 | 5-6・5 | 実ルート | 12004 | 73/73 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、route_switch/1、privilege_reset/3/reset_lockdown、daemon_orchestrator/1、incident_response/3/ir_containment、graceful_shutdown/3/shutdown_force/repair、zero_trust/1、graceful_shutdown/3/shutdown_force、zero_trust/1、microservice/1 | tactical_processor、auto_analysis、echo_defense | 1 |
| 標準 | 0 | 8-10・8 | 実ルート | 12004 | 73/73 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、route_switch/1、privilege_reset/3/reset_lockdown、daemon_orchestrator/1、incident_response/3/ir_containment、graceful_shutdown/3/shutdown_force/repair、zero_trust/1、graceful_shutdown/3/shutdown_force、zero_trust/1、microservice/3/ms_mesh | tactical_processor、auto_analysis、echo_defense | 1 |
| 標準 | 0 | 12-14・12 | 実ルート | 12004 | 73/73 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、route_switch/1、privilege_reset/3/reset_lockdown、daemon_orchestrator/1、incident_response/3/ir_containment、graceful_shutdown/3/shutdown_force/repair、zero_trust/3/zt_least、graceful_shutdown/3/shutdown_force、zero_trust/1、microservice/3/ms_mesh、infected_file/1、quantum_decrypt/1 | tactical_processor、auto_analysis、echo_defense、fast_cache | 1 |
| 標準 | 1 | entry・1 | 実ルート | 12004 | 73/73 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、route_switch/1、privilege_reset/3/reset_lockdown、daemon_orchestrator/1、incident_response/1、graceful_shutdown/3/shutdown_force/repair、zero_trust/1、graceful_shutdown/3/shutdown_force、zero_trust/1 | tactical_processor、auto_analysis、echo_defense | 1 |
| 標準 | 1 | 5-6・5 | 実ルート | 12004 | 73/73 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、route_switch/1、privilege_reset/3/reset_lockdown、daemon_orchestrator/1、incident_response/3/ir_containment、graceful_shutdown/3/shutdown_force/repair、zero_trust/1、graceful_shutdown/3/shutdown_force、zero_trust/1、microservice/1 | tactical_processor、auto_analysis、echo_defense | 1 |
| 標準 | 1 | 8-10・8 | 実ルート | 12004 | 73/73 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、route_switch/1、privilege_reset/3/reset_lockdown、daemon_orchestrator/1、incident_response/3/ir_containment、graceful_shutdown/3/shutdown_force/repair、zero_trust/1、graceful_shutdown/3/shutdown_force、zero_trust/1、microservice/3/ms_mesh | tactical_processor、auto_analysis、echo_defense | 1 |
| 標準 | 1 | 12-14・12 | 実ルート | 12004 | 73/73 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、route_switch/1、privilege_reset/3/reset_lockdown、daemon_orchestrator/1、incident_response/3/ir_containment、graceful_shutdown/3/shutdown_force/repair、zero_trust/3/zt_least、graceful_shutdown/3/shutdown_force、zero_trust/1、microservice/3/ms_mesh、infected_file/1、quantum_decrypt/1 | tactical_processor、auto_analysis、echo_defense、fast_cache | 1 |
| 標準 | 2 | entry・1 | 実ルート | 12052 | 65/65 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、quantum_decrypt/1、graceful_shutdown/3/shutdown_force、route_switch/1、zero_trust/3/zt_least、full_stack/3/fullstack_devops、route_switch/1、memory_leak/1、burst_budget/3/burst_budget_brief | tactical_processor、xp_amp、packet_cache、full_analysis、echo_compression | 1 |
| 標準 | 2 | 5-6・5 | 実ルート | 12052 | 64/65 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、quantum_decrypt/1、graceful_shutdown/3/shutdown_force、route_switch/3/route_switch_fallback、zero_trust/3/zt_least、full_stack/3/fullstack_devops、route_switch/1、memory_leak/1、burst_budget/3/burst_budget_brief、threat_hunt/1、overvolt/2 | tactical_processor、xp_amp、packet_cache、full_analysis、echo_compression | 1 |
| 標準 | 2 | 8-10・8 | 実ルート | 12052 | 64/65 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、quantum_decrypt/1、graceful_shutdown/3/shutdown_force、route_switch/3/route_switch_fallback、zero_trust/3/zt_least、full_stack/3/fullstack_devops、route_switch/1、burst_budget/3/burst_budget_brief、threat_hunt/1、overvolt/2 | tactical_processor、xp_amp、packet_cache、full_analysis、echo_compression | 1 |
| 標準 | 2 | 12-14・12 | 実ルート | 12052 | 37/65 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、quantum_decrypt/1、graceful_shutdown/3/shutdown_force、route_switch/3/route_switch_fallback、zero_trust/3/zt_least、full_stack/3/fullstack_devops、route_switch/1、burst_budget/3/burst_budget_brief、threat_hunt/3/hunt_hypothesis、overvolt/3/ov_surge | tactical_processor、xp_amp、packet_cache、full_analysis、echo_compression、zero_trust_key | 1 |
| 標準 | 3 | entry・1 | 実ルート | 12041 | 62/62 | ssh_brute/1、route_switch/3/route_switch_shortcut、route_switch/3/route_switch_shortcut、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、full_stack/3/fullstack_front、overvolt/1 | tactical_processor、defense_chip、forensics_lab、echo_bandwidth | 2 |
| 標準 | 3 | 5-6・5 | 実ルート | 12041 | 57/62 | ssh_brute/1、route_switch/3/route_switch_shortcut、route_switch/3/route_switch_shortcut、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/2、full_stack/3/fullstack_front、overvolt/3/ov_surge、pipeline_loop/1 | tactical_processor、defense_chip、forensics_lab、echo_bandwidth | 2 |
| 標準 | 3 | 8-10・8 | 実ルート | 12041 | 62/62 | ssh_brute/2、route_switch/3/route_switch_shortcut、route_switch/3/route_switch_shortcut、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/3/hijack_token、full_stack/3/fullstack_front、overvolt/3/ov_surge、pipeline_loop/1、microservice/1 | tactical_processor、defense_chip、forensics_lab、echo_bandwidth | 2 |
| 標準 | 3 | 12-14・12 | 実ルート | 12041 | 62/62 | ssh_brute/3/ssh_breaker、route_switch/3/route_switch_shortcut、route_switch/3/route_switch_shortcut、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/3/hijack_token、full_stack/3/fullstack_front、overvolt/3/ov_surge、pipeline_loop/1、microservice/2、full_stack/1、full_stack/1 | tactical_processor、defense_chip、forensics_lab、echo_bandwidth、xp_amp | 2 |
| 標準 | 4 | entry・1 | 実ルート | 12052 | 59/59 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、quantum_decrypt/1、graceful_shutdown/3/shutdown_force、route_switch/1、zero_trust/3/zt_least、full_stack/3/fullstack_devops、route_switch/1、memory_leak/1、burst_budget/1 | tactical_processor、xp_amp、packet_cache、full_analysis、echo_compression | 1 |
| 標準 | 4 | 5-6・5 | 実ルート | 12052 | 56/59 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、quantum_decrypt/1、graceful_shutdown/3/shutdown_force、route_switch/1、zero_trust/3/zt_least、full_stack/3/fullstack_devops、route_switch/1、memory_leak/1、burst_budget/3/burst_budget_brief、threat_hunt/1、overvolt/2 | tactical_processor、xp_amp、packet_cache、full_analysis、echo_compression | 1 |
| 標準 | 4 | 8-10・8 | 実ルート | 12052 | 56/59 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、quantum_decrypt/1、graceful_shutdown/3/shutdown_force、route_switch/1、zero_trust/3/zt_least、full_stack/3/fullstack_devops、route_switch/1、burst_budget/3/burst_budget_brief、threat_hunt/1、overvolt/2 | tactical_processor、xp_amp、packet_cache、full_analysis、echo_compression | 1 |
| 標準 | 4 | 12-14・12 | 実ルート | 12052 | 25/59 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、quantum_decrypt/1、graceful_shutdown/3/shutdown_force、route_switch/1、zero_trust/3/zt_least、full_stack/3/fullstack_devops、route_switch/1、burst_budget/3/burst_budget_brief、threat_hunt/3/hunt_hypothesis、overvolt/3/ov_surge | tactical_processor、xp_amp、packet_cache、full_analysis、echo_compression、zero_trust_key | 1 |
| 標準 | 5 | entry・1 | 実ルート | 12075 | 59/59 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、cron_daemon/1、quantum_decrypt/1、sandbox_guard/3/sb_analyze、port_scan/1、job_scheduler/3/sched_cron、full_stack/1 | tactical_processor、defense_chip、echo_bandwidth | 2 |
| 標準 | 5 | 5-6・5 | 実ルート | 12075 | 59/59 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、cron_daemon/1、quantum_decrypt/1、sandbox_guard/3/sb_analyze、port_scan/1、job_scheduler/3/sched_cron、full_stack/2 | tactical_processor、defense_chip、echo_bandwidth | 2 |
| 標準 | 5 | 8-10・8 | 実ルート | 12075 | 59/59 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、load_balancer/1、port_scan/2、session_hijack/1、cron_daemon/1、quantum_decrypt/1、sandbox_guard/3/sb_analyze、port_scan/1、job_scheduler/3/sched_cron、full_stack/3/fullstack_devops | tactical_processor、defense_chip、echo_bandwidth | 2 |
| 標準 | 5 | 12-14・12 | 実ルート | 12075 | 59/59 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、load_balancer/1、port_scan/3/scan_full、session_hijack/1、cron_daemon/1、quantum_decrypt/1、sandbox_guard/3/sb_analyze、port_scan/3/scan_full、job_scheduler/3/sched_cron、full_stack/3/fullstack_devops、full_stack/1、full_stack/1 | tactical_processor、defense_chip、echo_bandwidth、thorn_daemon | 2 |
| レッド | 0 | entry・1 | 実ルート | 12004 | 68/68 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、rapid_entry/1、session_hijack/3/hijack_token、blood_clock/3/bc_berserk、desperate_breach/3/db_reckless/repair、overkill_protocol/3/overkill_pierce、zero_day/1 | auto_scraper、defense_chip、echo_defense | 1 |
| レッド | 0 | 5-6・5 | 実ルート | 12004 | 65/68 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、rapid_entry/1、session_hijack/3/hijack_token、blood_clock/3/bc_berserk、desperate_breach/3/db_reckless/repair、overkill_protocol/3/overkill_pierce、zero_day/3/zd_chain | auto_scraper、defense_chip、echo_defense | 1 |
| レッド | 0 | 8-10・8 | 実ルート | 12004 | 56/68 | ssh_brute/1、ssh_brute/1、target_queue/2、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、port_scan/1、rapid_entry/1、session_hijack/3/hijack_token、blood_clock/3/bc_berserk、desperate_breach/3/db_reckless/repair、overkill_protocol/3/overkill_pierce、zero_day/3/zd_chain、railgun_exploit/2 | auto_scraper、defense_chip、echo_defense | 1 |
| レッド | 0 | 12-14・12 | 実ルート | 12004 | 68/68 | ssh_brute/1、ssh_brute/1、target_queue/2、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、port_scan/1、rapid_entry/1、session_hijack/3/hijack_token、blood_clock/3/bc_berserk、desperate_breach/3/db_reckless/repair、overkill_protocol/3/overkill_pierce、zero_day/3/zd_chain、railgun_exploit/3/rg_headshot、infected_file/1、botnet_swarm/1 | auto_scraper、defense_chip、echo_defense、fast_cache | 1 |
| レッド | 1 | entry・1 | 実ルート | 12022 | 60/60 | ssh_brute/1、ssh_brute/1、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、railgun_exploit/3/rg_headshot、war_dialing/1、ids_alert/1、botnet_swarm/3/swarm_mirai、surveillance_tag/1、tls_shield/2、zero_day/1 | auto_scraper、zero_trust_key、echo_bandwidth | 1 |
| レッド | 1 | 5-6・5 | 実ルート | 12022 | 59/60 | ssh_brute/1、ssh_brute/1、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、railgun_exploit/3/rg_headshot、war_dialing/1、ids_alert/1、botnet_swarm/3/swarm_mirai、surveillance_tag/1、tls_shield/3/tls_mtls、zero_day/2、kernel_panic/1 | auto_scraper、zero_trust_key、echo_bandwidth | 1 |
| レッド | 1 | 8-10・8 | 実ルート | 12022 | 59/60 | ssh_brute/1、ssh_brute/1、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、railgun_exploit/3/rg_headshot、war_dialing/1、ids_alert/1、botnet_swarm/3/swarm_mirai、tls_shield/3/tls_mtls、zero_day/2、kernel_panic/2 | auto_scraper、zero_trust_key、echo_bandwidth | 1 |
| レッド | 1 | 12-14・12 | 実ルート | 12022 | 54/60 | ssh_brute/1、ssh_brute/1、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、railgun_exploit/3/rg_headshot、war_dialing/1、ids_alert/1、botnet_swarm/3/swarm_mirai、tls_shield/3/tls_mtls、zero_day/3/zd_chain、kernel_panic/3/kp_ring0 | auto_scraper、zero_trust_key、echo_bandwidth、reseller | 1 |
| レッド | 2 | entry・1 | 実ルート | 12022 | 60/60 | ssh_brute/1、ssh_brute/1、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、railgun_exploit/3/rg_headshot、war_dialing/1、ids_alert/1、botnet_swarm/3/swarm_mirai、surveillance_tag/1、tls_shield/2、zero_day/1 | auto_scraper、zero_trust_key、echo_bandwidth | 1 |
| レッド | 2 | 5-6・5 | 実ルート | 12022 | 58/60 | ssh_brute/1、ssh_brute/1、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、railgun_exploit/3/rg_headshot、war_dialing/1、ids_alert/1、botnet_swarm/3/swarm_mirai、surveillance_tag/1、tls_shield/3/tls_mtls、zero_day/2、kernel_panic/1 | auto_scraper、zero_trust_key、echo_bandwidth | 1 |
| レッド | 2 | 8-10・8 | 実ルート | 12022 | 58/60 | ssh_brute/1、ssh_brute/1、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、railgun_exploit/3/rg_headshot、war_dialing/1、ids_alert/1、botnet_swarm/3/swarm_mirai、tls_shield/3/tls_mtls、zero_day/2、kernel_panic/2 | auto_scraper、zero_trust_key、echo_bandwidth | 1 |
| レッド | 2 | 12-14・12 | 実ルート | 12022 | 52/60 | ssh_brute/1、ssh_brute/1、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、railgun_exploit/3/rg_headshot、war_dialing/1、ids_alert/1、botnet_swarm/3/swarm_mirai、tls_shield/3/tls_mtls、zero_day/3/zd_chain、kernel_panic/3/kp_ring0 | auto_scraper、zero_trust_key、echo_bandwidth、reseller | 1 |
| レッド | 3 | entry・1 | 実ルート | 12004 | 65/65 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、rapid_entry/1、session_hijack/3/hijack_token、blood_clock/3/bc_berserk、desperate_breach/3/db_reckless/repair、overkill_protocol/2、zero_day/1 | auto_scraper、defense_chip、echo_defense | 1 |
| レッド | 3 | 5-6・5 | 実ルート | 12004 | 51/65 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、rapid_entry/1、session_hijack/3/hijack_token、blood_clock/3/bc_berserk、desperate_breach/3/db_reckless/repair、overkill_protocol/3/overkill_pierce、zero_day/2 | auto_scraper、defense_chip、echo_defense | 1 |
| レッド | 3 | 8-10・8 | 実ルート | 12004 | 37/65 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、port_scan/1、rapid_entry/1、session_hijack/3/hijack_token、blood_clock/3/bc_berserk、desperate_breach/3/db_reckless/repair、overkill_protocol/3/overkill_pierce、zero_day/3/zd_chain、railgun_exploit/1 | auto_scraper、defense_chip、echo_defense | 1 |
| レッド | 3 | 12-14・12 | 実ルート | 12004 | 51/65 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、port_scan/1、rapid_entry/1、session_hijack/3/hijack_token、blood_clock/3/bc_berserk、desperate_breach/3/db_reckless/repair、overkill_protocol/3/overkill_pierce、zero_day/3/zd_chain、railgun_exploit/2、infected_file/1、botnet_swarm/1 | auto_scraper、defense_chip、echo_defense、fast_cache | 1 |
| レッド | 4 | entry・1 | 実ルート | 12167 | 54/54 | ssh_brute/1、ssh_brute/1、target_queue/2、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、rapid_entry/1、zero_click/3/zero_click_chain、zero_day/3/zd_chain、zero_day/3/zd_chain | auto_scraper、reserve_cell、overclock_bus、backup_core、echo_analysis | 1 |
| レッド | 4 | 5-6・5 | 実ルート | 12167 | 54/54 | ssh_brute/2、ssh_brute/1、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、rapid_entry/1、zero_click/3/zero_click_chain、zero_day/3/zd_chain、zero_day/3/zd_chain、botnet_swarm/2 | auto_scraper、reserve_cell、overclock_bus、backup_core、echo_analysis | 1 |
| レッド | 4 | 8-10・8 | 実ルート | 12167 | 25/54 | ssh_brute/2、ssh_brute/1、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、port_scan/1、rapid_entry/1、zero_click/3/zero_click_chain、zero_day/3/zd_chain、zero_day/3/zd_chain、botnet_swarm/3/swarm_mirai | auto_scraper、reserve_cell、overclock_bus、backup_core、echo_analysis | 1 |
| レッド | 4 | 12-14・12 | 実ルート | 12167 | 18/54 | ssh_brute/3/ssh_rapid、ssh_brute/1、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、port_scan/1、rapid_entry/1、zero_click/3/zero_click_chain、zero_day/3/zd_chain、zero_day/3/zd_chain、botnet_swarm/3/swarm_mirai、privilege_reset/1/fast | auto_scraper、reserve_cell、overclock_bus、backup_core、echo_analysis、packet_cache | 1 |
| レッド | 5 | entry・1 | 実ルート | 12167 | 54/54 | ssh_brute/1、ssh_brute/1、target_queue/2、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、rapid_entry/1、zero_click/3/zero_click_chain、zero_day/3/zd_chain、zero_day/3/zd_chain | auto_scraper、reserve_cell、overclock_bus、backup_core、echo_analysis | 1 |
| レッド | 5 | 5-6・5 | 実ルート | 12167 | 54/54 | ssh_brute/2、ssh_brute/1、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、rapid_entry/1、zero_click/3/zero_click_chain、zero_day/3/zd_chain、zero_day/3/zd_chain、botnet_swarm/2 | auto_scraper、reserve_cell、overclock_bus、backup_core、echo_analysis | 1 |
| レッド | 5 | 8-10・8 | 実ルート | 12167 | 22/54 | ssh_brute/2、ssh_brute/1、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、port_scan/1、rapid_entry/1、zero_click/3/zero_click_chain、zero_day/3/zd_chain、zero_day/3/zd_chain、botnet_swarm/3/swarm_mirai | auto_scraper、reserve_cell、overclock_bus、backup_core、echo_analysis | 1 |
| レッド | 5 | 12-14・12 | 実ルート | 12167 | 14/54 | ssh_brute/3/ssh_rapid、ssh_brute/1、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、port_scan/1、rapid_entry/1、zero_click/3/zero_click_chain、zero_day/3/zd_chain、zero_day/3/zd_chain、botnet_swarm/3/swarm_mirai、privilege_reset/1/fast | auto_scraper、reserve_cell、overclock_bus、backup_core、echo_analysis、packet_cache | 1 |
| ブルー | 0 | entry・1 | 実ルート | 12004 | 73/73 | firewall/1、firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1、xss_reflect/1、privilege_reset/3/reset_lockdown、counter_signal/1、sandbox_guard/1、siege_plate/3/siege_plate_riposte/repair、air_gap/3/airgap_vault | thorn_daemon、defense_chip、echo_defense | 1 |
| ブルー | 0 | 5-6・5 | 実ルート | 12004 | 73/73 | firewall/1、firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1、xss_reflect/1、privilege_reset/3/reset_lockdown、counter_signal/1、sandbox_guard/3/sb_analyze、siege_plate/3/siege_plate_riposte/repair、air_gap/3/airgap_vault | thorn_daemon、defense_chip、echo_defense | 1 |
| ブルー | 0 | 8-10・8 | 実ルート | 12004 | 73/73 | firewall/1、firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、ssh_brute/1、ssh_brute/1、xss_reflect/3/xss_stored、privilege_reset/3/reset_lockdown、counter_signal/1、sandbox_guard/3/sb_analyze、siege_plate/3/siege_plate_riposte/repair、air_gap/3/airgap_vault、sentinel_protocol/1 | thorn_daemon、defense_chip、echo_defense | 1 |
| ブルー | 0 | 12-14・12 | 実ルート | 12004 | 73/73 | firewall/1、firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、ssh_brute/1、ssh_brute/1、xss_reflect/3/xss_stored、privilege_reset/3/reset_lockdown、counter_signal/1、sandbox_guard/3/sb_analyze、siege_plate/3/siege_plate_riposte/repair、air_gap/3/airgap_vault、sentinel_protocol/3/sp_repair、infected_file/1、aegis_core/1 | thorn_daemon、defense_chip、echo_defense、fast_cache | 1 |
| ブルー | 1 | entry・1 | 実ルート | 12003 | 73/73 | firewall/1、firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/3/scan_full、ssh_brute/1、ssh_brute/1、deadman_switch/3/deadman_trigger、emergency_reboot/1、xss_reflect/1、air_gap/3/airgap_vault、privilege_reset/1 | thorn_daemon、fast_cache、echo_defense | 1 |
| ブルー | 1 | 5-6・5 | 実ルート | 12003 | 73/73 | firewall/1、firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/3/scan_full、ssh_brute/1、ssh_brute/1、deadman_switch/3/deadman_trigger、emergency_reboot/1、xss_reflect/1、air_gap/3/airgap_vault、privilege_reset/3/reset_lockdown | thorn_daemon、fast_cache、echo_defense | 1 |
| ブルー | 1 | 8-10・8 | 実ルート | 12003 | 73/73 | firewall/1、firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/3/scan_full、ssh_brute/1、deadman_switch/3/deadman_trigger、emergency_reboot/1、xss_reflect/3/xss_stored、air_gap/3/airgap_vault、privilege_reset/3/reset_lockdown | thorn_daemon、fast_cache、echo_defense | 1 |
| ブルー | 1 | 12-14・12 | 実ルート | 12003 | 73/73 | firewall/1、firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/3/scan_full、ssh_brute/1、deadman_switch/3/deadman_trigger、emergency_reboot/3/emergency_reboot_shield、xss_reflect/3/xss_stored、air_gap/3/airgap_vault、privilege_reset/3/reset_lockdown | thorn_daemon、fast_cache、echo_defense、permission_core | 1 |
| ブルー | 2 | entry・1 | 実ルート | 12003 | 73/73 | firewall/1、firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/3/scan_full、ssh_brute/1、ssh_brute/1、deadman_switch/3/deadman_trigger、emergency_reboot/1、xss_reflect/1、air_gap/3/airgap_vault、privilege_reset/1 | thorn_daemon、fast_cache、echo_defense | 1 |
| ブルー | 2 | 5-6・5 | 実ルート | 12003 | 73/73 | firewall/1、firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/3/scan_full、ssh_brute/1、ssh_brute/1、deadman_switch/3/deadman_trigger、emergency_reboot/1、xss_reflect/1、air_gap/3/airgap_vault、privilege_reset/3/reset_lockdown | thorn_daemon、fast_cache、echo_defense | 1 |
| ブルー | 2 | 8-10・8 | 実ルート | 12003 | 73/73 | firewall/1、firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/3/scan_full、ssh_brute/1、deadman_switch/3/deadman_trigger、emergency_reboot/1、xss_reflect/3/xss_stored、air_gap/3/airgap_vault、privilege_reset/3/reset_lockdown | thorn_daemon、fast_cache、echo_defense | 1 |
| ブルー | 2 | 12-14・12 | 実ルート | 12003 | 73/73 | firewall/1、firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/3/scan_full、ssh_brute/1、deadman_switch/3/deadman_trigger、emergency_reboot/3/emergency_reboot_shield、xss_reflect/3/xss_stored、air_gap/3/airgap_vault、privilege_reset/3/reset_lockdown | thorn_daemon、fast_cache、echo_defense、permission_core | 1 |
| ブルー | 3 | entry・1 | 実ルート | 12003 | 70/70 | firewall/1、firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/3/scan_full、ssh_brute/1、ssh_brute/1、deadman_switch/3/deadman_trigger、emergency_reboot/1、xss_reflect/1、air_gap/3/airgap_vault、privilege_reset/1 | thorn_daemon、fast_cache、echo_defense | 1 |
| ブルー | 3 | 5-6・5 | 実ルート | 12003 | 70/70 | firewall/1、firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/3/scan_full、ssh_brute/1、ssh_brute/1、deadman_switch/3/deadman_trigger、emergency_reboot/1、xss_reflect/1、air_gap/3/airgap_vault、privilege_reset/3/reset_lockdown | thorn_daemon、fast_cache、echo_defense | 1 |
| ブルー | 3 | 8-10・8 | 実ルート | 12003 | 70/70 | firewall/1、firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/3/scan_full、ssh_brute/1、deadman_switch/3/deadman_trigger、emergency_reboot/1、xss_reflect/3/xss_stored、air_gap/3/airgap_vault、privilege_reset/3/reset_lockdown | thorn_daemon、fast_cache、echo_defense | 1 |
| ブルー | 3 | 12-14・12 | 実ルート | 12003 | 70/70 | firewall/1、firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/3/scan_full、ssh_brute/1、deadman_switch/3/deadman_trigger、emergency_reboot/3/emergency_reboot_shield、xss_reflect/3/xss_stored、air_gap/3/airgap_vault、privilege_reset/3/reset_lockdown | thorn_daemon、fast_cache、echo_defense、permission_core | 1 |
| ブルー | 4 | entry・1 | 実ルート | 12014 | 59/59 | firewall/1、firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1、isolation_field/1、syn_ack_shield/3/syn_guard、air_gap/2、siege_plate/3/siege_plate_riposte、siege_plate/3/siege_plate_riposte、memory_leak/1、siege_plate/1 | thorn_daemon、permission_core、thermal_core、dual_exec、echo_bandwidth | 1 |
| ブルー | 4 | 5-6・5 | 実ルート | 12014 | 59/59 | firewall/1、firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1、isolation_field/1、syn_ack_shield/3/syn_guard、air_gap/3/airgap_vault、siege_plate/3/siege_plate_riposte、siege_plate/3/siege_plate_riposte、memory_leak/1、siege_plate/2、sentinel_protocol/1 | thorn_daemon、permission_core、thermal_core、dual_exec、echo_bandwidth | 1 |
| ブルー | 4 | 8-10・8 | 実ルート | 12014 | 59/59 | firewall/1、firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1、isolation_field/1、syn_ack_shield/3/syn_guard、air_gap/3/airgap_vault、siege_plate/3/siege_plate_riposte、siege_plate/3/siege_plate_riposte、siege_plate/3/siege_plate_riposte、sentinel_protocol/2 | thorn_daemon、permission_core、thermal_core、dual_exec、echo_bandwidth | 1 |
| ブルー | 4 | 12-14・12 | 実ルート | 12014 | 59/59 | firewall/1、firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1、isolation_field/1、syn_ack_shield/3/syn_guard、air_gap/3/airgap_vault、siege_plate/3/siege_plate_riposte、siege_plate/3/siege_plate_riposte、siege_plate/3/siege_plate_riposte、sentinel_protocol/3/sp_repair、infected_file/1、zero_trust/1 | thorn_daemon、permission_core、thermal_core、dual_exec、echo_bandwidth、repair_nanites | 1 |
| ブルー | 5 | entry・1 | 実ルート | 12024 | 67/67 | firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1、emergency_reboot/1、backup_recovery/1、sentinel_protocol/3/sp_repair、aegis_core/1、counter_intel/3/ci_double、siege_plate/1 | thorn_daemon、infection_isolation、echo_bandwidth | 1 |
| ブルー | 5 | 5-6・5 | 実ルート | 12024 | 67/67 | firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、port_scan/1、ssh_brute/1、ssh_brute/1、emergency_reboot/1、backup_recovery/1、sentinel_protocol/3/sp_repair、aegis_core/1、counter_intel/3/ci_double、siege_plate/2、sentinel_protocol/1 | thorn_daemon、infection_isolation、echo_bandwidth | 1 |
| ブルー | 5 | 8-10・8 | 実ルート | 12024 | 67/67 | firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、ssh_brute/1、ssh_brute/1、emergency_reboot/1、backup_recovery/1、sentinel_protocol/3/sp_repair、aegis_core/1、counter_intel/3/ci_double、siege_plate/3/siege_plate_riposte、sentinel_protocol/2 | thorn_daemon、infection_isolation、echo_bandwidth | 1 |
| ブルー | 5 | 12-14・12 | 実ルート | 12024 | 67/67 | firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、ssh_brute/1、ssh_brute/1、emergency_reboot/1、backup_recovery/1、sentinel_protocol/3/sp_repair、aegis_core/1、counter_intel/3/ci_double、siege_plate/3/siege_plate_riposte、sentinel_protocol/3/sp_repair、sentinel_protocol/2 | thorn_daemon、infection_isolation、echo_bandwidth、zero_trust_key | 1 |
| ウイルス | 0 | entry・1 | 実ルート | 12003 | 66/66 | thermal_spike/3/thermal_melt、thermal_spike/1、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/3/vent_cycle、malware_sample/1、incubation/3/incubation_long、thermal_runaway/1 | thermal_core、fast_cache、echo_defense | 1 |
| ウイルス | 0 | 5-6・5 | 実ルート | 12003 | 66/66 | thermal_spike/3/thermal_melt、thermal_spike/1、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/3/vent_cycle、malware_sample/1、incubation/3/incubation_long、thermal_runaway/3/runaway_contain | thermal_core、fast_cache、echo_defense | 1 |
| ウイルス | 0 | 8-10・8 | 実ルート | 12003 | 47/66 | thermal_spike/3/thermal_melt、thermal_spike/3/thermal_melt、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/3/vent_cycle、malware_sample/1、incubation/3/incubation_long、thermal_runaway/3/runaway_contain、burn_detonate/1 | thermal_core、fast_cache、echo_defense | 1 |
| ウイルス | 0 | 12-14・12 | 実ルート | 12003 | 62/66 | thermal_spike/3/thermal_melt、thermal_spike/3/thermal_melt、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/3/vent_cycle、malware_sample/1、incubation/3/incubation_long、thermal_runaway/3/runaway_contain、burn_detonate/3/det_double、zero_day_pandemic/1 | thermal_core、fast_cache、echo_defense、permission_core | 1 |
| ウイルス | 1 | entry・1 | 実ルート | 12003 | 66/66 | thermal_spike/3/thermal_melt、thermal_spike/1、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/3/vent_cycle、malware_sample/1、incubation/3/incubation_long、thermal_runaway/1 | thermal_core、fast_cache、echo_defense | 1 |
| ウイルス | 1 | 5-6・5 | 実ルート | 12003 | 66/66 | thermal_spike/3/thermal_melt、thermal_spike/1、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/3/vent_cycle、malware_sample/1、incubation/3/incubation_long、thermal_runaway/3/runaway_contain | thermal_core、fast_cache、echo_defense | 1 |
| ウイルス | 1 | 8-10・8 | 実ルート | 12003 | 47/66 | thermal_spike/3/thermal_melt、thermal_spike/3/thermal_melt、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/3/vent_cycle、malware_sample/1、incubation/3/incubation_long、thermal_runaway/3/runaway_contain、burn_detonate/1 | thermal_core、fast_cache、echo_defense | 1 |
| ウイルス | 1 | 12-14・12 | 実ルート | 12003 | 62/66 | thermal_spike/3/thermal_melt、thermal_spike/3/thermal_melt、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/3/vent_cycle、malware_sample/1、incubation/3/incubation_long、thermal_runaway/3/runaway_contain、burn_detonate/3/det_double、zero_day_pandemic/1 | thermal_core、fast_cache、echo_defense、permission_core | 1 |
| ウイルス | 2 | entry・1 | 実ルート | 12003 | 66/66 | thermal_spike/3/thermal_melt、thermal_spike/1、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/3/vent_cycle、malware_sample/1、incubation/3/incubation_long、thermal_runaway/1 | thermal_core、fast_cache、echo_defense | 1 |
| ウイルス | 2 | 5-6・5 | 実ルート | 12003 | 66/66 | thermal_spike/3/thermal_melt、thermal_spike/1、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/3/vent_cycle、malware_sample/1、incubation/3/incubation_long、thermal_runaway/3/runaway_contain | thermal_core、fast_cache、echo_defense | 1 |
| ウイルス | 2 | 8-10・8 | 実ルート | 12003 | 42/66 | thermal_spike/3/thermal_melt、thermal_spike/3/thermal_melt、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/3/vent_cycle、malware_sample/1、incubation/3/incubation_long、thermal_runaway/3/runaway_contain、burn_detonate/1 | thermal_core、fast_cache、echo_defense | 1 |
| ウイルス | 2 | 12-14・12 | 実ルート | 12003 | 55/66 | thermal_spike/3/thermal_melt、thermal_spike/3/thermal_melt、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/3/vent_cycle、malware_sample/1、incubation/3/incubation_long、thermal_runaway/3/runaway_contain、burn_detonate/3/det_double、zero_day_pandemic/1 | thermal_core、fast_cache、echo_defense、permission_core | 1 |
| ウイルス | 3 | entry・1 | 実ルート | 12003 | 63/63 | thermal_spike/3/thermal_melt、thermal_spike/1、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/3/vent_cycle、malware_sample/1、incubation/3/incubation_long、thermal_runaway/1 | thermal_core、fast_cache、echo_defense | 1 |
| ウイルス | 3 | 5-6・5 | 実ルート | 12003 | 63/63 | thermal_spike/3/thermal_melt、thermal_spike/1、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/3/vent_cycle、malware_sample/1、incubation/3/incubation_long、thermal_runaway/3/runaway_contain | thermal_core、fast_cache、echo_defense | 1 |
| ウイルス | 3 | 8-10・8 | 実ルート | 12003 | 38/63 | thermal_spike/3/thermal_melt、thermal_spike/3/thermal_melt、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/3/vent_cycle、malware_sample/1、incubation/3/incubation_long、thermal_runaway/3/runaway_contain、burn_detonate/1 | thermal_core、fast_cache、echo_defense | 1 |
| ウイルス | 3 | 12-14・12 | 実ルート | 12003 | 50/63 | thermal_spike/3/thermal_melt、thermal_spike/3/thermal_melt、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/3/vent_cycle、malware_sample/1、incubation/3/incubation_long、thermal_runaway/3/runaway_contain、burn_detonate/3/det_double、zero_day_pandemic/1 | thermal_core、fast_cache、echo_defense、permission_core | 1 |
| ウイルス | 4 | entry・1 | 実ルート | 12034 | 60/60 | thermal_spike/1、thermal_spike/1、burn_detonate/3/det_all、dns_spoof/1、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、emergency_reboot/3/emergency_reboot_shield、thermal_front/3/thermal_front_flash、emergency_reboot/1、zero_trust/3/zt_least、thermal_front/1、zero_trust/3/zt_least、coolant_loop/1 | thermal_core、packet_cache、echo_analysis | 1 |
| ウイルス | 4 | 5-6・5 | 実ルート | 12034 | 60/60 | thermal_spike/1、thermal_spike/1、burn_detonate/3/det_all、dns_spoof/1、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、emergency_reboot/3/emergency_reboot_shield、thermal_front/3/thermal_front_flash、emergency_reboot/1、zero_trust/3/zt_least、thermal_front/1、zero_trust/3/zt_least、coolant_loop/3/coolant_flush、emergency_reboot/1、sandbox_guard/1 | thermal_core、packet_cache、echo_analysis | 1 |
| ウイルス | 4 | 8-10・8 | 実ルート | 12034 | 60/60 | thermal_spike/1、thermal_spike/1、burn_detonate/3/det_all、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、emergency_reboot/3/emergency_reboot_shield、thermal_front/3/thermal_front_flash、emergency_reboot/1、zero_trust/3/zt_least、thermal_front/1、zero_trust/3/zt_least、coolant_loop/3/coolant_flush、emergency_reboot/1、sandbox_guard/2、privilege_reset/1 | thermal_core、packet_cache、echo_analysis | 1 |
| ウイルス | 4 | 12-14・12 | 実ルート | 12034 | 56/60 | thermal_spike/1、thermal_spike/1、burn_detonate/3/det_all、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、emergency_reboot/3/emergency_reboot_shield、thermal_front/3/thermal_front_flash、emergency_reboot/1、zero_trust/3/zt_least、thermal_front/1、zero_trust/3/zt_least、coolant_loop/3/coolant_flush、emergency_reboot/1、sandbox_guard/3/sb_analyze、privilege_reset/3/reset_lockdown | thermal_core、packet_cache、echo_analysis、overclock_bus | 1 |
| ウイルス | 5 | entry・1 | 実ルート | 12038 | 60/60 | thermal_spike/1、thermal_spike/1、burn_detonate/3/det_all、dns_spoof/1、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、thermal_runaway/1、zero_day_pandemic/1、heat_shield/3/shield_ceramic、waf_rule/1、coolant_loop/2、zero_trust/3/zt_least、incident_response/1、spark_gap/1 | thermal_core、full_analysis、overclock_bus、echo_defense | 1 |
| ウイルス | 5 | 5-6・5 | 実ルート | 12038 | 60/60 | thermal_spike/1、thermal_spike/1、burn_detonate/3/det_all、dns_spoof/1、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、thermal_runaway/1、zero_day_pandemic/1、heat_shield/3/shield_ceramic、waf_rule/1、coolant_loop/3/coolant_flush、zero_trust/3/zt_least、incident_response/1、spark_gap/2、exhaust_vent/1 | thermal_core、full_analysis、overclock_bus、echo_defense | 1 |
| ウイルス | 5 | 8-10・8 | 実ルート | 12038 | 60/60 | thermal_spike/1、thermal_spike/1、burn_detonate/3/det_all、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、thermal_runaway/1、zero_day_pandemic/1、heat_shield/3/shield_ceramic、waf_rule/1、coolant_loop/3/coolant_flush、zero_trust/3/zt_least、incident_response/1、spark_gap/2、exhaust_vent/2 | thermal_core、full_analysis、overclock_bus、echo_defense | 1 |
| ウイルス | 5 | 12-14・12 | 実ルート | 12038 | 54/60 | thermal_spike/1、thermal_spike/1、burn_detonate/3/det_all、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、thermal_runaway/1、zero_day_pandemic/1、heat_shield/3/shield_ceramic、waf_rule/1、coolant_loop/3/coolant_flush、zero_trust/3/zt_least、incident_response/1、spark_gap/3/spark_arc、exhaust_vent/3/vent_purge、supply_chain/1、supply_chain/1 | thermal_core、full_analysis、overclock_bus、echo_defense、xp_amp | 1 |

### ACT 3

| チーム | Lv. | 採取帯・階 | 採取元 | ランシード | HP | デッキ | レリック | ツール数 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 標準 | 0 | entry・1 | 実ルート | 12004 | 73/73 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、route_switch/3/route_switch_fallback、privilege_reset/3/reset_lockdown、daemon_orchestrator/1、incident_response/3/ir_containment、graceful_shutdown/3/shutdown_force/repair、zero_trust/3/zt_least、graceful_shutdown/3/shutdown_force、zero_trust/3/zt_least、microservice/3/ms_mesh、infected_file/1、quantum_decrypt/1 | tactical_processor、auto_analysis、echo_defense、fast_cache、genesis_backup | 1 |
| 標準 | 0 | 5-6・5 | 実ルート | 12004 | 73/73 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、load_balancer/1、port_scan/2、session_hijack/1、route_switch/3/route_switch_fallback、privilege_reset/3/reset_lockdown、daemon_orchestrator/1、incident_response/3/ir_containment、graceful_shutdown/3/shutdown_force/repair、zero_trust/3/zt_least、graceful_shutdown/3/shutdown_force、zero_trust/3/zt_least、microservice/3/ms_mesh、infected_file/1、quantum_decrypt/1 | tactical_processor、auto_analysis、echo_defense、fast_cache、genesis_backup | 1 |
| 標準 | 0 | 8-10・8 | 実ルート | 12004 | 73/73 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、load_balancer/1、port_scan/3/scan_full、session_hijack/1、route_switch/3/route_switch_fallback、privilege_reset/3/reset_lockdown、daemon_orchestrator/1、incident_response/3/ir_containment、graceful_shutdown/3/shutdown_force/repair、zero_trust/3/zt_least、graceful_shutdown/3/shutdown_force、zero_trust/3/zt_least、microservice/3/ms_mesh、quantum_decrypt/1、privilege_reset/2 | tactical_processor、auto_analysis、echo_defense、fast_cache、genesis_backup、adaptive_filter | 1 |
| 標準 | 0 | 12-14・12 | 実ルート | 12004 | 73/73 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、load_balancer/1、port_scan/3/scan_full、session_hijack/1、route_switch/3/route_switch_fallback、privilege_reset/3/reset_lockdown、daemon_orchestrator/1、incident_response/3/ir_containment、graceful_shutdown/3/shutdown_force/repair、zero_trust/3/zt_least、graceful_shutdown/3/shutdown_force、zero_trust/3/zt_least、microservice/3/ms_mesh、quantum_decrypt/2、privilege_reset/3/reset_lockdown | tactical_processor、auto_analysis、echo_defense、fast_cache、genesis_backup、adaptive_filter、strike_chip | 1 |
| 標準 | 1 | entry・1 | 実ルート | 12004 | 73/73 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、route_switch/3/route_switch_fallback、privilege_reset/3/reset_lockdown、daemon_orchestrator/1、incident_response/3/ir_containment、graceful_shutdown/3/shutdown_force/repair、zero_trust/3/zt_least、graceful_shutdown/3/shutdown_force、zero_trust/3/zt_least、microservice/3/ms_mesh、infected_file/1、quantum_decrypt/1 | tactical_processor、auto_analysis、echo_defense、fast_cache、genesis_backup | 1 |
| 標準 | 1 | 5-6・5 | 実ルート | 12004 | 73/73 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、load_balancer/1、port_scan/2、session_hijack/1、route_switch/3/route_switch_fallback、privilege_reset/3/reset_lockdown、daemon_orchestrator/1、incident_response/3/ir_containment、graceful_shutdown/3/shutdown_force/repair、zero_trust/3/zt_least、graceful_shutdown/3/shutdown_force、zero_trust/3/zt_least、microservice/3/ms_mesh、infected_file/1、quantum_decrypt/1 | tactical_processor、auto_analysis、echo_defense、fast_cache、genesis_backup | 1 |
| 標準 | 1 | 8-10・8 | 実ルート | 12004 | 73/73 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、load_balancer/1、port_scan/3/scan_full、session_hijack/1、route_switch/3/route_switch_fallback、privilege_reset/3/reset_lockdown、daemon_orchestrator/1、incident_response/3/ir_containment、graceful_shutdown/3/shutdown_force/repair、zero_trust/3/zt_least、graceful_shutdown/3/shutdown_force、zero_trust/3/zt_least、microservice/3/ms_mesh、quantum_decrypt/1、privilege_reset/2 | tactical_processor、auto_analysis、echo_defense、fast_cache、genesis_backup、adaptive_filter | 1 |
| 標準 | 1 | 12-14・12 | 実ルート | 12004 | 73/73 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、load_balancer/1、port_scan/3/scan_full、session_hijack/1、route_switch/3/route_switch_fallback、privilege_reset/3/reset_lockdown、daemon_orchestrator/1、incident_response/3/ir_containment、graceful_shutdown/3/shutdown_force/repair、zero_trust/3/zt_least、graceful_shutdown/3/shutdown_force、zero_trust/3/zt_least、microservice/3/ms_mesh、quantum_decrypt/2、privilege_reset/3/reset_lockdown | tactical_processor、auto_analysis、echo_defense、fast_cache、genesis_backup、adaptive_filter、strike_chip | 1 |
| 標準 | 2 | entry・1 | 実ルート | 12052 | 65/65 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、load_balancer/1、port_scan/2、session_hijack/1、quantum_decrypt/1、graceful_shutdown/3/shutdown_force、route_switch/3/route_switch_fallback、zero_trust/3/zt_least、full_stack/3/fullstack_devops、route_switch/3/route_switch_fallback、burst_budget/3/burst_budget_brief、threat_hunt/3/hunt_hypothesis、overvolt/3/ov_surge、overvolt/3/ov_surge | tactical_processor、xp_amp、packet_cache、full_analysis、echo_compression、zero_trust_key、genesis_compute | 1 |
| 標準 | 2 | 5-6・5 | 実ルート | 12052 | 58/65 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、load_balancer/1、port_scan/3/scan_full、session_hijack/1、quantum_decrypt/3/qd_instant、graceful_shutdown/3/shutdown_force、route_switch/3/route_switch_fallback、zero_trust/3/zt_least、full_stack/3/fullstack_devops、route_switch/3/route_switch_fallback、burst_budget/3/burst_budget_brief、threat_hunt/3/hunt_hypothesis、overvolt/3/ov_surge、overvolt/3/ov_surge | tactical_processor、xp_amp、packet_cache、full_analysis、echo_compression、zero_trust_key、genesis_compute | 1 |
| 標準 | 2 | 8-10・8 | 実ルート | 12052 | 51/65 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、load_balancer/1、port_scan/3/scan_full、session_hijack/3/hijack_token、quantum_decrypt/3/qd_instant、graceful_shutdown/3/shutdown_force、route_switch/3/route_switch_fallback、zero_trust/3/zt_least、full_stack/3/fullstack_devops、route_switch/3/route_switch_fallback、burst_budget/3/burst_budget_brief、threat_hunt/3/hunt_hypothesis、overvolt/3/ov_surge、overvolt/3/ov_surge | tactical_processor、xp_amp、packet_cache、full_analysis、echo_compression、zero_trust_key、genesis_compute | 1 |
| 標準 | 2 | 12-14・12 | 実ルート | 12052 | 58/65 | ssh_brute/3/ssh_rapid、ssh_brute/2、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、load_balancer/1、port_scan/3/scan_full、session_hijack/3/hijack_token、quantum_decrypt/3/qd_instant、graceful_shutdown/3/shutdown_force、route_switch/3/route_switch_fallback、zero_trust/3/zt_least、full_stack/3/fullstack_devops、route_switch/3/route_switch_fallback、burst_budget/3/burst_budget_brief、threat_hunt/3/hunt_hypothesis、overvolt/3/ov_surge、overvolt/3/ov_surge | tactical_processor、xp_amp、packet_cache、full_analysis、echo_compression、zero_trust_key、genesis_compute、evolution_catalyst、reserve_cell | 1 |
| 標準 | 3 | entry・1 | 実ルート | 12041 | 62/62 | ssh_brute/3/ssh_breaker、route_switch/3/route_switch_shortcut、route_switch/3/route_switch_shortcut、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/3/hijack_token、full_stack/3/fullstack_front、overvolt/3/ov_surge、pipeline_loop/1、microservice/3/ms_mesh、full_stack/3/fullstack_front、full_stack/1、overvolt/3/ov_surge、zero_day_infection/1 | tactical_processor、defense_chip、forensics_lab、echo_bandwidth、xp_amp、genesis_forbidden | 2 |
| 標準 | 3 | 5-6・5 | 実ルート | 12041 | 62/62 | ssh_brute/3/ssh_breaker、route_switch/3/route_switch_shortcut、route_switch/3/route_switch_shortcut、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/3/hijack_token、full_stack/3/fullstack_front、overvolt/3/ov_surge、pipeline_loop/2、microservice/3/ms_mesh、full_stack/3/fullstack_front、full_stack/3/fullstack_front、overvolt/3/ov_surge、zero_day_infection/1 | tactical_processor、defense_chip、forensics_lab、echo_bandwidth、xp_amp、genesis_forbidden | 2 |
| 標準 | 3 | 8-10・8 | 実ルート | 12041 | 62/62 | ssh_brute/3/ssh_breaker、route_switch/3/route_switch_shortcut、route_switch/3/route_switch_shortcut、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/3/hijack_token、full_stack/3/fullstack_front、overvolt/3/ov_surge、pipeline_loop/3/pipe_guard、microservice/3/ms_mesh、full_stack/3/fullstack_front、full_stack/3/fullstack_front、overvolt/3/ov_surge、curse_backdoor/1 | tactical_processor、defense_chip、forensics_lab、echo_bandwidth、xp_amp、genesis_forbidden | 2 |
| 標準 | 3 | 12-14・12 | 実ルート | 12041 | 62/62 | ssh_brute/3/ssh_breaker、route_switch/3/route_switch_shortcut、route_switch/3/route_switch_shortcut、firewall/1、firewall/1、firewall/1、load_balancer/1、port_scan/3/scan_full、session_hijack/3/hijack_token、full_stack/3/fullstack_front、overvolt/3/ov_surge、pipeline_loop/3/pipe_guard、microservice/3/ms_mesh、full_stack/3/fullstack_front、full_stack/3/fullstack_front、overvolt/3/ov_surge、curse_backdoor/1 | tactical_processor、defense_chip、forensics_lab、echo_bandwidth、xp_amp、genesis_forbidden、encrypted_vpn | 2 |
| 標準 | 4 | entry・1 | 実ルート | 12052 | 59/59 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、load_balancer/1、port_scan/1、session_hijack/1、quantum_decrypt/1、graceful_shutdown/3/shutdown_force、route_switch/3/route_switch_fallback、zero_trust/3/zt_least、full_stack/3/fullstack_devops、route_switch/2、burst_budget/3/burst_budget_brief、threat_hunt/3/hunt_hypothesis、overvolt/3/ov_surge、overvolt/3/ov_surge | tactical_processor、xp_amp、packet_cache、full_analysis、echo_compression、zero_trust_key、genesis_compute | 1 |
| 標準 | 4 | 5-6・5 | 実ルート | 12052 | 51/59 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、firewall/1、load_balancer/1、port_scan/3/scan_full、session_hijack/1、quantum_decrypt/1、graceful_shutdown/3/shutdown_force、route_switch/3/route_switch_fallback、zero_trust/3/zt_least、full_stack/3/fullstack_devops、route_switch/3/route_switch_fallback、burst_budget/3/burst_budget_brief、threat_hunt/3/hunt_hypothesis、overvolt/3/ov_surge、overvolt/3/ov_surge | tactical_processor、xp_amp、packet_cache、full_analysis、echo_compression、zero_trust_key、genesis_compute | 1 |
| 標準 | 4 | 8-10・8 | 実ルート | 12052 | 34/59 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、load_balancer/1、port_scan/3/scan_full、session_hijack/1、quantum_decrypt/3/qd_instant、graceful_shutdown/3/shutdown_force、route_switch/3/route_switch_fallback、zero_trust/3/zt_least、full_stack/3/fullstack_devops、route_switch/3/route_switch_fallback、burst_budget/3/burst_budget_brief、threat_hunt/3/hunt_hypothesis、overvolt/3/ov_surge、overvolt/3/ov_surge | tactical_processor、xp_amp、packet_cache、full_analysis、echo_compression、zero_trust_key、genesis_compute | 1 |
| 標準 | 4 | 12-14・12 | 実ルート | 12052 | 22/59 | ssh_brute/2、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、load_balancer/1、port_scan/3/scan_full、session_hijack/3/hijack_token、quantum_decrypt/3/qd_instant、graceful_shutdown/3/shutdown_force、route_switch/3/route_switch_fallback、zero_trust/3/zt_least、full_stack/3/fullstack_devops、route_switch/3/route_switch_fallback、burst_budget/3/burst_budget_brief、threat_hunt/3/hunt_hypothesis、overvolt/3/ov_surge、overvolt/3/ov_surge | tactical_processor、xp_amp、packet_cache、full_analysis、echo_compression、zero_trust_key、genesis_compute、evolution_catalyst、reserve_cell | 1 |
| 標準 | 5 | entry・1 | 実ルート | 12075 | 53/53 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、load_balancer/1、port_scan/3/scan_full、session_hijack/1、cron_daemon/1、quantum_decrypt/1、sandbox_guard/3/sb_analyze、port_scan/3/scan_full、job_scheduler/3/sched_cron、full_stack/3/fullstack_devops、full_stack/3/fullstack_devops、full_stack/2 | tactical_processor、defense_chip、echo_bandwidth、thorn_daemon、full_analysis、genesis_backup | 2 |
| 標準 | 5 | 5-6・5 | 実ルート | 12075 | 36/53 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、load_balancer/1、port_scan/3/scan_full、session_hijack/1、cron_daemon/1、quantum_decrypt/2、sandbox_guard/3/sb_analyze、port_scan/3/scan_full、job_scheduler/3/sched_cron、full_stack/3/fullstack_devops、full_stack/3/fullstack_devops、full_stack/3/fullstack_devops、curse_backdoor/1 | tactical_processor、defense_chip、echo_bandwidth、thorn_daemon、full_analysis、genesis_backup | 2 |
| 標準 | 5 | 8-10・8 | 実ルート | 12075 | 17/53 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、load_balancer/1、port_scan/3/scan_full、session_hijack/1、cron_daemon/1、quantum_decrypt/3/qd_instant、sandbox_guard/3/sb_analyze、port_scan/3/scan_full、job_scheduler/3/sched_cron、full_stack/3/fullstack_devops、full_stack/3/fullstack_devops、full_stack/3/fullstack_devops | tactical_processor、defense_chip、echo_bandwidth、thorn_daemon、full_analysis、genesis_backup | 2 |
| 標準 | 5 | 12-14・12 | 実ルート | 12075 | 18/53 | ssh_brute/1、ssh_brute/1、route_switch/3/route_switch_fallback、route_switch/3/route_switch_fallback、firewall/1、load_balancer/1、port_scan/3/scan_full、session_hijack/3/hijack_token、cron_daemon/1、quantum_decrypt/3/qd_instant、sandbox_guard/3/sb_analyze、port_scan/3/scan_full、job_scheduler/3/sched_cron、full_stack/3/fullstack_devops、full_stack/3/fullstack_devops、full_stack/3/fullstack_devops | tactical_processor、defense_chip、echo_bandwidth、thorn_daemon、full_analysis、genesis_backup、weak_scanner | 2 |
| レッド | 0 | entry・1 | 実ルート | 12004 | 68/68 | ssh_brute/2、ssh_brute/1、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、port_scan/1、rapid_entry/1、session_hijack/3/hijack_token、blood_clock/3/bc_berserk、desperate_breach/3/db_reckless/repair、overkill_protocol/3/overkill_pierce、zero_day/3/zd_chain、railgun_exploit/3/rg_headshot、infected_file/1、botnet_swarm/3/swarm_mirai | auto_scraper、defense_chip、echo_defense、fast_cache、genesis_backup | 1 |
| レッド | 0 | 5-6・5 | 実ルート | 12004 | 64/68 | ssh_brute/3/ssh_rapid、ssh_brute/2、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、port_scan/1、rapid_entry/1、session_hijack/3/hijack_token、blood_clock/3/bc_berserk、desperate_breach/3/db_reckless/repair、overkill_protocol/3/overkill_pierce、zero_day/3/zd_chain、railgun_exploit/3/rg_headshot、infected_file/1、botnet_swarm/3/swarm_mirai | auto_scraper、defense_chip、echo_defense、fast_cache、genesis_backup | 1 |
| レッド | 0 | 8-10・8 | 実ルート | 12004 | 58/68 | ssh_brute/3/ssh_rapid、ssh_brute/3/ssh_rapid、target_queue/3/target_queue_quick、fuzz_probe/2、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、port_scan/1、rapid_entry/1、session_hijack/3/hijack_token、blood_clock/3/bc_berserk、desperate_breach/3/db_reckless/repair、overkill_protocol/3/overkill_pierce、zero_day/3/zd_chain、railgun_exploit/3/rg_headshot、botnet_swarm/3/swarm_mirai | auto_scraper、defense_chip、echo_defense、fast_cache、genesis_backup、forensics_lab | 1 |
| レッド | 0 | 12-14・12 | 実ルート | 12004 | 58/68 | ssh_brute/3/ssh_rapid、ssh_brute/3/ssh_rapid、target_queue/3/target_queue_quick、fuzz_probe/3/fuzz_guided、fuzz_probe/3/fuzz_guided、sql_injection/3/sqli_union、firewall/1、port_scan/1、rapid_entry/1、session_hijack/3/hijack_token、blood_clock/3/bc_berserk、desperate_breach/3/db_reckless/repair、overkill_protocol/3/overkill_pierce、zero_day/3/zd_chain、railgun_exploit/3/rg_headshot、botnet_swarm/3/swarm_mirai | auto_scraper、defense_chip、echo_defense、fast_cache、genesis_backup、forensics_lab、collector | 1 |
| レッド | 1 | entry・1 | 実ルート | 12022 | 60/60 | ssh_brute/1、ssh_brute/1、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、railgun_exploit/3/rg_headshot、war_dialing/3/dial_auto、ids_alert/2、botnet_swarm/3/swarm_mirai、tls_shield/3/tls_mtls、zero_day/3/zd_chain、kernel_panic/3/kp_ring0、zero_day_infection/1 | auto_scraper、zero_trust_key、echo_bandwidth、reseller、genesis_forbidden | 1 |
| レッド | 1 | 5-6・5 | 実ルート | 12022 | 60/60 | ssh_brute/1、ssh_brute/1、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/2、firewall/1、port_scan/1、railgun_exploit/3/rg_headshot、war_dialing/3/dial_auto、ids_alert/3/ids_autoblock、botnet_swarm/3/swarm_mirai、tls_shield/3/tls_mtls、zero_day/3/zd_chain、kernel_panic/3/kp_ring0、zero_day_infection/1 | auto_scraper、zero_trust_key、echo_bandwidth、reseller、genesis_forbidden | 1 |
| レッド | 1 | 8-10・8 | 実ルート | 12022 | 60/60 | ssh_brute/1、ssh_brute/1、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/3/fw_layered、firewall/2、port_scan/1、railgun_exploit/3/rg_headshot、war_dialing/3/dial_auto、ids_alert/3/ids_autoblock、botnet_swarm/3/swarm_mirai、tls_shield/3/tls_mtls、zero_day/3/zd_chain、kernel_panic/3/kp_ring0 | auto_scraper、zero_trust_key、echo_bandwidth、reseller、genesis_forbidden、permission_core | 1 |
| レッド | 1 | 12-14・12 | 実ルート | 12022 | 50/60 | ssh_brute/2、ssh_brute/1、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/3/fw_layered、firewall/3/fw_layered、port_scan/1、railgun_exploit/3/rg_headshot、war_dialing/3/dial_auto、ids_alert/3/ids_autoblock、botnet_swarm/3/swarm_mirai、tls_shield/3/tls_mtls、zero_day/3/zd_chain、kernel_panic/3/kp_ring0 | auto_scraper、zero_trust_key、echo_bandwidth、reseller、genesis_forbidden、permission_core、reverse_cpu、thermal_core、tool_case | 1 |
| レッド | 2 | entry・1 | 実ルート | 12022 | 60/60 | ssh_brute/1、ssh_brute/1、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、firewall/1、port_scan/1、railgun_exploit/3/rg_headshot、war_dialing/3/dial_auto、ids_alert/2、botnet_swarm/3/swarm_mirai、tls_shield/3/tls_mtls、zero_day/3/zd_chain、kernel_panic/3/kp_ring0、zero_day_infection/1 | auto_scraper、zero_trust_key、echo_bandwidth、reseller、genesis_forbidden | 1 |
| レッド | 2 | 5-6・5 | 実ルート | 12022 | 59/60 | ssh_brute/1、ssh_brute/1、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/2、firewall/1、port_scan/1、railgun_exploit/3/rg_headshot、war_dialing/3/dial_auto、ids_alert/3/ids_autoblock、botnet_swarm/3/swarm_mirai、tls_shield/3/tls_mtls、zero_day/3/zd_chain、kernel_panic/3/kp_ring0、zero_day_infection/1 | auto_scraper、zero_trust_key、echo_bandwidth、reseller、genesis_forbidden | 1 |
| レッド | 2 | 8-10・8 | 実ルート | 12022 | 60/60 | ssh_brute/1、ssh_brute/1、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/3/fw_layered、firewall/2、port_scan/1、railgun_exploit/3/rg_headshot、war_dialing/3/dial_auto、ids_alert/3/ids_autoblock、botnet_swarm/3/swarm_mirai、tls_shield/3/tls_mtls、zero_day/3/zd_chain、kernel_panic/3/kp_ring0 | auto_scraper、zero_trust_key、echo_bandwidth、reseller、genesis_forbidden、permission_core | 1 |
| レッド | 2 | 12-14・12 | 実ルート | 12022 | 48/60 | ssh_brute/2、ssh_brute/1、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/3/fw_layered、firewall/3/fw_layered、port_scan/1、railgun_exploit/3/rg_headshot、war_dialing/3/dial_auto、ids_alert/3/ids_autoblock、botnet_swarm/3/swarm_mirai、tls_shield/3/tls_mtls、zero_day/3/zd_chain、kernel_panic/3/kp_ring0 | auto_scraper、zero_trust_key、echo_bandwidth、reseller、genesis_forbidden、permission_core、reverse_cpu、thermal_core、tool_case | 1 |
| レッド | 3 | entry・1 | 実ルート | 12004 | 65/65 | ssh_brute/1、ssh_brute/1、target_queue/1、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、port_scan/1、rapid_entry/1、session_hijack/3/hijack_token、blood_clock/3/bc_berserk、desperate_breach/3/db_reckless/repair、overkill_protocol/3/overkill_pierce、zero_day/3/zd_chain、railgun_exploit/3/rg_headshot、infected_file/1、botnet_swarm/3/swarm_mirai | auto_scraper、defense_chip、echo_defense、fast_cache、genesis_backup | 1 |
| レッド | 3 | 5-6・5 | 実ルート | 12004 | 63/65 | ssh_brute/1、ssh_brute/1、target_queue/2、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、port_scan/1、rapid_entry/1、session_hijack/3/hijack_token、blood_clock/3/bc_berserk、desperate_breach/3/db_reckless/repair、overkill_protocol/3/overkill_pierce、zero_day/3/zd_chain、railgun_exploit/3/rg_headshot、infected_file/1、botnet_swarm/3/swarm_mirai | auto_scraper、defense_chip、echo_defense、fast_cache、genesis_backup | 1 |
| レッド | 3 | 8-10・8 | 実ルート | 12004 | 54/65 | ssh_brute/2、ssh_brute/1、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、port_scan/1、rapid_entry/1、session_hijack/3/hijack_token、blood_clock/3/bc_berserk、desperate_breach/3/db_reckless/repair、overkill_protocol/3/overkill_pierce、zero_day/3/zd_chain、railgun_exploit/3/rg_headshot、botnet_swarm/3/swarm_mirai | auto_scraper、defense_chip、echo_defense、fast_cache、genesis_backup、forensics_lab | 1 |
| レッド | 3 | 12-14・12 | 実ルート | 12004 | 54/65 | ssh_brute/3/ssh_rapid、ssh_brute/3/ssh_rapid、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、port_scan/1、rapid_entry/1、session_hijack/3/hijack_token、blood_clock/3/bc_berserk、desperate_breach/3/db_reckless/repair、overkill_protocol/3/overkill_pierce、zero_day/3/zd_chain、railgun_exploit/3/rg_headshot、botnet_swarm/3/swarm_mirai | auto_scraper、defense_chip、echo_defense、fast_cache、genesis_backup、forensics_lab、collector | 1 |
| レッド | 4 | entry・1 | 実ルート | 12167 | 54/54 | ssh_brute/3/ssh_rapid、ssh_brute/2/defend、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、port_scan/1、rapid_entry/1、zero_click/3/zero_click_chain、zero_day/3/zd_chain、zero_day/3/zd_chain、botnet_swarm/3/swarm_mirai、privilege_reset/3/reset_lockdown/fast | auto_scraper、reserve_cell、overclock_bus、backup_core、echo_analysis、packet_cache、genesis_rebuild | 1 |
| レッド | 4 | 5-6・5 | 実ルート | 12167 | 54/54 | ssh_brute/3/ssh_rapid、ssh_brute/3/ssh_rapid/defend、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、port_scan/1、rapid_entry/1、zero_click/3/zero_click_chain、zero_day/3/zd_chain、zero_day/3/zd_chain、botnet_swarm/3/swarm_mirai、privilege_reset/3/reset_lockdown/fast、infected_file/1、ai_fuzzer/2 | auto_scraper、reserve_cell、overclock_bus、backup_core、echo_analysis、packet_cache、genesis_rebuild | 1 |
| レッド | 4 | 8-10・8 | 実ルート | 12167 | 54/54 | ssh_brute/3/ssh_rapid、ssh_brute/3/ssh_rapid/defend、target_queue/3/target_queue_quick、fuzz_probe/2、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、port_scan/1、rapid_entry/1、zero_click/3/zero_click_chain、zero_day/3/zd_chain、zero_day/3/zd_chain、botnet_swarm/3/swarm_mirai、privilege_reset/3/reset_lockdown/fast、ai_fuzzer/3/ai_repurpose | auto_scraper、reserve_cell、overclock_bus、backup_core、echo_analysis、packet_cache、genesis_rebuild、reverse_cpu | 1 |
| レッド | 4 | 12-14・12 | 実ルート | 12167 | 54/54 | ssh_brute/3/ssh_rapid、ssh_brute/3/ssh_rapid/defend、target_queue/3/target_queue_quick、fuzz_probe/3/fuzz_guided、fuzz_probe/2/repair、sql_injection/3/sqli_union、firewall/1、port_scan/1、rapid_entry/1、zero_click/3/zero_click_chain、zero_day/3/zd_chain、zero_day/3/zd_chain、botnet_swarm/3/swarm_mirai、privilege_reset/3/reset_lockdown/fast、ai_fuzzer/3/ai_repurpose、curse_backdoor/1 | auto_scraper、reserve_cell、overclock_bus、backup_core、echo_analysis、packet_cache、genesis_rebuild、reverse_cpu、curse_quarantine、auto_analysis | 1 |
| レッド | 5 | entry・1 | 実ルート | 12167 | 54/54 | ssh_brute/3/ssh_rapid、ssh_brute/2/defend、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、port_scan/1、rapid_entry/1、zero_click/3/zero_click_chain、zero_day/3/zd_chain、zero_day/3/zd_chain、botnet_swarm/3/swarm_mirai、privilege_reset/3/reset_lockdown/fast | auto_scraper、reserve_cell、overclock_bus、backup_core、echo_analysis、packet_cache、genesis_rebuild | 1 |
| レッド | 5 | 5-6・5 | 実ルート | 12167 | 54/54 | ssh_brute/3/ssh_rapid、ssh_brute/3/ssh_rapid/defend、target_queue/3/target_queue_quick、fuzz_probe/1、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、port_scan/1、rapid_entry/1、zero_click/3/zero_click_chain、zero_day/3/zd_chain、zero_day/3/zd_chain、botnet_swarm/3/swarm_mirai、privilege_reset/3/reset_lockdown/fast、infected_file/1、ai_fuzzer/2 | auto_scraper、reserve_cell、overclock_bus、backup_core、echo_analysis、packet_cache、genesis_rebuild | 1 |
| レッド | 5 | 8-10・8 | 実ルート | 12167 | 54/54 | ssh_brute/3/ssh_rapid、ssh_brute/3/ssh_rapid/defend、target_queue/3/target_queue_quick、fuzz_probe/2、fuzz_probe/1、sql_injection/3/sqli_union、firewall/1、port_scan/1、rapid_entry/1、zero_click/3/zero_click_chain、zero_day/3/zd_chain、zero_day/3/zd_chain、botnet_swarm/3/swarm_mirai、privilege_reset/3/reset_lockdown/fast、ai_fuzzer/3/ai_repurpose | auto_scraper、reserve_cell、overclock_bus、backup_core、echo_analysis、packet_cache、genesis_rebuild、reverse_cpu | 1 |
| レッド | 5 | 12-14・12 | 実ルート | 12167 | 54/54 | ssh_brute/3/ssh_rapid、ssh_brute/3/ssh_rapid/defend、target_queue/3/target_queue_quick、fuzz_probe/3/fuzz_guided、fuzz_probe/2/repair、sql_injection/3/sqli_union、firewall/1、port_scan/1、rapid_entry/1、zero_click/3/zero_click_chain、zero_day/3/zd_chain、zero_day/3/zd_chain、botnet_swarm/3/swarm_mirai、privilege_reset/3/reset_lockdown/fast、ai_fuzzer/3/ai_repurpose、curse_backdoor/1 | auto_scraper、reserve_cell、overclock_bus、backup_core、echo_analysis、packet_cache、genesis_rebuild、reverse_cpu、curse_quarantine、auto_analysis | 1 |
| ブルー | 0 | entry・1 | 実ルート | 12004 | 73/73 | firewall/1、firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、ssh_brute/1、ssh_brute/1、xss_reflect/3/xss_stored、privilege_reset/3/reset_lockdown、counter_signal/3/counter_signal_echo、sandbox_guard/3/sb_analyze、siege_plate/3/siege_plate_riposte/repair、air_gap/3/airgap_vault、sentinel_protocol/3/sp_repair、infected_file/1、aegis_core/3/aegis_bastion | thorn_daemon、defense_chip、echo_defense、fast_cache、genesis_backup | 1 |
| ブルー | 0 | 5-6・5 | 実ルート | 12004 | 73/73 | firewall/1、firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/2、ssh_brute/1、ssh_brute/1、xss_reflect/3/xss_stored、privilege_reset/3/reset_lockdown、counter_signal/3/counter_signal_echo、sandbox_guard/3/sb_analyze、siege_plate/3/siege_plate_riposte/repair、air_gap/3/airgap_vault、sentinel_protocol/3/sp_repair、infected_file/1、aegis_core/3/aegis_bastion | thorn_daemon、defense_chip、echo_defense、fast_cache、genesis_backup | 1 |
| ブルー | 0 | 8-10・8 | 実ルート | 12004 | 73/73 | firewall/1、firewall/1、mirror_wall/2、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/3/waf_strict、ssh_brute/1、ssh_brute/1、xss_reflect/3/xss_stored、privilege_reset/3/reset_lockdown、counter_signal/3/counter_signal_echo、sandbox_guard/3/sb_analyze、siege_plate/3/siege_plate_riposte/repair、air_gap/3/airgap_vault、sentinel_protocol/3/sp_repair、aegis_core/3/aegis_bastion | thorn_daemon、defense_chip、echo_defense、fast_cache、genesis_backup、adaptive_filter | 1 |
| ブルー | 0 | 12-14・12 | 実ルート | 12004 | 73/73 | firewall/2、firewall/1、mirror_wall/3/mirror_wall_plate、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/3/waf_strict、ssh_brute/1、ssh_brute/1、xss_reflect/3/xss_stored、privilege_reset/3/reset_lockdown、counter_signal/3/counter_signal_echo、sandbox_guard/3/sb_analyze、siege_plate/3/siege_plate_riposte/repair、air_gap/3/airgap_vault、sentinel_protocol/3/sp_repair、aegis_core/3/aegis_bastion | thorn_daemon、defense_chip、echo_defense、fast_cache、genesis_backup、adaptive_filter、collector | 1 |
| ブルー | 1 | entry・1 | 実ルート | 12003 | 73/73 | firewall/2、firewall/1、mirror_wall/3/mirror_wall_plate、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/3/waf_strict、port_scan/3/scan_full、ssh_brute/1、deadman_switch/3/deadman_trigger、emergency_reboot/3/emergency_reboot_shield、xss_reflect/3/xss_stored、air_gap/3/airgap_vault、privilege_reset/3/reset_lockdown、air_gap/1/defend | thorn_daemon、fast_cache、echo_defense、permission_core、genesis_rebuild | 1 |
| ブルー | 1 | 5-6・5 | 実ルート | 12003 | 73/73 | firewall/2、firewall/1、mirror_wall/3/mirror_wall_plate、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/3/waf_strict、port_scan/3/scan_full、ssh_brute/1、deadman_switch/3/deadman_trigger、emergency_reboot/3/emergency_reboot_shield、xss_reflect/3/xss_stored、air_gap/3/airgap_vault、privilege_reset/3/reset_lockdown、air_gap/2/defend、data_destruction/1、phalanx_wall/1 | thorn_daemon、fast_cache、echo_defense、permission_core、genesis_rebuild | 1 |
| ブルー | 1 | 8-10・8 | 実ルート | 12003 | 73/73 | firewall/3/fw_layered、firewall/1、mirror_wall/3/mirror_wall_plate、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/3/waf_strict、port_scan/3/scan_full、ssh_brute/1、deadman_switch/3/deadman_trigger、emergency_reboot/3/emergency_reboot_shield、xss_reflect/3/xss_stored、air_gap/3/airgap_vault、privilege_reset/3/reset_lockdown、air_gap/3/airgap_vault/defend、phalanx_wall/1 | thorn_daemon、fast_cache、echo_defense、permission_core、genesis_rebuild | 1 |
| ブルー | 1 | 12-14・12 | 実ルート | 12003 | 73/73 | firewall/3/fw_layered、firewall/1、mirror_wall/3/mirror_wall_plate、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/3/waf_strict、port_scan/3/scan_full、ssh_brute/1、deadman_switch/3/deadman_trigger、emergency_reboot/3/emergency_reboot_shield、xss_reflect/3/xss_stored、air_gap/3/airgap_vault、privilege_reset/3/reset_lockdown、air_gap/3/airgap_vault/defend、phalanx_wall/3/phalanx_rotate | thorn_daemon、fast_cache、echo_defense、permission_core、genesis_rebuild、forensics_lab | 1 |
| ブルー | 2 | entry・1 | 実ルート | 12003 | 73/73 | firewall/2、firewall/1、mirror_wall/3/mirror_wall_plate、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/3/waf_strict、port_scan/3/scan_full、ssh_brute/1、deadman_switch/3/deadman_trigger、emergency_reboot/3/emergency_reboot_shield、xss_reflect/3/xss_stored、air_gap/3/airgap_vault、privilege_reset/3/reset_lockdown、air_gap/1/defend | thorn_daemon、fast_cache、echo_defense、permission_core、genesis_rebuild | 1 |
| ブルー | 2 | 5-6・5 | 実ルート | 12003 | 73/73 | firewall/2、firewall/1、mirror_wall/3/mirror_wall_plate、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/3/waf_strict、port_scan/3/scan_full、ssh_brute/1、deadman_switch/3/deadman_trigger、emergency_reboot/3/emergency_reboot_shield、xss_reflect/3/xss_stored、air_gap/3/airgap_vault、privilege_reset/3/reset_lockdown、air_gap/2/defend、data_destruction/1、phalanx_wall/1 | thorn_daemon、fast_cache、echo_defense、permission_core、genesis_rebuild | 1 |
| ブルー | 2 | 8-10・8 | 実ルート | 12003 | 73/73 | firewall/3/fw_layered、firewall/1、mirror_wall/3/mirror_wall_plate、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/3/waf_strict、port_scan/3/scan_full、ssh_brute/1、deadman_switch/3/deadman_trigger、emergency_reboot/3/emergency_reboot_shield、xss_reflect/3/xss_stored、air_gap/3/airgap_vault、privilege_reset/3/reset_lockdown、air_gap/3/airgap_vault/defend、phalanx_wall/1 | thorn_daemon、fast_cache、echo_defense、permission_core、genesis_rebuild | 1 |
| ブルー | 2 | 12-14・12 | 実ルート | 12003 | 71/73 | firewall/3/fw_layered、firewall/1、mirror_wall/3/mirror_wall_plate、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/3/waf_strict、port_scan/3/scan_full、ssh_brute/1、deadman_switch/3/deadman_trigger、emergency_reboot/3/emergency_reboot_shield、xss_reflect/3/xss_stored、air_gap/3/airgap_vault、privilege_reset/3/reset_lockdown、air_gap/3/airgap_vault/defend、phalanx_wall/3/phalanx_rotate | thorn_daemon、fast_cache、echo_defense、permission_core、genesis_rebuild、forensics_lab | 1 |
| ブルー | 3 | entry・1 | 実ルート | 12003 | 70/70 | firewall/2、firewall/1、mirror_wall/3/mirror_wall_plate、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/3/waf_strict、port_scan/3/scan_full、ssh_brute/1、deadman_switch/3/deadman_trigger、emergency_reboot/3/emergency_reboot_shield、xss_reflect/3/xss_stored、air_gap/3/airgap_vault、privilege_reset/3/reset_lockdown、air_gap/1/defend | thorn_daemon、fast_cache、echo_defense、permission_core、genesis_rebuild | 1 |
| ブルー | 3 | 5-6・5 | 実ルート | 12003 | 70/70 | firewall/2、firewall/1、mirror_wall/3/mirror_wall_plate、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/3/waf_strict、port_scan/3/scan_full、ssh_brute/1、deadman_switch/3/deadman_trigger、emergency_reboot/3/emergency_reboot_shield、xss_reflect/3/xss_stored、air_gap/3/airgap_vault、privilege_reset/3/reset_lockdown、air_gap/2/defend、data_destruction/1、phalanx_wall/1 | thorn_daemon、fast_cache、echo_defense、permission_core、genesis_rebuild | 1 |
| ブルー | 3 | 8-10・8 | 実ルート | 12003 | 70/70 | firewall/3/fw_layered、firewall/1、mirror_wall/3/mirror_wall_plate、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/3/waf_strict、port_scan/3/scan_full、ssh_brute/1、deadman_switch/3/deadman_trigger、emergency_reboot/3/emergency_reboot_shield、xss_reflect/3/xss_stored、air_gap/3/airgap_vault、privilege_reset/3/reset_lockdown、air_gap/3/airgap_vault/defend、phalanx_wall/1 | thorn_daemon、fast_cache、echo_defense、permission_core、genesis_rebuild | 1 |
| ブルー | 3 | 12-14・12 | 実ルート | 12003 | 67/70 | firewall/3/fw_layered、firewall/1、mirror_wall/3/mirror_wall_plate、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/3/waf_strict、port_scan/3/scan_full、ssh_brute/1、deadman_switch/3/deadman_trigger、emergency_reboot/3/emergency_reboot_shield、xss_reflect/3/xss_stored、air_gap/3/airgap_vault、privilege_reset/3/reset_lockdown、air_gap/3/airgap_vault/defend、phalanx_wall/3/phalanx_rotate | thorn_daemon、fast_cache、echo_defense、permission_core、genesis_rebuild、forensics_lab | 1 |
| ブルー | 4 | entry・1 | 実ルート | 12014 | 59/59 | firewall/1、firewall/1、mirror_wall/3/mirror_wall_plate、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/3/waf_strict、port_scan/1、ssh_brute/1、ssh_brute/1、isolation_field/3/isolation_field_shield、syn_ack_shield/3/syn_guard、air_gap/3/airgap_vault、siege_plate/3/siege_plate_riposte、siege_plate/3/siege_plate_riposte、siege_plate/3/siege_plate_riposte、sentinel_protocol/3/sp_repair、infected_file/1、zero_trust/3/zt_least | thorn_daemon、permission_core、thermal_core、dual_exec、echo_bandwidth、repair_nanites、genesis_evolve | 1 |
| ブルー | 4 | 5-6・5 | 実ルート | 12014 | 59/59 | firewall/2、firewall/1、mirror_wall/3/mirror_wall_plate、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/3/waf_strict、port_scan/1、ssh_brute/1、ssh_brute/1、isolation_field/3/isolation_field_shield、syn_ack_shield/3/syn_guard、air_gap/3/airgap_vault、siege_plate/3/siege_plate_riposte、siege_plate/3/siege_plate_riposte、siege_plate/3/siege_plate_riposte、sentinel_protocol/3/sp_repair、infected_file/1、zero_trust/3/zt_least | thorn_daemon、permission_core、thermal_core、dual_exec、echo_bandwidth、repair_nanites、genesis_evolve | 1 |
| ブルー | 4 | 8-10・8 | 実ルート | 12014 | 59/59 | firewall/3/fw_layered、firewall/2、mirror_wall/3/mirror_wall_plate、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/3/waf_strict、port_scan/1、ssh_brute/1、ssh_brute/1、isolation_field/3/isolation_field_shield、syn_ack_shield/3/syn_guard、air_gap/3/airgap_vault、siege_plate/3/siege_plate_riposte、siege_plate/3/siege_plate_riposte、siege_plate/3/siege_plate_riposte、sentinel_protocol/3/sp_repair、zero_trust/3/zt_least | thorn_daemon、permission_core、thermal_core、dual_exec、echo_bandwidth、repair_nanites、genesis_evolve | 1 |
| ブルー | 4 | 12-14・12 | 実ルート | 12014 | 48/59 | firewall/3/fw_layered、firewall/3/fw_layered、mirror_wall/3/mirror_wall_plate、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/2、waf_rule/3/waf_strict、port_scan/1、ssh_brute/1、ssh_brute/1、isolation_field/3/isolation_field_shield、syn_ack_shield/3/syn_guard、air_gap/3/airgap_vault、siege_plate/3/siege_plate_riposte、siege_plate/3/siege_plate_riposte、siege_plate/3/siege_plate_riposte、sentinel_protocol/3/sp_repair、zero_trust/3/zt_least | thorn_daemon、permission_core、thermal_core、dual_exec、echo_bandwidth、repair_nanites、genesis_evolve、reserve_cell、auto_analysis | 1 |
| ブルー | 5 | entry・1 | 実ルート | 12024 | 67/67 | firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、ssh_brute/1、ssh_brute/1、emergency_reboot/1、backup_recovery/1、sentinel_protocol/3/sp_repair、aegis_core/2、counter_intel/3/ci_double、siege_plate/3/siege_plate_riposte、sentinel_protocol/3/sp_repair、sentinel_protocol/3/sp_repair、deadman_switch/3/deadman_trigger | thorn_daemon、infection_isolation、echo_bandwidth、zero_trust_key、genesis_backup | 1 |
| ブルー | 5 | 5-6・5 | 実ルート | 12024 | 67/67 | firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、ssh_brute/1、ssh_brute/1、emergency_reboot/2、backup_recovery/1、sentinel_protocol/3/sp_repair、aegis_core/3/aegis_bastion、counter_intel/3/ci_double、siege_plate/3/siege_plate_riposte、sentinel_protocol/3/sp_repair、sentinel_protocol/3/sp_repair、deadman_switch/3/deadman_trigger、curse_backdoor/1 | thorn_daemon、infection_isolation、echo_bandwidth、zero_trust_key、genesis_backup | 1 |
| ブルー | 5 | 8-10・8 | 実ルート | 12024 | 67/67 | firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、ssh_brute/1、ssh_brute/1、emergency_reboot/3/emergency_reboot_shield、backup_recovery/1、sentinel_protocol/3/sp_repair、aegis_core/3/aegis_bastion、counter_intel/3/ci_double、siege_plate/3/siege_plate_riposte、sentinel_protocol/3/sp_repair、sentinel_protocol/3/sp_repair、deadman_switch/3/deadman_trigger | thorn_daemon、infection_isolation、echo_bandwidth、zero_trust_key、genesis_backup、auto_scraper | 1 |
| ブルー | 5 | 12-14・12 | 実ルート | 12024 | 67/67 | firewall/1、mirror_wall/1、tls_shield/3/tls_mtls、honeypot/3/honey_mirror、shield_slam/1、waf_rule/1、ssh_brute/1、ssh_brute/1、emergency_reboot/3/emergency_reboot_shield、backup_recovery/3/backup_incremental、sentinel_protocol/3/sp_repair、aegis_core/3/aegis_bastion、counter_intel/3/ci_double、siege_plate/3/siege_plate_riposte、sentinel_protocol/3/sp_repair、sentinel_protocol/3/sp_repair、deadman_switch/3/deadman_trigger、deadman_switch/2 | thorn_daemon、infection_isolation、echo_bandwidth、zero_trust_key、genesis_backup、auto_scraper、tool_case、boot_shield | 1 |
| ウイルス | 0 | entry・1 | 実ルート | 12003 | 66/66 | thermal_spike/3/thermal_melt、thermal_spike/3/thermal_melt、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/3/vent_cycle、malware_sample/3/sample_analyze、incubation/3/incubation_long、thermal_runaway/3/runaway_contain、burn_detonate/3/det_double、zero_day_pandemic/3/zdp_detonate、supply_chain/2/defend | thermal_core、fast_cache、echo_defense、permission_core、genesis_rebuild | 1 |
| ウイルス | 0 | 5-6・5 | 実ルート | 12003 | 66/66 | thermal_spike/3/thermal_melt、thermal_spike/3/thermal_melt、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、heat_sink/1、ssh_brute/2、exhaust_vent/3/vent_cycle、malware_sample/3/sample_analyze、incubation/3/incubation_long、thermal_runaway/3/runaway_contain、burn_detonate/3/det_double、zero_day_pandemic/3/zdp_detonate、supply_chain/3/sc_stealth/defend、data_destruction/1、thermal_runaway/1 | thermal_core、fast_cache、echo_defense、permission_core、genesis_rebuild | 1 |
| ウイルス | 0 | 8-10・8 | 実ルート | 12003 | 66/66 | thermal_spike/3/thermal_melt、thermal_spike/3/thermal_melt、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、heat_sink/1、ssh_brute/2、exhaust_vent/3/vent_cycle、malware_sample/3/sample_analyze、incubation/3/incubation_long、thermal_runaway/3/runaway_contain、burn_detonate/3/det_double、zero_day_pandemic/3/zdp_detonate、supply_chain/3/sc_stealth/defend、thermal_runaway/3/runaway_contain | thermal_core、fast_cache、echo_defense、permission_core、genesis_rebuild | 1 |
| ウイルス | 0 | 12-14・12 | 実ルート | 12003 | 66/66 | thermal_spike/3/thermal_melt、thermal_spike/3/thermal_melt、burn_detonate/3/det_double、dns_spoof/2、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、heat_sink/1、ssh_brute/3/ssh_rapid、exhaust_vent/3/vent_cycle、malware_sample/3/sample_analyze、incubation/3/incubation_long、thermal_runaway/3/runaway_contain、burn_detonate/3/det_double、zero_day_pandemic/3/zdp_detonate、supply_chain/3/sc_stealth/defend、thermal_runaway/3/runaway_contain | thermal_core、fast_cache、echo_defense、permission_core、genesis_rebuild、forensics_lab | 1 |
| ウイルス | 1 | entry・1 | 実ルート | 12003 | 66/66 | thermal_spike/3/thermal_melt、thermal_spike/3/thermal_melt、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/3/vent_cycle、malware_sample/3/sample_analyze、incubation/3/incubation_long、thermal_runaway/3/runaway_contain、burn_detonate/3/det_double、zero_day_pandemic/3/zdp_detonate、supply_chain/2/defend | thermal_core、fast_cache、echo_defense、permission_core、genesis_rebuild | 1 |
| ウイルス | 1 | 5-6・5 | 実ルート | 12003 | 66/66 | thermal_spike/3/thermal_melt、thermal_spike/3/thermal_melt、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、heat_sink/1、ssh_brute/2、exhaust_vent/3/vent_cycle、malware_sample/3/sample_analyze、incubation/3/incubation_long、thermal_runaway/3/runaway_contain、burn_detonate/3/det_double、zero_day_pandemic/3/zdp_detonate、supply_chain/3/sc_stealth/defend、data_destruction/1、thermal_runaway/1 | thermal_core、fast_cache、echo_defense、permission_core、genesis_rebuild | 1 |
| ウイルス | 1 | 8-10・8 | 実ルート | 12003 | 66/66 | thermal_spike/3/thermal_melt、thermal_spike/3/thermal_melt、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、heat_sink/1、ssh_brute/2、exhaust_vent/3/vent_cycle、malware_sample/3/sample_analyze、incubation/3/incubation_long、thermal_runaway/3/runaway_contain、burn_detonate/3/det_double、zero_day_pandemic/3/zdp_detonate、supply_chain/3/sc_stealth/defend、thermal_runaway/3/runaway_contain | thermal_core、fast_cache、echo_defense、permission_core、genesis_rebuild | 1 |
| ウイルス | 1 | 12-14・12 | 実ルート | 12003 | 66/66 | thermal_spike/3/thermal_melt、thermal_spike/3/thermal_melt、burn_detonate/3/det_double、dns_spoof/2、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、heat_sink/1、ssh_brute/3/ssh_rapid、exhaust_vent/3/vent_cycle、malware_sample/3/sample_analyze、incubation/3/incubation_long、thermal_runaway/3/runaway_contain、burn_detonate/3/det_double、zero_day_pandemic/3/zdp_detonate、supply_chain/3/sc_stealth/defend、thermal_runaway/3/runaway_contain | thermal_core、fast_cache、echo_defense、permission_core、genesis_rebuild、forensics_lab | 1 |
| ウイルス | 2 | entry・1 | 実ルート | 12003 | 66/66 | thermal_spike/3/thermal_melt、thermal_spike/3/thermal_melt、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/3/vent_cycle、malware_sample/3/sample_analyze、incubation/3/incubation_long、thermal_runaway/3/runaway_contain、burn_detonate/3/det_double、zero_day_pandemic/3/zdp_detonate、supply_chain/2/defend | thermal_core、fast_cache、echo_defense、permission_core、genesis_rebuild | 1 |
| ウイルス | 2 | 5-6・5 | 実ルート | 12003 | 66/66 | thermal_spike/3/thermal_melt、thermal_spike/3/thermal_melt、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、heat_sink/1、ssh_brute/2、exhaust_vent/3/vent_cycle、malware_sample/3/sample_analyze、incubation/3/incubation_long、thermal_runaway/3/runaway_contain、burn_detonate/3/det_double、zero_day_pandemic/3/zdp_detonate、supply_chain/3/sc_stealth/defend、data_destruction/1、thermal_runaway/1 | thermal_core、fast_cache、echo_defense、permission_core、genesis_rebuild | 1 |
| ウイルス | 2 | 8-10・8 | 実ルート | 12003 | 66/66 | thermal_spike/3/thermal_melt、thermal_spike/3/thermal_melt、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、heat_sink/1、ssh_brute/2、exhaust_vent/3/vent_cycle、malware_sample/3/sample_analyze、incubation/3/incubation_long、thermal_runaway/3/runaway_contain、burn_detonate/3/det_double、zero_day_pandemic/3/zdp_detonate、supply_chain/3/sc_stealth/defend、thermal_runaway/3/runaway_contain | thermal_core、fast_cache、echo_defense、permission_core、genesis_rebuild | 1 |
| ウイルス | 2 | 12-14・12 | 実ルート | 12003 | 66/66 | thermal_spike/3/thermal_melt、thermal_spike/3/thermal_melt、burn_detonate/3/det_double、dns_spoof/2、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、heat_sink/1、ssh_brute/3/ssh_rapid、exhaust_vent/3/vent_cycle、malware_sample/3/sample_analyze、incubation/3/incubation_long、thermal_runaway/3/runaway_contain、burn_detonate/3/det_double、zero_day_pandemic/3/zdp_detonate、supply_chain/3/sc_stealth/defend、thermal_runaway/3/runaway_contain | thermal_core、fast_cache、echo_defense、permission_core、genesis_rebuild、forensics_lab | 1 |
| ウイルス | 3 | entry・1 | 実ルート | 12003 | 63/63 | thermal_spike/3/thermal_melt、thermal_spike/3/thermal_melt、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/3/vent_cycle、malware_sample/3/sample_analyze、incubation/3/incubation_long、thermal_runaway/3/runaway_contain、burn_detonate/3/det_double、zero_day_pandemic/3/zdp_detonate、supply_chain/1/defend | thermal_core、fast_cache、echo_defense、permission_core、genesis_rebuild | 1 |
| ウイルス | 3 | 5-6・5 | 実ルート | 12003 | 63/63 | thermal_spike/3/thermal_melt、thermal_spike/3/thermal_melt、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/3/vent_cycle、malware_sample/3/sample_analyze、incubation/3/incubation_long、thermal_runaway/3/runaway_contain、burn_detonate/3/det_double、zero_day_pandemic/3/zdp_detonate、supply_chain/2/defend、data_destruction/1、thermal_runaway/1 | thermal_core、fast_cache、echo_defense、permission_core、genesis_rebuild | 1 |
| ウイルス | 3 | 8-10・8 | 実ルート | 12003 | 63/63 | thermal_spike/3/thermal_melt、thermal_spike/3/thermal_melt、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、exhaust_vent/3/vent_cycle、malware_sample/3/sample_analyze、incubation/3/incubation_long、thermal_runaway/3/runaway_contain、burn_detonate/3/det_double、zero_day_pandemic/3/zdp_detonate、supply_chain/3/sc_stealth/defend、thermal_runaway/2 | thermal_core、fast_cache、echo_defense、permission_core、genesis_rebuild | 1 |
| ウイルス | 3 | 12-14・12 | 実ルート | 12003 | 63/63 | thermal_spike/3/thermal_melt、thermal_spike/3/thermal_melt、burn_detonate/3/det_double、dns_spoof/1、cmd_inject/3/cmd_pipe、firewall/1、firewall/1、heat_sink/1、ssh_brute/2、exhaust_vent/3/vent_cycle、malware_sample/3/sample_analyze、incubation/3/incubation_long、thermal_runaway/3/runaway_contain、burn_detonate/3/det_double、zero_day_pandemic/3/zdp_detonate、supply_chain/3/sc_stealth/defend、thermal_runaway/3/runaway_contain | thermal_core、fast_cache、echo_defense、permission_core、genesis_rebuild、forensics_lab | 1 |
| ウイルス | 4 | entry・1 | 実ルート | 12034 | 60/60 | thermal_spike/1、thermal_spike/1、burn_detonate/3/det_all、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、emergency_reboot/3/emergency_reboot_shield、thermal_front/3/thermal_front_flash、emergency_reboot/3/emergency_reboot_shield、zero_trust/3/zt_least、thermal_front/3/thermal_front_flash、zero_trust/3/zt_least、coolant_loop/3/coolant_flush、emergency_reboot/1、sandbox_guard/3/sb_analyze、privilege_reset/3/reset_lockdown、privilege_reset/3/reset_lockdown、zero_trust/3/zt_least | thermal_core、packet_cache、echo_analysis、overclock_bus、genesis_evolve | 1 |
| ウイルス | 4 | 5-6・5 | 実ルート | 12034 | 60/60 | thermal_spike/1、thermal_spike/1、burn_detonate/3/det_all、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、emergency_reboot/3/emergency_reboot_shield、thermal_front/3/thermal_front_flash、emergency_reboot/3/emergency_reboot_shield、zero_trust/3/zt_least、thermal_front/3/thermal_front_flash、zero_trust/3/zt_least、coolant_loop/3/coolant_flush、emergency_reboot/3/emergency_reboot_shield、sandbox_guard/3/sb_analyze、privilege_reset/3/reset_lockdown、privilege_reset/3/reset_lockdown、zero_trust/3/zt_least、exhaust_vent/1 | thermal_core、packet_cache、echo_analysis、overclock_bus、genesis_evolve | 1 |
| ウイルス | 4 | 8-10・8 | 実ルート | 12034 | 60/60 | thermal_spike/1、thermal_spike/1、burn_detonate/3/det_all、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、emergency_reboot/3/emergency_reboot_shield、thermal_front/3/thermal_front_flash、emergency_reboot/3/emergency_reboot_shield、zero_trust/3/zt_least、thermal_front/3/thermal_front_flash、zero_trust/3/zt_least、coolant_loop/3/coolant_flush、emergency_reboot/3/emergency_reboot_shield、sandbox_guard/3/sb_analyze、privilege_reset/3/reset_lockdown、privilege_reset/3/reset_lockdown、zero_trust/3/zt_least、exhaust_vent/3/vent_purge | thermal_core、packet_cache、echo_analysis、overclock_bus、genesis_evolve | 1 |
| ウイルス | 4 | 12-14・12 | 実ルート | 12034 | 60/60 | thermal_spike/3/thermal_melt、thermal_spike/2、burn_detonate/3/det_all、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、emergency_reboot/3/emergency_reboot_shield、thermal_front/3/thermal_front_flash、emergency_reboot/3/emergency_reboot_shield、zero_trust/3/zt_least、thermal_front/3/thermal_front_flash、zero_trust/3/zt_least、coolant_loop/3/coolant_flush、emergency_reboot/3/emergency_reboot_shield、sandbox_guard/3/sb_analyze、privilege_reset/3/reset_lockdown、privilege_reset/3/reset_lockdown、zero_trust/3/zt_least、exhaust_vent/3/vent_purge | thermal_core、packet_cache、echo_analysis、overclock_bus、genesis_evolve、zero_trust_key、weak_scanner | 1 |
| ウイルス | 5 | entry・1 | 実ルート | 12038 | 60/60 | thermal_spike/1、thermal_spike/1、burn_detonate/3/det_all、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、thermal_runaway/1、zero_day_pandemic/1、heat_shield/3/shield_ceramic、waf_rule/1、coolant_loop/3/coolant_flush、zero_trust/3/zt_least、incident_response/3/ir_containment、spark_gap/3/spark_arc、exhaust_vent/3/vent_purge、supply_chain/3/sc_stealth、supply_chain/3/sc_stealth | thermal_core、full_analysis、overclock_bus、echo_defense、xp_amp、genesis_bandwidth | 1 |
| ウイルス | 5 | 5-6・5 | 実ルート | 12038 | 60/60 | thermal_spike/1、thermal_spike/1、burn_detonate/3/det_all、cmd_inject/1、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、thermal_runaway/1、zero_day_pandemic/2、heat_shield/3/shield_ceramic、waf_rule/3/waf_strict、coolant_loop/3/coolant_flush、zero_trust/3/zt_least、incident_response/3/ir_containment、spark_gap/3/spark_arc、exhaust_vent/3/vent_purge、supply_chain/3/sc_stealth、supply_chain/3/sc_stealth | thermal_core、full_analysis、overclock_bus、echo_defense、xp_amp、genesis_bandwidth | 1 |
| ウイルス | 5 | 8-10・8 | 実ルート | 12038 | 60/60 | thermal_spike/1、thermal_spike/1、burn_detonate/3/det_all、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、thermal_runaway/1、zero_day_pandemic/3/zdp_detonate、heat_shield/3/shield_ceramic、waf_rule/3/waf_strict、coolant_loop/3/coolant_flush、zero_trust/3/zt_least、incident_response/3/ir_containment、spark_gap/3/spark_arc、exhaust_vent/3/vent_purge、supply_chain/3/sc_stealth、supply_chain/3/sc_stealth | thermal_core、full_analysis、overclock_bus、echo_defense、xp_amp、genesis_bandwidth | 1 |
| ウイルス | 5 | 12-14・12 | 実ルート | 12038 | 60/60 | thermal_spike/3/thermal_melt、thermal_spike/2、burn_detonate/3/det_all、firewall/1、firewall/1、firewall/1、heat_sink/1、ssh_brute/1、thermal_runaway/1、zero_day_pandemic/3/zdp_detonate、heat_shield/3/shield_ceramic、waf_rule/3/waf_strict、coolant_loop/3/coolant_flush、zero_trust/3/zt_least、incident_response/3/ir_containment、spark_gap/3/spark_arc、exhaust_vent/3/vent_purge、supply_chain/3/sc_stealth、supply_chain/3/sc_stealth、exhaust_vent/1、infected_file/1、supply_chain/1 | thermal_core、full_analysis、overclock_bus、echo_defense、xp_amp、genesis_bandwidth、forensics_lab、adaptive_filter | 1 |
