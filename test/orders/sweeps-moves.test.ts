/**
 * A ship rowed and not sailed (T271; docs/design/sweeps.md, "Moved by the sweeps"): a course is a turn where she lies and never a tack or a wear, a
 * distance is made and she stops there, water is backed to take the way off her; and the sweeps are made ready beforehand.
 */
import { describe, expect, it } from "vitest";
import { compileDirective } from "../../src/orders/compile.ts";
import type { Intent } from "../../src/orders/directive.ts";
import { issueOrders } from "../../src/orders/orders.ts";
import { inSweeps, orderSweeps, outSweeps, READY_SHARE, STOPPED, sweepsState, underSweeps } from "../../src/orders/sweeps.ts";
import { moveBySweeps } from "../../src/orders/sweeps-moves.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { createWorld, ours, stepWorld, type World } from "../../src/orders/world.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { isSet } from "../../src/ship/ship.ts";
import { KNOT, NAUTICAL_MILE, toKnots } from "../../src/core/units.ts";
import { describeEvent } from "../../src/present/text.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { slateLines } from "../../tools/deck/src/words.ts";
import { rowedAnswer, sweepsAnswer } from "../../src/present/sweeps-words.ts";
import { F5_WEATHERLINESS } from "./support.ts";

const YARDS = 0.9144, OUT = ALBATROSS.sweeps!.outSeconds;

/** The sloop under bare poles heading south, nine knots of wind on her starboard beam, going at `kn`; her sweeps out and pulling unless `sweeps` is false. */
function rowedShip(kn = 0, sweeps = true): World {
  const w = createWorld({ cls: ALBATROSS, name: "Pelican", preset: "bare poles", heading: 180, speedKn: kn, wind: { from: 259, kn: 9 }, seed: 1, weatherliness: F5_WEATHERLINESS, waveHeight: 0.3 });
  if (sweeps) { outSweeps(w, ours(w)); ours(w).sweeps!.ready = w.t; }
  return w;
}
function steps(w: World, seconds: number, each?: () => void): GameEvent[] {
  const out: GameEvent[] = [];
  for (const end = w.t + seconds; w.t < end - 1e-9;) { out.push(...stepWorld(w)); each?.(); }
  return out;
}
/** The captain's order, as the parser gives it. */
function order(w: World, i: Intent, then?: Intent): string {
  const c = compileDirective(w, { intent: i, ...(then ? { then: { intent: then } } : {}) });
  if (!("specs" in c)) throw new Error(JSON.stringify(c));
  issueOrders(w, c.specs);
  const spec = ours(w).order?.spec;
  return spec?.kind === "steer" && underSweeps(ours(w)) ? rowedAnswer(w, spec) : "";
}
const north: Intent = { kind: "steer", course: { kind: "absolute", deg: 0 } };
const noSail = (w: World) => !Object.values(ours(w).ship.sails).some(isSet);

