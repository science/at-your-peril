/**
 * The working-up board (docs/design/working-up.md): every sea trial laid as a station on one sea,
 * with a rendezvous where each day starts. Each trial's layout (src/exercise/trials.ts, drawn for
 * a north-east wind) is turned to the day's wind about its own start and set at its station, so
 * the stations keep their places relative to the wind and a weather mark is always to windward.
 *
 * Object ids are namespaced by station ("narrows/1"); names are kept ("No. 1"), and each object
 * also answers to its station's name ("narrows No. 1"). A course trial begins when she crosses
 * its start line with no trial in hand, or when the captain orders it begun; a station trial
 * (bring to) begins by order. The day's results and any touches on passage are kept here.
 *
 * Working up comes in parts (the user's "days" of the shake-down): first the exercises under sail,
 * then boarding the hoy and following the cutter, then the great guns at a mark and the sham fight. Each day the board holds the first part with an
 * exercise still wanting; when every part is done, the last is laid again for practice.
 */
import * as Maths from "../core/maths.ts";
import { Rng } from "../core/rng.ts";
import { norm360 } from "../core/angles.ts";
import type { Pt } from "../core/shapes.ts";
import { createObject, findObject, type SeaObject } from "../objects/objects.ts";
import { APOLLO } from "../ship/classes/apollo.ts";
import { belay, estimateWeatherliness } from "../orders/orders.ts";
import { orderHelm } from "../crew/master.ts";
import { aboard } from "../crew/boats.ts";
import { createWorld, type World, ours } from "../orders/world.ts";
import { crossesExerciseStart, exerciseObjects, type Exercise } from "./exercise.ts";
import { computePar } from "./par.ts";
import { unfinishedResult, type TaskResult } from "./result.ts";
import { newProgress, progressAfter, type Letter, type Progress } from "./progress.ts";
import { BOARD_STATIONS, hoyOffWind, partFor } from "./parts.ts";
import { dayLetters } from "./letters.ts";
import { addEnemy, berthOf, limitFor, lieTo, readyFor, startPose, TRIALS, WIND_FROM, WIND_KN } from "./trials.ts";
import { boatName } from "../orders/boats.ts";

const CABLE = 185.2;

export { allPartsDone, BOARD_STATIONS, hoyOffWind, partFor, partOfStation, PARTS } from "./parts.ts";

export interface BoardStation {
  /** The trial's name in TRIALS. */
  id: string;
  title: string;
  /** How the captain may name it: "narrows", "windward and leeward". */
  short: string;
  /** How a letter names it: "the narrows", "bringing to by the mark boat". */
  called: string;
  /** The trial as laid on the board, with its par and time allowed: copied fresh each time it is begun. */
  exercise: Exercise;
  /** Where a trial's start puts her: as a single trial starts, three cables short of the line. */
  start: { x: number; y: number; heading: number };
}

export interface Board {
  seed: number;
  /** The day of working up, from 1. */
  day: number;
  /** The part of working up the day's board holds (PARTS). */
  part: number;
  /** The day's wind, the direction it blows from (deg true). */
  wind: number;
  rendezvous: Pt;
  stations: BoardStation[];
  /** Today's results, in the order they were finished or given up. */
  results: TaskResult[];
  /** Buoys and boats touched while not sailing their trial. */
  passage: { object: string; t: number }[];
  /** The saved progress as the day began: what was accomplished before, and the best of each. */
  progress: Progress;
  /** When and how the day ended: she arrived at the rendezvous under orders, or the captain dismissed it. */
  ended: { t: number; how: DayEnd } | null;
  /** The letters written at the close of the day (none if nothing was attempted). */
  letters: Letter[];
}

export type DayEnd = "arrived" | "dismissed";

/** The day's wind: north-east on the first day, as in the single trials; after that, by the seed. */
export function dayWind(seed: number, day: number): number {
  if (day <= 1) return WIND_FROM;
  return (Math.floor(new Rng(seed * 1000 + day).next() * 72) % 72) * 5;
}

