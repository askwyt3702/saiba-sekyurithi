// クリア＆硬質なプロシージャル Web Audio API 効果音エンジン
// ・濁りや「ブビッ／ボボッ」という破裂音の原因になる歪み（WaveShaper）・ノコギリ波（sawtooth）・中低域ノイズを完全排除
// ・純粋な sine / triangle 倍音共鳴 ＋ 3000Hz以上の澄んだ高域エアー（High-Pass）＋ 冷たい空間残響（Reverb Tail）のみで合成

export type SoundEffectType =
  | 'click'
  | 'scan'
  | 'strike'
  | 'strikeBalanced'
  | 'strikeBlue'
  | 'strikeThermal'
  | 'pierce'
  | 'pierceBlue'
  | 'retaliate'
  | 'breach'
  | 'burn'
  | 'burnThermal'
  | 'debuff'
  | 'jamAttack'
  | 'armorBreak'
  | 'extract'
  | 'recover'
  | 'healMedium'
  | 'enemyHit'
  | 'enemyBeam'
  | 'bossBeam'
  | 'quizWrong'
  | 'bossPhase'
  | 'alert'
  | 'cacheUnlock'
  | 'uiTab'
  | 'uiCancel'
  | 'modalOpen'
  | 'reportOpen'
  | 'cardDraw'
  | 'cardDiscard'
  | 'battleStart'
  | 'bossIntro'
  | 'turnPlayer'
  | 'turnEnemy'
  | 'weakAccent'
  | 'relicTrigger'
  | 'levelUp'
  | 'evolveComplete'
  | 'codeInject'
  | 'curseSeal'
  | 'aiAppear'
  | 'genesisAppear'
  | 'aiSpeak'
  | 'actClear'
  | 'trueClear'
  | 'forbiddenEntry'
  | 'forbiddenConnect'
  | 'beastWindup'
  | 'beastCharge'
  | 'beastRoar'
  | 'beastRelease'
  | 'beastGround'
  | 'beastTransform'
  | 'beastDefeatFatal'
  | 'beastDefeatChain'
  | 'beastDefeatBlast'
  | 'beastDefeatDissolve'
  // 実績解除(BRONZE・SILVER / GOLD / PLATINUM / LEGENDARY)
  | 'achievementMinor'
  | 'achievementGold'
  | 'achievementPlatinum'
  | 'achievementLegendary';

const STORAGE_KEY = 'cyber_labyrinth_se_enabled';

let memoryEnabled = true;
let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let strikeBuffer: AudioBuffer | null = null;
let unlockBound = false;
let preloadStarted = false;

// 効果音ラボ（https://soundeffect-lab.info/）からダウンロードした実写スタジオ録音MP3サンプルのキャッシュ
const labBuffers = new Map<string, AudioBuffer>();
const labLoading = new Map<string, Promise<AudioBuffer | null>>();
const rawByteCache = new Map<string, Promise<ArrayBuffer | null>>();

const LAB_SAMPLE_FILES = [
  'otologic-cyber01-1.mp3', // サイバー01-1 (OtoLogic)
  'sounddictionary-melt-with-acidic-foam-1.mp3', // 酸性の泡で溶かす (効果音辞典)
  'otologic-cyber10-1.mp3', // サイバー10-1 (OtoLogic)
  'elevenlabs-virus-infection-4.mp3', // ウイルス感染 #4 (ElevenLabs)
  // https://soundeffect-lab.info/sound/button/
  'decision33.mp3',      // 決定ボタンを押す33 (フォーン)
  'decision6.mp3',       // 決定ボタンを押す6 (控えめの電子音)
  'decision11.mp3',      // 決定ボタンを押す11 (ドズン)
  'decision15.mp3',      // 決定ボタンを押す15 (ドギュン)
  'decision17.mp3',      // 決定ボタンを押す17 (デジタルチック)
  'decision20.mp3',      // 決定ボタンを押す20 (ドキュイーン)
  'decision7.mp3',       // 決定ボタンを押す7 (カシャッ)
  'data-display4.mp3',   // データ表示4 (ホログラム表示)
  'menu2.mp3',           // メニューを開く2 (ブォン。重低音)
  'menu3.mp3',           // メニューを開く3 (ブォン。サイバー感強め)
  'gauge-recovery2.mp3', // ゲージ回復2 (エネルギーチャージ)
  'beep1.mp3',           // ビープ音1 (選択不可項目を押した時のエラー音)
  'cancel7.mp3',         // キャンセル7 (サイバー感強め)
  // https://soundeffect-lab.info/sound/battle/ & machine/ & anime/
  'sword-slash3.mp3',    // 剣で斬る3
  'sword-clash3.mp3',    // 剣で打ち合う3
  'super-arts-hit1.mp3', // 必殺技ヒット (とてつもなく重い一撃)
  'kick-heavy1.mp3',     // 重いキック1 (重低音強め)
  'punch-heavy1.mp3',    // 重いパンチ1 (強烈な殴打)
  'blow6.mp3',           // 打撃6 (ドカッ)
  'machine-hard-hit1.mp3', // ロボットを強く殴る1 (ガキン)
  'machine-hard-hit2.mp3', // ロボットを強く殴る2 (火花が散る)
  'machine-hard-hit3.mp3', // ロボットを強く殴る3 (重い一撃)
  'bomb3.mp3',           // 爆発3 (ドゴォン)
  'magic-poison1.mp3',   // 毒魔法1 (毒を浴びる)
  'magic-poison2.mp3',   // 毒魔法2 (まとわりつく液体)
  'magic-electron3.mp3', // 雷魔法3 (電撃がほとばしる)
  'magic-flame2.mp3',    // 火炎魔法2 (強烈な火炎放射)
  'magic-gravity1.mp3',  // 重力魔法1 (押しつぶされる)
  'magic-cure2.mp3',     // 回復魔法2 (中回復)
  'magic-drain2.mp3',    // HP吸収魔法2 (エナジードレイン)
  'magic-attack-darkness1.mp3', // 暗黒魔法 (ブラックホール発生)
  'enemy-advent1.mp3',   // 敵ユニット出現 (シミュレーションRPGなどに)
  'shield1.mp3',         // 盾で防御 (鉄壁の守り)
  'jammer1.mp3',         // 妨害電波 (ガガ…ピー)
  'incorrect1.mp3',      // クイズ不正解1 (ブブー)
  'beamgun1.mp3',        // ビーム砲1 (エネルギーがほとばしる)
  'beamgun2.mp3',        // ビーム砲2 (ギュウウン)
  'beamgun3.mp3',        // ビーム砲3 (宇宙に響く音)
  'beamgun-shot1.mp3',   // ビームガン (ビシューン)
  'glass-crack1.mp3',    // ガラスにひびが入る (ピシッ)
  'springin-monster-summon.mp3', // モンスター召喚 (Springin' Sound Stock)
  'key-in1.mp3',         // 鍵を開ける1 (カチャッ)
  'treasure-chest1.mp3', // 宝箱を開ける (パカッ)
  'warning2.mp3',        // 警告音2 (危機感をあおる)
  // 追加：未設定箇所向けの厳格審査基準サウンド（ボタン・演出・ACT 04）
  'cursor1.mp3',
  'cancel4.mp3',
  'menu4.mp3',
  'data-display1.mp3',
  'data-display3.mp3',
  'success1.mp3',
  'message-display2.mp3',
  'encount1.mp3',
  'base-siren1.mp3',
  'beam-gun-charge1.mp3',
  'magic-charge1.mp3',
  'dragon-cry2.mp3',
  'magic-quake2.mp3',
  'magic-wind1.mp3',
  'big-explosion1.mp3',
  'bomb1.mp3',
  'magic-worp1.mp3',
  'ko1.mp3',
  'magic-statusup1.mp3',
  'magic-statusup2.mp3',
  'magic-circle1.mp3',
  'magic-reflection1.mp3',
  'data-analysis1.mp3',
  'dissonance1.mp3',
  'approaching-fear1.mp3',
  'solemnity1.mp3',
  'text-impact2.mp3',
  'metal-logo2.mp3',
  'kira2.mp3',
  'robot-startup1.mp3',
  'robot-startup2.mp3',
  'machine-deformation1.mp3',
  'card-turn-over1.mp3',
  'card-put1.mp3',
] as const;

type LabSampleFile = (typeof LAB_SAMPLE_FILES)[number];

function prefetchRawBytes(file: LabSampleFile): Promise<ArrayBuffer | null> {
  const existing = rawByteCache.get(file);
  if (existing) return existing;
  if (typeof window === 'undefined' || typeof window.fetch !== 'function') {
    return Promise.resolve(null);
  }
  const p = window
    .fetch(`/sounds/${file}`)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.arrayBuffer();
    })
    .catch(() => null);
  rawByteCache.set(file, p);
  return p;
}

