/** Scenario set-ups for the REPL and the demo. */
import { patrolLevel } from "./patrol-level.ts";
import { cliffLevel } from "./cliff-level.ts";
import { pilotsLevel } from "./pilots-level.ts";
import { pickupBayLevel } from "./pickup-bay-level.ts";
import { pickupWatchedLevel } from "./pickup-watched-level.ts";
import { falseLightsLevel } from "./false-lights-level.ts";
import { boardersLevel } from "./boarders-level.ts";
import { handToHandLevel } from "./hand-to-hand-level.ts";
import { picketLevel } from "./picket-level.ts";
import { calledOnDeckLevel } from "./called-on-deck-level.ts";
import { newsLevel } from "./news-level.ts";
import type { News } from "../exercise/news.ts";
import type { CoveNight } from "../exercise/career.ts";
import { BECALMED } from "../weather/beaufort.ts";
import { raidDescribed, raidLevel, type RaidDay } from "./raid-level.ts";
import { pilotageTrial } from "./pilotage-level.ts";
import { APOLLO } from "../ship/classes/apollo.ts";
import { createWorld, stepWorld, type World, ours } from "../orders/world.ts";
import { estimateWeatherliness, issueOrder } from "../orders/orders.ts";
import { createOfficers } from "../orders/officers.ts";
import { createTrial, TRIALS } from "../exercise/trials.ts";
import { createBoard } from "../exercise/board.ts";
import { LESSONS, lessonLevel } from "../learn/lessons.ts";
import { createFirstCommand, type SloopArmament } from "../exercise/first-command.ts";
import type { Progress } from "../exercise/progress.ts";
import { scheduleWindChange } from "../weather/wind.ts";
import { knots } from "../core/units.ts";
import { thickWeather } from "./thick-weather.ts";
import { landingLevel, landingNightOf, pickupLevel, pickupNightOf, type CoveDay, type LandingHour } from "./landing-level.ts";
import { anchorageLevel, type AnchorageDay, type AnchorageOptions } from "./anchorage-level.ts";
import { LOOK_HARBOURS, lookInLevel, type LookDay } from "./look-in-level.ts";
import { place } from "../coast/places.ts";
import { timeWords } from "../exercise/week-hours.ts";

/**
 * The milestone 1 demo: HMS Apollo hove to under topsails in a moderate breeze (force 4) from
 * the north-east, at eight bells in the morning watch.
 */
export function demo(seed = 1): World {
  const windKn = 13;
  const world = createWorld({
    cls: APOLLO, name: "Apollo", preset: "topsails", heading: 343, speedKn: 4,
    wind: { from: 45, kn: windKn }, seed,
    weatherliness: estimateWeatherliness(APOLLO, "plain sail", windKn),
  });
  issueOrder(world, { kind: "heave-to" });
  for (let i = 0; i < 1200 && ours(world).order; i++) stepWorld(world);
  world.t = 0;
  world.officers = createOfficers(world); // their clocks start with the game
  return world;
}

/**
 * The sail drill (docs/design/working-the-sails.md, R7): HMS Apollo full and by under all plain
 * sail in a moderate breeze (force 4) from the north, which holds for ten minutes and then rises
 * steadily to a near gale (force 7) over the next fifty, so every way of working the sails can be
 * tried in the winds it is meant for. The acceptance test clears the rise and sets each force.
 */
export function sailDrill(seed = 1): World {
  const windKn = 13;
  const world = createWorld({
    cls: APOLLO, name: "Apollo", preset: "all plain sail", heading: 62, speedKn: 5.5,
    wind: { from: 0, kn: windKn }, seed,
    weatherliness: estimateWeatherliness(APOLLO, "plain sail", windKn),
  });
  issueOrder(world, { kind: "full-and-by" });
  scheduleWindChange(world.wind, { at: 600, over: 3000, toSpeed: knots(31) });
  return world;
}

