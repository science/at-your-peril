/**
 * Flags blown beforehand (tools/deck/bunting), as the page plays them: which wind's cloth a flag shows, how one gives way to the next,
 * and the cloth itself, which must hold to its staff, keep its size, and come round to its beginning without a jump.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { type Blown, bunting, type Bunting, choose, Flying, swing } from "../../tools/deck/src/bunting.ts";

const dir = new URL("../../tools/deck/public/bunting/", import.meta.url);
const read = (): Bunting => { const b = readFileSync(new URL("bunting.bin", dir)); return bunting(JSON.parse(readFileSync(new URL("bunting.json", dir), "utf8")), b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer); };
const all = read();
const point = (a: Float32Array, c: Blown, row: number, col: number) => { const i = (row * c.cols + col) * 3; return [a[i]!, a[i + 1]!, a[i + 2]!] as const; };
const far = (p: readonly number[], q: readonly number[]) => Math.hypot(p[0]! - q[0]!, p[1]! - q[1]!, p[2]! - q[2]!);

describe("which wind's cloth a flag shows", () => {
  const winds = all.ensign.map((c) => c.wind);
  it("hangs in a calm, and streams in a strong wind", () => { expect(choose(winds, 0.3, 2)).toBe(0); expect(choose(winds, 16, 2)).toBe(winds.length - 1); });
  it("takes the nearest wind to its own", () => { expect(all.ensign[choose(winds, 5, 0)]!.name).toBe("ensign-gusts"); expect(all.ensign[choose(winds, 9, 0)]!.name).toBe("ensign-breeze"); });
  it("does not change back and forth when the wind stands between two", () => {
    let at = choose(winds, 6.5, 2), changes = 0;
    for (let i = 0; i < 200; i++) { const n = choose(winds, 6.75 + 0.35 * Math.sin(i), at); if (n !== at) changes++; at = n; }
    expect(changes).toBeLessThanOrEqual(1);
  });
});

describe("the blown cloth", () => {
  const every = [...all.ensign, ...all.pennant];
  it("has five winds for the ensign and five for the pennant, from calm to strong", () => {
    for (const k of [all.ensign, all.pennant]) { expect(k).toHaveLength(5); expect(k.map((c) => c.wind)).toEqual([...k.map((c) => c.wind)].sort((a, b) => a - b)); }
  });
  it("holds to its staff, and never flies further than it is long", () => {
    for (const c of every) {
      const out = new Float32Array(c.rows * c.cols * 3);
      for (let s = 0; s < 20; s += 0.7) {
        c.at(s, out);
        expect(Math.abs(point(out, c, 0, 0)[0]), c.name).toBeLessThan(0.12);
        for (const r of [0, c.rows - 1]) expect(far(point(out, c, r, 0), point(out, c, r, c.cols - 1)), c.name).toBeLessThan(c.length * 1.035);
      }
    }
  });
  it("comes round without a jump: no point goes further across the join than it does elsewhere", () => {
    for (const c of every) {
      const a = new Float32Array(c.rows * c.cols * 3), b = new Float32Array(a.length), whole = c.frames / all.rate, step = 1 / 30;
      const most = (t: number) => { c.at(t, a); c.at(t + step, b); let m = 0; for (let i = 0; i < a.length; i += 3) m = Math.max(m, Math.hypot(a[i]! - b[i]!, a[i + 1]! - b[i + 1]!, a[i + 2]! - b[i + 2]!)); return m; };
      let usual = 0; for (let t = 0; t < whole - step; t += step) usual = Math.max(usual, most(t));
      expect(most(whole - step / 2), c.name).toBeLessThanOrEqual(usual * 1.05);
    }
  });
  it("hangs lower the less wind there is", () => {
    const low = all.ensign.map((c) => { const out = new Float32Array(c.rows * c.cols * 3); let z = 0; for (let s = 0; s < 10; s++) { c.at(s, out); z += point(out, c, c.rows - 1, c.cols - 1)[2] / 10; } return z; });
    for (let i = 1; i < low.length; i++) expect(low[i]!).toBeGreaterThan(low[i - 1]!);
  });
});

describe("a flag flying", () => {
  it("goes from one wind's cloth to the next over a second or two, and not at once", () => {
    const f = new Flying(all.ensign, 0); const a = new Float32Array(f.size), b = new Float32Array(f.size);
    f.fly(0, 9, a); let worst = 0;
    for (let i = 1; i < 200; i++) { f.fly(i / 30, i < 60 ? 9 : 1, b); for (let k = 0; k < a.length; k++) worst = Math.max(worst, Math.abs(a[k]! - b[k]!)); a.set(b); }
    expect(worst).toBeLessThan(0.75);
    const hung = new Float32Array(f.size); all.ensign[0]!.at(0, hung);
    expect(b[b.length - 1]!).toBeLessThan(-2.5);
  });
  it("two ships' flags do not keep time together", () => {
    const p = new Flying(all.ensign, 1), q = new Flying(all.ensign, 2), a = new Float32Array(p.size), b = new Float32Array(p.size);
    p.fly(3, 9, a); q.fly(3, 9, b); expect(a).not.toEqual(b);
  });
  it("bears the page standing still, going back, or leaping on", () => {
    const f = new Flying(all.pennant, 0), a = new Float32Array(f.size);
    for (const t of [5, 5, 4, 4000, 0]) { f.fly(t, 6, a); expect(a.every(Number.isFinite)).toBe(true); }
  });
  it("swings round to a new wind the short way, quickly in a breeze and slowly in a light air", () => {
    expect(swing(350, 10, 0.1, 10)).toBeGreaterThan(350);
    expect(Math.abs(swing(0, 90, 0.5, 12) - 90)).toBeLessThan(Math.abs(swing(0, 90, 0.5, 1) - 90));
    expect(swing(0, 90, 60, 1)).toBeCloseTo(90, 0);
  });
});
