import { chanceFrom, gunshot, high, level, low } from "../../deck/src/fine/voices.ts";

/** What is heard in the harbour, and how far off (harbour/timetable.ts). */
export interface Heard { at: number; kind: "hail" | "pipe" | "bell" | "gun" | "capstan" | "canvas"; strokes?: number; far: number }

/**
 * The cabin's sounds, made in the browser from noise and tones, nothing recorded: water along her side, her timbers
 * working, the pumps going forward if she is leaking, the pen, and in harbour the yard's hammers a long way off.
 */
const LEVEL = 1.5;

export class CabinSound {
  private ctx: AudioContext | null = null;
  private out!: GainNode;
  private noise!: AudioBuffer;
  private pen!: GainNode;
  private bed: { stop(): void }[] = [];
  private timer = 0;
  muted = false;

  start(): void {
    if (this.ctx) { void this.ctx.resume(); return; }
    const c = (this.ctx = new AudioContext());
    this.out = c.createGain();
    this.out.gain.value = this.muted ? 0 : LEVEL;
    // A small wooden room: short, dull echoes.
    const room = c.createConvolver(), ir = c.createBuffer(2, c.sampleRate * 0.5, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let l = 0; for (let i = 0; i < d.length; i++) { l += (Math.random() * 2 - 1 - l) * 0.35; d[i] = l * Math.exp(-i / (c.sampleRate * 0.07)); } }
    room.buffer = ir;
    const wet = c.createGain(); wet.gain.value = 0.5;
    this.out.connect(c.destination); this.out.connect(room).connect(wet).connect(c.destination);
    this.noise = c.createBuffer(1, c.sampleRate * 4, c.sampleRate);
    const n = this.noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    const src = this.loop(), hp = this.filter("bandpass", 3400, 0.8), hp2 = this.filter("highpass", 1700, 0.5);
    this.pen = c.createGain(); this.pen.gain.value = 0;
    src.connect(hp).connect(hp2).connect(this.pen).connect(this.out);
  }
  private loop(rate = 1): AudioBufferSourceNode { const s = this.ctx!.createBufferSource(); s.buffer = this.noise; s.loop = true; s.playbackRate.value = rate; s.start(0, Math.random() * 3); return s; }
  private filter(type: BiquadFilterType, f: number, q: number): BiquadFilterNode { const b = this.ctx!.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }

  mute(on: boolean): void { this.muted = on; if (this.ctx) this.out.gain.setTargetAtTime(on ? 0 : LEVEL, this.ctx.currentTime, 0.05); }

  /** Where he is: at sea with or without the pumps, or in harbour by day. */
  place(p: { day: boolean; pumps: boolean }): void {
    if (!this.ctx) return;
    for (const b of this.bed) b.stop();
    this.bed = [];
    window.clearInterval(this.timer);
    const c = this.ctx, bed = (f: number, level: number, wave: number, depth: number) => {
      const s = this.loop(0.6 + Math.random() * 0.3), lp = this.filter("lowpass", f, 0.4), g = c.createGain(), l = c.createOscillator(), lg = c.createGain();
      g.gain.value = 0; g.gain.setTargetAtTime(level, c.currentTime, 1.2);
      l.frequency.value = wave; lg.gain.value = level * depth; l.connect(lg).connect(g.gain); l.start();
      s.connect(lp).connect(g).connect(this.out);
      this.bed.push({ stop: () => { g.gain.setTargetAtTime(0, c.currentTime, 0.5); s.stop(c.currentTime + 3); l.stop(c.currentTime + 3); } });
    };
    if (p.day) { bed(260, 0.085, 0.21, 0.5); bed(900, 0.013, 0.33, 0.8); }
    else { bed(190, 0.16, 0.137, 0.45); bed(620, 0.030, 0.196, 0.85); bed(1800, 0.0045, 0.27, 0.9); }
    let k = 0;
    this.timer = window.setInterval(() => {
      if (!this.ctx || this.muted) return;
      k++;
      if (!p.day && Math.random() < 0.20) this.creak(0.5 + Math.random());
      // The brake pump forward: two men's stroke, down and up, heard through three bulkheads.
      if (p.pumps) { if (k % 3 === 0) this.knock(92, 0.050, 0.13); if (k % 3 === 1) this.knock(140, 0.022, 0.08); }
      if (p.day && k % 24 < 9 && k % 2 === 0) this.knock(520 + 30 * Math.random(), 0.0075, 0.05);
    }, 520);
  }

