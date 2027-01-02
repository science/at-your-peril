/**
 * Text presentation: the status line, ship's time by the bells, the period calls and the
 * officers' reports for events, and progress reports while time is compressed.
 * Template variants are chosen from the game time, never from the simulation's RNG, so the
 * presentation cannot change what happens.
 */
import { homeAsk, leftWords } from "./going-home.ts";
import { gunsWait } from "../orders/boarding.ts";
import * as Maths from "../core/maths.ts";
import { beachTold } from "./wounded-words.ts";
import { ASKS_IN_SHORT, STILL_ASKS } from "./kergoat-words.ts";
import { mayMeanUp } from "../orders/round-up.ts";
import { sternBankWords, tideLostWords, timeToWeighWords } from "./sand-words.ts";
import { gunOpensWords, shutInWords } from "./shut-in-words.ts";
import { channelStage, marksSeen, sailsSet, sweepsServe } from "../orders/channel.ts";
import { yardsOff } from "../orders/channel-lead.ts";
import { yardsSaid, jollyWords, lightsOn, setWords, theyAre } from "./channel-words.ts";
import { patrolWords } from "./patrol-words.ts";
import { boardingWords } from "./boarding-words.ts";
import { sortieWords } from "./sortie-words.ts";
import { picketWords } from "./picket-words.ts";
import { besides } from "./lying-to.ts";
import { cliffEndWords, cliffReport, cliffWords } from "./cliff-words.ts";
import { fleetNightWords } from "./fleet-night-words.ts";
import { orderedDistanceWords } from "../orders/bearing-words.ts";
import { PILOTS_MATTERS } from "../orders/findings.ts";
import { standsOffFor } from "../orders/channel-way.ts";
import { holdingWords, pilotFixWords, pilotSetWords, pilotWords } from "./pilot-words.ts";
import { rateWords, setTowards } from "../orders/tide-set.ts";
import { masterTides } from "../orders/pilotage.ts";
import { afloatWords, crewDownWords, crewUpWords } from "./dry-boat-words.ts";
import { boatDownWords, drawnWords } from "../orders/one-job.ts";
import { shotAwayWords, toQuartersWords, type SweepsOrder } from "../orders/sweeps.ts";
import { RAIDERS_NAME } from "../orders/raid-ashore.ts";
import { boatDistanceWords } from "../orders/boat-officer.ts";
import { ferryWords } from "./service-answers.ts";
import { aboutWords, numberWords, possessive, withinWords } from "../core/words.ts";
import { partyMen, partyOf } from "../orders/parties.ts";
import { mastWork } from "../orders/work.ts";
import { yawDoneWords } from "../orders/yaw.ts";
import { SMALL_HEEL } from "../orders/gun-reports.ts";
import { nameOfSails, sailWorkWords, type SailWork } from "../ship/groups.ts";
import { stormName } from "../ship/storm.ts";
import type { SalvoFall } from "../orders/guns.ts";
import { GUN_KINDS, SHOT_NAMES, type ShotKind } from "../ship/guns.ts";
import { byEye, distanceWords } from "../core/distance.ts";
import { aboutTimeWords, START_HOUR } from "../core/clock.ts";
import { allowedWords } from "../exercise/orders.ts";
import { stationOf, trialInHand } from "../exercise/board.ts";
import { postOf, stationOf as captainsPlace } from "../orders/cabin.ts";
import { lookoutTells, wantedOnDeck } from "./aloft-words.ts";
import { lookoutPoints } from "./look-words.ts";
import { exerciseObjects, type Exercise } from "../exercise/exercise.ts";
import { rangeWords } from "../core/distance.ts";
import { compassName, compassWords, courseName, courseWords, describeRelative, headName, norm180, POINT } from "../core/angles.ts";
import { beaufortName } from "../weather/beaufort.ts";
import { unseenWords, type Unseen } from "../orders/lanterns.ts";
import { UNSURE_AT_MARK } from "../orders/waypoints.ts";
import type { GameEvent, Vessel, World } from "../orders/world.ts";
import { CREDITABLE, type LeadMeasures } from "../exercise/result.ts";
import { boatGunsWords, raidReportWords, raidTripWords } from "./raid-words.ts";
import { runDone } from "./keep-on-words.ts";
import { readyWords, rowedDone } from "./sweeps-words.ts";
import { fallingOffWords, sandOr, headTurnedWords, helmDownWords, letGoWords, roundedUpWords, sailAtAnchorWords } from "./coming-to-words.ts";
import { AGROUND, AT_ANCHOR, cablesWords, countWords, courseOrdered, describeOrder, hoursWords, fallVerdict, knotsWords, minutesWords, sectionName, stationWords, trainWay, type CaptainView } from "./view.ts";
import { trackedVessel } from "../orders/tracked.ts";
import type { StationAt } from "../crew/station.ts";
import { COURSES } from "../crew/manoeuvres.ts";
import { CABLE, NAUTICAL_MILE, toKnots } from "../core/units.ts";
import type { OrderSpec } from "../orders/types.ts";
import type { ShipClass } from "../ship/types.ts";
import type { Con } from "../orders/con.ts";
import type { LastSignal } from "../orders/midshipman.ts";
import { handsWords, underWayAim } from "./con.ts";
import type { FindingKind, Inquiry, OfficerRole, PointOfSail } from "../orders/officers.ts";
import { isSet, presetSet, resolvePreset, sailName as nameOfSail, spankerName } from "../ship/ship.ts";
import { ROLE_OF } from "../orders/lieutenant.ts";
import { colours, nationOf } from "../orders/colours.ts";
import { frigateUpon } from "../orders/picket-friend.ts";
import { notYetOurs, takeOrder } from "./taking.ts";
import { ours } from "../orders/world.ts";
import { relativeBearing } from "../core/relative.ts";
import { eventSpeaker, ROLE_NAMES, SPEAKER_NAMES, spoken, type Speaker } from "./speaker.ts";
import { FISH_BELOW, mastGrade, roughWords, surgeonWords, type Finding } from "../orders/damage.ts";
import type { MastSeen } from "../orders/seen.ts";
import { calledBefore, spokenName } from "../orders/known.ts";
import { billFor } from "../crew/quarter-bill.ts";
import { menOut } from "../orders/rulings.ts";
import type { HarmItem } from "../orders/solids.ts";
import { bendLeft, sparesBelow, sparesOf } from "../crew/bending.ts";
import { CARPENTER_S, menAtPumps, takeFromGunsAsk, wellDepth, wellTrend, wellWords, wouldLeaveWords } from "../orders/water.ts";
import { armingWords, besideDraught, fathomWords, leadCall, underKeelWords } from "../orders/lead.ts";
import { deepSoundingWords } from "../orders/deep-sea.ts";
import { rocky, bottomAt, depthAt, type Bottom } from "../coast/coast.ts";
import { anchorName, FATHOM, type AnchorId } from "../ship/ground-tackle.ts";

/** The water at low water, in whole fathoms, as the master says it after working the tide off the cast. */
function lowWords(n: number): string {
  const w = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][n];
  return n <= 0 ? "next to nothing" : `about ${w ?? String(n)}`;
}

/** Whole fathoms as the officers say them (T89, 24): "one fathom", "thirty-seven fathoms". */
const fathomsSaid = (n: number): string => `${countWords(n)} fathom${n === 1 ? "" : "s"}`;

/** The master, when a yard is ordered aback with the wind abaft the beam: what will not serve, and what would. */
export const NOTHING_ABACK = "Nothing will lie aback with the wind abaft the beam, sir: to check her way we must shorten sail, or come to the wind.";

const WATCHES: [number, number, string][] = [
  [0, 4, "middle watch"], [4, 8, "morning watch"], [8, 12, "forenoon watch"], [12, 16, "afternoon watch"],
  [16, 18, "first dog watch"], [18, 20, "last dog watch"], [20, 24, "first watch"],
];
const BELL_WORDS = ["", "one bell", "two bells", "three bells", "four bells", "five bells", "six bells", "seven bells", "eight bells"];

/** "09:30". */
export function clockTime(t: number): string {
  const minutes = Math.floor(t / 60) + START_HOUR * 60;
  return `${String(Math.floor(minutes / 60) % 24).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

/** "09:30, three bells in the forenoon watch". */
export function shipsTime(t: number): string {
  const minutes = Math.floor(t / 60) + START_HOUR * 60;
  const h = Math.floor(minutes / 60) % 24, min = minutes % 60;
  const clock = clockTime(t);
  const dayMin = h * 60 + min;
  let i = WATCHES.findIndex(([a, b]) => dayMin >= a * 60 && dayMin < b * 60);
  let bells = Math.floor((dayMin - WATCHES[i]![0] * 60) / 30);
  if (bells === 0) {
    i = (i + WATCHES.length - 1) % WATCHES.length; // the bell that ends the previous watch
    const [a, b] = WATCHES[i]!;
    bells = (b - a) * 2;
  }
  // The last dog watch strikes one, two, three, then eight.
  if (WATCHES[i]![2] === "last dog watch" && bells === 4) bells = 8;
  return `${clock}, ${BELL_WORDS[bells]} in the ${WATCHES[i]![2]}`;
}

export function statusLine(v: CaptainView): string {
  const parts = [
    shipsTime(v.t).split(",")[0]!,
    `${v.headingName} (${String(v.heading).padStart(3, "0")}°)`,
    `${v.speedKn.toFixed(1)} kn`,
    ...(Math.abs(v.speedKn) >= 0.5 ? [`leeway ${v.leewayDeg}°`] : []),
    `wind ${v.wind.dirName} force ${v.wind.force}, ${v.wind.relative}`,
    v.pointOfSail,
    v.sails,
    ...(v.sweeps ? [v.sweeps] : []),
    `heel ${v.heelDeg}°`,
    `sea ${v.sea}`,
  ];
  if (v.damage.length) parts.push(`lost: ${v.damage.join(", ")}`);
  const n = v.trial?.next;
  if (n) parts.push(`next: ${n.name}${n.side ? ` to ${n.side}` : ""}, ${n.bearingName} ${n.rangeCables} cables`);
  const m = v.trial?.mark;
  if (m) parts.push(`the mark: ${m.fired} fired, ${m.effective} effective, ${m.hits} on it`);
  return parts.join(" | ");
}

/** The words of command for each phase of a manoeuvre (period-language.md, note 12; the user's choices, 2026-12-04). */
const CALLS: Record<string, string> = {
  "ready about": "Hands about ship!",
  "helm's a-lee": "Helm's a-lee! Off tacks and sheets!",
  "mainsail haul": "Mainsail haul!",
  "let go and haul": "Let go and haul!",
  "pay off": "Back the head yards! Square the after yards! Let her pay off!",
  "box off": "Back the head yards! Brail up the spanker! Box her off!",
  "fill away": "Brace up the after yards! Sharp up all!",
  "box-haul": "Hard a-lee! Haul off all! Brace all aback!",
  "up helm": "Hands wear ship! Up helm!",
  "gybe": "Square the after yards!",
  "come to": "Bring her to!",
  "haul up the courses": "Clew up the courses!",
  "back the main topsail": "Back the main topsail!",
};

const pick = (t: number, variants: string[]) => variants[Math.floor(t / 0.5) % variants.length]!;

/** The officer's report of an order done (null where other reports cover it, as for a route). */
function orderDone(e: GameEvent, world: World): string | null {
  const d = e.data ?? {};
  const kind = d.kind;
  const v = ours(world).ship;
  if (d.sweeps !== undefined) return rowedDone(world, d);
  if (d.distanceNm !== undefined || d.forS !== undefined) return runDone(world, d, e.type === "OrderStepDone");
  if (kind === "steer") return `Steady, sir: ${headName(v.heading, courseOrdered(ours(world)))}.`;
  if (kind === "tack" || kind === "wear") return `She's round, sir, on the ${tackOf(world)} tack.`;
  if (kind === "full-and-by") return `Full and by, sir: ${compassName(v.heading)}.`;
  if (kind === "beat-to") return "We've fetched the mark, sir.";
  if (kind === "make-for" && d.place && world.coast) {
    // At a place in the level's orders (J6): the lead's last cast and the arming's ground, and he heaves her to there.
    // By the lead, not the water under her (the pickup at the chart: "twenty-one fathoms, sand" where the hand line had
    // just found no bottom); nothing if no cast is recent.
    const cast = ours(world).casts?.at(-1), recent = cast && world.t - cast.t <= ARRIVAL_CAST_S ? cast : null;
    const lead = !recent ? null : recent.fathoms === null ? "no bottom with the hand line"
      : `${fathomWords(recent.fathoms).toLowerCase()}${recent.bottom && recent.bottom !== "unknown" ? `, ${recent.bottom}` : ""}`;
    if (typeof d.early === "number") return `We should be near ${String(d.name)} by my reckoning, sir${lead ? `: ${lead}` : ""}. There's no water on the bar for her till ${aboutTimeWords(d.early)}, so I'll stand her off again, full and by on the ${String(d.tack)} tack, till the pilot calls us in.`;
    if (typeof d.through === "number") return `We should be near ${String(d.name)} by my reckoning, sir, within a cable or two${lead ? `: ${lead}` : ""}. I can't tell you when we're on it: that's for the sextant and the marks. I'll steer ${compassWords(Number(d.steer))}${compassWords(Number(d.steer)) === compassWords(d.through) ? "" : `, to go ${compassWords(d.through)} with this set`}, ${marksSeen(world) ? "and you'll have the marks through the glass to tell you which side of the line she is." : "but the marks are gone with the light, and there's only the compass and the lead to tell us which side of the line she is."}`;
    if (d.anchors) return `We're ${typeof d.short === "number" ? `${numberWords(d.short)} cable${d.short === 1 ? "" : "s"} short of ${String(d.name)}, sir, and I'd not lie closer in this wind` : `at ${String(d.name)}, sir`}${lead ? `: ${lead}` : ""}. I'll bring her to an anchor.`;
    if (typeof d.short === "number") return `I'll heave her to here, sir, ${numberWords(d.short)} cables short of ${String(d.name)}: I'd not lie closer in this wind.${lead ? ` ${capital(lead)}.` : ""}`;
    return lead ? `We're at ${String(d.name)}, sir: ${lead}. I'll heave her to here.` : `We're at ${String(d.name)}, sir. I'll heave her to here.`;
  }
  if (kind === "chase" && d.how === "rake") return `We've crossed ${possessive(String(d.name))} stern, sir. Steady on ${compassName(v.heading)}.`;
  if (kind === "chase") return `We're up with ${String(d.name)}, sir: a cable off.`;
  if (kind === "lay-aboard") {
    // The frigate's side toward her is the other hand from the side of the vessel she lies on.
    const inHand = ours(world).crew.task;
    const task = inHand?.kind === "alongside" ? inHand : null;
    const ourSide = task ? (task.side === "larboard" ? "starboard" : "larboard") : null;
    if (gunsWait(world)) return "I'm keeping with her, sir, at her own speed, to ease the lashings."; // she was fast before he had her steady (laying-on.ts)
    return `Alongside, sir${ourSide ? `, ${ourSide} side to` : ""}. She's at our speed: ready for the grapnels.`;
  }
  if (kind === "handle-sail") {
    // "Courses hauled up, sir", as the boatswain reports it.
    const name = String(d.name), bare = name.replace(/^the /, "");
    // Fighting sail (T147): the courses hauled up, and the topgallants taken in.
    const fighting = d.work === "clew-up" ? /^(.+) and the topgallants$/.exec(bare) : null;
    if (fighting) return `${capital(fighting[1]!)} hauled up and the topgallants taken in, sir.`;
    if (d.work === "shake-out") return `A reef shaken out of ${name}, sir.`;
    return `${bare.charAt(0).toUpperCase()}${bare.slice(1)} ${sailWorkWords(d.work as SailWork, name).done}, sir.`;
  }
  if (kind === "round-up") return d.anchors ? null : roundedUpWords(d);
  if (kind === "under-way") {
    if (d.failed) return "She'll not come round under the canvas she has, sir.";
    return `She's under command, sir, on the ${tackOf(world)} tack: ${compassName(v.heading)}, ${knotsWords(Math.round(toKnots(v.u) * 2) / 2)}.`;
  }
  if (kind === "make-sail") { const plan = presetSet(ours(world).ship, ours(world).cls); return plan ? `She's under ${plan}, sir.` : "Sail set as ordered, sir."; }
  return null;
}

const capital = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

/**
 * The master's reply to "get her under way" (under-way.md, U1, U2): what he will do, or why there is
 * nothing to do (`why`, from the order done as soon as given).
 */
export function underWayReply(world: World, why?: string, fromCourse = false): string {
  if (why === "calm") return "There's not a breath to fill her, sir.";
  if (why === "fast") return "Not while she's fast alongside, sir.";
  if (why === "about-it") return "I'm about it already, sir: getting her out of irons.";
  if (why === "under-command") {
    const o = ours(world).order?.spec;
    return `She's under command now, sir.${o?.kind === "steer" ? ` Aye aye: ${courseName(o.heading)}.` : ""}`;
  }
  const aim = underWayAim(world);
  // A course ordered as she lies in irons: the master takes the ship to put her on it (the user, 2026-12-08).
  const course = ours(world).crew.underWay?.heading;
  if (fromCourse && course !== null && course !== undefined) return `${courseName(course)}, aye aye, sir. She'll not answer her helm as she lies${aim ? `: I'll ${aim}` : ""}.`;
  return `Get her under way, aye aye, sir.${aim ? ` I'll ${aim}.` : ""}`;
}

/** A vessel as the officers name her ("the hoy"). */
function vesselName(world: World, id: unknown): string {
  return trackedVessel(world, String(id))?.name ?? world.objects.find((o) => o.id === id)?.name ?? "her";
}

export { knotsWords };

/** A wait as the master says it: "half a minute", "a minute and a half", "three minutes". */
export function waitWords(seconds: number): string {
  if (seconds <= 15) return "a few seconds";
  if (seconds <= 30) return "half a minute";
  if (seconds <= 45) return "three quarters of a minute";
  if (seconds <= 60) return "a minute";
  if (seconds <= 90) return "a minute and a half";
  return minutesWords(Math.ceil(seconds / 60) * 60);
}

/** What the watch has of a vessel, as the master says it after an order about her or in answer to the captain's question. */
export function figureWords(f: { speedKn: number; course: number } | { wait: number }): string {
  if ("wait" in f) return `I shall have her course and speed in ${waitWords(f.wait)}.`;
  // Under three quarters of a knot (lying to, or just under way) her course is not to be had from her bearings.
  if (f.speedKn < 0.75) return "She is making next to no way.";
  return `I make her ${knotsWords(f.speedKn)}, steering ${compassName(f.course)}.`;
}

const DECK_NAMES: Record<string, string> = { upper: "main deck", quarterdeck: "quarterdeck" };

/** The officer of the quarters on a broadside's fall (fall-of-shot.md, F4), the umpire's call for blank powder. */
function broadsideFallWords(f: SalvoFall): string {
  const said = f.decks.map((d) => fallVerdict(d));
  if (new Set(said).size > 1) {
    const parts = f.decks.map((d, i) => f.notional ? `the ${DECK_NAMES[d.deck] ?? d.deck} ${said[i]}` : `the ${DECK_NAMES[d.deck] ?? d.deck}'s ${said[i]}`);
    return `${f.notional ? `The umpire calls ${parts.join(" and ")}` : cap(parts.join(" and "))}, sir. I've told them.`;
  }
  const verdict = said[0]!, train = trainWay(f.side, f.decks[0]!.across);
  const head = (w: string) => (f.notional ? `The umpire calls it ${w}, sir.` : `${cap(w)}, sir.`);
  const trained = train ? `train further ${train}` : "";
  if (verdict === "short") return `${head("short")} I've told them to give it more elevation${trained ? `, and to ${trained}` : ""}.`;
  if (verdict === "over") return `${head("over")} They're to lay them lower${trained ? `, and ${trained}` : ""}.`;
  return trained ? `${head("fair for range")} They're to ${trained}.` : head("fair on her");
}

/** The report of an event, or null for events that go unremarked, with its speaker's name first (speaker.ts). */
/** What the officer of the watch calls the captain for (night-orders.ts). */
function calledFor(d: Record<string, unknown>): string {
  switch (d.why) {
    case "light": {
      const n = Number(d.flashes), count = d.flashes === undefined ? "" : `: ${numberWords(n)} flash${n === 1 ? "" : "es"}`;
      return `there's a light ashore, ${describeRelative(Number(d.rel))}${count}`;
    }
    case "sail": return d.light ? `there's a ship's light, ${describeRelative(Number(d.rel))}` : `there's a sail, ${describeRelative(Number(d.rel))}`;
    case "land": return "the land is in sight";
    case "shoal": return `we have ${fathomWords(Number(d.fathoms)).toLowerCase()} by the lead`;
    case "wind": return `the wind has ${d.shifted ? `shifted to ${compassWords(Number(d.from))}` : "freshened"}, force ${d.force}`;
    case "boat": return d.overdue ? `the ${d.name} is overdue` : `the ${d.name} is alongside`;
    case "clear": return "she's clear again, and waits for your orders";
    default: return "you're wanted on deck";
  }
}

/**
 * The log as the man at the line sings it out (T153): "The log, sir: five knots and four tenths." Drifting, the line
 * streamed on the weather beam reads her drift.
 */
export function logWords(kn: number, drift = false): string {
  const whole = Math.floor(kn + 1e-9), tenths = Math.round((kn - whole) * 10);
  const tenth = `${numberWords(tenths)} tenth${tenths === 1 ? "" : "s"}`;
  const knots = `${numberWords(whole)} knot${whole === 1 ? "" : "s"}`;
  const said = whole === 0 ? `${tenth} of a knot` : tenths ? `${knots} and ${tenth}` : knots;
  if (drift) return whole === 0 && tenths === 0 ? "The log, sir: she's lying still." : `The log, sir: she's drifting ${said}.`;
  return `The log, sir: ${said}.`;
}

export function describeEvent(e: GameEvent, world: World): string | null {
  // The log hove: heard in the cabin; on deck it is the ship's routine and nothing new (T153).
  if (e.type === "LogHove") return captainsPlace(world).at === "below" && !world.wounded ? spoken("officer-of-the-watch", logWords(Number(e.data?.kn), !!e.data?.drift)) : null;
  // The captain arriving where he went is no one's report (the-chart-table.md, model 1).
  if (e.type === "CaptainArrived") return e.data?.at === "aloft" ? "(At the crosstrees.)" : e.data?.at !== "below" ? "(On deck.)" : world.wounded ? "(In the cockpit, under the surgeon's hands. Your orders go up to the first lieutenant.)" : "(Below, at the chart table.)";
  // The letter from Jersey after the night of the cliff path (the-cliff-path.md) is read, and spoken by nobody.
  if (e.type === "CliffNight" && e.data?.what === "letter") return `(${cliffWords(e.data)})`;
  // The captain struck down (--nerve; wounded.ts): the first lieutenant takes the ship.
  // The first lieutenant fighting her with the captain below (wounded.ts): his enemy gone, the next, or none.
  if (e.type === "LieutenantEngages") {
    const why = e.data?.why === "struck" ? "has struck" : e.data?.why === "beaten" ? "is beaten" : "has broken off";
    const was = e.data?.was ? `The ${e.data.was} ${why}, sir. ` : "";
    return spoken("first-lieutenant", e.data?.name ? `${was}I'm engaging the ${e.data.name}.` : `${was}There's none fighting us now. I await your orders, sir.`);
  }
  // The day complete (T149): the first lieutenant's offer, and the game's plain note under it, once.
  if (e.type === "Inquiry" && e.data?.kind === "make-for-port" && (e.data.facts as Record<string, string> | undefined)?.complete) {
    return `${spoken("first-lieutenant", eventWords(e, world) ?? "")}\n(The level is complete. You may end it now, or play on for more.)`;
  }
  if (e.type === "CaptainWounded") return `(You are struck down.)\n${spoken("first-lieutenant", "The captain's hit! Carry him below, handsomely there. I have the ship! Stand to your guns!")}`;
  const words = eventWords(e, world);
  // An officer aloft with a glass reports in his own name (aloft.ts, T133).
  if (words !== null && (e.type === "MadeOut" || e.type === "Picket") && typeof e.data?.aloft === "string") return `${e.data.aloft}, at the masthead: ${words}`;
  const by = words === null ? null : eventSpeaker(e, world);
  // The lookout hails the deck, and not the captain at his elbow (T312).
  return words === null ? null : spoken(by!, by === "lookout" && postOf(world) === "masthead" ? words.replace(/^Deck there! /, "") : words);
}

/** The convoy's events, about a French vessel: named as our book names her (T27). */
const NAMED_BY_BOOK = new Set(["EngagedStruck", "EscortAlerted", "MerchantCloses", "MerchantRuns", "PrivateSignal", "EscortSignal", "ConsortSignalSeen", "GunsHolding",
  "MerchantStandsOn", "MerchantTakesCover", "MerchantAlarmSeen", "MerchantEscaped", "MerchantStruck", "PrizeTaken", "EscortBoarding", "EscortPressing", "EscortHaulsWind", "EscortComesDown"]);

/**
 * An event's data with the vessels in it named as our people know them (T27: one name for each vessel at each
 * stage of sighting), or null when they have never sighted her and nothing of her can be told.
 */
function namedByBook(e: GameEvent, world: World): Record<string, unknown> | null {
  const d = e.data ?? {};
  if (!NAMED_BY_BOOK.has(e.type) || typeof d.vessel !== "string") return d;
  const byName = (n: unknown) => world.ships.find((v) => v.ship.name === n)?.id;
  const ids = Array.isArray(d.vessels) ? (d.vessels as string[]) : [d.vessel];
  const names = ids.map((id) => spokenName(world, id)).filter((n): n is string => n !== null);
  if (!names.length) return null;
  const out: Record<string, unknown> = { ...d, name: names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0] };
  if (Array.isArray(d.vessels)) out.vessels = ids.filter((id) => spokenName(world, id) !== null);
  // A prize named by her papers as she is taken: what she was called before (T27).
  if (e.type === "PrizeTaken") { const was = calledBefore(world, d.vessel); if (was && was !== out.name) out.was = was; }
  for (const key of ["escort", "struck"]) {
    const id = byName(d[key]);
    if (id) { const n = spokenName(world, id); if (n) out[key] = n; else delete out[key]; }
  }
  return out;
}

/** "the Vigilante", "the chasse-marée": a vessel's name with one "the" before it. */
/**
 * What an officer says when the captain answers his question no, where it is worded from the question's purpose
 * rather than from the order proposed (declinedWords): null where the order's words serve.
 */
export function declinedAnswer(asked: Pick<Inquiry, "kind" | "facts">): string | null {
  // The boat for a struck vessel (the user's UAT, 2026-12-18: "We'll not hoist our own colours and fire" was not sensible).
  if (asked.kind === "prize-waiting") return asked.facts.enemy ? `She'll keep till ${theOf(asked.facts.enemy)}'s dealt with.` : "She'll keep: I'll have an eye on her.";
  if (asked.kind === "leaving-boat") return "We'll stand on, then, and they'll have the longer pull.";
  if (asked.kind === "anchor-to-wait") return "We'll lie to, then.";
  if (asked.kind === "lie-outside") return "We'll wait for the water, and the pilot will say when we're to weigh.";
  if (asked.kind === "bar-water" && asked.facts.weigh) return "We'll lie here, then, and leave it to the boats.";
  if (asked.kind === "set-to-leeward") return "We'll lie as we are, then.";
  if (asked.kind === "doubtful-berth") return `I'll stand ${asked.facts.inshore ? "off" : "on"} with the lead going, then, and anchor her when it gives ${numberWords(Number(asked.facts.seek))} fathoms.`;
  if (asked.kind === "short-of-pool") return "We'll stand on for the pool, then.";
  if (asked.kind === "seats-offered" || asked.kind === "four-next") return "They'll stay aboard till you send them.";
  if (asked.kind === "boat-idle") return "She'll lie as she is, then.";
  if (asked.kind === "boats-ready") return asked.facts.out ? "The jolly boat will stay at the davits till you want her." : "They'll stay at the davits till you want them.";
  if (asked.kind === "launch-offered") return "She'll stay as she is, then.";
  if (asked.kind === "call-offered") return "We'll lie as we are, and I'll wait on your orders.";
  if (asked.kind === "stand-in-offered") return "I'll leave her to you.";
  if (asked.kind === "sound-in") return "She stands on as she goes.";
  if (asked.kind === "course-again") return "She stands on as she goes, then.";
  if (asked.kind === "setting-down") return "We'll hold on as we are, then.";
  if (asked.kind === "buoy-offered") return "We'll leave the cable as it is.";
  if (asked.kind === "give-up-chase") return "We'll stand on after her, then.";
  if (asked.kind === "wrong-ship") return asked.facts.asked ? "We'll leave her for now." : "We'll stay with this one.";
  if (asked.kind === "rake-coming") return "We'll hold on, then, and take it.";
  if (asked.kind === "guns-idle") return "We'll hold our fire.";
  if (asked.kind === "friends-gone") return "We'll lie as we are, then.";
  if (asked.kind === "leave-the-night") return "We'll stand on with it, then.";
  return null;
}

/** What the first lieutenant makes of the surf for the boat: too rough, or to be done (T178 part 2, surf-counsel.ts). */
export const SURF_HARD = "It'll be hard work to get the cutter through that surf, sir, and harder to get her off again.";
export const SURF_SHUT = "There's too much surf on that beach for any boat, sir, until the sea goes down.";
export const BLOW_HARD = "It's blowing hard for an open boat, sir: she may be stove as she's hoisted out, and I'd not swear she could pull back to us.";
export const SURF_FAIR = "It's not good, sir, but it can be done: the cutter can be run in stern-first, and they'll get wet.";

/** It has gone down enough for the boat since he said it was too much. */
export const SURF_EASED = "The sea's gone down, sir. The cutter could be run in now, stern-first, though they'll get wet.";
/** The master's own opinion, asked while the first lieutenant waits for the captain's word on the boat. */
export const SURF_OPINION = {
  "another night": "I'd not send her, sir. The orders give you another night, and if we lose the boat tonight we lose the passengers with her.",
  "going down": "I'd wait, sir. It's lower than it was when I first spoke of it, and I'd lie off and let it go down further before I asked a boat's crew to go in.",
  "watch it": "I'd not send her as it is, sir. I'd lie off and watch it while the night lasts, and come back tomorrow if it goes no lower.",
  "last night": "There's no other night, sir, so I'd lie off as long as the dark lasts and give it every chance to go down. I'd send her at the last, and not before.",
} as const;

/** What the master sees of the surf, hours before the boat could go in (T235): what it would be now, and that he will look again. */
function surfSeenWords(d: Record<string, unknown>): string {
  if (!d.before) return beachWords(d);
  const h = Math.round(Number(d.before) / 3600), yet = h > 1 ? `there are ${numberWords(h)} hours` : "there's an hour";
  return `${beachWords(d)} ${d.now === "no" ? `As it is now I'd not send a boat in, but ${yet} for it to go down before their light's due.` : `A boat could go in as it is now, but ${yet} yet before their light's due.`} I'll look again then.`;
}

/** What the master sees, hears or feels of the surf on the beach, and the wind (T178 part 2, surf-counsel.ts). */
function beachWords(d: Record<string, unknown>): string {
  const wind = `the wind's ${d.blow} in the ${d.wind}`;
  // The pickup: the week's own weather, and no swell left by a gale that is going down.
  if (d.pickup && !d.rough) return `${d.how === "seen" ? "There's some surf on that beach" : d.how === "heard" ? "I can hear some surf on that beach" : "There's some swell running in to that beach"}, sir, and ${wind}.`;
  if (!d.rough) {
    const surf = d.how === "seen" ? "There's some surf yet on that beach" : d.how === "heard" ? "I can hear some surf yet on that beach" : "There's some swell yet running in to that beach";
    return `${surf}, sir, but ${wind} and the sea's going down.`;
  }
  const surf = d.how === "seen" ? "There's surf breaking white right across that beach" : d.how === "heard" ? "I can hear the surf on that beach from here, heavy and all along it" : "There's a heavy swell running in to that beach";
  return `${surf}, sir, and ${wind}, setting the sea in on it.`;
}

