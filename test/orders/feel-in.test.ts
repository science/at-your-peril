/**
 * Feeling in by the lead (seed 12 of the landing, 2026-12-28): their light late, the master a mile out in his distance, and
 * "stand in closer" hove her to at the same place all evening, for the room he keeps for his doubt of where she is.
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { feelsIn, LATE } from "../../src/orders/feel-in.ts";
import { lateLight } from "../../src/orders/landing-aims.ts";
import { nearerPoint } from "../../src/orders/light-search.ts";
import { ours, type World } from "../../src/orders/world.ts";

const HOUR = 3600;
/** Dark, `late` s after their light was due, the master in doubt of her by two miles and a half and having her `y` m north of the cove; the last cast as given. */
function offTheCove(y: number, late: number, fathoms: number | null): World {
  const w = landingLevel(1, 29), at = { x: 0, y };
  w.t = w.lanterns![0]!.from + late;
  w.sky = { dark: true, moonUp: false } as World["sky"];
  ours(w).order = null;
  Object.assign(ours(w).ship, { x: 0, y: y + 2000 });
  w.reckoned = { ...w.reckoned!, ...at, doubt: { t: w.t, base: 2.5 * NAUTICAL_MILE, run: 0, by: { kind: "start" } } };
  ours(w).casts = [{ t: w.t - 300, x: 0, y: y + 2000, fathoms, reckoned: { ...at } }] as unknown as NonNullable<ReturnType<typeof ours>["casts"]>;
  return w;
}
const cove = (w: World) => w.levelOrders!.places!.find((p) => p.id === "cove")!;
const off = (w: World, p: { x: number; y: number } | null) => (p ? Math.hypot(p.x - cove(w).x, p.y - cove(w).y) : Infinity);

describe("feeling in by the lead", () => {
  it("their light late and no bottom with the hand line, he stands in without the room for his doubt", () => {
    const w = offTheCove(3300, HOUR, null);
    expect(feelsIn(w)).toBe(true);
    expect(off(w, nearerPoint(w, cove(w)))).toBeLessThan(1.3 * NAUTICAL_MILE);
    expect(lateLight(w, w.lanterns![0]!.from)).toMatch(/There's no bottom with the hand line, so we may be farther off than we think, and it will find us bottom before we're too near\. Shall we stand in closer\? \(take us closer to the land\)$/);
  });
  it("with bottom found, or the light not yet late, or seen already, he keeps it", () => {
    expect(feelsIn(offTheCove(3300, HOUR, 14))).toBe(false);
    expect(feelsIn(offTheCove(3300, LATE - 60, null))).toBe(false);
    const w = offTheCove(3300, HOUR, null);
    w.lanterns![0]!.watch = { ...w.lanterns![0]!.watch!, reported: w.t - 60 };
    expect(feelsIn(w)).toBe(false);
  });
  it("a little over two miles off by his reckoning, and he would lay her no nearer: he says so, and does not heave her to again where she lies", () => {
    const w = offTheCove(3300, HOUR, 14), near = nearerPoint(w, cove(w));
    expect(near).toBeNull();
    // Set out past two miles by the stream, as she was at seed 12.
    w.reckoned!.y = cove(w).y + 2.1 * NAUTICAL_MILE;
    expect(nearerPoint(w, cove(w))).toBeNull();
    expect(execute(createSession(w, { scenario: "landing", seed: 1, autoPause: "off" }), "take us closer to the land").join("\n")).toMatch(/She's as near as I'd lay her, sir: /);
  });
});
