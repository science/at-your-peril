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

describe("quarters (quarters.md)", () => {
  it("beats to quarters, names the time to clear for action, and the status says how long is left", () => {
    const s = game();
    expect(say(s, "beat to quarters")).toBe("Beat to quarters, aye aye, sir! She'll be cleared for action in six minutes.");
    expect(say(s, "status")).toMatch(/At quarters, clearing for action: six minutes more\./);
    expect(say(s, "clear for action")).toBe("We're at quarters already, sir: cleared for action in six minutes more.");
    ours(s.clock.world).quarters!.readyAt = s.clock.world.t;
    expect(say(s, "status")).toMatch(/At quarters, cleared for action\./);
    expect(say(s, "beat to quarters")).toBe("We're at quarters already, sir, and cleared for action.");
  });

  it("beats the retreat, and the status no longer names quarters", () => {
    const s = game();
    expect(say(s, "beat the retreat")).toBe("We're not at quarters, sir.");
    say(s, "clear the ship for action");
    expect(say(s, "Secure from quarters.")).toBe("Beat the retreat, aye aye, sir.");
    expect(say(s, "status")).not.toMatch(/quarters/);
  });

  it("boarders away waits for the ship to be cleared for action", () => {
    const s = game(), w = s.clock.world;
    w.grapple = { target: "hoy", phase: "fast", thrown: 2, fore: 1, aft: 1, next: 0, lashed: { x: 0, y: -12, dh: 0 } };
    expect(say(s, "boarders away")).toBe("We're not at quarters, sir: the boarders aren't called.");
    say(s, "beat to quarters");
    ours(w).quarters!.readyAt = w.t + 210;
    expect(say(s, "boarders away")).toBe("We're not cleared for action yet, sir: four minutes more.");
  });
});