const theOf = (n: unknown) => (/^the /i.test(String(n)) ? String(n) : `the ${String(n)}`);

/** A wait or a passage of some length: "forty minutes", "half an hour", "an hour and a quarter". */
function longWords(seconds: number): string {
  const mins = Math.round(seconds / 300) * 5;
  return mins === 30 ? "half an hour" : mins === 45 ? "three quarters of an hour" : mins < 55 ? `${countWords(mins)} minutes` : hoursWords(seconds);
}

function eventWords(e: GameEvent, world: World): string | null {
  const d = namedByBook(e, world);
  if (d === null) return null;
  if (d.quiet) return null; // the work of a routine already told once (T193)
  switch (e.type) {
    case "ManoeuvrePhase": {
      // Hove to under her topsails alone, there is no course to come in, and none is called for.
      if (d.phase === "haul up the courses" && !COURSES.some((id) => { const stage = ours(world).ship.sails[id]?.stage; return stage === "set" || stage === "flying" || ours(world).crew.manoeuvre?.haul?.includes(id); })) return null;
      const call = CALLS[String(d.phase)]?.replace("the spanker", `the ${spankerName(ours(world).cls)}`);
      return call ? `“${call}”` : null;
    }
    case "WearsInstead": return "She'll not stay in this, sir: I'll wear her round.";
    case "NoWayOn": return "She has no way on her, sir: she won't pay off. I'll cast her head with the head yards aback, and wear her when she has way.";
    case "CameRoundTacking": return "She's come round on the other tack, sir: through the wind, not before it. I'll bring her to on this tack.";
    case "TakenInToBack": {
      const ids = d.sails as string[];
      const what = ids.every((id) => id.endsWith("-topgallant")) ? "Topgallants"
        : ids.every((id) => id.endsWith("-topgallant") || id.endsWith("-royal")) ? "Royals and topgallants" : "The upper sails";
      return `${what} in before we back her, sir.`;
    }
    case "BackedAtOnce": return "No time to shorten sail, sir: aback as she is!";
    case "WayOff": return "The way is off her, sir: every sail spilled.";
    case "HelmAmidships": return "She has sternway, sir: the helm is amidships.";
    case "MissedStays": return pick(e.t, ["She's missed stays, sir! She's falling off on her former tack.", "She won't come round, sir. In irons!"]);
    case "ManoeuvreCompleted":
      return d.kind === "heave-to" ? "Hove to, sir." : null;
    case "OrderCompleted": return orderDone(e, world);
    case "HandsChanged": {
      // In a sequence the line before has said what comes next: he says only who has what.
      const h = handsWords(d.was as Con, d.now as Con, world, d.lies ? "reply" : d.step ? "step" : "report");
      if (d.lies && h?.tail) return h.tail.replace(/\.$/, ", when she lies to.");
      return h ? h.lead ?? h.tail ?? null : null;
    }
    case "OrderStepDone": return d.then === undefined ? orderDone(e, world) : `${orderDone(e, world) ?? "Done, sir."} Now ${describeOrder(d.then as OrderSpec)}.`;
    case "TurnTaken": return null; // told in the officers' own words (in-turn.ts)
    case "SailPlanSet": return null; // reported through the order
    case "VesselJudged": {
      const name = vesselName(world, d.vessel);
      // Under three quarters of a knot (lying to, or just under way) her course is not to be had from her bearings.
      if (Number(d.speedKn) < 0.75) return `${capital(name)} is making next to no way, sir.`;
      return `I make ${name} ${knotsWords(Number(d.speedKn))}, sir, steering ${compassName(Number(d.course))}.`;
    }
    case "OnStation": {
      const name = vesselName(world, d.vessel), st = ours(world).crew.station;
      const until = d.until === undefined ? st?.until : Number(d.until);
      if (d.mode === "close") return `Closed to ${cablesWords(until ?? CABLE, true)} of ${name}, sir.`;
      if (d.mode === "separate") return `${capital(cablesWords(until ?? Number(d.range), true))} off ${name}, sir${st?.toSignals ? ": as far as her flags can be read by glass" : ""}.`;
      if (d.lying) return `${capital(name)} lies to, sir: I'll heave to here, ${/ astern of /.test(stationWords((d.at as StationAt | undefined) ?? st?.at, name)) ? "astern of her" : "by her"}.`;
      if (d.mode === "station" && st?.weather) return `We have the weather gauge of ${name}, sir: ${cablesWords(st.at && "range" in st.at ? st.at.range : CABLE, true)} to windward of her.`;
      if (d.mode === "station") return `On station, sir: ${stationWords((d.at as StationAt | undefined) ?? st?.at, name, true)}.`;
      return null;
    }
    case "DroppedAway": return d.often ? `I can't keep our station on ${vesselName(world, d.vessel)} lying to, sir: we drop away from her, and I must fill and stand back to her every quarter of an hour.`
      : d.again ? `I'm standing back to our station on ${vesselName(world, d.vessel)}, sir.`
      : `We've dropped away from ${vesselName(world, d.vessel)}, sir: I'll fill and stand back to our station.`;
    case "LetsHerUp": return `She's coming up astern of us, sir. I'll take her course, at ${numberWord(Number(d.kn))} knots, and let her come up on our ${d.side} side.`;
    case "HeavesToBy": return `I'll heave her to, sir, and let ${vesselName(world, d.vessel)} draw ahead.`;
    case "AlongsidePhase": {
      const side = String(d.side);
      switch (d.phase) {
        case "crossing": return `Crossing under her stern, sir, for her ${side} side.`;
        case "ranging": return d.crossed ? `Under her stern, sir, and ranging up on her ${side} quarter.` : `Ranging up on her ${side} quarter, sir.`;
        case "dropping": return `We're ahead of her, sir: dropping back on her ${side} bow.`;
        case "closing": return "Abreast of her, sir: edging in.";
        default: return null;
      }
    }
    case "CourseMatched": {
      const name = vesselName(world, d.vessel), course = compassName(Number(d.course));
      if (d.first) return `Steering ${possessive(name)} course, sir: ${course}.`;
      return `${capital(name)} ${d.change === "up" ? "hauls her wind" : "bears away"}, sir. I follow her: ${course}.`;
    }
    case "CourseBeyond": return `${capital(vesselName(world, d.vessel))} lies closer to the wind than we can, sir. Full and by: ${compassName(Number(d.steering))}.`;
    case "SailForSpeed": {
      // Keeping a vessel's speed, or a speed of our own.
      const her = d.vessel === undefined ? null : vesselName(world, d.vessel);
      if (d.laying && her) return d.more ? `Making sail to come up with ${her}, sir: ${d.preset}.` : `Shortening sail not to overrun ${her}, sir: ${d.preset}.`;
      // Coming up with her or with his station on her, not yet near it, the sail is to close her (T147, 14).
      const st = ours(world).crew.station, closing = !!st && st.vessel === d.vessel && (st.mode === "close" || (st.conned && !st.near));
      if (d.more) return `I must make sail to ${her ? `${closing ? "close" : "keep pace with"} ${her}` : "make the speed"}, sir: ${d.preset}.`;
      // Spilling cannot slow her enough for a vessel nearly stopped: he reefs (T177, the user's words).
      if (her && d.preset === "close-reefed topsails") return "She'll not go slow enough under the least of her canvas, sir: I'll close-reef the topsails.";
      return `I must shorten sail ${her ? `not to overrun ${her}` : "to hold the speed"}, sir: ${d.preset}.`;
    }
    // The speed he was given, come to (T222).
    case "SpeedMade": return d.down ? `She's down to ${knotsWords(Number(d.kn))}, sir.` : `She's making ${knotsWords(Number(d.kn))}, sir.`;
    case "SpeedBeyond": {
      // By his table's ladder there is no slower set of sails that leaves the helm in balance (the-con.md, K5):
      // he says how slow he can hold her, to the half knot above.
      const handy = d.why === "handy" ? `I cannot hold her under ${knotsWords(Math.ceil(Number(d.leastKn) * 2) / 2)} on this course and keep her handy` : null;
      if (handy) return d.vessel === undefined ? `${handy}, sir. If you want the way off her, I'd heave to.` : `We'll overrun ${vesselName(world, d.vessel)}, sir: ${handy}.`;
      // A speed of our own, with no vessel.
      // Held by the captain's plan (T160): the plan named, and what she would carry without it.
      const held = d.why === "heels" && d.held !== undefined ? `under ${String(d.held)}, as ${d.own ? "I shortened her for action" : "you ordered"}. She'd carry ${String(d.carry)}.` : null;
      if (d.vessel === undefined && d.kn !== undefined) {
        if (held) return `She'll not make ${knotsWords(Number(d.kn))}, sir, ${held}`;
        return d.why === "heels" ? `She'll not make ${knotsWords(Number(d.kn))}, sir, under ${d.course ? "all the sail that will draw on this course" : "all the sail she'll bear"}.` : `She'll not go as slow as ${knotsWords(Number(d.kn))}, sir, even with every sail spilled.`;
      }
      const name = vesselName(world, d.vessel);
      // Slower than we are, she has not the heels of us (the coordinator's default 5, 2026-12-19): her speed to ours.
      const halves = (kn: unknown) => Math.round(Number(kn) * 2) / 2;
      if (d.why === "heels" && d.herKn !== undefined && d.ourKn !== undefined && halves(d.herKn) < halves(d.ourKn)) {
        return `I can't close ${name} as fast as you'd like, sir: she makes ${knotsWords(halves(d.herKn))} to our ${knotsWords(halves(d.ourKn)).replace(/ knots?$/, "")}.`;
      }
      if (held) return `${capital(name)} has the heels of us, sir, ${held}`;
      return d.why === "heels" ? `${capital(name)} has the heels of us, sir, ${d.course ? "on this course, under all the sail that will draw" : "under all the sail she'll bear"}.` : `We'll overrun ${name}, sir, even with every sail spilled.`;
    }
    // Said as the seaman feels it, relative to her (Falconer's "veer" is the wind drawing aft), not clockwise or anticlockwise.
    // At anchor she swings with the wind: it veers or backs, it does not come aft (anchoring.md, A12).
    case "WindShift": return `The wind's ${d.moored ? (d.veered ? "veered" : "backed") : d.forward ? "hauling forward" : "come aft"}, sir: ${compassName(Number(d.to))} now.`;
    case "WindRising": return pick(e.t, [
      `Wind's freshening, sir: force ${d.force}, ${beaufortName(Number(d.force)).toLowerCase()}.`,
      `It's coming on to blow, sir: force ${d.force}.`,
    ]);
    case "WindFalling": return `Wind's easing, sir: force ${d.force}, ${beaufortName(Number(d.force)).toLowerCase()}.`;
    case "Overpressed": {
      const ids = (d.sections as string[] | undefined) ?? [String(d.section)];
      return `I'm afraid of the ${listSections(ids)}, sir. She's over-pressed.`;
    }
    case "SparCarriedAway": return `The ${sectionName(String(d.section))} has carried away, sir!`;
    case "ChaseLost": return `We've lost sight of ${String(d.name)}, sir. I'm standing on for where she'd be by her last course.`;
    case "ChaseSighted": return `${capital(String(d.name))} in sight again, sir.`;
    case "EngagedStruck": return `${capital(String(d.name))} has struck, sir: I leave off engaging her. You have the ship.`;
    case "ChaseWindward": return "She's dead to windward of where we'd meet, sir: we'll beat up to her, and she'll likely have gone about by then.";
    case "ChaseHopeless": return `${capital(theOf(d.name))} ${d.closer ? "lies closer to the wind than we can, sir, and she's leaving us" : "is leaving us, sir"}: we shan't come up with her.`;
    case "ChaseNoNearer": return `${d.still ? "Another half an hour" : "We've been half an hour"} after ${theOf(d.name)}, sir, and we're no nearer her: ${distanceWords(byEye(Number(d.range) / NAUTICAL_MILE))} off still.`;
    case "ChaseDrawingAhead": return d.again ? `She's still drawing ahead of us, sir: ${distanceWords(byEye(Number(d.range) / NAUTICAL_MILE))} off now.` : "She's drawing ahead of us, sir.";
    case "StationLostInFog": return `I've lost ${String(d.name)} in the fog, sir. I'll keep my station on where she'd be by her last course and speed.`;
    case "StationSightedAgain": return `${capital(String(d.name))} in sight again, sir.`;
    case "WreckOverSide": return d.side === "ahead"
      ? `The wreck of the ${sectionName(String(d.section))} is under her bows, sir. The boatswain's party is cutting it away.`
      : `The wreck of the ${sectionName(String(d.section))} is over the ${d.side} side, sir, and the guns there are masked. The boatswain's party is cutting it away.`;
    case "WreckCutAway": return "The wreck's cut away, sir. She's clear of it.";
    case "SailSplit": return `The ${ours(world).cls.sails.find((x) => x.id === d.sail)?.name ?? "sail"} has split, sir!`;
    case "TakenAback": return "She's taken aback, sir!";
    case "SailShifted": return `${ROLE_NAMES[d.role as OfficerRole]}: ${shiftWords(d, world)}`;
    case "SailBalanced": return balanceWords(d, world);
    case "SailShifting": return `The ${sailName(world, d.sail)}'s split, sir: I'm having the spare roused up from the sail room and bent.`;
    case "SailBent": return d.storm === true ? `The ${stormName(ours(world).cls.sails.find((s) => s.id === d.sail)!, ours(world).cls)} is bent, sir${d.set ? ", and I'm setting it" : ""}.`
      : `The ${d.storm === false ? "" : "new "}${sailName(world, d.sail)} is bent, sir${d.set ? ", and I'm setting it" : ""}.`;
    case "SailRepaired": return `The ${sailName(world, d.sail)} is repaired, sir, and back in the sail room.`;
    case "SparesRoused": return "The spare topsails are up in the tops, sir, ready to bend.";
    case "WithinReach": return d.poor ? `${d.name}'s within range of the ${d.guns}, sir: we might open fire.` : `${d.name}'s within reach of the ${d.guns} now, sir.`;
    case "SparesSent": return "I've sent hands to get the spare topsails up into the tops, sir, ready to bend.";
    case "SparesStruck": return "The spare topsails are struck down into the sail room, sir.";
    case "RefitLyingTo": return "We're clear of her guns, sir. I'm heaving her to to refit.";
    case "Refitted": return `She's refitted, sir: the new sails bent and the rigging knotted. ${d.under ? "Still standing away from her." : "Lying to."}${d.pressed ? " She's pressing us again, sir." : ""}`;
    case "FullAndByHeldOff": return `The ${cutGear(d.groups as string[])} are cut, sir: the ${yardsOf(d.groups as string[])} won't brace up, and she'll lie no nearer the wind than ${compassName(Number(d.course))} full and by till they're knotted.`;
    case "KeptFuller": return "I'll keep her half a point fuller under this canvas, sir: any closer and she may be taken aback.";
    case "MayBeTakenAback": return "She'll lie it, sir, but it's close for this canvas: she may be taken aback.";
    case "BoxingOff": return "Back the head yards! I'm boxing her off, sir, and I'll have her on her course again.";
    case "FullAndByAgain": return `The ${cutGear(d.groups as string[])} are knotted, sir: she's full and by again, ${compassName(Number(d.course))}.`;
    case "CourseHeldOff": return `She'll not hold ${courseName(Number(d.ordered))} with the ${cutGear(d.groups as string[])} cut, sir: the best she'll lie is ${compassName(Number(d.course))} till they're knotted.`;
    case "CourseRestored": return `The ${cutGear(d.groups as string[])} are knotted, sir: she'll hold ${courseName(Number(d.course))} now.`;
    case "BalanceRestored": return `Setting the ${nameList(d.names as string[])} again, sir: she'll bear ${(d.names as string[]).length > 1 ? "them" : "it"} now.`;
    case "Inquiry": return `${ROLE_NAMES[d.role as OfficerRole]}: ${inquiryWords(d as unknown as Inquiry, world)}`;
    case "Remark": return `${ROLE_NAMES[d.role as OfficerRole]}: ${inquiryWords({ kind: d.kind as Inquiry["kind"], facts: d.facts as Record<string, string>, proposal: null }, world)}`;
    case "CloseQuarters": return `${cap(objectName(world, d.object))} close aboard, ${bearingWords(world, d.object)}, sir! ${d.object === world.patrol?.id ? "She'll be into us" : world.ships.some((v) => v.id === d.object) ? "We'll be into her on this course" : "Her course will touch it"}.`;
    case "MarkReached": return null; // reported through the order
    case "ContactStarted": {
      const vessel = world.ships.find((v) => v.id === d.object);
      const name = world.objects.some((o) => o.id === d.object) ? objectName(world, d.object) : vessel ? `the ${vessel.ship.name}` : "something";
      const side = d.side ? String(d.side) : "";
      if (d.quiet) return null; // she rubs along the side: told of already
      if (d.meant && d.how !== "hard") {
        // A vessel meant to be close: where she lies against us, and how she came there.
        const where = d.part === "stem" ? "under our bows" : d.part === "stern" || !side ? "under our stern" : `against our ${side} ${d.part}`;
        return d.how === "firm" ? `${cap(name)} has come ${where}, sir: a firm knock, and no harm done.` : `${cap(name)} is ${where}, sir.`;
      }
      switch (d.part) {
        case "stem": return `We've run down ${name}, sir, fair on the stem!`;
        case "bow": return `We've struck ${name} with the ${side} bow, sir.`;
        case "side": return `${cap(name)} has scraped down our ${side} side, sir.`;
        case "quarter": return `We've touched ${name} with the ${side} quarter, sir.`;
        default: return `${cap(name)} is under our stern, sir! We've touched it.`;
      }
    }
    case "ContactEnded": return null;
    case "BlowHarm": return blowWords(world, d.items as HarmItem[]);
    case "BowspritFoul": {
      const mine = d.of === ours(world).id, spar = d.spar === "jib-boom" ? "jib-boom" : "bowsprit", other = spokenName(world, String(mine ? d.over : d.of)) ?? "the other";
      const place = d.place ? `${d.side} ${d.place}` : "";
      return mine ? `Our ${spar} is over ${theOf(other)}'s ${place || "deck"}, sir, and foul of her ${d.mast} shrouds.`
        : `${capital(theOf(other))}'s ${spar} is in over our ${place || "side"}, sir, and foul of the ${d.mast} shrouds.`;
    }
    case "HoldFast": case "HoldParted": case "HoldsCut": case "HoldsGivenUp": return holdWords(world, e.type, d);
    case "ShipsFoul": {
      const a = spokenName(world, String(d.a)), b = spokenName(world, String(d.b));
      return a && b ? `${capital(theOf(a))} and ${theOf(b)} have run aboard of each other, sir!` : null;
    }
    case "Grounded": {
      // The officer of the watch feels her take the ground (the-coast.md, CS5): where, and on what if he can tell.
      const where = d.at === "forefoot" ? "forward" : d.at === "heel" ? "aft" : "amidships";
      const on = d.bottom === "unknown" ? "" : ` on ${d.bottom}`;
      if (d.again) return `She's touched again, sir, ${where}.`;
      return rocky(d.bottom as Bottom) ? `She's struck, sir! On rock, ${where}!` : `She's taken the ground, sir, ${where}${on}${d.side ? `: the bank's to ${d.side}, and the deeper water to ${d.side === "starboard" ? "larboard" : "starboard"}` : ""}.`;
    }
    case "Floated": return d.said ? null : d.sails ? "She's off, sir, and it was her sails that did it, and not the tide: that had no more to give her." : "She floats, sir.";
    case "WaterStarted": return `The water's started and pumped over the side, sir: some ${numberWords(d.tons as number)} tons of it.`;
    case "ReckonedByLead": {
      const dx = d.dx as number, dy = d.dy as number;
      if (!dx && !dy) return `The soundings agree with my reckoning, sir: I'd put her within ${withinWords(d.doubt as number)} now.`;
      // Which cast disagreed: one with a depth, the hand line's or the deep-sea lead's past the hand line's twenty fathoms.
      if (d.nearest && d.castFm !== undefined) return `${Number(d.castFm) > 20 ? "The deep-sea lead" : "The lead"} gives ${fathomWords(Number(d.castFm)).toLowerCase()} where I have her in ${fathomWords(Number(d.chartFm)).toLowerCase()}, sir: I've moved her ${rangeWords(Maths.hypot(dx, dy) / NAUTICAL_MILE)} ${compassWords((Maths.atan2(dx, dy) * 180) / Math.PI)} on the chart, to the nearest water it allows.`;
      if (d.nearest) return `The lead finds no bottom where I have her, sir: I've moved her ${rangeWords(Maths.hypot(dx, dy) / NAUTICAL_MILE)} ${compassWords((Maths.atan2(dx, dy) * 180) / Math.PI)} on the chart, to the nearest water it allows.`;
      return `The soundings put her ${rangeWords(Maths.hypot(dx, dy) / NAUTICAL_MILE)} ${compassWords((Maths.atan2(dx, dy) * 180) / Math.PI)} of where I reckoned her, sir: I've moved her on the chart, and would put her within ${withinWords(d.doubt as number)} now.`;
    }
    // The stream found out by the master on a coast where no directions give it (T224), and once more when it has turned.
    case "SetNoticed": {
      const way = setTowards(Number(d.toward)), rate = rateWords(Number(d.kn));
      if (d.turned) return `The stream has turned, sir: it sets ${way} now, ${rate}.`;
      if (d.by === "anchor") return `There's a stream running past us ${way}, sir, ${rate}.`;
      return `There's a stream setting us ${way}, sir, ${rate}.`;
    }
    case "SetHoveTo": if (world.pilot) return pilotSetWords("SetHoveTo", d); return `She'll not lie here hove to, sir: the stream will carry us ${orderedDistanceWords(Number(d.kn))} ${setTowards(Number(d.toward))} in the hour.${d.off ? ` I'll fill as she's set away, and work her up off ${d.off} again.` : ""}`;
    // Hove to off the place he was sent to, and set off it: he keeps her there (keep-off.ts). Said the first time only.
    case "WorksBack": return `We're set ${orderedDistanceWords(Number(d.off) / NAUTICAL_MILE)} ${setTowards(Number(d.toward))}, sir: I'll fill and work her up off ${d.name} again, and so keep her there.`;
    case "SetStemsUs": {
      const his = masterTides(world);
      if (world.pilot) return pilotSetWords("SetStemsUs", d, his?.[d.turns as "high" | "low"]);
      const when = his ? `, about ${aboutTimeWords(his[d.turns as "high" | "low"])}` : "";
      const turn = `it should turn at ${d.turns} water${when}, or somewhat after.`;
      return `${d.keep ? `I can't keep her up to ${d.keep} against this stream, sir, under this sail.` : "We gain nothing against this stream, sir, under this sail."} ${d.more ? `She'd do better under more, or ${turn}` : turn.replace(/^i/, "I")}`;
    }
    case "FixedByLand": {
      if (d.by === "pilot") return pilotFixWords(d);
      const [a, b] = d.marks as [string, string], dx = Number(d.dx ?? 0), dy = Number(d.dy ?? 0);
      return `I've ${a} and ${b} in plain sight, sir, and good bearings of both: I have her within ${withinWords(d.doubt as number)} now${dx || dy ? `, and I've moved her ${rangeWords(Maths.hypot(dx, dy) / NAUTICAL_MILE)} ${compassWords((Maths.atan2(dx, dy) * 180) / Math.PI)} on the chart` : ""}.`;
    }
    case "PlacedByBearing": {
      const dx = Number(d.dx), dy = Number(d.dy), moved = `that puts her ${rangeWords(Maths.hypot(dx, dy) / NAUTICAL_MILE)} ${compassWords((Maths.atan2(dx, dy) * 180) / Math.PI)} of where I had her, and I've moved her on the chart`;
      return `${d.how === "light" ? "Their light" : cap(String(d.mark))} bears ${compassWords(Number(d.bearing))}, sir${d.how === "light" ? ", and there's but one place it can be" : ""}: ${moved}. How far off it we are, one bearing won't tell me.`;
    }
    case "WaypointPassed": {
      const off = Number(d.off), name = String(d.name), doubt = Number(d.doubt ?? 0) >= UNSURE_AT_MARK ? ` I'd not swear to it within ${withinWords(Number(d.doubt))}.` : "";
      const on = d.out ? " She's standing out, with the channel astern of her." : "";
      return off < AT_MARK ? `We're at ${name}, sir, by my reckoning.${on}${doubt}` : `${cap(name)}'s abeam, sir, by my reckoning: ${orderedDistanceWords(off / NAUTICAL_MILE)} to ${d.hand}.${on}${doubt}`;
    }
    case "MarksApart": if (d.one) return `Mark! ${cap(String(d.a))} and ${d.b} are in one, sir.`; if (d.bears) return `Mark! ${cap(String(d.a))} bears ${d.bears}, sir.`; return `Mark! ${d.a} and ${d.b} are ${d.deg} degrees apart, sir.`.replace("Mark! the", "Mark! The");
    case "JollyBoat": return jollyWords(String(d.what));
    case "OnTheLine": if (d.sail === "none") return `She's up to the line, sir, with way on her${d.out === undefined ? "" : `, and I'm steering ${compassWords(Number(d.out))} under the sweeps`}. Say the word when you want sail on her. (${d.sails === "plain" ? "set all plain sail" : "set the topsails"})`; return `She's up to the line, sir, with way on her: I'm setting ${d.sail === "plain" ? "all plain sail on her, for she'd fall off under the topsails alone" : "the sail now"}${d.out === undefined ? "" : `, and steering ${compassWords(Number(d.out))}`}.`;
    case "LineHeld": return d.sail === "none" ? "I've left off pulling her up to the line, sir." : "I've left off pulling her up to the line, sir. The sail's not set yet: give the word for it when you want it.";
    case "MarksLost": return `I can't make out ${d.a}${d.b ? ` and ${d.b}` : ""} any longer, sir: the light's gone.`;
    case "DistanceDoubted": return `It's only now come in sight, sir, and such a light carries two miles and a half. I have her but ${rangeWords(Number(d.off) / NAUTICAL_MILE)} off it, and I doubt we're so near.`;
    case "LightLost": return String(d.words);
    case "Sounding": return [leadCall(d.fathoms as number | null), d.under === undefined ? "" : underKeelWords(Number(d.under)), d.bottom ? armingWords(d.bottom as Bottom) : ""].filter(Boolean).join(" ");
    case "LeadTooFast": return "Can't get bottom at this speed, sir.";
    case "LeadGoing": return "I've a man in the chains, sir.";
    case "DeepSounding": return `${deepSoundingWords(d.fathoms as number | null, d.bottom as Bottom | undefined)}${d.on ? ` I'll stand on for ${d.on}.` : ""}`;
    case "DeepSeaGivenUp": return "She's too much way on her for the deep-sea lead, sir: I've given it up.";
    case "GunsOverboard": { const n = d.count as number; return n === 1 ? "The gun's over the side, sir." : `${cap(numberWords(n))} guns over the side, sir.`; }
    case "Bilged": return "She's bilged on the rock, sir: her bottom's stove in, and the water coming in faster than the pumps will clear it.";
    case "StartCrossed": return "We're across the line, sir, and I've noted the time.";
    case "GrapnelThrown": return d.held ? `A grapnel holds ${d.forward ? "forward" : "aft"}, sir.` : null; // a miss is thrown again without a word
    case "GrapnelsGivenUp": {
      const why = d.why === "too far" ? "she's too far off" : d.why === "too fast" ? "there's too much way between us" : d.why === "ahead" ? "she's drawn ahead of us" : "she's dropped astern";
      return `We've left off heaving the grapnels, sir: ${why}.`;
    }
    case "Fast": return "Fast, sir, fore and aft. She's lashed alongside.";
    case "ClearedForAction": return d.mark
      ? "Cleared for action, sir, and the sails wetted. The gunner has drawn the sea charges and loaded fresh from our own stores; the damp powder will serve for a salute. That gives us four good broadsides from the allowance, sir, and I'd not trouble the Port Admiral with the particulars."
      : d.wet ? "Cleared for action, sir, and the sails wetted." : "Cleared for action, sir.";
    case "GunsCastLoose": case "GunsRunOut": case "GunsSecured": case "GunsRunIn": {
      const done = e.type === "GunsCastLoose" ? "cast loose" : e.type === "GunsRunOut" ? "run out" : e.type === "GunsRunIn" ? "run in" : "secured";
      // Guns no crew could work were left where they were: named, so "run out" is not taken for every gun (75's UAT).
      const but = d.crewless && e.type !== "GunsSecured" ? `, all but the ${countWords(Number(d.crewless))} with no crews` : "";
      return d.side === "both" ? `Guns ${done}, sir${but}.` : `${cap(String(d.side))} guns ${done}, sir${but}.`;
    }
    case "GunsLoaded": {
      const shot = d.shot === "mixed" ? "" : ` with ${SHOT_NAMES[d.shot as ShotKind]}`;
      return d.side === "both" ? `Guns loaded${shot}, sir.` : `${cap(String(d.side))} guns loaded${shot}, sir.`;
    }
    case "MarinesOpen": return d.ours ? "The marines have opened on her, sir." : `Their marines are firing at us from the ${d.name}, sir.`;
    case "BroadsideFell": return broadsideFallWords(d as unknown as SalvoFall);
    case "SweepsOut": return `${d.manned === "half" ? "Half the sweeps out and manned, sir." : "Sweeps out and manned, sir."}${d.lying ? " They'll hold her where she is till you've a course or a distance for them." : ""}`;
    case "HelmDown": return helmDownWords(world, d);
    case "FallingOff": return fallingOffWords(d, sandOr(world));
    case "HeadTurned": return headTurnedWords(d);
    case "MooringLeft": return typeof d.why === "string" ? `${d.why} She'll lie to her anchor as she is.` : "The sweeps are in, sir, so I leave off turning her: she'll lie to her anchor as the wind has her.";
    case "SweepsReady": return readyWords(Number(d.seconds));
    case "SweepsIn": return "Sweeps laid in, sir.";
    case "SweepsToQuarters": return toQuartersWords(d as unknown as SweepsOrder);
    case "DrawnAtQuarters": return drawnWords(d as unknown as Parameters<typeof drawnWords>[0]);
    case "BoatMenDown": return boatDownWords(d as unknown as Parameters<typeof boatDownWords>[0]);
    case "BoatCrewUp": return crewUpWords(d as unknown as Parameters<typeof crewUpWords>[0]);
    case "BoatCrewDown": return crewDownWords(d as unknown as Parameters<typeof crewDownWords>[0]);
    case "BoatAfloat": return afloatWords(d as unknown as Parameters<typeof afloatWords>[0]);
    case "SweepsShotAway": return shotAwayWords(Number(e.data?.n), Number(e.data?.left));
    case "NerveChanged": return nerveWords(String(d.state), String(d.where), d.most === true, { ...(Array.isArray(d.places) ? { places: d.places as string[] } : {}), again: d.again === true });
    case "TowFast": return d.ours === false ? `The ${d.byName} has the ${d.name} in tow, sir.` : `The tow is fast, sir: the ${d.name} is in tow.`;
    case "TowSailShortened": return `I've shortened sail for the tow, sir: ${d.preset}.`;
    case "TowParted": return `The tow has parted, sir! The ${d.name} is adrift.`;
    // Anchoring (anchoring.md, A2): the master's anchor watch, the cable at the bitts. A9 gives them depth and ground.
    case "AnchorBitten": return d.laid ? `${cap(laidName(d.anchor))} has bitten, sir: ready to heave.` : `Brought up, sir: the ${String(d.anchor).replace("-", " ")} is holding.`;
    case "AnchorHolding": return d.laid ? `${cap(laidName(d.anchor))} has bitten again, sir.` : `The ${String(d.anchor).replace("-", " ")} is holding again, sir.`;
    case "AnchorDragging": return d.laid ? `${cap(laidName(d.anchor))} has come home, sir: it's dragging toward us along the bottom, and will not hold her.` : `She's dragging her anchor, sir: the ${String(d.anchor).replace("-", " ")} isn't holding, and she's drifting with it. (It may bite again of itself; veer more cable, if it goes on.)`;
    case "CapstanStand": return `She won't come, sir: the capstan's at a stand with the ${["stream", "kedge"].includes(String(d.anchor)) ? "hawser" : "cable"} hove taut. We'll hold the strain.`;
    case "CableParted": return `The cable has parted, sir! The ${String(d.anchor).replace("-", " ")} is gone.`;
    case "BerthMoved": {
      const why = d.why === "rock" ? "there's rock inside her swing" : d.why === "drying" ? "she'd swing onto ground that dries at low water" : "she'd touch at low water within her swing";
      return `I'll bring her up ${Number(d.cables) === 1 ? "a cable" : `${numberWords(Number(d.cables))} cables`} ${d.out ? "further out" : "further over"}, sir: ${why} at this scope.`;
    }
    case "AnchoringGivenUp": return "We'll not bring her to an anchor, then, sir.";
    case "BroughtUp": return `Brought up in ${fathomsSaid(Number(d.fathoms))}, sir, ${d.bottom === "unknown" ? "good holding ground by the arming" : d.bottom}, with ${fathomsSaid(Number(d.veered))} veered.${d.lies ? ` She lies head to ${d.lies}, and the anchor holds.` : d.light ? " The wind's too light to bed the anchor, but the cable's laid out straight, and she lies quiet to it." : ""}`;
    // Laying her back on her cable (lay-back.ts, T223).
    case "AnchorTakes": return `The ${String(d.anchor).replace("-", " ")} has bitten, sir. I'll take the sail in${d.to ? `, and ease her back to ${fathomsSaid(Number(d.to))}` : ""}.`;
    case "WontLieBack": return "She won't lie back on her cable, sir: there's not the wind to take her. It'll do no harm slack till there is.";
    case "SpringRigged": return `The spring is on the cable, sir, from the ${d.side} quarter.`;
    case "SpringBears": return `The ${d.broadside} broadside bears, sir.`;
    case "SpringParted": return `The spring has parted, sir!`;
    case "AnchorNotLaidOut": return `The ${String(d.boat ?? "launch")} never got away with it, sir: the anchor is still aboard.`;
    case "AnchorLaidOut": return `The ${d.anchor === "stream" ? "stream anchor" : String(d.anchor).replace("-", " ")} is laid out ${d.side}, sir, ${d.yards} yards off. Ready to heave.`;
    case "CableSlipped": return `Cable slipped and buoyed, sir.`;
    case "CableBuoyed": return `The cable's buoyed, sir, and ready to slip.`;
    case "NextTaught": return `We'll keep a lookout for her, sir, and call you for anything that turns up. (next runs on until something happens: the boat sighted, a light, a change in the weather. That is how a captain waits.)`;
    case "NextAdvised": return `The master has her, sir, and makes it ${longWords(Number(d.seconds))} yet to ${d.name}${d.tide ? ", if the tide lets us" : ""}. We might run on: I'll call you for anything that turns up. (next)`;
    case "BuoyAdvised": return `I'd buoy the cable, sir, so we can slip it if she drags.`;
    case "CableRecovered": return `We have the cable's end aboard, sir: heaving in.`;
    // The work at the anchors (anchoring.md, A4).
    case "CableBent": if (typeof d.layingOut === "number") return `The ${String(d.anchor).replace("-", " ")}'s ${["stream", "kedge"].includes(String(d.anchor)) ? "hawser" : "cable"} is bent, sir, and ${d.anchor === "kedge" && !ours(world).cls.boats?.some((b) => b.heavy && b.vessel) ? "the cutter" : "the launch"} is carrying it out ${d.astern ? "astern" : "ahead"}: about ${minutesWords(d.layingOut)}.`;
      return ["stream", "kedge"].includes(String(d.anchor)) ? `The ${d.anchor}'s hawser is bent, sir.` : `The ${String(d.anchor).replace("-", " ")}'s cable is bent and the anchor cock-billed, sir.`;
    case "CableVeered": return `Veered to ${fathomsSaid(Number(d.fathoms))}, sir.`;
    case "CableHoveIn": return `Hove in to ${fathomsSaid(Number(d.fathoms))}, sir.`;
    case "TurnedToWeigh": return d.short ? `She won't come all the way round while the cable holds her, sir. I'm heaving up the anchor now, and she'll come as it shortens: about ${roughMinutes(Number(d.seconds))}.${heldUpWords(d.up, d.far)}` : `Her head's round to ${compassWords(Number(d.heading))}, sir. I'm heaving up the anchor now: about ${roughMinutes(Number(d.seconds))}.${heldUpWords(d.up, d.far)}`;
    case "WeighingHeld": return d.why === "no men" ? "There are no men to spare for the capstan, sir, and we're at anchor yet. (weigh anchor)" : "She's not being turned now, sir, and we're at anchor yet. (weigh anchor, to weigh her as she lies)";
    case "AnchorUpAndDown": return `Up and down, sir.`;
    case "AnchorAweigh": return `The ${String(d.anchor).replace("-", " ")}'s a-weigh, sir.${d.then === "under-way" ? " I'll get her under way." : ""}`;
    case "AnchorFoul": return `The ${String(d.anchor).replace("-", " ")}'s come up foul, sir: a turn of the cable round the stock. We'll clear it at the cathead.`;
    case "AnchorCatted": return `The ${String(d.anchor).replace("-", " ")} is catted and fished, sir.`;
    case "EscortRetaking": return `The ${d.name}'s making for the ${d.prizeName}, sir: she means to retake her.`;
    case "PrizeRetaken": return `The ${d.by} has retaken the ${d.name}, sir: her prize crew are prisoners.`;
    case "ChasersSwamped": return d.how === "shut" ? "The bridle ports are shut in this sea, sir: the bow chasers can't be worked." : "The sea's coming green over the bow, sir: the bow chasers can't be worked.";
    case "ChasersRunOut": return `The ${d.port} chasers are run out, sir: ${countWords(Number(d.guns))} ${GUN_KINDS[String(d.kind)]?.name ?? "guns"}${Number(d.guns) === 1 ? "" : "s"}.`;
    // Firing by broadsides (T107), said while it waits on her bearing; held for the captain's word (T130, 3).
    case "BroadsideReady": return d.held ? `${cap(String(d.side))} guns ready, sir: on your word.` : `${cap(String(d.side))} broadside ready, sir: it goes as soon as she bears.`;
    case "BroadsideBears": return `${cap(String(d.side))} guns bear, sir!`;
    case "ShotsFired": return d.broadside ? `${cap(String(d.side))} broadside fired, sir: ${countWords(Number(d.guns))} guns.` : null; // as they bear: the guns are heard, not reported
    case "Ruled": return rulingWords(d, world);
    case "DamageReported": return damageWords(d, ours(world).cls, !!ours(world).quarters);
    case "SeenOfHer": return seenWords(d);
    case "HerLooks": return looksWords(d);
    case "OpenedFire": return `${capital(spokenName(world, String(d.by)) ?? "a vessel that we can't make out")} has opened fire on us, sir!`;
    case "RuledBeaten": return world.damage === "real" ? `${d.name} has struck her colours, sir! Cease firing!${notYetOurs(world, String(d.on), String(d.name))}` : d.on === world.ships[0]?.id
      ? "The umpires rule us beaten, sir. We are to haul down our colours."
      : `The umpires rule the ${d.name} beaten, sir. She has hauled down her colours: cease firing!${notYetOurs(world, String(d.on), String(d.name))}`;
    case "GunsBear": return d.ready === "out" ? `${cap(String(d.side))} guns bear${d.named ? ` on ${theOf(d.name)}` : ""}, sir.`
      : d.ready === "other" ? `${cap(theOf(d.name))} bears to ${d.side}, sir, and our guns are run out to ${d.other}. (run out the ${d.side} guns)`
      : `${cap(theOf(d.name))} bears to ${d.side}, sir. Our guns are not run out. (fire at ${theOf(d.name)} as they bear)`;
    case "WillBear": return `${cap(theOf(d.name))} will bear on our ${d.side} side in ${Number(d.minutes) === 1 ? "a minute" : `${countWords(Number(d.minutes))} minutes`}, sir${d.ready ? "" : ", and those guns are not run out"}.`;
    case "LaidOff": {
      const level = d.heel !== undefined && Number(d.heel) < SMALL_HEEL; // the deck near level: no heel to blame (ticket T30)
      if (d.how === "over") return level ? `We're firing over her, sir: she's too close under the ${d.side} guns, and they're laid as low as they'll go.`
        : `We're firing over her, sir: with this heel the ${d.side} guns won't depress enough to bear on her hull.`;
      return level ? `Our ${d.side} guns are falling short, sir: she's at the edge of their reach, and they're laid as high as they'll go.`
        : `Our ${d.side} guns are falling short, sir: with this heel they won't elevate enough to reach her.`;
    }
    case "HerSailsLetFly": return `The ${possessive(d.name)} ${String(d.sails).replace(/^the /, "")} ${d.plural ? "are" : "is"} flying loose, sir: she has let fly the sheets.`;
    case "MarkNoLongerBears": return `${cap(String(d.name))} no longer bears, sir: ${countWords(Number(d.guns))} gun${Number(d.guns) === 1 ? " has" : "s have"} a round in ${Number(d.guns) === 1 ? "it" : "them"}.`;
    case "HerFireSlackens": return `The ${possessive(d.name)} fire is slackening, sir.`;
    case "PowderLow": return `The gunner reports a quarter of the powder left, sir: ${countWords(Number(d.left))} rounds${d.blank ? " of blank" : ""}.`;
    case "PowderOut": return Number(d.inGuns ?? 0) > 0
      ? `That's the last of the powder served out, sir: ${countWords(Number(d.inGuns))} guns have a round in them still.`
      : `The powder's all gone, sir: the gunner has no more ${d.blank ? "blank" : "filled"} cartridges.`;
    case "EscortAlerted": {
      const why = d.why === "colours" ? "She has made out our colours." : d.why === "a gun" ? "She heard our guns." : d.why === "the alarm" ? (d.unseen ? colours(ours(world)) === nationOf(ours(world)) ? "She'll have made out our colours, or had an alarm from the convoy." : "I can't make out what has alarmed her." : "She has seen the convoy's alarm.")
        : d.why === "a strike" ? `She has seen ${theOf(d.struck ?? "merchant")} strike to us.` : d.why === "the private signal" ? "She has had no answer to her private signal." : "She has seen what we are.";
      return `${capital(String(d.name))} ${d.flew ? "" : "has hoisted her colours and "}is clearing for action, sir. ${why}`;
    }
    case "MerchantCloses": if (d.becalmed) return (d.vessels as string[] | undefined ?? []).length > 1
      ? `${capital(String(d.name))} take us for a friend, sir, and would come to us, but they lie becalmed.`
      : `${capital(String(d.name))} takes us for a friend, sir, and would come to us, but she lies becalmed.`;
    return (d.vessels as string[] | undefined ?? []).length > 1
      ? `${capital(String(d.name))} have made sail and are standing towards us, sir. They take us for a friend.`
      : `${capital(String(d.name))} has made sail and is standing towards us, sir. She takes us for a friend.`;
    case "MerchantsComeToUs": return "Look at 'em come about, sir, like ducklings to the old duck. They'll find they've mistook their mother, and the Pelicans will make 'em welcome.";
    // Her running on "every man" is told only when our people can see her (T63).
    case "MerchantRuns": if (d.becalmed && !d.unseen) return `${capital(String(d.name))} would run, sir, but she lies becalmed.`;
      return d.unseen ? null : `${capital(String(d.name))} has made all sail and is running, sir.${d.why === "seen through" ? " She has seen what we are." : d.why === "the hail" ? " She heard our French for what it is." : d.why === "colours" ? " She has made out our colours." : d.why === "the alarm" ? " She has the alarm." : d.why === "cover lost" ? " She has given up the escort's protection." : d.why === "the guns" ? " She has heard the guns." : d.why === "a strike" ? " She has seen one of hers strike to us." : d.why === "the fog signal" || d.why === "every man" ? " She's obeying the brig's signal, I think." : ""}`;
    // T151: a struck merchant left alone, and one who has run after striking.
    case "StruckLeftBehind": return `${capital(theOf(d.name))} is not yet ours, sir; if we leave her she may make sail.`;
    case "StruckRuns": return d.unseen ? null : `${capital(theOf(d.name))} is making sail, sir! She has struck and is running.`;
    case "PrivateSignal": return `${capital(String(d.name))}'s made a signal to us, sir: the private signal, I'd lay money on it. A challenge, and we've no answer to give her.`;
    case "EscortSignal": return `Deck there! ${capital(String(d.name))} has made a signal to her convoy!`;
    case "ConsortSignalSeen": return `${capital(String(d.name))} has made a signal${d.escort ? ` to ${String(d.escort)}` : ""}, sir.`;
    case "GunsHolding": return `The guns are holding, sir: ${d.name} is in the line of fire.`;
    case "GunsClear": return "The line is clear, sir: the guns are firing.";
    case "WarningNoLongerBears": return `The gun laid for the warning shot no longer bears on ${/^the /i.test(String(d.name)) ? d.name : `the ${d.name}`}, sir: it is not fired. Put her on our beam, and order it again.`;
    case "CheerDone": return "That'll do, lads: back to your work.";
    case "SlackEnded": return "That's the end of the slack ship, sir: she'll look a man-of-war again with that canvas on her.";
    case "MerchantStandsOn": return d.wide ? `The shot fell wide of ${String(d.name)}, sir: she stands on.` : `${capital(String(d.name))} stands on, sir: the shot has not brought her to.`;
    case "MerchantTakesCover": if (d.becalmed) return `${capital(String(d.name))} would make for ${theOf(d.escort)}, sir, but she lies becalmed.`;
      return `${capital(String(d.name))} is making for ${theOf(d.escort)}, sir, to get under her guns.`;
    case "MerchantAlarmSeen": return `Deck there! ${capital(String(d.name))} has a flag at her masthead, and she's fired a musket!`;
    case "MerchantEscaped": return d.seaward ? `We've lost ${d.name}, sir: she's away to seaward.` : `We've lost ${d.name}, sir: she's away into the fog.`;
    case "MerchantStruck": {
      if (d.unowned) return null;
      // The boat free to go and her officer (ticket T24); with none free, she is laid aboard. Named by our book (T27).
      const who = String(d.officer ?? "Mr Lisle"), her = capital(String(d.name));
      // Under another enemy's guns nobody is told to send one (level-3-the-fight.md).
      if (frigateUpon(world)) return `${her} has struck, sir!${notYetOurs(world, String(d.vessel), String(d.name))}`;
      // With none free, the first lieutenant offers to hail her for her own boat (T62, lieutenant.ts), or she is laid aboard.
      return d.officer && !d.boatName ? `${her} has struck, sir! Every boat that could take a prize crew is away.`
        : `${her} has struck, sir! Send the ${d.boatName ?? "cutter"}, and ${who} will take possession of her. (${takeOrder(String(d.name), String(d.boatName ?? "cutter"))})`;
    }
    case "YawDone": return yawDoneWords(d as Parameters<typeof yawDoneWords>[0]);
    case "YawToFire": return String(d.words);
    case "BackOnCourse": return d.wind ? "Back on the wind, sir." : `Back on ${courseWords(Number(d.heading))}, sir.`;
    case "GivingWay": return `${d.up ? "Bearing up" : "Luffing"} to clear the ${d.name ?? "cutter"}, sir.`;
    case "BoatAnswersSignal": return `The ${d.name ?? "cutter"} answers our signal, sir.`;
    case "BoatBoardsStruck": return `The ${d.prize ?? "vessel"} has struck, sir: the ${d.name ?? "cutter"} is going alongside to take possession of her.`;
    case "BoatNoPrizeCrew": return `The ${d.prize ?? "vessel"} has struck, sir, but the ${d.name ?? "cutter"} has no prize crew left in her. Recall her, and she can take more men.`;
    case "SummonsRefused": return `${capital(theOf(String(d.name ?? "the vessel")))} makes no answer to our hail, sir.${d.runs ? " She's making sail." : ""}`;
    case "NextMeans": {
      const signal = d.recall ? "recall" : "signal";
      if (d.means === "hail") return `The ${d.name} hasn't made out our ${signal}, sir, and she's within hail. She answers the hail.`;
      if (d.means === "lantern") return `The ${d.name} will read no flags in this light, sir: I'm showing her a lantern.`;
      return `The ${d.name} hasn't answered our ${signal}, sir: I'm firing a gun with it.`;
    }
    case "BoatComesToRead": return `The ${d.name}'s standing toward us, sir, to make out our signal.`;
    case "AnchorLetGo": {
      const which = String(d.anchor).replace("-", " ");
      return d.refused ? `The ${which}'s cable is bent, sir, but I can't let go here: ${d.refused === "aground" ? "she's aground" : "it's down already"}.`
        : `I've let go, sir: the ${which} is down in ${countWords(Math.round(Number(d.depth) / FATHOM))} fathoms, and I'll veer to ${countWords(Math.round(Number(d.to) / FATHOM))}.`;
    }
    case "AnchorCarriedOut": {
      const which = anchorName(d.anchor as AnchorId);
      if (d.why === "afloat") return `She's afloat, sir, and I'll not send ${which} out.`;
      if (d.why) return `${which.replace("the", "The")} can't be carried out, sir: ${d.why === "no boat" ? "we've no launch for it now" : d.why === "too much sea" ? "there's too much sea for the launch" : "it's not to be had"}.`;
      return `The launch is free, sir, and she'll have ${which} laid out${d.way ? ` ${d.way}` : ""} in about ${minutesWords(Number(d.seconds))}.`;
    }
    case "BoatComesIn": return `We're stopped, sir, and the ${d.name ?? "cutter"}'s coming in alongside.`;
    case "BoatDroppingAstern": return `The ${d.name ?? "cutter"} is dropping astern, sir: she cannot keep up with us.`;
    case "BoatCourseRun": return `The ${d.name ?? "cutter"} has run her ${boatDistanceWords(Number(d.miles))}, sir, and lies on her oars.`;
    case "BoatTakesSignal": return `The ${d.name ?? "cutter"} answers our signal, sir: she's going to the ${d.prize ?? "vessel indicated"}.`;
    case "PrizeTaken": {
      const who = String(d.officer ?? "Mr Lisle"), Who = who.charAt(0).toUpperCase() + who.slice(1), men = countWords(Number(d.men ?? 5)), boat = String(d.boatName ?? "cutter");
      // Known before only by her rig or kind (T27): "The chasse-marée is ours, sir: her papers name her the Jeune Adèle."
      const ours0 = d.was ? `${capital(String(d.was))} is ours, sir: her papers name her ${theOf(d.name)}.` : `${capital(String(d.name))} is ours, sir.`;
      // Her own boat hailed for (T62): her captain, or her master, came across in it, and is ours.
      if (d.hailed) return `${ours0} ${Who} has gone across in her own boat with ${men} men, and our colours fly over hers. Her ${d.his ?? "master"} is aboard us with his papers, a prisoner. He has his orders: to keep two miles from the enemy.`;
      return d.tow
        ? `${ours0} ${Who} has gone aboard her with the last ${men} men, and taken the ${boat} in tow astern. He has his orders: to keep two miles from the enemy.`
        : `${ours0} ${Who} has put ${men} men aboard her, and our colours fly over hers. Her prize master has his orders: to keep two miles from the enemy.`;
    }
    case "PrizeAnswers": return `The ${d.name} answers, sir: our jack at her main.`;
    // Her own boat hailed for, seen coming across (T168): routine, told as each phase begins.
    case "HerBoatStage": {
      const Her = capital(theOf(d.name)), who = capital(String(d.officer ?? "Mr Lisle"));
      switch (d.stage) {
        case "lowering": return `${Her}'s getting her boat in the water, sir.`;
        case "across": return "Her boat's pulling across, sir.";
        case "alongside": return `Her boat's alongside, sir: her ${d.his ?? "master"}'s coming up the side with his papers.`;
        default: return `${who} is away to her with ${countWords(Number(d.men ?? 5))} men.`;
      }
    }
    case "PrizeSignalUnread": return `The ${d.name} has not answered our signal, sir: ${unreadWords({ ours: "yes", why: String(d.why ?? "too-far") })}.`;
    case "PrizeHoveTo": return `The ${d.name} has run her distance and hove to, sir.`;
    case "PrizeSentIn": return `Deck there! The ${d.name}'s hull down to the ${compassWords(Number(d.bearing))}, bound for ${d.port}.`;
    case "WreckSaved": {
      const sails = (d.sails as string[] | undefined) ?? [];
      const kept = sails.length ? `, and the ${sails.length === 1 ? sails[0] : `${sails.slice(0, -1).join(", ")} and ${sails.at(-1)}`} in the sail room` : "";
      return `The wreck's aboard, sir: the ${sectionName(String(d.section))} and its yards on the booms${kept}.`;
    }
    case "WreckPounding": return `The wreck's pounding her side, sir: it's stove a plank by the waterline. Cut it away, or it'll do it again.`;
    case "EscortBoarding": return `${capital(theOf(d.name))}'s coming to lay us aboard, sir: her boarders are mustering in her waist.`;
    case "EscortComesDown": return `${capital(theOf(d.name))}'s coming down on us, sir: I take it she means to draw us off ${d.consort ? theOf(d.consort) : "her consort"}.`;
    case "EscortHaulsWind": return `${capital(theOf(d.name))}'s hauling her wind, sir: she means to keep the weather gauge of us.`;
    case "EscortPressing": return d.why === "slack" ? `${capital(theOf(d.name))}'s bearing down on us, sir: ${d.laid ? "no gun of ours has borne on her these five minutes" : "our guns have been silent"}, and she takes us for beaten.` : `${capital(theOf(d.name))}'s bearing down on us, sir: she means to board.`;
    case "Fothered": return `The sail's fothered over the leak, sir: she's taking in a quarter of what she was. The men are back at their ${d.quarters ? "quarters" : "work"}.`;
    case "MastFished": return `The ${d.mast}'s fished, sir: she'll bear more than she did, though not what she was.`;
    case "PrizeGrapnels": return "Alongside her, sir: grapnels away!";
    case "PrizeFast": return `Fast, sir: she's lashed alongside. ${cap(String(d.officer ?? "Mr Lisle"))} is going across with ${countWords(Number(d.men ?? 5))} men.`;
    case "PrizeCastOff": return "Cast off, sir. She lies clear of us under her prize crew.";
    case "SignalGunFired": return `The gun to ${d.to === "windward" ? "windward" : "leeward"}, sir.`;
    case "GunRuse":
      if (d.why === "seen") return "She's seen through us already, sir: a gun won't mend it.";
      if (d.why === "no more") return "She'll wait no longer for us, sir, gun or no gun.";
      if (d.seen) return "She's seen through it, sir: her glasses are on us and she's not deceived. She'll not wait past the time she gave us.";
      return `She's taken our gun for a friend's, sir: her glass is off us a while. That's another ${Number(d.seconds) >= 60 ? "minute" : "half minute"}.`;
    case "FiredUnderFalseColours": return e.data?.none ? "We have fired with no colours flying, sir. It will be known; there's no undoing it." : "We have fired under French colours, sir. It will be known; there's no undoing it.";
    case "ConvoyEnded": return null; // the session closes the day (cli/session.ts)
    case "LookoutTells": return [lookoutPoints(world), lookoutTells(world)].filter(Boolean).join(" ");
    case "HullOpens": return Number(d.many) > 1 ? "There's more of them opening over the land, sir. You may see their hulls now." : "There's more of her opening over the land, sir. You may see her hull now.";
    case "LookEnded": return null; // the session closes the level (cli/session.ts)
    case "CaptainWanted": return wantedOnDeck(d);
    case "AloftDown": return `${d.officer} has come down from the masthead ${d.why === "quarters" ? "to his guns" : `to take the ${d.boatName}`}, sir.`;
    case "GunsFiredOut": return `The ${d.side} guns are out of powder, sir: each has fired its last round.${Number(d.inOther) > 0 ? ` The ${d.other} guns have ${countWords(Number(d.inOther))} round${Number(d.inOther) === 1 ? "" : "s"} in them still.` : ""}`;
    case "PortsAwash": return `The ${d.side} ports are under at every roll, sir: we cannot open them. ${Number(d.guns) === 1 ? "One gun" : `${cap(countWords(Number(d.guns)))} guns`} of the ${d.side} battery ${Number(d.guns) === 1 ? "is" : "are"} in.`;
    case "BoatStage": case "BoatInWater": case "BoatOutOfWater": return null; // for the log; `status` names the stage
    case "BoatHoistedOut": {
      // Hoisted out for a landing ordered meanwhile (NB16): she is away at once.
      if (!d.landing) return `The ${d.name}'s in the water, sir, manned and lying alongside ${d.side ?? "under our lee"}.`;
      const errand = d.landing === "take-off" ? `take off ${d.party} from ${d.place}` : `land ${d.party} at ${d.place}`;
      // Three minutes for each of them to be got down into her: she is not away yet (the rehearsal of mission 2, 2026-12-29).
      const goes = d.landing === "land" && d.sitting ? `is away to land ${d.party} at ${d.place}` : d.landing === "land" && d.passengers ? `is taking ${d.party} into her, to land them at ${d.place}` : `is away to ${errand}`;
      return `The ${d.name}'s ${d.alongside ? "alongside" : "in the water"}, sir, and ${d.officer} ${goes}${d.due !== undefined ? `: he looks to be back by ${aboutTimeWords(Number(d.due))}` : ""}.`;
    }
    case "SurfSeen": return surfSeenWords(d);
    case "SurfEased": return SURF_EASED;
    case "BeachWater": return `There's water enough at that beach till about ${aboutTimeWords(Number(d.till))}, sir, and the ${d.name} hasn't left us yet: it's become doubtful whether she can land the four.`;
    // A boat of ours sent in early has met the friends (before-light.ts).
    case "BoatMet": return d.dark ? `The ${d.name} has shown us her lantern from the beach, sir: she has met our friends there, and the soldiers are coming down to her now.` : `The ${d.name}'s people have met our friends on the beach, sir: I have them in the glass. The soldiers are coming down to her now.`;
    case "NoSuchBerth": return `There's no berth in ${numberWords(Number(d.asked))} fathoms near us that I'd trust, sir: I'll bring her to an anchor here.`;
    case "BoatLoaded": {
      const all = `${d.passengers ? "the" : "all"} ${numberWords(Number(d.count))}`;
      return d.out ? `${all.replace(/^./, (c) => c.toUpperCase())} are up out of the ${d.name} again, sir.` : `The ${d.name} has ${all} in her, sir, with their boxes.${d.light ? (d.waits ? " She'll shove off as soon as their friends' light shows." : " She'll lie here till their friends' light shows, and then I'll ask for your word to send her.") : d.waits ? "" : ` She'll shove off at your word. (send the ${d.name} ashore)`}`;
    }
    case "PartyAway": return d.again ? `The ${d.name}'s away again, sir, with the ${numberWords(Number(d.count))} in her.` : `The ${d.name}'s away, sir, with the ${numberWords(Number(d.count))} in her. The old gentleman desires me to thank you for his passage. The young woman felt the oars all along, to see that they were muffled, before she'd sit down.`;
    case "SurfFair": return SURF_FAIR;
    case "NightPlan": return `${d.dark ? "They'll show us their light as soon as the sun's down" : `Their light's due at ${d.hour}`}, sir, and ${d.near ? "we should see it from here" : "we're too far off to be sure of it: within two miles would do"}. One light from us, and they'll look for the boat${d.last === "only" ? `. If they've had nothing from us by ${d.until}, there'll be no water left for a boat to come to them, and there's no other night for it` : `; two, and they'll go home${d.leave ? `. If they've had nothing from us by nine, they'll go home too${d.last ? ", and this is the last night they come" : ", and come down again tomorrow night"}` : " and look for us tomorrow night"}`}.${d.soon ? " There's nothing to do till then but wait. (wait for the light)" : ""}`;
    case "ToldTomorrow": return d.told ? "Two lights shown, sir, and theirs has gone in: they've gone home." : `Two lights shown, sir. ${unseenWords((d.why ?? "far") as Unseen)}`;
    case "BoatSwamped": return `The ${d.name}'s swamped astern, sir, in this sea: we've had to cut her adrift.`;
    case "BoatSwampedAway": {
      const lost = Number(d.lost ?? 0);
      return `The ${d.name}'s swamped, sir! Her people are bailing her out.${lost ? ` ${lost === 1 ? "One man is" : `${numberWords(lost).replace(/^./, (c) => c.toUpperCase())} men are`} lost.` : ""}`;
    }
    case "BoatVeered": return d.hoisted ? `The ${d.name}'s hoisted in, sir, at her davits.` : d.room ? `The ${d.name}'s veered astern, sir, to let the ${d.room} in alongside: she tows on her painter. (recall the ${d.name})` : d.back ? `The ${d.name}'s veered astern, sir: she tows on her painter.` : `The ${d.name}'s in the water, sir, and veered astern: she tows on her painter, rigged and ready.`;
    case "BoatStowed": return `The ${d.name}'s stowed, sir.`;
    case "BoatClearedAway": return d.officer ? `The ${d.name}'s cleared away, sir, her crew mustered and armed, ${d.officer} to command.` : `The ${d.name}'s cleared away, sir: ready to hoist out.`;
    case "LaidAback": {
      const g = d.groups as string[];
      return g.length > 1 ? `The ${g.slice(0, -1).join(", ")} and ${g[g.length - 1]} topsails are aback, sir.` : `The ${g[0]} topsail is aback, sir.`;
    }
    case "BoatHeld": return d.kind === "hoist-out" ? `The ${d.name} is swayed out ready, sir: we'll lower her when ${d.fast ? "the stream eases" : "the way is off the ship"}.${d.choice ? (d.fast ? " (lower her now)" : " (heave to; or lower her now)") : ""}` : `The tackles are overhauled, sir: we'll hook on the ${d.name} when the way is off her.`;
    case "BoatAway": return `The ${d.name}'s away, sir.`;
    case "BoatMustering": return `The ${d.name}'s crew are mustering, sir, ${numberWords(Number(d.guns))} of them from the after guns' crews.${d.left}`;
    // The boat that waited her turn could not be hoisted out when the hands were free (T58).
    case "BoatNotHoisted": return d.why === "blowing too hard" ? `It's come on to blow too hard to ${d.kind === "clear-away" ? "clear away" : "hoist out"} the ${d.name}, sir: she stays where she is.`
      : d.why === "rope taken" ? `The boat rope's taken, sir: the ${d.name} waits until it is free.` : `The ${d.name} can't be hoisted out now, sir.`;
    // What the ship sees (the-captains-view.md, model 3): a new sail hailed, a thing lost in fog and found again.
    case "Sighted": if (d.letter) return `A sail, sir, ${describeRelative(Number(d.rel))}.${letterWords(String(d.letter))}`;
      if (d.light) return d.by === "masthead" ? `Deck there! A light, ${describeRelative(Number(d.rel))}.` : `A light, sir, ${describeRelative(Number(d.rel))}.`;
      return d.by === "masthead" ? `Sail ho! ${cap(describeRelative(Number(d.rel)))}.` : `A sail, sir, ${describeRelative(Number(d.rel))}.`;
    case "LostToSight": return `We have lost ${d.name} in the ${d.dark ? "dark" : "fog"}, sir.`;
    // The sky (night-and-boats.md, model 3): the officer of the watch on the light and the moon.
    case "LightFailing": return d.moon === undefined ? "The light's going, sir." : `The light's going, sir. The moon's up, bearing ${compassWords(Number(d.moon))}.`;
    case "DayBreaking": return "Day's breaking, sir.";
    case "MoonRose": return `Moon's rising, sir, bearing ${compassWords(Number(d.bearing))}.`;
    case "MoonSet": return "The moon's set, sir.";
    // A boat back from the beach (night-and-boats.md, model 7): her officer's report, passed on deck.
    case "ShotsOnBeach": return "Musketry on the beach, sir. I counted a dozen shots, and now there's nothing.";
    // The rounds at the cove (cove-rounds.ts).
    case "RoundsExpected": return roundsExpected(d);
    case "ShotsAtCove": return "Musket shots on the beach, sir! Five or six, and close together.";
    case "LandingReported": return d.party === RAIDERS_NAME ? null : landingWords(d); // the raid's leader reports for it
    // A boat of ours lost, or missed (NB15).
    case "BoatWrecked": return d.seen
      ? `The ${d.name} has struck, sir, ${describeRelative(Number(d.rel))}: she's on the rocks, and bilged.`
      : `Breakers and cries from the ${d.name}, sir, ${describeRelative(Number(d.rel))}: I fear she has struck.`;
    // Making for a place by the lead (shoal-stop.ts).
    case "MasterStandsOff": return d.seen ? `${fathomWords(Number(d.fathoms))}, sir: ${lowWords(Number(d.low))} at low water, and that's no water for her as near in as this. I know where we are, but I'll stand in no closer to ${d.place} here. I'm putting her about to stand back the way we came.` : `${fathomWords(Number(d.fathoms))}, sir: ${d.low === undefined ? "five" : lowWords(Number(d.low))} at low water, and I'll stand in no closer by the lead without a sight of ${d.place}: my reckoning may be out. I'm putting her about to stand back the way we came.`;
    // The night orders (night-orders.ts): the officer of the watch sends down for the captain.
    case "CaptainCalled": return `My compliments, sir, and ${calledFor(d)}. Will you come on deck?`;
    case "FerryCount": return ferryWords(d);
    case "FerryStory": return beachTold(d);
    case "BoatOverdue": return `The ${d.name} is overdue, sir. ${cap(String(d.officer))} looked to be back by ${aboutTimeWords(Number(d.due))}, and there's no sign of her.`;
    case "NightPatrol": return patrolWords(d);
    case "SeaMeeting": return sortieWords(d, world);
    case "Picket": return d.who ? picketWords(d, world) : null;
    // The corvette past us, or clear of us, is told of by what he makes of it (picket-watch.ts), and not as a fight that is over.
    case "DeckFight": return world.picket && d.what === "ended" && d.how === "parted" ? null : boardingWords(d, world);
    case "CliffNight": return cliffWords(d);
    case "FleetNight": return fleetNightWords(d);
    case "ServiceEnded": return d.cliff ? cliffEndWords(d) : d.how === "landed" && d.roused
      ? `${cap(String(d.party))} are ashore, sir, and the boat is back; but the coast is up${d.overtaken ? ", and I don't like their chances with soldiers on that beach" : ". They had a fair start of the soldiers"}.`
      : d.how === "landed"
      ? `${String(d.party).charAt(0).toUpperCase()}${String(d.party).slice(1)} are ashore, sir, and the boat is back: ${d.lit ? "landed, with our lights showing to all the coast" : d.spoken ? "landed, and the coast is quiet" : "landed unseen"}${d.met === false ? ", but no one met them on the beach" : ""}.${d.spoken === "answered" ? " The lugger stopped us, and took our answer." : d.spoken ? " The lugger challenged us, and lost us before she had an answer." : ""}`
      : d.how === "boat-out" || d.out ? `Day's breaking, sir, and the boat is not back. ${cap(String(d.party))} went in her, and we've no word of them.`
      // The pickup (mission-2-joined.md, J5).
      : d.how === "taken-off" ? `${String(d.party).charAt(0).toUpperCase()}${String(d.party).slice(1)} are aboard, sir, and the boat is back alongside.`
      : d.how === "left-ashore" ? `Day's breaking, sir, and ${d.party} are still ashore. We must stand off before we're seen.`
      // The gold lost in the surf (T175): the night, and the service, are over.
      // Left for another night by the captain's word (T178 part 2).
      // The one night of the pilot's channel: the men on that beach are not there in the morning.
      : d.how === "refused" && d.last === "only" ? "We've the passengers aboard still, sir, and those men are on that shore yet. There's no other night for them."
      : d.how === "refused" && d.unsignalled ? "We've left them on that beach looking for our boat, sir. They'll wait for her till near daylight."
      : d.how === "refused" && d.told ? "They've had our two lights, sir, and gone up from the beach. We'll come back tomorrow."
      : d.how === "refused" && d.last ? "That was the last of the three nights, sir, and they'll not come down again. We've the passengers aboard still, and Captain d'Auvergne must be told of it."
      // Where they keep no hour, or had gone up from the beach before (the-cliff-path.md).
      : d.how === "refused" && world.cliff ? "If they come down again tomorrow night, sir, we'll try it again then."
      : d.how === "refused" && d.home === "alarm" ? "They've gone home, sir. If they come down again tomorrow night, we'll try it again then."
      : d.how === "refused" ? (d.rough ? "We'll come back tomorrow, sir. Their friends will come down to the cove again, and I'd sooner try it with the sea gone down." : `${d.home ? "They've gone home, sir, and they'll" : "They'll go home at nine, sir, and"} come down again tomorrow night. We'll try it again then.`)
      : d.how === "capsized" ? `Everyone's aboard again, sir, and the boat is in. Without the gold there is nothing to land them for.`
      : d.fast ? `Day's breaking, sir, with ${d.party} still aboard and the ship fast ashore. They'll see us from the cliffs.`
      : `Day's breaking, sir, and ${d.party} are still aboard. We must stand off before we're seen.`;
    // The lantern signal from the shore (night-and-boats.md, model 5): the count of flashes the watch saw.
    // A battery ashore (batteries.md): its alarm and each gun are learned by its fire, and not told.
    case "BatteryAlarmed": case "BatteryFired": return null;
    case "ShutIn": return shutInWords(d);
    case "BatteryOpened": if (d.field) return gunOpensWords(world); return `${cap(String(d.name))} has opened on us, sir!`;
    case "LevelReminder": return String(d.words);
    case "AlarmSeen": return d.by === "fire" ? `A fire on ${d.name}, sir: their signal post. They've seen us.` : `Smoke on ${d.name}, sir. They've seen us.`;
    case "FurnaceSmoke": return `Smoke over ${d.name}, sir, thick and steady. That's a furnace: they're heating shot.`;
    case "BatterySlackened": return "Their fire's slackening, sir. I think we've driven them from their guns.";
    case "BatterySilenced": return `${cap(String(d.name))} is silent, sir.`;
    // The raid ashore (batteries.md, model 8), as the ship learns it: firing heard, colours seen, a rocket.
    case "PicketSeen": return d.dark ? `There's a fire on ${String(d.place)}, sir, and men moving before it.` : `Soldiers on ${String(d.place)}, sir, a dozen or so, and a sentry walking apart from them. It's a picket.`;
    case "RaidDiscovered": if (d.picket) return `Musket shots on ${String(d.place)}, sir! The picket has seen them, and the village will have heard it. If you recall them now, they have only to get back into the boats.`; return "Musket shots on the heights, sir! They've been seen.";
    case "RaidAssault": return `Firing at ${d.name}, sir! They're going in.`;
    case "RaidTaken": return d.dark ? `A rocket from ${d.name}, sir: they've carried it!` : `The colours are coming down at ${d.name}, sir! They've carried it.`;
    case "RaidRepulsed": return d.dark ? `The firing's died away at ${d.name}, sir, and no rocket.` : `The firing's stopped at ${d.name}, sir, and their colours still fly.`;
    case "RaidTurnedBack": return d.dark ? null : `The soldiers are up at ${d.name} before them, sir. Our people have turned back: they're coming down.`;
    case "RaidExplosion": return `An explosion at ${d.name}, sir! That's the magazine gone.`;
    case "RaidLanded": return d.dark ? null : `${d.waits ? "The first of the party are" : "The party's"} ashore at ${d.place}, sir${d.waits ? ", and lying close under the bank while the boats come back for the others" : ""}.`; // seen through the glass by day
    case "RaidTrip": return raidTripWords(d);
    case "RaidAtBeach": return d.dark ? null : "The party's down on the beach, sir."; // at night the deck cannot see it
    case "RaidAway": return `The party's going down into the ${d.boat}, sir.`;
    case "RaidPartyLost": return d.part
      ? (d.where === "boat" ? "There's no sign of the boat, sir, nor of those who were still to come off in her. I fear they're lost." : "The firing by the beach has died away, sir. I fear for those we had not brought off.")
      : d.where === "boat"
      ? "There's no sign of the boat, sir, nor of the party. I fear they're lost."
      : d.where === "battery"
      ? "The firing on the heights has stopped, sir, and their colours are still flying. Nobody's come down. I fear the party's taken."
      : "The firing by the beach has died away, sir, and nobody's come down to the boat. I fear the party's taken.";
    case "BoatGunsOpened": return boatGunsWords(d);
    case "RaidTroops": return "Musketry by the beach, sir: the troops are up!";
    case "RaidReported": return raidReportWords(d);
    case "RaidEnded": return null; // the session gives the letter and ends the level
    // Fire aboard (batteries.md, model 6).
    case "FireFound": return `Fire, sir! In the ${FIRE_PLACES[String(d.place)] ?? "hold"}. ${d.quarters ? "The firemen are at it." : "I'm turning the hands up to it."}`;
    case "FireSpreading": return d.aloft ? "The fire's come down on deck, sir! I've put more men to it." : "The fire's spreading, sir! I've put more men to it.";
    // T125: a course set alight by the guns' flash and wads; the sail trimmers are taken from the sails to it.
    case "CourseAfire": return `The ${String(d.name)} is afire, sir! I've men from the sails at it.`;
    // Another ship's course afire as our people see it (T125, seen.ts watchHerFires).
    case "HerFire": {
      const her = `${capital(theOf(d.name))}'s ${String(d.sail)}`;
      return d.how === "afire" ? `${her} is afire, sir!` : d.how === "deck" ? `The fire in ${theOf(d.name)}'s ${String(d.sail)} has come down on her deck, sir.` : `The fire in ${theOf(d.name)}'s ${String(d.sail)} is out, sir.`;
    }
    case "FireOut": return "The fire's out, sir.";
    // The master, his question of fighting sail unanswered with the enemy closing (T137, Q6).
    case "FightingSailTaken": return `I've hauled up the ${d.fore === "yes" ? "fore course" : "courses"}${d.light === "yes" ? " and taken in the topgallants" : ""}, sir, as she's closing.`;
    // The sails wetted again at quarters (T137, Q8), or by the captain's order.
    case "SailsWetted": return d.again ? "The sails are wetted again, sir." : "The sails are wetted, sir.";
    case "FireLost": return "The fire's reached the magazine, sir!";
    case "LandSighted": {
      // The land made out (NB12): by day its reach, at night a dark shore close; the nearest of it by the bow.
      const where = describeRelative(Number(d.rel));
      if (d.dark) return `The land, sir, ${where}: a dark shore against the sky${Number(d.nm) < 1 ? ", close" : ""}.`;
      const wide = Math.abs(norm180(Number(d.to) - Number(d.from))) >= 2 * POINT;
      return `Land in sight, sir, ${where}${wide ? `, from ${compassWords(Number(d.from))} to ${compassWords(Number(d.to))}` : ""}.`;
    }
    case "ShoreLight": {
      if (d.inCall) return null; // told in the call sent below (night-orders.ts)
      const n = Number(d.flashes), count = `${numberWords(n)} flash${n === 1 ? "" : "es"}`;
      return d.again ? `The light again, sir: ${count}.` : `A light on the shore, sir, ${describeRelative(Number(d.rel))}. ${count.charAt(0).toUpperCase()}${count.slice(1)}.`;
    }
    case "MadeOut": {
      // Her colours hauled down when she has struck: her striking is told once, by the officer who tells it (T27).
      const struck = world.convoy?.vessels.find((x) => x.id === d.id)?.state, beaten = world.ships.find((v) => v.id === d.id)?.rulings?.beaten;
      if (d.detail === "colours" && d.nation === null && (struck === "struck" || struck === "taken" || beaten)) return null;
      return `${madeOutWords(d)}${d.letter ? letterWords(String(d.letter)) : ""}`;
    }
    // Shown her stern in range of the glass (T156): her name as it is painted there, without "the".
    case "NameRead": return d.how === "stern" ? `She's showing us her stern, sir: ${String(d.name).replace(/^the /, "")}.`
      : `${capital(String(d.was))} is ${theOf(d.name)}, sir: I can read her name on her stern.`;
    case "SightedAgain": return d.by === "masthead" ? `Deck there! ${cap(String(d.name))} again, ${describeRelative(Number(d.rel))}.` : `${cap(String(d.name))} again, sir, ${describeRelative(Number(d.rel))}.`;
    case "BoatLyingTo": return `The ${d.name} has lowered her sails, sir: she lies to, waiting for our signal to come alongside and be hoisted in.`; // at the end of her course alone (recalling-the-boat.md, R1)
    case "SignalSeen": return `${ROLE_NAMES.lookout}: Deck there! ${cap(String(d.name))}'s made a signal.`;
    case "SignalRead":
      return d.late
        ? `${ROLE_NAMES["signal-midshipman"]}: I have ${possessive(d.name)} signal now, sir: number ${d.number}, ${d.words}. Answered, though late.`
        : d.repeat
          ? `${ROLE_NAMES["signal-midshipman"]}: ${cap(String(d.name))} repeats her signal, sir: number ${d.number}, ${d.words}. I have answered it.`
          : `${ROLE_NAMES["signal-midshipman"]}: Signal from ${d.name}, sir: number ${d.number}, ${d.words}. I have answered it.`;
    case "DistressRead": return `${ROLE_NAMES["signal-midshipman"]}: ${cap(String(d.name))}'s flying a signal of distress, sir: her ensign union down.`;
    case "RecallAnswered": return `${ROLE_NAMES["signal-midshipman"]}: ${cap(String(d.name))} answers our recall, sir.`;
    case "SignalExecuted":
      return d.read
        ? `${ROLE_NAMES["signal-midshipman"]}: ${possessive(cap(String(d.name)))} preparative is down, sir: she alters course.`
        : `${ROLE_NAMES["signal-midshipman"]}: ${cap(String(d.name))} has hauled down her preparative, sir: she carries out a signal I never made out.`;
    case "BoatAlongside": return d.manning ? `The ${d.name}'s alongside${d.side ? ` ${d.side}` : ""}, sir: her people are going down into her.` : d.side ? `The ${d.name}'s alongside ${d.side}, sir.` : `The ${d.name}'s alongside, sir, on her boat rope.`;
    case "BoatHookingOn": return d.refused ? `${ROLE_NAMES["first-lieutenant"]}: The ${d.name}'s alongside, sir, but it's blowing too hard to hoist her in: I'd not answer for her.`
      : `${ROLE_NAMES["first-lieutenant"]}: We're hooking on to the ${d.name}, sir, to hoist her in as you ordered.`;
    case "BoatStandingOff": {
      if (d.pulls) return `The ${d.name}'s pulling after us with her people in her, sir, and can't come up with us at this. At a knot and a half she could, and be emptied as we go. (make one and a half knots)`;
      // The captain has ordered a speed that she can be taken at, and the way is still coming off.
      if (d.coming && !d.riding) return `The ${d.name}'s coming off, sir, and will hook on to us as soon as we're down to ${mostWay(d)} knots.`;
      if (d.sands && d.most !== undefined) return `The ${d.name}'s coming off, sir${d.where === "off" ? `, ${rangeWords(Number(d.nm))} from us` : ""}, and she can't hook on to us with this way on. At ${mostWay(d)} knots she could, as we go; or she'll follow us out, and we can take her people in there. (make ${mostWay(d)} knots)`;
      if (d.sands) return `The ${d.name}'s coming off, sir${d.where === "off" ? `, ${rangeWords(Number(d.nm))} from us` : ""}. There's no room to lie to for her among these sands: she'll have to follow us out, and we can take her people in there.`;
      const slower = d.riding || d.most === undefined ? "" : ` At ${mostWay(d)} knots she could hook on as we go. (make ${mostWay(d)} knots)`;
      const kept = `she'll not come alongside ${d.riding ? "against this tide till it slackens" : "while we have this way on"}.${slower}`;
      return d.where === "unseen" ? `We can't see the ${d.name}, sir, but ${kept}`
        : d.where === "off" ? `The ${d.name}'s coming back, sir, and is ${rangeWords(Number(d.nm))} off: ${kept}`
        : `The ${d.name}'s standing by ${d.where === "near" ? "close to us" : "under our lee"}, sir: ${kept}`;
    }
    case "BoatStove": {
      const when = d.kind === "hoist-in" ? "as we hooked on" : "as she took the water";
      const none = !d.last ? "" : ` There's not a boat left that will swim: ${d.last === "take-off" ? "there's no taking them off tonight." : d.last === "only" ? "there's no landing them now." : "there's no landing tonight. (come back tomorrow)"}`;
      return (d.cause === "sea" ? `The ${d.name}'s stove, sir! The sea threw her against the side ${when}.`
        : `The ${d.name}'s stove, sir! She was dashed against the side ${when}: we have too much way on.`) + none;
    }
    case "GrapnelsParted": return `The grapnel ${Number(d.held) > 1 ? "lines have" : "line has"} parted, sir! She's away from us.`;
    case "Boarded": return `Boarders aboard her, sir. ${capital(String(d.name ?? objectName(world, d.object)))} is ours.`;
    case "Struck": return d.quiet ? null : d.how === "hard" ? `We've struck ${objectName(world, d.object)} hard, sir!`
      : d.how === "firm" ? `We've come against ${objectName(world, d.object)}, sir: a hard knock, but no harm done.`
      : `We're touching ${objectName(world, d.object)}, sir: gently.`;
    case "QuarrySlipped": return `${capital(String(d.name))} has slipped her buoy, sir, and is making sail. She bears away to the ${compassName(Number(d.course))}.`;
    case "MarkRounded": return `${objectName(world, d.mark)} rounded, sir: ${duration(Number(d.elapsed))}.`;
    case "GatePassed": return `Through the gate, sir: ${duration(Number(d.elapsed))}.`;
    case "WrongSide": return `We've gone the wrong side of ${objectName(world, d.mark)}, sir! It's to be left to ${d.side}. We must go back round it.`;
    case "FinishEarly": return `That's the line, sir, but ${objectName(world, d.next)} is still to round.`;
    case "LeadBegun": return "I have noted the time, sir: it runs until she is stowed again.";
    case "FiringBegun": return "First gun, sir. I have noted the time: it runs until the last shot falls.";
    case "BoatFouled": return `We have run foul of our own ${world.ships.find((v) => v.id === d.object)?.ship.name ?? "boat"}, sir!`;
    case "ExerciseFailed": return d.why === "ruled beaten"
      ? `The exercise is lost, sir: the umpires have ruled against us. ${rematchWords(world)}`
      : d.why === "powder spent"
      ? `Both ships have fired away all their blank, sir, and neither is ruled beaten. The exercise is over. ${rematchWords(world)}`
      : "Without her the exercise cannot be performed, sir.";
    case "Fouled": return `We're inside half a cable of the ${world.ships.find((v) => v.id === d.object)?.ship.name ?? "enemy"}, sir! The umpires will count it a foul.`;
    case "PenaltyTaken": {
      if (world.exercise?.kind === "engage" && d.object === world.exercise.engage.enemy) return `${cap(minutesWords(Number(d.seconds)))} added for the foul, sir.`;
      const boat = world.ships.find((v) => v.id === d.object);
      if (boat) return `${cap(minutesWords(Number(d.seconds)))} added for running foul of the ${boat.ship.name}, sir.`;
      const vessel = !!world.objects.find((o) => o.id === d.object)?.motion; // the quarry is struck, not touched
      return `${cap(minutesWords(Number(d.seconds)))} added for ${vessel ? "striking" : "touching"} ${objectName(world, d.object)}, sir.`;
    }
    case "TimeExpired": return `The time allowed is run out, sir: ${allowedWords(Number(d.limit ?? world.exercise?.limit))}.${world.exercise?.kind === "engage" ? ` ${rematchWords(world)}` : ""}`;
    case "StationTaken": return "Hove to by our station, sir. Holding her here.";
    case "StationLost": return "She's drifted off her station, sir.";
    case "Finished": {
      const elapsed = Number(d.elapsed), pen = Number(d.penalties), total = Number(d.total);
      const ex = world.exercise;
      if (ex?.kind === "mark") return markFinished(ex, elapsed, d.withinLimit !== false);
      if (ex?.kind === "engage") return engageFinished(world, ex, Number(d.total), d.withinLimit !== false);
      const lead = ex?.kind === "lead" ? ex.result?.lead ?? null : null;
      const time = lead ? `${duration(elapsed)}${pen > 0 ? `, and ${leadPenaltyWords(lead, pen)}: ${duration(Math.round(total))}` : ""}`
        : `${duration(elapsed)}${pen > 0 ? `, and ${duration(pen)} for touching marks: ${duration(total)}` : ""}`;
      const limit = world.exercise?.limit ?? null, par = world.exercise?.par ?? null;
      const remark = (par === null ? "" : ` ${againstPar(total, par)}`) + (lead ? ` ${leadRemark(lead)}` : "");
      if (limit === null) return `Finished, sir! ${time}.${remark}`;
      return d.withinLimit === false
        ? `Finished, sir: ${time}, outside the ${allowedWords(limit)} allowed.${remark}`
        : `Finished, sir! ${time}, inside the ${allowedWords(limit)} allowed.${remark}`;
    }
    default: return null;
  }
}

