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
import { beatenAt, wearyAt } from "../exercise/week-reckless.ts";
import { reckonedOf } from "../orders/dead-reckoning.ts";
import { raiseAlarm } from "../orders/battery-commander.ts";
import { createAlarm } from "../orders/alarm.ts";
import { bearingWords, type LevelOrders } from "../orders/level-orders.ts";
import { pilotOf, type Career } from "../exercise/career.ts";
import { shipPilot } from "../orders/pilot-aboard.ts";
import { dayEpoch } from "../exercise/week.ts";
import { districtOf } from "../exercise/week-bay.ts";
import { rousedForRaid } from "../exercise/week-day.ts";
import { sitUpFor } from "../exercise/week-feint.ts";
import { forceToKnots } from "../weather/beaufort.ts";
import { windSea } from "../weather/sea-state.ts";
import { MARINES_LENT, marinesLeft, sergeantLost } from "../exercise/promises.ts";
import { ALBATROSS } from "../ship/classes/albatross.ts";
import { createWorld, ours, stepWorld, type World } from "../orders/world.ts";
import { estimateWeatherliness, issueOrder } from "../orders/orders.ts";
import { createOfficers } from "../orders/officers.ts";
import { placeBattery } from "../orders/battery.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { countWords, upperFirst } from "../core/words.ts";
import { WARNED } from "../orders/raid-warned.ts";
import { royalistsToGo } from "../orders/raid-council.ts";
import { ledBy } from "../exercise/royalists.ts";
import { placeAt } from "../coast/places.ts";
import type { Coast } from "../coast/coast.ts";
import { chartedDepth } from "../coast/coast.ts";
import { loadCoast } from "./coast-file.ts";
import { COVE_FETCH, LOCAL_08 } from "./landing-level.ts";

/** Smith's day, 17 March 1796, and T77's night, the dark of the moon of 29 November. */
const DAYS = { day: { month: 2, day: 17, start: 5 * 3600 }, night: { month: 10, day: 29, start: 10 * 3600 } } as const;
const WIND_KN = 13; // a moderate breeze, west-north-west
const WIND_FROM = 292.5;

/**
 * The level's options. `marines` from the career (raidOptionsFor); `roused`, `wind` and `waveHeight` the week's day
 * (T88, the raid from the week's mornings): Erquy expecting us, its batteries alarmed from the start; the day's wind
 * (from, deg; kn) and sea (m). `ship`, `day` and `orders` (J6, finding 4): the career's ship by her name, the week's
 * day for the date, and the orders of the service at Jersey rather than Smith's. Unset, the level's own day and
 * weather, on which par and the demos are measured.
 */
export interface RaidLevelOptions {
  night?: boolean; marines?: number; sergeantLost?: true; roused?: boolean; wind?: { from: number; kn: number }; waveHeight?: number;
  ship?: string; day?: number; orders?: "service";
  /** The week's first morning, in November (T170): the day's date counts from it; absent, the 30th. */
  first?: number;
  /** The coast was warned of her on the landing night (Week.alarmed; raid-warned.ts): the guards doubled, a picket on the strand, the soldiers under arms. */
  warned?: true;
  /** They are sitting up for her since another raid in the week, at this place, and she has been seen nowhere else since (week-feint.ts; raid-warned.ts): the guards half as many again, and awake. */
  sitting?: string;
  /** Against all advice (week-reckless.ts): how weary the party is, from a half to one; and that it has been beaten off from here before in the week, so that there are soldiers in the battery, and it stands to its guns. */
  weary?: number; again?: true;
  /** The Jersey pilot aboard (T219). */
  pilot?: true;
  /** The royalist soldiers aboard, fit to go with the party (the-royalists.md, R4). Kept beside the marines, and not in the day. */
  royalists?: number;
  /** M. de Kergoat is not with them: he was left in France on the landing night (exercise/royalists.ts). */
  unled?: true;
}
/** The options that make the level the career's day: kept in a command log's header (`raid`) so a replay is the same day. */
export type RaidDay = Omit<RaidLevelOptions, "night" | "marines" | "sergeantLost" | "royalists">;

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/**
 * The raid's opening as its world has it: her name, and the day's date where it is the career's (J6, finding 4).
 * `said` is the level's own date in `describe`, replaced only when the world is on another day.
 */
