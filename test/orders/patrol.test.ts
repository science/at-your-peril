/**
 * The patrol lugger's commander, the friends ashore and our boat's officer on her night (docs/design/the-patrol-lugger.md):
 * what each does of what he can see, and nothing of what he cannot.
 */
import { describe, expect, it } from "vitest";
import { patrolAtAnchor } from "../../src/cli/patrol-level.ts";
import { keptWorld } from "../support/kept.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { patrolOf, patrolVessel, type PatrolPhase } from "../../src/orders/patrol.ts";
import { answerHail, answerInLights, warnBoat } from "../../src/orders/patrol-boat.ts";
import { hoistOut } from "../../src/orders/boats.ts";
import { officerOf } from "../../src/orders/boat-officer.ts";
import { partyOf, sendToLand } from "../../src/orders/landing.ts";
import { GROUP_EVERY, lanternLit, showLight } from "../../src/orders/lanterns.ts";
import { describeEvent } from "../../src/present/text.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";

const opening = keptWorld(() => patrolAtAnchor(1));

function run(w: World, seconds: number, until: (es: GameEvent[]) => boolean = () => false): GameEvent[] {
  const all: GameEvent[] = [], end = w.t + seconds;
  while (w.t < end) {
    const es = stepWorld(w);
    all.push(...es);
    if (until(es)) break;
  }
  return all;
}
const said = (es: GameEvent[], what: string) => es.find((e) => e.type === "NightPatrol" && e.data!.what === what);
/** The lugger put at (x, y), her head `heading`, on her beat or doing as `phase` says; her offing kept as she lies. */
function lugger(w: World, x: number, y: number, heading: number, phase: PatrolPhase = "beat") {
  const v = patrolVessel(w)!, c = patrolOf(v)!;
  Object.assign(v.ship, { x, y, heading });
  Object.assign(c, { phase, leg: { side: heading < 180 ? 1 : -1, to: 5000, off: y - 300, lookIn: false }, nextLook: 0 });
  delete c.steering;
  v.crew.helm.order = { kind: "course", heading };
  return { v, c };
}