/** A point given in a wind frame: `up` to windward of `wind`, `across` to the right looking upwind. */
function inWind(wind: number, across: number, up: number): Pt {
  const u = (wind * Math.PI) / 180, a = ((wind + 90) * Math.PI) / 180;
  return { x: up * Maths.sin(u) + across * Maths.sin(a), y: up * Maths.cos(u) + across * Maths.cos(a) };
}

/** Turn a point drawn for the north-east wind to `wind` (clockwise by the difference), then shift it. */
function place(p: Pt, wind: number, at: Pt): Pt {
  const d = ((wind - WIND_FROM) * Math.PI) / 180, c = Maths.cos(d), s = Maths.sin(d);
  return { x: at.x + p.x * c + p.y * s, y: at.y - p.x * s + p.y * c };
}

const bare = (name: string) => name.replace(/^the /, "");
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** The station a board object belongs to, from its id ("narrows/1" → "narrows"); null for the rendezvous. */
export function stationOf(id: string): string | null {
  const i = id.indexOf("/");
  return i < 0 ? null : id.slice(0, i);
}

function namespaced(ex: Exercise, sid: string): Exercise {
  const e = structuredClone(ex);
  const ns = (id: string) => `${sid}/${id}`;
  if (e.kind === "station") {
    e.station.object = ns(e.station.object);
    if (e.station.start) e.station.start = e.station.start.map(ns) as [string, string];
  }
  else if (e.kind === "lead") e.leading.mark = ns(e.leading.mark);
  else if (e.kind === "mark") e.mark.target = ns(e.mark.target);
  else if (e.kind === "board") {
    const b = e.boarding;
    b.vessel = ns(b.vessel);
    b.buoy = ns(b.buoy);
    b.start = [ns(b.start[0]), ns(b.start[1])];
  }
  else if (e.kind === "engage") e.engage.start = [ns(e.engage.start[0]), ns(e.engage.start[1])]; // the enemy is a ship, not a board object
  else if (e.kind === "pilotage") return e; // not on the board: on a coast of its own
  else {
    const c = e.course;
    c.start = [ns(c.start[0]), ns(c.start[1])];
    c.finish = [ns(c.finish[0]), ns(c.finish[1])];
    c.legs = c.legs.map((l) => (l.kind === "mark" ? { ...l, mark: ns(l.mark) } : { kind: "gate", ends: [ns(l.ends[0]), ns(l.ends[1])] }));
  }
  return e;
}

/** A world in the day's wind with the board's objects, the ship placed as given. */
function boardWorld(seed: number, wind: number, objects: SeaObject[], pose: { x: number; y: number; heading: number }): World {
  const w = createWorld({
    cls: APOLLO, name: "Apollo", preset: "topsails", heading: pose.heading, speedKn: 4,
    wind: { from: wind, kn: WIND_KN }, seed,
    weatherliness: estimateWeatherliness(APOLLO, "plain sail", WIND_KN),
    objects,
  });
  ours(w).ship.x = pose.x;
  ours(w).ship.y = pose.y;
  return w;
}

/**
 * The working-up ground for a day: every station laid from the day's wind, the ship under
 * topsails two cables to leeward of the rendezvous, no trial begun. The day follows the last one
 * in the saved progress, and holds the first part with an exercise wanting (or `part`, for UAT).
 * Each station's par is worked out from its own start unless `par: false`.
 */
