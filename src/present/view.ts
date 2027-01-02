/**
 * perceive(): what the captain knows, as his officers would tell him. This is the only way the
 * presentation sees the world, so fog of war slots in here when there are other ships.
 * No true position: at sea without sights there is only dead reckoning.
 */
import { postOf } from "../orders/cabin.ts";
import * as Maths from "../core/maths.ts";
import { HOVE_TO } from "./lying-to.ts";
import { knotsWords } from "../core/words.ts";
import { NUMBER_WORDS, numberWords, possessive } from "../core/words.ts";
import { colours, NATION_NAMES } from "../orders/colours.ts";
import { sailWorkWords } from "../ship/groups.ts";
import { SHOT_NAMES } from "../ship/guns.ts";
import { byEye as eyeNm, distanceWords, rangeWords, runWords } from "../core/distance.ts";
import { compassName, courseName, describeRelative, headName, norm180 } from "../core/angles.ts";
import { anchorName } from "../ship/ground-tackle.ts";
import { CABLE, toKnots, NAUTICAL_MILE, YARD } from "../core/units.ts";
import type { StationAt } from "../crew/station.ts";
import { alongsideStage, type AlongsideTask } from "../crew/alongside.ts";
import { spillOf, type SpeedKeeper } from "../crew/speed-keeper.ts";
import type { ShipClass, ShipState } from "../ship/types.ts";
import { trackedVessel } from "../orders/tracked.ts";
import { clarity, judgedRange, objectTarget, targetOf, vesselTarget, type Target } from "../orders/clarity.ts";
import { knownByName, knownOf, nameOf, spokenName } from "../orders/known.ts";
import { rigWord } from "../orders/stages.ts";
import { isSet, presetNames, presetPlan, presetSet, sectionName, spankerName } from "../ship/ship.ts";
import { BECALMED, beaufortForce, beaufortName } from "../weather/beaufort.ts";
import { lyingOnOars, sweepsKn, sweepsState, underSweeps } from "../orders/sweeps.ts";
import { seaDescription } from "../weather/sea-state.ts";
import { envOf, type Vessel, type World, ours } from "../orders/world.ts";
import type { OrderSpec } from "../orders/types.ts";
import { OBJECT_KINDS } from "../objects/objects.ts";
import { nextTarget } from "../exercise/exercise.ts";
import type { Hand } from "../core/marks.ts";
import { workInHand, type StepKind } from "../crew/sail-handling.ts";
import { bearingTo, rangeTo } from "../core/relative.ts";
import { atQuarters, clearedForAction, clearingLeft } from "../orders/quarters.ts";
import { gunsOf, type GunStage } from "../orders/guns.ts";
import { gunTarget, targetName } from "../orders/firing.ts";
import { boatsReport, boatsReportRoutine } from "../orders/boats.ts";
import { besideHer } from "../orders/boat-at-work.ts";
import { herBoatsReport } from "../orders/her-boat.ts";

export interface CaptainView {
  t: number;
  heading: number;
  headingName: string;
  /** By the log: to the nearest half knot. */
  speedKn: number;
  leewayDeg: number;
  heelDeg: number;
  wind: { dirName: string; force: number; forceName: string; relative: string };
  pointOfSail: string;
  sails: string;
  /** How her sweeps stand, when they are not in (sweeps.md; 75's agent UAT): "sweeps out", "half the sweeps out", ... */
  sweeps?: string;
  /** The most they will make her go in a calm, as they are manned (kn). */
  sweepsKn?: number;
  sea: string;
  order: string | null;
  sailOrder: string | null;
  activity: string | null;
  mark: { bearingName: string; distanceNm: number } | null;
  damage: string[];
  /** Buoys and boats in sight: bearing, and range by eye. */
  marks: SightedMark[];
  /** The sea trial in hand, if any. */
  trial: TrialView | null;
  /** "At quarters, clearing for action: six minutes more", or "At quarters, cleared for action"; null when not at quarters. */
  quarters: string | null;
  /**
   * The boats, when not all are stowed: "Hoisting out the cutter: swaying out, four minutes more",
   * "The cutter lies alongside under our lee, manned". Absent when all are on the booms.
   */
  boats?: string;
  /** The boats' line is another vessel's business, our boat in her tow (T145): the slate leaves it out. */
  boatsRoutine?: true;
  /** The colours she is flying, by nation ("French"); absent when she shows none (the-first-command.md, F). */
  colours?: string;
  /**
   * Laying a vessel aboard, or keeping her alongside: her name, and the stage, where the frigate
   * lies and the sails the master has spilled ("ranging up on her larboard quarter, 40 yards
   * astern; the main topsail shivered"). Absent otherwise.
   */
  alongside?: { name: string; words: string };
  /** What the masthead reports that the deck cannot see: its name and bearing (the-captains-view.md, model 3). */
  reported?: { name: string; bearingName: string; relative: string }[];
  /** What was lost to sight in fog: its name, its bearing and range when last seen, and how long ago (s). */
  lost?: { name: string; bearingName: string; rangeCables: number; ago: number }[];
}

export interface SightedMark {
  id: string;
  name: string;
  describe: string;
  bearing: number;
  bearingName: string;
  /** "two points on the starboard bow". */
  relative: string;
  /**
   * As the deck judges it by eye and glass (`judgedRange`): to the half cable inside five cables,
   * the cable inside two miles, the half mile inside five, the mile beyond. Null when she is hull
   * down: too far off to judge.
   */
  rangeCables: number | null;
}

export interface TrialView {
  title: string;
  next: { name: string; side: Hand | null; what: "start" | "mark" | "gate" | "finish" | "station" | "vessel"; bearingName: string; rangeCables: number } | null;
  /** Seconds since the start (null before it). */
  elapsed: number | null;
  penalties: number;
  finished: boolean;
  total: number | null;
  par: number | null;
  /** The time allowed (s), or null. */
  limit: number | null;
  /** At the mark (D6): the shot fired at it, and those that struck it. */
  mark?: { fired: number; hits: number; effective: number };
}

