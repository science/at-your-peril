/**
 * The lugger fights as the weatherly one (tickets.md, T171; docs/design/the-escorts-together.md, "The weatherly one"):
 * an escort that lies closer to the wind than the sloop, once her consort has struck, flees to windward or fights a
 * running battle there with chain, by her captain's boldness and her own harm. Alone with the brig still fighting (as
 * now, or out of his sight) she fights the running battle. In neither does she run to leeward, unless crippled.
 *
 * Until T141 is on main every class lies 56 degrees by its estimate, so these tests give each ship her own figure:
 * the sloop six points, as T141 has her, the lugger five.
 */
import { knowTheFrenchIn } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { windwardOf } from "../../src/core/relative.ts";
import { CABLE, KNOT } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { captainOf, lookOf } from "../../src/orders/captain.ts";
import { consortWords } from "../../src/orders/consort.ts";
import { setEscorts } from "../../src/orders/consort.ts";
import { SLACK_S } from "../../src/orders/press.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { shotAndAim } from "../../src/orders/routines.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { reachOf } from "../../src/orders/tactics.ts";
import { BOLD, chainReach, windwardChoice, windwardCourse, type WindwardFacts } from "../../src/orders/windward-fight.ts";
import { ours, stepWorld, type GameEvent, type Vessel, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";

const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;
const cv = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;

/** The lugger, sound and bold, five cables from the sloop, the brig struck. */
const facts = (o: Partial<WindwardFacts> = {}): WindwardFacts => ({
  weatherlier: true, crippled: false, pressing: false, supporting: false, consortBeaten: true, bold: true,
  menOut: 0, hurt: false, range: 5 * CABLE, closingKn: 0, held: null, ...o,
});

describe("her captain's choice (T171, 2 and 3)", () => {
  it("the brig struck: bold and little hurt she fights the running battle; careful, or hurt, she flees", () => {
    expect(windwardChoice(facts())).toBe("run");
    expect(windwardChoice(facts({ bold: false }))).toBe("flee");
    expect(windwardChoice(facts({ menOut: 0.1 }))).toBe("flee");
    expect(windwardChoice(facts({ hurt: true }))).toBe("flee");
  });

  it("in the running battle she fights on with harm that would not have begun it, and breaks off when it is hopeless", () => {
    expect(windwardChoice(facts({ held: "run", menOut: 0.1 }))).toBe("run");
    expect(windwardChoice(facts({ held: "run", menOut: 0.2 }))).toBe("flee");
    expect(windwardChoice(facts({ held: "run", range: 1.8 * CABLE, closingKn: 1 }))).toBe("flee");
    expect(windwardChoice(facts({ held: "run", range: 1.8 * CABLE, closingKn: -1 }))).toBe("run");
  });

  it("fleeing, she does not turn back to it", () => {
    expect(windwardChoice(facts({ held: "flee" }))).toBe("flee");
  });

  it("while the brig fights beside her she keeps her part under his orders; alone, or as now, she fights to windward", () => {
    expect(windwardChoice(facts({ consortBeaten: false, supporting: true }))).toBeNull();
    expect(windwardChoice(facts({ consortBeaten: false }))).toBe("run");
    expect(windwardChoice(facts({ consortBeaten: false, bold: false }))).toBe("run");
  });

  it("no closer to the wind than the sloop, crippled, or pressing a beaten sloop, she fights by the rules as now", () => {
    for (const o of [{ weatherlier: false }, { crippled: true }, { pressing: true }]) {
      expect(windwardChoice(facts(o)), JSON.stringify(o)).toBeNull();
      expect(windwardChoice(facts({ ...o, held: "run" })), JSON.stringify(o)).toBeNull();
    }
  });
});

/**
 * Each escort alone, as `--escorts as-now` has them, unless `orders` gives them the commodore's (the game's own way).
 * The brig struck and out of the way; the lugger knowing us, `up` cables to windward of the sloop and `across` cables
 * along the wind's beam from her; the sloop close-hauled on the starboard tack.
 */
function scene(o: { bold?: number; up?: number; across?: number; seed?: number; struck?: boolean; orders?: boolean } = {}): World {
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
  if (o.bold !== undefined) c.bold = o.bold;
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
    expect(tackOf(windwardCourse(l, "flee", 59), from)).toBe(1);
  });

  it("in light airs, with less than two knots, she stands on: a tack would cost her more than it gained", () => {
    const { l, from } = look(1.5);
    expect(tackOf(windwardCourse(l, "flee", 59), from)).toBe(-1);
  });
});

