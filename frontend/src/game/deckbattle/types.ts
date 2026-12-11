// ローグライク・カードバトル(試作)の型。ルールの中身は docs/deckbattle-plan-v0.3.md を参照。
// ルールは画面に依存しない純粋な関数で扱い、この型だけを受け渡しする。
import type { GameIconName } from './icons';
import type { ProtocolMode } from './protocol';

export type CardKind = 'attack' | 'defense' | 'utility' | 'curse';
export type Act = 1 | 2 | 3 | 4;
export type CardRarity = 'common' | 'uncommon' | 'rare';
export type CardLevel = 1 | 2 | 3;

/** カードの効果1つ。1枚のカードは効果を順番に並べたもの */
export type CardEffect =
  /** デバフを amount 種類浄化。drawPer / blockPer があれば、浄化した1種類ごとに引く・FWを得る */
  | { type: 'cleanse'; amount: number; drawPer?: number; blockPer?: number }
  | { type: 'statusGuard'; amount: number }
  /** ダメージ。hits 回くり返す。target が all なら敵全体。pierce が true なら敵 FW を無視 */
  | { type: 'damage'; amount: number; hits?: number; target: 'single' | 'all'; pierce?: boolean }
  /** ファイアウォール(ブロック)を得る */
  | { type: 'block'; amount: number }
  /** カードを引く */
  | { type: 'draw'; amount: number }
  /** 帯域(エネルギー)を回復 */
  | { type: 'energy'; amount: number }
  /** 次に使う攻撃カード1枚のダメージに加算(7章) */
  | { type: 'nextAttackBonus'; amount: number }
  /** 次に使う攻撃カード1枚を2回発動(7章) */
  | { type: 'repeatNextAttack' }
  /** 次に使うカード1枚のコストを下げる(0未満にはならない) */
  | { type: 'nextCardDiscount'; amount: number }
  /** HP 回復(最大 HP を超えない) */
  | { type: 'heal'; amount: number }
  /** 過熱(ウイルス):自分のターン終了時、敵の行動前にダメージ(FW 無視)、3ターン続く */
  | { type: 'burn'; amount: number }
  /** 反撃:次に受ける攻撃1回で、攻撃してきた敵にダメージ */
  | { type: 'retaliate'; amount: number }
  /** 脆弱:敵が受けるダメージ1.5倍(amount ターン) */
  | { type: 'vulnerable'; amount: number }
  /** ジャミング:敵が与える攻撃ダメージ-30%(amount ターン) */
  | { type: 'jam'; amount: number }
  /** 常駐効果:戦闘中ずっと毎ターン開始時に自動で発動 */
  | { type: 'persistent'; stat: 'turnBlock' | 'turnDraw' | 'turnEnergy' | 'turnAttackBonus' | 'turnRetaliate' | 'turnBurnAll'; amount: number }
  /** 現在の自分のFW(ブロック)の値×multiplierのダメージを与える */
  /** consume が true なら、使った FW は0になる */
  | { type: 'shieldBash'; multiplier?: number; cap?: number; target: 'single' | 'all'; consume?: boolean }
  /** 敵のFWをすべて破壊する(steal:trueなら奪って自分のFWに加算) */
  | { type: 'stripBlock'; steal?: boolean; target: 'single' | 'all' }
  /** 敵が状態異常(過熱・脆弱・ジャミング)なら追加ダメージ */
  | { type: 'bonusIfDebuffed'; amount: number; target: 'single' | 'all' }
  /** 敵の過熱ダメージを今すぐ即時発動させる */
  | { type: 'triggerBurn'; multiplier?: number; target: 'single' | 'all' }
  /** 自分のHPを削る(最低1は残る) */
  | { type: 'selfDamage'; amount: number }
  /** 現在の手札枚数×perCardのダメージを与える */
  | { type: 'handScaleDamage'; perCard: number; target: 'single' | 'all' }
  /** 手札・捨て札・山札のノイズをすべて消去し、消した枚数に応じたボーナスを得る */
  | { type: 'purgeNoise'; blockPerNoise?: number; drawPerNoise?: number; damagePerNoise?: number }
  /** 敵の攻撃力上昇(attackBonus)を0にリセットする */
  | { type: 'clearEnemyBuff'; target: 'single' | 'all' }
  /** 現在の自分のFWを2倍にする */
  /** 現在の FW を2倍にする。cap があれば、増える量はその値まで */
  | { type: 'doubleBlock'; cap?: number }
  | { type: 'recoverDiscard'; amount: number }
  | { type: 'bonusAfterAttacks'; attacks: number; amount: number; target: 'single' | 'all' }
  /** レッドの権限昇格:権限が tier 以上なら追加ダメージ(privilege.ts) */
  | { type: 'bonusAtPrivilege'; tier: 'admin' | 'root'; amount: number; target: 'single' | 'all' }
  /** ブルーのデコイシールドを出す。everyTurn のときは、この戦闘中、毎ターン開始時に出すようにする(decoy.ts) */
  | { type: 'deployDecoy'; hp: number; everyTurn?: boolean }
  /** デコイシールド全部の HP を回復する(最大HPまで) */
  | { type: 'repairDecoy'; amount: number }
  /** 常駐:ジャミングか脆弱がかかっている敵1体につき、防御カードの FW を amount 増やす(infection.ts) */
  | { type: 'disruptionFw'; amount: number }
  /** ウイルス工作員・自己増殖ワーム:使うたびに自分のコピーを捨て札に1枚足す(コピーは戦闘中だけ。malware.ts) */
  | { type: 'wormReplicate' }
  /** 戦闘中のワームのカードの枚数×perWorm のダメージまたは FW(上限 cap) */
  | { type: 'wormScale'; perWorm: number; result: 'damage' | 'block'; target: 'single' | 'all'; cap: number }
  /** ワームのコピーを max 枚まで消し、1枚につき perWorm ダメージ */
  | { type: 'consumeWorms'; max: number; perWorm: number; target: 'single' }
  /** 常駐:ワームのコピーが増えるたびに draw 枚引く(1ターンの回数に上限あり) */
  | { type: 'wormEngine'; draw: number }
  /** ウイルス工作員・ロジックボム:敵に時限爆弾を仕掛ける(malware.ts) */
  | { type: 'plantBomb'; damage: number; timer: number; target: 'single' | 'all' }
  /** 爆弾の数字を amount 減らす(0 になった爆弾はすぐ爆発する) */
  | { type: 'tickBombs'; amount: number; target: 'single' | 'all' }
  /** 敵1体の爆弾を今すぐすべて爆発させる(威力は ratio 倍) */
  | { type: 'detonateBombs'; ratio: number; target: 'single' }
  /** 爆弾を持つ敵全員にジャミング */
  | { type: 'jamBombed'; amount: number }
  /** 場にある爆弾1個につき FW(上限 cap) */
  | { type: 'bombScale'; perBomb: number; cap: number }
  /** 常駐:爆弾が爆発するたび、ほかの爆弾の数字も1減る */
  | { type: 'chainBombs' }
  /** このカードで倒れた敵は、ウイルスを半分ではなく全部移す(臨界起爆) */
  | { type: 'fullOutbreak' }
  /** ブルー・脅威ハンティング:ハンティング中なら痕跡を足す(hunting.ts) */
  | { type: 'trace'; amount: number; target: 'single' | 'all' }
  /** ハンティング中、特定済みの敵に痕跡×perTrace の追加ダメージを与え、痕跡を消す */
  | { type: 'banTrace'; perTrace: number; target: 'single' }
  /** ハンティング中、特定済みの敵がいれば amount 枚引く */
  | { type: 'drawIfIdentified'; amount: number }
  /** ハンティング中、次にデコイを殴った敵に痕跡を amount 足す */
  | { type: 'beaconTrace'; amount: number }
  /** 常駐:脅威ハンティングを始める */
  | { type: 'startHunting' }
  /** 常駐:ターンが変わっても FW の ratio 倍が残る(完全防御態勢) */
  | { type: 'retainFw'; ratio: number }
  /** レッド:侵入を足す */
  | { type: 'intrusion'; amount: number }
  /** レッド:このターン、攻撃カードを使うたびに侵入をさらに+1(ブルートフォース) */
  | { type: 'bruteForce' }
  /** レッド:権限が tier 以上なら、次の攻撃カードの基本ダメージ2倍(カーネル権限奪取) */
  | { type: 'doubleNextAttack'; tier: 'admin' | 'root' }
  /** レッド:常駐。HP を払うたび、払った HP×ratio を次の攻撃に上乗せ(回線焼却) */
  | { type: 'burnout'; ratio: number }
  /** レッド:このターンは検知されても権限が下がらない(痕跡消去) */
  | { type: 'privilegeShield' }
  /** 標準:このカードの効果の前に、指定のモードへ切り替える(自由な切り替えの回数は減らない) */
  | { type: 'setProtocol'; mode: ProtocolMode }
  /** 標準:このターン、モードを追加で amount 回切り替えられる */
  | { type: 'protocolCharge'; amount: number }
  /** 標準:常駐。攻撃モードの上乗せを強くする(オーバーライド) */
  | { type: 'protocolOverride' }
  /** 標準:常駐。解析モードの間、ターン開始時に「毎ターン〜」の効果がもう1回働く(デーモン統括) */
  | { type: 'daemonOverseer' }
  /** 標準:常駐。モードを切り替えるたびに amount 枚引く(ホットスワップ) */
  | { type: 'hotSwap'; amount: number }
  /** 標準:今のモードが mode なら、中の効果が働く(「攻撃モードなら:〜」) */
  | { type: 'ifProtocol'; mode: ProtocolMode; effects: CardEffect[] }
  /** 標準:このターンにモードを切り替えていれば、中の効果が働く */
  | { type: 'ifSwitched'; effects: CardEffect[] }
  /** レッド:権限がその段階以上のときだけ、中の効果が働く */
  | { type: 'ifPrivilege'; tier: 'admin' | 'root'; effects: CardEffect[] }
  /** レッド:今の侵入1につき perIntrusion ダメージ。keep でなければ、使った侵入は0に戻る */
  | { type: 'consumeIntrusion'; perIntrusion: number; target: 'single' | 'all'; pierce?: boolean; keep?: boolean }
  /** このターンに先に攻撃カードを attacks 枚以上使っていれば amount 枚引く */
  | { type: 'drawAfterAttacks'; attacks: number; amount: number }
  /** このターンに使った攻撃カード1枚につき、このカードのコストが amount 下がる(効果としては何もしない) */
  | { type: 'costDownPerAttack'; amount: number }
  /** 標準:このターンに切り替えた回数1回につき FW+per(最大 cap) */
  | { type: 'perSwitchFw'; per: number; cap: number }
  | { type: 'consumeHeat'; amount: number; multiplier: number; result: 'damage' | 'block'; target: 'single' | 'all' }
  | { type: 'targetJam' | 'targetVulnerable'; amount: number }
  /** 敵全体にウイルスを付与する */
  | { type: 'burnAll'; amount: number }
  /** 敵のウイルス蓄積を multiplier 倍に増殖させる(増加上限 cap) */
  | { type: 'multiplyBurn'; multiplier: number; target: 'single' | 'all'; cap?: number }
  /** 敵が受けている状態異常の種類数(ウイルス・脆弱・ジャミング)に応じた追加ダメージ */
  | { type: 'debuffScaleDamage'; perType: number; target: 'single' | 'all'; pierce?: boolean }
  | { type: 'spendFw'; amount: number }
  | { type: 'fwBurst'; base: number; max: number; multiplier: number; target: 'single' | 'all'; pierce?: boolean }
  | { type: 'statusBurst'; base: number; perType: number; cap: number; target: 'single' | 'all'; pierce?: boolean }
  | { type: 'afterDefenses'; count: number; draw: number; fw: number }
  | { type: 'counterStance'; reward: BlueReward }
  | { type: 'blueInstall'; trigger: 'counter' | 'fw' | 'identify'; reward: BlueReward; threshold?: number; turnTrace?: number }
  /** 現在の反撃値×multiplierのダメージを能動発動する */
  | { type: 'retaliateBurst'; multiplier?: number; consume?: boolean; target: 'single' | 'all' }
  /** 失っているHP×perMissingHpの追加ダメージ(上限 cap) */
  | { type: 'missingHpScaleDamage'; perMissingHp: number; cap?: number; target: 'single' | 'all'; pierce?: boolean }
  /** ダメージを与え、与えたHPダメージの一定割合を回復またはFWに変換 */
  | { type: 'drainDamage'; amount: number; healRatio?: number; blockRatio?: number; target: 'single' | 'all'; pierce?: boolean }
  /** このターン先に使ったカード枚数に応じた追加ダメージまたはFW */
  | { type: 'playedThisTurnScale'; perCard: number; result: 'damage' | 'block'; target?: 'single' | 'all' }
  /** 稼働中の常駐効果の合計値に応じた追加ダメージまたはFW(上限 cap) */
  | { type: 'daemonScale'; perBonus: number; result: 'damage' | 'block'; target?: 'single' | 'all'; cap?: number }
  /** 捨て札の枚数×perCard の追加ダメージまたはFW(上限 cap) */
  | { type: 'discardScale'; perCard: number; result: 'damage' | 'block'; target?: 'single' | 'all'; cap?: number }
  /** 対象の敵のウイルスと同じ量を、ほかの敵全員にも付ける(対象のウイルスは減らない) */
  /** 対象のウイルスを他の敵全員にも付ける。ratio を指定するとその割合(切り上げ)だけ付ける */
  | { type: 'spreadBurn'; ratio?: number }
  /** 今の FW×ratio を反撃に加える(上限 cap) */
  | { type: 'blockToRetaliate'; ratio: number; cap?: number }
  /** 次の自分のターンの始めに、FW を得る・カードを引く・帯域を得る(FW は次のターンまで持ち越せる) */
  | { type: 'nextTurn'; block?: number; draw?: number; energy?: number }
  /** 敵の HP が最大 HP の半分以下なら追加ダメージ */
  | { type: 'executeDamage'; amount: number; target: 'single' | 'all'; pierce?: boolean }
  // ---------- 標準侵入者の拡張(カード調整 Phase 2。docs/deckbattle-standard-new-cards.md) ----------
  /** 今のモードが mode のときだけ、このターンに先に使った kind のカード1枚につき per の追加ダメージ(最大 cap)。使ったときのモードは問わない */
  | { type: 'kindPlayedBonus'; kind: 'attack' | 'defense'; mode: ProtocolMode; per: number; cap: number; target: 'single' | 'all'; pierce?: boolean }
  /** 追加ダメージ(弱点の1.5倍と「次の攻撃+N」は乗らない。脆弱は乗る) */
  | { type: 'bonusDamage'; amount: number; target: 'single' | 'all'; pierce?: boolean }
  /** このターンに攻撃・防御・解析の3つのモードすべてでカードを使っていれば、中の効果が働く(このカード自身は数えない) */
  | { type: 'ifTrinity'; effects: CardEffect[] }
  /** 常駐:mode のモード中に kind のカードを need 枚使うと、中の効果が働く(設置したカード1枚につき1ターン1回。設置した後の使用から数える) */
  | { type: 'modeTrigger'; mode: ProtocolMode; kind: 'attack' | 'defense' | 'utility'; need: number; effects: CardEffect[] }
  /** 次に使う常駐カード1枚のコスト−amount(重ねず大きい方を残す。常駐以外のカードでは消えない。ターン終了で消える) */
  | { type: 'nextInstallDiscount'; amount: number }
  /** 使ったときのモードの効果を1つだけ働かせ、そのあと選んだ別のモードへ切り替える(自由な切り替えの回数は減らない) */
  | { type: 'protocolShift'; attack: CardEffect[]; defense: CardEffect[]; recon: CardEffect[] }
  /** 敵全体に amount ダメージ。さらに、このカードで奪った敵の FW の合計を各敵への追加ダメージにする(1体 cap まで) */
  | { type: 'stolenFwStrike'; amount: number; cap: number }
  // ---------- レッドの拡張(カード調整 Phase 3。docs/deckbattle-red-new-cards.md) ----------
  /** このターンの攻撃ヒット数が min 以上なら、中の効果が働く(ヒット数は減らない) */
  | { type: 'ifHits'; min: number; effects: CardEffect[] }
  /** このターンの攻撃ヒット数×per の FW(最大 cap。ヒット数は減らない) */
  | { type: 'hitsBlock'; per: number; cap: number }
  /** 常駐:設置したあとの攻撃ヒット数(hits)か、カードで払った HP(hpPaid)が per たまるごとに中の効果が働く(1ターン max 回) */
  | { type: 'counterTrigger'; counter: 'hits' | 'hpPaid'; per: number; max: number; effects: CardEffect[] }
  /** このターンにカードで払った HP×per の追加ダメージ(最大 cap。弱点の1.5倍と「次の攻撃+N」は乗らない) */
  | { type: 'hpPaidBonus'; per: number; cap: number; target: 'single' | 'all'; pierce?: boolean }
  /** このターンにカードで払った HP×per の FW(最大 cap) */
  | { type: 'hpPaidBlock'; per: number; cap: number }
  /** カードを使う前の対象の HP が最大 HP の ratio 以下なら、中の効果が働く */
  | { type: 'ifTargetLow'; ratio: number; effects: CardEffect[] }
  /** このカードの攻撃で対象を倒したら、カード1枚につき1回だけ中の効果が働く */
  | { type: 'onKill'; effects: CardEffect[] }
  /**
   * 常駐:攻撃カードで敵を倒すたび kill(1ターン2回まで)、攻撃カードで敵の HP を初めて半分以下にするたび half(各敵に戦闘中1回)。
   * lowStrike は、使う前に HP が半分以下だった敵に攻撃カードを使うたびの追加貫通ダメージ(カード1枚につき1回・1ターン max 回)
   */
  | { type: 'deathChain'; kill: CardEffect[]; half: CardEffect[]; lowStrike?: { amount: number; max: number }; healCap?: number };

