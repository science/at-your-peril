/**
 * T115 part 5 (the user, 2026-12-19: "The game should start and not pause over and over with repeated 'what about
 * this?' unless in aggressive autopause"): normal auto-pause stops the clock only where the captain must decide now.
 * Everything else is told, and the game runs on; aggressive keeps every stop it had.
 */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, promptFor } from "../../src/cli/session.ts";
import type { GameEvent } from "../../src/orders/world.ts";
import { interrupts } from "../../src/time/controller.ts";

const ev = (type: string, significance: number, data: Record<string, unknown> = {}): GameEvent => ({ t: 0, type, significance: significance as GameEvent["significance"], data });
const normal = (e: GameEvent) => interrupts(e, 1, "normal");

describe("normal auto-pause stops where the captain must decide now", () => {
  it("trouble, as before", () => {
    for (const type of ["CloseQuarters", "Grounded", "SparCarriedAway", "CaptainWounded", "RuledBeaten", "TakenAback"]) expect(normal(ev(type, 3)), type).toBe(true);
  });
  it("the enemy opening fire on us, a battery too", () => {
    expect(normal(ev("OpenedFire", 2, { by: "circe", name: "Circe" }))).toBe(true);
    expect(normal(ev("BatteryOpened", 2))).toBe(true);
  });
  it("a ship striking, and a new sail sighted", () => {
    expect(normal(ev("MerchantStruck", 2, { name: "Marie-Jeanne" }))).toBe(true);
    expect(normal(ev("Sighted", 2, { id: "furet" }))).toBe(true);
    expect(normal(ev("ChaseSighted", 2))).toBe(true);
  });
  it("a mast lost, by the umpire's ruling or the master's report", () => {
    expect(normal(ev("Ruled", 2, { ours: true, masts: [{ mast: "main", away: true }] }))).toBe(true);
    expect(normal(ev("DamageReported", 2, { items: [{ what: "mast", mast: "fore", away: true }] }))).toBe(true);
  });
  it("a hard blow, not a touch of a vessel meant to be close", () => {
    expect(normal(ev("ContactStarted", 2, { meant: false, how: "gentle" }))).toBe(true);
    expect(normal(ev("ContactStarted", 2, { meant: true, how: "hard" }))).toBe(true);
    expect(normal(ev("ContactStarted", 2, { meant: true, how: "firm" }))).toBe(false);
  });
  it("an officer's question that cannot wait: a danger, or firing under false colours", () => {
    expect(normal(ev("Inquiry", 2, { kind: "rake-coming" }))).toBe(true);
    expect(normal(ev("Inquiry", 2, { kind: "standing-into-danger" }))).toBe(true);
    expect(normal(ev("Inquiry", 2, { kind: "false-colours" }))).toBe(true);
  });
  it("an order with an aim reached, and a boat's signal executed with the captain conning", () => {
    for (const kind of ["round", "make-for", "bring-to", "beat-to", "sail-course"]) expect(normal(ev("OrderCompleted", 2, { kind })), kind).toBe(true);
    expect(normal(ev("OrderCompleted", 2, { kind: "steer", distanceNm: 3 }))).toBe(true);
    expect(normal(ev("SignalExecuted", 1, {}))).toBe(true);
  });
  it("the master giving the ship back to the captain", () => {
    expect(normal(ev("HandsChanged", 2, { was: { helm: "master" }, now: { helm: "captain" } }))).toBe(true);
    expect(normal(ev("HandsChanged", 0, { step: true }))).toBe(false);
  });
  it("run on fast (next, wait, above x5) it stops as before: a report is gone in a blink, a question overtaken unanswered", () => {
    for (const rate of [20, Infinity]) {
      expect(interrupts(ev("Inquiry", 2, { kind: "prize-waiting" }), rate, "normal")).toBe(true);
      expect(interrupts(ev("MerchantCloses", 2), rate, "normal")).toBe(true);
      expect(interrupts(ev("SailPlanSet", 1), rate, "normal")).toBe(false);
    }
    expect(interrupts(ev("Inquiry", 2, { kind: "prize-waiting" }), 5, "normal")).toBe(false);
    expect(interrupts(ev("MerchantCloses", 2), 5, "normal")).toBe(false);
  });
  it("the end of a trial, a day or a level", () => {
    for (const type of ["Fast", "GrapnelsGivenUp", "SignalRead", "Finished", "ExerciseFailed", "ConvoyEnded", "ServiceEnded"]) expect(normal(ev(type, 2)), type).toBe(true);
  });
});

