/**
 * The pilot's channel (docs/design/the-pilots-channel.md, PC2; the user's idea, 2026-12-26; started by name,
 * `pilots-channel`): HMS Pelican under plain sail two miles off a bay whose head dries, at a twenty minutes to three in the afternoon
 * of the 28th of November 1796, the one night there is for it, a light westerly, with the passengers and a Jersey pilot aboard. A channel that is on no chart
 * goes in through the sands to a pool a quarter of a mile from the beach. The captain takes her into it by marks on the land
 * before the light goes, lands his passengers at the top of the tide, brings off what soldiers he can in her boats, and has her out again before the ebb leaves her there.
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
import { flatDries, SOLDIERS } from "../orders/ferry.ts";
import { shipPilot } from "../orders/pilot-aboard.ts";
import { knownPoint } from "../orders/dead-reckoning.ts";
import type { LevelOrders } from "../orders/level-orders.ts";
import { angleBetween, ENTRY_BEARINGS, PILOTS_BAR, PILOTS_ENTRY, PILOTS_LINE, PILOTS_MARKS, PILOTS_ORIGIN, PILOTS_POOL, pilotsBay } from "../coast/pilots-bay.ts";
import { PELICAN_PEOPLE } from "../exercise/career.ts";
import { barWithin } from "../present/entry-words.ts";
import { barWater } from "../orders/channel.ts";
import { plotBrief } from "../orders/chart.ts";
import { aboutTimeWords } from "../core/clock.ts";
import { compassWords, halfPointWords, norm180 } from "../core/angles.ts";
import { landingEpoch } from "./landing-level.ts";

/**
 * Twenty minutes to three in the afternoon (s after 08:00) of the one night there is (the user, 2026-12-28: "at this location at this night and this time"): an hour's beat to the
 * entry, water on the bar from twenty to four, and the marks good till a quarter to five.
 */
export const PILOTS_START = 6 * 3600 + 2400;
/** The one night, in November 1796. */
const NIGHT = 28;
/** The friends show their light once she is at anchor among the sands (ferry.ts, `watchForHer`); for a ship that has not come in, at half past five, as on the landing (T219). */
const LIGHT_FROM = 9.5 * 3600;
/**
 * A light breeze from west by south (the user, 2026-12-27: "a west to east wind, start in the north east, beat down"). It is square across the channel, so
 * that she can sail in by it and out again: due west, she has only eleven degrees in hand on the way out, and one in three was set on to the sand.
 */
const WIND = { from: 258.75, kn: 9 };
/** A clear evening after rain: a ship is made out ten miles off. The mill on the ridge is four miles from where she begins, and nobody would try it in a haze. ESTIMATE. */
const CLEAR = 10 * NAUTICAL_MILE;
/**
 * Where she begins (the user, 2026-12-27): to the north and east of the entry, and to leeward of it, for the flood sets to the eastward too. She stands off
 * to the north-west, goes about, and comes down across the line on which the spire has its bearing; on that she turns down to the entry.
 */
const OFFING = { x: 300, y: 4200 };
/** Midnight, near low water: whoever has not been fetched by then has his officer's orders to disperse and hide (the user, 2026-12-29). */
const DISPERSE = 16 * 3600;
/** The beach at the head of the bay, at the top of this tide. */
export const PILOTS_COVE = { id: "cove", name: "the cove", x: 0, y: 100, seaward: 0 };

export function pilotsLevel(seed = 1): World {
  const world = createWorld({
    cls: ALBATROSS, name: "Pelican", preset: "plain sail", heading: 326, speedKn: 4, wind: WIND, seed, waveHeight: 0.4,
    weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", WIND.kn),
    origin: PILOTS_ORIGIN, coast: pilotsBay(), t: PILOTS_START, epoch: landingEpoch(NIGHT),
  });
  const me = ours(world);
  Object.assign(me.ship, OFFING);
  world.visibility = { clear: CLEAR };
  delete world.reckoned;
  // The shore is before them all: nobody sings out that it is made.
  world.landWatch = { lastSeen: world.t, bearing: 185 };
  knownPoint(world, 185, { kind: "fix" });
  for (const a of tackleOf(me)) a.bent = true;
  world.people = PELICAN_PEOPLE.map(({ role, name, short, french }) => ({ role, name, short, ...(role === "surgeon" ? { french: "poor" as const } : french ? { french } : {}) }));
  world.shorePlaces = [{ ...PILOTS_COVE }];
  world.shoreParties = [{ id: "passengers", name: "the passengers", count: 4, kind: "passengers", where: "ship", names: ["the count", "his nephew", "the priest", "the young woman"] },
    // Why it is the ship that goes in (the user, 2026-12-28): a hundred men to be brought off, trip after trip (ferry.ts).
    { id: "soldiers", name: "the royalists", count: SOLDIERS, kind: "armed", where: "ashore", ferried: { aboard: 0, until: DISPERSE } }];
  world.lanterns = [{ id: "friends", name: "the light on the shore", x: PILOTS_COVE.x, y: 40, height: 16, from: LIGHT_FROM, flashes: 3, party: "passengers" }];
  world.service = { party: "passengers", place: "cove", surfTold: true };
  world.aims = ["Take her in by the pilot's marks before the light goes", "Land the passengers at the cove", "Bring off as many of the royalists as the tide allows", "Have her out before the ebb leaves her there"];
  shipPilot(world);
  // What he knows of the ground is the ground: the channel is in his head, and the master goes by him.
  world.coast = { ...world.coast!, pencilled: { ...world.coast!, chart: undefined } };
  world.officers = createOfficers(world);
  world.pilot!.charted = true;
  world.channel = { line: PILOTS_LINE, marks: PILOTS_MARKS, bar: PILOTS_BAR, planning: true };
  // They have no use for a light after there is no water to bring a boat to them.
  world.lanterns[0]!.until = flatDries(world, undefined, LIGHT_FROM);
  world.levelOrders = pilotsOrders(world);
  plotBrief(world); // where she lies, on the chart he begins at
  return world;
}

