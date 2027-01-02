/**
 * The royalist soldiers brought off the beach on the landing night, as the week has them (docs/design/the-royalists.md, R2 and R3; the user, 2026-12-28: "the more royalists you have the easier the fort-raid missions should be ... and
 * less likely to result in marines or sailors injured and killed"; and, of what they are worth, the same day: fifty of them, and since 2026-12-30 the forty-seven that her three boats hold with ten of ours, do all for a raid that any number can, and a raid costs as much with them as without, but it is they who pay for it). How many there are, how a landing party is made up with them, who is lost, and what is said of them. Their number is a fact of the ship, counted by people: nobody calls it a score.
 * Their officer is M. de Kergoat, who is invented: a Breton gentleman, once an officer in the King's regiment of his province. A week that has none is in every way as it was before there were any.
 */
import { countWords } from "../core/words.ts";
import type { Fates, LostMen } from "./lost-men.ts";
import type { Week } from "./week.ts";
import { HURT, SOUND } from "../orders/on-the-beach.ts";
import { marinesAmong, MOST_ROYALISTS, OURS_WITH_THEM } from "../orders/raid.ts";

/** How many came aboard, how they stand now, and how many were left on the beach: `came` is the sum of the four after it. `hurt`: so many besides, who were hurt when they were brought off, and were landed at Jersey on the 29th (docs/design/the-wounded-first.md); absent in a week from before there were any, in which `came` is everybody. `died`: so many of the hurt died on the passage there (books/hurt.ts), and were not landed alive. */
export interface Royalists { came: number; fit: number; wounded: number; dead: number; missing: number; left: number; hurt?: number; died?: number; /** None of them came, for the captain would not have the hurt before the sound (orders/kergoat-leave.ts). */ refused?: true; /** Their officer is in France: he went back to the beach for the rest of them, or with them all, and she sailed without him (the user, 2027-01-01). Absent, he came. */ leader?: "ashore" }
export const THEIR_OFFICER = "M. de Kergoat";
/** Who speaks for them when he is not there: the army surgeon who came off that beach with the hurt (books/hurt.ts). He has no English, and commands nobody: on shore they take their orders from whichever of ours has the party. */
export const THEIR_DOCTOR = "the doctor";
type Led = Pick<Royalists, "leader"> | undefined;
/** Their officer is with them. */
export const ledBy = (r: Led): boolean => r?.leader !== "ashore";
/** Who speaks for them. */
export const spokesman = (r: Led): string => (ledBy(r) ? THEIR_OFFICER : THEIR_DOCTOR);
/** Them, by his name or without it: "M. de Kergoat's people", "the Bretons". */
export const theirPeople = (r: Led, what = "people"): string => (ledBy(r) ? `${THEIR_OFFICER}'s ${what}` : "the Bretons");
/** The same after a number of them: "two of M. de Kergoat's", "two of the Bretons". */
export const ofTheirs = (r: Led): string => (ledBy(r) ? `${THEIR_OFFICER}'s` : "the Bretons");
/** So many wait on the beach (the-royalists.md, "Settled from that"; ESTIMATE). */
export const ON_THE_BEACH = 120;
export const royalistsOf = (came: number, left = Math.max(0, ON_THE_BEACH - came)): Royalists => ({ came, fit: came, wounded: 0, dead: 0, missing: 0, left });

/** Those on the beach on the night of the 28th, the hurt and the sound (orders/on-the-beach.ts). */
export { HURT, SOUND };
/** The week's people of a night in which the hurt were told apart: the sound men alone are in the ship. */
export const soundOf = (brought: number, hurt: number): Royalists => ({ ...royalistsOf(brought - hurt, Math.max(0, HURT + SOUND - brought)), hurt });
/** Everybody who was brought off that beach, the hurt among them. */
export const allBrought = (r: Pick<Royalists, "came" | "hurt">): number => r.came + (r.hurt ?? 0);
/** Of those, the ones who were put on shore alive at Gorey. */
export const landedAtGorey = (r: Pick<Royalists, "came" | "hurt" | "died">): number => allBrought(r) - (r.died ?? 0);

