/**
 * The user's gunnery questions in the user's own game (T96 item 4; the first command at seed 27205, real damage,
 * escorts together): "will the guns bear on Vigilante?" was answered "You'd best ask that of the officer who keeps
 * that reckoning". Now the first lieutenant answers it, and "when will the guns be ready?".
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute } from "../../src/cli/session.ts";

function userGame() {
  const r = startLevel("first-command", { seed: 27205, autoPause: "off", station: null, save: null, replay: null, damage: "real", escorts: "coordinated" });
  if ("error" in r) throw new Error(r.error);
  return r.session;
}

describe("the gunnery questions in the user's game (seed 27205)", () => {
  it("will the guns bear on Vigilante: the first lieutenant says which side bears, or the head that brings one to bear", () => {
    const s = userGame();
    execute(s, "beat to quarters");
    execute(s, "wait 5");
    const out = execute(s, "will the guns bear on vigilante?").join("\n");
    expect(out).not.toMatch(/officer who keeps that reckoning|don't understand/);
    expect(out).toMatch(/\(1st Lieut\.\): (?:Yes, sir: the (?:larboard|starboard) guns bear on Vigilante|No, sir: she's .+\. Bring her head to [NESW]+(?: by [NESW]+)? and the (?:larboard|starboard) guns bear\.)/m);
  });

  it("when will the guns be ready: a span for each side", () => {
    const s = userGame();
    execute(s, "beat to quarters");
    execute(s, "wait 5");
    const out = execute(s, "when will the guns be ready?").join("\n");
    expect(out).toMatch(/\(1st Lieut\.\): Larboard .+; starboard .+, sir\.$/m);
    expect(execute(s, "when will the starboard guns be ready?").join("\n")).toMatch(/\(1st Lieut\.\): Starboard .+, sir\.$/m);
  });
});