// スタート画面が表示された時点で、最初のクリックより前に MP3 バイナリをメモリへ先読みしておく
if (typeof window !== 'undefined' && typeof window.fetch === 'function') {
  void prefetchRawBytes('otologic-cyber01-1.mp3');
  void prefetchRawBytes('sounddictionary-melt-with-acidic-foam-1.mp3');
  void prefetchRawBytes('otologic-cyber10-1.mp3');
  void prefetchRawBytes('elevenlabs-virus-infection-4.mp3');
  void prefetchRawBytes('decision33.mp3');
  void prefetchRawBytes('decision6.mp3');
  void prefetchRawBytes('sword-slash3.mp3');
  void prefetchRawBytes('sword-clash3.mp3');
  void prefetchRawBytes('punch-heavy1.mp3');
  void prefetchRawBytes('machine-hard-hit1.mp3');
  void prefetchRawBytes('machine-hard-hit2.mp3');
  void prefetchRawBytes('machine-hard-hit3.mp3');
  void prefetchRawBytes('super-arts-hit1.mp3');
  void prefetchRawBytes('kick-heavy1.mp3');
  void prefetchRawBytes('blow6.mp3');
  void prefetchRawBytes('beamgun1.mp3');
  void prefetchRawBytes('beamgun2.mp3');
  void prefetchRawBytes('beamgun3.mp3');
  void prefetchRawBytes('beamgun-shot1.mp3');
  void prefetchRawBytes('incorrect1.mp3');
  void prefetchRawBytes('beep1.mp3');
  void prefetchRawBytes('magic-gravity1.mp3');
  void prefetchRawBytes('magic-cure2.mp3');
  void prefetchRawBytes('magic-drain2.mp3');
  void prefetchRawBytes('magic-attack-darkness1.mp3');
  void prefetchRawBytes('enemy-advent1.mp3');
  void prefetchRawBytes('magic-poison1.mp3');
  void prefetchRawBytes('magic-electron3.mp3');
  void prefetchRawBytes('decision17.mp3');
  void prefetchRawBytes('decision7.mp3');
  void prefetchRawBytes('glass-crack1.mp3');
  void prefetchRawBytes('springin-monster-summon.mp3');
  void prefetchRawBytes('key-in1.mp3');
  void prefetchRawBytes('treasure-chest1.mp3');
  void prefetchRawBytes('cursor1.mp3');
  void prefetchRawBytes('cancel4.mp3');
  void prefetchRawBytes('menu4.mp3');
  void prefetchRawBytes('card-turn-over1.mp3');
  void prefetchRawBytes('card-put1.mp3');
  void prefetchRawBytes('encount1.mp3');
  void prefetchRawBytes('warning2.mp3');
  void prefetchRawBytes('metal-logo2.mp3');
  void prefetchRawBytes('data-analysis1.mp3');
  void prefetchRawBytes('kira2.mp3');
}

function loadLabSample(ctx: AudioContext, file: LabSampleFile): Promise<AudioBuffer | null> {
  const cached = labBuffers.get(file);
  if (cached) return Promise.resolve(cached);
  const existing = labLoading.get(file);
  if (existing) return existing;
  if (typeof window === 'undefined' || typeof window.fetch !== 'function') {
    return Promise.resolve(null);
  }

  const promise = prefetchRawBytes(file)
    .then((buf) => {
      if (!buf) return null;
      // slice(0) で ArrayBuffer の detach を防ぐ
      return ctx.decodeAudioData(buf.slice(0));
    })
    .then((decoded) => {
      if (decoded) labBuffers.set(file, decoded);
      return decoded;
    })
    .catch(() => null);

  labLoading.set(file, promise);
  return promise;
}

function preloadAllLabSamples(ctx: AudioContext): void {
  if (preloadStarted) return;
  preloadStarted = true;
  for (const file of LAB_SAMPLE_FILES) {
    void loadLabSample(ctx, file);
  }
}

interface LabPlayOptions {
  file: LabSampleFile;
  gain: number;
  rate?: number;
  delay?: number;
  maxDuration?: number;
  lowpassHz?: number;
  highpassHz?: number;
  subBoostDb?: number;
  darkEchoSend?: number;
}

/**
 * 効果音ラボの実写MP3バッファに、Web Audio API の重低音EQ・ローパス・ダーク空間エコーをリアルタイム適用して再生する
 * （フリー素材をそのまま素で鳴らすのではなく、ゲームの空間と重低音に馴染むようマスタリング処理を行う）
 */
function playLabSample(ctx: AudioContext, opts: LabPlayOptions): boolean {
  const triggerBuffer = (buffer: AudioBuffer, extraDelay = 0) => {
    const start = ctx.currentTime + (opts.delay ?? 0) + extraDelay;
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const rate = opts.rate ?? 1.0;
    if (src.playbackRate) {
      src.playbackRate.setValueAtTime(rate, start);
    }

    let lastNode: AudioNode = src;

    if (opts.highpassHz && ctx.createBiquadFilter) {
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(opts.highpassHz, start);
      lastNode.connect(hp);
      lastNode = hp;
    }

    if (opts.lowpassHz && ctx.createBiquadFilter) {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(opts.lowpassHz, start);
      lp.Q.setValueAtTime(0.85, start);
      lastNode.connect(lp);
      lastNode = lp;
    }

    if (opts.subBoostDb && opts.subBoostDb > 0 && ctx.createBiquadFilter) {
      const shelf = ctx.createBiquadFilter();
      shelf.type = 'lowshelf';
      shelf.frequency.setValueAtTime(75, start);
      shelf.gain.setValueAtTime(opts.subBoostDb, start);
      lastNode.connect(shelf);
      lastNode = shelf;
    }

    const g = ctx.createGain();
    g.gain.setValueAtTime(opts.gain, start);
    const fadeOut = Boolean(opts.maxDuration && opts.maxDuration > 0.04);
    const end = start + (opts.maxDuration ?? 0);
    if (fadeOut) {
      g.gain.setValueAtTime(opts.gain, start + (opts.maxDuration ?? 0) * 0.72);
      g.gain.exponentialRampToValueAtTime(0.0001, end);
    }

    lastNode.connect(g);
    g.connect(soundOutput(ctx));
    src.start(start);
    // stop() は start() の後でないと InvalidStateError になる
    if (fadeOut) src.stop(end + 0.01);

    // ダーク・キャバーン・エコー（実写打撃音の重低音成分だけを88ms / 195ms / 335ms に暗く反響させる）
    if (opts.darkEchoSend && opts.darkEchoSend > 0) {
      const echoes = [
        { d: 0.088, mul: 0.44, lp: 380, rateMul: 0.96 },
        { d: 0.195, mul: 0.28, lp: 270, rateMul: 0.92 },
        { d: 0.335, mul: 0.17, lp: 200, rateMul: 0.88 },
      ];
      for (const ec of echoes) {
        const eStart = start + ec.d;
        const eSrc = ctx.createBufferSource();
        eSrc.buffer = buffer;
        if (eSrc.playbackRate) {
          eSrc.playbackRate.setValueAtTime(rate * ec.rateMul, eStart);
        }
        let eNode: AudioNode = eSrc;
        if (ctx.createBiquadFilter) {
          const eLp = ctx.createBiquadFilter();
          eLp.type = 'lowpass';
          eLp.frequency.setValueAtTime(ec.lp, eStart);
          eNode.connect(eLp);
          eNode = eLp;
        }
        const eGain = ctx.createGain();
        eGain.gain.setValueAtTime(opts.gain * opts.darkEchoSend * ec.mul, eStart);
        eNode.connect(eGain);
        eGain.connect(soundOutput(ctx));
        eSrc.start(eStart);
        if (opts.maxDuration) {
          eSrc.stop(eStart + opts.maxDuration + 0.05);
        }
      }
    }
  };

  const cached = labBuffers.get(opts.file);
  if (cached) {
    triggerBuffer(cached, 0);
    return true;
  }

  if (typeof window === 'undefined' || typeof window.fetch !== 'function') {
    return false;
  }

  // 初回クリック直後（スタート画面の最初のボタン押下時など）でも確実に MP3 を鳴らす
  const reqTime = ctx.currentTime;
  void loadLabSample(ctx, opts.file).then((decoded) => {
    if (decoded && ctx.currentTime - reqTime < 0.65) {
      triggerBuffer(decoded, 0);
    }
  });
  return true;
}

const soundVolumes = new Map<AudioContext, GainNode>();
const SOUND_VOLUME_KEY = 'cyber_labyrinth_se_volume';
let soundVolume = 1;

export function getSoundVolume(): number {
  try {
    const saved = window.localStorage.getItem(SOUND_VOLUME_KEY);
    if (saved !== null && Number.isFinite(Number(saved))) return Math.max(0, Math.min(1, Number(saved)));
  } catch { /* メモリの設定を使う */ }
  return soundVolume;
}

export function setSoundVolume(volume: number): void {
  if (!Number.isFinite(volume)) return;
  soundVolume = Math.max(0, Math.min(1, volume));
  try { window.localStorage.setItem(SOUND_VOLUME_KEY, String(soundVolume)); } catch { /* メモリに保持 */ }
  for (const [context, gain] of soundVolumes) gain.gain.setTargetAtTime(soundVolume, context.currentTime, 0.04);
}

export function soundOutput(context: AudioContext): GainNode {
  const existing = soundVolumes.get(context);
  if (existing) return existing;
  const gain = context.createGain();
  gain.gain.value = getSoundVolume();
  gain.connect(context.destination);
  soundVolumes.set(context, gain);
  return gain;
}

export function isSoundEnabled(): boolean {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'false') return false;
      if (saved === 'true') return true;
    }
  } catch {
    // localStorage非対応環境用フォールバック
  }
  return memoryEnabled;
}

export function setSoundEnabled(enabled: boolean): void {
  memoryEnabled = enabled;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, enabled ? 'true' : 'false');
    }
  } catch {
    // ignore
  }
}

