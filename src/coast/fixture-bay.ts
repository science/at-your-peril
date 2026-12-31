/**
 * The fixture bay (docs/design/night-and-boats.md, model 9): a small coast built in memory, for the tests of
 * beaches and boats and for any level that wants a small sea.
 *
 * Five kilometres wide (x from -2500 to 2500) and four from south to north (y from -1000 to 3000), in 25 m cells:
 * - a cove open to the north, with a sandy beach across its head between x = -700 and 700. The foreshore rises
 *   1 in 50 southward from chart datum at y = 0 to 13 m above it at y = -650, above the highest tide. Behind it
 *   the land rises to 20 m by y = -800;
 * - the cove's floor deepens 1 in 40 northward from y = 0 to 20 m, then 1 in 100 to 30 m;
 * - outside the cove the shore lies 300 m further north, a rocky coast with cliffs;
 * - a rocky point either side of the cove's mouth: the west point along x = -900, 15 m high where it leaves the
 *   land and running out to y = 300; the east point along x = 900, 25 m high, running out to y = 400. Off each
 *   point's end a reef dries for 150 m more;
 * - a tide of the Saint-Malo kind: Saint-Quay-Portrieux's four largest constituents (data/coast/tide-saint-quay.json),
 *   about ten metres at springs (ESTIMATE: the shape of the bay's tide, not a place's).
 * - the stream of an open shore looking north (FIXTURE_STREAMS): east on the flood, west on the ebb.
 * Its origin is Erquy's (about 48.636 N, 2.47 W), so the sun and the moon stand as they do there.
 * A battery's cells (T85) are added as new cells; the beach, the cove and the points stay as they are.
 *
 * What a period chart gave a master to find himself along a straight shore (J6's agent UAT of mission 2, 2026-12-18:
 * a fix by the lead alone came out 2.5 miles along the coast, the same casts matching either side of the cove):
 * - each side its own bottom at each distance out (seaBottom), so a run of casts names the side;
 * - a rocky ledge running half a mile north from the west point's reef, two fathoms over it at low water (LEDGE);
 * - a rock 300 m off the cliffs east of the east point, drying six metres, so it shows from half tide down (EAST_ROCK),
 *   a danger in the chart; under the cliffs, out of the approaches to the cove.
 */
import * as Maths from "../core/maths.ts";
import type { LatLon } from "../core/geo.ts";
import { type Bottom, type Coast, BOTTOMS } from "./coast.ts";
import type { StreamZone } from "./streams.ts";

export const FIXTURE_ORIGIN: LatLon = { lat: 48.636, lon: -2.47 };

/** The beach's middle at chart datum, and the bearing from it out to sea (deg). */
export const FIXTURE_BEACH = { x: 0, y: 0, seaward: 0 };
/** The cove's half width at its head (m), and where the shore outside it lies (m north). */
const COVE_HALF = 700;
const OUTER_SHORE = 300;
/** The two rocky points: the line each runs along, how far out it runs, its height where it leaves the land (m). */
export const FIXTURE_POINTS = {
  west: { x: -900, to: 300, height: 15, half: 120 },
  east: { x: 900, to: 400, height: 25, half: 120 },
} as const;
/** How far past each point's end its reef runs (m), and how much it dries (m above datum). */
const REEF = { length: 150, dries: 2 };
/**
 * The ledge off the west point: from its reef's end northward `length` m, along x, its least water at low water (m,
 * two fathoms) along its spine, `spine` m either side of its line, deepening 1 in 10 beyond; rock.
 */
export const LEDGE = { x: -900, from: 450, length: 926, least: 3.7, spine: 15 } as const;
/** The rock under the cliffs east of the east point: dries six metres, so it shows from about half tide (6.5 m) down. */
export const EAST_ROCK = { x: 2200, y: 600, dries: 6, radius: 20 } as const;
/** Where the cove's line gives way to either side's ground (m from the middle). */
const SIDE = 1100;
/** How far off the shore (m) each side's inshore bottom gives way to its offing's. */
const INSHORE = 1500;

/** The seabed's depth below datum (m) at `s` metres north of the shore line (negative: land or drying). */
export function shoreProfile(s: number): number {
  // Seaward of 1800 m it goes on deepening, past the lead's twenty fathoms at about 2900 m (the landing at the chart).
  if (s >= 1800) return Math.min(OFFING_DEPTH, 30 + (s - 1800) / 170);
  if (s >= 800) return 20 + (s - 800) / 100;
  if (s >= 0) return s / 40;
  if (s >= -650) return s / 50;
  return Math.max(-20, -13 - ((-650 - s) * 7) / 150);
}

/** Where the shore line lies (m north) at an easting: 0 across the cove's head, OUTER_SHORE outside, a slope between. */
export function shoreLine(x: number): number {
  const a = Math.abs(x);
  if (a <= COVE_HALF) return 0;
  if (a >= COVE_HALF + 400) return OUTER_SHORE;
  return (OUTER_SHORE * (a - COVE_HALF)) / 400;
}

/** The deepest water in the bay's grid (m), seaward. */
const OFFING_DEPTH = 55;

