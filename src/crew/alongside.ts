/**
 * The sailing master lays her aboard a vessel under way (docs/design/the-hoy.md, model 4), as
 * Steel describes it (Seamanship, 1794, pp. 340–342): come up in her wake, range up on her
 * quarter, and close her side to side at her speed.
 *
 * Far off, he steers for her as she is: a stern chase (docs/design/the-con.md, P1). It is not the
 * shortest way, which is to steer for where she will be; it is the simple and sure one, it brings
 * him up in her wake as Steel has it, and it is the measure par is taken by: a captain who steers
 * to cut her off and then gives the order beats par. Close, he steers her course, edging in or out to put
 * the frigate's side a couple of metres off hers, abreast of her; and he matches her speed by
 * shivering topsails and filling them again, a sail at a time, waiting each time for the ship to
 * answer. The sail is his while he does it (alongside-by-hand.md, A4): given the sail he may
 * carry (`limits`), he makes sail by his table to come up with her and shortens it not to overrun
 * her, as he does matching a vessel's speed. When she lies close alongside at the hoy's speed he reports it once ("Alongside"), and
 * keeps her there until she is lashed alongside or he is given another order.
 *
 * The world refreshes the vessel's place (`target`) each step: the crew cannot see the sea objects.
 */
import * as Maths from "../core/maths.ts";
import { norm180, norm360, toRad } from "../core/angles.ts";
import { KNOT } from "../core/units.ts";
import type { Hand } from "../core/marks.ts";
import type { Env } from "../sailing/step.ts";
import { groundVelocity } from "../sailing/apparent.ts";
import { NO_CURRENT } from "../sea/effects.ts";
import type { ShipClass, ShipState } from "../ship/types.ts";
import type { CrewEvent } from "./events.ts";
import { closestToWind, setHelmOrder } from "./helmsman.ts";
import type { CrewState } from "./master.ts";
import type { HerUp } from "./her-up.ts";
import { startBoxOff } from "./manoeuvres.ts";
import { navigateTo } from "./pilot.ts";
import { createKeeper, keepSpeed, nearlyUp, READY, release, sailForChase, type KeepLimits, type SpeedKeeper, type SpillStep } from "./speed-keeper.ts";

export interface AlongsideTask {
  kind: "alongside";
  /** She is coming up from astern of us, and he lets her come (her-up.ts). */
  herUp?: HerUp;
  /** And has said so, of this order. */
  herUpTold?: true;
  /** And it is over, for this order: she has been up with us. */
  herUpOver?: true;
  /** The vessel's id: the world refreshes her place each step. */
  vessel: string;
  /** The vessel as she is now: position, heading, speed through the water (m/s), half her beam (m). */
  target: { x: number; y: number; heading: number; speed: number; halfBeam: number };
  /** Which of her sides the frigate lies on. */
  side: Hand;
  /** His speed keeper: the sails he spills to hold her speed (crew/speed-keeper.ts). */
  keeper: SpeedKeeper;
  /** The sail he may carry, with his table for the wind and course (the world refreshes it); null: he only spills and fills. */
  limits: KeepLimits | null;
  /** Seconds since the task began. */
  t: number;
  /** Reported alongside (once). */
  reported: boolean;
  /** She is an enemy, to be boarded: he runs our side in against hers and keeps it there, our middle so far abaft hers (m; less than 0, before it). */
  board?: { abaft: number };
  /** That enemy lies stopped: he runs in on her instead (`runAboard`). */
  stopped?: true;
  /** He has come round to her quarter, and is running in from there. */
  runsIn?: true;
  /** Half the frigate's own beam (m). */
  ownHalfBeam: number;
  /** The side he means to lie on is her weather side (set each step). */
  windward?: boolean;
  /** He has come nearly up with her: from here the sail is chosen for holding her speed, not for gaining on her. */
  near: boolean;
  /** The stage he is at (null until his first step), the stages he has spoken of, and whether he has crossed under her stern. */
  phase: AlongsidePhase | null;
  said: AlongsidePhase[];
  crossed: boolean;
}

/**
 * The stages of laying her aboard: far off, he chases for her quarter; on the wrong side of her, he
 * crosses under her stern; astern of his place abreast of her he ranges up, ahead of it he drops
 * back; near it he closes her side; and when he has reported it he keeps her alongside.
 */
