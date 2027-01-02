/**
 * What is said on our quarterdeck of the corvette that ran ahead of her fleet and of the frigate that comes for her (docs/design/level-3-the-fight.md), for each
 * `Picket` event, in Mr Ashby's voice, and the master's for how far off the frigate is and when she would be up, which is told and nothing advised upon it (docs/references/period-language.md), with the orders that would do what he proposes in brackets; what he advises when he
 * is asked; and how the day is told when it is over, by the narrator (docs/references/narrator-style-guide.md).
 */
import { compassWords, describeRelative } from "../core/angles.ts";
import * as Maths from "../core/maths.ts";
import { numberWords } from "../core/words.ts";
import { rangeTo, relativeBearing } from "../core/relative.ts";
import { CABLE, NAUTICAL_MILE, toKnots } from "../core/units.ts";
import { boatToSend } from "../orders/boats.ts";
import { comingIn, frigateUpon } from "../orders/picket-friend.ts";
import { OF_THE_LINE, prizeCourse } from "../orders/picket-watch.ts";
import { knownOf } from "../orders/known.ts";
import { ours, type World } from "../orders/world.ts";
import { guess, her as spoken, orderName } from "./sortie-words.ts";
import { takeOrder } from "./taking.ts";

/** From here the long sixes may do something to her rigging (m). ESTIMATE. */
const CHASE_GUNS = 8 * CABLE;

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const n = (x: number): string => numberWords(Math.round(x));
const nameOf = (world: World, id: string): string => world.ships.find((v) => v.id === id)?.ship.name ?? "";
/** So many minutes, by guess: "half an hour", "two hours". */
function about(mins: number): string {
  if (mins < 8) return "five minutes";
  if (mins < 13) return "ten minutes";
  if (mins < 23) return "a quarter of an hour";
  if (mins < 38) return "half an hour";
  if (mins < 53) return "three quarters of an hour";
  if (mins < 75) return "an hour";
  if (mins < 105) return "an hour and a half";
  return mins < 150 ? "two hours" : "three hours or more";
}
const upIn = (mins: unknown): string => (typeof mins === "number" ? `She'll be up with us in ${about(mins)}, as we're going now.` : "She's gaining nothing on us as we're going now.");
/** The course the two of them should sail to be rid of the frigate, as an order has it. */
const courseWords = (world: World): string => compassWords(prizeCourse(world));
/** What gets the two of us away: the course, the sail, and the prize in our wake. The signal last: a course said after it is signalled to her, and not steered by us. By semicolons, which the page makes one button of (laid.ts): as one order it is too long for any. */
const awayOrders = (world: World, her: string): string => `steer ${courseWords(world)}; make all sail; signal ${her} to follow us`;