/** What a scenario may start from: working up reads the saved progress (and tests may skip par). */
const soldiersIn = (o?: ScenarioOptions): { soldiers?: number; herSoldiers?: number } => ({ ...(o?.soldiers ? { soldiers: o.soldiers } : {}), ...(o?.herSoldiers ? { herSoldiers: o.herSoldiers } : {}) });
export interface ScenarioOptions {
  /** The road home with the news, as it stands when the chart is laid before him again (news-flow.ts). */
  news?: News;
  progress?: Progress; par?: boolean; part?: number; night?: number; hour?: LandingHour; marines?: number;
  /** The royalist soldiers aboard for the raid (the-royalists.md, R4). */
  royalists?: number;
  /** Soldiers aboard in a fight, ours and theirs (boarding-while-fighting.md, B8). */
  soldiers?: number; herSoldiers?: number;
  /** What the career brings to the cove (T225). */
  cove?: CoveNight;
  /** The anchorage as a day of the week: the blow from the week's draw, and whether the stranger comes in. */
  blow?: AnchorageOptions["blow"]; stranger?: boolean;
  /** The raid as the career's day (J6, finding 4). */
  raid?: RaidDay;
  /** The pickup as the career's day (J6). */
  pickup?: CoveDay;
  /** The anchorage as the career's day (J6): her name and the week's day. */
  anchorage?: AnchorageDay;
  /** A harbour looked into as the week has it (T312). */
  look?: LookDay;
  /** The first command's sloop with her 24-pounder carronades (T99): the measures only, as yet. */
  armament?: SloopArmament;
}

/**
 * What kind of level a scenario is, for the level menu (cli/levels.ts): free sailing has no
 * objective; a trial is completed when accomplished; working up when the Admiralty has written.
 */
export type ScenarioKind = "sailing" | "trial" | "working-up" | "career" | "lesson";

export interface Scenario {
  /** Its name in the level menu. */
  title: string;
  kind: ScenarioKind;
  /** Played only from the career, and left out of the level menu (the pickup), so that no level's number moves. */
  hidden?: true;
  describe: string;
  /** Its opening as the world it made has it, where that differs from `describe` (the raid as the career's day, J6). */
  describeWorld?: (world: World) => string;
  create: (seed?: number, opts?: ScenarioOptions) => World;
}

/** What a level played by name says of itself while it is being built; not said to a captain who comes to it in his career. */
export const BEING_BUILT = "\n(This level is still being built, and is in no menu and no career.)";

/** A look into each harbour of the bay (the-captain-aloft.md): `look-in` is Bréhat's, and `look-in-binic` and the rest the others'. By name only. */
const LOOKS_IN: Record<string, Scenario> = Object.fromEntries(LOOK_HARBOURS.map((h): [string, Scenario] => [h === "brehat" ? "look-in" : `look-in-${h}`, {
  title: `A look into ${place(h).name}, by the captain himself (being built)`,
  kind: "sailing",
  hidden: true,
  describe: `A look into ${place(h).name}.\n`
    + `HMS Pelican, 18, brig-sloop, hove to off ${place(h).name}, the 2nd of December 1796, at ten in the forenoon, and out of the reach of the guns there. You are to see what lies in it. There is more to be seen over the land from the masthead than from the deck: say "go aloft", or press F7 on the page, and hold the glass upon each thing ashore to make out what it is. "Come down" when you have seen enough.`,
  describeWorld: (w) => { const s = LOOKS_IN[h === "brehat" ? "look-in" : `look-in-${h}`]!, d = new Date(w.epoch! + 1000 * w.t), date = d.getUTCDate(); return s.describe.replace("HMS Pelican", `HMS ${ours(w).ship.name}`).replace("the 2nd of December 1796, at ten in the forenoon", `the ${date}${date % 10 === 1 && date !== 11 ? "st" : date % 10 === 2 && date !== 12 ? "nd" : date % 10 === 3 && date !== 13 ? "rd" : "th"} of ${d.getUTCMonth() === 10 ? "November" : "December"} 1796, at ${timeWords(8 + w.t / 3600)}`); },
  create: (seed?: number, o?: ScenarioOptions) => lookInLevel(h, seed ?? 1, o?.look),
}]));