/** あるレベル(または進化先)でのカードの性能 */
export interface CardStats {
  oncePerTurn?: boolean;
  cost: number;
  effects: CardEffect[];
  /** 画面に出す効果の説明 */
  text: string;
  /** true なら使用後に捨て札へ戻らずその戦闘中だけ除外(インストール型常駐カード用) */
  exhaust?: boolean;
  /** キーワード(keywords.ts)。説明文の言葉は withKeywords で一緒に足す */
  keywords?: CardKeyword[];
}

/** カードのキーワード。exhaust=消去(使うと戦闘中は除外)、ethereal=揮発(ターン終了時に手札にあれば消去)、
 * retain=キャッシュ(ターン終了時に手札に残る)、innate=ブート(戦闘の最初の手札に入る) */
export type CardKeyword = 'exhaust' | 'ethereal' | 'retain' | 'innate';

/** Lv.3 の進化先 */
export type CardAffiliation = 'common' | 'balanced' | 'red' | 'blue' | 'thermal' | 'colorless';

export interface CardBranch extends CardStats {
  id: string;
  name: string;
  affiliation?: CardAffiliation;
  /** この進化先だけ種類が変わるとき(例:フルスタック展開→バック特化は防御)。無ければカードの種類 */
  kind?: CardKind;
}

