/**
 * Sweeps (docs/design/sweeps.md): the long oars of a brig-sloop, a gun-brig or a lugger, worked through ports low in her
 * side to move her and turn her in a calm. S1 the push, S2 the turning, S3 the party, S3b tiring.
 */
import { describe, expect, it } from "vitest";
import { KNOT, toKnots } from "../../src/core/units.ts";
import { norm180 } from "../../src/core/angles.ts";
import { setHelmOrder } from "../../src/crew/helmsman.ts";
import { createWorld, ours, stepWorld, type Vessel, type World } from "../../src/orders/world.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { GUN_BRIG } from "../../src/ship/classes/gun-brig.ts";
import { LUGGER } from "../../src/ship/classes/lugger.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import type { ShipClass } from "../../src/ship/types.ts";
import { inSweeps, outSweeps, relieveSweeps, SWEEP_FATIGUE, SWEEP_STROKE_KN, sweepsPush, TIRED_FOR, TIRED_LOADING, tiredLoading } from "../../src/orders/sweeps.ts";
import { partyMen, partyOf } from "../../src/orders/parties.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { ensureGuns, gunPace } from "../../src/orders/guns.ts";
import { billFor } from "../../src/crew/quarter-bill.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { F5_WEATHERLINESS } from "./support.ts";

const PRESET: Record<string, string> = { lugger: "fore lug and mizzen" };

/** A ship of the class lying still in a flat calm, heading east, no sea, not at quarters. */
function becalmed(cls: ShipClass): World {
  return createWorld({
    cls, name: cls.name, preset: PRESET[cls.id] ?? "topsails", heading: 90, speedKn: 0,
    wind: { from: 0, kn: 0 }, seed: 1, weatherliness: F5_WEATHERLINESS, waveHeight: 0,
  });
}

/** Step her `seconds` with the sea held at `sea` metres. */
function run(w: World, seconds: number, sea = 0): void {
  for (const end = w.t + seconds; w.t < end - 1e-9;) { w.sea.waveHeight = sea; stepWorld(w); }
}

const kn = (w: World) => toKnots(ours(w).ship.u);

describe("the sweeps' push (S1)", () => {
  for (const cls of [ALBATROSS, GUN_BRIG, LUGGER]) {
    it(`the ${cls.name} swept in a flat calm comes to ${cls.sweeps?.calmKn} knots within ten minutes of the sweeps being out`, () => {
      const w = becalmed(cls), v = ours(w);
      expect(outSweeps(w, v).ok).toBe(true);
      run(w, cls.sweeps!.outSeconds + 600);
      expect(kn(w)).toBeGreaterThan(cls.sweeps!.calmKn - 0.25);
      expect(kn(w)).toBeLessThan(cls.sweeps!.calmKn + 0.25);
    });
  }

  it("lies still until the sweeps are out", () => {
    const w = becalmed(ALBATROSS), v = ours(w);
    outSweeps(w, v);
    run(w, ALBATROSS.sweeps!.outSeconds - 10);
    expect(kn(w)).toBeLessThan(0.05);
  });

  it("half the sweeps give about 0.7 of the speed: the speed goes with the square root of the men", () => {
    const all = becalmed(ALBATROSS), half = becalmed(ALBATROSS);
    outSweeps(all, ours(all));
    outSweeps(half, ours(half), "half");
    run(all, 900); run(half, 900);
    expect(kn(half) / kn(all)).toBeGreaterThan(0.66);
    expect(kn(half) / kn(all)).toBeLessThan(0.76);
  });

  it("the push falls away above her calm speed and is gone at four knots, and in a sea of a metre and a half", () => {
    const v = ours(becalmed(ALBATROSS));
    const full = sweepsPush(v, 0, 0);
    expect(full).toBeGreaterThan(0);
    expect(sweepsPush(v, ALBATROSS.sweeps!.calmKn * KNOT, 0)).toBeCloseTo(full);
    expect(sweepsPush(v, SWEEP_STROKE_KN * KNOT, 0)).toBe(0);
    expect(sweepsPush(v, 0, 1.0)).toBeCloseTo(full / 2);
    expect(sweepsPush(v, 0, 1.5)).toBe(0);
  });

  it("a frigate has no sweeps", () => {
    const w = createWorld({ cls: APOLLO, name: "Apollo", preset: "topsails", heading: 90, speedKn: 0, wind: { from: 0, kn: 0 }, seed: 1, weatherliness: F5_WEATHERLINESS });
    expect(outSweeps(w, ours(w))).toEqual({ ok: false, why: "none" });
  });

  it("after an hour the men tire: the push falls by SWEEP_FATIGUE (S3b)", () => {
    const w = becalmed(ALBATROSS), v = ours(w);
    outSweeps(w, v);
    run(w, ALBATROSS.sweeps!.outSeconds + 3000);
    const fresh = kn(w);
    run(w, 1200);
    expect(kn(w) / fresh).toBeCloseTo(Math.sqrt(1 - SWEEP_FATIGUE), 1);
  });
});

