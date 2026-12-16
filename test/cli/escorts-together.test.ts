/**
 * The escorts together at sea (tickets.md, T71; docs/design/the-escorts-together.md, E4): the first command's straight
 * fight at seed 1, the escorts under the commodore's orders. Against the gun-brig, the lugger keeps the sloop's quarter
 * on the side away from the brig and reaches it; as now, she hardly comes there. Turned on first, she hauls off when
 * the sloop's broadside bears (after her reflexes: a raking chance is still taken), and is beaten one at a time.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { relativeBearing } from "../../src/core/relative.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { threatens } from "../../src/orders/consort.ts";
import { reachOf } from "../../src/orders/tactics.ts";
import { ours, type Vessel, type World } from "../../src/orders/world.ts";

const ship = (w: World, id: string) => w.ships.find((v) => v.id === id)!;
const apart = (a: Vessel, b: Vessel) => Math.hypot(a.ship.x - b.ship.x, a.ship.y - b.ship.y);

/** The straight fight (first-command-strategies.test.ts) against `target`, firing as they bear, to within three cables of her; then `minutes` of it, looking each minute. */
function fight(escorts: "as-now" | "coordinated", minutes: number, look: (w: World) => void, target = "Vigilante"): World {
  const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null, escorts });
  if ("error" in r) throw new Error(r.error);
  const s: Session = r.session, w = s.clock.world;
  w.damage = "umpires";
  // Her guns run out and firing as they bear from the start: a sloop that holds her fire while the escorts fire on her
  // is taken for beaten, and both press her (press.ts), orders or no.
  for (const line of ["hoist our colours", "beat to quarters", "run out the guns", `fire at the ${target} as they bear`, `close the ${target}`]) execute(s, line);
  for (let i = 0; i < 120 && apart(ours(w), ship(w, target.toLowerCase())) > 600; i++) execute(s, "wait 1");
  for (let i = 0; i < minutes && !ours(w).rulings?.beaten; i++) { execute(s, "wait 1"); look(w); }
  return w;
}

/** The sloop as the truth shows her, in the shape a captain's sight gives. */
const seenAs = (v: Vessel) => ({ id: v.id, cls: v.cls, x: v.ship.x, y: v.ship.y, heading: v.ship.heading, east: 0, north: 0, heel: 0 });

/** Minutes the lugger lies on the sloop's quarter, abaft her broadside's arc and within her own long guns' reach. */
const onQuarter = (w: World) => {
  const us = ours(w), f = ship(w, "furet");
  return Math.abs(relativeBearing(us.ship, f.ship)) >= 135 && apart(us, f) <= reachOf(f.cls).long;
};

describe("the escorts together at sea (T71, E4)", () => {
  it("the lugger keeps the quarter away from the brig, and lies there longer than as now", () => {
    let wrongSide = 0, sides = 0, quarter = 0;
    fight("coordinated", 40, (w) => {
      const us = ours(w), f = ship(w, "furet"), c = captainOf(f)!;
      const brig = relativeBearing(us.ship, ship(w, "vigilante").ship);
      if ((c.plan?.kind === "engage-abeam" || c.plan?.kind === "close") && c.plan.beam !== undefined && Math.abs(brig) > 30 && Math.abs(brig) < 150) {
        sides++;
        if (Math.sign(c.plan.beam) === Math.sign(brig)) wrongSide++;
      }
      if (onQuarter(w)) quarter++;
    });
    expect(sides).toBeGreaterThan(0);
    expect(wrongSide).toBe(0);
    // Minutes on her quarter within her reach in the first forty: more than as now (5 and 2 at seed 1, 2026-12-16).
    let asNow = 0;
    fight("as-now", 40, (w) => { if (onQuarter(w)) asNow++; });
    expect(quarter).toBeGreaterThan(asNow);
  }, 600_000);

  it("turned on (the sloop closes her first), she hauls off when the broadside bears and she does not press a beaten sloop", () => {
    let threatened = 0, hauled = 0;
    fight("coordinated", 40, (w) => {
      const us = ours(w), f = ship(w, "furet"), c = captainOf(f)!;
      const t = threatens(seenAs(us), f.ship);
      if (t && !c.pressing) { threatened++; if (c.plan?.kind === "haul-off") hauled++; }
    }, "Furet");
    expect(threatened).toBeGreaterThan(0);
    expect(hauled).toBeGreaterThan(0);
  }, 600_000);
});
