/**
 * The station task (docs/design/keeping-station.md, K4): match her speed with the captain at the
 * helm; or, conned by the master, keep station on her, close on her or separate from her. Here
 * the vessel is moved by the test, as the world moves the hoy; the master sees her only by his
 * sightings.
 */
import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { CABLE, KNOT, knots, toKnots } from "../../src/core/units.ts";
import type { CrewEvent } from "../../src/crew/events.ts";
import { createCrew, stepCrew, type CrewState } from "../../src/crew/master.ts";
import { keepStation, type StationOrder } from "../../src/crew/station.ts";
import { rakeOf } from "../../src/orders/tactics.ts";
import { stepShip, type Env } from "../../src/sailing/step.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { createShip } from "../../src/ship/ship.ts";
import type { ShipState } from "../../src/ship/types.ts";

const DT = 0.5;
const env: Env = { wind: { dir: 0, speed: knots(14) }, waveHeight: 0, current: { east: 0, north: 0 } };
const rad = (d: number) => (d * Math.PI) / 180;
const LIMITS = { ceiling: "all plain sail", floor: "close-reefed topsails", windKn: 14, topKn: 15.4 };

interface Her { x: number; y: number; heading: number; kn: number; lyingTo?: boolean }
interface Run { ship: ShipState; crew: CrewState; her: Her; events: { t: number; e: CrewEvent }[]; t: number; ranges: number[]; track: { x: number; y: number }[]; limits?: typeof LIMITS & { leastKn?: number } }

/** The frigate heading east under topsails at `x`, `y` from the start (her own place), `her` on her course; then `order`. */
function setup(her: Her, order: StationOrder | null, us = { x: 0, y: 0, heading: 90 }): Run {
  const ship = createShip(APOLLO, { name: "Test", preset: "topsails", heading: us.heading, speed: knots(5) });
  ship.x = us.x; ship.y = us.y;
  const crew = createCrew({ closeHauledTwa: 62, madeGoodTwa: 68 }, { kind: "course", heading: us.heading });
  const r: Run = { ship, crew, her: { ...her }, events: [], t: 0, ranges: [], track: [] };
  if (order) keepStation(crew, order, target(r), LIMITS);
  return r;
}
const target = (r: Run) => ({ id: "hoy", x: r.her.x, y: r.her.y, heading: r.her.heading, east: Math.sin(rad(r.her.heading)) * r.her.kn * KNOT, north: Math.cos(rad(r.her.heading)) * r.her.kn * KNOT, halfBeam: 3, ...(r.her.lyingTo ? { lyingTo: true } : {}) });
const rng = new Rng(1);
/** Run `seconds`; `turn(t)` may change her course. */
function run(r: Run, seconds: number, turn?: (t: number, her: Her) => void, dice = rng) {
  for (let s = 0; s < seconds; s += DT) {
    turn?.(r.t, r.her);
    r.her.x += Math.sin(rad(r.her.heading)) * r.her.kn * KNOT * DT;
    r.her.y += Math.cos(rad(r.her.heading)) * r.her.kn * KNOT * DT;
    if (r.crew.station) { r.crew.station.target = target(r); r.crew.station.limits = r.limits ?? LIMITS; }
    for (const e of stepCrew(r.crew, r.ship, env, DT, dice, APOLLO)) r.events.push({ t: r.t, e });
    stepShip(r.ship, APOLLO, env, DT, dice);
    r.t += DT;
    r.ranges.push(Math.hypot(r.her.x - r.ship.x, r.her.y - r.ship.y));
    r.track.push({ x: r.ship.x, y: r.ship.y });
  }
}
/** Where we lie from her: metres ahead of her and to her starboard. */
function fromHer(r: Run) {
  const h = rad(r.her.heading), dx = r.ship.x - r.her.x, dy = r.ship.y - r.her.y;
  return { ahead: dx * Math.sin(h) + dy * Math.cos(h), starboard: dx * Math.cos(h) - dy * Math.sin(h) };
}
const said = (r: Run, type: string) => r.events.filter((x) => x.e.type === type);
const relKn = (r: Run) => toKnots(Math.hypot(Math.sin(rad(r.ship.heading)) * r.ship.u - Math.sin(rad(r.her.heading)) * r.her.kn * KNOT, Math.cos(rad(r.ship.heading)) * r.ship.u - Math.cos(rad(r.her.heading)) * r.her.kn * KNOT));

