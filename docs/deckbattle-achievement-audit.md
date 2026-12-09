# 実績システム 調査報告(2026-12-09)

追加実績を実装する前に、今の実績システムを調べた結果。今回は調査だけで、コード・セーブデータ・バランスは変えていない。
調べたコードはブランチ `feature/deckbattle-foundation` の ec3881f 時点。

## 1. 既存実績の全一覧(7件)

実績の定義に、レアリティ・カテゴリ・隠しの項目はない(`AchievementDef` は `id` / `icon` / `title` / `description` だけ)。下の表の「カテゴリ(推定)」は、調査のために条件から付けた分類で、コードには存在しない。

| 実績ID | 実績名 | 説明文(画面に出る文) | 実際の解放条件(コード) | レアリティ | カテゴリ(推定) | 隠し | 判定の実装 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `first_clear` | ボス撃破 | ランを最後まで進め、最上階のボスを倒す。 | `stats.runsWon >= 1`(ACT 3 の最終ボスを倒してランが `won` になる) | 定義なし | 進行 | いいえ | 正常。ただし説明文があいまい(4章) |
| `act2_clear` | 深層ネットワーク突破 | ACT 2のボスを倒す。 | ラン終了時に、`act` が 3 か 4、または ACT 2 の突破画面(`intermission.fromAct === 2`)で終わっていた | 定義なし | 進行 | いいえ | 動くが、解放されるのはラン終了時(4章) |
| `elite_slayer` | 強敵突破 | エリート敵「ゼロトラストゲート」を撃破する。 | `stats.elitesDefeated >= 1`(どのエリートでもよい) | 定義なし | 戦闘 | いいえ | 動くが、説明文と条件が違う(4章) |
| `quiz_streak_3` | 連続診断パーフェクト | イベントマスの連続クイズで3問連続正解を達成する。 | `stats.maxEventStreak >= 3`(イベントの3問目に正解) | 定義なし | クイズ | いいえ | 正常 |
| `evo_collector` | 進化の探求者 | Lv.3 進化先を累計5種類以上解放する。 | `unlockedBranches.length >= 5` | 定義なし | 収集 | いいえ | 動くが、試用高速成長で簡単に解放できる(4章) |
| `card_collector` | ツール収集家 | カードを累計12種類以上図鑑に登録する。 | `seenCardIds.length >= 12` | 定義なし | 収集 | いいえ | 動くが、最初から入っている4種類も数える(4章) |
| `weakness_cleared` | 弱点克服 | ホームの弱点ノートで復習クイズに1問以上正解する。 | `stats.reviewsCleared >= 1` | 定義なし | クイズ | いいえ | 正常 |

カテゴリ別の内訳(推定):進行 2 / 戦闘 1 / クイズ 2 / 収集 2。

テストがあるのは `weakness_cleared` `quiz_streak_3` `elite_slayer` `first_clear` と、チュートリアルで解放されないこと(`frontend/tests/deckBattle.test.mjs`)。`act2_clear` `evo_collector` `card_collector` の判定を直接確かめるテストはない。

## 2. 実績システムの仕組み

| 項目 | 内容 | 場所 |
| --- | --- | --- |
| 定義 | `ACHIEVEMENTS` 配列(7件)。項目は id・アイコン・名前・説明文だけ | `frontend/src/game/deckbattle/profile.ts` |
| 解放の判定 | `evaluateAchievements()` が戦績(`stats`)と図鑑の数を見て、条件を満たした ID を `achievements` に足す。カード基地を書き換える関数(`recordDiscovery` `recordEvolutionUnlocked` `recordQuizOutcome` `recordEliteDefeat` `recordRunResult` `resolveWeaknessReview`)の最後で毎回呼ぶ。`act2_clear` だけは `recordRunResult` の中で直接解放する | `profile.ts` |
| 呼び出し元 | 戦闘終了(`handleBattleFinished`:図鑑・エリート撃破)、ラン終了(`recordRunResult`)、クイズ回答、進化の選択、カード入手、弱点ノートの復習 | `components/DeckBattle/DeckBattle.tsx`(`updateProfileForRun`)、`DeckHubModal.tsx` |
| 進捗の記録 | 実績ごとの進捗は持たない。条件に使う数は戦績 `stats`(`runsPlayed` `runsWon` `elitesDefeated` `maxEventStreak` `totalQuizCorrect` `reviewsCleared`)と、図鑑の配列(`seenCardIds` `unlockedBranches` `seenEnemyIds`)だけ | `profile.ts` の `DeckProfile` |
| 保存(ブラウザ) | カード基地を丸ごと JSON で localStorage `cyber_mystery_deck_profile_v1` に保存。読み込み時は、知らない項目を捨て、`stats` は初期値に上書きでまぜる | `saveDeckProfile` / `loadDeckProfile` |
| 保存(サーバー) | 名前を登録した人は、保存のたびにカード基地を丸ごと `PUT` で送る(差分やマージはなく、後から送ったもので上書き)。起動時はサーバーの内容でブラウザを上書きする。`achievements` は64文字以内のIDを500件まで。`stats` は決まった6項目だけ(`extra="forbid"`) | `playerSync.ts`、`backend/main.py`(`DeckProfileBody` `ProfileStats`)、`backend/models.py`、`docs/api-contract.md` |
| 一覧画面 | カード基地モーダルの「実績」タブ。`ACHIEVEMENTS` を順に並べ、解除済み/未解除と説明文を出すだけ。タブ名に「実績 (解除数/7)」。戦績タブにも ACT 2 の突破済み/未突破を出している | `components/DeckBattle/DeckHubModal.tsx` |
| 解除時の通知・演出 | **ない**。条件を満たすと黙って解放され、カード基地を開くまで分からない | ― |
| 記録しないラン | チュートリアル(`run.tutorial`)。開発用の BEAST 試用・強敵の試戦も `tutorial` 扱いか、記録の前に終わるので記録しない | `updateProfileForRun`、`forbiddenPreview.ts`、`handleBattleFinished` |

