/**
 * The pickup in the pilot's bay (docs/design/the-pilots-channel.md, "The pickup in the same bay"; the user, 2026-12-28: "Then we return, and we simply
 * pick up the four with the cutter"; started by name, `pickup-bay`): HMS Pelican hove to three miles off the bay of the pilot's channel after dark, on the 6th of
 * December 1796 or one of the three nights after it. She stays outside the sands. The cutter goes in by the channel, on the bearing of the friends' light,
 * and fetches the four from the beach.
 *
 * The hours are the tide's. It is neaps: on the 7th the top of the tide barely covers the sands, and the ship herself would have a foot or less under her on the bar. A boat
 * has water in the channel for six or seven hours each night, later by an hour and more from one night to the next, and the light is shown by that and
 * not at eight o'clock, which is the older pickup's hour (landing-level.ts).
 */
import * as Maths from "../core/maths.ts";
import { onTheLine, PILOTS_BAR, PILOTS_LINE, PILOTS_MARKS, PILOTS_ORIGIN, pilotsBay } from "../coast/pilots-bay.ts";
import { tideHeight, tideTurns } from "../coast/coast.ts";
import { compassWords, norm360 } from "../core/angles.ts";
import { aboutTimeWords, tillWords } from "../core/clock.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { countWords } from "../core/words.ts";
import { Rng } from "../core/rng.ts";
import type { CoveNight } from "../exercise/career.ts";
import { boatWater } from "../orders/boat-tide.ts";
import { keepRounds } from "../orders/cove-rounds.ts";
import { knownPoint, reckonedOf } from "../orders/dead-reckoning.ts";
import { bearingWords, type LevelOrders } from "../orders/level-orders.ts";
import { createOfficers } from "../orders/officers.ts";
import { estimateWeatherliness, issueOrder } from "../orders/orders.ts";
import { shipPilot } from "../orders/pilot-aboard.ts";
import { underKeelWords } from "../present/boat-tide-words.ts";
import { createWorld, ours, seedFor, stepWorld, type World } from "../orders/world.ts";
import { ALBATROSS } from "../ship/classes/albatross.ts";
import { probableWaveHeight } from "../weather/beaufort.ts";
import { FALL_TAU, windSea } from "../weather/sea-state.ts";
import { COVE_FETCH, LANDING_START, landingSwell, offshoreHeading, PICKUP_NIGHTS, pickupEpoch, type CoveDay, type PickupNight } from "./landing-level.ts";

/** Out to sea along the channel (deg true): N by W. */
const SEAWARD = norm360(PILOTS_LINE + 180);
const at = (along: number) => { const p = onTheLine(along); return { x: Math.round(p.x), y: Math.round(p.y) }; };
/** Where the boat goes for them: on the channel's own line, where it meets the beach at high water. */
export const PICKUP_BEACH = { id: "cove", name: "the cove", ...at(410), seaward: SEAWARD, lane: { mouth: 410 - PILOTS_BAR.along + 350, beach: 340 } };
/** Their light stands above it on the same line, so that a boat which keeps it S by E is in the channel. */
const LIGHT = at(480);
/** She begins so far off the beach (m), on the line, in thirty fathoms; and so long before their light is due (s). ESTIMATES. */
const OFFING = 3 * NAUTICAL_MILE, BEFORE = 3600;
/** The boat's water is looked for from here on (s after 08:00): four in the afternoon, the light going. */
const FROM = 8 * 3600;
/** What the master may be out by for each hour since he last had the marks by daylight (m), with a stream he half knows; and when that was (s after 08:00). ESTIMATES. */
const OUT_AN_HOUR = 0.15 * NAUTICAL_MILE, LAST_MARKS = 8.25 * 3600;
const WIND = { from: 270, kn: 7 };

/** When their light first shows (s): the first half hour of the clock at which there is water for a boat on the bar. They know that shore, and go by the tide too. */
const lightFrom = (waterFrom: number): number => Math.ceil(waterFrom / 1800) * 1800;

/**
 * The night named, from the career's facts as `pickupLevel` takes them (landing-level.ts), so that the one can stand in the other's place: the week's last
 * wind, who is alive, whether the pilot is aboard; and how many royalists are between decks.
 */
