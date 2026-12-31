/**
 * The landing (docs/design/night-and-boats.md, demo script; act 1 of mission 2, a-particular-service.md): HMS
 * Pelican three miles off a cove at four in the evening, the four passengers aboard, on the night the orders name.
 * Darken ship, stand in, answer the light on the shore, and land them by boat before first light.
 *
 * It is played on the fixture bay (src/coast/fixture-bay.ts): a cove with a sandy beach between rocky points, at
 * Erquy's latitude and longitude, so the sun, the moon and the hour are Erquy's. The night is the 28th or the 29th of
 * November 1796, the new moon, each with its own designed wind and sea (T170, `LANDING_NIGHTS`). The plan asked for the
 * night beside it whose tide rises at 20:00; Saint-Quay's tide has high water between 18:00 and 20:00 on every
 * night from 25 November to 3 December, so the night named is kept and the tide falls through the landing
 * (night-and-boats.md, "Decided here" 13). Nothing French watches in this phase: the shore party is the only
 * observer ashore.
 */
import * as Maths from "../core/maths.ts";
import { shipPilot } from "../orders/pilot-aboard.ts";
import type { CoveNight } from "../exercise/career.ts";
import { ALBATROSS } from "../ship/classes/albatross.ts";
import { createWorld, ours, stepWorld, type World } from "../orders/world.ts";
import { estimateWeatherliness, issueOrder } from "../orders/orders.ts";
import { createOfficers } from "../orders/officers.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { eveningHour } from "../core/clock.ts";
import { norm180, norm360 } from "../core/angles.ts";
import { FIXTURE_ORIGIN, FIXTURE_POINTS, fixtureBay } from "../coast/fixture-bay.ts";
import { periodChart, type ChartSpec } from "../coast/period-chart.ts";
import type { Coast } from "../coast/coast.ts";
import { Rng } from "../core/rng.ts";
import { seedFor } from "../orders/world.ts";
import { FALL_TAU, windSea, type FetchSector } from "../weather/sea-state.ts";
import { probableWaveHeight } from "../weather/beaufort.ts";
import { keepRounds, type RoundsKept } from "../orders/cove-rounds.ts";
import { ROUSED, UNEASY } from "../orders/cove-watch.ts";
import { bearingWords, type LevelOrders } from "../orders/level-orders.ts";
import { beginReckoning, knownPoint, reckonedOf } from "../orders/dead-reckoning.ts";

const WIND_KN = 7;

/**
 * The landing's nights (T170, the user's decisions; docs/design/the-jersey-nights.md): the 28th, the 29th and the 30th of
 * November 1796, the friends ashore at the cove on each. Designed, not drawn, and all the same: feasible, not calm: three tries, and
 * none better than another (the user, 2026-12-26). Until 2026-12-26 the 28th was too rough for the boat (`ROUGH`); the user: "we can toss
 * out the 'too rough in the first night' part of the game - it's hard enough with the navigation".
 */
export type LandingNight = 28 | 29 | 30;
type NightWeather = { wind: { from: number; kn: number }; atEight: number; capsize?: number };
const FEASIBLE: NightWeather = { wind: { from: 270, kn: WIND_KN }, atEight: 0.7 };
export const LANDING_NIGHTS: Record<LandingNight, NightWeather> = { 28: FEASIBLE, 29: FEASIBLE, 30: FEASIBLE };
/** A night too rough for the boat: a surf near the most she runs through, in which a broach capsizes her (`capsize`, the chance of it). No career has it. */
const ROUGH: NightWeather = { wind: { from: 292, kn: 16 }, atEight: 1.4, capsize: 0.7 };
/** A night as older saves and command logs name it (T84's "dark" or "half-moon"): the 29th, the one night then played. */
export function landingNightOf(n: unknown): LandingNight {
  return n === 28 || n === 30 ? n : 29;
}
/** The ship's clock at the start: 16:00 (s after 08:00), before sunset, so the light is seen to go. */
export const LANDING_START = 8 * 3600;
/** When the boat goes in (T170, the council): on the flood near high water, from four (as before), or in the middle watch, from eleven. */
export type LandingHour = "flood" | "middle-watch";
const HOUR_START: Record<LandingHour, number> = { flood: LANDING_START, "middle-watch": 15 * 3600 };
/** Eight in the evening: the hour a night's sea is named at (`atEight`), and the pickup's light first shows. */
const EIGHT = 12 * 3600;
/** The landing's light first shows at dusk, half past five, on every night, and once answered they wait for the boat until an hour before daylight (T219, the user): their friends agreed to it weeks ago, and nobody can send them word of another hour. */
const LANDING_LIGHT = 9.5 * 3600;
/** Nine in the evening: with no light from us by then the friends go home till the next night (the user, 2026-12-26). */
export const FRIENDS_LEAVE = 13 * 3600;
/** Erquy keeps local mean time about ten minutes behind Greenwich: 08:00 there is 08:10 at Greenwich (model 9). */
export const LOCAL_08 = { h: 8, m: 10 };

