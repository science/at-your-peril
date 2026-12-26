/**
 * The milestone 1 demo script, played through the REPL as a player would type it
 * (docs/design/milestone-1-a-ship-that-sails.md, "Demo script").
 */
import { norm180 } from "../../src/core/angles.ts";
import { describe, expect, it } from "vitest";
import { demo } from "../../src/cli/scenarios.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { estimateWeatherliness } from "../../src/orders/orders.ts";
import { perceive } from "../../src/present/view.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { ours } from "../../src/orders/world.ts";

const SEED = 1;

/** Type a command; returns what was printed. */
const say = (s: Session, line: string, log: string[]) => {
  const out = execute(s, line);
  log.push(`> ${line}`, ...out);
  return out;
};

/** Keep typing `cmd` until `done` or `limit` tries. */
const until = (s: Session, cmd: string, done: () => boolean, log: string[], limit = 12) => {
  for (let i = 0; i < limit && !done(); i++) say(s, cmd, log);
};

const indexOf = (log: string[], re: RegExp, from = 0) => log.findIndex((l, i) => i >= from && re.test(l));

describe("the milestone 1 demo, played through the REPL", () => {
  it("plays through end to end", () => {
    const s = createSession(demo(SEED));
    const world = s.clock.world;
    const log: string[] = [];
    // The rig gives way: a sail splits or a spar carries away (the canvas usually goes first: R4).
    const lost = () => Object.values(ours(world).ship.sectionsLost).some(Boolean) || Object.values(ours(world).ship.sails).some((x) => x.split);

    // 1. Hove to under topsails in force 4 from the north-east.
    const start = perceive(world);
    expect(start.sails).toBe("topsails");
    expect(start.activity).toBe("hove to");
    expect(start.wind).toMatchObject({ dirName: "NE", force: 4 });
    expect(start.speedKn).toBeLessThanOrEqual(2);

    // 2. Make plain sail and bear away onto a broad reach: speed builds over minutes.
    say(s, "make sail plain sail", log);
    say(s, "steer W", log);
    say(s, "wait 1", log);
    const afterAMinute = perceive(world).speedKn;
    until(s, "next", () => !ours(world).sailOrder, log); // "next" waits for the sail plan to be set
    until(s, "wait 1", () => !ours(world).order, log); // and she settles on W
    // Steady on W and the sail set, there are no orders in hand: "next" asks rather than run on for hours.
    expect(ours(world).order).toBeNull();
    const t0 = world.t;
    expect(say(s, "next", log).join("\n")).toMatch(/no orders in hand/);
    expect(world.t).toBe(t0);
    say(s, "wait 5", log);
    const reaching = perceive(world);
    expect(reaching.pointOfSail).toMatch(/sailing large/);
    expect(reaching.sails).toBe("plain sail");
    expect(reaching.speedKn).toBeGreaterThan(afterAMinute + 2);

    // 3. Beat up to a mark five miles to windward: the master tacks, by the ship's polar.
    say(s, "beat to NE 5", log);
    expect(ours(world).crew.weatherliness).toEqual(estimateWeatherliness(APOLLO, "plain sail", 13));
    const beatFrom = log.length;
    until(s, "next", () => !ours(world).order, log);
    const beat = log.slice(beatFrom);
    expect(beat.some((l) => /fetched the mark/.test(l))).toBe(true);
    expect(beat.filter((l) => /Let go and haul/.test(l)).length).toBeGreaterThanOrEqual(2);

    // 4. The wind rises to force 7: the master warns, and shortens sail himself (T229). The captain will have the topgallants
    //    set all the same; ordered by name they are his, and the master leaves them. Then the
    //    canvas aloft splits (or a topgallant mast carries away).
    say(s, "dev on", log);
    say(s, "full and by", log);
    say(s, "next 5", log);
    say(s, "wind NE 30 10", log);
    say(s, "autopause off", log);
    const galeFrom = log.length;
    until(s, "wait 1", () => lost() || indexOf(log, /Shortening sail to courses and close-reefed topsails/, galeFrom) >= 0, log, 120);
    expect(lost()).toBe(false);
    say(s, "set the topgallants", log);
    until(s, "wait 1", lost, log, 120);
    const warned = indexOf(log, /I'm afraid of the/, galeFrom);
    expect(warned).toBeGreaterThan(-1);

    // 5. Shorten sail and ride it out while the sea gets up; then the wind falls light, the
    //    sea stays lumpy, and the captain orders a tack. With canvas forward lost the master doubts
    //    she will stay, and says so; the captain insists, she will not come round, and the master
    //    gets her out of irons (docs/design/out-of-irons.md).
    say(s, "make sail double-reefed topsails", log);
    const carried = indexOf(log, / has split, sir|topgallant mast has carried away/, galeFrom);
    expect(carried).toBeGreaterThan(warned);
    say(s, "wait 180", log);
    say(s, "wind NE 7 20", log);
    say(s, "wait 30", log);
    expect(world.sea.waveHeight).toBeGreaterThan(2);
    say(s, "autopause on", log);
    say(s, "make sail topsails", log);
    say(s, "next 30", log);
    // Which tack she ends the beat and the gale on is chance's: she is to come round onto the other.
    const onto = norm180(world.wind.meanDir - ours(world).ship.heading) > 0 ? "larboard" : "starboard"; // the wind on her starboard side: the starboard tack
    const doubted = say(s, "come about", log).join("\n");
    expect(doubted).toMatch(/end up in irons if we tack now\. Shall I wear her instead\?/);
    expect(ours(world).crew.manoeuvre?.done ?? true).toBe(true); // nothing put in hand while he asks
    expect(say(s, "no", log).join("\n")).toMatch(/We'll try her, sir\. Ready about!/);
    const tackFrom = log.length;
    until(s, "next 30", () => !ours(world).order, log, 6);
    const tack = log.slice(tackFrom), told = tack.join("\n");
    // She lies in irons from the gale on; whether she will not come round and lies ten minutes more, or
    // the master boxes her off at once, is the dice's (the wreck of the fore topmast, 2026-12-10, moved
    // this seed onto the shorter path). out-of-irons.md's own tests hold the ten-minute report.
    const missed = indexOf(tack, /missed stays|won't come round|Box her off/);
    expect(missed, told).toBeGreaterThan(-1);
    expect(indexOf(tack, new RegExp(`She's round, sir, on the ${onto} tack`)), told).toBeGreaterThan(missed);
    // (T50: since the rudder's drag and the helm's dampener, at this seed the wear's come-to ends at its three minutes
    // with her still coming up, the wind abeam at 1.5 knots: she is round on the other tack, not yet close-hauled.)
    expect(perceive(world).pointOfSail).toMatch(new RegExp(`${onto} tack`));
  });

  it("is the same every time for a seed", () => {
    const play = () => {
      const s = createSession(demo(SEED));
      const log: string[] = [];
      for (const l of ["make sail plain sail", "steer W", "next", "beat to NE 5", "next", "next"]) say(s, l, log);
      return log;
    };
    expect(play()).toEqual(play());
  });
});
