/**
 * What is said on our quarterdeck of the corvette that ran ahead of her fleet and of the frigate that comes for her (docs/design/level-3-the-fight.md), for each
 * `Picket` event, in Mr Ashby's voice (docs/references/period-language.md), with the orders that would do what he proposes in brackets; what he advises when he
 * is asked; and how the day is told when it is over, by the narrator (docs/references/narrator-style-guide.md).
 */
import { compassWords, describeRelative } from "../core/angles.ts";
import * as Maths from "../core/maths.ts";
import { numberWords } from "../core/words.ts";
import { toKnots } from "../core/units.ts";
import { boatToSend } from "../orders/boats.ts";
import { minutesOff, prizeCourse } from "../orders/picket-watch.ts";
import { knownOf } from "../orders/known.ts";
import { ours, type World } from "../orders/world.ts";
import { guess, her as spoken, orderName } from "./sortie-words.ts";
import { takeOrder } from "./taking.ts";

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

export function picketWords(d: Record<string, unknown>, world: World): string {
  const p = world.picket!, her = orderName(world, p.her), where = d.rel === undefined ? "" : describeRelative(Number(d.rel)), off = d.nm === undefined ? "" : guess(Number(d.nm));
  switch (d.what) {
    case "counsel": return `That sail, sir, ${where}, ${off} off. ${d.rig ? `She's a ${d.rig} of about our size, and a Frenchman very likely` : "She's no great size, and hereabouts she's very likely a Frenchman"}. She has seen us, and she doesn't run. She's standing ${compassWords(Number(d.heading))}, straight for us or near it. Now why should she do that, with Brest not twelve leagues off? If we mean to stop her we must get across her road, and be on her own course when she comes up with us, or she'll be by. If we don't, we've only to let her go. (beat to quarters; or intercept ${her}; or hold your course)`;
    case "signals": return `She has a hoist up, sir, and it's nothing I know; and there goes a gun, with no ball in it. That's strange. There's nobody here to read it but ourselves. I think she may be signalling to somebody, sir, to the southward of us. (beat to quarters; or intercept ${her})`;
    case "past": return `She's by us, sir, ${where}, ${off} off, and running ${compassWords(p.to)} as hard as she can. She's as fast as we are. ${d.fought ? "We may go after her, but it's towards her friends." : "We'd be all day coming up with her, and the further we go the nearer she is to whoever she was talking to."} (chase ${her}; or let her go: haul our wind)`;
    case "friend": return `That's whom she was talking to, sir! A ship, ${where}, ${off} off, and she has the same flags up that the other had. It has gone past us, whatever it was. ${upIn(d.mins)} ${d.hers === "gone" ? "We've let the other go, sir, and there's nothing to keep us here." : d.hers === "fights" ? "If we're to have the other, it must be before then." : d.hers === "ours" ? `We should be gone by then, sir, and our prize with us. (signal ${her} to follow us, then steer ${courseWords(world)})` : "We should have our people in the prize, and be gone by then."}`;
    case "friend-near": return `She's a frigate, sir, and makes no secret of it: ${off} off, ${where}. ${upIn(d.mins)} ${d.hers === "gone" ? `She's twice our force, and we've no business with her. (steer ${courseWords(world)}, then make all sail)` : d.hers === "fights" ? "She's twice our force. Finish it, sir, or leave it. (board her on the quarter; or haul off)" : d.hers === "ours" ? `(signal ${her} to follow us, then steer ${courseWords(world)})` : "(make all sail)"}`;
    case "friend-up": return `The frigate's ${off} off, sir, ${where}. ${d.hers === "ours" ? "She'll have the prize, if she doesn't have us both. We can stand between them for a while, or save the ship." : "We can't fight the two of them."} (steer ${courseWords(world)}, then make all sail)`;
    case "leaving": return `${cap(her)} is ${off} off now, sir, ${where}, and there's nobody of ours in her. If we leave her they'll have their colours up again. (make for ${her}; or send the cutter to take possession of her)`;
    case "friend-back": return `She's hauled her wind, sir, the frigate: she's given us up. I suppose she's wanted where she came from.`;
    case "ours": return `She's ours, sir, and Mr Lisle has her. ${d.friend ? `But there's that frigate, ${guess(Number((d.friend as { nm: number }).nm))} off.` : "There was somebody to the southward that she was signalling to, and he'll have heard all this."} I'd have her follow us, and be away ${courseWords(world)} as fast as the slower of us can go. (signal ${her} to follow us, then steer ${courseWords(world)})`;
    case "over": return overWords(String(d.how), world);
    default: return "";
  }
}

function overWords(how: string, world: World): string {
  const her = spoken(world, world.picket!.her), Her = cap(her);
  switch (how) {
    case "away": return "There's nothing after us now, sir, and we have her.";
    case "left": return `${Her} has her colours up again, sir. We've lost her.`;
    case "retaken": return `They've got ${her} back, sir, and Mr Lisle with her.`;
    case "by": return `We've done with ${her}, sir. She's away to her friends.`;
    default: return "It's no use, sir. They have us.";
  }
}

