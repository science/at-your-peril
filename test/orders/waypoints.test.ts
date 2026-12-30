/**
 * Waypoints on the chart (docs/design/the-chart-instruments.md, "Waypoints", T244; the user, 2026-12-26: "drop and label waypoints ... the master can notice
 * when we pass a named waypoint"): marked and named by the captain, a place in his orders like another, and called by the master as she comes to it by his
 * reckoning. One laid by the Tacks tool is where to go about, and there he asks.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { graticuleOf } from "../../src/coast/period-chart.ts";
import { onTheLine, PILOTS_ENTRY } from "../../src/coast/pilots-bay.ts";
import { toLatLon } from "../../src/core/geo.ts";
import { reckonedOf } from "../../src/orders/dead-reckoning.ts";
import { orderedPlace } from "../../src/orders/level-orders.ts";
import { interrupts } from "../../src/time/controller.ts";
import { believedDepth } from "../../src/orders/pilotage.ts";
import { draughtOf } from "../../src/orders/lighten.ts";
import { beatWords, boardsTo, clearWay } from "../../src/present/beat-words.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { chartFrame } from "../../src/present/chart-frame.ts";
import { positionWords } from "../../tools/deck/src/chart.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1)), sea = keptWorld(() => SCENARIOS["first-command"]!.create(1));
const say = (s: Session, line: string) => execute(s, line).join("\n");
const session = (w: World = start(), scenario = "pilots-channel"): Session => createSession(w, { scenario, seed: 1, autoPause: "off" });
const marked = (s: Session) => s.clock.world.waypoints ?? [];
/** A point as the page writes it: so far ahead of where he reckons her and so far to starboard (m). */
function ahead(w: World, m: number, right = 0): string {
  const at = reckonedOf(w), h = (ours(w).ship.heading * Math.PI) / 180;
  return positionWords(toLatLon(w.origin, { x: at.x + m * Math.sin(h) + right * Math.cos(h), y: at.y + m * Math.cos(h) - right * Math.sin(h) }), w.coast ? graticuleOf(w.coast) : { dLat: 0, dLon: 0 });
}
const run = (s: Session, minutes: number, until: RegExp) => { let said = ""; for (let i = 0; i < minutes * 2 && !until.test(said); i++) said += `\n${say(s, "wait 0.5")}`; return said; };

