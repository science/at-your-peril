/**
 * The day of the week (docs/design/the-week.md, model 9; WK5): the morning's choices, and a day left to the
 * officers resolved by the week's dice, weighted by the district's attention, and reported in the first
 * lieutenant's words that evening. The day taken in hand (an episode) comes with WK7; the temptations with WK8.
 */
import { beatenAt, wearyAt } from "./week-reckless.ts";
import { ROUSED, UNEASY } from "../orders/cove-watch.ts";
import { roundsWords } from "./cove-kept.ts";
import { Rng } from "../core/rng.ts";
import { compassWords } from "../core/angles.ts";
import { aboutTimeWords } from "../core/clock.ts";
import { countWords, numberWords } from "../core/words.ts";
import { beaufortName } from "../weather/beaufort.ts";
import { place } from "../coast/places.ts";
import { coveOf, DAY_HOURS, DISTRICTS, districtOf, passage, passageHours, reachable, type District, type DistrictId, type Station } from "./week-bay.ts";
import { COVE_DISTRICT, NOISE, quietDay, raise, REST, type Attention } from "./week-attention.ts";
import { dateOf, dayEpoch, isLeeShore, NO_LANDING_FORCE, weekDays, type Choice, type DayLog, type DayWeather, type Known, type Outcome, type Temptation, today, type Week } from "./week.ts";
import { patrolWords, setPatrols, stepWarship } from "./week-patrols.ts";
import { choiceMornings, daysOfChoice, isChoice, STAND_HOURS, whenDone } from "./week-three.ts";
import type { PilotsWord } from "./council-facts.ts";
import { goneOf, marinesWords, shareLost, type LostMen } from "./lost-men.ts";
import { alarmWords, burialWords, COMPANY, costApart, deadOf, deadWords, homeWords, helpOf, leftWords, ledBy, marinesLanded, musterWords, ofTheirs, oursOf, partyOf, shortOfHands, takeOff, THEIR_OFFICER } from "./royalists.ts";
import { alongsideAt, comes, didBoats, hisPlan, HOURS, lostInBoats, nightOf, type BoatsDid, type Came, type Leader, type Night, type NightPlan } from "./cutting-out.ts";
import { drawnTo, noiseCounted, sitUpFor } from "./week-feint.ts";
import { clockOf, dayOf, daylight, endOf, nightOn, timeWords } from "./week-hours.ts";
import { deedTook, isUnseen, landingSeen, PULL, pullIn, SHOW } from "./week-legs.ts";
import { bargain, JETTY_BATTERY, jettyTonight, maySpeak, PURSES } from "./week-jetty.ts";
import { comesOf, didOf, hisRaid, isStormed, landedIn, landsBy, lostAshoreBy, seenAtJetty, SITTING_COSTS, type RaidCame, type RaidDid, type RaidNight, raidNightOf, type RaidPlan, tollOf } from "./storming.ts";

export { NO_LANDING_FORCE, type Choice } from "./week.ts";

/** The batteries the week knows, by T85's ids, as the first lieutenant names them. */
export const BATTERY_NAMES: Readonly<Record<string, string>> = {
  brehat: "the battery at Bréhat", "saint-quay": "the battery at Saint-Quay", roselier: "the battery on the Pointe du Roselier",
  erquy: "the battery on the Cap d'Erquy", "la-latte": "Fort-la-Latte",
};

/** The hours of a day's work, from the midnight before it: the light goes; a party that went in at seven is back in the boats; one that went in at four is. And she must have raised the cape by six in the evening of the day after the last, for it is dark after that. */
export const DUSK = 16.5, EARLIEST = 21, LATEST = 30;
const AT_THE_COVE = 42, RAID_DONE = { early: EARLIEST, midnight: 26, late: LATEST } as const;

/** The passage back to the cove from a place left at an hour, by the master's reckoning in the day's wind: `late`, if she would not be there for the first of the pickup's nights. */
export function homeward(week: Week, from: Station, done: number): { hours: number; arrives: number; late: boolean; beating: boolean } {
  const { hours, beating } = passage(from, COVE_DISTRICT, week.weather[Math.min(week.day, weekDays(week)) - 1]!), arrives = done + hours;
  return { hours, arrives, late: arrives > AT_THE_COVE, beating };
}
/** The same from where the last day left her: when the boats came off, if it was a night's work. */
export function homewardAtLast(week: Week): ReturnType<typeof homeward> & { from?: Station } {
  // By hours she has made it already, and it is told as it was.
  const b = week.hours?.back; if (b) return { hours: b.hours, beating: b.beating, late: b.late, arrives: week.hours!.at - 24 * (weekDays(week) - 1), ...(b.from === "sea" ? {} : { from: b.from }) };
  const l = week.log.at(-1);
  return homeward(week, week.station, l?.raid ? RAID_DONE[l.raid.plan.hour] : l?.night ? HOURS[l.night.plan.hour] + 1 : DUSK);
}
/** The hours at which a party may go in on the last night and be back at the cove in time; every hour on the nights before it. */
const inTime = (week: Week, d: DistrictId) => (week.hours ? { raid: () => true, boats: () => true } : { raid: (h: keyof typeof RAID_DONE) => week.day < weekDays(week) || !homeward(week, d, RAID_DONE[h]).late, boats: (h: keyof typeof HOURS) => week.day < weekDays(week) || !homeward(week, d, HOURS[h] + 1).late });
/** For whoever settles it with the captain: how long the passage is, and the hours that are too late for it. Nothing, if none is. */
export function tooLate(week: Week, d: DistrictId): { hours: number; late: string[] } | undefined {
  // By hours the hour is laid off, and it is too late or it is not, by what the work takes at the most.
  if (week.hours) { const hours = homeward(week, d, 0).hours; return week.hours.at + 4 + hours > endOf(week) ? { hours, late: ["early", "midnight", "late", "evening", "middle", "morning"] } : undefined; }
  const may = inTime(week, d), late = [...(["early", "midnight", "late"] as const).filter((h) => !may.raid(h)), ...(["evening", "middle", "morning"] as const).filter((h) => !may.boats(h))];
  return late.length ? { hours: homeward(week, d, 0).hours, late } : undefined;
}

/** The morning's choices: the offing always; and for each district she can reach by the evening, the rest. In a week of three choices, whatever either of the days of this one would serve for; and nothing, on a day on which he does not choose. */
export function morningChoices(week: Week): Choice[] {
  if (week.three) return isChoice(week) ? [...notAtAPlace(week), ...DISTRICTS.flatMap((d) => thingsAt(week, d))].filter((c) => whenDone(week, c)) : [];
  const reach = reachable(week.station, week.weather[week.day - 1]!);
  return [...notAtAPlace(week), ...DISTRICTS.flatMap((d): Choice[] => (reach.includes(d.id) ? thingsAt(week, d) : canStandFor(week, d.id) ? [{ kind: "stand", district: d.id }] : []))];
}
const notAtAPlace = (week: Week): Choice[] => [{ kind: "offing" }, ...(!week.hours && shelters(week.weather[week.day - 1]!) ? [{ kind: "anchorage" } as const] : [])];
/** All that there is to be done off a place, whether or not she can be there. */
function thingsAt(week: Week, d: District): Choice[] {
  const at = { district: d.id };
  return [
    { kind: "show", ...at }, ...d.harbours.map((harbour): Choice => ({ kind: "look", ...at, harbour })),
    ...(shortOfHands(week) ? [] : d.batteries.filter((b) => week.targets[b] === "standing").map((battery): Choice => ({ kind: "raid", ...at, battery }))),
    ...(d.id === "saint-quay" && maySpeak(week) ? PURSES.map((louis): Choice => ({ kind: "speak", ...at, louis })) : []),
    ...week.temptations.filter((t) => t.district === d.id && t.known !== undefined && t.state === "there").map((t): Choice => ({ kind: "take", ...at, temptation: t.id })),
  ];
}
/** Whether a thing may be done today: it is offered this morning; or, in a week of three choices, she can be off the place by dark, whichever of its days this is. */
function mayDo(week: Week, c: Choice): boolean {
  if (week.hours) return "district" in c ? !week.hours.here && week.station === c.district && c.kind !== "stand" && (c.kind === "beach" || thingsAt(week, districtOf(c.district)).some((x) => JSON.stringify(x) === JSON.stringify(c))) : c.kind === "offing";
  const all = !week.three ? morningChoices(week) : "district" in c ? (passageHours(week.station, c.district, week.weather[week.day - 1]!) <= DAY_HOURS ? thingsAt(week, districtOf(c.district)) : []) : notAtAPlace(week);
  return all.some((x) => JSON.stringify(x) === JSON.stringify(c));
}

/** Whether a place out of reach by the evening can be reached by daylight tomorrow: not onto a lee shore in the dark, nor on the last morning. */
function canStandFor(week: Week, d: DistrictId): boolean {
  const today = week.weather[week.day - 1]!;
  return week.day < weekDays(week) && !isLeeShore(today.from) && passageHours(week.station, d, today) <= STAND_HOURS;
}

/** A blow the cove under the land shelters her from: a westerly, not one onto the land (J4). */
export const shelters = (d: DayWeather): boolean => !!d.blow && !isLeeShore(d.from);

/** Riding out a blow at anchor, left to the officers, she drags and anchors again this often, and loses an anchor this often (ESTIMATES). */
const DRAGS = 0.15, LOSES_ANCHOR = 0.05;

/** A temptation in words, as the first lieutenant names her: "a privateer lugger at anchor". */
export function temptationWords(t: Temptation): string {
  return t.kind === "privateer" ? "a privateer lugger at anchor" : t.kind === "gun-boat" ? "a gun-boat at her moorings" : "a convoy of coasters at anchor, with a corvette of sixteen guns to guard them";
}