/** The range the deck judges a thing at, in cables, or null when it is hull down. */
function judgedCables(world: World, me: Vessel, id: string): number | null {
  const nm = judgedRange(world, me, id, me === ours(world) ? postOf(world) : "deck");
  return nm === null ? null : Math.round(nm * 100) / 10;
}

const CABLE_M = NAUTICAL_MILE / 10;
/** A laid mark's range from the chart (a trial's next mark): to the half cable inside five cables, the cable beyond. */
const byEye = (m: number) => {
  const c = m / CABLE_M;
  return c < 5 ? Math.round(c * 2) / 2 : Math.round(c);
};

export function perceive(world: World): CaptainView {
  const { ship, crew } = ours(world);
  const env = envOf(world);
  const tel = ours(world).tel;
  // Our boats, then a struck vessel's own boat hailed for (T168).
  const ourBoats = boatsReport(world, minutesWords), hers = herBoatsReport(world);
  const boats = ourBoats && hers ? `${ourBoats}; ${hers}` : ourBoats ?? (hers ? hers.charAt(0).toUpperCase() + hers.slice(1) : null);
  // Off the wind, the point of sail goes by the wind as the watch last told it, as the wind's words do, so the two
  // agree (T28; the agent's UAT, 2026-12-19: "two points on the quarter" and "running before the wind"). Close to the
  // wind it goes by the wind of the moment: she is close-hauled or in the wind's eye by what she feels.
  const told = norm180(world.watch.windDir - ship.heading), now = norm180(env.wind.dir - ship.heading);
  const twa = Math.abs(told) >= 90 && Math.abs(now) >= 90 ? told : now;
  const force = beaufortForce(toKnots(world.wind.meanSpeed));
  const task = crew.task?.kind === "beat" ? crew.task : null;
  const laying = crew.task?.kind === "alongside" ? crew.task : null;
  const alongside = laying ? { name: trackedVessel(world, laying.vessel)?.name ?? laying.vessel, words: alongsideWords(laying, ship) } : null;
  return {
    t: world.t,
    heading: Math.round(ship.heading) % 360,
    headingName: headName(ship.heading, courseOrdered(ours(world))),
    speedKn: Math.round(toKnots(ship.u) * 2) / 2 || 0, // never negative zero, with a trace of sternway
    leewayDeg: Math.round(Math.abs(tel?.leewayDeg ?? 0)),
    heelDeg: Math.round(Math.abs(ship.heel)),
    // The wind as the officer of the watch has last told it (T81): the status and his reports agree.
    wind: { dirName: compassName(world.watch.windDir), force, forceName: beaufortName(force), relative: describeRelative(norm180(world.watch.windDir - ship.heading)) },
    // Riding to an anchor at her hawse (T90): she is at anchor, whatever the wind's angle on her bow. In a calm no sail
    // draws, whatever the angle (sweeps.md).
    pointOfSail: ship.aground ? AGROUND : crew.moored ? AT_ANCHOR : world.wind.meanSpeed < BECALMED ? BECALMED_WORDS
      : crew.manoeuvre?.kind === "heave-to" && crew.manoeuvre.phase === HOVE_TO ? `${HOVE_TO} on the ${twa >= 0 ? "starboard" : "larboard"} tack` : pointOfSail(twa, crew.weatherliness.closeHauledTwa),
    sails: sailsSet(world),
    ...sweepsSaid(world),
    sea: seaDescription(world.sea.waveHeight),
    order: [ours(world).order ? describeOrder(ours(world).order!.spec) : heldCourse(ours(world)), ours(world).keepOn ? describeOrder(ours(world).keepOn!.order.spec) : null].filter(Boolean).join("; ") || null,
    sailOrder: ours(world).sailOrder ? describeOrder(ours(world).sailOrder!.spec) : null,
    activity: activity(world),
    mark: task ? {
      bearingName: compassName(bearingTo(ship, task.mark)),
      distanceNm: Math.round(Maths.hypot(task.mark.x - ship.x, task.mark.y - ship.y) / NAUTICAL_MILE * 10) / 10,
    } : null,
    damage: Object.entries(ship.sectionsLost).filter(([, lost]) => lost).map(([id]) => sectionName(id)),
    marks: sightedMarks(world),
    trial: trialView(world),
    quarters: quartersWords(world),
    ...(boats ? { boats } : {}),
    ...(boatsReportRoutine(world, boats) ? { boatsRoutine: true as const } : {}),
    ...(colours(ours(world)) ? { colours: NATION_NAMES[colours(ours(world))!] } : {}),
    ...(alongside ? { alongside } : {}),
    ...knownView(world),
  };
}

/**
 * What the ship knows and the deck does not see (the-captains-view.md, model 3): what the masthead
 * reports, and what was lost to sight in fog, where and how long ago. Absent when there is none.
 */
function knownView(world: World): Pick<CaptainView, "reported" | "lost"> {
  const me = ours(world), { ship } = me, list = Object.values(me.known?.list ?? {});
  const reported = list.filter((k) => postOf(world) === "deck" && k.masthead && !k.deck).map((k) => ({
    name: nameOf(world, k), bearingName: compassName(k.last.bearing), relative: describeRelative(norm180(k.last.bearing - ship.heading)),
  }));
  const lost = list.filter((k) => k.lostAt !== undefined).map((k) => ({
    name: nameOf(world, k), bearingName: compassName(k.last.bearing), rangeCables: Math.round(eyeNm(k.last.range / NAUTICAL_MILE) * 100) / 10, ago: Math.round(world.t - k.last.t),
  }));
  return { ...(reported.length ? { reported } : {}), ...(lost.length ? { lost } : {}) };
}

/** A short distance by eye, in yards: to the nearest five beyond twenty. */
function yardsWords(m: number): string {
  const y = Math.max(0, m / YARD), n = y > 20 ? Math.round(y / 5) * 5 : Math.round(y);
  return `${n} yard${n === 1 ? "" : "s"}`;
}

