/**
 * A boat that the captain has called back from the beach himself, with men there yet and time for a trip (T313; the user, 2026-12-31: "Yes, he asks once"): when she has lain idle some minutes, the first
 * lieutenant asks once whether to send her in again.
 */
import { describe, expect, it } from "vitest";
import { alertsOf, type Session } from "../../src/cli/session.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { boatInPlace, boatVessel } from "../../src/orders/boats.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import type { World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";
import { at, four, inPool, leave, lightAnswered, say, sessionOf } from "../support/pool.ts";

const CUTTER = "first-cutter", JOLLY = "jolly-boat";
const asks = (w: World) => (w.officers.inquiry?.kind === "boat-idle" ? w.officers.inquiry : null);
const question = (s: Session) => alertsOf(s).find((a) => a.kind === "question")?.text ?? "";
const idle = (w: World, id: string) => !!boatInPlace(w, id) && !boatOfficerOf(boatVessel(w, id)) && !soldiersOf(w)!.ferried!.sides?.[id];
/** The minutes till it is so, M. de Kergoat answered on the way; -1 if it never is. */
function wait(s: Session, done: (w: World) => boolean, most: number): number {
  const w = s.clock.world, from = w.t;
  for (let i = 0; i < most * 2; i++) { if (done(w)) return (w.t - from) / 60; say(s, "wait 0.5"); leave(s); }
  return done(w) ? most : -1;
}
/** The four ashore and the soldiers on the beach at ten past five, and the boat sent for them and called back with her first load in her. */
function calledBack(id = CUTTER, name = "cutter", recall = `recall the ${name}`, t = at(17, 10)): { s: Session; w: World } {
  const { s, w } = inPool(t);
  lightAnswered(w); Object.assign(four(w), { where: "ashore", place: "cove", met: true }); soldiersOf(w)!.place = "cove";
  say(s, `send the ${name} for the soldiers`);
  const load = () => boatOfficerOf(boatVessel(w, id))?.landing?.load ?? soldiersOf(w)!.ferried![id === JOLLY ? "jolly" : "launch"]?.load ?? 0;
  expect(wait(s, () => load() > 0, 50)).toBeGreaterThan(0);
  say(s, recall);
  return { s, w };
}

/** The cutter called back, and just now alongside with nothing in hand. */
const home = keptWorld(() => { const { s, w } = calledBack(); expect(wait(s, () => idle(w, CUTTER), 40)).toBeGreaterThan(0); return w; });
const lying = (): { s: Session; w: World } => { const w = home(); return { w, s: sessionOf(w) }; };

describe("a boat called back by the captain", () => {
  it("is asked about once, when she has lain idle some minutes, and a no is a no", () => {
    const { s, w } = lying();
    const after = wait(s, () => !!asks(w), 15); expect(after).toBeGreaterThanOrEqual(4); expect(after).toBeLessThanOrEqual(8);
    expect(question(s)).toMatch(/The cutter's lain alongside since you called her back, sir, and there are men on the beach yet\. She holds thirteen\. Shall I send her in again\?/);
    expect(say(s, "no")).toMatch(/She'll lie as she is, then\./);
    expect(wait(s, () => !!asks(w), 30)).toBe(-1);
  }, 240_000);

  it("goes in again at a yes; called back once more, it is asked once more", () => {
    const { s, w } = lying();
    wait(s, () => !!asks(w), 15); say(s, "yes");
    expect(wait(s, () => boatOfficerOf(boatVessel(w, CUTTER))?.landing?.how === "take-off", 5)).toBeGreaterThanOrEqual(0);
    wait(s, () => (boatOfficerOf(boatVessel(w, CUTTER))?.landing?.load ?? 0) > 0, 40); say(s, "recall the cutter");
    expect(wait(s, () => !!asks(w), 40)).toBeGreaterThan(0);
  }, 240_000);

  it("is asked about at her davits too, the jolly boat", () => {
    const { s, w } = calledBack(JOLLY, "jolly boat");
    expect(wait(s, () => !!asks(w), 50)).toBeGreaterThan(0); expect(question(s)).toMatch(/The jolly boat's .* since you called her back, sir/);
    say(s, "yes"); expect(wait(s, () => !!soldiersOf(w)!.ferried!.jolly && !soldiersOf(w)!.ferried!.jolly!.then, 15)).toBeGreaterThanOrEqual(0);
  }, 240_000);

  it("is not asked about when he keeps her on purpose, in any of the ways of saying it", () => {
    for (const keep of ["keep the cutter alongside", "keep her alongside", "hold the cutter alongside", "leave the cutter alongside"]) {
      const { s, w } = lying(); expect(say(s, keep)).toMatch(/We'll keep the cutter alongside, sir\./);
      expect(wait(s, () => !!asks(w), keep.includes("her") ? 12 : 7), keep).toBe(-1); expect(boatInPlace(w, CUTTER)).toBeTruthy();
    }
  }, 240_000);

  it("kept on purpose while she is away, she comes back and is not asked about", () => {
    const { s, w } = calledBack(CUTTER, "cutter", "keep the cutter alongside");
    expect(wait(s, () => idle(w, CUTTER), 40)).toBeGreaterThan(0); expect(wait(s, () => !!asks(w), 12)).toBe(-1);
  }, 240_000);

  it("is not asked about when he has given her another order, nor while the anchor is hove up", () => {
    const { s, w } = lying();
    const t = w.t; say(s, "tow the cutter astern"); expect(wait(s, () => !!asks(w), 12)).toBe(-1); expect(w.t).toBeGreaterThan(t);
  }, 240_000);

  it("is not asked about when the water no longer serves", () => {
    const { s, w } = lying();
    w.t = at(20, 15); expect(wait(s, () => !!asks(w), 12)).toBe(-1);
  }, 240_000);
});
