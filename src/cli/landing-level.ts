/**
 * The landing (docs/design/night-and-boats.md, demo script; act 1 of mission 2, a-particular-service.md): HMS
 * Pelican three miles off a cove at four in the evening, the four passengers aboard, on the night the orders name.
 * Darken ship, stand in, answer the light on the shore, and land them by boat before first light.
 *
 * It is played on the fixture bay (src/coast/fixture-bay.ts): a cove with a sandy beach between rocky points, at
 * Erquy's latitude and longitude, so the sun, the moon and the hour are Erquy's. The night is the dark of the moon,
 * 29 November 1796, or the half moon of 7 December (the career's choice at Jersey, T84). The plan asked for the
 * night beside it whose tide rises at 20:00; Saint-Quay's tide has high water between 18:00 and 20:00 on every
 * night from 25 November to 3 December, so the night named is kept and the tide falls through the landing
 * (night-and-boats.md, "Decided here" 13). Nothing French watches in this phase: the shore party is the only
 * observer ashore.
 */
import { ALBATROSS } from "../ship/classes/albatross.ts";
import { createWorld, ours, stepWorld, type World } from "../orders/world.ts";
import { estimateWeatherliness, issueOrder } from "../orders/orders.ts";
import { createOfficers } from "../orders/officers.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { FIXTURE_ORIGIN, FIXTURE_POINTS, fixtureBay } from "../coast/fixture-bay.ts";
import { periodChart, type ChartSpec } from "../coast/period-chart.ts";
import type { Coast } from "../coast/coast.ts";
/** The nights chosen between at Jersey (T84). */
type Night = "dark" | "half-moon";
import { Rng } from "../core/rng.ts";
import { seedFor } from "../orders/world.ts";
import { FALL_TAU } from "../weather/sea-state.ts";
import { probableWaveHeight } from "../weather/beaufort.ts";
import { bearingWords, type LevelOrders } from "../orders/level-orders.ts";
import { beginReckoning, knownPoint, reckonedOf } from "../orders/dead-reckoning.ts";

const WIND_KN = 7;
/** The ship's clock at the start: 16:00 (s after 08:00), before sunset, so the light is seen to go. */
export const LANDING_START = 8 * 3600;
/** The lantern's first group of flashes: 20:00. */
const LANTERN_FROM = 12 * 3600;
/** Erquy keeps local mean time about ten minutes behind Greenwich: 08:00 there is 08:10 at Greenwich (model 9). */
export const LOCAL_08 = { h: 8, m: 10 };
/** The nights the orders may name: the dark of the moon, and the half moon (the research note). */
const NIGHTS = { dark: { month: 10, day: 29 }, "half-moon": { month: 11, day: 7 } } as const;

export const COVE = { id: "cove", name: "the cove", x: 0, y: -600, seaward: 0 };

/**
 * The places the orders name (T93), the marks a departure may be taken from: the cove, and the two rocky points at
 * its mouth, each at its end, where it meets its reef (the fixture bay's points).
 */
const COVE_PLACES = [
  { id: COVE.id, name: COVE.name, x: COVE.x, y: COVE.y },
  { id: "west-point", name: "the west point", x: FIXTURE_POINTS.west.x, y: FIXTURE_POINTS.west.to },
  { id: "east-point", name: "the east point", x: FIXTURE_POINTS.east.x, y: FIXTURE_POINTS.east.to },
];

/**
 * The swell the night brings (NB18, T89 item 4), drawn by the seed apart from every other chance: the sea at four, such
 * that going down to the wind's own through the evening it is, at eight when the light first shows, between 0.3 and
 * 1.9 m: over a metre and a half (the surf too heavy, she lies off) about one night in six, from 0.6 m (stern-first)
 * about half, lighter on the rest. It goes on going down all night, so a heavy night eases toward midnight.
 */
export function landingSwell(seed: number): number {
  const u = new Rng(seedFor(new Rng(seed), "landing:swell")).next();
  const atEight = 0.3 + 1.6 * u ** 1.5, calm = probableWaveHeight(WIND_KN);
  return calm + (atEight - calm) * Math.exp((LANTERN_FROM - LANDING_START) / FALL_TAU);
}

/** The epoch (Greenwich ms at 08:00 local) of the landing's day: the night named. */
export function landingEpoch(night: "dark" | "half-moon"): number {
  const { month, day } = NIGHTS[night];
  return Date.UTC(1796, month, day, LOCAL_08.h, LOCAL_08.m);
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
  r.x = s.x + nm * NAUTICAL_MILE * Math.sin(dir);
  r.y = s.y + nm * NAUTICAL_MILE * Math.cos(dir);
  r.departure = { t: world.t, x: r.x, y: r.y };
  // What he would say of it: two miles, the most a landfall is out (his estimate, not the error drawn). The landing comes
  // from Jersey; the pickup from a week in the offing, the land lost as she stood off (the agent's UAT, 2026-12-19).
  knownPoint(world, LANDFALL_NM.most * NAUTICAL_MILE, { kind: "land", name: level === "pickup" ? "the land" : "Jersey" });
}

/** The landing level: the night chosen at Jersey if one is given (the career's serviceNight), else the dark of the moon. */
export function landingLevel(seed = 1, night: Night = "dark"): World {
  const world = coveNight(seed, night, 0, landingSwell(seed), "landing");
  world.shoreParties = [{
    id: "passengers", name: "the passengers", count: 4, kind: "passengers", where: "ship",
    names: ["the count", "his nephew", "the priest", "the young woman"],
  }];
  // The passengers' friends, at the head of the cove above the tide, show three flashes from eight.
  world.lanterns = [{ id: "friends", name: "the light on the shore", x: 0, y: -700, height: 12, from: LANTERN_FROM, flashes: 3, party: "passengers" }];
  world.service = { party: "passengers", place: "cove" };
  world.aims = ["Land the passengers at the cove before first light", "Keep the ship unseen"];
  world.levelOrders = landingOrders(world);
  return world;
}

