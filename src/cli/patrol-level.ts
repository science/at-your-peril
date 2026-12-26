/**
 * The landing with a patrol about (docs/design/the-patrol-lugger.md; a prototype, started by name, `landing-patrol`): HMS
 * Pelican hove to three miles off the shore at half past five in the evening of the 29th of November 1796, the new moon, the light
 * going, darkened, the passengers aboard; and an armed lugger that beats along the shore with her lights showing. Where the
 * ship lies while her boat is in is the captain's to choose, of three berths, each with its own costs. The master knows
 * where he is: there is no landfall error, and no cove to find.
 *
 * The night's wind and sky are drawn by the seed: the season's wind by the week's own rule (src/exercise/week.ts), but
 * with the nights kept on which it blows on to the shore, which the week leaves out; and the sky clear or covered.
 * `patrolAtAnchor` is the first form of it, at an anchor at seven in a light wind off the land, for the tests.
 */
import { SURF_RUN } from "../orders/landing.ts";
import { ALBATROSS } from "../ship/classes/albatross.ts";
import { LUGGER } from "../ship/classes/lugger.ts";
import { addVessel, createWorld, ours, seedFor, stepWorld, type World } from "../orders/world.ts";
import { estimateWeatherliness, issueOrder } from "../orders/orders.ts";
import { createOfficers } from "../orders/officers.ts";
import { comeTo, tackleOf } from "../orders/anchors.ts";
import type { Berth } from "../orders/patrol-counsel.ts";
import { MEAN_FROM, TWO_POINTS } from "../exercise/week.ts";
import { forceToKnots } from "../weather/beaufort.ts";
import { windSea } from "../weather/sea-state.ts";
import { norm360 } from "../core/angles.ts";
import { shipPilot } from "../orders/pilot-aboard.ts";
import { showColours } from "../orders/colours.ts";
import { makePatrol } from "../orders/patrol.ts";
import { FIXTURE_ORIGIN, FIXTURE_POINTS, fixtureBay } from "../coast/fixture-bay.ts";
import { periodChart } from "../coast/period-chart.ts";
import { PELICAN_PEOPLE } from "../exercise/career.ts";
import { NAUTICAL_MILE, toKnots } from "../core/units.ts";
import { Rng } from "../core/rng.ts";
import { bearingWords, type LevelOrders } from "../orders/level-orders.ts";
import { knownPoint, reckonedOf } from "../orders/dead-reckoning.ts";
import { COVE, COVE_CHART, COVE_FETCH, COVE_PLACES, landingEpoch } from "./landing-level.ts";

/** Half past five in the evening (s after 08:00), the last of the light: from the shore a ship under sail shows at a mile by then. */
export const PATROL_START = 9.5 * 3600;
/**
 * Where she is hove to then: three miles off the shore; and to the westward, up the flood, which sets a knot and a half to the
 * eastward till near seven, and to windward too when the wind is in the west: where a captain would put her who meant to run in.
 */
const OFFING = { west: { x: -3300, y: 5900 }, east: { x: -1000, y: 5900 } };
/** The friends' light first shows at a quarter to seven, it being quite dark by six; and again at two if the coast was roused. */
const LIGHT_FROM = 10.75 * 3600, SECOND = 18 * 3600;
/** The first form of the level: at an anchor at seven, the light a quarter of an hour after. */
export const AT_ANCHOR = 11 * 3600;
const BEFORE = 2400;
const WIND = { from: 200, kn: 9 };
/**
 * The berths the orders give her. The middle one is the first form's, a mile and a furlong off the beach; the inner a third of
 * a mile nearer; the outer beyond the lugger's furthest offing by more than a dark ship is seen, and within sight of the
 * lantern (2.5 miles from the head of the cove).
 */
export const BERTHS: readonly Berth[] = [
  { id: "outer-berth", name: "the outer berth", x: 0, y: 3600 },
  { id: "middle-berth", name: "the middle berth", x: 200, y: 1500 },
  { id: "inner-berth", name: "the inner berth", x: 100, y: 850 },
];
/** The parish's watch-house, at the end of the east point (25 m high): the point commands the most water. ESTIMATE of where such a post would stand. */
const HOUSE = { name: "the watch-house on the east point", x: FIXTURE_POINTS.east.x, y: FIXTURE_POINTS.east.to, eye: 20 };
/** The shore outside the cove runs east and west along y = 300; the lugger keeps it. */
const BEAT = { x: 0, y: 300, along: 90, seaward: 0 };
/** She begins so far along the shore, too far for her lights to be seen (nm). */
const BEGINS = [2.8, 4.8] as const;
/** One night in two is overcast. ESTIMATE: no count of clear nights on this coast was found. */
const OVERCAST_NIGHTS = 1 / 2;

