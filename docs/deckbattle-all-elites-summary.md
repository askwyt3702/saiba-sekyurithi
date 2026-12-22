# ACT 1〜3 強敵18種 総覧

実装時点の敵定義。HP欄は既存難易度補正を通した実HP。編成型は本体HP、PHOENIXは復活前HPを記載。技の個別数値はACTごとの仕様書を参照。

| ACT | 強敵ID／プレビュー | 定義HP | Lv.0 | Lv.1 | Lv.2 | Lv.3 | Lv.4 | Lv.5 | 出現階 | 固有行動 | 攻略 | 素材 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- | --- | --- |
| 1 | [zero_trust_gate](http://localhost:5173/?dev=act1-elites&enemy=zero_trust_gate) | 124 | 87 | 100 | 100 | 100 | 109 | 109 | 5・6・8／護衛付き9・10・12〜14 | アクセス拒否→検知→排除→防壁→遮断→再認証 | 連撃で弱点。終盤は護衛を処理して検知を抑える | 既存 |
| 1 | [overdrive](http://localhost:5173/?dev=act1-elites&enemy=overdrive) | 120 | 84 | 97 | 97 | 97 | 105 | 105 | 5・6・8〜10・12〜14 | 連射と充填→6×4→冷却 | ウイルスの継続と冷却時の集中攻撃 | 暫定 |
| 1 | [trapper](http://localhost:5173/?dev=act1-elites&enemy=trapper) | 110 | 77 | 89 | 89 | 89 | 96 | 96 | 5・6・8〜10・12〜14 | 罠設置→射撃→罠設置→放電→防壁 | 防御・攻撃・補助を使う順を変える | 暫定 |
| 1 | [breaker](http://localhost:5173/?dev=act1-elites&enemy=breaker) | 140 | 98 | 113 | 113 | 113 | 123 | 123 | 8〜10・12〜14 | 打撃→FW→破砕→補修／排熱→大技→排熱 | 貫通で装甲を削る。反撃やウイルスも有効 | 暫定 |
| 1 | [hive](http://localhost:5173/?dev=act1-elites&enemy=hive) | 100 | 70 | 81 | 81 | 81 | 88 | 88 | 9・10・12〜14 | 射撃→同期→護衛支援→集中砲火→再起動 | 全体攻撃・本体速攻・護衛先行を比較 | 暫定＋護衛 |
| 2 | [guardian_proxy](http://localhost:5173/?dev=act2-elites&enemy=guardian_proxy) | 138 | 131 | 151 | 151 | 151 | 164 | 164 | 5・6・8〜10・12〜14 | 防衛打撃→防壁→攻勢→砲撃→連撃→再構築 | 貫通か攻勢直後に攻める | 既存 |
| 2 | [mirror_daemon](http://localhost:5173/?dev=act2-elites&enemy=mirror_daemon) | 126 | 120 | 138 | 138 | 138 | 150 | 150 | 5・6・8〜10・12〜14 | 模倣→連撃→防壁→模倣→過負荷→再解析 | 補助や防御の使用順で模倣を誘導 | 既存 |
| 2 | [reflector](http://localhost:5173/?dev=act2-elites&enemy=reflector) | 150 | 143 | 164 | 164 | 164 | 179 | 179 | 5・6・8〜10・12〜14 | 射撃→反射→光線→防壁→連撃→再調整 | ウイルス・FW・反射切れを利用 | 暫定 |
| 2 | [parasite](http://localhost:5173/?dev=act2-elites&enemy=parasite) | 140 | 133 | 153 | 153 | 153 | 166 | 166 | 5・6・8〜10・12〜14 | 触手→吸収→吸血／増殖→吸収→大技→排出 | FWを吸収する手と通常攻撃の手を区別 | 暫定 |
| 2 | [chronos](http://localhost:5173/?dev=act2-elites&enemy=chronos) | 155 | 147 | 169 | 169 | 169 | 184 | 184 | 8〜10・12〜14 | 射撃→時限演算→圧縮→防衛→崩壊→再同期 | HPダメージとジャミングで中断 | 暫定 |
| 2 | [replicator](http://localhost:5173/?dev=act2-elites&enemy=replicator) | 130 | 124 | 143 | 143 | 143 | 155 | 155 | 12〜14 | 斬撃→生成／防壁→同期→再統合／欠損→連撃 | 全体攻撃・再統合対象の撃破・本体先行 | 暫定＋分身 |
| 3 | [timekeeper](http://localhost:5173/?dev=act3-elites&enemy=timekeeper) | 174 | 183 | 210 | 210 | 210 | 229 | 229 | 5・6・8〜10・12〜14 | 監視→過負荷→防壁→断絶→監査→再調整 | 枚数を抑えるか、追加攻撃をFWで受ける | 既存 |
| 3 | [archive_guardian](http://localhost:5173/?dev=act3-elites&enemy=archive_guardian) | 137 | 144 | 166 | 166 | 166 | 180 | 207 | 5・6・8〜10・12〜14 | 護衛ネットワークと支援→条件成立で最終防衛 | 貫通と全体攻撃、護衛の優先度を検討 | 既存＋既存護衛 |
| 3 | [pandemic](http://localhost:5173/?dev=act3-elites&enemy=pandemic) | 156 | 164 | 189 | 189 | 189 | 205 | 236 | 5・6・8〜10・12〜14 | 侵食と汚染→形態移行・召喚→感染倍率→崩壊 | 速攻、汚染消去、崩壊後の攻撃 | 既存＋既存召喚 |
| 3 | [adapt](http://localhost:5173/?dev=act3-elites&enemy=adapt) | 190 | 200 | 230 | 230 | 230 | 250 | 250 | 5・6・8〜10・12〜14 | 打撃→耐性解析→連撃→最適化→破砕→再編 | 複数分類、軽減上限、耐性解除を利用 | 暫定 |
| 3 | [judgement](http://localhost:5173/?dev=act3-elites&enemy=judgement) | 210 | 221 | 254 | 254 | 254 | 276 | 276 | 8〜10・12〜14 | 砲撃→充填→連射→照準→終極審判→冷却 | 実HPダメージ・ジャミングで大技を減衰 | 暫定 |
| 3 | [null_overseer](http://localhost:5173/?dev=act3-elites&enemy=null_overseer) | 180 | 189 | 217 | 217 | 217 | 236 | 236 | 8〜10・12〜14 | 圧縮→断裂→逆流→連撃→停滞→崩壊・解放 | 有料札割引と逆流・解放で火力を集中 | 暫定 |
| 3 | [phoenix](http://localhost:5173/?dev=act3-elites&enemy=phoenix) | 160 | 168 | 193 | 193 | 193 | 210 | 210 | 12〜14 | 射撃→障壁→連射→修復→バースト。復活後は攻撃周期 | 多段で復活直後まで削る。継戦用FWを残す | 暫定 |

## チーム別の相性

- 標準は、攻撃・補助の切り替えでTRAPPERやMIRRORを誘導し、貫通や全体攻撃を増やすと護衛付きの戦闘を攻略しやすい。
- レッドは、装甲破壊・CHRONOSの中断・JUDGEMENTの減衰を早めやすい。反射障壁と大技の直前は、攻撃の順序と防御を調整する。
- ブルーは、反射や連撃をFWで受け、反撃をダメージ源にできる。吸収や領域のFW補正が見えるターンは獲得量を管理する。
- ウイルスは、REFLECTORの障壁を回避し、CHRONOSの安定度やJUDGEMENTのゲージを減らせる。ADAPTがウイルス耐性を得た場合は上限か期限を利用する。

## 暫定素材と調整候補

新規12本体とHIVE護衛・REPLICATOR分身の計14体分の専用イラスト候補。PHOENIXの復活前後などの差分は別途必要。既存6種とARCHIVEの護衛、PANDEMICの召喚は既存アートを使用。

今後の比較候補はACT 1の固有能力を使う前の早期撃破、ACT 2の高難度における標準・ブルーとGUARDIAN／REPLICATORの相性、ACT 3の護衛付きARCHIVE・JUDGEMENT・PHOENIXの持久戦。実ルートのデッキ、獲得レリック、CODE INJECTION、残HPを使った横断計測は未実施。

- [ACT 1仕様](deckbattle-act1-elite-expansion.md)・[計測](deckbattle-act1-elite-balance-report.md)
- [ACT 2仕様](deckbattle-act2-elite-expansion.md)・[計測](deckbattle-act2-elite-balance-report.md)
- [ACT 3仕様](deckbattle-act3-elite-expansion.md)・[計測](deckbattle-act3-elite-balance-report.md)
