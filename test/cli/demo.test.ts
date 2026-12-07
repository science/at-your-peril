/**
 * The milestone 1 demo script, played through the REPL as a player would type it
 * (docs/design/milestone-1-a-ship-that-sails.md, "Demo script").
 */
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

    // 4. The wind rises to force 7 and sail is not shortened: the officer warns, then the
    //    canvas aloft splits (or a topgallant mast carries away).
    say(s, "dev on", log);
    say(s, "full and by", log);
    say(s, "next 5", log);
    say(s, "wind NE 30 10", log);
    say(s, "autopause off", log);
    const galeFrom = log.length;
    until(s, "wait 1", lost, log, 120);
    const warned = indexOf(log, /I'm afraid of the/, galeFrom);
    expect(warned).toBeGreaterThan(-1);

    // 5. Shorten sail and ride it out while the sea gets up; then the wind falls light, the
    //    sea stays lumpy, and a tack misses stays: the master recovers by wearing.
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
    say(s, "come about", log);
    const tackFrom = log.length;
    const missedStays = () => indexOf(log, /missed stays|won't come round/, tackFrom);
    until(s, "next 30", () => missedStays() > -1 || !ours(world).order, log);
    expect(missedStays(), log.slice(tackFrom).join("\n")).toBeGreaterThan(-1);
    // The recovery is the todo below: since the frigate's staysails are sheeted to leeward
    // (decisions.md, 2026-12-06), the gale splits her fore topsail and jib and spares the main
    // and mizzen topsails, and with that canvas the master does not get her out of irons.
  });

  it.todo("after missing stays with her fore topsail split, the master gets her out of irons and wears (docs/design/out-of-irons.md)");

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