/** What is seen in each harbour when nothing lies there that is worth a day. The ships at Binic are what Renouf speaks of (council-words.ts); nobody could bring one out. */
const LYING: Readonly<Record<string, string>> = {
  brehat: "the pilots' boats drawn up on the shingle, and a coaster with her topmast down",
  "saint-quay": "a row of fishing boats behind the mole, and a coaster discharging salt",
  binic: "fishing boats, and seven Newfoundland ships laid up on the sand with their topmasts down and no sails bent",
  "le-legue": "two coasters and some lighters in the river, moored along the quay",
  erquy: "fishing boats, and a coaster drying her sails",
  dahouet: "a dozen fishing boats up the creek, and a coaster made fast to the rocks below them",
  "saint-cast": "fishing boats hauled up on the beach, and nets drying over them",
};
/** The same in the words of a report. `outside`: something armed lay outside it, so that nobody may say that there was nothing armed; `before`: the day that it was seen last, with nothing new since. */
export const quietWords = (harbour: string, outside: boolean): string => `${LYING[harbour] ?? "fishing boats"}${outside ? "" : "; nothing armed"}`;
/** Who turned out on the shore for her: by how far the place is roused above its ordinary watch (ESTIMATES). */
export const GUARDS = ["no soldiers", "a guard of thirty", "a company of soldiers"] as const;
export const turnedOut = (r: number): 0 | 1 | 2 => (r < 0.15 ? 0 : r < 0.45 ? 1 : 2);
/** How many guns a battery has, as they are counted through a glass from the sea. */
const GUNS = (battery: string): string => (battery === "erquy" ? "three" : "two");
/** The miles that she wants between her and the land before anybody goes to dinner. */
const SEA_ROOM = 6;

/** A fisherman is stopped and questioned on a day she looks into a harbour this often (ESTIMATE). */
const FISHERMAN = 0.5;

/**
 * What a fisherman says (model 8): where the soldiers have gone, by the most roused district, in words; or that he
 * has seen none, when the coast is at its ordinary watch.
 */
function fishermansWord(week: Week): Pick<Known, "text" | "about"> {
  const most = DISTRICTS.reduce((a, d) => (week.attention[d.id] > week.attention[a.id] ? d : a), DISTRICTS[0]!);
  if (week.attention[most.id] - REST < 0.1) return { text: week.log.some((l) => (l.choice.kind === "raid" || l.choice.kind === "take") && !["withdrawn", "kept-off", "avoided"].includes(l.outcome)) ? "A fisherman we stopped has seen no soldiers on the roads, sir, for all the noise that we've made." : "A fisherman we stopped has seen no soldiers this week, sir: the coast is as it was." };
  return soldiersAt(most);
}

/** The word that there are soldiers in a district, as a fisherman gives it. */
function soldiersAt(most: District): Pick<Known, "text" | "about"> {
  const at = DISTRICTS.indexOf(most), brieuc = DISTRICTS.findIndex((d) => d.id === "saint-brieuc");
  const where = at === brieuc ? `there are soldiers about ${most.name}` : `soldiers marched out of Saint-Brieuc yesterday, going ${at < brieuc ? "west" : "east"} toward ${most.name}`;
  return { text: `A fisherman we stopped says ${where}, sir.`, about: most.id };
}

/**
 * What he says when it is not so (the-council.md, Decided 1): soldiers, on a coast that has seen none, this often (ESTIMATE). He never
 * calls a coast quiet that is roused, for that might cost men: what he says can only keep the captain from a place he might have gone to.
 */
const INVENTS = 0.3;
function invented(rng: Rng, here: DistrictId): Pick<Known, "text" | "about"> {
  const elsewhere = DISTRICTS.filter((d) => d.id !== here && d.id !== "erquy");
  return soldiersAt(elsewhere[Math.floor(rng.next() * elsewhere.length)]!);
}

/** The day's own dice: from the week's seed and the day, so a day is the same however the week is taken up again. By hours more than one thing may be done in a day, and each after the first has its own. */
const diceOf = (week: Week) => new Rng(week.seed * 7919 + 1000 + week.day + (week.hours ? 100 * week.log.filter((l) => l.day === week.day).length : 0));

/** Whether a corvette is searching off a place tonight: nobody aboard knows it until she is seen. */
export const guardedTonight = (week: Week, d: DistrictId): boolean => !!week.corvette && week.corvette.from <= week.day && week.corvette.searching === d;

/** The posts of those who may lead, when nobody has said who they are. */
const whoMayLead = (week: Week): readonly [Leader, Leader] => (firstLieutenantAway(week) ? ["second-lieutenant", "master's-mate"] : ["first-lieutenant", "second-lieutenant"]);

/** By hours: the time at which they land, or are alongside of her, half an hour or an hour from now, and what light there is then (T290). */
const byHours = (week: Week, after: number): { by?: { at: number; day: number; first: number; pull: number } } => {
  const h = week.hours; if (!h) return {};
  const t = h.at + after; return { by: { at: clockOf(t), day: daylight(week, t), first: clockOf(nightOn(week, dayOf(t)).first), pull: after } };
};
/** What is so on the night that the boats go in for a vessel: on the day's own dice, which are thrown here, so that it is the same night however he settles it. */
export function nightFor(week: Week, c: Extract<Choice, { kind: "take" }>, leaders: readonly [Leader, Leader] = whoMayLead(week)): Night {
  const t = week.temptations.find((x) => x.id === c.temptation)!;
  return nightOf({
    kind: t.kind === "gun-boat" ? "gun-boat" : "privateer", harbour: t.harbour, day: week.day, first: week.first, weather: week.weather[week.day - 1]!, leaders,
    roused: roused(week, c.district), armed: (week.patrols[c.district] ?? []).filter((p) => p !== "chasse-maree").length, strength: Math.max(0, 1 - week.killed / COMPANY),
    battery: districtOf(c.district).batteries.some((b) => week.targets[b] === "standing"), ...byHours(week, 1), weary: wearyAt(week),
  }, diceOf(week));
}

/** How well the landing is known to those who are sent, and the time and the light at which they will be on the beach. */
function asKnown(week: Week, d: DistrictId): Pick<Parameters<typeof raidNightOf>[0], "by" | "known"> {
  const h = week.hours; return h ? { ...byHours(week, pullIn(isUnseen(week, d, h.at))), known: landingSeen(week, d) ?? "none" } : {};
}
/** The same of a raid that is left to chance (storming.ts). */
export function raidNightFor(week: Week, c: Extract<Choice, { kind: "raid" }>, leaders: readonly [Leader, Leader] = whoMayLead(week)): RaidNight {
  return raidNightOf({
    battery: c.battery, day: week.day, first: week.first, weather: week.weather[week.day - 1]!, leaders,
    roused: rousedForRaid(week, c.district), armed: (week.patrols[c.district] ?? []).filter((p) => p !== "chasse-maree").length, strength: Math.max(0, 1 - week.killed / COMPANY), royalists: week.royalists?.fit, ...(ledBy(week.royalists) ? {} : { unled: true as const }), warned: week.alarmed, sitting: !!sitUpFor(week, c.district), ...asKnown(week, c.district), weary: wearyAt(week), again: !!beatenAt(week, c.battery),
    ...(week.jetty && c.battery === JETTY_BATTERY ? { jetty: jettyTonight(week, week.hours!.at + pullIn(isUnseen(week, c.district, week.hours!.at))) } : {}),
  }, diceOf(week));
}

/** The raid as it is reported. `he`: who took the party in, as he who reports it would say it. */
/** What he did himself from the deck, and what came of it, as the evening's report has it. */
const RAID_DID: Readonly<Record<RaidDid, string>> = {
  won: " They had been held at the gate until the twenty that you sent came up with them.",
  carried: " The twenty that you sent met them coming away, and helped to bring them off.",
  held: " There were soldiers after them, and the twenty that you sent turned those back.",
  covered: " The twenty that you sent came off last, and covered them.",
  mistook: " The twenty that you sent met them in the dark, and shots were fired before they knew each other.",
  late: " The twenty that you sent came up when it was over.",
  found: " They had lost their way until you showed them a light.",
  woke: " The light that you showed brought the guard out.",
  idle: " They saw the light that you showed, but had found the place by then.",
  down: "", tried: " They were coming away already when your rockets went up.", strayed: " It was your rockets that brought them back.",
};
const BOATS_DID: Readonly<Record<BoatsDid, readonly [guns: string, none: string]>> = {
  woke: [" Nobody had seen them until the ship opened fire.", " Nobody had seen them until the ship opened fire."],
  won: [" The ship had drawn the battery's fire, and they got in under it.", " The ship's broadside had everybody looking the other way."],
  drew: [" The ship drew the battery's fire while they were at it.", " The ship's broadside kept the people on shore quiet while they were at it."],
  covered: [" The ship's guns covered them as they came away.", " The ship's guns covered them as they came away."],
  useless: [" The ship had drawn the battery's fire, and it was not enough.", " The ship's broadside did not keep the people on shore quiet for long enough."],
};
function raidWords(c: RaidCame, p: RaidPlan, name: string, he: string, did: RaidDid | null, n: Pick<RaidNight, "at" | "day" | "jetty">): string {
  const at = n.at !== undefined ? timeWords(n.at) : { early: "seven in the evening", midnight: "midnight", late: "four in the morning" }[p.hour], sold = !!n.jetty?.sold, J = landsBy(p) === "jetty", way = J ? " by the jetty" : p.look === "strand" ? " by the strand" : "", went = `${he} took the party in to ${name}${way} ${byLight(n.day)}, sir, at ${at}, and`;
  if (c.went === "turned") return `${he} took the boats in towards the jetty at Le Portrieux ${byLight(n.day)}, sir, at ${at}, and the jolly boat went ahead to look at it. ${n.jetty && seenAtJetty(n) === "wrong" ? "There were soldiers lying behind it, with the fisherman holding up his lantern to us. " : "Nobody was seen there but the fisherman. "}The boats came back to the ship, and nobody was landed.`;
  const how = c.went === "lost" ? "never came to it: the way was lost among the lanes, and they came back to the boats."
    : c.went === "beaten" ? ((n.day ?? 0) > 0.5 ? SEEN_ALL_THE_WAY : J && sold ? "was beaten off: there were soldiers waiting for us behind the nets, for the man at the jetty had sold us." : c.seen ? "was beaten off: they were awake and ready for us." : "was beaten off, though nobody had seen them until they were at the wall.")
    : c.went === "called" ? (c.state === "spiked" ? "came off at your signal, with the guns spiked and nothing more done." : "came off at your signal, with nothing done to the guns.")
    : c.went === "cut" ? "carried it; but the soldiers came before the powder was laid, and the guns are only spiked."
    : c.state === "spiked" ? "carried it, and spiked the guns: they'll have them drilled out within the day." : "carried it: the guns burst and the magazine blown.";
  return `${went} ${how}${c.chased ? ` They were followed to the boats${c.boat ? ", and one of the boats was left there" : ""}.${c.fired === "carronade" ? " The launch fired grape from her bow while they got in." : ""}` : ""}${did ? RAID_DID[did] : ""}${!sold || c.went === "lost" || !(c.fought || c.chased) ? "" : !J ? " Some of those who fought us had been put at the jetty to wait for us, and came along the shore." : c.went === "beaten" ? "" : " There were soldiers waiting for us at the jetty, for the man had sold us, and we went through them."}`;
}

