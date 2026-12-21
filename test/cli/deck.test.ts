/**
 * Orders on deck, as the captain types them (docs/design/the-hoy.md): shiver and fill a sail.
 */
import { toKnots } from "../../src/core/units.ts";
import { TRIM_GROUPS } from "../../src/ship/types.ts";
import { createObject } from "../../src/objects/objects.ts";
import { describe, expect, it } from "vitest";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { frigateAtSea } from "../orders/support.ts";
import { ours } from "../../src/orders/world.ts";

const say = (s: Session, line: string) => execute(s, line).join("\n");
const game = () => createSession(frigateAtSea({ heading: 90, windKn: 13, preset: "topsails" }));

describe("shiver and fill", () => {
  it("shivers a topsail by its mast, and fills it again", () => {
    const s = game();
    expect(say(s, "shiver the main topsail")).toBe("Master: Shiver the main topsail, aye aye, sir.");
    expect(ours(s.clock.world).ship.trim.main.mode).toBe("luff");
    expect(say(s, "fill the main topsail")).toBe("Master: Fill the main topsail, aye aye, sir.");
    expect(ours(s.clock.world).ship.trim.main.mode).toBe("auto");
    expect(say(s, "shiver the mizzen")).toBe("Master: Shiver the mizzen topsail, aye aye, sir.");
    // The spanker is brailed up, as the master says it when he asks for it (T87).
    expect(say(s, "Shiver the spanker.")).toBe("Master: Brail up the spanker, aye aye, sir.");
    expect(say(s, "shiver fore topsail")).toBe("Master: Shiver the fore topsail, aye aye, sir.");
  });

  it("fill the sails fills every sail shivered", () => {
    const s = game();
    say(s, "shiver the main topsail");
    say(s, "shiver the spanker");
    expect(say(s, "fill the sails")).toBe("Master: Fill the main topsail and the spanker, aye aye, sir.");
    expect(ours(s.clock.world).ship.trim.spanker.mode).toBe("auto");
    expect(say(s, "fill the sails")).toBe("Master: Every sail is drawing, sir.");
  });

  it("says when there is nothing to do, or the yards are wanted for a manoeuvre", () => {
    const s = game();
    expect(say(s, "fill the main topsail")).toBe("Master: The main topsail is drawing already, sir.");
    say(s, "shiver the main topsail");
    expect(say(s, "shiver the main topsail")).toBe("Master: The main topsail is shivering already, sir.");
    say(s, "heave to");
    expect(say(s, "shiver the fore topsail")).toMatch(/^Master: Not now, sir: the yards are braced for heaving to\./);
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
    expect(say(s, "spill the sails")).toBe("Master: Spill the sails, aye aye, sir. Let go the sheets and round in the weather braces!");
    expect(Object.values(ours(w).ship.trim).every((t) => t.mode === "luff")).toBe(true);
    expect(ours(w).ship.sails["fore-topsail"]!.stage).toBe("set");
    expect(say(s, "fill the sails")).toMatch(/^Master: Fill the sails, aye aye, sir\./);
    expect(Object.values(ours(w).ship.trim).every((t) => t.mode === "auto")).toBe(true);
    expect(say(s, "spill everything")).toMatch(/^Master: Spill the sails, aye aye/);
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
    expect(say(s, "spill the sails")).toMatch(/^Master: Not now, sir/);
  });
});

describe("orders for named sails, as typed (working-the-sails.md, R5)", () => {
  it("are acknowledged in the period's words, and reported done", () => {
    const s = createSession(frigateAtSea({ heading: 90, windKn: 13, preset: "plain sail" }));
    expect(say(s, "haul up the courses")).toMatch(/^Master: Haul up the courses, aye aye, sir\./);
    expect(say(s, "next")).toMatch(/Courses hauled up, sir\./);
    expect(say(s, "set the courses")).toMatch(/^Master: Set the courses, aye aye, sir\./);
    expect(say(s, "clew up the topgallants")).toMatch(/^Master: Clew up the topgallants, aye aye, sir\./);
    expect(say(s, "let fly the jib sheet")).toMatch(/^Master: Let fly the jib, aye aye, sir\. Let go the sheets!/);
    expect(say(s, "reef the fore topsail")).toMatch(/^Master: Take a reef in the fore topsail, aye aye, sir\./);
  });

  it("are refused in the officer's words when there is nothing to do", () => {
    const s = createSession(frigateAtSea({ heading: 90, windKn: 13, preset: "topsails" }));
    expect(say(s, "furl the royals")).toBe("Master: The royals are furled already, sir.");
    expect(say(s, "haul up the courses")).toBe("Master: The courses are not set, sir.");
  });
});