export interface PatrolNightDrawn { wind: { from: number; kn: number }; overcast: boolean }

/** The night by its seed: the season's wind within two points, one night in four round a quarter; force 2 to 4, for in more no captain would have been sent in; the sky. */
export function drawPatrolNight(seed: number): PatrolNightDrawn {
  const dice = new Rng(seedFor(new Rng(seed), "landing-patrol:night"));
  const quarter = dice.chance(0.25, "the wind round a quarter") ? (dice.next() < 0.5 ? -90 : 90) : 0;
  const from = Math.round(norm360(MEAN_FROM + dice.range(-TWO_POINTS, TWO_POINTS) + quarter));
  return { wind: { from, kn: forceToKnots(2 + Math.floor(dice.next() * 3)) }, overcast: dice.next() < OVERCAST_NIGHTS };
}

/** The level: dusk, the ship hove to in the offing, and the captain to choose where she lies. */
export function patrolLevel(seed = 1, night: PatrolNightDrawn = drawPatrolNight(seed)): World {
  const world = nightWorld(seed, night.wind, PATROL_START - 600, windSea(night.wind.kn, night.wind.from, COVE_FETCH)), me = ours(world), off = night.wind.from > 180 ? OFFING.west : OFFING.east;
  if (night.overcast) world.overcast = true;
  Object.assign(me.ship, off);
  issueOrder(world, { kind: "heave-to" });
  while (world.t < PATROL_START - 0.5) stepWorld(world);
  Object.assign(me.ship, off);
  world.t = PATROL_START;
  settleNight(world, seed, LIGHT_FROM);
  if (world.sea.waveHeight < SURF_RUN) world.service!.surfTold = true; // no surf on the beach to speak of
  shipPilot(world); // for a night in a berth close under the land they would send one: he has the streams by heart
  Object.assign(world.patrol!, { berths: BERTHS.map((b) => ({ ...b })), house: { ...HOUSE }, second: SECOND });
  world.levelOrders = patrolOrders(world, [...COVE_PLACES, ...BERTHS.map((b) => ({ ...b, anchor: true }))]);
  return world;
}

/** The night's first form: at an anchor at seven, dark and furled, at `berth`, a light wind off the land and the stars out. */
export function patrolAtAnchor(seed = 1, berth: { x: number; y: number } = BERTHS[1]!): World {
  const world = coveAtAnchor(seed, berth);
  world.t = AT_ANCHOR;
  settleNight(world, seed, AT_ANCHOR + 900);
  world.service!.surfTold = true;
  world.levelOrders = patrolOrders(world, COVE_PLACES);
  return world;
}

/** The Pelican at an anchor at `berth`, dark and furled, just before seven, with nobody told of anything yet. */
export function coveAtAnchor(seed: number, berth: { x: number; y: number }, on: { epoch?: number; at: number } = { at: AT_ANCHOR }): World {
  const world = nightWorld(seed, WIND, on.at - BEFORE, 0.35, on.epoch), me = ours(world);
  me.ship.x = berth.x;
  me.ship.y = berth.y;
  comeTo(world, me, {});
  while (world.t < on.at - 0.5) stepWorld(world);
  if (!me.crew.moored) throw new Error("the Pelican is not at her anchor");
  // Brought up some cables from where she let go, she and her anchor are put at the berth the orders suppose.
  const dx = berth.x - me.ship.x, dy = berth.y - me.ship.y;
  me.ship.x += dx; me.ship.y += dy;
  for (const a of tackleOf(me)) for (const p of [a.at, a.pencilled, a.buoy, a.dragFrom]) if (p) { p.x += dx; p.y += dy; }
  return world;
}

/** The bay, the Pelican in it under topsails with her cables bent, and nobody told of anything yet. */
export function nightWorld(seed: number, wind: { from: number; kn: number }, t: number, waveHeight: number, epoch = landingEpoch(29)): World {
  const bay = fixtureBay();
  const world = createWorld({
    cls: ALBATROSS, name: "Pelican", preset: "topsails", heading: 250, speedKn: 2, wind, seed, waveHeight,
    weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", wind.kn),
    origin: FIXTURE_ORIGIN, coast: { ...bay, chart: periodChart(bay, COVE_CHART) }, t, epoch,
  });
  world.sea.fetch = COVE_FETCH;
  world.closeSight = true;
  world.officers.enabled = false;
  for (const a of tackleOf(ours(world))) a.bent = true;
  return world;
}