describe("the sweeps turn her (S2)", () => {
  it("the Albatross becalmed turns 90 degrees by her sweeps in about three minutes, and holds the new heading", () => {
    const w = becalmed(ALBATROSS), v = ours(w);
    outSweeps(w, v);
    run(w, ALBATROSS.sweeps!.outSeconds);
    setHelmOrder(v.crew.helm, { kind: "course", heading: 180 });
    const t0 = w.t;
    while (Math.abs(norm180(v.ship.heading - 180)) > 5 && w.t - t0 < 600) run(w, 1);
    expect(w.t - t0).toBeGreaterThan(120);
    expect(w.t - t0).toBeLessThan(240);
    run(w, 600);
    expect(Math.abs(norm180(v.ship.heading - 180))).toBeLessThan(3);
    expect(kn(w)).toBeGreaterThan(ALBATROSS.sweeps!.calmKn - 0.25);
  });

  it("with no sweeps out, becalmed, the helm does not turn her", () => {
    const w = becalmed(ALBATROSS), v = ours(w);
    setHelmOrder(v.crew.helm, { kind: "course", heading: 180 });
    run(w, 300);
    expect(Math.abs(norm180(v.ship.heading - 90))).toBeLessThan(3);
  });
});

describe("the men at the sweeps (S3, S3b)", () => {
  const men = (v: Vessel) => partyMen(partyOf(v, "sweeps"));
  const gunCrews = (v: Vessel) => Object.keys(partyOf(v, "sweeps")?.from ?? {}).filter((k) => k !== "surplus" && k !== "watch");

  it("not at quarters, the watch rows them, and nothing else is thinned", () => {
    const w = becalmed(ALBATROSS), v = ours(w);
    expect(outSweeps(w, v)).toEqual({ ok: true, men: 48, from: "watch", silenced: 0 });
    expect(partyOf(v, "sweeps")!.from).toEqual({ watch: 48 });
  });

  it("at quarters, the hands to spare and then the after guns' crews: half the sweeps silence fewer guns than all", () => {
    const all = becalmed(ALBATROSS), half = becalmed(ALBATROSS);
    beatToQuarters(all); beatToQuarters(half);
    const a = outSweeps(all, ours(all)), h = outSweeps(half, ours(half), "half");
    expect(a).toMatchObject({ ok: true, men: 48, from: "guns" });
    expect(h).toMatchObject({ ok: true, men: 24 });
    expect(a.ok && h.ok && a.silenced > h.silenced).toBe(true);
  });

  it("laid in, the men go back when the sweeps are in, and she is told", () => {
    const w = becalmed(ALBATROSS), v = ours(w);
    beatToQuarters(w);
    outSweeps(w, v);
    const events: string[] = [];
    for (const end = w.t + ALBATROSS.sweeps!.outSeconds + 30; w.t < end;) events.push(...stepWorld(w).map((e) => e.type));
    expect(events).toContain("SweepsOut");
    expect(inSweeps(w, v)).toEqual({ ok: true, laying: true });
    expect(men(v)).toBe(48);
    for (const end = w.t + ALBATROSS.sweeps!.inSeconds + 1; w.t < end;) events.push(...stepWorld(w).map((e) => e.type));
    expect(events).toContain("SweepsIn");
    expect(men(v)).toBe(0);
    expect(inSweeps(w, v)).toEqual({ ok: false, why: "in" });
  });

  it("all to half sends half the men back; half to all draws the rest", () => {
    const w = becalmed(ALBATROSS), v = ours(w);
    beatToQuarters(w);
    outSweeps(w, v);
    expect(outSweeps(w, v)).toEqual({ ok: false, why: "out" });
    outSweeps(w, v, "half");
    expect(men(v)).toBe(24);
    outSweeps(w, v, "all");
    expect(men(v)).toBe(48);
  });

  it("relieved at quarters, fresh men come from other guns, and the tired load a tenth slower for half an hour", () => {
    const w = becalmed(ALBATROSS), v = ours(w);
    beatToQuarters(w);
    outSweeps(w, v, "half");
    run(w, 3700);
    const tired = gunCrews(v);
    expect(sweepsPush(v, 0, 0, w.t)).toBeCloseTo(sweepsPush(v, 0, 0) * 0.5 * (1 - SWEEP_FATIGUE));
    expect(relieveSweeps(w, v).ok).toBe(true);
    expect(men(v)).toBe(24);
    // The tired are still there while the fresh are drawn, so the fresh come mostly from other crews (a crew partly drawn
    // before still has men of its own to give).
    expect(gunCrews(v).some((c) => !tired.includes(c))).toBe(true);
    expect(sweepsPush(v, 0, 0, w.t)).toBeCloseTo(sweepsPush(v, 0, 0) * 0.5);
    for (const c of tired) expect(tiredLoading(w, v, c)).toBe(TIRED_LOADING);
    run(w, TIRED_FOR + 1);
    for (const c of tired) expect(tiredLoading(w, v, c)).toBe(1);
  });

  it("a spell of a quarter hour laid in rests them; a shorter one does not", () => {
    const rested = becalmed(ALBATROSS), short = becalmed(ALBATROSS);
    for (const [w, spell] of [[rested, 900], [short, 300]] as const) {
      const v = ours(w);
      outSweeps(w, v);
      run(w, 3700);
      inSweeps(w, v);
      run(w, ALBATROSS.sweeps!.inSeconds + spell);
      outSweeps(w, v);
      run(w, ALBATROSS.sweeps!.outSeconds + 1);
    }
    expect(sweepsPush(ours(rested), 0, 0, rested.t)).toBeCloseTo(sweepsPush(ours(rested), 0, 0));
    expect(sweepsPush(ours(short), 0, 0, short.t)).toBeCloseTo(sweepsPush(ours(short), 0, 0) * (1 - SWEEP_FATIGUE));
  });

  it("refused in a breeze she outruns them, and in a sea they cannot be pulled in", () => {
    const w = becalmed(ALBATROSS), v = ours(w);
    v.ship.u = 5 * KNOT;
    expect(outSweeps(w, v)).toEqual({ ok: false, why: "fast" });
    v.ship.u = 0;
    w.sea.waveHeight = 1.6;
    expect(outSweeps(w, v)).toEqual({ ok: false, why: "sea" });
  });
});

