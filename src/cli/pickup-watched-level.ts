/**
 * The pickup on a coast the week has roused (docs/design/the-pickup-watched.md; a prototype, started by name,
 * `pickup-watched`): HMS Pelican at an anchor a mile off the cove at a quarter to eight in the evening of the 6th of December
 * 1796, a day before the half moon, which sets before eleven. The four who were landed are hidden at the cove and will show
 * their light from eight if they dare. How many soldiers are about it comes from one number, Erquy's alarm at the week's end.
 */
import { quietDay, raise, restingAttention, COVE_DISTRICT } from "../exercise/week-attention.ts";
import { drawPickup } from "../orders/cliff-pickup.ts";
import { NOISY } from "../orders/cliff-boat.ts";
import { reckonedOf } from "../orders/dead-reckoning.ts";
import { bearingWords } from "../orders/level-orders.ts";
import { createOfficers } from "../orders/officers.ts";
import { ours, type World } from "../orders/world.ts";
import { COVE, COVE_PLACES, pickupEpoch, type CoveDay } from "./landing-level.ts";
import { BERTHS, coveAtAnchor, settlePeople } from "./patrol-level.ts";

/** She lies at her anchor at a quarter to eight, and their light shows from eight, if it shows (s after 08:00). */
const BEGINS = 11.75 * 3600, LIGHT_FROM = 12 * 3600;

/** Erquy's alarm two days after its battery was raided and blown up, and two quiet days since, by the week's own rules. */
export function raidedTwoDaysBefore(): number {
  const att = restingAttention();
  raise(att, COVE_DISTRICT, "destroyed");
  quietDay(att, [COVE_DISTRICT]); // the day of the raid
  quietDay(att, []);
  return att[COVE_DISTRICT];
}

export function pickupWatchedLevel(seed = 1, day: CoveDay = {}): World {
  const attention = day.attention ?? raidedTwoDaysBefore(), world = coveAtAnchor(seed, BERTHS[1]!, { epoch: pickupEpoch(6), at: BEGINS });
  world.t = BEGINS;
  settlePeople(world, LIGHT_FROM);
  Object.assign(world.shoreParties![0]!, { where: "ashore", place: "rocks", names: ["the young woman", "the count", "his nephew", "the priest"] });
  Object.assign(world.service!, { how: "take-off", surfTold: true });
  world.aims = ["Take the passengers off at the cove before first light", "Keep the ship and the boat unseen", "Bring the boat back"];
  const me = ours(world).ship, drawn = drawPickup(world, attention);
  world.cliff = { parties: drawn.parties, pickup: drawn.pickup, decoy: { side: "west", stage: "alongside", to: { ...NOISY.west }, x: me.x, y: me.y }, landed: [], hurt: 0 };
  world.officers = createOfficers(world);
  world.levelOrders = {
    id: "pickup-watched",
    from: "Captain Philippe d'Auvergne, Prince de Bouillon, at Jersey",
    heads: ["The service", "The people ashore", "The watch on the cliff", "Signals, and the nights after"],
    lines: [
      `You lie at an anchor off the coast of Brittany, and the cove bears ${bearingWords(world, reckonedOf(world), COVE)} of you. You are there to take off the four persons you landed, before first light. They are to be at the head of the cove from dusk, and will show three flashes from eight o'clock, every ten minutes. You will answer with a single light, and then send your boat.`,
      "They know that their light may be seen by others. If there is anyone near them they will put it out, or not show it, and show it again when they think themselves alone. They will come down to the boat when she is on the sand, and not before.",
      "A path runs along the top of the cliff on both sides of the cove, and behind the beach, from a post to the westward to the watch-house on the east point. What walks there will depend on how that coast has been used this week, and you know that better than I. The boat's officer will make one flash to seaward when he is on the sand, and two when he has them all.",
      "One light from the ship calls the boat off, and three bid her lie close. A blue light and musketry under either point may draw soldiers away; it will also bring others. If you cannot fetch them tonight, you are to come back on the next night, and on the two nights following, and no more. Hereof nor you nor any of you may fail, as you will answer the contrary at your peril.",
    ],
    places: COVE_PLACES,
  };
  return world;
}