export type AlongsidePhase = "chasing" | "crossing" | "ranging" | "dropping" | "closing" | "alongside";

/** Where he is at: the stage, how far the frigate lies astern of his place abreast of her (m; less than 0, ahead), the gap rail to rail (m), and her range (m). */
export interface AlongsideStage { phase: AlongsidePhase; astern: number; gap: number; range: number }

type Spill = readonly SpillStep[];
/**
 * The sails he spills, in order, to slow her. On her lee side: the main topsail first, then the
 * mizzen, so the sails still drawing are forward and the frigate tends to fall off, away from her.
 * On her weather side: the fore topsail first, so she tends to luff up, away from her to leeward.
 * With every topsail and the spanker spilled, the staysails' and headsails' sheets are let fly:
 * sheeted to leeward with the wind on the quarter they drive her on at the hoy's speed or more.
 * The mizzen topsail backed is the last of all.
 */
const SPILL_LEE: Spill = [
  { group: "main", mode: "luff" }, { group: "mizzen", mode: "luff" }, { group: "fore", mode: "luff" },
  { group: "spanker", mode: "luff" }, { group: "stay", mode: "luff" }, { group: "head", mode: "luff" },
  { group: "mizzen", mode: "aback" },
];
const SPILL_WEATHER: Spill = [
  { group: "fore", mode: "luff" }, { group: "main", mode: "luff" }, { group: "spanker", mode: "luff" },
  { group: "mizzen", mode: "luff" }, { group: "head", mode: "luff" }, { group: "stay", mode: "luff" },
  { group: "mizzen", mode: "aback" },
];
const GAP = 2; // m: rail to rail he aims for
/** Boarding an enemy he steers for a place this far inside her side, so that he goes on pressing in when they touch (m). ESTIMATE. */
const PRESS = 1.5;
const ABAFT = 3; // m: the frigate's middle this far abaft hers ("exactly a-breast or a little abaft", Steel p. 340)
const ABREAST = 6; // m: within this of his place fore and aft, he closes her side
const STAND_OFF = 15, STAND_OFF_AHEAD = 60;
/** Crossing her wake from the wrong side, he makes for a point this far astern of her (m). */
export const CROSS_ASTERN = 60;
/**
 * On the wrong side of her and not yet this far astern of her (m, middle to middle: half the
 * frigate, half of her, and a few yards), he holds her course and drops back, and turns across her
 * wake only when he is clear of her stern. `KEEP_OFF`: nearer her side than this meanwhile, he edges away.
 */
const CLEAR_ASTERN = 45, KEEP_OFF = 50, DROP_BACK_KN = 2;
/** Crossing her wake he steers this far off her course toward it: two points (deg). */
const CROSS_ANGLE = 22.5;
/** To windward of her he edges down no faster than this (m/s: half a knot), for his leeway sets him down as well. */
/** Ranging up, a knot over her speed for each so many metres he has still to gain; to windward of her; and ahead of his place there. */
const EASE = 40, EASE_WEATHER = 80, EASE_AHEAD = 20;
const EDGE_DOWN = 0.5 * KNOT, EDGE_FROM = 20; // from 20 m off his place; further off, quicker
const QUARTER_ASTERN = 80, QUARTER_OUT = 40; // m: the point on her quarter he chases for
/**
 * Beyond this (m) he chases her; inside, he ranges up. It was 400 m while he steered to cut her off.
 * In a stern chase he keeps steering for her quarter until he is close astern of her: handing over
 * at 400 m left him on her beam, a long way out, to edge in across two cables (the-con.md, P1).
 */
const FAR = 200;
/** The most he allows for the way she makes that does not lie along the other's course (m/s). */
const MOST_DRIFT = 0.75 * KNOT;
const CLOSE_GAP = 4, CLOSE_AT = 10, CLOSE_KN = 0.5; // alongside: within 4 m rail to rail, 10 m of abreast, half a knot
/** The most he wants over her speed while ranging up, and so the speed he chases at when he has to make sail for it (kn). */
const RANGE_UP_KN = 1.5;

/** Where an enemy is boarded, and how far our middle lies abaft hers for it (m, of a brig; by her length in others): our waist against her quarterdeck, or her waist, or our quarter against her waist. */
export type BoardAt = "quarter" | "waist" | "bow";
const BOARD_AT: Readonly<Record<BoardAt, number>> = { quarter: 0.38, waist: 0, bow: -0.38 };
export const boardAbaft = (at: BoardAt, lwl: number): number => BOARD_AT[at] * lwl;