/** The master's remark as the enemy strikes (gunnery.md, demo step 7): the time, the losses ruled on both sides, the powder. */
function engageFinished(world: World, ex: Exercise & { kind: "engage" }, total: number, within: boolean): string {
  const p = ex.progress, her = world.ships.find((v) => v.id === ex.engage.enemy)?.ship.name ?? "enemy";
  const limit = ex.limit === null ? "" : `, ${within ? "inside" : "outside"} the ${allowedWords(ex.limit)} allowed`;
  const fouls = p.fouls ? `, with ${p.fouls === 1 ? "a foul" : `${countWords(p.fouls)} fouls`} counted against us` : "";
  const ours = p.menOut || p.gunsOut ? `${countWords(p.menOut)} of our people${p.gunsOut ? ` and ${countWords(p.gunsOut)} ${p.gunsOut === 1 ? "gun" : "guns"}` : ""} ruled out of action` : "not a man of ours ruled out of action";
  const par = ex.par !== null ? ` ${againstPar(total, ex.par)}` : "";
  return `The ${her} has struck, sir: ${duration(total)} from the start${limit}${fouls}. ${cap(ours)}, against ${countWords(p.herMen)} of hers; we fired ${countWords(p.powderUsed)} rounds of blank.${par}`;
}

/**
 * At the mark (D6; the-mark-scored.md, K4): the first lieutenant's tally when the last shot has fallen:
 * "The last shot's fallen, sir: 88 rounds in 6 minutes 40 seconds, inside the 1 hour allowed; 41 close
 * enough to be called effective; 2 on the mark, 1 through the canvas and 1 in the cask." Par is not told.
 */
