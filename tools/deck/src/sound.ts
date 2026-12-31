/**
 * The sounds of the deck (first-person-view.md, P10; the-deck-drawn.md): the wind in the rigging,
 * rising and whistling as it freshens; the sea along her side, louder as she goes faster; canvas
 * flogging when a sail shakes; the wood working in a seaway; guns, heard as late as sound takes to
 * cross the water; and the ship's bell struck at each turn of the half-hour glass.
 *
 * Every sound is made by the Web Audio API from noise and tones, nothing recorded. It starts only
 * when the captain first presses a key or the button (as browsers require), and F9 silences it. The
 * sums that decide how loud and when (`windLevel`, `seaLevel`, `bellsAt`, `soundDelay`) are pure and
 * tested; the noise and its scheduling is the browser's.
 */

import { fraySounds, heardOf, Sparing, type FrayKind } from "./fray-sound.ts";
import { chanceFrom } from "./fine/voices.ts";

/** Sound's speed over the sea (m/s). */
export const SOUND_SPEED = 343;

/** Seconds before a gun fired `distance` m off is heard. */
export function soundDelay(distance: number): number {
  return Math.max(0, distance) / SOUND_SPEED;
}

/** The wind's roar (0 to 1) from the wind over the deck (m/s), and the rigging's whistle, which comes in above a fresh breeze. */
export function windLevel(speed: number): { roar: number; whistle: number } {
  const roar = Math.min(1, Math.max(0, speed / 16) ** 1.3);
  const whistle = Math.min(1, Math.max(0, (speed - 9) / 9));
  return { roar, whistle };
}

/** The sea's wash along her side (0 to 1), by her speed through the water (m/s) and the waves' height (m). */
export function seaLevel(speed: number, waveHeight: number): { wash: number; hiss: number } {
  return {
    wash: Math.min(1, 0.15 + 0.12 * waveHeight + 0.08 * speed),
    hiss: Math.min(1, Math.max(0, (speed - 1) / 5) ** 1.5),
  };
}

/**
 * The bells struck when game time passes from `before` to `now` (s from the level's start): at each
 * half hour, one bell more than the last, eight at the end of a watch of four hours, and none between.
 */
export function bellsAt(before: number, now: number): number {
  if (now <= before) return 0;
  const half = 1800, k = Math.floor(now / half);
  if (k < 1 || Math.floor(before / half) === k) return 0;
  return ((k - 1) % 8) + 1;
}

/**
 * The sounds held back until they are made better, and the address that brings them all back
 * (`?sounds=all`). The flogging canvas, a beat of noise switched on and off four and a half times a
 * second, sounded to the user like a periodic chugging (UAT of the first command, 2026-12-17).
 */
export function soundsWanted(search: string): { flogging: boolean } {
  return { flogging: new URLSearchParams(search).get("sounds") === "all" };
}

/** What the sound is told of each picture; the last four are for the new view's, and `yaw` for both (fine/sound.ts). */
export interface Heard { wind: number; speed: number; waveHeight: number; period: number; flogging: boolean; t: number; running: boolean; below: boolean; wall: number; roll: number; pitch?: number; yaw?: number; force?: number }
/** What the page asks of its sounds, today's or the new view's. */
export interface Sounds { muted: boolean; start(): void; setMuted(m: boolean): void; update(o: Heard): void; gun(key: string, distance: number, rate?: number, at?: { ahead: number; right: number }, loud?: number): void; fall?(kind: string, ahead: number, right: number): void; /** The noise of a fight on deck (fray-sound.ts), so far off (m, her own axes). */ fray(kind: FrayKind, distance: number, at: { ahead: number; right: number }, rate: number): void }

