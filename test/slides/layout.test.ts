import { describe, expect, it } from "vitest";
import { drift, layout, nearer, type Box } from "../../tools/slides/src/layout.ts";
import { PICTURES } from "../../tools/slides/src/pictures.ts";

const WINDOWS = [[1280, 720], [1366, 768], [1600, 900], [1920, 1080], [1920, 1200], [2560, 1440], [1440, 1080], [2560, 1080], [3440, 1440]] as const;
const keepOn = (pic: Box, k: { l: number; t: number; r: number; b: number }) => ({ l: pic.x + k.l * pic.w, t: pic.y + k.t * pic.h, r: pic.x + k.r * pic.w, b: pic.y + k.b * pic.h });

describe("the picture and the words, in any window", () => {
  for (const [w, h] of WINDOWS) for (const [id, p] of Object.entries(PICTURES)) {
    it(`${id} at ${w} by ${h}`, () => {
      const l = layout(w, h, p), k = keepOn(l.pic, p.keep), eps = 0.5;
      // What matters in the picture is whole, and in the window.
      expect(k.l).toBeGreaterThanOrEqual(-eps); expect(k.t).toBeGreaterThanOrEqual(-eps);
      expect(k.r).toBeLessThanOrEqual(w + eps); expect(k.b).toBeLessThanOrEqual(h + eps);
      expect(l.pic.w / l.pic.h).toBeCloseTo(p.aspect, 3);
      // The words are in the window, and not over it.
      const q = l.words;
      expect(q.x).toBeGreaterThanOrEqual(0); expect(q.y).toBeGreaterThanOrEqual(0);
      expect(q.x + q.w).toBeLessThanOrEqual(w + eps); expect(q.y + q.h).toBeLessThanOrEqual(h + eps);
      expect(q.x >= k.r - eps || q.y >= k.b - eps).toBe(true);
      // There is room to read in, in letters that can be read at arm's length.
      expect(l.font).toBeGreaterThanOrEqual(Math.max(17, h * 22 / 1440));
      expect(q.w).toBeGreaterThanOrEqual(l.font * 17);
      expect(q.h).toBeGreaterThanOrEqual(l.font * (p.words === "below" ? p.lines * 1.4 : 18));
    });
    it(`${id} at ${w} by ${h} drifts without losing what matters or coming under the words`, () => {
      const l = layout(w, h, p);
      for (let t = 0; t < 300; t += 7) {
        const d = drift(l, p, t), k = keepOn(d, p.keep);
        expect(k.l).toBeGreaterThanOrEqual(-1); expect(k.t).toBeGreaterThanOrEqual(-1); expect(k.r).toBeLessThanOrEqual(w + 1); expect(k.b).toBeLessThanOrEqual(h + 1);
        expect(l.words.x >= k.r - 1 || l.words.y >= k.b - 1).toBe(true);
      }
    });
  }
  it("puts the words beside the inn when the window is wide, and below it when it is not", () => {
    expect(layout(3440, 1440, PICTURES["inn-day"]!).beside).toBe(true);
    expect(layout(1920, 1080, PICTURES["inn-day"]!).beside).toBe(false);
  });
  it("fades only the edges of the picture that are in the window", () => {
    const l = layout(1920, 1080, PICTURES["inn-day"]!), f = l.fade;
    expect(f.l > 0).toBe(l.pic.x > 0); expect(f.r > 0).toBe(l.pic.x + l.pic.w < 1920 - 0.5);
    expect(f.t > 0).toBe(l.pic.y > 0); expect(f.b > 0).toBe(l.pic.y + l.pic.h < 1080 - 0.5);
  });
});

describe("room for all that he said", () => {
  it("is made by the picture giving way, and no more than it must", () => {
    const p = PICTURES["inn-day"]!, a = layout(1920, 1080, p), b = layout(1920, 1080, p, 12);
    expect(b.words.h - a.words.h).toBeCloseTo((12 - p.lines) * 1.42 * a.font, 0);
    expect(b.pic.w).toBeLessThan(a.pic.w); expect(b.pic.w).toBeGreaterThan(a.pic.w * 0.8);
  });
  it("gives his page more of the width than the captain's", () => { const [his, mine] = layout(1920, 1080, PICTURES["inn-day"]!).split; expect(his).toBeGreaterThan(mine); });
});

describe("going to the window", () => {
  it("brings all of it nearer, clear of the words, in any window", () => {
    const p = PICTURES["inn-day"]!, at = { l: 0.05, t: 0, r: 0.755, b: 0.555 };
    for (const [w, h] of WINDOWS) {
      const l = layout(w, h, p), n = nearer(l, w, h, p, at), k = keepOn(n.pic, at);
      expect(n.pic.w).toBeGreaterThanOrEqual(l.pic.w); expect(n.pic.w).toBeLessThanOrEqual(Math.max(3001, l.pic.w));
      expect(k.l).toBeGreaterThanOrEqual(-1); expect(k.t).toBeGreaterThanOrEqual(-1);
      expect(n.words).toEqual(l.words);
      expect(l.words.x >= k.r - 1 || l.words.y >= k.b - 1, `${w} ${h}`).toBe(true);
    }
    expect(nearer(layout(1920, 1080, p), 1920, 1080, p, at).pic.w).toBeGreaterThan(layout(1920, 1080, p).pic.w * 1.35);
  });
});

describe("the drift", () => {
  const p = PICTURES["inn-day"]!, l = layout(1920, 1080, p);
  it("begins where the picture was laid, and moves a few per cent in a minute", () => {
    expect(drift(l, p, 0).w).toBeCloseTo(l.pic.w, 3);
    const m = drift(l, p, 60).w / l.pic.w;
    expect(m).toBeGreaterThan(1.012); expect(m).toBeLessThan(1.05);
  });
  it("is never fast enough to be noticed", () => {
    for (let t = 0; t < 400; t++) expect(Math.abs(drift(l, p, t + 1).w - drift(l, p, t).w)).toBeLessThan(2);
  });
});