export const COVE = { id: "cove", name: "the cove", x: 0, y: -600, seaward: 0 };

/**
 * The heading of the tack she lies on in the offing to keep the sea (T178 part 1; T141): hove to at six points she
 * forereaches a knot or more, so she lies with her head the nearer to seaward (`seaward`, deg), about six points from
 * the wind (`windFrom`, deg).
 */
export function offshoreHeading(windFrom: number, seaward: number): number {
  const off = 70, a = norm360(windFrom + off), b = norm360(windFrom - off);
  return Math.abs(norm180(a - seaward)) <= Math.abs(norm180(b - seaward)) ? a : b;
}

/**
 * The places the orders name (T93), the marks a departure may be taken from: the cove, and the two rocky points at
 * its mouth, each at its end, where it meets its reef (the fixture bay's points).
 */
export const COVE_PLACES = [
  { id: COVE.id, name: COVE.name, x: COVE.x, y: COVE.y },
  { id: "west-point", name: "the west point", x: FIXTURE_POINTS.west.x, y: FIXTURE_POINTS.west.to },
  { id: "east-point", name: "the east point", x: FIXTURE_POINTS.east.x, y: FIXTURE_POINTS.east.to },
];

/**
 * The pickup's swell (NB18, T89 item 4; the landing's nights are designed since T170), drawn by the seed apart from every other chance: the sea at four, such
 * that going down to the wind's own through the evening it is, at eight when the light first shows, between 0.3 and
 * 1.9 m: over a metre and a half (the surf too heavy, she lies off) about one night in six, from 0.6 m (stern-first)
 * about half, lighter on the rest. It goes on going down all night, so a heavy night eases toward midnight.
 */
export function landingSwell(seed: number): number {
  const u = new Rng(seedFor(new Rng(seed), "landing:swell")).next();
  const atEight = 0.3 + 1.6 * Maths.pow(u, 1.5), calm = probableWaveHeight(WIND_KN);
  return calm + (atEight - calm) * Maths.exp((EIGHT - LANDING_START) / FALL_TAU);
}

/** The epoch (Greenwich ms at 08:00 local) of the landing's day: the night named, in November 1796. */
export function landingEpoch(night: LandingNight): number {
  return Date.UTC(1796, 10, night, LOCAL_08.h, LOCAL_08.m);
}

/** The sea at four that is `atEight` at eight, going toward the wind's own (`kn`) as the evening goes. */
function swellFor(atEight: number, kn: number): number {
  const own = probableWaveHeight(kn);
  return own + (atEight - own) * Maths.exp((EIGHT - LANDING_START) / FALL_TAU);
}

/** The master's landfall error (the user's E2, 2026-12-17): at least this far out, and at most (nm). */
const LANDFALL_NM = { least: 1, most: 2 };

/**
 * The landfall error (night-and-boats.md, "The user's decisions on the landing", 2): she has made the coast by her
 * reckoning from Jersey, and the master's reckoning starts a mile or two out, at a bearing the seed draws apart from
 * every other chance. The cove is the captain's to find by the lead, the chart and what he sees.
 */
