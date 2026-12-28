/**
 * Sweeps (docs/design/sweeps.md): the long oars of a brig-sloop, a gun-brig or a lugger, worked through ports low in her
 * side to move her and turn her in a calm. S1 the push, S2 the turning, S3 the party, S3b tiring.
 */
import { describe, expect, it } from "vitest";
import { KNOT, toKnots } from "../../src/core/units.ts";
import { norm180 } from "../../src/core/angles.ts";
import { setHelmOrder } from "../../src/crew/helmsman.ts";
import { followRoute } from "../../src/crew/pilot.ts";
import { createWorld, ours, stepWorld, type Vessel, type World } from "../../src/orders/world.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { GUN_BRIG } from "../../src/ship/classes/gun-brig.ts";
import { LUGGER } from "../../src/ship/classes/lugger.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import type { ShipClass } from "../../src/ship/types.ts";
import { inSweeps, outSweeps, relieveSweeps, SWEEP_FATIGUE, SWEEP_STROKE_KN, sweepsKn, sweepsOut, sweepsPush, sweepsWords, TIRED_FOR, TIRED_LOADING, tiredLoading } from "../../src/orders/sweeps.ts";
import { rule } from "../../src/orders/rulings.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { describeEvent } from "../../src/present/text.ts";
import { eventSpeaker } from "../../src/present/speaker.ts";
import { partyMen, partyOf } from "../../src/orders/parties.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { ensureGuns, gunPace } from "../../src/orders/guns.ts";
import { billFor } from "../../src/crew/quarter-bill.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { F5_WEATHERLINESS } from "./support.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { isSet } from "../../src/ship/ship.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { slateLines } from "../../tools/deck/src/words.ts";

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
    v.sweeps!.broken = 2;
    expect(frame()).toMatchObject({ broken: 2 });
    inSweeps(w, v);
    expect(frame()).toMatchObject({ state: "laying in", push: 0 });
    run(w, ALBATROSS.sweeps!.inSeconds + 1);
    expect(frame()).toMatchObject({ state: "in" });
  });
});