/** The sails the master has spilled or backed to hold a speed: "the main and mizzen topsails shivered, the spanker spilled". */
export function spilledWords(keeper: SpeedKeeper, cls?: ShipClass): string {
  const mode = new Map<string, "luff" | "aback">(Object.entries(spillOf(keeper).trim));
  const parts: string[] = [];
  const eased = easedWords(keeper);
  if (eased) return eased;
  const shivered = (["fore", "main", "mizzen"] as const).filter((g) => mode.get(g) === "luff");
  if (shivered.length === 3) parts.push("all three topsails shivered");
  else if (shivered.length) parts.push(`the ${shivered.join(" and ")} topsail${shivered.length > 1 ? "s" : ""} shivered`);
  if (mode.get("spanker") === "luff") parts.push(`the ${cls ? spankerName(cls) : "spanker"} spilled`);
  const sheets = [mode.get("stay") === "luff" ? "staysails'" : null, mode.get("head") === "luff" ? "headsails'" : null].filter(Boolean);
  if (sheets.length) parts.push(`the ${sheets.join(" and ")} sheets let fly`);
  for (const g of ["fore", "main", "mizzen"] as const) if (mode.get(g) === "aback") parts.push(`the ${g} topsail aback`);
  return parts.length ? parts.join(", ") : "every sail drawing";
}

/** The sails eased alike to hold a speed (T222), or null when he is not easing them. */
function easedWords(keeper: SpeedKeeper): string | null {
  const { eased, flown } = spillOf(keeper);
  if (!eased && !flown) return null;
  const lifting = (eased ?? 0) >= LIFTING;
  if (flown) return `the yards checked in${lifting ? " till the sails lift" : ""}, the fore-and-aft sheets let fly`;
  return `the yards checked in and the sheets eased${lifting ? " till the sails lift" : ""}`;
}
/** Eased by this share of the way to lifting and more, the sails are seen to lift and shake. */
const LIFTING = 0.8;

/**
 * The master's answer to "lay her aboard": the side of her he takes (her lee or weather side, or
 * the side the captain named, said as he named it, by ours) and the way he will come there.
 */
export function layAboardPlan(world: World, task: AlongsideTask, named: boolean): string {
  const side = task.side, ourSide = side === "larboard" ? "starboard" : "larboard";
  const weather = norm180(envOf(world).wind.dir - task.target.heading) > 0 ? "starboard" : "larboard";
  const phase = alongsideStage(task, ours(world).ship).phase;
  const way = phase === "chasing" ? `I'll come up astern of her and range up on her ${side} quarter`
    : phase === "crossing" ? `I'll pass under her stern and range up on her ${side} quarter`
    : phase === "ranging" ? `I'll range up on her ${side} quarter`
    : phase === "dropping" ? `I'll drop back on her ${side} bow until she's abreast`
    : "she's abreast of us, and I'll edge in";
  if (named) return `${ourSide.charAt(0).toUpperCase()}${ourSide.slice(1)} side to, on her ${side} side: ${way}.`;
  if (side === weather) return `Her weather side: ${way}.`;
  // Her lee side, none being named: he was close under her lee, and takes the side he is on.
  return `She's to windward of us: I'll take her lee side${way.startsWith("I'll ") ? `, and ${way.slice(5)}` : `; ${way}`}.`;
}

/** The part of an enemy he is to lay us against, if it was named. */
export const boardAtWords = (at: "quarter" | "waist" | "bow" | undefined): string => (at === "waist" ? " amidships" : at ? ` on the ${at}` : "");

/** What the master is about, laying her aboard: the stage and where the frigate lies, as `status` shows it. */
export function alongsideWords(task: AlongsideTask, ship: ShipState): string {
  const st = alongsideStage(task, ship), side = task.side;
  const where = st.phase === "chasing" ? `chasing for her ${side} quarter, ${cablesWords(st.range)} off`
    : st.phase === "crossing" ? `crossing under her stern for her ${side} side, ${yardsWords(st.range)} off`
    : st.phase === "ranging" ? `ranging up on her ${side} quarter, ${yardsWords(st.astern)} astern`
    : st.phase === "dropping" ? `dropping back on her ${side} bow, ${yardsWords(-st.astern)} ahead`
    : st.phase === "closing" ? `abreast of her ${side} side and edging in, ${yardsWords(st.gap)} off`
    : `alongside on her ${side} side, ${yardsWords(st.gap)} off`;
  return `${where}; ${spilledWords(task.keeper)}`;
}

/** "thirteen", "twenty-two"; from a hundred, the figures (core/words.ts). */
export const countWords = numberWords;
/** "fifteen minutes". */
/** A short wait: "twenty seconds" to the nearest five under a minute, then "a minute", "three minutes". */
export const secondsWords = (seconds: number) => {
  const s = Math.max(5, Math.round(seconds / 5) * 5);
  return s < 60 ? `${countWords(s)} seconds` : minutesWords(Math.max(60, seconds)).replace(/^one minute$/, "a minute");
};
/** A long time to the quarter hour: "an hour", "four hours and a half" (ticket T30: "4 hours 32 minutes 42 seconds"). */
export function hoursWords(seconds: number): string {
  const q = Math.max(4, Math.round(seconds / 900)), h = Math.floor(q / 4), part = ["", " and a quarter", " and a half", " and three quarters"][q % 4];
  return `${h === 1 ? "an hour" : `${countWords(h)} hours`}${part}`;
}

