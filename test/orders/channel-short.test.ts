/**
 * Short of the pool (docs/design/the-pilots-channel.md, "The bar taken for the pool"; the user's game of 2026-12-27: anchored on the bar, eight cables
 * short, the page showing "Charted shore thirty yards", and nobody saying so): the pilot says how far on it is, and asks before she anchors there.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { angleBetween, onTheLine, PILOTS_LINE, PILOTS_POOL } from "../../src/coast/pilots-bay.ts";
import { fromLatLon } from "../../src/core/geo.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { awayBoat, obeyRecall, officerOf } from "../../src/orders/boat-officer.ts";
import { boatVessel } from "../../src/orders/boats.ts";
import { levelStep } from "../../src/orders/level-orders.ts";
import { pilotChecks } from "../../src/orders/pilot-counsel.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { chartCoast } from "../../src/present/chart-coast.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
function put(along: number, t = at(16, 30)): World {
  const w = start(), me = ours(w);
  Object.assign(me.ship, onTheLine(along), { heading: PILOTS_LINE, u: 1.5, v: 0 });
  w.t = t;
  return w;
}
const session = (w: World): Session => createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
const say = (s: Session, line: string) => execute(s, line).join("\n");
const down = (s: Session) => tackleOf(ours(s.clock.world)).some((a) => a.where === "down");

describe("the pilot, as she comes on to the bar", () => {
  const said = (w: World) => [...pilotChecks(w)].find((f) => f.kind === "on-the-bar");
  it("says that it is the bar, that the pool is beyond it, and the angle wanted: the reading is the captain's", () => {
    expect(said(put(-1600))!.facts).toEqual({ m: "1600", want: "64" });
  });
  it("and nothing before it, past it, after dark, or going out", () => {
    for (const w of [put(-1850), put(-900), put(-1600, at(17, 30)), put(-1600, at(19, 30))]) expect(said(w)).toBeUndefined();
  });
});

describe("the anchor ordered down short of the pool", () => {
  it("he asks first, by the marks; no stands on, and yes lets go", () => {
    for (const [answer, is] of [["no", false], ["yes", true]] as const) {
      const s = session(put(-1530));
      expect(say(s, "drop anchor")).toMatch(/Pilot: .*bar.*eight cables.*34 degrees.*64.*let go/);
      expect(down(s)).toBe(false);
      say(s, answer);
      expect(down(s), answer).toBe(is);
    }
  });
  it("gives the true reason, which is room and not water: the pool dries too, within the half hour (the user, 2026-12-30)", () => {
    const channel = say(session(put(-1000)), "drop anchor"), bar = say(session(put(-1530)), "drop anchor");
    expect(channel).toMatch(/near as much water here.*no room.*turn/); expect(bar).toMatch(/least water.*no room to turn/);
    for (const said of [channel, bar]) expect(said).not.toMatch(/dries|sit down/);
  });
  it("ordered again, she lets go: he asks once", () => {
    const s = session(put(-1530)); say(s, "drop anchor"); say(s, "let go the anchor");
    expect(down(s)).toBe(true);
  });
  it("in the pool, out at sea, and after dark she lets go at the word", () => {
    for (const w of [put(0), put(-4000), put(-1000, at(17, 30))]) { const s = session(w); say(s, "drop anchor"); expect(down(s)).toBe(true); }
  });
  it("lying there, the aims say that she is short of it, and when she will sit down", () => {
    const s = session(put(-1530)); say(s, "drop anchor"); say(s, "yes"); say(s, "wait 5");
    expect(levelStep(s.clock.world)!.aim).toMatch(/short of the pool.*little room to turn.*sit down.*(?:seven|eight)/s);
  });
  it("their light answered from there, \"next\" asks whether to send the four in, and does not run the night by (the whole mission played, 2026-12-28: an hour and forty minutes, and then an hour and a half)", () => {
    const w = put(-1000, at(17, 10)), s = session(w); Object.assign(ours(w).ship, { u: 0, v: 0 }); say(s, "bare poles"); say(s, "let go the anchor"); say(s, "darken ship");
    for (let i = 0; i < 12 && w.lanterns![0]!.watch?.reported === undefined; i++) say(s, "wait 5");
    expect(levelStep(w)!.remind).toMatch(/answer with one light/);
    say(s, "answer with one light"); say(s, "yes");
    const t = w.t, said = say(s, "next");
    expect(said).toMatch(/1st Lieut.*(hoist out the cutter|land the passengers)/); expect(w.t - t).toBeLessThan(600);
    expect(levelStep(w)!.aim).toMatch(/sit down there at/);
  });
});

describe("the shore on the chart", () => {
  const coast = () => { const w = start(), c = chartCoast(w)!; return { w, c }; };
  it("is the high-water line, by the beach and under the headlands, with the sands before it and the pool no part of the land", () => {
    const { w, c } = coast(), ys: number[] = [], points: number[] = [];
    for (let k = 0; k < c.shore.length; k += 2) { const p = fromLatLon(w.origin, { lat: c.shore[k]!, lon: c.shore[k + 1]! }); if (Math.abs(p.x) < 380) ys.push(p.y); if (Math.abs(p.x) < 900) points.push(p.y); }
    expect(ys.length).toBeGreaterThan(5);
    expect(Math.max(...ys)).toBeLessThan(PILOTS_POOL.y - 250);
    expect(Math.max(...points)).toBeLessThan(PILOTS_POOL.y - 100); // the points on either hand come down farther (2026-12-28)
    expect(c.sands!.length).toBeGreaterThan(100);
    expect(c.words!.map((x) => x.words)).toEqual(["Sands, dry at Low Water", "Somewhere in these sands is a", "navigable channel, and an open pool"]);
  });
});

/** The user's game, 2026-12-27: the anchor just a-weigh and the cutter coming off, asked to heave to, and, hove to, asked why no course was given. */
describe("the anchor weighed to be ready for the boat coming off", () => {
  function away(): Session {
    const w = put(-1475, at(18, 25)), s = session(w), me = ours(w);
    Object.assign(me.ship, { u: 0, v: 0 }); w.channel!.shortAsked = true;
    say(s, "bare poles"); say(s, "let go the anchor"); say(s, "clear away the cutter"); say(s, "wait 4"); say(s, "hoist out the cutter"); say(s, "wait 3");
    expect(awayBoat(s.clock.world).ok).toBe(true);
    const cutter = boatVessel(s.clock.world)!, ship = ours(s.clock.world);
    ship.boatRope = null; // cast off
    Object.assign(cutter.ship, { x: ship.ship.x + 60, y: ship.ship.y - 900 });
    obeyRecall(s.clock.world, cutter, officerOf(s.clock.world)!, null);
    return s;
  }
  const upTo = (s: Session, re: RegExp) => { let all = ""; for (let i = 0; i < 25 && !re.test(all); i++) all += `${say(s, "wait 1")}\n`; return all; };

  it("nobody asks him to heave to while she lies under bare poles, nor to cast her while the boat is coming", () => {
    const s = away(); say(s, "weigh anchor"); say(s, "no"); // as she lies, and not turned first by the sweeps
    let said = upTo(s, /a-weigh/);
    for (let i = 0; i < 6; i++) { ours(s.clock.world).ship.u = -0.35; said += say(s, "wait 0.5"); } // drifting astern at two thirds of a knot, as hers did
    expect(said).toMatch(/a-weigh/);
    expect(said).not.toMatch(/not hove to|no course given/);
  });
  it("the master asks to turn her first, and says that the boat is not back; weighed as she lies, the pilot says that she'll drift on to the sand to leeward before the boat is back", () => {
    const s = away();
    expect(say(s, "weigh anchor")).toMatch(/The cutter's not back yet, sir.*Shall I get the sweeps out.*before I weigh\?/);
    expect(say(s, "no")).toMatch(/Pilot: The cutter's not back yet, Captain, and once the anchor's up the wind will set her on to the sand to the east\. Better she waits for the boat at anchor.*belay weighing/);
  });
  it("and says nothing of it with every boat aboard", () => {
    const w = put(-1475, at(18, 25)), s = session(w); Object.assign(ours(w).ship, { u: 0, v: 0 }); w.channel!.shortAsked = true;
    say(s, "bare poles"); say(s, "let go the anchor"); say(s, "wait 5");
    expect(say(s, "weigh anchor")).not.toMatch(/not back yet/);
  });
  it("and hove to by his order, she is not asked for a course", () => {
    const s = away(); say(s, "weigh anchor"); say(s, "no"); upTo(s, /a-weigh/);
    const said = say(s, "heave to") + say(s, "wait 1") + say(s, "wait 1");
    expect(said).not.toMatch(/no course given/);
  });
});

it("the angle between two marks, from a place", () => {
  expect(Math.round(angleBetween("spire", "mill", PILOTS_POOL))).toBe(64);
});