describe("the lugger on her beat", () => {
  it("keeps along the shore with her lights showing, at the offing drawn", () => {
    const w = opening(), { v, c } = lugger(w, -7000, 2200, 90);
    run(w, 1500);
    expect(c.phase).toBe("beat");
    expect(v.lights).toBe("shown");
    expect(v.ship.x).toBeGreaterThan(-5500);
    expect(Math.abs(v.ship.y - 2200)).toBeLessThan(400);
  });

  it("goes by a dark ship she cannot make out, and never alters for her", () => {
    const w = opening(), { c } = lugger(w, -2500, 2900, 90);
    w.lanterns = []; // no friends' light for him to look at
    run(w, 1500);
    expect(w.patrol!.nearest).toBeLessThan(1600);
    expect(w.patrol!.shipSeen).toBeUndefined();
    expect(c.phase).toBe("beat");
  });

  it("goes to look at a light, dark once she has made out a hull, challenges, and gives the alarm when nothing answers", () => {
    const w = opening(), { v, c } = lugger(w, -2500, 2900, 90);
    ours(w).lights = "shown";
    run(w, 400, () => c.phase === "going-to-look");
    expect(c.phase).toBe("going-to-look");
    const to = run(w, 2400, (es) => !!said(es, "challenge"));
    expect(describeEvent(said(to, "challenge")!, w)).toMatch(/hove to .*, sir, and showing a light, once and twice and once again/);
    expect(v.lights).toBe("darkened");
    const after = run(w, 300, (es) => !!said(es, "alarm"));
    expect(describeEvent(said(after, "alarm")!, w)).toMatch(/A gun, sir, .*And a blue light, and there go two rockets\. They've seen us\./);
    expect(w.patrol!.roused).toMatchObject({ by: "ship" });
    expect(c.phase).toBe("shadowing");
  });

  it("a light in answer brings her within hail; the count's French may satisfy her, and she goes back to her beat", () => {
    const w = opening(), { c } = lugger(w, -1200, 1900, 90);
    ours(w).lights = "shown";
    run(w, 2400, (es) => !!said(es, "challenge"));
    expect(answerHail(w)).toBe("not within hail");
    expect(answerInLights(w)).toBe(true);
    run(w, 900, (es) => !!said(es, "hail"));
    expect(w.patrol!.challenge?.how).toBe("hail");
    expect(answerHail(w)).toEqual({ who: "The count", how: "fluent" });
    w.patrol!.challenge!.answer!.good = true;
    const es = run(w, 30, (x) => !!said(x, "satisfied"));
    expect(said(es, "satisfied")).toBeDefined();
    expect(w.patrol!.roused).toBeUndefined();
    expect(c.phase).toBe("beat");
    run(w, 600);
    expect(w.patrol!.roused).toBeUndefined();
  });

  it("what he went to look at gone, he searches dark, then lights up and goes back to his beat", () => {
    const w = opening(), { v, c } = lugger(w, -2800, 2900, 90);
    ours(w).lights = "shown";
    run(w, 400, () => c.phase === "going-to-look");
    ours(w).lights = "darkened";
    ours(w).ship.y = 900; // out of the way: nothing is where the light was
    for (const a of ours(w).anchors!) if (a.at) a.at.y -= 600;
    w.lanterns = [];
    run(w, 2400, () => (c.phase as string) === "searching");
    run(w, 20);
    expect(v.lights).toBe("darkened");
    run(w, 1200, () => (c.phase as string) === "beat");
    expect(c.phase).toBe("beat");
    expect(v.lights).toBe("shown");
  });
});

/** The cutter in the water and pulling in with the passengers, the lugger far away. */
const boatAway = keptWorld(() => {
  const w = opening();
  lugger(w, -9000, 2200, 90, "lying-by");
  patrolOf(patrolVessel(w))!.until = Infinity;
  hoistOut(w);
  run(w, 1800, (es) => es.some((e) => e.type === "BoatHoistedOut"));
  run(w, 1200, () => (w.lanterns![0]!.watch?.reported ?? 0) > 0);
  sendToLand(w, "land", "first-cutter", "passengers", "cove");
  run(w, 1500, () => officerOf(w)?.landing?.stage === "pulling");
  run(w, 420);
  return w;
});

describe("the boat's officer on the lugger's night", () => {
  it("lies close while the lugger comes down on him, and goes on when she is by", () => {
    const w = boatAway(), b = w.ships.find((v) => v.cls.boat)!, o = officerOf(w)!;
    lugger(w, b.ship.x - 1800, b.ship.y + 250, 90);
    run(w, 900, () => o.night?.close !== undefined);
    expect(o.night!.close).toBeDefined();
    run(w, 1500, () => o.night?.close === undefined);
    expect(o.night!.close).toBeUndefined();
    expect(w.patrol!.taken).toBeUndefined();
  });

  it("three lights keep him on the beach, and one brings him off", () => {
    const w = boatAway(), o = officerOf(w)!;
    run(w, 3600, () => partyOf(w, "passengers")!.where === "ashore");
    expect(warnBoat(w)).toBe(true);
    run(w, 600);
    expect(o.landing!.stage).toMatch(/beached|hauling|shoving-off|waiting-flood/);
    expect(o.night!.keeping).toBeDefined();
    expect(warnBoat(w, 1)).toBe(true);
    run(w, 900, () => o.duty === "returning");
    expect(o.duty).toBe("returning");
  });

  it("the ship gone from where he left her, he waits there and shows a lantern, which she sees; one light from her, and he comes to it", () => {
    const w = boatAway(), o = officerOf(w)!, me = ours(w);
    run(w, 5400, () => o.duty === "returning");
    me.ship.x += 1500;
    for (const a of me.anchors!) if (a.at) a.at.x += 1500;
    const es = run(w, 4000, (x) => !!said(x, "boat-light"));
    expect(describeEvent(said(es, "boat-light")!, w)).toMatch(/A lantern, sir, low on the water, .*That's the cutter, looking for us\./);
    expect(Math.hypot(o.night!.home.x - me.ship.x, o.night!.home.y - me.ship.y)).toBeGreaterThan(1200);
    // Shown toward her lantern, and not toward the cove, which bears elsewhere (2026-12-28: he showed it seven times toward the cove, and she never saw it).
    w.lanterns![0]!.watch!.bearing = (Math.atan2(o.night!.home.x - me.ship.x, o.night!.home.y - me.ship.y) * 180) / Math.PI + 90;
    warnBoat(w, 1);
    run(w, 3600, () => me.boatRope !== null && me.boatRope !== undefined);
    expect(me.boatRope).toBeTruthy();
  });

  it("one light is asked for once, and not again until something has changed; her lantern is told quietly the while, less and less often", () => {
    const w = boatAway(), o = officerOf(w)!, me = ours(w);
    run(w, 5400, () => o.duty === "returning");
    const shift = (x: number) => { me.ship.x += x; for (const a of me.anchors!) if (a.at) a.at.x += x; };
    shift(1500);
    const lights = (es: GameEvent[]) => es.filter((e) => e.type === "NightPatrol" && e.data!.what === "boat-light");
    const es = lights(run(w, 6000)), words = es.map((e) => describeEvent(e, w)!);
    expect(words[0]).toMatch(/\(show one light\)$/);
    expect(es[0]!.data!.stop).toBe(true);
    // He shows it every five minutes: the second, the fourth, the eighth and the sixteenth are told.
    expect(es.length).toBeGreaterThanOrEqual(3);
    expect(es.length).toBeLessThanOrEqual(5);
    for (const [i, e] of es.slice(1).entries()) { expect(e.data!.stop).toBe(false); expect(words[i + 1]).toMatch(/The cutter's lantern again, sir, .*\.$/); }
    // Carried further off: that is a change, and he asks again.
    shift(700);
    expect(describeEvent(lights(run(w, 700))[0]!, w)).toMatch(/\(show one light\)$/);
  }, 60_000);

  it("the coast roused with the passengers still in the boat, he brings them back", () => {
    const w = boatAway();
    w.patrol!.roused = { t: w.t, by: "ship", soldiers: w.t + 2400 };
    const es = run(w, 3600, (x) => x.some((e) => e.type === "LandingReported"));
    expect(describeEvent(es.find((e) => e.type === "LandingReported")!, w)).toMatch(/saw the rockets, and brought the passengers off again/);
    expect(partyOf(w, "passengers")!.where).toBe("ship");
    expect(w.lanterns![0]!.met).toBeDefined();
  });

  it("caught under her bows in open water, he is taken", () => {
    const w = boatAway(), b = w.ships.find((v) => v.cls.boat)!;
    lugger(w, b.ship.x - 150, b.ship.y + 10, 90);
    const es = run(w, 900, () => !!w.patrol!.taken);
    expect(w.patrol!.taken).toMatchObject({ boat: "first-cutter", laden: true });
    expect(said(es, "boat-taken")).toBeDefined();
  });
});

describe("the friends ashore", () => {
  it("see our one light from where they show theirs", () => {
    for (const seed of [1, 43]) {
      const w = patrolAtAnchor(seed), l = w.lanterns![0]!;
      run(w, 1200, () => l.watch?.reported !== undefined);
      expect(showLight(w, 1), `seed ${seed}`).toEqual({ shown: true });
      expect(l.answered).toBeDefined();
    }
  });

  it("cover their light while they see her lights, and show it again when she is gone", () => {
    const w = opening(), l = w.lanterns![0]!;
    lugger(w, 0, 0.9 * NAUTICAL_MILE, 90, "lying-by");
    patrolOf(patrolVessel(w))!.until = Infinity;
    ours(w).ship.y = 6000; // out of her sight
    w.t = l.from - 30;
    run(w, GROUP_EVERY + 20);
    expect(l.hushed).toBeGreaterThan(w.t);
    expect(lanternLit(l, l.from + GROUP_EVERY + 0.5)).toBe(false);
    patrolVessel(w)!.ship.x = 30_000;
    run(w, 300);
    expect(l.hushed).toBeLessThan(w.t);
  });
});
