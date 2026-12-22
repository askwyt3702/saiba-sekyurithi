// オープニング専用の音。Web Audio API でその場で作る(外部の音声ファイル・既存作品の曲は使わない)。
// ・BGM:控えめなピアノ風の分散和音と温かい持続音。場面が進むと低い不穏な音が加わり、タイトルで静かに盛り上がる
// ・効果音:文字送り、封印扉、通信途絶、接続、タイトル
// 設定画面の「BGM」「効果音」のON/OFFに従う。stop() で音を止めて AudioContext を閉じるので、ゲーム開始後に音は残らない。
// これは仮の BGM。完成した曲ができたら、この中身を音声ファイルの再生に差し替える(画面側は start/stop/setMood だけを使う)。
import type { StoryMood, StorySfx } from '../story/storyScript';
import { getBgmVolume, isBgmEnabled } from './bgm';
import { isSoundEnabled, soundOutput } from './soundEffects';

// ゲーム中の BGM(曲ファイル)とほぼ同じ大きさに聞こえるよう合わせた値。設定の「BGM音量」も掛ける
const MUSIC_VOLUME = 0.64;
const musicLevel = () => MUSIC_VOLUME * getBgmVolume();
const SFX_VOLUME = 0.42;
const BEAT_SEC = 60 / 62;
const EIGHTH_SEC = BEAT_SEC / 2;
const LOOKAHEAD_SEC = 0.3;
const TICK_MS = 100;

const midi = (note: number) => 440 * 2 ** ((note - 69) / 12);

interface Chord { root: number; tones: [number, number, number] }
const chord = (root: number, minor = false): Chord => ({ root, tones: [root, root + (minor ? 3 : 4), root + 7] });
// 雰囲気ごとのコード進行(1小節に1つ)
const PROGRESSIONS: Record<Exclude<StoryMood, 3>, Chord[]> = {
  0: [chord(57, true), chord(53), chord(48), chord(55)], // Am F C G
  1: [chord(57, true), chord(53), chord(50, true), chord(52)], // Am F Dm E
  2: [chord(57, true), chord(58), chord(57, true), chord(52)], // Am B♭ Am E
};
// 分散和音の並び(和音の構成音の番号。3 は根音の1オクターブ上)
const ARP_ORDER = [0, 1, 2, 1, 3, 2, 1, 2];
// 穏やかな場面だけで鳴らす旋律(小節の1拍目と3拍目)
const ENDING_HARMONY = [chord(48), chord(55), chord(57, true), chord(53)];
const ENDING_MELODY = [72, 76, 79, 74, 76, 81, 77, 76];
const MELODY = [76, 72, 77, 76, 72, 67, 74, 71];

const UNLOCK_EVENTS = ['pointerdown', 'touchstart', 'touchend', 'click', 'keydown'] as const;

class StoryAudioEngine {
  private ctx: AudioContext | null = null;
  private music: GainNode | null = null;
  private sfx: GainNode | null = null;
  private echo: GainNode | null = null;
  private pad: { oscs: OscillatorNode[]; filter: BiquadFilterNode; gain: GainNode } | null = null;
  private drone: { oscs: OscillatorNode[]; gain: GainNode } | null = null;
  private noise: AudioBuffer | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextTime = 0;
  private step = 0;
  private bar = 0;
  private mood: StoryMood = 0;
  private lastTick = 0;
  private listening = false;
  private endingScore = false;

  private readonly unlock = () => {
    const ctx = this.ctx;
    if (!ctx || ctx.state === 'running') return;
    if (this.mood === 3) this.stopSustained(0);
    void ctx.resume().catch(() => {});
    // iOS Safari 対策: タップ操作の中で無音バッファを1フレーム再生し、Web Audio の出力を確実に解放する
    try {
      const silent = ctx.createBuffer(1, 1, ctx.sampleRate);
      const src = ctx.createBufferSource();
      src.buffer = silent;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // ignore
    }
  };

