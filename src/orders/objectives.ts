/**
 * What the captain wants, as the first lieutenant keeps it in mind (docs/design/first-lieutenant.md,
 * "Objectives"): a pure function of the world. Today the sources are the Port Admiral's exercises on
 * the working-up board (`admiralty`), the sea trial (its course or station, and its time allowed)
 * and seamanship (the things nobody wants: touching anything, carrying away a spar). The
 * captain's stated purpose and standing orders join later as further sources, without new special
 * cases in the officers.
 *
 * Also here, the arithmetic the first lieutenant does in his head: the next waypoint, the speed she
 * makes good toward it, the best she could make good (from the master's sail table), and from those
 * an estimate of the finishing time.
 */
import * as Maths from "../core/maths.ts";
import { norm180, POINT } from "../core/angles.ts";
import type { Hand } from "../core/marks.ts";
import { KNOT, toKnots } from "../core/units.ts";
import { waypoint } from "../exercise/course.ts";
import type { Exercise } from "../exercise/exercise.ts";
import { trialInHand } from "../exercise/board.ts";
import type { ShipClass } from "../ship/types.ts";
import { TABLE_TWAS, tabledPlan } from "../trials/sail-table.ts";
import { BEAUFORT } from "../weather/beaufort.ts";
import type { World } from "./world.ts";
import { ours } from "./world.ts";
import { bearingTo } from "../core/relative.ts";
import { streamAt } from "../coast/streams.ts";

export type ObjectiveKind = "exercise" | "finish-course" | "keep-station" | "within-time" | "avoid-contact" | "keep-spars";
export type ObjectiveSource = "admiralty" | "trial" | "captain" | "seamanship";
export type ObjectiveState = "on-track" | "at-risk" | "failing" | "done";

export interface Objective {
  kind: ObjectiveKind;
  source: ObjectiveSource;
  state: ObjectiveState;
  /** A few words for the god view. */
  detail: string;
}