/** The people, the friends' light, the service and the lugger, with the master sure of his place: the night begins. */
function settleNight(world: World, seed: number, lightFrom: number): void {
  settlePeople(world, lightFrom);
  const kn = toKnots(world.wind.meanSpeed);
  const dice = new Rng(seedFor(new Rng(seed), "landing-patrol")), side = dice.next() < 0.5 ? 1 : -1, s = dice.range(BEGINS[0], BEGINS[1]) * NAUTICAL_MILE;
  const lugger = addVessel(world, {
    id: "patrol", cls: LUGGER, name: "Courlis", preset: "reefed lugs", heading: side === 1 ? 270 : 90, speedKn: 3.5,
    x: BEAT.x + side * s, y: BEAT.y + dice.range(0.7, 1.2) * NAUTICAL_MILE, weatherliness: estimateWeatherliness(LUGGER, "plain sail", kn),
  });
  lugger.nation = "french";
  showColours(lugger, "own");
  makePatrol(world, lugger, BEAT, side);
  world.officers = createOfficers(world);
}

/** The people, the friends' light and the service, with the master sure of his place. */
export function settlePeople(world: World, lightFrom: number): void {
  const me = ours(world);
  delete world.reckoned;
  delete world.landWatch;
  delete world.tideSet;
  delete world.sky;
  delete me.known;
  knownPoint(world, 185, { kind: "fix" }); // the last of the light and the lead have given the master his place, within a cable
  me.lights = "darkened";
  world.people = PELICAN_PEOPLE.map(({ role, name, short, french }) => ({ role, name, short, ...(role === "surgeon" ? { french: "poor" as const } : french ? { french } : {}) }));
  world.shorePlaces = [{ ...COVE }];
  world.shoreParties = [{ id: "passengers", name: "the passengers", count: 4, kind: "passengers", where: "ship", names: ["the count", "his nephew", "the priest", "the young woman"] }];
  world.lanterns = [{ id: "friends", name: "the light on the shore", x: 0, y: -700, height: 12, from: lightFrom, flashes: 3, party: "passengers" }];
  world.service = { party: "passengers", place: "cove" };
  world.aims = ["Land the passengers at the cove before first light", "Keep the ship and the boat unseen", "Bring the boat back"];
}

function patrolOrders(world: World, places: LevelOrders["places"]): LevelOrders {
  const dusk = !!world.patrol!.berths, cove = bearingWords(world, reckonedOf(world), COVE);
  return {
    id: "landing-patrol",
    from: "Captain Philippe d'Auvergne, Prince de Bouillon, at Jersey",
    heads: ["The service", ...(dusk ? ["Where you may lie"] : []), "The lugger", "Signals to the boat", "If the coast is roused"],
    lines: [
      `You are off the coast of Brittany with His Majesty's sloop under your command, and the cove bears ${cove} of you. You are there to land the four persons embarked with you, and what they carry, before first light. Their friends will show a light from the head of the cove, in groups of three flashes, from ${dusk ? "a quarter to seven" : "a quarter past seven"}. Answer it with one light, and then send in your boat.`,
      ...(dusk ? ["Where you lie while the boat is in is left to you. The pilots of the island give three berths, all of them good holding, in sand or mud: the outer, a mile and three quarters off the shore; the middle, something over half a mile; and the inner, close under the points. A pilot is with you who has the streams of that shore by heart. The parish keeps a watch-house at the end of the east point, with a man out of doors to look to sea. He cannot look into the cove."] : []),
      "An armed lugger keeps that shore by night, of eight guns and some fifty men. She beats along it from a half mile off to a mile and more, at no hours that anyone has been able to find a rule for, and now and then looks into the cove. She carries two lights, one over the other, that their own batteries may know her; when she hunts she puts them out. She will have a private signal for the night, and you have not the answer to it.",
      "Your boat has this code with you: three lights shown toward the shore, danger, lie close; one light, come off. The boat will look for you where she left you.",
      `If the coast is roused the friends will go up from the beach, and soldiers can be down on it in something over half an hour.${dusk ? " They have agreed, if that should happen before the passengers are landed, to come down again at two in the morning and show their light once more, provided the beach is quiet. They cannot answer for its being so." : ""} You are not there to fight the lugger. Bring off your boat, and be out of sight of the land by daylight. Hereof nor you nor any of you may fail, as you will answer the contrary at your peril.`,
    ],
    places,
  };
}