/** What the captain is advised now, when he asks; null where the fight's own advice is the better (boarding-words.ts). */
export function picketAdvice(world: World): string | null {
  const p = world.picket;
  if (!p || p.watch?.over) return null;
  const me = ours(world), her = world.ships.find((v) => v.id === p.her)!, cv = world.convoy?.vessels.find((x) => x.id === p.her), friend = world.ships.find((v) => v.id === p.frigate), seen = !!friend && !!knownOf(me, friend.id) && p.friend.mood !== "standing";
  const named = orderName(world, her.id), mins = friend && seen ? minutesOff(world, friend) : null;
  if (cv?.state === "struck") {
    if (p.watch?.possess !== undefined) return "Our people are going through her now, sir. Give them a few minutes, and she's ours. (wait 3)";
    const boat = boatToSend(world, her.id);
    return boat ? `She's struck, sir, but she's not ours till we've people in her. (${takeOrder(named, boat.name)}; or lay ${named} aboard)` : `Lay her aboard, sir, and put our people into her over the rail. (lay ${named} aboard)`;
  }
  if (cv?.state === "taken") return `I'd be off ${courseWords(world)} with the two of us, sir${mins === null ? "" : `: the frigate will be up in ${about(mins)} if we stay as we are`}. (signal ${named} to follow us, then steer ${courseWords(world)}, then make all sail)`;
  if (p.action !== undefined || Maths.hypot(her.ship.x - me.ship.x, her.ship.y - me.ship.y) < 900) return null;
  if (!knownOf(me, her.id)) return "There's nothing to be seen yet, sir. I'd lie as we are till there's light enough to see by. (next)";
  return `If you want her, sir, we must be across her road and on her own course as she comes up with us. If you don't, we've only to hold on. She steers for the south-south-west, and ${toKnots(her.ship.u) > 5 ? "she's in a hurry" : "she's coming on"}. (beat to quarters; or intercept ${named}; or hold your course)`;
}

/** The day as it is told when it is over. */
export function picketReport(world: World): string[] {
  const p = world.picket!, w = p.watch!, how = w.over!.how, me = ours(world).ship.name, f = w.fought, c = f?.cost, r = ours(world).rulings;
  const killed = c?.killed ?? r?.killed ?? 0, wounded = c?.wounded ?? r?.wounded ?? 0, news = p.friend.from !== undefined;
  // Nobody learnt her name who was never in her.
  const her = f || w.taken !== undefined ? `the ${nameOf(world, p.her)}` : spoken(world, p.her), Her = cap(her);
  const bill = killed + wounded === 0 ? "You have lost nobody by it." : `It has cost you ${[killed ? `${n(killed)} killed` : "", wounded ? `${n(wounded)} wounded` : ""].filter(Boolean).join(" and ")}${c && c.hersDown >= 5 ? `, and ${her} ${n(Math.round(c.hersDown / 5) * 5)} or so` : ""}.`;
  const ahead = news ? "What she had to tell went before her, by flags and by guns, to the frigate, and from the frigate to somebody further off whom you have not seen." : "To whom she was making her signals you do not know.";
  const took = f && (f.how === "carried" || f.how === "struck") ? `${f.how === "carried" ? "You carried her over her own rail" : "She struck to you"} after ${n(f.minutes)} minutes` : "";
  switch (how) {
    case "away": return [
      `${took || "She is yours"}, and ${p.friend.mood === "back" ? "the frigate, which had been three hours making for the smoke, has hauled her wind and gone back to where she is wanted" : "the frigate, if she has come up to where the smoke was, has found some broken hammock boards there and a hat"}. ${Her} follows you under what sail she can set, with Mr Lisle on her quarterdeck, ${n(w.men ?? 0)} of your people to work her, and the rest of hers under the hatches.`,
      `${bill} ${ahead} A corvette does not go out alone to look for a fleet of her own, and in the desk in her cabin, which her captain had not time to empty, there is a signal book with the numbers of more ships in it than you have ever seen together.`,
    ];
    case "left": return [`${took || "She struck to you"}, and ${w.theirs ? `you were not in her when it mattered. The frigate has come up with ${her} and put her own people aboard, and her colours are flying again` : `you left her with nobody of yours in her. Her own people have hoisted her colours again, and are making sail to the southward`}.`, `${bill} ${ahead}`];
    case "retaken": return [`${took || "She was yours"}, and for an hour or so ${her} was a King's ship. The frigate was the faster. Mr Lisle hauled down what he had hoisted when she was within pistol shot, there being nothing else that he could do, and he and his ${n(w.men ?? 0)} men are prisoners in her.`, `${bill} ${ahead}`];
    case "by": return [
      p.action !== undefined || f ? `${Her} has got clear of you, and the last that you see of her is her topsails to the southward, with the smoke of the fight still hanging about where you lie.` : `${Her} goes by, and in half an hour there is nothing of her above the water but her topgallant sails. Nobody in the ${me} can say what she was doing there, or why she was in such haste to be somewhere else.`,
      `${bill} ${ahead} You carry M. de Kergoat and his men to Plymouth, and when it is known there, ten days after, what was at sea that morning to the westward of Ushant, there will be some who ask what the ${me} was doing.`,
    ];
    default: return [`The ${me} is taken. Her people are sent below in their own ship with a French sentry at each hatchway, and the soldiers are taken out of her first, and not with the others.`, `${bill} ${ahead}`];
  }
}