function markFinished(ex: Exercise & { kind: "mark" }, elapsed: number, within: boolean): string {
  const p = ex.progress;
  const limit = ex.limit === null ? "" : `, ${within ? "inside" : "outside"} the ${allowedWords(ex.limit)} allowed`;
  const near = p.near ? `; ${p.near} fired from nearer than ${Math.round(ex.mark.minRange / 0.9144 / 50) * 50} yards, and not counted` : "";
  const tally = `${p.effective} close enough to be called effective; ${p.hits} on the mark, ${p.canvas} through the canvas and ${p.cask} in the cask${near}`;
  const kept = p.kept ? `, and ${p.kept} left in the guns` : "";
  return `The last shot's fallen, sir: ${p.fired} rounds in ${duration(elapsed)}${kept}${limit}; ${tally}.`;
}

/** "fore, main and mizzen topgallant masts"; "jib-boom and main topmast". */
function listSections(ids: string[]): string {
  const names = ids.map(sectionName);
  for (const suffix of [" topgallant mast", " topmast"]) {
    if (names.length > 1 && names.every((n) => n.endsWith(suffix))) {
      return `${andList(names.map((n) => n.slice(0, -suffix.length)))}${suffix}s`;
    }
  }
  return andList(names);
}

/** An object's name; on the working-up board, one outside the trial in hand is named by its station. */
function objectName(world: World, id: unknown): string {
  const o = world.objects.find((x) => x.id === id);
  if (!o && id === world.patrol?.id) return "the lugger"; // nobody has read her name
  if (!o) return world.ships.find((v) => v.id === id)?.ship.name ?? String(id);
  const sid = stationOf(o.id), ex = trialInHand(world);
  if (!world.board || !sid || (ex && exerciseObjects(ex).includes(o.id))) return o.name;
  const short = world.board.stations.find((st) => st.id === sid)?.short ?? sid;
  return `${o.name} at the ${short} station`;
}

/** "1 hour 18 minutes", "18 minutes 30 seconds", "45 seconds". */
/**
 * The offer of a rematch when the sham fight is lost (the user, 2026-12-08: "mildly ahistorical"). The
 * level begun again draws a new seed: another day, another wind, and another captain in the Circe. In
 * working up the board lays the fight again the next day.
 */
export function rematchWords(world: World): string {
  const how = world.board
    ? "end the day, and she will be waiting for us tomorrow, in another wind and under another captain"
    : "quit, and start the sham fight again: another day, another wind, another captain";
  return `We have lost this round, sir. If you want a rematch, the Admiralty will likely grant it (${how}).`;
}

export function duration(seconds: number): string {
  const s = Math.round(seconds);
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, r = s % 60;
  const unit = (n: number, one: string) => (n ? `${n} ${one}${n === 1 ? "" : "s"}` : "");
  return [unit(h, "hour"), unit(m, "minute"), unit(r, "second")].filter(Boolean).join(" ") || "0 seconds";
}


const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/**
 * Sail or helm ordered at anchor (T93, item 4; T223): how she lies and why she cannot be sailed, and the offer to weigh
 * first; or, a slow speed ordered on a slack cable, to lay her back on it. The orders he names are typed as given.
 */
function ridingSailWords(f: Record<string, string | undefined>, orders: OrderSpec[]): string {
  if (f.back) return `The cable's slack yet, sir, and the anchor hasn't bitten. Shall I ${f.sail ? "back the topsails, and lay her back on it" : "let her drive back on it, and check the cable as it runs,"} till it bites? (lay her back on her cable; or, to sail her, weigh anchor)`;
  const why = f.laying ? "I'm laying her back on her cable now, sir, and she'll soon be brought up."
    : f.slack ? "The anchor's down, sir, and she can't be sailed with it on the ground: she'd only run round her cable and foul it."
    : `She's riding to her anchor, sir${f.lies ? `, head to ${f.lies === "stream" ? "the stream" : "wind"}` : ""}, and can't be sailed while it holds her.`;
  const then = orders.map((x) => (x.kind === "make-sail" ? `set ${x.preset}` : x.kind === "full-and-by" ? `sail ${describeOrder(x)}` : describeOrder(x))).join(", then ");
  const n = Number(f.minutes), weigh = `Shall I weigh ${f.laying ? "instead" : "first"}, and then ${then}? That's ${countWords(n)} minute${n === 1 ? "" : "s"} at the capstan.`;
  const or = [`slip the cable, ${f.buoyed ? "which is buoyed, to be free directly" : "and we'll buoy it, to be free in a minute"}`,
    ...(f.slack && !f.laying ? ["lay her back on her cable, to make the anchor bite"] : f.slow && !f.slack ? ["veer more cable, if it's that you want"] : [])];
  return `${why} ${weigh} (Or: ${or.join("; or ")}.)`;
}

const laidName = (id: unknown): string => anchorName(String(id) as AnchorId);

/** The master sets her time against his own, in words: "Smartly done, sir." */
/** Following the boat: what the seconds added were for. */
function leadPenaltyWords(m: LeadMeasures, penalties: number): string {
  const off = Math.round(m.offStation), touches = Math.round(penalties - m.offStation);
  const parts: string[] = [];
  if (off > 0) parts.push(`${duration(off)} for the time out of her station`);
  if (touches > 0) parts.push(`${duration(touches)} for ${m.blows ? "running foul of the boat" : "touching the mark boat"}`);
  return parts.join(", and ");
}

/** Following the boat: the master's account of the station kept, the turns and the signals. */
export function leadRemark(m: LeadMeasures): string {
  const said: string[] = [];
  if (m.led > 0) said.push(`She was in her station ${duration(Math.round(m.led - m.offStation))} of the ${duration(Math.round(m.led))} the boat led us`);
  if (m.turns > 0) said.push(m.followed === m.turns ? `turned where she turned at ${m.turns === 1 ? "her one turn" : `each of her ${numberWord(m.turns)} turns`}` : `turned where she turned at ${numberWord(m.followed)} of her ${numberWord(m.turns)} turns`);
  if (m.signals > 0) {
    said.push(m.answered === 0 ? `answered none of her ${numberWord(m.signals)} signals`
      : `answered ${m.answered === m.signals ? (m.signals === 1 ? "her signal" : `each of her ${numberWord(m.signals)} signals`) : `${numberWord(m.answered)} of her ${numberWord(m.signals)} signals`}, in ${Math.round(m.answerMean ?? 0)} seconds on the average`);
  }
  if (!said.length) return "";
  return `${said.length > 1 ? `${said.slice(0, -1).join("; ")}; and ${said[said.length - 1]}` : said[0]}, sir.`;
}

const SMALL_NUMBERS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const numberWord = (n: number) => SMALL_NUMBERS[n] ?? String(n);

/**
 * Her time against his own, in words: par itself is never told (the user, 2026-12-11). Inside it, "smartly
 * done"; within the creditable margin, a fair time; beyond it, slow.
 */
function againstPar(total: number, par: number): string {
  if (total <= par) return "Smartly done, sir.";
  if (total <= par * CREDITABLE) return "A fair time, sir, though it can be done quicker.";
  return "Slow, sir.";
}

