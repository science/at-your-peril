/**
 * The new view's sound (docs/design/the-naval-view.md, "The sound"): the voices of voices.ts, each at its own place round the captain, and
 * turning about him as he turns his head. It answers the same calls as today's (../sound.ts) and follows the same frame: the wind over the
 * deck, her way, her roll and pitch, the guns and the fall of shot. It begins with a key or a press, and F9 silences it.
 */
import { bellsAt, soundDelay, type Heard, type Sounds } from "../sound.ts";
import { fraySounds, heardOf, Sparing, type FrayKind } from "../fray-sound.ts";
import * as v from "./voices.ts";

/** Forward, to starboard and up from him (m, her own axes). */
type At = readonly [number, number, number];
/** The ropes the wind sings in: how thick (m), where they stand, and how much of the whole each is. */
const ROPES: readonly (readonly [number, At, number])[] = [[0.042, [4, -4, 4], 1], [0.038, [4, 4, 4], 1], [0.030, [12, -3, 7], 0.8], [0.024, [13, 3, 8], 0.8], [0.019, [2, 2, 9], 0.6], [0.013, [6, -2, 6], 0.42], [0.008, [-4, 1, 5], 0.20]];

export class FineSound implements Sounds {
  muted = false;
  private ctx: AudioContext | null = null; private out!: GainNode; private room!: BiquadFilterNode;
  private bed: { air: GainNode; airF: BiquadFilterNode; side: GainNode[]; hiss: GainNode; hum: { f: BiquadFilterNode; g: GainNode; thick: number; part: number; seed: number }[] } | null = null;
  private readonly bank = new Map<string, AudioBuffer[]>(); private readonly chance = v.chanceFrom(1796);
  private was = { t: -1, wall: 0, pitch: 0, fell: 0, roll: 0 }; private due = { creak: 0, crest: 0, clap: 0, knock: 0 }; private yaw = 0; private busy = 0;

  start(): void {
    if (this.ctx) { if (this.ctx.state === "suspended") void this.ctx.resume(); return; }
    const c = new AudioContext(); this.ctx = c;
    // Everything goes by one door, which gives way before it can hurt: a broadside is loud, and not louder than the machine can say.
    const press = c.createDynamicsCompressor(); press.threshold.value = -9; press.knee.value = 6; press.ratio.value = 10; press.attack.value = 0.002; press.release.value = 0.25;
    this.out = c.createGain(); this.out.gain.value = 0; this.out.gain.setTargetAtTime(this.muted ? 0 : 0.8, c.currentTime, 0.5); this.room = c.createBiquadFilter(); this.room.type = "lowpass"; this.room.frequency.value = 18000;
    this.room.connect(press); press.connect(this.out); this.out.connect(c.destination);
    const r = this.chance, loop = (kind: "white" | "pink" | "brown", long: number): AudioNode => { const n = Math.round(c.sampleRate * long), b = c.createBuffer(1, n, c.sampleRate); b.copyToChannel(v.noise(n, r, kind) as Float32Array<ArrayBuffer>, 0); const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s; };
    const through = (from: AudioNode, type: BiquadFilterType, hz: number, q: number) => { const f = c.createBiquadFilter(), g = c.createGain(); f.type = type; f.frequency.value = hz; f.Q.value = q; g.gain.value = 0; from.connect(f); f.connect(g); return { f, g }; };
    // Loops of lengths that do not fit one another, so that they are never twice alike together.
    const pink = loop("pink", 7.3), pink2 = loop("pink", 9.1), white = loop("white", 5.7), air = through(pink, "lowpass", 500, 0.4); air.g.connect(this.room);
    const side = [pink, pink2].map((p, i) => { const s = through(p, "bandpass", i ? 520 : 610, 0.35); s.g.connect(this.place([1, i ? 5 : -5, -3])); return s.g; }), hiss = through(white, "highpass", 2600, 0.4); hiss.g.connect(this.place([-9, 0, -3]));
    const hum = ROPES.map(([thick, at, part], i) => { const s = through(i % 2 ? pink : pink2, "bandpass", 100, 11); s.g.connect(this.place(at)); return { f: s.f, g: s.g, thick, part, seed: i * 1.7 + 0.4 }; });
    this.bed = { air: air.g, airF: air.f, side, hiss: hiss.g, hum };
    // The rest of the voices are made a few at a time, so that the picture does not stop for them.
    const make: [string, () => Float32Array][] = [...[0, 1, 2].flatMap((): [string, () => Float32Array][] => [["gun0", () => v.gunshot(c.sampleRate, 15, r)], ["crest", () => v.breaking(c.sampleRate, 0, r)], ["bow", () => v.breaking(c.sampleRate, 1, r)], ["creak", () => v.creak(c.sampleRate, r)], ["gun2", () => v.gunshot(c.sampleRate, 350, r)], ["creak", () => v.creak(c.sampleRate, r)], ["clap", () => v.clap(c.sampleRate, r)], ["gun1", () => v.gunshot(c.sampleRate, 120, r)], ["knock", () => v.knock(c.sampleRate, r)], ["passing", () => v.passing(c.sampleRate, r)], ["crash", () => v.crash(c.sampleRate, r)], ["clap", () => v.clap(c.sampleRate, r)], ["creak", () => v.creak(c.sampleRate, r)], ["gun3", () => v.gunshot(c.sampleRate, 1100, r)], ["gun4", () => v.gunshot(c.sampleRate, 3000, r)]]), ["bell", () => v.bell(c.sampleRate)]];
    const next = () => { const m = make.shift(); if (!m) return; const x = m[1](), b = c.createBuffer(1, x.length, c.sampleRate); b.copyToChannel(x as Float32Array<ArrayBuffer>, 0); this.bank.set(m[0], [...(this.bank.get(m[0]) ?? []), b]); setTimeout(next, 12); }; next();
  }

