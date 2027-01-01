import { describe, expect, it } from "vitest";
import { F5_WEATHERLINESS, frigateAtSea, sail } from "./support.ts";
import { addVessel, ours, removeVessel, type GameEvent, type World } from "../../src/orders/world.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { createObject } from "../../src/objects/objects.ts";
import { bookOf, keepKnown, knownOf } from "../../src/orders/known.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { FIRST_CUTTER, hoistOut } from "../../src/orders/boats.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";

const miles = (n: number) => n * NAUTICAL_MILE;

/** A stranger lying still `nm` miles north of ours, which is hove to. */
function stranger(w: World, nm: number) {
  const me = ours(w).ship;
  return addVessel(w, { id: "stranger", cls: APOLLO, name: "Hermione", preset: "bare poles", heading: 270, speedKn: 0, x: me.x, y: me.y + miles(nm), weatherliness: F5_WEATHERLINESS });
}

describe("what the ship knows of each thing (the-captains-view.md, model 3)", () => {
  it("knows from the start what is in sight at the start, and hails nothing for it", () => {
    const w = frigateAtSea({ preset: "bare poles", speedKn: 0 });
    stranger(w, 2);
    const events = sail(w, 30);
    expect(events.filter((e) => e.type === "Sighted")).toEqual([]);
    expect(knownOf(ours(w), "stranger")).toMatchObject({ first: { t: 0.5 }, deck: true });
  });

  it("a boat of ours hoisted in again is out of the book, and not in sight from the masthead for ever (the user, 2026-12-31: 'Masthead: jolly-boat, 172 min ago')", () => {
    const w = frigateAtSea({ preset: "bare poles", heading: 0, windKn: 8.5, speedKn: 0 });
    hoistOut(w); sail(w, 900, (types) => types.includes("BoatHoistedOut"));
    // Three cables off, as when she was coming back: beside the ship she is not the lookout's to report.
    Object.assign(w.ships.find((s) => s.id === FIRST_CUTTER)!.ship, { x: ours(w).ship.x + 550, y: ours(w).ship.y }); delete ours(w).boatRope; keepKnown(w, ours(w));
    expect(knownOf(ours(w), FIRST_CUTTER)).not.toBeNull();
    bookOf(ours(w)).list[FIRST_CUTTER]!.masthead = true; removeVessel(w, FIRST_CUTTER); keepKnown(w, ours(w));
    expect(knownOf(ours(w), FIRST_CUTTER)).toBeNull(); expect(captainFrame(w).reported).toEqual([]);
  });

  it("the hoy, which is no ship of the engine's but a thing afloat with a motion of her own, is in sight still when the book is made up", () => {
    const w = SCENARIOS.hoy!.create(1); sail(w, 5);
    expect(w.ships.some((x) => x.id === "hoy")).toBe(false); expect(knownOf(ours(w), "hoy")).toMatchObject({ kind: "vessel", masthead: true });
  });

  it("hails a sail first seen once the lookout has had her a while, and records when and by whom", () => {
    const w = frigateAtSea({ preset: "bare poles", speedKn: 0 });
    const her = stranger(w, 4.2);
    sail(w, 10);
    expect(knownOf(ours(w), "stranger")).toBeNull();
    her.ship.y = ours(w).ship.y + miles(3);
    const events = sail(w, 300);
    const hail = events.find((e) => e.type === "Sighted");
    expect(hail).toBeDefined();
    expect(hail!.data).toMatchObject({ id: "stranger" });
    expect(hail!.significance).toBe(2);
    const c = knownOf(ours(w), "stranger")!;
    expect(c.first.t).toBeGreaterThan(10);
    expect(c.first.t).toBe(hail!.t);
  });

  it("keeps where she was last seen, and the watch's figure, when she is lost", () => {
    const w = frigateAtSea({ preset: "bare poles", speedKn: 0 });
    const her = stranger(w, 2);
    sail(w, 120);
    const before = knownOf(ours(w), "stranger")!;
    expect(before.figure).toBeDefined();
    const me = ours(w).ship;
    w.visibility = { clear: miles(8), fog: { banks: [{ x: me.x, y: me.y + miles(1), radius: 600 }], thick: 100, edge: 150, drift: { east: 0, north: 0 } } };
    const events: GameEvent[] = [];
    let lostAt: { x: number; y: number } | null = null;
    for (let i = 0; i < 60 && !lostAt; i++) {
      const step = sail(w, 0.5);
      events.push(...step);
      if (step.some((e) => e.type === "LostToSight")) lostAt = { x: her.ship.x, y: her.ship.y };
    }
    expect(events.find((e) => e.type === "LostToSight")?.data).toMatchObject({ id: "stranger", fog: true });
    const c = knownOf(ours(w), "stranger")!;
    expect(c.deck).toBe(false);
    expect(c.lostAt).toBeDefined();
    expect(c.figure).toBeDefined();
    expect(Math.abs(c.last.x - lostAt!.x)).toBeLessThan(5);
    // The fog lifts: she is seen again, and reported.
    delete w.visibility;
    const again = sail(w, 30);
    expect(again.find((e) => e.type === "SightedAgain")?.data).toMatchObject({ id: "stranger" });
    expect(knownOf(ours(w), "stranger")!.lostAt).toBeUndefined();
  });

  it("reports a buoy lost in the fog, but not one dropped astern out of sight", () => {
    const w = frigateAtSea({ preset: "bare poles", speedKn: 0 });
    const me = ours(w).ship;
    w.objects.push(createObject("can", { id: "no1", name: "No. 1 buoy", x: me.x, y: me.y + miles(1) }));
    sail(w, 10);
    w.visibility = { clear: miles(8), fog: { banks: [{ x: me.x, y: me.y + miles(0.5), radius: 400 }], thick: 100, edge: 100, drift: { east: 0, north: 0 } } };
    expect(sail(w, 10).find((e) => e.type === "LostToSight")?.data).toMatchObject({ id: "no1" });
    delete w.visibility;
    sail(w, 10);
    w.objects[0]!.y = me.y + miles(2.6);
    expect(sail(w, 10).find((e) => e.type === "LostToSight")).toBeUndefined();
  });

  it("keeps a record on every ship, and draws nothing from the world's chance", () => {
    const w = frigateAtSea({ preset: "bare poles", speedKn: 0 });
    const her = stranger(w, 2);
    sail(w, 10);
    expect(Object.keys(bookOf(her).list)).toContain("apollo");
    const before = w.rng.getState();
    keepKnown(w, ours(w));
    keepKnown(w, her);
    expect(w.rng.getState()).toEqual(before);
  });
});
