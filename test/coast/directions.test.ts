/**
 * Sailing directions for the captain (T104, docs/design/sailing-directions.md): each set of directions for the bay is
 * sailed as written, by the true bearings of the charted places (the captain's compass is good to the degree), with the
 * helm ordered through the session as a player would, at the tide and in a wind it can be sailed in. She must come to
 * the berth at the depth and on the bottom the text gives, and never be in less than her draught and a fathom on the way.
 */
import { describe, expect, it } from "vitest";
import { loadCoast } from "../../src/cli/coast-file.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { bottomAt, chartSays, depthAt, tideHeight } from "../../src/coast/coast.ts";
import { fromLatLon } from "../../src/core/geo.ts";
import { directionsFor, fathomsOf, type DirectionsSet, type Leg } from "../../src/coast/directions.ts";
import { placeAt } from "../../src/coast/places.ts";
import { norm180, norm360 } from "../../src/core/angles.ts";
import { KNOT, NAUTICAL_MILE } from "../../src/core/units.ts";
import { draughtOf } from "../../src/orders/lighten.ts";
import { FATHOM } from "../../src/orders/lead.ts";
import { estimateWeatherliness } from "../../src/orders/orders.ts";
import { createWorld, ours, type World } from "../../src/orders/world.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";

const coast = loadCoast();

const bearingTo = (from: { x: number; y: number }, to: { x: number; y: number }) => norm360((Math.atan2(to.x - from.x, to.y - from.y) * 180) / Math.PI);

/** The nearest dry land now (bearing, metres), by rays every 5° out to 2 km. */
function nearestLand(w: World, at: { x: number; y: number }): { bearing: number; d: number } | null {
  let best: { bearing: number; d: number } | null = null;
  for (let b = 0; b < 360; b += 5) {
    const sx = Math.sin((b * Math.PI) / 180), sy = Math.cos((b * Math.PI) / 180);
    for (let d = 25; d <= 2000 && (!best || d < best.d); d += 25)
      if (depthAt(w, { x: at.x + sx * d, y: at.y + sy * d }) < 0) { best = { bearing: b, d }; break; }
  }
  return best;
}

/** The heading the leg asks for now. */
function headingFor(w: World, leg: Leg): number {
  const s = ours(w).ship;
  if (leg.kind === "steer") return leg.course;
  // A line by compass: steer for the mark, and bring her back onto the line when the mark draws off its bearing.
  if (leg.kind === "line") { const b = bearingTo(s, placeAt(w, leg.mark)); return norm360(b + Math.max(-30, Math.min(30, norm180(b - leg.bears) * 3))); }
  // Range along the coast `off` metres from it, the land on `side`: the land abeam, closing or opening by the error.
  const land = nearestLand(w, s);
  if (!land) return leg.course;
  const sign = leg.side === "starboard" ? 1 : -1;
  const correction = Math.max(-40, Math.min(40, ((land.d - leg.off) / leg.off) * 40));
  return norm360(land.bearing - sign * 90 + sign * correction);
}

/** Whether the leg's end is reached: its mark on the bearing given, within half a point, or within the distance given. */
function legDone(w: World, leg: Leg): boolean {
  const s = ours(w).ship, u = leg.until, mark = placeAt(w, u.mark);
  if ("within" in u) return Math.hypot(mark.x - s.x, mark.y - s.y) <= u.within;
  return Math.abs(norm180(bearingTo(s, mark) - u.bears)) <= 5.625;
}

function sail(set: DirectionsSet, when: DirectionsSet["route"]["when"][number], arrive = true, watch?: (w: World) => void): { said: string[]; least: number; draught: number; w: World } {
  const r = set.route;
  // The brig-sloop under topsails on the bay, at the hour the route is sailed, in its wind, steady.
  const w = createWorld({
    cls: ALBATROSS, name: "Albatross", preset: "topsails", heading: r.start.heading, speedKn: 4, wind: { from: r.wind.from, kn: r.wind.kn }, seed: 1,
    weatherliness: estimateWeatherliness(ALBATROSS, "topsails", r.wind.kn), origin: coast.origin, coast, t: 0, epoch: Date.UTC(...when),
  }), me = ours(w);
  w.wind.meanSpeed = r.wind.kn * KNOT; w.wind.pending = [];
  const from = placeAt(w, r.start.mark), b = (r.start.bears * Math.PI) / 180;
  // She lies `metres` from the mark, the mark bearing `bears` from her.
  me.ship.x = from.x - Math.sin(b) * r.start.metres; me.ship.y = from.y - Math.cos(b) * r.start.metres;
  me.ship.heading = r.start.heading;
  const s = createSession(w, { autoPause: "off" }), said: string[] = [];
  const draught = draughtOf(me);
  let least = Infinity;
  for (const leg of r.legs) {
    for (let minute = 0; minute < 240 && !legDone(w, leg); minute++) {
      said.push(...execute(s, `steer ${Math.round(headingFor(w, leg)).toString().padStart(3, "0")}`));
      for (let k = 0; k < 2; k++) { said.push(...execute(s, "wait 0.5")); least = Math.min(least, depthAt(w, me.ship)); watch?.(w); }
    }
    const at = placeAt(w, leg.until.mark);
    if (!arrive && (me.ship.aground || !legDone(w, leg))) break;
    expect(legDone(w, leg), `${set.id}: the leg's end (${JSON.stringify(leg.until)}) never came: she is ${Math.round(me.ship.x - at.x)} m E, ${Math.round(me.ship.y - at.y)} m N of ${leg.until.mark}, which bears ${Math.round(bearingTo(me.ship, at))}°, heading ${Math.round(me.ship.heading)}°, ${depthAt(w, me.ship).toFixed(1)} m, aground ${!!me.ship.aground}`).toBe(true);
  }
  return { said, least, draught, w };
}