export interface CardDefinition {
  id: string;
  name: string;
  kind: CardKind;
  rarity: CardRarity;
  affiliation: CardAffiliation;
  oncePerTurn?: boolean;
  /** 実際の攻撃・防御の仕組みの解説(1行) */
  lore: string;
  /** Lv.1 と Lv.2 の性能 */
  levels: { 1: CardStats; 2: CardStats };
  /** Lv.3 の進化先(コモン・アンコモンは2つ、レアは3つ) */
  branches: CardBranch[];
  /** 使えないカード(ノイズ) */
  unplayable?: boolean;
}

/** デッキの中のカード1枚。同じ名前のカードでも1枚ずつ別の個体として育つ */
export interface CardInstance {
  uid: string;
  defId: string;
  level: CardLevel;
  /** 累計経験値(5章) */
  xp: number;
  /** Lv.3 で選んだ進化先 */
  branchId?: string;
  injection?: import('./injections').InjectionId;
}

/** 敵の行動(予告と実行) */
export type EnemyMove = (
  | { type: 'status'; id: import('./statuses').StatusId; amount: number; turns: number; damage?: number }
  | { type: 'swarm' | 'pollutionStrike'; amount: number }
  | { type: 'pollute'; count: number; destination: 'hand' | 'discard' }
  | { type: 'regenerate'; amount: number }
  | { type: 'attack'; amount: number; hits?: number }
  | { type: 'block'; amount: number }
  | { type: 'blockAttack'; block: number; amount: number }
  /** 攻撃力アップ(戦闘中ずっと) */
  | { type: 'buff'; amount: number }
  /** 検知:プレイヤーの次のターンの帯域を減らす */
  | { type: 'detect'; amount: number; damage?: number }
  /** ノイズのカードをプレイヤーの捨て札に入れる */
  | { type: 'noise'; count: number }
  | { type: 'watch'; amount: number; extra: number; threshold: number; boost?: number }
  | { type: 'support'; heal: number; block: number; buff: number }
  | { type: 'interfere'; count: number }
  | { type: 'mirror'; amount: number; block: number }) & { label?: string; eliteAction?: import('./act2Elites').EliteAction; act3Action?: import('./act3Elites').Act3Action };

