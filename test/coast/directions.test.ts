/**
 * Sailing directions for the captain (T104, docs/design/sailing-directions.md): each set of directions for the bay is
 * sailed as written, by the true bearings of the charted places (the captain's compass is good to the degree), with the
 * helm ordered through the session as a player would, at the tide and in a wind it can be sailed in. She must come to
 * the berth at the depth and on the bottom the text gives, and never be in less than her draught and a fathom on the way.
 */
import { describe, expect, it } from "vitest";
import { loadCoast } from "../../src/cli/coast-file.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { bottomAt, depthAt } from "../../src/coast/coast.ts";
import { directionsFor, fathomsOf, type DirectionsSet, type Leg } from "../../src/coast/directions.ts";
import { placeAt } from "../../src/coast/places.ts";
import { norm180, norm360 } from "../../src/core/angles.ts";
import { KNOT } from "../../src/core/units.ts";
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
  // Range along the coast `off` metres from it, the land on `side`: the land abeam, closing or opening by the error.
  const land = nearestLand(w, s);
  if (!land) return leg.course;
  const sign = leg.side === "starboard" ? 1 : -1;
  const correction = Math.max(-40, Math.min(40, ((land.d - leg.off) / leg.off) * 40));
  return norm360(land.bearing - sign * 90 + sign * correction);
}

/** Whether the leg's end is reached: its mark on the bearing given, within half a point. */
function legDone(w: World, leg: Leg): boolean {
  const s = ours(w).ship, mark = placeAt(w, leg.until.mark);
  return Math.abs(norm180(bearingTo(s, mark) - leg.until.bears)) <= 5.625;
}

function sail(set: DirectionsSet): { said: string[]; least: number; draught: number; w: World } {
  const r = set.route;
  // The brig-sloop under topsails on the bay, at the hour the route is sailed, in its wind, steady.
  const w = createWorld({
    cls: ALBATROSS, name: "Albatross", preset: "topsails", heading: r.start.heading, speedKn: 4, wind: { from: r.wind.from, kn: r.wind.kn }, seed: 1,
    weatherliness: estimateWeatherliness(ALBATROSS, "topsails", r.wind.kn), origin: coast.origin, coast, t: 0, epoch: Date.UTC(...r.when),
  }), me = ours(w);
  w.wind.meanSpeed = r.wind.kn * KNOT; w.wind.pending = [];
  const from = placeAt(w, r.start.mark), b = (r.start.bears * Math.PI) / 180;
  // She lies `metres` from the mark, the mark bearing `bears` from her.
  me.ship.x = from.x - Math.sin(b) * r.start.metres; me.ship.y = from.y - Math.cos(b) * r.start.metres;
  me.ship.heading = r.legs[0]!.kind === "steer" ? r.legs[0]!.course : r.start.heading;
  const s = createSession(w, { autoPause: "off" }), said: string[] = [];
  const draught = draughtOf(me);
  let least = Infinity;
  for (const leg of r.legs) {
    for (let minute = 0; minute < 240 && !legDone(w, leg); minute++) {
      said.push(...execute(s, `steer ${Math.round(headingFor(w, leg)).toString().padStart(3, "0")}`));
      for (let k = 0; k < 2; k++) { said.push(...execute(s, "wait 0.5")); least = Math.min(least, depthAt(w, me.ship)); }
    }
    expect(legDone(w, leg), `${set.id}: ${leg.until.mark} never came to bear ${leg.until.bears}°`).toBe(true);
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

  for (const set of directionsFor("the bay of Saint-Brieuc")) {
    it(`${set.title}: sailed as written, she comes to the berth safe`, () => {
      const { least, draught, w } = sail(set);
      const me = ours(w).ship, berth = set.route.berth;
      expect(least, "the least water on the way (m)").toBeGreaterThan(draught + FATHOM);
      const depth = depthAt(w, me);
      expect(depth, "the depth at the berth (m)").toBeGreaterThan(fathomsOf(set, berth.fathoms[0]) - FATHOM);
      expect(depth, "the depth at the berth (m)").toBeLessThan(fathomsOf(set, berth.fathoms[1]) + FATHOM);
      expect(bottomAt(w, me)).toBe(berth.bottom);
    });
  }
});
