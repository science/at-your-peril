import { describe, expect, it } from "vitest";
import { bandOf } from "../../src/crew/company.ts";
import { crewCompany, crewQuality } from "../../src/crew/enemy-company.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { ours } from "../../src/orders/world.ts";
import { GUN_BRIG } from "../../src/ship/classes/gun-brig.ts";
import { FRENCH_CREW_BOUNDS } from "../../src/ship/crews.ts";
import { AVERAGE_CREW } from "../../src/ship/types.ts";

describe("the enemy's company, from her drawn crew (the-ships-company-plan.md, K4)", () => {
  it("an average crew's men are ordinary; a crew drilled worst is a band below", () => {
    expect(crewQuality(AVERAGE_CREW)).toBeCloseTo(0, 6);
    expect(crewQuality({ ...AVERAGE_CREW, training: FRENCH_CREW_BOUNDS.training[0] })).toBeCloseTo(-2, 6);
    expect(crewQuality({ ...AVERAGE_CREW, training: 0 })).toBeGreaterThanOrEqual(-3);
    expect(crewQuality({ ...AVERAGE_CREW, training: 1 })).toBeLessThanOrEqual(3);
  });

  it("every group of her quarter bill takes the crew's quality, its confidence and belief ordinary", () => {
    const c = crewCompany(GUN_BRIG, { ...AVERAGE_CREW, training: 0.2 });
    const groups = Object.values(c.groups);
    expect(groups.length).toBeGreaterThan(2);
    for (const t of groups) expect(t).toEqual({ quality: crewQuality({ ...AVERAGE_CREW, training: 0.2 }), confidence: 0, belief: 0 });
    expect(bandOf(groups[0]!)).toBe("poor");
  });

  it("in the first command each French escort has her company from her drawn crew, and ours and the merchants none", () => {
    for (const seed of [1, 2, 3]) {
      const w = createFirstCommand(seed);
      const escorts = w.convoy!.vessels.filter((x) => x.role === "escort").map((x) => w.ships.find((s) => s.id === x.id)!);
      expect(escorts.length).toBe(2);
      for (const v of escorts) {
        expect(v.company).toEqual(crewCompany(v.cls, v.ship.crew));
        for (const t of Object.values(v.company!.groups)) expect(bandOf(t)).not.toBe("good");
      }
      expect(ours(w).company).toBeUndefined();
      const merchants = w.convoy!.vessels.filter((x) => x.role === "merchant").map((x) => w.ships.find((s) => s.id === x.id)!);
      for (const v of merchants) expect(v.company).toBeUndefined();
    }
  });
});