describe("match her speed, the captain at the helm", () => {
  // Her speed and nothing more (the-con.md, K1): no place on her is held. Once she has her speed she slides
  // along her side only as fast as the watch's figure is out, a quarter of a knot (eight metres a minute) at most.
  it("abeam of her on the same course, she takes her speed and keeps it; he never touches the helm", () => {
    // (T50 moved her to four and a half knots: at four these dice had him close-reef all three topsails for a few
    // tenths. T55 mended that, and she is at four again.)
    const r = setup({ x: 0, y: -150, heading: 90, kn: 4 }, { mode: "match", vessel: "hoy" });
    run(r, 300);
    const at = fromHer(r).ahead;
    run(r, 600);
    expect(Math.abs(fromHer(r).ahead - at)).toBeLessThan(80);
    expect(Math.abs(toKnots(r.ship.u) - 4)).toBeLessThan(0.35);
    expect(r.crew.helm.order).toMatchObject({ kind: "course", heading: 90 });
  });

  it("two cables astern of her, the same: her speed, and no distance made up or held", () => {
    const r = setup({ x: 2 * CABLE, y: 0, heading: 90, kn: 4 }, { mode: "match", vessel: "hoy" });
    run(r, 300);
    const at = fromHer(r).ahead;
    run(r, 600);
    expect(Math.abs(fromHer(r).ahead - at)).toBeLessThan(80);
    expect(Math.abs(toKnots(r.ship.u) - 4)).toBeLessThan(0.35);
  });

  it("he tells the captain her speed once he has it, and only once", () => {
    const r = setup({ x: 0, y: -150, heading: 90, kn: 4 }, { mode: "match", vessel: "hoy" });
    run(r, 300);
    const e = said(r, "VesselJudged");
    expect(e.length).toBe(1);
    expect(e[0]!.t).toBeLessThan(90);
    expect((e[0]!.e as { speedKn: number }).speedKn).toBeCloseTo(4, 0);
  });
});

describe("a few tenths fast at the end of his ladder (T55)", () => {
  // At these dice his fourth rung is barred for the helm it costs and his third leaves her 0.3 kn fast. Before T55 he
  // then went down a plan, which from topsails is close-reefed topsails: three reefs in all three, fourteen minutes
  // under staysails at two knots. A little excess is shed with a little sail work, or borne.
  it("abeam of her at four knots, he never takes the way off her to shed it", () => {
    const dice = new Rng(1);
    const r = setup({ x: 0, y: -150, heading: 90, kn: 4 }, { mode: "match", vessel: "hoy" });
    run(r, 300, undefined, dice);
    let least = Infinity;
    for (let s = 0; s < 1200; s += 30) { run(r, 30, undefined, dice); least = Math.min(least, toKnots(r.ship.u)); }
    expect(least).toBeGreaterThan(3.5);
    expect(Math.abs(toKnots(r.ship.u) - 4)).toBeLessThan(0.35);
    const reefs = Object.values(r.ship.sails).reduce((n, s) => n + s.reef, 0);
    expect(reefs).toBeLessThanOrEqual(2);
  });
});

