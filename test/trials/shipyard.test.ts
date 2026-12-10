/**
 * Sea trials for any class (docs/design/the-first-command.md, S3): every class in service has her
 * trials, so `npm run trials -- <class>` and the calibration run for each.
 */
import { describe, expect, it } from "vitest";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";
import { CALIBRATIONS, FRICTION_PER_M2 } from "../../src/trials/calibrate.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { CHASSE_MAREE } from "../../src/ship/classes/chasse-maree.ts";
import { CUTTER } from "../../src/ship/classes/cutter.ts";
import { LUGGER } from "../../src/ship/classes/lugger.ts";
import { wettedSurface } from "../../src/ship/hull.ts";

describe("sea trials for any class", () => {
  it("every class in service has her targets, her fitted figures and the polar's wind and sail plan", () => {
    for (const cls of SHIP_CLASSES) {
      const spec = CALIBRATIONS[cls.id];
      expect(spec, cls.id).toBeDefined();
      expect(spec!.cls).toBe(cls);
      expect(spec!.targets.length, cls.id).toBeGreaterThan(0);
      expect(spec!.params.length, cls.id).toBeGreaterThan(0);
      expect(spec!.polar.windKn, cls.id).toBeGreaterThan(0);
      expect(Object.keys(cls.presets), cls.id).toContain(spec!.polar.preset);
      for (const t of spec!.targets) expect(Object.keys(cls.presets), `${cls.id}: ${t.label}`).toContain(t.preset);
    }
  });

  // Skin friction is the water on a coppered or tarred hull: per square metre of wetted surface it is the
  // same for every ship of the period, and it is what governs her speed in a light air, where wave-making
  // is nothing. The two frigates, fitted to the 1828 report's figures, came to 4.35 and 4.40. A fit left
  // free bought the brig her force-5 speed with 7.4 (she was a slug in light airs) and the lugger hers
  // with 1.9 (a flyer). The cutter, an open clinker boat with ten men in her, is left out.
  it("every ship's hull friction per square metre of wetted surface is the frigates', within a tenth", () => {
    for (const cls of [...SHIP_CLASSES, LUGGER, CHASSE_MAREE].filter((c) => !c.boat)) {
      const perM2 = cls.hull.resistanceCoeff / wettedSurface(cls.hull);
      expect(perM2, cls.id).toBeGreaterThan(FRICTION_PER_M2 * 0.9);
      expect(perM2, cls.id).toBeLessThan(FRICTION_PER_M2 * 1.1);
    }
  });

  it("wetted surface by Denny and Mumford's rule: the Apollo's about 610 m², the cutter's about 9", () => {
    expect(wettedSurface(APOLLO.hull)).toBeGreaterThan(580);
    expect(wettedSurface(APOLLO.hull)).toBeLessThan(640);
    expect(wettedSurface(CUTTER.hull)).toBeCloseTo(9, 0);
  });
});
