/**
 * Keeping station on a vessel that makes a little way: a ship hove to forereaching half a knot (T141: the gun-brig at
 * six points, the merchants gathering on her, MM2). Far from the station he steers for it as for one lying still, not
 * along her course; on it he lies by her, and fills away and closes her again when she has drawn off.
 */
import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { CABLE, KNOT, knots, NAUTICAL_MILE } from "../../src/core/units.ts";
import type { CrewEvent } from "../../src/crew/events.ts";
import { createCrew, stepCrew, type CrewState } from "../../src/crew/master.ts";
import type { KeepLimits } from "../../src/crew/speed-keeper.ts";
import { keepStation, type StationOrder } from "../../src/crew/station.ts";
import { stepShip, type Env } from "../../src/sailing/step.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { createShip } from "../../src/ship/ship.ts";
import type { ShipState } from "../../src/ship/types.ts";

const DT = 0.5;
const env: Env = { wind: { dir: 0, speed: knots(14) }, waveHeight: 0, current: { east: 0, north: 0 } };
const rad = (d: number) => (d * Math.PI) / 180;
/** Our own master's, on a vessel that is no armed enemy (`stationLimits`, orders/judgement.ts). */
const LIMITS: KeepLimits = { ceiling: "all plain sail", floor: "close-reefed topsails", windKn: 14, topKn: 15.4, letsDraw: true };

interface Her { x: number; y: number; heading: number; kn: number; lyingTo?: true; drift?: number }
interface Run { ship: ShipState; crew: CrewState; her: Her; events: CrewEvent[]; toStation: number[]; limits: KeepLimits }

/** The frigate under topsails at `us`, `her` on her heading at her speed; then `order`. */
function setup(her: Her, order: StationOrder, us: { x: number; y: number; heading: number }, limits: KeepLimits = LIMITS): Run {
  const ship = createShip(APOLLO, { name: "Test", preset: "topsails", heading: us.heading, speed: knots(4) });
  ship.x = us.x; ship.y = us.y;
  const crew = createCrew({ closeHauledTwa: 62, madeGoodTwa: 68 }, { kind: "course", heading: us.heading });
  const r: Run = { ship, crew, her: { ...her }, events: [], toStation: [], limits };
  keepStation(crew, order, target(r), limits);
  return r;
}
const target = (r: Run) => ({ id: "brig", x: r.her.x, y: r.her.y, heading: r.her.heading, east: Math.sin(rad(r.her.heading)) * r.her.kn * KNOT, north: (Math.cos(rad(r.her.heading)) * r.her.kn - (r.her.drift ?? 0)) * KNOT, halfBeam: 4, ...(r.her.lyingTo ? { lyingTo: true as const } : {}) });
/** Where the station lies: `astern` metres astern of her. */
const station = (r: Run, astern: number) => ({ x: r.her.x - Math.sin(rad(r.her.heading)) * astern, y: r.her.y - Math.cos(rad(r.her.heading)) * astern });
const rng = new Rng(1);
function run(r: Run, seconds: number, astern: number) {
  for (let s = 0; s < seconds; s += DT) {
    r.her.x += Math.sin(rad(r.her.heading)) * r.her.kn * KNOT * DT;
    r.her.y += (Math.cos(rad(r.her.heading)) * r.her.kn - (r.her.drift ?? 0)) * KNOT * DT; // the wind is north: she drifts south
    if (r.crew.station) { r.crew.station.target = target(r); r.crew.station.limits = r.limits; }
    r.events.push(...stepCrew(r.crew, r.ship, env, DT, rng, APOLLO));
    stepShip(r.ship, APOLLO, env, DT, rng);
    const p = station(r, astern);
    r.toStation.push(Math.hypot(p.x - r.ship.x, p.y - r.ship.y));
  }
}

