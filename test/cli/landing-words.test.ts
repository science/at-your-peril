/**
 * Mission 2's nights played as a player would (T178's play-through, 2026-12-22; docs/review/mission-2-nights-played.md):
 * the plain lines and the small faults it found, each held here.
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { declinedAnswer, inquiryWords } from "../../src/present/text.ts";
import type { Inquiry } from "../../src/orders/officers.ts";
import { ours } from "../../src/orders/world.ts";

const off = (night: 28 | 29 = 29): Session => {
  const s = createSession(landingLevel(1, night), { scenario: "landing", seed: 1, autoPause: "normal" });
  s.clock.world.service!.lightAsked = true; // his question of the friends' light (T187, 2) is not what these test
  const v = ours(s.clock.world);
  v.ship.x = 0; v.ship.y = 1400;
  return s;
};
const say = (s: Session, line: string) => execute(s, line).join("\n");

describe("the landing's orders in plain words", () => {
  it.each(["send the passengers in", "send them in", "send in the passengers", "send the passengers in by the cutter", "send the passengers in by the boat"])("%s", (line) => {
    expect(say(off(), line)).toMatch(/Land the passengers at the cove, aye aye, sir/);
  });
  it("put the passengers in the boat: down into her, and not sent yet (seats.ts)", () => {
    expect(say(off(), "put the passengers in the boat")).toMatch(/The four into the cutter, aye aye, sir/);
  });
  it.each(["lower a boat", "lower the boat", "get the cutter in the water", "get the boat in the water", "call away the cutter", "call away the boat", "man the boat"])("%s", (line) => {
    expect(say(off(), line)).toMatch(/Hoist out the cutter, aye aye, sir/);
  });
  it.each(["get the boat ready", "make the boat ready"])("%s", (line) => {
    expect(say(off(), line)).toMatch(/clear(?:ed)? away|cleared|ready/i);
  });
  it("get the boat aboard: hoisted in", () => {
    const s = off();
    say(s, "have the cables bent");
    say(s, "heave to");
    say(s, "hoist out the cutter");
    for (let i = 0; i < 12; i++) say(s, "wait 1");
    expect(say(s, "get the boat aboard")).toMatch(/Hoist in the cutter, aye aye, sir/);
  });
});

describe("a course ordered as the cable is slipped", () => {
  const anchored = () => {
    const s = off();
    say(s, "have the cables bent");
    say(s, "come to an anchor");
    for (let i = 0; i < 40; i++) { if (s.clock.world.officers.inquiry) say(s, "no"); say(s, "wait 1"); }
    return s;
  };
  it("is taken, and he does not offer to weigh the anchor she is leaving", () => {
    const s = anchored();
    say(s, "slip the cable");
    expect(say(s, "steer north")).not.toMatch(/Shall I weigh first/);
  });
  it("given before it, waits on the question no longer than the cable: free, she steers it", () => {
    const s = anchored();
    expect(say(s, "steer north")).toMatch(/Shall I weigh first/);
    say(s, "slip the cable");
    for (let i = 0; i < 4; i++) say(s, "wait 1");
    expect(s.clock.world.officers.inquiry?.kind).not.toBe("riding-sail");
    expect(ours(s.clock.world).order?.spec).toMatchObject({ kind: "under-way", heading: 0 });
  });
});

describe("the master's words, hove to", () => {
  it("offers a cast of the deep-sea lead without heaving her to again", () => {
    const facts = { chart: "11", paper: "11" };
    const ask = (hove: boolean) => inquiryWords({ kind: "no-bottom-where-chart", role: "master", nature: "danger", facts: { ...facts, ...(hove ? { hove: "yes" } : {}) }, proposal: { kind: "deep-sea-lead" }, at: 0, matter: "" } as unknown as Inquiry, off().clock.world);
    expect(ask(true)).toMatch(/Shall I get a cast of the deep-sea lead\?/);
    expect(ask(false)).toMatch(/Shall I heave her to for a cast of the deep-sea lead\?/);
  });
  it("told not to stand off, says he will hold on", () => {
    expect(declinedAnswer({ kind: "setting-down", facts: {} })).toBe("We'll hold on as we are, then.");
  });
});

describe("what the levels say of where she lies", () => {
  it("gives no distance the reckoning in the orders may contradict", () => {
    for (const id of ["landing", "pickup"]) expect(SCENARIOS[id]!.describe).not.toMatch(/three miles/);
  });
});