  private readonly onVisibility = () => {
    const ctx = this.ctx;
    if (!ctx || typeof document === 'undefined') return;
    if (!document.hidden && ctx.state !== 'running') {
      if (this.mood === 3) this.stopSustained(0);
      void ctx.resume().catch(() => {});
    }
  };

  /** 音を出す準備をする。ユーザーの操作(クリック)の中で呼ぶと、ブラウザの自動再生制限に引っかからない */
  start(allowMusic = true, endingScore = false): void {
    if (this.ctx || typeof window === 'undefined') return;
    const musicOn = allowMusic && isBgmEnabled();
    if (!musicOn && !isSoundEnabled()) return;
    const Ctx = window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    let ctx: AudioContext;
    try {
      ctx = new Ctx();
    } catch {
      return;
    }
    this.ctx = ctx;
    this.mood = 0;
    this.endingScore = endingScore;
    void ctx.resume().catch(() => {});
    for (const ev of UNLOCK_EVENTS) {
      window.addEventListener(ev, this.unlock, { capture: true, passive: true });
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.onVisibility);
    }
    this.listening = true;

    this.sfx = ctx.createGain();
    this.sfx.gain.value = SFX_VOLUME;
    this.sfx.connect(soundOutput(ctx));
    this.noise = this.makeNoise(ctx);
    if (!musicOn) return;

    const music = ctx.createGain();
    music.gain.setValueAtTime(0.0001, ctx.currentTime);
    music.gain.exponentialRampToValueAtTime(Math.max(0.0001, musicLevel()), ctx.currentTime + 3);
    music.connect(ctx.destination);
    this.music = music;
    // ピアノの音に薄く残響(こだま)をつける
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.42;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.32;
    const wet = ctx.createGain();
    wet.gain.value = 0.28;
    delay.connect(feedback).connect(delay);
    delay.connect(wet).connect(music);
    this.echo = ctx.createGain();
    this.echo.connect(music);
    this.echo.connect(delay);

