/**
 * The raid's words (docs/design/batteries.md, model 8): the council as the first lieutenant lays it before the
 * captain, the flaws each officer sees, and the leader's report on his return, in the form that went to the Gazette.
 * (The plan put them in src/exercise/raid-words.ts; the officers' names are the present layer's, so they are here.)
 */
import * as Maths from "../core/maths.ts";
import type { Battery } from "../orders/battery.ts";
import type { CouncilItem } from "../orders/raid-council.ts";
import { planSituation, councilFlaws, councilItems, councilOptions, councilTrips, inOneTrip, nextDark, placesHeWould, royalistsToGo, underTheGuns } from "../orders/raid-council.ts";
import { partySize, type FlawId, type RaidLeader, type RaidPlan } from "../orders/raid.ts";
import { placeOf } from "../orders/landing.ts";
import { guardAdded } from "../orders/raid-warned.ts";
import { GUN_SEATS } from "../ship/boat-guns.ts";
import { shipLosses } from "../orders/raid-hands.ts";
import { boatCarries, loadsOf, marchFor, raidResult, soundBoats, tripCarries } from "../orders/raid-ashore.ts";
import { boatName } from "../orders/boats.ts";
import { PER_HEAD, PULL_RECKONED } from "../orders/landing.ts";
import { reckonedOf } from "../orders/dead-reckoning.ts";
import { NEAR_ENOUGH, pullWords, shortName } from "../orders/raid-aims.ts";
import { aboutWords, countWords } from "../core/words.ts";
import { ours, type World } from "../orders/world.ts";
import { spoken, type Speaker } from "./speaker.ts";
import { clockTime } from "./text.ts";

const LEADERS: Record<RaidLeader, string> = { "first-lieutenant": "I lead them myself", "second-lieutenant": "the second lieutenant leads", sergeant: "the sergeant of marines leads" };
const LEADER_NAMES: Record<RaidLeader, string> = { "first-lieutenant": "I do, sir", "second-lieutenant": "the second lieutenant", sergeant: "the sergeant of marines" };
const ITEM_NAMES: Record<CouncilItem, string> = { leader: "Who leads", men: "How many", place: "Where", work: "The work", when: "When", royalists: "The royalists", carronade: "The launch's carronade" };

function placeWords(world: World, id: string): string {
  const name = placeOf(world, id)?.name ?? id, climb = world.raidGround?.climbS[id];
  return climb ? `${name}, a ${countWords(Math.round(climb / 60))}-minute climb` : name;
}

function optionWords(world: World, item: CouncilItem, value: string | number, plan: RaidPlan): string {
  switch (item) {
    case "leader": return LEADER_NAMES[value as RaidLeader];
    case "men": return `${countWords(Number(value))} men${marinesGo(world, plan)}`;
    case "royalists": {
      const n = Number(value), trips = councilTrips(world, { ...plan, royalists: n }), all = n === world.raidGround?.royalists;
      return n ? `${all ? `all ${countWords(n)}` : `${countWords(n)} of them`}${world.raidGround?.unled ? "" : ", under M. de Kergoat"}, in ${trips === 1 ? "one trip" : `${countWords(trips)} trips`} of the boats` : "none of them";
    }
    case "place": return placeWords(world, String(value));
    case "carronade": return value === "shipped" ? "in her bow, in the room of eight men" : "left in the ship";
    case "work": return value === "spike" ? "spike the guns" : "destroy them: spike them, burst them, burn the carriages and blow the magazine";
    // The dark to come when the plan does not yet name it (T90: the list said "after dark, about 13:00").
    case "when": return value === "now" ? "now" : `after dark, about ${clockTime(world.raidDue?.at ?? planAt(world) ?? nextDark(world) ?? world.t)}`;
  }
}

/** The marines who go with our seamen: all who were lent, or some of them, or the sergeant by himself if he is to lead royalists. */
function marinesGo(world: World, { marines, leader }: RaidPlan): string {
  const lent = world.raidGround?.marines ?? 0;
  if (!marines) return "";
  if (marines === lent) return ` and the ${countWords(marines)} marine${marines === 1 ? "" : "s"}`;
  return leader === "sergeant" && marines === 1 ? " and the sergeant" : ` and ${countWords(marines)} of the marines`;
}

