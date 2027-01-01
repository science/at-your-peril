/**
 * What is said on deck of the vessels that came out (docs/design/called-on-deck.md), for each `SeaMeeting` event, in the
 * officers' voices (docs/references/period-language.md), with the order that would do what one of them proposes in brackets;
 * and what the day is told as when it is over (`meetingReport`), by the narrator (docs/references/narrator-style-guide.md).
 */
import { compassWords, describeRelative } from "../core/angles.ts";
import { numberWords } from "../core/words.ts";
import { prizeCrewFor } from "../orders/boats.ts";
import { shipOf } from "../orders/sortie.ts";
import { spokenName } from "../orders/known.ts";
import type { CounselFacts, Seen } from "../orders/sortie-watch.ts";
import { counselFacts, sortieOutcome } from "../orders/sortie-watch.ts";
import { ours, type World } from "../orders/world.ts";
import { sectionName } from "../ship/ship.ts";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const listed = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

/** A distance by guess (nm), as said: "two miles and a half", "a mile", "six cables". */
export function guess(nm: number): string {
  if (nm < 0.95) { const c = Math.max(1, Math.round(nm * 10)); return c === 5 ? "half a mile" : `${numberWords(c)} cable${c === 1 ? "" : "s"}`; }
  const half = Math.round(nm * 2) / 2, whole = Math.floor(half);
  return whole === 1 ? (half % 1 ? "a mile and a half" : "a mile") : `${numberWords(whole)} miles${half % 1 ? " and a half" : ""}`;
}
/** So many minutes, by guess. */
function inMinutes(n: number): string {
  if (n <= 7) return "in five minutes";
  if (n < 13) return "in ten minutes";
  if (n < 23) return "in a quarter of an hour or so";
  if (n < 40) return "in half an hour";
  if (n < 55) return "in three quarters of an hour";
  return n < 80 ? "in an hour" : "in something over an hour";
}
/** A vessel as our people have her now: "the gun-brig", "the Sentinelle". */
export function her(world: World, id: string): string {
  const name = spokenName(world, id) ?? "the strange sail";
  return /^(the|a) /i.test(name) ? name : `the ${name}`;
}
/** The bare name an order takes. */
export const orderName = (world: World, id: string) => her(world, id).replace(/ (on|to|fine|broad|right|abeam|astern).*$/, "");

/** Out of the reach of their guns: off on the course that takes her furthest from any battery, with all she will carry. */
const getClear = (world: World): string => `steer ${compassWords(counselFacts(world).draw.heading)}, then make all sail`;