describe("a course ordered under the sweeps", () => {
  it("is a turn where she lies, one side pulling and the other backing: no tack, no wear, no sail, within a ship's length or two", () => {
    const w = rowedShip(1.2), me = ours(w), from = { x: me.ship.x, y: me.ship.y };
    expect(order(w, north)).toMatch(/^Aye aye, sir\. The sweeps shall turn her to north: larboard side pulling, starboard side backing\. She'll be (?:about )?five/);
    let far = 0;
    steps(w, 330, () => {
      expect(me.crew.manoeuvre).toBeNull();
      far = Math.max(far, Math.hypot(me.ship.x - from.x, me.ship.y - from.y));
    });
    expect(Math.abs(((me.ship.heading + 180) % 360) - 180)).toBeLessThan(10);
    expect(far).toBeLessThan(60);
    expect(noSail(w)).toBe(true);
  });

  it("ordered while they are still going out, she is not worn meanwhile, nor got under way under sail", () => {
    const w = rowedShip(0.5, false), me = ours(w);
    outSweeps(w, me);
    order(w, north);
    steps(w, 60, () => { expect(me.crew.manoeuvre).toBeNull(); expect(me.crew.underWay).toBeNull(); });
    expect(noSail(w)).toBe(true);
  });

  for (const kind of ["tack", "wear"] as const) it(`"${kind}" is the same turn, on to the other tack`, () => {
    const w = rowedShip();
    order(w, { kind });
    expect(ours(w).crew.manoeuvre).toBeNull();
    expect(ours(w).order?.spec).toMatchObject({ kind: "steer", heading: expect.closeTo(338, -1) });
  });

  it("under sail, with the sweeps in, is as it was: she goes about for it", () => {
    const w = createWorld({ cls: ALBATROSS, name: "Pelican", preset: "topsails", heading: 200, speedKn: 4, wind: { from: 259, kn: 12 }, seed: 1, weatherliness: F5_WEATHERLINESS, waveHeight: 0.3 });
    order(w, north);
    expect(ours(w).crew.manoeuvre).not.toBeNull();
  });
});

describe("a distance under the sweeps", () => {
  it("a hundred yards is made, and she stops there within ten yards, no sail set; and he says so", () => {
    const w = rowedShip(), me = ours(w), from = me.ship.y;
    expect(order(w, { kind: "keep-on", distanceNm: (100 * YARDS) / NAUTICAL_MILE })).toBe("A hundred yards ahead under the sweeps, aye aye, sir. I'll stop her there.");
    const said = steps(w, 600).map((e) => describeEvent(e, w)).join("\n");
    expect(said).toContain("That's our hundred yards, sir, and the way's off her. They're lying on their oars.");
    expect(Math.abs((from - me.ship.y) / YARDS - 100)).toBeLessThan(10);
    expect(Math.abs(me.ship.u)).toBeLessThan(STOPPED);
    expect(noSail(w)).toBe(true);
  });

  it("hove to under bare poles, the order ends that, and the sweeps give way", () => {
    const w = rowedShip(), me = ours(w);
    issueOrders(w, [{ kind: "heave-to" }]);
    steps(w, 60);
    expect(toKnots(me.ship.u)).toBeLessThan(0.3);
    order(w, { kind: "keep-on", distanceNm: 0.1 });
    steps(w, 120);
    expect(me.crew.manoeuvre).toBeNull();
    expect(toKnots(me.ship.u)).toBeGreaterThan(0.5);
  });

  it("followed by a course, she is not stopped between", () => {
    const w = rowedShip();
    order(w, { kind: "keep-on", distanceNm: 0.05 }, north);
    expect(ours(w).order?.spec).toMatchObject({ kind: "steer", distanceNm: 0.05 });
    expect(ours(w).order?.spec).not.toHaveProperty("sweeps");
  });

  it("with too much way on her, he says how far she will run", () => {
    const w = rowedShip(2.5, false);
    outSweeps(w, ours(w));
    expect(order(w, { kind: "keep-on", distanceNm: 0.05 })).toMatch(/But she has .* on her, and will run .* yards before they can stop her\./);
  });

  it("ordered of the sweeps by name with sail set and none out, they are got out, the sail comes off her, and none is made", () => {
    const w = createWorld({ cls: ALBATROSS, name: "Pelican", preset: "topsails", heading: 180, speedKn: 1, wind: { from: 259, kn: 5 }, seed: 1, weatherliness: F5_WEATHERLINESS, waveHeight: 0.3 });
    const r = moveBySweeps(w, { kind: "sweeps", work: "out", run: 0.05 }, null);
    expect(r).toMatchObject({ ok: true, sail: true, spec: { kind: "steer", heading: 180, sweeps: "run" } });
    steps(w, 1200);
    expect(noSail(w)).toBe(true);
    expect(sweepsState(w, ours(w))).toBe("pulling");
    expect(Math.abs(ours(w).ship.u)).toBeLessThan(STOPPED);
  });

  it("sailing at five knots when it is ordered, the sweeps out: past it, she is stopped, and he says how far past", () => {
    const w = createWorld({ cls: ALBATROSS, name: "Pelican", preset: "topsails", heading: 180, speedKn: 4.5, wind: { from: 259, kn: 9 }, seed: 1, weatherliness: F5_WEATHERLINESS, waveHeight: 0.3 });
    outSweeps(w, Object.assign(ours(w), { ship: Object.assign(ours(w).ship, { u: 1 }) }));
    ours(w).sweeps!.ready = w.t;
    ours(w).ship.u = 4.5 * KNOT;
    moveBySweeps(w, { kind: "sweeps", work: "out", run: 0.05 }, null);
    const events = steps(w, 900);
    expect(events.map((e) => describeEvent(e, w)).join("\n")).toMatch(/She's stopped, sir, .* yards past our half cable: she had too much way on her/);
    expect(events.filter((e) => e.type === "Inquiry" && e.data?.kind === "sails-drawing")).toEqual([]);
  });

  it("aground or at anchor it is refused, and says why", () => {
    const w = rowedShip(0, false);
    ours(w).ship.aground = {} as never;
    expect(moveBySweeps(w, { kind: "sweeps", work: "out", run: 0.05 }, null)).toMatchObject({ ok: false, master: expect.stringContaining("fast on the ground") });
    delete ours(w).ship.aground;
    ours(w).crew.moored = true;
    expect(moveBySweeps(w, { kind: "sweeps", work: "out", run: 0.05 }, null)).toMatchObject({ ok: false, master: expect.stringContaining("anchor") });
  });
});

describe("water backed", () => {
  it("takes the way off her in half the distance she would run by herself, and holds her", () => {
    const backed = rowedShip(1.5), left = rowedShip(1.5, false), y = ours(backed).ship.y;
    issueOrders(backed, [{ kind: "sweeps", work: "stop" }]);
    steps(backed, 240); steps(left, 240);
    expect(Math.abs(ours(backed).ship.u)).toBeLessThan(STOPPED);
    expect(y - ours(backed).ship.y).toBeLessThan((y - ours(left).ship.y) / 2);
    expect(ours(backed).sweeps?.lying).toBe(true);
  });

  it("ends the distance in hand, and a course ordered after sets them pulling again", () => {
    const w = rowedShip();
    order(w, { kind: "keep-on", distanceNm: 0.5 });
    steps(w, 60);
    issueOrders(w, [{ kind: "sweeps", work: "stop" }]);
    expect(ours(w).order).toBeNull();
    order(w, { kind: "steer", course: { kind: "absolute", deg: 180 } });
    steps(w, 200);
    expect(toKnots(ours(w).ship.u)).toBeGreaterThan(1);
  });

  it("with sail on her, or with the sweeps in, she is not held by them, and he says so", () => {
    const w = rowedShip(0, false);
    expect(orderSweeps(w, ours(w), "stop").master).toBe("The sweeps are in, sir.");
  });
});

describe("the sweeps made ready beforehand", () => {
  it("take their share of the time then, and out sweeps only the rest; told when they are ready", () => {
    const w = rowedShip(1, false), me = ours(w);
    expect(orderSweeps(w, me, "ready").master).toMatch(/^Ready the sweeps, aye aye, sir\. .*three minutes/);
    expect(sweepsState(w, me)).toBe("getting ready");
    expect(underSweeps(me)).toBe(false);
    const said = steps(w, READY_SHARE * OUT + 1).map((e) => describeEvent(e, w)).join("\n");
    expect(said).toContain("The sweeps are ready, sir, cast loose and laid along by their ports. A minute will put them out. (out sweeps)");
    expect(sweepsState(w, me)).toBe("ready");
    outSweeps(w, me);
    expect(me.sweeps!.ready - w.t).toBeCloseTo((1 - READY_SHARE) * OUT, 0);
  });

  it("ordered out half way through, they carry on from there", () => {
    const w = rowedShip(1, false), me = ours(w);
    orderSweeps(w, me, "ready");
    steps(w, 90);
    outSweeps(w, me);
    expect(me.sweeps!.ready - w.t).toBeCloseTo(OUT - 90, 0);
  });

  it("may be done under sail, however fast she goes; the men stay at their stations; and are secured again", () => {
    const w = createWorld({ cls: ALBATROSS, name: "Pelican", preset: "topsails", heading: 180, speedKn: 7, wind: { from: 300, kn: 20 }, seed: 1, weatherliness: F5_WEATHERLINESS, waveHeight: 1 }), me = ours(w);
    expect(orderSweeps(w, me, "ready").master).toContain("the men stay at their stations");
    expect(me.parties ?? []).toEqual([]);
    expect(inSweeps(w, me)).toEqual({ ok: true, secured: true });
    expect(sweepsState(w, me)).toBeNull();
  });
});

describe("the status line and the slate", () => {
  it("say that they are getting ready, are ready, and lie on their oars", () => {
    const w = rowedShip(0, false), me = ours(w), line = () => slateLines(captainFrame(w).told).find((l) => l.startsWith("Sweeps:"));
    expect(line()).toBeUndefined();
    orderSweeps(w, me, "ready");
    expect(line()).toBe("Sweeps: being got ready");
    steps(w, READY_SHARE * OUT);
    expect(line()).toBe("Sweeps: ready");
    outSweeps(w, me);
    issueOrders(w, [{ kind: "sweeps", work: "stop" }]);
    steps(w, 100);
    expect(line()).toMatch(/^Sweeps: out, lying on their oars; 2 kn at the most/);
  });
});

describe("how the sweeps stand, asked", () => {
  it("in: how long to get out, how fast, and what they can be told", () => {
    const said = sweepsAnswer(rowedShip(0, false));
    expect(said).toMatch(/^The sweeps are in, sir\..*four minutes.*two knots at the most\. They can pull her a distance or on a course, turn her round/);
  });
  it("she going too fast for them, he says so", () => expect(sweepsAnswer(rowedShip(5, false))).toMatch(/too fast for them now/));
  it("getting ready, ready, going out and laid in", () => {
    const w = rowedShip(0, false), me = ours(w);
    orderSweeps(w, me, "ready");
    expect(sweepsAnswer(w)).toMatch(/^The sweeps are being got ready, sir: three minutes yet\./);
    steps(w, READY_SHARE * OUT);
    expect(sweepsAnswer(w)).toMatch(/^The sweeps are ready, sir/);
    issueOrders(w, [{ kind: "heave-to" }]);
    outSweeps(w, me);
    expect(sweepsAnswer(w)).toMatch(/^The sweeps are going out, sir, sixteen of them, with forty-eight men: a minute yet\. Then they'll stop her, and lie on their oars, for we're hove to\./);
    steps(w, 200);
    expect(sweepsAnswer(w)).toMatch(/They're lying on their oars, for we're hove to\./);
    inSweeps(w, me);
    expect(sweepsAnswer(w)).toMatch(/^The sweeps are being laid in, sir/);
  });
  it("turning her, pulling her a distance, and backing water", () => {
    const w = rowedShip();
    order(w, north);
    expect(sweepsAnswer(w)).toContain("They're turning her to north, one side pulling and the other backing.");
    const d = rowedShip();
    order(d, { kind: "keep-on", distanceNm: (100 * YARDS) / NAUTICAL_MILE });
    expect(sweepsAnswer(d)).toMatch(/They're pulling her south: a hundred yards yet, and then they'll stop her\./);
    ours(d).ship.u = 1.5 * KNOT;
    issueOrders(d, [{ kind: "sweeps", work: "stop" }]);
    expect(sweepsAnswer(d)).toMatch(/They're backing water to stop her/);
  });
  it("the men tiring, he says so", () => {
    const w = rowedShip();
    ours(w).sweeps!.fresh = w.t - 4000;
    expect(sweepsAnswer(w)).toContain("The men are tiring, sir.");
  });
});