function landfall(world: World, seed: number, level: string): void {
  const rng = new Rng(seedFor(new Rng(seed), `${level}:landfall`));
  const nm = LANDFALL_NM.least + (LANDFALL_NM.most - LANDFALL_NM.least) * rng.next(), dir = 2 * Math.PI * rng.next();
  beginReckoning(world);
  const r = world.reckoned!, s = ours(world).ship;
  r.x = s.x + nm * NAUTICAL_MILE * Maths.sin(dir);
  r.y = s.y + nm * NAUTICAL_MILE * Maths.cos(dir);
  r.departure = { t: world.t, x: r.x, y: r.y };
  // What he would say of it: two miles, the most a landfall is out (his estimate, not the error drawn). The landing comes
  // from Jersey; the pickup from a week in the offing, the land lost as she stood off (the agent's UAT, 2026-12-19).
  knownPoint(world, LANDFALL_NM.most * NAUTICAL_MILE, { kind: "land", name: level === "pickup" ? "the land" : "Jersey" });
}

/**
 * The landing level on the night named (T170): the 29th, the new moon, unless the 28th is named; begun at four for the
 * flood near high water, or at eleven for the middle watch, as the captain chose in the council.
 */
export function landingLevel(seed = 1, night: LandingNight = 29, hour: LandingHour = "flood", cove: CoveNight = {}): World {
  const n = cove.rough ? ROUGH : LANDING_NIGHTS[night];
  const world = coveNight(seed, landingEpoch(night), swellFor(n.atEight, n.wind.kn), "landing", n.wind, HOUR_START[hour], cove.pilot);
  world.shoreParties = [{
    id: "passengers", name: "the passengers", count: 4, kind: "passengers", where: "ship",
    names: ["the count", "his nephew", "the priest", "the young woman"],
  }];
  // The passengers' friends, at the head of the cove above the tide, show three flashes from dusk.
  world.lanterns = [{ id: "friends", name: "the light on the shore", x: 0, y: -700, height: 12, from: LANDING_LIGHT, ...(hour === "flood" ? { until: FRIENDS_LEAVE } : { looked: HOUR_START[hour], expecting: true as const }), flashes: 3, party: "passengers" }];
  world.service = { party: "passengers", place: "cove", ...(n.capsize !== undefined ? { capsize: n.capsize } : {}), ...(cove.watched ? { watched: true as const } : {}) };
  if (cove.again) {
    // The second night and the third (a playtest, 2026-12-26: "No fix since we lost Jersey", and the pilot's chart told over, on both).
    const by = world.reckoned?.doubt?.by;
    if (by?.kind === "land") by.name = "the land";
    if (world.pilot) world.pilot.charted = true;
  }
  world.aims = ["Land the passengers at the cove before first light", "Keep the ship unseen"];
  world.levelOrders = landingOrders(world);
  return world;
}

/**
 * The pickup's nights (T170): the 6th of December 1796, a day before the half moon, and the three after it if the
 * passengers are not taken off; their light is shown from eight each night.
 */
export type PickupNight = 6 | 7 | 8 | 9;
export const PICKUP_NIGHTS: readonly PickupNight[] = [6, 7, 8, 9];
const LAST_PICKUP_NIGHT = 9;
/** The epoch (Greenwich ms at 08:00 local) of a pickup night's day, in December 1796. */
/** A pickup night as a command log or a save names it: older ones ("dark", "half-moon", none) the 6th. */
export function pickupNightOf(n: unknown): PickupNight {
  return n === 7 || n === 8 || n === 9 ? n : 6;
}
export function pickupEpoch(night: PickupNight): number {
  return Date.UTC(1796, 11, night, LOCAL_08.h, LOCAL_08.m);
}

/** The cove's day from the career (J6; career-day.ts): the wind (from, deg; kn). Unset, the level's light westerly. */
export interface CoveDay { wind?: { from: number; kn: number }; /** Erquy's alarm as the week ends, 0 to 1 (week-attention.ts): read by the prototype `pickup-watched` alone. */ attention?: number; /** The coast has been stirred up, and rounds are kept at the cove (cove-rounds.ts). */ rounds?: RoundsKept }