export function layAboard(crew: CrewState, vessel: string, target: AlongsideTask["target"], side: Hand, ownHalfBeam: number, limits: KeepLimits | null = null, board?: AlongsideTask["board"]): void {
  crew.route = null;
  crew.task = { kind: "alongside", vessel, target, side, keeper: createKeeper(SPILL_LEE, READY), limits, near: false, t: 0, reported: false, ownHalfBeam, phase: null, said: [], crossed: false, ...(board ? { board } : {}) };
}

/** Where the frigate lies from her, and the point he steers for. */
function lie(task: Pick<AlongsideTask, "target" | "side" | "ownHalfBeam" | "windward" | "board">, ship: ShipState) {
  const halfBeam = task.ownHalfBeam;
  const h = task.target, H = (h.heading * Math.PI) / 180;
  const f = { x: Maths.sin(H), y: Maths.cos(H) }, r = { x: Maths.cos(H), y: -Maths.sin(H) }; // her forward and her starboard
  const s = task.side === "starboard" ? 1 : -1;
  const off = halfBeam + h.halfBeam + (task.board ? -PRESS : GAP);
  // Where the frigate lies from her: ahead (+) or astern, and to her starboard (+) or larboard.
  const fx = (ship.x - h.x) * f.x + (ship.y - h.y) * f.y, fy = (ship.x - h.x) * r.x + (ship.y - h.y) * r.y;
  // On the wrong side of her: he makes for a point well astern of her on the right side, crossing her wake clear of her stern.
  const wrongSide = Math.sign(fy) !== s;
  const back = wrongSide ? CROSS_ASTERN : task.board?.abaft ?? ABAFT;
  const place = { x: h.x + r.x * s * off - f.x * back, y: h.y + r.y * s * off - f.y * back };
  const toPlace = { x: place.x - ship.x, y: place.y - ship.y };
  const along = toPlace.x * f.x + toPlace.y * f.y; // + : her place abreast lies ahead of the frigate
  // He keeps off her side until he is nearly abreast of his place, so the bow never meets her quarter (Steel: "range up").
  // Right side but in her wake (the hulls overlap athwartships): out to the side first, gaining nothing on her.
  const inWake = !wrongSide && fy * s < halfBeam + h.halfBeam - 2 && fx < 0;
  // To windward of her and ahead of his place he keeps further off, the more the further ahead: dropping back he lies
  // across her path, and his leeway sets him down on it.
  const off0 = Math.max(0, (Math.abs(along) - ABREAST) * 0.5);
  const standOff = wrongSide ? 0 : inWake ? STAND_OFF : Math.min(along < 0 && task.windward ? STAND_OFF_AHEAD : STAND_OFF, off0);
  const want = { x: place.x + r.x * s * standOff, y: place.y + r.y * s * standOff };
  const e = { x: want.x - ship.x, y: want.y - ship.y };
  const lat = e.x * r.x + e.y * r.y; // + : the place lies to her starboard of the frigate
  const dist = Maths.hypot(e.x, e.y);
  return { h, f, r, s, fx, fy, wrongSide, place, along, inWake, lat, dist };
}

/** The stage he is at, from where the frigate lies by her now. */
export function alongsideStage(task: Pick<AlongsideTask, "target" | "side" | "ownHalfBeam" | "reported" | "windward" | "board">, ship: ShipState): AlongsideStage {
  const g = lie(task, ship);
  const astern = -g.fx - (task.board?.abaft ?? ABAFT); // behind his place abreast of her, whichever side the frigate is on
  const gap = Math.abs(g.fy) - task.ownHalfBeam - g.h.halfBeam;
  const range = Maths.hypot(ship.x - g.h.x, ship.y - g.h.y);
  const phase: AlongsidePhase = g.dist > FAR ? "chasing"
    : g.wrongSide ? "crossing"
    : task.reported && Math.abs(g.along) < 2 * CLOSE_AT && Math.abs(g.lat) < 2 * CLOSE_GAP ? "alongside"
    : Math.abs(g.along) <= CLOSE_AT ? "closing"
    : g.along > 0 ? "ranging" : "dropping";
  return { phase, astern, gap, range };
}

