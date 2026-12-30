import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { Rng } from "../../src/core/rng.ts";
import { bearingTo } from "../../src/core/relative.ts";
import { toKnots } from "../../src/core/units.ts";
import { alongsideMarks, awayBoat, layCourse, officerOf, planFor, recallBoat, wayFor } from "../../src/orders/boat-officer.ts";
import { boatAlongside, boatInPlace, boatVessel, boatsReport, FIRST_CUTTER, hoistIn, hoistOut } from "../../src/orders/boats.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { meantVessels, ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent as eventText } from "../../src/present/text.ts";
import { isSet } from "../../src/ship/ship.ts";
import { worldToBody } from "../../src/ship/outline.ts";
import { frigateAtSea, sail } from "./support.ts";

const CABLE = 185.2;

/** A frigate lying nearly stopped under bare poles, heading east, the wind from the north (force 3 unless told). */
const lyingTo = (opts: { seed?: number; windKn?: number } = {}): World =>
  frigateAtSea({ preset: "bare poles", speedKn: 0, windKn: opts.windKn ?? 8.5, heading: 90, seed: opts.seed ?? 1 });

/** The cutter hoisted out and manned, on her boat rope. */
function manned(w: World = lyingTo()): World {
  expect(hoistOut(w).ok).toBe(true);
  sail(w, 2400, (t) => t.includes("BoatHoistedOut"));
  expect(boatAlongside(w)).toBe(FIRST_CUTTER);
  return w;
}

const of = (events: GameEvent[], type: string) => events.filter((e) => e.type === type);
const range = (w: World) => Math.hypot(boatVessel(w)!.ship.x - ours(w).ship.x, boatVessel(w)!.ship.y - ours(w).ship.y);

describe("the course laid for the boat (the-boat-ahead.md, model 3)", () => {
  const legsOf = (course: { x: number; y: number }[], from = { x: 0, y: 0 }) =>
    course.map((p, i) => {
      const a = i === 0 ? from : course[i - 1]!;
      return { heading: bearingTo(a, p), length: Math.hypot(p.x - a.x, p.y - a.y) };
    });

  it("is four legs, every one a reach on the tack given, 70 to 140 degrees off the wind and three to five cables long", () => {
    for (let seed = 1; seed <= 40; seed++) {
      for (const side of [1, -1] as const) {
        const legs = legsOf(layCourse(new Rng(seed), { x: 0, y: 0 }, 30, side));
        expect(legs).toHaveLength(4);
        for (const leg of legs) {
          const twa = norm180(30 - leg.heading); // + = the wind on the starboard side
          expect(Math.sign(twa)).toBe(side);
          expect(Math.abs(twa)).toBeGreaterThanOrEqual(70 - 1e-6);
          expect(Math.abs(twa)).toBeLessThanOrEqual(140 + 1e-6);
          expect(leg.length).toBeGreaterThanOrEqual(3 * CABLE - 1e-6);
          expect(leg.length).toBeLessThanOrEqual(5 * CABLE + 1e-6);
        }
      }
    }
  });

  it("alters course by at least two points at every turn, so each turn is worth a signal", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const legs = legsOf(layCourse(new Rng(seed), { x: 0, y: 0 }, 200, 1));
      for (let i = 1; i < legs.length; i++) expect(Math.abs(norm180(legs[i]!.heading - legs[i - 1]!.heading))).toBeGreaterThanOrEqual(22.5 - 1e-6);
    }
  });

  it("begins where she lies, is the same for the same dice and differs with them", () => {
    const a = layCourse(new Rng(7), { x: 100, y: -50 }, 0, 1), b = layCourse(new Rng(7), { x: 100, y: -50 }, 0, 1), c = layCourse(new Rng(8), { x: 100, y: -50 }, 0, 1);
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
    expect(Math.hypot(a[0]!.x - 100, a[0]!.y + 50)).toBeLessThanOrEqual(5 * CABLE + 1e-6);
  });
});

describe("the sail he carries", () => {
  it("is both lugs to force 4, a reef in the main in force 5, two reefs in force 6, and the storm lug beyond", () => {
    expect(planFor(8)).toBe("both lugs");
    expect(planFor(16)).toBe("both lugs");
    expect(planFor(19)).toBe("reefed main lug");
    expect(planFor(25)).toBe("double-reefed lugs");
    expect(planFor(30)).toBe("double-reefed fore lug");
  });

  it("is not shaken out again until the wind has fallen two knots under the limit", () => {
    expect(planFor(16, "reefed main lug")).toBe("reefed main lug");
    expect(planFor(14.9, "reefed main lug")).toBe("both lugs");
    expect(planFor(21, "double-reefed lugs")).toBe("double-reefed lugs");
    expect(planFor(19, "double-reefed lugs")).toBe("reefed main lug");
  });
});