describe("everything else is told, and the game runs on", () => {
  it("the merchants, the signals, the reports, the offers and the remarks", () => {
    for (const e of [
      ev("MerchantCloses", 2), ev("MerchantsComeToUs", 2), ev("MerchantRuns", 2), ev("MerchantAlarmSeen", 2), ev("EscortAlerted", 2),
      ev("EscortSignal", 2), ev("PrizeTaken", 2), ev("OnStation", 2), ev("WindRising", 2), ev("GunsBear", 2), ev("WillBear", 1),
      ev("SpeedBeyond", 2), ev("Remark", 1), ev("BoatHoistedOut", 2), ev("BoatAway", 1), ev("LaidOff", 1),
      ev("DamageReported", 2, { items: [{ what: "men", men: 6 }] }), ev("Ruled", 2, { ours: true, men: 5, masts: [] }),
      ev("Inquiry", 2, { kind: "prize-waiting" }), ev("Inquiry", 2, { kind: "spares-below" }), ev("Inquiry", 2, { kind: "hands-wanted" }),
      ev("Inquiry", 2, { kind: "stand-down" }), ev("OrderCompleted", 2, { kind: "steer" }), ev("ContactStarted", 0, { meant: false }),
      ev("SignalExecuted", 1, { kept: true }), ev("WindRising", 2), ev("WindShift", 1), ev("MissedStays", 2),
    ]) expect(normal(e), e.type + (e.data?.kind ? `:${String(e.data.kind)}` : "")).toBe(false);
  });
  it("aggressive keeps them", () => {
    expect(interrupts(ev("MerchantCloses", 2), 1, "aggressive")).toBe(true);
    expect(interrupts(ev("Inquiry", 2, { kind: "prize-waiting" }), 1, "aggressive")).toBe(true);
    expect(interrupts(ev("WillBear", 1), 1, "aggressive")).toBe(true);
  });
});

describe("the enemy opening fire on us", () => {
  it("is told once for each ship, and stops the clock", () => {
    const s = createSession(SCENARIOS["sham-fight"]!.create(1), { autoPause: "off" });
    const opened: GameEvent[] = [];
    s.observers.push((_w, events) => opened.push(...events.filter((e) => e.type === "OpenedFire")));
    const ex = s.clock.world.exercise!, log: string[] = [];
    log.push(...execute(s, "beat to quarters"));
    for (let i = 0; i < 20 && !ex.progress.started; i++) log.push(...execute(s, "next 1"));
    log.push(...execute(s, "keep station on her beam, two cables off"));
    for (let i = 0; i < 8; i++) log.push(...execute(s, "next 1"));
    log.push(...execute(s, "run out your guns"));
    for (let i = 0; i < 100 && !ex.progress.finished; i++) log.push(...execute(s, "next 1"));
    expect(opened.map((e) => e.data?.by)).toEqual(["circe"]);
    expect(log.some((l) => /Circe has opened fire on us, sir!/.test(l))).toBe(true);
    expect(normal(opened[0]!)).toBe(true);
  });
});

describe("an officer's question that does not stop the clock", () => {
  it("shows ⚑ in the prompt while it is open", () => {
    const s = createSession(SCENARIOS.hoy!.create(1));
    execute(s, "steer 240");
    expect(promptFor(s)).toBe("captain> ");
    s.clock.world.officers.inquiry = { kind: "prize-waiting", role: "first-lieutenant", facts: {}, proposal: null, at: 0 } as never;
    expect(promptFor(s)).toBe("captain ⚑> ");
    execute(s, "pause");
    expect(promptFor(s)).toBe("captain ⚑ (stopped)> ");
  });
});
