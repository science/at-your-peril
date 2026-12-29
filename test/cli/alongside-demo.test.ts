/**
 * Alongside by hand (docs/design/alongside-by-hand.md, A11): the opening of the user's last hoy
 * session, typed as it was typed and at the game times it was typed, and then the hoy taken by the
 * captain's own helm with the orders that session lacked. He steers her course and matches her
 * speed, asks for half a knot over it, edges in, matches her speed again when she is abreast,
 * grapples and boards. Finished inside par, with no stop for a touch.
 *
 * The clock is run as the journal replay runs it (to a game time, then the lines the session has
 * to print), and a stop is counted as normal auto-pause at ×1 would have made it.
 */
import { describe, expect, it } from "vitest";
import { conOf } from "../../src/orders/con.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, tick } from "../../src/cli/session.ts";
import { trackedVessel } from "../../src/orders/tracked.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours } from "../../src/orders/world.ts";
import { interrupts, runTo } from "../../src/time/controller.ts";

/** The session of 2026-12-07 02:16 (seed 1), to the order that put her under topsails: each line and its game time. */
const OPENING: [number, string][] = [
  [0, "beat to quarters"],
  [0, "set all sail she'll bear"],
  [3.5, "set course 240"],
  [378, "set course 225"],
  [408.5, "set topsails"],
];
/** When that session began steering for her by compass ("set course 255"): here the new orders begin. */
const BY_HAND_AT = 463;

describe("alongside by hand, played through the REPL", () => {
  it("the user's opening, then her course and speed matched, half a knot gained, the helm edged in, grappled and boarded inside par", () => {
    const s = createSession(SCENARIOS.hoy!.create(1), { autoPause: "off" });
    const w = s.clock.world, ex = w.exercise!;
    if (ex.kind !== "board") throw new Error("a boarding");
    const log: string[] = [], stops: GameEvent[] = [];
    const run = (t: number) => {
      for (const e of runTo(s.clock, t)) if (e.type !== "OrderCompleted" && interrupts(e, 1, "normal")) stops.push(e);
      log.push(...tick(s, 0));
    };
    const say = (line: string) => {
      const out = execute(s, line);
      log.push(`> ${line}`, ...out);
      return out.join("\n");
    };
    /** Where the frigate lies from the hoy, in the hoy's own frame (m), and how far their heads differ (degrees). */
    const lies = () => {
      const me = ours(w).ship, her = trackedVessel(w, "hoy")!;
      const dx = me.x - her.x, dy = me.y - her.y, h = (her.heading * Math.PI) / 180;
      return { ahead: dx * Math.sin(h) + dy * Math.cos(h), off: Math.abs(dx * Math.cos(h) - dy * Math.sin(h)), heads: Math.abs(me.heading - her.heading) };
    };
    const until = (done: () => boolean, limit: number) => {
      for (const end = w.t + limit; !done() && w.t < end;) run(w.t + 1);
      return done();
    };
    const has = (re: RegExp, from = 0) => log.slice(from).some((l) => re.test(l));

    // 1. The opening as it was typed. The courses went to Jev in that session; the lexicon reads them now.
    for (const [t, line] of OPENING) {
      run(t);
      expect(say(line), line).not.toMatch(/don't understand|no question waiting|Beg pardon/);
    }
    expect(ex.progress.started).toBe(true);
    expect(has(/The hoy has slipped her buoy/)).toBe(true);

    // 2. Her course and her speed, in one order. He names both, and says what the watch makes of her: she has
    // slipped four minutes since and is still gathering her way, and his figure is a little behind her.
    run(BY_HAND_AT);
    const byHand = log.length, stopsBefore = stops.length;
    expect(say("match course and speed with the hoy")).toBe("Master: Match the hoy's speed, aye aye, sir. And steer the hoy's course. I have the ship now, sir. I make her three and three quarters knots, steering W by N.");
    expect(until(() => lies().heads < 8, 200)).toBe(true);
    expect(has(/Steering the hoy's course, sir: W by N\./, byHand)).toBe(true);
    // The watch had her figure when the order was given (the-watch-on-vessels.md), so he turned at once, and she
    // lies on the hoy's weather quarter, a few lengths off. (When he first waited 45 seconds for her figure she ran
    // on under the hoy's stern, and came round on her lee quarter.)
    expect(lies().ahead).toBeLessThan(-15);
    const me = ours(w).ship, her = trackedVessel(w, "hoy")!, h = (her.heading * Math.PI) / 180;
    expect((me.x - her.x) * Math.cos(h) - (me.y - her.y) * Math.sin(h)).toBeGreaterThan(10); // to starboard of her: she is on our larboard hand

    // 3. Half a knot over her speed, and the helm four degrees toward her: she gains and closes together.
    expect(say("give us half a knot on her")).toBe("Master: Half a knot over the hoy's speed, aye aye, sir.");
    expect(say("larboard 4")).toBe("Master: Aye aye, sir. I leave off steering the hoy's course: the helm is yours, sir; I keep the sails.");
    expect(ours(w).crew.station?.gainKn).toBe(0.5);

    // 4. Abreast of her: her speed again. The master goes on from the sails as he has them.
    expect(until(() => lies().ahead >= -5, 600)).toBe(true);
    expect(say("match her speed")).toMatch(/^Master: Match the hoy's speed, aye aye, sir\.( I make her four( and a quarter)? knots, steering W by N\.)?$/);

    // 5. Grapple her when she is within reach. Refused, he says why, and the captain asks again.
    let away = false;
    for (let i = 0; i < 40 && !away; i++) {
      until(() => lies().off <= 17 && Math.abs(lies().ahead) < 20, 10);
      // The master may warn that she is coming up fast: the captain has the helm and says no.
      if (w.officers.inquiry) say("no");
      if (lies().off <= 17 && Math.abs(lies().ahead) < 20) away = /Grapnels away, sir!/.test(say("grapple her"));
      if (!away) run(w.t + 5);
    }
    expect(away).toBe(true);
    expect(until(() => ex.progress.fast, 120)).toBe(true);
    expect(has(/Fast, sir, fore and aft\. She's lashed alongside\./, byHand)).toBe(true);

    // 6. Boarders away, and she is taken inside the master's own time.
    expect(say("boarders away")).toBe("First lieutenant: Away boarders, aye aye, sir!");
    expect(until(() => ex.progress.finished, 120)).toBe(true);
    expect(ex.progress.taken).toBe(true);
    expect(ex.progress.penalties).toBe(0);
    const elapsed = ex.progress.finishT! - ex.progress.startT!;
    expect(elapsed).toBeLessThanOrEqual(ex.par!);

    // 7. Nothing stopped the game for a touch: no blow was hard, and what touches there were ran on.
    const byHandStops = stops.slice(stopsBefore).map((e) => e.type);
    expect(byHandStops.filter((x) => x === "ContactStarted" || x === "Struck" || x === "PenaltyTaken")).toEqual([]);
    expect(has(/struck the hoy hard|minutes added/i, byHand)).toBe(false);
    // What did stop it: the hoy made fast and the finish; and at most the master's warnings.
    // Made fast, the master leaves off matching her speed and keeps the sails under the captain's topsails (T160): no
    // hands change, and nothing is said of them.
    expect(byHandStops.filter((x) => x !== "Inquiry")).toEqual(["Fast", "Finished"]); // boarded is told (T115)
    expect(has(/The sails are yours, sir/, byHand)).toBe(false);
    expect(conOf(w)).toMatchObject({ sails: "master", sailWork: "plan" });
  }, 120_000);
});
