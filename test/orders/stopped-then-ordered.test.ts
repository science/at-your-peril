/** Stopped by "stop the ship", her sails all spilled, and then ordered somewhere: the master gets her under way for it (found writing the lessons, 2026-12-30: she lay there with the helm his). */
import { describe, expect, it } from "vitest";
import { issueSteps } from "../../src/orders/orders.ts";
import { stop as layAllAback } from "../../src/orders/deck.ts";
import { ours } from "../../src/orders/world.ts";
import { createObject } from "../../src/objects/objects.ts";
import { KNOT } from "../../src/core/units.ts";
import { frigateAtSea, sail } from "./support.ts";
import type { OrderSpec } from "../../src/orders/types.ts";

function stopped() {
  const w = frigateAtSea({ preset: "topsails", speedKn: 4, windKn: 13, heading: 65, seed: 1 });
  w.objects.push(createObject("can", { id: "red", name: "the red buoy", x: 1800, y: -1800 }));
  layAllAback(w);
  sail(w, 240, (t) => t.includes("WayOff"));
  return w;
}

describe("ordered somewhere with her sails spilled", () => {
  for (const spec of [{ kind: "make-for", target: "red", name: "the red buoy" }, { kind: "bring-to", target: "red", name: "the red buoy" }, { kind: "steer", heading: 110 }, { kind: "full-and-by" }] as OrderSpec[]) {
    it(`${spec.kind}: she is got under way for it`, () => {
      const w = stopped();
      expect(ours(w).ship.u / KNOT).toBeLessThan(1.5);
      issueSteps(w, [spec]);
      sail(w, 360, () => false);
      expect(ours(w).ship.u / KNOT).toBeGreaterThan(3);
      expect(ours(w).order?.spec.kind ?? "done").not.toBe("under-way");
    });
  }
});