/** What her coming means, by how it stands with the corvette: the fact, and nothing advised upon it. */
function friendMeans(d: Record<string, unknown>, world: World): string {
  const p = world.picket!, her = orderName(world, p.her);
  if (d.hers === "fights") return Number(d.mark) === 0 ? " That's two of them on us." : ` ${cap(her.replace(/^(?!the )/i, "the "))} isn't beaten yet, and we'd have two of them to fight.`;
  if (d.hers === "struck") return p.watch?.possess !== undefined ? "" : ` There's nobody of ours in ${her.replace(/^(?!the )/i, "the ")} yet.`;
  return Number(d.mark) === 0 ? " She's a heavier ship than we are." : d.hers === "ours" ? " She'd have the prize under her guns as well as ourselves." : " She's a heavier ship than we are, and we'd have her to ourselves.";
}
export function picketWords(d: Record<string, unknown>, world: World): string {
  const p = world.picket!, her = orderName(world, p.her), where = d.rel === undefined ? "" : describeRelative(Number(d.rel)), off = d.nm === undefined ? "" : guess(Number(d.nm));
  switch (d.what) {
    case "counsel": return `That sail, sir, ${where}, ${off} off. ${d.rig ? `She's a ${d.rig} of about our size, and a Frenchman very likely` : "She's no great size, and hereabouts she's very likely a Frenchman"}. She has seen us, and she doesn't run. She's standing ${compassWords(Number(d.heading))}, straight for us or near it. Now why should she do that, with Brest not twelve leagues off? If we mean to stop her we must get across her road, and be on her own course when she comes up with us, or she'll be by. If we don't, we've only to let her go. (beat to quarters; or make all plain sail, then intercept ${her}; or hold your course)`;
    case "signals": return `She has a hoist up, sir, and it's nothing I know; and there goes a gun, with no ball in it. That's strange. There's nobody here to read it but ourselves. I think she may be signalling to somebody, sir, to the southward of us. (beat to quarters; or intercept ${her})`;
    case "past": return `She's by us, sir, ${where}, ${off} off, and running ${compassWords(p.to)} as hard as she can. She's as fast as we are. ${d.fought ? "We may go after her, but it's towards her friends." : "We'd be all day coming up with her, and the further we go the nearer she is to whoever she was talking to."}${Number(d.nm) * NAUTICAL_MILE < 1.3 * CHASE_GUNS ? " But our long sixes may reach her yet from the bow ports, if they're laid at her rigging." : ""} (chase ${her}; or haul our wind)`;
    case "friend": return `There's a ship, sir, ${where}, ${off} off: three masts, and her topgallant sails are all that's to be seen of her from aloft. She has three flags up, the same that the other had, and she's standing for us. ${upIn(d.mins)}`;
    case "friend-near": return `That ship's a frigate, sir, ${where}, ${off} off now. ${upIn(d.mins)}`;
    case "friend-up": return `The frigate's ${off} off, sir, ${where}. ${upIn(d.mins)}`; // (asked, with the prize in company: prize-answer.ts)
    case "friend-in": return `${Number(d.mark) === 0 ? `The frigate's within gunshot of us, sir, ${where}.` : `The frigate will be up with us in ${about(Number(d.mins))}, sir, as we're going now. She's ${off} off, ${where}.`}${friendMeans(d, world)}`;
    case "friend-level": return `The frigate's no nearer than she was ten minutes ago, sir: ${off} off, ${where}. She'll not be up with us while we go on like this.`;
    case "leaving": return `${cap(her)} is ${off} off now, sir, ${where}, and there's nobody of ours in her. If we leave her they'll have their colours up again. (make for ${her}; or send the cutter to take possession of her)`;
    case "friend-back": return "The frigate has hauled her wind, sir. She's standing away from us.";
    case "fleet": return `Deck there! Another sail, to the southward${d.past ? ", a long way beyond that frigate" : ""}! There's two of 'em together! No, there's more than that!`;
    case "line": return `They're ships of the line, sir! Three masts, all of them, and two decks of guns! I can count ${n(Number(d.count))}, with frigates about them, and they're standing to the westward.`;
    case "line-off": return `They're far to leeward of us, sir, and it would take the nearest of them most of the day to beat up to us.${d.mins === undefined ? "" : ` The frigate's the near one. ${upIn(d.mins)}`}`;
    case "ours": return `She's ours, sir, and ${p.watch?.officer ?? "Mr Lisle"} has her. She'll do as she's signalled. (${awayOrders(world, her)})`;
    case "over": return overWords(String(d.how), world);
    default: return "";
  }
}

function overWords(how: string, world: World): string {
  const her = spoken(world, world.picket!.her), Her = cap(her);
  switch (how) {
    case "away": return "There's nothing after us now, sir, and we have her.";
    case "left": return `${Her} has her colours up again, sir. We've lost her.`;
    case "retaken": return `They've got ${her} back, sir, and ${world.picket!.watch?.officer ?? "Mr Lisle"} with her.`;
    case "by": return `We've done with ${her}, sir. She's away to her friends.`;
    default: return "It's no use, sir. They have us.";
  }
}

