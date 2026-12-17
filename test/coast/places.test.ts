import { describe, expect, it } from "vitest";
import { chartedDepth } from "../../src/coast/coast.ts";
import { PLACES, place, placeAt } from "../../src/coast/places.ts";
import { loadCoast } from "../../src/cli/coast-file.ts";

const coast = loadCoast();
const bay = { origin: coast.origin, coast, t: 0 };
/** Mean sea level above chart datum at Saint-Quay (z0 in data/coast/tide-saint-quay.json). */
const MEAN_LEVEL = 6.49;
/** Height above mean sea level (m) at a world point; negative is sea. */
const height = (p: { x: number; y: number }) => -chartedDepth(bay, p) - MEAN_LEVEL;
/** The nearest point below mean sea level, in metres, searched to `r`. */
function seaWithin(p: { x: number; y: number }, r: number): number {
  let best = Infinity;
  for (let dx = -r; dx <= r; dx += 25) for (let dy = -r; dy <= r; dy += 25) {
    const d = Math.hypot(dx, dy);
    if (d < best && d <= r && height({ x: p.x + dx, y: p.y + dy }) < 0) best = d;
  }
  return best;
}

describe("the bay's named places (the-coast.md; T88's week)", () => {
  it("has each id once, every one inside the grid", () => {
    expect(new Set(PLACES.map((p) => p.id)).size).toBe(PLACES.length);
    for (const p of PLACES) {
      const at = placeAt(bay, p.id);
      expect(at.x).toBeGreaterThan(coast.x0);
      expect(at.x).toBeLessThan(coast.x0 + coast.cols * coast.cell);
      expect(at.y).toBeGreaterThan(coast.y0);
      expect(at.y).toBeLessThan(coast.y0 + coast.rows * coast.cell);
    }
  });

  it("stands each lookout post and the fort on high ground overlooking the sea", () => {
    for (const p of PLACES.filter((q) => q.kind === "post" || q.kind === "fort")) {
      const at = placeAt(bay, p.id);
      expect(height(at), p.id).toBeGreaterThan(20);
      expect(seaWithin(at, 400), p.id).toBeLessThanOrEqual(350);
    }
  });

  it("puts each harbour on land by the water, and Saint-Brieuc inland", () => {
    for (const p of PLACES.filter((q) => q.kind === "harbour")) {
      const at = placeAt(bay, p.id);
      expect(height(at), p.id).toBeGreaterThan(-1);
      expect(seaWithin(at, 1000), p.id).toBeLessThanOrEqual(800);
    }
    const town = placeAt(bay, "saint-brieuc");
    expect(height(town)).toBeGreaterThan(20);
    expect(seaWithin(town, 1500)).toBe(Infinity);
  });

  it("has Cap Fréhel the highest of the posts east of Saint-Brieuc, and refuses an unknown id", () => {
    const east = PLACES.filter((p) => p.kind === "post" && p.lon > -2.6);
    const top = east.reduce((a, b) => (height(placeAt(bay, a.id)) > height(placeAt(bay, b.id)) ? a : b));
    expect(top.id).toBe("frehel");
    expect(() => place("brest")).toThrow(/no place "brest"/);
  });
});
