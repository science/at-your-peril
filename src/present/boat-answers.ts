/**
 * "How many trips can we make?", "how long will the boats take?", "how many can the boats carry?" (docs/review/pilots-channel-newcomer.md): the first
 * lieutenant's answers, by the figures the boats go by (orders/trips.ts). By docs/references/period-language.md. Invented.
 */
import { refusedAll } from "../orders/kergoat-leave.ts";
import { leaveStands } from "./kergoat-words.ts";
import * as Maths from "../core/maths.ts";
import { PILOTS_POOL } from "../coast/pilots-bay.ts";
import { aboutTimeWords, tillWords } from "../core/clock.ts";
import { aboutWords, countWords, numberWords } from "../core/words.ts";
import { boatName, boatOfficerName, fourBoat, shoreBoat } from "../orders/boats.ts";
import { boatOfficerOf } from "../orders/boat-officer.ts";
import { channelStage, marksSeen } from "../orders/channel.ts";
import { ferryLeft, inTheWood, oneLoad, soldiersGone, soldiersOf } from "../orders/ferry.ts";
import { dueBack, errandBoat, placeOf, PULL_RECKONED } from "../orders/landing.ts";
import { OURS_WITH_THEM, partySize, type RaidPlan } from "../orders/raid.ts";
import { royalistsToGo } from "../orders/raid-council.ts";
import { loadsOf, tripCarries } from "../orders/raid-ashore.ts";
import { boatsHold, knownAt, tripsFor, type BoatTrips } from "../orders/trips.ts";
import { ours, type World } from "../orders/world.ts";
import { partyAnswer } from "./service-answers.ts";
import { andHurt } from "./wounded-words.ts";
import { hurtLeft } from "../orders/hurt-first.ts";

const list = (xs: string[]): string => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
const trips = (n: number): string => (n === 0 ? "no more" : n === 1 ? "one trip" : `${numberWords(n)} trips`);
/** To five minutes, later rather than sooner: he is not to be held to a minute. */
const long = (s: number): string => aboutWords(Math.ceil(s / 300) * 300);

/** "The cutter takes sixteen at a time, sir, and is about twenty minutes there and back; the jolly boat six, in about fifteen minutes." */
const each = (boats: BoatTrips[]): string => boats.map((b, i) => (i ? `the ${b.name} ${numberWords(b.holds)}, in ${long(b.takes)}` : `The ${b.name} takes ${numberWords(b.holds)} at a time, sir, and is ${long(b.takes)} there and back`)).join("; ");

/** Outside the sands with the men to be fetched from the pool: what the trip is from here, and what it would be from there. */
const fromThePool = (world: World): BoatTrips[] | null => (channelStage(world) === "offing" ? tripsFor(world, PILOTS_POOL, true)!.boats : null);

/** "How many trips can we make?" */
export function tripsAnswer(world: World): string {
  const t = tripsFor(world), men = soldiersOf(world);
  if (refusedAll(world)) return leaveStands(world)!;
  if (men && !t && soldiersGone(world)) return "None, sir: there's too little water left for a boat to come to them.";
  if (men && !t && inTheWood(world)) return "No more tonight, sir, from out here: all who came down to the beach are aboard, and the rest are in the wood. They won't come down without a ship in the pool.";
  if (men && !t) return `There are no more to fetch, sir: we have all ${countWords(men.count)} of them aboard.`;
  if (!t) return oneTrip(world);
  const first = t.boats[0], hurt = Math.min(t.left, hurtLeft(world)), still = `${countWords(t.left)} still to come${andHurt(world, t.left, hurt)}`, slow = hurt ? " They'll be quicker about it with the sound men, for the hurt are slow to get in and out." : "";
  if (!first) return `We've no boat left to send for them, sir, and there are ${still}.`;
  const pool = fromThePool(world);
  if (pool) {
    const n = t.boats.reduce((k, b) => k + (b.trips ?? 0) * b.holds, 0), till = t.gone === undefined ? "" : n ? ` There'll be no water for a boat to come to them after ${tillWords(t.gone)}, and till then there's time for ${list(t.boats.filter((b) => b.trips).map((b) => `${trips(b.trips!)} of the ${b.name}`))}: ${countWords(Math.min(n, t.left, men?.ferried?.seen ? Infinity : oneLoad(world)))} men, at the most${men?.ferried?.seen ? "" : ", for no more will come down without a ship in the pool"}.` : ` There'll be no water for a boat to come to them after ${tillWords(t.gone)}, and she'd not be there in time.`;
    if (!marksSeen(world) || t.boats.every((b) => !b.trips)) return `From out here the ${first.name} would be ${long(first.takes)} upon each trip, sir.${till}`;
    return `From out here the ${first.name} would be ${long(first.takes)} upon each trip, sir. ${each(pool).replace(/^The (.*?), sir, and/, "From the pool the $1, and")}. That's ${trips(Math.ceil(t.left / first.holds))} for the ${first.name} alone, to bring off ${countWords(t.left)}.${till}`;
  }
  if (t.shut && t.boats.every((b) => !(b.trips ?? 1))) return `None, sir: there's too little water left for a boat to come to them. There are ${still}.`;
  if (t.shut) return `As many as the water will let us, sir, now the bar has shut on us: we can't have her out before the next tide.${t.gone === undefined ? "" : ` There'll be none for a boat to come to them after ${tillWords(t.gone)}.`} ${each(t.boats).replace(", sir,", ",")}. There are ${still}.`;
  if (t.by === undefined) return `${each(t.boats)}. There are ${still}.${slow}`;
  const room = t.boats.reduce((n, b) => n + b.trips! * b.holds, 0);
  if (!room) return `There's no time for another, sir, if the ship's to be out over the bar on this tide. There are ${still}.`;
  const can = list(t.boats.map((b) => `${trips(b.trips!)} ${b.trips ? "of" : "for"} the ${b.name}`));
  const end = room >= t.left ? `That's time enough for the ${still.replace(/^an? /, "")}, if we keep them at it` : `That's ${countWords(room)} at the most, and there are ${still}`;
  return `${each(t.boats)}. To be out over the bar we must weigh by ${tillWords(t.by)}, and till then there's time for ${can}. ${end}.${slow}`;
}

