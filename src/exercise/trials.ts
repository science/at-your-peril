/**
 * The sea-trials library: a newly commissioned frigate working up off Plymouth (the default
 * origin, 50°00′N 4°20′W) round buoys laid by the dockyard's master attendant. Each trial is a
 * seeded scenario. Courses are laid out relative to the wind (up = to windward, across = to the
 * right looking upwind), then turned to the wind's true direction.
 *
 * Every trial opens with the ship under topsails at 4 knots, three cables short of the start,
 * and the clock paused for the captain's first order.
 */
import * as Maths from "../core/maths.ts";
import { norm360 } from "../core/angles.ts";
import { knots } from "../core/units.ts";
import type { Current } from "../sea/effects.ts";
import { createObject, type ObjectKind, type SeaObject } from "../objects/objects.ts";
import { APOLLO } from "../ship/classes/apollo.ts";
import { estimateWeatherliness, issueOrder } from "../orders/orders.ts";
import { createOfficers } from "../orders/officers.ts";
import { FIRST_CUTTER } from "../orders/boats.ts";
import { addVessel, createWorld, removeVessel, seedFor, stepWorld, type Vessel, type World, ours } from "../orders/world.ts";
import type { Course } from "./course.ts";
import { boardingExercise, courseExercise, engageExercise, leadingExercise, markExercise, stationExercise, type Berth, type Exercise } from "./exercise.ts";
import { Rng } from "../core/rng.ts";
import { THAMES } from "../ship/classes/thames.ts";
import { RAW_CREW } from "../ship/types.ts";
import { createCaptain, drawCharacter } from "../orders/captain.ts";
import { beatToQuarters } from "../orders/quarters.ts";
import { issuePowder } from "../orders/guns.ts";
import { setGunTarget } from "../orders/firing.ts";
import { computePar, type Sailed } from "./par.ts";

export const WIND_FROM = 45; // north-east
export const WIND_KN = 13; // force 4, a moderate breeze
const CABLE = 185.2, MILE = 1852;

/** A point given relative to the wind: `up` metres to windward, `across` to the right looking upwind. */
function windFrame(across: number, up: number): { x: number; y: number } {
  const u = (WIND_FROM * Math.PI) / 180, a = ((WIND_FROM + 90) * Math.PI) / 180;
  return { x: up * Maths.sin(u) + across * Maths.sin(a), y: up * Maths.cos(u) + across * Maths.cos(a) };
}

const buoy = (kind: ObjectKind, id: string, name: string, across: number, up: number, aliases: string[] = []): SeaObject =>
  createObject(kind, { id, name, ...windFrame(across, up), heading: WIND_FROM, aliases });

/** Headings: a beam reach on the larboard tack (wind on her left), and close-hauled on the starboard tack. */
const REACH = norm360(WIND_FROM + 90);
const BEAT = norm360(WIND_FROM - 62);

export interface Layout {
  objects: SeaObject[];
  exercise: Exercise;
  start: { across: number; up: number; heading: number };
  current?: Current;
  /** She begins hove to: from `start` she heaves to, and the game opens when she lies to. */
  hoveTo?: true;
  /**
   * The sham fight (D11): the ship she is to engage, lying hove to at `across`, `up` in the trial's
   * frame, cleared for action, her captain of the day's `temperament` waiting for the start.
   */
  enemy?: { id: string; name: string; across: number; up: number; heading: number; temperament: "eager" | "careful" };
}

/** Way through the water under which she is taken to be lying to, stopped (m/s): half a knot. */
export const STOPPED = knots(0.5);

/**
 * Heave her to and let her settle, then start the game's clock from there: for an exercise that
 * begins with the ship lying to. Her officers' clocks start with the game.
 */
export function lieTo(w: World): void {
  issueOrder(w, { kind: "heave-to" });
  for (let i = 0; i < 1200 && ours(w).order; i++) stepWorld(w);
  for (let i = 0; i < 1200 && Math.abs(ours(w).ship.u) > STOPPED; i++) stepWorld(w); // until the way is off her
  w.t = 0;
  w.officers = createOfficers(w);
}

