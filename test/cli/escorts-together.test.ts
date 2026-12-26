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
import { raking, threatens } from "../../src/orders/consort.ts";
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

/** The first test plays this many games, and goes on to FEW_LOOKS looks at her station, at most this many seeds. */
const GAMES = 6, FEW_LOOKS = 3, MOST = 8, FIRST = 1;
/** Between two long games, so that the test's worker can answer vitest: a minute's silence is counted an error. */
const breathe = () => new Promise((r) => setImmediate(r));

describe("the escorts together at sea (T71, E4)", () => {
  it("the lugger takes the sloop's weather quarter, keeps by the brig, and lies on the quarter longer than as now (six games together)", async () => {
    // T171 (the user, 2026-12-21): the weatherly one keeps to windward; before it her station was the quarter away from
    // the brig, and still is where neither quarter lies clearly to windward (consort-rules.test.ts). How long she lies in
    // a place is chance in any one game: played at one seed the test held at one seed of eight, and was moved to another
    // at each change to how a ship sails. So several games are played each way and the minutes added up (T192).
    // Six since T222 (2026-12-26), three before: over seeds 1 to 32 she lies there 212 minutes together and 17 alone, but
    // at seed 3 alone lies there six minutes by chance, and a sum of three games failed one time in thirty; of six, one in 250.
    // Her station with the wind clear on one side of the sloop comes up in about half the games: more are played till it has.
    const nearBrig = (w: World) => apart(ship(w, "furet"), ship(w, "vigilante")) <= 4 * CABLE;
    const together = { lee: 0, sides: 0, quarter: 0, near: 0 }, alone = { quarter: 0, near: 0 };
    for (let n = 0; n < GAMES || (together.sides < FEW_LOOKS && n < MOST); n++) {
      const seed = FIRST + n, counted = n < GAMES;
      await breathe();
      fight("coordinated", 40, (w) => {
        const c = captainOf(ship(w, "furet"))!, wind = relativeWind(w);
        // Only while she has that station: recalled by the brig's signal, she keeps under his guns on whichever side.
        if (raking({ world: w, c }) && (c.plan?.kind === "engage-abeam" || c.plan?.kind === "close") && c.plan.beam !== undefined && Math.abs(Math.sin((wind * Math.PI) / 180)) > 0.35) {
          together.sides++;
          if (Math.sign(c.plan.beam) !== Math.sign(wind)) together.lee++;
        }
        if (counted && onQuarter(w)) together.quarter++;
        if (counted && nearBrig(w)) together.near++;
      }, "Vigilante", seed);
      await breathe();
      if (counted) fight("as-now", 40, (w) => { if (onQuarter(w)) alone.quarter++; if (nearBrig(w)) alone.near++; }, "Vigilante", seed);
    }
    // Her station is on the sloop's weather side at every look at which she has one.
    expect(together.sides).toBeGreaterThan(0);
    expect(together.lee).toBe(0);
    // Longer on the sloop's quarter and by the brig than as now, and by a good deal: not a minute or two of chance.
    expect(together.quarter).toBeGreaterThan(2 * alone.quarter);
    expect(together.near).toBeGreaterThan(2 * alone.near);
  }, 900_000);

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