/** One boatload, and one trip. */
function oneTrip(world: World): string {
  const sv = world.service, cls = ours(world).cls, id = world.service?.how === "take-off" ? shoreBoat(world) : fourBoat(world);
  const plan = world.council?.plan ?? world.raidDue?.plan ?? world.raid?.plan, royalists = world.raidGround?.royalists;
  if (royalists && !sv) return raidTrips(world, plan ?? { battery: "", leader: "first-lieutenant", men: OURS_WITH_THEM, marines: 0, royalists: royalistsToGo(world), boats: [id], place: "", work: "spike" });
  if (world.raidGround && !sv) return "One, sir: the party goes in and comes off together, and the boat lies off the beach for it.";
  const p = world.shoreParties?.find((x) => x.id === sv?.party);
  if (!sv || sv.ended || !p) return "We've nobody to land or to fetch, sir.";
  return `One's enough, sir: they'll all go in the ${boatName(cls, id)} together. ${tripAnswer(world)}`;
}

/** "How long will the boats take?" */
export function tripAnswer(world: World): string {
  const t = tripsFor(world), sv = world.service, me = ours(world);
  const passengers = world.shoreParties?.find((p) => p.id === sv?.party), boat = errandBoat(world);
  // Away with the passengers: when her officer looks to be back is known already.
  if (boat && boatOfficerOf(boat)?.landing?.party === passengers?.id) return partyAnswer(world);
  if (t && passengers?.where === "ashore") {
    if (!t.boats.length) return "We've no boat left to send, sir.";
    const pool = fromThePool(world);
    return pool ? tripsAnswer(world) : `${each(t.boats)}: that's with the men into her and up the side.`;
  }
  if (world.raidGround && !sv) return raidPull(world);
  const place = placeOf(world, passengers?.place ?? sv?.place ?? "");
  if (!sv || sv.ended || !passengers || !place) return ferryLeft(world) ? tripsAnswer(world) : "We've nowhere to send a boat, sir.";
  const at = knownAt(world), pull = Maths.hypot(place.x - at.x, place.y - at.y) / PULL_RECKONED, how = sv.how === "take-off" ? "take-off" : "land";
  const due = dueBack(world, how, passengers, place, false, at)!, id = how === "land" ? fourBoat(world) : shoreBoat(world);
  return `It's ${long(pull)}' pull to ${place.name} from here, sir, and she has ${how === "land" ? "them to put over the bows" : "them to take in"} at the end of it. If ${boatOfficerName(me.cls, id)} went now in the ${boatName(me.cls, id)}, I'd look for him back by ${aboutTimeWords(due)}.`.replace(/(hours?|quarters?|half)' pull/, "$1's pull").replace("hours's", "hours'").replace("quarters's", "quarters'");
}

/** The trips a party with royalists in it takes (the-royalists.md, R4). */
function raidTrips(world: World, plan: RaidPlan): string {
  const n = loadsOf(world, plan).length;
  return n === 1 ? "One, sir, with every boat we have: the party goes in and comes off together."
    : `${numberWords(n).replace(/^./, (c) => c.toUpperCase())}, sir, with every boat we have: they carry ${numberWords(tripCarries(world))} at a time, and there are ${countWords(partySize(plan))} to go.`;
}

/** The raid's boat: the pull in, and she waits there for the party. */
function raidPull(world: World): string {
  const at = knownAt(world), places = world.shorePlaces ?? [], near = [...places].sort((a, b) => Maths.hypot(a.x - at.x, a.y - at.y) - Maths.hypot(b.x - at.x, b.y - at.y))[0];
  if (!near) return "We've nowhere to send a boat, sir.";
  const pull = long(Maths.hypot(near.x - at.x, near.y - at.y) / PULL_RECKONED);
  return `${pull.charAt(0).toUpperCase()}${pull.slice(1)} in to ${near.name} from here, sir, and she waits off the beach till the party comes down to her.`;
}

/** "How many can the boats carry?" */
export function holdsAnswer(world: World): string {
  const boats = boatsHold(world);
  if (!boats.length) return "We've no boat left that would carry anybody, sir.";
  // With royalists to land every boat goes, and they are filled together (the-royalists.md, R4).
  if (world.raidGround?.royalists && !world.service) return `They carry ${numberWords(tripCarries(world))} between them, sir, beside those who stay to keep them, if I send every boat we have.`;
  const said = boats.map((b, i) => (i ? `the ${b.name} ${numberWords(b.holds)}` : `The ${b.name} ${numberWords(b.holds)}, sir, beside ${world.raidGround && !world.service ? "those who stay to keep her" : "her own people"}`));
  return `${said.length > 1 ? `${said.slice(0, -1).join(", ")}, and ${said.at(-1)}` : said[0]}.`;
}