describe("sailing directions for the bay of Saint-Brieuc", () => {
  const sets = directionsFor("the bay of Saint-Brieuc");

  it("has Faden's directions for Cape Frehel and La Fresnaye bay, verbatim, with his note on French fathoms", () => {
    const fresnaye = sets.find((d) => d.id === "fresnaye")!;
    expect(fresnaye.source).toEqual({ kind: "faden", page: 41 });
    expect(fresnaye.text.join(" ")).toContain("you must range along the coast, leaving it two cables length on your starboard side");
    expect(fresnaye.text.join(" ")).toContain("then the castle will bear N N W. This is a very good road, where you anchor in 8 or 9 fathoms, coarse gravel.");
    expect(fresnaye.fathoms).toBe("french");
    expect(fathomsOf(fresnaye, 9)).toBeCloseTo(14.6, 1);
  });

  it("Erquy road's warning is true: at low water the line between the heads of the flat has not her draught and a fathom", () => {
    // The pilotage trial's day, low water at about a quarter past twelve: she comes to the narrows near the bottom of the tide.
    const { least, draught } = sail(sets.find((d) => d.id === "erquy")!, [1796, 4, 7, 11, 30], false);
    expect(least).toBeLessThan(draught + FATHOM);
  });

  it("Faden's warning for Bréhat: one point more northerly than the coast's WNW passes well north of the Léjon as our chart has it", () => {
    const set = sets.find((d) => d.id === "brehat")!, lejon = { lat: 48 + 44.9 / 60, lon: -(2 + 40 / 60) };
    let closest = Infinity;
    const { w } = sail(set, set.route.when[0]!, true, (w) => {
      const at = fromLatLon(w.origin, lejon), s = ours(w).ship;
      closest = Math.min(closest, Math.hypot(at.x - s.x, at.y - s.y));
    });
    expect(chartSays(w, fromLatLon(w.origin, lejon)), "our chart has the Léjon drying").toBeLessThan(0);
    expect(closest / NAUTICAL_MILE).toBeGreaterThan(3);
  });

  it("Faden's two cables off La Latte pass inside the shoal whose head is awash at low water, which he does not name (21's item 7)", () => {
    // The head: EMODnet's shallowest in its cell, 0.3 m above datum, three cables NNE of the point. Our chart has it,
    // so the master would know it (the coordinator, 2026-12-18: keep it, a fair period hazard).
    const set = sets.find((d) => d.id === "fresnaye")!, head = { lat: 48.6745, lon: -2.2839 };
    let closest = Infinity, south = 0;
    const { w } = sail(set, set.route.when[0]!, true, (w) => {
      const h = fromLatLon(w.origin, head), s = ours(w).ship, d = Math.hypot(h.x - s.x, h.y - s.y);
      if (d < closest) { closest = d; south = h.y - s.y; }
    });
    expect(chartSays(w, fromLatLon(w.origin, head)), "our chart has the head drying").toBeLessThan(0);
    expect(closest, "she passes clear of the head (m)").toBeGreaterThan(150);
    expect(south, "she passes inside it, between it and the point (m)").toBeGreaterThan(150);
  });

  for (const set of directionsFor("the bay of Saint-Brieuc")) for (const when of set.route.when) {
    it(`${set.title}: sailed as written at ${when.join("-")}, she comes to the berth safe`, () => {
      const { least, draught, w } = sail(set, when);
      const me = ours(w).ship, berth = set.route.berth;
      expect(least, "the least water on the way (m)").toBeGreaterThan(draught + FATHOM);
      if (!berth) return; // a warning, not a way into a berth
      // The depth the text gives: as she lies now, or at low water springs (the chart's datum).
      const depth = depthAt(w, me) - (berth.lowWater ? tideHeight(w, w.t, me) : 0);
      expect(depth, "the depth at the berth (m)").toBeGreaterThan(fathomsOf(set, berth.fathoms[0]) - FATHOM);
      expect(depth, "the depth at the berth (m)").toBeLessThan(fathomsOf(set, berth.fathoms[1]) + FATHOM);
      // The bottom the text gives, at the berth it names where it names one: this test's helm ranges along the coast by
      // the nearest land, and where she stops on the mark's bearing is its luck (T141: 1,409 m from La Latte, on fine
      // sand, where the gravel is about 1,100 m off).
      const near = berth.near ? placeAt(w, berth.near.mark) : null, nb = ((berth.near?.bears ?? 0) * Math.PI) / 180;
      const at = near ? { x: near.x - Math.sin(nb) * berth.near!.metres, y: near.y - Math.cos(nb) * berth.near!.metres } : me;
      expect(bottomAt(w, at)).toBe(berth.bottom);
    });
  }
});
