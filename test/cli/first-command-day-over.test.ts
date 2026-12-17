/**
 * T79 and T83 (the agent's career UAT, 2026-12-16: after the fog had ended the day the escorts went on firing into
 * the sloop for an hour): once the first command's day is over, however it ended, nothing more happens. Time stands,
 * no order is carried out, and the reports may still be read.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute } from "../../src/cli/session.ts";
import { DAY_LENGTH } from "../../src/exercise/first-command.ts";

describe("the first command's day, once ended", () => {
  it("at the evening fog: the letter, then time stands and orders are answered that the day is done", () => {
    const r = startLevel("first-command", { seed: 1, autoPause: "normal", station: null, save: null, replay: null });
    if ("error" in r) throw new Error(r.error);
    const s = r.session, w = s.clock.world;
    w.t = DAY_LENGTH - 30;
    let said = "";
    for (let i = 0; i < 6 && !w.convoy!.ended; i++) said += execute(s, "wait 5").join("\n");
    expect(said).toContain("The evening fog comes down over the sea, and the day is done.");
    expect(said).toContain("(The level is over: the day is done. Quit to leave it.)");
    const t = w.t;
    expect(execute(s, "wait 30").join("\n")).toContain("The day is done, sir: there is no more to be done today. (quit to leave the level)");
    expect(execute(s, "fire at the Vigilante as they bear").join("\n")).toContain("The day is done, sir");
    expect(w.t).toBe(t);
    expect(execute(s, "status").join("\n")).not.toContain("The day is done, sir");
  });
});
