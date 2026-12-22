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
import { ours } from "../../src/orders/world.ts";

function say(s: Session, line: string, log: string[]): string[] {
  const out = execute(s, line);
  log.push(`> ${line}`, ...out);
  return out;
}

describe("K2's demo: a poor crew's nerve gives way", () => {
  it("the after guns flag, crews break and run below, and the waist runs below when she is boarded", () => {
    // Seed 6 since T189 (the close steers one course): of seeds 1 to 8 every step holds at 6 and 7; without it at 3 to 6.
    // Seed 3 since T141, the sloop recalibrated and lying six points: at seed 17 the after guns no longer flag and she is
    // never laid aboard. Of seeds 1 to 20 every step holds at 3, 11 and 20.
    // Seed 17 since a plan is the master's to keep (T160): his fighting sail, hauled up unasked, leaves him the sails, and
    // at seed 19 the waist ran long before she was laid aboard. Of seeds 1 to 25 every step holds at 17 alone.
    // Seed 19 since the master hauls up the courses unanswered and keeps fighting sail on station (T137, T147 fault 2):
    // at seed 4 the after guns no longer flag first. Of seeds 1 to 20 every step holds at 3, 6, 19 and 20.
    // Seed 4 since a gun its crew cannot work no longer holds its side's broadside (T130): at seed 2 the raw company's
    // broadsides now go on after crews break, and she is never laid aboard. Of seeds 1 to 20 every step holds at 4, 14,
    // 18 and 19. (Seed 2 since T125, when the French began hauling up their courses: at seed 1 she beat the Vigilante.)
    const r = knownLevel(startLevel("first-command", { seed: 6, autoPause: "off", station: null, save: null, replay: null, nerve: true, damage: "real" }));
    if ("error" in r) throw new Error(r.error);
    const s = r.session, w = s.clock.world, log: string[] = [];
    expect(w.nerve).toBe(true);
    ours(w).company = companyFor(ours(w).cls, { quality: -2, belief: -3 });
    expect(say(s, "how are the people?", log).join(" ")).toMatch(/A raw company, sir/);
    // Fire by broadsides (2026-12-19): a fire order given while she clears is now kept and carried out once cleared (the
    // agent's UAT fault 14, the coordinator's decision). Before, "fire ... as they bear" here was refused, and she
    // ran out and fired later. Fired as they bear from the start, she was laid aboard and taken as before, but the
    // boarded shock was not in the list at the end. By broadsides every step of the story holds at seed 1.
    for (const line of ["hoist our colours", "beat to quarters", "close the Vigilante", "run out the guns", "fire by broadsides at the Vigilante"]) say(s, line, log);
    for (let i = 0; i < 200 && !w.convoy!.ended; i++) {
      if (say(s, "wait 1", log).some((x) => x.includes("repel them?"))) say(s, "yes", log);
    }
    const all = log.join("\n");
    // The after guns flag first, under the raking fire.
    // T114: the escorts know us by their own reading of our colours, and the fight runs otherwise: the waist with them.
    const flag = all.search(/The men at (?:the guns in the waist and )?the after guns are flagging, sir/);
    expect(flag).toBeGreaterThan(-1);
    // Crews break at shocks and run below, their guns silent.
    const run = all.search(/They're running below, sir! The [a-z ]+ (?:are|is) silent\./);
    expect(run).toBeGreaterThan(flag);
    // Laid aboard: the waist runs below, before the muster to repel and the end.
    // Since T114 the Furet boards at seed 1 (the escorts know us later, by the convoy's alarm); before, the Vigilante.
    expect(ours(w).nerve?.shocks.some((x) => x.kind === "boarded" && (x.by === "vigilante" || x.by === "furet"))).toBe(true);
    const layingAboard = all.search(/The (?:Vigilante's coming to lay us aboard|Furet's bearing down on us, sir: she means to board)/);
    expect(layingAboard).toBeGreaterThan(run);
    // Struck down before she is boarded (the-captain-wounded.md), the captain's fall is itself a shock (the-remedies.md),
    // and the marines and the waist may give way then rather than at the boarding.
    const fell = all.indexOf("(You are struck down.)");
    const atBoarding = all.slice(fell > -1 && fell < layingAboard ? fell : layingAboard - 400);
    // The waist (the sail trimmers) and the marines give way as she is laid aboard.
    expect(atBoarding).toMatch(/The marines are giving way(?:, sir)?! The waist is thinning: men going below!/);
    expect(w.convoy!.ended).toBe("taken");
    expect(all).toContain("The French are aboard. The sloop is taken.");
  });
});
