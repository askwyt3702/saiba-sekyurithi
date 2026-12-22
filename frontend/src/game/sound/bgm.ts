// 警戒度・戦況に応じて緊張感が変わる Web Audio API シンセ BGM。
// 通常シーンのシンセとBEAST専用音源を切り替える。
// ゲームのルールや時間の進み方には一切関係しない。音を鳴らすタイミングを決めるタイマーは演出専用。

export type BgmIntensity = 0 | 1 | 2;

const STORAGE_KEY = 'cyber_labyrinth_bgm_enabled';
const VOLUME_KEY = 'cyber_labyrinth_bgm_volume';
const MASTER_VOLUME = 0.12;
export const BEAST_BGM = {
  phase1: 'audio/bgm/beast/beast_phase1.mp3',
  phase2: 'audio/bgm/beast/beast_phase2.mp3',
  ending: 'audio/bgm/beast/beast_ending.mp3',
} as const;
export const BGM_TRACKS = {
  ...BEAST_BGM,
  actBoss: 'audio/bgm/boss_theme.mp3',
  title: 'audio/bgm/title_theme.mp3',
  map: 'audio/bgm/map_theme.mp3',
  // 通常戦闘・強敵戦は、軽い曲と重い曲の2曲ずつ。どちらを流すかは pickBattleBgm で決める
  elite: 'audio/bgm/elite_theme_alert.mp3',
  eliteHeavy: 'audio/bgm/elite_theme_heavy.mp3',
  battle: 'audio/bgm/battle_theme_cold.mp3',
  battleHeavy: 'audio/bgm/battle_theme_heavy.mp3',
  gameover: 'audio/bgm/gameover_theme.mp3',
} as const;
type TrackKey = keyof typeof BGM_TRACKS;

// 曲の途中でループさせる位置(秒)。曲の頭の無音と最後の締めくくりを飛ばし、つなぎ目で音が途切れないようにする。
// end は start と同じフレーズが始まる位置を波形から探して決めた(通常戦闘の軽い曲:静かな前奏を飛ばして本編だけを繰り返す)。
// 指定のない曲は、曲の中で同じフレーズを繰り返さないため、最後(余韻1〜3秒)まで流して頭に戻す
export const BGM_LOOP_POINTS: Partial<Record<TrackKey, { start: number; end: number }>> = {
  battle: { start: 22.64, end: 200.65 },
};

// 曲ごとの音量(BGM音量の設定に掛ける)。指定がない曲は 0.55。
// 通常戦闘・強敵戦の曲は元の音源が小さい(平均 -24dB 前後)ため、マップ曲に近い大きさに聞こえるよう上げている
const DEFAULT_TRACK_LEVEL = 0.55;
export const BGM_TRACK_LEVEL: Partial<Record<TrackKey, number>> = { battle: 1, battleHeavy: 1, elite: 1, eliteHeavy: 1 };

export type BattleBgmKind = 'normal' | 'elite';

/**
 * 通常戦闘・強敵戦で流す曲を選ぶ。ACT1 は軽い曲だけ。ACT2 以降は戦闘ごとに軽い曲・重い曲のどちらかを選ぶ。
 * battleKey(マップのシード・ACT・マス)から決めるので、同じ戦闘なら描き直しや再読み込みでも曲は変わらない。
 */
