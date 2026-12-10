/**
 * The watch on vessels (docs/design/the-watch-on-vessels.md, V5): the user's hoy session of
 * 2026-12-07, each line at the game time it was typed. In that session the frigate was at 5.93
 * knots forty seconds after "match speed with the hoy", the hoy making four: the master had
 * dropped his reckoning of her with the order before, and began his sail work from nothing.
 *
 * The lines that went to Jev that day are given with what Jev made of them, as the journal replay
 * gives them, so no service is called.
 */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, tick } from "../../src/cli/session.ts";
import type { Reply } from "../../src/command/reply.ts";
import { toKnots } from "../../src/core/units.ts";
import { ours } from "../../src/orders/world.ts";
import { runTo } from "../../src/time/controller.ts";

const match = (gainKn?: number): Reply => ({ kind: "directive", directive: { intent: { kind: "keep-station", target: "hoy", mode: "match", ...(gainKn === undefined ? {} : { gainKn }) } } });
const speed = (kn: number): Reply => ({ kind: "directive", directive: { intent: { kind: "keep-speed", kn } } });

/** The session (seed 1): game time, the line, and for a line Jev read, his reading. */
const SESSION: [number, string, Reply?][] = [
  [0, "beat to quarters"],
  [0, "make all sail she'll bear"],
  [5, "set course 285"],
  [11.5, "set course 260"],
  [18, "set course 245"],
  [88, "set course 240"],
  [281.5, "set storm staysails"],
  [409.5, "match speed with the hoy"],
  [472, "set course 260"],
  [492, "give me 1 knot above the hoy", match(1)],
  [590.5, "set course 270"],
  [606.5, "give me half a knot above the hoy", match(0.5)],
  [683, "set course 255"],
  [692.5, "give me a knot above the hoy", match(1)],
  [703, "set course 265"],
  [711.5, "set course 270"],
  [716.5, "set course 280"],
  [745.5, "set course 285"],
  [759.5, "set course 270"],
  [794.5, "set course 275"],
  [813.5, "give me 5 knots from the sails", speed(5)],
  [821.5, "set course 280"],
  [824.5, "set course 285"],
  [833.5, "set course 295"],
  [850.5, "give four and a half knots from the sails", speed(4.5)],
  [876.5, "match speed with the hoy"],
  [883.5, "match course with the hoy"],
];
/** When the user paused, and found her at 5.93 knots. */
const PAUSED = 916;

describe("the watch on vessels, in the user's session of the hoy", () => {
  it("the second 'match speed with the hoy' has her speed at once, and the frigate does not run on", () => {
    const s = createSession(SCENARIOS.hoy!.create(1), { autoPause: "off" });
    const w = s.clock.world;
    const log: string[] = [];
    const kn = () => toKnots(Math.hypot(ours(w).ship.u, ours(w).ship.v));
    let most = 0;
    const run = (t: number) => {
      while (w.t < t) {
        runTo(s.clock, Math.min(t, w.t + 1));
        log.push(...tick(s, 0));
        if (w.t > 876.5) most = Math.max(most, kn());
      }
    };
    const replies = new Map<number, string>();
    for (const [t, line, reply] of SESSION) {
      run(t);
      const out = execute(s, line, reply).join(" ");
      expect(out, line).not.toMatch(/don't understand|Beg pardon/);
      replies.set(t, out);
    }
    // The first match, six and a half minutes in: he has watched her since the start, and says her figure with the order.
    expect(replies.get(409.5)).toMatch(/^Master: Match the hoy's speed, aye aye, sir\. I have the sails, sir\. I make her .* knots?, steering /);
    // The second, after two orders for a speed of our own: he has her still.
    expect(replies.get(876.5)).toMatch(/^Master: Match the hoy's speed, aye aye, sir\./);
    expect(replies.get(876.5)).not.toMatch(/I shall have her/);
    expect(ours(w).crew.watch.on.hoy?.est.ready).toBe(true);

    run(PAUSED);
    expect(kn()).toBeLessThan(5.0); // as played, 5.93
    run(1000);
    expect(most).toBeLessThan(5.3); // as played, 6.26
  }, 120_000);

  it("the short script: match her speed, a speed of our own, match her speed again; the second match is at the braces within 15 seconds", () => {
    const s = createSession(SCENARIOS.hoy!.create(1), { autoPause: "off" });
    const w = s.clock.world, me = ours(w);
    const run = (t: number) => { while (w.t < t) { runTo(s.clock, Math.min(t, w.t + 1)); tick(s, 0); } };
    const say = (line: string) => execute(s, line).join(" ");
    // Up to the hoy as she slips, then down to topsails on her quarter.
    for (const [t, line] of [[0, "beat to quarters"], [0, "set all sail she'll bear"], [3.5, "set course 240"], [378, "set course 225"], [408.5, "set topsails"]] as const) { run(t); say(line); }
    run(463);
    expect(say("match course and speed with the hoy")).toMatch(/I make her three and three quarters knots, steering W by N\.$/);
    run(600);
    const keeper = me.crew.station!.keeper;
    // A speed of our own, a knot over hers: the same hands at the same braces.
    expect(say("make five knots")).toMatch(/aye aye, sir/);
    expect(me.crew.speed!.keeper).toBe(keeper);
    run(720);
    expect(toKnots(Math.hypot(me.ship.u, me.ship.v))).toBeGreaterThan(4.4); // she has gathered way on the hoy
    // Her speed again. He has her figure and says it (she has gathered her way since he last did); he goes on from the sails as they are.
    const rung = keeper.rung, spilled = JSON.stringify(me.ship.trim);
    expect(say("match her speed")).toBe("Master: Match the hoy's speed, aye aye, sir. I make her four knots, steering W by N.");
    expect(me.crew.station!.keeper).toBe(keeper);
    expect(JSON.stringify(me.ship.trim)).toBe(spilled);
    run(w.t + 15);
    expect(keeper.rung).toBeGreaterThan(rung); // more sail spilled, in the hands' ten seconds and a little
  }, 120_000);
});