describe("keep station on her, the master conning", () => {
  it("on her lee beam, half a cable off: there within a quarter of the distance, at her speed, reported once", () => {
    const r = setup({ x: 600, y: 300, heading: 90, kn: 4 }, { mode: "station", vessel: "hoy", at: { bearing: 90, range: CABLE / 2 } }, { x: 0, y: 0, heading: 90 });
    run(r, 1500);
    const f = fromHer(r);
    expect(Math.abs(f.ahead)).toBeLessThan(25);
    expect(Math.abs(f.starboard - CABLE / 2)).toBeLessThan(25);
    expect(relKn(r)).toBeLessThan(0.5);
    expect(said(r, "OnStation").length).toBe(1);
  });

  it("a cable astern on her track: when she turns, the frigate turns where she turned", () => {
    const r = setup({ x: 400, y: 0, heading: 90, kn: 4 }, { mode: "station", vessel: "hoy", at: { astern: CABLE } });
    let turnedAt = null as { x: number; y: number } | null;
    run(r, 2100, (t, her) => { if (t >= 900 && her.heading === 90) { her.heading = 140; turnedAt = { x: her.x, y: her.y }; } });
    const f = fromHer(r);
    expect(Math.abs(f.ahead + CABLE)).toBeLessThan(45);
    expect(Math.abs(f.starboard)).toBeLessThan(45);
    expect(turnedAt).not.toBeNull();
    const p = turnedAt!;
    expect(Math.min(...r.track.map((q) => Math.hypot(q.x - p.x, q.y - p.y)))).toBeLessThan(60);
  });

  it("the officer of the watch following her motions is late with the helm: he runs on past her turning point, then regains her wake", () => {
    /** How far the frigate strays from her path (two legs through the turning point) once she has turned. */
    const strays = (late?: number) => {
      const r = setup({ x: 400, y: 0, heading: 90, kn: 4 }, { mode: "station", vessel: "hoy", at: { astern: CABLE }, ...(late ? { late } : {}) });
      let turn = null as { x: number; y: number; t: number } | null;
      run(r, 2100, (t, her) => { if (t >= 900 && her.heading === 90) { her.heading = 140; turn = { x: her.x, y: her.y, t }; } });
      const p = turn!, leg = { x: Math.sin(rad(140)), y: Math.cos(rad(140)) };
      const off = (q: { x: number; y: number }) => {
        const along = (q.x - p.x) * leg.x + (q.y - p.y) * leg.y;
        return q.x <= p.x ? Math.abs(q.y - p.y) : along <= 0 ? Math.hypot(q.x - p.x, q.y - p.y) : Math.abs((q.x - p.x) * leg.y - (q.y - p.y) * leg.x);
      };
      const after = r.track.slice(Math.round(p.t / DT));
      // How far east of the turning point she stands on along the old course before she has turned 10 degrees.
      return { most: Math.max(...after.map(off)), last: off(r.track[r.track.length - 1]!), f: fromHer(r) };
    };
    const master = strays(), watch = strays(30);
    expect(watch.most).toBeGreaterThan(master.most + 20); // 30 s at four knots is 60 m past the turn
    expect(watch.most).toBeLessThan(140);
    expect(watch.last).toBeLessThan(45); // back in her wake
    expect(Math.abs(watch.f.ahead + CABLE)).toBeLessThan(45);
  });

  it("she lowers her sails ahead of us: he sees it, heaves to at once and says so, and the frigate stops short of her", () => {
    const r = setup({ x: 400, y: 0, heading: 90, kn: 4 }, { mode: "station", vessel: "hoy", at: { astern: 2 * CABLE } });
    run(r, 900);
    expect(said(r, "OnStation")).toHaveLength(1);
    expect(r.crew.manoeuvre).toBeNull();
    r.her.kn = 0;
    r.her.lyingTo = true;
    run(r, 5);
    expect(r.crew.manoeuvre?.kind).toBe("heave-to");
    const on = said(r, "OnStation");
    expect(on).toHaveLength(2);
    expect(on[1]!.e).toMatchObject({ type: "OnStation", lying: true });
    run(r, 600);
    expect(Math.min(...r.ranges.slice(-1200))).toBeGreaterThan(60);
    expect(said(r, "OnStation")).toHaveLength(2); // said once
  });

  it("from the wrong side, he passes under her stern, never across her bows or through her", () => {
    const r = setup({ x: 300, y: -60, heading: 90, kn: 4 }, { mode: "station", vessel: "hoy", at: { bearing: 90, range: CABLE / 2 } }, { x: 0, y: 0, heading: 90 });
    run(r, 1800);
    expect(Math.min(...r.ranges)).toBeGreaterThan(30);
    const f = fromHer(r);
    expect(Math.abs(f.starboard - CABLE / 2)).toBeLessThan(30);
  });
});