/** How dark it was; and what is said of a party that went in by daylight, and was beaten off. */
const byLight = (day = 0): string => (day >= 1 ? "by daylight" : day > 0 ? "in the dusk" : "after dark");
const SEEN_ALL_THE_WAY = "was beaten off. They saw us from the time that the boats left the ship, and they were firing at us all the way up from the beach, and all the way down to it.";

/** The night as it is reported: what the boats did, by the plan they went on. */
function nightWords(c: Came, p: NightPlan, what: string, harbour: string, n: Pick<Night, "at">): string {
  const at = aboutTimeWords((alongsideAt(n, p.hour) - 8) * 3600), hers = "she's ours, with a prize crew in her.";
  switch (c.went) {
    case "quiet": return `The boats were alongside ${what} in ${harbour} at ${at}, sir, before anybody saw them, and cut her out: ${hers}`;
    case "fight": return `They were awake in ${what}, sir, when the boats came to her in ${harbour} at ${at}, and our people boarded her all the same, and cut her out: ${hers}`;
    case "found": return `The boats were alongside ${what} in ${harbour} at ${at}, sir, but she woke as they hooked on, with twice the people in her that we had looked for, and they came off without her.`;
    case "thrown": return `The boats went in for ${what} in ${harbour} at ${at}, sir, but they were seen on the way, and she was ready for them, and they came off without her.`;
    case "aground": return `The boats had ${what} in ${harbour} at ${at}, sir, and could not keep her: the tide had left her hard on the sand, and they came off without her.`;
    case "off": return `The boats went in for ${what} in ${harbour} at ${at}, sir, and were fired on before they reached her, and came off as you had ordered.`;
    case "called": return `The boats went in for ${what} in ${harbour} at ${at}, sir, and came off again at your signal. She lies there still.`;
  }
}

/** The alarm given at a district's post spreads along the coast by the evening: every district a little (model 4). */
function alarmAlong(att: Attention): void {
  for (const d of DISTRICTS) att[d.id] = Math.min(1, att[d.id] + NOISE.alarm);
}

/** How roused a district is above the coast's ordinary watch, 0 to 1. */
export const roused = (week: Week, d: DistrictId) => Math.max(0, (week.attention[d] - REST) / (1 - REST));

/** The same for a raid, without what is counted already in their sitting up for it. */
export const rousedForRaid = (week: Week, d: DistrictId) => Math.max(0, (week.attention[d] - noiseCounted(week, d) - REST) / (1 - REST));

/** What they made of it afterwards: beaten off by people who had sat up for them, or carried because the guard had been marched away to where she was shown (week-feint.ts). */
function feintTold(week: Week, d: DistrictId, outcome: Outcome): string {
  const raid = sitUpFor(week, d), gone = drawnTo(week, d), name = (x: DistrictId) => districtOf(x).name;
  if (raid && outcome === "beaten-off") return ` I think that they had been sitting up for us every night since we were ${raid.choice.district === d ? "last there" : `at ${name(raid.choice.district)}`}.`;
  return gone && outcome === "destroyed" ? ` Half the guard had been marched off to look for us at ${name(gone)}, by what the prisoners say, and were not back.` : "";
}

/** What came of doing it against all advice, for the man who gave the advice has to report it (week-reckless.ts); nothing, if it was carried all the same. */
function recklessTold(week: Week, c: Choice, outcome: Outcome): string {
  if (outcome !== "beaten-off" && outcome !== "failed") return "";
  return `${c.kind === "raid" && beatenAt(week, c.battery) ? " There were a good many more men in it than the last time, and they were waiting for us where we landed." : ""}${wearyAt(week) ? " The people had had no sleep, sir. They were slow, and I could not keep them together." : ""}`;
}

/** A raid left to the officers carries the battery this often at the ordinary watch, and this much less when roused (ESTIMATES). */
const RAID_CARRIES = 0.6, RAID_ROUSED = 0.75;

/** Each armed craft lying under the battery takes this share off a raid's chance of carrying it (ESTIMATE). */
const PATROL_GUARDS = 0.25;
/** How often she is noticed from the shore on a winter's day, lying well out with her sails off for half an hour (an ESTIMATE; T290). */
const NOTICED = 0.1;

/** What a raid costs: so many chances of a man wounded and of a man killed, each likelier where the coast is roused (ESTIMATES). */
const WOUND_ROLLS = 4, KILL_ROLLS = 2;
/** What the royalists add to the chance at Erquy, with a full party of them; and what a coast that has been warned leaves of it (the user, 2026-12-28: two fifths less likely; the first an ESTIMATE, by storming.ts). */
const THEY_CARRY = 0.2, WARNED_LEAVES = 0.6;
/** What it leaves of the chance when they are sitting up for her after another raid (the user, 2026-12-29: one fifth less likely). */
const SITTING_LEAVES = 0.8;
/** And how much oftener a man is hit then, in a week that was never told of any royalists. */
const DEARER = 1.5;
/** What is left of the chance with men who have had no sleep, and at a place that has beaten them off before; and what is put on the danger, as in storming.ts (ESTIMATES). */
const TIRED = { leaves: 0.6, danger: 45 }, AGAIN = { leaves: 0.8, danger: 60 };
/** The danger of it there, carried or not, as storming.ts has it of the other batteries (ESTIMATES). */
const DANGER_CARRIED = 32, DANGER_BEATEN = 52, DANGER_ROUSED = 20;
/** What daylight takes from the chance of it, and puts on the danger, as in storming.ts (ESTIMATES). */
const DAYLIGHT = { leaves: 0.85, danger: 60 };
/** The seamen in a party that the officers take in at Erquy, as the first lieutenant proposes when the raid is played (raid-council.ts); any marines go besides (ESTIMATE). */
const SEAMEN_LANDED = 30;

/** So long a passage brings her there as the light goes (the master's "with the last of the light", council-words.ts). */
const LAST_LIGHT = 7;
/** When she is off a place, the ship having begun at eight: by the master's hours, and never before nine. */
function arrives(week: Week, d: DistrictId): { late: boolean; at: string } {
  if (week.hours) { const { at } = week.hours, half = daylight(week, at) < 1, early = half && at % 24 < 12; return { late: half && !early, at: `${early ? "with the first of the light, " : half ? "with the last of the light, " : ""}at ${timeWords(at)}` }; }
  const h = passageHours(week.station, d, week.weather[week.day - 1]!), late = h >= LAST_LIGHT;
  return { late, at: `${late ? "with the last of the light, " : ""}at ${aboutTimeWords(Math.max(1, Math.round(h * 2) / 2) * 3600)}` };
}

/** The hour, in a week that goes by hours. */
const atNow = (week: Week): { at?: number } => (week.hours ? { at: week.hours.at } : {});

/** So many men, in words: "one man", "three men". */
const men = (n: number) => (n === 1 ? "one man" : `${n ? numberWords(n) : "no"} men`);
const capital = (s: string) => `${s[0]!.toUpperCase()}${s.slice(1)}`;

function costWords(wounded: number, killed: number): string {
  if (!wounded && !killed) return "No one hurt, sir.";
  if (!killed) return `${capital(men(wounded))} wounded, sir.`;
  return `${capital(men(killed))} killed${wounded ? ` and ${men(wounded)} wounded` : ""}, sir.`;
}

/** Who fell, for the day's log, if anybody did; and which of them were marines, after the losses in a report. */
const fell = (l: LostMen): Pick<DayLog, "lost"> => (l.leader || [l.marines, l.seamen, ...(l.royalists ? [l.royalists] : [])].some((f) => goneOf(f) + f.wounded) ? { lost: l } : {});
const whom = (l: LostMen): string => { const w = marinesWords(l); return w && ` ${w}`; };

/** The losses of a raid put into the week, ours and theirs apart: what is told of them, and what the log keeps; or null, when no royalists were there. `party`: how many went. */
function lostTogether(week: Week, l: LostMen, beaten: boolean, party: number): { words: string; dead: Pick<DayLog, "dead"> } | null {
  if (!week.royalists || !l.royalists) return null;
  takeOff(week.royalists, l.royalists); const dead = deadOf(l, beaten, party);
  return { words: `${costApart(l, 0, undefined, week.royalists)}${deadWords(dead, oursOf(l).killed + l.royalists.killed)}`, dead: dead ? { dead } : {} };
}

/** What was done with the dead of a raid in which no soldiers were, in a week of three choices: in the log, and in words. */
function ownDead(week: Week, l: LostMen, beaten: boolean, party: number): { words: string; dead: Pick<DayLog, "dead"> } {
  const dead = week.three && !l.royalists ? deadOf(l, beaten, party) : undefined;
  return { words: deadWords(dead, oursOf(l).killed), dead: dead ? { dead } : {} };
}