/** How long ago, as a captain would hear it: "a minute ago", "12 minutes ago", "just now". */
export function agoWords(s: number): string {
  const m = Math.round(s / 60);
  return m < 1 ? "just now" : m === 1 ? "a minute ago" : `${m} minutes ago`;
}
/** A time ordered, as it is said back (T266): "ten minutes", "half an hour", "an hour and a half". */
export const timeWords = (s: number): string => (s >= 3600 && s % 900 === 0 ? hoursWords(s) : s === 1800 ? "half an hour" : s === 60 ? "a minute" : s < 60 ? `${Math.round(s)} seconds` : minutesWords(s));
/** A distance or a time ordered: "for a mile", "for ten minutes"; nothing, if neither was. */
export const forWords = (d: { distanceNm?: number; forS?: number }): string => (d.distanceNm !== undefined ? `for ${runWords(d.distanceNm)}` : d.forS !== undefined ? `for ${timeWords(d.forS)}` : "");
export const minutesWords = (seconds: number) => { const m = Math.round(seconds / 60); return `${NUMBER_WORDS[m] ?? m} ${m === 1 ? "minute" : "minutes"}`; };

/** The status's line of quarters: clearing, cleared, the guns and their standing orders. */
export function quartersWords(world: World): string | null {
  if (!atQuarters(world)) return null;
  if (clearedForAction(world)) return `At quarters, cleared for action${gunsWords(world)}`;
  return `At quarters, clearing for action: ${minutesWords(Math.max(1, Math.ceil(clearingLeft(world) / 60)) * 60)} more`;
}

const STAGE_WORDS: Record<GunStage, string> = { secured: "secured", "cast-loose": "cast loose", "run-out": "run out" };

/**
 * "; starboard guns run out, larboard cast loose", "; guns run out, loaded with grape", or nothing while
 * they are housed and secured (kept loaded at sea, as they are); then the powder: an exercise's allowance, or her magazine at quarters.
 */
/** A deck's fall: within 3% of her range (or 10 m) is fair on her (ESTIMATE). */
export function fallVerdict(d: { along: number; range: number }): "short" | "over" | "fair" {
  return Math.abs(d.along) <= Math.max(10, 0.03 * d.range) ? "fair" : d.along < 0 ? "short" : "over";
}

/**
 * Which way a deck's guns are to be trained after a fall to one side of her, or null within a sixth of
 * a degree (ESTIMATE). Looking out to starboard, the right hand is aft; to larboard, forward.
 */
export function trainWay(side: string, across: number): "forward" | "aft" | null {
  if (Math.abs(across) <= 0.15) return null;
  return (side === "starboard") === across > 0 ? "forward" : "aft";
}

function gunsWords(world: World): string {
  const v = ours(world), guns = gunsOf(v), st = guns.state;
  const sideWords = (side: string): string | null => {
    const mine = (v.cls.armament ?? []).filter((g) => g.side === side);
    const stages = new Set(mine.map((g) => st[g.id]!.stage));
    if (!stages.size) return null;
    const stage = stages.size === 1 ? STAGE_WORDS[[...stages][0]!] : stages.has("run-out") ? "partly run out" : "partly cast loose";
    const loaded = mine.filter((g) => st[g.id]!.loaded), shots = new Set(loaded.map((g) => st[g.id]!.loaded!.shot));
    const load = !loaded.length ? "" : loaded.length < mine.length ? ", partly loaded" : shots.size === 1 ? `, loaded with ${SHOT_NAMES[[...shots][0]!]}` : ", loaded";
    return stage + load;
  };
  const s = sideWords("starboard"), l = sideWords("larboard");
  let out = "";
  if (s && l && !(s.startsWith("secured") && l.startsWith("secured"))) out =s === l ? `; guns ${s}` : `; starboard guns ${s}${s.includes(",") || l.includes(",") ? ";" : ","} larboard ${l}`;
  // Her name as our people have it: a stranger's was read off the orders line before it was read on her stern (mission-1-newcomer.md).
  const laid = gunTarget(world), stranger = !!laid && !!world.briefing?.strangers.includes(laid.id);
  const target = laid && stranger ? { ...laid, name: spokenName(world, laid.id) ?? laid.name } : laid;
  if (guns.fire === "chasers" && target) out += `; firing the ${guns.chasePort ?? "chase"} ${guns.chasePort ? "chasers" : "guns"} at ${targetName(target.name)}`;
  else if (guns.fire === "held" && target) out += `; laid on ${targetName(target.name)}, held for your word`;
  else if (guns.fire === "by-broadside" && target) out += `; firing by broadsides at ${targetName(target.name)}${guns.aim === "rigging" ? "'s rigging" : ""}${guns.yawFire ? ", yawing for each" : ""}`;
  else if (guns.fire && target) out += `; firing as they bear at ${targetName(target.name)}${guns.aim === "rigging" ? "'s rigging" : ""}${guns.free?.any ? " or any enemy that bears" : ""}`;
  else if (guns.fire && guns.free?.any) out += "; firing as they bear at any enemy";
  // The standing range and the crews at one side (T96 item 4).
  if (guns.fire === "as-they-bear" && guns.free?.within === "effective") out += ", only within effective range";
  if (guns.manned) out += `; every crew at the ${guns.manned} guns`;
  const fell = guns.fell?.decks[0];
  if (fell && world.t - guns.fell!.t < 600) {
    const verdict = fallVerdict(fell);
    out += `; the last broadside ${verdict === "fair" ? "fell fair on her" : `fell ${verdict}`}`;
  }
  // Her own magazine is said once she is at her guns or has drawn on it; an exercise's allowance always.
  const p = guns.powder;
  if (p && (!p.magazine || out || p.left < p.issued)) out += p.left > 0 ? `; ${p.blank ? "blank " : ""}powder for ${p.left} rounds of ${p.issued}` : `; no ${p.blank ? "blank " : ""}powder left`;
  return out;
}

/**
 * What is in sight, nearest first: the buoys and moored craft, and every other ship (our own boat away
 * from us; on her boat rope she is alongside, and no sail in sight) that the captain sees from his deck
 * (`src/orders/clarity.ts`).
 */