/** The pickup comes on the seventh night after the landing (a-particular-service.md, act 3). */
export const PICKUP_AFTER_DAYS = 7;

/** The cove's day from the career (J6; career-day.ts): the wind (from, deg; kn). Unset, the level's light westerly. */
export interface CoveDay { wind?: { from: number; kn: number } }

/**
 * The pickup (mission-2-joined.md, J5): the same cove on the seventh night after the landing, the passengers ashore
 * and showing their own light from eight, to be taken off by the boat before first light. Its night's swell is its own.
 */
export function pickupLevel(seed = 1, night: Night = "dark", day: CoveDay = {}): World {
  // From the career (J6) the week's last morning's wind, and the sea at least what it raises over the night's swell.
  const wind = day.wind, swell = landingSwell(seed + 7919);
  const world = coveNight(seed, night, PICKUP_AFTER_DAYS, wind ? Math.max(swell, probableWaveHeight(wind.kn)) : swell, "pickup", wind);
  world.shoreParties = [{
    id: "passengers", name: "the passengers", count: 4, kind: "passengers", where: "ashore", place: "cove",
    names: ["the count", "his nephew", "the priest", "the young woman"],
  }];
  world.lanterns = [{ id: "friends", name: "the light on the shore", x: 0, y: -700, height: 12, from: LANTERN_FROM, flashes: 3, party: "passengers" }];
  world.service = { party: "passengers", place: "cove", how: "take-off" };
  world.aims = ["Take the passengers off at the cove before first light", "Keep the ship unseen"];
  world.levelOrders = pickupOrders(world);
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

/** The cove at four in the evening, `days` after the night named, she hove to three miles off with the swell given. */
function coveNight(seed: number, night: Night, days: number, swell: number, level: string, wind: { from: number; kn: number } = { from: 270, kn: WIND_KN }): World {
  const world = createWorld({
    cls: ALBATROSS, name: "Pelican", preset: "topsails", heading: 210, speedKn: 3,
    wind, seed, waveHeight: swell,
    weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", wind.kn),
    origin: FIXTURE_ORIGIN, coast: coveChart(fixtureBay()), t: LANDING_START, epoch: landingEpoch(night) + days * 86_400_000,
  });
  // She lies hove to, three miles off: the master heaves her to before the level begins, as in the first demo.
  // Placed there first (T87): hove to at the world's origin, on the beach, she kept the master's lead going, his
  // casts of four fathoms, and a reckoning begun three miles from where she lay.
  ours(world).ship.x = 0;
  ours(world).ship.y = 3 * NAUTICAL_MILE;
  issueOrder(world, { kind: "heave-to" });
  for (let i = 0; i < 1200 && ours(world).order; i++) stepWorld(world);
  world.t = LANDING_START;
  world.sea.waveHeight = swell;
  world.sky = undefined;
  ours(world).ship.x = 0;
  ours(world).ship.y = 3 * NAUTICAL_MILE;
  delete world.reckoned;
  landfall(world, seed, level);
  delete world.landWatch;
  world.officers = createOfficers(world);
  world.shorePlaces = [{ ...COVE }];
  return world;
}

/**
 * The landing's written orders (tickets.md T93): from Captain d'Auvergne at Jersey, who sends the passengers (the
 * career's mission 2), the cove's bearing worked out from where she starts.
 */
function landingOrders(world: World): LevelOrders {
  const cove = bearingWords(world, reckonedOf(world), COVE);
  return {
    id: "landing",
    from: "Captain Philippe d'Auvergne, Prince de Bouillon, at Jersey",
    lines: [
      `You are to proceed with His Majesty's sloop under your command to the cove on the coast of Brittany that now bears ${cove} of you, and there land the four persons embarked with you, unseen, before first light. The cove lies between two rocky points, the west point the lower, each with a reef running off its end; its beach is sand, and the ground off it sand and shell.`,
      "Their friends will show a light from the head of the cove, in groups of three flashes, from about eight o'clock in the evening. You will answer it with a single light toward the shore, and not before; then send the passengers in by your boat. Until then you will keep your ship darkened.",
      "When they are landed you will stand off, so as to be out of sight of the land by daylight. Hereof nor you nor any of you may fail, as you will answer the contrary at your peril.",
    ],
    places: COVE_PLACES,
  };
}

/** The pickup's written orders (J5): Captain d'Auvergne's again, for the seventh night. */
function pickupOrders(world: World): LevelOrders {
  const cove = bearingWords(world, reckonedOf(world), COVE);
  return {
    id: "pickup",
    from: "Captain Philippe d'Auvergne, Prince de Bouillon, at Jersey",
    lines: [
      `On the seventh night after landing them you are to return to the same cove, which now bears ${cove} of you, and take off the persons you landed, with whatever they bring.`,
      "They will show a light from the head of the cove, in groups of three flashes, from about eight o'clock in the evening. You will answer it with a single light, and not before, and then send your boat. If no light is shown, or the wrong one, you are not to send in.",
      "When they are aboard you will stand off, so as to be out of sight of the land by daylight, and make the best of your way to Jersey. Hereof nor you nor any of you may fail, as you will answer the contrary at your peril.",
    ],
    places: COVE_PLACES,
  };
}
