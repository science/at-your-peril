/**
 * She is coming up from astern, and the master lets her come (src/orders/let-her-up.ts says when, and sets what he steers and holds each step): the work he was
 * ordered to, a station on her or laying her aboard, waits till she is nearly abreast.
 */
import type { Env } from "../sailing/step.ts";
import { KNOT } from "../core/units.ts";
import type { ShipClass, ShipState } from "../ship/types.ts";
import { steerCourse } from "./alongside.ts";
import type { CrewEvent } from "./events.ts";
import type { CrewState } from "./master.ts";
import { keepSpeed, type KeepLimits, type SpeedKeeper } from "./speed-keeper.ts";

/** Which side of her track we lie on (1, her starboard side), what he steers (deg) and the speed he holds (kn); and how she has been heading (deg). */
export interface HerUp { side: number; heading: number; kn: number; head: number }

/** One step of it: her course, on our side of her track, and sail eased. The sail the captain has ordered is left alone (`captains`). */
export function stepHerUp(crew: CrewState, task: { herUp?: HerUp; keeper: SpeedKeeper; limits: KeepLimits | null; captains?: boolean }, ship: ShipState, cls: ShipClass, env: Env, dt: number): CrewEvent[] {
  steerCourse(crew, task.herUp!.heading, env);
  return task.captains || !task.limits ? [] : keepSpeed(task.keeper, crew, ship, cls, env, task.herUp!.kn * KNOT, dt, task.limits);
}