実績とは別に、追加実績の判定に使えそうな保存がある(どちらもブラウザだけで、サーバーには送らない)。

| 保存 | 内容 | 場所 |
| --- | --- | --- |
| 作戦報告のアーカイブ `deck-breach:operation-reports` | 終わったランを **最新20件まで** RunState ごと保存。キャラ・難易度・デッキ・レリック・通ったマスとHP・戦闘ごとの記録(与えたダメージ、受けたダメージ、得たFWの合計、1ターンの最大ダメージ `peak`、カードごとの使用回数、ターン数)・クイズの正誤 | `game/deckbattle/operationReport.ts` |
| 機密アーカイブ `deck-breach:classified-archive` | BEAST を倒した難易度(Lv.0〜5)の一覧 | `game/deckbattle/ending.ts` |

## 3. 追加実績の実現可能性

「判定できる」は、新しい保存項目を作らずに、その場のデータ(戦闘やランの終わりに手元にある状態)か、今ある記録だけで判定できるもの。どれも実績IDの追加と判定の処理は必要。

| 条件 | 判定 | 使うデータ / 必要な処理 |
| --- | --- | --- |
| キャラクター別のクリア | 判定できる | ラン終了時の `run.loadoutId` と `run.status === 'won'` |
| 難易度別のクリア | 判定できる | ラン終了時の `run.securityLevel`。BEAST 撃破なら `readEndingClears()` に難易度ごとの記録もある |
| BEAST撃破 | 判定できる | `isFormalEndingVictory(run)`(ACT 4 で勝った) |
| 特定のプロトコル戦略の使用 | 一部できる | 「核カード(オーバーライド・デーモン統括・ホットスワップ)をデッキに入れてクリア」なら `run.deck` で判定できる。「攻撃モードで◯ターン居座った」「◯回切り替えた」のような使い方は記録がないので、戦闘中の記録が新しく必要 |
| 1ターンの総ダメージ | 判定できる | 戦闘中の `turnDamage` と、戦闘ごとの最大値 `metrics.peak` がある。戦闘の終わりに判定すればよい |
| 1ターンのカード使用枚数 | 新しい記録が必要 | `playedThisTurn` はターンが変わると消える。戦闘の記録(`metrics`)に「1ターンの最大使用枚数」を足す必要がある |
| ファイアウォールの最大値 | 新しい記録が必要 | `metrics.fw` は得たFWの合計で、最大値ではない。最大FWを記録する項目が必要 |
| ウイルス・反撃による撃破 | 新しい記録が必要 | ダメージの処理(`damageEnemy`)はウイルスか反撃かを知っているが、何で倒したかは残さない。撃破の原因を記録する処理が必要 |
| 無傷での戦闘勝利 | 判定できる(要確認) | 戦闘終了時の `metrics.received`。自分でHPを払ったぶんを含むかは実装時に確かめる |
| 残りHP1での勝利 | 判定できる | 戦闘終了時の `player.hp === 1`(ランのクリア時なら `run.hp`) |
| デッキ枚数やカードレベル | 判定できる | `run.deck` の枚数と各カードの `level` |
| レリック所持数 | 判定できる | `run.relics.length` |
| クイズの連続正解 | 一部できる | 1回のイベントで3問連続は今の `quiz_streak_3`。イベントをまたいだ1ラン内の連続は `run.report.quizzes` の順番から判定できる。ランをまたいだ連続は記録がない |
| 特殊イベントの発生 | 判定できる | ランごとの `run.seenMysteryIds`(訪れたハプニング) |
| 累計プレイ回数・敗北回数 | 判定できる | `stats.runsPlayed`、敗北は `runsPlayed - runsWon`(リタイアも負けとして数える) |

