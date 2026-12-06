/**
 * Shivering and filling take the time to brace the yards round (docs/design/keeping-station.md,
 * K1): a sail ordered to shiver keeps drawing, less and less, while its yard comes to the wind,
 * and flogs only once it has lifted. Filled again, it draws as its yard comes back.
 */
import { describe, expect, it } from "vitest";
import { DT, env, frigate, run } from "./support.ts";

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