function world(layout: Layout, seed: number): World {
  const w = createWorld({
    cls: APOLLO, name: "Apollo", preset: "topsails", heading: layout.start.heading, speedKn: 4,
    wind: { from: WIND_FROM, kn: WIND_KN }, seed,
    weatherliness: estimateWeatherliness(APOLLO, "plain sail", WIND_KN),
    objects: layout.objects,
  });
  const p = startPose(layout);
  ours(w).ship.x = p.x;
  ours(w).ship.y = p.y;
  if (layout.current) w.current = { ...layout.current };
  if (layout.hoveTo) lieTo(w);
  w.exercise = layout.exercise;
  if (layout.enemy && w.exercise.kind === "engage") w.exercise.engage.berth = berthOf(layout.enemy, windFrame(layout.enemy.across, layout.enemy.up), layout.enemy.heading);
  readyFor(w, w.exercise);
  return w;
}

/** The layout's enemy berthed at `at`, heading `heading` (placed on the sea she is laid on). */
export function berthOf(e: NonNullable<Layout["enemy"]>, at: { x: number; y: number }, heading: number): Berth {
  return { x: at.x, y: at.y, heading, name: e.name, temperament: e.temperament };
}

/**
 * Make ready for an exercise as it is begun (a single trial as it is made; a station on the board as
 * it is begun): the special issue of shot for the mark (gunnery.md, decision 8: three round shot for
 * each gun of one broadside, besides the charge already in the guns, four broadsides in all), or the
 * sham fight's blank for both ships and the enemy put back at her berth, fresh; the guns pointed at
 * what the orders name.
 */
export function readyFor(w: World, ex: Exercise): void {
  if (ex.kind === "mark") {
    issuePowder(w, MARK_ROUNDS / 2, false);
    setGunTarget(w, ex.mark.target);
  }
  if (ex.kind === "engage") {
    if (ex.engage.berth) {
      removeVessel(w, ex.engage.enemy);
      addEnemy(w, ex.engage.enemy, ex.engage.berth);
    }
    issuePowder(w, SHAM_ROUNDS, true);
    setGunTarget(w, ex.engage.enemy); // the orders name her: the guns are pointed at her
  }
}

/** The time allowed for the sham fight when it has no par (s). */
export const SHAM_ALLOWED = 2 * 3600;
/** Rounds of blank a gun for each ship in the sham fight (gunnery.md, decision 8). */
export const SHAM_ROUNDS = 10;

/**
 * The enemy of a sham fight, lying to where the layout puts her: settled hove to on her own sea first
 * (so our ship is not moved while she is), then set down here, cleared for action, with her own issue
 * of blank and a coded captain who waits for the start (the-opposing-captain.md). Her people are raw
 * (D7, settled: the second lieutenant's rumour is true).
 */
export function addEnemy(w: World, id: string, e: Berth): Vessel {
  const at = { x: e.x, y: e.y };
  const scratch = createWorld({ cls: THAMES, name: e.name, preset: "topsails", heading: e.heading, speedKn: 4, wind: { from: w.wind.meanDir, kn: WIND_KN }, seed: 1, weatherliness: estimateWeatherliness(THAMES, "plain sail", WIND_KN) });
  lieTo(scratch);
  const v = addVessel(w, { id, cls: THAMES, name: e.name, preset: "topsails", heading: e.heading, speedKn: 0, x: at.x, y: at.y, weatherliness: estimateWeatherliness(THAMES, "plain sail", WIND_KN) });
  const settled = ours(scratch);
  v.ship = { ...structuredClone(settled.ship), x: at.x, y: at.y, crew: { ...RAW_CREW } };
  v.crew = structuredClone(settled.crew);
  // His character is drawn for the game (V4) from the world's dice by name, drawing nothing from them; on the
  // working-up board, whose dice are the same each day, by the day too: a rematch meets another captain.
  const character = drawCharacter(new Rng(seedFor(w.rng, w.board ? `${id}:character:day ${w.board.day}` : `${id}:character`)));
  v.officer = createCaptain(ours(w).id, { temperament: e.temperament, believes: "smart", fighting: false, character });
  beatToQuarters(w, v);
  v.quarters!.readyAt = 0;
  issuePowder(w, SHAM_ROUNDS, true, v);
  return v;
}