function bindGestureUnlock(): void {
  if (unlockBound || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
  unlockBound = true;
  const unlock = () => {
    const ctx = getAudioContext();
    if (ctx && ctx.state !== 'running') {
      void ctx.resume().catch(() => {});
      try {
        const silent = ctx.createBuffer(1, 1, ctx.sampleRate);
        const src = ctx.createBufferSource();
        src.buffer = silent;
        src.connect(ctx.destination);
        src.start(0);
      } catch {
        // ignore
      }
    }
  };
  for (const ev of ['pointerdown', 'touchstart', 'touchend', 'click', 'keydown'] as const) {
    window.addEventListener(ev, unlock, { capture: true, passive: true });
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  bindGestureUnlock();
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;

  if (!audioCtx) {
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state !== 'running') {
    void audioCtx.resume().catch(() => {});
  }
  preloadAllLabSamples(audioCtx);
  return audioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  const length = Math.floor(ctx.sampleRate * 0.45);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

/**
 * 【第1弾：通常の物理攻撃（strike）専用 48kHz 2chステレオ PCM 物理衝撃＆立体暗黒空間リバーブ波形】
 * 設計基準：AAAタイトル（FROM SOFTWARE / CAPCOM 級の重打撃・体幹破壊SE）
 * 構成：
 *  1. 立ち上がり (0〜16ms)   : 空気を押し潰して吸い込むプレ・コンプレッション（「ズッ…」）
 *  2. アタック   (16〜58ms)  : 3段マイクロ破砕インパルス（16ms初撃 / 25msめり込み / 37ms内部破砕）と非対称衝撃波
 *  3. ボディ     (18〜310ms) : 胸部衝撃帯（145Hz->54Hz）＋深淵サブベース（76Hz->34Hz）＋ミッシング・ファンダメンタル倍音
 *  4. 残響       (55〜780ms) : 単調なディレイではなく、左右非相関12タップ初期反射＋オールパス拡散ステレオ・ダークリバーブ
 *  5. 終わり方   (780〜980ms): 高域から順に闇へ溶け込み、コサイン・テーパーで -60dB まで自然に消える空間減衰
 */
function getStrikeBuffer(ctx: AudioContext): AudioBuffer {
  if (strikeBuffer && strikeBuffer.sampleRate === ctx.sampleRate) return strikeBuffer;
  const sr = ctx.sampleRate;
  const duration = 0.98;
  const length = Math.floor(sr * duration);
  // 2チャンネル（L/R ステレオ）バッファ：芯はセンター、空間残響は左右へ立体的に広がる
  const buffer = ctx.createBuffer(2, length, sr);
  const outL = buffer.getChannelData(0);
  const outR = buffer.getChannelData(1);

  // 決定論的擬似乱数（毎回同じ高品質な物理クラック粒子を再現しつつ、再生時に微小ピッチ変調をかける）
  let seed = 0x9e3779b9;
  const nextRand = () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return ((seed >>> 0) / 0xffffffff) * 2 - 1;
  };

  const dry = new Float32Array(length);

  let subPhase = 0;
  let punchPhase = 0;
  let bodyPhase = 0;
  let crushPhase = 0;
  let lpNoise1 = 0;
  let lpNoise2 = 0;
  let airLp = 0;

  const tAttack = 0.016; // 16ms の立ち上がり（空気圧縮）の直後にメインインパクト

  for (let i = 0; i < length; i++) {
    const t = i / sr;
    const raw = nextRand();

    // ① 立ち上がり（0〜16ms）：衝撃塊が空気を押し潰すプレ・コンプレッション
    let preAir = 0;
    if (t < tAttack) {
      const p = t / tAttack;
      airLp += 0.16 * (raw - airLp);
      const airFreq = 75 + 110 * (p * p);
      const airTone = Math.sin(2 * Math.PI * airFreq * t);
      preAir = (airLp * 0.55 + airTone * 0.45) * Math.pow(p, 2.4) * 0.42;
    }

    if (t < tAttack) {
      dry[i] = preAir;
      continue;
    }

    const dt = t - tAttack;

    // ② アタック（16ms〜58ms）：3段の非周期マイクロ破砕インパルス（初撃 0ms / めり込み 9ms / 内部衝撃 21ms）
    // 軽い金属音を一切出さず、分厚い質量が激突して内部フレームを砕く非線形FMトランジェント
    const crushFreq = 95 + 185 * Math.exp(-dt / 0.008);
    crushPhase += (2 * Math.PI * crushFreq) / sr;
    const imp1 = Math.exp(-dt / 0.009) * (1 - Math.exp(-dt / 0.0004));
    const imp2 = dt >= 0.009 ? Math.exp(-(dt - 0.009) / 0.012) * 0.82 : 0;
    const imp3 = dt >= 0.021 ? Math.exp(-(dt - 0.021) / 0.016) * 0.65 : 0;
    const multiImpulse = imp1 + imp2 + imp3;

    // 2段ローパスで高域のシャリつきを完全に削ぎ落とした重厚な破砕ノイズ芯
    lpNoise1 += 0.14 * (raw - lpNoise1);
    lpNoise2 += 0.11 * (lpNoise1 - lpNoise2);
    const bluntCrack =
      (lpNoise2 * 0.95 + Math.sin(crushPhase + lpNoise2 * 2.2) * 0.55) * multiImpulse;

    // ③ ボディ第1層：チェスト・スラム（胸部を殴る 150Hz -> 52Hz の太い中低域アタック＆ボディ）
    const punchFreq = 52 + 165 * Math.exp(-dt / 0.016);
    punchPhase += (2 * Math.PI * punchFreq) / sr;
    const punchEnv = Math.exp(-dt / 0.068) * (1 - Math.exp(-dt / 0.0006));
    // 正負非対称波形（正方向の音圧を押し出すことで、生楽器・実写打撃特有の空気圧を再現）
    const pSin = Math.sin(punchPhase);
    const chestSlam =
      (pSin + 0.22 * pSin * Math.abs(pSin) + Math.sin(punchPhase * 2) * 0.26) *
      punchEnv *
      0.85;

    // ④ ボディ第2層：アビス・サブベース（18ms〜310ms にわたり腹の底を震わせる 82Hz -> 35Hz の超重低音）
    const subFreq = 35 + 50 * Math.exp(-dt / 0.052);
    subPhase += (2 * Math.PI * subFreq) / sr;
    const subEnv = Math.exp(-dt / 0.195) * (1 - Math.exp(-dt / 0.002));
    // ミッシング・ファンダメンタル倍音（第2・第3低次倍音を滑らかに配合し、PCスピーカーでも重低音の塊を明確に知覚させる）
    const deepSub =
      (Math.sin(subPhase) * 0.95 +
        Math.sin(subPhase * 2) * 0.38 +
        Math.sin(subPhase * 3) * 0.12 * Math.exp(-dt / 0.07)) *
      subEnv;

    // ⑤ ボディ第3層：遅れてやってくる内部質量ウェイト（18ms遅延の2段目重低音うねり）
    let afterWeight = 0;
    if (dt >= 0.018) {
      const dt2 = dt - 0.018;
      const bodyFreq = 41 + 68 * Math.exp(-dt2 / 0.034);
      bodyPhase += (2 * Math.PI * bodyFreq) / sr;
      const bodyEnv = Math.exp(-dt2 / 0.155) * (1 - Math.exp(-dt2 / 0.0015));
      afterWeight =
        (Math.sin(bodyPhase) * 0.72 + Math.sin(bodyPhase * 1.5) * 0.24) * bodyEnv;
    }

    dry[i] = bluntCrack + chestSlam + deepSub + afterWeight;
  }

  // ⑥ 残響（55ms〜780ms）：単調なディレイではなく、左右非相関の初期反射＋拡散ダークキャバーン・リバーブ
  // LチャンネルとRチャンネルで反射時間を互いに素なミリ秒にずらし、頭の外へ広がる立体的な暗黒空間を作る
  const reflectionsL = [
    { delay: Math.floor(sr * 0.053), gain: 0.36, lp: 0.095 },
    { delay: Math.floor(sr * 0.089), gain: 0.31, lp: 0.075 },
    { delay: Math.floor(sr * 0.137), gain: 0.26, lp: 0.060 },
    { delay: Math.floor(sr * 0.199), gain: 0.21, lp: 0.048 },
    { delay: Math.floor(sr * 0.281), gain: 0.16, lp: 0.038 },
    { delay: Math.floor(sr * 0.389), gain: 0.12, lp: 0.030 },
    { delay: Math.floor(sr * 0.521), gain: 0.08, lp: 0.024 },
  ];
  const reflectionsR = [
    { delay: Math.floor(sr * 0.061), gain: 0.35, lp: 0.092 },
    { delay: Math.floor(sr * 0.097), gain: 0.30, lp: 0.072 },
    { delay: Math.floor(sr * 0.149), gain: 0.25, lp: 0.058 },
    { delay: Math.floor(sr * 0.211), gain: 0.20, lp: 0.046 },
    { delay: Math.floor(sr * 0.293), gain: 0.15, lp: 0.036 },
    { delay: Math.floor(sr * 0.409), gain: 0.11, lp: 0.029 },
    { delay: Math.floor(sr * 0.547), gain: 0.075, lp: 0.023 },
  ];

  const stateL = new Float32Array(reflectionsL.length);
  const stateR = new Float32Array(reflectionsR.length);

  // 後期拡散フィードバック（オールパス風ダークテイル：エコーの粒立ちを滑らかな空間残響に溶かす）
  const fbDelayL = Math.floor(sr * 0.043);
  const fbDelayR = Math.floor(sr * 0.047);
  const revL = new Float32Array(length);
  const revR = new Float32Array(length);
  let tailLpL = 0;
  let tailLpR = 0;

  for (let i = 0; i < length; i++) {
    let earlyL = 0;
    let earlyR = 0;

    for (let k = 0; k < reflectionsL.length; k++) {
      const tapL = reflectionsL[k];
      const idxL = i - tapL.delay;
      const sL = idxL >= 0 ? dry[idxL] : 0;
      stateL[k] += tapL.lp * (sL - stateL[k]);
      earlyL += stateL[k] * tapL.gain;

      const tapR = reflectionsR[k];
      const idxR = i - tapR.delay;
      const sR = idxR >= 0 ? dry[idxR] : 0;
      stateR[k] += tapR.lp * (sR - stateR[k]);
      earlyR += stateR[k] * tapR.gain;
    }

    // クロスフィードバックで左右の残響を滑らかに拡散融合させる
    const prevL = i >= fbDelayL ? revL[i - fbDelayL] : 0;
    const prevR = i >= fbDelayR ? revR[i - fbDelayR] : 0;
    tailLpL += 0.042 * (earlyL + prevR * 0.46 - tailLpL);
    tailLpR += 0.042 * (earlyR + prevL * 0.46 - tailLpR);
    revL[i] = tailLpL;
    revR[i] = tailLpR;

    // ⑦ 終わり方（780ms〜980ms）：不自然に途切れず闇へ溶け込むコサイン・テーパー減衰
    const t = i / sr;
    let fadeOut = 1.0;
    if (t > 0.74) {
      const u = Math.min(1, (t - 0.74) / (duration - 0.74));
      fadeOut = 0.5 * (1 + Math.cos(Math.PI * u));
    }

    const mixL = (dry[i] * 0.92 + revL[i] * 0.85) * fadeOut;
    const mixR = (dry[i] * 0.92 + revR[i] * 0.85) * fadeOut;

    // ソフトサチュレーションで音圧のピークを滑らかに整え、耳に痛くない高級な重低音音圧に仕上げる
    outL[i] = Math.tanh(mixL * 1.48) * 0.82;
    outR[i] = Math.tanh(mixR * 1.48) * 0.82;
  }

  strikeBuffer = buffer;
  return buffer;
}

/**
 * 澄んだ金属・クリスタル・打撃トーン（純粋な sine / triangle のみ・残響エコー付加可能）
 */
function playCleanPartial(
  ctx: AudioContext,
  opts: {
    freq: number;
    endFreq?: number;
    duration: number;
    delay?: number;
    type?: 'sine' | 'triangle';
    gain: number;
    attack?: number;
    reverbSend?: number;
  },
): void {
  const renderOnce = (offset: number, amp: number, dur: number) => {
    const start = ctx.currentTime + offset;
    const end = start + dur;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();

    osc.type = opts.type ?? 'sine';
    osc.frequency.setValueAtTime(opts.freq, start);
    if (opts.endFreq && opts.endFreq !== opts.freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, opts.endFreq), end);
    }

    const attack = opts.attack ?? 0.002;
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(amp, start + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(g);
    g.connect(soundOutput(ctx));
    osc.start(start);
    osc.stop(end + 0.01);
  };

  const baseDelay = opts.delay ?? 0;
  renderOnce(baseDelay, opts.gain, opts.duration);

  if (opts.reverbSend && opts.reverbSend > 0) {
    renderOnce(baseDelay + 0.065, opts.gain * opts.reverbSend * 0.46, opts.duration * 1.15);
    renderOnce(baseDelay + 0.14, opts.gain * opts.reverbSend * 0.22, opts.duration * 1.3);
  }
}

/**
 * 高域限定の澄んだエアートランジェント（3000Hz以上のハイパス／高域バンドパスのみ使用し、濁った低域ノイズを一切出さない）
 */
function playHighAirSnap(
  ctx: AudioContext,
  opts: {
    duration: number;
    delay?: number;
    gain: number;
    attack?: number;
    freq?: number;
    q?: number;
  },
): void {
  const start = ctx.currentTime + (opts.delay ?? 0);
  const end = start + opts.duration;
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.setValueAtTime(Math.max(2800, opts.freq ?? 3600), start);
  filter.Q.setValueAtTime(opts.q ?? 1.2, start);

  const g = ctx.createGain();
  const attack = opts.attack ?? 0.0015;
  g.gain.setValueAtTime(0.0001, start);
  g.gain.linearRampToValueAtTime(opts.gain, start + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, end);

  src.connect(filter);
  filter.connect(g);
  g.connect(soundOutput(ctx));

  src.start(start);
  src.stop(end + 0.008);
}

/**
 * MP3デコード前のテスト環境用フォールバック打撃再生
 */
function playStrikeFallback(ctx: AudioContext): void {
  const src = ctx.createBufferSource();
  src.buffer = getStrikeBuffer(ctx);
  src.connect(soundOutput(ctx));
  src.start(ctx.currentTime);
}

function playArpFallback(
  ctx: AudioContext,
  freqs: number[],
  delaySec: number,
  gain = 0.12,
  reverbSend = 0.8,
): void {
  freqs.forEach((freq, i) => {
    playCleanPartial(ctx, {
      freq,
      duration: 0.18 + i * 0.04,
      delay: delaySec + i * 0.065,
      type: 'sine',
      gain,
      attack: 0.003,
      reverbSend,
    });
  });
}

function playSampleLayered(
  ctx: AudioContext,
  layers: LabPlayOptions[],
  fallback: () => void,
): void {
  const [primary, ...rest] = layers;
  const played = primary ? playLabSample(ctx, primary) : false;
  for (const layer of rest) {
    playLabSample(ctx, layer);
  }
  if (!played) fallback();
}

function dispatchTones(ctx: AudioContext, effect: SoundEffectType, delaySec = 0): void {
  const humanize = 0.965 + Math.random() * 0.07;

  switch (effect) {
    case 'click': {
      // オペレーター選択（標準侵入者／レッドチーム／ブルーチーム／ウイルス工作員）・各種ボタン選択音：
      // 効果音ラボ（/sound/button/）ご指定の『決定ボタンを押す6（控えめの電子音）』(decision6.mp3)
      const played1 = playLabSample(ctx, {
        file: 'decision6.mp3',
        gain: 0.8,
        rate: 1.0,
      });
      if (played1) break;

      // フォールバック（テスト環境用）
      playCleanPartial(ctx, {
        freq: 2480,
        duration: 0.025,
        type: 'sine',
        gain: 0.11,
        attack: 0.001,
      });
      playCleanPartial(ctx, {
        freq: 640,
        endFreq: 520,
        duration: 0.02,
        type: 'triangle',
        gain: 0.13,
        attack: 0.001,
      });
      break;
    }

    case 'scan': {
      // 効果音ラボ（/sound/button/）：data-display4.mp3（ホログラム表示）＋ menu3.mp3（ブォン。サイバー感強め）
      const played1 = playLabSample(ctx, {
        file: 'data-display4.mp3',
        gain: 0.5,
        rate: humanize,
      });
      playLabSample(ctx, {
        file: 'menu3.mp3',
        gain: 0.35,
        delay: 0.015,
        rate: 0.98,
        subBoostDb: 4,
      });
      if (played1) break;

      playHighAirSnap(ctx, {
        duration: 0.014,
        gain: 0.12,
        freq: 4200,
      });
      playCleanPartial(ctx, {
        freq: 622.25,
        duration: 0.3,
        delay: 0.006,
        type: 'sine',
        gain: 0.13,
        attack: 0.002,
        reverbSend: 0.85,
      });
      playCleanPartial(ctx, {
        freq: 880.0,
        duration: 0.26,
        delay: 0.012,
        type: 'sine',
        gain: 0.11,
        attack: 0.002,
        reverbSend: 0.9,
      });
      break;
    }

    case 'strike': {
      // 通常の物理攻撃（SSH辞書攻撃・総当たり連打・DDoSフラッド等すべて）：
      // 効果音ラボ（/sound/battle/）ご指定の『剣で斬る3』(sword-slash3.mp3)
      const played1 = playLabSample(ctx, {
        file: 'sword-slash3.mp3',
        gain: 0.9,
        rate: 1.0,
      });
      if (played1) break;

      // フォールバック（テスト環境用）
      const src = ctx.createBufferSource();
      src.buffer = getStrikeBuffer(ctx);
      src.connect(soundOutput(ctx));
      src.start(ctx.currentTime);
      break;
    }

    case 'strikeBalanced': {
      // 標準侵入者（balanced）の物理攻撃専用：
      // 効果音ラボ（/sound/battle/）ご指定の『重力魔法1（押しつぶされる）』(magic-gravity1.mp3)
      const played1 = playLabSample(ctx, {
        file: 'magic-gravity1.mp3',
        gain: 0.9,
        rate: 1.0,
      });
      if (played1) break;

      const src = ctx.createBufferSource();
      src.buffer = getStrikeBuffer(ctx);
      src.connect(soundOutput(ctx));
      src.start(ctx.currentTime);
      break;
    }

    case 'strikeBlue': {
      // ブルーチーム（blue_team）の通常攻撃専用：
      // 効果音ラボ（/sound/battle/）ご指定の『ロボットを強く殴る2（火花が散る）』(machine-hard-hit2.mp3)
      const played1 = playLabSample(ctx, {
        file: 'machine-hard-hit2.mp3',
        gain: 0.9,
        rate: 1.0,
        delay: delaySec,
      });
      if (played1) break;

      playStrikeFallback(ctx);
      break;
    }

    case 'strikeThermal': {
      // ウイルス工作員（thermal_ops）の通常攻撃専用：
      // 効果音ラボ（/sound/battle/）ご指定の『敵ユニット出現』(enemy-advent1.mp3)
      const played1 = playLabSample(ctx, {
        file: 'enemy-advent1.mp3',
        gain: 0.9,
        rate: 1.0,
        delay: delaySec,
      });
      if (played1) break;

      playStrikeFallback(ctx);
      break;
    }

    case 'pierce': {
      // 貫通ダメージを含む物理攻撃（SQLインジェクション・ゼロデイ攻撃・権限昇格など）：
      // 効果音ラボ（/sound/battle/）ご指定の『剣で打ち合う3』(sword-clash3.mp3)
      const played1 = playLabSample(ctx, {
        file: 'sword-clash3.mp3',
        gain: 0.9,
        rate: 1.0,
      });
      if (played1) break;

      // フォールバック（テスト環境用）
      const src = ctx.createBufferSource();
      src.buffer = getStrikeBuffer(ctx);
      src.connect(soundOutput(ctx));
      src.start(ctx.currentTime);
      break;
    }

    case 'pierceBlue': {
      // ブルーチーム（blue_team）の貫通攻撃専用：FWを叩き割る超重量の打撃音
      const played1 = playLabSample(ctx, {
        file: 'super-arts-hit1.mp3',
        gain: 0.9,
        rate: 0.96 * humanize,
        subBoostDb: 6,
        darkEchoSend: 0.35,
      });
      playLabSample(ctx, {
        file: 'machine-hard-hit3.mp3',
        gain: 0.65,
        delay: 0.012,
        rate: 0.92 * humanize,
        subBoostDb: 6,
        darkEchoSend: 0.42,
      });
      playLabSample(ctx, {
        file: 'kick-heavy1.mp3',
        gain: 0.5,
        delay: 0,
        rate: 0.95 * humanize,
        lowpassHz: 1800,
        subBoostDb: 5,
      });
      if (played1) break;

      playStrikeFallback(ctx);
      break;
    }

    case 'retaliate': {
      // 反撃トラップ発動時専用：
      // 効果音ラボ（/sound/battle/）ご指定の『ロボットを強く殴る1（ガキン）』(machine-hard-hit1.mp3)
      const played1 = playLabSample(ctx, {
        file: 'machine-hard-hit1.mp3',
        gain: 0.9,
        rate: 1.0,
        delay: delaySec,
      });
      if (played1) break;

      playStrikeFallback(ctx);
      break;
    }

    case 'burn': {
      // ウイルスを含めた攻撃・ウイルス侵食ダメージ用：ElevenLabs『#4 (ウイルス感染)』(elevenlabs-virus-infection-4.mp3)
      const played1 = playLabSample(ctx, {
        file: 'elevenlabs-virus-infection-4.mp3',
        gain: 0.9,
        rate: 1.0,
        delay: delaySec,
      });
      if (played1) break;

      playHighAirSnap(ctx, {
        duration: 0.22,
        gain: 0.18,
        attack: 0.015,
        freq: 3600,
      });
      break;
    }

    case 'burnThermal': {
      // ウイルス工作員（thermal_ops）のウイルス攻撃用：ElevenLabs『#4 (ウイルス感染)』(elevenlabs-virus-infection-4.mp3)
      const played1 = playLabSample(ctx, {
        file: 'elevenlabs-virus-infection-4.mp3',
        gain: 0.9,
        rate: 1.0,
        delay: delaySec,
      });
      if (played1) break;

      playHighAirSnap(ctx, {
        duration: 0.22,
        gain: 0.18,
        attack: 0.015,
        freq: 3600,
      });
      break;
    }

    case 'debuff': {
      // 効果音ラボ：/sound/button/ の cancel7.mp3（キャンセル7：サイバー感強め）＋ magic-electron3.mp3（電撃スパーク）
      const played1 = playLabSample(ctx, {
        file: 'cancel7.mp3',
        gain: 0.58,
        rate: 0.95 * humanize,
        darkEchoSend: 0.4,
      });
      playLabSample(ctx, {
        file: 'magic-electron3.mp3',
        gain: 0.32,
        delay: 0.02,
        maxDuration: 0.36,
        rate: 1.04,
      });
      if (played1) break;

      const steps = [
        { freq: 1318.51, delay: 0.0 },
        { freq: 932.33, delay: 0.042 },
        { freq: 659.25, delay: 0.084 },
        { freq: 466.16, delay: 0.126 },
      ];
      for (const st of steps) {
        playCleanPartial(ctx, {
          freq: st.freq,
          duration: 0.11,
          delay: st.delay,
          type: 'sine',
          gain: 0.13,
          attack: 0.002,
          reverbSend: 0.7,
        });
      }
      break;
    }

    case 'jamAttack': {
      // ジャミングを含む攻撃カード専用：OtoLogic『サイバー01-1』(otologic-cyber01-1.mp3)
      const played1 = playLabSample(ctx, {
        file: 'otologic-cyber01-1.mp3',
        gain: 0.9,
        rate: 1.0,
        delay: delaySec,
      });
      if (played1) break;

      playCleanPartial(ctx, {
        freq: 1318.51,
        endFreq: 523.25,
        duration: 0.28,
        delay: delaySec,
        type: 'sine',
        gain: 0.14,
        attack: 0.003,
        reverbSend: 0.8,
      });
      break;
    }

    case 'armorBreak': {
      // 脆弱効果音専用：OtoLogic『サイバー10-1』(otologic-cyber10-1.mp3)
      const played1 = playLabSample(ctx, {
        file: 'otologic-cyber10-1.mp3',
        gain: 0.9,
        rate: 1.0,
        delay: delaySec,
      });
      if (played1) break;

      playCleanPartial(ctx, {
        freq: 329.63,
        endFreq: 196.0,
        duration: 0.3,
        delay: delaySec,
        type: 'triangle',
        gain: 0.15,
        attack: 0.004,
        reverbSend: 0.75,
      });
      break;
    }

    case 'breach': {
      // スタート画面（▶ START BREACH）・その次の「クリックして作戦準備へ（▶ START DECK BREACH）」・出撃ボタン専用：
      // 効果音ラボ（/sound/button/）ご指定の『決定ボタンを押す33（フォーン）』(decision33.mp3)
      const played1 = playLabSample(ctx, {
        file: 'decision33.mp3',
        gain: 0.9,
        rate: 1.0,
      });
      if (played1) break;

      playHighAirSnap(ctx, {
        duration: 0.025,
        gain: 0.24,
        freq: 3400,
      });
      playCleanPartial(ctx, {
        freq: 165,
        endFreq: 52,
        duration: 0.055,
        type: 'sine',
        gain: 0.26,
        attack: 0.001,
      });
      break;
    }

    case 'recover': {
      // 効果音ラボ：shield1.mp3（盾で防御：鉄壁の守り）＋ /sound/button/ の gauge-recovery2.mp3（エネルギーチャージ）
      const played1 = playLabSample(ctx, {
        file: 'shield1.mp3',
        gain: 0.54,
        rate: humanize,
        delay: delaySec,
      });
      playLabSample(ctx, {
        file: 'gauge-recovery2.mp3',
        gain: 0.45,
        delay: delaySec + 0.035,
        rate: 1.0,
      });
      if (played1) break;

      playCleanPartial(ctx, {
        freq: 932.33,
        duration: 0.22,
        delay: delaySec + 0.02,
        type: 'sine',
        gain: 0.13,
        attack: 0.002,
        reverbSend: 0.75,
      });
      break;
    }

    case 'healMedium': {
      // 回復系の効果すべて：効果音ラボ『回復魔法2（中回復）』(magic-cure2.mp3)
      const played1 = playLabSample(ctx, {
        file: 'magic-cure2.mp3',
        gain: 0.9,
        rate: 1.0,
        delay: delaySec,
      });
      if (played1) break;

      playCleanPartial(ctx, {
        freq: 1046.5,
        duration: 0.32,
        delay: delaySec,
        type: 'sine',
        gain: 0.14,
        attack: 0.005,
        reverbSend: 0.8,
      });
      break;
    }

    case 'enemyHit': {
      // 敵の攻撃がプレイヤーに命中したとき・敗北時：効果音ラボ『打撃6（ドカッ）』(blow6.mp3)
      const played1 = playLabSample(ctx, {
        file: 'blow6.mp3',
        gain: 0.88,
        rate: 0.96,
        subBoostDb: 5,
      });
      if (played1) break;

      const src = ctx.createBufferSource();
      src.buffer = getStrikeBuffer(ctx);
      src.connect(soundOutput(ctx));
      src.start(ctx.currentTime);
      break;
    }

    case 'enemyBeam': {
      // 通常敵の攻撃専用：効果音ラボ『ビームガン（ビシューン）』(beamgun-shot1.mp3)
      // 軽快でシャープな小型ビーム音にして、通常敵の攻撃が過剰に重くならないよう調整
      const played1 = playLabSample(ctx, {
        file: 'beamgun-shot1.mp3',
        gain: 0.72,
        rate: humanize,
        delay: delaySec,
      });
      if (played1) break;

      playCleanPartial(ctx, {
        freq: 780,
        endFreq: 210,
        duration: 0.22,
        delay: delaySec,
        type: 'triangle',
        gain: 0.16,
        attack: 0.002,
      });
      break;
    }

    case 'bossBeam': {
      // 強敵（エリート）・ボスの攻撃専用：音量を抑えつつ威圧感のある深みのある暗黒ビーム
      // 効果音ラボ『暗黒魔法（ブラックホール発生）』(magic-attack-darkness1.mp3) ＋ 低ピッチ化したビームガン芯音
      const played1 = playLabSample(ctx, {
        file: 'magic-attack-darkness1.mp3',
        gain: 0.48,
        rate: 1.05,
        delay: delaySec,
        lowpassHz: 2600,
        maxDuration: 1.0,
      });
      playLabSample(ctx, {
        file: 'beamgun-shot1.mp3',
        gain: 0.36,
        rate: 0.74,
        delay: delaySec,
        lowpassHz: 2000,
        subBoostDb: 2,
        maxDuration: 0.78,
      });
      if (played1) break;

      playCleanPartial(ctx, {
        freq: 520,
        endFreq: 95,
        duration: 0.36,
        delay: delaySec,
        type: 'triangle',
        gain: 0.22,
        attack: 0.002,
        reverbSend: 0.85,
      });
      break;
    }

    case 'quizWrong': {
      // クイズ不正解時：効果音ラボ『クイズ不正解1（ブブー）』(incorrect1.mp3)
      const played1 = playLabSample(ctx, {
        file: 'incorrect1.mp3',
        gain: 0.85,
        rate: 1.0,
      });
      if (played1) break;

      playCleanPartial(ctx, {
        freq: 185,
        duration: 0.28,
        type: 'triangle',
        gain: 0.16,
        attack: 0.005,
      });
      break;
    }

    case 'bossPhase': {
      // ボスの第2・第3形態覚醒時：効果音ラボ『爆発3（ドゴォン）』(bomb3.mp3)
      const played1 = playLabSample(ctx, {
        file: 'bomb3.mp3',
        gain: 0.82,
        rate: 0.95,
        subBoostDb: 6,
      });
      if (played1) break;

      const src = ctx.createBufferSource();
      src.buffer = getStrikeBuffer(ctx);
      src.connect(soundOutput(ctx));
      src.start(ctx.currentTime);
      break;
    }

    case 'alert': {
      // 帯域不足・使用不可・交換不可などのUIエラー音：効果音ラボ『ビープ音1（選択不可項目を押した時のエラー音）』(beep1.mp3)
      const played1 = playLabSample(ctx, {
        file: 'beep1.mp3',
        gain: 0.72,
        rate: 1.0,
      });
      if (played1) break;

      playCleanPartial(ctx, {
        freq: 220.0,
        duration: 0.18,
        type: 'sine',
        gain: 0.14,
        attack: 0.002,
      });
      break;
    }

    case 'extract': {
      // 効果音ラボ：/sound/button/ の decision20.mp3（ドキュイーン）＋ menu2.mp3（ブォン。重低音）
      const played1 = playLabSample(ctx, {
        file: 'decision20.mp3',
        gain: 0.58,
        rate: 1.0,
        darkEchoSend: 0.55,
      });
      playLabSample(ctx, {
        file: 'menu2.mp3',
        gain: 0.48,
        delay: 0.02,
        subBoostDb: 6,
      });
      if (played1) break;

      playCleanPartial(ctx, {
        freq: 440.0,
        duration: 0.48,
        type: 'sine',
        gain: 0.14,
        attack: 0.003,
        reverbSend: 0.95,
      });
      break;
    }

    case 'cacheUnlock': {
      // データキャッシュ解錠専用：鍵を開ける1（カチャッ）→ 宝箱を開ける（パカッ）の2段階シーケンス
      const chestDelay = 0.42;
      const played1 = playLabSample(ctx, {
        file: 'key-in1.mp3',
        gain: 0.92,
        rate: 1.0,
        delay: delaySec,
      });
      playLabSample(ctx, {
        file: 'treasure-chest1.mp3',
        gain: 0.95,
        rate: 1.0,
        delay: delaySec + chestDelay,
      });
      if (played1) break;

      playCleanPartial(ctx, {
        freq: 1960.0,
        endFreq: 1320.0,
        duration: 0.08,
        delay: delaySec,
        type: 'triangle',
        gain: 0.14,
        attack: 0.001,
      });
      playCleanPartial(ctx, {
        freq: 880.0,
        endFreq: 1318.51,
        duration: 0.28,
        delay: delaySec + chestDelay,
        type: 'sine',
        gain: 0.16,
        attack: 0.003,
        reverbSend: 0.8,
      });
      break;
    }

    case 'uiTab': {
      playSampleLayered(ctx, [
        { file: 'cursor1.mp3', gain: 0.34, rate: humanize, delay: delaySec },
      ], () => {
        playCleanPartial(ctx, { freq: 1860, duration: 0.025, delay: delaySec, type: 'sine', gain: 0.06, attack: 0.001 });
      });
      break;
    }

    case 'uiCancel': {
      playSampleLayered(ctx, [
        { file: 'cancel4.mp3', gain: 0.38, rate: 1.0, delay: delaySec },
      ], () => {
        playCleanPartial(ctx, { freq: 520, endFreq: 340, duration: 0.06, delay: delaySec, type: 'sine', gain: 0.08, attack: 0.001 });
      });
      break;
    }

    case 'modalOpen': {
      playSampleLayered(ctx, [
        { file: 'menu4.mp3', gain: 0.42, rate: 1.02, highpassHz: 120, delay: delaySec },
      ], () => {
        playCleanPartial(ctx, { freq: 480, endFreq: 740, duration: 0.08, delay: delaySec, type: 'sine', gain: 0.08, attack: 0.002 });
      });
      break;
    }

    case 'reportOpen': {
      playSampleLayered(ctx, [
        { file: 'data-display1.mp3', gain: 0.42, rate: 1.02, lowpassHz: 4200, delay: delaySec },
      ], () => {
        playCleanPartial(ctx, { freq: 660, endFreq: 990, duration: 0.12, delay: delaySec, type: 'sine', gain: 0.09, attack: 0.002 });
      });
      break;
    }

    case 'cardDraw': {
      playSampleLayered(ctx, [
        { file: 'card-turn-over1.mp3', gain: 0.34, rate: 0.98 + Math.random() * 0.1, highpassHz: 320, delay: delaySec },
      ], () => {
        playHighAirSnap(ctx, { duration: 0.035, gain: 0.08, freq: 3800, delay: delaySec });
      });
      break;
    }

    case 'cardDiscard': {
      playSampleLayered(ctx, [
        { file: 'card-put1.mp3', gain: 0.30, rate: 0.95 * humanize, lowpassHz: 3200, delay: delaySec },
      ], () => {
        playHighAirSnap(ctx, { duration: 0.03, gain: 0.07, freq: 3000, delay: delaySec });
      });
      break;
    }

    case 'battleStart': {
      playSampleLayered(ctx, [
        { file: 'encount1.mp3', gain: 0.50, rate: 1.0, lowpassHz: 5200, delay: delaySec },
        { file: 'metal-logo2.mp3', gain: 0.26, delay: delaySec + 0.06, lowpassHz: 3400 },
      ], () => {
        playCleanPartial(ctx, { freq: 440, endFreq: 660, duration: 0.2, delay: delaySec, type: 'triangle', gain: 0.12, attack: 0.003 });
      });
      break;
    }

    case 'bossIntro': {
      playSampleLayered(ctx, [
        { file: 'warning2.mp3', gain: 0.36, rate: 0.96, lowpassHz: 2600, maxDuration: 0.85, delay: delaySec },
        { file: 'text-impact2.mp3', gain: 0.48, delay: delaySec + 0.08, subBoostDb: 3, lowpassHz: 3000 },
        { file: 'base-siren1.mp3', gain: 0.22, delay: delaySec + 0.14, lowpassHz: 1800, maxDuration: 0.95 },
      ], () => {
        playCleanPartial(ctx, { freq: 220, endFreq: 140, duration: 0.38, delay: delaySec, type: 'triangle', gain: 0.16, attack: 0.004 });
      });
      break;
    }

    case 'turnPlayer': {
      playSampleLayered(ctx, [
        { file: 'metal-logo2.mp3', gain: 0.34, rate: 1.12, highpassHz: 400, maxDuration: 0.42, delay: delaySec },
        { file: 'data-analysis1.mp3', gain: 0.22, delay: delaySec + 0.03, rate: 1.08, maxDuration: 0.32 },
      ], () => {
        playCleanPartial(ctx, { freq: 587, endFreq: 880, duration: 0.14, delay: delaySec, type: 'sine', gain: 0.09, attack: 0.002 });
      });
      break;
    }

    case 'turnEnemy': {
      playSampleLayered(ctx, [
        { file: 'metal-logo2.mp3', gain: 0.34, rate: 0.78, lowpassHz: 2000, maxDuration: 0.45, delay: delaySec },
        { file: 'warning2.mp3', gain: 0.20, delay: delaySec + 0.04, rate: 0.88, lowpassHz: 2200, maxDuration: 0.32 },
      ], () => {
        playCleanPartial(ctx, { freq: 330, endFreq: 220, duration: 0.16, delay: delaySec, type: 'triangle', gain: 0.10, attack: 0.003 });
      });
      break;
    }

    case 'weakAccent': {
      playSampleLayered(ctx, [
        { file: 'kira2.mp3', gain: 0.30, rate: 1.05, highpassHz: 1200, delay: delaySec },
        { file: 'magic-reflection1.mp3', gain: 0.20, rate: 1.22, highpassHz: 1600, maxDuration: 0.28, delay: delaySec + 0.02 },
      ], () => {
        playCleanPartial(ctx, { freq: 1318, endFreq: 1760, duration: 0.12, delay: delaySec, type: 'sine', gain: 0.09, attack: 0.001 });
      });
      break;
    }

    case 'relicTrigger': {
      playSampleLayered(ctx, [
        { file: 'kira2.mp3', gain: 0.26, rate: 0.94, highpassHz: 900, delay: delaySec },
        { file: 'cursor1.mp3', gain: 0.22, rate: 1.25, delay: delaySec + 0.04 },
      ], () => {
        playCleanPartial(ctx, { freq: 1046, endFreq: 1318, duration: 0.1, delay: delaySec, type: 'sine', gain: 0.08, attack: 0.002 });
      });
      break;
    }

    case 'levelUp': {
      playSampleLayered(ctx, [
        { file: 'magic-statusup1.mp3', gain: 0.56, rate: 1.02, delay: delaySec },
        { file: 'success1.mp3', gain: 0.34, rate: 1.0, delay: delaySec + 0.34 },
        { file: 'kira2.mp3', gain: 0.34, delay: delaySec + 0.42 },
      ], () => {
        playArpFallback(ctx, [523.25, 659.25, 783.99], delaySec);
      });
      break;
    }

    case 'evolveComplete': {
      playSampleLayered(ctx, [
        { file: 'magic-statusup2.mp3', gain: 0.58, rate: 0.98, delay: delaySec },
        { file: 'text-impact2.mp3', gain: 0.42, delay: delaySec + 0.42, subBoostDb: 3, lowpassHz: 3400 },
        { file: 'robot-startup2.mp3', gain: 0.36, delay: delaySec + 0.50 },
        { file: 'kira2.mp3', gain: 0.32, delay: delaySec + 0.56 },
      ], () => {
        playArpFallback(ctx, [523.25, 783.99, 1046.5], delaySec, 0.13, 0.9);
      });
      break;
    }

    case 'codeInject': {
      playSampleLayered(ctx, [
        { file: 'data-analysis1.mp3', gain: 0.48, rate: 1.04, delay: delaySec },
        { file: 'machine-deformation1.mp3', gain: 0.40, rate: 1.10, delay: delaySec + 0.14, lowpassHz: 3400, maxDuration: 0.68 },
        { file: 'robot-startup2.mp3', gain: 0.34, delay: delaySec + 0.42, maxDuration: 0.55 },
      ], () => {
        playCleanPartial(ctx, { freq: 620, endFreq: 930, duration: 0.22, delay: delaySec, type: 'sine', gain: 0.11, attack: 0.002 });
      });
      break;
    }

    case 'curseSeal': {
      playSampleLayered(ctx, [
        { file: 'dissonance1.mp3', gain: 0.48, rate: 0.92, lowpassHz: 2600, maxDuration: 1.05, darkEchoSend: 0.45, delay: delaySec },
        { file: 'glass-crack1.mp3', gain: 0.46, rate: 0.86, delay: delaySec + 0.06, subBoostDb: 3 },
      ], () => {
        playCleanPartial(ctx, { freq: 233, endFreq: 155, duration: 0.35, delay: delaySec, type: 'triangle', gain: 0.14, attack: 0.004, reverbSend: 0.8 });
      });
      break;
    }

    case 'aiAppear': {
      playSampleLayered(ctx, [
        { file: 'magic-circle1.mp3', gain: 0.44, rate: 1.06, lowpassHz: 3600, maxDuration: 1.15, delay: delaySec },
        { file: 'robot-startup1.mp3', gain: 0.36, delay: delaySec + 0.10, rate: 1.02, maxDuration: 0.95 },
      ], () => {
        playCleanPartial(ctx, { freq: 440, endFreq: 880, duration: 0.32, delay: delaySec, type: 'sine', gain: 0.12, attack: 0.005, reverbSend: 0.85 });
      });
      break;
    }

    case 'genesisAppear': {
      playSampleLayered(ctx, [
        { file: 'solemnity1.mp3', gain: 0.48, rate: 0.96, lowpassHz: 2600, maxDuration: 1.6, delay: delaySec },
        { file: 'magic-circle1.mp3', gain: 0.40, delay: delaySec + 0.12, rate: 0.92, lowpassHz: 3200, maxDuration: 1.25 },
        { file: 'robot-startup1.mp3', gain: 0.30, delay: delaySec + 0.22, rate: 0.90, maxDuration: 0.95 },
      ], () => {
        playCleanPartial(ctx, { freq: 220, endFreq: 440, duration: 0.48, delay: delaySec, type: 'sine', gain: 0.14, attack: 0.008, reverbSend: 0.9 });
      });
      break;
    }

    case 'aiSpeak': {
      playSampleLayered(ctx, [
        { file: 'message-display2.mp3', gain: 0.22, rate: 0.94 + Math.random() * 0.1, lowpassHz: 3000, maxDuration: 0.14, delay: delaySec },
      ], () => {
        playCleanPartial(ctx, { freq: 1180, duration: 0.03, delay: delaySec, type: 'sine', gain: 0.05, attack: 0.001 });
      });
      break;
    }

    case 'actClear': {
      playSampleLayered(ctx, [
        { file: 'data-display3.mp3', gain: 0.50, rate: 1.0, delay: delaySec },
        { file: 'robot-startup2.mp3', gain: 0.40, delay: delaySec + 0.10, lowpassHz: 4200 },
        { file: 'success1.mp3', gain: 0.44, delay: delaySec + 0.24 },
      ], () => {
        playArpFallback(ctx, [523.25, 659.25, 1046.5], delaySec, 0.12, 0.85);
      });
      break;
    }

    case 'trueClear': {
      playSampleLayered(ctx, [
        { file: 'solemnity1.mp3', gain: 0.46, rate: 1.04, maxDuration: 1.8, delay: delaySec },
        { file: 'data-display3.mp3', gain: 0.48, delay: delaySec + 0.14 },
        { file: 'success1.mp3', gain: 0.46, delay: delaySec + 0.34 },
        { file: 'kira2.mp3', gain: 0.34, delay: delaySec + 0.54 },
      ], () => {
        playArpFallback(ctx, [440.0, 659.25, 880.0], delaySec, 0.13, 0.9);
      });
      break;
    }

    case 'forbiddenEntry': {
      playSampleLayered(ctx, [
        { file: 'approaching-fear1.mp3', gain: 0.44, rate: 0.96, lowpassHz: 2400, maxDuration: 1.5, delay: delaySec },
        { file: 'base-siren1.mp3', gain: 0.24, delay: delaySec + 0.18, rate: 0.86, lowpassHz: 1800, maxDuration: 1.1 },
      ], () => {
        playCleanPartial(ctx, { freq: 165, endFreq: 110, duration: 0.45, delay: delaySec, type: 'triangle', gain: 0.14, attack: 0.008 });
      });
      break;
    }

    case 'forbiddenConnect': {
      playSampleLayered(ctx, [
        { file: 'text-impact2.mp3', gain: 0.56, rate: 0.90, subBoostDb: 4, lowpassHz: 2800, delay: delaySec },
        { file: 'machine-deformation1.mp3', gain: 0.40, delay: delaySec + 0.08, rate: 0.86, lowpassHz: 2600, maxDuration: 0.85 },
      ], () => {
        playCleanPartial(ctx, { freq: 260, endFreq: 95, duration: 0.3, delay: delaySec, type: 'triangle', gain: 0.15, attack: 0.003 });
      });
      break;
    }

    case 'beastWindup': {
      playSampleLayered(ctx, [
        { file: 'magic-charge1.mp3', gain: 0.42, rate: 0.92, lowpassHz: 2600, maxDuration: 0.38, delay: delaySec },
      ], () => {
        playCleanPartial(ctx, { freq: 240, endFreq: 480, duration: 0.2, delay: delaySec, type: 'sine', gain: 0.10, attack: 0.005 });
      });
      break;
    }

    case 'beastCharge': {
      playSampleLayered(ctx, [
        { file: 'beam-gun-charge1.mp3', gain: 0.48, rate: 0.88, lowpassHz: 2800, maxDuration: 1.35, subBoostDb: 2, delay: delaySec },
      ], () => {
        playCleanPartial(ctx, { freq: 180, endFreq: 620, duration: 0.45, delay: delaySec, type: 'sine', gain: 0.12, attack: 0.008 });
      });
      break;
    }

    case 'beastRoar': {
      playSampleLayered(ctx, [
        { file: 'dragon-cry2.mp3', gain: 0.48, rate: 0.86, lowpassHz: 2200, darkEchoSend: 0.45, maxDuration: 0.95, delay: delaySec },
      ], () => {
        playCleanPartial(ctx, { freq: 190, endFreq: 85, duration: 0.38, delay: delaySec, type: 'triangle', gain: 0.14, attack: 0.006 });
      });
      break;
    }

    case 'beastRelease': {
      playSampleLayered(ctx, [
        { file: 'magic-wind1.mp3', gain: 0.44, rate: 0.90, lowpassHz: 3200, maxDuration: 0.45, delay: delaySec },
      ], () => {
        playHighAirSnap(ctx, { duration: 0.16, gain: 0.12, freq: 3200, delay: delaySec });
      });
      break;
    }

    case 'beastGround': {
      playSampleLayered(ctx, [
        { file: 'magic-quake2.mp3', gain: 0.50, rate: 0.92, lowpassHz: 2400, subBoostDb: 4, maxDuration: 0.70, delay: delaySec },
      ], () => {
        playCleanPartial(ctx, { freq: 140, endFreq: 60, duration: 0.34, delay: delaySec, type: 'triangle', gain: 0.15, attack: 0.005 });
      });
      break;
    }

    case 'beastTransform': {
      playSampleLayered(ctx, [
        { file: 'machine-deformation1.mp3', gain: 0.52, rate: 0.84, lowpassHz: 2800, subBoostDb: 4, darkEchoSend: 0.40, delay: delaySec },
        { file: 'dragon-cry2.mp3', gain: 0.34, delay: delaySec + 0.24, rate: 0.82, lowpassHz: 2000, maxDuration: 0.70 },
      ], () => {
        playCleanPartial(ctx, { freq: 220, endFreq: 110, duration: 0.4, delay: delaySec, type: 'triangle', gain: 0.14, attack: 0.005 });
      });
      break;
    }

    case 'beastDefeatFatal': {
      playSampleLayered(ctx, [
        { file: 'ko1.mp3', gain: 0.62, rate: 0.94, lowpassHz: 3200, subBoostDb: 4, darkEchoSend: 0.45, delay: delaySec },
        { file: 'text-impact2.mp3', gain: 0.46, delay: delaySec + 0.04, lowpassHz: 2600 },
      ], () => {
        playStrikeFallback(ctx);
      });
      break;
    }

    case 'beastDefeatChain': {
      playSampleLayered(ctx, [
        { file: 'bomb1.mp3', gain: 0.38, rate: 0.92 + Math.random() * 0.22, lowpassHz: 2400, subBoostDb: 2, maxDuration: 0.46, delay: delaySec },
      ], () => {
        playCleanPartial(ctx, { freq: 160, endFreq: 65, duration: 0.18, delay: delaySec, type: 'triangle', gain: 0.12, attack: 0.002 });
      });
      break;
    }

    case 'beastDefeatBlast': {
      playSampleLayered(ctx, [
        { file: 'big-explosion1.mp3', gain: 0.58, rate: 0.94, lowpassHz: 2600, subBoostDb: 5, darkEchoSend: 0.40, maxDuration: 1.65, delay: delaySec },
        { file: 'text-impact2.mp3', gain: 0.42, delay: delaySec + 0.02, subBoostDb: 4, lowpassHz: 2400 },
      ], () => {
        playStrikeFallback(ctx);
      });
      break;
    }

    case 'beastDefeatDissolve': {
      playSampleLayered(ctx, [
        { file: 'magic-worp1.mp3', gain: 0.46, rate: 0.84, lowpassHz: 3200, darkEchoSend: 0.50, maxDuration: 1.35, delay: delaySec },
        { file: 'data-analysis1.mp3', gain: 0.24, delay: delaySec + 0.15, rate: 0.78, lowpassHz: 2400, maxDuration: 0.85 },
      ], () => {
        playCleanPartial(ctx, { freq: 520, endFreq: 160, duration: 0.4, delay: delaySec, type: 'sine', gain: 0.11, attack: 0.005, reverbSend: 0.9 });
      });
      break;
    }

    // 実績解除:合成音を主にして、手持ちの素材を薄く重ねる(新しい音源は使わない)
    case 'achievementMinor': {
      // 短く軽快な2音
      playCleanPartial(ctx, { freq: 1318.5, duration: 0.11, delay: delaySec, type: 'sine', gain: 0.10, attack: 0.002 });
      playCleanPartial(ctx, { freq: 1975.5, duration: 0.22, delay: delaySec + 0.08, type: 'sine', gain: 0.10, attack: 0.002, reverbSend: 0.6 });
      playHighAirSnap(ctx, { duration: 0.05, delay: delaySec, gain: 0.03, freq: 5200 });
      break;
    }

    case 'achievementGold': {
      // 上がっていく分散和音+決まりの音
      playArpFallback(ctx, [783.99, 987.77, 1174.66, 1567.98], delaySec, 0.10, 0.8);
      playCleanPartial(ctx, { freq: 2349.3, duration: 0.5, delay: delaySec + 0.32, type: 'sine', gain: 0.07, attack: 0.004, reverbSend: 0.9 });
      playLabSample(ctx, { file: 'kira2.mp3', gain: 0.22, delay: delaySec + 0.3 });
      break;
    }

    case 'achievementPlatinum': {
      // 低い土台の和音の上に、澄んだ高音を重ねた重めの音
      playCleanPartial(ctx, { freq: 196.0, duration: 0.9, delay: delaySec, type: 'triangle', gain: 0.10, attack: 0.01 });
      playCleanPartial(ctx, { freq: 293.66, duration: 0.85, delay: delaySec + 0.02, type: 'sine', gain: 0.07, attack: 0.01 });
      playArpFallback(ctx, [587.33, 783.99, 1174.66, 1567.98, 2349.3], delaySec + 0.1, 0.09, 0.9);
      playLabSample(ctx, { file: 'data-display3.mp3', gain: 0.24, delay: delaySec, lowpassHz: 5200 });
      playLabSample(ctx, { file: 'kira2.mp3', gain: 0.24, delay: delaySec + 0.46 });
      break;
    }

    case 'achievementLegendary': {
      // 重い一打→長い上昇→きらめき
      playCleanPartial(ctx, { freq: 130.81, endFreq: 98.0, duration: 1.2, delay: delaySec, type: 'triangle', gain: 0.13, attack: 0.008 });
      playCleanPartial(ctx, { freq: 261.63, duration: 1.1, delay: delaySec + 0.04, type: 'sine', gain: 0.07, attack: 0.02 });
      playArpFallback(ctx, [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0], delaySec + 0.22, 0.085, 1);
      playCleanPartial(ctx, { freq: 2637.0, duration: 1.0, delay: delaySec + 0.78, type: 'sine', gain: 0.06, attack: 0.01, reverbSend: 1 });
      playLabSample(ctx, { file: 'solemnity1.mp3', gain: 0.30, rate: 1.06, maxDuration: 1.6, delay: delaySec, lowpassHz: 4800 });
      playLabSample(ctx, { file: 'kira2.mp3', gain: 0.28, delay: delaySec + 0.74 });
      break;
    }
  }
}

const POST_ATTACK_DELAY_SEC: Partial<Record<SoundEffectType, number>> = {
  strikeBlue: 0.55,
  strike: 0.62,
  pierceBlue: 0.68,
  strikeThermal: 0.72,
  pierce: 0.8,
  strikeBalanced: 0.85,
  burn: 0.78,
  burnThermal: 0.78,
  jamAttack: 1.1,
};

/** 攻撃効果音の余韻が終わる頃に後続効果音（脆弱など）を鳴らすための遅延秒数を返す */
export function getPostAttackDelaySec(effect: SoundEffectType): number {
  return POST_ATTACK_DELAY_SEC[effect] ?? 0.62;
}

export function playSound(effect: SoundEffectType, delaySec = 0): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    if (ctx.state !== 'running') {
      void ctx
        .resume()
        .then(() => {
          dispatchTones(ctx, effect, delaySec);
        })
        .catch(() => {});
      return;
    }
    dispatchTones(ctx, effect, delaySec);
  } catch {
    // ブラウザの自動再生制限等で失敗した場合は無視
  }
}

