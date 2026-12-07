/**
 * Steering a vessel's course (docs/design/alongside-by-hand.md, A5): "match course with the hoy".
 *
 * The master makes out her course from his sightings of her (`estimate.ts`) and keeps the frigate's
 * helm on it, naming it once she is steady on it. When she alters, his figure comes round with her
 * over the next minute and the helm follows it; once she is steady on a course a point or more from
 * the last he named, he names the new one. It is a helm order and holds no station: at another
 * speed the frigate draws ahead of her or drops astern on a parallel track. The sail stays as it
 * is, unless he is also told to match her speed (`station.ts`), and then the two orders share one
 * reckoning of her.
 *
 * He never steers closer to the wind than she will lie: if her course is closer, he keeps her full
 * and by on that side and says so.
 */
import { norm180, norm360, POINT } from "../core/angles.ts";
import { KNOT } from "../core/units.ts";
import type { Env } from "../sailing/step.ts";
import type { ShipState } from "../ship/types.ts";
import { steerCourse } from "./alongside.ts";
import { createEstimate, observe, type VesselEstimate } from "./estimate.ts";
import type { CrewEvent } from "./events.ts";
import { setHelmOrder } from "./helmsman.ts";
import type { CrewState } from "./master.ts";
import type { StationTarget } from "./station.ts";

export interface CourseTask {
  vessel: string;
  /** The vessel as she is (the world refreshes it each step; he sees her only by his sightings). */
  target: StationTarget;
  est: VesselEstimate;
  t: number;
  /** Her course as he last named it to the captain (deg true); null until his first figure. */
  said: number | null;
  /** Her course when it last moved, and when: she is steady once his figure has stayed by it a while. Null until he has her figure and the helm is on it. */
  anchor: number | null;
  anchorT: number;
  /** Her course lies closer to the wind than the frigate will: said once, until it no longer does. */
  pinched: boolean;
}

const MIN_WAY = 0.75 * KNOT; // under this her course is not to be had from her bearings
const DEADBAND = 2; // deg: his figure wanders by a degree or so; the helm is not chased after it
const WANDER = 3; // deg: her course is steady while his figure stays within this of where it settled
const STEADY_FOR = 20; // s
const WORTH_SAYING = POINT; // an alteration of a point or more is reported

/** Steer her course. The helm holds as it is until he has her figure. */
export function matchCourse(crew: CrewState, vessel: string, target: StationTarget): CourseTask {
  crew.manoeuvre = null;
  crew.task = null;
  crew.route = null;
  const task: CourseTask = { vessel, target, est: createEstimate(), t: 0, said: null, anchor: null, anchorT: 0, pinched: false };
  crew.herCourse = task;
  return task;
}

/** One step of steering her course. */
export function stepMatchCourse(crew: CrewState, task: CourseTask, ship: ShipState, env: Env, dt: number): CrewEvent[] {
  task.t += dt;
  // Matching her speed too, the master has one reckoning of her: the station's, which it has already brought up to date.
  const st = crew.station;
  if (st && st.vessel === task.vessel) { task.est = st.est; task.t = st.t; }
  else observe(task.est, task.t, ship, task.target);
  const est = task.est;
  if (!est.ready || est.speed! < MIN_WAY) return [];
  const her = est.course!;
  if (task.anchor === null || Math.abs(norm180(her - task.anchor)) > WANDER) { task.anchor = her; task.anchorT = task.t; }
  const events: CrewEvent[] = [];
  // Closer to the wind than she will lie (and, once it is, until her course is clear of it by a couple of degrees):
  // full and by on that side, the helmsman steering by the wind as it shifts.
  const close = crew.weatherliness.closeHauledTwa, twa = norm180(env.wind.dir - her);
  const pinched = Math.abs(twa) < close + (task.pinched ? 2 : -1);
  const helm = crew.helm.order;
  if (pinched) {
    const by = (twa >= 0 ? 1 : -1) * close;
    if (helm.kind !== "wind" || helm.twa !== by) setHelmOrder(crew.helm, { kind: "wind", twa: by });
    if (!task.pinched) events.push({ type: "CourseBeyond", course: Math.round(her), steering: Math.round(norm360(env.wind.dir - by)) });
    task.said ??= her;
  } else if (helm.kind !== "course" || Math.abs(norm180(her - helm.heading)) >= DEADBAND) steerCourse(crew, Math.round(her), env);
  task.pinched = pinched;
  // He names her course once she is steady on it (the helm is after her already), and again when she has altered.
  if (pinched || task.t - task.anchorT < STEADY_FOR) return events;
  if (task.said === null) {
    events.push({ type: "CourseMatched", course: Math.round(her), first: true });
    task.said = her;
  } else if (Math.abs(norm180(her - task.said)) >= WORTH_SAYING) {
    const off = (course: number) => Math.abs(norm180(env.wind.dir - course));
    events.push({ type: "CourseMatched", course: Math.round(her), first: false, change: off(her) < off(task.said) ? "up" : "away" });
    task.said = her;
  }
  return events;
}