export type EnemyWeakness = 'multi' | 'pierce' | 'burn' | 'all';

export interface EnemyDefinition {
  id: string;
  name: string;
  icon: GameIconName;
  maxHp: number;
  /** 弱点タイプ(一致する攻撃は1.5倍) */
  weakness: EnemyWeakness;
  /** 行動の順番(くり返す) */
  pattern: EnemyMove[];
  /** HP がこの割合以下になったら phase2Pattern に切り替える(ボス用) */
  phase2?: { hpRatio: number; pattern: EnemyMove[] };
  phase3?: { hpRatio: number; pattern: EnemyMove[] };
  summon?: string;
}

export interface BurnStatus {
  amount: number;
  turns: number;
}

export interface EnemyState {
  uid: string;
  defId: string;
  name: string;
  icon: GameIconName;
  hp: number;
  maxHp: number;
  block: number;
  weakness: EnemyWeakness;
  /** 戦闘中に強化(buff)で増えた攻撃力の上乗せ。1発ごとに乗る。「強化解除」で0に戻る */
  attackBonus: number;
  /** 高難度モードの攻撃力の上乗せ。1回の攻撃ぶんで、連撃では1発あたりに分ける。「強化解除」では消えない */
  securityBonus: number;
  /** ACTによる攻撃の倍率(ACT_ENEMY_SCALE)。強化や高難度の上乗せより先に、行動の元の値にかける。古いセーブには無いので 1 とみなす */
  attackScale?: number;
  /** pattern の何番目を次に行うか */
  moveIndex: number;
  phase: 1 | 2 | 3 | 4;
  act3Elite?: import('./act3Elites').Act3EliteState;
  act2Elite?: import('./act2Elites').Act2EliteState;
  act1Elite?: import('./act1Elites').Act1EliteState;
  beast?: import('./forbiddenRoot').BeastState;
  burn?: BurnStatus;
  /** 脆弱(受けるダメージ1.5倍)の残りターン */
  vulnerable?: number;
  /** ジャミング(与えるダメージ-30%)の残りターン */
  jammed?: number;
  /** ロジックボム(malware.ts)。自分のターンの終わりに数字が1減り、0 で爆発する */
  bombs?: LogicBomb[];
  /** 脅威ハンティングの痕跡(hunting.ts)。一定以上で「特定」になる */
  trace?: number;
}