describe("close on her, and separate from her", () => {
  it("close at a knot from four cables until a cable: the range falls at about a knot, then holds", () => {
    const r = setup({ x: 4 * CABLE, y: 0, heading: 90, kn: 4 }, { mode: "close", vessel: "hoy", rateKn: 1, until: CABLE });
    run(r, 2400);
    // Through the middle of the approach, a knot's closing, give or take.
    const i0 = r.ranges.findIndex((d) => d < 3.5 * CABLE), i1 = r.ranges.findIndex((d) => d < 2 * CABLE);
    expect(i0).toBeGreaterThan(0);
    expect(i1).toBeGreaterThan(i0);
    const kn = toKnots((r.ranges[i0]! - r.ranges[i1]!) / ((i1 - i0) * DT));
    expect(kn).toBeGreaterThan(0.7);
    // Swinging round from astern of her to her beam (the user, 2026-12-11), he cuts the corner: the range falls faster than the station does.
    expect(kn).toBeLessThan(1.8);
    expect(Math.abs(r.ranges[r.ranges.length - 1]! - CABLE)).toBeLessThan(35);
    expect(said(r, "OnStation").length).toBe(1);
  });

  it("close with no rate given: quicker far off, easing over the last cable, and stopping at a cable", () => {
    const r = setup({ x: 8 * CABLE, y: 0, heading: 90, kn: 4 }, { mode: "close", vessel: "hoy" });
    run(r, 2400);
    const i0 = r.ranges.findIndex((d) => d < 7 * CABLE), i1 = r.ranges.findIndex((d) => d < 5 * CABLE);
    expect(toKnots((r.ranges[i0]! - r.ranges[i1]!) / ((i1 - i0) * DT))).toBeGreaterThan(1.5);
    expect(Math.abs(r.ranges[r.ranges.length - 1]! - CABLE)).toBeLessThan(35);
    expect(Math.min(...r.ranges)).toBeGreaterThan(CABLE - 40);
  });

  it("separate at a knot from a cable abeam until three cables off", () => {
    const r = setup({ x: 0, y: -CABLE, heading: 90, kn: 4 }, { mode: "separate", vessel: "hoy", rateKn: 1, until: 3 * CABLE });
    run(r, 2400);
    expect(Math.abs(r.ranges[r.ranges.length - 1]! - 3 * CABLE)).toBeLessThan(40);
    expect(said(r, "OnStation").length).toBe(1);
  });

  it("separate from a vessel lying still, already running away from her: the station comes out to her, he turns back to it, says so and heaves to by her", () => {
    // Cast off from the taken hoy and running west at five knots, a cable off already.
    const r = setup({ x: 0, y: 0, heading: 200, kn: 0 }, { mode: "separate", vessel: "hoy", rateKn: 1, until: 3 * CABLE }, { x: -CABLE, y: 0, heading: 270 });
    run(r, 1800);
    const on = said(r, "OnStation");
    expect(on.length).toBe(1);
    const at = r.ranges[Math.round(on[0]!.t / DT)]!;
    expect(Math.abs(at - 3 * CABLE)).toBeLessThan(0.75 * CABLE);
    expect(r.crew.manoeuvre?.kind).toBe("heave-to");
    // Hove to, she drifts, but never down onto her.
    expect(Math.min(...r.ranges.slice(Math.round(on[0]!.t / DT)))).toBeGreaterThan(1.5 * CABLE);
  });
});