describe("sweeps shot away (S5)", () => {
  /** A ball as shot.ts would tell it, striking her larboard side amidships at height `z` (m). */
  const ball = (w: World, v: Vessel, o: { z?: number; shot?: "round" | "grape"; face?: string } = {}) => rule(w, v, {
    by: "nobody", gun: "g", target: v.id, shot: o.shot ?? "round", notional: false, speed: 400, from: { x: v.ship.x, y: v.ship.y + 900 },
    part: "hull", face: o.face ?? "side", side: "larboard", u: 0, w: -4, z: o.z ?? 1, dir: { x: 0, y: 1, z: -0.05 }, below: false, raking: false, inc: 5, pellets: 1,
  } as never);
  const pulling = () => { const w = becalmed(ALBATROSS), v = ours(w); outSweeps(w, v); run(w, ALBATROSS.sweeps!.outSeconds + 1); return { w, v }; };

  it("a ball striking her side while the sweeps are out breaks one now and then; the push falls by its share and its men go back", () => {
    const { w, v } = pulling(), full = sweepsPush(v, 0, 0, w.t);
    for (let i = 0; i < 40; i++) ball(w, v);
    const broken = v.sweeps!.broken ?? 0;
    expect(broken).toBeGreaterThan(0);
    expect(broken).toBeLessThan(15);
    expect(sweepsPush(v, 0, 0, w.t)).toBeCloseTo((full * (16 - broken)) / 16, 6);
    stepWorld(w);
    expect(partyMen(partyOf(v, "sweeps"))).toBe((16 - broken) * 3);
  });

  it("none broken with the sweeps in, by grape, by a ball under water or on her bow; the dice untouched with none out", () => {
    const w = becalmed(ALBATROSS), v = ours(w);
    for (let i = 0; i < 40; i++) ball(w, v);
    expect(v.sweeps).toBeUndefined();
    const { w: w2, v: v2 } = pulling();
    for (let i = 0; i < 40; i++) { ball(w2, v2, { shot: "grape" }); ball(w2, v2, { z: -0.5 }); ball(w2, v2, { face: "bow" }); }
    expect(v2.sweeps!.broken ?? 0).toBe(0);
  });

  it("the first lieutenant tells how many are shot away, and when none are left; then out sweeps is refused", () => {
    const { w, v } = pulling();
    v.sweeps!.broken = 3;
    const told = (n: number) => { const es: GameEvent[] = []; for (let i = 0; i < n; i++) es.push(...stepWorld(w).filter((e) => e.type === "SweepsShotAway")); return es; };
    const first = told(1);
    expect(first.map((e) => describeEvent(e, w)?.replace(/^[^:]*: /, ""))).toEqual(["They've shot away three of the sweeps, sir."]);
    expect(eventSpeaker(first[0]!, w)).toBe("first-lieutenant");
    expect(told(4)).toEqual([]);
    v.sweeps!.broken = 4;
    expect(told(1).map((e) => describeEvent(e, w)?.replace(/^[^:]*: /, ""))).toEqual(["They've shot away one of the sweeps, sir."]);
    v.sweeps!.broken = 16;
    expect(told(1).map((e) => describeEvent(e, w)?.replace(/^[^:]*: /, ""))).toEqual(["We've no sweeps left, sir."]);
    inSweeps(w, v);
    run(w, ALBATROSS.sweeps!.inSeconds + 1);
    const r = outSweeps(w, v);
    expect(r).toEqual({ ok: false, why: "broken" });
    expect(sweepsWords("out", r).master).toBe("We've no sweeps left, sir.");
  });

  it("with every sweep shot away she neither moves nor turns in a calm", () => {
    const { w, v } = pulling();
    v.sweeps!.broken = 16;
    v.ship.u = 0; v.ship.r = 0;
    setHelmOrder(v.crew.helm, { kind: "course", heading: 180 });
    run(w, 300);
    expect(Math.abs(norm180(v.ship.heading - 90))).toBeLessThan(2);
    expect(kn(w)).toBeLessThan(0.1);
  });

  it("half manned, she pulls with the sweeps she has left, up to half", () => {
    const { w, v } = pulling();
    outSweeps(w, v, "half");
    const half = sweepsPush(v, 0, 0, w.t);
    v.sweeps!.broken = 8;
    expect(sweepsPush(v, 0, 0, w.t)).toBeCloseTo(half, 6);
    v.sweeps!.broken = 12;
    expect(sweepsPush(v, 0, 0, w.t)).toBeCloseTo(half / 2, 6);
  });
});

describe("no wind, nothing aback", () => {
  it("turning by her sweeps in a flat calm, she is never reported taken aback", () => {
    const w = becalmed(ALBATROSS), v = ours(w);
    w.wind.meanSpeed = 0; w.wind.gust = 0;
    outSweeps(w, v);
    run(w, ALBATROSS.sweeps!.outSeconds + 1);
    const seen: string[] = [];
    for (const heading of [180, 0, 270, 90]) {
      setHelmOrder(v.crew.helm, { kind: "course", heading });
      for (let i = 0; i < 2 * 300; i++) seen.push(...stepWorld(w).map((e) => e.type));
    }
    expect(seen).not.toContain("TakenAback");
  });
});

describe("no wind, no windward work", () => {
  it("sent under sweeps to a point dead to windward in a flat calm, the master steers straight for it and does not beat", () => {
    const w = becalmed(ALBATROSS), v = ours(w);
    w.wind.meanSpeed = 0; w.wind.gust = 0;
    outSweeps(w, v);
    run(w, ALBATROSS.sweeps!.outSeconds + 1);
    // The wind's eye is north: a point a mile north of her.
    const point = { x: v.ship.x, y: v.ship.y + 1852 };
    followRoute(v.crew, [{ kind: "reach", point, arrival: 50 }]);
    const helms: number[] = [];
    for (let i = 0; i < 2 * 600; i++) {
      stepWorld(w);
      const o = v.crew.helm.order;
      if (o.kind === "course") helms.push(o.heading);
    }
    expect(v.crew.manoeuvre).toBeNull();
    expect(helms.every((h) => Math.abs(norm180(h - 0)) < 10)).toBe(true);
    // A quarter of the compass turned by the sweeps, then way gathered toward her calm speed.
    expect(Math.abs(norm180(v.ship.heading))).toBeLessThan(10);
    expect(v.ship.y - (point.y - 1852)).toBeGreaterThan(150);
  });
});