/** The pickup by itself on a coast stirred up, from the command line: `--alarmed` for one that saw her on the sand, `--attention 0.4` for one with soldiers about (0.5 and more, quartered there). */
export function roundsFor(level: string, a: { alarmed?: boolean; attention?: number }): RoundsKept | undefined {
  if (level !== "pickup" && level !== "pickup-bay") return undefined;
  const about = a.attention ?? 0, why = a.alarmed ? "seen" : about >= UNEASY ? "soldiers" : null;
  return why ? { why, ...(about >= ROUSED ? { many: true } : {}) } : undefined;
}

/**
 * The open water off the cove by where the wind blows from (nautical miles; read off the chart of the bay of Saint-Brieuc
 * about Erquy, ESTIMATES): the land close under a southerly, the bay's fifteen miles to the Saint-Quay shore for a
 * westerly, eight to Cape Frehel for an easterly; from the west-north-west round to the north-east, the open Channel.
 */
export const COVE_FETCH: readonly FetchSector[] = [{ from: 75, to: 120, nm: 8 }, { from: 120, to: 235, nm: 3 }, { from: 235, to: 292.5, nm: 16 }];

/**
 * The pickup (mission-2-joined.md, J5; T170): the same cove on the 6th of December or a night after it, the passengers ashore
 * and showing their own light from eight, to be taken off by the boat before first light. Its night's swell is its own.
 */
export function pickupLevel(seed = 1, night: PickupNight = 6, day: CoveDay = {}, cove: CoveNight = {}): World {
  // From the career (J6) the week's last morning's wind, and the sea at least what it raises over the night's swell.
  const wind = day.wind, swell = landingSwell(seed + 7919);
  const world = coveNight(seed, pickupEpoch(night), wind ? Math.max(swell, windSea(wind.kn, wind.from, COVE_FETCH)) : swell, "pickup", wind, LANDING_START, cove.pilot);
  if (wind) world.sea.fetch = COVE_FETCH;
  world.shoreParties = [{
    id: "passengers", name: "the passengers", count: cove.nephewKilled ? 3 : 4, kind: "passengers", where: "ashore", place: "cove",
    names: ["the count", ...(cove.nephewKilled ? [] : ["his nephew"]), "the priest", "the young woman"],
  }];
  world.lanterns = [{ id: "friends", name: "the light on the shore", x: 0, y: -700, height: 12, from: EIGHT, flashes: 3, party: "passengers" }];
  world.service = { party: "passengers", place: "cove", how: "take-off" };
  if (world.pilot) world.pilot.charted = true; // he told him of it on the night of the landing
  world.aims = ["Take the passengers off at the cove before first light", "Keep the ship unseen"];
  world.levelOrders = pickupOrders(world);
  keepRounds(world, day.rounds);
  return world;
}

const CABLE_M = NAUTICAL_MILE / 10;

/**
 * The captain's chart of the bay for the landing and the pickup (the landing at the chart; 21's ChartSpec): a period
 * survey in blocks of a hundred metres, laid down on the sheet some sixty metres out, sounded every four cables in
 * the offing and every two over the cove's approaches, where ships went in. The anchorage and the raid keep the bay's
 * own soundings (Decided here in night-and-boats.md).
 */
export const COVE_CHART: ChartSpec = {
  block: 4,
  sheet: { dx: 40, dy: -45, rot: 0 },
  soundings: { every: 4 * CABLE_M, closer: [{ x: 0, y: 600, radius: 3000, every: 2 * CABLE_M }] },
};

function coveChart(bay: Coast): Coast {
  return { ...bay, chart: periodChart(bay, COVE_CHART) };
}