/**
 * The bottom off the bay (the landing at the chart, E2 item 1; J6's UAT), such that the arming tells the captain where
 * he is, along the shore as well as how far off: gravel within 450 m of either point's end, seaward of it; then by
 * side and by distance off, a different letter for each, inshore (within INSHORE of the shore) and in the offing:
 * - west of the west point: shell inshore, sand in the offing;
 * - the cove's line, and in the cove: sand inshore, mud in the offing;
 * - east of the east point: gravel inshore, rocky ground in the offing.
 */
function seaBottom(x: number, y: number, s: number): Bottom {
  for (const p of [FIXTURE_POINTS.west, FIXTURE_POINTS.east]) if (y > p.to && Maths.hypot(x - p.x, y - p.to) < 450) return "gravel";
  const off = s >= INSHORE;
  if (x < -SIDE) return off ? "sand" : "shell";
  if (x > SIDE) return off ? "rock" : "gravel";
  return off ? "mud" : "sand";
}

/** The ledge's least water at (x, y) at low water (m), or Infinity off it. */
function ledgeDepth(x: number, y: number): number {
  if (y < LEDGE.from || y > LEDGE.from + LEDGE.length) return Infinity;
  return LEDGE.least + Math.max(0, Math.abs(x - LEDGE.x) - LEDGE.spine) / 10;
}

/** A point's height above datum (m) at (x, y), or -Infinity off it; its reef's past its end. */
function pointHeight(p: { x: number; to: number; height: number; half: number }, x: number, y: number): number {
  if (Math.abs(x - p.x) > p.half || y > p.to + REEF.length) return -Infinity;
  if (y > p.to) return REEF.dries;
  const along = Math.max(0, Math.min(1, (y + 650) / (p.to + 650)));
  return p.height - (p.height - 4) * along;
}

/**
 * The tide's stream along the bay's shore (T224, the user, 2026-12-25: "Realistic: runs along the shore, strongest at
 * mid-tide, slack near high and low water, weaker close in"). The figures and their sources: docs/references/the-coast.md,
 * "The stream off an open shore". It lies along the shore: east on the flood, west on the ebb.
 */
export const FIXTURE_STREAMS: readonly StreamZone[] = [
  { name: "the offing", flood: 90, springsKn: 1.8, lagMinutes: 60, turn: 0,
    source: "SHOM's atlas north of the shore from Erquy to Cape Frehel, two to three miles off: 1.6 to 1.9 knots three hours before high water at Saint-Malo, 1.2 to 1.4 three hours after, at mean springs; the greatest rate between, and the lag, estimates (the North Coast of France Pilot of 1917 has the offing's streams turn an hour and a half after the tide, those among the dangers half an hour)" },
  { name: "along the shore", y: 300, reach: 3700, flood: 90, springsKn: 1.5, lagMinutes: 30, turn: 0,
    source: "SHOM's atlas, the row nearest the same shore: 1.3 to 1.8 knots before, 1.2 to 1.5 after, at mean springs; the lag the 1917 Pilot's half hour" },
  { name: "the cove", x: 0, y: 0, core: 500, reach: 900, flood: 90, springsKn: 0.2, lagMinutes: 0, turn: 0,
    source: "SHOM's atlas in Erquy's bay, sheltered behind its cape: 0.1 to 0.4 knots; how far the shelter reaches, an estimate from the two points" },
];

export function fixtureBay(origin: LatLon = FIXTURE_ORIGIN): Coast {
  // From a kilometre inland to seven out, three and a half either side: the landing begins three miles out.
  const cell = 25, x0 = -3500, y0 = -1000, cols = 280, rows = 320;
  const depth = new Int16Array(cols * rows);
  const bottom = new Uint8Array(cols * rows);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = x0 + (i + 0.5) * cell, y = y0 + (j + 0.5) * cell;
      const inCove = Math.abs(x) <= COVE_HALF, s = y - shoreLine(x);
      let d = shoreProfile(s);
      let kind: Bottom = inCove || d > 0 ? seaBottom(x, y, s) : "rock";
      if (inCove && d < -13) kind = "rock";
      for (const p of [FIXTURE_POINTS.west, FIXTURE_POINTS.east]) {
        const h = pointHeight(p, x, y);
        if (-h < d) { d = -h; kind = "rock"; }
      }
      const ledge = ledgeDepth(x, y);
      if (ledge < d) { d = ledge; kind = "rock"; }
      if (Maths.hypot(x - EAST_ROCK.x, y - EAST_ROCK.y) <= EAST_ROCK.radius) { d = Math.min(d, -EAST_ROCK.dries); kind = "rock"; }
      depth[j * cols + i] = Math.round(d * 10);
      bottom[j * cols + i] = BOTTOMS.indexOf(kind);
    }
  }
  return {
    name: "the fixture bay", origin, cell, cols, rows, x0, y0, depth, bottom,
    dangers: [{ x: EAST_ROCK.x, y: EAST_ROCK.y, least: -EAST_ROCK.dries, radius: EAST_ROCK.radius, bottom: "rock" }],
    streams: FIXTURE_STREAMS.map((z) => ({ ...z })), streamsUncharted: true,
    tide: {
      port: "Saint-Quay-Portrieux (four constituents)", minutes: 0, ratio: 1, z0: 6.491,
      constants: {
        z0: 6.491,
        terms: { M2: { H: 3.399, g: 169.2 }, S2: { H: 1.334, g: 218.5 }, N2: { H: 0.655, g: 153.3 }, K2: { H: 0.386, g: 216 } },
      },
    },
  };
}
