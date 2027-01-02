/**
 * A raid left to chance, as it is told (docs/design/the-council.md, "The raid left to chance"): settled over the chart in the afternoon, and seen from the quarterdeck that night. A book for the lightbox, made for the night, that asks the
 * table (storming.ts) what comes next. Nobody but the enemy knows how roused the coast is, or what a light on the road is, and it is nowhere in the words.
 * A raid and a vessel cut out may fall in one week, and two raids more often than not: so nothing here is said in the other scene, and everything has a second way of being said (test/exercise/storming.test.ts holds both).
 * From the sources (docs/references/particular-service.md, 4): the guns of Erquy spiked, and one of them firing again that night; Cochrane's forty minutes with powder under the guns and a match to the magazine. The strip of
 * white on the arm, and the lanterns and rockets, are what such parties would have needed; no source in our notes describes them.
 */
import { countWords, numberWords } from "../core/words.ts";
import { place } from "../coast/places.ts";
import type { Company, Seat } from "./council-facts.ts";
import type { Act, Book, Change, Line, Moment, Play, When } from "./lightbox.ts";
import { cap, clock, leadersOf } from "./cutting-words.ts";
import { goneOf, marinesWords } from "./lost-men.ts";
import { MARINES_LENT } from "./promises.ts";
import { costApart, deadOf, marinesLanded, ofTheirs, partyOf, THEIR_DOCTOR, THEIR_OFFICER, theirPeople } from "./royalists.ts";
import { is, only, pruned, toldOf, type Numbers } from "./night-book.ts";
import { ashore, byDaylight, comesOf, didOf, hoursOf, landedIn, landsAt, landsBy, lostAshoreBy, moonUp, partyBy, plansOf, seenAtJetty, signOf, strays, waterOff, type LandingHour, type RaidCame, type RaidNight, type RaidPlan, type RaidSign } from "./storming.ts";
import { BATTERY_PLACES } from "./week-bay.ts";
import { hoursWords } from "./week-chart.ts";

/** The carronade left in the ship is a plan with no word of it (`RaidPlan.gun`). */
const AS_IT_IS: { readonly bow: 2 } & { readonly undefined: 1 } = { undefined: 1, bow: 2 };
/** Nobody sent in first to look at the jetty is a plan with no word of that (`RaidPlan.look`). */
const UNSEEN: { readonly on: 2; readonly strand: 3; readonly off: 4 } & { readonly undefined: 1 } = { undefined: 1, on: 2, strand: 3, off: 4 };
const NUMBER = { beach: { near: 1, far: 2, jetty: 3 }, hour: { early: 1, midnight: 2, late: 3 }, stay: { few: 1, many: 2 }, work: { spike: 1, burst: 2 }, then: { wait: 1, signal: 2, more: 3, light: 4 }, gun: AS_IT_IS, look: UNSEEN } as const satisfies Numbers<RaidPlan>;
const HOURS = ["early", "midnight", "late"] as const, BEACHES = ["near", "far", "jetty"] as const, LOOKS = [undefined, "on", "strand", "off"] as const;
/** The acts by which a plan is made in the scene. */
export const actsOf = (p: RaidPlan): string[] => [`land-${p.beach}`, `at-${p.hour}`, ...(p.beach === "jetty" ? [p.look ? "look-first" : "straight-in"] : []), p.gun ? "gun-bow" : "gun-ship", `stay-${p.stay}`, `guns-${p.work}`, "lanterns", ...(p.look ? [{ on: "go-on", strand: "strand-instead", off: "bring-back" }[p.look]] : []), ...(p.look === "off" ? [] : [{ wait: "let-alone", signal: "rockets", more: "twenty", light: "show-light" }[p.then]])];
/** What he settled and did, read from the scene when it is over; null, if nobody was landed. */
export function planOf(p: Play): RaidPlan | null {
  const c = p.counts; if (!c.then) return null;
  return { beach: BEACHES[c.beach! - 1]!, hour: HOURS[c.hour! - 1]!, stay: c.stay === 1 ? "few" : "many", work: c.work === 1 ? "spike" : "burst", then: (["wait", "signal", "more", "light"] as const)[c.then - 1]!, ...(c.gun === 2 ? { gun: "bow" as const } : {}), ...(c.look! > 1 ? { look: LOOKS[c.look! - 1]! } : {}) };
}

/** The ground at each battery: the two landing places as the master has them, who is to be met there and by whom it is told, and what the captain says to choose the one or the other. */
interface Ground { places: string; enemy: string; pilot?: string; near: string; far: string }
const GROUND: Readonly<Record<string, (master: string, one: string, pilot: string) => Ground>> = {
  brehat: (m, one, r) => ({
    places: `"There's a ledge right under the battery, sir, and ten minutes' scramble from it to the guns, if nobody is looking over," says ${m}. "Or there's a shingle beach round on the east side, which nobody watches, and then they've the whole island to walk across."`,
    enemy: `"The soldiers are on the island already, sir, thirty or forty of them by what we hear," says ${one}, "but there can be no more until somebody has rowed over to Paimpol to ask for them."`,
    pilot: `"Every field on Bréhat is as large as this table, Captain, and has a wall round it," says ${r}. "I have been lost there in daylight."`,
    near: "The ledge, under the guns.", far: "The shingle, and walk across the island.",
  }),
  "saint-quay": (m, one, r) => ({
    places: `"There's the strand under the houses, sir, and the cart road that they use for the weed," says ${m}. "It's a quarter of an hour to the guns by that, past all their front doors. Or there's a cove two miles to the northward, with a path up the cliff, and an hour's walk at the top of it."`,
    enemy: `"The nearest soldiers that we know of are at Binic, sir," says ${one}, "and they'd be an hour upon the road, once somebody had woken them."`,
    pilot: `"The men are home from Newfoundland for the winter, Captain," says ${r}. "They have nothing to do, and so they sit up late and look out of the window."`,
    near: "The strand, and up past the houses.", far: "The northern cove, and come at it from behind.",
  }),
  roselier: (m, one, r) => ({
    places: `"They can step out on the rocks under the point, sir, and be at the guns in a quarter of an hour," says ${m}. "Or there's the long beach to the westward, and three-quarters of an hour along the top of the cliff."`,
    enemy: `"It's only two guns, sir, and not large ones," says ${one}, "but the garrison of Saint-Brieuc is only four miles behind them."`,
    pilot: `"I have seen the tide come in over that sand, Captain, and I have seen a man try to walk in front of it," says ${r}. He does not say how it ended.`,
    near: "The rocks under the point.", far: "The long beach, and along the cliff.",
  }),
  "la-latte": (m, one, r) => ({
    places: `"That's a castle, sir, and not an earth bank with two guns in it," says ${m}. "There's a ledge at the foot of the rock, and a climb, with ladders. Or they may land in the bay behind, where it's all heath, and walk round for an hour to the gate."`,
    enemy: `"There are sixty men in it, by what we hear, and a drawbridge," says ${one}. "We'll try it, sir, if you wish it, but I can't promise you much."`,
    pilot: `"The bridge comes down before it is light, Captain, for the woman with the bread," says ${r}. "If I were a thief, I would come with the bread."`,
    near: "The ledge, and the ladders.", far: "The bay behind it, and round to the gate.",
  }),
};

export interface RaidBook { book: Book; night: RaidNight; names: readonly [string, string] }