/** 敵に仕掛けた時限爆弾 */
export interface LogicBomb {
  /** 爆発するまでの残りターン */
  timer: number;
  damage: number;
}

export type RelicId =
  | import('./genesis').GenesisId
  | 'curse_quarantine' | 'infection_isolation' | 'permission_core' | 'reverse_cpu'
  | import('./cacheRelics').CacheRelicId
  | 'encrypted_vpn'
  | 'auto_scraper'
  /** レッドの開始レリック。権限昇格の仕組みを動かす(privilege.ts) */
  | 'privilege_escalation'
  | 'honeypot_kit'
  | 'outbreak_core'
  | 'packet_cache'
  | 'zero_trust_key'
  | 'tactical_processor'
  | 'adaptive_filter'
  | 'forensics_lab'
  | 'thermal_core'
  | 'thorn_daemon'
  | 'siphon_module'
  | 'overclock_bus'
  | 'weak_scanner'
  | 'coin_miner' | 'echo_bandwidth' | 'echo_repair' | 'echo_analysis'
  | 'echo_overclock' | 'echo_compression' | 'echo_defense';

export type LoadoutId = 'balanced' | 'red_team' | 'blue_team' | 'thermal_ops';

export type MysteryEventId =
  | import('./zeroEvents').ZeroEventId
  | 'dark_zero_day'
  | 'overclock_terminal'
  | 'corrupted_forge'
  | 'abandoned_cache'
  | 'shadow_relay'
  | 'purge_sandbox'
  | 'emergency_bunker'
  | 'echo_quarantine' | 'echo_archive' | 'echo_exchange' | 'injection_lab';

export interface RelicDefinition {
  id: RelicId;
  name: string;
  icon: GameIconName;
  description: string;
}

export type ToolId = 'hotfix' | 'overclock' | 'packet_purge' | 'jammer_pulse' | 'cleanse_patch' | 'status_shield';

export interface ToolDefinition {
  id: ToolId;
  name: string;
  icon: GameIconName;
  description: string;
}

/** おとりの盾。HP が 0 になると割れて、殴った敵に罠のダメージを返す */
export interface Decoy {
  hp: number;
  maxHp: number;
}

