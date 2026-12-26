/**
 * The landing with a patrol about (docs/design/the-patrol-lugger.md; a prototype, started by name, `landing-patrol`): HMS
 * Pelican at an anchor off the cove at seven in the evening of the 29th of November 1796, the new moon, darkened, her sails
 * furled and the passengers aboard; and an armed lugger that beats along the shore with her lights showing. The landing
 * itself, and the way in to it, are the landing level's; this one is about the ship while her boat is in.
 *
 * The wind is off the land, a light breeze, so that the lugger can lie along the shore both ways (the landing's westerly
 * has her beating one way for hours). The master knows where he is: there is no landfall error, and no cove to find.
 */
import { ALBATROSS } from "../ship/classes/albatross.ts";
import { LUGGER } from "../ship/classes/lugger.ts";
import { addVessel, createWorld, ours, seedFor, stepWorld, type World } from "../orders/world.ts";
import { estimateWeatherliness } from "../orders/orders.ts";
import { createOfficers } from "../orders/officers.ts";
import { comeTo, tackleOf } from "../orders/anchors.ts";
import { showColours } from "../orders/colours.ts";
import { makePatrol } from "../orders/patrol.ts";
import { FIXTURE_ORIGIN, fixtureBay } from "../coast/fixture-bay.ts";
import { periodChart } from "../coast/period-chart.ts";
import { PELICAN_PEOPLE } from "../exercise/career.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { Rng } from "../core/rng.ts";
import { bearingWords, type LevelOrders } from "../orders/level-orders.ts";
import { knownPoint, reckonedOf } from "../orders/dead-reckoning.ts";
import { COVE, COVE_CHART, COVE_FETCH, COVE_PLACES, landingEpoch } from "./landing-level.ts";

/** Seven in the evening (s after 08:00), and how long before it she is brought to her anchor. */
export const PATROL_START = 11 * 3600;
const BEFORE = 2400;
const WIND = { from: 200, kn: 9 };
/** Where she lies: a mile and a furlong off the beach, in some twenty fathoms at this tide. */
export const BERTH = { x: 200, y: 1500 };
/** The friends' light first shows a quarter of an hour after she is anchored. */
const LIGHT_FROM = PATROL_START + 900;
/** The shore outside the cove runs east and west along y = 300; the lugger keeps it. */
const BEAT = { x: 0, y: 300, along: 90, seaward: 0 };
/** She begins so far along the shore, too far for her lights to be seen (nm). */
const BEGINS = [2.8, 4.8] as const;

/** The level; `berth`, for the measure alone, lies her somewhere else. */
export function patrolLevel(seed = 1, berth = BERTH): World {
  const bay = fixtureBay();
  const world = createWorld({
    cls: ALBATROSS, name: "Pelican", preset: "topsails", heading: 250, speedKn: 2, wind: WIND, seed, waveHeight: 0.35,
    weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", WIND.kn),
    origin: FIXTURE_ORIGIN, coast: { ...bay, chart: periodChart(bay, COVE_CHART) }, t: PATROL_START - BEFORE, epoch: landingEpoch(29),
  });
  const me = ours(world);
  world.sea.fetch = COVE_FETCH;
  world.closeSight = true;
  me.ship.x = berth.x;
  me.ship.y = berth.y;
  world.officers.enabled = false;
  for (const a of tackleOf(me)) a.bent = true;
  comeTo(world, me, {});
  while (world.t < PATROL_START - 0.5) stepWorld(world);
  if (!me.crew.moored) throw new Error("the Pelican is not at her anchor");
  // Brought up some cables from where she let go, she and her anchor are put at the berth the orders suppose.
  const dx = berth.x - me.ship.x, dy = berth.y - me.ship.y;
  me.ship.x += dx; me.ship.y += dy;
  for (const a of tackleOf(me)) for (const p of [a.at, a.pencilled, a.buoy, a.dragFrom]) if (p) { p.x += dx; p.y += dy; }
  world.t = PATROL_START;
  delete world.reckoned;
  delete world.landWatch;
  delete world.tideSet;
  delete me.known;
  knownPoint(world, 185, { kind: "fix" }); // the light and the lead have given the master his berth, within a cable
  me.lights = "darkened";
  world.people = PELICAN_PEOPLE.map(({ role, name, short, french }) => ({ role, name, short, ...(role === "surgeon" ? { french: "poor" as const } : french ? { french } : {}) }));
  world.shorePlaces = [{ ...COVE }];
  world.shoreParties = [{ id: "passengers", name: "the passengers", count: 4, kind: "passengers", where: "ship", names: ["the count", "his nephew", "the priest", "the young woman"] }];
  world.lanterns = [{ id: "friends", name: "the light on the shore", x: 0, y: -700, height: 12, from: LIGHT_FROM, flashes: 3, party: "passengers" }];
  world.service = { party: "passengers", place: "cove", surfTold: true };
  world.aims = ["Land the passengers at the cove before first light", "Keep the ship and the boat unseen", "Bring the boat back"];
  const dice = new Rng(seedFor(new Rng(seed), "landing-patrol")), side = dice.next() < 0.5 ? 1 : -1, s = dice.range(BEGINS[0], BEGINS[1]) * NAUTICAL_MILE;
  const lugger = addVessel(world, {
    id: "patrol", cls: LUGGER, name: "Courlis", preset: "reefed lugs", heading: side === 1 ? 270 : 90, speedKn: 3.5,
    x: BEAT.x + side * s, y: BEAT.y + dice.range(0.7, 1.2) * NAUTICAL_MILE, weatherliness: estimateWeatherliness(LUGGER, "plain sail", WIND.kn),
  });
  lugger.nation = "french";
  showColours(lugger, "own");
  makePatrol(world, lugger, BEAT, side);
  world.officers = createOfficers(world);
  world.levelOrders = patrolOrders(world);
  return world;
}

function patrolOrders(world: World): LevelOrders {
  return {
    id: "landing-patrol",
    from: "Captain Philippe d'Auvergne, Prince de Bouillon, at Jersey",
    lines: [
      `You lie with His Majesty's sloop under your command off the cove on the coast of Brittany, which bears ${bearingWords(world, reckonedOf(world), COVE)} of you. You are there to land the four persons embarked with you, and what they carry, before first light. Their friends will show a light from the head of the cove, in groups of three flashes, from a quarter past seven. Answer it with one light, and then send in your boat.`,
      "An armed lugger keeps that shore by night, of eight guns and some fifty men. She beats along it from a half mile off to a mile and more, at no hours that anyone has been able to find a rule for, and now and then looks into the cove. She carries two lights, one over the other, that their own batteries may know her; when she hunts she puts them out. She will have a private signal for the night, and you have not the answer to it.",
      "Your boat has this code with you: three lights shown toward the shore, danger, lie close; one light, come off. The boat will look for you where she left you.",
      "If the coast is roused the friends will go up from the beach, and soldiers can be down on it in something over half an hour. You are not there to fight the lugger. Bring off your boat, and be out of sight of the land by daylight. Hereof nor you nor any of you may fail, as you will answer the contrary at your peril.",
    ],
    places: COVE_PLACES,
  };
}
