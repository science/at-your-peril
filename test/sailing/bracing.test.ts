/**
 * Shivering and filling take the time to brace the yards round (docs/design/keeping-station.md,
 * K1): a sail ordered to shiver keeps drawing, less and less, while its yard comes to the wind,
 * and flogs only once it has lifted. Filled again, it draws as its yard comes back.
 */
import { describe, expect, it } from "vitest";
import { DT, env, frigate, run } from "./support.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { TRIM_GROUPS } from "../../src/ship/types.ts";
import { apparentWind } from "../../src/sailing/apparent.ts";
import { bestBrace, clampBrace, GROUP_KIND } from "../../src/sailing/trim.ts";

const E = env(270, 14); // force 4, wind on her larboard beam as she heads north

/** Settled on a beam reach under topsails, then the main topsail's mode set; its forward force each step after. */
function shiverMain(mode: "luff" | "auto", seconds: number, before = 60) {
  const ship = frigate("topsails", 0, 5);
  let prior = run(ship, E, before, { holdHeading: true }).sailForces["main-topsail"]!.x;
  if (mode === "auto") { ship.trim.main.mode = "luff"; prior = run(ship, E, 30, { holdHeading: true }).sailForces["main-topsail"]!.x; }
  ship.trim.main.mode = mode;
  const fx: number[] = [], flogging: (string | undefined)[] = [];
  run(ship, E, seconds, { holdHeading: true, each: (_t, tel) => { fx.push(tel.sailForces["main-topsail"]!.x); flogging.push(tel.canvas["main-topsail"]?.flogging ?? undefined); } });
  return { fx, flogging, ship, prior };
}

describe("shivering a topsail takes the time to brace its yard to the wind", () => {
  it("the first step after the order it still draws", () => {
    const { fx, prior } = shiverMain("luff", 2);
    expect(prior).toBeGreaterThan(0);
    expect(fx[0]!).toBeGreaterThan(0.6 * prior);
  });

  it("its drive falls away over some seconds, and it flogs only once lifted", () => {
    const { fx, flogging } = shiverMain("luff", 30);
    const lifted = flogging.findIndex((f) => f === "shivering");
    expect(lifted * DT).toBeGreaterThanOrEqual(4);
    expect(lifted * DT).toBeLessThanOrEqual(20);
    for (let i = 0; i < lifted; i++) expect(flogging[i]).toBeUndefined();
    expect(fx[lifted]!).toBeLessThanOrEqual(0); // lifted: drag only
    expect(flogging.slice(lifted).every((f) => f === "shivering")).toBe(true);
  });

  it("filled again, it draws as its yard comes back, not at once", () => {
    const { fx, ship, prior } = shiverMain("auto", 30);
    expect(prior).toBeLessThanOrEqual(0);
    expect(fx[0]!).toBeLessThan(0.5 * fx[fx.length - 1]!);
    expect(fx[fx.length - 1]!).toBeGreaterThan(0);
    expect(ship.trim.main.mode).toBe("auto");
  });
});

describe("each group of sails is braced as a search of its own would brace it", () => {
  // The step makes the search once for all the groups it is the same for. Here every group is
  // checked against a search made for it alone, each step, on three points of sailing: by the
  // wind, with the wind on the quarter, and dead before it in a sea that yaws her, the jib sheeted
  // to one side and the spanker to the other (each then keeps its own side).
  const rig = APOLLO.rig;
  for (const [name, windFrom, sea] of [["close-hauled", 60, 0], ["the wind on the quarter", 140, 1], ["dead before the wind, goose-winged", 178, 2]] as const) {
    it(name, () => {
      const ship = frigate("plain sail", 0, 6), e = env(windFrom, 16, sea);
      ship.trim.head.brace = 60;
      ship.trim.spanker.brace = -60;
      let before = TRIM_GROUPS.map((g) => ship.trim[g].brace), awa = apparentWind(ship, e.wind, e.current).awa;
      const sides = new Set<number>();
      run(ship, e, 180, { each: (t) => {
        TRIM_GROUPS.forEach((g, i) => {
          const kind = GROUP_KIND[g], was = before[i]!;
          const target = clampBrace(rig, kind, bestBrace(rig, kind, awa, was));
          const rate = (kind === "square" ? rig.braceRate : rig.sheetRate) * DT;
          const moved = was + Math.max(-rate, Math.min(rate, target - was));
          expect(ship.trim[g].brace, `${g} at ${t} s`).toBe(kind === "square" ? clampBrace(rig, kind, moved) : moved);
        });
        if (t < 20) sides.add(Math.sign(ship.trim.head.brace) * Math.sign(ship.trim.spanker.brace));
        before = TRIM_GROUPS.map((g) => ship.trim[g].brace);
        awa = apparentWind(ship, e.wind, e.current).awa;
      } });
      if (windFrom === 178) expect(sides.has(-1), "the jib and the spanker on opposite sides for a time").toBe(true);
    });
  }
});