describe("tired men at the guns (S3b)", () => {
  it("a gun whose crew has men back from the sweeps works a tenth slower, for half an hour", () => {
    const w = becalmed(ALBATROSS), v = ours(w);
    beatToQuarters(w);
    const st = ensureGuns(v);
    outSweeps(w, v, "half");
    const crew = Object.keys(partyOf(v, "sweeps")!.from).find((k) => k !== "surplus")!;
    const g = v.cls.armament!.find((x) => billFor(v.cls).crewOf[x.id] === crew)!;
    inSweeps(w, v);
    run(w, ALBATROSS.sweeps!.inSeconds + 1);
    const rested = gunPace(v, st, g)!;
    expect(gunPace(v, st, g, w.t)).toBeCloseTo(rested / TIRED_LOADING);
    expect(gunPace(v, st, g, w.t + TIRED_FOR)).toBeCloseTo(rested);
  });
});

describe("the god view (S8, the frame)", () => {
  it("each ship's frame says how her sweeps stand: going out, pulling with their push, the men tired, laid in", () => {
    const w = becalmed(ALBATROSS), v = ours(w);
    const frame = () => snapshot(w).ships[0]!.sweeps;
    expect(frame()).toBeUndefined();
    outSweeps(w, v, "half");
    expect(frame()).toEqual({ state: "going out", manned: "half", tired: false, push: 0 });
    run(w, ALBATROSS.sweeps!.outSeconds + 3600);
    const f = frame()!;
    expect(f).toMatchObject({ state: "pulling", manned: "half", tired: true });
    expect(f.push).toBeGreaterThan(0);
    inSweeps(w, v);
    expect(frame()).toMatchObject({ state: "laying in", push: 0 });
    run(w, ALBATROSS.sweeps!.inSeconds + 1);
    expect(frame()).toMatchObject({ state: "in" });
  });
});
