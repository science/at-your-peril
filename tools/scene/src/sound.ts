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
