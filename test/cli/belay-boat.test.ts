/**
 * T113, the user's UAT of 2026-12-19 ("This conversation is broken."): readying the cutter, then belaying it. "Ready
 * the cutter" clears her away; "belay that" is the order just given; a boat being cleared away or hoisted out can be
 * belayed, and the first lieutenant answers; a line that begins "belay" is never asked about as something else.
 * Played through the REPL as the player types it.
 */
import { describe, expect, it } from "vitest";
import { readBelay } from "../../src/cli/belay.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";
import { boatWorkInHand } from "../../src/crew/boats.ts";
import { frigateAtSea, sail } from "../orders/support.ts";

/** As the user had her: a course in hand and two and a half knots of way on. */
const underWay = () => {
  const s = createSession(frigateAtSea({ preset: "topsails", heading: 270, windKn: 8.5, speedKn: 2.5 }));
  execute(s, "steer 250");
  execute(s, "set plain sail");
  return s;
};
const hove = () => createSession(frigateAtSea({ preset: "bare poles", heading: 0, windKn: 8.5, speedKn: 0 }));

describe("the user's lines (T113)", () => {
  it("ready the cutter, belay that, belay readying the cutter", () => {
    const s = underWay();
    expect(execute(s, "ready the cutter to go in the water").join("\n")).toMatch(/^First lieutenant: Clear away the cutter, aye aye, sir\./);
    expect(execute(s, "belay that")).toEqual(["First lieutenant: Belay clearing away the cutter, aye aye, sir. She'll be griped down again."]);
    expect(ours(s.clock.world).boats.boats["first-cutter"]!.stage).toBe("stowed");
    // The course and the sail are as they were.
    expect(ours(s.clock.world).order?.spec.kind).toBe("steer");
    expect(ours(s.clock.world).sailOrder?.spec.kind).toBe("make-sail");
    expect(execute(s, "belay readying the cutter")).toEqual(["First lieutenant: The cutter's aboard, sir, on the booms."]);
  });

  it("hoisting her out, \"belay that\" is the hoisting out, whatever else is in hand", () => {
    const s = underWay();
    execute(s, "hoist out the cutter");
    expect(execute(s, "belay that")).toEqual(["First lieutenant: Belay hoisting out the cutter, aye aye, sir. She'll be left cleared away, ready to hoist out."]);
    expect(ours(s.clock.world).order?.spec.kind).toBe("steer");
    execute(s, "wait 5");
    expect(ours(s.clock.world).boats.boats["first-cutter"]!.stage).toBe("cleared away");
  });

  it("named, she is belayed whatever was given last", () => {
    for (const line of ["belay readying the cutter", "belay hoisting out the cutter", "belay the cutter", "avast lowering the boat"]) {
      const s = underWay();
      execute(s, "hoist out the cutter");
      execute(s, "steer 240");
      expect(execute(s, line), line).toEqual(["First lieutenant: Belay hoisting out the cutter, aye aye, sir. She'll be left cleared away, ready to hoist out."]);
      expect(ours(s.clock.world).order?.spec, line).toMatchObject({ kind: "steer", heading: 240 });
    }
  });

  it("in the water, the first lieutenant asks whether to hoist her in; yes, and she is hoisted in", () => {
    const s = hove();
    execute(s, "hoist out the cutter");
    sail(s.clock.world, 900, () => boatWorkInHand(ours(s.clock.world).boats)?.stage === "man the boat"); // in the water, being manned
    expect(execute(s, "belay that")).toEqual(["First lieutenant: Belay hoisting out the cutter, aye aye, sir. She's in the water, sir: shall I hoist her in?"]);
    expect(execute(s, "yes").join("\n")).toMatch(/^First lieutenant: Hoist in the cutter, aye aye, sir\./);
    expect(ours(s.clock.world).boats.work?.kind).toBe("hoist-in");
  });

  it("lying alongside, named, he asks the same; no, and she lies there", () => {
    const s = hove();
    execute(s, "hoist out the cutter");
    sail(s.clock.world, 900, () => ours(s.clock.world).boats.boats["first-cutter"]!.stage === "afloat");
    expect(execute(s, "belay the cutter")).toEqual(["First lieutenant: She's in the water, sir: shall I hoist her in?"]);
    expect(execute(s, "no")).toEqual(["First lieutenant: Very good, sir: she lies alongside."]);
    expect(ours(s.clock.world).boats.work).toBeNull();
  });
});