/** A boat by the id in an order for her. */
const boatCalled = (id?: string) => (id === "jolly-boat" ? "jolly boat" : id === "launch" ? "launch" : "cutter");
const andList = (xs: string[]) => xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`;

function tackOf(world: World): string {
  const w = world.wind.meanDir + world.wind.veer;
  const twa = ((w - ours(world).ship.heading + 540) % 360) - 180;
  return twa >= 0 ? "starboard" : "larboard";
}

/** A short report while time is compressed, comparing with the last report. */
export function progressReport(v: CaptainView, prev: CaptainView | null): string {
  const trend = !prev ? "" : v.speedKn > prev.speedKn + 0.5 ? ", gathering way" : v.speedKn < prev.speedKn - 0.5 ? ", losing way" : "";
  const kn = Math.abs(v.speedKn);
  const knots = `${kn % 1 === 0 ? kn.toFixed(0) : kn.toFixed(1)} ${kn === 1 ? "knot" : "knots"}`;
  const speed = v.speedKn === 0 ? "no way on her" : v.speedKn < 0 ? `making sternway, ${knots}` : knots;
  // The bell is named only in the minute it is struck, at the half hour (the-convoy-orders.md, 3).
  const struck = Math.floor(v.t / 60) % 30 === 0;
  let s = `${struck ? shipsTime(v.t) : clockTime(v.t)}: ${v.pointOfSail === AT_ANCHOR || v.pointOfSail === AGROUND ? v.pointOfSail : `${speed}${trend}, ${v.pointOfSail}`}.`;
  if (v.mark) s += ` The mark bears ${v.mark.bearingName}, ${v.mark.distanceNm} miles.`;
  const doing = besides(v);
  if (doing) s += ` (${doing})`;
  return s;
}

/** A kind of finding in words, for the status line and the like. */
/** "six fathoms, eleven with the tide": the chart's figure as printed, then the water it gives now (the raid by night). */
function chartWithTide(f: Readonly<Record<string, string>>): string {
  const now = fathomWords(Number(f.chart)).toLowerCase();
  if (f.paper === undefined) return now;
  // With the tide, to the whole fathom: "a quarter less fourteen with the tide" was more than the chart can say.
  const paper = fathomWords(Number(f.paper)).toLowerCase(), tide = Math.round(Number(f.chart));
  return tide === Number(f.paper) ? paper : `${paper}, ${numberWords(tide)} with the tide`;
}

/** Up with a waypoint this near (m) she is at it; and he says how sure he is when his doubt is more than this (m). ESTIMATES. */
const AT_MARK = 100;
/** A cast this recent (s) is the depth the master gives on reaching a place in the orders. */
const ARRIVAL_CAST_S = 180;

export const FINDING_NAMES: Record<FindingKind, string> = {
  "studding-forward-of-beam": "studding sails forward of the beam", headed: "headed", "could-carry-more": "more sail she could carry",
  "pressed-hard": "pressed hard", "standing-into-danger": "standing into danger",
  "let-go-here": "letting go the anchor here", "sail-at-anchor": "sail set at anchor",
  "pilot-chart": "the pilot's pencil on the chart", "pilots-ground": "ground the pilot knows", "set-off-course": "set off her course by the tide", "tide-against": "the tide about to turn against us", "doubtful-berth": "the lead against the berth", "dries-here": "the anchor let go where the tide will leave her", "lie-outside": "lying outside the sands", "set-to-leeward": "set to leeward of the entry", "row-her": "a move ordered with no sail set and the sweeps in", "line-first": "sail set close to the lee sand", "off-the-line": "the pilot's marks open", "near-entry": "the entry somewhere near", "coming-in-one": "the pilot's marks closing", "pool-near": "the pool close ahead", "on-the-bar": "the bar, and the pool beyond it", "short-of-pool": "anchoring short of the pool", "bar-water": "the water on the bar", "channel-pace": "the pace to take her in at", "go-about": "your mark to go about", "turn-first": "her head turned before she weighs", "jolly-offered": "the jolly boat to light us out", "lights-open": "the two lights open",
  "shoal-water": "shoal water ahead", "course-again": "going back to what was ordered", "sound-in": "standing in unsure of our place", "less-than-chart": "less water than the chart", "no-bottom-where-chart": "no bottom where the chart has soundings", "leadsman-at-anchor": "the leadsman still calling at anchor", "shoaling-fast": "the lead shoaling fast", "little-under": "little water under her", "losing-water": "the water falling where she lies", "stern-bank": "her stern and the bank", "setting-down": "setting down on the land", "lee-shore": "losing ground on a lee shore", "enemy-shot": "the enemy's shot changed", "wrong-side": "a mark on the wrong hand",
  "finish-early": "finishing early", overstood: "standing on too far", "not-making-ground": "ground made",
  "time-at-risk": "the time allowed", "losing-station": "losing the station",
  "give-up-chase": "giving up the chase", "give-up-search": "giving up the search", "board-done": "every exercise performed", "next-station": "the next station",
  "shaking-canvas": "canvas shaking itself to pieces", "flogging-in-gear": "canvas flogging in its gear",
  "coming-up-hard": "coming up on her too fast", "to-quarters": "beating to quarters", "stand-down": "beating the retreat",
  "anchor-to-wait": "an anchorage to wait in", "buoy-offered": "buoying the cable",
  "on-the-sand": "what the tide will do for her", "press-off": "the sail on her, aground", "tide-lost": "lying on the sand till the morning tide", "time-to-weigh": "weighing in time for the bar", "boats-to-come": "lying to for the boats",
  "broadside-offered": "her broadside turned to that gun",
  "surf-counsel": "the surf on the beach", "no-light": "no light seen from the shore", "early-for-men": "nobody seen on the beach", "leave-aboard": "M. de Kergoat's men", "four-next": "the passengers", "launch-offered": "the launch for the soldiers", "boat-idle": "the boat with no orders", "no-word-ashore": "our friends on the beach", "light-unanswered": "their light not answered", "lights-showing": "our lights showing", "stand-in-offered": "making for the place in your orders", "seats-offered": "the passengers into the boat", "boats-ready": "getting the boats ready", "call-offered": "waiting for their light", "sail-for-stream": "more sail against the stream", "wrong-ship": "the ship your orders named", "guns-idle": "the guns idle under fire", "leave-the-night": "leaving the landing for another night", "friends-gone": "our friends gone home for the night", "battery-height": "a battery on a height", "battery-low": "a battery low or without works", "run-out": "running out the guns", "draw-shot": "another shot in the guns", "allowance-fired": "the shot allowed fired", "false-colours": "firing under false colours", "pumps-wanted": "men wanted at the pumps", "men-from-guns": "men for the pumps from the guns", "hands-wanted": "the carpenter wanting hands", "tow-offered": "a tow for a vessel that cannot make sail", "riding-hard": "riding hard at anchor", "anchor-driving": "driving at anchor", "stream-offered": "the stream anchor carried out, aground", "cables-unbent": "the cables not bent in soundings", "slip-offered": "an enemy in sight at anchor", "spring-offered": "a battery bearing on her at anchor, or an enemy at anchor the broadside does not bear on", "riding-sail": "sail or helm ordered at anchor", "repel-offered": "her boarders mustering to lay us aboard", "her-boat-offered": "a struck vessel hailed to send her boat", "close-to-hail": "closing a struck vessel to hail her", "prize-waiting": "a struck vessel waiting for a boat", "convoy-lost": "the convoy out of sight", "leave-the-day": "the rest of the day left to the officers", "make-for-port": "making for the rendezvous, both escorts struck", "rake-coming": "being raked", "rake-officer": "an officer to the guns she will rake", "beyond-good-work": "firing beyond our guns' good work", "yaw-beyond": "yawing to fire beyond the guns' best work", "heel-against": "the heel against the guns", "fighting-sail": "the courses set as she closes an enemy",
  "signal-unread": "a signal he cannot read", "signals-blind": "lying where her signals cannot be read",
  "recall-unanswered": "the recall unanswered",
  "will-miss-stays": "a tack she will not stay through", "in-irons": "lying in irons",
  "way-on-for-boat": "too much way on for the boat", "hook-on-with-way": "hooking on with way on", "boat-waiting": "the boat waiting for our signal", "boat-coming-back": "the boat coming back, the ship not hove to", "leaving-boat": "the ship running from her own boat", "boat-no-nearer": "the boat no nearer to us",
  "aback-strain": "a mast that will not stand its sails aback", "nothing-aback": "nothing will lie aback with the wind aft",
  stalled: "lying stalled", griping: "griping up", "out-of-balance": "out of balance, damaged aloft", "spare-wanted": "a split sail with a spare below", "storm-canvas": "storm canvas for a gale, or the ordinary again", "spares-below": "the spare topsails below at quarters", "spares-aloft": "the spare topsails still in the tops", "refit-wanted": "the rig badly cut, the enemy not pressing", "refit-in-reach": "an enemy within reach while refitting", "refit-followed": "not getting clear of an enemy to refit", "stay-gone": "a mast unstayed", becalmed: "becalmed, her sweeps in", "sails-drawing": "the sails drawing, the sweeps out", "out-ranged": "an enemy's long guns reaching us in a calm", "sweeps-tiring": "the men at the sweeps tiring", "cannot-lie": "a course she will not lie",
};

export { ROLE_NAMES };

/** The signal midshipman's answer to "what was her signal?" (midshipman.ts, `lastSignal`). */
export function lastSignalWords(ls: LastSignal): string {
  const mid = `${ROLE_NAMES["signal-midshipman"]}: `;
  switch (ls.state) {
    case "none": return `${mid}No signal has been made to us, sir.`;
    case "unread": return `${mid}${cap(ls.name)} has a signal flying, sir, but I have not made it out${ls.why ? `: ${unreadWords({ why: ls.why })}` : " yet"}.`;
    case "read": {
      const turn = ls.turn === "pending" ? " Her preparative is still up: she has not turned yet." : ls.turn === "done" ? " She has turned." : "";
      return `${mid}${possessive(cap(ls.name))} last signal, sir, at ${clockTime(ls.at)}: number ${ls.number}, ${ls.words}.${turn}`;
    }
  }
}

/** Why a hoist cannot be read, in the midshipman's words (midshipman.ts: the facts of his matters). */
function unreadWords(f: Record<string, string>): string {
  if (f.ours) { // our own flags, to her eye
    if (f.why === "edge-on") return f.toward === "no" ? "our flags blow straight away from her" : "our flags blow straight toward her";
    if (f.why === "too-far") return "she is too far off to read it";
  }
  switch (f.why) {
    case "edge-on": return f.toward === "no" ? "her flags blow straight away from us" : "her flags blow straight toward us";
    case "too-far": return "she is too far off for my glass";
    case "thick-weather": return "the weather is too thick";
    case "smoke": return "the smoke hides her";
    case "dark": return "it is too dark";
    default: return "I cannot tell why";
  }
}

/** The remedy he proposes for it, as a question; empty if he has none. */
function remedyWords(f: Record<string, string>): [string, string] {
  switch (f.remedy) {
    case "close": return [" Shall we close her, sir?", "Shall we close her?"];
    case "astern": return [" Shall we take station astern of her, sir?", "Shall we take station astern of her?"];
    case "windward": return [" Shall we haul out to windward of her wake, sir?", "Shall we haul out to windward of her wake?"];
    case "leeward": return [" Shall we bear away to leeward of her wake, sir?", "Shall we bear away to leeward of her wake?"];
    // Our own flags to our boat (T147, 6): the ship put where they stand open to her.
    case "abeam": return [" Shall we take station on her beam, sir, where she can read our flags?", "Shall we take station on her beam?"];
    case "gun": return [` Shall I fire a gun with ${f.signal || f.prize ? "it" : "the recall"}, sir?${f.quiet ? " It will be heard for miles." : ""}`, `Shall I fire a gun with ${f.signal || f.prize ? "the signal" : "the recall"}?`];
    case "quarter": return [" Shall we take station on her quarter, sir, where she can read our flags?", "Shall we take station on her quarter?"];
    default: return ["", ""];
  }
}

/** "right ahead", "two points on the starboard bow": where an object bears from her now. */
function bearingWords(world: World, id: unknown): string {
  const o = world.objects.find((x) => x.id === id);
  if (!o) return "ahead";
  return describeRelative(relativeBearing(ours(world).ship, o));
}

/**
 * The question an officer ends with for a proposal: the sentence he speaks, and the question alone
 * for the call for orders. A movement of the ship is "Shall we...?" (period-language.md, note 1); the
 * first lieutenant proposing that the master con her names him.
 */
function asks(p: OrderSpec | null | undefined, f: Record<string, string>, role: OfficerRole): [string, string] {
  if (!p) return ["", ""];
  const q = (body: string, short = body): [string, string] => [`${body}, sir?`, `${short}?`];
  const master = role === "first-lieutenant" ? "Shall the master" : null;
  switch (p.kind) {
    case "round": return master ? q(`${master} take her round ${p.name}, leaving it to ${p.side}`, `${master} round ${p.name} to ${p.side}`) : q(`Shall we take her round it, leaving it to ${p.side}`, `Shall we round ${p.name} to ${p.side}`);
    case "steer": if (f.clearOf) return q(`Shall we come back to ${courseWords(p.heading)}`);
      if (f.out) return q(`Shall I turn her head to ${compassWords(p.heading)}`);
      return f.back ? q("Shall we put her about and stand back the way we came") : f.alter ? q(`Shall we alter course ${f.alter}`) : q(`Shall we steer ${courseName(p.heading)}`);
    case "sail-course": return q(`${master ?? "Shall we"} sail the rest of the course`);
    case "make-for": return p.target === "rendezvous" ? q("Shall we stand in for the rendezvous") : q(`${master ?? "Shall we"} make for ${p.name}`);
    case "bring-to": return q(`Shall we bring her to again by ${p.name}`);
    case "tack": return f.mark ? ["Shall we?", "Shall we go about?"] : q("Shall we go about");
    case "sweeps": if (p.guns) return q(`Shall I turn her head to ${compassWords(p.turn!)}`);
      if (p.turn !== undefined) return q(`Shall I get the sweeps out, and turn her head to ${compassWords(p.turn)}`);
      return p.work === "in" ? ["Shall I lay in the sweeps?", "Shall I lay in the sweeps?"]
      : p.work === "relieve" ? ["Shall I relieve them with fresh hands?", "Shall I relieve them?"]
      : role === "first-lieutenant" ? ["Shall we sweep down on her? It will cost the after guns' crews.", "Shall we sweep down on her?"]
      : ["Shall I get the sweeps out?", "Shall I get the sweeps out?"];
    case "refit": if (f.range) return ["Shall I stand away out of her reach?", "Shall I stand away out of her reach?"];
      return [`Shall we haul off and refit? About ${roughMinutes(Number(f.seconds))} hove to.`, "Shall we haul off and refit?"];
    case "heave-to": return f.roundTo ? ["Shall I round to?", "Shall I round to?"] : q("Shall we heave to");
    case "bend": if (p.storm !== undefined) return p.storm ? ["Shall I bend the storm canvas?", "Shall I bend the storm canvas?"] : ["Shall I bend the ordinary canvas again?", "Shall I bend the ordinary canvas again?"];
      if (p.up) return ["Shall I have them got up into the tops, ready to bend?", "Shall I have the spare topsails got up?"];
      if (p.down) return f.foe ? ["Shall I strike them below all the same?", "Shall I strike the spare topsails below?"] : ["Shall I have them struck down into the sail room?", "Shall I strike the spare topsails below?"];
      return [`Shall I have ${f.plural === "yes" ? "them" : "it"} bent? About ${roughMinutes(Number(f.seconds))}${f.men ? `, with ${countWords(Number(f.men))} men off the sails` : ""}.`, `Shall I have ${f.plural === "yes" ? "them" : "it"} bent?`];
    case "shiver": return p.groups.length === 1 && p.groups[0] === "spanker" ? q(`Shall I brail up ${p.name}`) : q(`Shall I shiver ${p.name}`);
    case "handle-sail": if (f.fore || f.light) { const ask = fightingSailAsk(f); return [ask, ask]; }
      if (f.balance) {
      const doing = doingWords(f.balance, f.name ?? "sail", f.foreAft === "yes"); // "hauling down the flying jib": asked as "Shall I haul down the flying jib"
      return q(`Shall I ${doing.replace(/^(\w+)ing /, (_m, v: string) => `${BASE_VERB[v] ?? v} `)}`);
    }
      return q(`Shall we ${describeOrder(p)}`);
    case "under-way": {
      const tack = p.tack ?? f.tack;
      if (f.how === "stand-off") return q("Shall I fill and stand off");
      if (f.how === "weighed") return q(`Shall I cast her on the ${tack} tack${f.clear ? ", clear of the land," : ""} and get her under way`);
      return q(f.how === "irons" && tack ? `Shall I box her off onto the ${tack} tack and get her under way` : "Shall I get her under way");
    }
    case "quarters": return q(p.beat === "to" ? "Shall I beat to quarters" : "Shall I beat the retreat");
    case "guns": return [`Shall I run out the ${p.side} guns?`, `Shall I run out the ${p.side} guns?`];
    case "cease-fire": return ["Shall I cease firing?", "Shall I cease firing?"];
    case "tow": { const ask = "Shall we take her in tow?"; return [ask, ask]; }
    case "anchor": {
      const d = p.deck;
      // Asked of an anchor let go short of the pool, with none down: "Shall I let go another anchor?" was asked (T284).
      if (f.now !== undefined && f.want !== undefined && d.what === "let-go") return ["Will you let go the anchor all the same?", "Will you let go the anchor all the same?"];
      const ask = d.what === "veer" ? "Shall I veer to the long service?" : d.what === "let-go" ? `Shall I let go ${f.next ?? "another anchor"}?`
        : d.what === "weigh" ? "Shall I weigh the anchor?"
        : d.what === "bend" ? (d.anchor ? "Shall I have its cable bent, to carry it out?" : f.unbent === "yes" ? "Shall I have the cables bent, to let go while there's room?" : "Shall I have them bent?")
        : d.what === "come-to" && f.fathoms && f.ground !== "land" && f.ground !== "shoal" ? "Shall I let go the anchor?" : d.what === "come-to" ? "Shall I bring her to an anchor while there's room?" : d.what === "buoy" ? "Shall I buoy the cable, so we can slip it if she drags?" : d.what === "slip" ? (f.buoyed ? "The cable's buoyed: shall I slip it?" : "Shall I slip the cable and buoy it?") : d.what === "spring" ? "Shall I put a spring on the cable?"
        : d.what === "kedge" ? `Shall I carry out ${f.anchor ?? "the stream anchor"} ${d.toward !== undefined ? `${f.way}, across the channel?` : `${d.ahead ? "ahead" : "astern"}, the way she came on?`}` : d.what === "shift" ? "Shall I shift her berth?" : "Shall I see to the anchors?";
      return [ask, ask === "Shall I have them bent?" ? "Shall I have the cables bent?" : ask];
    }
    case "repel-boarders": { const ask = "Shall I call away the boarders and pikemen to repel them?"; return [ask, ask]; }
    case "draw": { const ask = `Shall I draw it and load ${f.all === "no" ? "them " : ""}with ${SHOT_NAMES[p.shot]}${f.clearing === "yes" ? " as she clears for action" : ""}?`; return [ask, ask]; }
    case "deep-sea-lead": { const ask = f.hove ? "Shall I get a cast of the deep-sea lead?" : "Shall I heave her to for a cast of the deep-sea lead?"; return [ask, ask]; }
    case "sound-in": { const ask = "Shall I shorten sail and sound our way in?"; return [ask, ask]; }
    case "leadsman-out": return ["Shall I take him out? The anchor watch will feel for her dragging.", "Shall I take the leadsman out of the chains?"];
    case "morning-tide": { const ask = f.sand ? "Shall I have the bowers carried out, to heave her off on the morning tide?" : "Shall I make her ready to sit down, and we'll take her out on the morning tide?"; return [ask, ask]; }
    case "guide": return ["Shall I send her?", "Shall I send the jolly boat?"];
    case "answer-light": { const ask = "Shall I show them one light?"; return [ask, ask]; }
    case "darken": { const ask = "Shall I darken ship?"; return [ask, ask]; }
    case "tell-tomorrow": { const ask = f.seen ? "Shall I show them two lights first, for tomorrow night?" : "Shall we lie here till it shows, and answer it with two lights, for tomorrow night?"; return [ask, ask]; }
    case "take-his-men": return ["", ASKS_IN_SHORT];
    case "send-early": if (f.back) return ["Shall I send her in again?", `Shall I send the ${f.name} in again?`];
      if (f.count && !f.lies) return ["Shall I send her for them too?", `Shall I send the ${f.name} for the soldiers too?`];
      if (f.lies) return f.lies === "booms" || f.lies === "cleared" ? ["Shall I have her hoisted out?", "Shall I hoist out the launch for the soldiers?"] : ["Shall I send her in?", "Shall I send the launch for the soldiers?"];
      return f.both ? (f.four ? [`Shall I have them up out of her, and send ${p.also?.length === 1 ? andList([p.order, ...p.also].map((o) => `the ${boatCalled(o.boat)}`)) : "all three boats"} in without them?`, `Shall I send them ${p.also?.length === 1 ? "both" : "all"} in without them?`] : ["Are they to go all the same?", "Are they to go in, and wait for them?"]) : f.four ? ["Shall I have them up out of her, and send her in without them?", "Shall I send her in without them?"] : ["Is she to go all the same?", "Is she to go in, and wait for them?"];
    case "four-in": return f.here ? [`Shall the four go in the ${f.name} now?`, `Shall the four go in the ${f.name} now?`] : [`Shall the four go in with the ${f.name} on her next trip?`, `Shall the four go in with the ${f.name} on her next trip?`];
    case "wait-for-light": { const ask = "Shall we wait for it?"; return [ask, ask]; }
    case "embark": return f.sent ? [`Are they to go in the ${f.name}?`, `Are the four to go in the ${f.name}?`] : ["Shall the four go down into her?", `Shall the four go down into the ${f.name}?`];
    case "boats-ready": return f.out ? ["Shall I lower her now, and have her lie ready?", "Shall I lower the jolly boat, and have her lie ready?"] : ["Shall I hoist them out now, and have them lie ready?", "Shall I hoist out the cutter and the jolly boat, and have them lie ready?"];
    case "call-for-light": { const ask = "Shall I call you when it shows?"; return [ask, ask]; }
    case "risk-boat": { const ask = f.last ? "Shall we risk it?" : f.hard ? "Shall we risk it, or show them two lights and come back tomorrow?" : "Shall we risk it, or come back tomorrow?"; return [ask, ask]; }
    case "another-night": { const ask = !f.gone ? "Shall we give it up all the same?" : f.last ? "Shall we stand out to sea?" : "Shall we stand out, and come back tomorrow night?"; return [ask, ask]; }
    case "go-for": { const ask = p.from || p.lines ? "Shall we go for her?" : "Shall we engage her?"; return [ask, p.from || p.lines ? `Shall we go for ${theOf(p.name)}?` : `Shall we engage ${theOf(p.name)}?`]; }
    case "leave-the-day": { const ask = f.look ? "Shall I make sail?" : "Shall I leave the rest of the day to the officers?"; return [ask, ask]; }
    case "make-for-port": {
      if (f.day || f.asked) { const ask = homeAsk(f); return [ask, ask]; }
      if (f.complete) { const ask = "Shall we gather the prizes and make for the rendezvous, or is there more to be done?"; return [ask, ask]; }
      const n = Number(f.prizes ?? 0), ask = `Shall we ${n ? `gather ${n === 1 ? "her" : "them"} and ` : ""}make for the rendezvous off Ushant, and let the rest go?`;
      return [ask, ask];
    }
    case "yaw-beyond": { const ask = "Shall we yaw her and fire at this range?"; return [ask, ask]; }
    case "hail-boat": { const ask = `Shall we hail ${f.name ? `the ${f.name}` : "her"} to send her boat across, with her ${f.his ?? "master"} and his papers?`; return [ask, ask]; }
    case "repair": if (f.take) { const ask = takeFromGunsAsk(Number(f.take), Number(f.pairs ?? 0), Number(f.madeUp ?? 0)); return [ask, `Shall I take ${countWords(Number(f.take))} from the after guns' crews?`]; } {
      const ask = p.what === "rigging" ? `Shall I give him six ${f.whom ?? "of the hands to spare"}?` : p.what === "sails" ? `Shall I give him four ${f.whom ?? "of the hands to spare"}?` : `Shall I give him twelve ${f.whom ?? "of the hands to spare"} to ${p.what === "leak" ? "fother it" : "fish it"}?`;
      // From the guns, what it would leave (T147, fault 10), as the answer to yes says it.
      return [f.guns ? `${ask}${wouldLeaveWords(Number(f.guns), Number(f.pairs ?? 0), Number(f.madeUp ?? 0))}` : ask, ask]; }
    case "pumps": if (f.take) { const ask = takeFromGunsAsk(Number(f.take), Number(f.pairs ?? 0), Number(f.madeUp ?? 0)); return [ask, `Shall I take ${countWords(Number(f.take))} from the after guns' crews?`]; } {
      const ask = f.whom === "the watch" ? "Shall I turn the watch to the pumps?" : `Shall I send him ${f.whom ?? "the after guns' crews"}?`; return [ask, ask]; }
    case "colours": return p.then ? ["Shall I hoist our own colours first?", "Shall I hoist our own colours first?"] : ["Shall I hoist them?", "Shall I hoist them?"];
    case "hook-on": { const ask = f.tide === "yes" ? "Shall I wait until it eases?" : "Shall I wait until the way is off her?"; return [ask, ask]; }
    case "recall-boat": { const ask = f.hail === "yes" ? "Shall I hail her alongside?" : "Shall I make her recall?"; return [ask, ask]; }
    case "back-sails": {
      const ask = p.when === "shiver" ? `Shall I shiver ${f.many ? "them" : "it"} instead?` : `Shall I take in ${p.name} first?`;
      return [ask, ask];
    }
    case "keep-station": if (f.back) { const ask = "Shall we give up the chase and go back for her?"; return [ask, ask]; }
      return q(`Shall we ${describeOrder(p)}`);
    case "carry-sail": return q("Shall the master make all the sail she'll bear");
    default: return q(`Shall we ${describeOrder(p)}`);
  }
}

/** The master's offer of fighting sail (T125): the courses, or a brig's fore course, and the topgallants if set. */
function fightingSailAsk(f: Record<string, string>): string {
  return `Shall I haul up the ${f.fore === "yes" ? "fore course" : "courses"}${f.light === "yes" ? " and take in the topgallants" : ""}?`;
}

/** "hauling" → "haul": the verbs of balanceDoing. */
const BASE_VERB: Record<string, string> = { haul: "haul", hand: "hand", brail: "brail", tak: "take", sett: "set" };

/** Who speaks of a finding: the course and objectives by ROLE_OF, the sail by the master. */
const roleOf = (kind: string): OfficerRole => ROLE_OF[kind] ?? "master";

/** "We gain nothing on No. 3, sir: she's hove to, and the clock running." */
function groundWords(name: string, how: string | undefined): string {
  switch (how) {
    case "hove-to": return `We gain nothing on ${name}, sir: she's hove to, and the clock running.`;
    case "opening": return `We lose ground on ${name}, sir; she opens the distance.`;
    case "little": return `We gain little on ${name}, sir; she makes but little way toward it.`;
    default: return `We gain nothing on ${name}, sir; she makes no way toward it.`;
  }
}

/** Overstanding, in words that grow with how far she has stood on past the lay line. */
const STOOD_ON = [
  (name: string) => `I believe we have stood on a little too far, sir. She would fetch ${name} on the other tack now.`,
  (name: string) => `We have stood on too far, sir. She would fetch ${name} on the other tack now.`,
  (name: string) => `We have stood on a great deal too far, sir. She would have fetched ${name} on the other tack long since.`,
];

/** "The wind's on the beam now, sir." */
const WIND_NOW: Record<PointOfSail, string> = {
  "close-hauled": "She's close-hauled now, sir.",
  reaching: "The wind's on the beam now, sir.",
  large: "The wind's on the quarter now, sir.",
  running: "The wind's right aft, sir.",
};
const WIND_WITH: Record<PointOfSail, string> = {
  "close-hauled": "close-hauled as she is",
  reaching: "with the wind on the beam",
  large: "with the wind on the quarter",
  running: "with the wind aft",
};

/** "half a knot", "a knot", "better than a knot". */
function gainWords(kn: number): string {
  return kn < 0.75 ? "half a knot" : kn < 1.25 ? "a knot" : "better than a knot";
}

const studdingIn = (world: World, preset: string): boolean => {
  const plan = resolvePreset(ours(world).cls, preset);
  return ours(world).cls.sails.some((x) => x.studding && plan[x.id]!.set);
};
const studdingSetNow = (world: World): boolean =>
  ours(world).cls.sails.some((x) => x.studding && isSet(ours(world).ship.sails[x.id]!));

/** A sail of our ship by its name. */
const sailName = (world: World, id: unknown) => ours(world).cls.sails.find((x) => x.id === id)?.name ?? "sail";

/** The first lieutenant's answer to "get the spare topsails up" (C5): the topsails sent for, or why none. */
export function sparesUpWords(world: World, ids: readonly string[]): string {
  if (!ids.length) return Object.keys(ours(world).ship.roused ?? {}).length ? "They're up already, sir." : "There's no spare topsail in the sail room, sir.";
  const left = Math.max(0, ...(ours(world).crew.bending?.rousing ?? []).map((r) => r.left));
  const named = nameOfSails(ours(world).cls, [...ids]).name.replace(/^the /, "").replace(/ and the /g, " and ");
  return `Aye aye, sir: the spare ${named} up into the tops. About ${roughMinutes(left)}.`;
}

/** The first lieutenant's answer to "strike the spare topsails below" (T33): the topsails sent down, or why none. */
export function sparesDownWords(world: World, ids: readonly string[]): string {
  if (!ids.length) return sparesBelow(ours(world).cls, ours(world).ship, ours(world).crew.bending).length ? "They're below in the sail room, sir." : "We have no spare topsails, sir.";
  const left = Math.max(0, ...(ours(world).crew.bending?.striking ?? []).map((r) => r.left));
  const named = nameOfSails(ours(world).cls, [...ids]).name.replace(/^the /, "").replace(/ and the /g, " and ");
  return `Aye aye, sir: the spare ${named} struck down into the sail room. About ${roughMinutes(left)}.`;
}

/** The master's answer to "bend the storm canvas" (C8), or to bending the ordinary canvas again. */
export function stormWords(world: World, storm: boolean, results: { sail: string; refused: string | null }[]): string {
  const v = ours(world);
  if (!results.length) return "She carries no storm canvas, sir: she reefs.";
  const begun = results.filter((r) => !r.refused);
  if (!begun.length) return storm ? "The storm canvas is bent already, sir." : "It's the ordinary canvas that's bent, sir.";
  const names = begun.map((r) => (storm ? stormName(v.cls.sails.find((s) => s.id === r.sail)!, v.cls) : sailName(world, r.sail)));
  const list = names.length > 1 ? `${names.slice(0, -1).join(", the ")} and the ${names.at(-1)}` : names[0]!;
  const left = Math.max(0, ...(v.crew.bending?.jobs ?? []).filter((j) => begun.some((r) => r.sail === j.sail)).map((j) => bendLeft(j)));
  return `Aye aye, sir: the ${list} to bend${storm ? "" : " again"}. About ${roughMinutes(left)}.`;
}

/** The master's answer to an order to bend new sails: what is begun, and what cannot be. */
export function bendWords(world: World, results: { sail: string; refused: string | null }[]): string {
  if (!results.length) return "There's no sail split, sir.";
  const v = ours(world), named = (r: { sail: string }) => `the ${sailName(world, r.sail)}`;
  const begun = results.filter((r) => !r.refused);
  const out: string[] = [];
  if (begun.length) {
    const left = Math.max(...(v.crew.bending?.jobs ?? []).filter((j) => begun.some((r) => r.sail === j.sail)).map((j) => Math.max(j.rouse, j.unbend) + j.bend), 0);
    const names = nameList(begun.map((r) => sailName(world, r.sail)));
    out.push(`Aye aye, sir: a new ${names} from the sail room. About ${roughMinutes(left)}.`);
  }
  for (const r of results.filter((x) => x.refused)) {
    if (r.refused === "no-spare") out.push(`There's no spare ${sailName(world, r.sail)} in the sail room, sir.`);
    else if (r.refused === "sound") out.push(`${cap(named(r))} is sound, sir.`);
    else if (r.refused === "lost") out.push(`${cap(named(r))} is carried away with its yard, sir: there's nothing to bend it to.`);
    else if (r.refused === "in-hand") out.push(`They're bending ${named(r)} now, sir.`);
  }
  return out.join(" ");
}

/** A time as an officer reckons a piece of work: to five minutes, "twenty minutes", "an hour and more". */
/** Her head kept up toward the pilot's line while the anchor comes home (`heldUp`, to-the-line.ts). */
const heldUpWords = (up: unknown, far?: unknown): string => up === undefined ? "" : far ? ` She lies too far to the ${far} to go out from here, so I'll bring her over to the line first, under the sweeps.` : ` She'll set to leeward with nothing to hold her, so I'll hold her up to ${compassWords(Number(up))} till it's home.`;
function roughMinutes(seconds: number): string {
  const m = Math.max(5, Math.round(seconds / 300) * 5);
  return m >= 60 ? "an hour and more" : `${countWords(m)} minutes`;
}

