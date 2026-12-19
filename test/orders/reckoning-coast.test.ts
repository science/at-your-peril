/**
 * The reckoning on a coast, by day and by night (T103, the user, 2026-12-18: "during the day, near a coast, a ship's
 * position is effectively perfect; at night, nonexistent"). By day the master fixes her by cross bearings on the
 * bay's charted points the deck makes out, each quarter hour; by night he cannot. A level that opens in the dark opens
 * with his doubt as it stands from the last of daylight, not with none.
 */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { placeAt } from "../../src/coast/places.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { doubtOf, doubtWords, FIX_DOUBT, reckonedOf, shiftReckoned, takeFix } from "../../src/orders/dead-reckoning.ts";
import { stepWorld, ours, type World } from "../../src/orders/world.ts";

const error = (w: World) => { const s = ours(w).ship, r = reckonedOf(w); return Math.hypot(s.x - r.x, s.y - r.y); };
const run = (w: World, s: number) => { for (const end = w.t + s; w.t < end - 1e-9;) stepWorld(w); };
/** The level begun, and she put two kilometres north of the Cap d'Erquy, the cape and Erquy in plain sight. */
function offTheCape(level: string): World {
  const w = SCENARIOS[level]!.create(1), cap = placeAt(w, "cap-erquy"), s = ours(w).ship;
  s.x = cap.x; s.y = cap.y + 2000;
  stepWorld(w);
  return w;
}

describe("the reckoning on a coast", () => {
  it("by day he fixes her by cross bearings on the bay's charted points, within a cable or two", () => {
    const w = offTheCape("raid");
    const fix = takeFix(w);
    expect(fix).not.toBeNull();
    const s = ours(w).ship;
    expect(Math.hypot(fix!.x - s.x, fix!.y - s.y)).toBeLessThan(2 * FIX_DOUBT);
  });

  it("by day a reckoning thrown out is put right within a quarter hour, and his doubt is a fix's", () => {
    const w = offTheCape("raid");
    shiftReckoned(w, 800, -600);
    run(w, 15 * 60);
    expect(error(w)).toBeLessThan(2 * FIX_DOUBT);
    expect(w.reckoned!.doubt!.by.kind).toBe("fix");
    expect(doubtOf(w)).toBeLessThan(2 * FIX_DOUBT);
  });

  it("asked her position after a fix by the land, he names the points by their names", () => {
    const w = offTheCape("raid");
    run(w, 15 * 60);
    shiftReckoned(w, 0, 500); // run on from the fix: he gives her place from it
    expect(execute(createSession(w, { autoPause: "off" }), "what is our position?").join("\n")).toMatch(/cross bearings on (the Cap d'Erquy and Erquy|Erquy and the Cap d'Erquy)/);
  });

  it("by night the bay's points give him no fix", () => {
    const w = offTheCape("raid-night");
    expect(takeFix(w)).toBeNull();
  });

  it("a level that opens in the dark opens with his doubt from the last of daylight, and he says so", () => {
    const w = SCENARIOS["raid-night"]!.create(1);
    stepWorld(w);
    expect(doubtOf(w)).toBeGreaterThan(3 * FIX_DOUBT);
    expect(doubtWords(w)).toMatch(/^No fix since daylight, sir: I'd not swear to her within /);
  });
});
