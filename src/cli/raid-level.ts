/**
 * The raid (docs/design/batteries.md, model 10; BA9): a brig-sloop off the Cap d'Erquy, on the real bay, with the
 * three batteries of Sidney Smith's letter of 17 March 1796: two 24-pounders and a furnace for heating shot on the
 * heights of the cape, one more above the town, and a gun on the point at the entrance with no works round it. Troops
 * in the village. By day it is Smith's day at one in the afternoon; by night, the dark of the moon of 29 November at
 * six in the evening (T77's night).
 *
 * The sites are read from the coast's grid about T74's post on the cape (`cap-erquy`, src/coast/places.ts):
 * - the battery on the cape: 100 m west of the post, 59 m above datum, facing west-north-west;
 * - the battery above the town: 400 m south of it, 63 m up, facing west-south-west over the bay;
 * - the gun on the point: on the cape's western shoulder, 35 m up, facing north-west, exposed;
 * - the cove under the cape: sand on its south-west face, the only beach about the cape with sand from its head down to
 *   water of a fathom (the north side's beaches have drying rock before them), a short steep climb, under the town
 *   battery's gun;
 * - the strand below the town: the sand flat of Erquy's anchorage, out of every arc, drying 750 m out, a longer climb,
 *   and the village and its troops 600 m off.
 */
import type { Career } from "../exercise/career.ts";
import { LENT_MARINES } from "../exercise/interlude.ts";
import { ALBATROSS } from "../ship/classes/albatross.ts";
import { createWorld, ours, stepWorld, type World } from "../orders/world.ts";
import { estimateWeatherliness, issueOrder } from "../orders/orders.ts";
import { createOfficers } from "../orders/officers.ts";
import { placeBattery } from "../orders/battery.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { placeAt } from "../coast/places.ts";
import type { Coast } from "../coast/coast.ts";
import { chartedDepth } from "../coast/coast.ts";
import { loadCoast } from "./coast-file.ts";
import { LOCAL_08 } from "./landing-level.ts";

/** Smith's day, 17 March 1796, and T77's night, the dark of the moon of 29 November. */
const DAYS = { day: { month: 2, day: 17, start: 5 * 3600 }, night: { month: 10, day: 29, start: 10 * 3600 } } as const;
const WIND_KN = 13; // a moderate breeze, west-north-west
const WIND_FROM = 292.5;

/** The level by night, and the marines lent to it (the career's fitting; none by default). */
export interface RaidLevelOptions { night?: boolean; marines?: number }

/** A sergeant's party: a sergeant, a corporal and ten privates (ESTIMATE). */
export const MARINES_LENT = 12;

/** The level's options for a career: the marines the admiral lent, if he lent them (the flagship scene). */
export function raidOptionsFor(c: Pick<Career, "fittings">, opts: RaidLevelOptions = {}): RaidLevelOptions {
  return c.fittings.includes(LENT_MARINES) ? { ...opts, marines: MARINES_LENT } : { ...opts };
}

/** The battery the raid is for: T88's id for Erquy's district. */
export const ERQUY = "erquy";

/** The landing places, about the post on the cape (m east and north of it). */
export const RAID_PLACES = [
  { id: "cove", name: "the cove under the cape", dx: -450, dy: -525, seaward: 210, climbS: 12 * 60 },
  { id: "strand", name: "the strand below the town", dx: 525, dy: -800, seaward: 250, climbS: 20 * 60, marchS: 8 * 60 },
] as const;

export function raidLevel(seed = 1, opts: RaidLevelOptions = {}, coast: Coast = loadCoast()): World {
  const when = opts.night ? DAYS.night : DAYS.day;
  const origin = coast.origin;
  const post = placeAt({ origin }, "cap-erquy");
  const world = createWorld({
    cls: ALBATROSS, name: "Albatross", preset: "topsails", heading: 180, speedKn: 3,
    wind: { from: WIND_FROM, kn: WIND_KN }, seed, waveHeight: 0.6,
    weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", WIND_KN),
    origin, coast, t: when.start, epoch: Date.UTC(1796, when.month, when.day, LOCAL_08.h, LOCAL_08.m),
  });
  // Four miles north of the cape, hove to, as the landing level places her (T87).
  const start = { x: post.x, y: post.y + 4 * NAUTICAL_MILE };
  ours(world).ship.x = start.x;
  ours(world).ship.y = start.y;
  issueOrder(world, { kind: "heave-to" });
  for (let i = 0; i < 1200 && ours(world).order; i++) stepWorld(world);
  world.t = when.start;
  world.sky = undefined;
  ours(world).ship.x = start.x;
  ours(world).ship.y = start.y;
  delete world.reckoned;
  world.officers = createOfficers(world);
  const site = (dx: number, dy: number) => ({ x: post.x + dx, y: post.y + dy, platform: -chartedDepth(world, { x: post.x + dx, y: post.y + dy }) });
  const gun = (id: string, along: number) => ({ id, kind: "french-long-24", along });
  placeBattery(world, { id: ERQUY, name: "the battery on the cape", aliases: ["the battery", "the main battery", "the cape battery", "the battery on the heights"], ...site(-100, 0), facing: 300, arc: 60, works: "earthwork", guns: [gun("g1", -5), gun("g2", 5)], gunners: 22, district: "erquy" });
  placeBattery(world, { id: "erquy-town", name: "the battery above the town", aliases: ["the town battery", "the battery above erquy", "the second battery"], ...site(-250, -400), facing: 250, arc: 60, works: "earthwork", guns: [gun("g1", 0)], gunners: 11, district: "erquy" });
  placeBattery(world, { id: "erquy-point", name: "the gun on the point", aliases: ["the point gun", "the battery on the point", "the detached gun"], ...site(-750, 150), facing: 315, arc: 60, works: "none", guns: [gun("g1", 0)], gunners: 11, district: "erquy" });
  world.batteries!.find((b) => b.id === ERQUY)!.furnace = {};
  world.shorePlaces = RAID_PLACES.map((p) => ({ id: p.id, name: p.name, x: post.x + p.dx, y: post.y + p.dy, seaward: p.seaward }));
  world.raidGround = {
    climbS: Object.fromEntries(RAID_PLACES.map((p) => [p.id, p.climbS])), marchS: 20 * 60, troops: 60,
    marchFrom: Object.fromEntries(RAID_PLACES.flatMap((p) => ('marchS' in p ? [[p.id, p.marchS]] : []))),
    ...(opts.marines ? { marines: opts.marines } : {}),
  };
  world.raidLevel = { battery: ERQUY };
  world.damage = "real"; // no umpires aboard: a King's ship against the enemy, as in the first command (the T90 UAT)
  world.aims = ["Take the battery on the cape: spike its guns, or destroy them", "Bring the party off"];
  return world;
}