/** A day out of sight of the land, as it is reported: in a week of three choices the next way each time. */
const QUIET = ["A quiet day in the offing, sir, well out of sight of the land.", "We kept out of sight of the land, sir, and nobody came to look for us.", "Another quiet one, sir. There was nothing of the land to be seen, and I don't think that anybody there has missed us."];
/** Those who mend on a day out of sight of the land, by the day's dice, and are taken off the surgeon's list: one man in two. Theirs are drawn after ours, so that no other die is moved. */
export function mend(week: Week, rng: Rng = diceOf(week)): { mended: number; theirs: number } {
  let mended = 0, theirs = 0;
  for (let i = 0; i < week.wounded; i++) if (rng.chance(0.5, "week: a wounded man mends")) mended++;
  week.wounded -= mended;
  const r = week.royalists;
  for (let i = 0; i < (r?.wounded ?? 0); i++) if (rng.chance(0.5, "week: a wounded royalist mends")) theirs++;
  if (r) { r.wounded -= theirs; r.fit += theirs; }
  return { mended, theirs };
}

/** What is so on a night's work with the boats, and, if the captain has settled it, his plan. */
export type Settled = { night: Night; plan?: NightPlan } | { raid: RaidNight; plan?: RaidPlan };

/** What was made of a harbour looked into, from her crosstrees (docs/design/the-captain-aloft.md, 7; T312): what lies there made out or not, so many guns counted, and the soldiers counted, if anybody saw them. By the captain for himself, or by the officers (`theirs`), and by the one rule of sight. */
export interface LookPlayed { theirs?: true; lies: boolean; /** Her masts alone, seen over the land, as it is written down. */ masts?: string; guns: number; soldiers: "counted" | "none" }

/** The harbour looked into, and only what was made out of it known: what it costs is the same whoever looks. */
export const lookPlayed = (week: Week, choice: Extract<Choice, { kind: "look" }>, own: LookPlayed, heard?: PilotsWord | null): { outcome: Outcome; words: string } => reportDay(week, choice, undefined, heard, 0, own);

/**
 * A day left to the officers: the choice must be one offered this morning. It is resolved by the day's dice, the
 * week changed by it (where she lies, the attention, the battery's state, her hurt), the quiet districts settle, the
 * day logged, and the week goes on to the next morning. The evening report in the first lieutenant's words. `settled`: how a vessel is to be cut out, or a raid made, as the captain has it; else as the first lieutenant would. `marines`: how many of the flagship's she has still, who go in with the rest.
 */
