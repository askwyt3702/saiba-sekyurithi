# 雑魚敵イラスト 依頼案

雑魚敵(通常戦闘の敵)の見た目が似ていて、戦闘ごとの代わり映えがしない問題を解決するための、イラスト制作の依頼案。
ゲームの性能(HP・行動)は変えず、絵だけを描き直す・塗り直すことを基本にする。

- 対象:ACT1〜3の雑魚敵17種(エリート・ボス・BEASTは対象外)
- 状態:提案(チームで確認してから着手)

## 1. 今の絵の問題

### 1-1. 形が似ている

![雑魚敵17種の今の絵](images/enemy-art/normal-enemies-current.webp)

黒く塗りつぶして形だけで並べると、17種のうち7種が「丸い胴体」の同じような塊になる。

![雑魚敵17種のシルエット](images/enemy-art/normal-enemies-silhouette.webp)

| 丸い胴体のグループ | ACT | 役割 |
|---|---|---|
| 1. スキャナーbot | 1 | 攻撃 |
| 4. パケットジャマー | 1 | 妨害(ノイズ) |
| 8. WATCHER | 2 | 監視(カード枚数で反撃) |
| 9. BULWARK | 2 | 防御 |
| 11. REPAIR NODE | 2 | 回復・支援 |
| 12. ZERO WATCHER | 3 | 監視(追跡) |
| 16. RESTORE DAEMON | 3 | 回復・支援 |

さらに、色も形もほぼ同じ「双子」がある。

- **WATCHER(ACT2)と ZERO WATCHER(ACT3)**:丸い胴+中央の赤い目+翼。目の色が違うだけ
- **スキャナーbot(ACT1)と WATCHER(ACT2)**:丸い胴+中央の赤い照準の目+噴射口
- **REPAIR NODE(ACT2)と RESTORE DAEMON(ACT3)**:丸い胴+中央の緑の発光+小さな腕

一方、IDSセンサー(ひし形)、ファイアウォールAI(六角の盾)、ブルートラッシャー(人型)、NULL PROCESS(立方体)、BLACK WALL(平たい箱)、NULL SWARM(群れ)、CORRUPTOR(筒)、EXECUTIONER(多脚の砲台)は、形だけで見分けられる。全員をこの水準にそろえるのが目標。

### 1-2. 色にACTごとの決まりがない

全員が暗いグレーの金属で、違うのは発光部分の色だけ。その発光色も、紫がACT1(パケットジャマー)・ACT2(NULL PROCESS)・ACT3(多数)のすべてに出てくるため、どのACTの敵かが色で分からない。

### 1-3. 「中央に光る目が1つ」が多すぎる

17種のうち8種が「胴体の真ん中に光る目(レンズ)やコア」を持っている(スキャナーbot、IDSセンサー、パケットジャマー、WATCHER、BULWARK、REPAIR NODE、ZERO WATCHER、RESTORE DAEMON)。目は「監視する敵」の記号として強いので、監視役だけに使った方が役割が伝わる。

## 2. 共通ルール(すべての絵で守ること)

### 2-1. 画像の仕様(今の絵と同じ)

- 480×480px、背景透過の WebP
- 画風は今のまま:暗い金属+発光ライン、セル調のイラスト、斜め上から見た3/4視点、画面中央に配置
- ファイル名は敵のID(例:`watcher.webp`)。`frontend/src/assets/enemies/` の同じ名前のファイルを置き換えれば、コードを変えずにゲームに反映される

### 2-2. シルエットテスト

描いたら黒く塗りつぶして、ほかの雑魚敵と並べる。**形だけで、どの敵か言い当てられること**を合格の基準にする。

### 2-3. 役割で形を決める

敵の行動(役割)が、ひと目で形から想像できるようにする。

| 役割 | 形のルール | 例 |
|---|---|---|
| 攻撃 | 角ばってトゲがある、前のめり、武器が目立つ | ブルートラッシャー、EXECUTIONER |
| 防御 | 横に広い、低くどっしり、盾や装甲板が正面 | ファイアウォールAI、BLACK WALL |
| 回復・支援 | 小さく軽い、腕や工具、ほかを手伝う姿 | パッチドローン |
| 妨害(ノイズ・汚染) | 不定形、崩れている、ケーブルや煙がはみ出す | CORRUPTOR、NULL PROCESS |
| 監視 | 目(レンズ)を使ってよいのはこの役割だけ。複数の目、首を伸ばす、吊り下がる | IDSセンサー |

### 2-4. ACTごとの色

ストーリーのテーマ(侵入 → 隠蔽 → 真実)に合わせて、発光色と金属の雰囲気をACTごとに分ける。

| ACT | テーマ | 発光色 | 金属・質感 |
|---|---|---|---|
| ACT1 | 侵入(企業の警備システム) | シアン・白 | きれいで新しい、直線的、整った装甲 |
| ACT2 | 隠蔽(隠された層) | アンバー・オレンジ | 古い、継ぎはぎ、配線むき出し、くすんだ金属 |
| ACT3 | 真実(ゼロ層) | マゼンタ・毒々しい緑 | 崩れかけ、グリッチ(ノイズで欠ける)、有機物のような侵食 |

