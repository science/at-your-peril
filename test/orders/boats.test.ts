import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { toKnots } from "../../src/core/units.ts";
import { boatAlongside, boatVessel, FIRST_CUTTER, hoistIn, hoistOut } from "../../src/orders/boats.ts";
import { cloneWorld, meantVessels, ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent as eventText } from "../../src/present/text.ts";
import { perceive } from "../../src/present/view.ts";
import { hookOnWhen } from "../../src/crew/boats.ts";
import { isSet } from "../../src/ship/ship.ts";
import { worldToBody } from "../../src/ship/outline.ts";
import { frigateAtSea, sail } from "./support.ts";

/** A frigate lying nearly stopped under bare poles in force 3, the wind from the north. */
const lyingTo = (opts: { heading?: number; seed?: number; windKn?: number } = {}): World =>
  frigateAtSea({ preset: "bare poles", speedKn: 0, windKn: opts.windKn ?? 8.5, heading: opts.heading ?? 90, seed: opts.seed ?? 1 });

const types = (events: GameEvent[]) => events.map((e) => e.type);
const boatEvents = (events: GameEvent[]) => events.filter((e) => e.type.startsWith("Boat"));

/** Hoist the cutter out and run until she is manned alongside. */
function hoistedOut(w: World = lyingTo()): { w: World; events: GameEvent[] } {
  expect(hoistOut(w).ok).toBe(true);
  const events = sail(w, 2400, (t) => t.includes("BoatHoistedOut") || t.includes("BoatStove")); // force 6 takes twenty minutes
  return { w, events };
}

describe("a ship's boats in the world", () => {
  it("every ship has her boats, stowed, and a world is one ship until a boat is hoisted out", () => {
    const w = lyingTo();
    expect(Object.keys(ours(w).boats.boats)).toHaveLength(6);
    expect(w.ships).toHaveLength(1);
    expect(boatVessel(w)).toBeNull();
    sail(w, 60);
    expect(w.ships).toHaveLength(1);
  });
});