function sightedMarks(world: World): SightedMark[] {
  const me = ours(world), { ship } = me;
  const things: { id: string; name: string; describe: string; target: Target; x: number; y: number }[] =
    world.objects.map((o) => ({ id: o.id, name: o.name, describe: OBJECT_KINDS[o.kind].describe, target: objectTarget(o), x: o.x, y: o.y }));
  // The batteries ashore (batteries.md, model 9): an earthwork with its guns, or a gun alone on its platform.
  for (const b of world.batteries ?? []) {
    const describe = b.works === "none" ? "a gun on a platform, with no works round it" : `a battery of ${b.guns.length === 1 ? "one gun" : `${b.guns.length} guns`} behind an earth bank`;
    things.push({ id: b.id, name: b.name, describe, target: targetOf(world, b.id)!, x: b.x, y: b.y });
  }
  for (const v of world.ships.slice(1)) {
    if (besideHer(me, v)) continue;
    const seen = trackedVessel(world, v.id)!;
    // A sail not known by name is "the strange sail" until she is made out (the-captains-view.md, model 4).
    const k = knownOf(me, v.id);
    if (!knownByName(world, me, v.id)) {
      const describe = k?.made?.rig !== undefined ? `a ${rigWord(v.cls)}` : "a sail";
      things.push({ id: v.id, name: k ? nameOf(world, k) : "a strange sail", describe, target: vesselTarget(v), x: v.ship.x, y: v.ship.y });
      continue;
    }
    const describe = v.cls.boat ? `our own ${v.ship.name}, ${seen.lyingTo ? "her sails lowered" : "under sail"}` : seen.lyingTo ? "a ship lying to" : "a ship under sail";
    things.push({ id: v.id, name: seen.name, describe, target: vesselTarget(v), x: v.ship.x, y: v.ship.y });
  }
  return things
    .map((o) => ({ o, d: rangeTo(ship, o), b: bearingTo(ship, o) }))
    .filter(({ o }) => clarity(world, me, postOf(world), o.target) > 0)
    .sort((a, b) => a.d - b.d)
    .map(({ o, b }) => ({
      id: o.id, name: o.name, describe: o.describe,
      bearing: Math.round((b + 360) % 360), bearingName: compassName(b), relative: describeRelative(norm180(b - ship.heading)), rangeCables: judgedCables(world, me, o.id),
    }));
}

function trialView(world: World): TrialView | null {
  const ex = world.exercise;
  if (!ex) return null;
  const p = ex.progress;
  const n = nextTarget(ex);
  let next: TrialView["next"] = null;
  if (n) {
    const o = world.objects.find((x) => x.id === n.object);
    const name = n.what === "start" ? "the start line" : n.what === "finish" ? "the finish line" : n.what === "gate" ? "the gate" : o?.name ?? n.object;
    const d = o ? Maths.hypot(o.x - ours(world).ship.x, o.y - ours(world).ship.y) : 0;
    const b = o ? bearingTo(ours(world).ship, o) : 0;
    next = { name, side: n.side, what: n.what, bearingName: compassName(b), rangeCables: byEye(d) };
  }
  const startT = p.started ? p.startT : null;
  return {
    title: ex.title, next, elapsed: startT === null ? null : (p.finishT ?? world.t) - startT, penalties: p.penalties,
    finished: p.finished, total: p.finished && startT !== null ? p.finishT! - startT + p.penalties : null, par: ex.par, limit: ex.limit,
    ...(ex.kind === "mark" ? { mark: { fired: ex.progress.fired, hits: ex.progress.hits, effective: ex.progress.effective } } : {}),
  };
}

/**
 * The point of sail. Off the wind it goes by the wind's bearing to the nearest point, as the wind is said
 * (`describeRelative`), so the two never disagree (T28): on the beam, abeam; abaft it to two points on the
 * quarter, sailing large; a point on the quarter or right astern, running.
 */
/** The sweeps on the status line: nothing until they are out, and nothing once laid in. */
const fmtKn = (kn: number) => String(Math.round(kn * 4) / 4);
function sweepsSaid(world: World): { sweeps?: string; sweepsKn?: number } {
  const v = ours(world), state = sweepsState(world, v);
  if (state === null || state === "in") return {};
  if (state === "ready" || state === "getting ready") return { sweeps: state === "ready" ? "sweeps ready" : "getting the sweeps ready" };
  const half = v.sweeps!.manned === "half";
  return { sweeps: state === "going out" ? "getting the sweeps out" : state === "laying in" ? "laying in the sweeps" : `${half ? "half the sweeps out" : "sweeps out"}${state === "pulling" && underSweeps(v) && lyingOnOars(v) ? ", lying on their oars" : ""}${v.sweeps!.pace === undefined ? "" : `, ${fmtKn(v.sweeps!.pace)} kn ordered`}`, ...(state === "laying in" ? {} : { sweepsKn: Math.round(sweepsKn(world, v) * 4) / 4 }) };
}

/** Her point of sail riding to an anchor at her hawse. */
export const AT_ANCHOR = "at anchor";
/** And fast on the ground: no wind is on any bow that matters (T284: "no way on her, close-hauled on the larboard tack", all night on the sand). */
export const AGROUND = "aground";
/** Her point of sail with no wind to fill a sail. */
export const BECALMED_WORDS = "becalmed";

export function pointOfSail(twa: number, closeHauled: number): string {
  const a = Math.abs(twa), pts = Math.round(a / 11.25);
  const tack = twa >= 0 ? "starboard" : "larboard";
  if (a < closeHauled - 12) return "in the wind's eye";
  if (a <= closeHauled + 10) return `close-hauled on the ${tack} tack`;
  if (pts < 8) return `on a close reach, ${tack} tack`;
  if (pts === 8) return `with the wind abeam, ${tack} tack`;
  if (pts < 15) return `sailing large, ${tack} tack`;
  return "running before the wind";
}

