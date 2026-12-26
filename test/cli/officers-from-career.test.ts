/**
 * The ship's officers are the career's on every day of mission 2 (found by a playtest, 2026-12-26): Mr Ashby gone to the Mediterranean and Mr Lisle moved up, it was still "Mr Robert Ashby,
 * first lieutenant" who answered on deck, and Mr Lisle who took the boat in. Kept in the command log's header, so a game played again has the same men.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { newGame, resumeGame } from "../../src/cli/play.ts";
import { boatOfficerName } from "../../src/orders/boats.ts";
import { ours } from "../../src/orders/world.ts";
import { newCareer, shipsOfficers } from "../../src/exercise/career.ts";
import { followedBy } from "../../src/exercise/following.ts";
import type { Session } from "../../src/cli/session.ts";

const officers = (how?: "up" | "over") => { const c = newCareer("Thomas Hale"); return shipsOfficers(how ? followedBy(c, how) : c); };
const named = (s: Session, role: string) => s.clock.world.people?.find((p) => p.role === role)?.name;
const cutter = (s: Session) => boatOfficerName(ours(s.clock.world).cls, "first-cutter");
const started = (people?: ReturnType<typeof officers>) => {
  const r = startLevel("landing", { seed: 1, autoPause: "normal", station: null, save: null, ...(people ? { people } : {}) }); if ("error" in r) throw new Error(r.error); return r.session;
};

describe("the officers aboard on a night of mission 2", () => {
  it("are as they were while nobody has left her, and nothing is kept in the log", () => {
    expect(officers()).toBeUndefined(); const s = started(); expect(named(s, "first-lieutenant")).toBe("Mr Robert Ashby"); expect(cutter(s)).toBe("Mr Lisle");
  });
  it("Mr Lisle moved up: he is first lieutenant and stays aboard, and Mr Sayle takes the cutter in", () => {
    const s = started(officers("up")); expect(named(s, "first-lieutenant")).toBe("Mr Henry Lisle"); expect(named(s, "second-lieutenant")).toBe("Mr William Sayle"); expect(cutter(s)).toBe("Mr Sayle");
    expect(s.clock.world.people?.find((p) => p.role === "first-lieutenant")?.french).toBe("fluent"); expect(named(s, "master")).toBe("Mr Josiah Penhallow");
  });
  it("a stranger over him: Mr Sayle answers, and Mr Lisle takes the cutter in", () => {
    const s = started(officers("over")); expect(named(s, "first-lieutenant")).toBe("Mr William Sayle"); expect(cutter(s)).toBe("Mr Lisle");
  });
  it("a man killed or taken ashore does not answer: his post speaks", () => {
    const c = newCareer("Thomas Hale"); c.people.find((p) => p.role === "second-lieutenant")!.fate = "taken";
    const s = started(shipsOfficers(c)); expect(named(s, "second-lieutenant")).toBeUndefined(); expect(cutter(s)).not.toMatch(/Lisle/);
  });
  it("are kept with the game, and the same when it is played again", () => {
    const g = newGame("landing", 1, { par: false, people: officers("up")! }); expect(g.log.header.people?.[0]?.name).toBe("Mr Henry Lisle");
    const s = resumeGame(g.log).session; expect(named(s, "first-lieutenant")).toBe("Mr Henry Lisle"); expect(cutter(s)).toBe("Mr Sayle");
  });
});
