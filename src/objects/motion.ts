/**
 * The motion of a vessel among the sea objects (docs/design/the-hoy.md). The dockyard hoy is not
 * sailed by the physics, as the ship is: she is moved along her course at her speed. Slipping her
 * mooring, she lies where she is while her people make sail, then bears away onto her course and
 * gathers way over two or three minutes. A vessel given an angle to the wind keeps it as the wind
 * shifts (the user's rule: the hoy stands in for a larger ship, and the chase must always be
 * winnable). Nothing here draws from the random stream.
 */
import * as Maths from "../core/maths.ts";
import type { SeaObject } from "./objects.ts";

const TURN_RATE = 3; // deg/s: bearing away from head to wind onto her course
const MAKE_SAIL = 45; // s: slipped, she lies where she is while her people make sail
const GATHER = 150; // s: then from rest to her speed (research: moving within a minute, 2 to 3 minutes more to her speed)

const norm180 = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

/** She slips her mooring and stands away on `course` (deg true) at `speed` (m/s); with `offWind`, at that angle to the wind, however it shifts. */
export function slip(o: SeaObject, course: number, speed: number, offWind?: number): void {
  if (!o.motion) throw new Error(`${o.id} cannot get under way`);
  o.moored = false;
  o.motion = { state: "under way", course, speed: o.motion.speed, target: speed, wait: o.motion.speed > 0 ? 0 : MAKE_SAIL };
  if (offWind !== undefined) o.motion.offWind = offWind;
}

/** A vessel met already under way: on `course` at `speed` (m/s) from the start. */
export function underWay(o: SeaObject, course: number, speed: number): void {
  if (!o.motion) throw new Error(`${o.id} cannot get under way`);
  o.moored = false;
  o.heading = course;
  o.motion = { state: "under way", course, speed, target: speed, wait: 0 };
}

/** Lashed alongside the ship: from now the world moves her with it. */
export function lashTo(o: SeaObject): void {
  if (!o.motion) return;
  o.motion = { ...o.motion, state: "lashed", speed: 0 };
}

/** Let go: she lies to where she is, with her sheets let fly. */
export function letGo(o: SeaObject): void {
  if (!o.motion) return;
  o.motion = { ...o.motion, state: "lying to", speed: 0, target: 0 };
}

/** Her velocity over the ground without the current (m/s, east and north). */
export function velocityOf(o: Pick<SeaObject, "heading" | "motion">): { east: number; north: number } {
  const m = o.motion;
  if (!m || m.state !== "under way") return { east: 0, north: 0 };
  const h = (o.heading * Math.PI) / 180;
  return { east: m.speed * Maths.sin(h), north: m.speed * Maths.cos(h) };
}

/** One step: under way she turns toward her course (her angle off the wind blowing from `windFrom`, if she keeps one), gathers way, and is carried by the current. */
export function stepMotion(o: SeaObject, dt: number, current: { east: number; north: number }, windFrom?: number): void {
  const m = o.motion;
  if (!m || m.state !== "under way") return;
  if (m.offWind !== undefined && windFrom !== undefined) m.course = (((windFrom + m.offWind) % 360) + 360) % 360;
  if (m.wait && m.wait > 0) { m.wait = Math.max(0, m.wait - dt); return; }
  const turn = norm180(m.course - o.heading);
  o.heading = (o.heading + Math.sign(turn) * Math.min(Math.abs(turn), TURN_RATE * dt) + 360) % 360;
  const step = (m.target / GATHER) * dt;
  m.speed = m.speed < m.target ? Math.min(m.target, m.speed + step) : Math.max(m.target, m.speed - step);
  const v = velocityOf(o);
  o.x += (v.east + current.east) * dt;
  o.y += (v.north + current.north) * dt;
}