describe("a waypoint marked on the chart", () => {
  it("takes the next letter, or the name he gives it, and stands on the chart where he put it", () => {
    const s = session(), w = s.clock.world;
    expect(say(s, `mark a waypoint at ${ahead(w, 900)}`)).toMatch(/waypoint P, sir/);
    expect(say(s, `mark a waypoint at ${ahead(w, 1500)} called the gap`)).toMatch(/the gap/);
    say(s, `mark a waypoint at ${ahead(w, 1700)}`);
    expect(marked(s).map((x) => x.name)).toEqual(["P", "the gap", "Q"]);
    expect(chartFrame(w).waypoints!.map((x) => x.name)).toEqual(["P", "the gap", "Q"]);
    const at = reckonedOf(w);
    expect(Math.hypot(marked(s)[0]!.x - at.x, marked(s)[0]!.y - at.y)).toBeCloseTo(900, -2);
  });

  it("uses no letter that is a point of the compass or looks like a figure, nor one that a strange sail has", () => {
    const s = session();
    for (let i = 0; i < 19; i++) say(s, "mark a waypoint here");
    expect(marked(s).map((x) => x.name).join("")).toBe("PQRTUVXYMLKJHGFDCBA");
    const c = session(sea(), "first-command");
    say(c, "resume"); run(c, 2, /never/);
    const tags = Object.values(ours(c.clock.world).known!.list).flatMap((k) => k.tag ?? []);
    expect(tags.length).toBeGreaterThan(0);
    for (let i = 0; i < 19; i++) say(c, "mark a waypoint here");
    expect(marked(c).filter((x) => tags.includes(x.name))).toEqual([]);
    expect(marked(c)).toHaveLength(19 - tags.filter((t) => /[ABCDFGHJKLM]/.test(t)).length);
  });

  it("is named again, and rubbed out by itself; the rest of the pencil rubbed out, it stays", () => {
    const s = session(sea(), "first-command"), w = s.clock.world;
    say(s, "resume"); say(s, "go below"); say(s, "wait 1");
    say(s, `mark a waypoint at ${ahead(w, 3000)}`); say(s, `mark a waypoint at ${ahead(w, 4000)}`);
    expect(say(s, "call waypoint P the turning")).toMatch(/the turning/);
    expect(say(s, "rename waypoint the turning to the corner")).toMatch(/the corner/);
    say(s, "erase all");
    expect(marked(s).map((x) => x.name)).toEqual(["the corner", "Q"]);
    expect(say(s, "erase waypoint Q")).toMatch(/Rubbed out/);
    expect(say(s, "rub out the corner")).toMatch(/Rubbed out/);
    expect(marked(s)).toEqual([]);
    expect(chartFrame(w)).not.toHaveProperty("waypoints");
  });

  it("takes no name that is on the chart already", () => {
    const s = session(); say(s, "mark a waypoint here called the gap");
    expect(say(s, "mark a waypoint here called the gap")).toMatch(/already/);
    expect(say(s, "mark a waypoint here called the mill")).toMatch(/already/);
    expect(marked(s)).toHaveLength(1);
  });

  it("is a place in his orders like another: made for, asked after", () => {
    const s = session(), w = s.clock.world;
    say(s, `mark a waypoint at ${ahead(w, 1500, 200)}`); say(s, `mark a waypoint at ${ahead(w, 1500, 400)} called the gap`);
    expect(say(s, "where is waypoint P?")).toMatch(/Waypoint P bears .*by account/i);
    expect(say(s, "where is the gap?")).toMatch(/The gap bears/);
    say(s, "make for waypoint P");
    expect(ours(w).order?.spec).toMatchObject({ kind: "make-for", target: marked(s)[0]!.id });
    say(s, "make for the gap");
    expect(ours(w).order?.spec).toMatchObject({ kind: "make-for", target: marked(s)[1]!.id });
  });

  it("called the entry, in the pilot's channel, is the pilot's entry, and the master looks it over", () => {
    const s = session(), w = s.clock.world, at = positionWords(toLatLon(w.origin, PILOTS_ENTRY), graticuleOf(w.coast!));
    say(s, `mark a waypoint at ${at}`);
    expect(say(s, "call waypoint P the entry")).toMatch(/I make it the same/);
    expect(marked(s)).toEqual([]);
    expect(orderedPlace(w, "entry")).toMatchObject({ through: expect.any(Number) });
    expect(say(s, "erase the entry")).toMatch(/Rubbed out/);
    expect(orderedPlace(w, "entry")).toBeNull();
    expect(say(s, `mark a waypoint at ${at} called the entry`)).toMatch(/I make it the same/);
  });
});

