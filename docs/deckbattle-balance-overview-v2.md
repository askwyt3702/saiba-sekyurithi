# DECK BREACH 総合バランス 現状概要

feature/deckbattle-foundation / 072aa2765933d7200b3ba7238afbd19330381b0a（2026-12-05）。

強敵18種を定義・抽選で確認。現行フィールドはACT 1に5、ACT 2に6、ACT 3に7。ACT 4は任意のBEAST戦。過去資料は比較用とし、現在の定義・進行関数を優先した。

## 基本ルールと難易度

- 帯域の標準は毎ターン3、基本ドロー5、手札上限10。山札枯渇時は捨て札を再シャッフルする。使用後の移動は通常捨て札、廃棄・戦闘限定カードは別処理。固有領域、常駐、予約帯域、レリック、状態で変動。

- ダメージはカードごとの条件とヒット数、弱点・脆弱、FW、個別耐性の順序で変化。貫通・ウイルスは通常FWを回避。反撃は敵の攻撃を契機とする。ウイルスはプレイヤーターン終了後、敵の行動前に解決。

- ACT 1〜3のHP倍率は0.70／0.95／1.05、攻撃は0.80／1.00／1.10。Lv.1の敵HP×1.15、Lv.4の×1.25、Lv.5の攻撃×1.15に加え既存phase2敵のHP×1.15。Lv.3からプレイヤー最大HP低下、Lv.4からノイズ。BEASTは独自の計算。

- 非ボス勝利後は最大HPに応じて回復。強敵はレア確定枠、経験値の増加、コイン確定、ACT 3のみ未所持レリックが付く。ACT間とACT4進入時の回復のため、到達直後のHPと前ボス勝利直後のHPは別の指標。

## 成長と評価

| 区分 | 開始 | ACT1 | ACT2 | ACT3 | ACT4 |
| --- | --- | --- | --- | --- | --- |
| 全体 | 4800 | 59.9% (2877/4800) | 27.6% (1325/4800) | 10.7% (515/4800) | 0.7% (33/4800) |
| 標準 | 1200 | 41.8% (502/1200) | 13.7% (164/1200) | 5.3% (63/1200) | 0.1% (1/1200) |
| レッド | 1200 | 72.4% (869/1200) | 24.5% (294/1200) | 6.3% (76/1200) | 0.2% (2/1200) |
| ブルー | 1200 | 55.5% (666/1200) | 26.8% (322/1200) | 9.3% (111/1200) | 0.1% (1/1200) |
| ウイルス | 1200 | 70.0% (840/1200) | 45.4% (545/1200) | 22.1% (265/1200) | 2.4% (29/1200) |

敵の性能差に加え、経路、報酬の選択、進化、残HPが後半の結果を左右する。強敵を避けた経路でもクイズや施設で成長するため、強敵数だけを成長の代理にしない。

観測20戦以上の強敵における最低／最高勝率（開始戦力や到達選別は調整していない）。

| 編成 | 戦闘数 | 勝率 |
| --- | --- | --- |
| 3/elite/archive_guardian+cerberus_guard+restore_daemon | 278 | 54.7% |
| 1/elite/trapper | 1050 | 99.0% |

## 参照資料

- [旧全体調査](deckbattle-current-balance.md)・[旧敵監査](deckbattle-enemy-audit.md)・[旧カード監査](deckbattle-player-power-audit.md)・[旧限定計測](deckbattle-balance-simulation.md)

- [ACT1仕様](deckbattle-act1-elite-expansion.md)・[ACT1計測](deckbattle-act1-elite-balance-report.md)・[ACT2仕様](deckbattle-act2-elite-expansion.md)・[ACT2計測](deckbattle-act2-elite-balance-report.md)・[ACT3仕様](deckbattle-act3-elite-expansion.md)・[ACT3計測](deckbattle-act3-elite-balance-report.md)・[強敵総覧](deckbattle-all-elites-summary.md)

- [通しラン](deckbattle-full-run-simulation.md)・[敵比較](deckbattle-enemy-balance-v2.md)・[カード比較](deckbattle-card-balance-v2.md)・[調整提案](deckbattle-balance-adjustment-proposal.md)

ソースは frontend/src/game/deckbattle/{battle,run,map,roguelike,forbiddenRoot}.ts。ゲームのルール・演出・セーブは現行のまま。