function planAt(world: World): number | undefined {
  return world.council?.plan.at;
}

function valueOf(plan: RaidPlan, item: CouncilItem): string | number {
  switch (item) {
    case "leader": return plan.leader;
    case "men": return plan.men;
    case "place": return plan.place;
    case "work": return plan.work;
    case "when": return plan.at === undefined ? "now" : "dark";
    case "royalists": return plan.royalists ?? 0;
    case "carronade": return plan.carronade ? "shipped" : "aboard";
  }
}

/** Who says each flaw: the second lieutenant is the officer of the watch's voice. */
const FLAW_SPEAKER: Record<string, Speaker> = { "first-lieutenant": "first-lieutenant", "second-lieutenant": "officer-of-the-watch", master: "master" };

function flawWords(world: World, flaw: FlawId, plan: RaidPlan): string {
  const b = (world.batteries ?? []).find((x) => x.id === plan.battery);
  switch (flaw) {
    case "too-few": return `${capital(countWords(partySize(plan)))} men are few against a guard of ${countWords(b ? b.gunners - b.down + guardAdded(world, b) : 0)}, sir, if they're ready for us.`;
    case "long-climb": return "It's a long climb, sir, and the troops in the village are not far off. Once they're alarmed they'll be down on the beach before us.";
    case "boats-in-arc": return "The boats will be under the guns at that place, sir.";
    case "daylight": return "By daylight they'll see the boats coming, sir. After dark would serve better.";
    case "moon": return "The moon will be up, sir. They'll see the boats on the water.";
    case "trips": return tripsWords(world, plan);
    case "guns-short": return "With the first lieutenant ashore, sir, we'll be short at the guns.";
  }
}

const FIVE = 5 * 60;
/** How long the first of the party would lie on the beach for the rest (s), from where the master has her. */
function beachWait(world: World, plan: RaidPlan): number {
  const place = placeOf(world, plan.place)!, me = reckonedOf(world);
  const s = loadsOf(world, plan).slice(1).reduce((n, l) => n + (2 * Maths.hypot(place.x - me.x, place.y - me.y)) / PULL_RECKONED + 2 * l.count * PER_HEAD.armed, 0);
  return Math.max(FIVE, Math.round(s / FIVE) * FIVE); // nobody knows it to the minute
}

