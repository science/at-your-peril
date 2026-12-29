/**
 * "Hove to, sir" is said when it is so (the user's UAT, 2026-12-28, T273): under a staysail alone he said it within half a minute, with a knot and
 * a half on her and no topsail yet set to back, and she ran on to the sand.
 */
import { describe, expect, it } from "vitest";
import { toKnots } from "../../src/core/units.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { frigateAtSea, sail } from "./support.ts";

/** How she is when he says that she is hove to: her main topsail, and her way (kn); null if he has not said it in half an hour. */
function saidHoveTo(w: World): { t: number; topsail: string; kn: number } | null {
  for (let t = 1; t <= 1800; t++) {
    if (sail(w, 1).some((e) => e.type === "ManoeuvreCompleted" && e.data?.kind === "heave-to")) return { t, topsail: ours(w).ship.sails["main-topsail"]!.stage, kn: toKnots(ours(w).ship.u) };
  }
  return null;
}

describe("hove to, and said to be", () => {
  it("under little sail, he waits for the topsail that he backs", () => {
    const w = frigateAtSea({ preset: "bare poles", heading: 90, windKn: 9, speedKn: 1.7 });
    issueOrder(w, { kind: "make-sail", preset: "topsails" });
    issueOrder(w, { kind: "heave-to" });
    const said = saidHoveTo(w);
    expect(said).not.toBeNull();
    expect(said!.topsail).toBe("set");
    expect(said!.t).toBeGreaterThan(60);
  });

  it("with no topsail coming, slow and up to the wind, she is hove to as well as she can be", () => {
    const w = frigateAtSea({ preset: "bare poles", heading: 90, windKn: 9, speedKn: 1 });
    issueOrder(w, { kind: "heave-to" });
    expect(saidHoveTo(w)).not.toBeNull();
  });
});
