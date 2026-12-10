/**
 * Sternway: the helm goes amidships before she gathers much of it, and the captain is told
 * (the user, 2026-12-08; Boyd: "it is usual to secure the helm amidships").
 */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { toKnots } from "../../src/core/units.ts";
import { HELM_AMIDSHIPS_KN } from "../../src/crew/master.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { frigateAtSea, sail } from "./support.ts";

/** Close-hauled under topsails in a moderate breeze, then the after yards laid aback by hand and left. */
function aback() {
  const w = frigateAtSea({ preset: "topsails", heading: 60, windKn: 13, speedKn: 4 });
  issueOrder(w, { kind: "steer", heading: 60 });
  sail(w, 120);
  const trim = ours(w).ship.trim;
  trim.main.mode = "aback";
  trim.mizzen.mode = "aback";
  for (const g of ["fore", "head", "stay", "spanker"] as const) trim[g].mode = "luff";
  return w;
}

describe("the helm in sternway", () => {
  it("is put amidships once she has gathered half a knot astern, and the captain told once", () => {
    const w = aback();
    const events = sail(w, 300);
    const said = events.filter((e) => e.type === "HelmAmidships");
    expect(said).toHaveLength(1);
    expect(said[0]!.significance).toBe(2);
    expect(describeEvent(said[0]!, w)).toBe("Master: She has sternway, sir: the helm is amidships.");
    const me = ours(w);
    expect(toKnots(me.ship.u)).toBeLessThan(-HELM_AMIDSHIPS_KN);
    expect(me.ship.rudderCmd).toBe(0);
    expect(Math.abs(me.ship.rudder)).toBeLessThan(1);
  });

  it("is not said while she only loses her way", () => {
    const w = aback();
    const events = sail(w, 300, (types) => toKnots(ours(w).ship.u) < 0.2 || types.includes("HelmAmidships"));
    expect(events.some((e) => e.type === "HelmAmidships")).toBe(false);
  });

  it("steers again when she has headway once more", () => {
    const w = aback();
    sail(w, 300, (types) => types.includes("HelmAmidships"));
    for (const g of ["fore", "main", "mizzen", "head", "stay", "spanker"] as const) ours(w).ship.trim[g].mode = "auto";
    sail(w, 600, () => toKnots(ours(w).ship.u) > 2);
    expect(toKnots(ours(w).ship.u)).toBeGreaterThan(2);
    let steered = false;
    for (let t = 0; t < 120 && !steered; t++) { sail(w, 1); steered = ours(w).ship.rudderCmd !== 0; }
    expect(steered).toBe(true);
  });

  it("leaves a ship hove to alone: her helm stays a-lee", () => {
    const w = frigateAtSea({ preset: "topsails", heading: 60, windKn: 13, speedKn: 4 });
    issueOrder(w, { kind: "heave-to" });
    const events = sail(w, 600);
    expect(events.some((e) => e.type === "HelmAmidships")).toBe(false);
  });
});

describe("taken aback with sternway while the master has the work", () => {
  // Found 2026-12-08 when sternway was made slow (laying-aback.md, L7): head to wind, going astern at two
  // knots with the helm amidships, she lies so for hours. Her old, fast sternway threw her round of itself.
  /** Head to wind with her jib gone, in a fresh breeze, going astern. */
  function inIrons() {
    const w = frigateAtSea({ preset: "topsails", heading: 5, windKn: 22, speedKn: 0 });
    const me = ours(w);
    me.ship.sails.jib!.split = true;
    me.ship.sails.jib!.stage = "furled";
    me.ship.u = -1;
    return w;
  }
  const sailing = (w: ReturnType<typeof inIrons>) => toKnots(ours(w).ship.u) > 2 && Math.abs(norm180(w.wind.meanDir - ours(w).ship.heading)) > 45;

  it("beating to a mark, he boxes her off, and within ten minutes she is sailing again with the wind off her bow", () => {
    const w = inIrons();
    issueOrder(w, { kind: "beat-to", bearing: 0, distanceNm: 3 });
    const events = sail(w, 600, () => sailing(w));
    expect(events.some((e) => e.type === "ManoeuvrePhase" && e.data?.phase === "box off")).toBe(true);
    expect(sailing(w)).toBe(true);
  });

  it("the captain conning her himself, nothing is done for him: the helm is amidships and he is told", () => {
    const w = inIrons();
    issueOrder(w, { kind: "steer", heading: 300 });
    const events = sail(w, 300);
    expect(events.some((e) => e.type === "HelmAmidships")).toBe(true);
    expect(events.some((e) => e.type === "ManoeuvrePhase")).toBe(false);
  });
});