describe("the master, as she comes to one", () => {
  it("calls it by name as she comes up with it, once, and the clock stops for it", () => {
    const s = session(sea(), "first-command"), w = s.clock.world; say(s, `mark a waypoint at ${ahead(w, 700)} called the gap`);
    say(s, `steer ${Math.round(ours(w).ship.heading)}`);
    const said = run(s, 14, /the gap/i);
    expect(said).toMatch(/Master\): We're at the gap, sir, by my reckoning/);
    expect(run(s, 5, /the gap/i)).not.toMatch(/the gap/i);
    expect(interrupts({ t: 0, type: "WaypointPassed", significance: 3, data: {} }, 1, "normal")).toBe(true);
  }, 60_000);

  it("passing to one side of it, says how far off it is, and on which hand", () => {
    const s = session(sea(), "first-command"), w = s.clock.world; say(s, `mark a waypoint at ${ahead(w, 700, 250)}`);
    say(s, `steer ${Math.round(ours(w).ship.heading)}`);
    expect(run(s, 14, /waypoint P/i)).toMatch(/Waypoint P's abeam, sir, by my reckoning: a cable (and a half )?to starboard/);
  }, 60_000);

  it("at the pilot's entry he says nothing to a ship coming in, for it is the captain's to find (the user, 2026-12-29), and names it to one standing out", () => {
    const passed = (hdg: number) => {
      const s = session(), w = s.clock.world, r = (hdg * Math.PI) / 180, from = { x: PILOTS_ENTRY.x - 60 * Math.sin(r), y: PILOTS_ENTRY.y - 60 * Math.cos(r) };
      say(s, "lay off the entry for me"); expect(orderedPlace(w, "entry")).toBeTruthy();
      Object.assign(ours(w).ship, { ...from, heading: hdg, u: 2, v: 0 }); Object.assign(w.reckoned!, from); say(s, `steer ${hdg}`);
      return run(s, 4, /entry, sir|entry's abeam/i);
    };
    expect(passed(168)).not.toMatch(/the entry, sir|entry's abeam|The line in is/);
    const out = passed(350);
    expect(out).toMatch(/entry(?:'s abeam)?, sir, by my reckoning/i);
    expect(out).not.toMatch(/line in/); expect(out).toMatch(/She's standing out, with the channel astern of her\./);
  }, 60_000);

  it("says nothing of one that she passes a mile off, or of two lines that merely cross", () => {
    const s = session(sea(), "first-command"), w = s.clock.world; say(s, `mark a waypoint at ${ahead(w, 700, 1852)}`);
    say(s, `steer ${Math.round(ours(w).ship.heading)}`);
    expect(run(s, 12, /waypoint/i)).not.toMatch(/waypoint/i);
  }, 60_000);

  it("where the Tacks tool put the going about, asks to do it, and a yes tacks her", () => {
    const s = session(sea(), "first-command"), w = s.clock.world;
    say(s, "full and by on the starboard tack"); run(s, 12, /Full and by, sir/);
    expect(say(s, `mark a waypoint at ${ahead(w, 700, -60)} to go about on the larboard tack`)).toMatch(/go about/);
    expect(chartFrame(w).waypoints![0]).toMatchObject({ name: "P", tack: "larboard" });
    const said = run(s, 14, /go about/);
    expect(said).toMatch(/We're at your mark to go about, sir\. Shall we\?/);
    say(s, "yes");
    expect(ours(w).crew.manoeuvre?.kind).toBe("tack");
  }, 60_000);

  it("on that tack already, he does not ask", () => {
    const s = session(sea(), "first-command"), w = s.clock.world;
    say(s, "full and by on the starboard tack"); run(s, 12, /Full and by, sir/);
    say(s, `mark a waypoint at ${ahead(w, 600)} to go about on the starboard tack`);
    expect(run(s, 10, /go about/)).not.toMatch(/go about/);
  }, 60_000);
});

describe("\"how do we beat up to it?\" (T243, question 2)", () => {
  it("the two boards in words, and the order for the first", () => {
    const s = session(sea(), "first-command"), w = s.clock.world, from = ((w.wind.meanDir - ours(w).ship.heading) * Math.PI) / 180, d = 2500;
    say(s, `mark a waypoint at ${ahead(w, d * Math.cos(from), d * Math.sin(from))}`);
    const said = say(s, "how do we beat up to waypoint P?");
    expect(said).toMatch(/Full and by on the (starboard|larboard) tack, sir, .* minutes.*then about.*\(full and by on the (starboard|larboard) tack\)/s);
  });
  it("a place she can lie is no beat", () => {
    const s = session(sea(), "first-command"), w = s.clock.world, down = ((w.wind.meanDir + 180 - ours(w).ship.heading) * Math.PI) / 180, d = 2500;
    say(s, `mark a waypoint at ${ahead(w, d * Math.cos(down), d * Math.sin(down))}`);
    expect(say(s, "how do we work up to waypoint P?")).toMatch(/She can lie it, sir.*\(make for waypoint P\)/s);
  });
  // Reckoned from the wind and the stream alone, he laid a board over the sands (the newcomer's play, 2026-12-27).
  it("neither board he names lies over water too shoal for her, by the chart; and with no way clear of it he says so", () => {
    const w = start(), me = ours(w), need = draughtOf(me); delete w.channel!.planning;
    const lie = (x: number, y: number, heading: number) => { Object.assign(me.ship, { x: PILOTS_ENTRY.x + x, y: PILOTS_ENTRY.y + y, heading }); delete w.reckoned; };
    for (const [x, y] of [[600, 0], [1800, 300], [2500, 700]] as const) for (const heading of [325, 205]) {
      lie(x, y, heading);
      const r = boardsTo(w, PILOTS_ENTRY)!, way = clearWay(w, r)!;
      // Heading in for the land, the board she is on would take her over the sands: the other first.
      expect(r.ways.indexOf(way), `${x},${y} ${heading}`).toBe(heading === 205 ? 1 : 0);
      let from = { x: 0, y: 0 };
      for (const b of way) {
        for (let k = 0; k <= 20; k++) expect(believedDepth(w, me, { x: me.ship.x + from.x + ((b.to.x - from.x) * k) / 20, y: me.ship.y + from.y + ((b.to.y - from.y) * k) / 20 }).depth).toBeGreaterThan(need);
        from = b.to;
      }
    }
    lie(1800, 300, 325);
    const pool = boardsTo(w, onTheLine(0, 0))!;
    expect(pool.ways.length).toBeGreaterThan(0);
    expect(clearWay(w, pool)).toBeNull();
    expect(beatWords(w, pool, "the pool")).toMatch(/over the sand.*short boards/s);
  });
  it("the entry not laid off yet, he says so", () => {
    expect(say(session(), "how do we beat up to the entry?")).toMatch(/on no chart/);
  });
});