describe("hoist out the cutter", () => {
  it("takes about eight minutes in force 3, and then she lies manned alongside", () => {
    const w = lyingTo();
    const answer = hoistOut(w);
    expect(answer.ok && answer.seconds).toBeCloseTo(485, 6);
    const events = sail(w, 900, (t) => t.includes("BoatHoistedOut"));
    expect(w.t).toBeCloseTo(485, 0);
    expect(types(boatEvents(events))).toEqual(["BoatStage", "BoatStage", "BoatStage", "BoatStage", "BoatStage", "BoatInWater", "BoatStage", "BoatHoistedOut"]);
    expect(ours(w).boats.boats[FIRST_CUTTER]!.stage).toBe("afloat");
  });

  it("only the end is reported to the captain: the stages are for the log", () => {
    const { w, events } = hoistedOut();
    for (const e of boatEvents(events)) {
      if (e.type === "BoatHoistedOut") {
        expect(e.significance).toBe(2);
        expect(eventText(e, w)).toBe("First lieutenant: The cutter's in the water, sir, manned and lying alongside under our lee.");
      } else {
        expect(e.significance).toBe(0);
        expect(eventText(e, w)).toBeNull();
      }
    }
  });

  it("she becomes a vessel in the world when she takes the water, not before", () => {
    const w = lyingTo();
    hoistOut(w);
    sail(w, 360);
    expect(w.ships).toHaveLength(1);
    sail(w, 10);
    expect(w.ships).toHaveLength(2);
    const boat = boatVessel(w)!;
    expect(boat.id).toBe(FIRST_CUTTER);
    expect(boat.cls.id).toBe("cutter");
    expect(boat.ship.name).toBe("cutter");
    expect(Object.values(boat.ship.sails).some(isSet)).toBe(false); // her masts not yet stepped
    expect(boat.crew.boat).toBe(true);
  });

  it("she lies under the lee, abreast the main mast and clear of the side, whichever tack the ship lies on", () => {
    for (const heading of [90, 270, 45]) {
      const { w } = hoistedOut(lyingTo({ heading }));
      const me = ours(w), boat = boatVessel(w)!;
      const at = worldToBody(me.ship, boat.ship);
      const windOnStarboard = norm180(w.wind.meanDir - me.ship.heading) > 0;
      expect(Math.sign(at.y), `heading ${heading}`).toBe(windOnStarboard ? -1 : 1); // +y is starboard
      expect(Math.abs(at.x)).toBeLessThan(3);
      const clear = Math.abs(at.y) - me.cls.hull.beam / 2 - boat.cls.hull.beam / 2;
      expect(clear).toBeGreaterThan(0.3);
      expect(clear).toBeLessThan(2);
      expect(Math.abs(norm180(boat.ship.heading - me.ship.heading))).toBeLessThan(1e-6);
    }
  });

  it("on her boat rope she goes where the ship goes, touches nothing and troubles no officer", () => {
    const { w } = hoistedOut();
    expect(boatAlongside(w)).toBe(FIRST_CUTTER);
    expect(meantVessels(w).has(FIRST_CUTTER)).toBe(true);
    const me = ours(w), boat = boatVessel(w)!;
    const before = worldToBody(me.ship, boat.ship);
    const events = sail(w, 300);
    const after = worldToBody(me.ship, boat.ship);
    expect(after.x).toBeCloseTo(before.x, 6);
    expect(after.y).toBeCloseTo(before.y, 6);
    expect(toKnots(boat.ship.u)).toBeCloseTo(toKnots(me.ship.u), 6);
    expect(types(events).filter((t) => ["ContactStarted", "CloseQuarters", "Inquiry", "Struck"].includes(t))).toEqual([]);
  });

  it("while a boat is in the tackles or alongside, the master proposes no more sail: she is stopped on purpose", () => {
    const opportunities = (events: GameEvent[]) => events.filter((e) => e.type === "Inquiry" && e.data?.nature === "opportunity");
    const idle = lyingTo();
    expect(opportunities(sail(idle, 900)).length).toBeGreaterThan(0); // under bare poles in a fair breeze he speaks
    const w = lyingTo();
    hoistOut(w);
    expect(opportunities(sail(w, 900))).toEqual([]);
    expect(boatAlongside(w)).toBe(FIRST_CUTTER);
  });

  it("changes nothing else: the ship and the weather go on exactly as they would have", () => {
    const a = lyingTo(), b = lyingTo();
    hoistOut(a);
    sail(a, 700);
    sail(b, 700);
    expect(ours(a).ship.x).toBe(ours(b).ship.x);
    expect(ours(a).ship.y).toBe(ours(b).ship.y);
    expect(ours(a).ship.heading).toBe(ours(b).ship.heading);
    expect(a.wind.meanDir).toBe(b.wind.meanDir);
    expect(a.rng.next()).toBe(b.rng.next());
  });

  it("a copy of the world carries the boats, the work in hand and the boat rope", () => {
    const w = lyingTo();
    hoistOut(w);
    sail(w, 200);
    const copy = cloneWorld(w);
    const a = sail(w, 400), b = sail(copy, 400);
    expect(types(boatEvents(b))).toEqual(types(boatEvents(a)));
    expect(boatAlongside(copy)).toBe(FIRST_CUTTER);
    expect(boatVessel(copy)!.ship.x).toBe(boatVessel(w)!.ship.x);
  });

  it("status says what the hands are at, and for how long", () => {
    const w = lyingTo();
    expect(perceive(w).boats).toBeUndefined();
    hoistOut(w);
    sail(w, 200);
    expect(perceive(w).boats).toBe("Hoisting out the cutter: hooking on, five minutes more");
    sail(w, 300, (t) => t.includes("BoatHoistedOut"));
    expect(perceive(w).boats).toBe("The cutter lies alongside under our lee, manned");
  });

  it("is refused with a reason", () => {
    const w = lyingTo();
    hoistOut(w);
    expect(hoistOut(w)).toEqual({ ok: false, why: "in hand" });
    sail(w, 500);
    expect(hoistOut(w)).toEqual({ ok: false, why: "not stowed" });
    expect(hoistOut(lyingTo({ windKn: 30 }))).toEqual({ ok: false, why: "blowing too hard" });
  });
});