/** The book of the night. `guarded`: a corvette lies there, which nobody knows until they see her; `again`: how many raids have been settled in this way already this week; `been`: this battery has been tried before; `looked`: when the place was last looked into by day ("on Friday", "this morning"), and how many turned out for it (`DayLog.saw`); `home`: on the last night, how long a passage it is back to the cove, and the hours too late for it. */
export function storming(n: RaidNight, company: Company, date: string, { guarded, again = 0, been, looked, home }: { guarded?: boolean; again?: number; been?: boolean; looked?: { when: string; saw: number } | undefined; home?: { hours: number; late: readonly string[] } | undefined } = {}): RaidBook {
  const seat = (s: Seat) => company.sitters.find((x) => x.seat === s)?.name, [one, two] = leadersOf(company).map((l) => l.name) as [string, string], One = cap(one), Two = cap(two), mate = n.leaders[1] === "master's-mate";
  const M = seat("master") ?? "the quartermaster", pilot = seat("pilot"), where = place(BATTERY_PLACES[n.battery]!).name, Where = cap(where), ground = GROUND[n.battery]!(M, one, pilot ?? "");
  /** One of two ways of saying a thing, by how many of these nights there have been. */
  const t = (...ways: string[]): string => ways[again % ways.length]!;
  const line = (words: string, when?: When, shows?: string): Line => ({ words, ...(shows ? { shows } : {}), ...(when ? { when } : {}) });
  const moments: Record<string, Moment> = {}, acts: Record<string, Act> = {}, act = (id: string, answers: Line[], ...changes: Change[]) => { acts[id] = { answers, changes }; };
  const sets = <K extends keyof RaidPlan>(k: K, v: RaidPlan[K] & string): Change => ({ count: k, by: (NUMBER[k] as Record<string, number>)[v]! });
  /** The royalist soldiers who go with them, if there are any (royalists.ts): what is said of the party's number, and of who went first and who fell, is then said otherwise. */
  const party = partyOf(n.royalists ?? 0), theirs = party.theirs, r = n.unled ? { leader: "ashore" as const } : undefined, K = THEIR_OFFICER, of = ofTheirs(r), People = cap(theirPeople(r)), fewer = partyBy(n, { gun: "bow" }).all, armed = is("gun", 2), bare = is("gun", 1);
  /** Every plan of the night; those by which anybody lands; and where they may be landed (the jetty only when it has been arranged for, and has water). */
  const plans = plansOf(n), landing = plans.filter((p) => p.look !== "off"), looked1st = plans.filter((p) => p.look), places = BEACHES.filter((b) => plans.some((p) => p.beach === b)), byJetty = is("beach", NUMBER.beach.jetty), many = (k: number) => (k === 1 ? "one man" : `${numberWords(k)} men`);

  /** What was seen of the place by daylight, when she looked in there earlier in the week. */
  const SEEN_BY_DAY: readonly ((on: string) => string)[] = [
    (on) => t(`"We counted two guns there ${on}, sir, and both of them were looking at the sea," says ${one}. "Nobody had turned out for us."`, `"It was quiet there ${on}, sir, through the glass," says ${one}. "Two guns, and a coat hung out to dry on one of them."`),
    (on) => t(`"They had thirty men standing to the guns when we looked in ${on}, sir," says ${one}. "I should think that they've been told to stay there."`, `"I counted thirty of them ${on}, sir," says ${one}, "and I'd not swear that I had them all."`),
    (on) => t(`"There was a whole company drawn up there to look at us ${on}, sir," says ${one}, "and I don't suppose that they've been sent home."`, `"They had a company out for us ${on}, sir," says ${one}, "with a drummer."`),
  ];
  /** The marines that he was lent for this service (interlude.ts): seen as they go, and heard of when they are back. They are told off among our own who land, or stay in the ship when there are royalists enough (royalists.ts), and alter nothing in the table; but those of them who fall are Sir Edmund's, and are named (lost-men.ts), and only those who are left go in again. */
  const { marines: lent = 0, corporal } = company.lent ?? {}, marines = marinesLanded(lent, party), sergeant = corporal ? "corporal" : "sergeant", redcoats = lent < MARINES_LENT ? `marines, ${numberWords(lent)} of them now,` : "marines";
  /** In a week by hours (T290) the hour is settled when they sit down to it, and the ship lies off the place in the dark. */
  const set = n.at !== undefined, laid = set ? "under the lamp, with the skylight covered, for the ship is close in with the land" : "by three in the afternoon, while there is still daylight to read it by";
  /** The jetty that has been arranged for (week-jetty.ts): whether it will serve at this hour, by the tide. */
  const highest = landsAt(n, "early") > n.high + 6.21 ? n.high + 12.42 : n.high, jettyWater = !n.jetty ? "" : n.jetty.water
    ? t(`"And there's the jetty at Le Portrieux, sir, if that man keeps his word," says ${M}. "There'll be water at it until about ${clock(highest + n.site.jetty!.afloat)}, and it's ten minutes from there to the guns, by a good road."`, `"There's water at that jetty in Le Portrieux until about ${clock(highest + n.site.jetty!.afloat)}, sir," says ${M}, "and a road from it to the guns."`)
    : t(`"We can't use the jetty at Le Portrieux tonight at this hour, sir," says ${M}. "There's water at it for three hours on each side of the top of the tide, and that's at about ${clock(highest)}."`, `"The jetty at Le Portrieux is dry at this hour, sir," says ${M}. "It would have to be within three hours of ${clock(highest)}."`);
  // Where they land, and so how far they walk.
  moments.beach = {
    shows: "battery-chart",
    lines: [
      line(theirs ? t(`You have the chart of ${where} spread out ${laid}, and ${one} has brought a list of the names of his own people, with a number at the foot of it for ${of}, whose names he has not tried to spell.`,
        `${One} brings his list again, written out afresh, with ${n.unled ? THEIR_DOCTOR : K} behind him, and ${M} unrolls the chart of ${where} and stands the inkwell on the corner that will not lie flat.`)
        : t(`You have the chart of ${where} spread out ${laid}, and ${one} has brought a list of seventy names with a line ruled under the fiftieth.`,
        `${One} brings his list of seventy names again, written out afresh, and ${M} unrolls the chart of ${where} and stands the inkwell on the corner that will not lie flat.`)),
      line(theirs ? t(`"${cap(numberWords(party.ours))} of ours to land, sir, and ${countWords(theirs)} of ${of}," he says, "and another twenty of our own for the cutter, with their muskets, when she has landed hers and come back, in case you should want them sent."`, `"The same rule, sir: ${numberWords(party.ours)} of ours to go, with ${countWords(theirs)} of ${of}, and twenty to be ready," says ${one}.`)
        : t(`"Fifty to land, sir," he says, "and the other twenty for the cutter, with their muskets, when she has landed hers and come back, in case you should want them sent."`, `"The same rule, sir: fifty to go, and twenty to be ready," says ${one}.`)),
      line(been ? `"You know the two landing places, sir," says ${M}, "and so do they, by now."` : ground.places), line(ground.enemy), ...(n.jetty ? [line(jettyWater)] : []), ...(looked ? [line(SEEN_BY_DAY[Math.min(2, looked.saw)]!(looked.when))] : []), ...(pilot && ground.pilot ? [line(ground.pilot)] : []),
      ...(theirs && lent && !marines ? [line(t(`"The marines stay aboard, sir," says ${one}. "It's hands for the powder that I want, and ${n.unled ? "the Bretons are soldiers enough" : `${K} has soldiers enough`}."`, `"And I'll leave the marines in the ship again, sir," says ${one}.`))] : []),
      ...(theirs && n.unled ? [line(t(`"Half of the men have gone home by those lanes from a wedding, Captain," says ${THEIR_DOCTOR}, "and in no state to read a signpost. They tell me that they will not lose the way."`, `"One of the men has an aunt who lives within sight of it, Captain," says ${THEIR_DOCTOR}. "He will take them there, and he asks only that she should not see him."`))] : theirs ? [line(t(`"Half of my people have gone home by those lanes from a wedding, Captain," says ${K}, "and in no state to read a signpost. They will not lose the way."`, `"I have a man whose aunt lives within sight of it, Captain," says ${K}. "He will take us there, and he asks only that she should not see him."`))] : []),
      ...(n.force >= 5 ? [line(t(`"There's a sea running on every beach in the bay today, sir," says ${M}. "They'd be wet through before they landed. I'd not blame anybody who put it off."`, `"It's blowing fresh for boats, sir," says ${M}. "I'd think twice about it."`))] : []),
    ],
    says: [{ act: "land-near", words: ground.near }, { act: "land-far", words: ground.far }, ...(n.jetty?.water ? [{ act: "land-jetty", words: t("The jetty at Le Portrieux.", "By the jetty.") }] : []), { act: "not-tonight", words: t("No. They may keep their battery for tonight.", "Not tonight. I've thought better of it.") }],
    next: [{ to: "stayed", when: is("stop", 1) }, { to: "hour" }],
  };
  act("land-near", [line(t(`"It's the short way, sir," says ${one}. "If we're heard, it'll be on the rocks, and then we must run at them."`, `"Straight at it, then," says ${one}, and writes it at the top of the list.`))], sets("beach", "near"), { count: "look", by: 1 });
  act("land-far", [line(t(`"The long way round, sir," says ${one}. "All their guns are pointed at the sea, and so is the sentry, I hope."`, `"Then I'll want whoever has the best eyes in the ship to walk in front of me," says ${one}.`))], sets("beach", "far"), { count: "look", by: 1 });
  act("land-jetty", [line(t(`"I'd like that, sir," says ${one}. "We'd all be on the road together, with dry powder."`, `"The jetty, then, sir," says ${one}, and writes down the fisherman's name, as he supposes that it is spelt.`))], sets("beach", "jetty"));
  act("not-tonight", [line(n.force >= 5 ? t(`"I'm glad of it, sir," says ${one}, "and so will the people be, though they'll not say it to you."`, `"Thank you, sir," says ${one}. ${n.known === "none" ? `"There'll be another night for it."` : `"I looked at that beach through the glass, and I didn't care for it."`}`) : t(`"Very good, sir," says ${one}, and folds the list up small.`, `"It'll be there tomorrow, sir," says ${one}.`))], { count: "stop", by: 1 });
  moments.stayed = { shows: "battery-chart", lines: [line(t(`${M} lets go of the chart, and it rolls itself up.`, `The inkwell is taken off the chart, which has a ring on it now to the north of Saint-Quay.`))] };

  // When: what the tide will have done to the boats by the time that they are back, who will be awake, and whether there is a moon.
  const dries = n.site.tide === "flats" || n.site.tide === "sand";
  /** The two turns of the stream that are to come; and the low water that he must think of, which may be one that is just gone: by hours it may be any hour of the night when they sit down to it. */
  const turns = [-2, -1, 0, 1, 2, 3, 4].map((k) => n.high + 6.21 * k).filter((x) => x >= (set ? n.at! - 0.25 : n.high - 0.1)), lowest = [n.low - 12.42, n.low, n.low + 12.42].find((x) => x >= (set ? n.at! - 2 : n.low))!, low = clock(lowest), gone = set && lowest < n.at!;
  const TIDE: Readonly<Record<string, string>> = {
    brehat: `"The stream turns at about ${clock(turns[0]!)}, sir, and again at about ${clock(turns[1]!)}," says ${M}. "If they come back to the boats just as it turns, they may row home. At any other time it runs past that place like a mill-race, and they'd never pull against it."`,
    "saint-quay": `"It dries a long way out there, sir, and ${gone ? "it was" : "it'll be"} dead low at about ${low}," says ${M}. "For two hours on each side of that, a boat that has been left to herself is a boat on dry land."`,
    roselier: `"That's the head of the bay, sir, and it's all sand," says ${M}. "${gone ? "It was" : "It's"} at its lowest at about ${low}, and when it goes out there it goes out of sight. Then the flood makes, and comes back faster than you'd think."`,
    "la-latte": `"The tide's nothing there, sir, for there's deep water right up to the rock," says ${M}. "What you must ask about is the swell, and ${n.force >= 4 ? "there's some of it tonight" : "there's not much of that tonight"}."`,
  };
  const long = (b: RaidPlan["beach"]) => { const h = ashore(n, b); return h < 1.45 ? "an hour and a quarter" : h < 1.75 ? "an hour and a half" : h < 2.2 ? "two hours" : h < 2.7 ? "two hours and a half" : h < 3.3 ? "three hours" : "three hours and a half"; };
  moments.hour = {
    shows: "battery-chart",
    lines: [
      line(TIDE[n.battery]!),
      line(n.moon === null || (set && n.moon <= n.at!) ? t(`"There's no moon to walk by, sir, nor for anybody to see them by."`, `"And no moon, sir, to speak of," he says.`) : t(`"They'll have a piece of a moon to walk by, until about ${clock(n.moon)}, and so will anybody who is looking for them."`, `"The moon's up until about ${clock(n.moon)}, so they'll see their way, and be seen."`)),
      ...places.map((b) => line(t(`"We'll be ${long(b)} on shore, sir, from the boats to the boats, if nothing goes wrong," says ${one}.${set ? "" : ` "At seven they'll hardly have finished their supper. By midnight I'd hope for nobody awake but the sentry, and at four he'll be half asleep."`}`, `"Reckon upon ${long(b)}, sir," says ${one}.${set ? "" : ` "As to the hour, the later we are the sleepier they'll be, and the sooner it's day."`}`), is("beach", NUMBER.beach[b]))),
    ],
    says: set ? [{ act: `at-${hoursOf(n)[0]!}`, words: `On the beach at ${clock(n.at!)}, then, ${n.pull === 1 ? "an hour" : "half an hour"} from now.` }] : [{ act: "at-early", words: "At seven o'clock." }, { act: "at-midnight", words: "At midnight." }, { act: "at-late", words: "At four o'clock." }], next: [...(looked1st.length ? [{ to: "ahead", when: byJetty }] : []), { to: "gun" }],
  };
  // At the jetty: whether a boat is to look at it before the rest come in. What is to be said for it and against it, and not which he would do.
  if (looked1st.length) {
    moments.ahead = {
      shows: "battery-chart",
      lines: [line(t(`"We've only that man's word that there'll be nobody else there, sir," says ${one}. "${Two} could go in first with the jolly boat, lie off the end of it for five minutes, and come and tell you what he sees. It's half an hour more, and one boat more for somebody to hear."`,
        `"${Two} might look at the jetty before we come in to it, sir, from the jolly boat," says ${one}. "It would cost us half an hour, and they'd have two chances of hearing us, and not one."`))],
      says: [{ act: "look-first", words: t(`${Two} is to look at it first.`, "Have it looked at first.") }, { act: "straight-in", words: t("No. Go straight in.", "Straight in, all three boats.") }], next: [{ to: "gun" }],
    };
    act("look-first", [line(t(`"I'll keep the launch and the cutter off until he has been back to you, sir," says ${one}.`, `"Then the rest of us will lie on our oars until he has done, sir," says ${one}.`))], { count: "ahead", by: 1 });
    act("straight-in", [line(t(`"Straight in, sir, and all together," says ${one}.`, `"Very good, sir," says ${one}. "We'll be the sooner out of the boats."`))], { count: "look", by: 1 });
  }
  const water = (h: LandingHour, beach: RaidPlan["beach"]): string => {
    const w = waterOff(n, { hour: h, beach });
    if (beach === "jetty" && w !== "aground") return t(`"There'll still be water at the jetty when they come back to it, sir," says ${M}. "They may step into the boats."`, `"They'll come back to a jetty with water at it, sir," says ${M}, "if they're no longer than they say."`);
    if (n.site.tide === "ledge") return t(`"It's all one to the ledge, sir, and to the bay too," says ${M}, "and I'll have her there."`, `"As you please, sir," says ${M}. "There's water there at all hours."`);
    if (!dries) return w === "slack" ? t(`"That brings them off as it turns, sir," says ${M}. "I'd have chosen it myself."`, `"They'll be off at slack water, sir, if they come away when they should," says ${M}.`) : t(`"It'll be running hard when they come off, sir," says ${M}. "They'll have a long pull of it."`, `"They'll come off into the thick of the stream, sir," says ${M}, "and it'll set them a long way down before they reach us."`);
    return w === "aground" ? t(`"Then they'll come back to the boats, sir, and find them a quarter of a mile from the sea," says ${M}, and writes the hour on the edge of the chart.`, `"That's the bottom of the tide, sir," says ${M}. "I'd want some strong backs left with the boats."`)
      : w === "ebb" ? t(`"The water will be leaving the boats all the while that they're gone, sir," says ${M}. "Somebody will have to keep shoving them down after it."`, `"It'll be going out as they come down, sir," says ${M}, "and the boat-keepers must look alive."`)
      : t(`"They'll come back to more water than they left, sir," says ${M}.`, `"The flood will be bringing the boats up the beach to them, sir," says ${M}. "I couldn't ask for better."`);
  };
  for (const h of HOURS) act(`at-${h}`, toldOf(NUMBER, plans.filter((p) => p.hour === h), (p) => [water(h, p.beach)]), sets("hour", h));
  // What else there is to be said of the hour that he has named: that they will walk home by daylight, and that she will be late at the cove.
  const ofTheHour: Line[] = [
    ...toldOf(NUMBER, plans, (p) => [byDaylight(n, { hour: p.hour, beach: p.beach }) ? t(`"It'll be getting light before we're off, sir," says ${one}, "and we'll look very plain on that hillside."`, `"That's a daylight walk home, sir, I ought to say," says ${one}.`) : null]),
    ...(home ? HOURS.filter((h) => home.late.includes(h) && hoursOf(n).includes(h)).map((h) => line(`"And from ${where} it's ${hoursWords(home.hours)} back to the cove, sir," says ${M}. "If they go in at that hour we'll not be there for the light tomorrow."`, is("hour", NUMBER.hour[h]))) : []),
  ];

  // Whether the launch has her carronade in the bow (T292): what it is for, and what it costs, and not which he would do.
  moments.gun = {
    shows: "battery-table",
    lines: [
      ...ofTheHour,
      line(t(`"There's the twelve-pounder carronade that ships in the launch's bow, sir," says ${one}. "She could fire grape with it upon anybody who came down to the boats after us. But it takes up the room of eight men, and so ${numberWords(fewer)} would land and not ${numberWords(party.all)}."`,
        `"And the carronade for the launch, sir?" says ${one}. "It's ${numberWords(fewer)} to land with it, and not ${numberWords(party.all)}, as it was before."`)),
      ...(n.force >= 4 && n.site.tide === "ledge" ? [line(t(`"That's half a ton of iron in her bow, sir," says ${M}, "and she'll have to lie at that ledge with it, in what swell there is."`, `"She'll be heavy forward with it, sir," says ${M}, "and there's a swell at that ledge."`))]
        : dries ? [line(t(`"And half a ton more of her to shove down the sand, sir, if the water leaves her," says ${M}.`, `"She's a heavy boat to shove off with that in her, sir," says ${M}.`))] : []),
    ],
    says: [{ act: "gun-bow", words: t("Ship it in the launch.", "Yes. Have it put in her.") }, { act: "gun-ship", words: t("Leave it in the ship.", "No. We'll keep the room for men.") }],
    next: [{ to: "stay" }],
  };
  act("gun-bow", [line(t(`"Aye aye, sir. I'll tell the gunner that it's to be grape," says ${one}, and draws his pencil through the last ${theirs ? "eight on the list" : "name on the list"}.`, `"With grape, sir, and the four men who know it," says ${one}, and alters the number at the foot of the list.`))], sets("gun", "bow"));
  act("gun-ship", [line(t(`"Very good, sir," says ${one}. "The boats will have their swivels, as they always do."`, `"Then it's the swivels, sir," says ${one}, "and I'll take the ${theirs ? "eight" : "man"}."`))], { count: "gun", by: 1 });

  // Who is left with the boats.
  moments.stay = {
    shows: "battery-table",
    lines: [
      line(t(theirs ? `"That leaves the boats, sir," says ${one}. "I could do with every one of them at the wall."` : `"That leaves the boats, sir," says ${one}. "I could do with every man of the party at the wall."`, `"And the boats, sir?" says ${one}. "It's ten men at the wall or ten men with the boats, as it was before."`)),
      line(t(`"And when you come down with half the country behind you," says ${M}, "you could do with a boat."`, `"As it was before," says ${M}, "I say the boats."`)),
      line(mate ? t(`The master's mate has been sent for, and stands inside the door in the hope of being given something better to do than to sit in a boat.`, `The master's mate has come without being sent for, and has his pistols on.`) : t(`${Two} has begun to study the beams over his head, for he can see already who is to be left with the boats.`, `"I've minded a boat before now, sir," says ${two}, with a great effort.`)),
    ],
    says: [{ act: "stay-many", words: t(`${Two} shall have the boats, and ten men with him.`, `Ten men with the boats, and ${two} over them.`) }, { act: "stay-few", words: t("Two boat-keepers. Every other man goes up.", "Take them all up. The boat-keepers must do what they can."), when: bare }, { act: "stay-few", words: t("Only the four who serve the gun. Every other man goes up.", "Take them all up, but the four for the gun."), when: armed }],
    next: [{ to: "work" }],
  };
  const atWall = (all: number, when: When) => line(theirs ? t(`"That's ${countWords(all - 10)} for the battery, then," says ${one}, and rules a line across the list.`, `"${cap(countWords(all - 10))} at the wall, sir," says ${one}. "I've gone in with fewer."`) : t(`"That's ${countWords(all - 10)} for the battery, then," says ${one}, and rules another line above the first.`, `"${cap(countWords(all - 10))} of us, sir," says ${one}. "I've gone in with fewer."`), when);
  act("stay-many", [atWall(party.all, bare), atWall(fewer, armed)], sets("stay", "many"));
  act("stay-few", [line(t(`"Thank you, sir," says ${one}, and takes care not to look at ${M}.`, `"They're two good men, sir, and they can both swim," says ${one}.`), bare), line(t(`"Thank you, sir," says ${one}, and takes care not to look at ${M}.`, `"They're four good men, sir, and one of them can swim," says ${one}.`), armed)], sets("stay", "few"));

  // What is done to the guns.
  moments.work = {
    shows: "battery-table",
    lines: [
      line(t(`"I'll have them afloat for you," says ${two} to him, "if I have to hold them up myself."`, `"They'll be there, sir," says ${two}.`), is("stay", NUMBER.stay.many)),
      line(t(`The gunner has sent aft a canvas bag with two hammers in it, a dozen steel spikes and a coil of slow match, and ${one} turns it out upon the cloth to show you.`, `The gunner's bag is on the table once more, and there are two coils of match in it this time, for he thought that the last one was cut rather short.`)),
      line(t(`"A spike in every touch-hole is five minutes' work, sir," he says. "Sir Sidney spiked the three at Erquy in March, and one of them was firing at him again before he had got his ship out of the bay. To burst them, and lay a train to the magazine, is forty minutes, and it'll be heard at Saint-Malo."`, `"Five minutes or forty, sir," says ${one}. "We may give them a day's work with a drill, or we may give them no battery."`)),
    ],
    says: [{ act: "guns-spike", words: t("Spike them, and come away.", "Spike them. I want you out of there.") }, { act: "guns-burst", words: t("Burst them, and blow up the magazine.", "The magazine, and the guns with it.") }],
    next: [{ to: guarded ? "guarded" : "away" }],
  };
  act("guns-spike", [line(t(`"Spikes, sir," says ${one}, and puts the match back in the bag.`, `"I'll have the people told that it's to be quick, sir," says ${one}.`))], sets("work", "spike"));
  act("guns-burst", [line(t(`"Then I'll take the gunner, sir," says ${one}, "for he'd never forgive me if I didn't."`, `"The gunner has been dressed for it since dinner, sir," says ${one}.`))], sets("work", "burst"));
  if (guarded) moments.guarded = {
    shows: "battery-chart",
    lines: [line(`The first boat is in the water when the lookout calls down that there is a ship lying close in under ${where}, where there was none at noon. She is a corvette, of sixteen guns or so, and she has her topsails loosed.`),
      line(`"I'd not put boats between her and the shore, sir," says ${M}. You have your orders about her besides, and the boat is hoisted in again.`)],
  };

  // They go; and from the ship there is a wall to look at.
  /** Which of the signs each of these plans comes to, asked where any of them may be his. */
  const signs = (at: readonly RaidPlan[]) => (["lights", "quiet", "muskets", "nothing"] as const).flatMap((s) => { const of = at.filter((p) => signOf(n, p) === s), when = only(NUMBER, of, at); return of.length ? [{ to: s as string, ...(when ? { when } : {}) }] : []; });
  const leaves = (h: LandingHour) => set ? clock(n.at! - 0.5) : `half past ${{ early: "six", midnight: "eleven", late: "three" }[h]}`;
  moments.away = {
    shows: "battery-away",
    lines: [
      ...HOURS.flatMap((h) => ([[party.all, bare], [fewer, armed]] as const).map(([all, with_]) => line(t(`At ${leaves(h)} the ${company.ship} lies to a mile off ${where}, with her boats in the water on the side away from the land, and ${countWords(all)} men go down into them one at a time. Each has a strip of white canvas tied round his left arm, so that they may know one another on shore.`,
        theirs ? `The boats are away by ${leaves(h)}, with the same white rag on every arm, and ${n.unled ? `${THEIR_DOCTOR} stands at the gangway until the last of the Bretons is down the side, and then goes below to lay out what he will want` : `${K} goes down the side when he has counted the last of his people into them`}.` : `The boats are away by ${leaves(h)}, with the same white rag on every arm, and nobody has had to be told anything twice.`), { all: [is("hour", NUMBER.hour[h]), with_] }))),
      ...(marines && marines < lent ? [line(t(`${cap(numberWords(marines))} of Sir Edmund's marines ${marines === 1 ? "goes" : "go"} with them, and the others stand at the gangway to see them off.`, `Of the marines from the flagship ${numberWords(marines)} ${marines === 1 ? "goes" : "go"}, and the ${sergeant} has had to choose.`))]
        : marines === 1 ? [line(t(`The one marine who is left of Sir Edmund's twelve goes down after the rest, and has a thwart to himself.`, `Sir Edmund's one marine had found his place before anybody else had found his hat.`))]
        : marines ? [line(t(`Sir Edmund's ${redcoats} go down in step, and have to be told that a ladder does not need it.`, `The ${sergeant} from the flagship had his ${redcoats} down the side before anybody else had found his hat.`))]
        : []),
      line(t(`"Two lanterns on the wall, side by side, when we have it, sir," says ${one}. "And two rockets from you, if you want us back before we've done."`, `"Lanterns from us, sir, and rockets from you, as it was last time," says ${one}, with one leg over the side.`)),
    ],
    says: [{ act: "lanterns", words: t(`I'll look for your lanterns, ${one}.`, `I'll be watching the wall, ${one}.`) }, { act: "be-quick", words: t(`Don't be long about it, ${one}.`, `Come straight back, ${one}.`) }],
    next: [...(looked1st.length ? [{ to: "jetty-seen", when: is("ahead", 1) }] : []), ...signs(plans.filter((p) => !p.look))],
  };
  // The jolly boat comes back with word of the jetty, and he may still have them land elsewhere, or not at all.
  if (looked1st.length) {
    moments["jetty-seen"] = {
      shows: "battery-dark",
      lines: [
        line(t(`The launch and the cutter lie upon their oars a little way off, and in something over half an hour the jolly boat comes back to the ship and under your quarter, with ${two} standing up in her.`, `You hear the jolly boat before you see her, for half an hour has gone and everybody on deck has been listening for her oars, and then she is under the quarter, and ${two} is looking up at you.`)),
        line(seenAtJetty(n) === "wrong" ? t(`"The man's there with his lantern, sir," says ${two}, "and there are others with him. One of them coughed, behind the nets, and was told to hold his tongue, and I saw the light upon a bayonet."`, `"There are men lying along the back of that jetty, sir," says ${two}. "I could smell their pipes, and one of them let his musket fall upon the stones. The fisherman was holding up a lantern to us all the time."`)
          : t(`"The man's there, sir, at the end of it, with his lantern," says ${two}. "I saw nobody with him, and heard nobody. I couldn't see into the houses."`, `"There's one man on it, sir, sitting upon a heap of net," says ${two}. "We lay there for five minutes and heard nobody else, and that's all that I can tell you."`)),
        ...(seenAtJetty(n) === "wrong" ? [line(t(`"If they're sitting up for us at the jetty, sir, they'll be sitting up in the battery too," says ${M}.`, `"Somebody has told them, then, sir," says ${M}, "and I suppose that he has told the battery."`))] : []),
      ],
      says: [{ act: "go-on", words: t("Go in by the jetty, then.", "Then land them there.") }, { act: "strand-instead", words: t("Not there. Land on the strand, and go up past the houses.", "No. They're to land on the strand.") }, { act: "bring-back", words: t("Call the boats back. Nobody is to land tonight.", "Bring them back to the ship, all of them.") }],
      next: [{ to: "turned", when: is("look", NUMBER.look.off) }, ...signs(looked1st.filter((p) => p.look !== "off"))],
    };
    act("go-on", [line(t(`"Aye aye, sir," says ${two}, and the jolly boat goes back into the dark to tell the others.`, `"Aye aye, sir. I'll tell ${one}," says ${two}, and shoves off.`))], sets("look", "on"));
    act("strand-instead", [line(t(`"The strand, sir," says ${two}. "It's no great way from the one to the other."`, `"Then they must get their feet wet, sir," says ${two}, and tells his men to give way.`))], sets("look", "strand"));
    act("bring-back", [line(t(`"I'll go and fetch them, sir," says ${two}, and you cannot tell from his voice what he thinks of it.`, `"Back to the ship, sir," says ${two}. "I'll tell them."`))], sets("look", "off"), sets("then", "wait"));
    moments.turned = { shows: "battery-dark", lines: [
      line(t(`The boats are alongside within the half-hour, and the people come up the side with the strips of canvas still tied round their arms. The lantern at Le Portrieux burns for a long while after that, and then somebody puts it out.`, `They come back as quietly as they went, and ${one} counts them up the side, and has the same number at the end that he began with.`)),
      line(t(`"Nobody's hurt, sir," says ${M}, "and we've had a look at it."`, `"I'd sooner lose a night than the boats, sir," says ${M}.`)),
    ] };
  }
  act("lanterns", [line(t(`"I'll have them up as soon as the place is ours, sir," says ${one}.`, `"So shall we, sir," says ${one}, "from the other side."`))]);
  act("be-quick", [line(t(`"I've told the cook to keep the coppers hot, sir," says ${one}, and goes down after his men.`, `"As quick as I can, sir," says ${one}, and is gone.`))]);

  const SIGNS: Readonly<Record<RaidSign, { shows: string; lines: string[] }>> = {
    lights: { shows: "battery-lantern", lines: [
      t(`You have given up looking at your watch when two lanterns show upon the wall, side by side, and nobody has fired a shot. Then ${M} touches your arm, and points to the left of them, where there are other lights, five or six, coming one behind another along the lane.`, `The two lanterns go up, and are hardly there before the lookout says that there are more of them inland. You count six, strung out along the lane, and going no faster than a man walks.`),
      t(`"That's soldiers, sir, or it's fishermen going down to the tide," says ${M}. "They both carry lanterns, and neither of them hurries. ${One} can't see them from where he is."`, `"They're coming this way, sir, whoever they are," says ${M}. "So would anybody be, who lived here."`)] },
    quiet: { shows: "battery-lantern", lines: [
      t(`Two lanterns show upon the wall, side by side, a little before you had begun to expect them, and there has not been a shot. After that there is nothing to look at but the lanterns, for the lane behind them is as dark as the sky.`, `The lanterns go up without a sound having come from the shore, and somebody in the waist begins to cheer, and is stopped.`),
      t(`"I'd be happier if I could hear something, sir," says ${M}.`, `"There's nobody on the road that I can see, sir," says ${M}, "and I can't see the road."`)] },
    muskets: { shows: "battery-muskets", lines: [
      t(`There is a flash behind the wall, and for as long as it lasts you see the whole of ${where} standing up black against it. Then there are muskets. They go on for some minutes and leave off, and then there is neither a sound nor a lantern.`, `You hear this one before you see it: somebody is beating a drum, a little way inland, and then muskets begin at the battery, by twos and threes at first. When they leave off you look for the lanterns, and there are none.`),
      t(`"One side or the other has had enough, sir," says ${M}, "and I can't tell you which."`, `"They may have broken the lanterns, sir," says ${M}. It is kindly meant.`)] },
    nothing: { shows: "battery-dark", lines: [
      t(`They have had an hour more than they asked for, by your watch and by the master's, and ${where} is as dark as it was when they went.`, `The hour goes by at which there should have been lanterns, and another half-hour after it, and nothing whatever has happened at ${where}.`),
      t(theirs ? `"It's a long way in the dark, sir, for so many of them to keep together," says ${M}.` : `"It's a long way in the dark, sir, for people who have only seen it on paper," says ${M}.`, `"I've known a mile to take three hours, sir," says ${M}, "and I had a compass."`)] },
  };
  /** Where each plan goes when he has said what he will do. */
  const deckOf = (p: RaidPlan, c: RaidCame): string => (c.went === "called" ? "called" : c.state === "destroyed" ? "blown" : c.state === "spiked" ? "spiked" : c.went) + (c.chased ? "-chased" : "");
  const came = new Map(landing.map((p) => [p, comesOf(n, p)])), decks = [...new Set(landing.map((p) => deckOf(p, came.get(p)!)))];
  for (const s of ["lights", "quiet", "muskets", "nothing"] as const) {
    const of = landing.filter((p) => signOf(n, p) === s); if (!of.length) continue;
    moments[s] = {
      shows: SIGNS[s].shows,
      lines: [...SIGNS[s].lines.map((w) => line(w)), line(s === "nothing"
        ? t(`"I could show a light for them to steer by, sir," he says, "but everybody on that shore would see it too. Or there are the rockets, and they'll give it up and come back to the boats, if they know where the boats are."`, `"A light would show them the way, sir, and a good many other people," he says. "Or you may call them in."`)
        : t(`"The cutter's back, sir, with the twenty in her, and they want only the word," he says. "They'd be half an hour in getting there. Or there are the rockets, and ${one} will come down to them, whatever he is in the middle of."`, `"There are twenty men in the boat, sir, and two rockets in the rack," he says. "Or you may let him alone."`))],
      says: [{ act: "let-alone", words: t("Let him alone. He knows what he's about.", "We'll wait.") }, ...(s === "nothing" ? [{ act: "show-light", words: t("Show them a light.", "Hoist something for them to steer by.") }] : [{ act: "twenty", words: t("Send in the twenty.", "The twenty, and quickly.") }]), { act: "rockets", words: t("Send up the rockets. I want them down.", "The rockets, now.") }],
      next: decks.flatMap((d) => { const mine = of.filter((p) => deckOf(p, came.get(p)!) === d), when = only(NUMBER, mine, of); return mine.length ? [{ to: d, ...(when ? { when } : {}) }] : []; }),
    };
  }
  act("let-alone", [line(t(`Nobody says anything for some time after that, and you find that you have wound your watch twice.`, `You walk from the wheel to the taffrail and back again, and ${M} has the goodness not to count how often.`))], sets("then", "wait"));
  act("rockets", [line(t(`The two rockets go up one after the other, and by the light of them everybody on deck is seen to be looking up with his mouth open.`, `The rockets go up, and the whole bay has a look at you.`))], sets("then", "signal"));
  act("twenty", [line(t(`The cutter is away before you have finished saying it, for the twenty have been sitting in her for an hour with their hands under their arms to keep them warm.`, `They are gone in a moment, twenty men and the boatswain, and pull a good deal faster than they were told to.`))], sets("then", "more"));
  act("show-light", [line(t(`A lantern is run up to the main-topgallant masthead, and after it another, so that nobody can mistake it for a star.`, `You have lanterns hoisted in the main rigging, and there is light enough on deck to read by.`))], sets("then", "light"));

  // What is seen of the end of it.
  const DECK: Readonly<Record<string, [shows: string, words: string]>> = {
    blown: ["battery-fire", t(`You see the wall quite plainly, with every stone in it, and then there is no wall. The noise comes after, and then for some time things fall into the water, and the boats come out with the light still going down behind them.`, `There is a thump that you feel in the deck before you hear it, and ${where} stands up red out of the dark, and lies down again. Some minutes later there are oars.`)],
    "blown-chased": ["battery-fire", t(`The magazine goes up, and by the light of it you see your own people running down to the boats, and a line of others at the top of the slope, who stop to fire and then run after them.`, `The flash shows you everything at once: the boats, and the party strung out on its way down to them, and a great many men behind it who are not yours.`)],
    spiked: ["battery-dark", t(`After the best part of an hour there are oars, and nothing behind them but the dark. From here you would not know that anything had been done at all.`, `They are alongside again before you had looked for them, and ${where} is as black as if nobody had ever been there.`)],
    "spiked-chased": ["battery-beach", t(`The next that you see of them is muskets, which begin at the top of the slope and come down it by stages to the water's edge. The boats put off with men still climbing into them.`, `There is firing along the water. It goes on until the boats are well out, and then there is one more musket, by itself, from somebody who had not been ready.`)],
    beaten: ["battery-dark", t(`They come back sooner than they should, with the oars out of time, and nothing has been shown upon the wall.`, `There is some more firing, which does not last, and after it the boats. You count them before you count anything else.`)],
    lost: ["battery-dark", t(`It is a long while before there are oars, and they come from a part of the shore where nobody had been looking for them.`, `The boats come back as quietly as they went, and a good deal later, and nobody on shore has stirred.`)],
    "lost-chased": ["battery-beach", t(`It is light enough to see them when they come down, and they are not alone, for there are people on the path above them, and some of those have muskets.`, `The day has begun to come before they do, and somebody on the cliff has seen them, and is firing at them as fast as he can load.`)],
    called: ["battery-dark", t(`They come down to the boats by twos and threes, and you can hear them being told to be quick about it, in a whisper that carries a mile.`, `In half an hour there are oars, and a voice counting.`)],
    "called-chased": ["battery-beach", t(`They come down, and others come down behind them, firing, and the last boat is shoved off by men standing up to their necks in the sea.`, `The firing begins at the wall and follows them to the water, and it is not until they are half-way to the ship that it leaves them.`)],
  };
  for (const d of decks) {
    const ask = d.startsWith("blown") ? t(`That was well done, ${one}.`, `I saw it, ${one}. I think that they saw it in Jersey.`) : d.startsWith("lost") ? t(`Where have you been, ${one}?`, `What became of you, ${one}?`) : t(`What happened, ${one}?`, `Tell me, ${one}.`), of = landing.filter((p) => deckOf(p, came.get(p)!) === d);
    moments[d] = { shows: DECK[d]![0], lines: d === "called-chased" && places.includes("jetty") ? toldOf(NUMBER, of, (p) => [landsBy(p) === "jetty" ? t(`They come down, and others come down behind them, firing, and you see the last of your people run the whole length of the jetty and jump.`, `The firing begins at the wall and follows them down the road, and it is not until they are half-way to the ship that it leaves them.`) : DECK[d]![1]]) : [line(DECK[d]![1])], says: [{ act: `ask-${d}`, words: ask }], next: [{ to: `told-${d}` }] };
    // The first thing that is said answers him, whoever says it.
    const split = (first: boolean) => (p: RaidPlan) => { const all = story(p), i = all.findIndex((x) => !!x); return all.map((x, k) => (first === (k === i) ? x : null)); };
    act(`ask-${d}`, toldOf(NUMBER, of, split(true), "battery-back"));
    moments[`told-${d}`] = { shows: "battery-back", lines: toldOf(NUMBER, of, split(false)) };
  }

  /** What he is told at the gangway: who tells it, how they came to the place, how they got in, what was done there, how they got off, and what it cost. */
  function story(p: RaidPlan): (string | null)[] {
    const c = came.get(p)!, dead = c.leader === "killed", him = dead ? "the gunner" : one, astray = strays(n, p), did = didOf(n, p), helped = did === "won";
    const arrives = dead ? t(`They hand ${one} up in a boat's sail, and the gunner makes the report, because nobody is left who saw more of it.`, `${One} is brought up the side under his own coat, and the gunner makes the report.`) + (c.fought || c.chased ? t(` "He was in front of us, sir," he says. "He always was."`, ` "It was very quick, sir," he says.`) : t(` "There was one shot fired in the whole place, sir," he says, "and he had it."`, ` "It was the only shot that they fired, sir," he says.`))
      : c.leader ? t(`${One} is hoisted in, sitting in a bowline with one boot off, and has begun his report before his head is level with the rail.`, `${One} comes in over the side like a cask, with his leg lashed to a boat-stretcher, and salutes you with the wrong hand.`) : null;
    const lit = astray && p.then === "light" ? t(`"We were walking away from it, sir, as fast as we could go," says ${him}, "until we saw your light."`, `"We'd been twice round the same field, sir," says ${him}, "and then there you were, lit up behind us."`) : null;
    const castle = n.battery === "la-latte", far = p.beach === "far", J = landsBy(p) === "jetty", sold = !!n.jetty?.sold;
    const entry = c.went === "lost" ? t(`"We never saw it, sir," says ${him}. "There was a lane, and a wall, and another lane, and at the end of that we were looking at our own boats."`, `"We couldn't find it, sir," says ${him}. "We were four hours in those lanes, and never came to a wall that I knew."`)
      : J && sold ? (c.went === "beaten" ? t(`"They were waiting for us, sir," says ${him}. "They let the first boat land its people upon the stones, and then there were thirty muskets behind the nets, all at once. That man had sold us."`, `"He had sold us, sir," says ${him}. "He took our rope, and made it fast, and walked away, and then they fired. They'd been waiting for us behind the fish-house."`)
        : helped ? t(`"They were waiting for us on the jetty, sir, for that man had sold us," says ${him}. "They had us pinned upon the stones, until your twenty landed behind them."`, `"We'd been sold, sir," says ${him}. "They were waiting for us at the jetty, and I don't think that we should have got off it but for your twenty."`)
        : t(`"They were waiting for us, sir, for that man had sold us," says ${him}. "But they fired all together, and before they could load again we were among them, and they ran up the road with us behind them."`, `"We'd been sold, sir," says ${him}. "They were waiting for us behind the nets, and they had the one volley, and after that it was who could get to the battery first."`))
      : c.went === "beaten" ? (did === "woke" ? t(`"They had all turned out to look at your light, sir," says ${him}, "and so there were twenty muskets on the wall when we came to it. We tried it twice."`, `"We were in the ditch when your light went up, sir," says ${him}. "They came out on the wall to see what it was, and saw us."`) : c.seen ? t(`"They had seen the boats come in, sir," says ${him}. "There were twenty muskets on the wall before we were half-way to it. We tried it twice, and ${theirs ? `${n.unled ? "the Bretons" : K} would have tried it a third time, and I would not have it` : "I'd not enough men on their legs to try it again"}."`, `"They had a gun run round to the landward side, sir, and a lantern hung out for them to see us by," says ${him}. "It was no use, and I took them back to the boats."`)
        : castle && !far ? t(`"The ladders were four feet too short, sir," says ${him}, "and I found it out on the top of one."`, `"The first ladder broke, sir," says ${him}, "and they heard it."`)
        : castle && p.hour === "late" ? t(`"The bridge came down for the bread, sir," says ${him}, "and we were half-way over it when it went up again."`, `"The woman saw us before she came to the bridge, sir," says ${him}, "and dropped the bread, and screamed."`)
        : t(`"We were at the gate, sir, and nobody had heard us," says ${him}, "and it was shut, and thicker than anything that we had with us. They heard the axes."`, `"A man fell into the ditch, sir, with a hammer in each hand," says ${him}. "They were awake after that, and ${theirs ? "a gate is only so wide" : "there were more of them than of us"}."`))
      : helped ? t(`"They held us at the gate, sir, and I was going to come away," says ${him}, "when your twenty came up on the other side of it, cheering."`, `"It was your twenty who did it, sir," says ${him}. "They took them from behind."`)
      : c.fought ? t(`"They were up, sir, and fired as we came on," says ${him}. "But they had only the one volley ready, and when we were across the ditch they threw down their muskets."`, `"It was warm while it lasted, sir," says ${him}. "They held the gate until some of us had got in by the guns, and then they had us on both sides of them."`)
      : castle ? (!far ? t(`"Four ladders, sir, lashed two and two," says ${him}, "and nobody at the top of them. They had never thought that anybody would be such a fool."`, `"We went up it like the main rigging, sir," says ${him}, "and the sentry took us for the relief."`)
        : p.hour === "late" ? t(`"They let down the bridge for the bread, sir," says ${him}, "and we went in with it. The woman is to be paid for the loaves, if you please."`, `"The bridge was down, sir, and the porter was holding it for the bread," says ${him}. "He is very much ashamed."`) : t(`"We lay in the heath, sir, until they changed their guard," says ${him}, "and went in over the bridge behind the new one."`, `"They'd left the bridge down, sir," says ${him}. "It squeaks, and they don't like to move it."`))
      : far ? t(`"They were all looking at the sea, sir," says ${him}. "We came in by the back of it, through somebody's cabbages."`, `"The gate was on the latch, sir," says ${him}. "The corporal thought that we were his relief, and was very angry at how late we had come."`)
      : t(`"We were over the wall, sir, before the sentry had finished asking us who we were," says ${him}.`, `"There were eleven of them round a fire, sir, with their boots off," says ${him}. "They asked whether they might put on the boots."`);
    const work = c.went === "called" ? (c.state === "spiked" ? t(`"The spikes were in when your rockets went up, sir, and I left it at that."`, `"The spikes were in, sir, and the hammers still in our hands, when we saw the rockets."`) : t(`"Another five minutes would have done it, sir. I came down as you ordered, and the guns are as we found them."`, `"I'd got one spike out of the bag, sir, when I saw the rockets, and I've brought it back."`))
      : c.went === "cut" ? t(`"The spikes are in, sir, and that's all. The powder was half laid when the soldiers came, and I'd time to do no more than kick it about."`, `"It wanted forty minutes, sir, and they gave us twenty. The guns are spiked, and the magazine is as full as it was."`)
      : c.state === "spiked" ? t(`"The spikes are in, sir, and broken off short. They'll be a day drilling them out."`, `"Every gun in it is spiked, sir, and we've brought away the rammers."`)
      : c.state === "destroyed" ? t(`"The guns are burst, sir, and you'll have seen the rest of it for yourself."`, `"They're burst, sir, and the place is open to the sky. I don't hear very well just now, sir, if you were speaking."`)
      : c.went === "beaten" && p.then === "signal" ? t(`"I was glad of the rockets, sir. They saved me from having to decide it."`, `"We were half-way down when you called us, sir."`)
      : c.went === "beaten" && p.then === "more" ? t(`"Your twenty met us on the way down, sir, and were of some use in carrying."`, `"The twenty came up just in time to help us down again, sir."`) : null;
    /** The jetty: how they were met there by a man who kept his word; and, if he did not and they landed elsewhere, where some of those had come from who fought them. */
    const met = J && !sold ? t(`"He was there, sir, and took our rope himself, and nobody got a wet foot."`, `"We walked up that jetty like passengers, sir. The man shook hands with every one of us."`)
      : sold && !J && c.went !== "lost" && (c.fought || c.chased) ? t(`"There were soldiers down at the jetty, sir, and they came along to us when they heard it."`, `"Some of those who fired on us had come up from the jetty, sir. They'd been put there to wait for us, I think."`) : null;
    /** What came of the thing that he did himself, where nothing has been said of it yet. */
    const aid = did === "mistook" ? t(`"Your twenty came up behind us in the dark, sir, and for a minute we took each other for Frenchmen."`, `"I'm sorry to say that the twenty fired on us, sir. Somebody had lost his white rag."`)
      : did === "held" ? t(`"There was a company upon our heels, sir, until your twenty stood up on each side of the path and fired into it. After that we walked."`, `"Whoever was coming down behind us, sir, met your twenty first, and went back."`)
      : did === "covered" ? t(`"Your twenty came down last of all, sir, walking backwards and firing. We'd have been worse off without them."`, `"We took turns with your twenty, sir, the one half firing while the other half ran."`)
      : did === "late" ? t(`"As for your twenty, sir, they met us coming away from it, and I gave them the lanterns to carry."`, `"It was all over when your twenty came up, sir, and they've not forgiven us."`)
      : did === "woke" && c.went !== "beaten" ? t(`"It was your light that had them out of bed, sir, I think. The sentry was pointing at it."`, `"We'd have found it without the light, sir, and I'm afraid that it woke them."`)
      : did === "idle" ? t(`"We saw your light, sir, but we'd found the place by then."`, `"I was glad of your light coming home, sir. We'd not needed it to get there."`)
      : did === "strayed" ? t(`"Then your rockets went up, sir, and I was never so glad to be told where the sea was."`, `"Your rockets were the first thing that we had recognised all night, sir, and we walked towards them."`) : null;
    const fell = lostAshoreBy(n, p, c, marines), whose = marinesWords(fell).replace(/\.$/, ""), beside = theirs ? (helped ? null : c.went === "beaten" ? t(`"${n.unled ? "The Bretons were the last to come away from it, sir, and they were" : `${K} was the last to come away from it, sir, and he was`} walking."`, `"${n.unled ? "The Bretons would have stayed there, sir, if I had let them" : `${K} would have stayed there, sir, if I had let him`}."`)
      : c.fought ? t(`"${People} went over that ditch in front of us, sir, and I could not have stopped them."`, n.unled ? `"It was one of the Bretons who had the gate, sir, and I can't get them to tell me which."` : `"It was ${K} who had the gate, sir, and he has asked me not to speak of it."`)
      : t(`"${People} did not say a word from the boats to the wall, sir."`, n.unled ? `"The Bretons have brought away their flag, sir, and they don't know whom to give it to."` : `"${K} has brought away their flag, sir."`)) : marines - goneOf(fell.marines) < 2 ? null : c.went === "lost" ? t(`"The ${sergeant} has asked me whether we always do it like this, sir."`, `"The marines kept step through every one of those lanes, sir. I don't know how."`)
      : c.went === "beaten" ? t(`"The ${sergeant}'s marines were the last to come away from it, sir."`, `"Sir Edmund's ${sergeant} would not come away, sir, until I had told him twice."`)
      : c.fought ? t(`"Sir Edmund's marines went over that ditch as if it had been a parade, sir."`, `"The ${sergeant}'s marines were the first of us inside, sir, and I'd like Sir Edmund to hear of it."`)
      : t(`"The ${sergeant} had the garrison drawn up in two ranks, sir, and found fault with their buttons."`, `"I left the ${sergeant}'s marines at the gate, sir, and nobody came near it."`);
    /** The launch's carronade, upon those who followed them down. */
    const gunned = c.fired === "carronade" ? t(`"They were close behind us, sir, until the launch fired, and after that they kept to the top of the ${J ? "road" : "beach"}."`, `"I was glad of the gun in the launch, sir. They lay down behind ${J ? "a wall" : "the bank"} when it fired, and that let the last of us get in."`) : null;
    const off = c.boat && p.gun ? t(`"One of the boats was hard on the sand when we came down to them, sir. She's there still."`, `"They were on our heels, sir, and we had to leave one of the boats where the tide had left her."`)
      : c.boat ? t(`"The boats were dry when we came to them, sir, with half a company behind us, and two men can't shift a launch. We got two of them down to the water, and left the third."`, `"They were on our heels, sir, and one of the boats was hard on the sand. She's there still."`)
      : c.chased && c.went !== "lost" ? (p.stay === "many" && J ? t(`"They followed us down, sir, but ${two} had the oars out, and his ten men lying behind the wall of the jetty with their muskets, and nobody cared to come out along the stones."`, `"${Two} held the end of the jetty for us, sir, until the last man was in. I'd like that to be written down."`)
        : p.stay === "many" ? t(`"They followed us down, sir, but ${two} had the boats afloat, and his ten men lying in the weed with their muskets, and nobody cared to come any nearer than that."`, `"${Two} kept them off the beach for us, sir, until the last man was in. I'd like that to be written down."`) : did === "covered" || gunned ? null : t(`"They were on the ${J ? "jetty" : "beach"} as soon as we were, sir, and we went into the boats head first."`, p.then === "more" ? `"They came down after us, sir, and ${theirs ? "every one" : "all seventy"} of us wanted to be in the same boat."` : `"There was nobody to cover us at the boats, sir, and we had to turn round and do it for ourselves."`))
      : dries && c.went !== "lost" && p.stay === "few" && waterOff(n, p) === "aground" ? t(`"We had to carry the boats to the sea, sir, the whole quarter of a mile."`, `"We walked the boats down to the water, sir. It's farther than it looks."`) : null;
    const missing = c.missing ? t(`"${cap(many(c.missing))} had not come down when we put off, sir, and I couldn't wait for them."`, `"There are ${numberWords(c.missing)} left ashore, sir. We went back up the beach and called."`) : null;
    const hurt = c.leader === "wounded" ? c.wounded - 1 : c.wounded, killed = dead ? c.killed - 1 : c.killed, besides = c.leader ? " besides" : "";
    const cost = theirs ? `"${costApart(fell, again % 2, c.leader, r)}"` : hurt || killed ? t(`"The surgeon has ${hurt ? `${numberWords(hurt)} of them` : "nobody"} below${besides && hurt ? besides : ""}, sir${killed ? `, and ${numberWords(killed)} ${killed === 1 ? "is" : "are"} dead` : ""}."`, `"${[...(killed ? [`${numberWords(killed)} killed${besides}`] : []), ...(hurt ? [`${numberWords(hurt)} hurt${killed ? "" : besides}`] : [])].map((x, i) => (i ? x : cap(x))).join(", and ")}, sir, by my list."`)
      : c.leader ? (dead ? t(`"He's the only one, sir."`, `"The rest are whole, sir."`) : t(`"It's only me that they hit, sir."`, `"The others are whole, sir."`)) : c.missing ? t(`"The rest are whole, sir."`, `"All the others are aboard, sir."`) : p.then === "more" ? t(`"Everybody has come off, sir, my ${numberWords(landedIn(n, p) - 20)} and your twenty."`, `"${cap(numberWords(landedIn(n, p)))} of us, sir, and not a cut finger among us."`) : t(`"I took ${numberWords(landedIn(n, p))} on shore, sir, and I've brought ${numberWords(landedIn(n, p))} off."`, `"Nobody has so much as a cut finger, sir."`);
    const lies = theirs && killed ? deadOf(fell, c.went === "beaten", landedIn(n, p)) : undefined, others = dead ? "the others who were killed" : "the dead";
    const bodies = lies === "brought" ? t(`"We've brought off ${others}, sir, and laid them under a sail in the launch."`, `"We carried ${others} down with us, sir. ${n.unled ? "The Bretons" : K} would not hear of anything else, and nor would I."`) : lies ? t(`"We had to leave ${others} where they fell, sir."`, `"I couldn't bring off ${others}, sir. They were lying close under the wall."`) : null;
    const last = c.state === "destroyed" ? t(`"That will have rattled the windows at Saint-Brieuc, sir," says ${M}, who has not stopped looking at the glow.`, `"They'll want a new battery there, sir," says ${M}.`)
      : c.state === "spiked" ? t(`"They'll have a man there with a drill by dinner-time, sir," says ${M}, "but they'll have a company of foot there too, and that's a company which isn't at Erquy."`, `"It'll be firing again in a day or so, sir," says ${M}. "I'd not come this way tomorrow."`)
      : c.went === "beaten" ? t(`"It's still there, sir," says ${M}, with the glass to his eye, though he can have nothing to see.`, `"Well, they've been woken, sir, and that's something," says ${M}.`)
      : c.chased || c.fought ? t(`"They've seen us now, sir," says ${M}, "for whatever that was worth."`, `"They'll be talking of it at Saint-Brieuc by breakfast, sir," says ${M}.`)
      : c.went === "lost" ? t(`"I'll have a sketch made of those lanes, sir," says ${M}, "as far as anybody can remember them."`, p.then === "signal" ? `"They'll be asking one another at breakfast what the rockets were for, sir," says ${M}.` : `"Nobody on shore will ever know that we were there, sir," says ${M}. "I can't tell whether that's good or bad."`) : t(`"They'll be counting their guns over, sir, and wondering," says ${M}.`, `"There are other nights, sir," says ${M}.`);
    return [arrives, lit, entry, met, work, aid, beside, off, gunned, missing, cost, whose && `"${whose}, sir."`, bodies, last];
  }

  const book: Book = {
    id: "battery", title: `The battery at ${where}`, place: `The ${company.ship}'s cabin, ${date}`, enter: "Go below", leave: "Go below",
    opens: "battery-chart", with: "first-lieutenant", names: { captain: company.captain, ship: company.ship }, gallery: {}, facts: {}, trials: [{ words: `The night of ${date}`, facts: {} }],
    counts: { stop: { from: 0 }, beach: { from: 0 }, hour: { from: 0 }, ahead: { from: 0 }, look: { from: 0 }, gun: { from: 0 }, stay: { from: 0 }, work: { from: 0 }, then: { from: 0 } },
    first: "beach", moments, acts, goals: [],
    ends: [{ id: "cancelled", when: is("stop", 1), lines: [] }, { id: "settled", when: { count: "then", least: 1 }, lines: [] }, { id: "guarded", lines: [] }], after: [],
  };
  if (n.battery === "la-latte") book.title = "The guns of Fort-la-Latte"; else if (n.battery === "roselier") book.title = "The battery on the Pointe du Roselier";
  return { book: pruned(book), night: n, names: [one, two] };
}