export interface PlayerState {
  blueTriggers?: BlueTriggerState[];
  counterStance?: BlueReward;
  blueNextTurn?: BlueReward;
  identifiedEnemyUids?: string[];
  conditions?: import('./statuses').PlayerStatuses;
  statusGuard?: number;
  hp: number;
  maxHp: number;
  block: number;
  energy: number;
  maxEnergy: number;
  /** 次に受ける攻撃1回で返すダメージ */
  retaliate: number;
  /** 次のターンの帯域の減少(敵の「検知」) */
  energyPenalty: number;
  /** 常駐効果(バックドアやパッシブ装備) */
  turnBlockBonus: number;
  turnDrawBonus: number;
  turnEnergyBonus: number;
  turnAttackBonus: number;
  turnRetaliateBonus?: number;
  turnBurnAllBonus?: number;
  /** レッドの権限昇格の「侵入」。権限昇格を持たないときは undefined(privilege.ts) */
  intrusion?: number;
  /** ブルーのデコイシールド。先頭から順に敵の攻撃を受ける(decoy.ts) */
  decoys?: Decoy[];
  /** 毎ターン開始時に出すデコイの HP(能動型ハニーネット) */
  turnDecoyHp?: number;
  /** 攪乱プロトコル:妨害中の敵1体あたりの、防御カードへの FW の上乗せ */
  disruptFw?: number;
  /** ワームエンジン:コピー1枚ごとに引く枚数 */
  wormEngine?: number;
  /** ワームエンジンでこのターンに引いた回数 */
  wormEngineDraws?: number;
  /** 連鎖起爆を持っているか */
  chainBombs?: boolean;
  /** 脅威インテリジェンスで、ハンティング中か */
  hunting?: boolean;
  /** 追跡ビーコン:次にデコイを殴った敵に足す痕跡 */
  beaconTrace?: number;
  /** 完全防御態勢:ターンが変わっても残る FW の割合 */
  fwRetain?: number;
  /** 回線焼却:払った HP にかける倍率(次の攻撃に上乗せ) */
  burnout?: number;
  /** 標準のプロトコル切替:今のモード(標準以外は無し) */
  protocol?: ProtocolMode;
  /** このターンに残っている切り替えの回数 */
  protocolSwitches?: number;
  /** 解析モードでこのターンに引いた枚数 */
  protocolDraws?: number;
  /** オーバーライド:攻撃モードの上乗せが強くなる */
  protocolOverride?: boolean;
  /** デーモン統括:解析モードの間、毎ターンの効果がもう1回働く */
  daemonOverseer?: boolean;
  /** ホットスワップ:切り替えるたびに引く枚数 */
  hotSwap?: number;
  /** このターンにホットスワップ系で引いた枚数(HOT_SWAP_DRAW_CAP まで。ターン開始時に0) */
  hotSwapDraws?: number;
  /** このターンにモードを切り替えた回数(切り替えカードの分も数える) */
  protocolSwitched?: number;
  /** 設置した「〜モードで〜カードを〜枚使うと」の常駐(アダプティブ・セキュリティ・分散演算ネットワーク)。設置したカード1枚ごと */
  modeTriggers?: ModeTriggerState[];
  /** 設置した「ヒット数・払った HP が〜たまるごとに」の常駐(ハイパーコンボエンジン・クリムゾン・リアクター)。設置したカード1枚ごと */
  counterTriggers?: CounterTriggerState[];
  /** 設置した撃破・HP半分の常駐(デス・チェインプロトコル)。設置したカード1枚ごと */
  deathChains?: DeathChainState[];
}

/** 「ヒット数・払った HP が〜たまるごとに」の常駐1つ分。progress・fired はターン開始時に0に戻る */
export interface BlueReward {
  fw?: number;
  draw?: number;
  energy?: number;
  retaliate?: number;
}

export type BlueTriggerState = Extract<CardEffect, { type: 'blueInstall' }> & {
  uid: string;
  name: string;
  progress: number;
  fired: number;
};

export interface CounterTriggerState {
  uid: string;
  name: string;
  counter: 'hits' | 'hpPaid';
  per: number;
  max: number;
  effects: CardEffect[];
  /** 次の発動までにたまった量(発動した分は引く。あまりは同じターンのうちは残る) */
  progress: number;
  /** このターンに発動した回数 */
  fired: number;
}

/** デス・チェインプロトコル1つ分。killFired・lowFired はターン開始時に0に戻る。reached は戦闘中ずっと残る */
export interface DeathChainState {
  uid: string;
  name: string;
  kill: CardEffect[];
  half: CardEffect[];
  lowStrike?: { amount: number; max: number };
  /** 撃破時の効果で回復できる HP の1戦闘の合計(カード調整 Phase 3.1)。無ければ上限なし */
  healCap?: number;
  /** 撃破時の効果で実際に回復した HP の合計。ターン開始では戻さない(戦闘が変わると常駐ごと消える) */
  healed?: number;
  killFired: number;
  lowFired: number;
  /** HP 半分の効果を出し終えた敵(戦闘中の個体の uid) */
  reached: string[];
}

/** 「〜モードで〜カードを〜枚使うと」の常駐1つ分。count・fired はターン開始時に0に戻る */
export interface ModeTriggerState {
  /** 設置したカード */
  uid: string;
  name: string;
  mode: ProtocolMode;
  kind: 'attack' | 'defense' | 'utility';
  need: number;
  effects: CardEffect[];
  /** このターンに数えた枚数 */
  count: number;
  /** このターンに発動したか */
  fired: boolean;
}