/** Start (and finish) line ends: the mark boat and a can buoy, `half` either side, square to `along`. */
const lineAcross = (ids: [string, string], at: number, half: number) => [
  buoy("mark-boat", ids[0], "the mark boat", at, half, ["boat"]),
  buoy("can", ids[1], "the pin buoy", at, -half, ["pin"]),
];

function outAndBack(trial: string, title: string, current?: Current): Layout {
  const course: Course = { start: ["boat", "pin"], legs: [{ kind: "mark", mark: "1", side: "starboard" }], finish: ["boat", "pin"], clearance: 150 };
  return {
    objects: [...lineAcross(["boat", "pin"], 0, 200), buoy("can", "1", "No. 1", MILE, 0)],
    exercise: courseExercise(trial, title, course),
    start: { across: -3 * CABLE, up: 0, heading: REACH },
    ...(current ? { current } : {}),
  };
}

const START_LINE = [
  buoy("mark-boat", "boat", "the mark boat", -200, 0, ["boat"]),
  buoy("can", "pin", "the pin buoy", 200, 0, ["pin"]),
];
/**
 * Close-hauled on the starboard tack, placed so that her track (not her heading: she makes some
 * 6° of leeway) crosses the middle of the start line if she is left alone.
 */
const BEAT_START = { across: 1025, up: -2.5 * CABLE, heading: BEAT };

/**
 * The triangle's start line: the pin where it lies on the square line, the mark boat swung 30°
 * to leeward of it. A frigate lies some 66° off the wind, so a line square to the wind is crossed
 * toward the weather mark only between close-hauled and a beam reach, at a slant of 25° at best.
 * This line faces her starboard-tack approach: open from close-hauled (55° to the line) to a beam
 * reach. On the larboard tack she cannot cross it the right way, so she starts on the starboard.
 */
const SKEW = (30 * Math.PI) / 180;
const TRIANGLE_LINE = [
  buoy("mark-boat", "boat", "the mark boat", 200 - 400 * Maths.cos(SKEW), -400 * Maths.sin(SKEW), ["boat"]),
  buoy("can", "pin", "the pin buoy", 200, 0, ["pin"]),
];
/** As BEAT_START, moved with the line's middle so that, left alone, she crosses it there. */
const TRIANGLE_START = { across: 1052, up: -565, heading: BEAT };

export interface TrialSpec { title: string; describe: string; layout: (seed?: number) => Layout }