export function createBoard(seed = 1, opts: { day?: number; wind?: number; par?: boolean; progress?: Progress; part?: number } = {}): World {
  const progress = structuredClone(opts.progress ?? newProgress("Apollo"));
  const day = opts.day ?? progress.day + 1;
  const wind = opts.wind ?? dayWind(seed, day);
  const objects: SeaObject[] = [createObject("mark-boat", { id: "rendezvous", name: "the rendezvous boat", x: 0, y: 0, heading: wind, aliases: ["rendezvous", "the rendezvous", "the anchorage"] })];
  const part = opts.part ?? partFor(progress);
  const stations: BoardStation[] = BOARD_STATIONS.filter((st) => st.part === part).map((st) => {
    const spec = TRIALS[st.trial]!;
    const layout = spec.layout();
    const at = inWind(wind, st.across, st.up);
    for (const o of layout.objects) {
      const p = place(o, wind, at);
      objects.push({
        ...o, ...p, id: `${st.trial}/${o.id}`, heading: norm360(o.heading + wind - WIND_FROM),
        aliases: [...o.aliases, ...[o.name, ...o.aliases].map((n) => `${st.short} ${bare(n)}`)],
      });
    }
    const s0 = startPose(layout);
    const start = { ...place(s0, wind, at), heading: norm360(s0.heading + wind - WIND_FROM) };
    const exercise = namespaced(layout.exercise, st.trial);
    if (exercise.kind === "board") exercise.boarding.offWind = hoyOffWind(seed, day);
    if (exercise.kind === "engage" && layout.enemy) {
      const e = layout.enemy;
      exercise.engage.berth = berthOf(e, place(inWind(WIND_FROM, e.across, e.up), wind, at), norm360(e.heading + wind - WIND_FROM));
    }
    return { id: st.trial, title: spec.title, short: st.short, called: st.called, exercise, start };
  });
  const start = inWind(wind, 0, -2 * CABLE);
  const w = boardWorld(seed, wind, objects, { ...start, heading: norm360(wind + 90) });
  w.board = { seed, day, part, wind, rendezvous: { x: 0, y: 0 }, stations, results: [], passage: [], progress, ended: null, letters: [] };
  // The sham fight's enemy lies hove to at her berth all day, waiting.
  for (const s of stations) if (s.exercise.kind === "engage" && s.exercise.engage.berth) addEnemy(w, s.exercise.engage.enemy, s.exercise.engage.berth);
  if (opts.par !== false) {
    for (const s of stations) {
      const pw = boardWorld(seed, wind, objects, s.start);
      if (TRIALS[s.id]!.layout().hoveTo) lieTo(pw); // as placeAtStation leaves her
      pw.exercise = structuredClone(s.exercise);
      readyFor(pw, pw.exercise);
      const par = computePar(pw).time;
      s.exercise.par = par;
      s.exercise.limit = limitFor(s.exercise, par);
    }
  }
  return w;
}

/** Put her at a station's start, steering its start course, as a single trial starts (for UAT and tests). */
export function placeAtStation(world: World, id: string): void {
  const s = world.board?.stations.find((x) => x.id === id);
  if (!s) throw new Error(`no station "${id}"`);
  ours(world).ship.x = s.start.x;
  ours(world).ship.y = s.start.y;
  ours(world).ship.heading = s.start.heading;
  orderHelm(ours(world).crew, { kind: "course", heading: s.start.heading });
  if (TRIALS[s.id]?.layout().hoveTo) lieTo(world); // an exercise that begins with her lying to
}

/** The trial in hand: begun and not yet finished or given up. */
export function trialInHand(world: World): Exercise | null {
  const ex = world.exercise;
  return ex && !ex.result ? ex : null;
}

/** A station by the captain's name for it: "the narrows", "windward and leeward", "bring to". */
export function findStation(board: Board, text: string): BoardStation | null {
  const hit = findObject(board.stations.map((s) => ({ id: s.id, name: s.title, aliases: [s.short, s.id] })), text.trim());
  return hit ? board.stations.find((s) => s.id === hit.id)! : null;
}

/**
 * Begin a station's trial: its course is laid out for her (the clock starts at the line), or, for
 * a station trial, its clock starts now. Returns null, or why it cannot be begun.
 */
export function beginStation(world: World, id: string): string | null {
  const s = world.board?.stations.find((x) => x.id === id);
  if (!s) return "There's no such exercise in our orders, sir.";
  const cur = trialInHand(world);
  if (cur && cur.progress.started && cur.trial !== id) return `We're in the middle of ${lowerFirst(cur.title)}, sir. Shall we give it up first?`;
  if (cur && cur.progress.started) return `We're sailing ${lowerFirst(cur.title)} now, sir.`;
  // On the booms, cleared away or not (T43: clearing her away first is the captain's foresight; the time runs from the
  // order to hoist her out).
  if (s.exercise.kind === "lead" && !aboard(ours(world).boats.boats[s.exercise.leading.boat])) {
    return `The ${boatName(ours(world).cls, s.exercise.leading.boat)} is to be on the booms when the exercise begins, sir: the time runs from the order to hoist her out.`;
  }
  world.exercise = structuredClone(s.exercise);
  readyFor(world, world.exercise);
  return null;
}