/** Scope the awakening voices to a single cinematic so a skip can silence their tails. */
export function createBeastAwakeningAudio() {
  const context = isSoundEnabled() ? getAudioContext() : null;
  const bus = context?.createGain();
  const oscillators = new Set<OscillatorNode>();
  if (context && bus) {
    bus.connect(soundOutput(context));
    if (context.state === 'suspended') void context.resume().catch(() => {});
  }

  return {
    play(voices: ReadonlyArray<readonly [from: number, to: number, duration: number, volume: number, type?: OscillatorType, delay?: number]>) {
      if (!context || !bus || !isSoundEnabled()) return;
      bus.gain.value = 1;
      for (const [from, to, duration, volume, type = 'sine', delay = 0] of voices) {
        const start = context.currentTime + delay;
        const end = start + duration;
        const oscillator = context.createOscillator();
        const envelope = context.createGain();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(from, start);
        oscillator.frequency.exponentialRampToValueAtTime(to, end);
        envelope.gain.setValueAtTime(0.0001, start);
        envelope.gain.exponentialRampToValueAtTime(volume, start + Math.min(0.12, duration / 4));
        envelope.gain.exponentialRampToValueAtTime(0.0001, end);
        oscillator.connect(envelope).connect(bus);
        oscillator.start(start);
        oscillator.stop(end);
        oscillators.add(oscillator);
        oscillator.onended = () => {
          oscillators.delete(oscillator);
          oscillator.disconnect();
          envelope.disconnect();
        };
      }
    },
    silence() {
      if (bus) bus.gain.value = 0;
    },
    dispose() {
      bus?.disconnect();
      for (const oscillator of oscillators) oscillator.stop();
      oscillators.clear();
    },
  };
}