/** How the officers think of their number: with fewer than twenty of them our own people fall as often as they do; and fifty brought off the beach is many (the user, 2026-12-28). */
export const FEW = 20, MANY = 50;
/** A full party has so many of them in it, and does all for a raid that can be done, so that a place may be thought of which nobody would try without them: as many as one trip of her boats holds with ten of ours (src/orders/raid.ts). */
export const FULL = MOST_ROYALISTS;

/** Those landed when there are none of them. With them ten of ours go, the officer and those who lay the powder; if that does not come to fifty in all, our own make up the number, and the marines are of those. */
export const LANDED = 50;
/** The most who land: what the launch, the cutter and the jolly boat hold in one trip. */
export const PARTY_FULL = OURS_WITH_THEM + FULL;
/** The party that lands: how many of ours, and how many of theirs. Any more stay in the ship for another night. With fewer `seats` (the launch's carronade, T292) it is the royalists who stay, for ours carry the powder. */
export function partyOf(fit: number, seats = PARTY_FULL): { ours: number; theirs: number; all: number } {
  const all = Math.min(fit, FULL), ours = Math.min(seats, Math.max(OURS_WITH_THEM, LANDED - all)), theirs = Math.min(all, seats - ours);
  return { ours, theirs, all: ours + theirs };
}
/** How many of the lent marines land with a party: the others stay in the ship. */
export const marinesLanded = (lent: number, party: { ours: number }): number => marinesAmong(lent, party.ours);
/** What they do for a raid, from nothing to one: their numbers, that they know the ground, and that a sentry is answered in French. All of it with a full party, which does what fifty of them did with twenty of ours (the user, 2026-12-28 and 30), and no more with more. */
export const helpOf = (fit: number, seats = PARTY_FULL): number => partyOf(fit, seats).theirs / FULL;

/** Her company (the Albatross class's complement); and so many of them must be left in the ship to work her, when a party is on shore (ESTIMATE). */
export const COMPANY = 121;
const TO_WORK_HER = 30;
/** Whether she has too few of her own left on their feet to land a party. It is asked only in a week that goes by the user's rule for the losses of a raid: in any other they are never so many. */
export const shortOfHands = (w: Week): boolean => (!!w.royalists || !!w.alarmed) && COMPANY - w.killed - w.wounded < partyOf(w.royalists?.fit ?? 0).ours + TO_WORK_HER;

/** So many on the surgeon's list, ours and theirs. */
export const onList = (w: Week): number => w.wounded + (w.royalists?.wounded ?? 0);

/** Those lost, taken from the fit. */
export function takeOff(r: Royalists, f: Fates): void { r.fit = Math.max(0, r.fit - f.killed - f.wounded - f.missing); r.wounded += f.wounded; r.dead += f.killed; r.missing += f.missing; }

/** A party that has lost more than this share of its number killed has lost too many to carry them down to the boats (ESTIMATE: above what an ordinary raid costs). */
const TOO_MANY = 0.15;
/** What became of the dead of a raid: brought off to be buried at sea, unless the party was driven off or had too many to carry (the user, 2026-12-28). Undefined, if nobody was killed. */
export function deadOf(l: LostMen, beaten: boolean, party: number): "brought" | "left" | undefined {
  const n = l.marines.killed + l.seamen.killed + (l.leader === "killed" ? 1 : 0) + (l.royalists?.killed ?? 0);
  return n ? (beaten || n > party * TOO_MANY ? "left" : "brought") : undefined;
}