describe("hoist in the cutter", () => {
  it("from her boat rope: four and a quarter minutes, she leaves the world as she leaves the water, and is stowed", () => {
    const { w } = hoistedOut();
    const answer = hoistIn(w);
    expect(answer.ok && answer.seconds).toBeCloseTo(255, 6);
    sail(w, 59);
    expect(w.ships).toHaveLength(2);
    const events = sail(w, 300, (t) => t.includes("BoatStowed"));
    expect(w.ships).toHaveLength(1);
    expect(boatVessel(w)).toBeNull();
    expect(boatAlongside(w)).toBeNull();
    expect(meantVessels(w).has(FIRST_CUTTER)).toBe(false);
    const stowed = events.find((e) => e.type === "BoatStowed")!;
    expect(stowed.significance).toBe(2);
    expect(eventText(stowed, w)).toBe("First lieutenant: The cutter's stowed, sir.");
    expect(ours(w).boats.boats[FIRST_CUTTER]!.stage).toBe("stowed");
    expect(perceive(w).boats).toBeUndefined();
  });

  it("status names the stage", () => {
    const { w } = hoistedOut();
    hoistIn(w);
    sail(w, 70);
    expect(perceive(w).boats).toBe("Hoisting in the cutter: swaying up, three minutes more");
  });

  it("is refused unless she lies alongside on her boat rope", () => {
    expect(hoistIn(lyingTo())).toEqual({ ok: false, why: "not afloat" });
    const { w } = hoistedOut();
    ours(w).boatRope = null; // she has shoved off
    expect(hoistIn(w)).toEqual({ ok: false, why: "not alongside" });
    expect(meantVessels(w).has(FIRST_CUTTER)).toBe(false);
  });

  it("she can be hoisted out again", () => {
    const { w } = hoistedOut();
    hoistIn(w);
    sail(w, 300, (t) => t.includes("BoatStowed"));
    const again = hoistedOut(w);
    expect(types(again.events)).toContain("BoatHoistedOut");
    expect(w.ships).toHaveLength(2);
  });
});

describe("the boat stove", () => {
  /** A frigate with way on: plain sail in force 4, six knots and more. */
  const underWay = (seed: number) => frigateAtSea({ windKn: 13.5, speedKn: 7, seed });

  it("lowered at once with way on the ship ('lower her now'), she may be stove as she takes the water: reported at once, and no boat appears", () => {
    let stove = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const w = underWay(seed);
      expect(hoistOut(w).ok).toBe(true);
      hookOnWhen(ours(w).boats, "now"); // of herself she would wait at the falls for the way to come off (T187, 5)
      const events = sail(w, 1200, (t) => t.includes("BoatHoistedOut") || t.includes("BoatStove"));
      const end = events.at(-1)!;
      if (end.type !== "BoatStove") { expect(w.ships).toHaveLength(2); continue; }
      stove++;
      expect(end.significance).toBe(3);
      expect(end.data).toMatchObject({ boat: FIRST_CUTTER, cause: "way", kind: "hoist-out" });
      expect(eventText(end, w)).toBe("First lieutenant: The cutter's stove, sir! She was dashed against the side as she took the water: we have too much way on.");
      expect(w.ships).toHaveLength(1);
      expect(ours(w).boats.boats[FIRST_CUTTER]!.stage).toBe("stove");
      expect(perceive(w).boats).toBe("The cutter is stove");
      expect(hoistOut(w)).toEqual({ ok: false, why: "stove" });
    }
    expect(stove).toBeGreaterThan(3); // at seven knots the chance is nine in ten
  });

  it("hoisting in with way on, she may be stove as she is hooked on: she is gone from the world", () => {
    let stove = 0;
    for (let seed = 1; seed <= 8 && !stove; seed++) {
      const { w } = hoistedOut(lyingTo({ seed }));
      // The ship gathers way while the boat lies alongside.
      ours(w).ship.u = 3.5;
      hoistIn(w);
      const events = sail(w, 80, (t) => t.includes("BoatStove") || t.includes("BoatOutOfWater"));
      const end = events.at(-1)!;
      if (end.type !== "BoatStove") continue;
      stove++;
      expect(end.data).toMatchObject({ cause: "way", kind: "hoist-in" });
      expect(eventText(end, w)).toBe("First lieutenant: The cutter's stove, sir! She was dashed against the side as we hooked on: we have too much way on.");
      expect(w.ships).toHaveLength(1);
      expect(boatAlongside(w)).toBeNull();
    }
    expect(stove).toBe(1);
  });

  it("in force 6 it is the sea", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const w = lyingTo({ windKn: 24.5, seed });
      const { events } = hoistedOut(w);
      const end = events.at(-1)!;
      if (end.type !== "BoatStove") continue;
      expect(eventText(end, w)).toBe("First lieutenant: The cutter's stove, sir! The sea threw her against the side as she took the water.");
      return;
    }
    expect.fail("no seed in twelve stove her in force 6");
  });
});
