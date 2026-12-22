import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { CHASSE_MAREE } from "../../src/ship/classes/chasse-maree.ts";
import { CUTTER } from "../../src/ship/classes/cutter.ts";
import { LUGGER } from "../../src/ship/classes/lugger.ts";
import { canvasCheck, floggingLimit } from "../../src/sailing/canvas.ts";
import { rigCheck, sectionStrengths } from "../../src/sailing/rig-loads.ts";
import { stepShip, type Telemetry } from "../../src/sailing/step.ts";
import { apparentWind } from "../../src/sailing/apparent.ts";
import { trimToWind } from "../../src/sailing/trim.ts";
import type { ShipState, TrimMode } from "../../src/ship/types.ts";
import { AVERAGE_CREW } from "../../src/ship/types.ts";
import { DT, env, frigate } from "./support.ts";

/**
 * Canvas that splits (docs/design/working-the-sails.md, R4): canvas out but not drawing flogs, and
 * above its limit it may split; drawing canvas pressed past its rating splits, usually before its
 * spar carries away; flogging canvas strains its spar.
 */

const SPEC = (id: string) => APOLLO.sails.find((s) => s.id === id)!;

type How = "let-fly" | "spilled" | "shivering" | "gear";

/** Put one sail in the way given; a shivering sail is set with its mast's yards luffed. */
function out(ship: ShipState, id: string, how: How): void {
  const s = ship.sails[id]!;
  s.stage = how === "gear" ? "gear" : how === "shivering" ? "set" : "flying";
  s.letFly = how === "let-fly";
  if (how === "shivering") ship.trim[SPEC(id).trim].mode = "luff" satisfies TrimMode;
}

/**
 * Seconds until the sail splits, held stopped head to wind on the beam in a steady wind (or
 * Infinity within `limit` seconds).
 */
function secondsToSplit(id: string, how: How, windKn: number, seed: number, limit = 1800): number {
  const ship = frigate("bare poles", 0, 0);
  out(ship, id, how);
  const rng = new Rng(seed);
  for (let t = 0; t < limit; t += DT) {
    const tel = stepShip(ship, APOLLO, env(90, windKn), DT, rng);
    ship.heading = 0; ship.r = 0; ship.u = 0; ship.v = 0;
    if (canvasCheck(ship, tel.canvas, DT, rng).length) return t;
  }
  return Infinity;
}