/** The cove at four in the evening (or at `start`) of the day `epoch` names, she hove to three miles off with the swell given. */
function coveNight(seed: number, epoch: number, swell: number, level: string, wind: { from: number; kn: number } = { from: 270, kn: WIND_KN }, start = LANDING_START, pilot?: true): World {
  const world = createWorld({
    // In the offing on the offshore tack (T178 part 1): hove to on the other she forereached onto the beach.
    cls: ALBATROSS, name: "Pelican", preset: "topsails", heading: offshoreHeading(wind.from, COVE.seaward), speedKn: 3,
    wind, seed, waveHeight: swell,
    weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", wind.kn),
    origin: FIXTURE_ORIGIN, coast: coveChart(fixtureBay()), t: start, epoch,
  });
  // She lies hove to, three miles off: the master heaves her to before the level begins, as in the first demo.
  // Placed there first (T87): hove to at the world's origin, on the beach, she kept the master's lead going, his
  // casts of four fathoms, and a reckoning begun three miles from where she lay.
  ours(world).ship.x = 0;
  ours(world).ship.y = 3 * NAUTICAL_MILE;
  issueOrder(world, { kind: "heave-to" });
  for (let i = 0; i < 1200 && ours(world).order; i++) stepWorld(world);
  world.t = start;
  world.sea.waveHeight = swell;
  world.sky = undefined;
  ours(world).ship.x = 0;
  ours(world).ship.y = 3 * NAUTICAL_MILE;
  delete world.reckoned;
  landfall(world, seed, level);
  delete world.landWatch;
  world.officers = createOfficers(world);
  world.shorePlaces = [{ ...COVE }];
  if (pilot) shipPilot(world); // before the orders are written, which give the cove's bearing by the reckoning (T219)
  return world;
}

/**
 * The landing's written orders (tickets.md T93): from Captain d'Auvergne at Jersey, who sends the passengers (the
 * career's mission 2), the cove's bearing worked out from where she starts.
 */
function landingOrders(world: World): LevelOrders {
  const cove = bearingWords(world, reckonedOf(world), COVE), light = eveningHour(world.lanterns![0]!.from);
  return {
    id: "landing",
    from: "Captain Philippe d'Auvergne, Prince de Bouillon, at Jersey",
    heads: ["The service", "The light, and the boat", "When they are landed"],
    lines: [
      `You are to proceed with His Majesty's sloop under your command to the cove on the coast of Brittany that now bears ${cove} of you, and there land the four persons embarked with you, and the gold they carry to our friends, unseen, before first light. The cove lies between two rocky points, the west point the lower, each with a reef running off its end; its beach is sand, and the ground off it sand and shell.`,
      `Their friends will come down to the cove on the nights of the 28th, the 29th and the 30th of November; this is the night of the ${new Date(world.epoch!).getUTCDate()}th. They will show a light from the head of the cove, in groups of three flashes, from about ${light.hour} ${light.part}. If they have had no light from you by nine o'clock they will go home, and come down again the next night. You will answer theirs with a single light toward the shore, and not before; then send the passengers in by your boat, on that signal and no other. Once you have answered they will wait for her until an hour before daylight: if you find that you cannot send her you will show two lights, and they will go home and look for you on the next night. You may land them on any of the three. Until then you will keep your ship darkened.`,
      "When they are landed you will stand off, so as to be out of sight of the land by daylight. Hereof nor you nor any of you may fail, as you will answer the contrary at your peril.",
    ],
    places: COVE_PLACES,
  };
}

/** The pickup's written orders (J5; T170): Captain d'Auvergne's again, from the 6th of December to the 9th. */
function pickupOrders(world: World): LevelOrders {
  const cove = bearingWords(world, reckonedOf(world), COVE);
  const night = new Date(world.epoch!).getUTCDate(), more = LAST_PICKUP_NIGHT - night;
  const wait = more > 0 ? ` If they do not come down tonight, you are to come back on the ${more === 1 ? "next night" : `${more === 2 ? "two" : "three"} nights following`}, and no more.` : " This is the last night you are to wait for them.";
  return {
    id: "pickup",
    from: "Captain Philippe d'Auvergne, Prince de Bouillon, at Jersey",
    heads: ["The service", "The light, and the boat", "When they are aboard"],
    lines: [
      `On the night of the ${night}th of December, a day before the half moon, you are to return to the same cove, which now bears ${cove} of you, and take off the persons embarked with you and landed there, with whatever they bring.${wait}`,
      "They will show a light from the head of the cove, in groups of three flashes, from about eight o'clock in the evening. You will answer it with a single light, and not before, and then send your boat. If no light is shown, or the wrong one, you are not to send in.",
      "When they are aboard you will stand off, so as to be out of sight of the land by daylight, and make the best of your way to Jersey. Hereof nor you nor any of you may fail, as you will answer the contrary at your peril.",
    ],
    places: COVE_PLACES,
  };
}
