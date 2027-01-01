/**
 * Two boats readied in one order (the user's UAT, 2026-12-29: "ready the cutter and jolly boat", in the pilot's channel, under way at four knots. The
 * two orders were read, and the second refused: "The hands are at the tackles already, sir."). A boat ordered cleared away while the hands are at
 * another waits her turn, and every other order about a boat that waits finds her waiting. Played through the REPL as the player types it.
 */
import { describe, expect, it } from "vitest";
import { readyBoatsAnswer } from "../../src/cli/deck.ts";
import { startLevel } from "../../src/cli/game.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { launchNow } from "../../src/orders/anchors.ts";
import { officerOf } from "../../src/orders/boat-officer.ts";
import { clearAway } from "../../src/orders/boats.ts";
import { partyMen, partyOf } from "../../src/orders/parties.ts";
import { createWorld, ours, type World } from "../../src/orders/world.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { knownLevel } from "../support/briefed.ts";
import { F5_WEATHERLINESS, frigateAtSea, sail } from "../orders/support.ts";

const CUTTER = "first-cutter", JOLLY = "jolly-boat";
const say = (s: Session, line: string) => execute(s, line).join("\n");
const world = (s: Session) => s.clock.world;
const boats = (s: Session) => ours(world(s)).boats;
const stage = (s: Session, id: string) => boats(s).boats[id]!.stage;
/** The sloop of the user's play, her boats at the davits, with four knots of way on. */
const sloopWorld = (speedKn = 4) => createWorld({ cls: ALBATROSS, name: "Pelican", preset: speedKn ? "topsails" : "bare poles", heading: 270, speedKn, wind: { from: 0, kn: 8.5 }, seed: 1, weatherliness: F5_WEATHERLINESS });
const sloop = (speedKn = 4) => createSession(sloopWorld(speedKn));
/** A frigate hove to, her boats on the booms: three minutes to clear one away. */
const frigate = () => createSession(frigateAtSea({ preset: "bare poles", heading: 0, windKn: 8.5, speedKn: 0 }));
const crew = (s: Session, id: string) => partyMen(partyOf(ours(world(s)), `boat:${id}`));
const until = (s: Session, done: (w: World) => boolean, seconds: number) => { sail(world(s), seconds, () => done(world(s))); expect(done(world(s))).toBe(true); };

