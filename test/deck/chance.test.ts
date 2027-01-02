/** The page's chance by place (tools/deck/src/chance.ts): even, with no pattern that an eye would find, and the same in the shaders as here. */
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CHANCE, chance } from "../../tools/deck/src/chance.ts";

const N = 256, field = (x0: number, y0: number): number[][] => Array.from({ length: N }, (_, j) => Array.from({ length: N }, (_, i) => chance(x0 + i, y0 + j)));
const all = (f: number[][]): number[] => f.flat(), mean = (v: number[]): number => v.reduce((a, b) => a + b, 0) / v.length;
/** How far a field goes with itself moved by so much: 1 if it repeats there, 0 if it does not. */
const withItself = (f: number[][], dx: number, dy: number): number => { let s = 0, n = 0; for (let j = 0; j + dy < N; j++) for (let i = Math.max(0, -dx); i < N && i + dx < N; i++) { s += (f[j]![i]! - 0.5) * (f[j + dy]![i + dx]! - 0.5); n++; } return s / n / (1 / 12); };

describe("chance by place", () => {
  const near = field(-100, -100), far = field(48000, -31000);
  it("is the same for the same place, and never outside 0 to 1", () => {
    for (const f of [near, far]) for (const v of all(f)) { expect(v >= 0 && v < 1).toBe(true); }
    expect(chance(3, 4)).toBe(chance(3, 4)); expect(chance(3, 4)).not.toBe(chance(4, 3)); expect(chance(3)).not.toBe(chance(4));
  });
  it("is spread evenly: as many in each twentieth, near the middle of things and far from it", () => {
    for (const f of [near, far]) { const bins = new Array<number>(20).fill(0), v = all(f); for (const x of v) bins[Math.floor(x * 20)]!++; const each = v.length / 20, chi = bins.reduce((s, b) => s + (b - each) ** 2 / each, 0); expect(chi).toBeLessThan(44); expect(Math.abs(mean(v) - 0.5)).toBeLessThan(0.005); }
  });
  it("has no bands, rows or repeats: no row or column lies high, and nothing comes again at any step to 128", () => {
    for (const f of [near, far]) {
      for (let k = 0; k < N; k++) { expect(Math.abs(mean(f[k]!) - 0.5)).toBeLessThan(0.09); expect(Math.abs(mean(f.map((r) => r[k]!)) - 0.5)).toBeLessThan(0.09); }
      for (const d of [1, 2, 3, 4, 5, 7, 8, 13, 16, 31, 32, 64, 127, 128]) for (const [dx, dy] of [[d, 0], [0, d], [d, d], [-d, d]] as const) expect(Math.abs(withItself(f, dx, dy)), `${dx}, ${dy}`).toBeLessThan(0.035);
    }
  });
  it("takes a part of a metre for another place, and a third number for another throw", () => {
    const along = Array.from({ length: 2000 }, (_, i) => chance(i * 0.01, 2.37)), again = along.map((_, i) => chance(i * 0.01, 2.37, 1));
    expect(Math.abs(mean(along) - 0.5)).toBeLessThan(0.03); expect(new Set(along).size).toBeGreaterThan(1990);
    expect(Math.abs(mean(along.map((v, i) => (v - 0.5) * (again[i]! - 0.5) * 12)))).toBeLessThan(0.08);
    expect(Math.abs(mean(along.slice(1).map((v, i) => (v - 0.5) * (along[i]! - 0.5) * 12)))).toBeLessThan(0.08);
  });
  it("is the same number in the shaders, which are given the same steps", () => {
    // The shader's own text, done here on whole numbers of 32 bits.
    const body = /uint stir_\(uint h\) \{ (.*?) return h; \}/.exec(CHANCE)![1]!.split(";").map((s) => s.trim()).filter(Boolean), stir = (h: number): number => {
      for (const s of body) { const shift = /^h \^= h >> (\d+)u$/.exec(s), times = /^h \*= (\d+)u$/.exec(s); if (shift) h = (h ^ (h >>> Number(shift[1]))) >>> 0; else if (times) h = Math.imul(h, Number(times[1])) >>> 0; else throw new Error(s); }
      return h;
    };
    const two = /float chance_\(vec2 p\) \{ uvec2 k = uvec2\(ivec2\(floor\(p\)\)\) << 12u; return float\(stir_\(stir_\(k\.x \+ (\d+)u\) \+ k\.y \+ (\d+)u\) >> 8u\) \/ 16777216\.0; \}/.exec(CHANCE)!;
    for (const [x, y] of [[0, 0], [1, 0], [0, 1], [-1, -1], [-7, 300], [48211, -90125], [5, 5]] as const) expect((stir((stir(((x << 12) + Number(two[1])) >>> 0) + (y << 12) + Number(two[2])) >>> 0) >>> 8) / 16777216).toBe(chance(x, y));
  });
});

it("nowhere in the pages is the sine hash left, whose author nobody knows", () => {
  const under = (d: URL): URL[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (["node_modules", "dist", "raw"].includes(e.name) ? [] : e.isDirectory() ? under(new URL(`${e.name}/`, d)) : /\.(ts|js|frag|glsl|html)$/.test(e.name) ? [new URL(e.name, d)] : []));
  const files = ["tools/", "scripts/", "src/"].flatMap((d) => under(new URL(`../../${d}`, import.meta.url))); expect(files.length).toBeGreaterThan(300);
  expect(files.filter((f) => /43758|\b4375\.|12\.9898/.test(readFileSync(f, "utf8"))).map((f) => f.pathname.split("/").slice(-3).join("/"))).toEqual([]);
});
