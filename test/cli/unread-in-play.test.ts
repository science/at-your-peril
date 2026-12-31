/**
 * Plain lines a captain gave in play that nothing read with no Jev to ask (2026-12-30): each means what the game has for it already, or the officer whose business it is says what can be done.
 */
import { describe, expect, it } from "vitest";
import { interpretOffline } from "../../src/command/interpret.ts";
import { contextFor } from "../../src/command/context.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, type Session } from "../../src/cli/session.ts";
import { KNOT } from "../../src/core/units.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { at, bothOut, inPool, say } from "../support/pool.ts";

const level = (name: string): { s: Session; w: World } => { const w = SCENARIOS[name]!.create(1); return { w, s: createSession(w, { scenario: name, seed: 1, autoPause: "off" }) }; };
const read = (w: World, line: string) => { const r = interpretOffline(line, contextFor(w)).reply; return r.kind === "directive" ? r.directive.intent : r; };
const LOST = /don't understand/;

describe("the boat sent in by the channel", () => {
  it.each(["send the cutter in to the cove by the channel", "send the cutter in by the channel", "send the cutter to the cove through the channel"])("%s: she is sent to the cove, and goes by the channel of herself", (line) => {
    const { w } = level("landing");
    expect(read(w, line)).toEqual(read(w, "send the cutter to the cove"));
    expect(read(w, line)).toMatchObject({ kind: "land", boat: "first-cutter" });
  });
});

describe("wait till the way is off her", () => {
  it.each(["wait till the way is off her", "wait until the ship has lost her way", "hold on till she's stopped", "wait until she has no way on"])("%s", (line) => expect(read(level("demo").w, line)).toEqual({ kind: "wait-for", what: "way" }));
  it("under sail she is hove to for it, and he says when it is off; what follows waits for it", () => {
    const { s, w } = level("demo"), v = ours(w); say(s, "fill away"); say(s, "wait 6"); say(s, "no");
    expect(v.ship.u / KNOT).toBeGreaterThan(1.5);
    const said = say(s, "wait till the way is off her, then hoist out the cutter");
    expect(said).toMatch(/Heave to, aye aye, sir/); expect(said).toMatch(/till the way's off her, and then hoist out the cutter/); expect(said).toMatch(/The way's off her, sir\./);
    expect(v.ship.u / KNOT).toBeLessThanOrEqual(1.5); expect(v.boats.work?.boat).toBe("first-cutter");
  });
  it("at anchor there is none to come off", () => { const { s } = inPool(); expect(say(s, "wait till the way is off her")).toMatch(/She has no way on her, sir/); });
});

describe("tell me when they are in one", () => {
  it.each(["tell me when they are in one", "sing out when the marks are in one", "tell me when the rock and the mill come in line", "let me know when they're in one"])("%s", (line) => expect(read(inPool().w, line)).toEqual({ kind: "measure", what: "wait" }));
  it("he says how they stand, and sings out when they are", () => {
    const { s, w } = inPool(at(14)), me = ours(w).ship;
    me.x += 120; const first = say(s, "tell me when they are in one");
    expect(first).toMatch(/is open to the (?:left|right) of .*I'll sing out when they're in one\./);
    me.x -= 120; expect(say(s, "wait 0.1")).toMatch(/The white rock and the mill are in one, sir\./i);
    expect(say(s, "tell me when they are in one")).toMatch(/are in one, sir\./);
  });
  it("after dark he undertakes nothing of them", () => { const { s } = inPool(at(19)); expect(say(s, "tell me when they are in one")).toMatch(/can't make out the marks in this light, sir\.$/m); });
  it("where there are none, he says so", () => { const { s } = level("demo"); expect(say(s, "tell me when the marks are in one")).toMatch(/I've no marks here to bring in line, sir/); });
});

describe("a stranger spoken to", () => {
  const stranger = () => { const l = level("called-on-deck"); for (let i = 0; i < 40 && !contextFor(l.w).sighted; i++) say(l.s, "wait 1"); return l; };
  it("hail her: too far for it, and what may be done instead", () => {
    const { s } = stranger(), said = say(s, "hail her");
    expect(said).toMatch(/beyond hail, sir/); expect(said).toMatch(/\(.*close.*\)/); expect(said).not.toMatch(LOST);
  });
  it("ask her to show her flag: what she shows, and our own colours the way to ask it", () => {
    const { s } = stranger(), said = say(s, "ask her to show her flag");
    expect(said).toMatch(/colours/); expect(said).toMatch(/\(hoist our colours; or fire a gun to leeward\)|\(fire a gun to leeward\)/);
  });
  it("a boat of ours is hailed for something", () => { const { s } = bothOut(); expect(say(s, "hail the cutter")).toMatch(/What shall I tell the cutter, sir\?/); });
  it("with nobody in sight there is nobody to hail", () => { const { s } = level("demo"); expect(say(s, "hail her")).toMatch(/There's no one in sight to hail, sir/); });
});

describe("what can we answer?", () => {
  it("to a challenge: no true answer, and the ways to gain time", () => {
    const { s, w } = level("first-command");
    w.convoy!.challenge = { by: w.convoy!.vessels.find((v) => v.role === "escort")!.id, at: w.t, due: w.t + 180, bought: 0, ruses: [] };
    for (const line of ["what can we answer?", "what do we answer?", "what's our answer?"]) expect(say(s, line)).toMatch(/We've no answer to give her, sir.*\(gain time\)/);
  });
  it("with nothing made to us, he says that", () => { const { s } = level("demo"); expect(say(s, "what can we answer?")).toMatch(/No signal has been made to us, sir/); });
  it("to the friends' light, how it is answered", () => { const { s } = level("landing"); expect(say(s, "what can we answer?")).toBe(say(level("landing").s, "how do I answer?")); });
});