/** On a coast that was warned, or that is sitting up for her, what they have made ready, and what it means for the party (raid-warned.ts): said of duty, whatever he thinks of his captain. */
function warnedWords(world: World, plan: RaidPlan): string[] {
  const g = world.raidGround, w = g?.warned, b = (world.batteries ?? []).find((x) => x.id === plan.battery);
  const tired = g?.weary ? [spoken("first-lieutenant", "The people have had no sleep since they were last ashore, sir. They'll be heard on the way up, and they'll not hold together under that bank. I think that we shall lose a great many.")] : [];
  if (g?.sitting && b) return [...tired, spoken("first-lieutenant", `${sittingWords(world, g.sitting.since, b)} ${notFoughtOut(plan)}`)];
  if (!g || !w || !b) return tired;
  const at = placeOf(world, w.picket.place)?.name ?? "the beach", other = Object.keys(g.climbS).find((id) => id !== w.picket.place), dark = planSituation(world, plan).dark;
  if (w.again) return [...tired, spoken("first-lieutenant", `They beat us off from here before, sir, and they've had time to bring in soldiers. I'd reckon on ${countWords(b.gunners - b.down + guardAdded(world, b))} men at ${b.name}, and every one of them awake. ${plan.place === w.picket.place ? `There's a picket of ${countWords(w.picket.men)} on ${at} besides. ` : ""}It's reckless to try it again. I believe that we shall be beaten, and lose more men than the last time.`)];
  const guard = `They've been warned, sir. I'd reckon on a double guard at ${b.name}, ${countWords(b.gunners - b.down + guardAdded(world, b))} men, and their sentries awake. The soldiers of the village will be lying under arms, and be up with us ${aboutWords(marchFor(g, plan.place))} after the first shot.`;
  const picket = plan.place !== w.picket.place ? `There's a picket of ${countWords(w.picket.men)} on ${at}, and nobody that we know of where we're to land.`
    : `There's a picket of ${countWords(w.picket.men)} on ${at} itself. ${dark ? "They may not see the boats in the dark, but I shouldn't count upon it" : "They'll see the boats before we touch the sand"}, and then every man of them will be waiting for us at the top.${other ? ` I'd land them at ${placeOf(world, other)!.name}.` : ""}`;
  return [...tired, spoken("first-lieutenant", `${guard} ${picket} We're likelier to be thrown off than we were, and it will cost us more men. ${notFoughtOut(plan)}`)];
}
/** What he, or whoever leads them, means to do where they are waited for. */
const notFoughtOut = ({ leader }: RaidPlan): string => { const own = leader === "first-lieutenant"; return `${own ? "I shan't" : "I've told him not to"} stand and fight it out under that bank: if they're too many for us ${own ? "I'll bring them" : "he's to bring them"} straight down again.`; };
/** They are sitting up for her since another raid, and she has been seen nowhere else to draw them off: how many he would look for, and what it means. */
const sittingWords = (world: World, since: string, b: Battery): string => `They'll be sitting up for us here, sir, as they are at every battery since we were ${since === "Erquy" ? "here last" : `at ${since}`}. They'll have had soldiers in to help the gunners by now, and I'd reckon on ${countWords(b.gunners - b.down + guardAdded(world, b))} men at ${b.name}, and their sentries awake. We're likelier to be thrown off for it, and it will cost us more men.`;

/** Why he would land them where he would, by what the captain has seen or been told: the climb, the village, and the gun that bears on the boats. On a coast that was warned the picket is his reason (`warnedWords`). */
function placeAdvice(world: World, plan: RaidPlan): string[] {
  const g = world.raidGround;
  if (!world.council?.advises || !g || g.warned) return [];
  const [best, other] = placesHeWould(world) as [string, string], at = placeOf(world, best)!, not = placeOf(world, other)!, mins = (s: number) => countWords(Math.round(s / 60));
  const why = `It's ${mins(g.climbS[best]!)} minutes to the battery from there, sir, and ${mins(g.climbS[other]!)} from ${not.name}, which lies at the soldiers' own door: they'd be down on it in ${mins(marchFor(g, other))} minutes, and they want ${mins(marchFor(g, best))} to come round to ${at.name}.`;
  const guns = underTheGuns(world, at) ? ` ${plan.place === best ? "There's one gun that bears on it, and I'd sooner have that than a company of foot." : "There's a gun that bears on it, I know, and I'd sooner have the gun than a company of foot."}` : "";
  return [spoken("first-lieutenant", `${plan.place === best ? `I'd land them at ${at.name}.` : `We'll land at ${not.name}, as you say. I'd sooner it were ${at.name}.`} ${why}${guns}`)];
}

/**
 * What the launch's carronade is for and what it costs, once, as the plan is first laid before the captain (T292): what is known of it, and not which he would do. The party is told as it would be with it
 * and as it is, where it would be any smaller.
 */
function gunWords(world: World, plan: RaidPlan): string[] {
  if (!world.council?.gunTold || plan.carronade) return [];
  const go = partySize(plan), room = (plan.royalists ? tripCarries(world) : boatCarries(world, plan.boats[0]!)) - GUN_SEATS;
  const cost = `It takes up the room of eight men${go > room ? `, so that ${countWords(room)} would land and not ${countWords(go)}` : ", which so small a party would not miss"}.`;
  return [spoken("first-lieutenant", `There's a twelve-pounder carronade that ships in the launch's bow, sir, if you care to have it there. The launch could fire grape with it upon any soldiers who came down to the beach after our people. ${cost}`)];
}

/** What the party's going leaves the ship's guns, once, and again if the party is changed and the guns with it (T302). */
function handsWords(world: World): string[] {
  const g = world.council?.handsTold;
  if (!g) return [];
  const names = g.idle.map((id) => countWords(Number(id.slice(id.lastIndexOf("-") + 1)))), list = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];
  const left = names.length ? `we couldn't work the number ${list} guns` : `we can still work every gun, but ${g.short === g.crews ? "every crew" : `${countWords(g.short)} of the crews`} will be short of men`;
  return [spoken("first-lieutenant", `With ${countWords(g.land)} of our people ashore and ${countWords(g.keep)} in the boat${g.boats === 1 ? "" : "s"}, sir, ${left}.`)];
}

/** The boats' guns heard or seen to open upon the soldiers at the beach (boat-guns.ts). */
export function boatGunsWords(d: Record<string, unknown>): string {
  if (d.carronade) return d.again ? "There goes the launch's carronade, sir." : d.dark ? "That was a gun by the beach, sir: the launch's carronade." : "The launch has opened with her carronade, sir, on the soldiers above the beach.";
  return d.dark ? "Those are our boats' swivels by the beach, sir. They'll be firing at the flashes." : "The boats have opened with their swivels, sir, on the soldiers above the beach.";
}

/** Too far off for the boats: how long they would pull, and that he would stand in first (played on the page, 2026-12-30: the council sat four miles and a half off, and nobody spoke of it). */
function longPull(world: World, plan: RaidPlan): string[] {
  const place = placeOf(world, plan.place), at = reckonedOf(world), far = place ? Maths.hypot(place.x - at.x, place.y - at.y) : 0;
  if (far <= NEAR_ENOUGH) return [];
  return [spoken("first-lieutenant", `It's a pull of ${pullWords(far)} from here, sir, and as long back again. I'd stand in nearer before I sent them. (belay; then make for the ${shortName(place!)})`)];
}

/** The first lieutenant on those he would leave aboard, when he sends one trip of the boats of more: what they hold, and why he would not go back (the user, 2026-12-30: one trip). */
function leftAboard(world: World, plan: RaidPlan): string[] {
  const go = plan.royalists ?? 0, all = world.raidGround?.royalists ?? 0, rest = all - go, most = royalistsToGo(world);
  if (!go || rest <= 0 || go !== inOneTrip(world) || councilTrips(world, plan) > 1) return [];
  const others = rest === 1 ? "the other man" : `the other ${countWords(rest).replace(/^a /, "")}`;
  const boats = soundBoats(world).map((b) => `the ${boatName(ours(world).cls, b.id)}`), named = boats.length > 1 ? `${boats.slice(0, -1).join(", ")} and ${boats.at(-1)} hold` : `${boats[0]} holds`;
  return [spoken("first-lieutenant", `I'd leave ${others} aboard, sir. ${capital(named)} ${countWords(tripCarries(world))}, and to go back for ${go === most ? "" : `${countWords(most - go)} `}more would keep the first of the party ${aboutWords(beachWait(world, { ...plan, royalists: go === most ? Math.min(all, go + tripCarries(world)) : most }))} upon that beach.`)];
}

/** More than one trip of the boats: how long the first of them must wait on the beach for the rest, from where he has her. */
function tripsWords(world: World, plan: RaidPlan): string {
  const loads = loadsOf(world, plan), waits = beachWait(world, plan);
  return `The boats carry ${countWords(tripCarries(world))}, sir, so it's ${countWords(loads.length)} trips. From here the first of them must lie on that beach ${aboutWords(waits)} for the rest, and they'll be as long coming off.`;
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The council as it stands: the plan, the officers' doubts, and how to change it. Each line names its speaker. */
export function councilLines(world: World): string[] {
  const c = world.council!, plan = c.plan;
  const b = (world.batteries ?? []).find((x) => x.id === plan.battery);
  const items = councilItems(world).map((item, i) => `  ${i + 1}. ${ITEM_NAMES[item]}: ${optionWords(world, item, valueOf(plan, item), plan)}${item === "men" && world.raidGround?.marines && !plan.marines ? "; the marines stay in the ship" : ""}`);
  const head = `To take ${b?.name ?? "the battery"} from the land side, sir: ${LEADERS[plan.leader]}, as it stands.`;
  const flaws = councilFlaws(world).map((f) => spoken(FLAW_SPEAKER[f.who] ?? "first-lieutenant", flawWords(world, f.flaw, plan)));
  return [spoken("first-lieutenant", [head, ...items, "  Give me a number to change it, sir, \"carry on\" to send them, or \"belay\" to give it up."].join("\n")), ...placeAdvice(world, plan), ...longPull(world, plan), ...leftAboard(world, plan), ...gunWords(world, plan), ...handsWords(world), ...warnedWords(world, plan), ...flaws];
}

/** The options of the item asked, numbered. */
export function councilAskLines(world: World, item: CouncilItem): string[] {
  const plan = world.council!.plan;
  const opts = councilOptions(world, item).map((v, i) => `  ${i + 1}. ${optionWords(world, item, v, plan)}`);
  return [spoken("first-lieutenant", [`${ITEM_NAMES[item]}, sir?`, ...opts].join("\n"))];
}

/** The boats alongside between two loads of a party too large for one (the-royalists.md, R4). */
export function raidTripWords(d: Record<string, unknown>): string {
  const n = (k: string) => countWords(Number(d[k])), last = Number(d.going) === Number(d.left);
  if (d.way === "in") return `The boats are back, sir. ${capital(n("ashore"))} are ashore, and ${last ? "the last" : "the next"} ${n("going")} are going down into them.`;
  return `The boats are alongside with ${n("off")} of the party, sir, and going straight in again for ${Number(d.left) > 1 ? `the other ${n("left")}` : "the last man"}.`;
}

const LED: Record<string, string> = { "first-lieutenant": "the first lieutenant", "second-lieutenant": "the second lieutenant", sergeant: "the sergeant of marines" };

/** The leader's report on his return, as the Gazette printed such things. */
export function raidReportWords(d: Record<string, unknown>): string {
  const lost = Number(d.lost), name = String(d.name ?? "the battery"), after = afterRoyalists(d);
  const loss = after?.loss ?? (lost ? `with the loss of ${lost === 1 ? "one man" : `${countWords(lost)} killed and wounded`}` : "without loss");
  const led = d.led ? `${capital(LED[String(d.leader)] ?? "the officer who led them")} ${d.led === "killed" ? "is killed" : "is not come off"}, sir. ${d.unled ? "The gunner's mate" : "M. de Kergoat"} gives this account of it. ` : "";
  // He was in the boats himself, and speaks of what was fired and not of what it did.
  const guns = d.boatGuns === "carronade" ? " The launch fired grape upon the soldiers while we were getting in." : d.boatGuns ? " The boats kept their swivels going upon the soldiers while we were getting in." : "";
  return `${led}${reportWords(d, loss, name)}${guns}${after?.said ?? ""}`;
}

interface Fell { killed: number; wounded: number; taken: number }
/** With royalists in the party: whose the losses were, those left on the shore, the dead, and what M. de Kergoat is about. Null with none. */
function afterRoyalists(d: Record<string, unknown>): { loss: string; said: string } | null {
  const own = d.own as Fell | undefined, theirs = d.royalists as Fell | undefined;
  if (!own || !theirs) return null;
  const a = own.killed + own.wounded, b = theirs.killed + theirs.wounded, dead = own.killed + theirs.killed, taken = own.taken + theirs.taken;
  const fate = [dead ? "killed" : "", own.wounded + theirs.wounded ? "wounded" : ""].filter(Boolean).join(" and ");
  const loss = !a && !b ? "without loss" : `with ${a ? countWords(a) : "none"} of ours${b ? `${a ? "" : ","} and ${countWords(b)} of the royalists` : ""} ${fate}${b ? "" : ", and none of the royalists"}`;
  const left = taken ? ` ${capital(countWords(taken))} of the party are left on that shore${theirs.taken ? `, and the French shoot such men as ${d.unled ? "these" : "M. de Kergoat's"} when they take them in arms` : ""}.` : "";
  const buried = !dead ? "" : d.dead === "left" ? ` We had to leave ${dead === 1 ? "our dead man" : "our dead"} where ${dead === 1 ? "he" : "they"} fell.` : ` We've brought ${dead === 1 ? "our dead man" : "our dead"} off with us, to be buried at sea.`;
  const his = d.led ? "" : d.unled ? (b || theirs.taken ? " The Bretons are calling their own names over in the waist." : d.taken ? " The Bretons are singing in the waist, and I've not liked to stop them." : "") : b || theirs.taken ? " M. de Kergoat is calling his people's names over in the waist." : d.taken ? " M. de Kergoat says that he has waited three years to walk into a battery of theirs, and is obliged to you." : "";
  return { loss, said: `${left}${buried}${his}` };
}

function reportWords(d: Record<string, unknown>, loss: string, name: string): string {
  if (d.recalled && d.landed === false) return "We never got ashore, sir: we came back as you ordered.";
  if (d.recalled && !d.taken) return `We came off as you ordered, sir, ${loss}. ${capital(name)} stands as it was.`;
  if (d.turnedBack) return `We were seen${d.picket ? " as we landed" : ""}, sir, and the soldiers of the village were up at the battery before us. They were too many for us, so I didn't go in at it: we came down again, and came off ${loss}. ${capital(name)} stands.`;
  if (!d.taken) return `We were beaten back at the top, sir, ${d.discovered ? "for they were ready for us" : "by a guard stronger than we looked for"}, and came off ${loss}. ${capital(name)} stands.`;
  // "Them" after the guns have been spoken of: there was firing heard as they went in, and it was the party they had not known of.
  const guns = d.discovered ? "its guns" : "them", work = d.destroyed ? `burst ${guns}, burned the carriages and blew up the magazine` : d.work === "destroy" ? `spiked ${guns}, but the troops came up before we could burst ${d.discovered ? "them" : "any"}` : `spiked ${guns}`;
  return `We carried ${name}, ${d.discovered ? "though they had seen us coming," : "and were in among the guns before they knew of us,"} and ${work}, sir. We came off ${loss}.`;
}

const LETTER_LEADS: Record<RaidLeader, string> = { "first-lieutenant": "my first lieutenant", "second-lieutenant": "the second lieutenant", sergeant: "the sergeant of marines" };
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Lines of at most `width` characters. */
function wrapped(text: string, width = 96): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    if (line && line.length + 1 + word.length > width) { out.push(line); line = word; } else line = line ? `${line} ${word}` : word;
  }
  if (line) out.push(line);
  return out;
}

/** The officer who led the party, named in the letter if he was killed: "; and I have to regret the death of Mr Lisle, who led them". */
function fellLeading(world: World, res: ReturnType<typeof raidResult>): string {
  const o = res?.lost.officers.find((x) => x.fate === "killed");
  return o ? `; and I have to regret the death of ${o.name ?? world.people?.find((p) => p.role === o.role)?.name ?? LETTER_LEADS[o.role as RaidLeader] ?? "the officer"}, who led them` : "";
}

/** The captain's letter to the admiral at the raid level's end, in the form such letters took in the Gazette. */
export function raidLetter(world: World): string[] {
  const l = world.raidLevel!, r = world.raid, res = raidResult(world), me = ours(world);
  const name = (world.batteries ?? []).find((x) => x.id === l.battery)?.name ?? "the battery";
  const d = new Date((world.epoch ?? 0) + world.t * 1000);
  const dateline = `His Majesty's Sloop ${me.ship.name}, off the Cap d'Erquy, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}.`;
  const parts: string[] = [];
  const fought = (world.batteries ?? []).filter((b) => b.opened !== undefined), silenced = fought.filter((b) => b.silenced !== undefined).map((b) => b.name);
  // The royalists are in no paper that goes home (the user, 2026-12-28): neither those sent nor those lost.
  const theirs = res?.lost.royalists;
  const ship = shipLosses(world); // the party's are in its own result
  const fight = fought.length ? ` I was fired upon by ${fought.length === 1 ? fought[0]!.name : "the batteries on the Cap d'Erquy"} as the sloop stood in${silenced.length ? `, and engaged them; ${silenced.join(" and ")} ${silenced.length === 1 ? "was" : "were"} silenced` : ""}.` : "";
  if ((!r || !res) && fought.length) parts.push(`I have the honour to acquaint you that, standing in to look into the bay of Erquy, I found ${name} and the batteries about it.${fight.replace(" as the sloop stood in", "")} Finding them too strong to be attempted by a party from the sloop, I stood out again.`);
  else if (!r || !res) parts.push(`I have the honour to acquaint you that, having looked into the bay of Erquy and found ${name} and the batteries about it, I did not judge it prudent to attempt them, and stood out again.`);
  else {
    const place = placeOf(world, r.plan.place)?.name ?? "a beach near it";
    const men = `${countWords(r.plan.men)} seamen${r.plan.marines ? ` and ${countWords(r.plan.marines)} marine${r.plan.marines === 1 ? "" : "s"}` : ""}`;
    // Told in the order it happened: fired on standing in, then the party sent.
    if (fought.length) parts.push(`I have the honour to acquaint you that, standing in to look into the bay of Erquy,${fight.replace(" as the sloop stood in", "")} Finding ${name} commanded the anchorage, I sent ${LETTER_LEADS[r.plan.leader]} with ${men} to land at ${place} and take it from the land side.`);
    else parts.push(`I have the honour to acquaint you that, finding ${name} commanded the anchorage of Erquy, I sent ${LETTER_LEADS[r.plan.leader]} with ${men} to land at ${place} and take it from the land side.`);
    const landed = r.beats.some((x) => x.beat === "landed");
    parts.push(res.state === "destroyed" ? "They carried it, spiked and burst its guns, burned the carriages and blew up the magazine."
      : res.state === "spiked" ? "They carried it and spiked its guns."
      : r.lostAll && r.lostAt === "boat" ? ""
      : r.lostAll ? (r.lostAt === "battery"
        ? (r.lostToTroops === false ? "They were overpowered in the assault." : "They were overpowered in the assault, the troops of the district having come up to the battery.")
        : "They were overpowered by the troops of the district before the boat could bring them off.")
      : r.turnedBack ? "They were seen, and finding the troops of the district drawn up in the battery before them, and in much superior force, they returned to the boats without attempting it."
      : r.recalled ? (landed ? "I judged it necessary to recall them before they could effect their object." : "I judged it necessary to recall them before they had landed.")
      : "They found the enemy prepared, and were obliged to re-embark.");
    if (r.lostAll && r.lostAt === "boat") parts.push("The boat bringing them off was lost on the rocks, and with her the party.");
    if (r.boatGuns?.carronade && !r.lostAll) parts.push("Their coming off was covered by the launch, in whose bow I had caused a carronade to be mounted.");
    const missing = res.missing - (theirs?.taken ?? 0);
    parts.push(missing ? `${capital(countWords(missing))} of the party could not be brought off.` : "");
  }
  // The loss of the whole: the party's and the sloop's under the batteries' fire.
  const killed = (res?.killed ?? 0) - (theirs?.killed ?? 0) + ship.killed, wounded = (res?.wounded ?? 0) - (theirs?.wounded ?? 0) + ship.wounded;
  if (r || fought.length) parts.push(killed + wounded ? `Our loss is ${countWords(killed)} killed and ${countWords(wounded)} wounded${fellLeading(world, res)}.` : "This service was performed without loss.");
  if (l.ended === "burnt") parts.push("I have further to report, with the deepest regret, the loss of the sloop by fire, kindled by the enemy's heated shot.");
  // From the career's week the letter goes to the officer whose orders sent him (J6, finding 4).
  const to = world.levelOrders?.from.includes("d'Auvergne") ? "Captain d'Auvergne" : "the admiral";
  return [`Your letter to ${to}:`, "", dateline, "", "Sir,", "", ...wrapped(parts.filter(Boolean).join(" ")), "",
    "I have the honour to be, Sir, your most obedient humble servant."];
}

/** The level's end, for the line after the letter. */
export function raidEndWords(world: World): string {
  const l = world.raidLevel!, res = raidResult(world);
  if (l.ended === "burnt") return "the sloop is lost by fire";
  if (l.ended === "lost") return "the party lost ashore";
  if (l.ended === "left") return "the sloop has left the bay";
  if (world.raid?.partLost) return `${res?.state === "standing" ? "the battery standing" : `the battery ${res?.state}`}, and part of the party left ashore`;
  return res?.state === "destroyed" ? "the battery destroyed and the party back aboard" : res?.state === "spiked" ? "the battery spiked and the party back aboard" : "the party back aboard, the battery standing";
}