/** The deck's sounds, played in the page's browser. */
export class DeckSound implements Sounds {
  constructor(private readonly wanted: { flogging: boolean } = { flogging: true }) {}
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private nodes: { roar: GainNode; whistle: GainNode; wash: GainNode; hiss: GainNode; flog: GainNode; roarF: BiquadFilterNode; whistleF: BiquadFilterNode } | null = null;
  private lastT = -1;
  private nextCreak = 0;
  muted = false;
  /** Shot already heard, by a key of where it was first seen: so each gun is heard once. */
  private heard = new Set<string>();

  /** Start the sound (in answer to a key or a press: the browser allows nothing before). */
  start(): void {
    if (this.ctx) { if (this.ctx.state === "suspended") void this.ctx.resume(); return; }
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.6;
    this.master.connect(ctx.destination);
    const noise = (brown: boolean) => {
      const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf; src.loop = true; src.start();
      return src;
    };
    const chain = (src: AudioNode, type: BiquadFilterType, freq: number, q: number) => {
      const f = ctx.createBiquadFilter();
      f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = ctx.createGain();
      g.gain.value = 0;
      src.connect(f); f.connect(g); g.connect(this.master!);
      return { f, g };
    };
    const white = noise(false), brown = noise(true);
    const roar = chain(brown, "bandpass", 500, 0.6);
    const whistle = chain(white, "bandpass", 2200, 14);
    const wash = chain(brown, "lowpass", 420, 0.7);
    const hiss = chain(white, "highpass", 2500, 0.5);
    const flog = chain(white, "bandpass", 900, 1.2);
    this.nodes = { roar: roar.g, whistle: whistle.g, wash: wash.g, hiss: hiss.g, flog: flog.g, roarF: roar.f, whistleF: whistle.f };
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.6, this.ctx.currentTime, 0.1);
  }

  /**
   * Move the sound on with the picture: the wind over the deck (m/s), her speed through the water
   * (m/s), the sea's height (m) and period (s), whether canvas flogs, game time (s), whether the clock
   * runs, and whether the captain is below (the sea and wind muffled).
   */
  update(o: Heard): void {
    const ctx = this.ctx, n = this.nodes;
    if (!ctx || !n) return;
    const now = ctx.currentTime, k = o.below ? 0.25 : 1, tc = 0.4; this.yaw = ((o.yaw ?? 0) * Math.PI) / 180;
    const w = windLevel(o.wind), s = seaLevel(o.speed, o.waveHeight);
    // The sea's wash swells and falls with the waves.
    const swell = 0.75 + 0.25 * Math.sin((2 * Math.PI * o.wall) / Math.max(3, o.period));
    n.roar.gain.setTargetAtTime(0.5 * w.roar * k, now, tc);
    n.roarF.frequency.setTargetAtTime(350 + 45 * o.wind, now, tc);
    n.whistle.gain.setTargetAtTime(0.12 * w.whistle * k * (0.7 + 0.3 * Math.sin(o.wall * 0.9)), now, tc);
    n.whistleF.frequency.setTargetAtTime(1800 + 60 * o.wind, now, tc);
    n.wash.gain.setTargetAtTime(0.55 * s.wash * swell * k, now, tc);
    n.hiss.gain.setTargetAtTime(0.1 * s.hiss * swell * k, now, tc);
    // Canvas flogging: a beating at a few times a second.
    const beat = o.flogging && this.wanted.flogging ? 0.5 + 0.5 * Math.sign(Math.sin(o.wall * 2 * Math.PI * 4.5)) : 0;
    n.flog.gain.setTargetAtTime(0.35 * beat * k, now, 0.02);
    // The wood working as she rolls.
    if (o.wall >= this.nextCreak && Math.abs(o.roll) > 1.5) {
      this.creak(0.08 + 0.04 * Math.random());
      this.nextCreak = o.wall + 2.5 + Math.random() * 5;
    }
    if (o.running && this.lastT >= 0) {
      const bells = bellsAt(this.lastT, o.t);
      if (bells) this.bell(bells);
    }
    this.lastT = o.t;
  }

  /** A gun fired `distance` m off, heard when its sound arrives (sooner by the clock's rate); `key` says which, so it is heard once. */
  gun(key: string, distance: number, rate = 1, _at?: { ahead: number; right: number }, size = 1): void {
    const ctx = this.ctx;
    if (!ctx || this.heard.has(key)) return;
    this.heard.add(key);
    if (this.heard.size > 400) this.heard = new Set([...this.heard].slice(-200));
    const when = ctx.currentTime + soundDelay(distance) / Math.max(1, rate), loud = size * Math.min(1, 900 / Math.max(150, distance));
    const len = Math.floor(ctx.sampleRate * 1.6), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * (0.12 + 0.25 * (1 - loud))));
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = "lowpass"; f.frequency.value = 250 + 900 * loud;
    const g = ctx.createGain();
    g.gain.value = 1.2 * loud;
    src.connect(f); f.connect(g); g.connect(this.master!);
    src.start(when);
    // The thump under it.
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.frequency.setValueAtTime(70, when);
    o.frequency.exponentialRampToValueAtTime(32, when + 0.5);
    og.gain.setValueAtTime(0.9 * loud, when);
    og.gain.exponentialRampToValueAtTime(0.001, when + 0.7);
    o.connect(og); og.connect(this.master!);
    o.start(when); o.stop(when + 0.8);
  }

  private readonly frayBank = new Map<FrayKind, AudioBuffer[]>(); private readonly sparing = new Sparing(); private readonly chance = chanceFrom(1796); private yaw = 0;
  fray(kind: FrayKind, distance: number, at: { ahead: number; right: number }, rate: number): void {
    const ctx = this.ctx; if (!ctx || !this.sparing.may(kind, ctx.currentTime)) return;
    // Three of each, made the first times each is wanted.
    const bank = this.frayBank.get(kind) ?? []; if (bank.length < (kind === "shout" ? 2 : 3)) { const x = fraySounds[kind](ctx.sampleRate, this.chance), b = ctx.createBuffer(1, x.length, ctx.sampleRate); b.copyToChannel(x as Float32Array<ArrayBuffer>, 0); bank.push(b); this.frayBank.set(kind, bank); }
    const h = heardOf(kind, distance, rate), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner();
    s.buffer = bank[Math.floor(this.chance() * bank.length)]!; s.playbackRate.value = 0.9 + 0.2 * this.chance(); f.type = "lowpass"; f.frequency.value = h.hz; g.gain.value = h.loud;
    p.pan.value = 0.8 * Math.sin(Math.atan2(at.right, at.ahead) - this.yaw); s.connect(f); f.connect(g); g.connect(p); p.connect(this.master!); s.onended = () => p.disconnect(); s.start(ctx.currentTime + h.late);
  }

  /** The ship's bell: `count` strokes, in pairs. */
  bell(count: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    let t = ctx.currentTime + 0.1;
    for (let i = 0; i < count; i++) {
      for (const [f, a, d] of [[860, 0.25, 2.4], [2160, 0.1, 1.2], [3080, 0.06, 0.8], [1290, 0.08, 1.6]] as const) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = f;
        g.gain.setValueAtTime(a, t);
        g.gain.exponentialRampToValueAtTime(0.0005, t + d);
        o.connect(g); g.connect(this.master!);
        o.start(t); o.stop(t + d);
      }
      t += i % 2 === 0 ? 0.35 : 1.1;
    }
  }

  private creak(loud: number): void {
    const ctx = this.ctx!;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(95 + Math.random() * 60, t);
    o.frequency.linearRampToValueAtTime(70 + Math.random() * 40, t + 0.6);
    f.type = "bandpass"; f.frequency.value = 400; f.Q.value = 3;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(loud, t + 0.15);
    g.gain.linearRampToValueAtTime(0, t + 0.7);
    o.connect(f); f.connect(g); g.connect(this.master!);
    o.start(t); o.stop(t + 0.75);
  }
}