    this.startPad(ctx, music);
    this.startDrone(ctx, music);
    this.step = 0;
    this.bar = 0;
    this.nextTime = ctx.currentTime + 0.4;
    this.timer = setInterval(() => this.schedule(), TICK_MS);
  }

  stop(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    this.stopSustained(0.08);
    this.ctx = null;
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    if (this.listening) {
      for (const ev of UNLOCK_EVENTS) {
        window.removeEventListener(ev, this.unlock, true);
      }
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', this.onVisibility);
      }
      this.listening = false;
    }
    const t = ctx.currentTime;
    const running = ctx.state === 'running';
    const nodes = [this.music, this.sfx];
    for (const node of nodes) {
      if (!node) continue;
      node.gain.cancelScheduledValues(t);
      if (running) {
        node.gain.setValueAtTime(Math.max(node.gain.value, 0.0001), t);
        node.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
      } else {
        node.gain.setValueAtTime(0, t);
        try { node.disconnect(); } catch { /* ignore */ }
      }
    }
    this.music = this.sfx = this.echo = null;
    setTimeout(() => {
      for (const node of nodes) {
        if (!node) continue;
        try { node.disconnect(); } catch { /* ignore */ }
      }
      void ctx.close().catch(() => {});
    }, running ? 220 : 0);
  }

  get active(): boolean {
    return this.ctx !== null;
  }

  setMood(mood: StoryMood): void {
    if (mood === this.mood && this.ctx) return;
    const rising = mood === 3 && this.mood !== 3;
    this.mood = mood;
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    if (mood === 3) {
      // タイトル・名前入力では持続オシレーター(drone / pad)を完全に停止して、スマホで「ぶー」と鳴り続けないようにする
      this.stopSustained(0.45);
      if (rising && ctx.state === 'running') this.swell(t + 0.05);
      return;
    }
    this.drone?.gain.gain.setTargetAtTime([0, 0.025, 0.04][mood], t, 1.2);
    this.pad?.filter.frequency.setTargetAtTime([900, 700, 520][mood], t, 0.8);
    this.pad?.gain.gain.setTargetAtTime([0.05, 0.045, 0.04][mood], t, 1);
  }

  /** 持続音(drone / pad)をフェードアウトしてオシレーター自体を止める */
  private stopSustained(fadeSec = 0.08): void {
    const ctx = this.ctx;
    const pad = this.pad;
    const drone = this.drone;
    this.pad = null;
    this.drone = null;
    if (!ctx) return;
    const t = ctx.currentTime;
    const running = ctx.state === 'running';
    const stopAt = running && fadeSec > 0 ? t + fadeSec + 0.05 : t;
    for (const part of [pad, drone]) {
      if (!part) continue;
      part.gain.gain.cancelScheduledValues(t);
      if (running && fadeSec > 0) {
        part.gain.gain.setValueAtTime(Math.max(part.gain.gain.value, 0.0001), t);
        part.gain.gain.exponentialRampToValueAtTime(0.0001, t + fadeSec);
        setTimeout(() => {
          try { part.gain.disconnect(); } catch { /* ignore */ }
        }, Math.ceil((fadeSec + 0.08) * 1000));
      } else {
        part.gain.gain.setValueAtTime(0, t);
        try { part.gain.disconnect(); } catch { /* ignore */ }
      }
      part.oscs.forEach((osc) => {
        try {
          osc.stop(stopAt);
        } catch {
          // すでに停止済みなら何もしない
        }
      });
    }
  }

  /** 通信途絶のときなどに、BGMを一時的に小さくする */
  duck(): void {
    const ctx = this.ctx;
    if (!ctx || !this.music) return;
    const t = ctx.currentTime;
    this.music.gain.cancelScheduledValues(t);
    this.music.gain.setValueAtTime(Math.max(this.music.gain.value, 0.0001), t);
    this.music.gain.linearRampToValueAtTime(musicLevel() * 0.2, t + 0.15);
    this.music.gain.linearRampToValueAtTime(musicLevel(), t + 3.2);
  }

  /** 文字送りの音。「ダダダ」と低く短く打ち込む音(高いピコピコ音にしない)。1文字ごとに鳴らす */
  tick(): void {
    const ctx = this.ctx;
    // スマホの自動再生制限で一時停止中(suspended)に音を溜め込むと、タップ時に一斉に「ぶー」と鳴るため鳴らさない
    if (!ctx || ctx.state !== 'running' || !this.sfx || !isSoundEnabled()) return;
    const now = performance.now();
    if (now - this.lastTick < 40) return;
    this.lastTick = now;
    const t = ctx.currentTime;
    // 低い打音:音程をすぐ下げて「ダッ」という短い芯を作る(毎回少しだけ高さを変えて機械的に聞こえないようにする)
    const base = 150 + Math.random() * 25;
    const osc = ctx.createOscillator();
    const body = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(base * 0.55, t + 0.035);
    this.envelope(body, t, 0.22, 0.045, 0.002);
    osc.connect(body).connect(this.sfx);
    osc.start(t);
    osc.stop(t + 0.06);
    // 打ち込みの手ざわり:こもったノイズをごく短く重ねる
    this.noiseBurst(ctx, t, 0.03, 'lowpass', 1100, 0.12);
  }

  play(effect: StorySfx): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.sfx || !isSoundEnabled()) return;
    const t = ctx.currentTime + 0.02;
    if (effect === 'sealDoor') this.sealDoor(ctx, t);
    else if (effect === 'signalLost') this.signalLost(ctx, t);
    else if (effect === 'connect') this.connectBeep(ctx, t);
    else this.titleChime(ctx, t);
  }

  playCoreCollapse(cue: 'fracture' | 'arc' | 'cascade' | 'rupture' | 'residue'): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.sfx || !isSoundEnabled()) return;
    const time = ctx.currentTime + .015;
    if (cue === 'rupture') {
      this.sealDoor(ctx, time);
      this.noiseBurst(ctx, time + .09, .72, 'lowpass', 420, .24);
      this.noiseBurst(ctx, time + .27, .7, 'bandpass', 760, .08);
    } else if (cue === 'cascade') {
      [0, .11, .28, .43, .66].forEach((delay, i) => this.noiseBurst(ctx, time + delay, .14 + i * .018, 'bandpass', 1300 - i * 155, .18));
    } else if (cue === 'residue') {
      this.noiseBurst(ctx, time, .75, 'bandpass', 1880, .055);
    } else {
      this.noiseBurst(ctx, time, cue === 'arc' ? .22 : .13, 'bandpass', cue === 'arc' ? 2350 : 1580, .15);
    }
  }

  chargeCore(): (() => void) | undefined {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.sfx || !isSoundEnabled()) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    const time = ctx.currentTime;
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(44, time);
    oscillator.frequency.exponentialRampToValueAtTime(137, time + 2);
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(.16, time + 1.7);
    oscillator.connect(gain).connect(this.sfx);
    oscillator.start(time);
    return () => {
      const end = ctx.currentTime;
      gain.gain.cancelScheduledValues(end);
      gain.gain.setTargetAtTime(0, end, .018);
      oscillator.stop(end + .09);
    };
  }

  private envelope(gain: GainNode, time: number, peak: number, length: number, attack = 0.006): void {
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
  }

  private makeNoise(ctx: AudioContext): AudioBuffer {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  private startPad(ctx: AudioContext, out: GainNode): void {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    const gain = ctx.createGain();
    gain.gain.value = 0.05;
    filter.connect(gain).connect(out);
    const first = PROGRESSIONS[0][0].tones;
    const oscs = [first[0] - 12, first[1] - 12, first[2] - 12, first[0] - 12].map((note, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = midi(note) * (i === 3 ? 1.004 : 1);
      osc.connect(filter);
      osc.start();
      return osc;
    });
    this.pad = { oscs, filter, gain };
  }

  private startDrone(ctx: AudioContext, out: GainNode): void {
    const gain = ctx.createGain();
    gain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 180;
    filter.connect(gain).connect(out);
    const oscs = [midi(33), midi(33) * 1.006, midi(40) * 0.5].map((freq) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      osc.connect(filter);
      osc.start();
      return osc;
    });
    this.drone = { oscs, gain };
  }

  private schedule(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    if (this.nextTime < ctx.currentTime) this.nextTime = ctx.currentTime + 0.05;
    while (this.nextTime < ctx.currentTime + LOOKAHEAD_SEC) {
      this.playStep(this.nextTime);
      this.nextTime += EIGHTH_SEC;
      this.step = (this.step + 1) % 8;
      if (this.step === 0) this.bar += 1;
    }
  }

  private playStep(time: number): void {
    if (this.mood === 3) return;
    const progression = this.endingScore && this.mood === 0 ? ENDING_HARMONY : PROGRESSIONS[this.mood];
    const current = progression[this.bar % progression.length];
    if (this.step === 0) {
      this.retunePad(current, time);
      this.piano(current.root - 12, time, 0.16, 3.2);
    }
    const index = ARP_ORDER[this.step];
    const note = index === 3 ? current.tones[0] + 12 : current.tones[index];
    // 不穏になるほど分散和音をまばらにする
    if (this.mood === 0 || this.step % 2 === 0) this.piano(note, time, this.step === 0 ? 0.11 : 0.075, 1.8);
    if (this.mood === 0 && (this.step === 0 || this.step === 4)) {
      const melody = this.endingScore ? ENDING_MELODY : MELODY;
      this.piano(melody[(this.bar * 2 + this.step / 4) % melody.length], time + 0.01, 0.09, 2.4);
    }
  }

  private retunePad(next: Chord, time: number): void {
    if (!this.pad) return;
    const notes = [next.tones[0] - 12, next.tones[1] - 12, next.tones[2] - 12, next.tones[0] - 12];
    this.pad.oscs.forEach((osc, i) => osc.frequency.setTargetAtTime(midi(notes[i]) * (i === 3 ? 1.004 : 1), time, 0.4));
  }

  private piano(note: number, time: number, peak: number, length: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.echo) return;
    const freq = midi(note);
    const gain = ctx.createGain();
    this.envelope(gain, time, peak, length, 0.004);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(5000, freq * 6), time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(300, freq * 1.5), time + length);
    filter.connect(gain).connect(this.echo);
    for (const [type, mult, level] of [['sine', 1, 1], ['triangle', 2, 0.25], ['sine', 3, 0.08]] as const) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq * mult, time);
      g.gain.value = level;
      osc.connect(g).connect(filter);
      osc.start(time);
      osc.stop(time + length + 0.05);
    }
  }

  /** タイトル表示:分散和音を止め、和音を重ねて静かに盛り上げる */
  private swell(time: number): void {
    const notes = [45, 57, 64, 71, 72, 76];
    notes.forEach((note, i) => this.piano(note, time + i * 0.14, i === 0 ? 0.16 : 0.08, 5.5));
    [81, 84, 88].forEach((note, i) => this.piano(note, time + 1.1 + i * 0.32, 0.045, 3.5));
  }

  private noiseBurst(ctx: AudioContext, time: number, length: number, type: BiquadFilterType, freq: number, peak: number): void {
    if (!this.noise || !this.sfx) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    this.envelope(gain, time, peak, length, 0.01);
    src.connect(filter).connect(gain).connect(this.sfx);
    src.start(time);
    src.stop(time + length + 0.05);
  }

  private tone(ctx: AudioContext, type: OscillatorType, from: number, to: number, time: number, peak: number, length: number): void {
    if (!this.sfx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, time);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, time + length * 0.8);
    this.envelope(gain, time, peak, length);
    osc.connect(gain).connect(this.sfx);
    osc.start(time);
    osc.stop(time + length + 0.05);
  }

  /** 重い扉が閉まる、控えめな音 */
  private sealDoor(ctx: AudioContext, t: number): void {
    this.noiseBurst(ctx, t, 1.1, 'lowpass', 260, 0.5);
    this.tone(ctx, 'sine', 70, 34, t, 0.7, 1.0);
    this.tone(ctx, 'triangle', 196, 190, t + 0.18, 0.12, 0.5);
    this.tone(ctx, 'triangle', 294, 288, t + 0.2, 0.07, 0.45);
  }

  /** 通信が途絶えるノイズ(激しくしない) */
  private signalLost(ctx: AudioContext, t: number): void {
    [0, 0.09, 0.2, 0.34].forEach((offset, i) => this.noiseBurst(ctx, t + offset, 0.08, 'bandpass', 2400 - i * 400, 0.16 - i * 0.03));
    this.tone(ctx, 'sine', 880, 110, t + 0.1, 0.08, 0.7);
  }

  /** システム接続の音 */
  private connectBeep(ctx: AudioContext, t: number): void {
    this.tone(ctx, 'triangle', 880, 880, t, 0.09, 0.09);
    this.tone(ctx, 'triangle', 1320, 1320, t + 0.11, 0.08, 0.12);
  }

  /** タイトル表示の音 */
  private titleChime(ctx: AudioContext, t: number): void {
    this.tone(ctx, 'sine', 1760, 1760, t, 0.08, 1.8);
    this.tone(ctx, 'sine', 2637, 2637, t + 0.06, 0.04, 1.6);
    this.noiseBurst(ctx, t, 0.6, 'highpass', 6000, 0.05);
  }
}

// オープニングの画面だけが使う
export const storyAudio = new StoryAudioEngine();