const cap = (s: string) => `${s[0]!.toUpperCase()}${s.slice(1)}`, some = (n: number, one: string, many: string) => (n === 1 ? one : many);
const list = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
/** "two killed and one wounded"; empty, if nobody was lost. */
const fates = (f: Fates, hurt: string): string => list([[f.killed, "killed"], [f.wounded, hurt], [f.missing, "missing"]].flatMap(([n, w]) => (n ? [`${countWords(n as number)} ${w}`] : [])));
/** Our own losses, the marines, the seamen and the officer who led together. */
export const oursOf = (l: LostMen): Fates => ({ killed: l.marines.killed + l.seamen.killed + (l.leader === "killed" ? 1 : 0), wounded: l.marines.wounded + l.seamen.wounded + (l.leader === "wounded" ? 1 : 0), missing: l.marines.missing + l.seamen.missing });
/** What it cost, ours and theirs told apart, in one of two ways; of ours, besides the officer who led, if he fell and has been spoken of already. */
export function costApart(l: LostMen, way = 0, leader?: "killed" | "wounded", r?: Led): string {
  const all = oursOf(l), besides = leader ? " besides" : "", ours = fates({ ...all, ...(leader ? { [leader]: all[leader] - 1 } : {}) }, way ? "hurt" : "wounded"), theirs = fates(l.royalists ?? { killed: 0, wounded: 0, missing: 0 }, way ? "hurt" : "wounded"), K = ofTheirs(r), has = ledBy(r) ? `${THEIR_OFFICER} has` : "the Bretons have";
  if (!ours && !theirs) return leader ? (way ? `The others are whole, sir, and so are ${K}.` : `There's nobody else hurt, sir, of ours or of ${K}.`) : way ? `Everybody is aboard, sir, theirs and ours, and nobody has a scratch.` : `Nobody is hurt, sir, of ours or of ${K}.`;
  if (!ours) return way ? `${cap(has)} ${theirs}, sir, and we have nobody${leader ? " else" : ""} so much as scratched.` : `None ${leader ? "else " : ""}of ours is hurt, sir; ${has} ${theirs}.`;
  if (!theirs) return way ? `We have ${ours}${besides}, sir, and ${has} not lost a man.` : `Of our own people, ${ours}${besides}, sir, and none of ${K}.`;
  return way ? `${cap(has)} ${theirs}, sir, and we have ${ours}${besides}.` : `Of our own people, ${ours}${besides}, sir; of ${K}, ${theirs}.`;
}
/** What was done with the dead, after the losses. */
export const deadWords = (d: "brought" | "left" | undefined, n: number): string => (!d ? "" : d === "brought" ? ` The dead ${some(n, "man was", "were")} brought off.` : ` The dead ${some(n, "man was", "were")} left where ${some(n, "he", "they")} fell, for there was no carrying ${some(n, "him", "them")}.`);

/** What the landing night brought, told as the week opens. Nothing, for a week with none of it in it. */
export function openingWords(w: Week): string {
  // From Gorey, what was done on that beach was told there (books/gorey.ts).
  if (w.gorey) { const n = w.royalists?.came ?? 0; return n && !ledBy(w.royalists) ? ` ${cap(countWords(n))} sound ${some(n, "man", "men")} of the royalist army ${some(n, "is", "are")} aboard, with their doctor, and ${some(n, "he is", "they are")} to go in with your landing parties. ${THEIR_OFFICER}, who had the command of them, is in France.` : n ? ` ${THEIR_OFFICER} is aboard with ${countWords(n)} sound ${some(n, "man", "men")} of the royalist army, and ${some(n, "he is", "they are")} to go in with your landing parties.` : " There is nobody in her but her own people."; }
  const r = w.royalists, light = !w.alarmed ? "" : w.afloat ? " The ship herself was still inside the sands there when it was light." : " The ship herself lay on the sand there until it was light.";
  const sand = `${light}${w.shelled ? " She was fired into there by a single gun on the beach, and the people, who have always something to say about everything, have nothing to say about that." : ""}`; if (!r) return sand;
  const n = (x: number) => countWords(x), left = r.left ? ` ${cap(n(r.left).replace(/^a /, "the "))} more were on the beach when the last boat came away.` : "";
  return r.came ? ` ${THEIR_OFFICER}, who was once an officer in the King's regiment of Brittany, came off the same beach with ${n(r.came)} ${some(r.came, "soldier", "soldiers")} of the royalist army, and they are to go in with your landing parties this week.${left}${sand}`
    : ` ${cap(n(r.left))} soldiers of the royalist army were waiting on the same beach to be brought off, and they are still there.${sand}`;
}