describe("away the cutter", () => {
  it("is refused until she lies manned on her boat rope", () => {
    const w = lyingTo();
    expect(awayBoat(w)).toEqual({ ok: false, why: "not afloat" });
    hoistOut(w);
    sail(w, 400);
    expect(boatVessel(w)).not.toBeNull(); // in the water, her crew going down into her
    expect(awayBoat(w)).toEqual({ ok: false, why: "in hand" });
    expect(recallBoat(w)).toEqual({ ok: false, why: "not away" });
  });

  it("she makes sail on her boat rope first, and casts off when it draws", () => {
    const w = manned();
    expect(awayBoat(w)).toEqual({ ok: true });
    expect(awayBoat(w)).toEqual({ ok: false, why: "away" });
    expect(boatAlongside(w)).toBe(FIRST_CUTTER);
    expect(officerOf(w)!.duty).toBe("making-sail");
    expect(boatsReport(w, () => "")).toBe("The cutter lies alongside under our lee, making sail");
    expect(hoistIn(w)).toEqual({ ok: false, why: "making sail" });
    const events = sail(w, 60, (t) => t.includes("BoatAway"));
    expect(of(events, "BoatAway")).toHaveLength(1);
    expect(w.t).toBeLessThan(485 + 40);
    expect(boatAlongside(w)).toBeNull();
    const boat = boatVessel(w)!;
    expect(isSet(boat.ship.sails["fore-lug"]!) && isSet(boat.ship.sails["main-lug"]!)).toBe(true);
    expect(officerOf(w)!.duty).toBe("leading");
    expect(officerOf(w)!.course).toHaveLength(4);
  });

  it("recalled before she has cast off, her sails come down again and she lies as she lay", () => {
    const w = manned();
    awayBoat(w);
    sail(w, 5);
    expect(recallBoat(w)).toEqual({ ok: true });
    expect(officerOf(w)).toBeNull();
    const events = sail(w, 120);
    expect(boatAlongside(w)).toBe(FIRST_CUTTER);
    expect(of(events, "BoatAway")).toEqual([]);
    expect(Object.values(boatVessel(w)!.ship.sails).some((x) => isSet(x))).toBe(false);
    expect(hoistIn(w).ok).toBe(true);
  });

  it("she stands away on the ship's tack, to leeward and ahead, touching nothing", () => {
    const w = manned();
    awayBoat(w);
    const events = sail(w, 150);
    const boat = boatVessel(w)!;
    expect(toKnots(boat.ship.u)).toBeGreaterThan(2.5);
    expect(range(w)).toBeGreaterThan(100);
    const from = worldToBody(ours(w).ship, boat.ship);
    expect(from.y).toBeGreaterThan(0); // the wind on the larboard side: she went away to starboard, to leeward
    expect(of(events, "ContactStarted")).toEqual([]);
    expect(of(events, "CloseQuarters")).toEqual([]);
    expect(norm180(w.wind.meanDir - boat.ship.heading)).toBeLessThan(0); // the wind on her larboard side, as on ours
  });

  it("is reported once, and the status says she is away", () => {
    const w = manned();
    awayBoat(w);
    const events = sail(w, 90);
    const away = of(events, "BoatAway");
    expect(away).toHaveLength(1);
    expect(away[0]!.significance).toBe(1);
    expect(eventText(away[0]!, w)).toBe("First lieutenant: The cutter's away, sir.");
    expect(boatsReport(w, () => "")).toBe("The cutter is away, standing on her course");
  });

  it("she is meant to be close while she shoves off, and no longer once she is clear", () => {
    const w = manned();
    awayBoat(w);
    sail(w, 60, (t) => t.includes("BoatAway"));
    expect(meantVessels(w).has(FIRST_CUTTER)).toBe(true);
    sail(w, 180);
    expect(meantVessels(w).has(FIRST_CUTTER)).toBe(false);
  });

  it("sails every leg of her course in turn, then lowers her sails and lies to: the captain is told", () => {
    const w = manned();
    awayBoat(w);
    const events = sail(w, 60, (t) => t.includes("BoatAway"));
    const course = officerOf(w)!.course;
    const nearest = course.map(() => Infinity);
    let legSeen = 0;
    for (let i = 0; i < 2 * 3600 * 2 && officerOf(w)!.duty === "leading"; i++) {
      events.push(...stepWorld(w));
      const b = boatVessel(w)!.ship, o = officerOf(w)!;
      expect(o.leg).toBeGreaterThanOrEqual(legSeen);
      legSeen = o.leg;
      course.forEach((p, n) => { nearest[n] = Math.min(nearest[n]!, Math.hypot(b.x - p.x, b.y - p.y)); });
    }
    expect(officerOf(w)!.duty).toBe("lying-to");
    for (const d of nearest) expect(d).toBeLessThan(30);
    expect(w.t).toBeLessThan(485 + 75 * 60); // sixteen cables or so at four knots and more
    const lying = of(events, "BoatLyingTo");
    expect(lying).toHaveLength(1);
    expect(lying[0]!.significance).toBe(2);
    expect(eventText(lying[0]!, w)).toBe("First lieutenant: The cutter has lowered her sails, sir: she lies to, waiting for our signal to come alongside and be hoisted in.");
    sail(w, 60);
    const boat = boatVessel(w)!;
    expect(Object.values(boat.ship.sails).some((s) => isSet(s))).toBe(false);
    expect(toKnots(Math.abs(boat.ship.u))).toBeLessThan(1.5);
    expect(boatsReport(w, () => "")).toBe("The cutter is away, lying to");
  });

  it("reefs when it comes on to blow", () => {
    const w = manned(lyingTo({ windKn: 14 }));
    awayBoat(w);
    sail(w, 90);
    expect(officerOf(w)!.plan).toBe("both lugs");
    w.wind.meanSpeed = 19 * 0.514444;
    sail(w, 120);
    expect(officerOf(w)!.plan).toBe("reefed main lug");
    expect(boatVessel(w)!.ship.sails["main-lug"]!.reef).toBe(1);
  });

  it("our own ship and the weather go on exactly as they would have with the boat left alongside", () => {
    const a = manned(), b = manned();
    awayBoat(a);
    sail(a, 600);
    sail(b, 600);
    expect(a.ships[0]!.ship).toEqual(b.ships[0]!.ship);
    expect(a.wind).toEqual(b.wind);
    expect(a.rng.getState()).toEqual(b.rng.getState());
  });
});