### 新しい記録が必要なものを作るときの注意

- **ランをまたいで数える項目**(例:累計の BEAST 撃破数、累計のウイルス撃破数)を `stats` に足す場合、AGENTS.md のとおりバックエンド(`ProfileStats`・DB の列・`backend/tests/`)、`docs/api-contract.md`、フロントの `DeckProfile` を同時に変える必要がある。`ProfileStats` は知らない項目を拒否するので、フロントだけ変えるとサーバーへの保存が422で失敗する。DB は `create_all` が列を足さないので、各自の `postgres_data/` を作り直すか、列を足す処理が要る。
- **1回の戦闘・1回のランの中で判定できる項目**(1ターンの最大枚数、最大FW、撃破の原因)は、戦闘の記録(`CombatMetrics`)に足して、戦闘やランの終わりに実績を解放すればよい。実績のIDが増えるだけなので、サーバーの形は変わらない。
- 今の実績は進捗を持たないので、「あと何回」のような表示をしたいなら、進捗を出す仕組み(戦績から計算する関数など)が別に要る。

## 4. 問題点

| 種類 | 実績・場所 | 内容 |
| --- | --- | --- |
| 条件と説明文の不一致 | `elite_slayer` | 説明は「ゼロトラストゲートを撃破」だが、実際はどのエリートでも解放される(ACT 1 のエリートは5種類、ACT 2・3 にもいる)。アイコンもゼロトラストゲート |
| 説明文があいまい | `first_clear` | 名前「ボス撃破」・説明「最上階のボスを倒す」は ACT 1 のボスでもよさそうに読めるが、実際は ACT 3 の最終ボスを倒してランに勝つ必要がある |
| 解放のタイミング | `act2_clear` | ACT 2 のボスを倒した時点ではなく、ランが終わったとき(勝利・敗北・リタイア)に解放される。ACT 3 の途中では未解除のまま。条件の `run.act === 2 && run.status === 'won'` は、今の仕様(最終ACTは3)では通らない古い分岐 |
| 数え方 | `card_collector` | 新しいカード基地には最初から4種類(SSH辞書攻撃・ファイアウォール・ポートスキャン・セッションハイジャック)が図鑑に入っていて、12種類に数える。ポートスキャンとセッションハイジャックは今の初期デッキに入っていない。名前は「ツール収集家」だが、数えるのはカード |
| 開発用の機能で解放される | `evo_collector` ほか全般 | 「試用高速成長」ボタンは本番の画面にも出ていて、ONのランもふつうに記録される。1回の戦闘でLv.3になるので、`evo_collector` を簡単に解放でき、クリア回数・エリート撃破も数える |
| 開発用の機能(問題なし) | ― | 強敵の試戦・BEAST の試用・ACT 4 の開発入口は開発ビルドだけで、記録しない。カード基地の「図鑑をすべて表示」は表示だけで保存しない(実績は解放しない) |
| 重複 | ― | 条件が重なる実績はない |
| 達成できない実績 | ― | ない |
| 通知がない | 全実績 | 解除しても知らせが出ない |
| セーブデータの互換性 | サーバー保存 | 実績IDを足すだけなら、今のセーブデータとサーバーのままでよい(IDは文字列の配列。64文字以内・500件まで)。戦績の項目を足すときは3章の注意が要る。サーバー保存は丸ごと上書きなので、2つのブラウザで別々に遊ぶと、後から保存した側の実績だけが残る |
| 過去のプレイの扱い | 追加実績 | 新しい実績は、次にカード基地が保存されたときに判定される。過去のプレイから判定に使えるのは、戦績(`stats`)と図鑑、ブラウザに残る最新20件のアーカイブ、BEAST の難易度別記録だけ。「キャラ別クリア」などは、最新20件より前のクリアからは判定できない |

## 5. 追加実績を作る前に決めること(提案)

- レアリティ・カテゴリ・隠し実績を使うなら、`AchievementDef` に項目を足し、一覧画面の見せ方も決める。
- 解除の通知(トーストなど)を作るか。
- 「試用高速成長」をONにしたランを、実績・戦績から外すか。
- `elite_slayer` と `first_clear` の説明文を、実際の条件に合わせて直すか。
- 過去のプレイから、新しい実績をさかのぼって解放するか(するなら、カード基地を読み込んだときに一度判定する)。
