/**
 * The fight measure's look at the lugger's support of the brig (tickets.md, T171, 1): each minute the brig fights,
 * whether the lugger lies within SUPPORT_RANGE of him; and, he struck, whether she keeps to windward of the sloop.
 */
import { describe, expect, it } from "vitest";
import { gameLine, playTask, summary, SUPPORT_RANGE, supportNow, windwardNow } from "../../scripts/escorts.ts";
import { CABLE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { ours, type World } from "../../src/orders/world.ts";

const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;

/** The brig fighting the sloop `toSloop` cables from her, the lugger `toBrig` cables from him. */
function scene(toSloop: number, toBrig: number): World {
  const w = createFirstCommand(1), us = ours(w).ship, brig = ship(w, "vigilante"), f = ship(w, "furet");
  Object.assign(brig.ship, { x: us.x + toSloop * CABLE, y: us.y });
  Object.assign(f.ship, { x: brig.ship.x, y: brig.ship.y + toBrig * CABLE });
  for (const v of [brig, f]) captainOf(v)!.fighting = true;
  return w;
}

describe("the lugger's support of the brig, measured (T171)", () => {
  it("counts a minute he fights, and whether she is within four cables of him", () => {
    expect(SUPPORT_RANGE).toBe(4 * CABLE);
    expect(supportNow(scene(3, 3))).toBe("within");
    expect(supportNow(scene(3, 5))).toBe("beyond");
  });

  it("no minute counts while the sloop is out of his reach, he does not fight, or either has struck", () => {
    expect(supportNow(scene(9, 3))).toBeNull();
    const idle = scene(3, 3);
    captainOf(ship(idle, "vigilante"))!.fighting = false;
    expect(supportNow(idle)).toBeNull();
    for (const id of ["vigilante", "furet"]) {
      const w = scene(3, 3);
      rulingsOf(ship(w, id)).beaten = { t: 0, why: "men" };
      expect(supportNow(w), id).toBeNull();
    }
  });

  it("the brig struck, whether she is to windward of the sloop or to leeward", () => {
    const w = scene(3, 3), us = ours(w).ship, f = ship(w, "furet"), r = (w.wind.meanDir * Math.PI) / 180;
    expect(windwardNow(w)).toBeNull();
    rulingsOf(ship(w, "vigilante")).beaten = { t: 0, why: "men" };
    Object.assign(f.ship, { x: us.x + 600 * Math.sin(r), y: us.y + 600 * Math.cos(r) });
    expect(windwardNow(w)).toBe("windward");
    Object.assign(f.ship, { x: us.x - 600 * Math.sin(r), y: us.y - 600 * Math.cos(r) });
    expect(windwardNow(w)).toBe("leeward");
  });

  it("each game's line and the group's sum say it", () => {
    const g = playTask({ plan: "straight", seed: 1, damage: "real", escorts: "coordinated", o: { limit: 5 } });
    expect(g.support).toEqual({ within: 0, of: 0 });
    const shown = { ...g, support: { within: 6, of: 10 }, after: { windward: 3, leeward: 1 }, lugger: "away" as const };
    expect(gameLine(shown)).toContain("lugger within 4 cables of the brig 6 of his 10 min fighting; he struck, to windward 3 min, to leeward 1; she got away");
    expect(summary([shown, { ...shown, support: { within: 0, of: 0 } }])).toContain("lugger supporting 60% of the brig's fighting; got away in 2");
  }, 60_000);
});
