/**
 * The pickup's last page, in the pilot's bay (docs/design/the-pilots-channel.md, "The pickup in the same bay") and at the older cove: what is told as she stands
 * out, for each way the night can end, before the line outside the story. By docs/references/narrator-style-guide.md, and only what the
 * captain has seen or been told. Invented.
 */
import { numberWords } from "../core/words.ts";
import { lastSeenLantern, toldTomorrow } from "../orders/lanterns.ts";
import { errandBoat } from "../orders/landing.ts";
import { mayComeAgain } from "../orders/surf-counsel.ts";
import { ours, type World } from "../orders/world.ts";
import { hour } from "./sand-words.ts";
import { firstLieutenantOf } from "./speaker.ts";

/** When the land is lost to sight by night, from the order to stand out (s). ESTIMATE, as the pilot's channel has it. */
const OUT_OF_SIGHT = 5400;

/** Of the pickup alone, its night over; nothing in any other level. */
export function pickupOutWords(world: World): string[] {
  const sv = world.service;
  if (!["pickup", "pickup-bay"].includes(world.levelOrders?.id ?? "") || !sv?.ended) return [];
  const me = ours(world), party = world.shoreParties?.find((p) => p.id === sv.party), n = numberWords(party?.count ?? 4), aboard = party?.where === "ship";
  if (me.ship.aground) return [`She is fast, and ${firstLieutenantOf(world)} has every man on deck who can find a rope to haul upon. ${aboard
    ? `You have the ${n} passengers brought up out of the cabin with their cloaks on, and tell off the cutter's crew to stand by them, for if she is still here when it is day they must not be found in her.`
    : `You think of the ${n} who are ashore, and who may be looking at her from the land as soon as there is light to see by, with everybody else upon that coast.`}`];
  const away = world.sky && !world.sky.dark
    ? "It is day before Mr Penhallow has run the land out of sight, and anybody who was upon the cliffs with a glass has had time to look at her."
    : `Mr Penhallow takes her out${me.lights === "darkened" ? " without a light showing" : ""}, and by ${hour(world.t + OUT_OF_SIGHT)} you can no longer make out the land astern.`;
  return [`${away} ${whatOf(world, n, aboard)}`];
}

/** What became of them, and what the captain has to do about it. */
function whatOf(world: World, n: string, aboard: boolean): string {
  if (errandBoat(world)) return `You stay by the taffrail with a glass, and see nothing of the boat. Her crew know that if they lose the ship they are to make for Jersey, and until you have them again nobody can tell you whether the ${n} on the beach were ever got into her.`;
  if (aboard) return `The ${n} passengers are in your cabin, in such dry clothes as your officers could spare, eating cold beef as if they had not sat down to a table since you saw them last. The count has asked you twice what day it is. Captain d'Auvergne will want to hear what they have done from their own mouths, and you give the master his course for Jersey and leave them to sleep.`;
  if (!mayComeAgain(world)) return `This was the last of the four nights, and your orders do not allow you a fifth. The ${n} must get out of the country by some other way, if their friends can find them one, and you will have to go to Captain d'Auvergne at Jersey and tell him that you came back without them.`;
  const day = !!world.sky && !world.sky.dark, next = day ? "tonight" : "tomorrow night"; // left after daybreak, the next of the nights is that day's
  const again = `You will be off the cove again ${next}${world.service?.water ? `, when the tide will serve an hour or so later than it did ${day ? "last night" : "tonight"}` : ""}.`;
  const light = world.lanterns?.[0];
  if (toldTomorrow(world)) return `The ${n} ashore have had your two lights, and know that they are to look for you again. ${again}`;
  if (light?.answered !== undefined) return `The ${n} ashore had one light from you, and no boat after it. They ${day ? "must have waited upon the beach for her as long as the dark lasted" : "will wait upon the beach for her as long as the dark lasts"}, and must judge for themselves what has become of you. ${again}`;
  if (lastSeenLantern(world)) return `The ${n} ashore showed their light, and had none from you, so that they cannot tell whether you were there to see it. ${again}`;
  return `You have seen no light from the shore, and cannot tell whether there was anybody there to show one. ${again}`;
}
