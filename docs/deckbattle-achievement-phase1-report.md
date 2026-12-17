# 実績システム拡張 Phase 1 完了報告(2026-12-09)

既存7件の実績はIDも解除済みの記録もそのままで、仕組みを作り直した。新しい実績は追加していない。コミットはしていない。

## 1. 実装した機能
- 実績の定義を `achievements.ts` の1か所にまとめた。持つ項目はID・名前・解除条件・レアリティ・カテゴリ・アイコン・隠し・判定・進捗・遡及判定
- レアリティ5段階(BRONZE〜LEGENDARY)。色に加えて、枠の形(円・六角形・盾・ひし形・翼付きの星)、◆の数、文字でも見分けられる
- カテゴリ7種(攻略・戦闘・キャラクター・デッキ構築・探索・知識・挑戦・隠し)
- 隠し実績の仕組み。解除前は名前・条件・レアリティを「？？？」にし、専用の錠前アイコンを出す。達成率には数える
- 解除通知:画面右上から出る。通常は4秒、LEGENDARY は6秒で光の走査と粒子が付く。同時に解除されたら順番に出し、同じ実績は重ねない。クリックを妨げない
- 次の間は通知を保留し、終わってから出す:BEAST の覚醒・撃破演出、第4層への突入、エンディング、敗北演出、オープニング
- 効果音4種(BRONZE・SILVER共通/GOLD/PLATINUM/LEGENDARY)。手持ちの素材と合成音だけで作り、SEの音量・ミュート設定に従う
- カード基地の実績タブを作り直した
  - 上部:達成率、プログレスバー、レアリティ別の解除数
  - 絞り込み:解除状態・カテゴリ・レアリティ
  - 並べ替え:4種
  - 実績はカード形式で表示し、累計の実績には現在値/目標値を出す
- 遡及解除の仕組み:起動時、サーバーと照らし合わせたあとに1回行う。一括で解除しても通知は出さない
- 開発用プレビュー `?dev=achievements`(開発ビルドだけ)

## 2. 修正した既存の問題
- 強敵突破:説明文を「エリートを撃破する。」にし、アイコンもエリートの絵にした。解除条件は変えていない
- 試用高速成長のラン:実績・戦績・図鑑の対象外にした
  - ランに `recordStatus` を持たせ、一度ONにすると `excluded` になる。OFFに戻しても、セーブ・ロードしても対象外のまま
  - 画面に「実績・戦績 対象外」のバッジを出し、作戦結果にも同じ注意を出す
  - 間違えた問題は弱点ノートにだけ載せる
- ラン開始時の図鑑登録に、チュートリアル・試用ランの判定が抜けていたのを直した

## 3. 既存7件
| ID | 名前 | レアリティ | カテゴリ |
|---|---|---|---|
| first_clear | ボス撃破 | SILVER | 攻略 |
| act2_clear | 深層ネットワーク突破 | BRONZE | 攻略 |
| elite_slayer | 強敵突破 | BRONZE | 戦闘 |
| quiz_streak_3 | 連続診断パーフェクト | BRONZE | 探索・知識 |
| evo_collector | 進化の探求者 | BRONZE | デッキ構築(進捗 0/5) |
| card_collector | ツール収集家 | BRONZE | デッキ構築(進捗 /12) |
| weakness_cleared | 弱点克服 | BRONZE | 探索・知識 |

## 4. 追加・変更したファイル
- 新規
  - `frontend/src/game/deckbattle/`:`achievements.ts`、`achievementNotifications.ts`、`achievementRetro.ts`、`runRecord.ts`
  - `frontend/src/components/Achievements/`:`AchievementEmblem.tsx`、`AchievementToast.tsx`、`AchievementPanel.tsx`、`AchievementPreview.tsx`、`Achievements.css`
- 変更:`profile.ts`、`run.ts`、`types.ts`(`recordStatus`)、`defaultPlayerSync.ts`、`soundEffects.ts`、`DeckBattle.tsx`、`DeckHubModal.tsx`、`App.tsx`、`main.tsx`、`tests/deckBattle.test.mjs`

## 5. 判定と保存の流れ
1. ゲームの記録関数(`recordEliteDefeat` など)が、最後に `evaluateAchievements` を呼ぶ。この判定は何度呼んでも同じ結果になり、解除済みの実績は取り消さない。ラン終了時は `runEnd` のきっかけを付けて呼ぶ
2. `saveDeckProfile` がブラウザに保存する。保存できたときだけ、前回の保存になかった実績を通知に渡す。次の保存では通知しない
   - サーバーから読み込んだ内容の保存(silent)
   - 一括解除の保存(announce: false)
3. 通知の順番待ちが `AchievementToastHost` に1件ずつ出す

## 6. 新しい実績を足す手順
1. `achievements.ts` の `ACHIEVEMENTS` に1件足す。項目はID・名前・条件・レアリティ・カテゴリ・アイコン・`unlocked`。必要に応じて `progress`、`fromHistory`、`hidden` も付ける
2. 新しい記録が必要なら、記録関数を足して `evaluateAchievements` を呼ぶ
3. テストを足す。画面・通知・保存は変える必要がない

## 7. 開発用プレビュー
`npm run dev` で起動して `http://localhost:5173/?dev=achievements` を開く(開発ビルドだけ)。
- レアリティ別の通知
- 5件連続の通知
- 通知の保留(演出中の想定)
- 60件と既存7件の切り替え
- 隠し実績の解除前/後の切り替え
- 一覧の絞り込み・並べ替え

見本のデータは保存しない。localStorage に書かれないことも確かめた。

## 8. スクリーンショット
`verification/` には保存していない(使用量の上限のため)。画面の確認はブラウザで行った:
- 5段階すべての通知
- 60件の一覧
- 隠し実績の解除前/後
- 本番のカード基地の実績タブ
- 対象外のバッジ

## 9. 確認の結果
- typecheck:エラーなし
- lint:警告4件(すべて以前からある `DeckBattle.tsx` の分)
- test:295件すべて成功(追加10件)
- build:成功

## 10. 未解決の問題
- ボス撃破の説明文「最上階のボス」があいまい(Phase 1 の修正対象外のため、そのままにした)
- この仕組みより前に始めた途中のランは、今の設定だけで判断する(以前と同じ扱い)。遡及解除には使わない
- 通知は起動中だけ順番待ちに残る。表示前に再読み込みすると、その通知は出ない(解除の記録は保存済み)

## 11. バックエンド・DB・API契約
変更は不要。実績IDの配列が増えるだけで、`recordStatus` はブラウザだけに保存するランの項目。

## 12. Git の状態
未コミット。上記のファイルの変更と新規ファイルがある。
