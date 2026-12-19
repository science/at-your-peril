/**
 * The sweeps ordered as the player types them (docs/design/sweeps.md, S4): the first command's Albatross, the Pelican,
 * becalmed. The master answers; at quarters the first lieutenant names the guns the men come from.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute } from "../../src/cli/session.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { toKnots } from "../../src/core/units.ts";
import { ours, type World } from "../../src/orders/world.ts";

/** What was said, without who said it (the first command names its officers). */
const words = (lines: string[]) => lines.map((l) => l.replace(/^[^:]*: /, ""));
/** The speaker of the line saying this: "master", "first lieutenant". */
const who = (lines: string[], said: string) => {
  const by = lines.find((l) => l.endsWith(said))?.slice(0, -said.length).toLowerCase() ?? "";
  return /master/.test(by) ? "master" : /first lieutenant|1st lieut/.test(by) ? "first lieutenant" : by;
};

/** The first command with the wind gone and the sea flat. */
function calm(): World {
  const w = createFirstCommand(1);
  w.wind.meanSpeed = 0;
  w.wind.gust = 0;
  w.sea.waveHeight = 0;
  return w;
}

describe("the sweeps, ordered on deck", () => {
  it("out sweeps with the watch; reported out and manned; she gathers way; laid in, reported in", () => {
    const w = calm(), s = createSession(w, { autoPause: "off" });
    const ordered = execute(s, "out sweeps");
    expect(words(ordered)).toContain("Out sweeps, aye aye, sir.");
    expect(who(ordered, "Out sweeps, aye aye, sir.")).toBe("master");
    expect(words(execute(s, "man the sweeps"))).toContain("The sweeps are going out, sir.");
    const out = execute(s, "wait 15").join("\n");
    expect(out).toContain("Sweeps out and manned, sir.");
    expect(toKnots(ours(w).ship.u)).toBeGreaterThan(1.5);
    expect(words(execute(s, "out sweeps"))).toContain("The sweeps are out and manned, sir.");
    expect(words(execute(s, "lay in the sweeps"))).toContain("In sweeps, aye aye, sir.");
    expect(execute(s, "wait 3").join("\n")).toContain("Sweeps laid in, sir.");
    expect(words(execute(s, "relieve the men at the sweeps"))).toContain("The sweeps are in, sir.");
  });

  it("at quarters the first lieutenant names the guns; half the sweeps cost fewer", () => {
    const w = calm(), s = createSession(w, { autoPause: "off" });
    execute(s, "beat to quarters");
    execute(s, "wait 3");
    const all = execute(s, "out sweeps");
    expect(words(all)).toContain("Out sweeps, aye aye, sir.");
    const fl = words(all).find((l) => l.startsWith("The after guns"))!;
    expect(fl).toMatch(/^The after guns' crews are at the sweeps, sir\. That leaves the (\w+) aftermost guns a side without crews\.$/);
    expect(who(all, fl)).toBe("first lieutenant");
    expect(words(execute(s, "man half the sweeps"))).toEqual(["Half the sweeps, aye aye, sir: the rest of the men back to their stations."]);
  });

  it("refused in a sea she cannot be pulled in", () => {
    const w = calm(), s = createSession(w, { autoPause: "off" });
    w.sea.waveHeight = 2;
    expect(words(execute(s, "out sweeps"))).toContain("We'll not pull her in this sea, sir.");
  });
});