export function pickBattleBgm(kind: BattleBgmKind, act: number, battleKey: string): TrackKey {
  const light: TrackKey = kind === 'elite' ? 'elite' : 'battle';
  const heavy: TrackKey = kind === 'elite' ? 'eliteHeavy' : 'battleHeavy';
  if (act <= 1) return light;
  let hash = 2166136261;
  for (let i = 0; i < battleKey.length; i++) {
    hash ^= battleKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % 2 === 0 ? light : heavy;
}

export type BgmScene = 'ambient' | 'silent' | keyof typeof BGM_TRACKS;

// 警戒度 → 緊張度。0〜49%:静か、50〜74%:緊張、75%以上:警報(画面の警告色と同じ境目)
export function bgmIntensity(alertLevel: number): BgmIntensity {
  if (alertLevel >= 75) return 2;
  if (alertLevel >= 50) return 1;
  return 0;
}

// 緊張度ごとの持続音の明るさ(ローパスフィルターの周波数 Hz)
const PAD_BRIGHTNESS: Record<BgmIntensity, number> = { 0: 900, 1: 1250, 2: 1950 };

// 緊張度ごとのテンポ(1分あたりの拍数)
export const BGM_TEMPO: Record<BgmIntensity, number> = { 0: 92, 1: 110, 2: 128 };

let memoryEnabled = true;
let memoryVolume = 1;

export function getBgmVolume(): number {
  try {
    const saved = window.localStorage.getItem(VOLUME_KEY);
    if (saved !== null && Number.isFinite(Number(saved))) return Math.max(0, Math.min(1, Number(saved)));
  } catch { /* メモリの設定を使う */ }
  return memoryVolume;
}

export function setBgmVolume(volume: number): void {
  if (!Number.isFinite(volume)) return;
  memoryVolume = Math.max(0, Math.min(1, volume));
  try { window.localStorage.setItem(VOLUME_KEY, String(memoryVolume)); } catch { /* メモリに保持 */ }
  bgm.refreshVolume();
}

export function isBgmEnabled(): boolean {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'false') return false;
      if (saved === 'true') return true;
    }
  } catch {
    // localStorage が使えない環境では、メモリ上の設定を使う
  }
  return memoryEnabled;
}

export function setBgmEnabled(enabled: boolean): void {
  memoryEnabled = enabled;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, enabled ? 'true' : 'false');
    }
  } catch {
    // 保存できなくても、この画面を開いている間は設定が効く
  }
  bgm.refresh();
}

// A マイナーの音(Hz)
const NOTE = { A1: 55, C2: 65.41, E2: 82.41, G2: 98, A2: 110, E3: 164.81, A3: 220, C4: 261.63, E4: 329.63, G4: 392, A4: 440 };
// 8分音符ごとのベースの並び(1小節 = 8個)
const BASS_LINE = [NOTE.A1, NOTE.A1, NOTE.C2, NOTE.A1, NOTE.G2 / 2, NOTE.A1, NOTE.E2, NOTE.A1];
// 16分音符ごとのアルペジオ(1小節 = 16個)
const ARP = [NOTE.A3, NOTE.C4, NOTE.E4, NOTE.A4, NOTE.E4, NOTE.C4, NOTE.G4, NOTE.E4];

const LOOKAHEAD_SEC = 0.22;
const TICK_MS = 80;

class BgmEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private pad: { oscs: OscillatorNode[]; gain: GainNode; filter: BiquadFilterNode } | null = null;
  private noise: AudioBuffer | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextTime = 0;
  private step = 0;
  private intensity: BgmIntensity = 0;
  private playing = false;
  private unlockBound = false;
  private scene: BgmScene = 'ambient';
  private tracks = new Map<keyof typeof BGM_TRACKS, HTMLAudioElement>();
  private active: HTMLAudioElement | undefined;
  private trackGain = 1;
  private pending: Promise<void> | undefined;
  private fading: GainNode | undefined;
  private loopTimer: ReturnType<typeof setInterval> | undefined;
  // 曲の音量は Web Audio の GainNode で変える。iPhone の Safari は <audio> の volume を無視して常に最大音量で鳴らすため
  private trackGains = new Map<HTMLAudioElement, GainNode | null>();
  // BGM を OFF にしたときの再生位置。ON に戻したら、ここから続きを鳴らす(端末が位置を 0 に戻しても頭から鳴らさない)
  private resumeAt = new Map<HTMLAudioElement, number>();
  private visibilityBound = false;
  private synthMuted = false;

  private readonly onVisibility = () => {
    if (!this.ctx) return;
    if (typeof document !== 'undefined' && document.hidden) void this.ctx.suspend();
    else if ((this.playing && !this.synthMuted) || (this.active && isBgmEnabled())) void this.ctx.resume();
  };

  private readonly onUserGesture = () => {
    this.playTrack();
    if (!this.ctx) return;
    if (this.ctx.state !== 'running' && this.active && isBgmEnabled()) void this.ctx.resume().catch(() => {});
    if (this.ctx.state !== 'running' && this.playing) {
      void this.ctx.resume().then(() => {
        if (this.ctx && this.playing) {
          this.nextTime = Math.max(this.nextTime, this.ctx.currentTime + 0.05);
        }
      }).catch(() => {});
    }
  };

  get isPlaying(): boolean {
    return this.playing || Boolean(this.active && !this.active.paused);
  }

  get currentIntensity(): BgmIntensity {
    return this.intensity;
  }

  /** テストやデバッグ用:今の音の部品の状態 */
  get debugState() {
    const track = this.active;
    return { playing: this.isPlaying, intensity: this.intensity, contextState: this.ctx?.state ?? null, step: this.step,
      scene: this.scene, track: track && { time: track.currentTime, duration: track.duration, paused: track.paused, loop: track.loop, volume: track.volume } };
  }

  preloadBeast(base = './'): void {
    if (typeof window === 'undefined' || !window.Audio) return;
    for (const key of Object.keys(BGM_TRACKS) as (keyof typeof BGM_TRACKS)[]) {
      if (this.tracks.has(key)) continue;
      const track = new window.Audio();
      track.preload = 'auto';
      track.loop = key !== 'ending';
      track.src = base + BGM_TRACKS[key];
      this.tracks.set(key, track);
    }
  }

  setScene(scene: BgmScene): void {
    if (this.scene === scene) {
      this.refresh();
      return;
    }
    if (this.active) {
      this.active.pause();
      if (this.scene !== 'map') {
        this.active.currentTime = 0;
        this.resumeAt.delete(this.active);
      }
    }
    this.active = undefined;
    this.pending = undefined;
    this.trackGain = 1;
    this.stopLoopWatch();
    this.scene = scene;
    if (scene !== 'ambient') this.stopSynth(scene !== 'silent');
    this.refresh();
  }

  refresh(): void {
    if (!isBgmEnabled()) {
      if (this.active && !this.active.paused) this.resumeAt.set(this.active, this.active.currentTime);
      this.active?.pause();
      this.pending = undefined;
      // シンセは止めずに一時停止する(ON に戻したとき、頭から鳴り直さない)
      if (this.scene === 'ambient' && this.playing) this.muteSynth();
      else this.stopSynth(true);
      this.stopLoopWatch();
      return;
    }
    if (this.scene === 'ambient') {
      if (this.synthMuted) this.unmuteSynth();
      else this.startSynth();
    } else if (this.scene !== 'silent') {
      this.preloadBeast();
      this.active = this.tracks.get(this.scene);
      this.bindGestures();
      if (this.active) this.routeTrack(this.active);
      this.restorePosition();
      this.refreshVolume();
      this.playTrack();
      this.watchLoop();
    }
  }

  /** OFF にする前の位置より手前に戻っていたら(端末が勝手に頭へ戻した場合)、元の位置へ戻す */
  private restorePosition(): void {
    const track = this.active;
    if (!track) return;
    const saved = this.resumeAt.get(track);
    this.resumeAt.delete(track);
    if (saved === undefined || !track.paused) return;
    if (track.currentTime < saved - 0.5) {
      try { track.currentTime = saved; } catch { /* 読み込み前は位置を変えられない */ }
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    if (typeof window === 'undefined') return null;
    const Ctx = window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    try {
      this.ctx = new Ctx();
    } catch {
      return null;
    }
    if (!this.visibilityBound && typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      this.visibilityBound = true;
      document.addEventListener('visibilitychange', this.onVisibility);
    }
    return this.ctx;
  }

  /** 曲を GainNode につなぐ(1つの曲につき1回だけ)。つなげない環境では <audio> の volume で音量を変える */
  private routeTrack(track: HTMLAudioElement): void {
    if (!this.trackGains.has(track)) {
      const ctx = this.ensureContext();
      let gain: GainNode | null = null;
      if (ctx && typeof ctx.createMediaElementSource === 'function') {
        try {
          const source = ctx.createMediaElementSource(track);
          gain = ctx.createGain();
          source.connect(gain).connect(ctx.destination);
        } catch {
          gain = null;
        }
      }
      this.trackGains.set(track, gain);
    }
    if (this.trackGains.get(track) && this.ctx && this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
  }

  /** ループ位置が決まっている曲は、終わりの位置に来たら start へ戻す */
  private watchLoop(): void {
    if (this.loopTimer || !BGM_LOOP_POINTS[this.scene as TrackKey] || typeof setInterval !== 'function') return;
    this.loopTimer = setInterval(() => {
      const points = BGM_LOOP_POINTS[this.scene as TrackKey];
      const track = this.active;
      if (!points || !track || track.paused) return;
      if (track.currentTime >= points.end) track.currentTime = points.start + (track.currentTime - points.end);
    }, 20);
  }

  private stopLoopWatch(): void {
    if (this.loopTimer) clearInterval(this.loopTimer);
    this.loopTimer = undefined;
  }

  refreshVolume(): void {
    const volume = getBgmVolume();
    const level = BGM_TRACK_LEVEL[this.scene as TrackKey] ?? DEFAULT_TRACK_LEVEL;
    if (this.active) {
      const target = Math.min(1, volume * level * this.trackGain);
      const gain = this.trackGains.get(this.active);
      if (gain && this.ctx) {
        this.active.volume = 1;
        gain.gain.cancelScheduledValues(this.ctx.currentTime);
        gain.gain.setValueAtTime(target, this.ctx.currentTime);
      } else {
        this.active.volume = target;
      }
    }
    if (this.master && this.ctx && !this.synthMuted) {
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.setTargetAtTime(MASTER_VOLUME * volume, this.ctx.currentTime, 0.04);
    }
  }

  setBeastChargeGain(gain: number): void {
    if (this.scene !== 'phase1') return;
    this.trackGain = Math.max(0, Math.min(1, gain));
    this.refreshVolume();
  }

  private playTrack(): void {
    const track = this.active;
    if (!track || !isBgmEnabled() || this.pending || !track.paused || track.ended || track.error) return;
    const pending = track.play();
    this.pending = pending;
    void pending.catch(() => {}).finally(() => {
      if (this.pending === pending) this.pending = undefined;
    });
  }

  private bindGestures(): void {
    if (this.unlockBound || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    this.unlockBound = true;
    for (const ev of ['pointerdown', 'touchstart', 'touchend', 'click', 'keydown'] as const) {
      window.addEventListener(ev, this.onUserGesture, { capture: true, passive: true });
    }
  }

  start(): void { this.setScene('ambient'); }

  private startSynth(): void {
    if (this.playing || typeof window === 'undefined' || !isBgmEnabled()) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    void ctx.resume().catch(() => {});

    this.bindGestures();

    this.master = ctx.createGain();
    this.master.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.master.gain.linearRampToValueAtTime(MASTER_VOLUME * getBgmVolume(), ctx.currentTime + 1.2);
    this.master.connect(ctx.destination);

    this.startPad(ctx, this.master);
    this.noise ??= this.makeNoise(ctx);

    this.playing = true;
    this.step = 0;
    this.nextTime = ctx.currentTime + 0.08;
    this.timer = setInterval(() => this.schedule(), TICK_MS);
  }

  /** BGM を OFF にしたとき:シンセを消音して AudioContext を一時停止する(並びの位置はそのまま) */
  private muteSynth(): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || this.synthMuted) return;
    this.synthMuted = true;
    this.master.gain.cancelScheduledValues(ctx.currentTime);
    this.master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03);
    setTimeout(() => {
      if (this.synthMuted && this.ctx === ctx) void ctx.suspend().catch(() => {});
    }, 150);
  }

  /** BGM を ON に戻したとき:止めた位置からシンセを鳴らし直す */
  private unmuteSynth(): void {
    const ctx = this.ctx;
    this.synthMuted = false;
    if (!ctx || !this.master) return;
    void ctx.resume().then(() => {
      if (this.ctx === ctx && this.playing) this.nextTime = Math.max(this.nextTime, ctx.currentTime + 0.05);
    }).catch(() => {});
    this.master.gain.cancelScheduledValues(ctx.currentTime);
    this.master.gain.setTargetAtTime(MASTER_VOLUME * getBgmVolume(), ctx.currentTime, 0.15);
  }

  stop(): void { this.setScene('silent'); }

  private stopSynth(immediate: boolean): void {
    this.fading?.disconnect();
    this.fading = undefined;
    const wasMuted = this.synthMuted;
    this.synthMuted = false;
    if (!this.playing || !this.ctx || !this.master) return;
    const ctx = this.ctx;
    const master = this.master;
    const pad = this.pad;
    this.playing = false;
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    // 一時停止していた AudioContext は、次の曲(GainNode 経由)のために動かしておく
    if (wasMuted && isBgmEnabled()) void ctx.resume().catch(() => {});
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), ctx.currentTime);
    if (immediate) master.disconnect();
    else {
      this.fading = master;
      master.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
      setTimeout(() => {
        if (this.fading !== master) return;
        master.disconnect();
        this.fading = undefined;
      }, 800);
    }
    pad?.oscs.forEach((osc) => {
      try {
        osc.stop(ctx.currentTime + (immediate ? 0 : 0.7));
      } catch {
        // ignore
      }
    });
    this.master = null;
    this.pad = null;
  }

  setIntensity(next: BgmIntensity): void {
    this.intensity = next;
    if (!this.ctx || !this.pad) return;
    const t = this.ctx.currentTime;
    this.pad.filter.frequency.setTargetAtTime(PAD_BRIGHTNESS[next], t, 0.8);
    this.pad.gain.gain.setTargetAtTime(next === 0 ? 0.5 : 0.65, t, 0.6);
  }

  private startPad(ctx: AudioContext, out: GainNode): void {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    const gain = ctx.createGain();
    gain.gain.value = 0.5;
    filter.connect(gain).connect(out);
    const oscs = [NOTE.A2, NOTE.E3, NOTE.A2 * 1.003].map((freq) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = 0.12;
      osc.connect(g).connect(filter);
      osc.start();
      return osc;
    });
    this.pad = { oscs, gain, filter };
    this.setIntensity(this.intensity);
  }

  private makeNoise(ctx: AudioContext): AudioBuffer {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  private schedule(): void {
    if (!this.ctx || !this.master) return;
    if (this.ctx.state === 'suspended') return;
    const sixteenth = 60 / BGM_TEMPO[this.intensity] / 4;
    if (this.nextTime < this.ctx.currentTime) {
      this.nextTime = this.ctx.currentTime + 0.04;
    }
    while (this.nextTime < this.ctx.currentTime + LOOKAHEAD_SEC) {
      this.playStep(this.step, this.nextTime);
      this.nextTime += sixteenth;
      this.step = (this.step + 1) % 16;
    }
  }

  private playStep(step: number, time: number): void {
    const level = this.intensity;
    if (step % 2 === 0) this.bass(BASS_LINE[step / 2], time);
    if (level === 0 ? step % 4 === 2 : true) this.hat(time, step % 4 === 2 ? 0.5 : 0.25);
    if (level >= 1) this.arp(ARP[step % ARP.length], time);
    if (level === 2 && (step === 0 || step === 8)) this.alarm(time);
    if (level === 2 && step % 8 === 0) this.heartbeat(time, 1);
    if (level === 2 && step % 8 === 2) this.heartbeat(time, 0.65);
  }

  private envelope(gain: GainNode, time: number, peak: number, length: number): void {
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
  }

  private bass(freq: number, time: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    this.envelope(gain, time, 0.9, 0.28);
    osc.connect(gain).connect(this.master!);
    osc.start(time);
    osc.stop(time + 0.3);
  }

  private hat(time: number, peak: number): void {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 7000;
    const gain = ctx.createGain();
    this.envelope(gain, time, peak * 0.35, 0.05);
    src.connect(filter).connect(gain).connect(this.master!);
    src.start(time);
    src.stop(time + 0.06);
  }

  private arp(freq: number, time: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.value = this.intensity === 2 ? 2600 : 1600;
    this.envelope(gain, time, 0.12, 0.11);
    osc.connect(filter).connect(gain).connect(this.master!);
    osc.start(time);
    osc.stop(time + 0.12);
  }

  private heartbeat(time: number, strength: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.16);
    this.envelope(gain, time, 1.1 * strength, 0.24);
    osc.connect(gain).connect(this.master!);
    osc.start(time);
    osc.stop(time + 0.26);
  }

  private alarm(time: number): void {
    const ctx = this.ctx!;
    [0, 0.12].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(i === 0 ? 880 : 830, time + offset);
      this.envelope(gain, time + offset, 0.08, 0.1);
      osc.connect(gain).connect(this.master!);
      osc.start(time + offset);
      osc.stop(time + offset + 0.11);
    });
  }
}

// 画面全体で1つだけ使う
export const bgm = new BgmEngine();
