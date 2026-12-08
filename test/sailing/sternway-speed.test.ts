/**
 * Her speed astern against her speed ahead under the same sail (docs/design/laying-aback.md, L7).
 *
 * A measure, not a target. Her heading is held, so that the balance of the rig and the helmsman
 * are out of it: ahead she runs with the wind right aft and every sail drawing; astern she lies
 * four points from the wind with square sails aback and the fore-and-aft sails spilled. As the
 * model stands she goes astern about as fast as she runs. The proposal in the plan (the hull to
 * resist going astern four times as much as going ahead, where it is now half as much again)
 * brings it to about two thirds: when the user takes it, these bounds move with it.
 */
import { describe, expect, it } from "vitest";
import { TRIM_GROUPS, type TrimGroupId } from "../../src/ship/types.ts";
import { env, frigate, run } from "./support.ts";

const SETTLE = 900; // s: long enough for her to come to a steady speed either way

/** Her steady speed (m/s, astern negative) with these groups aback and the rest spilled, four points from the wind. */
function astern(preset: string, windKn: number, aback: TrimGroupId[]): number {
  const s = frigate(preset, 45, 0);
  for (const g of TRIM_GROUPS) s.trim[g].mode = aback.includes(g) ? "aback" : "luff";
  run(s, env(0, windKn), SETTLE, { holdHeading: true });
  return s.u;
}

/** Her steady speed (m/s) running before the same wind under the same sail. */
function running(preset: string, windKn: number): number {
  const s = frigate(preset, 180, 2);
  run(s, env(0, windKn), SETTLE, { holdHeading: true });
  return s.u;
}

describe("sternway measured: her speed astern against her speed ahead under the same sail", () => {
  for (const [preset, windKn] of [["topsails", 13], ["plain sail", 13], ["topsails", 19]] as const) {
    it(`${preset} in ${windKn} knots of wind: all aback she goes astern as fast as she runs; the after yards alone, six sevenths of it`, () => {
      const ahead = running(preset, windKn);
      const all = -astern(preset, windKn, ["fore", "main", "mizzen"]) / ahead;
      const after = -astern(preset, windKn, ["main", "mizzen"]) / ahead;
      expect(all).toBeGreaterThan(0.95);
      expect(all).toBeLessThan(1.07);
      expect(after).toBeGreaterThan(0.8);
      expect(after).toBeLessThan(0.92);
    });
  }
});