  /** A place about him, for a sound to come from. */
  private place(at: At): PannerNode { const p = this.ctx!.createPanner(); p.panningModel = "HRTF"; p.distanceModel = "linear"; p.rolloffFactor = 0; p.positionX.value = at[1]; p.positionY.value = at[2]; p.positionZ.value = -at[0]; p.connect(this.room); return p; }

  /** One of a voice's makings, once: how loud, from where, how long from now, at what pitch, and what the air has left of it. */
  private once(name: string, loud: number, at: At, late = 0, pitch = 1, hz = 0): void {
    const c = this.ctx, all = this.bank.get(name); if (!c || !all || this.busy > 48 || loud < 0.002) return;
    const s = c.createBufferSource(), g = c.createGain(), p = this.place(at); s.buffer = all[Math.floor(this.chance() * all.length)]!; s.playbackRate.value = pitch; g.gain.value = loud;
    if (hz) { const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = hz; s.connect(f); f.connect(g); } else s.connect(g);
    g.connect(p); this.busy++; s.onended = () => { this.busy--; p.disconnect(); }; s.start(c.currentTime + late);
  }

  setMuted(m: boolean): void { this.muted = m; if (this.ctx) this.out.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.1); }

  update(o: Heard): void {
    const c = this.ctx, b = this.bed; if (!c || !b) return;
    const now = c.currentTime, w = this.was, dt = Math.min(0.25, Math.max(0, o.wall - w.wall)), r = this.chance, still = o.running ? 1 : 0.45, l = v.layers(o.wind, o.speed, o.waveHeight), a = ((o.yaw ?? 0) * Math.PI) / 180;
    this.yaw = a; const ear = c.listener; if (ear.forwardX) { ear.forwardX.setTargetAtTime(Math.sin(a), now, 0.05); ear.forwardY.value = 0; ear.forwardZ.setTargetAtTime(-Math.cos(a), now, 0.05); }
    this.room.frequency.setTargetAtTime(o.below ? 420 : 18000, now, 0.3);
    // The wind comes in gusts of all lengths, and every rope feels its own.
    const gust = (s: number) => 1 + 0.16 * Math.sin(o.wall * 0.31 + s) + 0.11 * Math.sin(o.wall * 0.83 + s * 2.3) + 0.07 * Math.sin(o.wall * 2.1 + s * 4.1);
    b.air.gain.setTargetAtTime(0.14 * l.air * gust(0) ** 2, now, 0.25); b.airF.frequency.setTargetAtTime(170 + 42 * o.wind * gust(0), now, 0.25);
    for (const h of b.hum) { const u = o.wind * gust(h.seed); h.f.frequency.setTargetAtTime(Math.max(25, v.sings(u, h.thick)), now, 0.18); h.g.gain.setTargetAtTime(0.34 * h.part * l.hum * gust(h.seed) ** 3, now, 0.18); }
    // The sea along her sides, swelling as each wave goes by: first at one side and then at the other.
    const wave = (k: number) => 0.62 + 0.38 * Math.sin((2 * Math.PI * o.wall) / Math.max(3, o.period) + k) * (0.8 + 0.2 * Math.sin(o.wall * 0.37 + k)); b.side.forEach((g, i) => g.gain.setTargetAtTime(0.17 * l.side * wave(i * 2.1) * still, now, 0.3)); b.hiss.gain.setTargetAtTime(0.016 * l.hiss * wave(1) * still, now, 0.3);
    if (o.running && dt > 0) {
      // The bow goes down into a sea: the lowest point of her pitch is where it is thrown off.
      const pitch = o.pitch ?? 0, fell = pitch < w.pitch ? w.fell + (w.pitch - pitch) : 0; if (w.fell > 0.9 && fell === 0 && o.speed > 1) this.once("bow", Math.min(0.26, 0.028 * w.fell * Math.sqrt(o.speed)), [16, r() < 0.5 ? -3 : 3, -2], 0, 0.85 + 0.3 * r()); w.pitch = pitch; w.fell = fell;
      // Her timbers work as she rolls, most when she rolls fastest; and more is heard of them below.
      const rate = Math.abs(o.roll - w.roll) / dt; if (o.wall > this.due.creak && rate > 0.5) { this.once("creak", (0.03 + 0.05 * r()) * Math.min(1.5, rate / 2.5) * (o.below ? 5 : 1), [-6 + 18 * r(), -4 + 8 * r(), o.below ? 1 : -1], 0, 0.75 + 0.5 * r()); this.due.creak = o.wall + 0.5 + 5 * r() / Math.min(2, rate); }
      if (o.wall > this.due.knock) { if (this.due.knock) this.once("knock", 0.02 + 0.03 * r(), [-3 + 14 * r(), -3 + 6 * r(), 3 + 7 * r()], 0, 0.8 + 0.5 * r()); this.due.knock = o.wall + 1.5 + 7 * r(); }
      const many = v.crests(o.force ?? 4); if (many > 0 && o.wall > this.due.crest) { const b_ = r() * 2 * Math.PI, d = 12 + 60 * r(); this.once("crest", 0.16 * v.carry(d), [Math.cos(b_) * d, Math.sin(b_) * d, -4], 0, 0.8 + 0.45 * r(), v.airOf(d * 2)); this.due.crest = o.wall - Math.log(1 - 0.98 * r()) / many; }
      // Canvas shaking: no beat to it, but claps that crowd and thin as the wind takes hold and lets go.
      if (o.flogging && o.wall > this.due.clap) { const hard = 0.35 + 0.65 * r(); this.once("clap", 0.22 * hard * Math.min(1.3, 0.4 + o.wind / 12), [5 + 4 * r(), -3 + 6 * r(), 9], 0, 0.75 + 0.5 * r()); this.due.clap = o.wall + (0.09 + 0.42 * r() ** 1.6) / (0.6 + 0.4 * gust(5)); }
      if (w.t >= 0) { const n = bellsAt(w.t, o.t); if (n) this.bell(n); }
    }
    w.roll = o.roll; w.t = o.t; w.wall = o.wall;
  }

  /** The frame's shot tells of one gun for a whole side: the new view finds each (fired.ts) and calls `fired`. */
  gun(): void {}
  fired(distance: number, at: { ahead: number; right: number }, rate = 1, loud = 1): void {
    const band = distance < 60 ? 0 : distance < 220 ? 1 : distance < 650 ? 2 : distance < 1900 ? 3 : 4;
    // Guns of a side are never fired quite together.
    this.once(`gun${band}`, loud * Math.min(1.7, 3.2 * v.carry(distance)), [at.ahead, at.right, 0], soundDelay(distance) / Math.max(1, rate) + 0.22 * this.chance(), 0.88 + 0.26 * this.chance(), v.airOf(distance));
  }
  private readonly sparing = new Sparing();
  /** The noise of a fight on deck: its voices are made the first times each is wanted, as most days have none. */
  fray(kind: FrayKind, distance: number, at: { ahead: number; right: number }, rate: number): void {
    const c = this.ctx; if (!c || !this.sparing.may(kind, c.currentTime)) return;
    const all = this.bank.get(kind) ?? []; if (all.length < (kind === "shout" ? 2 : 3)) { const x = fraySounds[kind](c.sampleRate, this.chance), b = c.createBuffer(1, x.length, c.sampleRate); b.copyToChannel(x as Float32Array<ArrayBuffer>, 0); this.bank.set(kind, [...all, b]); }
    const h = heardOf(kind, distance, rate); this.once(kind, h.loud, [at.ahead, at.right, 0], h.late, 0.9 + 0.2 * this.chance(), h.hz);
  }
  /** A ball going by, `late` seconds from now. */
  passed(at: { ahead: number; right: number }, late: number): void { this.once("passing", 0.75 * Math.min(1, 7 / Math.max(3, Math.hypot(at.ahead, at.right, 2))), [at.ahead, at.right, 2], Math.max(0, late - 0.30) + 0.25 * this.chance(), 0.85 + 0.3 * this.chance()); }
  /** Shot falling (m from him, her own axes): into the sea, or into a ship. */
  fall(kind: string, ahead: number, right: number): void { const d = Math.hypot(ahead, right), hit = kind === "strike" || kind === "earth"; this.once(hit ? "crash" : "crest", (hit ? 0.8 * v.carry(d) : 0.5 * v.carry(d) ** 2), [ahead, right, -2], soundDelay(d), hit ? 0.85 + 0.3 * this.chance() : 1.3 + 0.4 * this.chance(), v.airOf(d)); }

  bell(count: number): void { let t = 0.1; for (let i = 0; i < count; i++) { this.once("bell", 0.26, [5, 0, 1], t); t += i % 2 === 0 ? 0.42 : 1.25; } }

  /** What it is giving out, for the measures: a stream that can be kept. */
  tap(): MediaStream { const d = this.ctx!.createMediaStreamDestination(); this.out.connect(d); return d.stream; }
}