export function raidDescribed(world: World, describe: string, said: string): string {
  const d = new Date(world.epoch ?? 0), date = `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  const own = said.startsWith(date);
  return describe.replace("HMS Albatross", `HMS ${ours(world).ship.name}`).replace(said, own ? said : date);
}

/** The career's day of a raid's options (none if it is the level's own day): what a command log's header keeps. */
export function raidDayOf(o: RaidLevelOptions): RaidDay | undefined {
  const { night: _night, marines: _marines, sergeantLost: _sergeant, royalists: _royalists, ...day } = o;
  return Object.keys(day).length ? day : undefined;
}

export { MARINES_LENT };

/**
 * Erquy is roused by the week (its batteries alarmed from the start) when its attention stands at least this far from
 * the ordinary watch toward the most: ESTIMATE, agreed with the week's session (ce) with no figure of its own.
 */
export const ROUSED_AT = 0.5;

/**
 * The level's options for a career: the marines the admiral lent, if he lent them (the flagship scene), as many as are left, and, in the
 * week (J6, finding 4), the career's day: her name, the day, the orders of the service, the day's wind and the sea it
 * raises, Erquy roused if the week has roused it, and the royalist soldiers aboard who are fit to go (the-royalists.md, R4).
 */
export function raidOptionsFor(c: Pick<Career, "fittings"> & Partial<Pick<Career, "ship" | "service" | "log">>, opts: RaidLevelOptions = {}): RaidLevelOptions {
  const out: RaidLevelOptions = marinesLeft(c) ? { ...opts, marines: marinesLeft(c), ...(c.log && sergeantLost({ log: c.log }) ? { sergeantLost: true as const } : {}) } : { ...opts };
  const week = c.service?.week;
  if (!week) return out;
  const weather = week.weather[week.day - 1] ?? week.weather.at(-1)!, kn = forceToKnots(weather.force);
  // The noise of the raid that they are sitting up for is in that, and is not counted here as well.
  const roused = rousedForRaid(week, ERQUY_DISTRICT) >= ROUSED_AT, sitting = sitUpFor(week, ERQUY_DISTRICT), weary = wearyAt(week), again = !!beatenAt(week, ERQUY);
  return {
    ...out, ...(c.ship ? { ship: c.ship.name } : {}), day: week.day, ...(week.first !== undefined && week.first !== 30 ? { first: week.first } : {}), orders: "service",
    wind: { from: weather.from, kn }, waveHeight: windSea(kn, weather.from, COVE_FETCH), ...(roused ? { roused: true } : {}), ...(week.alarmed ? { warned: true as const } : {}), ...(weary ? { weary } : {}), ...(again ? { again: true as const } : sitting ? { sitting: districtOf(sitting.choice.district).name } : {}), ...pilotOf(c), ...(week.royalists?.fit ? { royalists: week.royalists.fit, ...(ledBy(week.royalists) ? {} : { unled: true as const }) } : {}),
  };
}

/**
 * A level's seed on the career's day (J6, finding 4): from the week's own seed, the day and the level's name, so the
 * day played again is the same night, and another day or level another. Null with no week.
 */
export function careerDaySeed(c: Pick<Career, "service">, level: string): number | null {
  const week = c.service?.week;
  if (!week) return null;
  let h = 0x811c9dc5;
  const mix = (n: number) => { h = Math.imul(h ^ (n >>> 0), 0x01000193) >>> 0; };
  mix(week.seed);
  mix(week.day);
  for (let i = 0; i < level.length; i++) mix(level.charCodeAt(i));
  return (h % 1_000_000) + 1;
}

/** The battery the raid is for: T88's id for Erquy's district. */
export const ERQUY = "erquy";
/** Erquy's district in the week (week-bay.ts). */
const ERQUY_DISTRICT = "erquy" as const;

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
    cls: ALBATROSS, name: opts.ship ?? "Albatross", preset: "topsails", heading: 180, speedKn: 3,
    wind: opts.wind ?? { from: WIND_FROM, kn: WIND_KN }, seed, waveHeight: opts.waveHeight ?? 0.6,
    weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", opts.wind?.kn ?? WIND_KN),
    origin, coast, t: when.start, epoch: opts.day !== undefined ? dayEpoch(opts.day, opts.first) : Date.UTC(1796, when.month, when.day, LOCAL_08.h, LOCAL_08.m),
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
  const nearer = opts.warned || opts.again ? WARNED.march : 1;
  world.raidGround = {
    climbS: Object.fromEntries(RAID_PLACES.map((p) => [p.id, p.climbS])), marchS: 20 * 60 * nearer, troops: 60,
    marchFrom: Object.fromEntries(RAID_PLACES.flatMap((p) => ('marchS' in p ? [[p.id, p.marchS * nearer]] : []))),
    ...(opts.marines ? { marines: opts.marines } : {}), ...(opts.sergeantLost ? { sergeantLost: true as const } : {}),
    ...(opts.royalists ? { royalists: opts.royalists, ...(opts.unled ? { unled: true as const } : {}) } : {}), ...(opts.weary ? { weary: opts.weary } : {}), ...(opts.warned || opts.again ? { warned: { picket: { ...WARNED.picket }, ...(opts.again ? { again: true as const } : {}) } } : opts.sitting ? { sitting: { since: opts.sitting } } : {}),
  };
  world.raidLevel = { battery: ERQUY };
  world.levelOrders = raidOrders(world, !!opts.night, opts.orders === "service", !!opts.warned);
  // The royalists are in no paper: the captain is told of them beside the orders.
  if (opts.royalists) {
    world.levelOrders.heads?.push("The soldiers aboard");
    world.levelOrders.lines.push(`(${upperFirst(countWords(opts.royalists))} royalist soldiers are aboard, ${opts.unled ? "with nobody of their own to command them" : "under M. de Kergoat"}, and are in no written order. ${opts.royalists > royalistsToGo(world) ? `As many as ${countWords(royalistsToGo(world))} of them` : "All of them"} may go with the party.)`);
  }
  // The coast's signal posts (T88's alarm.ts): a battery alarmed gives it at Erquy's post, and every battery of the
  // district takes it (batteries.md, Decided here 13, the user's decision: realism first).
  world.alarm = createAlarm(world);
  // Erquy roused by the week (T88): every battery alarmed from the start, its guard ready and its furnace to be lit.
  // Nothing is given at the post: the coast is up already.
  if (opts.roused || opts.again) for (const b of world.batteries!) raiseAlarm(world, b, "roused");
  world.damage = "real"; // no umpires aboard: a King's ship against the enemy, as in the first command (the T90 UAT)
  world.aims = ["Take the battery on the cape: spike its guns, or destroy them", "Bring the party off"];
  // On the career's day the sea goes on as the land lets it: the wind off the shore raises little there (T229).
  if (opts.orders === "service") world.sea.fetch = COVE_FETCH;
  if (opts.pilot) shipPilot(world);
  return world;
}

/**
 * The raid's written orders (tickets.md T93): from the commodore, after Sir Sidney Smith's raid on Erquy of 17 March
 * 1796, the cape's bearing worked out from where she starts, with the batteries and the cove for the god view to frame.
 */
function raidOrders(world: World, night: boolean, service = false, warned = false): LevelOrders {
  const cape = world.batteries!.find((b) => b.id === ERQUY)!;
  const cove = world.shorePlaces!.find((p) => p.id === "cove")!;
  const when = warned
    ? `They have been warned of you: by the last account the guard at every battery is doubled, a picket is kept on the strand, and the soldiers lie under arms in the village.${night ? " Go in after dark, and when the moon is down: a ship darkened is not seen from the shore then." : ""}`
    : night
    ? "Go in after dark, and when the moon is down: a ship darkened is not seen from the shore then. Their furnace will be cold and their guard unready, if you are not discovered."
    // Written at Jersey before the landing: a coast that has been roused since is his officers' to tell him of.
    : `Their guard ${service ? "was a quiet one by the last that I heard of it" : "is quiet now"}, and will stay so while you give them no cause.`;
  return {
    id: night ? "raid-night" : "raid",
    // From the career's week (J6, finding 4): the service at Jersey's, whose batteries the week is to be rid of.
    from: service ? "Captain Philippe d'Auvergne, Prince de Bouillon, at Jersey" : "Commodore Sir Sidney Smith, in the Diamond, off Cape Fréhel",
    heads: ["The service", "The batteries", "Where to land", "Colours, and bringing them off"],
    lines: [
      service
        ? `The batteries on the Cap d'Erquy, which bears ${bearingWords(world, reckonedOf(world), cape)} from you, command the bay where the service is carried on, and every vessel of ours that comes within it is fired upon. You are to put a party ashore to take the battery on the cape from the land side, and spike its guns, or destroy them if you can.`
        : `A convoy of the enemy has taken shelter in the anchorage of Erquy, under the batteries on the Cap d'Erquy, which bears ${bearingWords(world, reckonedOf(world), cape)} from you. You are to put a party ashore to take the battery on the cape from the land side, and spike its guns, or destroy them if you can, so that it no longer covers the anchorage.`,
      "The battery on the cape has two 24-pounders behind an earth bank, and a furnace for heating shot. The battery above the town has one gun, and a single gun stands on the point with no works round it. Their guns reach about a mile and a half; within two miles they will take the alarm at a ship of war. The enemy keeps a good lookout from the heights, and the signal post on the cape will pass the alarm to every battery of Erquy. Rocks lie off the cape to the north: go in by the west side.",
      `The cove under the cape is a twelve-minute climb to the battery, out of its arc, but the gun above the town bears on it. The strand below the town lies out of every gun's arc, but it is a longer climb, and close under the village of Erquy, where a company of troops is quartered; once the alarm is given they will march. ${service ? "You went up to those guns in March with the Diamond's people, and know the ground, as no other officer in the sloop does. " : ""}${when}`,
      service
        ? "You may make use of such colours as you judge proper. The party will fire a rocket when the battery is carried. Bring them off again: men taken ashore will be questioned, and the service cannot spare them. Send me your letter of what was done. Hereof nor you nor any of you may fail, as you will answer the contrary at your peril. (The level ends when the party is back aboard, or lost.)"
        : "You may make use of such colours as you judge proper. The party will fire a rocket when the battery is carried. Bring them off again, and send me your letter of what was done. Hereof nor you nor any of you may fail, as you will answer the contrary at your peril. (The level ends when the party is back aboard, or lost.)",
    ],
    places: [
      ...world.batteries!.map((b) => ({ id: b.id, name: b.name, x: b.x, y: b.y })),
      // Both landing places, the cove and the strand (J6's UAT: "where is the strand below the town?").
      ...world.shorePlaces!.map((p) => ({ id: p.id, name: p.name, x: p.x, y: p.y })),
    ],
  };
}
