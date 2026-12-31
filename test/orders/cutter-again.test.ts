/**
 * The cutter told, with the four in her on their way in, to go for the soldiers as soon as she is back (a newcomer's second night, 2026-12-30): "She'll go in again for the
 * soldiers as soon as she's back", and she lay alongside three quarters of an hour with no orders, while the first lieutenant said that she was at it.
 */
import { describe, expect, it } from "vitest";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { ours } from "../../src/orders/world.ts";
import { aboard, waitsFor } from "../../src/crew/boats.ts";
import { at, cutter, four, inPool, lightAnswered, say, until } from "../support/pool.ts";

/** The cutter away with the four. */
function awayWithFour() {
  const { s, w } = inPool(at(16, 45));
  lightAnswered(w); ours(w).lights = "darkened";
  say(s, "land the passengers at the cove");
  until(s, () => four(w).where === "boat" && boatOfficerOf(cutter(w))?.duty === "landing", 25);
  return { s, w };
}

describe("the cutter ordered in for the soldiers while she is away with the four", () => {
  it("goes in again when she is back from landing them", () => {
    const { s, w } = awayWithFour();
    expect(say(s, "send the cutter for the soldiers")).toMatch(/go in again for the soldiers as soon as she's back/);
    until(s, () => four(w).where === "ashore" && ours(w).boatRope?.vessel === "first-cutter", 60);
    until(s, () => boatOfficerOf(cutter(w))?.landing?.how === "take-off", 6);
    until(s, () => (soldiersOf(w)!.ferried!.aboard ?? 0) > 0, 60);
  });

  it("is not said to be at it when she lies alongside with nothing in hand: the order sends her", () => {
    const { s, w } = awayWithFour();
    until(s, () => four(w).where === "ashore" && ours(w).boatRope?.vessel === "first-cutter" && !ours(w).boatRope?.to && !w.landingsDue?.length && !!soldiersOf(w)!.place, 60);
    soldiersOf(w)!.ferried!.boat = "first-cutter";
    expect(say(s, "send the cutter for the soldiers")).not.toMatch(/at it/);
    until(s, () => boatOfficerOf(cutter(w))?.landing?.how === "take-off", 3);
  });
});

describe("the launch ordered out after the cutter, which then lies on the boat rope with the four in her (the same night: he had to order her again an hour and a half after)", () => {
  it("waits as he was told that she would, and is hoisted out when the cutter has gone", () => {
    const { s, w } = inPool(at(16, 10)), me = ours(w);
    me.lights = "darkened";
    say(s, "put the passengers in the cutter");
    expect(say(s, "hoist out the launch")).toMatch(/The launch after her/);
    const said = until(s, () => !me.boats.work && me.boatRope?.vessel === "first-cutter", 10) + say(s, "wait 15");
    expect(said.match(/the launch waits until it is free/g)).toHaveLength(1);
    expect(waitsFor(me.boats, "launch")).toBeDefined();
    lightAnswered(w); w.officers.inquiry = null;
    say(s, "land the passengers at the cove");
    until(s, () => !aboard(me.boats.boats.launch), 25);
  });
});

describe("the soldiers' boat taken in tow with her work done", () => {
  it("is not said to be bringing off a load (the same evening's slate, for half an hour, with every boat back)", () => {
    const { s, w } = awayWithFour();
    say(s, "send the cutter for the soldiers");
    until(s, () => four(w).where === "ashore" && ours(w).boatRope?.vessel === "first-cutter" && !ours(w).boatRope?.to, 60);
    say(s, "tow the cutter astern");
    until(s, () => boatOfficerOf(cutter(w))?.duty === "in-tow", 6);
    soldiersOf(w)!.ferried!.boat = "first-cutter"; // as she was left that night, never having gone
    say(s, "wait 1");
    expect(soldiersOf(w)!.ferried!.boat).toBeUndefined();
  });
});