/** In the order they are sailed: the first trial is windward and leeward (the user's choice). */
export const TRIALS: Record<string, TrialSpec> = {
  "windward-leeward": {
    title: "Windward and leeward",
    describe: "Between the start buoys, through the gate, round No. 1 to larboard, back through the gate and between the finish buoys.",
    layout: () => ({
      objects: [
        ...START_LINE.map((o) => ({ ...o })),
        buoy("can", "1", "No. 1", 0, 1.5 * MILE, ["weather mark"]),
        buoy("nun", "g1", "the left gate buoy", -120, 600),
        buoy("nun", "g2", "the right gate buoy", 120, 600, ["gate"]),
      ],
      exercise: courseExercise("windward-leeward", "Windward and leeward", {
        start: ["boat", "pin"],
        legs: [{ kind: "gate", ends: ["g1", "g2"] }, { kind: "mark", mark: "1", side: "larboard" }, { kind: "gate", ends: ["g1", "g2"] }],
        finish: ["boat", "pin"], clearance: 150,
      }),
      start: BEAT_START,
    }),
  },
  "out-and-back": {
    title: "Out and back",
    describe: "Reach out to No. 1, a mile across the wind; round it to starboard, wearing round; reach back across the line.",
    layout: () => outAndBack("out-and-back", "Out and back"),
  },
  "out-and-back-tide": {
    title: "Out and back, with the tide",
    describe: "Out and back with a 1½-knot stream setting to windward, against the wind: she must be steered up-tide of the course she makes good.",
    layout: () => {
      const set = WIND_FROM, kn = knots(1.5);
      return outAndBack("out-and-back-tide", "Out and back, with the tide", {
        east: kn * Maths.sin((set * Math.PI) / 180), north: kn * Maths.cos((set * Math.PI) / 180),
      });
    },
  },
  triangle: {
    title: "The triangle",
    describe: "Between the start buoys on the starboard tack; round the weather mark and the wing mark to larboard and the leeward mark to starboard, then run down to the finish: a beat, two reaches and a wear at the wing.",
    layout: () => ({
      objects: [
        ...TRIANGLE_LINE.map((o) => ({ ...o })),
        buoy("can", "1", "No. 1", 0, 1.5 * MILE, ["weather mark"]),
        buoy("nun", "2", "No. 2", -1600, 0.75 * MILE, ["wing mark"]),
        // To starboard: the straight run from No. 2 to the finish passes it on her larboard hand.
        buoy("can", "3", "No. 3", 0, 600, ["leeward mark"]),
      ],
      exercise: courseExercise("triangle", "The triangle", {
        start: ["boat", "pin"],
        legs: [{ kind: "mark", mark: "1", side: "larboard" }, { kind: "mark", mark: "2", side: "larboard" }, { kind: "mark", mark: "3", side: "starboard" }],
        finish: ["boat", "pin"], clearance: 150,
      }),
      start: TRIANGLE_START,
    }),
  },
  narrows: {
    title: "The narrows",
    describe: "Four buoys three cables apart across the wind, passed alternately (No. 1 to larboard, No. 2 to starboard...), then the finish line.",
    layout: () => ({
      objects: [
        ...lineAcross(["boat", "pin"], 0, 200),
        ...[1, 2, 3, 4].map((k) => buoy(k % 2 ? "can" : "nun", String(k), `No. ${k}`, 3 * CABLE * k, 0)),
        buoy("mark-boat", "boat2", "the far mark boat", 15 * CABLE, 200, ["far boat"]),
        buoy("can", "pin2", "the far pin buoy", 15 * CABLE, -200, ["far pin"]),
      ],
      exercise: courseExercise("narrows", "The narrows", {
        start: ["boat", "pin"],
        legs: [1, 2, 3, 4].map((k) => ({ kind: "mark" as const, mark: String(k), side: k % 2 ? "larboard" as const : "starboard" as const })),
        finish: ["boat2", "pin2"], clearance: 90,
      }, "topsails"),
      start: { across: -3 * CABLE, up: 0, heading: REACH },
    }),
  },
  "bring-to": {
    title: "Bring to by the mark boat",
    describe: "Cross the start line, work up to the mark boat seven cables to windward of it, heave to within two cables of her and hold your station three minutes.",
    layout: () => ({
      objects: [
        buoy("mark-boat", "boat", "the mark boat", 0, 0, ["boat"]),
        // The start line, across the wind seven cables to leeward of the boat; larboard and starboard as she comes up to it.
        buoy("can", "start-l", "the larboard start buoy", -4 * CABLE, -7 * CABLE, ["larboard start"]),
        buoy("can", "start-r", "the starboard start buoy", 4 * CABLE, -7 * CABLE, ["starboard start"]),
      ],
      exercise: stationExercise("bring-to", "Bring to by the mark boat", { object: "boat", within: 2 * CABLE, hold: 180, maxSpeed: 1, upwind: 250, start: ["start-l", "start-r"] }),
      start: { across: 6.5 * CABLE, up: -MILE, heading: BEAT },
    }),
  },
  hoy: {
    title: "Board the hoy",
    describe: "Cross the start line, four cables to windward of the dockyard hoy at her buoy; she will slip and stand away at four knots. Chase her, lay her aboard, grapple and board her.",
    layout: () => ({
      objects: [
        buoy("can", "buoy", "the hoy's buoy", 0, 0, ["hoy's buoy", "mooring buoy"]),
        // Riding to her mooring, head to wind, 20 m to leeward of the buoy.
        buoy("hoy", "hoy", "the hoy", 0, -20, ["hoy", "the quarry", "quarry"]),
        // The start line, across the wind four cables to windward of the buoy.
        buoy("can", "start-l", "the larboard start buoy", 4 * CABLE, 4 * CABLE, ["larboard start"]),
        buoy("can", "start-r", "the starboard start buoy", -4 * CABLE, 4 * CABLE, ["starboard start"]),
      ],
      exercise: boardingExercise("hoy", "Board the hoy", { vessel: "hoy", buoy: "buoy", start: ["start-l", "start-r"], offWind: HOY_OFF_WIND, speed: knots(HOY_SPEED_KN) }),
      start: { across: 0, up: 7 * CABLE, heading: norm360(WIND_FROM + 180) },
    }),
  },
  boat: {
    title: "Follow the cutter",
    describe: "Lying to by the mark boat, hoist out the cutter and send her away. Her officer has a course you are not told: follow her two cables astern, turning where she turns and answering her signals. When she signals her course completed, recall her and hoist her in.",
    layout: () => ({
      objects: [buoy("mark-boat", "boat", "the mark boat", 0, 0)],
      exercise: leadingExercise("boat", "Follow the cutter", { boat: FIRST_CUTTER, mark: "boat", within: 3 * CABLE }),
      // From here, heaving to carries her on to lie a cable or two to leeward of the mark boat.
      start: { across: -2.2 * CABLE, up: -1.2 * CABLE, heading: REACH },
      hoveTo: true,
    }),
  },
  "great-guns": {
    title: "The great guns at a mark",
    describe: "Broke's practice: a beef cask moored with a four-foot square of canvas on a staff, a mile and a half off. Bring to with it on your lee beam, some 550 yards off, and fire four rounds for every gun of one broadside: the charge already in the guns and three round shot issued. Timed from your first gun to the fall of your last shot; scored by the shot through the canvas and into the cask, none counted that is fired from nearer than 300 yards.",
    layout: () => ({
      // The canvas faces her firing station.
      objects: [createObject("cask", { id: "cask", name: "the cask", ...windFrame(0, 0), heading: norm360(WIND_FROM + MARK_OFF), aliases: ["mark", "the mark", "target", "beef cask"] })],
      exercise: markExercise("great-guns", "The great guns at a mark", { target: "cask", range: MARK_RANGE, off: MARK_OFF, minRange: MARK_NEAREST }),
      // On a beam reach, the larboard tack: held on, she passes the cask the mark's range off her lee beam.
      start: { across: -1.5 * MILE, up: MARK_RANGE, heading: REACH },
    }),
  },
  "sham-fight": {
    title: "The sham fight",
    describe: "With blank powder, against HMS Circe, a 32-gun frigate lying to two miles beyond a start line: she fills and comes on as you cross it. An umpire aboard each ship rules on every shot; fight her until the umpires judge that one ship must strike. Ten rounds of blank a gun for each ship; no closer than half a cable.",
    layout: (seed = 1) => {
      // The day's dice: her side of the line, to windward or to leeward, and her captain's temperament.
      const r = new Rng(seed * 1000 + 31), side = r.next() < 0.5 ? 1 : -1, temperament = r.next() < 0.5 ? "eager" as const : "careful" as const;
      return {
        objects: lineAcross(["boat", "pin"], 0, 300),
        exercise: engageExercise("sham-fight", "The sham fight", { enemy: "circe", start: ["boat", "pin"], foul: CABLE / 2 }),
        start: { across: -3 * CABLE, up: 0, heading: REACH },
        enemy: { id: "circe", name: "Circe", across: SHAM_BEYOND, up: side * SHAM_OFF, heading: norm360(WIND_FROM - 90), temperament },
      };
    },
  },
};

