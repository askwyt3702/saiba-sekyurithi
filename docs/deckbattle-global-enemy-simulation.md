# Phase 4.1 技術検証

基準は feature/deckbattle-foundation / 145b522 とPhase 4.1の作業ツリー。対象ファイルは enemies.ts、zeroEnemies.ts、act1Elites.ts、act2Elites.ts、act3Elites.ts、battle.ts、types.ts、map.ts。

人間のACT1試戦を採用判断の根拠とする。Aは旧仕様、Eは全能力の強化後。中間条件B〜Dの全ラン、4,800ラン、AIの勝率による選別は今回の方針から外し、同一条件の少数検証に絞った。

全 57 編成を各6難易度・両バージョンで計 684 ケース検証。各ケース10ターンまでの予告と戦闘進行、保存形式での復元、有限のダメージ・HPを確認した。旧版の戦闘を新エンジンで再開する 342 ケースも実行した。

## 固定デッキの比較

比較ごとに同じLv.、シード601、進入時最大HP、スターターの一部を育成した同じデッキ・同じ方針を使用。セルは結果／HP損失／ターン。比較は動作と負荷の例で、人間の難易度評価には用いない。

| ACT | チーム | Lv. | 通常 旧 | 通常 新 | 強敵 旧 | 強敵 新 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | balanced | 0 | won／0／4 | won／0／4 | won／0／5 | won／5／6 |
| 1 | red_team | 0 | won／0／2 | won／0／2 | won／4／2 | won／9／3 |
| 1 | blue_team | 0 | won／0／3 | won／0／4 | won／3／5 | won／11／7 |
| 1 | thermal_ops | 0 | won／2／2 | won／10／2 | won／4／3 | won／12／3 |
| 2 | balanced | 0 | won／2／5 | won／6／5 | won／0／6 | won／4／8 |
| 2 | red_team | 0 | won／21／3 | won／25／3 | won／10／3 | won／14／4 |
| 2 | blue_team | 0 | won／4／6 | won／9／7 | won／3／6 | won／1／8 |
| 2 | thermal_ops | 0 | won／1／4 | won／14／5 | won／8／3 | won／12／3 |
| 3 | balanced | 0 | won／12／9 | won／49／10 | lost／65／13 | lost／65／7 |
| 3 | red_team | 0 | won／22／4 | won／29／4 | lost／60／3 | lost／60／3 |
| 3 | blue_team | 0 | won／40／9 | won／56／11 | lost／65／10 | lost／65／7 |
| 3 | thermal_ops | 0 | won／1／3 | won／29／4 | lost／58／3 | lost／58／4 |

## 少数通しラン

各チーム・難易度Lv.0/3/5に同一1シード。主にレポートとラン処理の回帰確認に使用。値は件数。途中で敗北したランの後続ACTは未到達。

| 条件 | チーム／Lv. | ラン | ACT1突破 | ACT2突破 | ACT3突破 | BEAST勝利 | BEAST到達 | BEAST打切 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A | 全条件 | 12 | 9 | 3 | 3 | 0 | 3 | 0 |
| A | balanced／0 | 1 | 1 | 1 | 1 | 0 | 1 | 0 |
| A | balanced／3 | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| A | balanced／5 | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| A | red_team／0 | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| A | red_team／3 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| A | red_team／5 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| A | blue_team／0 | 1 | 1 | 1 | 1 | 0 | 1 | 0 |
| A | blue_team／3 | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| A | blue_team／5 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| A | thermal_ops／0 | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| A | thermal_ops／3 | 1 | 1 | 1 | 1 | 0 | 1 | 0 |
| A | thermal_ops／5 | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| E | 全条件 | 12 | 3 | 0 | 0 | 0 | 0 | 0 |
| E | balanced／0 | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| E | balanced／3 | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| E | balanced／5 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| E | red_team／0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| E | red_team／3 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| E | red_team／5 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| E | blue_team／0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| E | blue_team／3 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| E | blue_team／5 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| E | thermal_ops／0 | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| E | thermal_ops／3 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| E | thermal_ops／5 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |

追加の人間試戦では、ACT1の育成前にOVERDRIVEの4ターン目へFWを間に合わせられるか、TRAPPERの罠に応じて札順を変える余地があるか、護衛付きゲートとCERBERUSの連携、ACT3の汚染と護衛編成を優先。Phase 5では報酬・回復と強敵ルートの損耗を対比し、Phase 6はBEAST到達時のデッキ・HPを人間の試戦で採取する。

固有能力・形態変化の全発動率、勝率の母集団推定、全ビルドのクリア可能性は未計測。実戦の生存性をAIの成績から判定しない。

## 動作確認

- 全237テスト、型チェック、本番ビルドと `git diff --check` が通過。Lintは終了コード0で、DeckBattleのReact Compilerメモ化警告が4件。ビルドは500 kB超のチャンク警告あり。
- Edgeで強敵18種類とボス9編成の戦闘開始を確認。TRAPPER、CHRONOS、JUDGEMENT、CERBERUS、NEXUS、PARADOXはターン終了まで操作。ブルーLv.5・終盤プリセット・進入HP31・個体改造で再戦し、設定と初手の一致を確認。
- 追跡済み画像・CSS・音声・動画191ファイルを `145b522` とSHA-256で比較し、一致を確認。SVGとCSSはGitの改行変換を除外した。未追跡の検証画像も編集対象外。
- 本番の敵HP・装甲など既存セーブの現在値は再初期化しない。復元後に解決する行動は現行定義を参照する。
