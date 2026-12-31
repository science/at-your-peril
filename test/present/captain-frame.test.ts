import { describe, expect, it } from "vitest";
import { CABLE } from "../../src/core/units.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { thickWeather } from "../../src/cli/thick-weather.ts";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { createTrial } from "../../src/exercise/trials.ts";
import { addVessel, cloneWorld, ours, stepWorld, type World } from "../../src/orders/world.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { estimateWeatherliness, issueOrder } from "../../src/orders/orders.ts";
import { NAUTICAL_MILE, toKnots } from "../../src/core/units.ts";
import { beaufortForce } from "../../src/weather/beaufort.ts";
import { showColours } from "../../src/orders/colours.ts";
import { goTo } from "../../src/orders/cabin.ts";
import { chasersFor, shiftChasers } from "../../src/orders/chasers.ts";
import { engaged, sail } from "../orders/support.ts";
import { runOut } from "../../src/orders/guns.ts";
import { fireBroadside } from "../../src/orders/firing.ts";

const json = (w: World) => JSON.stringify(captainFrame(w));
const run = (w: World, seconds: number) => { for (const end = w.t + seconds; w.t < end;) stepWorld(w); return w; };

/** A brig 30 miles off on the far side of ours, beyond anyone's sight. */
function farBrig(w: World, id = "far") {
  const me = ours(w).ship;
  return addVessel(w, { id, cls: ALBATROSS, name: "Far", preset: "plain sail", heading: 0, speedKn: 5, x: me.x + 30 * NAUTICAL_MILE, y: me.y - 5 * NAUTICAL_MILE, weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", 13) });
}

/** Every position in the world moved by (ex, ey) metres: ships, objects, fog, shot. */
function shift(w: World, ex: number, ey: number) {
  for (const v of w.ships) { v.ship.x += ex; v.ship.y += ey; }
  for (const o of w.objects) { o.x += ex; o.y += ey; }
  for (const b of w.visibility?.fog?.banks ?? []) { b.x += ex; b.y += ey; }
  for (const f of w.gunnery?.flights ?? []) { f.flight.x += ex; f.flight.y += ey; }
  for (const e of w.gunnery?.effects ?? []) { e.x += ex; e.y += ey; }
  for (const v of w.ships) for (const k of Object.values(v.known?.list ?? {})) { k.last.x += ex; k.last.y += ey; }
  if (w.reckoned) { w.reckoned.x += ex; w.reckoned.y += ey; if (w.reckoned.fix) { w.reckoned.fix.x += ex; w.reckoned.fix.y += ey; } }
}

describe("the captain's frame (the-captains-view.md, model 5)", () => {
  const worlds: [string, () => World][] = [
    ["thick weather at the start", () => thickWeather(1)],
    ["thick weather after twenty minutes", () => run(thickWeather(2), 1200)],
    ["thick weather after an hour", () => run(thickWeather(3), 3600)],
    ["the sham fight under way", () => run(createTrial("sham-fight", 4, { par: false }), 600)],
  ];

  // Each world made once, and each test given a copy of it (cloneWorld): sailing them is the cost, and both tests
  // played the same hour (decisions.md, 2026-12-17).
  const made = new Map<string, World>();
  const copyOf = (name: string, make: () => World): World => {
    let w = made.get(name);
    if (!w) made.set(name, (w = make()));
    return cloneWorld(w);
  };

  for (const [name, make] of worlds) {
    it(`is unchanged by anything the ship neither sees nor has seen: ${name}`, () => {
      const w = copyOf(name, make);
      const before = json(w);
      // Add a vessel far beyond sight, move her, take her away again.
      const far = farBrig(w);
      expect(json(w)).toBe(before);
      far.ship.x += 5000; far.ship.heading = 123;
      expect(json(w)).toBe(before);
      w.ships.splice(w.ships.indexOf(far), 1);
      expect(json(w)).toBe(before);
      // The thick-weather brig, while nobody aboard has seen her.
      const brig = w.ships.find((v) => v.id === "sylphe");
      if (brig && !ours(w).known?.list.sylphe && !json(w).includes("sylphe")) {
        brig.ship.x -= 3000; brig.ship.y += 2000;
        expect(json(w)).toBe(before);
      }
    });

    it(`holds no position on the earth: the whole world moved, the frame is the same: ${name}`, () => {
      const w = copyOf(name, make);
      const before = json(w);
      shift(w, 12345.5, -6789.25);
      expect(json(w)).toBe(before);
    });
  }

  it("gives a sail not known by name as a plain shape, with no name and no rig", () => {
    const w = run(thickWeather(1), 2400);
    const f = captainFrame(w);
    const brig = f.things.find((t) => t.id === "sylphe");
    expect(brig, JSON.stringify(f.things)).toBeDefined();
    expect(brig).toMatchObject({ shape: "sail", name: "the strange sail" });
    expect(brig!.set).toBeUndefined();
    expect(brig!.trim).toBeUndefined();
    expect(JSON.stringify(f)).not.toMatch(/Sylphe|albatross/);
  });

  it("draws a strange sail's rig once it is made out, and her colours once read, still with no name (model 4)", () => {
    const w = thickWeather(1);
    w.visibility = { clear: 20 * NAUTICAL_MILE };
    run(w, 10);
    const brig = w.ships.find((v) => v.id === "sylphe")!, me = ours(w).ship;
    showColours(brig, "french");
    brig.ship.x = me.x + 2.5 * NAUTICAL_MILE; brig.ship.y = me.y; brig.ship.heading = 0;
    run(w, 400);
    const seen = captainFrame(w).things.find((t) => t.id === "sylphe")!;
    expect(seen).toMatchObject({ shape: "albatross", name: "the brig", colours: "french" });
    expect(seen.set).toBeDefined();
    expect(JSON.stringify(captainFrame(w))).not.toMatch(/Sylphe/);
  });

  it("gives each thing the range the deck judges it at, and none for a sail hull down (range by eye)", () => {
    const w = thickWeather(1);
    w.visibility = { clear: 30 * NAUTICAL_MILE };
    const me = ours(w).ship;
    addVessel(w, { id: "far", cls: ALBATROSS, name: "Far", preset: "plain sail", heading: 0, speedKn: 0, x: me.x, y: me.y + 11 * NAUTICAL_MILE, weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", 13) });
    const f = captainFrame(w);
    const buoy = f.things.find((t) => t.id === "no1")!;
    expect(buoy.range).toBeCloseTo(Math.round(Math.hypot(buoy.dx, buoy.dy) / 185.2) / 10, 6);
    const far = f.things.find((t) => t.id === "far");
    expect(far, JSON.stringify(f.things.map((t) => t.id))).toBeDefined();
    expect(far!.range).toBeNull();
  });

  it("gives a ghost for a vessel lost in the fog, with a region that grows", () => {
    const w = run(thickWeather(1), 3700);
    const g1 = captainFrame(w).ghosts.find((g) => g.id === "sylphe");
    expect(g1).toBeDefined();
    run(w, 300);
    const g2 = captainFrame(w).ghosts.find((g) => g.id === "sylphe");
    expect(g2!.ago).toBeGreaterThan(g1!.ago);
    expect(g2!.across).toBeGreaterThan(g1!.across);
  });

  it("gives a ghost for a buoy run out of sight by distance in clear weather (the coordinator, 2026-12-18: what the ship knows does not vanish)", () => {
    const w = run(createTrial("out-and-back", 1, { par: false }), 10);
    const buoy = w.objects.find((o) => !o.motion)!;
    expect(captainFrame(w).things.some((t) => t.id === buoy.id)).toBe(true);
    // Carried twenty miles off it, by the master's reckoning as well as in truth: no fog, no dark, only the distance.
    const me = ours(w).ship, ex = 20 * NAUTICAL_MILE;
    me.x += ex;
    if (w.reckoned) { w.reckoned.x += ex; if (w.reckoned.fix) w.reckoned.fix.x += ex; }
    run(w, 10);
    const f = captainFrame(w);
    expect(f.things.some((t) => t.id === buoy.id)).toBe(false);
    const g = f.ghosts.find((x) => x.id === buoy.id);
    expect(g, JSON.stringify(f.ghosts.map((x) => x.id))).toBeDefined();
    expect(g!.kind).toBe("mark");
    expect(Math.hypot(g!.dx, g!.dy)).toBeGreaterThan(19 * NAUTICAL_MILE);
  });

  // The night playthrough (2026-12-18): the officer of the watch reported the friends' light and its three flashes,
  // and a few seconds later the frame had nothing of it; the page could not show where it had been seen.
  it("remembers the shore light between its flashes: the bearing reported, how long ago, its flashes and its name, for half an hour", () => {
    const w = landingLevel(1), l = w.lanterns![0]!, me = ours(w).ship;
    // A mile north of it, and its first group of flashes about to begin.
    me.x = l.x; me.y = l.y + NAUTICAL_MILE; l.from = w.t + 5;
    // Held there till it shows: hove to, the stream along the shore would carry her a mile to the eastward first (T224).
    while (l.watch?.reported === undefined) { me.x = l.x; me.y = l.y + NAUTICAL_MILE; stepWorld(w); }
    // The bearing the watch reported, from where she lay then.
    const then = (Math.atan2(l.x - me.x, l.y - me.y) * 180) / Math.PI;
    run(w, 60);
    const f = captainFrame(w);
    expect(f.lights ?? []).toEqual([]);
    const seen = f.lightsSeen!;
    expect(seen).toHaveLength(1);
    expect(seen[0]).toMatchObject({ id: "friends", name: "the light on the shore", character: "three flashes" });
    expect(Math.abs(((seen[0]!.bearing - then + 540) % 360) - 180)).toBeLessThan(0.01);
    expect(Math.abs(((seen[0]!.bearing - 180 + 540) % 360) - 180)).toBeLessThan(20); // southward, toward the cove
    expect(seen[0]!.ago).toBeGreaterThanOrEqual(60);
    expect(seen[0]!.ago).toBeLessThan(90);
    // Answered, it shows no more: half an hour on it is forgotten.
    l.answered = w.t;
    run(w, 31 * 60);
    expect(captainFrame(w).lightsSeen).toBeUndefined();
  });

  it("changes nothing in the game: built every step, the god view's frames are the same", () => {
    const a = thickWeather(5), b = thickWeather(5);
    for (let i = 0; i < 600; i++) { stepWorld(a); stepWorld(b); captainFrame(b); }
    expect(JSON.stringify(snapshot(b))).toBe(JSON.stringify(snapshot(a)));
    expect(b.rng.getState()).toEqual(a.rng.getState());
  });
});

describe("where the captain is, in his frame (the-chart-table.md, model 1)", () => {
  it("on deck, on the ladder, and below", () => {
    const w = thickWeather(1);
    expect(captainFrame(w).captain).toEqual({ at: "deck", to: null });
    const went = goTo(w, "below") as { seconds: number };
    // On the ladder, the game time he will get there (T152): the deck page counts it down.
    expect(captainFrame(w).captain).toEqual({ at: "deck", to: "below", arrives: w.t + went.seconds });
    run(w, 20);
    expect(captainFrame(w).captain).toEqual({ at: "below", to: null });
  });

  it("lists his own guns at the chase ports, each with whether it is run out there; none before they are shifted (T17)", () => {
    const w = engaged({ south: 0, east: 900 });
    expect(captainFrame(w).own.chase).toEqual([]);
    const r = shiftChasers(w, "bow");
    expect(r).toMatchObject({ ok: true });
    sail(w, 10);
    // Being hauled forward: not at the bow yet.
    expect(captainFrame(w).own.chase).toEqual([]);
    sail(w, (r as { seconds: number }).seconds + 120);
    const chase = captainFrame(w).own.chase;
    expect(chase.map((c) => c.gun).sort()).toEqual(chasersFor(ours(w), "bow").map((g) => g.id).sort());
    expect(chase.every((c) => c.port === "bow" && c.out)).toBe(true);
  });

  it("lists the guns whose crews are at work on them, running out and laying: none once they stand ready (T142)", () => {
    const w = engaged({ south: 500 });
    expect(captainFrame(w).own.working).toEqual([]);
    runOut(w, "starboard");
    sail(w, 1);
    const working = captainFrame(w).own.working;
    const starboard = Object.keys(ours(w).guns!.state).filter((id) => ours(w).guns!.state[id]!.busy);
    expect(working.length).toBeGreaterThan(0);
    expect(working.sort()).toEqual(starboard.sort());
    sail(w, 300);
    expect(captainFrame(w).own.working).toEqual([]);
  });

  it("gives a strike it shows with the ball's height and what it struck, for the holes drawn in a hull (T17)", () => {
    const w = engaged({ south: 500 });
    runOut(w, "starboard");
    sail(w, 300);
    fireBroadside(w);
    sail(w, 3);
    const strikes = captainFrame(w).falls.filter((f) => f.kind === "strike");
    expect(strikes.length).toBeGreaterThan(0);
    for (const f of strikes) {
      expect(f.part).toBeDefined();
      expect(f.z).toBeGreaterThanOrEqual(0);
    }
    expect(strikes.some((f) => f.part === "hull")).toBe(true);
    // A hull strike in sight of the glass is marked as it was ruled: a hole, or a scar where it glanced (T163).
    for (const f of strikes.filter((x) => x.part === "hull")) expect(["hole", "scar"]).toContain(f.mark);
  });

  it("marks a hull strike as a hole or a scar only within the glass's range: beyond it, the strike alone (T163)", () => {
    const w = engaged({ south: 500 }), me = ours(w).ship, g = (w.gunnery ??= { flights: [], effects: [], falls: [], next: {} });
    g.effects.push({ kind: "strike", x: me.x, y: me.y - 5 * CABLE, t: w.t, part: "hull", z: 2, mark: "hole" });
    g.effects.push({ kind: "strike", x: me.x, y: me.y - 8 * CABLE, t: w.t, part: "hull", z: 2, mark: "scar" });
    const hull = captainFrame(w).falls.filter((f) => f.kind === "strike" && f.part === "hull").sort((a, b) => b.dy - a.dy);
    expect(hull.map((f) => f.mark)).toEqual(["hole", undefined]);
  });
});

describe("the course she steers, for the ribbon of bearings (the user's UAT, 2026-12-17)", () => {
  it("is the course the helm is given, in whole degrees, when a course is ordered", () => {
    const w = run(thickWeather(1), 10);
    issueOrder(w, { kind: "steer", heading: 200 });
    run(w, 5);
    expect(captainFrame(w).own.course).toBe(200);
  });

  it("is none hove to, when the helm keeps no course", () => {
    const w = run(thickWeather(1), 10);
    issueOrder(w, { kind: "heave-to" });
    run(w, 60);
    expect(captainFrame(w).own.course).toBeUndefined();
    expect(captainFrame(w).own.courseBy).toBeUndefined();
  });

  it("a compass course ordered is the captain's, with no word (T165)", () => {
    const w = run(thickWeather(1), 10);
    issueOrder(w, { kind: "steer", heading: 200 });
    run(w, 5);
    expect(captainFrame(w).own).toMatchObject({ course: 200, courseBy: "captain" });
    expect(captainFrame(w).own.steering).toBeUndefined();
  });

  it("full and by: the master's heading, the wind less the angle she lies at, moving with the wind (T165, the user's UAT)", () => {
    const w = run(thickWeather(1), 10);
    issueOrder(w, { kind: "full-and-by" });
    run(w, 60);
    const helm = ours(w).crew.helm.order as { kind: string; twa: number };
    expect(helm.kind).toBe("wind");
    const aim = (w.wind.meanDir - helm.twa + 720) % 360, own = captainFrame(w).own;
    expect(own).toMatchObject({ courseBy: "master", steering: "full and by" });
    expect(Math.abs(((own.course! - aim + 540) % 360) - 180)).toBeLessThanOrEqual(1);
    w.wind.meanDir = (w.wind.meanDir + 20) % 360;
    const moved = captainFrame(w).own.course!;
    expect(Math.abs(((moved - own.course! + 540) % 360) - 180)).toBeGreaterThan(15);
  });

  it("chasing her: the heading the master steers for now, with the word (T165)", () => {
    const w = engaged({ south: 900 });
    issueOrder(w, { kind: "chase", target: "target", name: "the Target", how: "pursue" });
    sail(w, 30);
    const own = captainFrame(w).own;
    expect(own).toMatchObject({ courseBy: "master", steering: "chase" });
    expect(own.course).toBeTypeOf("number");
  });
});

describe("the wind for the deck's dial (the user's UAT, 2026-12-17)", () => {
  it("gives the wind's mean speed in whole knots, the speed the slate's force is reckoned from", () => {
    const w = run(thickWeather(1), 60);
    const f = captainFrame(w);
    expect(f.wind.kn).toBe(Math.round(toKnots(w.wind.meanSpeed)));
    expect(f.told.wind.force).toBe(beaufortForce(toKnots(w.wind.meanSpeed)));
  });
  it("gives how close she lies to the wind, as the master reckons it under the sail she carries: none in a calm (T121)", () => {
    const w = run(thickWeather(1), 60);
    expect(captainFrame(w).wind.close).toBe(ours(w).crew.weatherliness.closeHauledTwa);
    expect(captainFrame(w).wind.close).toBeGreaterThan(40);
    w.wind.meanSpeed = 0.2; w.wind.gust = 0;
    expect(captainFrame(w).wind.close).toBe(0);
  });
});

describe("how a boat goes: under sail, under oars, or lying on her oars (T167, the user's UAT)", () => {
  it("says which, with her oars by her crew: the cutter eight", async () => {
    const { frigateAtSea } = await import("../orders/support.ts");
    const { hoistOut, FIRST_CUTTER, boatVessel } = await import("../../src/orders/boats.ts");
    const { boatOfficerOf } = await import("../../src/orders/boat-officer.ts");
    const { KNOT } = await import("../../src/core/units.ts");
    const w = frigateAtSea({ preset: "bare poles", heading: 0, windKn: 8.5, speedKn: 0 });
    hoistOut(w);
    sail(w, 900, (types) => types.includes("BoatInWater"));
    const boat = boatVessel(w, FIRST_CUTTER)!, thing = () => captainFrame(w).things.find((x) => x.id === FIRST_CUTTER)!;
    for (const x of boat.cls.sails) boat.ship.sails[x.id] = { ...boat.ship.sails[x.id]!, stage: "furled" };
    boat.ship.u = 0;
    expect(thing().boat).toEqual({ going: "lying", oars: 8 });
    // Pulled: way on her with no sail set (her officer's oars, on an errand, say the same).
    boat.ship.u = 1.5 * KNOT;
    expect(thing().boat).toEqual({ going: "oars", oars: 8 });
    expect(boatOfficerOf(boat)?.oars ?? false).toBe(false);
    boat.ship.sails[boat.cls.sails[0]!.id] = { ...boat.ship.sails[boat.cls.sails[0]!.id]!, stage: "set" };
    expect(thing().boat).toEqual({ going: "sail", oars: 8 });
    // A ship is no boat.
    expect(captainFrame(w).own).not.toHaveProperty("boat");
    // The god view's frame says the same of her (T167).
    const { snapshot } = await import("../../src/inspect/frame.ts");
    expect(snapshot(w).ships.find((x) => x.id === FIRST_CUTTER)!.going).toBe("sail");
  });
});

describe("our boat in the water (T122, the user's UAT: 'it seems like the cutter should get a label like any other ship')", () => {
  it("from the moment she is afloat alongside she is in the frame, named, with the side she lies on", async () => {
    const { frigateAtSea } = await import("../orders/support.ts");
    const { hoistOut, FIRST_CUTTER } = await import("../../src/orders/boats.ts");
    const w = frigateAtSea({ preset: "bare poles", heading: 0, windKn: 8.5, speedKn: 0 });
    expect(captainFrame(w).own.boatsOut).toBeUndefined();
    hoistOut(w);
    sail(w, 900, (types) => types.includes("BoatInWater"));
    const t = captainFrame(w).things.find((x) => x.id === FIRST_CUTTER);
    expect(t).toMatchObject({ kind: "vessel", name: "the cutter" });
    expect(captainFrame(w).own.boatsOut).toEqual([FIRST_CUTTER]); // and so she is not drawn on the booms as well (2026-12-31)
    // The wind from the north, her head north: the wind dead ahead, she comes to the side the master names her lee.
    const side = ours(w).boatRope!.y > 0 ? "starboard" : "larboard";
    expect(t!.alongside).toBe(side);
    expect(Math.sign(t!.dx * Math.cos(0) - t!.dy * Math.sin(0))).toBe(side === "starboard" ? 1 : -1);
  });

  it("veered astern or away, she is a vessel as any other, with no side", async () => {
    const { frigateAtSea } = await import("../orders/support.ts");
    const { hoistOut, FIRST_CUTTER } = await import("../../src/orders/boats.ts");
    const w = frigateAtSea({ preset: "bare poles", heading: 0, windKn: 8.5, speedKn: 0 });
    hoistOut(w);
    sail(w, 900, (types) => types.includes("BoatInWater"));
    ours(w).boatRope = null;
    const t = captainFrame(w).things.find((x) => x.id === FIRST_CUTTER);
    expect(t?.alongside).toBeUndefined();
  });
});

describe("a struck vessel's own boat seen coming across (T168)", () => {
  it("is in the frame where the phase puts her, under oars, named as hers; and in the god view's", async () => {
    const { createFirstCommand } = await import("../../src/exercise/first-command.ts");
    const { quietScene, struckAt, run } = await import("../orders/prize-scene.ts");
    const { hailHerBoat, herBoatAt } = await import("../../src/orders/her-boat.ts");
    const { CABLE } = await import("../../src/core/units.ts");
    const { snapshot } = await import("../../src/inspect/frame.ts");
    const w = quietScene(createFirstCommand(1));
    struckAt(w, "sainte-anne", 0, 0.6 * CABLE);
    hailHerBoat(w, "sainte-anne");
    run(w, 240);
    const cv = w.convoy!.vessels.find((x) => x.id === "sainte-anne")!, at = herBoatAt(w, cv)!, me = ours(w).ship;
    expect(cv.herBoat!.phase).toBe("across");
    const boat = captainFrame(w).things.find((t) => t.id === "sainte-anne:boat")!;
    expect(boat).toMatchObject({ kind: "vessel", name: "the Sainte-Anne's boat", shape: "cutter", boat: { going: "oars", oars: 4 } });
    expect(boat.dx).toBeCloseTo(at.x - me.x, 0);
    expect(boat.dy).toBeCloseTo(at.y - me.y, 0);
    expect(snapshot(w).herBoats).toEqual([expect.objectContaining({ id: "sainte-anne:boat", name: "the Sainte-Anne's boat", stage: "pulling across" })]);
    // Gone once our men are aboard her.
    run(w, 900, (es) => es.some((e) => e.type === "PrizeTaken"));
    expect(captainFrame(w).things.some((t) => t.id === "sainte-anne:boat")).toBe(false);
    expect(snapshot(w).herBoats ?? []).toEqual([]);
  });
});