/** The day on which the first lieutenant speaks of the crowd on his deck: the first morning on which there are orders to give. */
const firstDay = (w: Week) => (w.log[0]?.outcome === "repaired" ? 2 : 1);

/** What is said of them at eight, by the first lieutenant, after the state of the ship. */
export function musterWords(w: Week): string {
  const r = w.royalists, short = shortOfHands(w) ? ` We've not the hands to land a party, sir, and work the ship as well. It must be something else, until the surgeon can give us some of them back.` : ""; if (!r?.came) return r?.left && !w.gorey && w.day === firstDay(w) ? ` I had the cable tier cleared for ${countWords(r.left)} soldiers, and it's empty. They are on that beach yet, or in the wood behind it, and it's daylight there now.${short}` : short;
  if (w.gorey && w.day === firstDay(w) && !ledBy(r)) return `${r.came >= FEW ? ` There are ${countWords(r.came)} of the Bretons to land, and they have the berths that the hurt lay in. They had a night's sleep on shore, which is more than the watch had, and I've put them to clean muskets. They do it as well as I could wish, sir, and nobody has to tell them.` : ` ${cap(countWords(r.came))} of the Bretons ${some(r.came, "is", "are")} to go in with ours, and ${some(r.came, "has a berth", "have berths")} where the hurt lay.`}${short}`;
  if (w.gorey && w.day === firstDay(w)) return `${r.came >= FEW ? ` ${THEIR_OFFICER} has ${countWords(r.came)} men to land, and they have the berths that the hurt lay in. They had a night's sleep on shore, which is more than the watch had, and I've put them to clean muskets.` : ` ${cap(countWords(r.came))} of ${THEIR_OFFICER}'s men ${some(r.came, "is", "are")} to go in with ours, and ${some(r.came, "has a berth", "have berths")} where the hurt lay.`}${short}`;
  if (w.day === firstDay(w)) return r.came >= MANY ? ` We've ${countWords(r.came)} of ${THEIR_OFFICER}'s soldiers asleep on the deck between the guns, sir, and the watch can't get to a brace without treading on a Breton. She's a hard ship to work with so many in her, but I'll manage it.`
    : r.came >= FEW ? ` There are ${countWords(r.came)} of ${THEIR_OFFICER}'s soldiers asleep between the guns, sir, with their wet clothes hung on everything that will hold them. She's the harder to work for it, but I'll manage it.`
    : ` ${cap(countWords(r.came))} of ${THEIR_OFFICER}'s soldiers ${some(r.came, "is", "are")} asleep under the boats, sir, and in the way of everybody who wants a rope. I'll manage it.`;
  const ill = r.wounded ? `, and ${countWords(r.wounded)} with the surgeon` : "";
  if (!ledBy(r)) return r.fit ? ` There ${some(r.fit, "is one", `are ${countWords(r.fit)}`)} of the Bretons fit to land${ill}.${short}` : ` There's nobody left of the Bretons who is fit to land${ill}.${short}`;
  return r.fit ? ` ${THEIR_OFFICER} has ${countWords(r.fit)} fit to land${ill}.${short}` : ` ${THEIR_OFFICER} has nobody left who is fit to land${ill}.${short}`;
}

/** Of a warned coast (`Week.alarmed`): the horseman who found her there by daylight, and what he will have done about it: said on the first morning, by their officer if he is aboard. */
export function alarmWords(w: Week): string | undefined {
  if (!w.alarmed || w.day !== firstDay(w)) return undefined;
  const lay = w.afloat ? "in the pool" : "on the sand", when = w.gorey ? "yesterday at daybreak" : "at daybreak", rest = "He will have been at Saint-Brieuc within the hour, and we must look for a double guard in every battery from Bréhat to Saint-Cast.";
  return w.royalists?.came && ledBy(w.royalists) ? `${THEIR_OFFICER}: That horseman who looked at us ${when}, while we lay ${lay}, and went off at a gallop, was from the garrison, Captain. ${rest} My people will go against them if you send them. But they are the likelier now to be thrown back, and I shall lose more of them by it, and I ask you to choose the place with some care.`
    : `First lieutenant: That horseman who looked at us ${when}, while we lay ${lay}, and went off at a gallop, was from the garrison, sir. ${rest} It can still be done, but I'd look to be beaten off oftener than we should have been, and to have a much longer list for the surgeon.`;
}