/** What the captain is advised now, when he asks; null where the fight's own advice is the better (boarding-words.ts). */
export function picketAdvice(world: World): string | null {
  const p = world.picket;
  if (!p || p.watch?.over) return null;
  const me = ours(world), her = world.ships.find((v) => v.id === p.her)!, cv = world.convoy?.vessels.find((x) => x.id === p.her), friend = world.ships.find((v) => v.id === p.frigate), seen = !!friend && !!knownOf(me, friend.id) && p.friend.mood !== "standing";
  const named = orderName(world, her.id), mins = friend && seen && p.friend.mood !== "back" ? comingIn(world, friend) : null;
  const upon = frigateUpon(world), the = named.replace(/^(?!the )/i, "the "), theirs = friend ? orderName(world, friend.id) : "", under = upon ? `${guess(rangeTo(me.ship, upon.ship) / NAUTICAL_MILE)} off, ${describeRelative(relativeBearing(me.ship, upon.ship))}` : "";
  if (cv?.state === "struck") {
    if (p.watch?.possess !== undefined) return "Our people are going through her now, sir. Give them a few minutes, and she's ours. (wait 3)";
    // Under the frigate's guns no people are to be put into her on his advice: what there is to choose between, and the captain chooses.
    if (upon) return `She's struck, sir, and there's nobody of ours in her. The frigate has us under her guns, ${under}. We can fight her, or get clear. (engage ${theirs}; or haul off and refit)`;
    const boat = boatToSend(world, her.id), soon = mins === null ? "" : ` The frigate will be up with us in ${about(mins)}.`;
    return boat ? `She's struck, sir, but she's not ours till we've people in her.${soon} (${takeOrder(named, boat.name)}; or lay ${named} aboard)` : `Lay her aboard, sir, and put our people into her over the rail.${soon} (lay ${named} aboard)`;
  }
  if (cv?.state === "taken") return `I'd be off ${courseWords(world)} with the two of us, sir${mins === null ? "" : `: the frigate will be up in ${about(mins)} if we stay as we are`}. (${awayOrders(world, named)})`;
  if (upon) return `There are two of them on us now, sir. ${cap(the)} isn't beaten, and the frigate's ${under}. We can fight on and take the frigate's fire while we do it, or turn our guns on the frigate, or get clear of them both. (fire as they bear; or engage ${theirs}; or haul off and refit)`;
  if (p.action !== undefined || Maths.hypot(her.ship.x - me.ship.x, her.ship.y - me.ship.y) < 900) return null;
  if (!knownOf(me, her.id)) return "There's nothing to be seen yet, sir. I'd lie as we are till there's light enough to see by. (next)";
  if (p.mood === "running" && rangeTo(her.ship, me.ship) < CHASE_GUNS) return `She'll not stop for us to come up with her, sir. But our two long sixes would reach her from the bow ports, and a topmast gone would bring her to us. (shift guns to the bow ports; aim at her rigging; fire as they bear)`;
  return `If you want her, sir, we must be across her road and on her own course as she comes up with us. If you don't, we've only to hold on. She steers for the south-southwest, and ${toKnots(her.ship.u) > 5 ? "she's in a hurry" : "she's coming on"}. (beat to quarters; or make all plain sail, then intercept ${named}; or hold your course)`;
}

