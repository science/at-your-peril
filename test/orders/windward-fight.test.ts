/**
 * The lugger fights as the weatherly one (tickets.md, T171; docs/design/the-escorts-together.md, "The weatherly one"): an
 * escort that lies closer to the wind than the sloop, once her consort has struck, runs to windward, as far from the
 * sloop as she can get, her guns laid high with ball while the sloop is within their reach. Alone with the brig still
 * fighting (as before T72, or out of his sight) she keeps the weather gauge. Neither if she is crippled.
 *
 * These tests give each ship her own figure for how close she lies: the sloop six points, as T141 has her, the lugger five.
 */
import { knowTheFrenchIn } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { windwardOf } from "../../src/core/relative.ts";
import { CABLE, KNOT } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { captainOf, lookOf } from "../../src/orders/captain.ts";
import { chasePortInUse, chasersFor } from "../../src/orders/chasers.ts";
import { gunsOf } from "../../src/orders/guns.ts";
import { consortWords } from "../../src/orders/consort.ts";
import { setEscorts } from "../../src/orders/consort.ts";
import { SLACK_S } from "../../src/orders/press.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { shotAndAim } from "../../src/orders/routines.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { sweepsOut, sweepsPulling } from "../../src/orders/sweeps.ts";
import { reachOf } from "../../src/orders/tactics.ts";
import { runningRange, windwardChoice, windwardCourse, type WindwardFacts } from "../../src/orders/windward-fight.ts";
import { ours, stepWorld, type GameEvent, type Vessel, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";

const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;
const cv = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;

/** The lugger, sound, the brig struck. */
const facts = (o: Partial<WindwardFacts> = {}): WindwardFacts => ({ weatherlier: true, crippled: false, pressing: false, supporting: false, consortBeaten: true, becalmed: false, ...o });

describe("what she does (T171, 2 and 3)", () => {
  it("the brig struck, she runs to windward", () => {
    expect(windwardChoice(facts())).toBe("run");
  });

  it("while the brig fights beside her she keeps her part under his orders; alone, or as now, she uses the weather gauge", () => {
    expect(windwardChoice(facts({ consortBeaten: false, supporting: true }))).toBeNull();
    expect(windwardChoice(facts({ consortBeaten: false }))).toBe("gauge");
  });

  it("in a calm there is no weather gauge to keep: alone she fights by the rules as before; the brig struck, she still runs", () => {
    expect(windwardChoice(facts({ becalmed: true, consortBeaten: false }))).toBeNull();
    expect(windwardChoice(facts({ becalmed: true }))).toBe("run");
  });

  it("no closer to the wind than the sloop, crippled, or pressing a beaten sloop, she fights by the rules as before", () => {
    for (const o of [{ weatherlier: false }, { crippled: true }, { pressing: true }]) for (const consortBeaten of [true, false]) {
      expect(windwardChoice(facts({ ...o, consortBeaten })), JSON.stringify(o)).toBeNull();
    }
  });
});

/**
 * Each escort alone, as `--escorts as-now` has them, unless `orders` gives them the commodore's (the game's own way).
 * The brig struck and out of the way; the lugger knowing us, `up` cables to windward of the sloop and `across` cables
 * along the wind's beam from her; the sloop close-hauled on the starboard tack.
 */
function scene(o: { up?: number; across?: number; seed?: number; struck?: boolean; orders?: boolean } = {}): World {
  const w = knowTheFrenchIn(createFirstCommand(o.seed ?? 1));
  for (const v of w.ships.slice(1)) if (v.id !== "furet") v.ship.x += 100_000;
  const us = ours(w), f = ship(w, "furet"), from = w.wind.meanDir, r = (from * Math.PI) / 180;
  us.crew.weatherliness = { closeHauledTwa: 67.5, madeGoodTwa: 72 };
  f.crew.weatherliness = { closeHauledTwa: 56.25, madeGoodTwa: 62 };
  us.ship.heading = (from + 292.5) % 360;
  issueOrder(w, { kind: "steer", heading: Math.round(us.ship.heading) });
  const up = (o.up ?? 3.5) * CABLE, across = (o.across ?? 0) * CABLE;
  Object.assign(f.ship, {
    x: us.ship.x + up * Math.sin(r) + across * Math.cos(r), y: us.ship.y + up * Math.cos(r) - across * Math.sin(r), heading: us.ship.heading, u: 2,
  });
  if (o.orders) setEscorts(w, "coordinated");
  if (o.struck ?? true) rulingsOf(ship(w, "vigilante")).beaten = { t: w.t, why: "men" };
  cv(w, "furet").believes = "enemy";
  const c = captainOf(f)!;
  c.fighting = true;
  beatToQuarters(w, f);
  f.quarters!.readyAt = w.t;
  return w;
}
function run(w: World, s: number, each?: (w: World) => void): GameEvent[] {
  const out: GameEvent[] = [];
  for (let i = 0; i < s * 2; i++) { out.push(...stepWorld(w)); each?.(w); }
  return out;
}
const upwind = (w: World, v: Vessel) => windwardOf(v.ship, ours(w).ship, w.wind.meanDir);
const offWind = (w: World, v: Vessel) => Math.abs(norm180(w.wind.meanDir - v.ship.heading));

describe("the course she wants (T171)", () => {
  /** Her look, close-hauled on the starboard tack in the scene, the sloop fine on her lee bow and near, with `kn` of way. */
  const look = (kn: number) => {
    const w = scene({ up: 1.5, across: 2 }), f = ship(w, "furet"), l = lookOf(w, f, captainOf(f)!)!;
    const heading = (w.wind.meanDir + 300) % 360, h = (heading * Math.PI) / 180;
    return { from: l.f.wind.from, l: { ...l, me: { ...l.me, heading, east: kn * KNOT * Math.sin(h), north: kn * KNOT * Math.cos(h) } } };
  };
  const tackOf = (course: number, from: number) => Math.sign(norm180(course - from));

  it("with way on her she goes about for the tack that takes her from the sloop", () => {
    const { l, from } = look(5);
    expect(tackOf(windwardCourse(l, "run", 59), from)).toBe(1);
  });

  it("in light airs, with less than two knots, she stands on: a tack would cost her more than it gained", () => {
    const { l, from } = look(1.5);
    expect(tackOf(windwardCourse(l, "run", 59), from)).toBe(-1);
  });
});

describe("the brig struck, at sea (T171, 2)", () => {
  it("she beats away: close-hauled, never to leeward of the sloop, making ground to windward", () => {
    const w = scene(), f = ship(w, "furet");
    run(w, 10);
    expect(captainOf(f)!.windward?.how).toBe("run");
    const x0 = { x: f.ship.x, y: f.ship.y };
    run(w, 900, () => expect(upwind(w, f)).toBeGreaterThan(0));
    expect(offWind(w, f)).toBeLessThan(56.25 + 12);
    expect(windwardOf(f.ship, x0, w.wind.meanDir)).toBeGreaterThan(CABLE);
    expect(consortWords(w, f).doing).toBe("runs to windward: the Vigilante has struck");
  });

  it("she does not linger at a distance to fight: the sloop standing on out of reach, she stands on too", () => {
    const w = scene({ up: 7 }), f = ship(w, "furet");
    run(w, 300);
    const off: number[] = [];
    run(w, 300, () => off.push(offWind(w, f)));
    expect(Math.max(...off)).toBeLessThan(56.25 + 12);
  });

  it("to leeward of the sloop when the brig strikes, she comes up from running, the wind never abaft her beam, and does not close the sloop", () => {
    const w = scene({ up: -4 }), f = ship(w, "furet"), us = ours(w).ship;
    f.ship.heading = (w.wind.meanDir + 180) % 360; // running
    const range = () => Math.hypot(f.ship.x - us.x, f.ship.y - us.y);
    run(w, 400);
    expect(offWind(w, f)).toBeLessThan(90 + 12);
    const then = range();
    run(w, 600);
    expect(offWind(w, f)).toBeLessThan(90 + 12);
    expect(range()).toBeGreaterThan(then);
  });

  it("under the commodore's orders likewise, he having struck", () => {
    const w = scene({ orders: true });
    run(w, 10);
    expect(captainOf(ship(w, "furet"))!.windward?.how).toBe("run");
  });

  it("our guns silent, she does not take us for beaten and turn back: she keeps to windward (press.ts)", () => {
    const w = scene(), c = captainOf(ship(w, "furet"))!;
    run(w, 2 * SLACK_S);
    expect(c.pressing).toBeUndefined();
    expect(c.windward?.how).toBe("run");
  });

  it("no closer to the wind than the sloop, she does not, as before", () => {
    const w = scene(), f = ship(w, "furet");
    f.crew.weatherliness = { ...ours(w).crew.weatherliness };
    run(w, 20);
    expect(captainOf(f)!.windward).toBeUndefined();
  });
});

describe("alone, the brig still fighting (T171, 3)", () => {
  it("she keeps the weather gauge within her guns' reach: the sloop far off, she comes down to a place to windward of her", () => {
    const w = scene({ struck: false, up: 7 }), f = ship(w, "furet"), us = ours(w);
    const apart = () => Math.hypot(f.ship.x - us.ship.x, f.ship.y - us.ship.y), before = apart();
    let given = "", changes = 0;
    run(w, 600, () => {
      expect(upwind(w, f)).toBeGreaterThan(0);
      const now = captainOf(f)!.plan?.issued ?? "";
      if (now !== given) { given = now; changes++; }
    });
    expect(captainOf(f)!.windward?.how).toBe("gauge");
    expect(apart()).toBeLessThan(before);
    expect(changes).toBeLessThan(20); // 33 when every five degrees was a new course
    expect(consortWords(w, f).doing).toBe("alone: keeps the weather gauge");
  });

  it("outside the sloop's carronades and inside her own long guns", () => {
    const w = scene(), { near, far } = runningRange(ship(w, "furet").cls, ours(w).cls);
    expect(near).toBeGreaterThan(reachOf(ours(w).cls).carronade);
    expect(far).toBeLessThan(reachOf(ship(w, "furet").cls).long);
    expect(near).toBeLessThan(far);
  });
});

describe("ball at her rigging as she runs (T171, 2; the user, 2026-12-21)", () => {
  const look = (w: World, range: number, rake: "bow" | null = null) => {
    const l = lookOf(w, ship(w, "furet"), captainOf(ship(w, "furet"))!)!;
    return { ...l, f: { ...l.f, range, iRake: rake, iWillRake: null } };
  };
  it("round shot laid high at any range, never chain or grape", () => {
    const w = scene();
    run(w, 4);
    for (const cables of [1, 1.8, 3.5, 4.5]) expect(shotAndAim(look(w, cables * CABLE)), `${cables}`).toEqual({ shot: "round", aim: "rigging" });
    expect(shotAndAim(look(w, 3 * CABLE, "bow"))).toEqual({ shot: "round", aim: "rigging" });
  });

  it("not running, chain stays within two cables, the user's rule (T105)", () => {
    const w = scene({ struck: false });
    run(w, 4);
    expect(shotAndAim(look(w, 1.8 * CABLE))).toEqual({ shot: "chain", aim: "rigging" });
    expect(shotAndAim(look(w, 3 * CABLE))).toEqual({ shot: "round", aim: "hull" });
  });

  /** With the sloop held `cables` off, `rel` degrees from her bow, for ten minutes: her shot, what they were and at what, and the most she turned from her course. */
  const held = (rel: number, cables = 3) => {
    const w = scene(), f = ship(w, "furet"), us = ours(w);
    run(w, 300); // she has hauled her wind and settled
    const heading = f.ship.heading, shots = () => w.gunnery?.next[f.id] ?? 1, before = shots();
    let turned = 0;
    run(w, 600, () => {
      const b = ((f.ship.heading + rel) * Math.PI) / 180;
      Object.assign(us.ship, { x: f.ship.x + cables * CABLE * Math.sin(b), y: f.ship.y + cables * CABLE * Math.cos(b) });
      turned = Math.max(turned, Math.abs(norm180(f.ship.heading - heading)));
    });
    return { fired: shots() - before, turned, port: chasePortInUse(f), aim: gunsOf(f).aim,
      stern: chasersFor(f, "stern").map((g) => gunsOf(f).state[g.id]!) };
  };
  const lee = () => Math.sign(norm180(scene().wind.meanDir + 180 - ship(scene(), "furet").ship.heading)) * 90;

  it("the sloop on her lee beam, her broadside fires, every gun at its own port", () => {
    const h = held(lee());
    expect(h.fired).toBeGreaterThan(0);
    expect(h.port).toBeNull();
  });

  it("the sloop in her wake, near or far, she shifts her after pair to the stern and fires ball at the rigging, and does not yaw for it", () => {
    for (const cables of [1.5, 4]) {
      const h = held(180, cables);
      expect(h.port, `${cables}`).toBe("stern");
      expect(h.fired, `${cables}`).toBeGreaterThan(2);
      expect(h.aim).toBe("rigging");
      expect(h.stern.map((s) => s.shot)).toEqual(["round", "round"]);
      expect(h.turned).toBeLessThan(12);
    }
  });

  it("the shift takes the time it takes any ship: nothing is fired astern in the first two minutes", () => {
    const w = scene(), f = ship(w, "furet"), us = ours(w);
    run(w, 300);
    const n = w.gunnery?.next[f.id] ?? 1;
    run(w, 120, () => { const b = ((f.ship.heading + 180) * Math.PI) / 180; Object.assign(us.ship, { x: f.ship.x + 3 * CABLE * Math.sin(b), y: f.ship.y + 3 * CABLE * Math.cos(b) }); });
    expect(w.gunnery?.next[f.id] ?? 1).toBe(n);
  });
});

describe("our officers see it (T171, 4)", () => {
  it("the first lieutenant says she hauls her wind, once", () => {
    const w = scene();
    const told = run(w, 600).filter((e) => e.type === "EscortHaulsWind");
    expect(told).toHaveLength(1);
    expect(describeEvent(told[0]!, w)).toBe("First lieutenant: The Furet's hauling her wind, sir: she means to keep the weather gauge of us.");
  });

  it("not while she is out of our sight", () => {
    const w = scene({ up: 200 });
    // She knows where we are, by the test's word; none of our people can see her.
    captainOf(ship(w, "furet"))!.windward = { how: "run", since: w.t };
    expect(run(w, 60).filter((e) => e.type === "EscortHaulsWind")).toHaveLength(0);
  });
});

describe("the brig struck, in a calm (T171, sweeps.md S7)", () => {
  it("she gets her sweeps out and sweeps directly from the sloop; a breeze filling her sails, she lays them in and runs to windward", () => {
    const w = scene({ up: 3 }), us = ours(w).ship, f = ship(w, "furet");
    w.wind.meanSpeed = 0; w.wind.gust = 0; w.sea.waveHeight = 0;
    f.ship.u = 0; us.u = 0;
    const range = () => Math.hypot(f.ship.x - us.x, f.ship.y - us.y);
    const run = (s: number) => { for (const end = w.t + s; w.t < end;) { us.u = 0; us.v = 0; stepWorld(w); } };
    run(f.cls.sweeps!.outSeconds + 420);
    expect(captainOf(f)!.windward?.how).toBe("run");
    expect(sweepsPulling(w, f)).toBe(true);
    const away = (Math.atan2(f.ship.x - us.x, f.ship.y - us.y) * 180) / Math.PI, before = range();
    expect(Math.abs(norm180(f.ship.heading - away))).toBeLessThan(25);
    run(300);
    expect(range()).toBeGreaterThan(before + CABLE);
    w.wind.meanSpeed = 10 * KNOT;
    run(600);
    expect(sweepsOut(f)).toBe(false);
    expect(captainOf(f)!.windward?.how).toBe("run");
  });
});

describe("the brig struck, she to leeward of us (T171; found by the day-complete test on staging, 2026-12-22)", () => {
  it("does not beat up towards the sloop: she opens the range from the first, as high as she can without closing us", () => {
    for (const across of [-6, 0, 6]) {
      const w = scene({ up: -18, across }), us = ours(w).ship, f = ship(w, "furet");
      const range = () => Math.hypot(f.ship.x - us.x, f.ship.y - us.y), begin = range();
      let least = Infinity;
      run(w, 180); // her turn made
      run(w, 25 * 60, () => { least = Math.min(least, range()); });
      expect(captainOf(f)!.windward?.how, String(across)).toBe("run");
      expect(least, String(across)).toBeGreaterThan(begin - 2 * CABLE);
      expect(range(), String(across)).toBeGreaterThan(begin);
    }
  });

  it("the first lieutenant does not say she means to keep the weather gauge while she is to leeward", () => {
    expect(run(scene({ up: -18 }), 600).filter((e) => e.type === "EscortHaulsWind")).toHaveLength(0);
  });
});
