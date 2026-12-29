/**
 * Heaving to brakes hard (docs/design/laying-aback.md, L3): the after yards aback and the rest
 * spilled while she has way on, the sails that would endanger a mast taken in first, and the main
 * yards braced no further aback than the topmast will bear.
 */
import { describe, expect, it } from "vitest";
import { toKnots } from "../../src/core/units.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours } from "../../src/orders/world.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { describeEvent } from "../../src/present/text.ts";
import { createObject } from "../../src/objects/objects.ts";
import { frigateAtSea, sail } from "./support.ts";

// "Clew up the courses!" in a brig under her topsails alone (a newcomer's play, 2026-12-29).
it("the courses are called for only when there is one set to come in", () => {
  const called = (stage: "set" | "furled") => {
    const w = frigateAtSea({ preset: "double-reefed topsails", heading: 90, windKn: 12, speedKn: 4 }), me = ours(w);
    for (const id of ["fore-course", "main-course"] as const) me.ship.sails[id]!.stage = stage;
    issueOrder(w, { kind: "heave-to" });
    const said: string[] = [];
    for (let t = 0; t < 120; t++) for (const e of sail(w, 1)) said.push(describeEvent(e, w) ?? "");
    return said.join("\n");
  };
  expect(called("furled")).not.toMatch(/courses/); expect(called("furled")).toMatch(/Back the main topsail/i);
  expect(called("set")).toMatch(/Clew up the courses!/);
});

/** Settled on a course `off` degrees from the wind, then hove to: what happened over ten minutes. */
function heaveTo(off: number, windKn: number, preset: string, order: Parameters<typeof issueOrder>[1] = { kind: "heave-to" }) {
  const w = frigateAtSea({ preset, heading: off, windKn, speedKn: 5 });
  issueOrder(w, { kind: "steer", heading: off });
  sail(w, 300);
  const me = ours(w), from = toKnots(me.ship.u);
  issueOrder(w, order);
  let under2: number | null = null, least = Infinity, most: Record<string, number> = {}, hoveAt: number | null = null;
  const events: GameEvent[] = [];
  for (let t = 1; t <= 600; t++) {
    const ev = sail(w, 1);
    events.push(...ev);
    const kn = toKnots(me.ship.u);
    if (under2 === null && kn <= 2) under2 = t;
    if (hoveAt === null && ev.some((e) => e.type === "ManoeuvreCompleted")) hoveAt = t;
    least = Math.min(least, kn);
    for (const [id, s] of Object.entries(me.tel!.sectionStress)) most[id] = Math.max(most[id] ?? 0, s);
  }
  return { w, me, from, under2, least, most, hoveAt, events, end: toKnots(me.ship.u) };
}