describe("a station on a vessel making a little way", () => {
  it("three miles from it, the station to the west-north-west and she forereaching half a knot to the south-east: he steers for it, and comes to it", () => {
    // She lies hove to heading 135, forereaching; his station two cables astern of her. He starts three miles to the
    // east-south-east of her, on her course's far side: along her course is away from the station.
    const her = { x: 0, y: 0, heading: 135, kn: 0.5 };
    const at = { x: Math.sin(rad(110)) * 3 * NAUTICAL_MILE, y: Math.cos(rad(110)) * 3 * NAUTICAL_MILE };
    const r = setup(her, { mode: "station", vessel: "brig", at: { bearing: 180, range: 2 * CABLE } }, { ...at, heading: 90 });
    const start = Math.hypot(station(r, 2 * CABLE).x - r.ship.x, station(r, 2 * CABLE).y - r.ship.y);
    run(r, 5400, 2 * CABLE);
    // Opening it no more than turning round from her heading east costs, and within two cables of it inside an hour
    // and a half, closing it at the station keeper's own pace. (Before T141's mend he kept along her course and the
    // station drew away from him.)
    expect(Math.max(...r.toStation)).toBeLessThan(start + 3 * CABLE);
    expect(Math.min(...r.toStation)).toBeLessThan(2 * CABLE);
  });

  it("on station by her lying still, hove to; she begins to forereach half a knot: he fills away and keeps with her", () => {
    const r = setup({ x: 0, y: 0, heading: 135, kn: 0 }, { mode: "station", vessel: "brig", at: { bearing: 180, range: 2 * CABLE } }, { x: -Math.sin(rad(135)) * 6 * CABLE, y: -Math.cos(rad(135)) * 6 * CABLE, heading: 135 });
    run(r, 1800, 2 * CABLE);
    expect(r.crew.manoeuvre?.kind).toBe("heave-to");
    r.her.kn = 0.5;
    r.toStation.length = 0;
    run(r, 3600, 2 * CABLE);
    // In the hour she draws twelve cables along her course. After the first quarter hour he is never more than four
    // cables off his station: hove to he sags to leeward, and fills away and works up to it again each time it has
    // drawn half a cable off. (Before T141's mend he lay hove to where he was, and was left 1,424 m from it.)
    expect(Math.max(...r.toStation.slice(1800))).toBeLessThan(4 * CABLE);
  });

  it("going back to it again and again: the first time cried in full, after it one line each time and no cries (T193, 4)", () => {
    const r = setup({ x: 0, y: 0, heading: 135, kn: 0.3 }, { mode: "station", vessel: "brig", at: { bearing: -90, range: CABLE / 2 } }, { x: -Math.sin(rad(135)) * 6 * CABLE, y: -Math.cos(rad(135)) * 6 * CABLE, heading: 135 });
    let fills = 0, hove = false;
    for (let i = 0; i < 240; i++) { run(r, 60, 0); const h = r.crew.manoeuvre?.kind === "heave-to"; if (hove && !h) fills++; hove = h; }
    expect(fills).toBeGreaterThan(2);
    const at = r.events.findIndex((e) => e.type === "DroppedAway"), cries = (es: CrewEvent[]) => es.filter((e) => (e.type === "ManoeuvrePhase" || e.type === "ManoeuvreCompleted") && !e.quiet);
    expect(cries(r.events.slice(0, at)).length).toBeGreaterThan(0);
    expect(cries(r.events.slice(at))).toEqual([]);
    expect(r.events.filter((e) => e.type === "DroppedAway" && e.again).length).toBe(fills - 1);
    // She fills and stands on: he follows her, and his work is told as any is.
    r.her.kn = 4; r.events.length = 0;
    run(r, 900, 0);
    expect(r.events.filter((e) => "quiet" in e)).toEqual([]);
  });

  it("under a knot, his ship too fast under the least of her canvas: he heaves to before he overruns her, says so, and lies within a cable of his station (T177)", () => {
    // By his table in force 3 a frigate under topsails, every sail spilled that he may, still makes two knots and more.
    // He came to his station at two and a half, sailed on past it, and was half an hour working back to it.
    const astern = CABLE, her = { x: 0, y: 0, heading: 135, kn: 0.8 };
    const r = setup(her, { mode: "station", vessel: "brig", at: { bearing: 180, range: astern } }, { x: -Math.sin(rad(135)) * 6 * CABLE, y: -Math.cos(rad(135)) * 6 * CABLE, heading: 135 });
    run(r, 1200, astern);
    expect(r.events.filter((e) => e.type === "HeavesToBy").length).toBe(1);
    expect(r.events.filter((e) => e.type === "OnStation").length).toBe(1);
    // From when he first comes within half a cable of it, five minutes together within a cable; and for half an hour,
    // filling away and closing her again as she draws ahead, never two cables from it.
    const from = r.toStation.findIndex((d) => d < CABLE / 2);
    run(r, 1800, astern);
    const after = r.toStation.slice(from);
    let most = 0, together = 0;
    for (const d of after) { together = d < CABLE ? together + DT : 0; most = Math.max(most, together); }
    expect(most).toBeGreaterThan(300);
    expect(Math.max(...after)).toBeLessThan(2 * CABLE);
  });

  // Our master beside an enemy in action keeps three knots. Every other ship keeps her stations by this same keeper: a
  // French captain on the sloop's beam, and the merchants gathering on the gun-brig. With this rule they sailed
  // otherwise, and the fights in the first command with them (scripts/escorts.ts), so it is our master's alone.
  it.each([["our master, three knots his least", 3], ["another ship's master", 0]])("on an enemy's beam he does not heave to under her guns: %s (T80, T177)", (_, leastKn) => {
    const her = { x: 0, y: 0, heading: 135, kn: 0.9 };
    const r = setup(her, { mode: "station", vessel: "brig", at: { bearing: 270, range: CABLE / 2 } }, { x: -Math.sin(rad(135)) * 3 * CABLE, y: -Math.cos(rad(135)) * 3 * CABLE, heading: 135 }, { ...LIMITS, letsDraw: undefined, ...(leastKn ? { leastKn } : {}) });
    let hove = false;
    for (let i = 0; i < 40; i++) { run(r, 60, 0); hove ||= r.crew.manoeuvre?.kind === "heave-to"; }
    expect(hove).toBe(false);
    expect(r.events.filter((e) => e.type === "HeavesToBy")).toEqual([]);
  });
});

