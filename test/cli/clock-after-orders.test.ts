/**
 * T115, the clock left stopped after orders (the user's UAT, 2026-12-19, journal 19-46-36, seed 21311): every order
 * starts the clock, an order on deck as much as a helm or sail order; a question the game stopped for, dropped by a
 * line that does not answer it, lets the clock go on unless that line stops it or asks again; the prompt says stopped.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, promptFor, type Session } from "../../src/cli/session.ts";

/** The user's game: the first command at seed 21311, real damage, the escorts together, nerve on. */
const usersGame = (): Session => {
  const r = startLevel("first-command", { seed: 21311, autoPause: "normal", station: null, save: null, replay: null, par: false, damage: "real", escorts: "coordinated", nerve: true });
  if ("error" in r) throw new Error(r.error);
  return r.session;
};

describe("every order starts the clock", () => {
  it("the user's opening: French colours and quarters quietly, orders on deck, each start it", () => {
    const s = usersGame();
    expect(s.clock.paused).toBe(true); // the game opens waiting for the first order
    expect(execute(s, "run up french colors").join(" ")).toContain("French colours, aye aye, sir.");
    expect(s.clock.paused).toBe(false);
    execute(s, "pause");
    expect(execute(s, "beat to quarters quietly").join(" ")).toContain("Quietly, aye aye, sir");
    expect(s.clock.paused).toBe(false);
    execute(s, "pause");
    execute(s, "course NEbE");
    expect(s.clock.paused).toBe(false);
  });

  it("a question is not an order: asked with the clock stopped, it stays stopped", () => {
    const s = usersGame();
    execute(s, "how are the people?");
    expect(s.clock.paused).toBe(true);
  });
});

describe("a question the game stopped for, not answered", () => {
  /** The hoy's trial with the course and the sail both in hand, so that "belay" asks which. */
  const busy = (): Session => {
    const s = createSession(SCENARIOS.hoy!.create(1));
    execute(s, "steer 240");
    execute(s, "next 0.2");
    execute(s, "set plain sail");
    // The last order given is not a thing in hand, so "belay" asks which (T113: were it the sail, the sail is belayed).
    execute(s, "beat to quarters");
    expect(execute(s, "belay")[0]).toMatch(/Belay which, sir/);
    expect(s.clock.paused).toBe(true);
    return s;
  };

  it("is dropped by a game command, and the clock goes on", () => {
    const s = busy();
    execute(s, "status");
    expect(s.clock.paused).toBe(false);
  });

  it("a line that stops the clock itself leaves it stopped", () => {
    const s = busy();
    execute(s, "pause");
    expect(s.clock.paused).toBe(true);
  });

  it("a line that asks again leaves it stopped, and the line after that lets it go on", () => {
    const s = busy();
    expect(execute(s, "belay")[0]).toMatch(/Belay which, sir/);
    expect(s.clock.paused).toBe(true);
    execute(s, "status");
    expect(s.clock.paused).toBe(false);
  });

  it("the user's lines: belay that, belay readying the cutter, go below; the clock runs below", () => {
    const s = usersGame();
    execute(s, "run up french colors");
    execute(s, "beat to quarters quietly");
    execute(s, "course NEbE");
    execute(s, "make all the sail she will bear");
    execute(s, "ready the cutter to go in the water");
    // "Belay that" is the last order, the readying (T113): belayed without a question, and the clock goes on.
    expect(execute(s, "belay that")[0]).toMatch(/Belay clearing away the cutter, aye aye, sir/);
    expect(s.clock.paused).toBe(false);
    execute(s, "belay readying the cutter");
    execute(s, "go below");
    expect(s.clock.paused).toBe(false);
  });
});

describe("the prompt", () => {
  it("says when the clock is stopped", () => {
    const s = usersGame();
    expect(promptFor(s)).toBe("captain (stopped)> ");
    execute(s, "course NEbE");
    expect(promptFor(s)).toBe("captain> ");
  });
});
