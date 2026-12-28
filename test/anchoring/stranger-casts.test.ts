/**
 * The anchorage's stranger cuts and runs from head to wind in force 8 (tickets.md, T179). At seeds 3, 4, 5 and 7 she
 * slipped and lay in irons for the rest of the day: she had hove to under all her lugs to let go her anchor, her fore
 * lug had flogged itself to pieces, and with none set nothing would throw her head off. Her master now runs before the
 * wind to lower his lugs and rounds to under the mizzen, so that he has a fore lug to cast her with.
 *
 * A file of its own, with its own seeds: stranger.test.ts plays seed 4 through this and everything else she does.
 */
import { describe, expect, it } from "vitest";
import { anchorageLevel } from "../../src/cli/anchorage-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { apart, atRest, down, her, HOUR, me, until } from "./stranger-support.ts";

/** The Pelican brought up in the cove as the demo does it, and the game run on until the stranger lies at anchor. */
function strangerAnchored(seed: number): Session {
  const s = createSession(anchorageLevel(seed), { scenario: "anchorage", seed, autoPause: "off" });
  const log: string[] = [];
  for (let i = 0; i < 5 && !log.some((l) => /Shall I have them bent\?/.test(l)); i++) log.push(...execute(s, "wait 1"));
  for (const line of ["yes", "anchor in nine fathoms", "wait 30", "veer to the long service", "wait 10", "let go the small bower", "wait 10"]) log.push(...execute(s, line));
  until(s, log, 7 * HOUR, () => atRest(s));
  return s;
}

describe("the stranger cuts and runs from head to wind in a gale (T179)", () => {
  // Since T141 (the sloop recalibrated; our berth and the shared dice moved) she casts at seed 7 onto the tack away from
  // the offing, and goes about in force 8. Her fore lug flogs in stays: counted as light canvas it split there, and she
  // lay in irons; as the heavy canvas it is, it holds (T181).
  it.each([3, 5, 7])("seed %i: she comes to her anchor with her fore lug whole, and slipping it casts her head and stands out", { timeout: 600_000 }, (seed) => {
    const s = strangerAnchored(seed);
    expect(down(her(s)).length).toBeGreaterThan(0);
    expect(her(s).ship.sails["fore-lug"]!.split ?? false).toBe(false);
    const at = apart(me(s), her(s));
    execute(s, "hoist our colours");
    until(s, [], s.clock.world.t + 0.5 * HOUR, () => down(her(s)).length === 0);
    expect(down(her(s))).toEqual([]);
    expect(tackleOf(her(s)).some((a) => a.where === "slipped" || a.where === "lost")).toBe(true);
    until(s, [], s.clock.world.t + 0.5 * HOUR);
    expect(apart(me(s), her(s))).toBeGreaterThan(at + 1000);
  });
});