/** The day as it is told when it is over. */
export function picketReport(world: World): string[] {
  const p = world.picket!, w = p.watch!, how = w.over!.how, me = ours(world).ship.name, f = w.fought, c = f?.cost, r = ours(world).rulings;
  // As the surgeon has them by now: men are hit, and die, after she is carried.
  const killed = Math.max(c?.killed ?? 0, r?.killed ?? 0), wounded = Math.max(c?.wounded ?? 0, r?.wounded ?? 0), news = p.friend.from !== undefined, has = w.officer ?? "Mr Lisle";
  // The fleet hailed from the masthead, and then the ships of it told over.
  const hailed = w.told.fleet !== undefined, counted = w.told.line !== undefined, line = counted ? `the ${n(OF_THE_LINE)} ships of the line that Mr Hext counted to the southward` : "the ships that were hailed to the southward";
  // Nobody learnt her name who was never in her.
  const her = f || w.taken !== undefined ? `the ${nameOf(world, p.her)}` : spoken(world, p.her), Her = cap(her);
  const bill = killed + wounded === 0 ? "You have lost nobody by it." : `It has cost you ${[killed ? `${n(killed)} killed` : "", wounded ? `${n(wounded)} wounded` : ""].filter(Boolean).join(" and ")}${c && c.hersDown >= 5 ? `, and ${her} ${n(Math.round(c.hersDown / 5) * 5)} or so` : ""}.`;
  const ahead = hailed ? `What she had to tell went before her, by flags and by guns, to the frigate, and from the frigate to ${line}.` : news ? "What she had to tell went before her, by flags and by guns, to the frigate, and from the frigate to somebody further off whom you have not seen." : "To whom she was making her signals you do not know.";
  const took = f && (f.how === "carried" || f.how === "struck") ? `${f.how === "carried" ? "You carried her over her own rail" : "She struck to you"} after ${n(f.minutes)} minutes` : "";
  switch (how) {
    case "away": return [
      `${took || "She is yours"}, and ${p.friend.fought !== undefined ? `the frigate, which came up and fought you for her, ${p.friend.mood === "back" ? "has hauled her wind and gone back to where she is wanted" : "is out of sight astern"}` : p.friend.mood === "back" ? "the frigate, which had been three hours making for the smoke, has hauled her wind and gone back to where she is wanted" : "the frigate, if she has come up to where the smoke was, has found some broken hammock boards there and a hat"}. ${Her} follows you under what sail she can set, with ${has} on her quarterdeck, ${n(w.men ?? 0)} of your people to work her, and the rest of hers under the hatches.`,
      `${bill} ${ahead} ${hailed ? "In" : "A corvette does not go out alone to look for a fleet of her own, and in"} the desk in her cabin, which her captain had not time to empty, there is a signal book with the numbers of more ships in it than you have ever seen together.`,
    ];
    case "left": return [`${took || "She struck to you"}, and ${w.theirs ? `you were not in her when it mattered. The frigate has come up with ${her} and put her own people aboard, and her colours are flying again` : `you left her with nobody of yours in her. Her own people have hoisted her colours again, and are making sail to the southward`}.`, `${bill} ${ahead}`];
    case "retaken": return [`${took || "She was yours"}, and for an hour or so ${her} was a King's ship. The frigate was the faster. ${cap(has)} hauled down what he had hoisted when she was within pistol shot, there being nothing else that he could do, and he and his ${n(w.men ?? 0)} men are prisoners in her.`, `${bill} ${ahead}`];
    case "by": { if (hailed) return [
      `${Her} has got clear of you, and the last that you see of her is her topsails to the southward, with the smoke of the fight still hanging about where you lie.`,
      `${bill} ${ahead} You know now what it was that she was looking out for.`,
    ];
    // Let go by, she is gone in half an hour: longer, and he went after her.
    const since = (w.over!.t - (w.told.by ?? w.over!.t)) / 60, chased = since > 45 ? since : 0;
    return [
      p.action !== undefined || f ? `${Her} has got clear of you, and the last that you see of her is her topsails to the southward, with the smoke of the fight still hanging about where you lie.` : chased ? `${Her} goes by, and you go after her. At the end of ${chased < 90 ? "an hour" : `${n(chased / 60)} hours`} you are no nearer to her than when you began, and she is no nearer to telling you what she was doing there.` : `${Her} goes by, and in half an hour there is nothing of her above the water but her topgallant sails. Nobody in the ${me} can say what she was doing there, or why she was in such haste to be somewhere else.`,
      `${bill} ${ahead} You land M. de Kergoat and his men at Plymouth on the third day, as you were ordered to.`,
      `On the last day of the year there is a newspaper in the cabin that has it from Falmouth and from Cork. A French fleet of more than forty sail came out of Brest on the night of the 16th with sixteen thousand soldiers on board, and a part of it has been lying in Bantry Bay, in the southwest of Ireland. The brig that came down on you at daybreak on the 17th, to the westward of Ushant, had been sent ahead of it to look out.`,
    ]; }
    default: return [`The ${me} is taken. Her people are sent below in their own ship with a French sentry at each hatchway, and the soldiers are taken out of her first, and not with the others.`, `${bill} ${ahead}`];
  }
}

/**
 * The painting over that report, if there is one that shows what he saw: her signal, where she got by with it; and the prize following, holed and pumping as she is painted, and so only
 * where there is water in her, and where no more of her masts is gone than the painting wants (her fore topgallant mast, which in most mornings still stands: twelve fights, 2027-01-01).
 */
export function picketPicture(world: World): { shows?: string } {
  const p = world.picket!, w = p.watch!, her = world.ships.find((v) => v.id === p.her)?.ship;
  if (w.over!.how === "by") return w.told.signal !== undefined ? { shows: "m3-signal" } : {};
  const follows = w.over!.how === "away" && !!her?.water && Object.entries(her.sectionsLost).every(([id, lost]) => !lost || id === "fore-topgallant");
  return follows ? { shows: "m3-prize" } : {};
}

/** With the frigate coming, the time there is, for whatever else is advised in the fight; "" with nothing to tell. */
export function frigateSoon(world: World): string {
  const p = world.picket, v = p && world.ships.find((x) => x.id === p.frigate);
  if (!p || !v || p.watch?.over || !knownOf(ours(world), v.id) || p.friend.mood === "standing" || p.friend.mood === "back") return "";
  const mins = comingIn(world, v);
  return mins === null || mins > 75 ? "" : ` The frigate will be up with us in ${about(mins)}.`;
}
