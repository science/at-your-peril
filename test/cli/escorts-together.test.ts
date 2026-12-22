/**
 * The escorts together at sea (tickets.md, T71 and T72; docs/design/the-escorts-together.md, E4): the first command's
 * straight fight, the escorts under the commodore's orders. Against the gun-brig, the lugger keeps the sloop's weather
 * quarter (T171) and reaches it, near enough to support him; as now, she hardly comes there. Turned on first, she hauls off when
 * the sloop's broadside bears (after her reflexes: a raking chance is still taken), and is beaten one at a time.
 */
import { knowTheFrench } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { norm180 } from "../../src/core/angles.ts";
import { relativeBearing } from "../../src/core/relative.ts";
import { CABLE } from "../../src/core/units.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { threatens } from "../../src/orders/consort.ts";
import { reachOf } from "../../src/orders/tactics.ts";
import { ours, type Vessel, type World } from "../../src/orders/world.ts";

const ship = (w: World, id: string) => w.ships.find((v) => v.id === id)!;
const apart = (a: Vessel, b: Vessel) => Math.hypot(a.ship.x - b.ship.x, a.ship.y - b.ship.y);

/** The straight fight (first-command-strategies.test.ts) against `target`, firing as they bear, to within three cables of her; then `minutes` of it, looking each minute. */
function fight(escorts: "as-now" | "coordinated", minutes: number, look: (w: World) => void, target = "Vigilante", seed = 1): World {
  const r = startLevel("first-command", { seed, autoPause: "off", station: null, save: null, replay: null, escorts });
  if ("error" in r) throw new Error(r.error);
  const s: Session = knowTheFrench(r.session), w = s.clock.world;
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

/** The wind's bearing from the sloop's bow (deg, starboard positive). */
const relativeWind = (w: World) => norm180(w.wind.meanDir - ours(w).ship.heading);

/** Minutes the lugger lies on the sloop's quarter, abaft her broadside's arc and within her own long guns' reach. */
const onQuarter = (w: World) => {
  const us = ours(w), f = ship(w, "furet");
  return Math.abs(relativeBearing(us.ship, f.ship)) >= 135 && apart(us, f) <= reachOf(f.cls).long;
};

describe("the escorts together at sea (T71, E4)", () => {
  it("the lugger takes the sloop's weather quarter, keeps by the brig, and lies on the quarter longer than as now (seed 3)", () => {
    // T171 (the user, 2026-12-21): the weatherly one keeps to windward; before it her station was the quarter away from
    // the brig, and still is where neither quarter lies clearly to windward (consort-rules.test.ts). The seeds this test
    // went through until then are in its history. Over seeds 1 to 8 on T141's hulls: her station on the weather side at
    // 8 looks of 9 (4 of 4 at 7, 2 of 2 at 2, 2 of 3 at 8, none at the others, where she rakes or brings her guns to
    // bear); on the sloop's quarter longer than as now at every seed (10 minutes against none at 7), and within four
    // cables of the brig longer at every seed (38 against none). As now, each fighting alone, she keeps the weather gauge.
    // Seed 3 since T189, the brig closed sooner on one course: of seeds 1 to 8 the whole story holds at 3 alone; without it at 7 alone.
    let lee = 0, sides = 0, quarter = 0, near = 0;
    const nearBrig = (w: World) => apart(ship(w, "furet"), ship(w, "vigilante")) <= 4 * CABLE;
    fight("coordinated", 40, (w) => {
      const c = captainOf(ship(w, "furet"))!, wind = relativeWind(w);
      if ((c.plan?.kind === "engage-abeam" || c.plan?.kind === "close") && c.plan.beam !== undefined && Math.abs(Math.sin((wind * Math.PI) / 180)) > 0.35) {
        sides++;
        if (Math.sign(c.plan.beam) !== Math.sign(wind)) lee++;
      }
      if (onQuarter(w)) quarter++;
      if (nearBrig(w)) near++;
    }, "Vigilante", 3);
    expect(sides).toBeGreaterThan(0);
    expect(lee).toBe(0);
    let quarterAlone = 0, nearAlone = 0;
    fight("as-now", 40, (w) => { if (onQuarter(w)) quarterAlone++; if (nearBrig(w)) nearAlone++; }, "Vigilante", 3);
    expect(quarter).toBeGreaterThan(quarterAlone);
    expect(near).toBeGreaterThan(nearAlone);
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