export function sailsSet(world: World): string {
  const { ship, cls } = ours(world);
  const name = presetSet(ship, cls);
  if (name) {
    // The plan's name less what is shot away is not all of it (T28): say what is missing.
    const plan = presetPlan(cls, name);
    const gone = cls.sails.filter((s) => plan[s.id]?.set && (ship.sails[s.id]!.split || ship.sails[s.id]!.lost));
    if (!gone.length) return name;
    // What still draws is another plan in full: that plan's name (the play of seed 27205).
    const drawing = (id: string) => { const now = ship.sails[id]!; return isSet(now) && !now.split && !now.lost; };
    const whole = presetNames(cls).find((p) => {
      const pl = presetPlan(cls, p);
      return cls.sails.every((s) => drawing(s.id) === !!pl[s.id]?.set && (!drawing(s.id) || ship.sails[s.id]!.reef === pl[s.id]!.reef));
    });
    if (whole) return whole;
    // Named, every one ("all sail but the fore topsail, the main course and the boom mainsail"), not counted.
    const names = gone.map((s) => `the ${s.name}`);
    return `${name} but ${names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]}`;
  }
  const n = cls.sails.filter((s) => isSet(ship.sails[s.id]!)).length;
  return n === 1 ? "one sail set" : `${countWords(n)} sails set`;
}

/**
 * Canvas out but not drawing, for `sails`: sails in their gear, let fly, and split (a split sail
 * stays split once its rags are furled). Lines only for the kinds there are; none when all is
 * set or furled. Sails lost with their spars are told elsewhere.
 */
export function canvasOut(world: World): string[] {
  const { ship, cls } = ours(world);
  const whole = cls.sails.filter((s) => !ship.sails[s.id]!.lost);
  const named = (pick: (id: string) => boolean) => whole.filter((s) => pick(s.id)).map((s) => s.name);
  const out: string[] = [];
  const kinds: [string, (id: string) => boolean][] = [
    ["In their gear", (id) => !ship.sails[id]!.split && ship.sails[id]!.stage === "gear"],
    ["Let fly", (id) => !ship.sails[id]!.split && ship.sails[id]!.stage === "flying"],
    ["Split", (id) => ship.sails[id]!.split],
  ];
  for (const [label, pick] of kinds) {
    const names = named(pick);
    if (names.length) out.push(`${label}: ${names.join(", ")}.`);
  }
  return out;
}

/**
 * What an officer will not do when the captain answers his proposal no (the user, 2026-12-12: a bare
 * "Aye aye, sir" left the player unsure what was declined): "We'll not set all plain sail."
 */
export function declinedWords(spec: OrderSpec): string {
  // Hands for the rigging or the sails declined: the work goes on with the men at it (T81, 10: "We'll not repair
  // the damage" while the boatswain's mates went on knotting).
  if (spec.kind === "repair" && spec.what === "rigging") return "The boatswain will have no more hands: his mates go on knotting and splicing as they are.";
  if (spec.kind === "repair" && spec.what === "sails") return "The sailmaker will have no more hands: he and his mates go on with the sails as they are.";
  if (spec.kind === "morning-tide") return "We'll leave her as she lies, and nothing got ready for the ground.";
  const what = spec.kind === "sweeps" && spec.guns ? "turn her broadside to that gun" : spec.kind === "sweeps" && spec.turn !== undefined ? `get the sweeps out, and turn her head to ${courseName(spec.turn)}` : spec.kind === "sweeps" && spec.work === "out" ? "get the sweeps out" : spec.kind === "make-sail" && spec.preset === "bare poles" ? "take in all sail" : spec.kind === "make-sail" ? `set ${spec.preset}` : spec.kind === "pumps" && !spec.stop ? "send men to the pumps" : describeOrder(spec);
  return `We'll not ${what}.`;
}

/**
 * A course the captain ordered that the master holds her off while cut braces leave yards aback on it (full-and-by.ts,
 * keepCourse): the standing order is done, and the status would read "Orders: none" (T147, 15).
 */
function heldCourse(v: Vessel): string | null {
  const o = v.crew.helm.order;
  if (o.kind !== "course" || !o.off || o.ordered === undefined) return null;
  const groups = o.held ?? [], gear = groups.length > 1 ? `${groups.slice(0, -1).join(", ")} and ${groups.at(-1)}` : groups[0];
  return `steer ${courseName(o.ordered)} (held to ${compassName(o.heading)}${gear ? ` till the ${gear} braces are knotted` : ""})`;
}

/** The course she is to steer, as the captain ordered it: null when she goes by the wind, or the helm is held over. */
export function courseOrdered(v: Vessel): number | null {
  const o = v.crew.helm.order;
  return o.kind === "course" ? o.ordered ?? o.heading : null;
}

