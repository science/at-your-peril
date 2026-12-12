/**
 * Ticket T28 (the playtest, seed 3 real, 08:47): "heave to" running before a light air, and "Hove to, sir."
 * a minute later with two knots on and the wind on her quarter. Backing the main topsail with the wind aft
 * slows her under the hove-to speed before she has come up to the wind. Hove to, she lies with the wind
 * forward of her beam.
 */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { envOf, ours } from "../../src/orders/world.ts";
import { frigateAtSea, sail } from "./support.ts";

describe("hove to from running (T28)", () => {
  it.each([[0, 3], [20, 3], [40, 4]])("running %i degrees off dead before it at %i knots: hove to only with the wind forward of the beam", (off, kn) => {
    const w = frigateAtSea({ preset: "all plain sail", heading: off, windFrom: 180, windKn: 6, speedKn: kn });
    issueOrder(w, { kind: "heave-to" });
    const es = sail(w, 20 * 60, (types) => types.includes("ManoeuvreCompleted"));
    expect(es.some((e) => e.type === "ManoeuvreCompleted")).toBe(true);
    const twa = Math.abs(norm180(envOf(w).wind.dir - ours(w).ship.heading));
    expect(twa).toBeLessThanOrEqual(90);
  });
});
