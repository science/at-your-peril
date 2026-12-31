/**
 * Seedable PRNG (sfc32). All randomness in the simulation goes through an injected Rng;
 * nothing calls Math.random(). State is four uint32s, so it can be saved with the world.
 */

import * as Maths from "./maths.ts";

export type RngState = readonly [number, number, number, number];

export interface DrawRecord {
  label: string;
  p: number;
  roll: number;
  result: boolean;
}

export class Rng {
  private a: number;
  private b: number;
  private c: number;
  private d: number;
  private log: DrawRecord[] | undefined;
  private spareNormal: number | undefined;

  constructor(seed: number) {
    // Seed the four words via splitmix32, then warm up.
    let s = seed >>> 0;
    const next = (): number => {
      s = (s + 0x9e3779b9) >>> 0;
      let z = s;
      z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0;
      z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
      return (z ^ (z >>> 16)) >>> 0;
    };
    this.a = next();
    this.b = next();
    this.c = next();
    this.d = next();
    for (let i = 0; i < 12; i++) this.nextUint();
  }

  static fromState(state: RngState): Rng {
    const r = new Rng(0);
    [r.a, r.b, r.c, r.d] = state;
    return r;
  }

  /** An independent copy that will draw exactly the same stream (no draw log attached). */
  clone(): Rng {
    const r = Rng.fromState(this.getState());
    r.spareNormal = this.spareNormal;
    return r;
  }

  getState(): RngState {
    return [this.a, this.b, this.c, this.d];
  }

  /** Attach an array that receives a record of every labelled chance() draw. */
  attachLog(log: DrawRecord[] | undefined): void {
    this.log = log;
  }

  private nextUint(): number {
    const t = (((this.a + this.b) >>> 0) + this.d) >>> 0;
    this.d = (this.d + 1) >>> 0;
    this.a = this.b ^ (this.b >>> 9);
    this.b = (this.c + (this.c << 3)) >>> 0;
    this.c = ((this.c << 21) | (this.c >>> 11)) >>> 0;
    this.c = (this.c + t) >>> 0;
    return t;
  }

  /** Uniform in [0, 1). */
  next(): number {
    this.spareNormal = undefined; // keep the stream purely a function of the saved state
    return this.nextUint() / 4294967296;
  }

  range(min: number, max: number): number {
    return min + (max - min) * this.next();
  }

  /** Standard normal (Box–Muller). */
  normal(): number {
    let u = this.next();
    while (u <= Number.EPSILON) u = this.next();
    const v = this.next();
    return Math.sqrt(-2 * Maths.log(u)) * Maths.cos(2 * Math.PI * v);
  }

  /** True with probability p. Labelled so replays can explain outcomes. */
  chance(p: number, label: string): boolean {
    const roll = this.next();
    const result = roll < p;
    this.log?.push({ label, p, roll, result });
    return result;
  }

  /** Sample an index from a list of non-negative weights. */
  weighted(weights: readonly number[]): number {
    const total = weights.reduce((s, w) => s + w, 0);
    let x = this.next() * total;
    for (let i = 0; i < weights.length; i++) {
      x -= weights[i]!;
      if (x < 0) return i;
    }
    return weights.length - 1;
  }
}

/** A count drawn from the Poisson distribution of this mean, by one draw on the dice (at most 50). */
export function poisson(rng: Rng, mean: number): number {
  let k = 0, p = Maths.exp(-mean), s = p;
  const u = rng.next();
  while (u > s && k < 50) { k++; p *= mean / k; s += p; }
  return k;
}