export function reportDay(week: Week, choice: Choice, settled?: Settled, heard?: PilotsWord | null, marines = 0, own?: LookPlayed): { outcome: Outcome; words: string } {
  if (!mayDo(week, choice)) throw new Error(`not offered this morning: ${JSON.stringify(choice)}`);
  const rng = diceOf(week), att = week.attention;
  let outcome: Outcome, said: string, met: DayLog["met"], led: DayLog["led"], done: Done = {};
  if (choice.kind === "anchorage") {
    const roll = rng.next(), { rides } = coveOf(week);
    outcome = roll < LOSES_ANCHOR ? "lost-anchor" : roll < LOSES_ANCHOR + DRAGS ? "dragged" : "rode-it-out";
    said = outcome === "rode-it-out"
      ? `We rode out the blow at anchor ${rides}, sir, with a long scope veered: she held, and we weighed when it took off.`
      : outcome === "dragged"
        ? `We rode out the blow at anchor ${rides}, sir, but she dragged in the worst of it: we let go the second bower and she brought up, and we weighed when it took off.`
        : `We rode out the blow at anchor ${rides}, sir, but the best bower's cable parted in the worst of it: the anchor's lost, and she rode to the small bower.`;
    if (week.royalists?.fit) said += ledBy(week.royalists) ? ` ${THEIR_OFFICER}'s people were kept below, clear of the cable, and he says that he has no complaint to make of it.` : ` The Bretons were kept below, clear of the cable, and have made no complaint of it.`;
    return endDay(week, choice, "reported", outcome, said);
  }
  if (choice.kind === "stand") {
    return endDay(week, choice, "reported", "stood", `We kept the sea all day, sir, and stood for ${districtOf(choice.district).name} out of sight of the land: nobody saw us. We shall stand on through the night, and be off it at daylight.`);
  }
  if (choice.kind === "offing") {
    const { mended, theirs } = mend(week, rng), before = week.three ? week.log.filter((l) => l.choice.kind === "offing" && l.outcome === "quiet" && !l.between).length : 0;
    outcome = "quiet";
    said = `${QUIET[before % QUIET.length]}${mended ? ` ${capital(men(mended))} back to duty from the surgeon's list.` : ""}${theirs && !ledBy(week.royalists) ? ` ${capital(numberWords(theirs))} of the Bretons ${theirs === 1 ? "is" : "are"} on ${theirs === 1 ? "his" : "their"} feet again.` : theirs ? ` ${THEIR_OFFICER} has ${numberWords(theirs)} of his own on ${theirs === 1 ? "his" : "their"} feet again.` : ""}`;
  } else {
    const d = districtOf(choice.district), post = place(d.post).name, patrols = week.patrols[d.id] ?? [], there = arrives(week, d.id);
    const ranIn = d.batteries.some((b) => week.targets[b] === "standing") ? "ran back in under the guns" : "stood away along the shore, for there are no guns there now to run to";
    if (guardedTonight(week, d.id)) {
      // Met by the officers, the corvette is kept away from: an even fight, and the orders forbid it (model 5).
      raise(att, d.id, "seen-by-day");
      outcome = "avoided";
      met = { corvette: true };
      said = `A French corvette was off ${d.name}, sir, sixteen guns or so, out of Saint-Malo by her look: we kept away from her, as the orders say, and did nothing there.`;
    } else if (choice.kind === "show") {
      raise(att, d.id, "seen-by-day");
      alarmAlong(att);
      outcome = "seen";
      said = `We stood in off ${d.name} ${there.at}, sir, and were seen: the smoke went up on ${post}, and along the coast after it. We hauled off ${there.late ? "as the light went" : week.hours ? `again at ${timeWords(week.hours.at + SHOW)}` : "before the light went"}.`;
    } else if (choice.kind === "beach") {
      // How awake the place was, before she woke it. From well out she is seldom noticed, and nobody can be counted. What was found besides is told after this (week-look.ts).
      const near = choice.from === "near", saw = turnedOut(roused(week, d.id)), noticed = !near && rng.chance(NOTICED, "week: she is noticed, well out"); outcome = "looked"; done = near ? { saw } : noticed ? { noticed } : {};
      if (near || noticed) { raise(att, d.id, "seen-by-day"); alarmAlong(att); }
      said = near ? `We stood in off ${d.name} ${there.at}, sir, to within half a mile of the beach, and ${saw === 0 ? "saw no soldiers" : `${GUARDS[saw]} turned out on the shore to look at us`}; but they saw us as well as we saw them, and the smoke went up on ${post}.`
        : `We lay well out off ${d.name} ${there.at}, sir, with the glasses on the shore for half an hour, ${noticed ? `but somebody there has good eyes, and the smoke went up on ${post} before we had done` : "and nobody came out to look at us"}.`;
    } else if (choice.kind === "look") {
      const says = rng.chance(FISHERMAN, "week: a fisherman questioned") ? fishermansWord(week) : null;
      const untrue = !!says && !says.about && rng.chance(INVENTS, "week: he says what is not so"), fisherman = untrue ? invented(rng, choice.district) : says;
      if (fisherman) week.known.push({ day: week.day, ...atNow(week), how: "fisherman", ...fisherman, ...(untrue ? { false: true as const } : {}) });
      const lying = week.temptations.find((t) => t.harbour === choice.harbour && t.state === "there");
      if (lying && lying.known === undefined && (!own || own.lies)) {
        lying.known = week.day;
        week.known.push({ day: week.day, ...atNow(week), how: "looked", text: `${temptationWords(lying)} in ${place(lying.harbour).name}` });
      }
      // How awake the place was, before she woke it.
      const saw = turnedOut(roused(week, d.id)); done = own ? { ...(own.soldiers === "counted" || saw === 0 ? { saw } : {}), ...(own.lies ? {} : { missed: true as const, ...(own.masts ? { masts: own.masts } : {}) }) } : { saw };
      raise(att, d.id, "seen-by-day");
      alarmAlong(att);
      outcome = "looked";
      const looks = week.log.filter((l) => l.outcome === "looked" && l.choice.kind === "look" && l.choice.district === d.id), before = looks.filter((l) => l.choice.kind === "look" && l.choice.harbour === choice.harbour).at(-1);
      const same = before && !before.missed && !lying && !week.temptations.some((t) => t.harbour === choice.harbour && t.known !== undefined) ? `as we saw it ${dateOf(before) === today(week) ? "before" : `on ${dayName(dateOf(before), false, week.first).split(" ")[0]}`}${patrols.length ? "" : ", with nothing armed in it"}` : undefined;
      const lies = lying ? `${temptationWords(lying)}${lying.known! < week.day ? ", still there" : ""}` : same ?? quietWords(choice.harbour, patrols.length > 0);
      // What the look was worth besides, the first time: the guns counted, and soundings of our own, for which the master has no more to say against going in there (council-plans.ts).
      const guns = d.batteries.find((b) => week.targets[b] === "standing"), first = looks.length ? "" : guns && (!own || own.guns) ? ` We counted ${GUNS(guns)} guns in ${BATTERY_NAMES[guns]}, and the master has soundings of his own now for the way in.` : " The master has soundings of his own now for the way in.";
      const shore = saw === 0 || (own && own.soldiers !== "counted") ? " We saw no soldiers." : ` ${capital(GUARDS[saw])} turned out on the shore to look at us.`;
      // He saw it for himself, and it is his own count that is written down.
      if (own && !own.theirs) said = `You looked into ${place(choice.harbour).name} from the crosstrees ${there.at}, sir${own.lies ? `, and this is what you found there: ${lies}.` : own.masts ? `. ${own.masts}` : ", and did not make out what lies there."}${patrols.length ? ` ${capital(patrolWords(patrols))} lay outside it, close under the land.` : ""}${own.guns ? ` You counted ${own.guns === 1 ? "one gun" : `${numberWords(own.guns)} guns`}.` : ""}${looks.length ? "" : " The master has soundings of his own now for the way in."}${own.soldiers === "counted" ? ` ${capital(GUARDS[saw])} turned out on the shore to look at us.` : " You made out no soldiers."} They saw us, and the smoke went up on ${post}.${own.lies && heard?.harbour === choice.harbour && lying?.kind !== heard.kind ? ` Renouf's ${heard.kind === "privateer" ? "privateer lugger" : "gun-boat"} was not there.` : ""}${fisherman ? ` ${fisherman.text}` : ""}`;
      else said = `We looked into ${place(choice.harbour).name} ${there.at}, sir${!own || own.lies ? `: ${lies}.` : own.masts ? `. ${own.masts}` : ", and could not make out what lies there."}${patrols.length ? ` ${capital(patrolWords(patrols))} lay outside it, and came to look at us, and ${ranIn}.` : ""}${first}${shore} They saw us, and the smoke went up on ${post}.${heard?.harbour === choice.harbour && lying?.kind !== heard.kind ? ` Renouf's ${heard.kind === "privateer" ? "privateer lugger" : "gun-boat"} was not there.` : ""}${fisherman ? ` ${fisherman.text}` : ""}`;
    } else if (choice.kind === "speak") {
      week.jetty!.paid = bargain(week.hours!.at, choice.louis, roused(week, d.id), rng);
      const renouf = week.jetty!.by === "pilot", gold = numberWords(choice.louis); outcome = "spoken";
      said = `We put ${renouf ? "Renouf" : `one of ${ledBy(week.royalists) ? `${THEIR_OFFICER}'s people` : "the Bretons"}`} ashore under Le Portrieux, sir, at ${timeWords(week.hours!.at + PULL)}, with ${gold} louis in his ${renouf ? "hat" : "stocking"}, and had him off again some two hours afterwards. ${choice.louis === 5 ? `He got the man who keeps the jetty out of his bed, and the man has taken the money, and asked him twice whether there was to be any more.` : `He got the man who keeps the jetty out of his bed, and the man counted the money over twice, and called in his wife to see it, and gave ${renouf ? "Renouf" : "him"} some cider.`} He asks for a day, to speak to the others. After that he'll be at the end of it with a lantern on any night this week, for as long as there's water there, and he'll take our ropes.`;
    } else if (choice.kind === "take") {
      const t = week.temptations.find((x) => x.id === choice.temptation)!, harbour = place(t.harbour).name;
      if (t.kind === "convoy") {
        outcome = "avoided";
        said = `The convoy lies in ${harbour} under the corvette's guns, sir. The orders forbid us to take on a ship of her force, and I'd not try for the coasters with her lying there.`;
      } else {
        const wind = week.weather[week.day - 1]!.force;
        // As a raid's (T236): the boats could not pull in, nor come off again.
        if (wind >= NO_LANDING_FORCE) {
          raise(att, d.id, "seen-by-day");
          return endDay(week, choice, "reported", "withdrawn", `We stood in for ${harbour} at dusk, sir, but it blew a ${beaufortName(wind)}, and there was too much sea for the boats. We came away: nobody was sent, and nobody's hurt.`);
        }
        const own = settled && "night" in settled ? settled : undefined, night = own?.night ?? nightFor(week, choice), plan = own?.plan ?? hisPlan(night, inTime(week, choice.district).boats), came = comes(night, plan), carried = came.went === "quiet" || came.went === "fight", called = came.went === "called", did = didBoats(night, plan);
        led = night.leaders[plan.who - 1]!;
        const lost = lostInBoats(night, came, marines);
        // Whoever was killed is in the boats when they come back.
        done = { night: { went: came.went, plan, ...(own?.plan ? { settled: true as const } : {}) }, ...fell(lost), ...(week.three && came.killed ? { dead: "brought" as const } : {}) };
        week.wounded += came.wounded;
        week.killed += came.killed;
        if (came.leader) (week.officers ??= []).push({ role: led, fate: came.leader, ...(came.leader === "wounded" ? { until: week.day + 1 + OFFICER_MENDS } : {}) });
        raise(att, d.id, carried ? "taken" : called ? "seen-at-night" : "raid");
        alarmAlong(att);
        if (carried) { t.state = "taken"; week.prizes.push(t.id); }
        outcome = carried ? "taken" : called ? "withdrawn" : "failed";
        said = `${nightWords(came, plan, t.kind === "privateer" ? "the privateer" : "the gun-boat", harbour, night)}${did ? BOATS_DID[did][night.battery ? 0 : 1] : ""} ${costWords(came.wounded, came.killed)}${whom(lost)}${came.leader ? ` The ${led.replace(/-/g, " ")} is ${came.leader === "killed" ? "dead" : "among the wounded"}.` : ""}${recklessTold(week, choice, outcome)}`;
      }
    } else {
      const name = BATTERY_NAMES[choice.battery] ?? choice.battery, blows = week.weather[week.day - 1]!.force;
      // Too much wind to land (T233): he stands in, looks at the beach and comes away.
      if (blows >= NO_LANDING_FORCE) {
        raise(att, d.id, "seen-by-day");
        return endDay(week, choice, "reported", "withdrawn", `We stood in for ${name} at dusk, sir, but it blew a ${beaufortName(blows)}, and there was too much sea on the shore for a boat to land. We came away: nobody was sent, and nobody's hurt. The people know that you kept them off that beach.`);
      }
      if (isStormed(choice.battery)) {
        const own = settled && "raid" in settled ? settled : undefined, night = own?.raid ?? raidNightFor(week, choice), plan = own?.plan ?? hisRaid(night, inTime(week, choice.district).raid), came = comesOf(night, plan), quiet = came.state === "standing" && !came.seen && !came.fought && !came.fired;
        led = night.leaders[0];
        // The jetty is of no more use when they have landed at it, or when soldiers were seen there, or had come from there.
        if (night.jetty && week.jetty && ((plan.beach === "jetty" && (plan.look !== "off" || seenAtJetty(night) === "wrong")) || (night.jetty.sold && (came.fought || came.chased)))) week.jetty.done = true;
        const lost = lostAshoreBy(night, plan, came, marines), ours = oursOf(lost), both = lostTogether(week, lost, came.went === "beaten", landedIn(night, plan)), alone = ownDead(week, lost, came.went === "beaten", landedIn(night, plan));
        done = { raid: { went: came.went, plan, ...(own?.plan ? { settled: true as const } : {}) }, ...fell(lost), ...(both ?? alone).dead, ...(!quiet && came.state === "standing" && came.went !== "beaten" ? { woke: true as const } : {}) };
        week.wounded += ours.wounded;
        week.killed += goneOf(ours);
        if (came.leader) (week.officers ??= []).push({ role: led, fate: came.leader, ...(came.leader === "wounded" ? { until: week.day + 1 + OFFICER_MENDS } : {}) });
        // A party that nobody saw, and that did nothing, has woken nobody.
        raise(att, d.id, came.state === "destroyed" ? "destroyed" : quiet ? "seen-at-night" : "raid");
        if (!quiet) alarmAlong(att);
        if (came.state === "destroyed") week.targets[choice.battery] = "destroyed";
        outcome = came.state === "destroyed" ? "destroyed" : came.state === "spiked" ? "spiked" : came.went === "beaten" ? "beaten-off" : "withdrawn";
        said = `${raidWords(came, plan, name, led === "first-lieutenant" && !came.leader ? "I" : `The ${led.replace("-", " ")}`, didOf(night, plan), night)} ${both?.words ?? `${costWords(came.wounded, came.killed)}${came.missing ? ` ${capital(men(came.missing))} missing ashore.` : ""}${alone.words}`}${whom(lost)}${came.leader ? ` The ${led.replace("-", " ")} is ${came.leader === "killed" ? "dead" : "among the wounded"}.` : ""}`;
        if (patrols.length) { met = { patrols: [...patrols] }; said += ` ${capital(patrolWords(patrols))} lay under the battery${quiet ? (plan.then === "signal" || plan.then === "light" ? `, and did not stir, though they must have seen your ${plan.then === "light" ? "light" : "rockets"}` : ", and never knew that we were there") : " and gave the alarm"}.`; }
        said += recklessTold(week, choice, outcome) || feintTold(week, d.id, outcome);
        return endDay(week, choice, "reported", outcome, said, met, led, done);
      }
      led = firstLieutenantAway(week) ? "master's-mate" : "first-lieutenant";
      const he = led === "first-lieutenant" ? "I" : "The master's mate", r = rousedForRaid(week, d.id), sitting = !!sitUpFor(week, d.id), dearer = sitting ? DEARER : 1;
      const armed = patrols.filter((p) => p !== "chasse-maree").length;
      const p = partyOf(week.royalists?.fit ?? 0), lands = byHours(week, PULL).by, day = lands?.day ?? 0, weary = wearyAt(week), again = beatenAt(week, choice.battery) ? 1 : 0, when = `${byLight(day)}, sir, at ${lands ? timeWords(lands.at) : "seven in the evening"}`;
      const carried = rng.chance((RAID_CARRIES + THEY_CARRY * helpOf(p.theirs)) * (1 - RAID_ROUSED * r) * (1 - PATROL_GUARDS * armed) * partyStrength(week) * (1 - DAYLIGHT.leaves * day) * (1 - TIRED.leaves * weary) * (1 - AGAIN.leaves * again) * (week.alarmed ? WARNED_LEAVES : sitting ? SITTING_LEAVES : 1), "week: the raid carries the battery");
      let wounded = 0, killed = 0;
      for (let i = 0; i < WOUND_ROLLS; i++) if (rng.chance((0.15 + 0.3 * r) * dearer, "week: a man wounded")) wounded++;
      for (let i = 0; i < KILL_ROLLS; i++) if (rng.chance((0.05 + 0.15 * r) * dearer, "week: a man killed")) killed++;
      // Drawn last, and only if there are any with them, so that no other die is moved. In a week that has been told of any, it costs what a raid does by the user's rule (storming.ts).
      const die = () => 1 + Math.floor(rng.next() * 100);
      if (week.royalists || week.alarmed || day || weary || again) ({ wounded, killed } = tollOf((carried ? DANGER_CARRIED : DANGER_BEATEN) + DANGER_ROUSED * r + 4 * armed + DAYLIGHT.danger * day + TIRED.danger * weary + AGAIN.danger * again, { killed: die(), wounded: die(), ...(week.alarmed ? { warned: { stoodOff: !carried } } : sitting ? { sitting: true as const } : {}) }, p.theirs ? p.all : SEAMEN_LANDED + marines));
      const lost = shareLost({ wounded, killed }, p.theirs ? marinesLanded(marines, p) : marines, p.theirs ? p.all : SEAMEN_LANDED + marines, marines || p.theirs ? Array.from({ length: p.theirs ? 100 : WOUND_ROLLS + KILL_ROLLS }, die) : [], p.theirs), ours = oursOf(lost), both = lostTogether(week, lost, !carried, p.all), alone = ownDead(week, lost, !carried, p.all);
      const party = p.theirs ? `${numberWords(p.ours)} of our own people and ${countWords(p.theirs)} of ${ofTheirs(week.royalists)}` : marines ? `${numberWords(SEAMEN_LANDED)} seamen and ${numberWords(marines)} marine${marines === 1 ? "" : "s"}` : "the party";
      week.wounded += ours.wounded;
      week.killed += ours.killed;
      done = { ...fell(lost), ...(both ?? alone).dead };
      raise(att, d.id, carried ? "destroyed" : "raid");
      alarmAlong(att);
      if (carried) week.targets[choice.battery] = "destroyed";
      outcome = carried ? "destroyed" : "beaten-off";
      said = carried
        ? `${he} took ${party} in under ${name} ${when}, and we carried it: the guns spiked and the magazine blown. ${both?.words ?? `${costWords(wounded, killed)}${alone.words}`}${whom(lost)}`
        : `${he} took ${party} in to try ${name} ${when}, and we were beaten off${day > 0.5 ? SEEN_ALL_THE_WAY.replace("was beaten off", "") : ": they were awake and ready for us."} ${both?.words ?? `${costWords(wounded, killed)}${alone.words}`}${whom(lost)}`;
      if (patrols.length) { met = { patrols: [...patrols] }; said += ` ${capital(patrolWords(patrols))} lay under the battery and gave the alarm.`; }
      said += recklessTold(week, choice, outcome) || feintTold(week, d.id, outcome);
    }
    if (patrols.length && outcome !== "avoided" && choice.kind !== "raid" && choice.kind !== "take" && choice.kind !== "speak" && !(choice.kind === "beach" && choice.from === "far" && !done.noticed)) {
      met = { patrols: [...patrols] };
      if (choice.kind !== "look") said += ` ${capital(patrolWords(patrols))} came out to look at us, and ${ranIn}.`;
    }
    // He took her in against the master's advice, and is told what came of it.
    const wind = week.weather[week.day - 1]!;
    if (outcome !== "avoided" && isLeeShore(wind.from)) { const out = passage(d.id, "offing", wind); said += ` The wind blew straight onto the land, as the master said that it would, and we were ${numberWords(Math.max(2, Math.round((SEA_ROOM * out.hours) / out.nm)))} hours beating off it again with the lead going. We got off, and nothing was carried away.`; }
  }
  return endDay(week, choice, own && !own.theirs ? "in-hand" : "reported", outcome, said, met, led, done);
}