/** What the officer says when he asks (or, with no proposal, only mentions it). */
/** Where a fire aboard is, as the first lieutenant names it (batteries.md, model 6). */
const FIRE_PLACES: Record<string, string> = { forward: "fore hold", amidships: "main hold", aft: "after hold, by the bread room" };

/** What the master names as telling against a tack he cannot promise (stayingAgainst in officers.ts). */
const STAYING_AGAINST: Record<string, string> = { way: ", with so little way on her", sea: ", in this swell", light: ", in so light an air" };

export function inquiryWords(q: Pick<Inquiry, "kind" | "facts"> & { proposal?: OrderSpec | null }, world: World): string {
  const f = q.facts, pos = f.pointOfSail as PointOfSail, proposed = f.proposed ?? "";
  // With a pilot aboard his matters are said by him, in his own way (T219).
  if (world.pilot && PILOTS_MATTERS.has(q.kind)) return pilotWords(q.kind, f, q.proposal);
  const [ask] = asks(q.proposal, f, roleOf(q.kind));
  const end = (said: string) => (ask ? `${said} ${ask}` : said);
  switch (q.kind) {
    case "shoal-water": {
      const fm = Number(f.fathoms);
      const depth = fm <= 0 ? "it dry" : `no more than ${fathomWords(fm).toLowerCase()}`;
      return end(`Shoal water ahead, sir: the ${f.by === "lead" ? "lead" : "chart"} gives ${depth} ${cablesWords(Number(f.metres), true)} ahead${f.lee ? ", and there's more of it under our lee if we heave to" : ""}.`);
    }
    case "shoaling-fast": {
      const fm = (n: number) => (Number.isInteger(n) ? numberWords(n) : fathomWords(n).toLowerCase());
      const min = Math.max(1, Math.round(Number(f.seconds) / 60));
      return end(`The lead's shoaling fast, sir: ${fathomWords(Number(f.fathoms)).toLowerCase()}, from ${fm(Number(f.from))} in ${min === 1 ? "a minute" : `${numberWords(min)} minutes`}; she draws under ${numberWords(Number(f.under))}.`);
    }
    case "little-under":
      return `${fathomWords(Number(f.fathoms))} is ${besideDraught(Number(f.fathoms), Number(f.draught), ", sir")}.`;
    case "leadsman-at-anchor":
      return end("She's brought up, sir, and the leadsman's still in the chains.");
    case "no-bottom-where-chart":
      return end(`No bottom with the hand line, sir, where the chart gives ${chartWithTide(f)}: she's not where I reckon her.`);
    case "sound-in":
      return end(`I'm not sure of our place, sir: I'd not swear to her within ${f.within}, and we're standing in at ${knotsWords(Number(f.kn))}, too fast for the lead.`);
    case "less-than-chart":
      // "Nineteen fathoms where the chart gives sixteen, twenty-one with the tide" was heard as more than the chart (the rehearsal, 2026-12-29): the sum is given.
      return `The lead gives less water than the chart, sir: ${fathomWords(Number(f.fathoms)).toLowerCase()}, where ${f.paper === undefined || Math.round(Number(f.chart)) === Number(f.paper) ? `the chart gives ${chartWithTide(f)}` : `the chart and the tide together should give ${numberWords(Math.round(Number(f.chart)))}`}.`;
    case "setting-down":
      return end(`She's setting down on ${f.ground === "land" ? "the land" : "shoal water"}, sir: she'll be on it in ${aboutWords(Number(f.seconds))} as she drifts.${f.how === "anchor" ? ` ${holdingWords(f)}, and we've the boat to ${f.boat}${f.boat === "wait" ? " for" : ""}.` : ""}`);
    case "lee-shore": {
      const ground = f.ground === "land" ? "the land" : "the shoal water", fm = numberWords(Number(f.fathoms)), cable = numberWords(Number(f.cable));
      const losing = `She's losing ground to leeward, sir: at this rate she'll be on ${ground} in ${aboutWords(Number(f.seconds))}.`;
      if (f.close === "yes") {
        return `${losing} We're too close in to anchor now: in ${fm} fathoms she'd want ${cable} fathoms of cable, and there's not the room under our lee to veer it and let the anchor bite. Letting go here won't hold her, sir: clawing off is the only course.`;
      }
      // Making for a place in the orders: how far off it the anchor leaves her, and the boats' pull (default 7, 2026-12-19).
      const off = f.place ? ` Anchored here she'd lie ${rangeWords(byEye(Number(f.offNm)))} off ${f.place}: ${aboutWords(Number(f.pullS))} for the boats to pull it.` : "";
      return end(`${losing} We've ${fm} fathoms here, and room yet to veer ${cable} fathoms of cable.${off}`);
    }
    case "enemy-shot": {
      // Told from what arrived of her shot, or in the sham fight from the umpires' ruling (enemy-fire.ts, T106).
      const shot = f.shot ?? "round", high = f.aim === "rigging", small = shot === "grape" || shot === "canister";
      if (f.umpires === "yes") {
        const her = f.name ?? "her";
        if (f.back === "yes") return `The umpires rule ${her} back to round shot at our hull, sir.`;
        if (shot === "round") return `The umpires rule ${her} firing high, at our masts and rigging, sir.`;
        if (small && !high) return `The umpires rule ${her} sweeping our deck with ${shot}, sir.`;
        return `The umpires rule ${her} firing ${shot} ${high ? (small ? "high, into our rigging" : "at our rigging") : "at our hull"}, sir.`;
      }
      const who = f.name ? cap(f.name) : "The enemy", she = f.name ? f.name : "she";
      if (f.back === "yes") return `${who} is back to round shot at our hull, sir.`;
      if (shot === "round") return `${who} is firing high, at our masts and rigging, sir.`;
      if (small) return high ? `${who} is firing ${shot} high, into our rigging, sir.` : `${cap(shot)}, sir: ${she} is sweeping our deck.`;
      return `${who} is firing ${shot} ${high ? "at our rigging" : "at our hull"}, sir.`;
    }
    case "pilot-chart": case "pilots-ground": case "set-off-course": case "tide-against": case "off-the-line": case "near-entry": case "coming-in-one": case "pool-near": case "on-the-bar": case "short-of-pool": case "on-the-sand": return pilotWords(q.kind, f);
    // Told to wait for the water, he is given the order for it.
    case "bar-water": { const tack = standsOffFor(world); return pilotWords(q.kind, tack ? { ...f, standOff: `full and by on the ${tack} tack` } : f); }
    case "stern-bank": return sternBankWords(f, world.t);
    case "losing-water":
      return `We'll lose the water here before long, sir: on this falling tide she'll take the ground in ${aboutWords(Number(f.seconds))}.`;
    case "standing-into-danger":
      return end(`${cap(f.name ?? "something")} is ${bearingWords(world, f.object)}, sir. As she lies, I fear we shall ${f.touch === "yes" ? "run on board of it" : "pass very close aboard of it, and may touch it"}.`);
    case "wrong-side":
      return end(`${f.board === "short" ? "If she holds this board past the lay line" : "As she lies"}, sir, we shall leave ${f.name} to ${f.side === "larboard" ? "starboard" : "larboard"}, and our orders are to leave it to ${f.side}.`);
    case "finish-early":
      return end(`As she lies, sir, we shall cross the finish line with ${f.name} still to ${f.what ?? "round"}.`);
    case "overstood":
      return end(STOOD_ON[Math.min(2, Number(f.far ?? 0))]!(f.name ?? "the mark"));
    case "not-making-ground":
      return end(groundWords(f.name ?? "the mark", f.how));
    case "time-at-risk":
      return end(`Time is against us, sir. At this rate I fear we shall be outside the time allowed by ${minutesWords(Number(f.overBy))}.`);
    case "board-done":
      return end("That is every exercise the Port Admiral set us, sir.");
    case "next-station":
      return `The ${f.station} station lies ${f.distance} ${f.bearing} of us, sir, if we mean to try it next.`;
    case "losing-station":
      return end(`She's drifting off her station, sir: she'll be more than ${f.within ?? "a cable"} from ${f.name} within ${minutesWords(Number(f.inSeconds))}.`);
    case "studding-forward-of-beam":
      return `${WIND_NOW[pos]} The studding sails are doing no good, and the booms won't stand it long. Shall I take them in and leave her under ${proposed}?`;
    case "headed":
      return `The wind has headed us, sir, and the weather leeches are lifting. Shall we keep her full and by on the ${f.tack} tack, sir?`;
    case "sail-for-stream":
      return `She'll make little against this stream under ${f.set}, sir. She'd bear ${proposed} in this wind, and go ${gainWords(Number(f.gainKn))} faster by it${f.stems ? "" : ": not enough to stem it, but she'd lose the less till it turns"}. Shall I make sail?`;
    case "could-carry-more":
      if (f.hauled) return "Her courses have hung in their gear since she was hove to, sir, and she'd bear them. Shall I set them again?";
      return studdingIn(world, proposed) && !studdingSetNow(world)
        ? `She'd carry her studding sails, sir, ${WIND_WITH[pos]}: ${gainWords(Number(f.gainKn))} more, I make it. Shall I set them?`
        : `She'll bear more sail than this, sir, ${WIND_WITH[pos]}: ${gainWords(Number(f.gainKn))} more under ${proposed}, I make it. Shall I make sail?`;
    case "shaking-canvas":
      return f.plural === "yes"
        ? `${cap(f.sails!)} are shaking themselves to pieces, sir. Shall I fill them?`
        : `${cap(f.sails!)} is shaking itself to pieces, sir. Shall I fill it?`;
    case "flogging-in-gear":
      return f.plural === "yes"
        ? `${cap(f.sails!)} are flogging in their gear, sir. They'll split if they're not handed. Shall I furl them?`
        : `${cap(f.sails!)} is flogging in its gear, sir. It'll split if it's not handed. Shall I furl it?`;
    case "signal-unread":
      return `${cap(f.name ?? "she")} has made a signal, sir, but I cannot make it out: ${unreadWords(f)}.${q.proposal ? remedyWords(f)[0] : ""}`;
    case "recall-unanswered":
      return `${cap(f.name ?? "she")} has not answered our ${f.prize ? `signal to take possession of ${/^the /i.test(f.prize) ? f.prize : `the ${f.prize}`}` : f.signal ? "signal" : "recall"}, sir: ${unreadWords(f)}.${q.proposal ? remedyWords(f)[0] : ""}`;
    case "signals-blind":
      return `Should ${f.name ?? "she"} signal now, sir, I could not read it: ${unreadWords(f)}.${q.proposal ? remedyWords(f)[0] : ""}`;
    case "to-quarters":
      if (f.fire) return end(`${/^the /i.test(f.name ?? "") ? cap(f.name!) : `The ${f.name}`}'s firing into us, sir, and we're not at quarters.`);
      return end(`We shall be closing ${f.name ?? "her"}, sir.`);
    case "run-out":
      return end("The guns are not run out, sir.");
    case "draw-shot": {
      const held = f.held === "round" ? "round" : f.held ? SHOT_NAMES[f.held as ShotKind] : "another shot";
      return end(f.all === "yes" ? `They're loaded with ${held}, sir.` : `${capital(countWords(Number(f.count)))} ${f.count === "1" ? "gun is" : "guns are"} loaded with ${held} already, sir.`);
    }
    case "false-colours":
      if (f.struck) return end(`${capital(String(f.struck))} has struck to us, sir. We must show our own colours before we take possession of her.`);
      if (f.summon) return end(`${f.colours === "no" ? "We're showing no colours" : `We're under ${f.colours ?? "false"} colours`}, sir. We must show our own before we summon ${theOf(String(f.summon))} to strike.`);
      if (f.alarm) return `That's the alarm given, sir: ${f.alarm} is telling the convoy what we are. Our French colours will deceive nobody now. Shall I hoist our own?`;
      if (f.colours === "no") return end("We're showing no colours, sir. We must show our own before we fire a gun.");
      return end(`We're under ${f.colours ?? "false"} colours, sir. To fire under them is a ruse no court will pardon.`);
    case "tow-offered":
      return end(`The ${f.name} can't make sail, sir: her canvas is all gone.`);
    case "riding-hard":
      return end(f.both ? "She's riding hard, sir, to both anchors." : f.long ? "She's riding hard, sir, at the long service." : "She's riding hard, sir.");
    case "anchor-driving":
      return end(`She's still dragging, sir: the lead shows it.${f.scope ? ` We've but ${f.scope} times the depth veered.` : f.long ? " She has all the cable we can give her." : ""}`);
    case "press-off":
      if (f.on) return "The wind's setting her on, sir, and her sails with it. Shall I take the sail off her?";
      return `The wind's off the bank, sir, and would take her off it if we gave it something to work on: she'd lie over a little, too, and draw the less. Shall I make ${proposed === "plain sail" ? "all plain sail" : proposed}, to press her off?`;
    case "stream-offered":
      if (f.holds) return `She's afloat, sir, and ${f.anchor ?? "the stream anchor"}'s still out that was to haul her off: she can go nowhere while it holds her. Shall I ${f.holds === "slip" ? "slip it, with a buoy on the end" : "weigh it"}?`;
      return end(f.unbent ? `She's fast aground, sir, and ${f.anchor ?? "the stream anchor"} not bent.` : "She's fast aground, sir.");
    case "cables-unbent":
      return end("We're in soundings, sir, and the cables are not bent.");
    case "anchor-to-wait":
      // The chart's figure, where the hand line has found no bottom or has not been hove, is said to be the chart's (T193).
      return `Shall I let go the anchor, sir${f.tide ? ", and wait for the stream to turn" : ", while we wait"}? ${f.chart ? `The chart gives ${fathomsSaid(Number(f.fathoms))}` : cap(fathomsSaid(Number(f.fathoms)))}${f.ground === "unknown" ? "" : `, ${f.ground}`}.`;
    case "buoy-offered":
      return end("We're open to the sea here, sir, with the land under our lee.");
    case "slip-offered":
      return end("An enemy's in sight, sir, and we're riding at anchor.");
    case "let-go-here":
      return end(letGoWords(f));
    case "sail-at-anchor":
      return end(sailAtAnchorWords());
    case "turn-first": {
      const it = f.what === "rocks" ? "there are rocks" : f.what === "drying" ? "there's ground that dries" : "there's shoal water";
      const what = f.what === "sand" ? "the sand is close on either hand" : `${it} ${rangeWords(Number(f.distance) / NAUTICAL_MILE)} to the ${compassWords(Number(f.bearing))} of her`;
      const head = compassWords(Number(f.heading)), ask = f.out ? `Shall I turn her head to ${head} with the sweeps before I weigh?` : `Shall I get the sweeps out, and turn her head to ${head} before I weigh?`;
      const away = f.away?.split("|") ?? [];
      if (f.what === "sand" && away.length) return `The ${theyAre(away)} not back yet, sir, and ${f.head ? `her head's to the ${compassWords(Number(f.head))}, the wrong way for going out,` : "she lies head to wind,"} and ${what}: weighed now, she'd drive on to it before she had way enough to steer. ${ask} (yes; or no, and I'll weigh her as she lies; or belay, and she waits for the ${away.length > 1 ? "boats" : "boat"})`;
      if (f.what === "sand") return `${f.head ? `She lies with her head to the ${compassWords(Number(f.head))}, sir, the wrong way for going out,` : "She lies head to wind, sir,"} and ${what}: she'd drive on to it before she had way enough to steer. ${ask} (yes; or no, and I'll weigh her as she lies)`;
      return `She lies head to wind, sir, and ${what}: she'd drive on to ${f.what === "rocks" ? "them" : "it"} before she had way enough to steer. ${ask} (yes; or no, and I'll weigh her as she lies)`;
    }
    case "riding-sail":
      return ridingSailWords(f, world.officers.inquiry?.orders ?? []);
    case "spring-offered":
      return end(f.vessel ? `${cap(f.name ?? "she")} lies at anchor within gun-shot, sir, and our broadside won't bear on her.` : `${cap(f.name ?? "the battery")} bears on us, sir.`);
    case "broadside-offered":
      return `${f.bears === "0" ? "Not a gun of ours will bear on that field-piece" : `Only ${countWords(Number(f.bears))} of our guns will bear on that field-piece`} as she lies, sir, and they've the range of her now. The sweeps would bring her ${f.side} broadside round to it${f.out ? ", and then I'd have them in, and the men back at their guns" : ". It takes the after guns' crews, but I'd have them back at their guns, and the sweeps in, as soon as she's round"}. Shall I turn her head to ${compassWords(Number(f.heading))}, sir?`;
    case "battery-height":
      return `Their height gives them the advantage of us, sir: our ${f.guns === "carronades" ? "carronades won't reach them up there" : "guns can't be laid up there"}, and what does reach will bury itself in the earth.`;
    case "battery-low":
      // Named, for nothing has been said of it before (T90: "That one has no works round it").
      return `${cap(f.name ?? "that one")} ${f.why === "works" ? "has no works round it" : "sits low"}, sir. We can knock it about.`;
    case "repel-offered":
      return end(`The ${f.name}'s boarders are mustering, sir.`);
    case "her-boat-offered":
      return end("We've no boat to send, sir, but her people can do the pulling.");
    case "give-up-chase":
      return end(`${capital(theOf(f.name!))} lies struck and not boarded, sir, ${f.range} off.`);
    case "prize-waiting": {
      const keep = f.enemy ? `, or will she keep till ${theOf(f.enemy)}'s dealt with` : "", lies = `${capital(theOf(f.name!))} has struck, sir, and lies ${f.range} off`;
      // The boat away (T185): where she lies, why not the one aboard, and the cutter signalled to her.
      if (f.away) return `${lies}. The ${f.boat}'s ${f.by ? `by ${theOf(f.by)}, ` : ""}${f.away} off${f.aboard ? `, and the ${f.aboard}'s ${countWords(Number(f.few))} men are too few to hold a man-of-war` : ""}: shall I signal the ${f.boat} to her${keep}?`;
      if (f.short) return `${lies}. The ${f.boat} carries only ${countWords(Number(f.short))} men, sir, few enough to hold a man-of-war: shall I send her${keep}?`;
      return `${lies}: shall I send the ${f.boat}${keep}?`;
    }
    case "wrong-ship":
      if (f.asked) return end(`That's ${theOf(f.name!)}${f.supposed ? ", I should think" : ""}, sir, ${f.where}.`);
      return end(`The sail we took for ${theOf(f.name!)} is another, sir: that's ${theOf(f.name!)}${f.supposed ? ", I should think" : ""}, ${f.where}.`);
    case "guns-idle":
      return end(`${capital(theOf(f.name!))}'s firing on us, sir, and our guns ${f.laid ? `are laid on ${theOf(f.laid)}` : "have no orders for her"}.`);
    case "surf-counsel":
      return end(`${f.hard === "blow" ? BLOW_HARD : f.hard === "surf" ? SURF_SHUT : SURF_HARD}${f.last ? " But it's the last night they'll wait for us." : ""}`);
    case "call-offered": {
      const long = longWords(Number(f.seconds));
      const tide = f.tide ? ` The tide turns about ${f.tide}${f.anchored ? ", and she'll swing to it" : ""}.` : "";
      return end(`There's nothing to do till their light, sir, ${f.dark ? "and they'll show it as soon as the sun's down" : `at ${f.due}, and that's ${long} off`}.${tide} I'd call you sooner for a strange sail, or if ${f.anchored ? "she drags" : "we can't keep her here"}.`);
    }
    case "seats-offered":
      return end(f.sent ? `The ${numberWords(Number(f.count))} are aboard yet, sir, and could go now.` : `The ${f.name}'s manned, sir.`);
    case "boat-idle":
      if (f.back) return end(`The ${f.name}'s ${f.back === "aboard" ? "been aboard" : f.back === "astern" ? "lain astern" : "lain alongside"} since you called her back, sir, and there are men on the beach yet. She holds ${numberWords(Number(f.count))}.`);
      return end(`The ${f.name} has no orders, sir, and there are men on the beach yet. She holds ${numberWords(Number(f.count))}.`);
    case "launch-offered": {
      const long = minutesWords(Number(f.seconds)), would = `The launch could be bringing off the soldiers too, sir, ${numberWords(Number(f.count))} at a time.`;
      return end(`${would} ${f.lies === "booms" ? `But she's on the booms yet, and it's ${long} before she'd be away` : f.lies === "cleared" ? `She's cleared away, and she'd be out and manned in ${long}` : f.lies === "hand" ? `The hands are at her now, and she'd be away in ${long}` : f.lies === "tow" ? `She's lying astern, and she'd be manned and away in ${long}` : `She's lying alongside, and she'd be manned and away in ${long}`}.`);
    }
    case "boats-ready":
      return end(f.out ? `We'll want the jolly boat tonight as well as the ${f.out === "launch" ? "launch" : "cutter"}, sir, and she's at the davits yet.` : "We'll want the cutter and the jolly boat once their light's seen, sir, and they're at the davits yet.");
    case "stand-in-offered": {
      const s = Number(f.seconds), want = s < 2400 ? "half an hour" : hoursWords(Math.round(s / 1800) * 1800);
      if (f.there) return `${capital(f.name!)} bears ${f.bears}, sir, and I'd lie no closer in this wind. Shall I keep her here, off ${f.name}, till their light's due at ${f.due}?`;
      return `${capital(f.name!)} bears ${f.bears}, sir. ${f.foul ? `I'd lie to windward of it, clear of the land, and want ${want} to beat up there` : `I'd want ${want} to be off it`}, if the tide lets us; and their light's due at ${f.due}. Shall I make for ${f.name}?`;
    }
    case "light-unanswered":
      return end(`We've not answered their light, sir, and the ${f.name}'s going in: they'll not know to come down to her.`);
    case "lights-showing":
      return end("It's dark, sir, and we're showing our lights: they'll be seen from the shore for miles.");
    case "no-word-ashore":
      return end(f.seen ? "They'll wait on that beach all night for us, sir, if we go without a word."
        : "We've not had their light, sir, and they'll wait on that beach all night if we go without a word.");
    case "leave-aboard": return STILL_ASKS;
    case "early-for-men":
      return end(f.four ? `The four are in her, sir, and the count won't have the ${f.name} leave the side with them till their friends show.` : "Nobody has shown on the beach yet, sir.");
    case "four-next":
      return end("The count has the word of it, sir, and says that he's satisfied.");
    case "no-light":
      return end(world.lanterns?.some((l) => l.expecting) ? "We've not had their light since eight, sir." : "We've not had their light, sir.");
    case "leave-the-night":
      return end(f.last === "only" ? "There's no other night, sir. The French are hunting that shore, and there are a hundred and twenty men in the wood there who are looking for us." : "This is the last of the three nights, sir: they'll not come down again.");
    case "friends-gone":
      return end(f.last === "only" ? `The water's gone from before that beach, sir, and ${f.aboard ? "we've the passengers aboard yet" : f.seen ? "we never answered their light" : "we've not had their light"}. No boat can come to them now, and there's no other night for it.` : `It's nine o'clock, sir, and ${f.seen ? "we never answered their light" : "we've not had their light"}: they'll have gone home${f.last ? ", and this was the last of the three nights" : " for the night"}.`);
    case "leave-the-day":
      if (f.look) return end(`If you've seen what you want of ${f.look}, sir, we might stand off now.`);
      return end(`The wind's down to a moderate breeze, sir, and she has held ${f.at === "anchor" ? "at her anchors" : "her own"} this hour past.`);
    case "give-up-search": case "make-for-port": {
      // His question when the captain orders it (going-home.ts): what is left undone.
      if (f.day || f.asked) return end(leftWords(f)).trim();
      if (f.complete) return end("The day's work may be counted a success, sir.");
      const n = Number(f.prizes ?? 0);
      return end(`Both escorts have struck, sir, ${n === 0 ? "though we have no prize" : n === 1 ? "and we have a prize" : `and we have ${countWords(n)} prizes`}.`);
    }
    case "convoy-lost": {
      const h = Number(f.hours);
      return end(`Nothing has been seen of the convoy ${h <= 1 ? "this hour" : `these ${countWords(h)} hours`}, sir${f.bearing ? `: they were last seen ${compassWords(Number(f.bearing))} of us${f.beat ? ", and she can't lie that" : ""}` : ""}.${f.there ? " We're steering for it now." : ""}`);
    }
    case "close-to-hail":
      return `We're ${f.cables === "1" ? "a cable" : `${countWords(Number(f.cables))} cables`} from her, sir. Shall I close her?`;
    case "hands-wanted":
      return end(f.work === "leak"
        ? `The carpenter begs for hands, sir: there's ${f.holes === "1" ? "a shot hole" : `${countWords(Number(f.holes))} shot holes`} below he can't come at.`
        : f.work === "sails" ? `The sailmaker asks for hands, sir: ${countWords(Number(f.sails))} sails sent down to him, and he works them one at a time.`
        : f.work === "rigging" ? `The boatswain asks for hands, sir: ${countWords(Number(f.pieces))} pieces of the rigging cut, and his mates knotting them one by one.`
        : `The carpenter begs for hands, sir: the ${f.mast} is wounded, and he'd fish it.`);
    case "men-from-guns":
      return end(f.trimmers ? "The hands to spare are all at work, sir, and the sail trimmers can spare no more." : "The hands to spare are all at work, sir.");
    case "pumps-wanted":
      return end(`The carpenter's asking for men at the pumps${f.again ? " again" : ""}, sir: ${f.well} in the well and gaining.`);
    case "allowance-fired":
      return end(`That's the ${countWords(Number(f.shot))} shot allowed fired, sir: no more will be counted.`);
    case "stand-down":
      return end(f.taken ? `${cap(f.taken)} is ours, sir.` : "There's nothing to engage, sir.");
    case "coming-up-hard":
      return end(`We're coming up on ${f.name ?? "her"} too fast, sir. As she goes, we shall run aboard of her hard.`);
    case "rake-coming": {
      const where = f.rake === "stern" ? "stern" : "bow";
      // The first time he asks of her in a fight (T261, in the user's words): the choice is the captain's, and it is put as one.
      if (ask && f.name && !f.again) {
        const comes = f.now === "yes" ? `is raking us across the ${where}, sir!` : "looks to be on course to rake us, sir.";
        const hold = f.fought ? "If you intend to close with her, we'll just have to take it." : "If you mean to hold on, we'll just have to take it.";
        return `${capital(theOf(f.name))} ${comes} ${hold} If you want me to turn away from the fire, just say so${f.opens && f.to ? `; but that opens our ${f.opens} to ${theOf(f.to)}` : ""}.`;
      }
      // The turn from her brings another across our bow or stern (T171, 4): he says so.
      if (ask && f.opens && f.to) return `${capital(theOf(f.name!))} ${f.now === "yes" ? `is raking us across the ${where}, sir!` : `will cross our ${where} within the minute, sir, and rake us.`} ${ask.replace(/, sir\?$/, "?")} But it opens our ${f.opens} to ${theOf(f.to)}, sir.`;
      // Turned from the one already, and the turn from this one gives us back to her: one answer for both.
      if (!ask && f.either && f.name) return `${capital(theOf(f.name))} ${f.now === "yes" ? `is raking us across the ${where}, sir!` : `will cross our ${where} within the minute, sir, and rake us.`} Turn from her and ${theOf(f.either)} has us again: we'll have to take it from the one or the other, unless you give me a course.`;
      // Named (T81, the agent's UAT: with two escorts in sight "she" could be either).
      if (!f.name) return end(f.now === "yes" ? `She's raking us across the ${where}, sir!` : `She'll cross our ${where} within the minute, sir, and rake us.`);
      const who = capital(theOf(f.name));
      return end(f.now === "yes" ? `${who} is raking us across the ${where}, sir!` : `${who} will cross our ${where} within the minute, sir, and rake us.`);
    }
    case "rake-officer":
      return `She'll rake us from ${f.from}, sir. Shall I send ${f.officer} to the ${f.to} as well?`;
    case "yaw-beyond":
      // Ranges that round to the same words: "just beyond" (the agent's UAT, 2026-12-19).
      if (f.range === f.good) return end(`The ${f.side} broadside's ready, sir, but ${theOf(f.name!)} is just beyond the guns' best work, ${f.good}: some effect at this range.`);
      return end(`The ${f.side} broadside's ready, sir, but ${theOf(f.name!)} is ${f.range} off: some effect at this range, but beyond the guns' best work, which is ${f.good}.`);
    case "beyond-good-work":
      if (f.range === f.good) return `${capital(theOf(f.name!))} is just beyond our ${f.guns}' good work, ${f.good}, sir: they'll do little past it. Shall we close her to ${f.close}?`;
      return `${capital(theOf(f.name!))} is ${f.range} off, sir, beyond our ${f.guns}' good work: they'll do little past ${f.good}. Shall we close her to ${f.close}?`;
    case "fighting-sail":
      return `${capital(theOf(f.name!))} is ${f.within === "close" ? "close aboard" : f.within === "half" ? "within half a mile" : "within a mile"} and closing, sir. ${fightingSailAsk(f)}`;
    case "heel-against":
      return `She's heeling too much for the ${f.side} guns to reach ${f.name ? `the ${f.name}` : "her"}, sir.${proposed ? ` Shall I shorten sail to ${proposed}?` : ""}`;
    case "pressed-hard":
      return `${f.why === "straining" ? "She's over-pressed, sir, and I'm afraid of the spars." : "She's carrying more sail than she'll bear if it freshens, sir."} Shall I shorten sail to ${proposed}?`;
    case "will-miss-stays": {
      if (f.doubt === "yes") return `I can't promise she'll stay, sir${STAYING_AGAINST[f.why ?? ""] ?? ""}.`;
      const doubt = Number(f.chance) > 0 ? "I doubt she'll stay, sir: we may well end up in irons if we tack now."
        : f.way === "little" ? "She hasn't the way on her to stay, sir. I think we'll end up in irons if we tack now."
        : "She'll not stay in this, sir. I think we'll end up in irons if we tack now.";
      return `${doubt} Shall I wear her instead?`;
    }
    case "in-irons":
      return ironsWords(f.phase ?? "", Number(f.minutes ?? 10));
    case "way-on-for-boat":
      if (f.standing === "yes") {
        const boat = `The ${f.name ?? "boat"}'s`, way = `we have ${knotsWords(Number(f.way))} of way on`, not = `and she'll not come alongside with more than ${mostWay(f)}`;
        if (f.where === "unseen") return end(`${boat} not back, sir, and we can't see her: ${way}, ${not}.`);
        if (f.where === "off" && f.minutes) return end(`${boat} ${rangeWords(Number(f.nm))} off, sir, and has got no nearer these ${countWords(Number(f.minutes))} minutes: ${way}.`);
        if (f.where === "off") return end(`${boat} still coming back to us, sir, and is ${rangeWords(Number(f.nm))} off: ${way}, ${not}.`);
        return end(`${boat} still standing by ${f.where === "near" ? "close to us" : "under our lee"}, sir: ${way}.`);
      }
      // The boat swayed out for a prize, and the captain may rather keep his way (the play of seed 27205).
      if (f.lower === "yes" && f.now === "yes") return `We've ${knotsWords(Number(f.way))} of way on, sir: lowered now, the ${f.name ?? "boat"} may be stove against the side as she takes the water. Shall I heave to, wait, or lower her now?`;
      if (f.lower === "yes") return `We've ${knotsWords(Number(f.way))} of way on, sir: the ${f.name ?? "boat"} can't be lowered till it's off the ship. Shall I heave to, or wait?`;
      if (f.haul === "yes") return end(`We've ${knotsWords(Number(f.way))} of way on, sir: the ${f.name ?? "boat"} can't be hauled up alongside and manned with more than two.`);
      return end(`We've ${knotsWords(Number(f.way))} of way on, sir: the ${f.name ?? "boat"} will not come alongside with more than ${mostWay(f)}.`);
    case "boat-coming-back":
      return end(`The ${f.name ?? "boat"}'s coming back to us, sir, and we're not hove to. Hove to on the ${f.tack} tack she'll come to our ${f.lee} side, and I'll have the boat rope ready there.`);
    case "leaving-boat":
      return `We're running away from our own boat, sir: ${knotsWords(Number(f.kn))} to the ${f.toward}, and the ${f.name} left us ${rangeWords(byEye(Number(f.nm)))} back. They'll look for us where they left us. ${f.place ? `Shall we stand back, and lie off ${f.place} for her?` : "Shall we heave to for her?"}`;
    case "boat-no-nearer":
      if (f.unseen === "yes") return `The ${f.name} should be coming back to us, sir, and we can't see her.${f.remedy === "heave-to" ? " Shall we heave to for her?" : ""}`;
      return `The ${f.name}'s trying to come back to us, sir, and has got no nearer these ${countWords(Number(f.minutes))} minutes.${f.remedy === "heave-to" ? " Shall we heave to for her?" : f.remedy === "close" ? " Shall we run down to her?" : f.fast === "tide" ? " The tide's against her: she must pull till it slackens, and we'll keep a line ready for her." : f.fast === "sands" ? " There's no room to weigh and go to her among these sands: we'll keep a line ready for her." : f.fast ? " We could weigh, and run down to her. (weigh anchor)" : ""}`;
    case "boat-waiting":
      // Waiting at the end of her course; or the captain ordered her hoisted in, or laid aboard or grappled (R7).
      if (f.why === "not-alongside") return end(`The ${f.name ?? "boat"}'s not alongside, sir.`);
      if (f.why === "own-boat") return end("We don't lay our own boat aboard, sir: she comes to us.");
      // No prize crew left in her (T155, item 4): recalled, she comes back for more men.
      if (f.why === "no-men") return end(`The ${f.name ?? "boat"} has no prize crew left in her, sir: recalled, she can take more men.`);
      return end(`The ${f.name ?? "boat"} has finished her course and lies waiting for our signal, sir.`);
    case "hook-on-with-way":
      return end(`${f.tide === "yes" ? `The tide's running past us at ${knotsWords(Number(f.way))}` : `We've ${knotsWords(Number(f.way))} of way on`}, sir: she may be stove against the side as we hook on.`);
    case "nothing-aback":
      return end(NOTHING_ABACK);
    case "stalled":
      if (f.how === "weighed") return end(`She's free of ${f.cable ? "her cable" : "the ground"}, sir,${f.head ? " head to wind," : ""} and no course given.`);
      return end(f.how === "irons" ? "She's in irons, sir, and won't answer her helm." : "She has no way on her, sir.");
    case "becalmed":
      return end("She'll not answer her helm in this, sir.");
    case "sails-drawing":
      return end("The sails are doing the work now, sir.");
    case "tide-lost": return tideLostWords(f);
    case "boats-to-come": return `We should be well clear of the sands by now, sir, and ${f.boats} ${f.both ? "are" : "is"} still to come out to us.${f.unseen ? ` We can't see ${f.both ? f.boats!.split(/, | and /)[0] : "her"}, ${f.lanterns ? "but there are our two lanterns to steer by" : "and she may miss us in the dark if we run on"}.` : ""} Shall we heave to for ${f.both ? "them" : "her"}?`;
    case "time-to-weigh": return timeToWeighWords(f);
    case "jolly-offered":
      return end("We'll have no marks to go out by, sir, in the dark. One of my mates would go down in the jolly boat with a pole and a dark lantern, and lie at the bar in the middle of the channel. With her light held on the one bearing, we'd have something of a line.");
    case "lights-open":
      if (f.how === "opposite") return `${lightsOn(f)}, sir: she's on the line again. (steer ${f.steer})`;
      return `${f.by === "both" ? `The lights are opening, sir: they both lie to ${f.hand}` : `${f.by === "boat" ? "The jolly boat's light" : "The light on the white rock"} is drawing out to ${f.hand}, sir`}, and I judge us ${yardsSaid(Number(f.yards))} off the line. She wants to go to the ${f.toward}. (steer ${f.steer})`;
    case "channel-pace":
      if (f.out) return end("She's standing out again, sir, and I have her eased yet, as you wanted her for the channel. There's water on the bar, and at this pace it will cost us some of the light.");
      if (f.haste) return end(`We're standing in for the sands at ${numberWords(Number(f.now))} knots, sir, and I can't ask you to ease her: any slower, and the light would be gone before the pool. We must watch the marks the closer for it.`);
      return end(`We're standing in for the sands, sir, at ${numberWords(Number(f.now))} knots. If the marks open at this pace, we'll be on the sand before we can bring her back. ${f.light ? "I'd have her at four: any slower, and we'd lose the light before the pool." : "I'd take her in at three, and watch the marks as we go."}`);
    case "course-again": {
      const clear = `We're clear of ${f.clearOf}`, heads = f.lying ? "lying to" : `she's standing ${compassWords(Number(f.heading))}`;
      if (f.again) return `${clear} again, sir, and ${heads}. She'll ${f.lying ? "lie" : "stand on"} so till you give her another course.`;
      return end(`${clear}, sir, and ${heads}.`);
    }
    case "go-about":
      return end("We're at your mark to go about, sir.");
    case "doubtful-berth":
      return `Before I let go, sir: the lead gives ${f.got ? `${numberWords(Number(f.got))} fathoms` : "no bottom with the hand line"} here, and the chart ${numberWords(Number(f.chart))} with the tide, where I had her. She's not where I have her. Shall I anchor her here, or stand ${f.inshore ? "off" : "on"} by the lead and find out? (anchor here; or stand ${f.inshore ? "off" : "on"})`;
    case "dries-here":
      return `There are ${numberWords(Number(f.now))} fathoms here now, sir, and the ebb will take the most of it: she'd sit down at ${aboutTimeWords(Number(f.at))}. Shall I take her farther out, and anchor in ${numberWords(Number(f.out))} fathoms? (yes; or no, and I'll let go here)`;
    case "lie-outside":
      return "Do we lie here for the night, sir, and leave it to the boats? They can take the four in from here, and bring off one load of the soldiers; the rest are left on the beach. Or do we only wait for the water, till the pilot says it's time to weigh? (lie here; or wait for the water)";
    case "set-to-leeward": return setWords(f);
    case "row-her": return `She's no sail on her, sir, and no way, and the ground's close all about us. The sweeps would ${f.does === "move" ? "move" : "turn"} her without sail. Shall I get them out for it, sir?`;
    case "line-first":
      if (f.plain) return `${f.again ? "Aye aye, sir, as soon as she's moving. But " : ""}${f.again ? "h" : "H"}er head will fall off under the topsails alone${f.again ? "" : ", sir"}, with the wind so far ahead, and the sand's close to leeward. All plain sail would hold her head up. Shall I set that? (yes; or no, and it's as you ordered)`;
      if (f.far) {
        const over = `${f.again ? "But shall" : "Shall"} I bring her over to the line with the sweeps first, and ${f.sail ? "take her out from there" : "set the sail there"}?`, as = f.sail ? "she goes out from where she lies" : "the sail's set now";
        return f.again ? `Aye aye, sir. ${over} (yes; or no, and ${as})` : `She lies ${yardsSaid(yardsOff(Number(f.off)))} to the ${f.side} of the line of the rock and the mill, sir. There's room for that in the pool and none in the channel: she'd have the bank on that side ahead of her. ${over} (yes; or no, and ${as})`;
      }
      if (f.again) return "Aye aye, sir, as soon as she's moving. But shall I pull her up to the line with the sweeps first, and then set the sail? (yes; or no, and the sail's set now)";
      return `She lies ${countWords(Math.round(Number(f.off) * 1.0936 / 5) * 5)} yards to the ${f.side} of the line of the rock and the mill, sir, with little or no way on her. Set sail now, and she'll fall off farther to leeward before she gathers any, with the sand on that side. I'd pull her up to the line with the sweeps first, and set the sail there. Shall I? (yes; or no, and the sail's set now)`;
    case "out-ranged":
      return end(`The ${f.name} has the range of us, sir, and there's no wind to close her.`);
    case "sweeps-tiring":
      return end("The men at the sweeps are tiring, sir.");
    case "griping":
      return end("She's griping up, sir, and carries her helm hard a-weather.");
    case "stay-gone":
      return end(`The ${f.mast} stay's shot away, sir, and the mast stands on its shrouds alone till the preventer's set up.`);
    case "out-of-balance":
      return end(f.helm === "lee" ? `She's carrying her helm a-lee${balanceCause(f.cause ? f.cause.split("|") : [])}, sir, and paying off.` : `She's griping up${balanceCause(f.cause ? f.cause.split("|") : [])}, sir, with her helm hard a-weather.`);
    case "spares-below":
      return end("The spare topsails are below in the sail room, sir.");
    case "spares-aloft":
      return end(f.foe ? `We're at quarters with the ${f.foe} in sight, sir, and they'll be wanted aloft if a topsail's shot away.` : "The spare topsails are still in the tops, sir.");
    case "refit-wanted":
      return end("The rigging's badly cut, sir, and she isn't pressing us.");
    case "refit-in-reach":
      return end(`${f.name}'s within reach of us, sir, ${cablesWords(Math.max(1, Math.round(Number(f.range) / CABLE)) * CABLE, true)} off.`);
    case "refit-followed":
      return end(`${f.name}'s keeping within reach of us, sir: I'll not get clear of her to refit while she follows.`);
    case "storm-canvas":
      return end(f.storm === "yes" ? "It's blowing a whole gale, sir, and the ordinary staysails will split in it." : "The gale's taken off, sir, and she's under her storm canvas still.");
    case "spare-wanted":
      return end(`${cap(f.sails!)}${f.plural === "yes" ? " are" : "'s"} split, sir, and there's ${f.plural === "yes" ? "a spare of each" : "a spare"} in the sail room.`);
    case "cannot-lie":
      return `She'll not lie ${courseName(Number(f.course))}, sir: ${f.ahead === "yes" ? "the wind's dead ahead" : "that's inside the wind"}. Full and by on the ${f.tack} tack, ${compassName(Number(f.nearest))}, is as near as she'll go${sweepsServe(world) && sailsSet(ours(world)) && (channelStage(world) ?? "offing") !== "offing" ? " under sail; with the sail off her and the sweeps manned she'd go where she's pointed" : ""}. ${mayMeanUp(world, Number(f.course)) ? "Or if it's to take her way off, I can put the helm down and bring her head to it. (round her up into the wind) " : ""}Shall I keep her so, sir?`;
    case "aback-strain":
      return end(`The ${f.mast} will not stand ${f.over ? `her topsail${f.many ? "s" : ""}` : "it"} aback in this, sir.`);
  }
}

/** The master on lying in irons (out-of-irons.md, I4): how long, and what he is doing to get her out. */
function ironsWords(phase: string, minutes: number): string {
  const lain = `She's lain ${minutesWords(minutes * 60)} in irons, sir`;
  switch (phase) {
    case "box-haul": return `${lain}, and won't pay off. I'm box-hauling her: all aback, and a sternboard to bring her head round.`;
    case "fill away": return `${lain}. She's filling on her old tack now; I'll wear her round once she has way on her.`;
    case "up helm": case "gybe": case "come to": return `${lain}. She's paying off now, and I'm wearing her round.`;
    case "helm's a-lee": case "mainsail haul": case "let go and haul": return `${lain}. I'm trying her in stays once more.`;
    default: return `${lain}, and won't pay off. If she will not fall off soon, I'll box-haul her.`;
  }
}

/** The question alone, for the call for orders: "Shall I take in the studding sails?" */
export function inquiryQuestion(q: Pick<Inquiry, "kind" | "facts" | "role"> & { proposal?: OrderSpec | null }, world: World): string {
  const proposed = q.facts.proposed ?? "";
  // The offer of a boat to a vessel struck to us carries our colours, flying already, only to carry the boat (lieutenant.ts):
  // asked again in short, it is the boat (the deck worker's replay, 2026-12-18: "Shall I hoist our own colours first?").
  if (q.kind === "prize-waiting") return q.facts.away ? `Shall I signal the ${q.facts.boat} to her?` : `Shall I send the ${q.facts.boat ?? "boat"}?`;
  if (q.kind === "line-first") return q.facts.far ? "Shall I bring her over to the line first?" : q.facts.plain ? "Shall I set all plain sail on her?" : "Shall I pull her up to the line first?";
  if (ROLE_OF[q.kind]) return asks(q.proposal, q.facts, q.role)[1];
  switch (q.kind) {
    case "studding-forward-of-beam": return "Shall I take in the studding sails?";
    case "signal-unread": case "signals-blind": case "recall-unanswered": return remedyWords(q.facts)[1];
    case "headed": return "Shall we keep her full and by?";
    case "shaking-canvas": return `Shall I fill ${q.facts.sails}?`;
    case "flogging-in-gear": return `Shall I furl ${q.facts.sails}?`;
    case "will-miss-stays": return "Shall I wear her instead?";
    case "cannot-lie": return `Shall I keep her full and by on the ${q.facts.tack} tack?`;
    case "could-carry-more":
      if (q.facts.hauled) return "Shall I set the courses again?";
      return studdingIn(world, proposed) && !studdingSetNow(world) ? "Shall I set the studding sails?" : `Shall I make sail: ${proposed}?`;
    case "pressed-hard":
      return studdingSetNow(world) && !studdingIn(world, proposed) ? "Shall I take in the studding sails?" : `Shall I shorten sail to ${proposed}?`;
    default:
      return asks(q.proposal, q.facts, q.role)[1];
  }
}

/** The master reports a shift of sail made under the standing order. */
/** "the boom mainsail", "the jib and flying jib", "the fore course, main course and boom mainsail". */
function nameList(names: string[]): string {
  return names.length <= 1 ? (names[0] ?? "sail") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/** ", with the boom mainsail gone": what put her out of balance, if any sail is gone. */
function balanceCause(cause: unknown): string {
  const names = (cause as string[] | undefined) ?? [];
  return names.length ? ` with the ${nameList(names)} gone` : "";
}

/** What he does to a sail for her balance, as he says it: a head sail hauled down, a square sail handed. */
export function balanceDoing(kind: string, sailId: string, name: string, world: World, v = ours(world)): string {
  return doingWords(kind, name, v.cls.sails.find((x) => x.id === sailId)?.kind === "fore-aft");
}

/** The same, from the step's kind and the sail's name and rig: "hauling down the jib", "brailing up the boom mainsail". */
function doingWords(kind: string, name: string, foreAft: boolean): string {
  if (kind === "brail") return `brailing up the ${name}`;
  if (kind === "reef") return `taking a reef in the ${name}`;
  if (kind === "set") return `setting the ${name}`;
  return foreAft ? `hauling down the ${name}` : `handing the ${name}`;
}

/** The master balancing her (balance-and-spares.md, B3): what she was doing, and what he has done for it. */
function balanceWords(d: Record<string, unknown>, world: World): string {
  const why = balanceCause(d.cause);
  const doing = balanceDoing(String(d.kind), String(d.sail), String(d.name), world);
  if (d.side === "fore") return `She's carrying a deal of lee helm${why}, sir, and will not keep her course: I'm ${doing}.`;
  return d.kind === "brail" ? `She's griping up${why}, sir: I'm ${doing}.` : `She carries a deal of weather helm${why}, sir: I'm ${doing}.`;
}

function shiftWords(d: Record<string, unknown>, world: World): string {
  const from = d.from as string | null, to = String(d.to), pos = d.pointOfSail as PointOfSail;
  const had = from !== null && studdingIn(world, from), will = studdingIn(world, to);
  // Shortened for a wounded mast, he says so, not that she'll not bear more (T81, 8).
  if (d.spare) return had && !will ? `Taking in the studding sails, sir, to spare the wounded ${String(d.spare)}mast.` : `Shortening sail to ${to}, sir, to spare the wounded ${String(d.spare)}mast.`;
  // Taken in for the wind come forward, he says so; with it still abaft the beam, that she'll go as well without them
  // (T128: "now we've the wind on the quarter" was said of studding sails taken in close-hauled).
  if (had && !will) return pos === "close-hauled" ? "Taking in the studding sails, sir, now we're close-hauled: they'll not draw with the wind forward."
    : pos === "reaching" ? "Taking in the studding sails, sir, now the wind's come forward to the beam: they'll do no good there."
    : `Taking in the studding sails, sir: she'll go as well under ${to} ${WIND_WITH[pos]}.`;
  if (will && !had) return `Setting the studding sails, sir, ${WIND_WITH[pos]}.`;
  return d.smaller ? `Shortening sail to ${to}, sir. She'll not bear more ${WIND_WITH[pos]}.` : `Making sail, sir: ${to}, ${WIND_WITH[pos]}.`;
}

/** "upper-starboard-5" → "the number five gun of the starboard battery"; a quarterdeck or forecastle gun by its deck. */
function gunName(id: string): string {
  const [deck, side, n] = id.split("-");
  const num = countWords(Number(n));
  return deck === "upper" ? `the number ${num} gun of the ${side} battery` : `the ${side} number ${num} gun on the ${deck}`;
}

const SAIL_NAME = (id: string) => id.replace(/-/g, " ");
/** A mast's stay as the period named it: the forestay, the mainstay, the mizzen stay. */
const STAY_NAME = (mast: string) => (mast === "mizzen" ? "mizzen stay" : `${mast}stay`);
/** The braces of the masts named ("fore braces", "fore and main braces"), and their yards ("fore yards"). */
const cutGear = (groups: string[]): string => `${nameList(groups)} braces`;
const yardsOf = (groups: string[]): string => `${nameList(groups)} yards`;
const GROUP_NAME: Record<string, string> = { fore: "fore braces", main: "main braces", mizzen: "mizzen braces", spanker: "spanker sheet", head: "jib sheets", stay: "staysail sheets" };
/** A trim group's ropes, the spanker's sheet by her own name for that sail. */
const groupName = (cls: ShipClass, group: string) => (group === "spanker" ? `${spankerName(cls)} sheet` : GROUP_NAME[group] ?? group);

/**
 * An umpire's rulings of one moment (gunnery.md, D8): ours reports what he rules against us, and
 * what he makes of our fire on her. A ball that lodges is said to have done nothing, so the captain
 * learns the range at which his shot cannot pierce her.
 */
function rulingWords(d: Record<string, unknown>, world?: World): string | null {
  // Each sheet by the ship's own sail (ticket T30: the brig's boom mainsail called "the spanker").
  const cls = world?.ships.find((x) => x.id === d.on)?.cls, sheet = (c: string) => (cls ? groupName(cls, c) : GROUP_NAME[c] ?? c);
  const men = Number(d.men), through = Number(d.through), lodged = Number(d.lodged), glanced = Number(d.glanced ?? 0);
  const guns = (d.guns as string[]) ?? [], away = (d.away as string[]) ?? [], cut = (d.cut as string[]) ?? [], stays = (d.stays as string[]) ?? [];
  const masts = [...new Map(((d.masts as { mast: string; away: boolean }[]) ?? []).map((m) => [m.mast, m])).values()]; // the worst of each mast: shot away after wounded
  const parts: string[] = [];
  const rakedFrom = d.raking && typeof d.rakedFrom === "string" ? d.rakedFrom : null;
  if (d.ours) {
    if (rakedFrom && through) parts.push(`${through === 1 ? "Her shot" : `${cap(countWords(through))} of her shot`} ruled raking us from ${rakedFrom}, sir.`);
    if (d.swept && men) parts.push("Her grape ruled over our rail, sir.");
    if (men) parts.push(`${cap(countWords(men))} of our people ruled out of action, sir, marked with red lead and sent below.`);
    for (const g of guns) parts.push(`${gunName(g).replace(/^the /, "Our ")} ruled dismounted.`);
    for (const s of away) parts.push(`Our ${SAIL_NAME(s)} ruled shot away: the hands are letting fly its sheets.`);
    for (const c of cut) parts.push(`Our ${sheet(c)} ruled cut; the boatswain's mates are knotting ${sheet(c).endsWith("s") ? "them" : "it"}.`);
    for (const m of stays) parts.push(`Our ${STAY_NAME(m)} ruled cut, sir: the boatswain's mates are knotting it.`);
    for (const m of masts) parts.push(m.away ? `Our ${m.mast}mast ruled shot away, sir.` : `Our ${m.mast}mast ruled wounded, sir.`);
    if (d.wheel) parts.push("Our wheel ruled shot away, sir: rigging the relieving tackles.");
    if (d.leaks) parts.push(`${cap(countWords(Number(d.leaks)))} shot ruled below the water: a leak noted.`);
    if (!parts.length && lodged) parts.push(`${lodged === 1 ? "Her shot" : `${cap(countWords(lodged))} of her shot`} ruled lodged in our side, sir: not through.`);
    else if (!parts.length && glanced) parts.push(`${glanced === 1 ? "Her shot" : `${cap(countWords(glanced))} of her shot`} ruled glanced off our timbers, sir: not through.`);
    else if (!parts.length && d.holed) parts.push("Our canvas ruled holed, sir.");
    return parts.length ? `Umpire: ${parts.join(" ")}` : null;
  }
  const name = `the ${d.name}`;
  if (through && rakedFrom) parts.push(`I make it ${countWords(through)} shot in at ${possessive(name)} ${rakedFrom === "ahead" ? "bow" : "stern"}, raking her fore and aft, sir.`);
  else if (through) parts.push(`I make it ${countWords(through)} shot through ${possessive(name)} side${d.raking ? ", raking her" : ""}, sir.`);
  if (lodged) parts.push(through ? `${cap(countWords(lodged))} more lodged without going through.` : `${cap(countWords(lodged))} shot lodged in ${possessive(name)} side without going through, sir.`);
  if (glanced) parts.push(through || lodged ? `${cap(countWords(glanced))} more glanced off.` : `${cap(countWords(glanced))} shot glanced off ${name} without going in, sir.`);
  if (d.swept && men) parts.push(`Our grape over ${possessive(name)} rail, sir.`);
  if (men) parts.push(`I rule ${countWords(men)} of her people out of action.`);
  for (const g of guns) parts.push(`${gunName(g).replace(/^the /, "Her ")} ruled dismounted.`);
  for (const s of away) parts.push(`Her ${SAIL_NAME(s)} is ruled shot away.`);
  for (const c of cut) parts.push(`Her ${sheet(c)} ruled cut.`);
  for (const m of stays) parts.push(`Her ${STAY_NAME(m)} ruled cut.`);
  for (const m of masts) parts.push(m.away ? `Her ${m.mast}mast ruled shot away!` : `Her ${m.mast}mast ruled wounded.`);
  if (d.wheel) parts.push("Her wheel ruled shot away.");
  if (!parts.length && d.holed) parts.push(`${possessive(cap(name))} canvas holed, sir.`);
  // Nothing before names her: the first "Her" does (ticket T30: "Umpire: Her mainstay ruled cut.").
  if (parts[0]?.startsWith("Her ")) parts[0] = `${possessive(cap(name))} ${parts[0].slice(4)}`;
  return parts.length ? `Umpire: ${parts.join(" ")}` : null;
}

/**
 * The status line of real damage (real-damage.md, step 2): what the officers have told the captain, never
 * what they have not, and how long since the last report. Null with the umpires, or nothing told.
 */
export function damageStatus(world: World): string | null {
  const r = world.ships[0]?.rulings;
  if (world.damage !== "real" || !r?.told?.length) return null;
  const items = r.told.flatMap((x) => x.items);
  const n = (what: string, p: (f: (typeof items)[number]) => boolean = () => true) => items.filter((f) => f.what === what && p(f)).length;
  const counted = (k: number, one: string, many: string) => `${countWords(k)} ${k === 1 ? one : many}`;
  const parts: string[] = [];
  const guns = n("gun"), away = n("sail", (f) => !!f.away), holed = n("sail", (f) => !f.away), cut = n("braces"), stays = n("stay");
  const masts = n("mast", (f) => !!f.away), holes = n("leak");
  // Each mast once: a second shot in a wounded mast is not a second mast, and one shot away is no longer wounded.
  const gone = new Set(items.filter((f) => f.what === "mast" && f.away).map((f) => f.mast));
  const wounded = new Set(items.filter((f) => f.what === "mast" && !f.away && !gone.has(f.mast)).map((f) => f.mast)).size;
  if (guns) parts.push(`${counted(guns, "gun", "guns")} dismounted`);
  if (away) parts.push(`${counted(away, "sail", "sails")} shot away`);
  if (holed) parts.push(`canvas holed`);
  if (cut) parts.push(`${counted(cut, "set", "sets")} of braces or sheets cut`);
  if (stays) parts.push(`${counted(stays, "stay", "stays")} cut`);
  if (masts) parts.push(`${counted(masts, "mast", "masts")} shot away`);
  if (wounded) parts.push(`${counted(wounded, "mast", "masts")} wounded`);
  if (n("wheel")) parts.push("the wheel shot away");
  // The holes the carpenter has found, as the damage report counts them (ticket T30: one here where he had found three).
  const found = (r.holes ?? []).filter((h) => world.t >= h.at + CARPENTER_S - 1e-9), plugged = found.filter((h) => h.plugged !== undefined).length;
  const k = Math.max(holes, found.length);
  if (k) parts.push(`${counted(k, "shot hole", "shot holes")} below the water${plugged === k ? " (plugged)" : plugged ? ` (${countWords(plugged)} plugged)` : ""}`);
  if (r.sounded) parts.push(`${wellWords(r.sounded.feet, r.sounded.feet).replace(/ in the well, sir, and holding steady\.$/, "").toLowerCase()} in the well at the last sounding`);
  const men = (r.killed ?? 0) + (r.wounded ?? 0);
  if (r.countedAs) parts.push(`${countWords(r.countedAs.killed)} killed and ${countWords(r.countedAs.wounded)} wounded (the surgeon)${men > (r.counted ?? 0) && n("men") ? ", more men down since" : ""}`);
  else if (men && n("men")) parts.push("men down (not yet counted)");
  if (!parts.length) return null;
  const ago = world.t - r.told.at(-1)!.t;
  return `Damage reported: ${parts.join(", ").replace(/, ([^,]*\(the surgeon\))$/, "; $1")}; the last report ${ago < 60 ? "a few seconds" : `${Math.floor(ago / 60)} min`} ago.`;
}

/** In the fight, every ten minutes, how she looks from our deck (T81, 11 a; orders/seen.ts, howSheLooks). */
function looksWords(d: Record<string, unknown>): string {
  const parts = lookParts(d);
  const her = cap(theOf(d.name));
  if (d.far) return `${her}'s too far off now, sir, for me to see what harm she has.`;
  return parts.length ? `${her} as she looks, sir: ${parts.join("; ")}.` : `${her} shows no harm that I can see, sir.`;
}

/** The parts of how she looks: her sails shot away and split, masts gone, her fire, low in the water, men falling. */
function lookParts(d: Record<string, unknown>): string[] {
  const sails = (k: string) => andList((d[k] as string[]).map(SAIL_NAME));
  const parts: string[] = [];
  if ((d.away as string[]).length) parts.push(`her ${sails("away")} shot away`);
  if ((d.split as string[]).length) parts.push(`her ${sails("split")} split`);
  if ((d.masts as string[]).length) parts.push(`her ${andList((d.masts as string[]).map((m) => `${m}mast`))} gone by the board`);
  if (d.fire === 1) parts.push("her fire slackening");
  if (d.fire === 2) parts.push("little left of her broadside");
  if (d.low) parts.push("low in the water");
  if (d.men) parts.push("men falling on her deck");
  // What shows of her side within holesSeenWithin (orders/seen.ts): three cables by eye, six by the glass.
  if (d.hulled) parts.push(d.hulled === 2 ? "we're hulling her again and again" : "we've hulled her");
  if (d.scored) parts.push("her side scored where shot glanced off");
  if (d.holed) parts.push(d.holed === 2 ? "her canvas full of holes" : "holes in her canvas");
  for (const m of (d.wounded as MastSeen[] | undefined) ?? []) parts.push(mastSeenWords(m));
  if (d.rigging) parts.push("her rigging cut about");
  return parts;
}

/** A mast through the glass, by its grade, kept to what can be seen (the coordinator, after T105). */
function mastSeenWords(m: MastSeen): string {
  const name = m.mast === "mizzen" ? "mizzen" : `${m.mast}mast`;
  return m.grade === "struck" ? `a shot in her ${name}` : m.grade === "wounded" ? `her ${name} looks wounded`
    : m.grade === "badly wounded" ? `her ${name} badly wounded: it's working` : `her ${name} tottering`;
}

/** Her harm as studied through the glass (orders/study.ts): the first lieutenant's words, or "no harm to be seen". */
export function harmWords(h: { away: string[]; split: string[]; masts: string[]; fire: number; low: boolean; hulled?: number; holed?: number; wounded?: MastSeen[]; rigging?: boolean; scored?: boolean } | null): string {
  const parts = h ? lookParts(h as unknown as Record<string, unknown>) : [];
  return parts.length ? parts.join("; ") : "no harm to be seen";
}

/** Real damage, step 5: another vessel's harm as our officers see it from the deck (orders/seen.ts). */
function seenWords(d: Record<string, unknown>): string {
  const items = (d.items as { what: string; sail?: string; mast?: string; stage?: number }[]) ?? [];
  const who = cap(theOf(d.name));
  return items.map((f, i) => {
    const first = i === 0;
    switch (f.what) {
      case "sail": return first ? `${possessive(who)} ${SAIL_NAME(f.sail!)} is shot away, sir!` : `Her ${SAIL_NAME(f.sail!)} is shot away!`;
      case "mast": return first ? `${possessive(who)} ${f.mast}mast is gone by the board, sir!` : `Her ${f.mast}mast is gone by the board!`;
      case "low": return first ? `${who} is low in the water, sir, and sluggish: she's making water.` : "She's low in the water and sluggish: she's making water.";
      // Her captain struck down (T139 part 4).
      case "captain": return first ? `${possessive(who)} captain is down, sir: they're carrying him below.` : "Her captain is down: they're carrying him below.";
      // Her people (K4, with nerve on).
      case "people": return f.stage === 2
        ? `${first ? `${possessive(who)} deck is emptying, sir` : "Her deck is emptying"}: most of her people have gone below. She'll not stand much more.`
        : `${first ? `${possessive(who)} people are leaving their guns, sir` : "Her people are leaving their guns"}: I can see men running below.`;
      default: return f.stage === 2 ? `${possessive(who)} fire is half what it was, sir: there's little left of her broadside.` : `${possessive(who)} fire is slackening, sir: she has guns dismounted.`;
    }
  }).join(" ");
}

/** "a, b and c". */
const andWords = (parts: string[]) => (parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0] ?? "");

/**
 * A mast struck, as the carpenter tells it (T105): graded by the strength left, not by the shots in it; a lower mast
 * struck below decks by a ball through her side said so. A finding with no measure (made by hand) is "wounded".
 */
function mastStruckWords(f: { mast?: string; section?: string; left?: number; below?: true }): string {
  const name = f.section ? sectionName(f.section) : `${f.mast}mast`;
  const grade = f.left === undefined ? "wounded" : mastGrade(f.left);
  const what = {
    struck: ["is struck, sir: no great harm.", "No great harm."],
    wounded: ["is wounded, sir. She'll stand if we spare her.", "It's wounded: she'll stand if we spare her."],
    "badly wounded": ["is badly wounded, sir: she'll not bear much sail on it. She wants fishing.", "It's badly wounded: she'll not bear much sail on it, and wants fishing."],
    tottering: ["is tottering, sir: we must fish it, or get the sail off it.", "It's tottering: we must fish it, or get the sail off it."],
  }[grade];
  return f.below ? `A ball through the side has struck the ${name} below decks, sir. ${what[1]}` : `The ${name} ${what[0]}`;
}

/**
 * A wounded mast as the carpenter tells it (T61), graded by the strength left as he told it (T105): "the mainmast is
 * badly wounded: my crew are fishing it with twelve men, about twenty minutes more"; "the mainmast is fished: she'll
 * carry her full sail again in a breeze, though she's weaker than she was"; or, nobody at it, "she wants fishing" below
 * FISH_BELOW, else "she'll stand if we spare her" (or, struck, "no great harm").
 */
function woundWords(name: string, w: ReturnType<typeof mastWork>, left?: number): string {
  const grade = left === undefined ? "wounded" : mastGrade(left);
  if (w.fishing) {
    const it = w.fishing.section && sectionName(w.fishing.section) !== name ? `the ${sectionName(w.fishing.section)}` : "it";
    return `the ${name} is ${grade}: my crew are fishing ${it} with ${countWords(w.fishing.men)} men, ${aboutWords(w.fishing.left)} more`;
  }
  if (w.fished && !w.wanting) return `the ${name} is fished: ${w.bearsMore ? "she'll carry her full sail again in a breeze, though she's weaker than she was" : "she'll bear more than she did, though not what she was"}`;
  if (left !== undefined && left >= FISH_BELOW) return `the ${name} is ${grade}: ${grade === "struck" ? "no great harm" : "she'll stand if we spare her"}`;
  return `the ${name} is ${grade}: she wants fishing`;
}

/**
 * "Damage report" (the user, 2026-12-11): all the harm to the ship and the repairs in hand, each matter from the
 * officer whose it is, one line each: the first lieutenant the men and the guns, the boatswain the rigging and the
 * helm, the carpenter the hull, the well, the pumps and the masts, the master the sails. In real damage each knows
 * what he has found (told, or found and kept for his next report: damage.ts), and the state of his own work; with
 * the umpires, everything they have ruled.
 */
export function damageReport(world: World, v: Vessel = world.ships[0]!): string[] {
  const r = v.rulings, t = world.t, real = world.damage === "real";
  const found: Finding[] = real && r ? [...(r.told ?? []).flatMap((x) => x.items), ...(r.found ?? []).filter((f) => (f.due ?? Infinity) <= t)] : [];
  const knows = (p: (f: Finding) => boolean) => !real || found.some(p);
  const inTime = (s: number) => (s >= 3600 ? hoursWords(s) : minutesWords(Math.max(1, Math.ceil(s / 60)) * 60));
  const lines: string[] = [];
  const say = (role: Speaker, said: string[]) => {
    if (!said.length) return;
    const last = said.length - 1;
    lines.push(`${SPEAKER_NAMES[role]}: ${said.map((x, i) => `${cap(x)}${i === last ? ", sir." : "."}`).join(" ")}`);
  };

  // The first lieutenant: the men, and the guns.
  const fl: string[] = [];
  if (r) {
    if (real) {
      const c = r.countedAs, men = (r.killed ?? 0) + (r.wounded ?? 0);
      if (c && c.killed + c.wounded) fl.push(`we have ${countWords(c.killed)} killed and ${countWords(c.wounded)} wounded, by the surgeon's count${men > (r.counted ?? 0) ? ", and more down since" : ""}`);
      else if (men && found.some((f) => f.what === "men")) fl.push("we have men down: the surgeon will count them when the action is over");
    } else {
      const out = menOut(v);
      if (out) fl.push(`${countWords(out)} men out of action of ${countWords(v.cls.complement)}`);
    }
    const guns = r.dismounted.filter((g) => knows((f) => f.what === "gun" && f.gun === g));
    if (guns.length) fl.push(`${guns.map(gunName).join(", ").replace(/, ([^,]*)$/, " and $1")} ${guns.length === 1 ? "is" : "are"} dismounted`);
  }
  // The boatswain: braces and stays cut and knotting, and the wheel.
  const bo: string[] = [];
  if (r) {
    // A sheet whose every sail is shot away is no news (ticket T30: "the boom mainsail sheet is cut" with the sail gone).
    const gone = (group: string) => { const of = v.cls.sails.filter((x) => x.trim === group); return of.length > 0 && of.every((x) => v.ship.sails[x.id]?.lost); };
    const cut = r.cut.filter((c) => knows((f) => f.what === "braces" && f.group === c.group) && !gone(c.group));
    // Hands lent him are told with his mates (T61).
    const lent = partyMen(partyOf(v, "rigging")), mates = lent ? `my mates and ${countWords(lent)} hands are` : "my mates are";
    cut.forEach((c, i) => {
      const name = groupName(v.cls, c.group), many = name.endsWith("s");
      bo.push(r.cut[0] === c ? `the ${name} ${many ? "are" : "is"} cut: ${mates} knotting ${many ? "them" : "it"}, done in ${inTime(c.done - t)}`
        : `the ${name} ${many ? "are" : "is"} cut, and wait${many ? "" : "s"} ${many ? "their" : "its"} turn`);
      void i;
    });
    for (const s of (r.stays ?? []).filter((x) => knows((f) => f.what === "stay" && f.mast === x.mast)))
      bo.push(r.stays![0] === s ? `the ${STAY_NAME(s.mast)}'s cut: ${mates} knotting it, done in ${inTime(s.done - t)}` : `the ${STAY_NAME(s.mast)}'s cut, and waits its turn`);
    if (r.wheel && knows((f) => f.what === "wheel")) {
      if (t < r.wheel.tackles) bo.push(`the wheel's shot away: the relieving tackles will be rigged in ${inTime(r.wheel.tackles - t)}`);
      else if (t < r.wheel.repaired) bo.push(`we're steering by the relieving tackles; the wheel will be repaired in ${inTime(r.wheel.repaired - t)}`);
    }
  }
  // The carpenter: shot holes and his plugs, the well, the pumps, the masts.
  const ca: string[] = [];
  if (r) {
    if (real) {
      const holes = (r.holes ?? []).filter((h) => t >= h.at + CARPENTER_S - 1e-9);
      if (holes.length) {
        const plugged = holes.filter((h) => h.plugged !== undefined).length;
        const fothered = holes.filter((h) => h.unreachable && h.plugged === undefined && h.fothered !== undefined).length;
        const cannot = holes.filter((h) => h.unreachable && h.plugged === undefined && h.fothered === undefined).length;
        const plugging = holes.length - plugged - cannot - fothered;
        // The sail being fothered over those he cannot come at (T61), and how long it will be.
        const fothering = v.repairs?.work.find((x) => x.id === "fother");
        const over = fothering && cannot ? `, with a sail being fothered over ${cannot === 1 ? "it" : "them"}, ${aboutWords(fothering.done - t)} more` : "";
        const parts = [plugged ? `${countWords(plugged)} plugged` : "", plugging ? `${countWords(plugging)} I'm plugging now` : "", fothered ? `${countWords(fothered)} fothered` : "", cannot ? `${countWords(cannot)} I can't come at` : ""].filter(Boolean);
        ca.push(`${countWords(holes.length)} shot ${holes.length === 1 ? "hole" : "holes"} below the water: ${parts.join(", ").replace(/, ([^,]*)$/, ", and $1")}${over}`);
      }
    } else {
      // The shot the umpires ruled into her side (ticket T30: five lodged, and "No damage to report").
      const into = r.log.filter((x) => x.kind === "through" || x.kind === "lodged"), through = into.filter((x) => x.kind === "through").length;
      if (into.length) ca.push(`${countWords(into.length)} shot ruled into our side, ${through ? `${through === into.length ? "all" : `${countWords(through)} of them`} through` : "none of them through"}`);
      if (r.leaks) ca.push(`${r.leaks === 1 ? "a leak" : `${countWords(r.leaks)} leaks`} below the water`);
    }
    if (r.sounded) {
      const trend = wellTrend(r.sounded.feet - (r.sounded.gain ?? 0), r.sounded.feet);
      const ago = t - r.sounded.t;
      ca.push(`${wellDepth(r.sounded.feet)} in the well at the last sounding, ${ago < 60 ? "just now" : `${minutesWords(Math.floor(ago / 60) * 60)} ago`}, and ${trend}`);
    }
    const pumping = menAtPumps(v);
    if (pumping) ca.push(`we have ${countWords(pumping)} men at the pumps`);
    else if (r.sounded && r.sounded.feet > 1) ca.push("nobody is at the pumps");
    // The masts: each once, gone or struck with the least strength told of it (real, T105), or as the umpires ruled.
    const masts = new Map<string, { away: boolean; left?: number }>();
    for (const f of found.filter((x) => x.what === "mast" && x.mast)) {
      const m = masts.get(f.mast!) ?? { away: false };
      const left = f.left === undefined ? m.left : Math.min(m.left ?? 1, f.left);
      masts.set(f.mast!, { away: m.away || !!f.away, ...(left !== undefined ? { left } : {}) });
    }
    // Each wounded mast as it stands (T61): being fished, who is at it and how long; fished, and what she'll bear.
    if (!real) for (const id of Object.keys(v.ship.wounded ?? {})) ca.push(woundWords(sectionName(id), mastWork(world, v, [id]), v.ship.wounded![id]));
    for (const [mast, m] of masts) {
      if (m.away) { ca.push(`the ${mast}mast is shot away`); continue; }
      const sections = Object.keys(v.ship.wounded ?? {}).filter((id) => v.cls.sections.find((x) => x.id === id)?.mast === mast);
      ca.push(woundWords(`${mast}mast`, mastWork(world, v, sections), m.left));
    }
  }
  // The master: sails shot away, split or holed, the new ones being bent, the sailmaker's work, and what he holds to balance her.
  const ma: string[] = [];
  const known = new Set(found.filter((f) => f.what === "sail" && f.sail).map((f) => f.sail!));
  const bending = v.crew.bending, holed: string[] = [];
  for (const spec of v.cls.sails) {
    const st = v.ship.sails[spec.id];
    if (!st) continue;
    const job = bending?.jobs.find((j) => j.sail === spec.id), mending = bending?.sailmaker.find((x) => x.sail === spec.id);
    const harmed = st.lost || st.split || (st.holes ?? 0) > 0; // with the umpires, holed canvas too (ticket T30)
    if (!(real ? known.has(spec.id) : harmed) && !job) continue;
    const name = SAIL_NAME(spec.id);
    // Holed and no worse, nothing doing: told together, below.
    if (!st.lost && !st.split && !job && !mending) { holed.push(name); continue; }
    const state = st.lost ? "is shot away" : st.split ? "is split" : job ? "is split" : "is holed";
    const doing = job ? `: the topmen are bending a new one, done in ${inTime(bendLeft(job))}`
      : st.split && !st.lost && sparesOf(v.cls, v.ship, spec.id) < 1 ? ": we have no spare for it" : "";
    ma.push(`the ${name} ${state}${doing}${mending ? `; the sailmaker has the old one, mended in ${inTime(mending.left)}` : ""}`);
  }
  if (holed.length) ma.push(`the ${holed.join(", ").replace(/, ([^,]*)$/, " and $1")} ${holed.length === 1 ? "is" : "are"} holed, and will stand`);
  for (const x of bending?.sailmaker ?? []) if (!ma.some((l) => l.includes(SAIL_NAME(x.sail)))) ma.push(`the sailmaker is mending the ${SAIL_NAME(x.sail)}, done in ${inTime(x.left)}`);
  const held = v.crew.balance?.taken ?? [];
  if (held.length) ma.push(`to keep her in balance I have ${held.map((x) => `the ${x.label.toLowerCase()} ${x.kind === "hand" ? "handed" : x.kind === "reef" ? "reefed" : x.kind === "brail" ? "brailed up" : "set"}`).join(", ").replace(/, ([^,]*)$/, " and $1")}`);

  say("first-lieutenant", fl);
  say("boatswain", bo);
  say("carpenter", ca);
  say("master", ma);
  return lines.length ? lines : [`${ROLE_NAMES["first-lieutenant"]}: No damage to report, sir.`];
}

/**
 * Guns silent for want of men (T19): "The number six, seven and eight guns can't be worked, sir: I've no
 * more hands to make up their crews." Then what would free men: the pumps secured, other work done, or
 * else only men from the sails or the marines.
 */
function silentWords(f: { crews: string[]; free: { pumps: number; other: number } }, cls: ShipClass): string {
  const and = (xs: string[]) => xs.length === 1 ? xs[0]! : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
  const split = f.crews.map((id) => ({ deck: id.slice(0, id.lastIndexOf("-")), n: countWords(Number(id.slice(id.lastIndexOf("-") + 1))) }));
  const upper = split.filter((c) => c.deck === "upper").map((c) => c.n);
  const list = and([...(upper.length ? [`number ${and(upper)}`] : []), ...split.filter((c) => c.deck !== "upper").map((c) => `${c.deck} number ${c.n}`)]);
  const free: string[] = [];
  if (f.free.pumps) free.push(`Securing the pumps would give me ${countWords(f.free.pumps)}.`);
  if (f.free.other) free.push(`${cap(countWords(f.free.other))} more are at work about the ship, and come back to the guns when it is done.`);
  if (!free.length) free.push(billFor(cls).groups.some((g) => g.kind === "marines") ? "Only men from the sails or the marines would man them." : "Only men from the sails would man them.");
  return [`The ${list} guns can't be worked, sir: I've no more hands to make up their crews.`, ...free].join(" ");
}

/** Real damage, told by the officer whose matter it is (real-damage.md): each finding in his words. */
function damageWords(d: Record<string, unknown>, cls: ShipClass, manned: boolean): string | null {
  const items = (d.items as { what: string; sail?: string; away?: boolean; group?: string; mast?: string; gun?: string; men?: number; killed?: number; wounded?: number; unreachable?: boolean; shots?: number; hits?: number }[]) ?? [];
  const parts: string[] = [];
  const well = items.find((f) => f.what === "well") as { before?: number; feet?: number } | undefined;
  if (well) return wellWords(well.before ?? 1.25, well.feet ?? 1.25);
  const count = items.find((f) => f.what === "casualties");
  if (count) return surgeonWords(count.killed ?? 0, count.wounded ?? 0);
  const holed = items.filter((f) => f.what === "sail" && !f.away).length;
  for (const f of items) {
    switch (f.what) {
      case "sail": if (f.away) parts.push(`The ${nameOfSail(cls, f.sail!)}'s shot away, sir: the hands are letting fly its sheets.`); break;
      case "braces": {
        // Gathered (T105): two and more cut told as one line.
        const cut = items.filter((x) => x.what === "braces");
        if (cut.length > 1) {
          if (cut[0] === f) parts.push(`The running rigging is much cut, sir: ${andWords(cut.map((x) => `the ${groupName(cls, x.group!)}`))}. My mates are at it.`);
          break;
        }
        const name = groupName(cls, f.group!), many = name.endsWith("s");
        parts.push(`The ${name} ${many ? "are" : "is"} cut, sir: my mates are knotting ${many ? "them" : "it"}.`);
        break;
      }
      case "stay": parts.push(`The ${STAY_NAME(f.mast!)}'s cut, sir: my mates are knotting it.`); break;
      case "wheel": parts.push("The wheel's shot away, sir! Rigging the relieving tackles."); break;
      case "gun": parts.push(`${cap(gunName(f.gun!))} is dismounted, sir.`); break;
      case "men": break; // said once below, by the whole (ticket T30: "Several men down" twice in one line)
      case "crews": parts.push(silentWords(f as unknown as { crews: string[]; free: { pumps: number; other: number } }, cls)); break;
      case "mast": parts.push(f.away ? `The ${f.mast}mast's shot away, sir!` : mastStruckWords(f)); break;
    }
  }
  const men = items.filter((f) => f.what === "men").reduce((n, f) => n + (f.men ?? 0), 0);
  const rough = men ? roughWords(men, manned) : null;
  if (rough) parts.unshift(rough);
  if (holed) parts.push(holed === 1 ? "Our canvas is holed, sir." : `Our canvas is holed in ${countWords(holed)} places, sir.`);
  const leaks = items.filter((f) => f.what === "leak" && !f.unreachable).length, cannot = items.filter((f) => f.what === "leak" && f.unreachable).length;
  if (leaks) parts.push(leaks === 1 ? "A shot hole below the water, sir. I'm plugging it." : `${cap(countWords(leaks))} shot holes below the water, sir. I'm plugging them.`);
  if (cannot) parts.push(cannot === 1 ? "A shot hole below the water that I can't come at, sir: it's behind the stores in the hold. She'll take water through it." : `${cap(countWords(cannot))} shot holes below the water that I can't come at, sir: they're behind the stores in the hold. She'll take water through them.`);
  return parts.length ? parts.join(" ") : null;
}

/** A stage of a strange sail made out (the-captains-view.md, model 4): her rig, her colours, her force. */
/** That the strange sails have letters (known.ts, `tellLetter`): and the words that use one. The letter itself he does not say (T150). */
const letterWords = (letter: string): string => ` We've given each of them a letter, sir, till we have her name, and you may order by it. (make for ${letter})`;
function madeOutWords(d: Record<string, unknown>): string {
  const who = cap(String(d.name)), hail = d.by === "masthead" ? "Deck there! " : "";
  // Her character, a supposition (T133): "The brig looks like a man-of-war, sir, by ...", or looked at again.
  if (d.detail === "character") return `${hail}${who} ${d.words}`;
  // Her ports counted, and she is not what he supposed: "She's no gun-brig after all, sir: the brig is ...".
  if (d.detail === "force" && d.after) return `${hail}She's no ${d.after} after all, sir: ${String(d.name)} is ${d.words}${d.confirmed ? `: the ${d.confirmed}` : ""}.`;
  // Her force confirms a briefed escort (T144): "The brig is a gun-brig of 10 guns, sir: the Vigilante."
  if (d.detail === "force" && d.confirmed) return `${hail}${who} is ${d.words}, sir${String(d.name).includes(String(d.confirmed)) ? "" : `: the ${d.confirmed}`}.`;
  if (d.detail === "colours") {
    if (d.nation === null) return `${hail}${who} has hauled down her colours, sir.`;
    return d.was !== undefined && d.was !== null ? `${hail}${who} has hoisted ${d.words}, sir.` : `${hail}${who} is showing ${d.words}, sir.`;
  }
  // Her force, with her name the word for her kind ("the boat", "a boat"): not "the boat is a boat" (ticket T30).
  const kind = /^an? ([\w-]+)(, and | of )(.*)$/.exec(String(d.words));
  if (d.detail === "force" && kind && String(d.name).toLowerCase() === `the ${kind[1]}`) {
    return `${hail}${who} ${kind[2] === " of " ? `carries ${kind[3]}` : kind[3]}, sir.`;
  }
  return `${hail}${who} is ${d.words}, sir.`;
}



const times = (n: number): string => n === 1 ? "once" : n === 2 ? "twice" : `${numberWords(n)} times`;
/** A boat officer's report of a landing or a taking off, as the first lieutenant passes it on deck (night-and-boats.md, 7). */
/** The most way a boat will hook on at (boat-officer.ts, `hooksOnAt`): "three", "two and a half". */
const mostWay = (f: Record<string, unknown>): string => (Number(f.most ?? 2) === 2.5 ? "two and a half" : numberWords(Number(f.most ?? 2)));

/** "The boatswain" has his capital where a sentence begins, and not in the middle of one (T284). */
const landingWords = (d: Record<string, unknown>): string => landingTold(d).replace(/([a-z,;:] )(The|A)(?= (?:boatswain|master's mate|midshipman)\b)/g, (_m, before: string, art: string) => before + art.toLowerCase());
function landingTold(d: Record<string, unknown>): string {
  const boat = `The ${d.name}'s back, sir.`, who = cap(String(d.officer ?? "Her officer")), party = String(d.party), n = Number(d.count);
  const all = n === 1 ? "" : n === 2 ? ", both of them" : `, all ${numberWords(n)}`;
  if (d.cut) return cliffReport(d);
  // Sent to take them off, she never had them: they are still ashore (the agent's UAT, 2026-12-19).
  // Capsized on the 28th (T170): everyone got out, the gold lost.
  if (d.capsized) return `${boat} She capsized in the surf: ${who} got everyone out and righted her, and has brought ${party} back, wet through, but the gold went to the bottom.`;
  if (d.alarmed) return `${boat} ${who} saw the rockets, and brought ${party} off again: there were lanterns coming along the cliff.`;
  if (d.recalled) return d.how === "land" ? `${boat} ${who} has brought ${party} back${all}, as you ordered. They're sitting in her yet.` : `${boat} ${who} was called back before he could take ${party} off.`;
  if (d.mud) return `${boat} ${who} has brought ${party} back${all}. There was too little water left before that beach to put them out and get off again, and past it there's mud that takes a man to the waist.`;
  if (d.gaveUp) return `${boat} ${who} reports too much surf to land: ${surfWords(Number(d.surf))} on the beach. ${d.how === "land" ? `He has brought ${party} back.` : `He could not take ${party} off; they are still ashore.`}`;
  const without = roundReport(d, boat, who, party);
  if (without) return without;
  const how = d.broughtOff ? `${party} landed, and brought off again${all}` : d.how === "land" ? `${party} landed${all}` : `${party} taken off${all}`;
  const notes: string[] = [];
  if (d.broached) notes.push("she broached in the surf and was bailed out");
  else if (d.sternFirst) notes.push(`she ran in stern-first through ${surfWords(Number(d.surf))} of surf`);
  if (d.afloat) notes.push("she could not take the ground there, and lay at the water's edge on her oars");
  if (d.dryMinutes) notes.push(`she lay dry ${Number(d.dryMinutes) === 1 ? "a minute" : `${numberWords(Number(d.dryMinutes))} minutes`} on the ebb, and was hauled down after the water`);
  // The beach watched (T225): what the boat's officer saw of it, and he was there.
  if (d.beach === "fight") return `${boat} ${who} reports a party of soldiers came down on them as the last of the passengers went over the bow. The chevalier told his uncle to go, and stood in the path up from the beach with his pistols until the others were away among the rocks. ${who} saw him fall, sir, and he did not get up. The count, the priest and the young woman got clear with their friends, and the gold with them.`;
  const quiet = d.beach === "passed" ? ` There were soldiers about: the boat lay in under the rocks with her oars in until they had gone along the top of the beach.` : "";
  // Met on the beach by their friends, or not (NB17).
  const met = d.met === true ? ", and their friends were on the beach to meet them" : "";
  const soldiers = d.soldiers ? ` He has ${countWords(Number(d.soldiers))} of the soldiers in her, who were waiting there with them.` : "";
  const people = !d.passengers || d.broughtOff ? ""
    : d.how !== "land" ? " The old gentleman was the first up the side, sir. He's wet to the waist, and desires his compliments to you."
    : d.met === true ? ` The young woman went up the sand alone, and ${who} kept the others in the boat till she showed him her hand.` : "";
  const alone = d.met === false ? " No one was on the beach to meet them: they went up alone." : "";
  const lay = d.lay ? ` They lay still on the sand ${times(Number(d.lay))} while a lantern went by, sir, and that is what kept him.` : "";
  return `${boat} ${who} reports ${how}${met}${notes.length ? `; ${notes.join("; ")}` : ""}.${lay}${roundNote(d, who)}${people}${soldiers}${alone}${quiet}`;
}

const ROUNDS_WHY: Record<string, string> = {
  raid: "Since we went in at that battery there's been a round of the militia along this beach by night, sir, or so the fishermen say",
  seen: "Since they saw us on the sand there's been a round of the militia along this beach by night, sir, or so the fishermen say",
  soldiers: "There are soldiers along this coast now, sir, and by what the fishermen say they send a round along the beach by night",
};
/** What the first lieutenant looks for from the rounds, and what he would do about them, as the night begins. */
function roundsExpected(d: Record<string, unknown>): string {
  if (d.again) return "There's that round of the militia along the beach by night yet, sir. It may be late before our friends can show a light, and I'd have the cutter in the water for it, and the ship as near in as the master likes.";
  return `${ROUNDS_WHY[String(d.why)] ?? ROUNDS_WHY.soldiers}${d.many ? ", and pretty often" : ""}. Those people will show no light while there's anybody near them, so it may be late, and I shouldn't think the worse of our place for it. When it does show, they'll have the beach to themselves for a while. I'd have the cutter in the water by then, and the ship as near in as the master likes, and lose no time about it.`;
}

/** The boat back without them for the rounds on the beach, as her officer had it. Null where she has them. */
function roundReport(d: Record<string, unknown>, boat: string, who: string, party: string): string | null {
  const why = (d.round as { without?: string } | undefined)?.without;
  if (!why) return null;
  const back = `${boat.replace(/, sir\.$/, "")}, sir, without them.`, lie = "Nobody was hit. They'll have gone back among the rocks, and I don't look to see their light again for an hour, or more.";
  if (why === "tide") return `${back} There were men on the beach, and ${who} lay off on his oars for them to go, until he must come out or be left without water on the bar. He doesn't think that they saw him.`;
  if (why === "before") return `${back} ${who} was within two cables of the sand when they fired on him from the beach, five or six of them. He never saw ${party}. ${lie}`;
  return `${back} He was on the sand, and ${party} coming down to him, when there was a challenge from along the beach, and then they fired. They ran for the rocks, and he got her off. ${lie}`;
}

/** What the rounds came to for a boat that has them: men waited for, or gone by, or their shots. */
function roundNote(d: Record<string, unknown>, who: string): string {
  const r = d.round as { waited?: true; passed?: true; fired?: true; pulledIn?: true } | undefined;
  if (!r) return "";
  const waited = r.waited ? ` There were men on the beach when he came in, and he lay off on his oars till they were gone.` : "";
  const passed = r.passed ? ` A round came along the sand while they were getting in, and they all lay flat till it had gone by. ${who} says that he could have touched the last man with an oar.` : "";
  const fired = r.fired ? ` They were fired on as they came away, by five or six men along the beach.${r.pulledIn ? ` The last of ${String(d.party)} came in over the side by the collar.` : ""} There's nobody hit.` : "";
  return `${waited}${passed}${fired}`;
}

/** Surf in a seaman's words, in feet: "a foot or two", "three feet", "five feet". */
function surfWords(m: number): string {
  if (m < 0.6) return "a foot or two";
  return `${numberWords(Math.round(m / 0.3048))} feet`;
}

/**
 * The first lieutenant's word of the people at quarters as their nerve goes (the-ships-company-plan.md, K2): never a
 * number, only what he sees. The guns are named where they stand ("the after guns"), the sail trimmers and the marines
 * by name; when half the people have gone below, they are looking aft for the colours to come down.
 */
export function nerveWords(state: string, where: string, most: boolean, o: { places?: string[]; again?: boolean } = {}): string {
  const places = o.places ?? (where ? [where] : []);
  const join = (l: string[]) => (l.length <= 1 ? (l[0] ?? "") : `${l.slice(0, -1).join(", ")} and ${l.at(-1)}`);
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  // Each kind of group in its own words (the playtest, 2026-12-19): guns are served and fall silent, the marines give
  // way, the sail trimmers leave the braces short-handed.
  const guns = join(places.filter((p) => /\bguns\b/.test(p))), marines = places.includes("the marines"), trimmers = places.includes("the sail trimmers");
  const aft = most ? " The people are looking aft, sir. They'll not stand much more." : "";
  const more = o.again ? "More men" : "Men", said: string[] = [];
  const sir = () => (said.length ? "" : ", sir");
  switch (state) {
    case "flagging":
      if (guns) said.push(`The men at ${guns} are flagging, sir: they're slow in serving them.`);
      if (marines) said.push(said.length ? "The marines are flagging too." : "The marines are flagging, sir.");
      if (trimmers) said.push(said.length ? "The sail trimmers are flagging too." : "The sail trimmers are flagging, sir.");
      return said.join(" ");
    case "breaking":
      if (guns) said.push(`${more} leaving ${guns} for the hatchways, sir!`);
      if (marines) said.push(`The marines are giving way${sir()}!`);
      if (trimmers) said.push(`The waist is thinning${sir()}: men going below!`);
      return said.join(" ");
    case "broken":
      if (guns) said.push(`They're running below, sir! ${o.again ? `More of ${guns}` : cap(guns)} are silent.`);
      if (marines) said.push(`The marines have gone below${sir()}.`);
      if (trimmers) said.push(`The sail trimmers have gone below${sir()}: the braces are short-handed.`);
      return said.join(" ") + aft;
    case "rallied":
      return `The men are coming back up to ${join(places)}, sir.`;
    default:
      return `${cap(join(places))}: ${state}, sir.`;
  }
}

/** What a blow between two ships has broken (solids.ts), ours first, in one line. */
function blowWords(world: World, items: readonly HarmItem[]): string | null {
  const us = ours(world).id, said: string[] = [];
  for (const own of [true, false]) {
    const list = items.filter((i) => (i.ship === us) === own), whose = own ? "our" : "her";
    // The jib-boom goes with the bowsprit, and the chains with the mast they held.
    const gone = (what: HarmItem["what"], mast?: string) => list.some((i) => i.what === what && !i.sprung && (mast === undefined || i.mast === mast));
    for (const i of list) {
      if (i.what === "jib-boom" && gone("bowsprit")) continue;
      if (i.what === "chains" && gone("mast", i.mast)) continue;
      const at = i.on ? ` on the ${i.on.side} ${i.on.place === "waist" ? "side of the waist" : i.on.place}` : "";
      said.push(i.what === "jib-boom" ? `${whose} jib-boom is ${i.sprung ? "sprung" : "carried away"}`
        : i.what === "bowsprit" ? `${whose} bowsprit is ${i.sprung ? "sprung" : "gone"}`
        : i.what === "bulwark" ? `${whose} bulwark is stove in${at}`
        : i.what === "chains" ? `${whose} ${i.on?.side ?? ""} ${i.mast} chains are carried away`
        : i.what === "shrouds" ? `two of ${whose} ${i.on?.side ?? ""} ${i.mast} shrouds have parted`
        : i.what === "mast" ? `${whose} ${i.mast}mast ${i.sprung ? "is sprung" : "has gone by the board"}`
        : `${whose} side is stove near the water${at}`);
    }
  }
  if (!said.length) return null;
  const last = said.pop()!, line = said.length ? `${said.join(", ")}, and ${last}` : last;
  return `${capital(line)}, sir.`;
}

/** Grapnels, lashings and fouled gear between two ships, ours one of them (holds.ts). */
function holdWords(world: World, type: string, d: Record<string, unknown>): string | null {
  const us = ours(world).id, mine = d.by === us, her = spokenName(world, String(mine ? d.other : d.by)), name = her ? theOf(her) : "the other", kind = String(d.kind);
  if (type === "HoldFast") {
    if (kind === "grapnel") return mine ? `A grapnel's fast in ${name}, sir, from the ${d.place}. Hauling in.` : `${capital(name)} has a grapnel into us, sir, and is hauling in.`;
    if (kind === "lashing") {
      if (!d.bowsprit) return mine ? `She's lashed to us, sir, side to side.` : `${capital(name)}'s people have lashed us to her, sir.`;
      const whose = d.bowsprit === us ? "our bowsprit" : "her bowsprit", under = d.bowsprit === us ? "her" : "our";
      return mine ? `${capital(whose)} is lashed to ${under} ${d.mast}mast, sir.` : `${capital(name)}'s people have lashed ${whose} to ${under} ${d.mast}mast, sir.`;
    }
    if (kind === "anchor") return mine ? `Our anchor has hooked in her ${d.mast} shrouds, sir.` : `Her anchor has hooked in our ${d.mast} shrouds, sir.`;
    return `Our yards are locked with ${name}'s, sir.`;
  }
  if (type === "HoldParted") {
    const what = kind === "grapnel" ? `${mine ? "A" : "One of her"} grapnel${mine ? "'s line" : " lines"} has parted` : kind === "lashing" ? "The lashing has parted" : kind === "yards" ? "The yards have torn clear"
      : kind === "anchor" ? `${mine ? "Our" : "Her"} anchor has torn out` : `${mine ? "Our" : "Her"} bowsprit has torn clear`;
    return `${what}, sir${d.fast ? ". She's fast yet" : ", and nothing holds her"}.`;
  }
  if (type === "HoldsCut") return mine ? "All's cut, sir. Nothing holds us to her." : `${capital(name)}'s people have cut everything, sir.`;
  if (!mine) return null;
  if (d.what === "grapnels") return "She's out of reach of the grapnels, sir. I've left off throwing.";
  return `We couldn't pass the lashing, sir: ${d.why === "no bowsprit" ? "the bowsprit's drawn clear" : d.why === "mast gone" ? "the mast's gone" : "she's drawn off"}.`;
}
