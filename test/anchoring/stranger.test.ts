/**
 * The anchorage's stranger (anchoring.md, Decided here 19; T91 Q75): the chasse-marée is a coaster running for
 * shelter, whose master stands in to anchor beside a brig he takes for French, or looks into the cove and bears
 * away from one under English colours; anchored, he weighs as the gale falls away, and cuts and runs if English
 * colours go up.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { STRANGER } from "../../src/cli/anchorage-level.ts";
import { execute } from "../../src/cli/session.ts";
import { atRest, fromKept, keptAt } from "./stranger-support.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { bearingTo } from "../../src/core/relative.ts";
import { norm180 } from "../../src/core/angles.ts";
import { CABLE } from "../../src/core/units.ts";
import { anchoredOnce, apart, down, her, HOUR, me, SEED, until } from "./stranger-support.ts";
import type { GameEvent } from "../../src/orders/types.ts";

/** The Pelican brought up in the cove, played once from 08:00: three tests go on from there. */
const anchored = anchoredOnce();

describe("the anchorage's stranger (Decided here 19)", () => {
  // The game played once to the moment she lies at anchor in the cove, kept, and each test that goes on from there
  // starts from a copy (src/cli/keep.ts): three tests played that same game from 08:00 (decisions.md, 2026-12-17).
  let anchoredAtRest: Buffer;
  let toAnchor: string[];
  /** Everything told us as she came in and brought up, and the anchors she had down at the step she first lay at rest. */
  const cameIn: GameEvent[] = [];
  let downAtRest: string[] | null = null;
  beforeAll(() => {
    const { s, log } = anchored();
    s.observers.push((_, events) => {
      cameIn.push(...events);
      if (!downAtRest && atRest(s)) downAtRest = down(her(s));
    });
    until(s, log, 7 * HOUR, () => atRest(s));
    toAnchor = log;
    anchoredAtRest = keptAt(s);
  }, 600_000);

  it("taking the brig for French, she stands in and comes to an anchor near her berth in the cove", { timeout: 600_000 }, () => {
    const s = fromKept(anchoredAtRest), log = [...toAnchor];
    // Her best bower; and her small bower too if the best came home in the gale, as any master would (Decided here 19;
    // since T141 she has let it go at 8 seeds of 1 to 10).
    expect(down(her(s))[0], log.slice(-20).join("\n")).toBe("best-bower");
    const at = tackleOf(her(s)).find((a) => a.id === "best-bower")!.at!;
    expect(Math.hypot(at.x - STRANGER.berth.x, at.y - STRANGER.berth.y)).toBeLessThan(2 * CABLE);
    // About three cables off, on the brig's bow: her broadside does not bear without a spring.
    until(s, log, s.clock.world.t + 0.5 * HOUR);
    expect(apart(me(s), her(s))).toBeGreaterThan(2 * CABLE);
    expect(apart(me(s), her(s))).toBeLessThan(5 * CABLE);
    expect(Math.abs(norm180(bearingTo(me(s).ship, her(s).ship) - me(s).ship.heading))).toBeLessThan(50);
  });

  it("her anchoring is hers: our captain is not told of it as of our own anchors", () => {
    expect(downAtRest).toEqual(["best-bower"]);
    // And in the hour after, while she veers her cable and brings up: before that there is nothing of the kind to tell.
    const s = fromKept(anchoredAtRest);
    s.observers.push((_, events) => { cameIn.push(...events); });
    until(s, [], s.clock.world.t + HOUR);
    expect(cameIn.filter((e) => e.type === "BroughtUp" || e.type === "CableVeered").map((e) => e.type)).toEqual([]);
  });

  it("under our own colours she looks into the cove and bears away, and never anchors", { timeout: 600_000 }, () => {
    const { s, log } = anchored("hoist our colours");
    let nearest = Infinity;
    until(s, log, 7 * HOUR, () => { nearest = Math.min(nearest, apart(me(s), her(s))); return false; });
    expect(down(her(s))).toEqual([]);
    expect(nearest).toBeGreaterThan(1000);
    expect(apart(me(s), her(s))).toBeGreaterThan(nearest + 1852);
  });

  // One evening let be serves both (each was played, in this file and in stranger-taken.test.ts): the status asked at six hours changes nothing in the game.
  it("anchored and let be, she weighs when the wind and the sea are down, in the evening, stands out to sea and gets away, and the level is over; the first command's words are not the anchorage's: no convoy count in the status, no word of the convoy", { timeout: 600_000 }, () => {
    const s = fromKept(anchoredAtRest), log = [...toAnchor];
    until(s, log, 6 * HOUR);
    log.push(...execute(s, "status"));
    expect(log.join("\n")).not.toMatch(/convoy|prizes|escorts|the fog comes down/i);
    until(s, log, 16 * HOUR, () => down(her(s)).length === 0 && !tackleOf(her(s)).some((a) => a.work));
    expect(down(her(s))).toEqual([]);
    const weighed = s.clock.world.t;
    // Not before the sea is down, in the evening; neither anchor left behind.
    expect(weighed).toBeGreaterThan(11 * HOUR);
    expect(tackleOf(her(s)).filter((a) => a.where === "slipped" || a.where === "lost")).toEqual([]);
    until(s, log, weighed + HOUR);
    expect(her(s).ship.y).toBeGreaterThan(STRANGER.berth.y + 1852);
    until(s, log, 16 * HOUR, () => !!s.clock.world.convoy!.ended);
    expect(s.clock.world.convoy!.vessels.find((x) => x.id === "stranger")!.state).toBe("escaped");
    const said = log.join("\n");
    expect(said).toMatch(/away to seaward/);
    expect(said).not.toMatch(/fog/i);
    expect(said).toMatch(/The level is over: (the chasse-marée|Espérance) has got away/);
  });

  // Seed 4 of the seeds in stranger-casts.test.ts, which plays the same at 3, 5 and 7: her fore lug whole, and slipping casts her head (T179).
  it("anchored, she cuts and runs once she has read our own colours", { timeout: 600_000 }, () => {
    const s = fromKept(anchoredAtRest), log: string[] = [];
    expect(SEED).toBe(4);
    expect(her(s).ship.sails["fore-lug"]!.split ?? false).toBe(false);
    const at = apart(me(s), her(s));
    log.push(...execute(s, "hoist our colours"));
    until(s, log, s.clock.world.t + 0.5 * HOUR, () => down(her(s)).length === 0);
    expect(down(her(s))).toEqual([]);
    expect(tackleOf(her(s)).some((a) => a.where === "slipped" || a.where === "lost")).toBe(true);
    until(s, log, s.clock.world.t + 0.5 * HOUR);
    expect(apart(me(s), her(s))).toBeGreaterThan(at + 1000);
  });
});
