/** The look into Bréhat played as a captain types it (docs/design/the-captain-aloft.md, 6). */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, tick, type Session } from "../../src/cli/session.ts";
import { resume } from "../../src/time/controller.ts";

function start(level: string, seed = 1): Session { const r = startLevel(level, { seed, autoPause: "normal", station: null, save: null, replay: null }); if ("error" in r) throw new Error(String(r.error)); return r.session; }
const say = (s: Session, line: string) => { resume(s.clock); return execute(s, line).join("\n"); };
function run(s: Session, seconds: number): string { const t = s.clock.world.t + seconds, out: string[] = []; while (s.clock.world.t < t && !s.dayEnded) { resume(s.clock); out.push(...tick(s, 0.25)); } return out.join("\n"); }

describe("npm start look-in", () => {
  it("is played from the deck to the masthead and down again, and ends with what he made out", () => {
    const s = start("look-in");
    expect(say(s, "study masts")).toMatch(/Two masts over the land, and no yards across them.*Her hull is not to be seen from here\. \(There may be more.*go aloft/);
    const up = say(s, "go aloft"); expect(up).toContain("I have the deck"); expect(up).toContain("(Hold your glass on a thing ashore, and it comes clear to you; it has its name from then on.)");
    run(s, 2); expect(say(s, "study masts")).toBe("(You are in the shrouds, with both hands for yourself: the glass waits till you are there.)");
    const top = run(s, 180); expect(top).not.toMatch(/battery|some men|houses|boats|masts/); expect(say(s, "study brehat")).toMatch(/Along the shore, from left to right: .*a bank of earth/);
    expect(top).toMatch(/Lookout: That's Bréhat, sir, .*Lookout: There's more of her opening over the land, sir\. You may see her hull now\./s);
    expect(say(s, "study masts")).toMatch(/Through the glass: A lugger at anchor/);
    expect(say(s, "study the lugger")).toMatch(/Through the glass: A lugger at anchor/); expect(say(s, "study the lugger")).not.toMatch(/bears|degrees/); // no bearing: there is nothing to do with one here
    expect(say(s, "study the battery")).toMatch(/Through the glass: Two guns/);
    say(s, "come down");
    expect(run(s, 300)).toMatch(/First lieutenant|Ashby.*seen what you want of Bréhat, sir.*Shall I make sail\?/s);
    const end = say(s, "yes");
    expect(end).toContain("You looked into Bréhat from the masthead of the Pelican");
    expect(end).toContain("A lugger at anchor"); expect(end).toContain("Two guns");
    expect(end).not.toMatch(/some men|houses|some boats|did not put/);
    expect(s.dayEnded).toBe(true);
  });
  it("tells him from the deck that there is more to be seen from the masthead, and a yes takes him up", () => {
    const s = start("look-in");
    expect(run(s, 1500)).toMatch(/more to be seen over that land from the masthead.*go aloft/);
    expect(say(s, "yes")).toContain("I have the deck");
  });
  it("is a level for every harbour", () => { expect(start("look-in-binic").clock.world.look!.name).toBe("Binic"); });
});