/** How far along each stage is. He speaks only of getting on: abreast of her, a few yards gained or lost are not a new stage. */
const PROGRESS: Record<AlongsidePhase, number> = { chasing: 0, crossing: 1, ranging: 2, dropping: 2, closing: 3, alongside: 4 };

/**
 * The stage has changed: he says so when he comes to one further on than any he has spoken of. The
 * stage he began at is not said (the order's answer named it), nor the chase, nor "Alongside",
 * which is its own report.
 */
function tellStage(task: AlongsideTask, ship: ShipState): CrewEvent[] {
  const { phase } = alongsideStage(task, ship), was = task.phase;
  task.phase = phase;
  if (phase === "crossing") task.crossed = true;
  if (task.said.some((p) => PROGRESS[p] >= PROGRESS[phase])) return [];
  task.said.push(phase);
  if (was === null || phase === "chasing" || phase === "alongside") return [];
  return [{ type: "AlongsidePhase", phase, side: task.side, crossed: task.crossed }];
}

/** An enemy with less way on than this lies stopped, till she has this much (m/s). */
const STOPPED = 1.5 * KNOT, UNDER_WAY = 2.5 * KNOT;
/** Running in on her, a knot for each so many metres still to go, no less than steerage way and no more than so much (kn). ESTIMATES. */
const RUN_IN = 30, STEERAGE_KN = 1.5, RUN_IN_KN = 5;
/** He comes from her quarter, so far out from her side and so far astern of her middle (m); to leeward of her he cannot edge up to her, so he comes up close under her lee and she drives down on him; he runs in from there or thereabouts, and goes round again if he is come so far ahead of his place. ESTIMATES. */
const FROM_OUT = 45, FROM_LEE = 10, FROM_ASTERN = 90, OVERRUN = 30;
/** Close, he steers no more than so far off her course (deg); and with his head behind her stern he goes out so far to clear it first, in so much of his run (m). ESTIMATES. */
const ANGLES_IN = 45, TOO_WIDE = 65, CLEARS_BY = 12, CLEARS_IN = 35;

/**
 * She lies stopped, and Steel's way is no use: there is no speed of hers to match, and matching it he has no steerage way himself. He comes round to her quarter on the
 * side he is on already, and runs in from there on her own course or near it, with little way on at the end, so that the ships do not pass each other as they touch (B7).
 */
function runAboard(crew: CrewState, task: AlongsideTask, ship: ShipState, env: Env, dt: number, cls?: ShipClass): CrewEvent[] {
  // Thrown into the wind's eye in touching her, he boxes her head off and begins again.
  if (ship.u < -0.5 * KNOT && Math.abs(norm180(env.wind.dir - ship.heading)) < crew.weatherliness.closeHauledTwa - 10) {
    release(ship, task.keeper); delete task.runsIn;
    crew.manoeuvre = startBoxOff(ship, env, crew.weatherliness.closeHauledTwa);
    return [];
  }
  const beams = task.ownHalfBeam + task.target.halfBeam;
  let g = lie(task, ship);
  // The side he is on; near her he keeps to the one he chose.
  if (Math.abs(g.fy) > 2 * beams && g.wrongSide) { task.side = task.side === "starboard" ? "larboard" : "starboard"; g = lie(task, ship); }
  const { h, f, r, s, fx, fy } = g, abaft = task.board!.abaft, place = (out: number, back: number) => ({ x: h.x + r.x * s * out - f.x * back, y: h.y + r.y * s * out - f.y * back });
  const lee = (norm180(env.wind.dir - h.heading) > 0 ? 1 : -1) !== s, quarter = place(beams + (lee ? FROM_LEE : FROM_OUT), FROM_ASTERN), far = Maths.hypot(quarter.x - ship.x, quarter.y - ship.y), angle = Math.abs(norm180(ship.heading - h.heading));
  // Where he must point to reach his place, off her course: with more than so much of it, and not alongside yet, he can only pass her.
  const lies = Math.abs(norm180(bearingOf(ship, place(beams, abaft)) - h.heading)), out = fy * s - beams;
  if (task.runsIn) { if (-fx < abaft - OVERRUN || (lies > TOO_WIDE && out > (lee ? FROM_OUT : CLEARS_BY))) delete task.runsIn; } else if ((far < FROM_OUT && angle < 60) || (lies < ANGLES_IN && angle < 60 && -fx < 2 * FROM_ASTERN)) task.runsIn = true;
  const limits = cls && task.limits ? task.limits : null, speed = (kn: number, plan: number) => keepSpeed(task.keeper, crew, ship, limits ? cls! : null, env, kn * KNOT, dt, limits, plan * KNOT);
  if (!task.runsIn) {
    navigateTo(crew, ship, env, quarter, FAR / 2, cls);
    return speed(Math.max(3, Math.min(RUN_IN_KN, far / RUN_IN)), RUN_IN_KN);
  }
  // Behind her stern he would run his bowsprit over it: out to the side first.
  const behind = fy * s < beams + 2 && -fx > abaft + 8, to = behind ? place(beams + CLEARS_BY, -fx - CLEARS_IN) : place(beams - PRESS, abaft), along = -fx - abaft;
  const toward = norm180(bearingOf(ship, to) - h.heading);
  steerCourse(crew, norm360(h.heading + Math.max(-ANGLES_IN, Math.min(ANGLES_IN, along < ABREAST ? -s * 15 : toward))), env);
  const kn = h.speed / KNOT + Math.max(-1, Math.min(RUN_IN_KN, along / RUN_IN));
  return speed(along < ABREAST ? Math.max(0, kn) : Math.max(STEERAGE_KN, kn), Math.max(STEERAGE_KN, h.speed / KNOT));
}
const bearingOf = (from: { x: number; y: number }, to: { x: number; y: number }): number => norm360((Maths.atan2(to.x - from.x, to.y - from.y) * 180) / Math.PI);

