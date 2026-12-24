/**
 * Flags that were blown beforehand (tools/deck/bunting: real bunting in a real wind, worked out once and kept) and are played here. Five winds,
 * from a calm to a strong breeze, each a loop with no join to be seen. A clip is kept as its mean shape and the few shapes it is mostly made of,
 * and every picture is so much of each. Pure: no three.js here (test/deck/bunting.test.ts); flags.ts makes the meshes.
 */
export interface Blown {
  name: string; wind: number; frames: number; rows: number; cols: number;
  /** The flag's length as it was blown (m). */
  length: number;
  /** Every point of the cloth `seconds` into the loop, going round for ever: along the wind from the staff, across it, and up (m), row by row from the head. */
  at(seconds: number, out: Float32Array): void;
}
export interface Bunting { rate: number; ensign: Blown[]; pennant: Blown[] }

interface Kept { name: string; kind: "ensign" | "pennant"; wind: number; frames: number; rows: number; cols: number; shapes: number; mean: number; meanScale: number; much: number; muchScale: number; shape: number }
export interface Listed { rate: number; length: Record<string, number>; clips: Kept[] }

export function bunting(list: Listed, bytes: ArrayBuffer): Bunting {
  const open = (k: Kept): Blown => {
    const n = k.rows * k.cols * 3, mean = Float32Array.from(new Int16Array(bytes, k.mean, n), (v) => v * k.meanScale), much = new Int16Array(bytes, k.much, k.frames * k.shapes), shape = new Int8Array(bytes, k.shape, n * k.shapes), s = k.muchScale / 127;
    return {
      name: k.name, wind: k.wind, frames: k.frames, rows: k.rows, cols: k.cols, length: list.length[k.kind]!,
      at(seconds, out) {
        const x = seconds * list.rate, whole = Math.floor(x), f = x - whole, N = k.frames, on = (i: number) => (((whole + i) % N) + N) % N * k.shapes;
        const p0 = on(-1), p1 = on(0), p2 = on(1), p3 = on(2);
        // Between two pictures it goes by a curve through the four about it, so that nothing is seen to tick.
        const w0 = f * (-0.5 + f * (1 - 0.5 * f)), w1 = 1 + f * f * (1.5 * f - 2.5), w2 = f * (0.5 + f * (2 - 1.5 * f)), w3 = f * f * (0.5 * f - 0.5);
        out.set(mean);
        for (let j = 0; j < k.shapes; j++) {
          const c = (w0 * much[p0 + j]! + w1 * much[p1 + j]! + w2 * much[p2 + j]! + w3 * much[p3 + j]!) * s;
          for (let i = 0, m = j * n; i < n; i++, m++) out[i]! += c * shape[m]!;
        }
      },
    };
  };
  const of = (kind: string) => list.clips.filter((c) => c.kind === kind).sort((a, b) => a.wind - b.wind).map(open);
  return { rate: list.rate, ensign: of("ensign"), pennant: of("pennant") };
}

/** Which of the winds a flag shows in a wind of `speed` m/s, showing `now`: the nearest by ratio, and it keeps the one it has till another is plainly nearer. */
export function choose(winds: readonly number[], speed: number, now: number): number {
  const off = (w: number) => Math.abs(Math.log(Math.max(0.6, speed) / Math.max(0.6, w)));
  let best = now;
  winds.forEach((w, i) => { if (off(w) < off(winds[best]!) - (best === now ? 0.16 : 0)) best = i; });
  return best;
}

/** The way a flag flies (deg), swinging from `from` toward `to` over `dt` seconds: a flag answers a breeze in a moment, and a light air when it pleases. */
export function swing(from: number, to: number, dt: number, speed: number): number {
  const d = ((((to - from) % 360) + 540) % 360) - 180;
  return from + d * (1 - Math.exp(-dt * Math.min(4, 0.35 + speed * 0.3)));
}

/** One flag, flying: the wind's cloth it shows, and the last one while it gives way to the next. */
export class Flying {
  readonly size: number;
  private now = -1; private was = -1; private given = 1; private last = 0;
  private readonly spare: Float32Array;
  /** `seed` sets it at its own place in the loops, so that no two ships' flags keep time. */
  constructor(private readonly clips: readonly Blown[], private readonly seed: number) { this.size = clips[0]!.rows * clips[0]!.cols * 3; this.spare = new Float32Array(this.size); }
  fly(t: number, speed: number, out: Float32Array): void {
    const dt = Math.max(0, Math.min(0.25, t - this.last)), s = t + this.seed * 7.3; this.last = t;
    if (this.now < 0) this.now = choose(this.clips.map((c) => c.wind), speed, 0);
    else if (this.given >= 1) { const n = choose(this.clips.map((c) => c.wind), speed, this.now); if (n !== this.now) { this.was = this.now; this.now += Math.sign(n - this.now); this.given = 0; } }
    this.clips[this.now]!.at(s, out);
    if (this.given >= 1) return;
    this.given = Math.min(1, this.given + dt / 1.6);
    this.clips[this.was]!.at(s, this.spare);
    const k = this.given * this.given * (3 - 2 * this.given);
    for (let i = 0; i < out.length; i++) out[i] = this.spare[i]! + (out[i]! - this.spare[i]!) * k;
  }
}
