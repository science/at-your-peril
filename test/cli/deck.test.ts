/**
 * Orders on deck, as the captain types them (docs/design/the-hoy.md): shiver and fill a sail.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { frigateAtSea } from "../orders/support.ts";

const say = (s: Session, line: string) => execute(s, line).join("\n");
const game = () => createSession(frigateAtSea({ heading: 90, windKn: 13, preset: "topsails" }));

describe("shiver and fill", () => {
  it("shivers a topsail by its mast, and fills it again", () => {
    const s = game();
    expect(say(s, "shiver the main topsail")).toBe("Shiver the main topsail, aye aye, sir.");
    expect(s.clock.world.ship.trim.main.mode).toBe("luff");
    expect(say(s, "fill the main topsail")).toBe("Fill the main topsail, aye aye, sir.");
    expect(s.clock.world.ship.trim.main.mode).toBe("auto");
    expect(say(s, "shiver the mizzen")).toBe("Shiver the mizzen topsail, aye aye, sir.");
    expect(say(s, "Shiver the spanker.")).toBe("Shiver the spanker, aye aye, sir.");
    expect(say(s, "shiver fore topsail")).toBe("Shiver the fore topsail, aye aye, sir.");
  });

  it("fill the sails fills every sail shivered", () => {
    const s = game();
    say(s, "shiver the main topsail");
    say(s, "shiver the spanker");
    expect(say(s, "fill the sails")).toBe("Fill the main topsail and the spanker, aye aye, sir.");
    expect(s.clock.world.ship.trim.spanker.mode).toBe("auto");
    expect(say(s, "fill the sails")).toBe("Every sail is drawing, sir.");
  });

  it("says when there is nothing to do, or the yards are wanted for a manoeuvre", () => {
    const s = game();
    expect(say(s, "fill the main topsail")).toBe("The main topsail is drawing already, sir.");
    say(s, "shiver the main topsail");
    expect(say(s, "shiver the main topsail")).toBe("The main topsail is shivering already, sir.");
    say(s, "heave to");
    expect(say(s, "shiver the fore topsail")).toMatch(/^Not now, sir: the yards are braced for heaving to\./);
  });

  it("\"fill away\" is still the order to get under way, not a sail to fill", () => {
    expect(say(game(), "shiver")).not.toMatch(/aye aye/);
    expect(say(game(), "fill away")).not.toMatch(/Fill the/);
  });
});

describe("grapple, boarders away, cast off", () => {
  it("off the hoy, there is nothing to grapple; nothing fast to cast off; no boarders to send", () => {
    const s = game();
    expect(say(s, "grapple her")).toBe("There's nothing to grapple, sir.");
    expect(say(s, "boarders away")).toBe("She's not fast yet, sir.");
    expect(say(s, "cast off")).toBe("We've no lines on her, sir.");
  });

  it("in the hoy trial, far off her: the grapnels won't reach", async () => {
    const { createTrial } = await import("../../src/exercise/trials.ts");
    const s = createSession(createTrial("hoy", 1, { par: false }), { scenario: "hoy", seed: 1 });
    s.clock.world.exercise!.progress.started = true;
    expect(say(s, "Grapple her!")).toBe("She's not alongside yet, sir: the grapnels won't reach her.");
    expect(say(s, "throw the grapnels")).toBe("She's not alongside yet, sir: the grapnels won't reach her.");
  });

  it("back the mizzen topsail: braced aback, it holds her back; fill it, and it draws", () => {
    const s = game();
    expect(say(s, "back the mizzen topsail")).toBe("Back the mizzen topsail, aye aye, sir.");
    expect(s.clock.world.ship.trim.mizzen.mode).toBe("aback");
    expect(say(s, "fill the mizzen topsail")).toBe("Fill the mizzen topsail, aye aye, sir.");
    expect(s.clock.world.ship.trim.mizzen.mode).toBe("auto");
  });
});
