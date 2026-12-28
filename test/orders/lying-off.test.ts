/**
 * Hove to short of the cove by the master's rule (the lee room, J7 4: "twenty-one cables short of the cove: I'd not lie
 * closer in this wind"), she is lying off as the orders ask: the first lieutenant does not go on telling the captain
 * where the cove bears (ce's play of the landing at seed 3, the coordinator's word, 2026-12-18). He says it again if
 * she drifts more than a few cables from where she was hove to, or when the light is due. Where she was hove to is kept
 * by the master's reckoning, and moves with it when a line of soundings puts his reckoning right.
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { CABLE } from "../../src/core/units.ts";
import { reckonedOf, shiftReckoned } from "../../src/orders/dead-reckoning.ts";
import { landingStep } from "../../src/orders/landing-aims.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

function until(w: World, done: (e: GameEvent) => boolean, most: number): GameEvent[] {
  const all: GameEvent[] = [];
  for (const end = w.t + most; w.t < end;) {
    const es = stepWorld(w);
    all.push(...es);
    if (es.some(done)) break;
  }
  return all;
}
const run = (w: World, s: number) => until(w, () => false, s);
const reminders = (es: GameEvent[]) => es.filter((e) => e.type === "LevelReminder").map((e) => String(e.data!.words));

/**
 * The landing at seed 2, darkened, made for the cove: the master heaves her to short of it, near slack water. (Seed 3 before T224:
 * with the stream along the shore she beats against the flood there till eight.) Played once, each test given its own copy.
 */
const heldShort = keptWorld(() => {
  const w = landingLevel(2);
  w.lanterns![0]!.from = 13 * 3600; // their light not yet due (at the dusk plan's half past five it would be, T206), nor within the hour after she is hove to at four minutes to eight
  ours(w).lights = "darkened";
  issueOrder(w, { kind: "make-for", target: "cove", name: "the cove" });
  const es = until(w, (e) => e.type === "OrderCompleted" && e.data!.kind === "make-for", 4 * 3600);
  const done = es.find((e) => e.type === "OrderCompleted" && e.data!.kind === "make-for")!;
  expect(Number(done.data!.short)).toBeGreaterThan(15);
  return w;
});

describe("hove to short of the cove by the master's rule", () => {
  it("is lying off: no reminder of where the cove bears while she lies within three cables of where she was hove to", () => {
    const w = heldShort();
    expect(landingStep(w)!.aim).toMatch(/^Lie off the cove, darkened, until nine/);
    // T170's 29th: hove to at six points (T141) she forereaches about 0.6 knots (834 m in 45 minutes; a quarter of a
    // knot before), so three cables take her about half an hour.
    const held = { x: ours(w).ship.x, y: ours(w).ship.y };
    // How long depends on the stream (T224), so by the distance and not by the clock: twelve minutes at the least (nine-tenths of a knot of stream and half a knot of her own way take fifteen).
    const off = () => Math.hypot(ours(w).ship.x - held.x, ours(w).ship.y - held.y), from = w.t;
    while (off() < 2.8 * CABLE && w.t < from + 45 * 60) expect(reminders(run(w, 60))).toEqual([]);
    expect(w.t - from).toBeGreaterThan(12 * 60);
  });

  it("drifted more than three cables from where she was hove to, the first lieutenant says where the cove bears again", () => {
    const w = heldShort(), me = ours(w);
    // Ship and reckoning carried four cables to the north together: she has drifted, and the master knows it.
    me.ship.y += 4 * CABLE;
    w.reckoned!.y += 4 * CABLE;
    expect(landingStep(w)!.remind).toMatch(/The cove bears/);
  });

  it("a line of soundings that puts the master's reckoning right moves where she was hove to with it", () => {
    const w = heldShort(), held = { ...w.levelOrders!.heldShort! };
    const r = reckonedOf(w);
    expect(Math.hypot(held.x - r.x, held.y - r.y)).toBeLessThan(CABLE);
    // As keepReckoning does on a line of soundings: everything he keeps in his reckoning's frame shifted together.
    shiftReckoned(w, 2000, 0);
    expect(reckonedOf(w).x).toBeCloseTo(r.x + 2000, 6);
    expect(w.levelOrders!.heldShort!.x).toBeCloseTo(held.x + 2000, 6);
    expect(landingStep(w)!.remind).toBeUndefined();
  });
});
