/** The French fleet by night, and its signals (docs/design/the-false-lights.md). */
import { describe, expect, it } from "vitest";
import { falseLightsLevel } from "../../src/cli/false-lights-level.ts";
import { keptWorld } from "../support/kept.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { along, flagship, followers, makeSignal, nightShipOf, setRight } from "../../src/orders/night-fleet.ts";
import { addGuns, caskOver, counterfeit, keepBetween } from "../../src/orders/night-signals.ts";
import { wouldBelieve } from "../../src/orders/night-fleet-watch.ts";
import { corvette, hunterOf } from "../../src/orders/night-hunter.ts";
import { describeEvent } from "../../src/present/text.ts";
import { lightNow } from "../../src/orders/clarity.ts";
import { bearingTo, rangeTo } from "../../src/core/relative.ts";
import { norm180 } from "../../src/core/angles.ts";
import { casualtiesOf } from "../../src/orders/damage.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { createSession, execute } from "../../src/cli/session.ts";

const opening = keptWorld(() => falseLightsLevel(1));
function run(w: World, seconds: number, until: (es: GameEvent[]) => boolean = () => false): GameEvent[] {
  const all: GameEvent[] = [], end = w.t + seconds;
  while (w.t < end) { const es = stepWorld(w); all.push(...es); if (until(es)) break; }
  return all;
}

describe("the fleet standing out", () => {
  it("is ten ships, their admiral and a corvette, in the dark, the Pelican unlit among them and at quarters", () => {
    const w = opening();
    expect(followers(w)).toHaveLength(10);
    expect(w.ships).toHaveLength(13);
    expect(lightNow(w)).toBeLessThan(0.01);
    expect(ours(w).lights).toBe("darkened");
    expect(ours(w).quarters).toBeTruthy();
    expect(w.nightFleet!.moonrise - w.t).toBeGreaterThan(95 * 60);
    expect(w.nightFleet!.moonrise - w.t).toBeLessThan(125 * 60);
  });

  it("keeps together, each ship to the course she was given, and none runs foul of another", () => {
    const w = opening();
    for (const v of w.ships) { const c = nightShipOf(v); if (c?.plan) c.plan = []; }
    let near = Infinity;
    for (let i = 0; i < 30; i++) { run(w, 60); for (const a of w.ships.slice(1)) for (const b of w.ships.slice(1)) if (a !== b) near = Math.min(near, rangeTo(a.ship, b.ship)); }
    for (const v of followers(w)) expect(Math.abs(v.ship.heading - 225)).toBeLessThan(25);
    expect(near).toBeGreaterThan(80);
  });
});

/** The Pelican put so far (nm) along a ship's true line to her admiral, dark, and the corvette sent out of the way. */
function between(w: World, id: string, share: number): void {
  const v = w.ships.find((x) => x.id === id)!, f = flagship(w), me = ours(w).ship;
  me.x = v.ship.x + (f.ship.x - v.ship.x) * share;
  me.y = v.ship.y + (f.ship.y - v.ship.y) * share;
}
const quiet = (w: World) => { nightShipOf(flagship(w))!.plan = []; Object.assign(corvette(w)!.ship, { x: 40_000, y: 40_000 }); return w; };
const mind = (w: World, id: string) => nightShipOf(w.ships.find((x) => x.id === id))!;