/**
 * The written order: Captain d'Auvergne's own, in the form of the service, and it says what he is to do and not how. After it, how he stands and what he has
 * to do it by: the master's tide, and the pilot's directions as he gave them (the user, 2026-12-28). A glass and a sextant are lent (the user, 2026-12-26).
 */
function pilotsOrders(world: World): LevelOrders {
  const spire = halfPointWords(ENTRY_BEARINGS.spire), tree = halfPointWords(ENTRY_BEARINGS.tree), line = compassWords(PILOTS_LINE), out = compassWords(PILOTS_LINE + 180);
  const bar = barWater(world)!, from = aboutTimeWords(bar.from), until = aboutTimeWords(bar.until), dry = aboutTimeWords(flatDries(world, undefined, LIGHT_FROM));
  const angle = (a: string, b: string, p: { x: number; y: number }) => Math.round(angleBetween(a, b, p));
  return {
    id: "pilots-channel",
    from: "Captain Philippe d'Auvergne, Prince de Bouillon, at Jersey",
    heads: ["The service", "The channel", "The light, and the boats", "Coming out"],
    lines: [
      "Whereas four persons, now embarked in His Majesty's Sloop Pelican under your command, are to be landed upon the coast of Brittany with the money that they carry for the King's friends there, and a hundred and twenty men of the Royalist party are the same night to be brought off from it, you are hereby required and directed to proceed to the bay which has been named to you, there to put the four ashore at the cove at the head of it, in the night of the 28th instant, and in no other, and to embark as many of the others as your boats can bring off.",
      "So many cannot be brought off in one night by boats sent in from the offing, which would be two hours upon each trip. You are therefore to take the Sloop herself in, by the channel through the sands, if the wind and the light will serve you; and if they will not, you may lie without, and have what your boats can bring you. It is upon no chart. Renouf, a pilot of this island, was in it in October, and is embarked with you to show you the marks; but the charge of her remains with you.",
      `Their friends will be at the head of the cove from sunset, and will show a light as soon as they see you at anchor in the pool, in groups of three flashes; and if they do not see you there, from half past five. You are to answer it with one light, and to send in your boat with the four; and when they have been met, the soldiers will come down to the beach: all of them, if you lie in the pool; and if you do not, as many as two boats will hold, who will be waiting there with the friends, for there will be water for one trip and no second, and their officer will not put the rest upon open sand with no ship by them. After ${dry} the ebb will have left too little water for a boat to come to that beach. The enemy's patrols walk the sands at low water, and whoever has not been fetched by midnight has his officer's orders to disperse and hide. There will be no second night. Those men have been driven from one wood to another since October, and the last of them is to be beaten at daybreak on the 29th, by three battalions from Saint-Brieuc; so that whoever has not been brought off will be taken there, and shot, and no boat will be able to come near that shore for a week.`,
      `You are to bring the Sloop out over the bar before the ebb shuts it, and are to judge for yourself how many trips the tide allows your boats, and how many men you must leave. The arms for these men are in your hold, and you will have my directions for their employment. Your log is to show that you were upon that coast to annoy the enemy, under my orders, and nothing else; and you are to give me your account by word of mouth. For so doing this shall be your order. Hereof nor you nor any of you may fail, as you will answer the contrary at your peril.\n\nGiven under my hand at Mont Orgueil, in Jersey, the 24th of November, 1796. To the Commander of His Majesty's Sloop Pelican.`,
    ],
    notes: [
      { head: "At twenty minutes to three", text: `You are down in your cabin, with the chart of the bay spread upon the table. The master has brought it to you with his tide tables, and Renouf, the pilot, has marked with a cross each of the landmarks that he steers by, and written beside it what he has of it; the rest you have set down as he told it to you. The Pelican is standing to the north-west under plain sail, close-hauled in a light breeze from west by south, about two miles from the head of the bay and to leeward of the entry. There are two hours of light left in which to find it. The sea is smooth, and there is no surf upon that beach tonight that would trouble a boat.` },
      { head: "What hangs upon it", text: "The four would be nothing by themselves: the cutter could take them in from deep water, and be back in two hours. It is the soldiers who bring the ship in. The cutter will hold sixteen of them beside her own people, and the jolly boat six, so that from the offing there would be water for one trip, and none for a second, before the ebb has left that beach; from the pool it is a quarter of a mile to the beach, and a boat may be there and back in twenty minutes. You will hardly have them all, and will have to say yourself which boat is to be the last, knowing that those who are left upon the beach have only until the morning. For that you put the ship among the sands on a falling light, and if she is not out again before the ebb shuts the bar she will lie there in the morning for the French to find. The pilot will want the jolly boat too, to lie at the bar with a lantern when you go out." },
      { head: "Captain d'Auvergne, when he gave you the order", text: "“Every man that you bring me is one more to put ashore against a battery, and one fewer of yours to be hurt there. I know that you are obliged to report it if your keel so much as touches the bottom, and I know what a court martial may make of a captain who has done it. You may put that out of your mind. Nothing about this service will ever be reported or recorded, by you or by me, and nobody will ask you where you had her. Bring me those men.” He sent off a sextant to you afterwards, which is a better one than the service gives." },
      { head: "The master, of the tide", text: `There will be water for us on the bar from ${from} until ${until}. The marks cannot be made out after a quarter to five. Until then the flood sets across the bay to the eastward, at rather less than a knot, and it will be against you with the wind.` },
      { head: "Renouf, of the marks", shut: true, text: "There is no house on that shore, and you will see no smoke. The spire is what is left of a church, on a bare hill to the eastward, and stands higher than anything about it. The lone tree is on the west head by itself against the sky. It leans to the east, with all its leaf on that side. There are other trees along that cliff which a stranger may take for it, but they are shorter, and they are in company. The white rock lies at the foot of a bare hollow between two woods. The mill is over it, where the hollow comes up to the ridge, and two of its arms are gone. The wood to the right of the hollow comes down to the beach, and it is from under those trees that our friends will show their light." },
      { head: "Renouf, of the entry", shut: true, text: `Bring the ruined spire to bear ${spire} and the lone tree ${tree}, and you are at the entry; the two are then ${angle("spire", "tree", PILOTS_ENTRY)} degrees apart. You must beat for it. Stand off to the north-west, full and by, and do not go about too soon: on the other tack she must come to where the spire has its bearing with a good half mile of water between her and the sands, for what you lose to the eastward you will not easily win back. When the spire comes to its bearing turn down upon it, keep it there, and the tree will come to his. The bar is ${barWithin(world)} within the entry, across the mouth of the channel. The sands dry higher on both sides of it, and it is the only place where you can pass over them. So come to the entry from the westward, and by ${from} you should have water enough.` },
      { head: "Renouf, of the line in", shut: true, text: `From the entry bring the white rock at the head of the beach under the mill on the ridge, and stand in ${line}, keeping the two in one. If the rock goes out to the right of the mill, go to the right; if to the left, to the left. The channel is less than a cable wide, and the flood and the wind will both put you on the east bank if you let them, so if you must be to a side of the line, be a little to the west of it, with the rock just open to the left. When the spire is ${angle("spire", "mill", PILOTS_POOL)} degrees from the mill you are in the pool, a quarter of a mile from the beach, and there you may let go.` },
      { head: "Renouf, of the sand", shut: true, text: "The bottom is soft. If you touch on the west side while the tide is making you will lift, and blow clear. On the east side you will lift too, but the wind will hold you there and put you higher as the water rises, so lose no time in laying out an anchor to the westward, and heave on it. If you are on the sand when the tide turns you will be there until morning, in sight of anybody who comes down to the shore." },
      { head: "Renouf, of coming out", shut: true, text: `The way out is ${out}. If this wind holds it will be on her side, and she may sail out as she came in. She will lie head to it at her anchor, and there is no room to let her fall off and gather way, so turn her with the sweeps before you weigh.` },
    ],
    places: [
      { id: PILOTS_COVE.id, name: PILOTS_COVE.name, x: PILOTS_COVE.x, y: PILOTS_COVE.y },
      ...PILOTS_MARKS.map(({ id, name, x, y }) => ({ id, name, x, y })),
    ],
  };
}