describe("lying to at the end of her course", () => {
  it("her crew hold her with the oars: no way ahead or astern, only her drift to leeward", () => {
    for (const windKn of [8.5, 14]) {
      const w = manned(lyingTo({ windKn }));
      awayBoat(w);
      sail(w, 2 * 3600, (t) => t.includes("BoatLyingTo"));
      sail(w, 60); // her way comes off
      const boat = boatVessel(w)!, from = { x: boat.ship.x, y: boat.ship.y };
      let most = 0;
      for (let i = 0; i < 600; i++) { stepWorld(w); most = Math.max(most, Math.abs(toKnots(boat.ship.u))); }
      expect(most, `${windKn} kn`).toBeLessThan(0.3);
      // Five minutes on she has gone down the wind (from the north), not along her keel.
      const east = boat.ship.x - from.x, north = boat.ship.y - from.y;
      expect(north, `${windKn} kn`).toBeLessThan(0);
      expect(Math.abs(east), `${windKn} kn`).toBeLessThan(40);
      expect(Math.hypot(east, north), `${windKn} kn`).toBeLessThan(150); // under a knot
    }
  });
});

describe("the way in to the ship's side", () => {
  const HALF_BEAMS = 5.8 + 0.925;
  /** How far off the wind a track lies, the wind coming from `shipTwa` off the ship's head on her weather side. */
  const out = (lee: 1 | -1, p: { x: number; y: number }) => lee * p.y;

  it("his place is under the lee, clear of the side, and the gate lies to leeward of it, a run in away", () => {
    for (const lee of [1, -1] as const) {
      for (const shipTwa of [30, 60, 90, 120, 150]) {
        const m = alongsideMarks(HALF_BEAMS, lee, shipTwa);
        expect(m.place.x).toBe(0);
        expect(out(lee, m.place)).toBeCloseTo(HALF_BEAMS + 0.8, 6);
        expect(out(lee, m.gate)).toBeGreaterThan(out(lee, m.place) + 15);
        expect(Math.hypot(m.gate.x - m.place.x, m.gate.y - m.place.y)).toBeCloseTo(120, 6);
        expect(out(lee, m.track)).toBeLessThan(0); // he runs in toward her side
      }
    }
  });

  it("beside a ship hove to close to the wind he cannot run up from astern: he comes from ahead, on the other tack, on a reach", () => {
    const m = alongsideMarks(HALF_BEAMS, 1, 62);
    expect(m.way).toBe("aft");
    expect(m.gate.x).toBeGreaterThan(60); // ahead of her
    expect(m.twa).toBeCloseTo(82, 0); // a close reach: he can luff to check his way, and bear away to keep it
  });

  it("beside a ship lying broad off the wind he runs up from astern, heading much as she heads", () => {
    const m = alongsideMarks(HALF_BEAMS, 1, 140);
    expect(m.way).toBe("fore");
    expect(m.gate.x).toBeLessThan(-60);
    expect(m.twa).toBeCloseTo(82, 0);
  });

  it("he never runs in at less than 14 degrees to her side: a ship lying to yaws, and her bow would swing across his path", () => {
    for (const shipTwa of [30, 62, 75, 90, 105, 140]) {
      const m = alongsideMarks(HALF_BEAMS, 1, shipTwa);
      expect(Math.abs(m.track.y)).toBeGreaterThanOrEqual(Math.sin((14 * Math.PI) / 180) - 1e-9);
    }
  });

  it("beside a ship lying beam on, either way in is as near the wind as he can take it: he keeps the one he has", () => {
    const m = alongsideMarks(HALF_BEAMS, 1, 90);
    expect(m.way).toBe("fore");
    expect(m.twa).toBeCloseTo(76, 0);
    expect(alongsideMarks(HALF_BEAMS, 1, 90, "aft").way).toBe("aft");
    expect(alongsideMarks(HALF_BEAMS, 1, 62, "fore").way).toBe("aft"); // but not when the other is far better
  });

  it("the way he allows himself falls as he closes: a knot and a half within a heaving line's reach, full way a cable off", () => {
    expect(toKnots(wayFor(0))).toBeCloseTo(toKnots(0.8), 6);
    expect(toKnots(wayFor(25))).toBeCloseTo(toKnots(0.8), 6);
    expect(toKnots(wayFor(60))).toBeGreaterThan(3);
    expect(toKnots(wayFor(60))).toBeLessThan(4);
    expect(toKnots(wayFor(185))).toBeGreaterThan(6);
    for (let d = 0; d < 200; d += 5) expect(wayFor(d + 5)).toBeGreaterThanOrEqual(wayFor(d));
  });
});