export interface Waypoint {
  kind: "line" | "mark" | "gate" | "station";
  /** The object (a mark, a gate's first buoy, a line's first end, the station). */
  id: string;
  name: string;
  x: number;
  y: number;
  /** The side to leave a mark on. */
  side?: Hand;
  /** The course leg (−1 for the start line, the number of legs for the finish line). */
  leg: number;
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

/** Everything the captain wants now: the Port Admiral's exercises on the working-up board, the trial's, then seamanship's. */
export function objectives(world: World): Objective[] {
  const out: Objective[] = [];
  const b = world.board;
  if (b) {
    const inHand = trialInHand(world)?.trial;
    for (const s of b.stations) {
      const done = b.progress.tasks[s.id]?.accomplished || b.results.some((r) => r.trial === s.id && r.accomplished);
      const detail = done ? s.short : `${s.short}: ${inHand === s.id ? "in hand" : "not yet"}`;
      out.push({ kind: "exercise", source: "admiralty", state: done ? "done" : "on-track", detail });
    }
  }
  const ex = world.exercise;
  if (ex) {
    const p = ex.progress;
    const next = nextWaypoint(world);
    const kind: ObjectiveKind = ex.kind === "course" ? "finish-course" : "keep-station";
    out.push({ kind, source: "trial", state: p.finished ? "done" : "on-track", detail: p.finished ? "finished" : next ? `next: ${next.name}` : "" });
    if (ex.limit !== null) {
      const est = estimateFinish(world);
      const state: ObjectiveState = p.finished ? "done" : ex.expired ? "failing" : est !== null && est > ex.limit ? "at-risk" : "on-track";
      out.push({ kind: "within-time", source: "trial", state, detail: `${est === null ? "?" : fmt(est)} of ${fmt(ex.limit)}` });
    }
  }
  const touched = ex ? ex.progress.penalties > 0 : false;
  out.push({ kind: "avoid-contact", source: "seamanship", state: touched ? "failing" : "on-track", detail: touched ? "a mark touched" : "" });
  const lost = Object.values(ours(world).ship.sectionsLost).some(Boolean);
  out.push({ kind: "keep-spars", source: "seamanship", state: lost ? "failing" : "on-track", detail: lost ? "a spar carried away" : "" });
  return out;
}

/** Where she is to go next in the trial, or null if there is no trial or it is done. */
export function nextWaypoint(world: World): Waypoint | null {
  const ex = world.exercise;
  if (!ex || ex.progress.finished) return null;
  if (ex.kind === "board" || ex.kind === "lead") return null; // a quarry or a boat under way is no fixed waypoint
  if (ex.kind === "engage") {
    if (ex.progress.started) return null; // fighting: the enemy is the business, not a waypoint
    const [a, b] = ex.engage.start.map((id) => world.objects.find((o) => o.id === id)!);
    return { kind: "line", id: a!.id, name: "the start line", x: (a!.x + b!.x) / 2, y: (a!.y + b!.y) / 2, leg: -1 };
  }
  if (ex.kind === "mark" && ex.progress.started) return null; // firing: the guns are the business now, not the station
  if (ex.kind === "pilotage") return null; // the berth is the master's way among the shoals to lay, not the first lieutenant's mark
  if (ex.kind === "station" || ex.kind === "mark") {
    const o = world.objects.find((x) => x.id === (ex.kind === "mark" ? ex.mark.target : ex.station.object))!;
    return { kind: "station", id: o.id, name: o.name, x: o.x, y: o.y, leg: 0 };
  }
  const c = ex.course, p = ex.progress;
  if (!p.started) return lineWaypoint(world, ex, -1);
  if (p.leg >= c.legs.length) return lineWaypoint(world, ex, c.legs.length);
  const leg = c.legs[p.leg]!;
  const at = waypoint(c, world.objects, p.leg);
  if (leg.kind === "mark") {
    const o = world.objects.find((x) => x.id === leg.mark)!;
    return { kind: "mark", id: o.id, name: o.name, x: at.x, y: at.y, side: leg.side, leg: p.leg };
  }
  return { kind: "gate", id: leg.ends[0], name: "the gate", x: at.x, y: at.y, leg: p.leg };
}

function lineWaypoint(world: World, ex: Exercise & { kind: "course" }, leg: number): Waypoint {
  const c = ex.course;
  const at = waypoint(c, world.objects, leg);
  const start = leg < 0;
  return { kind: "line", id: (start ? c.start : c.finish)[0], name: start ? "the start line" : "the finish line", x: at.x, y: at.y, leg };
}


/** Her velocity over the ground (m/s): surge along her heading, sway to starboard, and the current. */
function groundVelocity(world: World): { vx: number; vy: number } {
  const { ship } = ours(world), { current } = world;
  const h = (ship.heading * Math.PI) / 180;
  return {
    vx: ship.u * Maths.sin(h) + ship.v * Maths.cos(h) + current.east,
    vy: ship.u * Maths.cos(h) - ship.v * Maths.sin(h) + current.north,
  };
}

/** The speed she is making good toward a bearing now (kn; negative if she is opening the distance). */
export function madeGoodKn(world: World, bearing: number): number {
  const { vx, vy } = groundVelocity(world);
  const b = (bearing * Math.PI) / 180;
  return toKnots(vx * Maths.sin(b) + vy * Maths.cos(b));
}

/**
 * The best speed she could make good toward a bearing in the present mean wind (kn), sailing the
 * best angle to it under the trial's sail (plain sail out of a trial): beating if it lies to
 * windward, tacking downwind if a broad reach is faster than a dead run. From the master's sail
 * table, interpolated between forces and points of sail; null if the table does not cover her.
 */
export function bestMadeGoodKn(world: World, bearing: number): number | null {
  const windKn = toKnots(world.wind.meanSpeed);
  const windDir = world.wind.meanDir + world.wind.veer;
  const off = Math.abs(norm180(bearing - windDir)); // the bearing's angle off the wind
  const preset = world.exercise?.parSail ?? "plain sail";
  const { closeHauledTwa, madeGoodTwa } = ours(world).crew.weatherliness;
  // Her polar: the angle off the wind she makes good at each angle steered, and her speed there.
  const polar: { made: number; speed: number }[] = [];
  for (const twa of TABLE_TWAS) {
    if (twa < closeHauledTwa - 1e-6) continue;
    const speed = tableSpeed(ours(world).cls, preset, windKn, twa);
    if (speed === null) return null;
    // Leeway: close-hauled she makes good madeGoodTwa, not the angle steered; it fades to nothing by a broad reach.
    const leeway = Math.max(0, (madeGoodTwa - closeHauledTwa) * (1 - (twa - closeHauledTwa) / (112.5 - closeHauledTwa)));
    polar.push({ made: twa + leeway, speed });
  }
  if (!polar.length) return null;
  const toward = (a: number) => Math.max(...polar.map((p) => p.speed * Maths.cos(((p.made - a) * Math.PI) / 180)));
  const cos = (deg: number) => Maths.cos((deg * Math.PI) / 180);
  // The angle that makes most good dead downwind: past it, she gybes downwind as she tacks up.
  const down = polar.reduce((b, p) => (-p.speed * cos(p.made) > -b.speed * cos(b.made) ? p : b)).made;
  let best: number;
  // Inside the cone to windward (or to leeward) she sails two boards, one on each tack, and makes
  // good along the bearing the board's speed toward the wind's axis over the cosine of the bearing
  // off that axis. Each formula meets the one outside the cone at its edge, so nothing jumps.
  if (off < madeGoodTwa) best = (toward(madeGoodTwa) * cos(madeGoodTwa)) / cos(off) * beatEfficiency(off, madeGoodTwa);
  else if (off > down && down < 180 - 1e-6) best = (toward(down) * cos(180 - down)) / cos(180 - off);
  else best = toward(off);
  const b = (bearing * Math.PI) / 180;
  const stream = streamAt(world, ours(world).ship);
  return best + toKnots(stream.east * Maths.sin(b) + stream.north * Maths.cos(b));
}

/**
 * To windward she makes good less than her steady speed suggests: each tack loses way, and she
 * tacks often to keep within a lane of the mark. Measured against the master's own beats in the
 * trials (2026-12-03): about 0.6 of the steady figure.
 */
const BEAT_EFFICIENCY = 0.62;
/** The allowance fades from full this far (deg) to windward of the angle she makes good, to none at it: a mark just inside the lay line needs one short board. */
const BEAT_FADE = 22.5;

/**
 * The tacking allowance for a bearing `off` degrees off the wind. It depends only on the bearing,
 * never on which angle of the table sails best, so the estimate changes smoothly as the wind
 * wanders (a jump of 60% at the table's rows was the bug, 2026-12-04).
 */
function beatEfficiency(off: number, madeGoodTwa: number): number {
  const inside = (madeGoodTwa - off) / BEAT_FADE; // 0 at the lay line, 1 a fade to windward of it
  return 1 - (1 - BEAT_EFFICIENCY) * Math.min(1, Math.max(0, inside));
}

/** Her speed (kn) under a plan at a true wind angle, interpolated in the table between forces and angles. */
export function tableSpeed(cls: ShipClass, preset: string, windKn: number, twa: number): number | null {
  const at = (force: number) => {
    const i = Math.min(TABLE_TWAS.length - 2, Math.max(0, Math.floor((twa - TABLE_TWAS[0]!) / (POINT / 2))));
    const a = tabledPlan(cls, preset, force, TABLE_TWAS[i]!), b = tabledPlan(cls, preset, force, TABLE_TWAS[i + 1]!);
    if (!a || !b) return null;
    const f = (twa - TABLE_TWAS[i]!) / (POINT / 2);
    return a[0] + (b[0] - a[0]) * f;
  };
  const top = (force: number) => BEAUFORT[force]!.maxKn;
  if (windKn <= top(1)) {
    const s = at(1);
    return s === null ? null : (s * windKn) / top(1);
  }
  let force = 2;
  while (force < 11 && windKn > top(force)) force++;
  const lo = at(force - 1), hi = at(force);
  if (lo === null || hi === null) return null;
  const f = Math.min(1, (windKn - top(force - 1)) / (top(force) - top(force - 1)));
  return lo + (hi - lo) * f;
}

/**
 * Seconds he allows for rounding a mark: a little for any mark (she is steered wide of it, and
 * weaves through a slalom), and more for each degree she turns there, so a mark rounded to come
 * back the way she went (a wear round, as in the out-and-back) costs nearly four minutes.
 * Calibrated against the master's par runs (2026-12-03).
 */
const ROUNDING_BASE = 45, ROUNDING_PER_DEGREE = 1;

/**
 * The first lieutenant's estimate of the trial's total time (s, penalties included, as par is
 * counted): the time so far, plus the rest of the course leg by leg at the best speed she could make
 * good on each, plus a little for each mark rounded. Null with no trial, once finished, or if the
 * sail table does not cover her.
 */
export function estimateFinish(world: World): number | null {
  const ex = world.exercise;
  if (!ex || ex.progress.finished || ex.kind === "board" || ex.kind === "lead" || ex.kind === "mark" || ex.kind === "engage" || ex.kind === "pilotage") return null; // no estimate for a chase, for following a boat, or for the guns
  const p = ex.progress;
  const elapsed = p.started ? world.t - p.startT! : 0;
  let from = { x: ours(world).ship.x, y: ours(world).ship.y };
  let rest = 0;
  const go = (to: { x: number; y: number }) => {
    const d = Maths.hypot(to.x - from.x, to.y - from.y);
    if (d > 1) {
      const v = bestMadeGoodKn(world, bearingTo(from, to));
      if (v === null || v <= 0.1) return false;
      rest += d / (v * KNOT);
    }
    from = to;
    return true;
  };
  if (ex.kind === "station") {
    const o = world.objects.find((x) => x.id === ex.station.object)!;
    return go(o) ? elapsed + rest + p.penalties : null;
  }
  const c = ex.course;
  if (!ex.progress.started) from = waypoint(c, world.objects, -1); // the clock starts at the line
  for (let i = ex.progress.started ? ex.progress.leg : 0; i <= c.legs.length; i++) {
    const came = { ...from };
    if (!go(waypoint(c, world.objects, i))) return null;
    if (c.legs[i]?.kind === "mark") {
      const turn = norm180(bearingTo(from, waypoint(c, world.objects, i + 1)) - bearingTo(came, from));
      rest += ROUNDING_BASE + Math.abs(turn) * ROUNDING_PER_DEGREE;
    }
  }
  return elapsed + rest + p.penalties;
}