describe("the close's end: her quarter for an armed enemy, her beam for any other (the user, 2026-12-11)", () => {
  // Q8 of the overnight record: "When in combat, he should steer to the quarter if possible, and avoid getting
  // raked. When steering to a buoy or cutter or non-enemy he should steer beam-on."
  const bearingFromHer = (r: Run) => { const o = fromHer(r); return (Math.atan2(o.starboard, o.ahead) * 180) / Math.PI; };
  const raked = (r: Run) => rakeOf({ ...r.her }, { x: r.ship.x, y: r.ship.y, heading: r.ship.heading });
  const HER = { x: 0, y: 0, heading: 90, kn: 4 };

  it.each([
    ["her starboard bow", { x: 2000, y: -900, heading: 90 }],
    ["her starboard beam", { x: 0, y: -1500, heading: 90 }],
    ["her larboard quarter", { x: -1200, y: 900, heading: 90 }],
  ])("an armed enemy, from %s: he ends on her quarter, on the same side, raked at most a minute within her guns' reach", (_, us) => {
    const side = Math.sign(fromHer(setup(HER, null, us)).starboard);
    const r = setup(HER, { mode: "close", vessel: "hoy", quarter: { reach: 1200 } }, us);
    const last: number[] = []; // where he lies from her over the last ten minutes
    const off: number[] = []; // and how far off a cable from her
    let rakedFor = 0, arrived = false; // raked on the way in, before he first comes within a cable and a half
    // From her lee bow it is a beat up to her quarter: allowed an hour and a half.
    for (let i = 0; i < 5400; i += 10) {
      run(r, 10);
      const now = r.ranges[r.ranges.length - 1]!;
      if (now < 1.5 * CABLE) arrived = true;
      if (!arrived && now < 1200 && raked(r)) rakedFor += 10;
      if (i >= 4800) last.push(Math.abs(bearingFromHer(r)));
      if (i >= 4800) off.push(Math.abs(now - CABLE));
    }
    // About a cable off her over the last ten minutes. (T50: by the mean, not the last moment. Since the rudder's drag and
    // the helm's dampener, from her starboard beam he lies 53 to 70 m beyond the cable, 61 on the mean, and ended at 63; on
    // the old helm, over seeds 1 to 3 and the three starts, he ended anywhere from 17 m inside to 118 m beyond it.)
    expect(off.reduce((a, b) => a + b, 0) / off.length).toBeLessThan(70);
    // Well abaft her beam on the whole. On her lee quarter he sags toward her broadside (about 130 degrees, aiming at 160):
    // correcting up to windward would point his bow at her, which he will not do inside her arc.
    expect(last.reduce((a, b) => a + b, 0) / last.length).toBeGreaterThan(125);
    expect(Math.sign(bearingFromHer(r))).toBe(side);
    // Working up her lee quarter slowly he may luff past his heading and show her his bow a few seconds: at most a minute in all.
    expect(rakedFor).toBeLessThanOrEqual(60);
  });

  it.each([
    ["astern of her", { x: -800, y: 0, heading: 90 }],
    ["on her bow", { x: 1500, y: -600, heading: 90 }],
  ])("any other vessel, from %s: he ends with her on the beam", (_, us) => {
    const r = setup(HER, { mode: "close", vessel: "hoy" }, us);
    run(r, 3600);
    expect(Math.abs(r.ranges[r.ranges.length - 1]! - CABLE)).toBeLessThan(60);
    expect(Math.abs(Math.abs(bearingFromHer(r)) - 90)).toBeLessThan(25);
  });
});

