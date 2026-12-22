/**
 * T158 (the user's UAT, journal 2026-12-21T04-28-56-first-command, t 4840.5 to 4853.5): sending Mr Lisle forward to
 * steady the gun crews took four lines. The order is read in one line; a question back keeps what the first line
 * said; a bare choice answers an open "Which, sir?"; and an officer away in a boat is neither offered nor sent.
 */
import { hookOnWhen } from "../../src/crew/boats.ts";
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { hoistOut } from "../../src/orders/boats.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import type { Reply } from "../../src/command/reply.ts";

function play(): Session {
  const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null }));
  if ("error" in r) throw new Error(r.error);
  return r.session;
}
const say = (s: Session, l: string, given?: Reply) => execute(s, l, given).join("\n");

/** The cutter away from the ship, Mr Lisle in her (not alongside on the boat rope). */
function cutterAway(w: World): void {
  if (!hoistOut(w).ok) throw new Error("no cutter");
  hookOnWhen(ours(w).boats, "now"); // under way, she would wait at the falls (T187, 5)
  for (let i = 0; i < 2400 && !w.ships.some((v) => v.id === "first-cutter"); i++) stepWorld(w);
  delete ours(w).boatRope;
}

describe("the order in one line (T158, 1)", () => {
  for (const line of [
    "put Mr lisle foward at the guns",
    "send Mr Lisle forward",
    "Mr Lisle to the forward guns",
    "send an officer to steady the forward guns",
    "have Mr Lisle steady the bow guns",
    "put Mr Lisle forrard at the guns",
  ]) {
    it(`"${line}": Mr Lisle to the forward guns`, () => {
      const s = play();
      expect(say(s, line)).toMatch(/Aye aye, sir: Mr Lisle to the forward guns/);
    });
  }
  it("an officer named sends him: 'have the gunner steady the after guns'", () => {
    expect(say(play(), "have the gunner steady the after guns")).toMatch(/Aye aye, sir: Mr Tilley to the after guns/);
  });
});

describe("a question back keeps what was said (T158, 2)", () => {
  it("'steady the people' after 'send men to the guns, or steady the people?' sends Mr Lisle forward, as the first line said", () => {
    const s = play();
    const asked = say(s, "put Mr lisle foward at the guns", { kind: "clarify", question: "Beg pardon, sir: send men to the guns, or steady the people?", options: ["man-guns", "rally"] });
    expect(asked).toMatch(/send men to the guns, or steady the people\?/);
    expect(say(s, "steady the people", { kind: "directive", directive: { intent: { kind: "rally", how: "officer" } } })).toMatch(/Aye aye, sir: Mr Lisle to the forward guns/);
  });
});

describe("a bare choice answers the open question (T158, 3)", () => {
  it("'Which, sir? The forward guns, ...?' answered 'forward guns'", () => {
    const s = play();
    expect(say(s, "steady the people", { kind: "directive", directive: { intent: { kind: "rally", how: "officer" } } })).toMatch(/Which, sir\? The forward guns/);
    expect(say(s, "forward guns")).toMatch(/Aye aye, sir: Mr Lisle to the forward guns/);
  });
  it("answered 'the waist'", () => {
    const s = play();
    say(s, "send Mr Lisle to steady the men", { kind: "directive", directive: { intent: { kind: "rally", how: "officer", who: "mr lisle" } } });
    expect(say(s, "the waist")).toMatch(/Aye aye, sir: Mr Lisle to the guns in the waist/);
  });
  it("'At which vessel, sir?' for a warning shot answered with her name", () => {
    const s = play();
    say(s, "hoist our colours");
    expect(say(s, "fire a warning shot")).toMatch(/At which vessel, sir\?/);
    expect(say(s, "the Marie-Jeanne")).toMatch(/A shot across her bows|No gun of ours/);
  });
  it("'Which topsail shall I back, sir?' answered 'the fore topsail'", () => {
    const s = play();
    expect(say(s, "back a topsail", { kind: "clarify", verb: "trim-sail", question: "Which topsail shall I back, sir?" })).toMatch(/Which topsail/);
    expect(say(s, "the fore topsail")).not.toMatch(/understand|Which/);
  });
  it("'Bear on which vessel, sir?' answered with her name", () => {
    const s = play();
    expect(say(s, "will the guns bear?")).toMatch(/Bear on which vessel, sir\?/);
    expect(say(s, "the Marie-Jeanne")).not.toMatch(/understand|which vessel/i);
  });
  it("'Yaw to bring the guns to bear on which vessel, sir?' answered with her name", () => {
    const s = play();
    expect(say(s, "yaw to bring the guns to bear")).toMatch(/on which vessel, sir\?/);
    expect(say(s, "the Marie-Jeanne")).not.toMatch(/understand|which vessel/i);
  });
  it("'Which mast, sir?' answered 'the foremast'", () => {
    const s = play();
    expect(say(s, "repair the mast", { kind: "clarify", verb: "repair", question: "Which mast, sir?" })).toMatch(/Which mast/);
    expect(say(s, "the foremast")).not.toMatch(/understand|Which/);
  });
  it("a line that is an order of its own is read as one: 'Which, sir?' answered 'tack'", () => {
    const s = play();
    say(s, "steady the people", { kind: "directive", directive: { intent: { kind: "rally", how: "officer" } } });
    expect(say(s, "tack")).not.toMatch(/to the/);
  });
});

describe("an officer away is not sent (T158, 4)", () => {
  it("Mr Lisle in the cutter: the next who can go is sent, and the first lieutenant says why", () => {
    const s = play();
    cutterAway(s.clock.world);
    expect(say(s, "send Mr Lisle to the forward guns")).toMatch(/Mr Lisle is away in the cutter, sir\. I'll send a midshipman to the forward guns/);
  });
  it("no officer named: Mr Lisle away, a midshipman goes", () => {
    const s = play();
    cutterAway(s.clock.world);
    const out = say(s, "steady the forward guns");
    expect(out).toMatch(/Aye aye, sir: a midshipman to the forward guns/);
    expect(out).not.toMatch(/Lisle/);
  });
  it("asked again with an officer at those guns already and none named: he says so, and sends no other", () => {
    const s = play();
    expect(say(s, "steady the forward guns")).toMatch(/Aye aye, sir: Mr Lisle to the forward guns/);
    expect(say(s, "steady the forward guns")).toMatch(/Mr Lisle is with the forward guns already, sir\./);
    expect(say(s, "send the gunner to the forward guns")).toMatch(/Aye aye, sir: Mr Tilley to the forward guns/);
  });
});