export function sortieWords(d: Record<string, unknown>, world: World): string {
  const where = d.rel === undefined ? "" : describeRelative(Number(d.rel)), off = guess(Number(d.nm ?? 0));
  const seen = (d.seen ?? []) as Seen[], home = String(d.home ?? "");
  switch (d.what) {
    case "sight": {
      const [brig, lugger, scout] = seen as [Seen, Seen, Seen];
      return `There they are, sir, ${describeRelative(brig.rel)}: the Sentinelle leading, twelve guns, ${guess(brig.nm)} off; the Bergeronnette lugger next her, eight; and the Deux Sœurs astern of them, a chasse-marée with no guns that we can see. Mr Renouf knows all three. They're standing out to have a look at us.`;
    }
    case "counsel": return d.who === "master" ? mastersCounsel(d.facts as CounselFacts, world) : lieutenantsCounsel(d.facts as CounselFacts, world);
    case "coming": return `They're coming out again, sir, ${off} off, ${where}.`;
    case "looking": return d.french && Number(d.nm) > 0.4
      ? `They've brought to, sir, ${where}, ${off} off. He's careful, that one: he'll have an answer to his signal before he comes any nearer.`
      : d.french
      ? `They've brought to within hail, sir, ${where}. They take us for one of their own, for the moment.`
      : `They've brought to, sir, ${where}, ${off} off, and are having a good look at us. ${cap(numberWords(seen.length))} of them, and not one inside our reach: their long guns will carry a deal further than our carronades.`;
    case "following": return `They've made sail after us, sir, ${where}, ${off} off. They think we're running. The further they come, the further they have to go back. ${d.slack ? `(make for ${orderName(world, String(d.lead))}; or hold your course)` : `If we were to let our yards hang anyhow, as if we'd half a crew, they'd come the bolder. (look like a slack ship; or make for ${orderName(world, String(d.lead))})`}`;
    case "fighting": return `They mean to fight, sir: ${her(world, String(d.lead))} has cleared for action, ${where}, ${off} off. They'll keep their distance if we let them, and knock us about with their long guns. It's close to, or not at all. (engage ${orderName(world, String(d.lead))}; or ${getClear(world)})`;
    case "home": return goingHome(d, world);
    case "could-cut": return couldCut(d, world);
    case "drawn": return `We've brought them ${guess(Number(d.far))} from ${home} now, sir. ${cap(her(world, seen[0]!.id))} is the nearest of them, ${guess(seen[0]!.nm)} off${seen.length > 1 ? `, and ${her(world, seen.at(-1)!.id)} the last, ${guess(seen.at(-1)!.nm)}` : ""}.${Number(d.coveNm) < 7 ? " And we're drawing near the cove: I'd sooner we didn't bring guns that way." : ""}`;
    case "elsewhere": {
      const near = Number(d.coveNm) < 4, cut = d.cut as Seen["cut"];
      return `${cap(her(world, String(d.id)))} has parted company with the others, sir. She's making for ${d.name}, and the guns there.${near ? " That's hard by the cove. Chase her in there with our guns going, and we'll have every soldier on the coast where we least want him." : ""}${cut ? ` We could be up with her ${inMinutes(cut.minutes)}. (make for ${orderName(world, String(d.id))})` : " We shan't catch her first."}`;
    }
    case "at-bay": return `${cap(her(world, String(d.id)))} has turned on us, sir, ${where}. She can't get away, and means to make us pay for her.`;
    case "safe": return `${cap(her(world, String(d.id)))} is in under the guns at ${d.name}, sir, ${where}.`;
    case "beaching": return `${cap(her(world, String(d.id)))} is standing straight in for the beach, sir. He means to run her ashore sooner than give her up to us.`;
    case "ashore": return `${cap(her(world, String(d.id)))} is hard aground, sir, and her people are going over the bows and wading in. She'll not float before the next tide, if she ever does. We've done with her: there'll be soldiers down on that beach before we could have a boat there.`;
    case "near-cove": return "They'll hear that at the cove, sir. It's our own passengers' road we're waking.";
    case "ground": return "Shoal ahead, Captain, inside half a mile. I've put her on the clear side of it. We go after them again when there's water for it.";
    case "all-in": return Number(d.left)
      ? `That's the last of them in, sir, and I doubt they'll put their noses out again today. We can leave them, or go in after them under the battery. (stand out to sea${counselFacts(world).ships[0] ? `; or make for ${orderName(world, counselFacts(world).ships[0]!.id)}` : ""})`
      : "That's all of them, sir. There's nothing left out here to fight.";
    default: return "";
  }
}

/** The master, at the first: what the wind lets each side do, and he would sooner draw them. */
function mastersCounsel(f: CounselFacts, world: World): string {
  const brig = f.ships[0]!, h = compassWords(f.draw.heading), long = f.draw.minutes >= 58 ? "an hour" : f.draw.minutes >= 43 ? "three quarters of an hour" : f.draw.minutes >= 28 ? "half an hour" : "twenty minutes";
  const now = f.beat ? "fair for them coming out and foul going home" : "and they can lie home as fast as they came out";
  return `The wind's ${compassWords(f.wind)}, sir, ${now}. I'd steer ${h} under easy sail, let them come up with us, and turn on them three miles on, when ${her(world, brig.id)} is ${long} from any gun but her own. (steer ${h}; set topsails)`;
}
/** The first lieutenant: go at them, or for one of them. */
function lieutenantsCounsel(f: CounselFacts, world: World): string {
  const cut = f.ships.filter((x) => x.cut);
  const go = cut[0]?.id ?? f.ships[0]!.id;
  const what = cut.length ? `we could be between ${her(world, go)} and the shore as we lie.` : "I'd not show our stern to a gun-brig. Stand in, and she must fight us or run for it, and either will be talked of in every port in the bay.";
  return `With respect to Mr Penhallow, sir, ${what} (beat to quarters; make for ${orderName(world, go)}) Whichever it is, we must be off the cove the night after tomorrow, and with all our spars standing.`;
}