describe("closing her from ahead, she astern of us and coming on (the user, 2026-12-11)", () => {
  // Q6 of the overnight record: closing her from ahead, she coming on astern of us, he kept a knot or two of way along
  // her course and she came up at two knots: three kilometres took most of an hour. The user: "heave to or slow if he
  // holds the weather gauge, turn toward her if not."
  const HER = { x: 0, y: 0, heading: 90, kn: 4 };
  const onAt = (r: Run) => said(r, "OnStation")[0]?.t ?? Infinity;

  it("holding the weather gauge, he slows and lets her come, and does not turn round while he does", () => {
    const r = setup(HER, { mode: "close", vessel: "hoy", until: 2 * CABLE, letsHerCome: true }, { x: 3000, y: 300, heading: 90 });
    let most = 0, upAt = Infinity;
    for (let i = 0; i < 2400 && upAt === Infinity; i += 10) {
      run(r, 10);
      if (r.crew.station?.letting) most = Math.max(most, Math.abs(((r.ship.heading - 90 + 540) % 360) - 180));
      if (r.ranges[r.ranges.length - 1]! < 3 * CABLE) upAt = i;
    }
    // She is up with us within three cables in about half an hour; before, at forty minutes she was still eight to ten
    // cables off. (Lying slow he sags to leeward of her line, and the gauge he held may be lost by the time she is up.)
    expect(upAt).toBeLessThan(40 * 60);
    expect(most).toBeLessThan(90);
  });

  it("to leeward of her, he turns toward her", () => {
    const r = setup(HER, { mode: "close", vessel: "hoy", until: 2 * CABLE, letsHerCome: true }, { x: 3000, y: -300, heading: 90 });
    let toward = false;
    for (let i = 0; i < 600; i += 10) {
      run(r, 10);
      if (Math.abs(((r.ship.heading - 270 + 540) % 360) - 180) < 30) toward = true; // worn round, standing toward her
    }
    expect(toward).toBe(true);
    run(r, 1500);
    expect(onAt(r)).toBeLessThan(35 * 60); // before: not in the hour
  });

  // T186: "close the Vigilante", the brig to leeward and standing on a mile off, no faster than the least way he keeps in
  // action. He took her for coming on, for a part of her way was toward us, and kept her company for an hour at one range.
  const nearIn = (r: Run, minutes: number) => { for (let i = 0; i < minutes; i++) { run(r, 60); if (r.ranges[r.ranges.length - 1]! < 3 * CABLE) return i + 1; } return Infinity; };
  const close: StationOrder = { mode: "close", vessel: "hoy", until: CABLE, letsHerCome: true };
  const IN_ACTION = { ...LIMITS, leastKn: 3 }; // the least way he keeps in action (T80)

  it.each([["in action", IN_ACTION], ["at leisure", LIMITS]])("the range not coming down, he gives up waiting and goes to her (%s)", (_, limits) => {
    const r = setup({ x: 0, y: 0, heading: 90, kn: 3 }, close, { x: 1300, y: 700, heading: 90 });
    r.limits = limits;
    expect(nearIn(r, 60)).toBeLessThan(30);
  });

  it("she coming up, he goes on letting her come, in action too", () => {
    const r = setup({ x: 0, y: 0, heading: 90, kn: 5 }, close, { x: 3000, y: 200, heading: 90 });
    r.limits = IN_ACTION;
    run(r, 420);
    expect(r.crew.station?.letting).toBe(true); // past his first look
    expect(nearIn(r, 60)).toBeLessThan(50); // as before T186
  });
});

