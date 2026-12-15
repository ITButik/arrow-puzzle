// Sound effects and calm city music, all made with the Web Audio API.
// Nothing is downloaded and there are no audio files, so it works offline and keeps the app small.
import type { CityMusic } from './cities';

type Ctx = AudioContext;

class AudioEngine {
  private ctx: Ctx | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private echoIn: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  soundOn = true;
  musicOn = true;

  // Music state
  private music: CityMusic | null = null;
  private timer = 0;
  private nextTime = 0;
  private step = 0;
  private melodyIndex = 3;
  private lastTick = 0;

  /** Must be called from a user gesture (tap) the first time: browsers only allow sound after a tap. */
  unlock(): void {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      this.ctx = ctx;
      const master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.value = 0.8;
      this.sfxBus.connect(master);
      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = this.musicOn ? 0.32 : 0;
      this.musicBus.connect(master);
      // Soft echo for the music.
      const delay = ctx.createDelay(1);
      delay.delayTime.value = 0.36;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.32;
      const wet = ctx.createGain();
      wet.gain.value = 0.35;
      this.echoIn = ctx.createGain();
      this.echoIn.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay);
      delay.connect(wet);
      wet.connect(this.musicBus);
      // White noise for whooshes.
      const len = Math.floor(ctx.sampleRate * 0.6);
      this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    if (this.music && this.musicOn && !this.timer) this.startScheduler();
  }

  /** Pause all sound (app in background). */
  suspend(): void {
    this.stopScheduler();
    if (this.ctx && this.ctx.state === 'running') void this.ctx.suspend();
  }

  resume(): void {
    if (!this.ctx) return;
    void this.ctx.resume();
    if (this.music && this.musicOn) this.startScheduler();
  }

  setSound(on: boolean): void {
    this.soundOn = on;
  }

  setMusic(on: boolean): void {
    this.musicOn = on;
    if (this.musicBus && this.ctx) this.musicBus.gain.setTargetAtTime(on ? 0.32 : 0, this.ctx.currentTime, 0.2);
    if (on && this.music) this.startScheduler();
    if (!on) this.stopScheduler();
  }

  /** Start (or switch to) a city's music loop. */
  playMusic(music: CityMusic): void {
    if (this.music === music) return;
    this.music = music;
    this.step = 0;
    this.melodyIndex = 3;
    if (this.ctx && this.musicOn) {
      this.stopScheduler();
      this.startScheduler();
    }
  }

  private startScheduler(): void {
    if (!this.ctx || this.timer) return;
    this.nextTime = this.ctx.currentTime + 0.1;
    this.timer = window.setInterval(() => this.schedule(), 60);
  }

  private stopScheduler(): void {
    window.clearInterval(this.timer);
    this.timer = 0;
  }

  private schedule(): void {
    const ctx = this.ctx;
    const m = this.music;
    if (!ctx || !m || !this.musicBus) return;
    const eighth = 60 / m.bpm / 2;
    while (this.nextTime < ctx.currentTime + 0.25) {
      const t = this.nextTime;
      const s = this.step;
      // Drone pattern like a tanpura: low fifth, root, root, low root — one note per beat.
      if (s % 2 === 0) {
        const beat = (s / 2) % 4;
        const f = beat === 0 ? m.root * 0.75 : beat === 3 ? m.root / 2 : m.root;
        this.pluck(f, t, 2.6, 0.11, 'triangle', this.musicBus, 900);
      }
      // A gentle melody that wanders around the scale, with breathing rests.
      const phrasePos = s % 32;
      const resting = phrasePos >= 26;
      const chance = s % 4 === 0 ? 0.75 : s % 2 === 0 ? 0.4 : 0.18;
      if (!resting && Math.random() < chance) {
        const moves = [-2, -1, -1, 1, 1, 2, 0];
        this.melodyIndex += moves[Math.floor(Math.random() * moves.length)];
        if (phrasePos >= 22) this.melodyIndex += this.melodyIndex > 2 ? -1 : 1; // drift home
        this.melodyIndex = Math.max(0, Math.min(m.scale.length - 1, this.melodyIndex));
        const f = m.root * 2 * Math.pow(2, m.scale[this.melodyIndex] / 12);
        this.pluck(f, t, 1.1, 0.13, 'sine', this.musicBus, 2600, true);
      }
      this.nextTime += eighth;
      this.step++;
    }
  }

  private pluck(freq: number, t: number, decay: number, vol: number, type: OscillatorType, bus: AudioNode, cutoff: number, echo = false): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.value = freq * 2.01;
    const g2 = ctx.createGain();
    g2.gain.value = 0.25;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    osc.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(g);
    g.connect(bus);
    if (echo && this.echoIn) g.connect(this.echoIn);
    osc.start(t);
    osc2.start(t);
    osc.stop(t + decay + 0.05);
    osc2.stop(t + decay + 0.05);
  }

  // ---------- Sound effects ----------

  private ready(): Ctx | null {
    if (!this.soundOn || !this.ctx || !this.sfxBus || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  private tone(freq: number, endFreq: number, dur: number, vol: number, type: OscillatorType = 'sine', delay = 0): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.sfxBus!);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private sweep(from: number, to: number, dur: number, vol: number): void {
    const ctx = this.ready();
    if (!ctx || !this.noise) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(from, t);
    bp.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxBus!);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  /** Kite released. Combos make the whoosh brighter. */
  whoosh(combo = 0): void {
    const lift = 1 + Math.min(combo, 10) * 0.08;
    this.sweep(450 * lift, 2600 * lift, 0.34, 0.5);
  }

  bump(): void {
    this.tone(150, 55, 0.2, 0.55, 'sine');
    this.tone(320, 200, 0.06, 0.15, 'square');
  }

  heartLost(): void {
    this.tone(520, 500, 0.12, 0.16, 'triangle', 0.08);
    this.tone(390, 370, 0.2, 0.16, 'triangle', 0.2);
  }

  click(): void {
    this.tone(880, 760, 0.05, 0.12, 'sine');
  }

  star(i: number): void {
    const f = 880 * Math.pow(2, (i * 4) / 12);
    this.tone(f, f, 0.6, 0.22, 'sine');
    this.tone(f * 2.76, f * 2.76, 0.25, 0.05, 'sine');
  }

  coinTick(): void {
    const now = performance.now();
    if (now - this.lastTick < 60) return;
    this.lastTick = now;
    this.tone(1568, 2093, 0.05, 0.07, 'triangle');
  }

  combo(n: number): void {
    const f = 660 * Math.pow(2, Math.min(n, 12) / 12);
    this.tone(f, f * 1.5, 0.15, 0.12, 'triangle');
  }

  win(): void {
    [0, 4, 7, 12, 16].forEach((st, i) => {
      const f = 523.25 * Math.pow(2, st / 12);
      this.tone(f, f, 0.5, 0.17, 'triangle', i * 0.09);
    });
  }

  fail(): void {
    [7, 3, 0].forEach((st, i) => {
      const f = 392 * Math.pow(2, st / 12);
      this.tone(f, f * 0.98, 0.3, 0.15, 'triangle', i * 0.16);
    });
  }

  hint(): void {
    [1320, 1760, 2217].forEach((f, i) => this.tone(f, f, 0.35, 0.08, 'sine', i * 0.06));
  }

  undo(): void {
    this.sweep(2400, 500, 0.3, 0.35);
  }

  /** Firecracker kite: a quick crackle of pops. */
  firecracker(): void {
    this.sweep(2200, 300, 0.25, 0.5);
    for (let i = 0; i < 6; i++) this.tone(900 + Math.random() * 900, 200, 0.06, 0.16, 'square', 0.05 + i * 0.045 + Math.random() * 0.02);
  }

  firework(): void {
    this.sweep(300, 120, 0.5, 0.25);
  }
}

export const audio = new AudioEngine();