describe("the master warns of canvas shaking itself to pieces (working-the-sails.md, R6)", () => {
  it("asks a minute after the topsail is shivered in force 7; yes fills it", () => {
    const s = createSession(frigateAtSea({ heading: 90, windKn: 29, speedKn: 5, preset: "close-reefed topsails" }));
    say(s, "shiver the main topsail");
    expect(say(s, "wait 3")).toMatch(/Master: The main topsail is shaking itself to pieces, sir\. Shall I fill it\?/);
    expect(say(s, "yes")).toMatch(/^Master: Fill the main topsail, aye aye, sir\./);
    expect(ours(s.clock.world).ship.trim.main.mode).toBe("auto");
  });
});

describe("grapple, boarders away, cast off", () => {
  it("off the hoy, there is nothing to grapple; nothing fast to cast off; no boarders to send", () => {
    const s = game();
    expect(say(s, "grapple her")).toBe("First lieutenant: There's nothing to grapple, sir.");
    expect(say(s, "boarders away")).toBe("First lieutenant: She's not fast yet, sir.");
    expect(say(s, "cast off")).toBe("First lieutenant: We've no lines on her, sir.");
  });

  it("in the hoy trial, far off her: the grapnels won't reach", async () => {
    const { createTrial } = await import("../../src/exercise/trials.ts");
    const s = createSession(createTrial("hoy", 1, { par: false }), { scenario: "hoy", seed: 1 });
    s.clock.world.exercise!.progress.started = true;
    expect(say(s, "Grapple her!")).toBe("First lieutenant: She's not alongside yet, sir: the grapnels won't reach her.");
    expect(say(s, "throw the grapnels")).toBe("First lieutenant: She's not alongside yet, sir: the grapnels won't reach her.");
  });

  it("back the mizzen topsail: braced aback, it holds her back; fill it, and it draws", () => {
    const s = game();
    expect(say(s, "back the mizzen topsail")).toBe("Master: Back the mizzen topsail, aye aye, sir.");
    expect(ours(s.clock.world).ship.trim.mizzen.mode).toBe("aback");
    expect(say(s, "fill the mizzen topsail")).toBe("Master: Fill the mizzen topsail, aye aye, sir.");
    expect(ours(s.clock.world).ship.trim.mizzen.mode).toBe("auto");
  });
});

describe("quarters (quarters.md)", () => {
  it("beats to quarters, names the time to clear for action, and the status says how long is left", () => {
    const s = game();
    expect(say(s, "beat to quarters")).toBe("First lieutenant: Beat to quarters, aye aye, sir! She'll be cleared for action in six minutes.");
    expect(say(s, "status")).toMatch(/At quarters, clearing for action: six minutes more\./);
    expect(say(s, "clear for action")).toBe("First lieutenant: We're at quarters already, sir: cleared for action in six minutes more.");
    ours(s.clock.world).quarters!.readyAt = s.clock.world.t;
    expect(say(s, "status")).toMatch(/At quarters, cleared for action\./);
    expect(say(s, "beat to quarters")).toBe("First lieutenant: We're at quarters already, sir, and cleared for action.");
  });

  it("beats the retreat, and the status no longer names quarters", () => {
    const s = game();
    expect(say(s, "beat the retreat")).toBe("First lieutenant: We're not at quarters, sir.");
    say(s, "clear the ship for action");
    expect(say(s, "Secure from quarters.")).toBe("First lieutenant: Beat the retreat, aye aye, sir.");
    expect(say(s, "status")).not.toMatch(/quarters/);
  });

  it("boarders away waits for the ship to be cleared for action", () => {
    const s = game(), w = s.clock.world;
    w.grapple = { target: "hoy", phase: "fast", thrown: 2, fore: 1, aft: 1, next: 0, lashed: { x: 0, y: -12, dh: 0 } };
    expect(say(s, "boarders away")).toBe("First lieutenant: We're not at quarters, sir: the boarders aren't called.");
    say(s, "beat to quarters");
    ours(w).quarters!.readyAt = w.t + 210;
    expect(say(s, "boarders away")).toBe("First lieutenant: We're not cleared for action yet, sir: four minutes more.");
  });
});

