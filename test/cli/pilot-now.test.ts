/** "What do I do now?" in the channel, when the pilot has called a course and it is not steered (a captain on the page, 2026-12-28, was told only to keep the marks in one, and went on the sand): the course again, and the order for it. */
import { expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { KNOT } from "../../src/core/units.ts";
import { ours } from "../../src/orders/world.ts";

/** Standing in, so far to the east of the line (m), three knots on her, by the captain's own course. */
function standingIn(off: number) {
  const w = pilotsLevel(1), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }), me = ours(w), say = (l: string) => execute(s, l).join(" ").replace(/\s+/g, " ");
  say("lay off the entry for me"); delete w.channel!.planning; Object.assign(me.ship, onTheLine(-1750, off), { heading: PILOTS_LINE, u: 3 * KNOT, v: 0, r: 0 }); w.t = (16 - 8) * 3600 + 25 * 60; delete w.reckoned;
  me.crew.helm.order = { kind: "course", heading: PILOTS_LINE }; me.order = null; delete w.pilot!.seen;
  return { w, say };
}

it("the marks open and his course not steered, it is said again, and given it is gone from the answer", () => {
  const { w, say } = standingIn(45), said = say("wait 1"), his = [...said.matchAll(/Pilot\)?: .*?Steer ([a-z ]+?)(?: till| now|,|\.)/g)].at(-1)?.[1]; expect(said).toMatch(/Pilot/); expect(his).toBeTruthy();
  const told = say("what do I do now?"); expect(told).toMatch(new RegExp(`Renouf would have her steer ${his}`)); expect(told).toContain(`(steer ${his})`);
  say(`steer ${his}`); delete w.pilot!.seen; expect(say("what do I do now?")).not.toMatch(/would have her steer/);
});
it("with the marks in one, nobody repeats a course", () => { const { say } = standingIn(0); say("wait 1"); expect(say("what do I do now?")).not.toMatch(/would have her steer/); });
it("nor in the pool, where he asks for the anchor", () => {
  const { w, say } = standingIn(45); say("wait 1"); expect(w.pilot!.seen!.found.some((f) => f.facts.steer !== undefined)).toBe(true);
  Object.assign(ours(w).ship, onTheLine(0, 0)); expect(say("what do I do now?")).not.toMatch(/would have her steer/);
});