/** What a day's log has besides, as it was done. */
type Done = Pick<DayLog, "night" | "raid" | "saw" | "missed" | "masts" | "noticed" | "lost" | "dead" | "between" | "dark" | "woke">;
/** The day's end, however it was done: the quiet elsewhere, where she lies, the log, the warships, the next morning. What had been ordered is done with, in a week of three choices, unless she has only stood for it. */
export function endDay(week: Week, choice: Choice, how: DayLog["how"], outcome: Outcome, said: string, met?: DayLog["met"], led?: DayLog["led"], done: Done = {}): { outcome: Outcome; words: string } {
  if (week.hours) return deedDone(week, choice, how, outcome, said, met, led, done);
  // Standing for a place in the offing, she has been nowhere that anyone saw.
  const seen = "district" in choice && choice.kind !== "stand" && outcome !== "kept-off" ? choice.district : undefined;
  quietDay(week.attention, seen ? [seen] : []);
  week.station = "district" in choice && outcome !== "kept-off" ? choice.district : "offing";
  if (choice.kind !== "stand") delete week.three?.hand;
  const words = done.between ? said : `${reporter(week)}: ${said}`;
  week.log.push({ day: week.day, choice, how, outcome, words, ...(met ? { met } : {}), ...(led ? { led } : {}), ...done });
  stepWarship(week, seen);
  week.day++;
  setPatrols(week);
  return { outcome, words };
}

/** The same by hours (T290): it is written down with its hours, and is done with in the plan. The hours that it took are told off, and the day turned if they come to that, when the week goes on (week-carry.ts). */
function deedDone(week: Week, choice: Choice, how: DayLog["how"], outcome: Outcome, said: string, met: DayLog["met"], led: DayLog["led"], done: Done): { outcome: Outcome; words: string } {
  const h = week.hours!, until = done.between ? h.at : h.at + deedTook(choice, { how, outcome, ...done }, choice.kind === "raid" && isUnseen(week, choice.district, h.at)), words = done.between ? said : `${reporter(week)}: ${said}`;
  week.log.push({ day: week.day, at: h.at, until, choice, how, outcome, words, ...(met ? { met } : {}), ...(led ? { led } : {}), ...done });
  if (!done.between) { h.owes = until; h.legs.shift(); }
  return { outcome, words };
}
/** A day of a week by hours turned at eight in the morning: what every day did at its end, by all that was done on it. */
export function turnDay(week: Week): void {
  const seen = week.log.filter((l) => l.day === week.day && !l.between).flatMap((l) => ("district" in l.choice && l.choice.kind !== "speak" && !(l.choice.kind === "beach" && l.choice.from === "far" && !l.noticed) ? [l.choice.district] : []));
  quietDay(week.attention, seen); stepWarship(week, seen.at(-1)); week.day++; setPatrols(week);
}

/** The anchorage level's end as the week reads it (`anchorageResult` in anchorage-level.ts, J4). */
export interface AnchoragePlayed {
  outcome: "rode-it-out" | "dragged" | "lost-anchor" | "wrecked" | "put-to-sea";
  killed: number;
  cablesLost: number;
}

/**
 * The blow ridden out as the captain took it in hand (J4): the anchorage level's end put into the week. Wrecked is not
 * a day's end the week can go on from: the career offers the day again (service.ts), and this is not called for it.
 */
export function anchoragePlayed(week: Week, r: AnchoragePlayed): { outcome: Outcome; words: string } {
  const choice: Choice = { kind: "anchorage" };
  week.killed += r.killed;
  const lost = r.killed ? ` ${capital(men(r.killed))} killed, sir.` : "";
  const { rides, pilots } = coveOf(week), from = pilots ? "from under the land" : "from the cove";
  const cables = r.cablesLost > 1 ? ` We have lost ${numberWords(r.cablesLost)} anchors with their cables.` : "";
  if (r.outcome === "put-to-sea") return endDay(week, choice, "in-hand", "put-to-sea", `We put to sea ${from} in the blow, sir, and rode it out in the offing.${cables}${lost}`);
  if (r.outcome === "lost-anchor") return endDay(week, choice, "in-hand", "lost-anchor", `We rode out the blow at anchor ${rides}, sir, but lost an anchor and its cable in the worst of it.${cables}${lost}`);
  if (r.outcome === "dragged") return endDay(week, choice, "in-hand", "dragged", `We rode out the blow at anchor ${rides}, sir, but she dragged in the worst of it, and brought up again.${lost}`);
  return endDay(week, choice, "in-hand", "rode-it-out", `We rode out the blow at anchor ${rides}, sir: she held.${lost}`);
}

/**
 * A raid's result as the raid level gives it (raid-ashore.ts: its end, and `raidResult` with T85's `seen`), or null
 * if no party was sent. Killed and missing are counted together as lost to the week.
 */
export interface RaidPlayed {
  ended: "back" | "lost" | "burnt" | "left";
  state: "standing" | "spiked" | "destroyed";
  killed: number;
  wounded: number;
  missing: number;
  seen?: boolean;
  /** Who was lost (4b's raid result, agreed 2026-12-18): officers by role, and the marines and seamen; taken is left ashore. */
  lost?: {
    officers: { role: string; name?: string; fate: "killed" | "wounded" | "taken" }[];
    marines: { killed: number; wounded: number; taken: number };
    seamen: { killed: number; wounded: number; taken: number };
    /** The royalist soldiers in the party, if there were any: the three counts above have them in them, as they have the marines (agreed 2026-12-28). */
    royalists?: { killed: number; wounded: number; taken: number };
  };
}

/** A party the officers lead without the first lieutenant, led by the master's mate (ESTIMATE). */
const WITHOUT_HIM = 0.8;
/** Days a wounded officer is on the surgeon's list (ESTIMATE). */
const OFFICER_MENDS = 3;

/** Whether the first lieutenant is away from his duty this morning: killed, taken, or on the surgeon's list. */
export function firstLieutenantAway(week: Week): boolean {
  return (week.officers ?? []).some((o) => o.role === "first-lieutenant" && (o.fate !== "wounded" || week.day < (o.until ?? 0)));
}

/** Who gives the ship's reports: the first lieutenant, or with him away the master. */
export function reporter(week: Week): string {
  return firstLieutenantAway(week) ? "Master" : "First lieutenant";
}

/** What the officers' parties are worth this morning, as a share of their full strength (J7 2). */
export function partyStrength(week: Week): number {
  return Math.max(0, 1 - week.killed / COMPANY) * (firstLieutenantAway(week) ? WITHOUT_HIM : 1);
}

/**
 * A raid the captain took in hand (mission-2-joined.md, J3): played as the raid level, its result put into the week.
 * A battery destroyed is gone for the week; spiked, its guns are drilled out and served again within the day.
 */