describe("heaving to brakes hard", () => {
  it("close-hauled under topsails in force 4 she is under two knots inside a minute, and lies to as before", () => {
    const r = heaveTo(60, 13, "topsails");
    expect(r.from).toBeGreaterThan(3);
    expect(r.under2!).toBeLessThanOrEqual(60);
    expect(r.least).toBeGreaterThan(-0.75);
    expect(Math.abs(r.end)).toBeLessThan(0.75);
    expect(r.hoveAt).not.toBeNull();
    expect(r.me.crew.manoeuvre).toMatchObject({ kind: "heave-to", phase: "hove to" });
    // Lying to, the mizzen topsail and the headsails draw again: only the main yards are aback.
    expect(r.me.ship.trim.mizzen.mode).toBe("auto");
    expect(r.me.ship.trim.head.mode).toBe("auto");
  });

  it("with the wind on the beam, inside a hundred and five seconds from over six knots", () => {
    const r = heaveTo(90, 13, "topsails");
    expect(r.from).toBeGreaterThan(6);
    expect(r.under2!).toBeLessThanOrEqual(105);
    expect(r.least).toBeGreaterThan(-0.75);
    expect(Math.abs(r.end)).toBeLessThan(0.75);
  });

  it("with the wind on the quarter she rounds to first, and is no slower than she was", () => {
    const r = heaveTo(150, 13, "topsails");
    expect(r.under2!).toBeLessThanOrEqual(115);
    expect(Math.abs(r.end)).toBeLessThan(0.75);
  });

  it("in force 5 under plain sail the topgallants of the masts he backs come in first, said once, and no mast is over its limit", () => {
    const r = heaveTo(60, 19, "plain sail");
    const said = r.events.filter((e) => e.type === "TakenInToBack");
    expect(said).toHaveLength(1);
    expect(describeEvent(said[0]!, r.w)).toBe("Master: Topgallants in before we back her, sir.");
    for (const id of ["main-topgallant", "mizzen-topgallant", "main-course", "fore-course"]) expect(r.me.ship.sails[id]!.stage, id).not.toBe("set");
    for (const [id, s] of Object.entries(r.most)) expect(s, id).toBeLessThanOrEqual(1);
    expect(r.events.some((e) => e.type === "SparCarriedAway")).toBe(false);
    expect(r.under2!).toBeLessThanOrEqual(75);
  });

  it("under whole topsails in the top of force 6 the yards are braced no further aback than the topmasts will bear", () => {
    const r = heaveTo(60, 24, "topsails");
    expect(r.most["main-top"]!).toBeLessThanOrEqual(1);
    expect(r.most["mizzen-top"]!).toBeLessThanOrEqual(1);
    expect(r.events.some((e) => e.type === "SparCarriedAway")).toBe(false);
    expect(Math.abs(r.end)).toBeLessThan(1);
    // Backed at once, with no thought for the topmast, it is over its limit.
    expect(heaveTo(60, 24, "topsails", { kind: "heave-to", atOnce: true }).most["main-top"]!).toBeGreaterThan(1.05);
  });

  it("at once: the yards are backed with everything set, and he says so", () => {
    const r = heaveTo(60, 19, "plain sail", { kind: "heave-to", atOnce: true });
    expect(r.events.some((e) => e.type === "TakenInToBack")).toBe(false);
    expect(r.most["main-topgallant"]!).toBeGreaterThan(1);
  });

  it("with a mark close ahead there is no time to shorten sail: he backs her as she is, and says so", () => {
    const w = frigateAtSea({ preset: "plain sail", heading: 60, windKn: 19, speedKn: 5 });
    issueOrder(w, { kind: "steer", heading: 60 });
    sail(w, 300);
    const me = ours(w), h = (me.ship.heading * Math.PI) / 180, { u, v } = me.ship, speed = Math.hypot(u, v);
    // A buoy 150 m off on her track over the ground.
    w.objects.push(createObject("can", { id: "c1", name: "No. 1", x: me.ship.x + (150 * (u * Math.sin(h) + v * Math.cos(h))) / speed, y: me.ship.y + (150 * (u * Math.cos(h) - v * Math.sin(h))) / speed }));
    issueOrder(w, { kind: "heave-to" });
    const events = sail(w, 30);
    expect(events.some((e) => e.type === "TakenInToBack")).toBe(false);
    const said = events.filter((e) => e.type === "BackedAtOnce");
    expect(said).toHaveLength(1);
    expect(describeEvent(said[0]!, w)).toBe("Master: No time to shorten sail, sir: aback as she is!");
    expect(me.crew.manoeuvre).toMatchObject({ kind: "heave-to", atOnce: true });
  });

  it("in stays the hands are at the braces: she is marked so through a tack and a wear, and not hove to or with a yard backed", () => {
    const w = frigateAtSea({ heading: 300, windKn: 13, speedKn: 6 });
    const me = ours(w);
    sail(w, 30);
    expect(me.ship.inStays).toBeUndefined();
    issueOrder(w, { kind: "tack" });
    sail(w, 40);
    expect(me.ship.inStays).toBe(true);
    sail(w, 400);
    expect(me.crew.manoeuvre).toBeNull();
    expect(me.ship.inStays).toBeUndefined();
    issueOrder(w, { kind: "wear" });
    sail(w, 20);
    expect(me.ship.inStays).toBe(true);
    sail(w, 600);
    expect(me.ship.inStays).toBeUndefined();
    issueOrder(w, { kind: "heave-to" });
    sail(w, 60);
    expect(me.ship.inStays).toBeUndefined();
  });
});