export function pickupBayLevel(seed = 1, night: PickupNight = 6, day: CoveDay = {}, cove: CoveNight = {}, royalists = 0): World {
  const wind = day.wind ?? WIND, start = onTheLine(PICKUP_AT - OFFING);
  const world = createWorld({
    cls: ALBATROSS, name: "Pelican", preset: "topsails", heading: offshoreHeading(wind.from, SEAWARD), speedKn: 3, wind, seed, waveHeight: 0.4,
    weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", wind.kn),
    origin: PILOTS_ORIGIN, coast: pilotsBay(), t: FROM, epoch: pickupEpoch(night),
  });
  const water = boatWater(world, { ...onTheLine(PILOTS_BAR.along), dries: PILOTS_BAR.dries, off: PICKUP_AT - PILOTS_BAR.along }, FROM)!;
  const light = lightFrom(water.from), begin = light - BEFORE, me = ours(world), there = () => { me.ship.x = start.x; me.ship.y = start.y; };
  // Hove to before the level begins, as on the other nights off the cove (landing-level.ts, coveNight).
  there();
  issueOrder(world, { kind: "heave-to" });
  for (let i = 0; i < 1200 && me.order; i++) stepWorld(world);
  there();
  world.t = begin;
  world.sky = undefined;
  world.sea.waveHeight = seaAt(seed, begin, day);
  if (day.wind) world.sea.fetch = COVE_FETCH;
  delete world.reckoned;
  delete world.landWatch;
  sinceDaylight(world, seed);
  world.officers = createOfficers(world);
  world.shorePlaces = [{ ...PICKUP_BEACH }];
  if (cove.pilot) { shipPilot(world); world.pilot!.charted = true; }
  world.shoreParties = [{
    id: "passengers", name: "the passengers", count: cove.nephewKilled ? 3 : 4, kind: "passengers", where: "ashore", place: PICKUP_BEACH.id,
    names: ["the count", ...(cove.nephewKilled ? [] : ["his nephew"]), "the priest", "the young woman"],
  }];
  world.lanterns = [{ id: "friends", name: "the light on the shore", ...LIGHT, height: 16, from: light, flashes: 3, party: "passengers" }];
  world.service = { party: "passengers", place: PICKUP_BEACH.id, how: "take-off", water: { ...water, ship: underHer(world) }, ...(royalists ? { royalists } : {}) };
  world.aims = ["Take the passengers off at the cove, in the cutter, while the tide serves", "Keep the ship outside the sands, and unseen"];
  world.levelOrders = pickupBayOrders(world, { nephewKilled: !!cove.nephewKilled, royalists });
  keepRounds(world, day.rounds);
  return world;
}

/** The beach's distance in from the pool, on the line (m). */
const PICKUP_AT = 410;

/** The night's swell, as the older pickup draws it (`landingSwell`), as it stands when the level begins; and at least what the day's wind raises. */
function seaAt(seed: number, begin: number, day: CoveDay): number {
  const kn = day.wind?.kn ?? WIND.kn, own = probableWaveHeight(WIND.kn), swell = own + (landingSwell(seed + 7919) - own) * Maths.exp(-(begin - LANDING_START) / FALL_TAU);
  return day.wind ? Math.max(swell, windSea(kn, day.wind.from, COVE_FETCH)) : swell;
}

/** He had the spire and the mill by bearing till the light went, and has gone by the log since: out by something, drawn apart from every other chance, and he allows for it. */
function sinceDaylight(world: World, seed: number): void {
  const most = (OUT_AN_HOUR * (world.t - LAST_MARKS)) / 3600, rng = new Rng(seedFor(new Rng(seed), "pickup-bay:reckoning")), off = most * rng.next(), dir = 2 * Math.PI * rng.next();
  knownPoint(world, most, { kind: "daylight" });
  const r = world.reckoned!, s = ours(world).ship;
  r.x = s.x + off * Maths.sin(dir); r.y = s.y + off * Maths.cos(dir);
  r.departure = { t: world.t, x: r.x, y: r.y };
}

