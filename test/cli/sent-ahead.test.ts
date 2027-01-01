/**
 * A boat sent in ahead for the soldiers, to lie off the beach till they come down (the user's play, 2026-12-29: "To which I want to know 'who cares?' The order is to go to shore and
 * wait for the soldiers and bring them back when they come to shore and load in"): an order that is only early is carried out as far as it can be, and waits there.
 */
import { describe, expect, it } from "vitest";
import { depthAt } from "../../src/coast/coast.ts";
import { submit, type Session } from "../../src/cli/session.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import type { World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";
import { at, bothOut, cutter, four, lightAnswered, say, sessionOf, soldiers, until } from "../support/pool.ts";

const kept = keptWorld(() => bothOut(at(16, 50)).w);
const start = (light = true): { s: Session; w: World } => { const w = kept(); if (light) lightAnswered(w); return { w, s: sessionOf(w) }; };
const jolly = (w: World) => soldiers(w).ferried?.jolly;
const give = async (s: Session, way: string, line: string) => (way === "submit" ? (await submit(s, line)).join("\n") : say(s, line));

describe("the jolly boat sent in ahead of the soldiers", () => {
  it.each(["execute", "submit"])("goes in with the four still aboard, lies off afloat, and loads when they are down, with no other order (%s)", async (way) => {
    const { s, w } = start();
    const said = await give(s, way, "send the jolly boat for the soldiers");
    expect(said).toMatch(/for the soldiers, aye aye, sir.*They're in the wood yet: she'll lie off the beach, and take the first of them/);
    expect(said).not.toMatch(/won't/);
    until(s, () => !!jolly(w)?.waits, 15);
    soldiers(w).ferried!.parley = w.t + 3600; // the friends not down at the water yet
    expect(await give(s, way, "where is the jolly boat?")).toMatch(/lying off the beach.*till the soldiers come down to it/);
    expect(await give(s, way, "status")).toMatch(/jolly boat[^;]*lying off the beach till the soldiers come down/);
    // Afloat, and out with the ebb.
    const first = { ...jolly(w)! };
    say(s, "wait 5");
    expect(jolly(w)!.waits).toBe(true); expect(depthAt(w, jolly(w)!)).toBeGreaterThan(0.4);
    expect(Math.hypot(jolly(w)!.x - first.x, jolly(w)!.y - first.y)).toBeGreaterThan(0);
    // They are met by our people as soon as they come down (T287), the four aboard or not.
    soldiers(w).ferried!.parley = w.t;
    until(s, () => jolly(w)?.stage === "loading", 10);
    expect(four(w).where).toBe("ship");
    until(s, () => soldiers(w).ferried!.aboard >= 9, 25);
  }, 120_000);

  it("may be called back as she waits", () => {
    const { s, w } = start();
    say(s, "send the jolly boat ashore to wait for the soldiers"); until(s, () => !!jolly(w)?.waits, 15);
    say(s, "recall the jolly boat"); until(s, () => !jolly(w), 15);
    expect(say(s, "where is the jolly boat?")).toMatch(/aboard|alongside|in tow/);
  }, 120_000);

  it("before anybody has shown a light he asks once, and yes sends her", () => {
    const { s, w } = start(false); delete w.lanterns![0]!.watch;
    expect(say(s, "send the jolly boat for the soldiers")).toMatch(/Nobody has shown on the beach yet, sir.*Is she to go all the same\?/);
    expect(jolly(w)).toBeUndefined();
    expect(say(s, "yes")).toMatch(/for the soldiers, aye aye/);
    expect(jolly(w)).toBeTruthy();
    const no = start(false); delete no.w.lanterns![0]!.watch;
    say(no.s, "send the jolly boat for the soldiers");
    expect(say(no.s, "no")).toMatch(/till they show/); expect(jolly(no.w)).toBeUndefined();
    expect(say(no.s, "send the jolly boat for the soldiers")).toMatch(/for the soldiers, aye aye/); // asked once
  }, 120_000);
});

describe("the cutter told of the soldiers before they are down", () => {
  it("with the four in her, she waits on the sand and brings back a load of them", () => {
    const { s, w } = start();
    say(s, "send the passengers in the cutter");
    expect(say(s, "send both boats for the soldiers")).toMatch(/cutter has the four to land first, sir\. When they're out of her she'll wait on the sand, and take in the first thirteen.*jolly boat for the soldiers, aye aye/s);
    until(s, () => (boatOfficerOf(cutter(w))?.landing?.load ?? 0) > 0, 50);
    expect(four(w).where).toBe("ashore");
    until(s, () => soldiers(w).ferried!.aboard >= 13, 20);
  }, 120_000);

  it("with the four gone in another boat, she lies off the beach for them, afloat, and runs in when they come", () => {
    const { s, w } = start();
    // They land and nobody meets them: it is twenty minutes before the men are down.
    say(s, "send the passengers in the cutter"); until(s, () => four(w).where === "boat", 15);
    const w2 = w; until(s, () => four(w2).where === "ashore", 40); until(s, () => cutter(w2)?.officer === null && !!cutter(w2), 25);
    const p = soldiers(w2); delete p.place; p.ferried!.downAt = w2.t + 1500; delete p.ferried!.boat; delete p.ferried!.sides; p.ferried!.aboard = 0;
    expect(say(s, "send the cutter for the soldiers")).toMatch(/The four are ashore, and the men are coming down: Mr Lisle will lie off the beach, and take the first of them/);
    until(s, () => !!boatOfficerOf(cutter(w2))?.landing?.early, 15);
    expect(say(s, "where is the cutter?")).toMatch(/lying off the beach till the soldiers come down/);
    say(s, "wait 5"); expect(depthAt(w2, cutter(w2)!.ship)).toBeGreaterThan(0.4);
    until(s, () => (boatOfficerOf(cutter(w2))?.landing?.load ?? 0) > 0, 25);
  }, 120_000);
});

describe("a boat called back with the four in her", () => {
  it("brings them back, and goes again with them at once when she is sent", () => {
    const { s, w } = start();
    say(s, "send the passengers in the cutter"); until(s, () => four(w).where === "boat", 20); say(s, "wait 2");
    say(s, "recall the cutter");
    say(s, "wait 0.5");
    expect(say(s, "send the passengers in the cutter")).toMatch(/coming back to us with the passengers in her, sir, as you ordered\. She'll go in again with them as soon as she has been alongside/);
    until(s, () => four(w).where === "ashore", 40);
  }, 120_000);

  it("they sit in her alongside till the captain's word", () => {
    const { s, w } = start();
    say(s, "send the passengers in the cutter"); until(s, () => four(w).where === "boat", 20); say(s, "wait 2");
    say(s, "recall the cutter");
    const said = until(s, () => four(w).where === "ship", 15);
    expect(said).toMatch(/has brought the passengers back, all four, as you ordered\. They're sitting in her yet/);
    expect(say(s, "send the passengers in the cutter")).toMatch(/The four are in her, and she's shoving off now/);
    until(s, () => four(w).where === "ashore", 30);
  }, 120_000);
});