export function raidPlayed(week: Week, choice: Extract<Choice, { kind: "raid" }>, r: RaidPlayed | null, night = false): { outcome: Outcome; words: string } {
  const att = week.attention, name = BATTERY_NAMES[choice.battery] ?? choice.battery;
  if (!r) {
    raise(att, choice.district, "seen-by-day");
    return endDay(week, choice, "in-hand", "withdrawn", `We stood in for ${name}, sir, and came away again with no party sent.`);
  }
  const lost = r.killed + r.missing, theirs = r.lost?.royalists, who = r.lost && lostInHand(r, r.lost);
  week.killed += lost - (theirs ? theirs.killed + theirs.taken : 0);
  week.wounded += r.wounded - (theirs?.wounded ?? 0);
  const both = who && lostTogether(week, who, r.state === "standing" || r.ended === "lost", partyOf(week.royalists?.fit ?? 0).all), alone = who && ownDead(week, who, r.state === "standing" || r.ended === "lost", partyOf(0).all), done: Done = both ? { ...fell(who), ...both.dead } : week.three && who ? { ...fell(who), ...alone!.dead } : {};
  // The officers lost or hurt (J7 2): the wounded back on duty after the surgeon's days.
  for (const o of r.lost?.officers ?? []) (week.officers ??= []).push({ ...o, ...(o.fate === "wounded" ? { until: week.day + 1 + OFFICER_MENDS } : {}) });
  raise(att, choice.district, r.state === "destroyed" ? "destroyed" : "raid");
  if (r.seen !== false) alarmAlong(att);
  if (r.state === "destroyed") week.targets[choice.battery] = "destroyed";
  const cost = (both?.words ?? costWords(r.wounded, r.killed) + (r.missing ? ` ${capital(men(r.missing))} missing ashore.` : "") + (alone ? alone.words : "")) + (who ? whom(who) : "") + (who?.leader ? ` The ${who.role!.replace("-", " ")} is ${who.leader === "killed" ? "dead" : "among the wounded"}.` : ""), end = (o: Outcome, said: string) => endDay(week, choice, "in-hand", o, said, undefined, undefined, { ...done, ...(night ? { dark: true as const } : {}) });
  const told = (o: Outcome): string => feintTold(week, choice.district, o);
  if (r.state === "destroyed") return end("destroyed", `${capital(name)} is done for, sir: the guns spiked and the magazine blown. ${cost}${told("destroyed")}`);
  if (r.state === "spiked") return end("spiked", `We spiked the guns of ${name}, sir, but left the magazine: they'll have them drilled out and served again within the day. ${cost}`);
  if (r.ended === "left" && !lost && !r.wounded) { if (r.seen !== false) done.woke = true; return end("withdrawn", `We went in for ${name}, sir, and brought the party off again without carrying it. ${cost}`); }
  return end("beaten-off", `We tried ${name}, sir, and were beaten off. ${cost}${told("beaten-off")}`);
}

/** Who fell on a raid in hand, as the level counts them, their sergeant among the marines if he led. */
function lostInHand(r: RaidPlayed, { marines: m, officers, royalists: k }: NonNullable<RaidPlayed["lost"]>): LostMen {
  const sergeant = (fate: string) => officers.filter((o) => o.role === "sergeant" && o.fate === fate).length;
  const marines = { killed: m.killed + sergeant("killed"), wounded: m.wounded + sergeant("wounded"), missing: m.taken + sergeant("taken") };
  const theirs = k && { killed: k.killed, wounded: k.wounded, missing: k.taken };
  // The officer who led them, told of by himself as he is in a raid left to chance; one taken ashore is among the missing.
  const led = officers.find((o) => o.role !== "sergeant" && o.fate !== "taken"), fate = led?.fate as "killed" | "wounded" | undefined, but = (f: "killed" | "wounded") => (fate === f ? 1 : 0);
  return { marines, seamen: { killed: r.killed - marines.killed - (k?.killed ?? 0) - but("killed"), wounded: r.wounded - marines.wounded - (k?.wounded ?? 0) - but("wounded"), missing: r.missing - marines.missing - (k?.taken ?? 0) }, ...(fate ? { leader: fate, role: led!.role } : {}), ...(theirs ? { royalists: theirs } : {}) };
}

/** The ship's state at eight: never all well while any are lost or hurt (J7 2; J6: "All well aboard" after 22 lost). */
function shipWords(week: Week): string {
  const parts: string[] = [];
  const lost = (week.officers ?? []).filter((o) => o.fate !== "wounded"), gone = lost.map((o) => `the ${o.role.replace(/-/g, " ")} ${o.fate === "killed" ? "killed" : "taken ashore"}`);
  const hurt = (week.officers ?? []).filter((o) => o.fate === "wounded" && week.day < (o.until ?? 0)).map((o) => `the ${o.role.replace(/-/g, " ")}`);
  if (week.killed) parts.push(`${capital(numberWords(week.killed))} ${week.killed === 1 ? "man" : "men"} short of her company, killed or taken${lost.length ? `, ${lost.map((o) => `the ${o.role.replace(/-/g, " ")}`).join(" and ")}${week.killed > 1 ? " among them" : ""}` : ""}.`);
  else if (gone.length) parts.push(`${capital(gone.join(" and "))}.`);
  if (week.wounded) parts.push(`${capital(men(week.wounded))} on the surgeon's list${hurt.length ? `, ${hurt.join(" and ")} among them` : ""}.`);
  else if (hurt.length) parts.push(`${capital(hurt.join(" and "))} on the surgeon's list.`);
  return parts.length ? `${parts.join(" ").slice(0, -1)}, sir.` : week.royalists?.wounded || week.royalists?.dead || week.royalists?.missing ? "Our own people are all well, sir." : "All well aboard, sir.";
}

/** The news at eight: the temptations known and still there, or nothing yet. */
function news(week: Week): string {
  const known = week.temptations.filter((t) => t.known !== undefined && t.state === "there").map((t) => `${temptationWords(t)} in ${place(t.harbour).name}`);
  if (!known.length) return "Nothing yet from the shore.";
  return `We know of ${known.length < 2 ? known[0] : `${known.slice(0, -1).join(", ")} and ${known.at(-1)}`}.`;
}

/**
 * The morning report at eight (model 9): the master on the day's wind, and the first lieutenant on the ship and the
 * news. What the captain has learned (model 8) joins the news with WK8.
 */
export function morningReport(week: Week): string[] {
  const w = week.weather[week.day - 1]!;
  // By hours he is told at the turn of the day of whatever is told once in it (week-carry.ts).
  if (week.hours) return [`Master: The wind's ${compassWords(w.from)}, sir, a ${beaufortName(w.force)}.`, `${reporter(week)}: ${shipWords(week)}${week.hours.at === 8 ? musterWords(week) : ""} ${news(week)}`, ...(week.hours.at === 8 ? [alarmWords(week)] : [])].filter((x) => x !== undefined);
  // On a day on which he does not choose, what must be told and no more.
  if (!isChoice(week)) return [burialWords(week), `Master: The wind's ${compassWords(w.from)} this morning, sir, a ${beaufortName(w.force)}.`, leftWords(week, reporter(week))].filter((x) => x !== undefined);
  const lee = isLeeShore(w.from) ? (!week.three ? " It's blowing onto the land: I'd keep the sea today, sir." : daysOfChoice(week) > 1 ? " It's blowing onto the land, and we can go in nowhere today. We might do it tomorrow, if it has gone round by then, and that I can't tell you." : " It's blowing onto the land, and we can go in nowhere.")
    : shelters(w) ? ` It'll blow harder by the afternoon: she'd ride it out at anchor ${coveOf(week).ridesLong}.` : "";
  const buried = burialWords(week), said = [alarmWords(week), leftWords(week, reporter(week))].filter((x) => x !== undefined);
  return [
    ...(buried ? [buried] : []),
    `Master: The wind's ${compassWords(w.from)} this morning, sir, a ${beaufortName(w.force)}.${lee}`,
    `${reporter(week)}: ${shipWords(week)}${musterWords(week)} ${news(week)}`,
    ...said,
  ];
}

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** A day of the week by its date: "Wednesday 30 November"; with the year, "Wednesday 30 November 1796". */
export function dayName(day: number, year = false, first?: number): string {
  const d = new Date(dayEpoch(day, first));
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}${year ? ` ${d.getUTCFullYear()}` : ""}`;
}

/** A day that is past, as it is spoken of now: "this morning", "yesterday", "on Thursday". */
export function agoWords(week: Week, l: { day: number; at?: number | undefined }): string {
  const on = dateOf(l), now = today(week), at = l.at ?? week.hours?.at ?? 12; return on === now ? (at % 24 < 12 ? "this morning" : "today") : on === now - 1 ? "yesterday" : `on ${dayName(on, false, week.first).split(" ")[0]}`;
}
/** A day done, in a few words, for the week's end and the chart: "showed her off Bréhat", "destroyed Fort-la-Latte". */
export function dayDone(log: DayLog, week: Week): string {
  const c = log.choice;
  if (c.kind === "offing") return log.outcome === "repaired" ? "lay in the offing while the carpenter stopped the hole the rock had made" : "lay in the offing";
  if (c.kind === "anchorage") {
    const { rides } = coveOf(week);
    if (log.outcome === "dragged") return `rode out the blow ${rides}, dragging once`;
    if (log.outcome === "lost-anchor") return `rode out the blow ${rides}, and lost an anchor`;
    if (log.outcome === "put-to-sea") return coveOf(week).pilots ? "anchored under the land from the blow, and put to sea" : "anchored in the cove from the blow, and put to sea from it";
    return `rode out the blow at anchor ${rides}`;
  }
  const d = districtOf(c.district);
  if (c.kind === "stand") return `stood for ${d.name} through the day and the night`;
  if (log.outcome === "kept-off") return `stood for ${d.name}, and was kept off it by the wind`;
  if (log.outcome === "avoided") return c.kind === "take" && week.temptations.find((t) => t.id === c.temptation)?.kind === "convoy"
    ? `left the convoy in ${place(week.temptations.find((t) => t.id === c.temptation)!.harbour).name} alone, under the corvette's guns`
    : `kept away from the corvette off ${d.name}`;
  if (c.kind === "show") return `showed her off ${d.name}`;
  if (c.kind === "look") return `looked into ${place(c.harbour).name}`;
  if (c.kind === "beach") return `looked at the landing at ${d.name} from ${c.from === "far" ? "well out" : "close in"}`;
  if (c.kind === "speak") return `put a man ashore at Le Portrieux with ${numberWords(c.louis)} louis for the fisherman who keeps the jetty`;
  if (c.kind === "raid") {
    const name = BATTERY_NAMES[c.battery] ?? c.battery, who = log.led ? `, the ${log.led.replace(/-/g, " ")} leading` : "";
    if (log.outcome === "destroyed") return `destroyed ${name}${who}`;
    if (log.outcome === "spiked") return `spiked the guns of ${name}`;
    if (log.raid?.went === "lost") return `landed for ${name}, and never found it in the dark`;
    if (log.raid?.went === "turned") return `sent the boats in towards the jetty for ${name}, and called them back before anybody had landed`;
    if (log.raid?.went === "called") return `landed for ${name}, and called the party off`;
    if (log.outcome === "withdrawn") return `went in for ${name}, and came away`;
    return `tried ${name}, and were beaten off${who}`;
  }
  const t = week.temptations.find((x) => x.id === c.temptation)!, what = t.kind === "privateer" ? "the privateer" : "the gun-boat";
  if (log.night?.went === "called") return `sent the boats in for ${what} in ${place(t.harbour).name}, and called them off`;
  if (log.outcome === "withdrawn") return `stood in for ${what} in ${place(t.harbour).name}, and came away`;
  return log.outcome === "taken" ? `cut out ${what} in ${place(t.harbour).name}` : `tried for ${what} in ${place(t.harbour).name}, and came off without her`;
}