// T191: beside a prize under bare poles he hove to, dropped down the wind from 390 m to 890 in 50 minutes, and never went back.
describe("a station on a ship lying to under bare poles (T191)", () => {
  const abeam: StationOrder = { mode: "station", vessel: "brig", at: { bearing: 90, range: 3 * CABLE } };
  const off = (r: Run) => Math.hypot(r.her.x + Math.sin(rad(r.her.heading + 90)) * 3 * CABLE - r.ship.x, r.her.y + Math.cos(rad(r.her.heading + 90)) * 3 * CABLE - r.ship.y);
  /**
   * Her head west, the wind north: her starboard beam is to windward of her. She drifts down the wind at half a knot, he
   * hove to at a knot (in the first command he dropped ten metres a minute on the prize, a third of a knot).
   */
  function lyingBy(limits: KeepLimits = LIMITS, heading = 270) {
    const r = setup({ x: 0, y: 0, heading, kn: 0, lyingTo: true, drift: 0.5 }, abeam, { x: 6 * CABLE, y: 0, heading: 330 }, limits);
    const offs: number[] = []; let fills = 0, hove = false;
    for (let i = 0; i < 180; i++) { run(r, 60, 0); offs.push(off(r)); const h = r.crew.manoeuvre?.kind === "heave-to"; if (hove && !h) fills++; hove = h; }
    return { r, offs, fills };
  }

  it("he sees that he has dropped away, fills and stands back, and heaves to again; and is not for ever at it", () => {
    const { offs, fills } = lyingBy();
    const from = offs.findIndex((d) => d < CABLE);
    expect(from).toBeGreaterThan(-1);
    expect(Math.max(...offs.slice(from))).toBeLessThan(4 * CABLE); // before, for ever further
    expect(fills).toBeGreaterThan(0);
    expect(fills).toBeLessThanOrEqual(12); // three hours: no more than one in a quarter of an hour
  });

  // Her starboard beam to leeward: he passed under her stern at a knot, his canvas spilled, and would not bear away for it.
  // And her head on other bearings: as she drifted he had taken the way she drifted for her course, and her beam with it.
  it.each([90, 180, 0, 225])("her head %d: he comes to his station, and stays by it", (heading) => {
    const { offs } = lyingBy(LIMITS, heading), from = offs.findIndex((d) => d < CABLE);
    expect(from).toBeGreaterThan(-1);
    expect(from).toBeLessThan(45);
    expect(Math.max(...offs.slice(from))).toBeLessThan(4 * CABLE);
  });

  it("he says so the first time, and says when he is on station again; then no more of it", () => {
    const { r } = lyingBy();
    expect(r.events.filter((e) => e.type === "DroppedAway" && !e.often && !e.again).length).toBe(1);
    expect(r.events.filter((e) => e.type === "OnStation").length).toBeLessThanOrEqual(2);
  });

  it("the first going back is told in full; after it one report each time, and none of the cries (T193, 4)", () => {
    const { r, fills } = lyingBy();
    expect(fills).toBeGreaterThan(2);
    const at = r.events.findIndex((e) => e.type === "DroppedAway" && (e.often || e.again));
    const cries = (es: typeof r.events) => es.filter((e) => (e.type === "ManoeuvrePhase" || e.type === "ManoeuvreCompleted") && !e.quiet);
    expect(cries(r.events.slice(0, at)).length).toBeGreaterThan(0);
    expect(cries(r.events.slice(at))).toEqual([]);
    expect(r.events.filter((e) => e.type === "DroppedAway").length).toBe(fills);
  });

  it("another ship's master lies as he did", () => {
    const { letsDraw: _, ...others } = LIMITS;
    const { r, fills } = lyingBy(others);
    expect(fills).toBe(0);
    expect(r.events.filter((e) => e.type === "DroppedAway")).toEqual([]);
  });
});
