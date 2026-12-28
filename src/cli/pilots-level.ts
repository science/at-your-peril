/**
 * The pilot's channel (docs/design/the-pilots-channel.md, PC2; the user's idea, 2026-12-26; started by name,
 * `pilots-channel`): HMS Pelican under topsails two miles and a half off a bay whose head dries, at twenty past three in the afternoon
 * of the 29th of November 1796, a light westerly, with the passengers and a Jersey pilot aboard. A channel that is on no chart
 * goes in through the sands to a pool a quarter of a mile from the beach. The captain takes her into it by marks on the land
 * before the light goes, lands his passengers at the top of the tide, and has her out again before the ebb leaves her there.
 *
 * She begins with the clock standing and the captain over his chart (T248): the entry, the line in and the pool are his to work out before she sails.
 * She begins with the master sure of his place, the land in sight and Jersey just left: there is no landfall error.
 */
import { NAUTICAL_MILE } from "../core/units.ts";
import { ALBATROSS } from "../ship/classes/albatross.ts";
import { createWorld, ours, type World } from "../orders/world.ts";
import { estimateWeatherliness } from "../orders/orders.ts";
import { createOfficers } from "../orders/officers.ts";
import { tackleOf } from "../orders/anchors.ts";
import { shipPilot } from "../orders/pilot-aboard.ts";
import { knownPoint } from "../orders/dead-reckoning.ts";
import type { LevelOrders } from "../orders/level-orders.ts";
import { angleBetween, ENTRY_BEARINGS, PILOTS_BAR, PILOTS_ENTRY, PILOTS_LINE, PILOTS_MARKS, PILOTS_ORIGIN, PILOTS_POOL, pilotsBay } from "../coast/pilots-bay.ts";
import { PELICAN_PEOPLE } from "../exercise/career.ts";
import { barWater } from "../orders/channel.ts";
import { plotBrief } from "../orders/chart.ts";
import { aboutTimeWords } from "../core/clock.ts";
import { compassWords, halfPointWords, norm180 } from "../core/angles.ts";
import { FRIENDS_LEAVE, landingEpoch } from "./landing-level.ts";

/** Twenty past three in the afternoon (s after 08:00): the tide three hours from its top, the sun an hour from setting, and fifty minutes' sail to the entry (T248). */
export const PILOTS_START = (7 + 20 / 60) * 3600;
/** The friends' light first shows at half past five, as on the landing (T219). */
const LIGHT_FROM = 9.5 * 3600;
/** A light breeze from west-north-west: full and by she lies south-west in it, and it is fair for the channel. With it west she could lie no nearer than south-south-west. */
const WIND = { from: 292.5, kn: 9 };
/** A clear evening after rain: a ship is made out ten miles off. The mill on the ridge is four miles from where she begins, and nobody would try it in a haze. ESTIMATE. */
const CLEAR = 10 * NAUTICAL_MILE;
/**
 * Where she begins (the user, 2026-12-27): to the north and east of the entry. Full and by to the south-west, and set to the eastward by the flood, she
 * crosses to the westward of it, and there she must turn to the south-east to come down on it.
 */
const OFFING = { x: 500, y: 7000 };
/** The beach at the head of the bay, at the top of this tide. */
export const PILOTS_COVE = { id: "cove", name: "the cove", x: 0, y: 100, seaward: 0 };

export function pilotsLevel(seed = 1): World {
  const world = createWorld({
    cls: ALBATROSS, name: "Pelican", preset: "topsails", heading: 225, speedKn: 4, wind: WIND, seed, waveHeight: 0.4,
    weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", WIND.kn),
    origin: PILOTS_ORIGIN, coast: pilotsBay(), t: PILOTS_START, epoch: landingEpoch(29),
  });
  const me = ours(world);
  Object.assign(me.ship, OFFING);
  world.visibility = { clear: CLEAR };
  delete world.reckoned;
  delete world.landWatch;
  knownPoint(world, 185, { kind: "fix" });
  for (const a of tackleOf(me)) a.bent = true;
  world.people = PELICAN_PEOPLE.map(({ role, name, short, french }) => ({ role, name, short, ...(role === "surgeon" ? { french: "poor" as const } : french ? { french } : {}) }));
  world.shorePlaces = [{ ...PILOTS_COVE }];
  world.shoreParties = [{ id: "passengers", name: "the passengers", count: 4, kind: "passengers", where: "ship", names: ["the count", "his nephew", "the priest", "the young woman"] }];
  world.lanterns = [{ id: "friends", name: "the light on the shore", x: PILOTS_COVE.x, y: 40, height: 16, from: LIGHT_FROM, until: FRIENDS_LEAVE, flashes: 3, party: "passengers" }];
  world.service = { party: "passengers", place: "cove", surfTold: true };
  world.aims = ["Take her in by the pilot's marks before the light goes", "Land the passengers at the cove", "Have her out before the ebb leaves her there"];
  shipPilot(world);
  // What he knows of the ground is the ground: the channel is in his head, and the master goes by him.
  world.coast = { ...world.coast!, pencilled: { ...world.coast!, chart: undefined } };
  world.officers = createOfficers(world);
  world.pilot!.charted = true;
  world.channel = { line: PILOTS_LINE, marks: PILOTS_MARKS, bar: PILOTS_BAR, planning: true };
  world.levelOrders = pilotsOrders(world);
  plotBrief(world); // where she lies, on the chart he begins at
  return world;
}

