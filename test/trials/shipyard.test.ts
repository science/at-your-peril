/**
 * Sea trials for any class (docs/design/the-first-command.md, S3): every class in service has her
 * trials, so `npm run trials -- <class>` and the calibration run for each.
 */
import { describe, expect, it } from "vitest";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";
import { CALIBRATIONS } from "../../src/trials/calibrate.ts";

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
});