describe("the boats (the-boat-ahead.md)", () => {
  /** Lying nearly stopped under bare poles in a light breeze. */
  const lyingTo = () => createSession(frigateAtSea({ heading: 90, windKn: 8.5, speedKn: 0, preset: "bare poles" }));

  it("hoists out the cutter: the time it will take, the stage in the status, and the report when she is manned", () => {
    const s = lyingTo();
    expect(say(s, "hoist out the cutter")).toBe("First lieutenant: Hoist out the cutter, aye aye, sir. She'll be in the water and manned in eight minutes.");
    expect(say(s, "status")).toMatch(/Hoisting out the cutter: clearing away, eight minutes more\./);
    expect(say(s, "Hoist out the cutter.")).toBe("First lieutenant: The hands are at the tackles already, sir.");
    expect(say(s, "wait 9")).toMatch(/The cutter's in the water, sir, manned and lying alongside under our lee\./);
    expect(say(s, "status")).toMatch(/The cutter lies alongside under our lee, manned\./);
    expect(say(s, "hoist out the cutter")).toBe("First lieutenant: The cutter's in the water already, sir.");
  });

  it("sends the cutter away and recalls her: she casts off, stands away, comes back and catches her boat rope", () => {
    const s = lyingTo();
    expect(say(s, "away the cutter")).toBe("First lieutenant: The cutter's on the booms, sir.");
    expect(say(s, "recall the cutter")).toBe("First lieutenant: The cutter's not away, sir.");
    expect(say(s, "repeat")).toBe("Signal midshipman: There's no boat away to ask, sir.");
    expect(say(s, "answer it")).toBe("Signal midshipman: There's no signal flying to answer, sir.");
    say(s, "hoist out the cutter");
    expect(say(s, "away the cutter")).toBe("First lieutenant: The hands are at the tackles, sir.");
    say(s, "wait 9");
    expect(say(s, "recall the cutter")).toBe("First lieutenant: The cutter's alongside, sir.");
    expect(say(s, "Away the cutter, lead us.")).toBe("First lieutenant: Away the cutter, aye aye, sir. She'll make sail and stand away on her course.");
    expect(say(s, "status")).toMatch(/The cutter lies alongside under our lee, making sail\./);
    expect(say(s, "away the cutter")).toBe("First lieutenant: The cutter's making sail now, sir.");
    expect(say(s, "hoist in the cutter")).toBe("First lieutenant: The cutter's making sail to go away, sir: recall her first.");
    expect(say(s, "wait 1")).toMatch(/The cutter's away, sir\./);
    expect(say(s, "status")).toMatch(/The cutter is away, standing on her course\./);
    expect(say(s, "send the cutter away")).toBe("First lieutenant: The cutter's away already, sir.");
    // Away, she comes to us: the first lieutenant offers her recall (recalling-the-boat.md, R7); no to it here.
    expect(say(s, "hoist in the cutter")).toBe("First lieutenant: The cutter's not alongside, sir. Shall I hail her alongside?"); // within a cable yet
    say(s, "no");
    say(s, "wait 2");
    // The captain's own signals (G4): nothing of hers is flying yet, and she has made no signal to repeat.
    expect(say(s, "answer it")).toBe("Signal midshipman: There's no signal flying to answer, sir.");
    expect(say(s, "Answer her signal.")).toBe("Signal midshipman: There's no signal flying to answer, sir.");
    expect(say(s, "repeat")).toBe("Signal midshipman: She has made no signal, sir.");
    expect(say(s, "ask her to repeat it")).toBe("Signal midshipman: She has made no signal, sir.");
    expect(say(s, "recall the cutter")).toBe("First lieutenant: Recall the cutter, aye aye, sir. Her pendant over the weft, at the main.");
    expect(say(s, "Call the cutter back.")).toBe("First lieutenant: The recall's flying, sir: she has not answered it yet.");
    expect(say(s, "status")).toMatch(/The cutter is away, standing on her course; the recall is flying\./);
    say(s, "wait 2");
    expect(say(s, "Call the cutter back.")).toBe("First lieutenant: She's on her way back to us already, sir.");
    expect(say(s, "status")).toMatch(/The cutter is returning\./);
    let heard = "";
    for (let i = 0; i < 6 && !/alongside, sir/.test(heard); i++) heard = say(s, "wait 5");
    expect(heard).toMatch(/The cutter's alongside, sir, on her boat rope\./);
    expect(say(s, "hoist in the cutter")).toMatch(/^First lieutenant: Hoist in the cutter, aye aye, sir\./);
  });

  it("recalled while she is still making sail alongside, she stays", () => {
    const s = lyingTo();
    say(s, "hoist out the cutter");
    say(s, "wait 9");
    say(s, "away the cutter");
    expect(say(s, "recall the cutter")).toBe("First lieutenant: The cutter's to lie alongside, aye aye, sir.");
    expect(say(s, "status")).toMatch(/The cutter lies alongside under our lee, manned\./);
  });

  it("hoists her in again", () => {
    const s = lyingTo();
    expect(say(s, "hoist in the cutter")).toBe("First lieutenant: The cutter's on the booms, sir.");
    say(s, "out cutter");
    say(s, "wait 9");
    expect(say(s, "hoist in the cutter")).toBe("First lieutenant: Hoist in the cutter, aye aye, sir. She'll be on the booms in four minutes.");
    expect(say(s, "wait 5")).toMatch(/The cutter's stowed, sir\./);
    expect(say(s, "status")).not.toMatch(/cutter/);
  });

  it("warns as the order is given that with way on she may be stove, and asks first (T147 fault 5)", () => {
    const s = game(); // under topsails
    ours(s.clock.world).ship.u = 2.6; // five knots
    expect(say(s, "hoist out the cutter")).toBe(
      "First lieutenant: Hoist out the cutter, aye aye, sir. She'll be in the water and manned in eleven minutes.\nMaster: We've five knots of way on, sir: lowered now, the cutter may be stove against the side as she takes the water. Shall I heave to, wait, or lower her now?");
  });

  describe("the ship's way and the boat (recovering-the-boat.md)", () => {
    /** The cutter away on her course, the frigate lying to. */
    const cutterAway = () => {
      const s = lyingTo();
      say(s, "hoist out the cutter");
      say(s, "wait 9");
      say(s, "away the cutter");
      say(s, "wait 3");
      return s;
    };
    const RECALL = "First lieutenant: Recall the cutter, aye aye, sir. Her pendant over the weft, at the main.";
    /** Under topsails, with four knots of way on her. */
    const underWay = (s: Session) => {
      say(s, "make sail topsails");
      say(s, "wait 6");
      ours(s.clock.world).ship.u = 4 * 0.5144;
    };

    it("recalled with more than two knots of way on the ship, the master says she will not come alongside and offers to heave to; yes heaves to", () => {
      const s = cutterAway(), world = s.clock.world;
      underWay(s);
      const said = say(s, "recall the cutter");
      expect(said).toMatch(new RegExp(`^${RECALL}\nMaster: We've \\w+( and a \\w+)? knots of way on, sir: the cutter will not come alongside with more than two\\. Shall we heave to, sir\\?$`));
      expect(world.officers.inquiry).toMatchObject({ kind: "way-on-for-boat", role: "master", proposal: { kind: "heave-to" } });
      expect(say(s, "yes")).toMatch(/^Master: Heave to, aye aye, sir\./);
      expect(ours(world).crew.manoeuvre?.kind).toBe("heave-to");
      expect(world.officers.inquiry).toBeNull();
    });

    it("the question is not asked of a ship lying to, nor of one heaving to; and it goes when the way comes off her", () => {
      const lying = cutterAway();
      expect(say(lying, "recall the cutter")).toBe(RECALL);
      expect(lying.clock.world.officers.inquiry).toBeNull();

      const heaving = cutterAway();
      underWay(heaving);
      say(heaving, "heave to");
      expect(say(heaving, "recall the cutter")).toBe(RECALL);
      expect(heaving.clock.world.officers.inquiry).toBeNull();

      const s = cutterAway();
      underWay(s);
      expect(say(s, "recall the cutter")).toMatch(/Shall we heave to, sir\?$/);
      say(s, "heave to"); // the captain's own order answers it
      expect(s.clock.world.officers.inquiry).toBeNull();
    });

    it("recalled while the master keeps station on her, he heaves to of himself and says so", () => {
      const s = cutterAway(), world = s.clock.world;
      say(s, "keep station two cables astern of the cutter");
      say(s, "wait 6");
      expect(ours(world).crew.station?.target.id).toBe("first-cutter");
      const said = say(s, "recall the cutter");
      expect(said).toMatch(new RegExp(`^${RECALL}`));
      expect(said).toMatch(/\nMaster: I'll heave to for her here, sir\. I leave off keeping station on the cutter: you have the ship, sir\.$/);
      expect(said).not.toMatch(/Shall we heave to/);
      expect(ours(world).crew.manoeuvre?.kind).toBe("heave-to");
      expect(ours(world).crew.station).toBeNull();
      expect(world.officers.inquiry).toBeNull();
    });

    /** The cutter alongside on her boat rope, and the ship given some way. */
    const alongsideWithWay = (kn: number) => {
      const s = lyingTo();
      say(s, "hoist out the cutter");
      say(s, "wait 9");
      ours(s.clock.world).ship.u = kn * 0.5144;
      return s;
    };
    const ASK = "First lieutenant: Hoist in the cutter, aye aye, sir. She'll be on the booms in four minutes. We've two and a half knots of way on, sir: she may be stove against the side as we hook on. Shall I wait until the way is off her?";

    it("ordered in with more than a knot and a half of way on, the first lieutenant asks whether to wait; yes, and the hands hook on when the way is off", () => {
      const s = alongsideWithWay(2.5), world = s.clock.world;
      expect(say(s, "hoist in the cutter")).toBe(ASK);
      expect(world.officers.inquiry).toMatchObject({ kind: "hook-on-with-way", role: "first-lieutenant" });
      expect(ours(world).boats.work).toMatchObject({ kind: "hoist-in", hookOn: "way-off" }); // the tackles are got ready meanwhile, and he waits unless told not to
      expect(say(s, "yes")).toBe("First lieutenant: Aye aye, sir: we'll hook on when the way is off her.");
      expect(ours(world).boats.work).toMatchObject({ hookOn: "way-off" });
      expect(world.officers.inquiry).toBeNull();
      let heard = "";
      for (let i = 0; i < 8 && !/stowed/.test(heard); i++) heard += say(s, "wait 2");
      expect(heard).toMatch(/The cutter's stowed, sir\./);
      expect(heard).not.toMatch(/stove/);
    });

    it("no, and they hook on at once", () => {
      const s = alongsideWithWay(2.5), world = s.clock.world;
      expect(say(s, "hoist in the cutter")).toBe(ASK);
      expect(say(s, "no")).toBe("First lieutenant: Hook on at once, aye aye, sir.");
      expect(ours(world).boats.work).toMatchObject({ hookOn: "now" });
      expect(world.officers.inquiry).toBeNull();
    });

    it("held at the tackles with way still on, he says so once; the question goes when she is hooked on", () => {
      const s = alongsideWithWay(2.5), world = s.clock.world;
      say(s, "hoist in the cutter");
      let heard = "";
      for (let i = 0; i < 6; i++) { ours(world).ship.u = 2.5 * 0.5144; heard += say(s, "wait 0.5") + "\n"; }
      expect(heard.match(/The tackles are overhauled, sir: we'll hook on the cutter when the way is off her\./g)).toHaveLength(1);
      expect(ours(world).boats.work).toMatchObject({ kind: "hoist-in", step: 0 });
      for (let i = 0; i < 40 && ours(world).boats.work?.step === 0; i++) say(s, "wait 0.5"); // under bare poles the way comes off slowly
      expect(ours(world).boats.work?.step ?? 9).toBeGreaterThan(0);
      expect(world.officers.inquiry).toBeNull();
    });

    it("with a knot and a quarter on, as a frigate hove to may have, nothing is asked", () => {
      const s = alongsideWithWay(1.25);
      expect(say(s, "hoist in the cutter")).toBe("First lieutenant: Hoist in the cutter, aye aye, sir. She'll be on the booms in four minutes.");
      expect(s.clock.world.officers.inquiry).toBeNull();
    });
  });

  describe("lay all aback: the quick stop (laying-aback.md, L4)", () => {
    /** Under topsails in force 4, settled on a course `off` degrees from the wind. */
    const under = (off: number, windKn = 13, preset = "topsails") => {
      const s = createSession(frigateAtSea({ heading: off, windKn, preset, speedKn: 5 }));
      say(s, `steer ${off}`);
      say(s, "wait 4");
      return s;
    };
    const kn = (s: ReturnType<typeof under>) => toKnots(ours(s.clock.world).ship.u);
    const modes = (s: ReturnType<typeof under>) => Object.fromEntries(TRIM_GROUPS.map((g) => [g, ours(s.clock.world).ship.trim[g].mode]));

    it("close-hauled: the after yards aback and the rest spilled; when the way is off her every sail is left spilled, and he says so", () => {
      const s = under(62), from = kn(s);
      expect(from).toBeGreaterThan(3);
      expect(say(s, "lay all aback")).toBe("Master: Lay all aback, aye aye, sir. Main and mizzen topsails aback, and spill the rest!");
      expect(modes(s)).toEqual({ fore: "luff", main: "aback", mizzen: "aback", head: "luff", stay: "luff", spanker: "luff" });
      const heard = say(s, "wait 2");
      expect(heard).toMatch(/The way is off her, sir: every sail spilled\./);
      expect(heard.match(/The way is off her/g)).toHaveLength(1);
      expect(modes(s)).toEqual({ fore: "luff", main: "luff", mizzen: "luff", head: "luff", stay: "luff", spanker: "luff" });
      // She is left lying with nothing drawing: no way gathered, ahead or astern.
      say(s, "wait 3");
      expect(Math.abs(kn(s))).toBeLessThan(1);
      expect(say(s, "fill the sails")).toMatch(/^Master: Fill the sails, aye aye, sir\./);
      expect(modes(s).main).toBe("auto");
    });

    it("stops her in half the time of spilling the sails", () => {
      const under2 = (order: string) => {
        const s = under(62);
        say(s, order);
        let t = 0;
        while (kn(s) > 2 && t < 300) { say(s, "wait 0.1"); t += 6; }
        return t;
      };
      const aback = under2("lay all aback"), spilled = under2("spill the sails");
      expect(aback).toBeLessThanOrEqual(48);
      expect(aback).toBeLessThanOrEqual(spilled * 0.6);
    });

    it("\"stop her\" is the same order; said again while it is doing, it is doing already", () => {
      const s = under(62);
      expect(say(s, "stop her")).toMatch(/^Master: Lay all aback, aye aye, sir\./);
      expect(say(s, "all aback")).toBe("Master: She is laid aback already, sir.");
    });

    it("with the wind on the quarter nothing will lie aback: the master offers to round to, and heaves to on a yes", () => {
      const s = under(150), world = s.clock.world, before = modes(s);
      expect(say(s, "lay all aback")).toBe("Master: Nothing will lie aback with the wind abaft the beam, sir: to check her way we must shorten sail, or come to the wind. Shall I round to?");
      expect(world.officers.inquiry).toMatchObject({ kind: "nothing-aback", role: "master", proposal: { kind: "heave-to" } });
      expect(modes(s)).toEqual(before);
      expect(say(s, "yes")).toMatch(/heave to|Heave to/);
      expect(ours(world).crew.manoeuvre?.kind).toBe("heave-to");
    });

    it("with the wind on the quarter a yard ordered aback would do nothing: no yard is braced, and the master says so, advises shortening sail or coming to the wind, and offers to round to", () => {
      for (const order of ["back the main topsail", "back the main and mizzen topsails", "back the main topsail at once"]) {
        const s = under(150), world = s.clock.world, before = modes(s);
        expect(say(s, order), order).toBe("Master: Nothing will lie aback with the wind abaft the beam, sir: to check her way we must shorten sail, or come to the wind. Shall I round to?");
        expect(world.officers.inquiry).toMatchObject({ kind: "nothing-aback", role: "master", proposal: { kind: "heave-to" } });
        expect(modes(s), order).toEqual(before);
      }
    });

    it("the same with the officers told to hold their peace: the yard is not braced, and the answer says why", () => {
      const s = under(150), before = modes(s);
      s.clock.world.officers.enabled = false;
      expect(say(s, "back the main topsail")).toBe("Master: Nothing will lie aback with the wind abaft the beam, sir: to check her way we must shorten sail, or come to the wind.");
      expect(modes(s)).toEqual(before);
    });

    it("a point abaft the beam a yard still comes aback: the order is carried out", () => {
      const s = under(95);
      expect(say(s, "back the main topsail")).toMatch(/^Master: Back the main topsail, aye aye, sir\./);
      expect(ours(s.clock.world).ship.trim.main.mode).toBe("aback");
    });

    it("in force 5 under plain sail the topgallants come in first: the rest is spilled meanwhile, and he asks", () => {
      const s = under(62, 19, "plain sail"), world = s.clock.world, me = ours(world);
      expect(say(s, "lay all aback")).toBe(
        "Master: Lay all aback, aye aye, sir. Main and mizzen topsails aback, and spill the rest!\n"
        + "Master: The topgallant masts will not stand it aback in this, sir. Shall I take in the topgallants first?");
      expect(modes(s)).toEqual({ fore: "luff", main: "luff", mizzen: "luff", head: "luff", stay: "luff", spanker: "luff" });
      expect(world.officers.inquiry).toMatchObject({ kind: "aback-strain", proposal: { kind: "back-sails", when: "sail-in" } });
      const heard = say(s, "wait 3");
      expect(heard).toMatch(/The way is off her, sir: every sail spilled\./);
      expect(me.ship.sails["main-topgallant"]!.stage).not.toBe("set");
      expect(heard).not.toMatch(/carried away/);
    });

    it("\"at once\" backs them with everything set, and asks nothing", () => {
      const s = under(62, 19, "plain sail"), world = s.clock.world, me = ours(world);
      expect(say(s, "lay all aback at once")).toBe("Master: Lay all aback at once, aye aye, sir. Main and mizzen topsails aback, and spill the rest!");
      expect(modes(s)).toMatchObject({ main: "aback", mizzen: "aback" });
      expect(me.ship.sails["main-topgallant"]!.stage).toBe("set");
      expect(world.officers.inquiry).toBeNull();
    });

    it("with a mark close ahead there is no time to shorten sail: the master backs at once of himself, and says so", () => {
      const s = under(62, 19, "plain sail"), world = s.clock.world, me = ours(world);
      // A buoy 150 m off on her track over the ground (her leeway allowed for).
      const h = (me.ship.heading * Math.PI) / 180, { u, v } = me.ship, speed = Math.hypot(u, v);
      const east = (u * Math.sin(h) + v * Math.cos(h)) / speed, north = (u * Math.cos(h) - v * Math.sin(h)) / speed;
      world.objects.push(createObject("can", { id: "c1", name: "No. 1", x: me.ship.x + 150 * east, y: me.ship.y + 150 * north }));
      expect(say(s, "lay all aback")).toBe("Master: Lay all aback, aye aye, sir. Main and mizzen topsails aback, and spill the rest!\nMaster: No time to shorten sail, sir: all aback as she is!");
      expect(modes(s)).toMatchObject({ main: "aback", mizzen: "aback" });
      expect(me.ship.sails["main-topgallant"]!.stage).toBe("set");
      expect(world.officers.inquiry).toBeNull();
    });
  });

  describe("more than one mast backed at a word (laying-aback.md, L4)", () => {
    const under = (windKn = 13, preset = "topsails") => createSession(frigateAtSea({ heading: 60, windKn, preset, speedKn: 5 }));

    it("back the main and mizzen topsails", () => {
      const s = under(), me = ours(s.clock.world);
      expect(say(s, "back the main and mizzen topsails")).toBe("Master: Back the main and mizzen topsails, aye aye, sir.");
      expect(me.ship.trim.main.mode).toBe("aback");
      expect(me.ship.trim.mizzen.mode).toBe("aback");
      expect(me.ship.trim.fore.mode).toBe("auto");
      expect(say(s, "back the topsails")).toBe("Master: The main and mizzen topsails are aback already, sir.");
      expect(say(s, "fill the sails")).toMatch(/^Master: Fill /);
    });

    it("back the main yard, or the mainsail: the main topsail aback with the mainsail hauled up", () => {
      for (const line of ["back the main yard", "back the mainsail"]) {
        const s = createSession(frigateAtSea({ heading: 60, windKn: 13, speedKn: 5 })), me = ours(s.clock.world);
        expect(say(s, line), line).toBe("Master: Back the main topsail, aye aye, sir.");
        say(s, "wait 1.5");
        expect(me.ship.trim.main.mode, line).toBe("aback");
        expect(me.ship.sails["main-course"]!.stage, line).not.toBe("set");
      }
    });

    it("at once: backed with everything set, the master asked nothing", () => {
      const s = createSession(frigateAtSea({ heading: 60, windKn: 19, preset: "plain sail", speedKn: 6 })), me = ours(s.clock.world);
      expect(say(s, "back the main topsail at once")).toBe("Master: Back the main topsail at once, aye aye, sir.");
      expect(me.ship.trim.main.mode).toBe("aback");
      expect(me.ship.sails["main-topgallant"]!.stage).toBe("set");
      expect(s.clock.world.officers.inquiry).toBeNull();
    });
  });

  describe("laying a mast aback in too much wind (laying-aback.md, L2)", () => {
    /** Close-hauled under plain sail with six knots on. */
    const pressed = (windKn: number, preset = "plain sail") => {
      const s = createSession(frigateAtSea({ heading: 60, windKn, preset, speedKn: 6 }));
      return s;
    };
    const ASK = "Master: Back the main topsail, aye aye, sir.\nMaster: The main topgallant mast will not stand it aback in this, sir. Shall I take in the main topgallant first?";

    it("in force 5 with the topgallants set, the master takes in the topgallant first, and asks; with no answer the yard is backed when it is in", () => {
      const s = pressed(19), world = s.clock.world, me = ours(world);
      expect(say(s, "back the main topsail")).toBe(ASK);
      expect(me.ship.trim.main.mode).not.toBe("aback");
      expect(world.officers.inquiry).toMatchObject({ kind: "aback-strain", role: "master", proposal: { kind: "back-sails", when: "sail-in" } });
      const heard = say(s, "wait 1.5");
      expect(heard).toMatch(/The main topsail is aback, sir\./);
      expect(me.ship.trim.main.mode).toBe("aback");
      expect(me.ship.sails["main-topgallant"]!.stage).not.toBe("set");
      expect(me.ship.sails["main-course"]!.stage).not.toBe("set");
      expect(me.ship.sails["fore-topgallant"]!.stage).toBe("set");
      expect(world.officers.inquiry).toBeNull();
    });

    it("yes is the same; no backs it at once, and the mast takes its chance", () => {
      const yes = pressed(19);
      say(yes, "back the main topsail");
      expect(say(yes, "yes")).toBe("Master: Aye aye, sir: the main topgallant first.");
      expect(ours(yes.clock.world).ship.trim.main.mode).not.toBe("aback");

      const no = pressed(19);
      say(no, "back the main topsail");
      expect(say(no, "no")).toBe("Master: Aback at once, aye aye, sir.");
      expect(ours(no.clock.world).ship.trim.main.mode).toBe("aback");
      expect(no.clock.world.officers.inquiry).toBeNull();
    });

    it("in force 4 nothing is asked: the yard is backed and the mainsail hauled up", () => {
      const s = pressed(13), me = ours(s.clock.world);
      expect(say(s, "back the main topsail")).toBe("Master: Back the main topsail, aye aye, sir.");
      expect(me.ship.trim.main.mode).toBe("aback");
      expect(s.clock.world.officers.inquiry).toBeNull();
      say(s, "wait 1.5");
      expect(me.ship.sails["main-course"]!.stage).not.toBe("set");
      expect(me.ship.sails["main-topgallant"]!.stage).toBe("set");
    });

    it("where the topmast will not stand even the topsail, he shivers it and asks; no backs it", () => {
      const s = pressed(27, "topsails"), me = ours(s.clock.world);
      expect(say(s, "back the main topsail")).toBe(
        "Master: Back the main topsail, aye aye, sir.\nMaster: The main topmast will not stand her topsail aback in this, sir. Shall I shiver it instead?");
      expect(me.ship.trim.main.mode).toBe("luff");
      expect(say(s, "no")).toBe("Master: Aback at once, aye aye, sir.");
      expect(me.ship.trim.main.mode).toBe("aback");
    });

    it("filling the sail while he waits gives it up", () => {
      const s = pressed(19), world = s.clock.world, me = ours(world);
      say(s, "back the main topsail");
      expect(say(s, "fill the main topsail")).toBe("Master: Fill the main topsail, aye aye, sir.");
      say(s, "wait 1.5");
      expect(world.officers.inquiry).toBeNull();
      expect(me.ship.trim.main.mode).toBe("auto");
    });
  });

  it("will not hoist a boat out in force 7, nor one that is not in use", () => {
    const s = createSession(frigateAtSea({ heading: 90, windKn: 30, preset: "close-reefed topsails" }));
    expect(say(s, "hoist out the cutter")).toBe("First lieutenant: It's blowing too hard to hoist a boat, sir: I'd not answer for her.");
    // The launch is in use since anchoring.md, Decided here 23; the barge is not.
    expect(say(lyingTo(), "hoist out the barge")).toBe("First lieutenant: Only the launch, the cutter and the jolly boat are in use, sir.");
  });

  it("knows the order by other words", () => {
    for (const line of ["hoist out the cutter", "hoist the cutter out", "out cutter", "hoist out the first cutter", "get the cutter out", "lower the cutter"]) {
      expect(say(lyingTo(), line), line).toMatch(/^First lieutenant: Hoist out the cutter, aye aye, sir\./);
    }
    for (const line of ["hoist in the cutter", "hoist the cutter in", "in cutter", "get the cutter in", "hoist in the first cutter"]) {
      expect(say(lyingTo(), line), line).toBe("First lieutenant: The cutter's on the booms, sir.");
    }
  });
});