/** Who fell on the last night, ours and theirs, if anybody did and it is known what was done with them (`dead`): so many, and in words, the officer who led them named among ours. */
function lastFell(w: Week, dead: "brought" | "left"): { ours: number; theirs: number; again: number; who: string } | undefined {
  const l = w.log.at(-1); if (l?.dead !== dead || !l.lost || l.day !== w.day - 1) return undefined;
  const ours = oursOf(l.lost).killed, theirs = l.lost.royalists?.killed ?? 0, role = l.led ?? l.lost.role, him = role ? `the ${role.replace("-", " ")}` : "the officer who led them", led = l.lost.leader !== "killed" ? "" : ours === 1 && !theirs ? `, ${him},` : `, ${him} among them,`;
  const both = ours && theirs ? `${countWords(ours)} of your own people and ${countWords(theirs)} of ${ofTheirs(w.royalists)}` : ours ? `${countWords(ours)} ${some(ours, "man", "men")} of your own` : `${countWords(theirs)} of ${theirPeople(w.royalists, "men")}`;
  return { ours, theirs, again: w.log.slice(0, -1).filter((x) => x.dead === dead).length, who: both + led };
}

/** The dead of the last night buried at sea, told as the captain does it. */
export function burialWords(w: Week): string | undefined {
  const f = lastFell(w, "brought"); if (!f) return undefined;
  const { ours, theirs, again } = f, who = f.who.replace(/,$/, ""), all = ours + theirs, shot = all > 1 ? "one after another, each with a round shot at his feet" : "with a round shot at his feet";
  if (!ours) return again ? `At daylight ${theirs > 1 ? `${countWords(theirs)} more of the Bretons go` : "another of the Bretons goes"} over the side, and ${spokesman(w.royalists)} says the prayers over ${some(theirs, "him", "them")} in Latin, without the book.`
    : !ledBy(w.royalists) ? `At daylight she lies to, and ${countWords(theirs)} of the Bretons ${some(theirs, "goes", "go")} over the side, ${shot}. There is no priest aboard, and their officer is in France, and the others look at one another to see who will begin, until the doctor takes off his hat and says the prayers himself.`
    : `At daylight she lies to, and ${countWords(theirs)} of ${THEIR_OFFICER}'s men ${some(theirs, "goes", "go")} over the side, ${shot}. There is no priest aboard, and their officer says the prayers himself, while the watch on deck stand by with their hats off.`;
  return again ? `You read the service again at daylight, over ${who}, and there are few on deck this time who need to be told when to say Amen.`
    : `At daylight she lies to, and you read the service over ${who}, who ${some(all, "goes", "go")} over the side ${shot}.${w.royalists && w.royalists.fit + w.royalists.wounded ? " The Bretons kneel for it on the wet deck, and say their own prayers in Latin underneath yours." : ""}`;
}

/** The day after a raid whose dead could not be brought off, by how often it has been so; nothing, on another day. `d`: the day. */
export function leftAshoreWords(w: Week, d: string): string | undefined {
  const f = lastFell(w, "left"); if (!f) return undefined;
  const { ours, theirs, who } = f, n = ours || theirs, way = (w.seed + f.again) % 3;
  if (way === 0) return `${ours ? "You read the service" : `${cap(spokesman(w.royalists))} says the prayers`} on ${d} for ${ours ? who.replace(/,$/, "") : `${countWords(theirs)} of ${ledBy(w.royalists) ? "his men" : "the Bretons"}`}, who could not be brought off, and there is nothing to put over the side.`;
  if (way === 1) return ours ? `At noon on ${d} the clothes of the ${ours === 1 ? "man" : `${countWords(ours)} men`} who ${some(ours, "was", "were")} left on shore are sold at the mainmast, and the people pay three times what they are worth, because the money goes home.`
    : !ledBy(w.royalists) ? `The Bretons call over their own names on ${d}, each man after the one beside him, and stop for some time after each of the ${countWords(theirs)} that nobody answers to.`
    : `${THEIR_OFFICER} calls over the names of his people on ${d}, and stops for some time after each of the ${countWords(theirs)} that nobody answers to.`;
  return `On ${d} the cook serves out dinner by the numbers of the day before, and what was meant for the ${n === 1 ? "one" : countWords(n)} who ${some(n, "was", "were")} left on shore is sent back to him from the messes.`;
}

