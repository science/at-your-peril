/**
 * Orders on deck, as the captain types them (docs/design/the-hoy.md): shiver and fill a sail.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { frigateAtSea } from "../orders/support.ts";
import { ours } from "../../src/orders/world.ts";

const say = (s: Session, line: string) => execute(s, line).join("\n");
const game = () => createSession(frigateAtSea({ heading: 90, windKn: 13, preset: "topsails" }));

describe("shiver and fill", () => {
  it("shivers a topsail by its mast, and fills it again", () => {
    const s = game();
    expect(say(s, "shiver the main topsail")).toBe("Shiver the main topsail, aye aye, sir.");
    expect(ours(s.clock.world).ship.trim.main.mode).toBe("luff");
    expect(say(s, "fill the main topsail")).toBe("Fill the main topsail, aye aye, sir.");
    expect(ours(s.clock.world).ship.trim.main.mode).toBe("auto");
    expect(say(s, "shiver the mizzen")).toBe("Shiver the mizzen topsail, aye aye, sir.");
    expect(say(s, "Shiver the spanker.")).toBe("Shiver the spanker, aye aye, sir.");
    expect(say(s, "shiver fore topsail")).toBe("Shiver the fore topsail, aye aye, sir.");
  });

  it("fill the sails fills every sail shivered", () => {
    const s = game();
    say(s, "shiver the main topsail");
    say(s, "shiver the spanker");
    expect(say(s, "fill the sails")).toBe("Fill the main topsail and the spanker, aye aye, sir.");
    expect(ours(s.clock.world).ship.trim.spanker.mode).toBe("auto");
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

describe("spill the sails (working-the-sails.md, R5)", () => {
  it("spills every set sail at once and keeps it set: she loses way; filled, she draws again", () => {
    const s = createSession(frigateAtSea({ heading: 45, windKn: 13, preset: "plain sail", windFrom: 0 }));
    const w = s.clock.world;
    expect(say(s, "spill the sails")).toBe("Spill the sails, aye aye, sir. Let go the sheets and round in the weather braces!");
    expect(Object.values(ours(w).ship.trim).every((t) => t.mode === "luff")).toBe(true);
    expect(ours(w).ship.sails["fore-topsail"]!.stage).toBe("set");
    expect(say(s, "fill the sails")).toMatch(/^Fill the sails, aye aye, sir\./);
    expect(Object.values(ours(w).ship.trim).every((t) => t.mode === "auto")).toBe(true);
    expect(say(s, "spill everything")).toMatch(/^Spill the sails, aye aye/);
    expect(say(s, "shiver everything")).toMatch(/already/);
  });

  it("running, the yards cannot spill the wind: the square sails are clewed up into their gear, and filling sets them again", () => {
    const s = createSession(frigateAtSea({ heading: 180, windKn: 13, preset: "plain sail", windFrom: 0, speedKn: 6 }));
    const w = s.clock.world;
    expect(say(s, "spill the sails")).toMatch(/clew up the square sails/i);
    execute(s, "wait 2");
    expect(ours(w).ship.sails["fore-topsail"]!.stage).toBe("gear");
    expect(ours(w).ship.trim.spanker.mode).toBe("luff");
    say(s, "fill the sails");
    execute(s, "wait 2");
    expect(ours(w).ship.sails["fore-topsail"]!.stage).toBe("set");
    expect(ours(w).ship.trim.spanker.mode).toBe("auto");
  });

  it("is refused while the yards are wanted for a manoeuvre", () => {
    const s = createSession(frigateAtSea({ heading: 90, windKn: 13, preset: "topsails" }));
    say(s, "heave to");
    expect(say(s, "spill the sails")).toMatch(/^Not now, sir/);
  });
});

describe("orders for named sails, as typed (working-the-sails.md, R5)", () => {
  it("are acknowledged in the period's words, and reported done", () => {
    const s = createSession(frigateAtSea({ heading: 90, windKn: 13, preset: "plain sail" }));
    expect(say(s, "haul up the courses")).toMatch(/^Haul up the courses, aye aye, sir\./);
    expect(say(s, "next")).toMatch(/Courses hauled up, sir\./);
    expect(say(s, "set the courses")).toMatch(/^Set the courses, aye aye, sir\./);
    expect(say(s, "clew up the topgallants")).toMatch(/^Clew up the topgallants, aye aye, sir\./);
    expect(say(s, "let fly the jib sheet")).toMatch(/^Let fly the jib, aye aye, sir\. Let go the sheets!/);
    expect(say(s, "reef the fore topsail")).toMatch(/^Take a reef in the fore topsail, aye aye, sir\./);
  });

  it("are refused in the officer's words when there is nothing to do", () => {
    const s = createSession(frigateAtSea({ heading: 90, windKn: 13, preset: "topsails" }));
    expect(say(s, "furl the royals")).toBe("The royals are furled already, sir.");
    expect(say(s, "haul up the courses")).toBe("The courses are not set, sir.");
  });
});

describe("the master warns of canvas shaking itself to pieces (working-the-sails.md, R6)", () => {
  it("asks a minute after the topsail is shivered in force 7; yes fills it", () => {
    const s = createSession(frigateAtSea({ heading: 90, windKn: 29, speedKn: 5, preset: "close-reefed topsails" }));
    say(s, "shiver the main topsail");
    expect(say(s, "wait 3")).toMatch(/Master: The main topsail is shaking itself to pieces, sir\. Shall I fill it\?/);
    expect(say(s, "yes")).toMatch(/^Fill the main topsail, aye aye, sir\./);
    expect(ours(s.clock.world).ship.trim.main.mode).toBe("auto");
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
    expect(ours(s.clock.world).ship.trim.mizzen.mode).toBe("aback");
    expect(say(s, "fill the mizzen topsail")).toBe("Fill the mizzen topsail, aye aye, sir.");
    expect(ours(s.clock.world).ship.trim.mizzen.mode).toBe("auto");
  });
});
