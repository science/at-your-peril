/**
 * K2's demo script (the-ships-company-plan.md, K2): the first command with --nerve and a poor crew under a captain they
 * do not believe in (quality -2, belief -3; a player's company is set by the career, here by hand). Played straight at
 * the Vigilante, her gunfire and the Furet's wear the sloop's people down: the after guns flag first, crews break at
 * the raking shots and dismounted guns and run below, and when the Vigilante lays her aboard the marines give way and
 * the waist runs below, as the Chesapeake's and the Carnation's people did. The muster to repel boarders buys almost nothing, and she is taken.
 */
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { companyFor } from "../../src/crew/company.ts";
import { ours, type World } from "../../src/orders/world.ts";

function say(s: Session, line: string, log: string[]): string[] {
  const out = execute(s, line);
  log.push(`> ${line}`, ...out);
  return out;
}

/** The seed it is first played at: the first of those from 6 at which she is boarded and taken (2026-12-28; at 6 she beats the brig). */
const FIRST = 7;

describe("K2's demo: a poor crew's nerve gives way", () => {
  it("the guns flag, crews break and run below, and the marines and the waist give way when she is boarded", async () => {
    // Fire by broadsides (2026-12-19): a fire order given while she clears is now kept and carried out once cleared (the
    // agent's UAT fault 14, the coordinator's decision).
    // Which guns flag first, and whether she is laid aboard at all, are chance: of seeds 1 to 16 she is boarded and taken at
    // ten, and beats the brig at the others. So it is played on, a seed at a time, until she is taken (T192); it
    // was moved to another seed seven times before.
    let log: string[] = [], w!: World;
    for (let seed = FIRST; seed < FIRST + 8; seed++) {
      await new Promise((r) => setImmediate(r)); // the worker answers vitest between two long games
      const r = knownLevel(startLevel("first-command", { seed, autoPause: "off", station: null, save: null, replay: null, nerve: true, damage: "real" }));
      if ("error" in r) throw new Error(r.error);
      const s = r.session;
      w = s.clock.world;
      log = [];
      expect(w.nerve).toBe(true);
      ours(w).company = companyFor(ours(w).cls, { quality: -2, belief: -3 });
      expect(say(s, "how are the people?", log).join(" ")).toMatch(/A raw company, sir/);
      for (const line of ["hoist our colours", "beat to quarters", "close the Vigilante", "run out the guns", "fire by broadsides at the Vigilante"]) say(s, line, log);
      for (let i = 0; i < 200 && !w.convoy!.ended; i++) {
        if (say(s, "wait 1", log).some((x) => x.includes("repel them?"))) say(s, "yes", log);
      }
      // In every game, won or lost: men flag at the guns before any crew breaks.
      const all = log.join("\n"), flag = all.search(/The men at [a-z ,]*guns[a-z ,]* are flagging, sir/), run = all.search(/They're running below, sir!/);
      expect(flag).toBeGreaterThan(-1);
      if (run > -1) expect(run).toBeGreaterThan(flag);
      if (w.convoy!.ended === "taken") break;
    }
    const all = log.join("\n");
    // Crews break at shocks and run below, their guns silent.
    const run = all.search(/They're running below, sir! [A-Za-z ,]+ (?:are|is) silent\./);
    expect(run).toBeGreaterThan(-1);
    // Laid aboard, by the brig or the lugger.
    expect(ours(w).nerve?.shocks.some((x) => x.kind === "boarded" && (x.by === "vigilante" || x.by === "furet"))).toBe(true);
    const layingAboard = all.search(/The (?:Vigilante|Furet)'s (?:coming to lay us aboard|bearing down on us, sir: she means to board)/);
    expect(layingAboard).toBeGreaterThan(run);
    // Struck down before she is boarded (the-captain-wounded.md), the captain's fall is itself a shock (the-remedies.md),
    // and the marines and the waist may give way then rather than at the boarding.
    const fell = all.indexOf("(You are struck down.)");
    const atBoarding = all.slice(fell > -1 && fell < layingAboard ? fell : layingAboard - 400);
    // The waist (the sail trimmers) and the marines give way as she is laid aboard.
    expect(atBoarding).toMatch(/The marines are giving way/);
    expect(atBoarding).toMatch(/The waist is thinning: men going below!/);
    expect(w.convoy!.ended).toBe("taken");
    expect(all).toContain("The French are aboard. The sloop is taken.");
  }, 900_000);
});