/** 次の攻撃・次のカードへの修正(7章) */
export interface Modifiers {
  nextAttackBonus: number;
  repeatNextAttack: boolean;
  nextCardDiscount: number;
  /** このターン補助カード使用済みなら攻撃で帯域+1(解析コンボ) */
  reconCombo: 'none' | 'ready' | 'done';
  /** 次の攻撃カードの基本ダメージ2倍(カーネル権限奪取) */
  doubleNextAttack?: boolean;
  /** 次の常駐カード1枚のコスト軽減(プロセス事前解析)。ターン開始時に0 */
  nextInstallDiscount?: number;
}

export type BattleLogActor = 'player' | 'enemy' | 'system';

export interface BattleLog {
  id: number;
  turn: number;
  message: string;
  tone: 'info' | 'good' | 'bad';
  actor?: BattleLogActor;
  effect?: 'heal' | 'status';
}

/** 敵のターンに実際に起きたこと(画面で1つずつ演出する) */
/** 敵のターンに起きたこと1つ(画面で1つずつ再生する) */
export type EnemyActionKind =
  | { kind: 'elite'; enemyUid: string; label: string; action?: import('./act2Elites').EliteAction | import('./act3Elites').Act3Action }
  | { kind: 'hazard'; enemyUid: string; damage: number }
  | { kind: 'erosion'; enemyUid: ''; damage: number }
  | { kind: 'attack'; enemyUid: string; label?: string; damage: number; blocked: number; hits: number; hit: number; decoy?: number }
  | { kind: 'block'; enemyUid: string; amount: number }
  | { kind: 'buff'; enemyUid: string; amount: number }
  | { kind: 'detect'; enemyUid: string; amount: number }
  | { kind: 'noise'; enemyUid: string; count: number }
  | { kind: 'beast-roar'; enemyUid: string }
  | { kind: 'retaliate'; enemyUid: string; damage: number }
  | { kind: 'burn'; enemyUid: string; damage: number };

/** その出来事が起きた直後の HP・FW(再生中に数字を少しずつ動かすため) */
export interface BattleSnapshot {
  domain?: import('./act3Elites').DomainState;
  playerHp: number;
  playerBlock: number;
  playerDecoys?: Decoy[];
  turnDamage?: number;
  playerConditions?: PlayerState['conditions'];
  enemies: Array<{ uid: string; hp: number; block: number; burn?: BurnStatus; act1Elite?: EnemyState['act1Elite']; act2Elite?: EnemyState['act2Elite']; act3Elite?: EnemyState['act3Elite']; summoned?: EnemyState }>;
  damageKind?: 'burn';
}

export type EnemyActionEvent = EnemyActionKind & { after: BattleSnapshot };

export interface BattleState {
  domain?: import('./act3Elites').DomainState;
  /** 高難度レベル(0 のときは省略)。戦闘中に呼び出される敵の強さを決めるのに使う */
  securityLevel?: number;
  generatedPollution?: number;
  status: 'playing' | 'won' | 'lost';
  turn: number;
  playedThisTurn?: string[];
  /** 標準:このターンにカードを使ったモード(使い始めたときのモード。重複なし)。トリニティ・プロトコルの条件に使う */
  modesUsedThisTurn?: ProtocolMode[];
  /** レッド:このターンの攻撃ヒット数(攻撃カードが敵1体に当てた1回を1。ターン開始時に0) */
  hitsThisTurn?: number;
  /** レッド:このターンにカードで実際に払った HP の合計(回復しても減らない。ターン開始時に0) */
  hpPaidThisTurn?: number;
  /** 権限昇格で検知されて段階が下がったターン(画面の DETECTED 表示に使う) */
  privilegeDetectedTurn?: number;
  /** ブルートフォースを使ったターン(このターンは攻撃カードで侵入がさらに+1) */
  bruteForceTurn?: number;
  /** 痕跡消去を使ったターン(このターンは検知されても権限が下がらない) */
  privilegeShieldTurn?: number;
  /** 臨界起爆を使っている最中(倒れた敵のウイルスを全部移す) */
  fullOutbreak?: boolean;
  attacksThisTurn?: number;
  injectedEnergyNextTurn?: number;
  /** 次のターンの始めに得る FW・引く枚数(カードの「次のターン開始時に〜」) */
  nextTurnBlock?: number;
  nextTurnDraw?: number;
  metrics?: import('./operationReport').CombatMetrics;
  /** 実績用の記録(achievementTracking.ts)。ルールには使わない。古いセーブには無い */
  feats?: import('./achievementTracking').BattleFeats;
  turnDamage?: number;
  relicActivations?: Partial<Record<RelicId, number>>;
  damageTaken?: number;
  player: PlayerState;
  enemies: EnemyState[];
  /** この戦闘で使うカード(デッキの写し + 戦闘中に入ったノイズ) */
  cards: Record<string, CardInstance>;
  drawPile: string[];
  hand: string[];
  discard: string[];
  /** この戦闘で消去されたカード(消去・揮発・常駐カード・過負荷処理)。戦闘が終わるとデッキに戻る */
  exhausted?: string[];
  modifiers: Modifiers;
  /** この戦闘で各カードを使った回数(経験値の計算に使う。M2) */
  usesThisBattle: Record<string, number>;
  /** 装備中のパッシブ装備 */
  relics: RelicId[];
  /** 戦闘中に帯域0で使える使い捨てツール(最大2個) */
  tools: ToolId[];
  log: BattleLog[];
  lastEnemyActions: EnemyActionEvent[];
  nextUid: number;
  /** 乱数の状態(シャッフルを再現できるように) */
  rngState: number;
}

