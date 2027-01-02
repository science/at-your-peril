/**
 * The four sent in by a boat from outside the sands, and the water at the beach (played 2027-01-02: "the cutter can take the four in from here", said with five knots of way on and the beach
 * to be dry before she could come there; she went, and brought them back). The user's rule: "we never punish the captain badly with false information". So the first lieutenant says when the boat
 * can leave, till what hour there is water if she would be there only on the last of it, and once more when it has become doubtful with the boat here yet. Where there is no time left for it he
 * says that, and the captain decides. The hour is the one that everybody gives (`flatDries`), and what is to be done about it he leaves to the captain.
 */
import { aboutTimeWords } from "../core/clock.ts";
import { toKnots } from "../core/units.ts";
import { numberWords } from "../core/words.ts";
import { landsAfter, SAFE_WAY } from "../crew/boats.ts";
import { lyingFast } from "./anchor-watch.ts";
import { boatName, fourBoat } from "./boats.ts";
import { outsideTheBar } from "./channel.ts";
import { flatDries, lastForFour } from "./ferry.ts";
import { PER_HEAD } from "./landing.ts";
import type { LevelStep } from "./level-orders.ts";
import { seatedIn } from "./seats.ts";
import { awayIn, backWithFour, knownAt } from "./trips.ts";
import { ours, type GameEvent, type World } from "./world.ts";

/** With less than this in hand (s) when she comes there, it is on the last of the water. ESTIMATE. */
const LITTLE = 900;
/** With less than this in hand (s) and the boat here yet, it has become doubtful. ESTIMATE. */
const DOUBTFUL = 300;
/** From five knots till a boat may be lowered (s), the ship hove to now: about four minutes, by scripted evenings. ESTIMATE. */
const WAY_OFF = 240;

/** The orders for both boats, and for the cutter with the four alone. */
export const BOTH_IN = "answer with one light, and land the passengers, and send the jolly boat for the soldiers";
const FOUR_IN = "answer with one light, and land the passengers";
/** What the reminder is known by, whatever the clock has made of it since: a no to it stands. */
const OFFERED = "four from outside";

/** What a boat waits for before she can leave the ship; null when she can go. */
function waitsFor(world: World): "way" | "stream" | null {
  const me = ours(world);
  return Math.abs(toKnots(me.ship.u)) <= SAFE_WAY ? null : lyingFast(me) ? "stream" : "way";
}
const four = (world: World) => world.shoreParties?.find((p) => p.kind === "passengers");

/** The four aboard yet and no boat ordered in with them: by when she must be ordered (game time), for a ship outside the sands, with a few minutes for him to think; null for one inside. */
export const warnsOutside = (world: World): number | null => (outsideTheBar(world) ? getsAway(world) + DOUBTFUL : null);

/** How long till the boat could shove off with the four in her, ordered now (s): the way off the ship, the boat in the water and manned, and the four down into her. */
export function getsAway(world: World): number {
  const id = fourBoat(world), sits = seatedIn(world), way = waitsFor(world) === "way" ? WAY_OFF : 0;
  return sits ? sits.left : way + awayIn(world, id) + (four(world)?.count ?? 0) * PER_HEAD.passengers;
}
/** How much time she would have in hand at the beach (s), leaving as soon as she can; below nothing, she would find too little water, and turn back. */
export const inHand = (world: World): number => lastForFour(world, four(world)?.count ?? 0, fourBoat(world)).by - world.t - getsAway(world);

const hour = (world: World): string => `about ${aboutTimeWords(flatDries(world))}`;
/** "about twenty", or the number when it is fewer. */
const some = (n: number): string => (n >= 18 && n <= 23 ? "about twenty" : numberWords(n));

/**
 * Their light showing, and she outside the sands: what the boats can do from there. `also`: what comes after "their light's showing, sir"; `feel` and `or`: the way in that is left to the ship
 * herself, in the aim and as an order.
 */
export function boatsFromOutside(world: World, also = "", feel = "", or = ""): LevelStep {
  const light = `Their light's showing, sir${also}`, boat = boatName(ours(world).cls, fourBoat(world)), hand = inHand(world), waits = waitsFor(world);
  const when = waits === "way" ? " as soon as the way is off the ship" : waits === "stream" ? " as soon as the stream eases" : "";
  if (hand < 0) return {
    aim: `Their light is showing. The water leaves that beach at ${hour(world)}, and the ${boat} could not be there in time to land the four${feel}.`, same: OFFERED, water: "told", task: true,
    remind: `${light}. But the water leaves that beach at ${hour(world)}, and the ${boat} could not be there in time to land the four. Shall we send them in all the same? (${FOUR_IN}${or}; or stand out to sea)`, yes: FOUR_IN,
  };
  const little = hand < LITTLE, last: LevelStep["water"] = little ? "little" : undefined, told = last ? { water: last } : {};
  const back = backWithFour(world, knownAt(world), getsAway(world));
  if (back) return {
    aim: `Their light is showing. Send the four in from here in the cutter, and the jolly boat with her: the boats bring back a load of the soldiers, and there will be water for that trip and no other${feel}.`, same: OFFERED, ...told,
    remind: `${light}. It's a long pull from here, but the boats can do it${when}. There'll be water ${little ? `enough at that beach till ${hour(world)}, which is time for this trip` : "for this trip"}, and for no other, so we'll want the cutter and the jolly boat now: the four in the cutter, and the jolly boat in with her. The soldiers' officer has a load waiting with the friends, and they'll come back in the boats, ${some(back)} of them. Shall we send them both? (${BOTH_IN}${or})`, yes: BOTH_IN, task: true,
  };
  return {
    aim: `Their light is showing. Send the four in from here in the ${boat}${feel ? `: there will be no water by then to bring the soldiers off${feel}` : ""}.`, same: OFFERED, ...told,
    remind: `${light}. The ${boat} can take the four in ${when ? when.trim() : "from here"}, ${little ? `and there'll be water enough at that beach till ${hour(world)}: she'd be there on the last of it, with no time to bring any of the soldiers off` : "but the water will have left that beach before she could bring any of the soldiers off it"}. Shall we send them in? (${FOUR_IN}${or})`, yes: FOUR_IN, task: true,
  };
}

/** The four ordered in from outside, and the boat here yet when it has become doubtful: he says so, once, unless he has said already that there is no time to lose, or none at all. */
export function watchBeachWater(world: World): GameEvent[] {
  const c = world.channel, b = ours(world).boats, sits = seatedIn(world);
  if (!c || c.waterTold === "told" || !world.officers.enabled || world.service?.ended || !outsideTheBar(world) || four(world)?.where === "ashore" || !(sits?.sent || landsAfter(b))) return [];
  const dries = flatDries(world);
  if (!Number.isFinite(dries) || inHand(world) >= (c.waterTold === "little" ? 0 : DOUBTFUL)) return [];
  c.waterTold = "told";
  return [{ t: world.t, type: "BeachWater", significance: 2, data: { name: boatName(ours(world).cls, fourBoat(world)), till: Math.round(dries) } }];
}