export function describeOrder(spec: OrderSpec): string {
  switch (spec.kind) {
    case "tow": return "take a vessel in tow";
    case "rally": return `send ${spec.deck.who ? `the ${spec.deck.who}` : "an officer"} to the ${spec.deck.to ?? "guns"}`;
    case "anchor": return spec.deck.what === "veer" ? "veer to the long service" : spec.deck.what === "let-go" ? `let go ${spec.deck.anchor ? anchorName(spec.deck.anchor) : "the anchor"}` : spec.deck.what === "kedge" ? "carry out the stream anchor"
      : spec.deck.what === "bend" ? "bend the cables" : spec.deck.what === "slip" ? "slip the cable" : spec.deck.what === "buoy" ? "buoy the cable" : spec.deck.what === "come-to" ? "come to an anchor" : spec.deck.what === "weigh" ? "weigh anchor" : spec.deck.what === "shift" ? "shift her berth" : spec.deck.what === "lay-back" ? "lay her back on her cable" : spec.deck.what === "make-fast" ? "make the cable fast" : spec.deck.what === "spring" ? "put a spring on the cable" : "see to the anchors";
    case "hail-boat": return "hail her to send her boat";
    case "signal-gun": return `fire a gun to ${spec.to}`;
    case "deep-sea-lead": return "heave her to for a cast of the deep-sea lead";
    case "leadsman-out": return "take the leadsman out of the chains";
    case "sound-in": return "shorten sail and sound our way in";
    case "go-for": return spec.from || spec.lines ? `go for ${targetName(spec.name)}` : `engage ${targetName(spec.name)}`;
    case "leave-the-day": return "leave the rest of the day to the officers";
    case "darken": return "darken ship";
    case "answer-light": return "answer them with one light";
    case "morning-tide": return "make her ready for the ground, and get her off on the morning tide";
    case "guide": return spec.want === "lie" ? "send the jolly boat to lie at the bar with a light" : "have the jolly boat lead us out";
    case "tell-tomorrow": return "show them two lights, for tomorrow night";
    case "four-in": return "send the four in with the cutter";
    case "take-his-men": return "take M. de Kergoat's men as he sends them";
    case "send-early": return "send her in to wait for the soldiers";
    case "wait-for-light": return "wait for their light";
    case "embark": return spec.then ? "send the four in her" : "get the four down into the boat";
    case "boats-ready": return "get the cutter and the jolly boat ready";
    case "call-for-light": return "call you when their light shows";
    case "risk-boat": return "risk the boat in the surf";
    case "another-night": return "leave it for tonight and come back tomorrow";
    case "make-for-port": return spec.day ? "make an end of the day" : "make for the rendezvous and let the rest go";
    case "yaw-beyond": return "yaw her and fire at this range";
    case "draw": return `draw the charges and load with ${SHOT_NAMES[spec.shot]}`;
    case "repel-boarders": return "muster the people to repel boarders";
    case "steer": return `${spec.seaward ? "stand out to sea, " : ""}steer ${courseName(spec.heading)}${spec.distanceNm === undefined ? "" : ` ${forWords(spec)}`}${spec.sweeps === "run" ? " under the sweeps, and stop there" : spec.sweeps === "turn" ? ", turned by the sweeps" : ""}`;
    case "full-and-by": return `full and by${spec.tack ? `, ${spec.tack} tack` : ""}${spec.distanceNm !== undefined || spec.forS !== undefined ? `${spec.tack ? "," : ""} ${forWords(spec)}` : ""}`;
    case "keep-on": return `go on as she is ${forWords(spec)}`;
    case "tack": return "come about";
    case "wear": return "wear ship";
    case "heave-to": return "heave to";
    case "refit": return "haul off and refit";
    case "round-up": return "round her up into the wind";
    case "make-sail": return spec.preset === "bare poles" ? "take in all sail" : `make sail: ${spec.preset}`;
    case "carry-sail": return "carry all the sail she will bear";
    case "handle-sail": return sailWorkWords(spec.work, spec.name).order;
    case "fill": return `fill ${spec.name}`;
    case "beat-to": return `beat to ${compassName(spec.bearing)}, ${distanceWords(spec.distanceNm)}`;
    case "sail-course": return "sail the course";
    case "round": return `round ${spec.name}${spec.side ? ` to ${spec.side}` : ""}`;
    case "make-for": return `make for ${spec.name}`;
    case "chase": return spec.how === "intercept" ? `intercept ${spec.name}` : spec.how === "rake" ? `cross ${possessive(spec.name)} stern and rake her` : `make for ${spec.name}`;
    case "bring-to": return `bring to by ${spec.name}`;
    case "lay-aboard": return `lay ${spec.name} aboard${boardAtWords(spec.at)}${spec.side ? `, on her ${spec.side} side` : ""}`;
    case "quarters": return spec.beat === "to" ? "beat to quarters" : "beat the retreat";
    case "guns": return `run out the ${spec.side} guns${spec.then === "as-they-bear" ? " and fire as they bear" : spec.then === "broadside" ? " and fire a broadside" : spec.then === "by-broadside" ? " and fire by broadsides" : spec.then === "held" ? " and hold them for your word" : ""}`;
    case "cease-fire": return "cease firing";
    case "bend": return spec.storm !== undefined ? (spec.storm ? "bend the storm canvas" : "bend the ordinary canvas again") : spec.up ? "get the spare topsails up into the tops" : `bend ${spec.name ?? "new sails"} from the sail room`;
    case "repair": return spec.what === "leak" ? "fother the leak" : spec.what === "mast" && spec.section ? `fish the ${sectionName(spec.section)}` : "repair the damage";
    case "sweeps": if (spec.guns) return `turn her head to ${courseName(spec.turn!)} with the sweeps, for the guns to bear`;
      if (spec.turn !== undefined) return `out sweeps, and turn her head to ${courseName(spec.turn)}`;
      return { out: "out sweeps", half: "man half the sweeps", in: "lay in the sweeps", relieve: "relieve the men at the sweeps", ready: "make the sweeps ready", stop: "hold water, and stop her" }[spec.work];
    case "pumps": return spec.stop ? "secure the pumps" : `${spec.men ? `${spec.men} men` : "men"} to the pumps${spec.from === "trimmers" ? " from the sail trimmers" : ""}`;
    case "colours": {
      const then = !spec.then ? "" : spec.then.how === "possess" ? " and send a boat to take possession" : spec.then.how === "lay-aboard" ? ` and lay ${spec.then.name} aboard`
        : spec.then.how === "hail" ? (spec.then.strike ? " and summon her to strike" : " and hail her to send her boat") : " and fire";
      return spec.show === "none" ? "haul down the colours" : `hoist ${spec.show === "own" ? "our own" : spec.show} colours${then}`;
    }
    case "shiver": return `shiver ${spec.name}`;
    case "keep-station": return stationOrderWords(spec);
    case "keep-speed": return `make ${knotsWords(spec.kn)}`;
    case "match-course": return `steer ${possessive(spec.name)} course`;
    case "hook-on": return spec.when === "now" ? "hook on at once" : "hook on when the way is off her";
    case "recall-boat": return "recall the boat";
    case "under-way": return `get her under way${spec.tack ? ` on the ${spec.tack} tack` : ""}${spec.heading !== undefined ? `, steering ${courseName(spec.heading)}` : ""}`;
    case "back-sails": return spec.when === "now" ? "lay the yards aback at once" : spec.when === "shiver" ? "shiver the yards in place of backing them" : `take in ${spec.name} before the yards are backed`;
  }
}


/**
 * A distance kept from a vessel, in cables to the nearest quarter: "half a cable", "a cable",
 * "2 cables" (`spoken`: "two cables", as an officer says it).
 */