/**
 * Give up the trial in hand: it is recorded as not accomplished, and its course is cleared. A trial
 * laid out but not yet started is simply cleared. Returns the result, or null if nothing was begun.
 */
export function abandonTrial(world: World, why: "abandoned" | "day ended" = "abandoned"): TaskResult | null {
  const ex = trialInHand(world);
  if (!ex) return null;
  const inForce = ours(world).order;
  const trialOrder = inForce && ["sail-course", "round", "bring-to"].includes(inForce.spec.kind);
  if (trialOrder) belay(world);
  world.exercise = null;
  if (!ex.progress.started) return null;
  const r = unfinishedResult(ex, why);
  ex.result = r;
  world.board?.results.push(structuredClone(r));
  return r;
}

/** How near the rendezvous boat she must come, under orders to make for it, for the day to end: a make-for's arrival. */
const ARRIVED = CABLE;

/**
 * One step on the board, before the trial is judged: arriving at the rendezvous under orders to
 * make for it ends the day; a start line crossed with no trial in hand begins that trial, and so
 * does hoisting out the cutter by the mark boat of the exercise of following her; and a
 * touch of a buoy outside the trial in hand is noted as on passage. Once the day has ended nothing
 * more happens on the board. Returns true on the step the day ends.
 */
export function stepBoard(world: World, p0: Pt, p1: Pt, touched: string[], hoistingOut = false): boolean {
  const b = world.board;
  if (!b || b.ended) return false;
  const o = ours(world).order?.spec;
  if (o?.kind === "make-for" && o.target === "rendezvous" && Maths.hypot(p1.x - b.rendezvous.x, p1.y - b.rendezvous.y) <= ARRIVED) {
    endDay(world, "arrived");
    return true;
  }
  const inHand = trialInHand(world);
  const marks = inHand ? exerciseObjects(inHand) : [];
  for (const id of touched) if (stationOf(id) && !marks.includes(id)) b.passage.push({ object: id, t: world.t });
  if (inHand) return false;
  for (const s of b.stations) {
    if (crossesExerciseStart(s.exercise, world.objects, p0, p1) || (hoistingOut && liesBy(world, s.exercise, p1))) {
      world.exercise = structuredClone(s.exercise);
      readyFor(world, world.exercise);
      return false;
    }
  }
  return false;
}

/** Following the boat begins of itself when she is hoisted out with the ship lying by the station's mark boat. */
function liesBy(world: World, ex: Exercise, at: Pt): boolean {
  if (ex.kind !== "lead") return false;
  const mark = world.objects.find((o) => o.id === ex.leading.mark);
  return !!mark && Maths.hypot(mark.x - at.x, mark.y - at.y) <= ex.leading.within;
}

/**
 * End the day: an exercise in hand is cut short (not accomplished), and the day's letters are
 * written. Ending it again changes nothing.
 */
export function endDay(world: World, how: DayEnd): void {
  const b = world.board;
  if (!b || b.ended) return;
  abandonTrial(world, "day ended");
  b.ended = { t: world.t, how };
  b.letters = dayLetters(world);
}

/** After the trial is judged: a finish goes into the day's results. */
export function noteFinish(world: World): void {
  const r = world.exercise?.result;
  if (world.board && r) world.board.results.push(structuredClone(r));
}

/** The progress to save now: the day's start, with every result so far folded in. */
export function progressNow(world: World): Progress {
  const b = world.board;
  if (!b) throw new Error("not on the working-up board");
  return progressAfter(b.progress, b.day, b.wind, b.results, b.letters);
}