/** クイズのマスの種類 */
export type RunEventId = 'vuln_check' | 'patch';

/** マップのマスの種類(start は1段目の起動ノード、elite は強敵) */
export type RunNodeKind = 'start' | 'battle' | 'elite' | 'event' | 'mystery' | 'rest' | 'shop' | 'cache' | 'boss';

/** 分岐マップのマス(map.ts が作る) */
export interface RunNode {
  id: string;
  /** 下から数えた段(0 が起動ノード) */
  floor: number;
  /** 横の位置(0〜6) */
  col: number;
  kind: RunNodeKind;
  /** 次に進めるマス */
  next: string[];
  /** 戦闘・強敵・ボスの敵 */
  enemyIds?: string[];
  /** クイズの種類 */
  eventId?: RunEventId;
}

export interface RunMap {
  nodes: Record<string, RunNode>;
  startId: string;
  bossId: string;
  /** ボスを入れた段の数 */
  floorCount: number;
}

/** クイズの出題難易度モード */
export type QuizDifficultyMode = 'progressive' | 'basic' | 'advanced';

/** 起動ノードで選べる強化 */
export type StartBonusId = 'relic' | 'tools' | 'max_hp' | 'coins' | 'rare_card';

/** 戦闘後やイベントでカードが得た経験値の記録(画面の演出用) */
export interface XpGainEntry {
  uid: string;
  defId: string;
  xpAdded: number;
  previousLevel: CardLevel;
  newLevel: CardLevel;
  previousXp: number;
  newXp: number;
}

export interface RunState {
  resultReason?: 'retired';
  genesisBackupUsed?: boolean;
  cursesGained?: number;
  cursesRemoved?: number;
  curseQuarantined?: boolean;
  report?: import('./operationReport').RunReportData;
  lastResolvedBattleKey?: string;
  backupUsed?: boolean;
  claimedExpansionRewards?: Record<string, string>;
  act?: Act;
  forbiddenRoot?: { outcome: 'challenging' | 'lost' | 'won'; bossHp?: number; bossMaxHp?: number;
    phase?: number; turns?: number; damage?: number; armorPrevented?: number; regenerated?: number; judgments?: number };
  intermission?: { step: 'cleared' | 'echo' | 'accepted'; fromAct?: 1 | 2; previousHp?: number;
    choices?: RelicId[]; relicId?: RelicId; remaining?: number };
  status: 'playing' | 'won' | 'lost';
  /** チュートリアルのラン。図鑑・実績・戦績には記録しない */
  tutorial?: boolean;
  deck: CardInstance[];
  hp: number;
  maxHp: number;
  /** 分岐マップ */
  map: RunMap;
  mapSeed?: number;
  /** 今いるマス */
  currentNodeId: string;
  /** 通ったマス(起動ノードから順に) */
  visitedNodeIds: string[];
  /** 起動ノードで選べる強化(選び終わったら空) */
  startBonusChoices: StartBonusId[];
  /** 装備中のパッシブ装備(常駐ツール) */
  relics: RelicId[];
  /** 使い捨て緊急ツール(最大2個) */
  tools: ToolId[];
  /** イベントの事前調査に使う解析コイン(敵撃破で確率ドロップ) */
  reconCoins: number;
  /** 闇市でカードの購入・変換を済ませたノード */
  shopCardActionNodeIds?: string[];
  /** 今の戦闘が強敵マスか(報酬レア確定＆EXP2倍) */
  currentBattleElite: boolean;
  /** Lv.3 の進化先を選ぶ必要があるカード(M2) */
  pendingEvolutions: string[];
  /** 戦闘に勝ったあと、まだ選んだカードに渡していない経験値(5章)。渡したら消える */
  pendingBattleXp?: number;
  /** このランで出題した問題(同じ問題を出さない。M3) */
  askedQuestionIds: string[];
  /** 試作用:true にすると経験値が多く入り、すぐ Lv.2/Lv.3 を試せる */
  fastGrowth: boolean;
  /**
   * 実績・戦績に数えるか。official: 正式なランとして始まった / excluded: 試用高速成長を一度でもONにした。
   * この項目より前のセーブにはない(runRecord.ts の isOfficialRun を使って判断する)
   */
  recordStatus?: 'official' | 'excluded';
  /** 実績用のランの記録(achievementTracking.ts)。ラン開始時にだけ作るので、古いセーブには無い */
  feats?: import('./achievementTracking').RunFeats;
  /** 選んだ初期ビルド */
  loadoutId: LoadoutId;
  /** 高難度モード(セキュリティレベル 0〜5) */
  securityLevel: number;
  /** クイズの出題難易度モード(省略時は階層連動の段階出題) */
  quizDifficulty?: QuizDifficultyMode;
  /** このランで発生済みのハプニングイベント */
  seenMysteryIds: MysteryEventId[];
  nextUid: number;
}