describe("the brig struck, at sea (T171, 2)", () => {
  it("each captain's boldness is drawn by the seed, on both sides of the line over a few seeds, and is the same again", () => {
    const drawn = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => captainOf(ship(createFirstCommand(seed), "furet"))!.bold!);
    expect(drawn.some((b) => b >= BOLD)).toBe(true);
    expect(drawn.some((b) => b < BOLD)).toBe(true);
    expect(captainOf(ship(createFirstCommand(3), "furet"))!.bold).toBe(drawn[2]);
  });

  it("careful, she flees: close-hauled, never to leeward of the sloop, and she makes ground to windward", () => {
    const w = scene({ bold: 0 }), f = ship(w, "furet");
    run(w, 10);
    expect(captainOf(f)!.windward?.how).toBe("flee");
    const x0 = { x: f.ship.x, y: f.ship.y };
    run(w, 900, () => expect(upwind(w, f)).toBeGreaterThan(0));
    expect(offWind(w, f)).toBeLessThan(56.25 + 12);
    expect(windwardOf(f.ship, x0, w.wind.meanDir)).toBeGreaterThan(CABLE);
    expect(consortWords(w, f).doing).toBe("flees to windward: the Vigilante has struck");
  });

  it("to leeward of the sloop when the brig strikes, she still hauls her wind", () => {
    const w = scene({ bold: 0, up: -4 }), f = ship(w, "furet");
    f.ship.heading = (w.wind.meanDir + 180) % 360; // running
    run(w, 400);
    expect(offWind(w, f)).toBeLessThan(56.25 + 12);
  });

  it("bold, she fights a running battle to windward, keeping the weather gauge", () => {
    const w = scene({ bold: 1 }), f = ship(w, "furet");
    run(w, 10);
    expect(captainOf(f)!.windward?.how).toBe("run");
    expect(consortWords(w, f).doing).toBe("fights to windward, firing at her rigging: the Vigilante has struck");
    run(w, 900, () => expect(upwind(w, f)).toBeGreaterThan(0));
  });

  it("the sloop standing on out of her reach, she comes down after her and stays to windward", () => {
    const w = scene({ bold: 1, up: 7 }), f = ship(w, "furet"), us = ours(w);
    const apart = () => Math.hypot(f.ship.x - us.ship.x, f.ship.y - us.ship.y);
    const before = apart();
    run(w, 600, () => expect(upwind(w, f)).toBeGreaterThan(0));
    expect(captainOf(f)!.windward?.how).toBe("run");
    expect(apart()).toBeLessThan(before);
  });

  it("under the commodore's orders likewise, he having struck", () => {
    for (const bold of [0, 1]) {
      const w = scene({ bold, orders: true });
      run(w, 10);
      expect(captainOf(ship(w, "furet"))!.windward?.how).toBe(bold ? "run" : "flee");
    }
  });

  it("our guns silent, she does not take us for beaten and turn back: she keeps to windward (press.ts)", () => {
    const w = scene({ bold: 0 }), c = captainOf(ship(w, "furet"))!;
    run(w, 2 * SLACK_S);
    expect(c.pressing).toBeUndefined();
    expect(c.windward?.how).toBe("flee");
  });

  it("in the running battle she does not change her course for every yaw of the sloop's", () => {
    const w = scene({ bold: 1, up: 7 }), f = ship(w, "furet");
    let given = "", changes = 0;
    run(w, 600, () => { const now = captainOf(f)!.plan?.issued ?? ""; if (now !== given) { given = now; changes++; } });
    expect(changes).toBeLessThan(20); // 33 when every five degrees was a new course
  });

  it("no closer to the wind than the sloop, she does neither, as now", () => {
    const w = scene({ bold: 0 }), f = ship(w, "furet");
    f.crew.weatherliness = { ...ours(w).crew.weatherliness };
    run(w, 20);
    expect(captainOf(f)!.windward).toBeUndefined();
  });
});

describe("chain at her rigging (T171, 2)", () => {
  it("in the running battle: chain as far as it carries, beyond it round shot laid high; the sloop's carronades out of reach of it", () => {
    const w = scene({ bold: 1, up: 3.5 }), f = ship(w, "furet");
    run(w, 4);
    const look = (range: number) => { const l = lookOf(w, f, captainOf(f)!)!; return { ...l, f: { ...l.f, range, iRake: null, iWillRake: null } }; };
    expect(chainReach(f.cls)).toBeGreaterThan(reachOf(ours(w).cls).carronade);
    expect(chainReach(f.cls)).toBeLessThan(reachOf(f.cls).long);
    expect(shotAndAim(look(3.5 * CABLE))).toEqual({ shot: "chain", aim: "rigging" });
    expect(shotAndAim(look(4.5 * CABLE))).toEqual({ shot: "round", aim: "rigging" });
  });

  it("otherwise chain stays within two cables, the user's rule (T105)", () => {
    const w = scene({ bold: 1, struck: false }), f = ship(w, "furet"), c = captainOf(f)!;
    delete c.windward;
    const l = lookOf(w, f, c)!;
    expect(shotAndAim({ ...l, f: { ...l.f, range: 3 * CABLE, iRake: null, iWillRake: null } }).shot).toBe("round");
  });
});

describe("our officers see it (T171, 4)", () => {
  it("the first lieutenant says she hauls her wind, once", () => {
    const w = scene({ bold: 0 });
    const told = run(w, 600).filter((e) => e.type === "EscortHaulsWind");
    expect(told).toHaveLength(1);
    expect(describeEvent(told[0]!, w)).toBe("First lieutenant: The Furet's hauling her wind, sir: she means to keep the weather gauge of us.");
  });

  it("not while she is out of our sight", () => {
    const w = scene({ bold: 0, up: 200 });
    // She knows where we are, by the test's word; none of our people can see her.
    captainOf(ship(w, "furet"))!.windward = { how: "flee", since: w.t };
    expect(run(w, 60).filter((e) => e.type === "EscortHaulsWind")).toHaveLength(0);
  });
});