describe("what each French captain makes of a signal", () => {
  it("obeys her admiral: a rocket and the guns for a turn, and the ships alter together", () => {
    const w = quiet(opening()), n = w.nightFleet!;
    makeSignal(w, n.flagship, "rocket", n.code.starboard);
    run(w, 240);
    const turnedTo = followers(w).filter((v) => Math.abs(v.ship.heading - 270) < 25).length;
    expect(turnedTo).toBeGreaterThanOrEqual(6); // he does not turn himself, so those who see him come back to him
  });

  it("takes the same from us, dark, where she thinks he is; and one abeam of us does not", () => {
    const w = quiet(opening()), n = w.nightFleet!;
    between(w, "widow", 0.45);
    counterfeit(w, { call: "rocket", guns: n.code.larboard });
    run(w, 150);
    expect(mind(w, "widow").obeyed).toMatchObject({ meaning: "larboard", ours: true });
    expect(mind(w, "lofty").obeyed?.ours).toBeUndefined();
    expect(mind(w, "lofty").course).toBe(225);
  });

  it("will not take a number that is in no code, nor guns with no light before them", () => {
    const w = quiet(opening());
    between(w, "widow", 0.45);
    counterfeit(w, { call: "rocket", guns: 6 });
    run(w, 150);
    expect(followers(w).every((v) => !nightShipOf(v)!.obeyed)).toBe(true);
    const x = quiet(opening());
    between(x, "widow", 0.45);
    counterfeit(x, { guns: x.nightFleet!.code.larboard });
    run(x, 150);
    expect(followers(x).every((v) => !nightShipOf(v)!.obeyed)).toBe(true);
  });

  it("counts a gun of ours put in on the tail of his, where we lie on the same bearing", () => {
    const w = quiet(opening()), n = w.nightFleet!;
    n.code = { hold: 1, starboard: 2, larboard: 3, "bring-to": 4 };
    between(w, "goodwife", 0.5);
    makeSignal(w, n.flagship, "rocket", 2);
    run(w, 40);
    expect(addGuns(w, 1).ok).toBe(true);
    run(w, 110);
    expect(mind(w, "goodwife").obeyed?.meaning).toBe("larboard");
    expect(mind(w, "parson").obeyed?.meaning).not.toBe("larboard"); // near enough to him to see whose gun it was
  });

  it("doubts what unsays the last, and is put right by the corvette alongside her", () => {
    const w = quiet(opening()), n = w.nightFleet!;
    between(w, "widow", 0.45);
    counterfeit(w, { call: "rocket", guns: n.code.larboard });
    run(w, 200);
    between(w, "widow", 0.45);
    Object.assign(mind(w, "widow").flag, { x: ours(w).ship.x, y: ours(w).ship.y });
    counterfeit(w, { call: "rocket", guns: n.code.starboard });
    run(w, 80);
    expect(mind(w, "widow").doubt?.meaning).toBe("starboard");
    setRight(w, w.ships.find((v) => v.id === "widow")!, { x: 0, y: 0, course: 225 });
    expect(mind(w, "widow")).toMatchObject({ course: 225 });
    expect(mind(w, "widow").doubt).toBeUndefined();
  });
});

describe("the corvette", () => {
  it("goes to where a false signal was made, and searches there; she cannot see a dark brig a mile off", () => {
    const w = opening(), c = hunterOf(corvette(w))!;
    nightShipOf(flagship(w))!.plan = [];
    between(w, "widow", 0.3);
    counterfeit(w, { call: "rocket", guns: 2 });
    run(w, 90);
    expect(c.phase).toBe("hunting");
    expect(Math.hypot(c.mark!.x - ours(w).ship.x, c.mark!.y - ours(w).ship.y)).toBeLessThan(1800);
    ours(w).ship.x += 5000;
    run(w, 900, () => c.phase === "searching");
    expect(c.phase).toBe("searching");
  });

  it("goes after a cask with a lantern on it, and is the wiser for it", () => {
    const w = opening(), v = corvette(w)!, c = hunterOf(v)!;
    nightShipOf(flagship(w))!.plan = [];
    Object.assign(ours(w).ship, { x: v.ship.x - 2200, y: v.ship.y + 300 }); // to leeward of her: to windward she must work up to it
    counterfeit(w, { call: "rocket", guns: 2 });
    expect(caskOver(w).ok).toBe(true);
    run(w, 60);
    ours(w).ship.x += 6000;
    run(w, 1500, () => c.cheated > 0);
    expect(c.cheated).toBe(1);
  });
});

