/**
 * "Get her under way" as the player meets it (docs/design/under-way.md, U1): typed at the REPL, the
 * master takes the ship and says what he will do; when she is under command he gives her back and
 * the game stops.
 */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, tick, type Session } from "../../src/cli/session.ts";
import { conOf } from "../../src/orders/con.ts";
import { ours } from "../../src/orders/world.ts";
import { runTo } from "../../src/time/controller.ts";

/** The sail drill at seed 1, steered into the wind's eye and taken aback, the game stopped for it. */
function aback(): Session {
  const s = createSession(SCENARIOS["sail-drill"]!.create(1), { autoPause: "normal" });
  // The master doubts the course (U4); the captain insists.
  expect(execute(s, "steer north").join(" ")).toMatch(/She'll not lie N, sir: the wind's dead ahead\./);
  execute(s, "no");
  run(s, 600, () => ours(s.clock.world).ship.u < 0);
  return s;
}

/** Run the game until `t`, or it stops, or `until`; return what was said. */
function run(s: Session, t: number, until?: () => boolean): string[] {
  const said: string[] = [];
  while (s.clock.world.t < t && !until?.()) {
    if (s.clock.paused) s.clock.paused = false;
    runTo(s.clock, Math.min(t, s.clock.world.t + 5));
    said.push(...tick(s, 0));
    if (s.clock.paused && !until) break;
  }
  return said;
}

describe("get her under way, at the REPL", () => {
  it("the master takes the ship, says what he will do, and gives her back with the game stopped", () => {
    const s = aback();
    const reply = execute(s, "get her under way").join(" ");
    expect(reply).toMatch(/^Master: Get her under way, aye aye, sir\. I have the ship now, sir\. I'll box her off onto the (starboard|larboard) tack and sail her full and by\.$/);
    expect(conOf(s.clock.world).helm).toBe("master");
    s.clock.paused = false;
    const said = run(s, s.clock.world.t + 600).join(" ");
    expect(said).toMatch(/She's under command, sir, on the (starboard|larboard) tack: [A-Z by]+, [a-z ]+knots?\./);
    expect(said).toMatch(/You have the ship, sir: she is full and by\./);
    expect(s.clock.paused).toBe(true);
    expect(conOf(s.clock.world).helm).toBe("captain");
  });

  it("a course ordered as she lies in irons: the master takes the ship to put her on it", () => {
    const s = aback();
    const reply = execute(s, "steer west").join(" ");
    expect(reply).toMatch(/^Master: W, aye aye, sir\. I have the ship now, sir\. She'll not answer her helm as she lies: I'll .* and steer W\.$/);
  });

  it("what would you advise? Stalled, he offers to get her under way at once, and yes does it (U6)", () => {
    const s = aback();
    const advice = execute(s, "what would you advise, master?").join(" ");
    expect(advice).toMatch(/^Master: She's in irons, sir, and won't answer her helm\. Shall I box her off onto the (larboard|starboard) tack and get her under way, sir\?$/);
    const yes = execute(s, "make it so").join(" ");
    expect(yes).toMatch(/I have the ship now, sir\./);
    expect(ours(s.clock.world).crew.underWay).not.toBeNull();
  });

  it("what would you advise? Sailing well, nothing to advise", () => {
    const s = createSession(SCENARIOS["sail-drill"]!.create(1), { autoPause: "off" });
    expect(execute(s, "what would you advise?").join(" ")).toBe("Master: She's doing very well as she is, sir.");
  });

  it("asked when she is sailing well, he says so and takes nothing", () => {
    const s = createSession(SCENARIOS["sail-drill"]!.create(1), { autoPause: "off" });
    expect(execute(s, "get her under way").join(" ")).toBe("Master: She's under command now, sir.");
    expect(conOf(s.clock.world).helm).toBe("captain");
  });
});
