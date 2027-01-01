/**
 * The night over, and the ship out of the pilot's channel with her work done or part of it (docs/design/the-pilots-channel.md): what is told before the
 * level closes. By docs/references/narrator-style-guide.md. Invented.
 */
import { refusedAll } from "../orders/kergoat-leave.ts";
import { aboutTimeWords } from "../core/clock.ts";
import { countWords, theCount } from "../core/words.ts";
import { guideAway } from "../orders/channel.ts";
import { soldiersGone, soldiersOf } from "../orders/ferry.ts";
import { oneNight } from "../orders/surf-counsel.ts";
import { ours, type World } from "../orders/world.ts";
import { hour, restBeaten, woodBeaten } from "./sand-words.ts";
import { gotAwayWords, seenThereWords } from "./shut-in-words.ts";
import { firstLieutenantOf } from "./speaker.ts";
import { hurtOf } from "./wounded-words.ts";
import type { ShoreParty } from "../orders/landing.ts";

const capital = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
/** When the land is out of sight, from the order to stand out (s). ESTIMATE. */
const OUT_OF_SIGHT = 5400;
/** Daybreak of the 29th of November (game time, s): seven in the morning. ESTIMATE. */
export const DAYBREAK = 23 * 3600;

/** The ebb leaves the beach, and no boat can come to them (game time, s): about half past seven (ferry.ts, `flatDries`). */
const LAST_WATER = 11.5 * 3600;
/** She lay so long on the sand (s) before it is any part of the night's story: a touch, and off again, is none. ESTIMATE. */
const LAY_THERE = 1800;
/**
 * That she was on the sand while they waited (a newcomer's play, 2026-12-29: the last page did not say so). Told here, where nobody reads it but the captain; the log
 * is a lie, and says nothing of it.
 */
function whileAground(world: World): { words: string; waiting: boolean } | null {
  const lay = ours(world).layAground;
  return lay && lay.to - lay.from >= LAY_THERE ? { words: `on the sand from ${hour(lay.from)} until ${aboutTimeWords(lay.to)}`, waiting: lay.from < LAST_WATER } : null;
}

/** The last load, in the launch still (orders/launch-full.ts). */
const launchAstern = (n = 0): string => (n ? ` ${n === 1 ? "One more is" : `${capital(countWords(n))} more are`} in the launch astern, with her sail hauled over them to keep off the spray, and the cook has sent a kettle down to them on a line.` : "");

/**
 * Those left, and who tells the captain of them: M. de Kergoat with his list, if he is aboard. He goes back to his men with the next boat (beach-seen.ts), and where nobody
 * has brought him off since he is ashore with the last of them, and can have given nobody's name (a night's play, 2027-01-01). `hurt`, how many of them are hurt, in words.
 */
function stillAshore(world: World, men: ShoreParty, left: number, them: string, hurt = ""): string {
  if (men.ferried!.leader === "ashore") return `${capital(firstLieutenantOf(world))} has been round ${them} with a lantern and has counted them twice, and by his count ${left === 1 ? "one is" : `${countWords(left)} are`} still ashore${hurt}. M. de Kergoat is with ${left === 1 ? "him" : "them"}. He went back in the boat to send off the rest, and no boat has brought him away again, so that there is nobody aboard who can put a name to ${left === 1 ? "the other" : "any of the others"}.`;
  return `M. de Kergoat has been round${them === "them" ? " them" : ""} with a lantern and a list, and has given you the ${left === 1 ? "name of the one who is" : `names of ${theCount(left)} who are`} still ashore${hurt}. He does not ask you what can be done for them, for the Republicans are hunting that shore, and he knows how far it is from that wood to the next one.`;
}

/** Those aboard when some of them are hurt (hurt-first.ts), and what their officer has to say of those who are not. */
function hurtBelow(world: World, men: ShoreParty): string {
  const f = men.ferried!, n = f.aboard, h = f.hurtAboard ?? 0, left = men.count - n, sound = n - h - (f.towed ?? 0), off = f.towed ? "have been brought off" : "are aboard";
  const close = "lie between decks so close together that the surgeon has to step over one man to come to the next. The royalists' doctor and the three sisters have been among them since the first boat";
  const who = sound || f.towed ? `${left ? `${capital(countWords(n))} of ${theCount(men.count)} ${off}` : `All ${theCount(men.count)} ${off}`}. ${capital(theCount(h))} who are hurt or sick ${close}${!sound ? "" : `, and ${sound === 1 ? "the one sound man has" : `${theCount(sound)} sound men have`} gone up into the waist to leave them the room, where the cook has taken ${sound === 1 ? "him" : "them"} something hot`}.${launchAstern(f.towed)}`
    : `${capital(countWords(n))} of ${theCount(men.count)} are aboard, all of them hurt or sick, and they ${close}.`;
  return left
    ? `${who} ${stillAshore(world, men, left, "the men", `, ${hurtOf(left, (f.hurt ?? 0) - h)}`)}`
    : `${who} The arms that Captain d'Auvergne has found for them are in the hold, and when M. de Kergoat hears of it he takes a lantern and goes down to look at the cases before he will eat.`;
}

