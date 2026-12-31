import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import * as Maths from "../../src/core/maths.ts";

/** The functions of one number, each with the numbers the game gives it and wider. */
const RANGES: Record<string, [number, number][]> = {
  sin: [[-0.8, 0.8], [-7, 7], [-400, 400], [-1e6, 1e6], [-1e15, 1e15]],
  cos: [[-0.8, 0.8], [-7, 7], [-400, 400], [-1e6, 1e6], [-1e15, 1e15]],
  tan: [[-0.8, 0.8], [-7, 7], [-400, 400], [-1e6, 1e6], [-1e15, 1e15]],
  asin: [[-0.5, 0.5], [-1, 1], [0.97, 1]],
  acos: [[-0.5, 0.5], [-1, 1], [0.97, 1]],
  atan: [[-0.4, 0.4], [-3, 3], [-1e3, 1e3], [-1e20, 1e20]],
  exp: [[-0.3, 0.3], [-5, 5], [-100, 100], [-745, 709]],
  log: [[0.9, 1.1], [0, 10], [0, 1e6], [0, 1e300]],
  log2: [[0.9, 1.1], [0, 10], [0, 1e6]],
  log10: [[0.9, 1.1], [0, 10], [0, 1e6]],
  cbrt: [[-1, 1], [-1000, 1000], [-1e9, 1e9]],
  tanh: [[-0.5, 0.5], [-3, 3], [-30, 30]],
  cosh: [[-0.3, 0.3], [-3, 3], [-30, 30]],
};
type One = (x: number) => number;
const ours = Maths as unknown as Record<string, One>, theirs = Math as unknown as Record<string, One>;

const bits = new DataView(new ArrayBuffer(8));
const asInt = (x: number): bigint => { bits.setFloat64(0, x); const n = bits.getBigInt64(0); return n < 0n ? -(n & 0x7fffffffffffffffn) : n; };
/** How many doubles lie between two. */
const apart = (a: number, b: number): number => { if (Object.is(a, b) || (Number.isNaN(a) && Number.isNaN(b))) return 0; const d = asInt(a) - asInt(b); return Number(d < 0n ? -d : d); };

function* numbers(ranges: [number, number][], each: number, seed = 1): Generator<number> {
  const rng = new Rng(seed);
  for (const [lo, hi] of ranges) for (let i = 0; i < each; i++) yield lo + (hi - lo) * rng.next();
}
/** Powers as the game takes them: its own exponents over the numbers it raises, and any. */
function* powers(each: number): Generator<[number, number]> {
  const rng = new Rng(2);
  for (const y of [1 / 7, 2 / 3, 0.18, 0.25, 0.42, 0.5, 1.5, 2, 2.1, 3, 4, -1, -2.5]) for (let i = 0; i < each; i++) yield [(i % 2 ? 3 : 300) * rng.next(), y];
  for (let i = 0; i < each; i++) yield [10, -8 + 16 * rng.next()];
  for (let i = 0; i < each; i++) yield [Math.exp(-20 + 40 * rng.next()), -30 + 60 * rng.next()];
}
function* pairs(each: number): Generator<[number, number]> {
  const rng = new Rng(3);
  for (const s of [1, 100, 1e5, 1e-5]) for (let i = 0; i < each; i++) yield [s * (rng.next() - 0.5), rng.next() - 0.5];
}

describe("our own functions for what Math leaves to each browser", () => {
  for (const [name, ranges] of Object.entries(RANGES)) it(`${name} is Math's to the last place or two`, () => {
    let worst = 0, at = 0;
    for (const x of numbers(ranges, 4000)) { const d = apart(ours[name]!(x), theirs[name]!(x)); if (d > worst) { worst = d; at = x; } }
    expect(worst, `at ${at}`).toBeLessThanOrEqual(2);
  });

  it("pow, atan2 and hypot are Math's to the last place or two", () => {
    for (const [x, y] of powers(2000)) expect(apart(Maths.pow(x, y), Math.pow(x, y)), `${x} ** ${y}`).toBeLessThanOrEqual(1);
    for (const [y, x] of pairs(4000)) {
      expect(apart(Maths.atan2(y, x), Math.atan2(y, x)), `atan2(${y}, ${x})`).toBeLessThanOrEqual(2);
      expect(apart(Maths.hypot(y, x), Math.hypot(y, x)), `hypot(${y}, ${x})`).toBeLessThanOrEqual(2);
      expect(apart(Maths.hypot(y, x, 0.3), Math.hypot(y, x, 0.3)), `hypot(${y}, ${x}, 0.3)`).toBeLessThanOrEqual(2);
    }
  });

  it("answers for nothing, for the infinities and for what is no number as Math does", () => {
    const odd = [0, -0, 1, -1, 0.5, -0.5, 2, -2, 3, -3, 1e-310, -1e-310, 5e-324, 1e-20, 1e20, 1e300, 1.7976931348623157e308, 710, -746, Infinity, -Infinity, NaN,
      Math.PI / 4, Math.PI / 2, Math.PI, 1.5 * Math.PI, 2 * Math.PI, -Math.PI / 2, 2 ** 53, 1 + 2 ** -52, 1 - 2 ** -53, 1.5707963267948966 * 32, 6381956970095103 * 2 ** 797];
    const same = (a: number, b: number, of: string): void => { if (Number.isFinite(b) && b !== 0) expect(apart(a, b), of).toBeLessThanOrEqual(2); else expect(a, of).toBe(b); };
    for (const x of odd) {
      for (const name of Object.keys(RANGES)) same(ours[name]!(x), theirs[name]!(x), `${name}(${x})`);
      for (const y of odd) {
        same(Maths.pow(x, y), Math.pow(x, y), `pow(${x}, ${y})`);
        same(Maths.atan2(x, y), Math.atan2(x, y), `atan2(${x}, ${y})`);
        same(Maths.hypot(x, y), Math.hypot(x, y), `hypot(${x}, ${y})`);
        same(Maths.hypot(x, 1, y), Math.hypot(x, 1, y), `hypot(${x}, 1, ${y})`);
      }
    }
  });

  it("gives these very digits, whatever it is run by", () => {
    const h = createHash("sha256"), one = new Float64Array(1), put = (x: number): void => { one[0] = Number.isNaN(x) ? NaN : x; h.update(new Uint8Array(one.buffer)); };
    for (const [name, ranges] of Object.entries(RANGES)) for (const x of numbers(ranges, 3000)) put(ours[name]!(x));
    for (const [x, y] of powers(2000)) put(Maths.pow(x, y));
    for (const [y, x] of pairs(3000)) { put(Maths.atan2(y, x)); put(Maths.hypot(y, x)); put(Maths.hypot(y, x, 0.3)); }
    expect(h.digest("hex").slice(0, 16)).toBe("1b4f55499f44b30f");
  });
});