describe("closing her from far off, on one course (T189)", () => {
  /** How far his heading ranges (deg) over `minutes`, and how much the range comes down (m). */
  function steers(r: Run, minutes: number) {
    const h0 = r.ship.heading, from = r.ranges[r.ranges.length - 1]!; let lo = 0, hi = 0;
    for (let i = 0; i < minutes * 6; i++) { run(r, 10); const d = ((r.ship.heading - h0 + 540) % 360) - 180; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    return { swing: hi - lo, closed: from - r.ranges[r.ranges.length - 1]! };
  }
  const close: StationOrder = { mode: "close", vessel: "hoy", until: CABLE };

  // Two hundred metres off the line of bearing he had begun on, three miles from her, he swung his head 60 degrees to get
  // back to it, ran past it, and swung back.
  it("she standing across three miles off, he steers for where she will be and does not swing about it", () => {
    const r = setup({ x: 0, y: 0, heading: 90, kn: 2.5 }, close, { x: 3900, y: 3600, heading: 150 });
    run(r, 600);
    const s = steers(r, 12);
    expect(s.swing).toBeLessThan(40); // before: 90
    expect(s.closed).toBeGreaterThan(1200);
  });

  // The line held in her frame went round with her as she turned, and his place on it with it, to the other side of her.
  it("she turning after the order, he alters once for her new course and holds it", () => {
    const r = setup({ x: 0, y: 0, heading: 296, kn: 2 }, close, { x: 2630, y: 5390, heading: 159 });
    run(r, 600);
    r.her.heading = 70;
    run(r, 480); // the watch makes out her new course, and he comes round
    const s = steers(r, 12);
    expect(s.swing).toBeLessThan(40);
    expect(s.closed).toBeGreaterThan(1200);
  });
});

describe("closing an enemy that makes sternway, her head going round (the user's UAT, 2026-12-18)", () => {
  // Seed 27205 of the first command: "close with the Vigilante" with her two kilometres off to leeward, in irons and
  // drifting stern first, her head falling off through half the compass in six minutes. The Pelican ran at her for four
  // minutes, then turned away until she lay 100 degrees off the bearing. Here the wind is from the north: she lies head
  // to wind, gathers sternway to a knot, and pays off to port at half a degree a second; after six minutes she fills
  // on her new heading and makes four knots.
  const bearingOff = (r: Run) => {
    const b = (Math.atan2(r.her.x - r.ship.x, r.her.y - r.ship.y) * 180) / Math.PI;
    return Math.abs(((r.ship.heading - b + 540) % 360) - 180);
  };
  const drift = (t: number, her: Her) => {
    if (t < 360) {
      her.kn = -Math.min(1, t / 60); // sternway, gathering over the first minute
      her.heading = (5 - 0.46 * t + 360) % 360;
    } else her.kn = 4;
  };
  it("he steers for her, never far off her bearing, and closes her", () => {
    const us = { x: 860, y: 2240, heading: 206 }; // 2.4 km off, up to windward of her, a little on her starboard bow
    const r = setup({ x: 0, y: 0, heading: 5, kn: 0 }, null, us);
    keepStation(r.crew, { mode: "close", vessel: "hoy", quarter: { reach: 1200 } }, target(r), { ...LIMITS, leastKn: 3 });
    let worst = 0;
    for (let i = 0; i < 360; i += 10) {
      run(r, 10, drift);
      if (i >= 60) worst = Math.max(worst, bearingOff(r));
    }
    // While she drifts, she is never more than three points off our bow once he has turned for her. (Before: he turned
    // away until she lay 107 degrees off it: the close's end flipped to her other quarter when her way astern made her
    // course the reverse of her head, and the station was carried round her as that course went round.)
    expect(worst).toBeLessThan(35);
    // Six minutes gaining near his best on her, four knots: within ten cables.
    expect(r.ranges[r.ranges.length - 1]!).toBeLessThan(10 * CABLE);
    // And then about a cable off her, abaft her beam: she has filled and sails away from us, and he comes up astern.
    run(r, 1800, drift);
    const o = fromHer(r);
    expect(Math.abs(Math.hypot(o.ahead, o.starboard) - CABLE)).toBeLessThan(60);
    expect(Math.abs((Math.atan2(o.starboard, o.ahead) * 180) / Math.PI)).toBeGreaterThan(125);
  });
});
