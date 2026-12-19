/**
 * French crews, not perfect (docs/design/french-crews.md, T98): each French escort's crew drawn within bounds, slower
 * and less sure than an average one at the guns and the sails; her officers sound.
 */
import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { drillPace } from "../../src/crew/gun-drill.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { drawFrenchCrew, FRENCH_CREW_BOUNDS, staysMishandled } from "../../src/ship/crews.ts";
import { STAYS_MISHANDLED } from "../../src/orders/captain.ts";

describe("a French crew drawn (T98)", () => {
  it("lies within its bounds in every figure, over many draws", () => {
    const rng = new Rng(7);
    for (let i = 0; i < 200; i++) {
      const c = drawFrenchCrew(rng);
      for (const [k, [lo, hi]] of Object.entries(FRENCH_CREW_BOUNDS)) {
        const x = c[k as keyof typeof FRENCH_CREW_BOUNDS]!;
        expect(x, k).toBeGreaterThanOrEqual(lo);
        expect(x, k).toBeLessThanOrEqual(hi);
      }
      expect(c.stays).toBeCloseTo(staysMishandled(c.training), 9);
    }
  });

  it("is slower at the guns and the sails than an average crew, and her officers no worse", () => {
    const rng = new Rng(3);
    for (let i = 0; i < 50; i++) {
      const c = drawFrenchCrew(rng);
      expect(drillPace(c.gunnery!)).toBeGreaterThan(1.05);
      expect(c.training).toBeLessThanOrEqual(0.5);
      expect(c.seamanship).toBeGreaterThanOrEqual(0.45);
    }
  });

  it("mishandles a quarter of tacks at 0.1, one in seven at 0.3 (as every captain did before), one in twenty at 0.5", () => {
    expect(staysMishandled(0.1)).toBeCloseTo(0.25, 9);
    expect(staysMishandled(0.3)).toBeCloseTo(STAYS_MISHANDLED, 9);
    expect(staysMishandled(0.5)).toBeCloseTo(0.05, 9);
    expect(staysMishandled(0)).toBeCloseTo(0.25, 9);
    expect(staysMishandled(0.9)).toBeCloseTo(0.05, 9);
  });

  it("in the first command each escort has her own, the same at the same seed; the Pelican and the merchants keep theirs", () => {
    const a = createFirstCommand(4), b = createFirstCommand(4);
    const crew = (w: typeof a, id: string) => w.ships.find((v) => v.id === id)!.ship.crew;
    expect(crew(a, "vigilante")).toEqual(crew(b, "vigilante"));
    expect(crew(a, "vigilante")).not.toEqual(crew(a, "furet"));
    expect(crew(a, "vigilante").stays).toBeDefined();
    expect(crew(a, "furet").stays).toBeDefined();
    expect(crew(a, "pelican").stays).toBeUndefined();
    expect(crew(a, "marie-jeanne").stays).toBeUndefined();
  });
});
