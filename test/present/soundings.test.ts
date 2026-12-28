/** The soundings among what the captain is told at a glance (T220; the user's UAT, 2026-12-25): the last cast and when, and the chart's depth where the master has her. */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { FATHOM, keepCast } from "../../src/orders/lead.ts";
import { reckonedOf } from "../../src/orders/dead-reckoning.ts";
import { ours } from "../../src/orders/world.ts";
import { chartSays } from "../../src/coast/coast.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { soundingLines } from "../../src/present/soundings.ts";
import { slateLines } from "../../tools/deck/src/words.ts";
import { sailDrill } from "../../src/cli/scenarios.ts";

const chartLine = (w: Parameters<typeof soundingLines>[0]) => soundingLines(w).find((l) => l.startsWith("Chart:"));

describe("the soundings on the slate", () => {
  it("are the last cast with its ground and its age, and no bottom where none was found", () => {
    const w = landingLevel(1), me = ours(w), at = { x: me.ship.x, y: me.ship.y };
    keepCast(me, { t: w.t, ...at, fathoms: 7.25, bottom: "sand" });
    expect(soundingLines(w)[0]).toBe("Lead: 7¼ fathoms, sand (just now)");
    w.t += 12 * 60;
    expect(soundingLines(w)[0]).toBe("Lead: 7¼ fathoms, sand (12 min ago)");
    keepCast(me, { t: w.t, ...at, fathoms: null });
    expect(soundingLines(w)[0]).toBe("Lead: no bottom (just now)");
  });
  // The user, 2026-12-27: "I have to ask for the draught of the boat and a captain should already know this too".
  it("give the water under the keel in feet when it is little, and always what she draws", () => {
    const w = landingLevel(1), me = ours(w), at = { x: me.ship.x, y: me.ship.y };
    keepCast(me, { t: w.t, ...at, fathoms: 2.5, bottom: "sand" });
    expect(soundingLines(w)[0]).toBe("Lead: 2½ fathoms, sand, 4 ft under the keel (just now)");
    expect(soundingLines(w)).toContain("She draws 10 ft 10 in");
    keepCast(me, { t: w.t, ...at, fathoms: 7, bottom: "sand" });
    expect(soundingLines(w)[0]).toBe("Lead: 7 fathoms, sand (just now)");
  });
  it("give the chart's depth where the master has her, not where she is, while that is in soundings", () => {
    const w = landingLevel(1), r = w.reckoned!;
    r.x = 0; r.y = 600; const there = Math.round(chartSays(w, reckonedOf(w)) / FATHOM);
    expect(there).toBeLessThan(20); expect(chartLine(w)).toMatch(/^Chart: \d+ fathoms? where the master has her$/);
    ours(w).ship.x += 5000; const same = chartLine(w); ours(w).ship.x -= 5000; expect(chartLine(w)).toBe(same);
  });
  it("say how closely the master has her place", () => {
    expect(soundingLines(landingLevel(1)).at(-1)).toBe("Place: within two miles");
  });
  it("stand on the slate after the log, and nowhere that there is no coast", () => {
    const w = landingLevel(1), me = ours(w); keepCast(me, { t: w.t, x: me.ship.x, y: me.ship.y, fathoms: 9, bottom: "shell" });
    const f = captainFrame(w), lines = slateLines(f.told, [], [], f.soundings);
    expect(lines[lines.findIndex((l) => l.startsWith("Log ")) + 1]).toMatch(/^Lead: 9 fathoms, shell/);
    expect(captainFrame(sailDrill(1)).soundings).toBeUndefined();
  });
});