/** What she would have under her keel on the bar at the very top of the tide (m): why she is not taken in. */
function underHer(world: World): number {
  const top = tideTurns(world, world.t, 13 * 3600).find((x) => x.kind === "high")!;
  return tideHeight(world, top.t, onTheLine(PILOTS_BAR.along)) - PILOTS_BAR.dries - ALBATROSS.hull.draught;
}

/** The written order, Captain d'Auvergne's, and after it how he stands: the tide, the way in, and who is to be fetched. */
function pickupBayOrders(world: World, who: { nephewKilled: boolean; royalists: number }): LevelOrders {
  const night = new Date(world.epoch!).getUTCDate() as PickupNight, last = PICKUP_NIGHTS.at(-1)!, more = last - night, line = compassWords(PILOTS_LINE);
  const w = world.service!.water!, light = world.lanterns![0]!.from;
  const nights = more === 0 ? "This is the last of the four nights that you were given" : `You may come back tomorrow${more > 1 ? `, and on the ${more === 2 ? "night" : "two nights"} after,` : ""} if it cannot be done tonight${more === 1 ? ", and that is the last of them" : ", and no more"}`;
  return {
    id: "pickup-bay",
    from: "Captain Philippe d'Auvergne, Prince de Bouillon, at Jersey",
    heads: ["The service", "The light, and the boat", "When they are aboard"],
    lines: [
      "Whereas the persons whom you were directed to land upon the coast of Brittany are to be brought away again, you are hereby required and directed to return to the same bay in the night of the 6th of December, and there to take them off from the cove at the head of it, with whatever they bring; and if they cannot be taken off on that night, to come back for them on each of the three nights following, and no more.",
      `You are not to take the Sloop in. The tides will be neaps by then, with little or no water for her on the bar, and none before it is too dark to see the marks; and one boat can bring off all that there are to bring. You will lie without the sands, and send in your cutter by the channel. They will come down to the cove as soon as there is water enough for her, and will show a light there in groups of three flashes. Renouf has shown them where to stand with it: a boat that keeps the light ${line} has the channel under her all the way in. You are to answer with a single light, and not before, and then send her. If no light is shown, or the wrong one, you are not to send in.`,
      "When they are aboard you will stand off, so as to be out of sight of the land by daylight, and make the best of your way to Jersey. Hereof nor you nor any of you may fail, as you will answer the contrary at your peril.",
    ],
    notes: [
      { head: `At ${aboutTimeWords(world.t)}, the ${night}th of December`, text: `It has been dark since five, and the Pelican is hove to under her topsails off the same bay, with the cove bearing ${bearingWords(world, reckonedOf(world), PICKUP_BEACH)}. You ran in at the end of the afternoon to be sure of the place, saw the ruined spire and the mill where you had left them, and stood off again before anybody on the shore could have made you out for certain. ${nights}.` },
      { head: "The master, of the tide", text: `There will be water for the cutter over the bar from ${aboutTimeWords(w.from)} until ${tillWords(w.until)}, and we may look for their light at ${aboutTimeWords(light)}. She must be out over the bar again before the ebb shuts it. The sands themselves will be bare, or have too little on them for a boat to trust to, so she must go in by the channel and come out by it. As to the ship, at the very top of the tide she would have ${underKeelWords(w.ship!)} of water under her on the bar, in the dark.` },
      ...(who.nephewKilled ? [{ head: "Those to be fetched", text: "There are three to fetch, and not four, for the chevalier was killed on the beach on the night that you landed them." }] : []),
      ...(who.royalists ? [{ head: "Those aboard", text: `${countWords(who.royalists).replace(/^./, (x) => x.toUpperCase())} royalists are still in the ship, and are to stay between decks tonight, for a man put on that beach is a man to be fetched off it again.` }] : []),
    ],
    places: [
      { id: PICKUP_BEACH.id, name: PICKUP_BEACH.name, x: PICKUP_BEACH.x, y: PICKUP_BEACH.y },
      ...PILOTS_MARKS.map(({ id, name, x, y }) => ({ id, name, x, y })),
    ],
  };
}