/** A frigate full and by on the larboard tack (wind from the north), yards trimmed to the wind. */
function fullAndBy(preset: string, windKn: number, speedKn: number): ShipState {
  const ship = frigate(preset, 67.5, speedKn);
  trimToWind(ship, APOLLO, apparentWind(ship, env(0, windKn).wind, { east: 0, north: 0 }).awa);
  return ship;
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const SEEDS = Array.from({ length: 24 }, (_, i) => i + 1);

describe("the limits of canvas", () => {
  it("light canvas flogs safely to about 22 knots let fly, heavy to about 28; shivering 5 more, in its gear 17 more", () => {
    const tg = SPEC("fore-topgallant"), ts = SPEC("main-topsail");
    expect(floggingLimit(tg, APOLLO, "let-fly", AVERAGE_CREW)).toBeCloseTo(22, 6);
    expect(floggingLimit(ts, APOLLO, "let-fly", AVERAGE_CREW)).toBeCloseTo(28, 6);
    expect(floggingLimit(tg, APOLLO, "shivering", AVERAGE_CREW)).toBeCloseTo(27, 6);
    expect(floggingLimit(ts, APOLLO, "gear", AVERAGE_CREW)).toBeCloseTo(45, 6);
    // Staysails and the jib are light canvas; the courses and the spanker heavy.
    expect(floggingLimit(SPEC("jib"), APOLLO, "let-fly", AVERAGE_CREW)).toBeCloseTo(22, 6);
    expect(floggingLimit(SPEC("main-course"), APOLLO, "let-fly", AVERAGE_CREW)).toBeCloseTo(28, 6);
    expect(floggingLimit(SPEC("spanker"), APOLLO, "let-fly", AVERAGE_CREW)).toBeCloseTo(28, 6);
  });

  it("a lugger's fore, main and mizzen lugs are heavy canvas, as a smack's working sails were; her topsails and jib light (T181)", () => {
    for (const cls of [LUGGER, CHASSE_MAREE]) {
      const limit = (id: string) => floggingLimit(cls.sails.find((s) => s.id === id)!, cls, "let-fly", AVERAGE_CREW);
      for (const id of ["fore-lug", "main-lug", "mizzen-lug"]) expect(limit(id), `${cls.id} ${id}`).toBeCloseTo(28, 6);
      for (const id of ["fore-lug-topsail", "main-lug-topsail", "jib"]) expect(limit(id), `${cls.id} ${id}`).toBeCloseTo(22, 6);
    }
  });

  it("a boat's lugs are light canvas, both of them (Steel: No. 7 or 8)", () => {
    for (const s of CUTTER.sails) expect(floggingLimit(s, CUTTER, "let-fly", AVERAGE_CREW), s.id).toBeCloseTo(22, 6);
  });

  it("a spilled sail, being clewed up, flogs at a shivering sail's risk; a poor crew adds risk, a good one none", () => {
    const tg = SPEC("fore-topgallant");
    expect(floggingLimit(tg, APOLLO, "spilled", AVERAGE_CREW)).toBeCloseTo(27, 6);
    expect(floggingLimit(tg, APOLLO, "spilled", { ...AVERAGE_CREW, training: 0 })).toBeLessThan(25);
    expect(floggingLimit(tg, APOLLO, "spilled", { ...AVERAGE_CREW, training: 1 })).toBeCloseTo(27, 6);
  });

  it("no canvas splits in force 4, whatever its stage", () => {
    for (const how of ["let-fly", "spilled", "shivering", "gear"] as const) {
      for (const id of ["fore-royal", "fore-topgallant", "main-topsail", "main-course", "jib"]) {
        const ship = frigate("all plain sail", 50, 6);
        out(ship, id, how);
        // Half a minute for a yard ordered to shiver to come to the wind (keeping-station.md, K1).
        let tel = stepShip(ship, APOLLO, env(0, 15), DT, new Rng(1));
        for (let t = DT; t < 30; t += DT) tel = stepShip(ship, APOLLO, env(0, 15), DT, new Rng(1));
        // At most a chance in twenty of it splitting in ten minutes.
        expect(1 - Math.exp(-tel.canvas[id]!.rate * 600), `${id} ${how}`).toBeLessThan(0.05);
      }
    }
  });
});

describe("canvas that flogs", () => {
  it("a topgallant let fly in force 7 splits within about a minute; shivering later; in its gear it holds", () => {
    const flying = mean(SEEDS.map((s) => secondsToSplit("fore-topgallant", "let-fly", 30, s)));
    const shivering = mean(SEEDS.map((s) => secondsToSplit("fore-topgallant", "shivering", 30, s)));
    expect(flying).toBeLessThan(75);
    expect(shivering).toBeGreaterThan(2 * flying);
    expect(SEEDS.slice(0, 4).every((s) => secondsToSplit("fore-topgallant", "gear", 30, s, 1200) === Infinity)).toBe(true);
  });

  it("in its gear into a gale it lasts tens of minutes, and then blows loose", () => {
    const t = mean(SEEDS.slice(0, 8).map((s) => secondsToSplit("fore-topgallant", "gear", 37, s, 7200)));
    expect(t).toBeGreaterThan(300);
    expect(t).toBeLessThan(7200);
  });

  it("flogging canvas above its limit adds to its spar's stress; below it, only its drag", () => {
    const stressOf = (windKn: number) => {
      const ship = frigate("bare poles", 0, 0);
      out(ship, "fore-topgallant", "let-fly");
      const tel = stepShip(ship, APOLLO, env(90, windKn), DT, new Rng(1));
      const drag = Math.hypot(tel.sailForces["fore-topgallant"]!.x, tel.sailForces["fore-topgallant"]!.y);
      return { load: tel.sectionStress["fore-topgallant"]! * sectionStrengths(APOLLO)["fore-topgallant"]!, drag };
    };
    const calm = stressOf(12), gale = stressOf(34);
    expect(calm.load).toBeCloseTo(calm.drag, 0);
    expect(gale.load).toBeGreaterThan(1.5 * gale.drag);
  });
});

describe("canvas that draws", () => {
  it("never splits within its rating: all plain sail at the top of force 5, full and by", () => {
    const ship = fullAndBy("all plain sail", 21, 6);
    let worst = 0;
    const rng = new Rng(1);
    for (let t = 0; t < 300; t += DT) {
      const tel = stepShip(ship, APOLLO, env(0, 21), DT, rng);
      ship.heading = 67.5; ship.r = 0;
      worst = Math.max(worst, ...Object.values(tel.canvas).map((c) => c.rate));
    }
    expect(worst).toBe(0);
  });

  it("overpressed (all plain sail at the top of force 6), the canvas usually splits before its spar carries away, and the split eases the spar", () => {
    let canvasFirst = 0, eased = 0;
    for (const seed of SEEDS) {
      const ship = fullAndBy("all plain sail", 27, 7);
      const rng = new Rng(seed);
      for (let t = 0; t < 1800; t += DT) {
        const tel: Telemetry = stepShip(ship, APOLLO, env(0, 27), DT, rng);
        ship.heading = 67.5; ship.r = 0;
        const split = canvasCheck(ship, tel.canvas, DT, rng);
        const lost = rigCheck(ship, APOLLO, tel.sectionStress, DT, rng);
        if (split.length && !lost.length) {
          canvasFirst++;
          const section = SPEC(split[0]!).section;
          const after = stepShip(ship, APOLLO, env(0, 27), DT, rng).sectionStress[section] ?? 0;
          if (after < tel.sectionStress[section]!) eased++;
          break;
        }
        if (lost.length) break;
      }
    }
    expect(canvasFirst / SEEDS.length).toBeGreaterThanOrEqual(0.7);
    expect(eased).toBe(canvasFirst);
  });
});

describe("a split sail", () => {
  it("draws no more, rolls no more, and a crew's job to set it is dropped", () => {
    const ship = frigate("bare poles", 0, 0);
    out(ship, "fore-topgallant", "let-fly");
    const rng = new Rng(2);
    let split: string[] = [];
    for (let t = 0; t < 600 && !split.length; t += DT) {
      const tel = stepShip(ship, APOLLO, env(90, 34), DT, rng);
      split = canvasCheck(ship, tel.canvas, DT, rng);
    }
    expect(split).toEqual(["fore-topgallant"]);
    const s = ship.sails["fore-topgallant"]!;
    expect(s.split).toBe(true);
    expect(s.letFly).toBeFalsy();
    const tel = stepShip(ship, APOLLO, env(90, 34), DT, rng);
    expect(tel.canvas["fore-topgallant"]).toBeUndefined();
  });

  it("rolls under its own label, so a replay splits it at the same moment", () => {
    const a = SEEDS.slice(0, 3).map((s) => secondsToSplit("fore-topgallant", "let-fly", 30, s));
    const b = SEEDS.slice(0, 3).map((s) => secondsToSplit("fore-topgallant", "let-fly", 30, s));
    expect(a).toEqual(b);
    const ship = frigate("bare poles", 0, 0);
    out(ship, "fore-topgallant", "let-fly");
    const rng = new Rng(1);
    const log: { label: string }[] = [];
    rng.attachLog(log as never);
    const tel = stepShip(ship, APOLLO, env(90, 34), DT, rng);
    canvasCheck(ship, tel.canvas, DT, rng);
    expect(log.map((d) => d.label)).toContain("sail.split.fore-topgallant");
  });
});
