/**
 * Her speed astern against her speed ahead under the same sail (docs/design/laying-aback.md, L7).
 *
 * The user's rule (2026-12-08): sternway is dramatically worse than sailing close-hauled, and tops
 * out at about three knots. Her heading is held, so that the balance of the rig and the helmsman
 * are out of it. Ahead she is close-hauled, six points from the wind, her sails trimmed. Astern
 * she lies four points from the same wind under the same sail, square sails aback and the
 * fore-and-aft sails spilled.
 */
import { describe, expect, it } from "vitest";
import { TRIM_GROUPS, type TrimGroupId } from "../../src/ship/types.ts";
import { env, frigate, run, toKnots } from "./support.ts";

const SETTLE = 900; // s: long enough for her to come to a steady speed either way

/** Her steady speed astern (knots) with these groups aback and the rest spilled, four points from the wind. */
function astern(preset: string, windKn: number, aback: TrimGroupId[]): number {
  const s = frigate(preset, 45, 0);
  for (const g of TRIM_GROUPS) s.trim[g].mode = aback.includes(g) ? "aback" : "luff";
  run(s, env(0, windKn), SETTLE, { holdHeading: true });
  return -toKnots(s.u);
}

/** Her steady speed (knots) close-hauled in the same wind under the same sail. */
function closeHauled(preset: string, windKn: number): number {
  const s = frigate(preset, 62, 3);
  run(s, env(0, windKn), SETTLE, { holdHeading: true });
  return toKnots(s.u);
}

describe("sternway measured: her speed astern against her speed close-hauled under the same sail", () => {
  for (const [preset, windKn] of [["topsails", 13], ["plain sail", 13], ["topsails", 19], ["plain sail", 19], ["topsails", 27]] as const) {
    it(`${preset} in ${windKn} knots of wind: all aback she goes astern at under half her speed close-hauled, and the after yards alone give less`, () => {
      const ahead = closeHauled(preset, windKn);
      const all = astern(preset, windKn, ["fore", "main", "mizzen"]), after = astern(preset, windKn, ["main", "mizzen"]);
      expect(all).toBeGreaterThan(1.5); // she does go astern: a sternboard is still to be had
      expect(all / ahead).toBeLessThan(0.5);
      expect(after).toBeLessThan(all);
    });
  }

  it("no sail and no wind she could carry it in sends her astern at much over three knots", () => {
    expect(astern("topsails", 27, ["fore", "main", "mizzen"])).toBeLessThan(3.1);
    expect(astern("plain sail", 19, ["fore", "main", "mizzen"])).toBeLessThan(3.1);
  });

  it("a little sternway costs her little more than it did: at half a knot the hull resists under three times as much as going ahead", () => {
    // Coasting with no sail set and no wind, from half a knot astern and from half a knot ahead: the way lost in a minute.
    const back = frigate("bare poles", 0, 0), fwd = frigate("bare poles", 0, 0.5);
    back.u = -fwd.u;
    run(back, env(0, 0), 60, { holdHeading: true });
    run(fwd, env(0, 0), 60, { holdHeading: true });
    const lostAstern = 0.5 - toKnots(-back.u), lostAhead = 0.5 - toKnots(fwd.u);
    expect(lostAstern).toBeGreaterThan(lostAhead * 1.5);
    expect(lostAstern).toBeLessThan(lostAhead * 3);
  });
});