赤は「攻撃してくる・危険」の記号として、どのACTでも攻撃役の差し色に使ってよい。

## 3. 描き直しの候補(優先順)

### 優先度A:双子・丸い胴体の解消(5種)

| 敵(ID) | ACT | 役割(今の行動) | 新しい姿の案 |
|---|---|---|---|
| WATCHER(`watcher`) | 2 | 監視:カードを使いすぎると反撃 | **天井から吊り下がる監視カメラの束**。逆さの塔に、向きの違うレンズが5〜6個。下向きにぶら下がるシルエットで、ほかと一目で区別できる |
| ZERO WATCHER(`zero_watcher`) | 3 | 監視:追跡をつけて大ダメージ | **ノイズでできた巨大な一つ目と、そこから伸びる光の触手**。形が崩れかけていて、目の周りがグリッチで欠けている |
| REPAIR NODE(`repair_node`) | 2 | 回復・支援 | **はんだごてとアームを持つ小さなクモ型ロボ**。4〜6本の細い脚で、背中に工具箱。小さく低い |
| RESTORE DAEMON(`restore_daemon`) | 3 | 回復・支援 | **光の糸で傷を縫う、浮遊する糸巻き(繭)**。緑の光の糸が周りを回っている。中身が透けて見える |
| BULWARK(`bulwark`) | 2 | 防御 | **地面に据え付けた、横長の防壁砲台**。何枚もの古い装甲板を継ぎはぎした壁で、上に小さな砲。横に広く低い |

### 優先度B:色の塗り直し(形はそのまま)

| 敵(ID) | ACT | 今の発光色 | 塗り直し |
|---|---|---|---|
| パケットジャマー(`packet_jammer`) | 1 | 紫 | シアン・白(ACT1の色に) |
| スキャナーbot(`scanner_bot`) | 1 | 赤+シアン | 胴体の目はシアンに。ACT1の最初の敵なので形は残す |
| NULL PROCESS(`null_process`) | 2 | 紫 | アンバー・オレンジ(ACT2の色に) |

### 対象外(今のままでよい)

IDSセンサー、ファイアウォールAI、パッチドローン、ブルートラッシャー、プロキシウォール、BLACK WALL、NULL SWARM、CORRUPTOR、EXECUTIONER。
ACTの色と合っていない場合も、形がはっきりしているので後回しでよい。

## 4. ACT2の雑魚敵を増やす候補(チームで相談)

ACT2の雑魚敵は4種(WATCHER・BULWARK・NULL PROCESS・REPAIR NODE)しかなく、1回のACTで同じ敵に何度も会う。ACT1(7種)・ACT3(6種)に近づけるため、2〜3種の追加を提案する。

追加は絵だけでなく敵の性能を決める必要があるので、**チームで決めてから着手する**。性能は、今ある行動(攻撃・防御・ノイズ・妨害・回復など)の組み合わせで作れる案にしている。

| 名前の案 | 役割 | 行動の案(既存の行動の組み合わせ) | 姿の案 |
|---|---|---|---|
| CABLE CRAWLER // 配線這い | 攻撃 | 連続攻撃 → 攻撃強化 | 束ねたケーブルでできた蛇。頭に端子の牙 |
| MIMIC FOLDER // 偽装フォルダ | 妨害 | ノイズを混ぜる → 防御しながら攻撃 | データフォルダ(書類箱)に化けたミミック。ふたの隙間から牙とアンバーの光 |
| LOG WIPER // 痕跡消去 | 妨害 | 妨害 → 攻撃 | 床を掃除するように痕跡を消す、平たい円盤ロボ。前面にブラシ |

## 5. 画像生成AI用プロンプトのひな形

チームで画像生成AIを使う場合のひな形。`[ ]` の部分を敵ごとに入れ替える。今の絵と画風をそろえるため、最初の行は変えない。

```
game enemy illustration, cel-shaded semi-realistic style, dark gunmetal metal with glowing [発光色] lines, 3/4 top-down view, centered, single subject, transparent background, no text,
[姿の説明],
silhouette clearly different from a round floating robot, no single central eye
```

例(WATCHER):

```
game enemy illustration, cel-shaded semi-realistic style, dark weathered gunmetal metal with glowing amber lines, 3/4 top-down view, centered, single subject, transparent background, no text,
a cluster of surveillance cameras hanging upside down from a ceiling mount, five or six lenses pointing in different directions, patched armor plates and exposed cables,
silhouette clearly different from a round floating robot
```

- 監視役以外は、最後に `no single central eye` を入れて「中央に目が1つ」を避ける
- ACT2は `weathered, patched, exposed cables`、ACT3は `glitched, partially corrupted, organic growth` を足すと、ACTの質感が出やすい

## 6. 進め方

1. 優先度Aの5種を描き直す(ファイル名を同じにして置き換えるだけで反映)
2. 優先度Bの3種を塗り直す
3. ACT2の追加敵をチームで決めてから、性能と絵を作る

描き直した絵は、2-2 のシルエットテストを通してから置き換える。