describe("what our own people make of it", () => {
  it("writes on the slate what the ships did after a signal of his, and reads it when he makes it again", () => {
    const w = quiet(opening()), n = w.nightFleet!;
    nightShipOf(flagship(w))!.plan = [{ at: w.t + 5, meaning: "starboard", call: "rocket" }];
    const es = run(w, 300).filter((e) => e.type === "FleetNight");
    expect(es.find((e) => e.data!.what === "signal")?.data).toMatchObject({ guns: n.code.starboard, call: "rocket", stop: true });
    expect(n.watch.learned[n.code.starboard]).toBe("starboard");
    expect(describeEvent(es.find((e) => e.data!.what === "summed")!, w)).toMatch(/altered to starboard.*four points to starboard together/);
  });

  it("says, where we lie between, that one gun more would be taken for his", () => {
    const w = quiet(opening());
    between(w, "widow", 0.45);
    nightShipOf(flagship(w))!.plan = [{ at: w.t + 5, meaning: "larboard", call: "rocket" }];
    const e = run(w, 90).find((x) => x.data?.what === "signal")!;
    expect(describeEvent(e, w)).toMatch(/if we are quick\. \(fire another gun\)$/);
  });

  it("keeps his guns and ours apart when both are signalling at once", () => {
    const w = quiet(opening()), n = w.nightFleet!;
    makeSignal(w, n.flagship, "rocket", 2);
    run(w, 6);
    counterfeit(w, { call: "rocket", guns: 4 });
    run(w, 80);
    expect(n.watch.slate.map((l) => [l.by, l.guns, l.added])).toEqual([["admiral", 2, 0], ["ours", 4, 0]]);
  });

  it("does not claim for our signal what they may be doing for his", () => {
    const w = quiet(opening()), n = w.nightFleet!;
    nightShipOf(flagship(w))!.plan = [{ at: w.t + 5, meaning: "larboard", call: "rocket" }];
    run(w, 95);
    counterfeit(w, { call: "rocket", guns: n.code["bring-to"] });
    const e = run(w, 300).find((x) => x.data?.what === "summed" && x.data.ours);
    expect(describeEvent(e!, w)).toMatch(/^.*After our .*, sir, and his so near it: .*I can't say which of the two they are at/);
  });

  it("ends at the moon's rising with how they lie", () => {
    const w = quiet(opening());
    w.nightFleet!.moonrise = w.t + 5;
    const e = run(w, 10).find((x) => x.data?.what === "ended")!;
    expect(describeEvent(e, w)).toMatch(/There is the moon, sir.*Every one of them is in company/);
  });
});

describe("the master working her in between a ship and her admiral", () => {
  it("brings her there, ahead of the ship named, and gives it up for another course of the captain's", () => {
    const w = quiet(opening());
    expect(keepBetween(w, "goodwife").ok).toBe(true);
    const es = run(w, 2400, (x) => x.some((e) => e.data?.what === "between-there"));
    expect(es.some((e) => e.data?.what === "between-there")).toBe(true);
    const g = w.ships.find((v) => v.id === "goodwife")!.ship, f = flagship(w).ship, me = ours(w).ship;
    expect(Math.abs(norm180(bearingTo(g, me) - bearingTo(g, f)))).toBeLessThan(22);
    issueOrder(w, { kind: "steer", heading: 180 });
    run(w, 60);
    expect(w.nightFleet!.between).toBeUndefined();
  });
});

describe("as many as may be", () => {
  it("is a place from which some of them would take us for him, reached, and the master says how many", () => {
    for (const seed of [1, 4]) {
      const w = quiet(falseLightsLevel(seed));
      expect(keepBetween(w).ok).toBe(true);
      const e = run(w, 2400, (x) => x.some((y) => y.data?.what === "between-there")).find((y) => y.data?.what === "between-there");
      expect(Number(e?.data?.n)).toBeGreaterThanOrEqual(2);
      expect(wouldBelieve(w, ours(w).ship).length).toBeGreaterThanOrEqual(2);
    }
  });
});

describe("the corvette, once satisfied", () => {
  it("is satisfied no longer when another false signal comes from where we are", () => {
    const w = opening(), c = hunterOf(corvette(w))!;
    nightShipOf(flagship(w))!.plan = [];
    c.satisfied = w.t + 1200;
    between(w, "widow", 0.3);
    counterfeit(w, { call: "rocket", guns: 2 });
    run(w, 90);
    expect(c.satisfied).toBeUndefined();
  });
});

describe("the master's word and the captain's", () => {
  it("lies by when their place is astern of her, and a course ordered inside the wind takes her from him all the same", () => {
    const w = quiet(opening()), f = flagship(w).ship, me = ours(w).ship;
    Object.assign(me, along(f, 225, 2500)); // well ahead of their admiral
    expect(keepBetween(w, "parson").ok).toBe(true);
    run(w, 180);
    expect(w.nightFleet!.between!.lying).toBe(true);
    expect(me.u).toBeLessThan(2);
    issueOrder(w, { kind: "steer", heading: 80 });
    expect(w.nightFleet!.between).toBeUndefined();
  });
});

describe("the Pelican beaten", () => {
  const helpless = (w: World) => { const r = casualtiesOf(ours(w)); r.wheel = { tackles: Infinity, repaired: Infinity }; r.cut = (["fore", "main"] as const).map((group) => ({ group, until: Infinity })) as never; };
  it("is not taken for want of her wheel and braces, but for lying so under the corvette's guns", () => {
    const w = quiet(opening());
    helpless(w);
    run(w, 5);
    expect(w.nightFleet!.ended).toBeUndefined();
    const v = corvette(w)!, c = hunterOf(v)!;
    v.nightHunter = c; c.phase = "fighting"; c.since = w.t; c.seenAt = w.t;
    w.nightFleet!.watch.helpless = w.t - 299;
    Object.assign(v.ship, { x: ours(w).ship.x + 200, y: ours(w).ship.y });
    helpless(w);
    const e = run(w, 5).find((x) => x.data?.what === "ended");
    expect(describeEvent(e!, w)).toMatch(/She has the better of us, sir: the wheel is gone/);
  });
});

describe("the fleet lost", () => {
  it("is made for again by the master, where their admiral is reckoned to be, and he says so", () => {
    const w = quiet(opening()), f = flagship(w).ship;
    Object.assign(ours(w).ship, along(f, 135, 5 * 1852));
    expect(keepBetween(w).ok).toBe(true);
    const es = run(w, 60);
    expect(es.some((e) => e.data?.what === "between-rejoin")).toBe(true);
    const was = rangeTo(ours(w).ship, f);
    run(w, 900);
    expect(rangeTo(ours(w).ship, f)).toBeLessThan(was - 1000);
    expect(ours(w).quarters).toBeTruthy();
    expect(JSON.stringify(es)).not.toMatch(/stand-down/);
  });
});

describe("the corvette knows us", () => {
  it("he names first what our orders ask, to keep clear of her, and to fight her an order that does something: we are at quarters already", () => {
    const w = opening(), s = createSession(w, { scenario: "false-lights", seed: 1, autoPause: "off" });
    const words = describeEvent({ t: w.t, type: "FleetNight", significance: 3, data: { what: "engages", who: "officer-of-the-watch", rel: 0 } }, w)!;
    expect(words).toMatch(/\(make all sail; or engage the corvette\)$/);
    const said = execute(s, "engage the corvette").join(" ");
    expect(said).toMatch(/I'll close her/);
    expect(ours(w).order?.spec).toMatchObject({ target: corvette(w)!.id });
  });
});