/** The sham fight's enemy lies two miles beyond the start line, and this far (m) to windward or to leeward of it. */
const SHAM_BEYOND = 2 * MILE, SHAM_OFF = 0.75 * MILE;

/** Rounds a gun at the mark, for every gun of one broadside (gunnery.md, decision 8). */
export const MARK_ROUNDS = 3;
/**
 * The mark's range from her firing station (m): about 550 yards, so that hove to there she drifts down
 * through Broke's 300 to 400 yards as she fires, at nearly a knot in a moderate breeze. It was 450
 * yards for three rounds a gun; four (the charge in the guns and three issued; every-order-understood.md,
 * O2) take some two minutes more, and from 450 the last broadside fell inside 300 yards.
 */
export const MARK_RANGE = 503;
/** Shot fired from nearer than 300 yards is not counted (m): Broke's practice was at 300 to 400. */
export const MARK_NEAREST = 274;
/** Her firing station, from the cask: this far (deg) to the left of where the wind blows from, so that hove to on the larboard tack she has the cask on her lee beam. */
const MARK_OFF = -30;

/** The hoy's speed under way (knots); docs/design/the-hoy.md explains why four and not three. */
export const HOY_SPEED_KN = 4;
/** Her course in the single trial: a broad reach, to the right of the wind looking downwind (deg off the wind). */
const HOY_OFF_WIND = -120;