  /** The inn: the fire, a clock on the stairs, the taproom through the floor, the wind and the water beyond the glass, and gulls. */
  inn(): void {
    if (!this.ctx) return;
    this.place({ day: true, pumps: false });
    window.clearInterval(this.timer);
    const c = this.ctx, r = chanceFrom(5), rate = c.sampleRate, crack = c.createBuffer(1, Math.round(rate * 0.03), rate);
    // A twig's snap: a very short breath of noise, thin and dry.
    { const d = crack.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (r() * 2 - 1) * Math.exp(-i / rate / 0.0022); high(d, 900, rate); level(d, 0.9, rate); }
    // The room below: talk with no words in it, each voice rising and falling some four times a second.
    const hum = this.loop(0.5), f = this.filter("bandpass", 310, 1.4), f2 = this.filter("lowpass", 520, 0.6), g = c.createGain(), talk = c.createGain();
    g.gain.value = 0.010; talk.gain.value = 0.35; hum.connect(f).connect(f2).connect(talk).connect(g).connect(this.out);
    const stirs = [3.1, 4.3, 0.23].map((hz, i) => { const o = c.createOscillator(), a = c.createGain(); o.frequency.value = hz; a.gain.value = i === 2 ? 0.3 : 0.22; o.connect(a).connect(talk.gain); o.start(); return o; });
    this.bed.push({ stop: () => { g.gain.setTargetAtTime(0, c.currentTime, 0.4); for (const o of [hum, ...stirs]) o.stop(c.currentTime + 2); } });
    let k = 0;
    this.timer = window.setInterval(() => {
      if (!this.ctx || this.muted) return;
      k++;
      for (let n = r() < 0.14 ? 1 + Math.floor(r() * 5) : 0; n > 0; n--) this.play(crack, 0.010 + 0.03 * r() ** 3, r() * 0.45, 0.7 + 0.8 * r());
      if (k % 2 === 0) { const tick = k % 4 === 0; this.knock(tick ? 1750 : 1420, 0.0028, 0.014); }
      if (r() < 0.012) this.gull(0.0045 + 0.004 * r());
    }, 500);
  }
  private play(b: AudioBuffer, gain: number, late = 0, rate = 1, to: AudioNode = this.out): void {
    const c = this.ctx!, s = c.createBufferSource(), g = c.createGain();
    s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g).connect(to); s.start(c.currentTime + late);
  }
  /** Gulls a good way off, through glass: three or four falling cries. */
  private gull(loud: number): void {
    const c = this.ctx!, many = 2 + Math.floor(Math.random() * 3), f0 = 1250 + 350 * Math.random(), lp = this.filter("lowpass", 2600, 0.5);
    lp.connect(this.out);
    for (let i = 0; i < many; i++) {
      const t = c.currentTime + 0.05 + i * (0.42 + 0.1 * Math.random()), o = c.createOscillator(), g = c.createGain(), long = 0.30 + 0.12 * Math.random();
      o.type = "triangle"; o.frequency.setValueAtTime(f0 * 0.8, t); o.frequency.linearRampToValueAtTime(f0 * 1.25, t + long * 0.25); o.frequency.exponentialRampToValueAtTime(f0 * 0.72, t + long);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud * (1 - i * 0.15), t + long * 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + long);
      o.connect(g).connect(lp); o.start(t); o.stop(t + long + 0.05);
    }
  }
  /** Something in the harbour, by its kind: a bell's strokes in pairs, the sunset gun, a pipe, the capstan's pawls, canvas, a hail with no words. */
  heard(h: Heard): void {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, rate = c.sampleRate, r = chanceFrom(Math.round(h.at * 10) + 3), loud = Math.min(1, 300 / h.far);
    if (h.kind === "gun") { const x = gunshot(rate, h.far, r), b = c.createBuffer(1, x.length, rate); b.getChannelData(0).set(x); this.play(b, 0.30 * loud); return; }
    if (h.kind === "bell") {
      const n = Math.round(rate * 1.6), x = new Float32Array(n), b = c.createBuffer(1, n, rate);
      for (const [m, d, a] of [[1, 0.7, 1], [2.0, 0.5, 0.55], [2.74, 0.32, 0.45], [5.4, 0.12, 0.25]] as const) for (let i = 0; i < n; i++) x[i] = x[i]! + a * Math.sin((2 * Math.PI * 880 * m * i) / rate) * Math.exp(-i / rate / d);
      b.getChannelData(0).set(level(low(x, 3200, rate), 0.8, rate));
      for (let i = 0; i < (h.strokes ?? 1); i++) this.play(b, 0.016 * loud, Math.floor(i / 2) * 1.35 + (i % 2) * 0.36);
      return;
    }
    const tone = (from: number, to: number, late: number, long: number, gain: number, type: OscillatorType = "sine", dull = 3000) => { const t = c.currentTime + late, o = c.createOscillator(), g = c.createGain(), f = this.filter("lowpass", dull, 0.8); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.linearRampToValueAtTime(to, t + long * 0.6); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain * loud, t + long * 0.2); g.gain.linearRampToValueAtTime(0, t + long); o.connect(f).connect(g).connect(this.out); o.start(t); o.stop(t + long + 0.05); };
    if (h.kind === "pipe") { tone(2300, 2350, 0, 0.7, 0.006); tone(2350, 3100, 0.7, 0.35, 0.006); tone(3100, 2250, 1.05, 1.1, 0.006); }
    else if (h.kind === "hail") { const f = 170 + 60 * r(); tone(f, f * 1.25, 0, 0.45, 0.060, "sawtooth", 850); tone(f * 1.2, f * 0.9, 0.5, 0.7, 0.060, "sawtooth", 850); }
    else if (h.kind === "capstan") for (let i = 0; i < 14; i++) window.setTimeout(() => this.knock(1150 + 90 * r(), 0.028 * loud, 0.03), i * 260 + r() * 40);
    else { const x = new Float32Array(Math.round(rate * 0.8)); let e = 0; for (let i = 0; i < x.length; i++) { const t = i / rate; e = Math.max(0, Math.sin(2 * Math.PI * 5.5 * t)) ** 3 * Math.exp(-t / 0.35); x[i] = (r() * 2 - 1) * e; } const b = c.createBuffer(1, x.length, rate); b.getChannelData(0).set(level(low(x, 700, rate, 2), 0.8, rate)); this.play(b, 0.24 * loud); }
  }

  private creak(size: number): void {
    const c = this.ctx!, t = c.currentTime + Math.random() * 0.4, o = c.createOscillator(), f = this.filter("bandpass", 420 + 500 * Math.random(), 7), f2 = this.filter("lowpass", 1500, 0.5), g = c.createGain(), long = 0.35 + 0.7 * Math.random();
    // Wood on wood sticks and slips: a slow saw whose rate wanders, ringing in a plank.
    o.type = "sawtooth"; o.frequency.setValueAtTime(26 + 22 * Math.random(), t); o.frequency.linearRampToValueAtTime(20 + 40 * Math.random(), t + long);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.030 * size, t + long * 0.3); g.gain.exponentialRampToValueAtTime(0.0004, t + long);
    o.connect(f).connect(f2).connect(g).connect(this.out); o.start(t); o.stop(t + long + 0.05);
  }
  /** A dull blow on wood or iron. */
  knock(f0: number, level: number, long: number): void {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + 0.01, o = c.createOscillator(), g = c.createGain(), s = this.loop(), sf = this.filter("lowpass", f0 * 5, 0.7), sg = c.createGain();
    g.gain.value = 0; sg.gain.value = 0;
    o.frequency.setValueAtTime(f0 * 1.3, t); o.frequency.exponentialRampToValueAtTime(f0, t + long);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    sg.gain.setValueAtTime(level * 0.7, t); sg.gain.exponentialRampToValueAtTime(0.0001, t + long * 0.4);
    o.connect(g).connect(this.out); s.connect(sf).connect(sg).connect(this.out); o.start(t); o.stop(t + long + 0.05); s.stop(t + long + 0.05);
  }
  /** Paper moved, wax hissing: a breath of shaped noise. */
  rustle(level = 0.05, f = 2600, long = 0.4): void {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime, s = this.loop(), b = this.filter("bandpass", f, 0.6), g = c.createGain();
    g.gain.setValueAtTime(0, t);
    for (let k = 1; k <= 6; k++) g.gain.linearRampToValueAtTime(level * (0.25 + 0.75 * Math.random()) * (1 - k / 7), t + (long * k) / 6);
    g.gain.linearRampToValueAtTime(0, t + long * 1.1);
    s.connect(b).connect(g).connect(this.out); s.stop(t + long * 1.2);
  }
  /** The nib: on the paper and how hard, or off it. */
  nib(down: boolean, press = 1): void { if (this.ctx) this.pen.gain.setTargetAtTime(down ? 0.010 * (0.5 + press) : 0, this.ctx.currentTime, 0.012); }
}