describe("two boats readied in one order", () => {
  it("the user's words: the cutter, and the jolly boat after her, both cleared away with their crews at the side", () => {
    const s = sloop(), said = say(s, "ready the cutter and jolly boat");
    expect(said).toMatch(/Clear away the cutter, aye aye, sir\. She'll be ready to hoist out in one minute/);
    expect(said).toContain("The jolly boat after her, aye aye, sir: she'll be ready to hoist out in one minute, her crew mustered and armed, and the master's mate to command her.");
    expect(said).not.toMatch(/tackles/);
    expect(say(s, "status")).toMatch(/Clearing away the cutter, one minute more; the jolly boat after her/);
    const told = `${say(s, "wait 3")}\n${say(s, "wait 3")}`; // the clock stops at each report
    expect(told).toMatch(/The cutter's cleared away, sir, her crew mustered and armed, Mr Lisle to command\./);
    expect(told).toMatch(/The jolly boat's cleared away, sir, her crew mustered and armed, the master's mate to command\./);
    expect([stage(s, CUTTER), stage(s, JOLLY)]).toEqual(["cleared away", "cleared away"]);
    expect([crew(s, CUTTER), crew(s, JOLLY)]).toEqual([10, 5]);
    expect(say(s, "status")).toMatch(/The cutter and the jolly boat are cleared away, ready to hoist out, their crews mustered at the side/);
  });

  it("in the other order, the cutter waits", () => {
    const s = sloop(), said = say(s, "ready the jolly boat and cutter");
    expect(said).toMatch(/Clear away the jolly boat, aye aye, sir\./);
    expect(said).toMatch(/The cutter after her, aye aye, sir: she'll be ready to hoist out in one minute, her crew mustered and armed, and Mr Lisle to command her\./);
    sail(world(s), 120);
    expect([stage(s, CUTTER), stage(s, JOLLY)]).toEqual(["cleared away", "cleared away"]);
  });

  it.each(["clear away both boats", "ready the boats", "get both boats ready", "ready both boats", "make the boats ready", "prepare both boats", "have the boats cleared away"])("%s", (line) => {
    for (const s of [sloop(), startSession("first-command"), startSession("pilots-channel")]) {
      const said = say(s, line);
      expect(said).toMatch(/Clear away the cutter, aye aye, sir\./);
      expect(said).toMatch(/The jolly boat after her, aye aye, sir/);
    }
  }, 60_000);

  it("ordered some time after the first, he names the boat she waits for", () => {
    const s = frigate();
    say(s, "ready the cutter"); say(s, "wait 1");
    expect(say(s, "ready the jolly boat")).toMatch(/The jolly boat after the cutter, aye aye, sir: she'll be ready to hoist out in five minutes/);
  });

  it("asked for twice, she is next, and is cleared away once", () => {
    const s = frigate();
    say(s, "ready the cutter and jolly boat");
    expect(say(s, "ready the jolly boat")).toBe("First lieutenant: The jolly boat's next, sir, as soon as the hands have done with the cutter.");
    expect(boats(s).next).toMatchObject({ boat: JOLLY, clear: true });
    expect(say(s, "ready the cutter")).toBe("First lieutenant: They're clearing her away now, sir.");
  });

  it("the cutter being hoisted out, the jolly boat is cleared away when she is manned", () => {
    const s = frigate();
    say(s, "hoist out the cutter");
    expect(say(s, "ready the jolly boat")).toMatch(/The jolly boat after her, aye aye, sir: she'll be ready to hoist out in eleven minutes/);
    expect(say(s, "status")).toMatch(/Hoisting out the cutter: .* more; the jolly boat to be cleared away after her/);
    until(s, () => stage(s, JOLLY) === "cleared away", 900);
    expect(stage(s, CUTTER)).toBe("afloat");
  });

  it("at quarters, her crew are told off as her turn comes, and what they cost the guns is said then", () => {
    const s = frigate();
    say(s, "beat to quarters"); say(s, "wait 8");
    say(s, "ready the cutter and launch");
    expect(crew(s, "launch")).toBe(0);
    const told = [1, 2, 3, 4].map(() => say(s, "wait 1")).join("\n");
    expect(crew(s, "launch")).toBe(17);
    expect(told).toMatch(/The launch's crew are mustering, sir, [\w-]+ of them from the after guns' crews\./);
  });
});

describe("hoisted out with one being cleared away and the other waiting", () => {
  it("the cutter: she goes on from where the clearing has got to, and the jolly boat still waits", () => {
    const s = frigate();
    say(s, "ready the cutter and jolly boat"); sail(world(s), 100);
    expect(say(s, "hoist out the cutter")).toMatch(/Hoist out the cutter, aye aye, sir\. She'll be in the water and manned in five minutes\./);
    expect(boats(s).work).toMatchObject({ boat: CUTTER, kind: "hoist-out", step: 0 });
    expect(boats(s).next).toMatchObject({ boat: JOLLY, clear: true });
    until(s, () => stage(s, CUTTER) === "afloat" && stage(s, JOLLY) === "cleared away", 900);
  });

  it("the jolly boat: she waits to be hoisted out, and is not refused", () => {
    const s = sloop(0);
    say(s, "ready the cutter and jolly boat");
    expect(say(s, "hoist out the jolly boat")).toMatch(/The jolly boat after her, aye aye, sir: she'll be in the water and manned in four minutes\./);
    until(s, () => stage(s, JOLLY) === "afloat", 600);
    expect(stage(s, CUTTER)).toBe("cleared away");
  });

  it("both boats, in the pilot's channel: the jolly boat towed astern and the cutter out", () => {
    const s = startSession("pilots-channel");
    say(s, "ready the cutter and jolly boat");
    const said = say(s, "hoist out both boats");
    expect(said).not.toMatch(/tackles/);
    expect(said).toMatch(/The jolly boat after her, aye aye, sir: she'll be veered astern of the cutter/);
    expect(said).toMatch(/Hoist out the cutter, aye aye, sir\./);
    expect(boats(s).next).toMatchObject({ boat: JOLLY, tow: true });
  });

  it("both, hove to: both come into the water", () => {
    const s = sloop(0);
    say(s, "ready the cutter and jolly boat");
    say(s, "hoist out the cutter and tow her astern"); say(s, "tow the jolly boat");
    until(s, (w) => [CUTTER, JOLLY].every((id) => officerOf(w, id)?.duty === "in-tow"), 900);
  });

  it("waiting to be hoisted out and ordered towed, she is to be towed; ordered out again, she is next", () => {
    const s = sloop(0);
    say(s, "hoist out the cutter"); say(s, "hoist out the jolly boat");
    expect(say(s, "hoist out the jolly boat")).toBe("First lieutenant: The jolly boat's next, sir, as soon as the hands have done with the cutter.");
    expect(say(s, "ready the jolly boat")).toBe("First lieutenant: The jolly boat's to be hoisted out, sir, as soon as the hands have done with the cutter.");
    expect(say(s, "tow the jolly boat")).toMatch(/The jolly boat after her, aye aye, sir: she'll be veered astern/);
    expect(boats(s).next).toMatchObject({ boat: JOLLY, tow: true });
  });
});

describe("stopped with her waiting", () => {
  it("belay that, after the one order for both: neither is cleared away", () => {
    const s = sloop();
    say(s, "ready the cutter and jolly boat");
    expect(say(s, "belay that")).toBe("First lieutenant: Belay clearing away the cutter and the jolly boat, aye aye, sir. The cutter will be griped down again, and the jolly boat left as she is.");
    sail(world(s), 200);
    expect([stage(s, CUTTER), stage(s, JOLLY)]).toEqual(["stowed", "stowed"]);
    expect([crew(s, CUTTER), crew(s, JOLLY)]).toEqual([0, 0]);
  });

  it("the boat hoisted out and the other waiting to be cleared away: he names each for what it is", () => {
    const s = frigate();
    say(s, "hoist out the cutter"); say(s, "ready the jolly boat");
    expect(say(s, "belay the boats")).toMatch(/Belay hoisting out the cutter and clearing away the jolly boat, aye aye, sir\./);
  });

  it("secure the jolly boat: she is left as she is, and the cutter goes on", () => {
    const s = sloop();
    say(s, "ready the cutter and jolly boat");
    expect(say(s, "secure the jolly boat")).toBe("First lieutenant: Leave the jolly boat as she is, aye aye, sir.");
    sail(world(s), 200);
    expect([stage(s, CUTTER), stage(s, JOLLY)]).toEqual(["cleared away", "stowed"]);
  });

  it("secure the cutter: the jolly boat's turn comes at once", () => {
    const s = frigate();
    say(s, "ready the cutter and jolly boat");
    expect(say(s, "secure the cutter")).toMatch(/Secure the cutter, aye aye, sir/);
    sail(world(s), 200);
    expect([stage(s, CUTTER), stage(s, JOLLY)]).toEqual(["stowed", "cleared away"]);
    expect([crew(s, CUTTER), crew(s, JOLLY)]).toEqual([0, 5]);
  });

  it("secure the cutter and hoist out the jolly boat in one breath: she is hoisted out, once", () => {
    const s = sloop(0);
    say(s, "ready the cutter and jolly boat"); say(s, "secure the cutter"); say(s, "hoist out the jolly boat");
    expect(boats(s).next ?? null).toBeNull();
    expect(say(s, "wait 6")).not.toMatch(/can't be/);
    expect(stage(s, JOLLY)).toBe("afloat");
  });

  it("secure both boats: each stood down again", () => {
    const s = sloop();
    say(s, "ready both boats"); sail(world(s), 120);
    const said = say(s, "secure both boats");
    expect(said).toMatch(/Secure the cutter, aye aye, sir/); expect(said).toMatch(/Secure the jolly boat, aye aye, sir/);
    expect([stage(s, CUTTER), stage(s, JOLLY)]).toEqual(["stowed", "stowed"]);
  });
});

describe("other orders that wait their turn at the tackles", () => {
  it("hoist in the cutter, alongside, while the jolly boat is cleared away: as soon as the hands have done with her", () => {
    const s = frigate();
    say(s, "hoist out the cutter"); until(s, () => stage(s, CUTTER) === "afloat", 900);
    say(s, "ready the jolly boat");
    expect(say(s, "hoist in the cutter")).toBe("First lieutenant: Hoist in the cutter, aye aye, sir, as soon as the hands have done with the jolly boat.");
    until(s, () => stage(s, CUTTER) === "stowed" && stage(s, JOLLY) === "cleared away", 900);
  });

  it("hoist in the cutter while she is being cleared away: she is aboard", () => {
    const s = frigate();
    say(s, "ready the cutter");
    expect(say(s, "hoist in the cutter")).toBe("First lieutenant: The cutter's on the booms, sir.");
  });

  it("being hoisted out and ordered cleared away: he says what she is about", () => {
    const s = frigate();
    say(s, "hoist out the cutter");
    expect(say(s, "ready the cutter")).toBe("First lieutenant: We're hoisting her out now, sir.");
  });

  it("the passengers to be landed with the cutter cleared away, or waiting for it: she is hoisted out for them", () => {
    for (const line of ["ready the cutter", "ready the jolly boat and cutter"]) {
      const s = startSession("landing");
      world(s).lanterns![0]!.answered = world(s).t;
      say(s, line);
      expect(say(s, "land the passengers at the cove"), line).toMatch(/I'll hoist out the cutter/);
      expect(boats(s).landAfter, line).toMatchObject([{ boat: CUTTER }]);
    }
  }, 60_000);

  it("a prize to be taken, the jolly boat being cleared away and the cutter after her: the cutter is hoisted out in her turn, and goes", () => {
    const s = startSession("first-command");
    world(s).convoy!.vessels.find((x) => x.id === "marie-jeanne")!.state = "struck";
    say(s, "hoist our colours"); say(s, "ready the jolly boat and cutter");
    expect(say(s, "send the cutter to take possession of the Marie-Jeanne")).toMatch(/Hoist out the cutter, aye aye, sir\. She'll be in the water and manned in \w+ minutes, and Mr Lisle will take her to /);
    expect(boats(s)).toMatchObject({ sendTo: { boat: CUTTER, vessel: "marie-jeanne" }, next: { boat: CUTTER } });
    expect(boats(s).next!.clear).toBeUndefined();
    // A second prize ordered while she waits: she goes on to that one after.
    world(s).convoy!.vessels.find((x) => x.id === "deux-freres")!.state = "struck";
    say(s, "send the cutter to take possession of the Deux Frères");
    expect(boats(s).sendTo).toEqual({ boat: CUTTER, vessel: "marie-jeanne", then: ["deux-freres"] });
  });

  it.each([["ready the cutter and jolly boat", CUTTER], ["ready the jolly boat and cutter", JOLLY]])("a yes to having both boats out, after '%s': both go on from where they are", (line, first) => {
    const s = startSession("pilots-channel");
    say(s, line);
    const said = readyBoatsAnswer(world(s)).join("\n");
    expect(said).toMatch(first === CUTTER ? /The cutter first, .* and the jolly boat after her/ : /The jolly boat first, .* and the cutter alongside after her/);
    expect(boats(s).work).toMatchObject({ boat: first, kind: "hoist-out" });
    expect(boats(s).next).toMatchObject(first === CUTTER ? { boat: JOLLY, tow: true } : { boat: CUTTER });
  });

  it("the launch wanted for an anchor, being cleared away or waiting for it: she is free for it", () => {
    for (const line of ["ready the launch and cutter", "ready the cutter and launch"]) {
      const s = sloop(0);
      say(s, line);
      expect(launchNow(world(s), ours(world(s))), line).toBe("free");
    }
    const s = sloop(0);
    say(s, "ready the cutter and jolly boat");
    expect(launchNow(world(s), ours(world(s)))).toBe("boats busy");
  });
});

describe("kept in a game", () => {
  it("the world written out and read back, she still waits, and has her turn", () => {
    const w = sloopWorld();
    clearAway(w); execute(createSession(w), "ready the jolly boat");
    expect(JSON.parse(JSON.stringify(ours(w).boats)).next).toEqual({ boat: JOLLY, clear: true, at: w.t });
  });

  it("played twice from the same orders, the same", () => {
    const play = () => { const s = startSession("first-command"); const said = [say(s, "ready the cutter and jolly boat"), say(s, "wait 1"), say(s, "hoist out the jolly boat"), say(s, "wait 6")]; return { said, boats: boats(s) }; };
    expect(play()).toEqual(play());
  });
});

function startSession(level: string): Session {
  const r = knownLevel(startLevel(level, { seed: 1, autoPause: "off", station: null, save: null, replay: null }));
  if ("error" in r) throw new Error(r.error);
  delete r.session.clock.world.channel?.planning;
  return r.session;
}