describe("the boats (the-boat-ahead.md)", () => {
  /** Lying nearly stopped under bare poles in a light breeze. */
  const lyingTo = () => createSession(frigateAtSea({ heading: 90, windKn: 8.5, speedKn: 0, preset: "bare poles" }));

  it("hoists out the cutter: the time it will take, the stage in the status, and the report when she is manned", () => {
    const s = lyingTo();
    expect(say(s, "hoist out the cutter")).toBe("Hoist out the cutter, aye aye, sir. She'll be in the water and manned in eight minutes.");
    expect(say(s, "status")).toMatch(/Hoisting out the cutter: clearing away, eight minutes more\./);
    expect(say(s, "Hoist out the cutter.")).toBe("The hands are at the tackles already, sir.");
    expect(say(s, "wait 9")).toMatch(/The cutter's in the water, sir, manned and lying alongside under our lee\./);
    expect(say(s, "status")).toMatch(/The cutter lies alongside under our lee, manned\./);
    expect(say(s, "hoist out the cutter")).toBe("The cutter's in the water already, sir.");
  });

  it("sends the cutter away and recalls her: she casts off, stands away, comes back and catches her boat rope", () => {
    const s = lyingTo();
    expect(say(s, "away the cutter")).toBe("The cutter's on the booms, sir.");
    expect(say(s, "recall the cutter")).toBe("The cutter's not away, sir.");
    expect(say(s, "repeat")).toBe("There's no boat away to ask, sir.");
    expect(say(s, "answer it")).toBe("There's no signal flying to answer, sir.");
    say(s, "hoist out the cutter");
    expect(say(s, "away the cutter")).toBe("The hands are at the tackles, sir.");
    say(s, "wait 9");
    expect(say(s, "recall the cutter")).toBe("The cutter's alongside, sir.");
    expect(say(s, "Away the cutter, lead us.")).toBe("Away the cutter, aye aye, sir. She'll make sail and stand away on her course.");
    expect(say(s, "status")).toMatch(/The cutter lies alongside under our lee, making sail\./);
    expect(say(s, "away the cutter")).toBe("The cutter's making sail now, sir.");
    expect(say(s, "hoist in the cutter")).toBe("The cutter's making sail to go away, sir: recall her first.");
    expect(say(s, "wait 1")).toMatch(/The cutter's away, sir\./);
    expect(say(s, "status")).toMatch(/The cutter is away, standing on her course\./);
    expect(say(s, "send the cutter away")).toBe("The cutter's away already, sir.");
    expect(say(s, "hoist in the cutter")).toBe("The cutter's not alongside, sir.");
    say(s, "wait 2");
    // The captain's own signals (G4): nothing of hers is flying yet, and she has made no signal to repeat.
    expect(say(s, "answer it")).toBe("There's no signal flying to answer, sir.");
    expect(say(s, "Answer her signal.")).toBe("There's no signal flying to answer, sir.");
    expect(say(s, "repeat")).toBe("She has made no signal, sir.");
    expect(say(s, "ask her to repeat it")).toBe("She has made no signal, sir.");
    expect(say(s, "recall the cutter")).toBe("Recall the cutter, aye aye, sir. Her pendant over the weft, at the main.");
    expect(say(s, "Call the cutter back.")).toBe("The recall's flying, sir: she has not answered it yet.");
    expect(say(s, "status")).toMatch(/The cutter is away, standing on her course; the recall is flying\./);
    say(s, "wait 2");
    expect(say(s, "Call the cutter back.")).toBe("She's on her way back to us already, sir.");
    expect(say(s, "status")).toMatch(/The cutter is returning\./);
    let heard = "";
    for (let i = 0; i < 6 && !/alongside, sir/.test(heard); i++) heard = say(s, "wait 5");
    expect(heard).toMatch(/The cutter's alongside, sir, on her boat rope\./);
    expect(say(s, "hoist in the cutter")).toMatch(/^Hoist in the cutter, aye aye, sir\./);
  });

  it("recalled while she is still making sail alongside, she stays", () => {
    const s = lyingTo();
    say(s, "hoist out the cutter");
    say(s, "wait 9");
    say(s, "away the cutter");
    expect(say(s, "recall the cutter")).toBe("The cutter's to lie alongside, aye aye, sir.");
    expect(say(s, "status")).toMatch(/The cutter lies alongside under our lee, manned\./);
  });

  it("hoists her in again", () => {
    const s = lyingTo();
    expect(say(s, "hoist in the cutter")).toBe("The cutter's on the booms, sir.");
    say(s, "out cutter");
    say(s, "wait 9");
    expect(say(s, "hoist in the cutter")).toBe("Hoist in the cutter, aye aye, sir. She'll be on the booms in four minutes.");
    expect(say(s, "wait 5")).toMatch(/The cutter's stowed, sir\./);
    expect(say(s, "status")).not.toMatch(/cutter/);
  });

  it("warns as the order is given that with way on she may be stove", () => {
    const s = game(); // under topsails
    ours(s.clock.world).ship.u = 2.6; // five knots
    expect(say(s, "hoist out the cutter")).toBe(
      "Hoist out the cutter, aye aye, sir. She'll be in the water and manned in eleven minutes. We've five knots of way on, sir: she may be stove against the side as she takes the water.");
  });

  it("will not hoist a boat out in force 7, nor one that is not in use", () => {
    const s = createSession(frigateAtSea({ heading: 90, windKn: 30, preset: "close-reefed topsails" }));
    expect(say(s, "hoist out the cutter")).toBe("It's blowing too hard to hoist a boat, sir: I'd not answer for her.");
    expect(say(lyingTo(), "hoist out the launch")).toBe("Only the cutter is in use, sir.");
  });

  it("knows the order by other words", () => {
    for (const line of ["hoist out the cutter", "hoist the cutter out", "out cutter", "hoist out the first cutter", "get the cutter out", "lower the cutter"]) {
      expect(say(lyingTo(), line), line).toMatch(/^Hoist out the cutter, aye aye, sir\./);
    }
    for (const line of ["hoist in the cutter", "hoist the cutter in", "in cutter", "get the cutter in", "hoist in the first cutter"]) {
      expect(say(lyingTo(), line), line).toBe("The cutter's on the booms, sir.");
    }
  });
});