describe("a bare belay is the last order given, while it is in hand (T113)", () => {
  it("the last order in hand is belayed without a question", () => {
    const s = underWay();
    expect(execute(s, "belay")).toEqual(["Master: Belay the sail, aye aye, sir. The sails stay as they are."]);
    expect(ours(s.clock.world).order?.spec.kind).toBe("steer");
  });

  it("the last order no longer in hand: he asks which, naming the boat among them", () => {
    const s = underWay();
    execute(s, "hoist out the cutter");
    execute(s, "beat to quarters");
    expect(execute(s, "belay")).toEqual(["Master: Belay which, sir: the course, the sail, or hoisting out the cutter? (name one; \"the last\"; or \"all\")"]);
    expect(execute(s, "the cutter")).toEqual(["First lieutenant: Belay hoisting out the cutter, aye aye, sir. She'll be left cleared away, ready to hoist out."]);
  });
});

describe("a line that begins \"belay\" (T113)", () => {
  it("reads the boat's words", () => {
    for (const line of ["belay readying the cutter", "belay hoisting out the cutter", "belay the cutter", "avast lowering the boat", "belay the boat", "belay clearing away the jolly boat", "belay swaying out"]) {
      const boat = /jolly/.test(line) ? "jolly-boat" : /cutter/.test(line) ? "first-cutter" : undefined; // the one he names
      expect(readBelay(line), line).toEqual({ what: "boat", ...(boat ? { boat } : {}) });
    }
  });

  it("naming nothing he knows, is asked about as a belay, never as something else", () => {
    const s = underWay();
    execute(s, "beat to quarters");
    expect(execute(s, "belay the frobnicator")).toEqual(["Master: Belay which, sir: the course, or the sail? (name one; \"the last\"; or \"all\")"]);
    expect(execute(hove(), "belay the frobnicator")).toEqual(["Master: There's nothing in hand to belay, sir."]);
  });
});

describe("hoisted out again while she is being swayed back (the agent's UAT, 2026-12-19)", () => {
  it("is not 'the hands are at the tackles already': she is stopped, and goes out again from where she is", () => {
    const s = hove();
    execute(s, "hoist out the cutter");
    // On the frigate's booms: belayed as she is swayed out, she is swayed in again.
    const b = () => ours(s.clock.world).boats;
    for (let i = 0; i < 60 && (b().work?.step ?? 0) < 3; i++) sail(s.clock.world, 10);
    expect(b().work?.kind).toBe("hoist-out");
    const said = execute(s, "belay that").join("\n");
    expect(said, said).toMatch(/Belay hoisting out the cutter, aye aye, sir\. We.ll (sway her in again|lower her back|hoist her up)/);
    expect(b().work?.kind).toBe("hoist-in");
    const out = execute(s, "hoist out the cutter").join("\n");
    expect(out).not.toMatch(/at the tackles already/);
    expect(out).toMatch(/^First lieutenant: We're putting her into the water, sir: the cutter will lie alongside, manned, in [\w ]+\. She'll not be hoisted in/);
    expect(b().work?.kind).toBe("hoist-out");
    for (let i = 0; i < 120 && b().boats["first-cutter"]!.stage !== "afloat"; i++) sail(s.clock.world, 10);
    expect(b().boats["first-cutter"]!.stage).toBe("afloat");
  });
});
