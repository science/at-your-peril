/**
 * The con, played through the REPL (docs/design/the-con.md, K0's demo script): the opening of the
 * user's hoy session of 2026-12-07, then the orders this plan is about. The captain has the master
 * take her course and her speed, asks who has the ship and what he intends, has him put a knot on
 * her to come abreast, and has him match her speed again to lie there. The master holds each speed
 * by his table's ladders of spilled sails and changes no sail plan for it.
 *
 * The clock is run as the journal replay runs it: to a game time, then the lines the session prints.
 */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, tick } from "../../src/cli/session.ts";
import { toKnots } from "../../src/core/units.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { trackedVessel } from "../../src/orders/tracked.ts";
import { ours } from "../../src/orders/world.ts";
import { runTo } from "../../src/time/controller.ts";

/** The session's opening (seed 1), to the order that put her under topsails: each line and its game time. */
const OPENING: [number, string][] = [
  [0, "beat to quarters"],
  [0, "set all sail she'll bear"],
  [3.5, "set course 240"],
  [378, "set course 225"],
  [408.5, "set topsails"],
];
const HER_KN = 4;

describe("the con, played through the REPL", () => {
  it("her course and speed matched, his intentions asked, a knot put on her to come abreast, her speed matched again, and she lies there", () => {
    const s = createSession(SCENARIOS.hoy!.create(1), { autoPause: "off" });
    const w = s.clock.world;
    const log: string[] = [];
    const run = (t: number) => { runTo(s.clock, t); log.push(...tick(s, 0)); };
    const say = (line: string) => {
      const out = execute(s, line);
      log.push(`> ${line}`, ...out);
      return out.join("\n");
    };
    /** Where the frigate lies from the hoy in the hoy's own frame (m), how far their heads differ, and her speed (kn). */
    const lies = () => {
      const me = ours(w).ship, her = trackedVessel(w, "hoy")!;
      const dx = me.x - her.x, dy = me.y - her.y, h = (her.heading * Math.PI) / 180;
      return { ahead: dx * Math.sin(h) + dy * Math.cos(h), off: Math.abs(dx * Math.cos(h) - dy * Math.sin(h)), heads: Math.abs(me.heading - her.heading), kn: toKnots(me.u) };
    };
    const until = (done: () => boolean, limit: number) => {
      for (const end = w.t + limit; !done() && w.t < end;) run(w.t + 1);
      return done();
    };
    const has = (re: RegExp, from = 0) => log.slice(from).some((l) => re.test(l));

    // 1. The opening as it was typed: she stands down toward the hoy and is put under topsails.
    for (const [t, line] of OPENING) {
      run(t);
      expect(say(line), line).not.toMatch(/don't understand|no question waiting|Beg pardon/);
    }
    run(463);

    // 2. Her course and her speed in one order: the master has the ship, and says so.
    const mine = log.length;
    expect(say("match course and speed with the hoy")).toBe("Master: Match the hoy's speed, aye aye, sir. And steer the hoy's course. I have the ship now, sir. I make her three and three quarters knots, steering W by N.");
    expect(until(() => lies().heads < 8, 200)).toBe(true);
    expect(lies().ahead).toBeLessThan(-10); // on her quarter
    expect(lies().off).toBeGreaterThan(8);

    // 3. Who has the ship, and what he intends.
    expect(say("who has the ship?")).toBe("Master: I have the ship, sir. I intend to steer the hoy's course and hold her speed with the sails.");
    expect(say("what are your intentions?")).toBe("Master: Sir, I intend to steer the hoy's course and hold her speed with the sails.");
    expect(say("status")).toMatch(/^Con: the master has the ship \(steer the hoy's course; hold the hoy's speed\)$/m);

    // 4. Two minutes at her speed. He holds it with sails spilled, by a step of his table: the god view's keeper line has it.
    run(w.t + 120);
    expect(Math.abs(lies().kn - HER_KN)).toBeLessThan(0.3);
    const kept = snapshot(w).ships[0]!.station!;
    expect(kept.spill!.sails!.length).toBeGreaterThan(0);
    expect(Math.abs(kept.spill!.tabledKn! * kept.spill!.rho! - HER_KN)).toBeLessThan(0.5);
    expect(Math.abs(kept.spill!.helm!)).toBeLessThanOrEqual(10);

    // 5. A knot over her, to come abreast. (He may warn that she comes up fast on the hoy: the captain says no.)
    expect(say("give us a knot on her")).toMatch(/^Master: A knot over the hoy's speed, aye aye, sir\./);
    const from = lies().ahead, t0 = w.t;
    expect(until(() => { if (w.officers.inquiry) say("no"); return lies().ahead >= -5; }, 300)).toBe(true);
    expect(lies().kn).toBeGreaterThan(HER_KN + 0.5);
    expect(lies().kn).toBeLessThan(HER_KN + 1.5);
    expect((lies().ahead - from) / (w.t - t0)).toBeGreaterThan(0.1); // m/s: she gained on her all the while

    // 6. Abreast: her speed again. He goes straight to the step for it; no distance is held, and she slides little.
    expect(say("match her speed")).toMatch(/^Master: Match the hoy's speed, aye aye, sir\./);
    run(w.t + 90); // the knot comes off
    const abreast = lies().ahead;
    const minutes = [1, 2, 3, 4, 5].map(() => { run(w.t + 60); if (w.officers.inquiry) say("no"); return lies(); });
    for (const m of minutes) expect(Math.abs(m.kn - HER_KN)).toBeLessThan(0.35);
    // The watch has her speed to a quarter of a knot, which is eight metres a minute: she slid less than half that.
    expect(Math.abs(minutes[4]!.ahead - abreast) / 5).toBeLessThan(4);
    expect(Math.abs(minutes[4]!.ahead)).toBeLessThan(40);

    // 7. Through all of it the sail plan was not changed for a speed and nothing was beyond him. She lies to windward
    // of the hoy and sets down on her (no distance is kept under these orders): a touch or a firm knock, and no hard blow.
    expect(has(/I must (shorten|make) sail/, mine)).toBe(false);
    expect(has(/I cannot hold her/, mine)).toBe(false);
    expect(log.slice(mine).filter((l) => /struck the hoy hard|minutes added/i.test(l))).toEqual([]);
    expect(say("who has the ship?")).toBe("Master: I have the ship, sir. I intend to steer the hoy's course and hold her speed with the sails.");
  }, 120_000);
});