/**
 * At the mark the time allowed is the trial's own, not par's (the-mark-scored.md, K2, K5): long enough
 * for the smart way's second approach, as the time no longer grades.
 */
export const MARK_ALLOWED = 5400;

/** A trial's time allowed from par's time: the mark's own; otherwise `allowedFor`. */
export function limitFor(ex: Exercise, par: number | null): number | null {
  return ex.kind === "mark" ? MARK_ALLOWED : allowedFor(par);
}

/** The time allowed: half as long again as the master takes, rounded up to the next half hour. */
export function allowedFor(par: number | null): number | null {
  return par === null ? null : Math.ceil((par * 1.5) / 1800) * 1800;
}

/** Where a trial's start puts her, in its own frame (wind north-east): position and heading. */
export function startPose(layout: Layout): { x: number; y: number; heading: number } {
  return { ...windFrame(layout.start.across, layout.start.up), heading: layout.start.heading };
}

/**
 * Par by trial and seed, worked out once: the master's run is the same for the same trial at the same seed, and it
 * is sailed whole each time a trial is begun (a second and a half for windward and leeward). Kept by the trial's own
 * entry in TRIALS, as a memo of a pure function must be (test/support/shared.ts).
 */
const PARS = new WeakMap<TrialSpec, Map<number, Sailed>>();

function parOf(spec: TrialSpec, seed: number, w: World): Sailed {
  let bySeed = PARS.get(spec);
  if (!bySeed) PARS.set(spec, (bySeed = new Map()));
  let par = bySeed.get(seed);
  if (!par) bySeed.set(seed, (par = computePar(w)));
  return structuredClone(par);
}

/** A trial's world, with its par worked out unless `par: false`. */
export function createTrial(name: string, seed = 1, opts: { par?: boolean } = {}): World {
  const spec = TRIALS[name];
  if (!spec) throw new Error(`no trial "${name}"`);
  const w = world(spec.layout(seed), seed);
  if (opts.par !== false) {
    const par = parOf(spec, seed, w);
    w.exercise!.par = par.time;
    // The sham fight: if the master and first lieutenant's own fight is lost, the Port Admiral allows two hours.
    w.exercise!.limit = limitFor(w.exercise!, par.time) ?? (w.exercise!.kind === "engage" ? SHAM_ALLOWED : null);
    if (w.exercise!.kind === "engage") w.exercise!.parEngage = par.engage;
  }
  return w;
}