/** The attention about the cove above which more signs of it are seen (ESTIMATES): the pickup's own watch changes at the same figures. */
const ERQUY_UNEASY = UNEASY, ERQUY_ROUSED = ROUSED;

/** The days of a choice, in a line: "Wednesday 30 November and Thursday 1 December", "Saturday 3 and Sunday 4 December". */
function daysNamed(week: Week, from: number, to: number): string {
  const a = dayName(from, false, week.first), b = dayName(to, false, week.first), short = a.split(" ")[2] === b.split(" ")[2] ? a.split(" ").slice(0, 2).join(" ") : a;
  return from === to ? a : `${short} ${to - from > 1 ? "to" : "and"} ${b}`;
}
/** What was done with each of the three choices, and with a first day that was spent on the ship. */
function threeHeads(week: Week): string[] {
  const starts = choiceMornings(week), spans = [...(starts[0]! > 1 ? [[1, starts[0]! - 1]] : []), ...starts.map((d, i) => [d, (starts[i + 1] ?? weekDays(week) + 1) - 1])] as [number, number][];
  return spans.map(([from, to]) => {
    const all = week.log.filter((l) => l.day >= from && l.day <= to && !l.between), deeds = all.filter((l) => l.choice.kind !== "stand"), stood = all[0];
    // Off the place, he thought better of it.
    const words = deeds.length ? deeds.map((l) => dayDone(l, week)).join(", and then ") : stood && "district" in stood.choice ? `stood for ${districtOf(stood.choice.district).name}, and let it alone` : "lay in the offing";
    return `${daysNamed(week, from, to)}: ${words}.`;
  });
}

/** What was done in a week by hours, in order, each with the day of it; the days with nothing in them are not told over. */
function deedHeads(week: Week): string[] {
  const deeds = week.log.filter((l) => !l.between); if (week.lay) return ["She lay in Gorey roads until the last day of it."];
  return deeds.length ? [...new Set(deeds.map(dateOf))].map((d) => `${dayName(d, false, week.first)}: ${deeds.filter((l) => dateOf(l) === d).map((l) => dayDone(l, week)).join(", and then ")}.`) : ["She lay in the offing all the week."];
}

/**
 * The last morning's word of Erquy, when nothing is seen there out of the common: the boats at the fishing, nobody on the cliffs, and what is said there of the week he has
 * had, by the last loud thing in it. That the soldiers went off to it is not said here: it is for him to think of, and for his passengers to tell him afterwards.
 */
function fishingWords(week: Week, saw: boolean): string {
  const last = [...week.log].reverse().find((l) => (l.choice.kind === "raid" || l.choice.kind === "take") && ["destroyed", "spiked", "beaten-off", "failed", "taken"].includes(l.outcome)), c = last?.choice;
  const guard = week.alarmed && week.targets.erquy !== "destroyed", watched = coveOf(week).pilots ? "on the shore by the cove" : "on the cliffs above the cove", none = `seen nobody ${watched}`;
  if (saw) {
    const raided = c?.kind === "raid" ? BATTERY_NAMES[c.battery] ?? c.battery : undefined, own = c?.kind === "raid" && c.battery === "erquy";
    const nets = c?.kind === "take" ? "but they kept close under the land, and I think they have heard about the vessel that we took" : !raided ? "and one or two of them hail us now, for they have seen us every day"
      : last!.outcome === "destroyed" || last!.outcome === "spiked" ? `though they gave us a wide berth, which they did not before ${own ? "we went in to the battery" : `they had heard of ${raided}`}` : `and some of them stood up and cheered as we went by, which will have been for ${own ? "their battery" : raided}`;
    return `The fishing boats were going out of Erquy as usual yesterday, sir, ${nets}. We saw nothing ${watched}${guard ? ", but there are two sentries at the battery now, where there was one" : ""}.`;
  }
  const stopped = "We stopped a boat out of Erquy this morning, sir.", at = guard ? " They keep a double guard at the battery still, he says, and the gunners complain of it." : "";
  if (c?.kind === "raid") {
    const where = c.battery === "erquy" ? "the battery over his own town" : BATTERY_NAMES[c.battery] ?? c.battery;
    return last!.outcome === "destroyed" || last!.outcome === "spiked"
      ? `${stopped} He had the whole story of ${where} from his brother-in-law, who makes us three hundred men, with a general.${at} He was at the fishing all yesterday, with the rest of them, and had ${none}.`
      : `${stopped} They've been told in the town that we were all drowned at ${where}, and he looked along the deck as if he were counting us.${at} The boats were at the fishing yesterday, and he had ${none}.`;
  }
  if (c?.kind === "take") return `${stopped} He knew all about the vessel that we cut out, and what her owner paid for her, and I can't say that he seemed sorry for the man.${at} He had fished all yesterday, and had ${none}.`;
  // She lay out of sight of the land all the week, and he was told that the whole of Erquy had seen her (mission 2 played on the page, 2026-12-30).
  if (week.log.every((l) => l.choice.kind === "offing")) return `${stopped} It was the first that he had seen of us all this week, he says, and nobody has talked of us in the town.${at} He went to the fishing yesterday as usual, and had ${none}.`;
  return `${stopped} They have all seen us, he says, and can't make out what we are waiting for.${at} He went to the fishing yesterday as usual, and had ${none}.`;
}

/**
 * The morning the week ends (model 1, "log"): each day in a line, what it cost, the prizes, and what has been seen
 * about Erquy, where the pickup will be. Signs only (the user, 2026-12-17): never the numbers, and never summed in
 * words ("roused", "quiet"): the captain judges from what was seen.
 */
export function weekReport(week: Week): string[] {
  const days = week.hours ? deedHeads(week) : week.three ? threeHeads(week) : week.log.map((l) => `${dayName(l.day, false, week.first)}: ${dayDone(l, week)}.`);
  // Of those who are not ours he is told below (homeWords).
  const his = (week.officers ?? []).filter((o) => o.fate === "killed").map((o) => `the ${o.role.replace(/-/g, " ")}`), led = his.length ? `, ${his.join(" and ")}${week.killed > 1 ? " among them" : ""}` : "";
  const r = week.royalists, apart = !!r && r.fit < r.came, lost = week.killed ? (apart ? `${capital(countWords(week.killed))} of our own people killed${led}` : `${capital(men(week.killed))} killed${led}`) : apart ? "None of our own people lost" : "No one lost";
  const cost = week.wounded ? `${lost}; ${men(week.wounded)} on the surgeon's list.` : `${lost}, and ${!apart ? "no one" : week.killed ? "nobody else of ours" : "none of them"} on the surgeon's list.`;
  const prizes = week.prizes.map((id) => week.temptations.find((t) => t.id === id)!).map((t) => (t.kind === "privateer" ? "the privateer lugger" : "the gun-boat"));
  const erquy = week.attention.erquy, saw = week.hours ? week.log.some((l) => !l.between && l.day >= week.day - 1 && "district" in l.choice && l.choice.district === COVE_DISTRICT) : week.station === COVE_DISTRICT;
  const word = erquy < ERQUY_UNEASY ? fishingWords(week, saw)
    : erquy < ERQUY_ROUSED ? (saw ? "The Erquy boats kept in harbour yesterday, sir, and there's a new tent on the cliff above the town." : "We've met no boats out of Erquy, sir, yesterday or today. There's one from Dahouët who says that they were told to stay in, and that a tent has been put up on the cliff.")
    : saw ? "There were soldiers on the cliffs above Erquy yesterday, sir: we saw their muskets in the sun. The post on the cape has had a man at the flagstaff at all hours." : "We stopped a boat from Dahouët this morning, sir. He says that there are soldiers on the cliffs above Erquy, and a man at the flagstaff on the cape at all hours.";
  const buried = burialWords(week), home = homeWords(week);
  return [
    `The ${week.hours ? "evening" : "morning"} of ${dayName(week.day, true, week.first)}: the week is done.`,
    ...(buried ? [buried] : []),
    ...days,
    cost,
    ...(prizes.length ? [`Prizes: ${prizes.join(" and ")}.`] : []),
    `${reporter(week)}: ${word}${roundsWords(week, saw)}${home}`,
  ];
}