/**
 * The written orders: Captain d'Auvergne's, with the pilot's directions in them, a glass and a sextant lent (the user,
 * 2026-12-26: "from the Jersey Captain who says it will likely prove useful in navigating a tricky course to shore").
 */
function pilotsOrders(world: World): LevelOrders {
  const spire = halfPointWords(ENTRY_BEARINGS.spire), tree = halfPointWords(ENTRY_BEARINGS.tree), line = compassWords(PILOTS_LINE), out = compassWords(PILOTS_LINE + 180);
  const bar = barWater(world)!, from = aboutTimeWords(bar.from), until = aboutTimeWords(bar.until);
  const angle = (a: string, b: string, p: { x: number; y: number }) => Math.round(angleBetween(a, b, p));
  return {
    id: "pilots-channel",
    from: "Captain Philippe d'Auvergne, Prince de Bouillon, at Jersey",
    heads: ["The service", "The channel", "Finding the entry", "The line in, and the pool", "The bar, and the sand", "The light, and coming out"],
    lines: [
      "You are off the coast of Brittany with His Majesty's sloop under your command, to land the four persons embarked with you, and what they carry, at the cove at the head of this bay, tonight, the 29th of November. The coast is watched to seaward, and a boat that pulls in from three miles off is an hour on the water each way. I would have you go in with the ship.",
      "The whole head of the bay is sand, and dries, and your chart will tell you that there is no going in. There is a channel. A stream comes down through the sands and keeps it open, and because it shifts from one winter to the next no surveyor has laid it down. Renouf was in it in October. It is less than a cable wide, and it leads to a pool a quarter of a mile from the beach where there is water for you to lie at the top of the tide.",
      `These are his directions. The entry is on no chart, and you must lay it off from two marks on the land. Bring the ruined spire to bear ${spire} and the lone tree ${tree}, and you are at the entry; the two are then ${angle("spire", "tree", PILOTS_ENTRY)} degrees apart. The flood sets across the bay to the eastward, so come to the entry from the westward and never from the east: with the wind where it is you cannot win back what you lose there. Stand across to the south-west, full and by, until the spire comes to its bearing; then turn down upon it, keep it there, and the tree will come to his.`,
      `From the entry bring the white rock at the head of the beach under the mill on the ridge, and stand in ${line}, keeping the two in one. If the rock goes out to the right of the mill, go to the right; if to the left, to the left. The flood and the wind will both put you on the east bank if you let them, so if you must be to a side of the line, be a little to the west of it, with the rock just open to the left. When the spire is ${angle("spire", "mill", PILOTS_POOL)} degrees from the mill you are in the pool, and there you may let go.`,
      `There is water for a sloop on the bar from ${from} until ${until}, and the marks cannot be made out after a quarter to five. The bottom is soft. If you touch on the west side while the tide is making you will lift, and blow clear. On the east side you will lift too, but the wind will hold you there and put you higher as the water rises, so lose no time in laying out an anchor to the westward, and heave on it. If you are on the sand when the tide turns you will be there until morning, in sight of anybody who comes down to the shore.`,
      `Their friends will show a light from the head of the cove from half past five, in groups of three flashes. Answer it with one light, and send in your boat. If they have had no light from you by nine o'clock they will go home; and they will come down again tomorrow night, and the night after, so that if you miss your marks you may stand out to sea and try it again. She should be back within the hour. Have your ship's head turned to ${out} before you look for her, and be out over the bar before the ebb has made. With this wind she will not lie that course under sail, and must come out with her sweeps. I send you a sextant with this, which is a better one than the service gives, and which I think will be useful to you in finding your way in. Hereof nor you nor any of you may fail, as you will answer the contrary at your peril.`,
    ],
    places: [
      { id: PILOTS_COVE.id, name: PILOTS_COVE.name, x: PILOTS_COVE.x, y: PILOTS_COVE.y },
      ...PILOTS_MARKS.map(({ id, name, x, y }) => ({ id, name, x, y })),
    ],
  };
}