function goingHome(d: Record<string, unknown>, world: World): string {
  const seen = d.seen as Seen[], cut = seen.filter((x) => x.cut), why = String(d.why);
  const said = why === "comes-on" ? "They don't like the look of us, sir. They've put about and are standing" : why === "looked" ? "They've seen what they came for, sir, and are standing"
    : why === "far" || why === "cut" ? "They've come as far as they dare, sir. They've put about, and are standing" : why === "outsailed" ? "They've given us up, sir, and are standing"
      : why === "hurt" ? "They've had enough, sir! They're breaking off, and making" : why === "struck" ? "The others are breaking off, sir, now she has struck, and making" : "They're drawing off, sir, and standing";
  const home = d.own === false ? `${d.home}, which is nearer to them now than Binic` : String(d.home);
  if (!cut.length) return `${said} for ${home}. ${why === "comes-on" || why === "looked" ? "We'd not catch one of them short of their battery." : "They'll be under their guns before we could come up with them."}`;
  const best = [...cut].sort((a, b) => b.cut!.off - a.cut!.off)[0]!;
  return `${said} for ${home}. ${cap(her(world, best.id))} is the one to go for: we could have her under our guns ${inMinutes(best.cut!.minutes)}, ${guess(best.cut!.off)} short of their berth. (make for ${orderName(world, best.id)})`;
}

function couldCut(d: Record<string, unknown>, world: World): string {
  const seen = d.seen as Seen[], names = seen.map((x) => her(world, x.id)), best = [...seen].sort((a, b) => b.cut!.off - a.cut!.off)[0]!;
  return `If we went about this minute, sir, I believe we'd have ${d.all && names.length > 1 ? "any one of them" : listed(names)} before ${names.length > 1 ? "they" : "she"} could get under any battery of theirs. Hold on, and they'll come further, or they'll think better of it. (make for ${orderName(world, best.id)}; or hold your course)`;
}

/** What the captain is advised now, when he asks: the counsel of the moment, in the master's voice. */
export function sortieAdvice(world: World): string | null {
  const s = world.sortie;
  if (!s || s.watch.over || s.watch.counsel === undefined) return null;
  const f = counselFacts(world), cut = f.ships.filter((x) => x.cut);
  if (!f.ships.length) return null;
  if (s.mood === "fighting") return `Close her, sir, or get out of it altogether: at this distance they can hit us and we can't hit them. (engage ${orderName(world, f.ships[0]!.id)}; or ${getClear(world)})`;
  if (cut.length) return `We could cut off ${listed(cut.map((x) => her(world, x.id)))} as we lie now, sir. (make for ${orderName(world, cut[0]!.id)})`;
  if (s.mood === "home") return "They'll be in before we could stop them, sir. I'd not go in under a battery of 24-pounders for the sake of a gun-brig.";
  return mastersCounsel(f, world);
}

/** What is said on the quay at Binic of a day without a shot in it: who ran from whom. */
function talk(world: World): string {
  const why = world.sortie!.why;
  if (why === "comes-on") return " But the whole of Binic was out on the quay at noon, and saw three of their own run from one Englishman.";
  return why === "far" || why === "cut" || why === "outsailed" ? " At Binic tonight they are drinking the health of the gun-brig that chased the English off." : "";
}

