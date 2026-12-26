/** Three vessels come out from under a battery to look at a King's ship (src/orders/sortie.ts, docs/design/called-on-deck.md). */
import { describe, expect, test } from "vitest";
import { calledOnDeckLevel } from "../../src/cli/called-on-deck-level.ts";
import { rangeTo } from "../../src/core/relative.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { canCut, refugeOf, sailingTime, shipOf } from "../../src/orders/sortie.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";

const WEST = { from: 260, kn: 13 };
function runOn(w: World, seconds: number, until?: (w: World) => boolean): GameEvent[] {
  const out: GameEvent[] = [], end = w.t + seconds;
  while (w.t < end && !until?.(w)) out.push(...stepWorld(w));
  return out;
}
const said = (events: GameEvent[], what: string) => events.filter((e) => e.type === "SeaMeeting" && e.data?.what === what);

describe("how they would sail", () => {
  test("a passage to windward takes longer than the same passage before the wind", () => {
    const w = calledOnDeckLevel(1, WEST), brig = shipOf(w, "sentinelle")!, a = { x: -8000, y: -11000 }, b = { x: -4000, y: -11000 };
    expect(sailingTime(w, brig, b, a)).toBeGreaterThan(1.5 * sailingTime(w, brig, a, b));
  });
  test("a sloop between a vessel and her port can cut her off, and one far astern of her cannot", () => {
    const w = calledOnDeckLevel(1, WEST), brig = shipOf(w, "sentinelle")!, us = ours(w), home = refugeOf(w.sortie!, "binic")!;
    Object.assign(brig.ship, { x: -2000, y: -10800 });
    Object.assign(us.ship, { x: -5000, y: -10800 });
    expect(canCut(w, brig, us, home)).not.toBeNull();
    Object.assign(brig.ship, { x: -9300, y: -11000 });
    Object.assign(us.ship, { x: 2000, y: -10800 });
    expect(canCut(w, brig, us, home)).toBeNull();
  });
});

describe("the three of them", () => {
  test("come out toward her, and our officers differ about it", () => {
    const w = calledOnDeckLevel(1, WEST), brig = shipOf(w, "sentinelle")!, d = rangeTo(brig.ship, ours(w).ship);
    const events = runOn(w, 300);
    expect(rangeTo(brig.ship, ours(w).ship)).toBeLessThan(d - 500);
    const counsel = said(events, "counsel").map((e) => e.data!.who);
    expect(counsel).toEqual(["master", "first-lieutenant"]);
  });
  test("follow her when she makes off, and go home when they have come as far as they dare", () => {
    const w = calledOnDeckLevel(1, WEST);
    w.sortie!.daring = 0.7;
    w.sortie!.leash = 4 * NAUTICAL_MILE;
    issueOrder(w, { kind: "steer", heading: 90 });
    const events = runOn(w, 2 * 3600, (x) => x.sortie!.mood === "home");
    expect(w.sortie!.mood).toBe("home");
    expect(w.sortie!.why).toBe("far");
    expect(said(events, "following")).toHaveLength(1);
    w.sortie!.again = 1; // and they are not to come out again
    runOn(w, 3 * 3600, (x) => x.sortie!.ships.every((s) => s.in));
    expect(w.sortie!.ships.every((s) => s.in)).toBe(true);
  });
  test("never take the ground, whatever she does, unless they mean to", () => {
    for (const [seed, heading] of [[1, 90], [2, 60], [3, 120]] as const) {
      const w = calledOnDeckLevel(seed);
      issueOrder(w, { kind: "steer", heading });
      runOn(w, 1500);
      issueOrder(w, { kind: "chase", target: "sentinelle", name: "Sentinelle", how: "pursue" });
      for (let i = 0; i < 90 && !w.convoy!.ended; i++) { runOn(w, 60); for (const s of w.sortie!.ships) if (s.beaching === undefined) expect(shipOf(w, s.id)!.ship.aground, `${s.id} at seed ${seed}, ${w.t}`).toBeFalsy(); }
    }
  });
});
