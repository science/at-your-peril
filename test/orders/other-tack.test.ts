/**
 * Ticket T1 (roadmap.md; the user's UAT of the captain's view, 2026-12-10): sailing large on the
 * starboard tack, "full and by on the larboard tack" luffed her straight up into the wind until she
 * was taken aback. An order that needs the other tack, and that the helm would reach by turning her
 * head through the wind, is carried out by a tack or a wear the master chooses, as a master would:
 * wear sailing large, in a light wind or with too little way; otherwise tack, if he judges she will
 * stay. Then the order's own helm takes over.
 */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { currentWind } from "../../src/weather/wind.ts";
import { frigateAtSea, sail } from "./support.ts";
import { createSession, execute } from "../../src/cli/session.ts";

const twa = (w: World) => norm180(currentWind(w.wind).dir - ours(w).ship.heading);

function goRound(w: World, spec: Parameters<typeof issueOrder>[1], seconds: number) {
  issueOrder(w, spec);
  const kinds = new Set<string>();
  let least = 180;
  const events = [];
  for (let t = 0; t < seconds; t += 30) {
    events.push(...sail(w, 30));
    const m = ours(w).crew.manoeuvre;
    if (m) kinds.add(m.kind);
    least = Math.min(least, Math.abs(twa(w)));
  }
  return { kinds, least, aback: events.some((e) => e.type === "TakenAback"), said: events.map((e) => e.type) };
}

describe("an order on the other tack (ticket T1)", () => {
  it("sailing large on the starboard tack, full and by on the larboard tack: he wears her round, and she is full and by on the larboard tack", () => {
    const w = frigateAtSea({ heading: 249, windKn: 13, speedKn: 8.9 });
    expect(twa(w)).toBeGreaterThan(90);
    const r = goRound(w, { kind: "full-and-by", tack: "larboard" }, 6 * 60);
    expect(r.aback).toBe(false);
    expect([...r.kinds]).toContain("wear");
    expect(twa(w)).toBeLessThan(0);
    expect(Math.abs(Math.abs(twa(w)) - ours(w).crew.weatherliness.closeHauledTwa)).toBeLessThan(10);
  }, 60_000);

  it("close-hauled on the starboard tack, full and by on the larboard: he tacks her", () => {
    const w = frigateAtSea({ heading: 300, windKn: 13, speedKn: 7 });
    const r = goRound(w, { kind: "full-and-by", tack: "larboard" }, 5 * 60);
    expect(r.aback).toBe(false);
    expect([...r.kinds]).toContain("tack");
    expect(twa(w)).toBeLessThan(0);
    expect(Math.abs(Math.abs(twa(w)) - ours(w).crew.weatherliness.closeHauledTwa)).toBeLessThan(10);
  }, 60_000);

  it("in a light air, full and by on the other tack: she comes round onto it, tacked or worn as he judges, and is never taken aback", () => {
    const w = frigateAtSea({ heading: 300, windKn: 4, speedKn: 1.5 });
    const r = goRound(w, { kind: "full-and-by", tack: "larboard" }, 10 * 60);
    expect(r.aback).toBe(false);
    expect(r.kinds.size).toBeGreaterThan(0);
    expect(twa(w)).toBeLessThan(0);
  }, 60_000);

  it("with hardly any way on her, he judges she will not stay, and wears her", () => {
    const w = frigateAtSea({ heading: 300, windKn: 6, speedKn: 0.6 });
    const r = goRound(w, { kind: "full-and-by", tack: "larboard" }, 10 * 60);
    expect(r.aback).toBe(false);
    expect([...r.kinds]).toEqual(["wear"]);
    expect(twa(w)).toBeLessThan(0);
  }, 60_000);

  it("a course on the other tack that the helm would reach through the wind: she goes about first, and steers it", () => {
    const w = frigateAtSea({ heading: 290, windKn: 13, speedKn: 8 });
    const r = goRound(w, { kind: "steer", heading: 75 }, 6 * 60);
    expect(r.aback).toBe(false);
    expect(r.kinds.size).toBeGreaterThan(0);
    expect(Math.abs(norm180(ours(w).ship.heading - 75))).toBeLessThan(10);
  }, 60_000);

  it("a course on the same tack is steered by the helm, with no manoeuvre", () => {
    const w = frigateAtSea({ heading: 90, windKn: 13, speedKn: 8 });
    const r = goRound(w, { kind: "steer", heading: 120 }, 3 * 60);
    expect(r.kinds.size).toBe(0);
  }, 60_000);

  it("the master says what he will do: wear her round sailing large, ready about close-hauled; on the same tack, as before", () => {
    const say = (heading: number, line: string) => execute(createSession(frigateAtSea({ heading, windKn: 13, speedKn: 8 }), { autoPause: "off" }), line).join("\n");
    expect(say(249, "full and by on the larboard tack")).toContain("Master: Full and by on the larboard tack, sir: I'll wear her round.");
    expect(say(300, "full and by on the larboard tack")).toContain("Master: Full and by on the larboard tack, sir: ready about!");
    expect(say(290, "steer east by north")).toContain("Master: Aye aye, sir: ready about!");
    expect(say(60, "full and by on the larboard tack")).toContain("Master: Full and by, sir.");
  }, 60_000);
});