/** Told of the pilot's channel alone, with the four ashore; nothing elsewhere. */
export function nightOutWords(world: World): string[] {
  const four = world.shoreParties?.find((p) => p.kind === "passengers"), men = soldiersOf(world);
  if (!world.channel || !men || four?.where !== "ashore") return [];
  const n = men.ferried!.aboard, towed = men.ferried!.towed ?? 0, all = theCount(men.count), left = men.count - n, sick = men.ferried!.hurt !== undefined;
  const away = `By ${hour(world.t + OUT_OF_SIGHT)} the land is out of sight astern, and the hands who have been at the braces and the lead since the afternoon are sent below. You give ${firstLieutenantOf(world)} a course that will keep her out of sight of the coast, and stay on deck until you are sure that nothing has come out after you.`;
  const below = (who: string) => `${who} are between decks, sitting wherever there is room for a man to sit, and the galley fire has been lit again to give them something hot, for most of them came over the gunwale wet to the waist.`;
  // With the ship outside, one load comes down for the boats, and he had been told of twenty-two (played on the page, 2026-12-29).
  const most = men.ferried!.most, some = most !== undefined && most < men.count ? most : 0;
  // Who waited are those who were left there, and not the men who were aboard by then (a night's play, 2027-01-01: all but ten).
  const waited = Math.max(0, (most ?? men.count) - n);
  const day = world.t + OUT_OF_SIGHT > DAYBREAK, lay = whileAground(world), sand = lay ? [`The Pelican lay ${lay.words}${waited && n && lay.waiting ? `, while ${countWords(waited)} of the men whom you had come for waited upon the beach` : ""}.`] : [];
  const soldiers = sick && n ? hurtBelow(world, men) : !left
    ? `${below(towed ? `${capital(countWords(n - towed))} of ${all}` : capital(all))}${launchAstern(towed)} The arms that Captain d'Auvergne has found for them are in the hold under their feet, and when M. de Kergoat hears of it he takes a lantern and goes down to look at the cases before he will eat.`
    : n ? `${below(`${capital(countWords(n - towed))} of ${all}`)}${launchAstern(towed)} ${stillAshore(world, men, left, "them")}`
    : refusedAll(world) ? `M. de Kergoat and his men, the hurt and the sound together, are back in the wood that they came out of, and ${day ? "had only what was left of the night" : "they have only until daybreak"} to find some other place to hide in. Captain d'Auvergne has arms in your hold for a company of men that he has not got, and as there is to be no letter about it you will have to tell him to his face what you said to them, and what was answered.`
    : `${some ? `${capital(countWords(some))} of ${all} came down to the beach, and` : capital(all)} waited${some ? "" : " on the beach"} for your boats until ${soldiersGone(world) ? "the tide had left the beach" : "you were gone"}${some ? ". The rest had not left the wood" : ""}, and ${day ? "had only what was left of the night" : "they have only until daybreak"} to find some other place to hide in. Captain d'Auvergne has arms in your hold for a company of men that he has not got, and as there is to be no letter about it you will have to tell him so to his face.`;
  const ashore = `The four ${four.met === false ? "are ashore" : "were met upon the beach"}, and ${world.t >= DAYBREAK ? "by now they should be" : "by the time that it is light they should be"} ten miles inland, where you can be of no more use to them until the night on which they are to be fetched.`;
  const boat = guideAway(world) ? [`The jolly boat was still pulling after you when you made sail, with one of the master's mates and four hands in her. It is twelve leagues to Jersey in an open boat, and she comes into Gorey the next afternoon with every man at his oar. The mate reports her to ${firstLieutenantOf(world)}, and does not look at you.`] : [];
  const log = "Mr Penhallow brings you the log to sign. He has written in his best hand that the Pelican stood off and on all night to annoy the enemy's coasting trade, and saw none of it; and he asks you, with a perfectly grave face, whether there is anything that you would wish to add.";
  return [away, ...sand, ...gotAwayWords(world), ...seenThereWords(world), soldiers, ashore, ...boat, log];
}

/**
 * The one night lost, with the four still aboard (the user, 2026-12-28: a later night "means destruction of the 120 man military unit and failure of the mission"): what
 * became of the men who were waiting, told as the captain comes to hear of it. With her fast on the sand he leaves her to the first lieutenant (2026-12-30: the page had one line on it); a ship that is lost there has a page of her own (sand-words.ts).
 */
export function nightLostWords(world: World): string[] {
  const men = soldiersOf(world), four = world.shoreParties?.find((p) => p.kind === "passengers");
  if (!oneNight(world) || !men || !world.service?.ended || four?.where !== "ship") return [];
  // Some of them brought off, though the four were never landed: those are aboard, and it is told of the rest alone.
  const all = theCount(men.count), n = men.ferried!.aboard, left = men.count - n, wood = !n ? [woodBeaten(all, men.ferried!.unknown)] : left ? [restBeaten(theCount(left))] : [];
  if (ours(world).ship.aground) return [
    `You leave it to ${firstLieutenantOf(world)} to get her off with the flood, who has every man on deck that can find a rope to haul upon. You go below and tell the count yourself that there is no other night for it, and that he and the others must go back with you to Jersey, and he asks you whether he may come on deck and help them to haul.`,
    ...wood,
  ];
  const lay = whileAground(world);
  return [
    `Mr Penhallow takes her out, and by ${hour(world.t + OUT_OF_SIGHT)} you can no longer make out the land astern. You go below and tell the count yourself that there is no other night for it, and that he and the others must go back with you to Jersey. ${n ? `He asks you how many of M. de Kergoat's men are aboard, and you tell him that ${left ? `there are ${countWords(n)} of them` : "they are all aboard"}.` : "He asks you only whether the men on the beach can have seen the ship."}${lay && !n ? ` She was ${lay.words}, and you tell him that they may have.` : ""}`,
    ...gotAwayWords(world),
    ...wood,
  ];
}