/** Those left on the beach are heard of on the fourth morning, or on the first after it that a fishing boat could have been out on the day before. */
const HEARD = 4, NO_FISHING = 6;
function heardOn(w: Week): number | undefined {
  if (!w.royalists?.left || !w.weather[HEARD - 2]) return undefined;
  let day = HEARD; while (day < w.weather.length && w.weather[day - 2]!.force >= NO_FISHING) day++;
  return day;
}
/** The captain has been told in the week what became of them. Lying at Gorey all the week, he spoke no fishing boat. */
export const heardOfLeft = (w: Week): boolean => { const day = heardOn(w); return !w.lay && !!w.royalists?.left && day !== undefined && w.day >= day; };
export function leftWords(w: Week, who = "First lieutenant"): string | undefined {
  const r = w.royalists; if (!r?.left || w.day !== heardOn(w)) return undefined;
  const led = r.came && ledBy(r), whoSays = led ? THEIR_OFFICER : who, sir = led ? "Captain" : "sir", him = ledBy(r) ? "" : ` Of ${THEIR_OFFICER} he had heard nothing.`; // what became of him nobody aboard can know
  const hurt = r.hurt === undefined ? 0 : Math.max(0, r.left - SOUND);
  if (hurt) return `${whoSays}: The fishing boat that we spoke yesterday was from Erquy, ${sir}, and her master had it from the priest that the ${countWords(hurt).replace(/^a /, "")} hurt ${some(hurt, "man", "men")} whom we left behind ${some(hurt, "was", "were")} found in the wood by the dragoons in the morning, and carted to Saint-Brieuc. The others would not leave ${some(hurt, "him", "them")}, and so they were taken as well, and those of them who had been in the army of the princes have been shot.${him}`;
  return `${whoSays}: The fishing boat that we spoke yesterday was from Erquy, ${sir}, and her master had it from the priest that ${r.left === 1 ? "the man whom we left behind was taken in the wood the next morning, and has been shot at Saint-Brieuc"
    : `the ${countWords(r.left).replace(/^a /, "")} whom we left behind were taken in the wood the next morning, and that those of them who had been in the army of the princes were shot at Saint-Brieuc, and the others marched to the prison at Brest`}.${him}`;
}

/** What is said of them as the week ends. */
export function homeWords(w: Week): string {
  const r = w.royalists; if (!r?.came) return "";
  const aboard = r.fit + r.wounded, lost = r.dead + r.missing;
  if (!aboard && !ledBy(r)) return ` There is nobody left of the ${countWords(r.came).replace(/^a /, "")} soldiers. Their doctor goes home to Jersey with the four.`;
  if (!aboard) return ` There is nobody left of the ${countWords(r.came).replace(/^a /, "")} soldiers but ${THEIR_OFFICER} himself. He goes home to Jersey with the four.`;
  if (!ledBy(r)) return ` ${cap(countWords(aboard))} of the Bretons ${some(aboard, "is", "are")} aboard${lost ? ` out of ${countWords(r.came)}` : ", every one who sailed with us from Gorey"}${r.wounded ? `, ${countWords(r.wounded)} of them on the surgeon's list` : ""}. ${some(aboard, "He goes", "They go")} home to Jersey with the four.`;
  return ` ${THEIR_OFFICER} has ${countWords(aboard)} of his people aboard${lost ? ` out of ${countWords(r.came)}` : w.gorey ? ", every one who sailed with us from Gorey" : ", every one who came off the beach"}${r.wounded ? `, ${countWords(r.wounded)} of them on the surgeon's list` : ""}. They go home to Jersey with the four.`;
}