describe("hove to, the men lie on their oars", () => {
  it("with the sweeps out and the ship hove to, they neither push her nor turn her", () => {
    const w = becalmed(ALBATROSS), v = ours(w);
    outSweeps(w, v);
    run(w, ALBATROSS.sweeps!.outSeconds + 1);
    issueOrder(w, { kind: "heave-to" });
    v.ship.u = 0; v.ship.r = 0;
    const heading = v.ship.heading;
    run(w, 600);
    expect(kn(w)).toBeLessThan(0.2);
    expect(Math.abs(norm180(v.ship.heading - heading))).toBeLessThan(10);
  });
});

describe("a speed ordered under the sweeps (the user's UAT, 2026-12-28: at bare poles with the sweeps out, \"2 knots\" set the storm staysails)", () => {
  const rowed = (): Session => {
    const s = createSession(createWorld({ cls: ALBATROSS, name: "Pelican", preset: "topsails", heading: 90, speedKn: 1, wind: { from: 0, kn: 5 }, seed: 1, weatherliness: F5_WEATHERLINESS, waveHeight: 0.1 }), { scenario: "open-sea", seed: 1, autoPause: "off" });
    say(s, "bare poles"); say(s, "out sweeps");
    return s;
  };
  const say = (s: Session, line: string) => execute(s, line).join("\n");
  const sailed = (s: Session) => Object.values(ours(s.clock.world).ship.sails).some(isSet);

  it("is the men's stroke: no sail is made for it, and she is held at it", () => {
    const s = rowed(), v = ours(s.clock.world);
    expect(say(s, "make one knot")).toMatch(/[Oo]ne knot under the sweeps, aye aye, sir/);
    const said = say(s, "wait 15");
    expect(said).not.toMatch(/make sail|staysails|not make/);
    expect(sailed(s)).toBe(false);
    expect(sweepsKn(s.clock.world, v)).toBeGreaterThan(1.8);
    const still = createWorld({ cls: ALBATROSS, name: "Pelican", preset: "bare poles", heading: 90, speedKn: 0, wind: { from: 0, kn: 0 }, seed: 1, weatherliness: F5_WEATHERLINESS, waveHeight: 0 });
    outSweeps(still, ours(still)); issueOrder(still, { kind: "keep-speed", kn: 1 }); run(still, 1200);
    expect(kn(still)).toBeGreaterThan(0.85); expect(kn(still)).toBeLessThan(1.15);
  });

  it("more than they can give: he says what they can, and they give it", () => {
    const s = rowed();
    expect(say(s, "make four knots")).toMatch(/She'll make .*(two|half|quarter).* knots? .*under the sweeps, sir, and no more/);
    say(s, "wait 10");
    expect(sailed(s)).toBe(false);
  });

  it("the slate has the sweeps beside the sail, with the speed ordered and the most they give, and says no order twice", () => {
    const s = rowed(); say(s, "wait 5"); say(s, "make one knot");
    const lines = slateLines(captainFrame(s.clock.world).told);
    expect(lines).toContain("Sail: bare poles");
    expect(lines.find((l) => l.startsWith("Sweeps: "))).toMatch(/^Sweeps: out, 1 kn ordered; [\d.]+ kn at the most$/);
    expect(lines.filter((l) => /bare poles/.test(l))).toHaveLength(1);
  });

  it("\"sweeps only\" takes the sail off her too", () => {
    const s = createSession(createWorld({ cls: ALBATROSS, name: "Pelican", preset: "topsails", heading: 90, speedKn: 1, wind: { from: 0, kn: 5 }, seed: 1, weatherliness: F5_WEATHERLINESS, waveHeight: 0.1 }), { scenario: "open-sea", seed: 1, autoPause: "off" });
    expect(say(s, "sweeps only")).toMatch(/[Oo]ut sweeps, aye aye, sir.*sail off her/);
    say(s, "wait 6");
    expect(sailed(s)).toBe(false); expect(sweepsOut(ours(s.clock.world))).toBe(true);
  });
});