export function cablesWords(m: number, spoken = false): string {
  // Spoken, as an officer says it: in words, never a decimal (rangeWords).
  if (spoken) return rangeWords(m / NAUTICAL_MILE);
  const c = Math.round((m / CABLE) * 4) / 4;
  if (c <= 0.25) return "a quarter of a cable";
  if (c === 0.5) return "half a cable";
  if (c === 1) return "a cable";
  return `${c} cables`;
}


/** Where a station lies on her: "2 cables astern of the hoy", "on the hoy's starboard beam, half a cable off" (`spoken`: "a cable on the hoy's larboard quarter"). */
export function stationWords(at: StationAt | undefined, name: string, spoken = false): string {
  const a = at ?? { astern: CABLE };
  if ("astern" in a) return `${cablesWords(a.astern, spoken)} astern of ${name}`;
  const d = cablesWords(a.range, spoken), b = Math.abs(a.bearing), side = a.bearing > 0 ? "starboard" : "larboard";
  if (b <= 22.5) return `${d} ahead of ${name}`;
  if (b > 157.5) return `${d} astern of ${name}`;
  const part = b <= 67.5 ? "bow" : b <= 112.5 ? "beam" : "quarter";
  return spoken ? `${d} on ${possessive(name)} ${side} ${part}` : `on ${possessive(name)} ${side} ${part}, ${d} off`;
}

const knotsAt = (kn: number | undefined) => (kn === undefined ? "" : ` at ${kn} knot${kn === 1 ? "" : "s"}`);

/** An amount of speed: "a knot", "half a knot", "a quarter of a knot", "2 knots", "1.5 knots". */
export function amountOfKnots(kn: number): string {
  return kn === 1 ? "a knot" : kn === 0.5 ? "half a knot" : kn === 0.25 ? "a quarter of a knot" : `${kn} knots`;
}

/** A speed as said aloud, to the quarter knot: "four knots", "three and a half knots". */
/**
 * Our own speed asked (the user's UAT, 2026-12-18): the officer of the watch gives the log, the same half knot the
 * slate and the status line show, and her leeway when she makes a degree or more.
 */
export function speedAnswer(world: World): string {
  const v = perceive(world);
  if (v.speedKn < 0) return `She has sternway on her, sir: ${knotsWords(-v.speedKn)}.`;
  if (v.speedKn < 0.75) return "She has next to no way on her, sir.";
  const kn = knotsWords(v.speedKn);
  const leeway = v.leewayDeg >= 1 ? `, and ${v.leewayDeg} degree${v.leewayDeg === 1 ? "" : "s"} of leeway` : "";
  return `${kn[0]!.toUpperCase()}${kn.slice(1)} by the log, sir${leeway}.`;
}

export { knotsWords };

/** The order to keep station, as the officers say it back and `status` shows it. */
export function stationOrderWords(spec: Extract<OrderSpec, { kind: "keep-station" }>): string {
  if (spec.weather) return `take the weather gauge of ${spec.name}, ${cablesWords(spec.at && "range" in spec.at ? spec.at.range : CABLE)} to windward`;
  if (spec.engage) return `engage ${spec.name}, closing on her quarter to ${cablesWords(spec.until ?? CABLE)}`;
  switch (spec.mode) {
    case "match":
      if (spec.gainKn !== undefined) return `${amountOfKnots(Math.abs(spec.gainKn))} ${spec.gainKn > 0 ? "over" : "under"} ${possessive(spec.name)} speed`;
      return `match ${possessive(spec.name)} speed`;
    case "close": return `close ${spec.name}${knotsAt(spec.rateKn)} to ${cablesWords(spec.until ?? CABLE)}`;
    case "separate": return `open from ${spec.name}${knotsAt(spec.rateKn)}${spec.until === undefined ? "" : ` to ${cablesWords(spec.until)}`}`;
    case "station":
      if (spec.follow) return `follow ${possessive(spec.name)} motions, ${cablesWords(spec.at && "astern" in spec.at ? spec.at.astern : CABLE)} astern of her`;
      return `keep station ${stationWords(spec.at, spec.name)}`;
  }
}

function activity(world: World): string | null {
  // Riding to an anchor she is not hove to: a heave-to left from coming to is not said (the deck worker's play, 2026-12-18).
  const m = ours(world).crew.moored && ours(world).crew.manoeuvre?.kind === "heave-to" ? undefined : ours(world).crew.manoeuvre;
  const parts: string[] = [];
  if (m) parts.push(m.phase === HOVE_TO ? HOVE_TO : `${m.kind === "heave-to" ? "heaving to" : m.kind === "tack" ? "tacking" : "wearing"}: ${m.phase}`);
  // What the hands are at, by what they are doing: "clewing up the fore course, the main course".
  const doing = new Map<string, string[]>();
  const order = (id: string) => ours(world).cls.sails.findIndex((s) => s.id === id);
  for (const w of workInHand(ours(world).crew.sails).sort((p, q) => order(p.sail) - order(q.sail))) {
    const spec = ours(world).cls.sails.find((s) => s.id === w.sail);
    const verb = workVerb(w.kind, spec?.kind === "square" ? "square" : spec?.trim === "spanker" ? "spanker" : "staysail");
    doing.set(verb, [...(doing.get(verb) ?? []), `the ${spec?.name ?? w.sail}`]);
  }
  for (const [verb, names] of doing) parts.push(`${verb} ${names.join(", ")}`);
  return parts.length ? parts.join("; ") : null;
}

function workVerb(kind: StepKind, sail: "square" | "spanker" | "staysail"): string {
  switch (kind) {
    case "clew": return sail === "square" ? "clewing up" : sail === "spanker" ? "brailing up" : "hauling down";
    case "hoist": return sail === "square" ? "sheeting home" : "hoisting";
    case "loose": return "loosing";
    case "furl": return "furling";
    case "reef": return "reefing";
    case "shake": return "shaking out the reefs in";
  }
}

export { sectionName } from "../ship/ship.ts";