/** One step of laying her aboard. */
export function stepAlongside(crew: CrewState, task: AlongsideTask, ship: ShipState, env: Env, dt: number, cls?: ShipClass): CrewEvent[] {
  task.t += dt;
  const weather = norm180(env.wind.dir - task.target.heading) > 0 ? "starboard" : "larboard"; // her weather side
  task.windward = task.side === weather;
  const { h, f, r, s, fx, fy, wrongSide, place, along, inWake, lat, dist } = lie(task, ship);
  if (task.board) { if (task.target.speed < STOPPED) task.stopped = true; else if (task.target.speed > UNDER_WAY) delete task.stopped; }
  if (task.stopped) return runAboard(crew, task, ship, env, dt, cls);
  const said = tellStage(task, ship);
  const gv = groundVelocity(ship, NO_CURRENT);
  const vAlong = gv.east * f.x + gv.north * f.y; // the frigate's speed along her course (m/s)
  const vLat = gv.east * r.x + gv.north * r.y; // and across it, + to her starboard

  if (dist > FAR) {
    // The chase: every sail drawing, steering for her quarter on the side he means to lay her (astern of her and out
    // to that side), where it is now. He leads her by nothing: his course comes round into her wake as he closes her,
    // so that he comes up from astern and never across it.
    if (task.keeper.rung || task.keeper.pending) release(ship, task.keeper);
    const quarter = { x: place.x + r.x * s * QUARTER_OUT - f.x * QUARTER_ASTERN, y: place.y + r.y * s * QUARTER_OUT - f.y * QUARTER_ASTERN };
    navigateTo(crew, ship, env, quarter, 1852, cls); // her class: he judges whether she will stay (T21)
    // Far off: sail enough to gain on her. Nearly up with her: the sail he can hold her speed under, taken in before he ranges up.
    const gaining = Maths.hypot(gv.east, gv.north) - h.speed;
    task.near = nearlyUp(task.near, dist - FAR, gaining);
    if (cls && task.limits) said.push(...sailForChase(task.keeper, crew, ship, cls, task.limits, h.speed / KNOT + (task.near ? 0 : RANGE_UP_KN), task.near));
    return said;
  }
  task.near = true;

  // Ranging up: her course, edged toward the place abreast of her; the nearer it, the slower she closes it.
  // (She makes no way across her own course, so the frigate's speed across it is the closing speed.)
  // Near the place he edges in by only a few degrees: at four knots, seven degrees closes her at half a knot.
  // (Only toward her: away from her he turns as much as he needs.)
  const most = Math.min(25, 3 + 2 * Math.abs(lat));
  // The speed across her course he wants, toward his place (m/s, + to her starboard): the nearer, the slower. To
  // windward of her, never more than half a knot toward her.
  const across0 = 0.024 * lat;
  const down = EDGE_DOWN + 0.024 * Math.max(0, Math.abs(lat) - EDGE_FROM);
  const across = !wrongSide && task.windward && -s * across0 > down ? -s * down : across0;
  const raw = Math.max(-25, Math.min(25, 25 * (across - vLat)));
  let edge = -s * raw > most ? -s * most : raw; // -s: the turn toward her side
  // Speed: hers, and more while she is astern of her place, less while ahead of it.
  // To windward of her he comes off his speed sooner, and drops back faster from an overrun: ahead of his place there
  // he lies across her path, and the wind on the quarter drives him on under the sails still drawing.
  const ease = !task.windward ? EASE : along > 0 ? EASE_WEATHER : EASE_AHEAD;
  let wantKn = h.speed / KNOT + Math.max(-RANGE_UP_KN, Math.min(inWake ? 0 : RANGE_UP_KN, along / ease));
  if (wrongSide && fx > -CROSS_ASTERN) {
    // On the wrong side of her, and not yet astern of where he will cross her wake. He steers two points toward her
    // wake, at the speed that brings him to it `CROSS_ASTERN` astern of her: the further ahead he lies, the slower.
    // If no speed he can hold would do it (too near her side, too far ahead), he holds her course and drops back
    // first: never across her bows, nor into her side.
    const out = Math.abs(fy), T = toRad(CROSS_ANGLE);
    const kn = (h.speed / KNOT) / (Maths.cos(T) + ((CROSS_ASTERN + fx) * Maths.sin(T)) / Math.max(1, out));
    const least = h.speed / KNOT - DROP_BACK_KN;
    const waiting = kn < least || (out < KEEP_OFF && fx > -CLEAR_ASTERN);
    edge = waiting ? (out < KEEP_OFF ? -s * 8 : 0) : s * CROSS_ANGLE; // s: the turn toward her, who lies toward the side he wants
    wantKn = waiting ? least : Math.min(kn, h.speed / KNOT + RANGE_UP_KN);
  }
  steerCourse(crew, norm360(h.heading + edge), env);
  // The sails he spills are chosen for the side he means to lie on. Crossing to it, they turn her toward her wake.
  task.keeper.ladder = task.side === weather ? SPILL_WEATHER : SPILL_LEE;
  // What he wants made good along her course, as speed through the water (the frigate's own drift across it aside).
  // Until he has reported her alongside the sail plan is his to change; after it he only spills and fills.
  // Nor while he crosses her wake: he is slow there by choice, and sail made for it would bring him up with her too fast.
  const mine = cls && task.limits && !task.reported && !wrongSide;
  // (No more than `MOST_DRIFT`: edged in by his most, 25 degrees, the difference is half a knot at her speed. While he is
  // still turning onto her course it is far more, and is no reason to ask more of the sails.)
  const drift = Math.max(-MOST_DRIFT, Math.min(MOST_DRIFT, ship.u - vAlong));
  said.push(...keepSpeed(task.keeper, crew, ship, mine ? cls : null, env, Math.max(0, wantKn * KNOT + drift), dt, mine ? task.limits : null, Math.max(0, h.speed + drift)));
  const close = Math.abs(along) < CLOSE_AT && Math.abs(lat) < CLOSE_GAP && Math.abs(vAlong / KNOT - h.speed / KNOT) < CLOSE_KN;
  // Not while the hands are making or taking in sail: her speed is not yet her own.
  if (close && !task.reported && !crew.sails.plan) {
    task.reported = true;
    task.phase = "alongside";
    return [...said, { type: "Alongside", side: task.side }];
  }
  return said;
}

/** Steer a course, changing the helm order's heading in place so the helmsman's correction carries on. */
export function steerCourse(crew: CrewState, heading: number, env: Env): void {
  // Never into the dead angle: no closer to the wind than close-hauled.
  const twa = norm180(env.wind.dir - heading), close = closestToWind(crew.weatherliness.closeHauledTwa, env);
  const safe = Math.abs(twa) < close ? norm360(env.wind.dir - Math.sign(twa || 1) * close) : heading;
  const o = crew.helm.order;
  if (o.kind === "course") o.heading = safe;
  else setHelmOrder(crew.helm, { kind: "course", heading: safe });
}