describe("recall the cutter", () => {
  /** The cutter three minutes away on her course, the frigate still lying to. */
  function away(w: World = manned(), seconds = 180): World {
    expect(awayBoat(w).ok).toBe(true);
    sail(w, 60, (t) => t.includes("BoatAway"));
    sail(w, seconds);
    return w;
  }

  /** A frigate hove to under topsails, lying about 65 degrees off the wind, with her cutter manned alongside. */
  function hoveTo(windKn: number, seed: number): World {
    const w = frigateAtSea({ preset: "topsails", speedKn: 3, windKn, heading: 60, seed });
    issueOrder(w, { kind: "heave-to" });
    sail(w, 300);
    return manned(w);
  }

  it("she leaves her course and comes back to catch her boat rope under the lee", () => {
    const w = away();
    expect(range(w)).toBeGreaterThan(200);
    expect(recallBoat(w)).toEqual({ ok: true });
    sail(w, 95); // the recall goes up (20 to 40 s), and her officer sees and reads it (15 to 50 s)
    expect(recallBoat(w)).toEqual({ ok: false, why: "returning" });
    expect(officerOf(w)!.duty).toBe("returning");
    expect(boatsReport(w, () => "")).toBe("The cutter is returning");
    const events = sail(w, 1800, (t) => t.includes("BoatAlongside"));
    const back = of(events, "BoatAlongside");
    expect(back).toHaveLength(1);
    expect(back[0]!.significance).toBe(2);
    expect(eventText(back[0]!, w)).toBe("First lieutenant: The cutter's alongside, sir, on her boat rope.");
    expect(boatAlongside(w)).toBe(FIRST_CUTTER);
    expect(officerOf(w)).toBeNull();
    expect(worldToBody(ours(w).ship, boatVessel(w)!.ship).y).toBeGreaterThan(0); // under the lee
    expect(w.t).toBeLessThan(485 + 30 + 180 + 95 + 15 * 60); // she had stood three minutes to leeward, and must beat back
    sail(w, 60);
    expect(Object.values(boatVessel(w)!.ship.sails).some((s) => isSet(s))).toBe(false); // her sails come down
    expect(hoistIn(w).ok).toBe(true);
  });

  it("under the lee a line is hove to her, and she is hauled in to her place: only then is she alongside", () => {
    const w = away();
    recallBoat(w);
    const before: GameEvent[] = [];
    while (!ours(w).boatRope && w.t < 3600) before.push(...stepWorld(w));
    const rope = ours(w).boatRope!, me = ours(w), boat = boatVessel(w)!;
    expect(rope.vessel).toBe(FIRST_CUTTER);
    expect(of(before, "BoatAlongside")).toEqual([]);
    // Where the line reached her: under the lee, clear of the side, within a heaving line's throw of her place.
    const at = worldToBody(me.ship, boat.ship), place = rope.to!;
    const off = Math.hypot(at.x - place.x, at.y - place.y);
    expect(off).toBeLessThan(25.5);
    expect(off).toBeGreaterThan(3);
    expect(at.y).toBeGreaterThan(place.y);
    expect(officerOf(w)).toBeNull();
    expect(boatInPlace(w)).toBeNull();
    expect(boatsReport(w, () => "")).toBe("The cutter has our line, and is hauling alongside");
    expect(hoistIn(w)).toEqual({ ok: false, why: "not alongside" });
    expect(awayBoat(w)).toEqual({ ok: false, why: "hauling in" });
    expect(recallBoat(w)).toEqual({ ok: false, why: "not away" });
    // Hauled in at a walking pace, her head coming round to the ship's.
    const t0 = w.t;
    const events = sail(w, 120, (t) => t.includes("BoatAlongside"));
    expect(of(events, "BoatAlongside")).toHaveLength(1);
    expect(w.t - t0).toBeGreaterThan(off - 2); // a metre a second
    expect(w.t - t0).toBeLessThan(off + 25);
    expect(boatInPlace(w)).toBe(FIRST_CUTTER);
    const lies = worldToBody(me.ship, boat.ship);
    expect(lies.x).toBeCloseTo(place.x, 3);
    expect(lies.y).toBeCloseTo(place.y, 3);
    expect(norm180(boat.ship.heading - me.ship.heading)).toBeCloseTo(0, 6);
    expect(ours(w).boatRope).toEqual({ vessel: FIRST_CUTTER, x: place.x, y: place.y });
    expect(of(sail(w, 60), "BoatAlongside")).toEqual([]); // said once
  });

  it("she comes in gently: no blow against the side worth the name, and no cry from the watch", () => {
    for (const seed of [1, 2, 3]) {
      const w = away(manned(lyingTo({ seed })));
      recallBoat(w);
      const events = sail(w, 1800, (t) => t.includes("BoatAlongside"));
      expect(boatInPlace(w)).toBe(FIRST_CUTTER);
      expect(of(events, "CloseQuarters")).toEqual([]);
      for (const e of of(events, "ContactStarted")) expect(Number(e.data!.closingKn ?? 0)).toBeLessThan(1);
    }
  });

  it("she comes alongside a ship hove to as well, in a light breeze and in a fresh one, without a hard knock", () => {
    for (const [windKn, seed] of [[8.5, 2], [14, 3], [19, 4]] as const) {
      const w = away(hoveTo(windKn, seed), 240);
      recallBoat(w);
      const events = sail(w, 1500, (t) => t.includes("BoatAlongside"));
      expect(boatInPlace(w)).toBe(FIRST_CUTTER);
      expect(of(events, "CloseQuarters")).toEqual([]);
      for (const e of of(events, "ContactStarted")) expect(Number(e.data!.closingKn ?? 0)).toBeLessThan(1);
    }
  });

  it("recalled from lying to at the end of her course, she makes sail again and comes back", () => {
    const w = manned();
    awayBoat(w);
    sail(w, 2 * 3600, (t) => t.includes("BoatLyingTo"));
    expect(recallBoat(w)).toEqual({ ok: true });
    sail(w, 3600, (t) => t.includes("BoatAlongside"));
    expect(boatAlongside(w)).toBe(FIRST_CUTTER);
  });

  it("she will not come alongside a ship with way on: she stands by on the lee quarter and the captain is told, once", () => {
    const w = away();
    issueOrder(w, { kind: "make-sail", preset: "topsails" });
    issueOrder(w, { kind: "steer", heading: 110 });
    recallBoat(w);
    const events = sail(w, 900);
    expect(boatAlongside(w)).toBeNull();
    const told = of(events, "BoatStandingOff");
    expect(told).toHaveLength(1);
    expect(told[0]!.significance).toBe(2);
    expect(eventText(told[0]!, w)).toBe("First lieutenant: The cutter's coming back, sir, and is a cable off: she'll not come alongside while we have this way on. At three knots she could hook on as we go. (make three knots)");
    issueOrder(w, { kind: "heave-to" });
    sail(w, 1800, (t) => t.includes("BoatAlongside"));
    expect(boatAlongside(w)).toBe(FIRST_CUTTER);
  });
});