/** The day as it is told when it is over. */
export function meetingReport(world: World): string[] {
  const o = sortieOutcome(world), me = ours(world).ship.name;
  if (world.sortie!.watch.over?.how === "wrecked") return ["The Pelican lies on the rock with her bottom stove in, and as the tide leaves her the French come out along the shore with field guns and two companies of foot, so that there is nothing to be done but to haul down her colours and see the wounded carried to the beach. Her people are marched inland. On the night of the sixth a lantern will be shown at the cove below the Cap d'Erquy, and nobody will come to it."];
  if (o.lost) return ["The Pelican is taken into Saint-Brieuc with French colours over her own, and her people are marched inland. On the night of the sixth a lantern will be shown at the cove below the Cap d'Erquy, and nobody will come to it."];
  const out: string[] = [], known = (ids: string[]) => listed(ids.map((id) => her(world, id))), many = (ids: string[]) => ids.length > 1;
  const crew = o.taken.reduce((n, id) => n + prizeCrewFor(shipOf(world, id)!.cls), 0), home = o.away.length ? `${known(o.away)} ${many(o.away) ? "are" : "is"} in under ${many(o.away) ? "their" : "her"} own guns` : "";
  if (o.taken.length) out.push(`${cap(known(o.taken))} ${many(o.taken) ? "have" : "has"} your colours flying over the French, and ${many(o.taken) ? "are" : "is"} standing away for Jersey with ${numberWords(crew)} of your people aboard, who cannot be back by the sixth${home ? `; ${home}` : o.struck.length || o.ashore.length ? "" : ", and there is not one of the three left to carry the news home"}.`);
  if (o.ashore.length) out.push(`${cap(known(o.ashore))} ${many(o.ashore) ? "lie" : "lies"} on the beach with the sea breaking over ${many(o.ashore) ? "them" : "her"} and nobody aboard${home && !o.taken.length ? `, and ${home}` : ""}.`);
  if (o.struck.length) out.push(`${cap(known(o.struck))} struck to you, but nobody was sent aboard to take her, and when you were gone she hoisted her colours again and went home.`);
  if (!o.taken.length && !o.ashore.length && !o.struck.length) out.push(`All three of them are in under their own guns again${o.men || o.west || o.near ? "" : ", and not a shot has been fired on either side"}.`);
  // What it cost: the pickup is the thing it is measured against.
  const men = o.men ? `${cap(numberWords(o.men))} of your people ${o.men === 1 ? "was" : "were"} killed or wounded` : "Not a man of yours is hurt";
  if (o.masts.some((m) => /lower/.test(m))) out.push(`${men}, and the ${me} has lost ${listed(o.masts.map((m) => `the ${sectionName(m)}`))}, which the carpenter can't make good out of anything he has aboard. She must go to Jersey for it, and there is no certainty of her being back off the cove by the night of the sixth, when three people who have no other way out of France will be waiting for her.`);
  else if (o.masts.length) out.push(`${men}, and the ${me} has lost ${listed(o.masts.map((m) => `the ${sectionName(m)}`))}. The boatswain has the spars to put that right, but he wants the whole of tomorrow for it, and that leaves one day in hand before the night of the sixth.`);
  else out.push(`${men}, and every mast and yard in the ${me} is standing, so that she can be off the cove on the night of the sixth, as she is ordered${o.share > 0.12 ? "; but a boat must be pulled in that night and brought off again, and Mr Lisle, who has the finding of a crew for her, has been going down the list of his people with the surgeon" : ""}.`);
  // Where it was heard.
  if (o.near) out.push("But the last of it was fought within hearing of the cove, and by tonight there will be soldiers along the cliffs there, looking for whatever it is that an English ship wants with that part of the coast, and three people lying hid among them.");
  else if (o.west) out.push("The guns were heard all along the western side of the bay. The troops from Saint-Brieuc will be marched that way, to wait for a landing at Binic, and every company that goes there is one the less at the cove, where your passengers are lying hid.");
  else out.push(`Nobody ashore has heard a gun today, and the soldiers are where they were.${talk(world)}`);
  return out;
}