export const SCENARIOS: Record<string, Scenario> = {
  demo: {
    title: "The demo: hove to under topsails",
    kind: "sailing",
    describe: "HMS Apollo, 36, hove to under topsails. Wind north-east, a moderate breeze.",
    create: demo,
  },
  "sail-drill": {
    title: "The sail drill: a breeze rising to a near gale",
    kind: "sailing",
    describe: "The sail drill: HMS Apollo full and by under all plain sail, wind north, a moderate breeze rising to a near gale within the hour.\nSpill and fill the sails, clew up, set and furl them by name, let fly, and see what the canvas will bear. Type help sails for the orders.",
    create: sailDrill,
  },
  "thick-weather": {
    title: "Thick weather: fog about, and a strange sail",
    kind: "sailing",
    describe: "Thick weather: HMS Apollo under topsails off the Start, on a clear day with fog banks drifting down on a moderate breeze from the north. No. 1 buoy lies on the larboard bow and No. 2 beyond it.\nMake for the buoys, and keep a lookout: what the masthead sees, the deck may not. A level for the captain's view; there is no judging.",
    create: thickWeather,
  },
  landing: {
    title: "The landing: passengers put ashore by night, 1796",
    kind: "sailing",
    describe: "The landing.\n"
      + "HMS Pelican, 18, brig-sloop, hove to off the coast at four in the evening, the sun about to set. Four passengers "
      + "are aboard, to be landed unseen before first light; their friends will show a light on the shore. help service "
      + "says all of it in plain words, and what you may ask your officers.",
    describeWorld: (w) => w.sky?.dark || w.t > 12 * 3600 ? SCENARIOS.landing!.describe.replace("at four in the evening, the sun about to set", "at eleven at night, for the middle watch; you showed your friends one light at eight, and they are waiting for your boat") : SCENARIOS.landing!.describe,
    create: (seed?: number, o?: ScenarioOptions) => landingLevel(seed ?? 1, landingNightOf(o?.night), o?.hour, o?.cove),
  },
  // The pickup (mission-2-joined.md, J5): played from the career's mission 2, and not in the level menu.
  pickup: {
    title: "The pickup: the passengers taken off by night, 1796",
    kind: "sailing",
    hidden: true,
    describe: "The pickup.\n"
      + "HMS Pelican, 18, brig-sloop, hove to off the coast at four in the evening, the 6th of December, a day before the half moon. "
      + "The passengers are ashore, to be taken off before first light; they will show a light. help service says "
      + "all of it in plain words, and what you may ask your officers.",
    // The night it is, of the four (T170), and by its moon.
    describeWorld: (w) => { const d = new Date(w.epoch!).getUTCDate(); return d === 6 ? SCENARIOS.pickup!.describe : SCENARIOS.pickup!.describe.replace("the 6th of December, a day before the half moon", `the ${d}th of December, ${d === 7 ? "the night of the half moon" : "the moon past her half"}`); },
    create: (seed?: number, o?: ScenarioOptions) => pickupLevel(seed ?? 1, pickupNightOf(o?.night), o?.pickup, o?.cove),
  },
  // The landing with a patrol lugger about (the-patrol-lugger.md): a prototype, started by name, so that no level's number moves.
  "landing-patrol": {
    title: "The landing with a patrol about: the ship's own night while her boat is in",
    kind: "sailing",
    hidden: true,
    describe: "The landing, with a patrol about.\n"
      + "HMS Pelican, 18, brig-sloop, hove to three miles off the shore at half past five in the evening, the 29th of November, no moon, the light going; darkened, "
      + "the passengers aboard. An armed lugger keeps this shore by night. Choose where the ship is to lie, land them, and be there, unseen, when the boat comes off. "
      + "help patrol for the lugger and the lights.",
    create: (seed?: number) => patrolLevel(seed ?? 1),
  },
  // The ship herself taken into the cove by a pilot's marks (the-pilots-channel.md): a level by name, in no menu and no career.
  "pilots-channel": {
    title: "The pilot's channel: the ship taken in over the sands by marks (being built)",
    kind: "sailing",
    hidden: true,
    describe: "The pilot's channel.\n"
      + "HMS Pelican, 18, brig-sloop, under plain sail off a bay whose head is all sand, at twenty minutes to three in the afternoon, the 28th of November; close-hauled to the north-west in a light breeze from west by south, the flood making against her, two hours of light left. "
      + "The passengers and a Jersey pilot are aboard. Take her in by his marks, land them, bring off what soldiers you can, and have her out before the ebb. There is no other night for it. orders has his directions. "
      + "The clock stands until you let it run: first work out on the chart the entry, the line in and the pool." + BEING_BUILT,
    create: (seed?: number) => pilotsLevel(seed ?? 1),
  },
  // The pickup in the pilot's bay (the-pilots-channel.md, "The pickup in the same bay"): by name, until the channel is joined to the career.
  "pickup-bay": {
    title: "The pickup in the pilot's bay: the four fetched off by the cutter",
    kind: "sailing",
    hidden: true,
    describe: "The pickup in the pilot's bay.\n"
      + "HMS Pelican, 18, brig-sloop, hove to after dark three miles off the bay of the pilot's channel, the 6th of December 1796. The four you landed are ashore, "
      + "and will show a light when there is water for a boat. The ship stays outside the sands: send the cutter in for them. orders has the tide. "
      + "help service says all of it in plain words.",
    describeWorld: (w) => SCENARIOS["pickup-bay"]!.describe.replace("the 6th", `the ${new Date(w.epoch!).getUTCDate()}th`).replace("The four", w.shoreParties![0]!.count === 3 ? "Three of the four" : "The four"),
    create: (seed?: number, o?: ScenarioOptions) => pickupBayLevel(seed ?? 1, pickupNightOf(o?.night), o?.pickup, o?.cove, o?.royalists),
  },
  // Lanterns on the cliff path while the boat is on the sand (the-cliff-path.md): a prototype, started by name.
  "cliff-path": {
    title: "Lanterns on the cliff path: the captain's part while the boat is on the sand (a prototype)",
    kind: "sailing",
    hidden: true,
    describe: "Lanterns on the cliff path: a prototype, in no menu and no career.\n"
      + "HMS Pelican, 18, brig-sloop, at an anchor a mile off the cove at seven in the evening, the 29th of November, no moon; darkened, the passengers aboard. "
      + "Land them; and while the boat is on the sand, watch the cliff, and leave her, call her off, or draw them away. help cliff for the signals.",
    create: (seed?: number) => cliffLevel(seed ?? 1),
  },
  // The pickup on a coast the week has roused (the-pickup-watched.md): a prototype, started by name; --attention sets Erquy's alarm.
  "pickup-watched": {
    title: "The pickup with the coast awake (a prototype)",
    kind: "sailing",
    hidden: true,
    describe: "The pickup with the coast awake: a prototype, in no menu and no career.\n"
      + "HMS Pelican, 18, brig-sloop, at an anchor a mile off the cove at a quarter to eight in the evening, the 6th of December, the moon near the half and setting before eleven; darkened. "
      + "The four you landed are hidden at the cove. Fetch them off before first light. help cliff for the signals.",
    create: (seed?: number, opts?: ScenarioOptions) => pickupWatchedLevel(seed ?? 1, opts?.pickup),
  },
  // Their night signals counterfeited (the-false-lights.md): a prototype for the third mission, started by name, in no menu and no career.
  "false-lights": {
    title: "The false lights: a French fleet led astray by night (a prototype)",
    kind: "sailing",
    hidden: true,
    describe: "The false lights: a prototype, in no menu and no career.\n"
      + "HMS Pelican, 18, brig-sloop, at six in the evening, the 16th of December 1796, dark, at quarters, on the weather quarter of a French fleet "
      + "standing out before an easterly wind. Learn their night signals by what the ships do, and make them back.",
    create: (seed?: number) => falseLightsLevel(seed ?? 1),
  },
  // A ship boarded that still fights (boarding-while-fighting.md, B1): a prototype, started by name, in no menu and no career.
  boarders: {
    title: "Boarders: a French brig fast alongside (a prototype)",
    kind: "sailing",
    hidden: true,
    describe: "Boarders: a prototype, in no menu and no career.\n"
      + "HMS Pelican, 18, brig-sloop, the 3rd of October 1796, half past ten in the forenoon, twelve miles north of the Isle of Batz. The French brig Hermine is fast alongside, after twenty minutes' firing. "
      + "Her people are still at their guns, not four yards away, and you can hear them being told what to do. Mr Lisle has his sword out and is trying to look as if he had only just thought of it.",
    create: (seed?: number, o?: ScenarioOptions) => boardersLevel(seed ?? 1, soldiersIn(o)),
  },
  // The other way about: she boards us (B2). `npm start boarders -- --repel`, by which name it is asked for (args.ts).
  "boarders-repel": {
    title: "Boarders: a French brig comes to board you (a prototype)",
    kind: "sailing",
    hidden: true,
    describe: "Boarders repelled: a prototype, in no menu and no career.\n"
      + "HMS Pelican, 18, brig-sloop, the 3rd of October 1796, half past ten in the forenoon, twelve miles north of the Isle of Batz. The French brig Hermine has fired into you for twenty minutes and is no longer firing much. "
      + "She has put her helm over, and more people are walking about on her forecastle than she needs there.",
    create: (seed?: number, o?: ScenarioOptions) => boardersLevel(seed ?? 1, { repel: true, ...soldiersIn(o) }),
  },
  // An open-sea fight in which either ship may be laid aboard (boarding-while-fighting.md, B6): a prototype, started by name, in no menu and no career.
  "hand-to-hand": {
    title: "Hand to hand: a French brig of your own size in the open sea (a prototype)",
    kind: "sailing",
    hidden: true,
    describe: "Hand to hand: a prototype, in no menu and no career.\n"
      + "HMS Pelican, 18, brig-sloop, the 3rd of October 1796, half past nine in the forenoon, twelve miles north of the Isle of Batz. The French brig Hermine is half a mile to leeward under her topsails, with her ports open. "
      + "She has not made sail and she has not hauled her wind. Mr Ashby has looked at her twice through the glass, and says that she seems to be waiting for you to begin.",
    create: (seed?: number, o?: ScenarioOptions) => handToHandLevel(seed ?? 1, soldiersIn(o)),
  },
  // The corvette that ran ahead of her fleet (level-3-the-fight.md): level 3's fight by itself, a prototype, started by name, in no menu and no career.
  picket: {
    title: "The picket: a French corvette at daybreak, west of Ushant (a prototype)",
    kind: "sailing",
    hidden: true,
    describe: "The picket: a prototype, in no menu and no career.\n"
      + "HMS Pelican, 18, brig-sloop, twelve leagues west of Ushant, the 17th of December 1796, twenty past seven in the morning and the sun not up. You have been a night at the rendezvous with letters for an admiral who "
      + "is not there, and have M. de Kergoat and his soldiers aboard, who are to go to Plymouth. Mr Ashby has sent a man to the masthead to look round as soon as there is anything to be seen.",
    create: (seed?: number, o?: ScenarioOptions) => picketLevel(seed ?? 1, { ...(o?.soldiers !== undefined ? { soldiers: o.soldiers } : {}), ...(o?.herSoldiers ? { herSoldiers: o.herSoldiers } : {}) }),
  },
  // A meeting at sea in the middle of mission 2's week (called-on-deck.md): a prototype, started by name, in no menu and no career.
  "called-on-deck": {
    title: "Called on deck: three French vessels come out (a prototype)",
    kind: "sailing",
    hidden: true,
    describe: "Called on deck: a prototype, in no menu and no career.\n"
      + "HMS Pelican, 18, brig-sloop, off Binic, the 4th of December 1796, eleven in the forenoon. You have been an hour below with the purser's accounts, while Mr Ashby takes her in to count "
      + "the masts at Binic, when a midshipman comes down to say that there are three vessels standing out from under the battery there, and that Mr Ashby would be glad of you on deck. They are a gun-brig, "
      + "a lugger with ports in her side, and a chasse-marée, all with French colours up; and it is the first time in five days that anything on this coast has come out to look at you. In two nights more you "
      + "must be off the cove to take off your passengers, and whatever you do now, you must do it with that before you.",
    create: (seed?: number) => calledOnDeckLevel(seed ?? 1),
  },
  ...LOOKS_IN,
  // Level 3 as one piece (level-three.ts): the picket's morning, and then the road home. A prototype, started by name, in no menu and no career.
  "level-three": {
    title: "Level three: a French corvette at daybreak, and what comes of it (a prototype)",
    kind: "sailing",
    hidden: true,
    describe: "Level three: a prototype, in no menu and no career.\n"
      + "HMS Pelican, 18, brig-sloop, twelve leagues west of Ushant, the 17th of December 1796, five past seven in the morning and the sun not up. You have been a night at the rendezvous with letters for an admiral who "
      + "is not there, and have M. de Kergoat and his soldiers aboard, who are to go to Plymouth. Mr Ashby has sent a man to the masthead to look round as soon as there is anything to be seen.",
    create: (seed?: number, o?: ScenarioOptions) => picketLevel(seed ?? 1, { ...(o?.soldiers !== undefined ? { soldiers: o.soldiers } : {}), ...(o?.herSoldiers ? { herSoldiers: o.herSoldiers } : {}) }),
  },
  // The road home with the news of the Brest fleet (level-3-the-news.md): a prototype, started by name, in no menu and no career.
  "the-news": {
    title: "The news: the Brest fleet is at sea, and nobody knows it but you (a prototype)",
    kind: "sailing",
    hidden: true,
    describe: "The news: a prototype, in no menu and no career.\n"
      + "HMS Pelican, 18, brig-sloop, December 1796. You are below at the chart.",
    create: (seed?: number, o?: ScenarioOptions) => newsLevel(seed ?? 1, o?.news ? { news: o.news } : {}),
  },
  anchorage: {
    title: "The anchorage: to an anchor in a cove, and a gale",
    kind: "sailing",
    describe: "The anchorage.\n"
      + "HMS Pelican, 18, brig-sloop, standing in under topsails toward a sandy cove between rocky points, a moderate westerly, "
      + "her cables not bent. Bring her to an anchor and keep her there: help anchor for the orders.",
    describeWorld: (w) => SCENARIOS.anchorage!.describe.replace("HMS Pelican", `HMS ${ours(w).ship.name}`),
    create: (seed?: number, opts: ScenarioOptions = {}) => anchorageLevel(seed ?? 1, { ...(opts.blow ? { blow: opts.blow } : {}), ...(opts.stranger === false ? { stranger: false } : {}), ...(opts.anchorage ?? {}) }),
  },
  raid: {
    title: "The raid: Erquy's battery, by day, 1796",
    kind: "sailing",
    describe: "The raid.\n"
      + "HMS Albatross, 18, brig-sloop, hove to four miles north of the Cap d'Erquy at one in the afternoon, 17 March 1796. "
      + "The first lieutenant has the intelligence: two batteries on the heights of the cape, three 24-pounders between them "
      + "and a furnace for heating shot; a gun on the point at the entrance with no works round it; troops in the village. "
      + "Take the battery on the cape: help batteries for its guns and for storming it.",
    describeWorld: (w) => raidDescribed(w, SCENARIOS.raid!.describe, "17 March 1796"),
    create: (seed?: number, o?: ScenarioOptions) => raidLevel(seed ?? 1, { ...(o?.marines ? { marines: o.marines } : {}), ...(o?.royalists ? { royalists: o.royalists } : {}), ...(o?.raid ?? {}) }),
  },
  "raid-night": {
    title: "The raid by night: Erquy's battery in the dark of the moon, 1796",
    kind: "sailing",
    describe: "The raid by night.\n"
      + "HMS Albatross, 18, brig-sloop, hove to four miles north of the Cap d'Erquy at six in the evening, 29 November 1796, "
      + "the dark of the moon. There are two batteries on the heights of the cape, a gun on the point below them and troops in the village. Take the "
      + "battery on the cape: help batteries for storming it, help night for darkening ship.",
    describeWorld: (w) => raidDescribed(w, SCENARIOS["raid-night"]!.describe, "29 November 1796, the dark of the moon"),
    create: (seed?: number, o?: ScenarioOptions) => raidLevel(seed ?? 1, { night: true, ...(o?.marines ? { marines: o.marines } : {}), ...(o?.royalists ? { royalists: o.royalists } : {}), ...(o?.raid ?? {}) }),
  },
  // The pilotage trial (the-coast.md, CS12): on the Breton coast, not off Plymouth.
  pilotage: {
    title: "Pilotage: into Erquy roads on a falling tide, 1796",
    kind: "trial",
    describe: "Pilotage.\n"
      + "HMS Albatross, 18, brig-sloop, seven kilometres north of the Cap d'Erquy at eight in the morning, 7 May 1796, two hours "
      + "after high water at springs; low water at about a quarter past twelve. A rocky plateau lies between her and the cape, "
      + "covered now and drying as the tide falls. Bring her to an anchor in Erquy roads, south-west of the cape, where she will "
      + "lie afloat at low water: help pilotage for the trial, help lead for the lead and the tide.",
    create: (seed?: number, opts: ScenarioOptions = {}) => pilotageTrial(seed ?? 1, opts.par === false ? { par: false } : {}),
  },
  "working-up": {
    title: "Working up: every exercise on one board",
    kind: "working-up",
    describe: "Working up: every sea trial laid out as a station on one sea off Plymouth, to be sailed in the order you choose.\nHMS Apollo under topsails by the rendezvous. Your orders follow; type board for the exercises and where they lie, begin <exercise> to take one, abandon to give it up.",
    create: (seed?: number, opts: ScenarioOptions = {}) => createBoard(seed ?? 1, opts),
  },
  "first-command": {
    title: "The first command: a sloop and a scattered convoy, 1796",
    kind: "career",
    describe: "The first command.\n"
      + "HMS Pelican, 18, brig-sloop, steering north in light airs at daybreak. The fog is breaking up: a sail three miles to the north-east, "
      + "and more beyond, each a stranger until she is made out. Ask what you make of her (what do you make of her?); help first-command for how the French "
      + "judge you, help colours for the ruse; status for the prizes and the daylight left. The day ends when the fog comes down, "
      + "or when the escorts have struck and the convoy is taken or gone; once both escorts have struck you may make for port.",
    // Played in a flat calm (--calm), the opening says so.
    describeWorld: (w) => w.wind.meanSpeed < BECALMED ? SCENARIOS["first-command"]!.describe.replace("in light airs", "in a flat calm") : SCENARIOS["first-command"]!.describe,
    create: (seed?: number, opts: ScenarioOptions = {}) => createFirstCommand(seed ?? 1, opts.armament ? { armament: opts.armament } : {}),
  },
  // The lessons (learning-the-ropes.md): in the players' menu, and by name; in no other menu, so that no level's number moves.
  ...Object.fromEntries(LESSONS.map((l): [string, Scenario] => [lessonLevel(l.id), {
    title: l.title, kind: "lesson", hidden: true, describe: l.opening.join("\n\n"), create: (seed?: number) => l.create(seed ?? 1),
  }])),
  // Sea trials (src/exercise/trials.ts): off Plymouth, wind north-east force 4.
  ...Object.fromEntries(Object.entries(TRIALS).map(([name, t]): [string, Scenario] => [name, {
    title: t.title,
    kind: "trial",
    describe: `Sea trials: ${t.title}. ${t.describe}\nHMS Apollo ${t.layout().hoveTo ? "hove to under topsails, by the mark boat" : t.layout().exercise.kind === "mark" ? "under topsails, a mile and a half from the mark" : "under topsails, three cables short of the start"}. Your orders follow; type orders to read them again, course for the legs, marks for bearings.`,
    create: (seed?: number, opts: ScenarioOptions = {}) => createTrial(name, seed ?? 1, opts.par === false ? { par: false } : {}),
  }])),
};
