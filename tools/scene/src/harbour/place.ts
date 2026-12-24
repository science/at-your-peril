/**
 * Where the harbour lies, seen from the inn (T208). The inn's window looks out along `BEARING`; the room's metres are x to the right, y out of
 * the window and z up from the floor. The sea and the ships are drawn in the naval view's way: x east, y up from the water, z south.
 * Everything here is arithmetic: tested in test/scene/harbour.test.ts.
 */
export const BEARING = 255;
/** The water, below the inn's floor (m). */
export const DROP = 33;
/** The window's opening in the wall, and where its glass is (room metres). */
export const WINDOW = { x0: -1.35, x1: 1.05, z0: 0.86, z1: 2.25, y: 2.2 } as const;
/**
 * The edge of the dockyard's quays, by how far right of the window's line (m): how far out the water begins. To the left it runs in toward the
 * town; to the right the wharf with the sheer hulk and the slips stands out into the harbour.
 */
const QUAY: readonly (readonly [number, number])[] = [[-900, 236], [-260, 246], [-60, 256], [-54, 268], [84, 276], [90, 338], [420, 352], [900, 360]];
export function quay(a: number): number {
  for (let i = 1; i < QUAY.length; i++) { const p = QUAY[i - 1]!, q = QUAY[i]!; if (a <= q[0]) return p[1] + ((q[1] - p[1]) * Math.max(0, a - p[0])) / (q[0] - p[0]); }
  return QUAY[QUAY.length - 1]![1];
}
export { QUAY };

const RAD = Math.PI / 180, out = { x: Math.sin(BEARING * RAD), z: -Math.cos(BEARING * RAD) }, right = { x: Math.sin((BEARING + 90) * RAD), z: -Math.cos((BEARING + 90) * RAD) };
export interface Place { x: number; y: number; z: number }
/** A place `a` m to the right of the window's line and `d` m out along it, `up` m above the water. */
export function placed(a: number, d: number, up = 0): Place { return { x: a * right.x + d * out.x, y: up, z: a * right.z + d * out.z }; }
/** The room's own coordinates in the harbour's. */
export function fromRoom(x: number, y: number, z: number): Place { return placed(x, y, z + DROP); }
/** The same turned back: how far right and how far out a place lies. */
export function seenAt(p: { x: number; z: number }): { a: number; d: number } { return { a: p.x * right.x + p.z * right.z, d: p.x * out.x + p.z * out.z }; }
/** The room's axes in the harbour's, by columns (right, out, up), and the room's origin: a 4 by 4 matrix, column by column. */
export const ROOM_TO_HARBOUR: readonly number[] = [right.x, 0, right.z, 0, out.x, 0, out.z, 0, 0, 1, 0, 0, 0, DROP, 0, 1];

/** The same for a room somewhere else: its floor `up` m above the water at a place, its window looking out along `bearing`. */
export function roomAt(at: { a: number; d: number; up: number; bearing: number }): number[] {
  const p = placed(at.a, at.d, at.up), r = at.bearing * RAD;
  return [Math.cos(r), 0, Math.sin(r), 0, Math.sin(r), 0, -Math.cos(r), 0, 0, 1, 0, 0, p.x, p.y, p.z, 1];
}

/** 1 February 1797: the sun goes down over Cornwall in the window before five, and the young moon, four days old, follows her some hours after. */
const LAT = 50.37 * RAD, SUN_DEC = -17.2 * RAD, LATE = 13.7 / 60; // the sun's clock is so many hours behind the mean one on that day
interface Up { bearing: number; altitude: number }
function sky(dec: number, hourAngle: number): Up {
  const alt = Math.asin(Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(hourAngle));
  const az = Math.atan2(-Math.cos(dec) * Math.sin(hourAngle), Math.sin(dec) * Math.cos(LAT) - Math.cos(dec) * Math.cos(hourAngle) * Math.sin(LAT));
  return { bearing: ((az / RAD) + 360) % 360, altitude: alt / RAD };
}
/** Where the sun stands at an hour by the town's clock (deg true, deg up). */
export function sunAt(hour: number): Up { return sky(SUN_DEC, (hour - 12 - LATE) * 15 * RAD); }
/** And the moon, so far behind the sun in the sky's round. */
export function moonAt(hour: number): Up { return sky(4 * RAD, ((hour - 12 - LATE) * 14.5 - 54) * RAD); }
/** A unit vector toward a bearing and altitude, in the harbour's axes. */
export function toward(u: Up): Place { const c = Math.cos(u.altitude * RAD); return { x: Math.sin(u.bearing * RAD) * c, y: Math.sin(u.altitude * RAD), z: -Math.cos(u.bearing * RAD) * c }; }

const step = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** How many of the town's windows and the ships' lanterns are lit, 0 to 1. */
export function lampsLit(hour: number): number { return step(-0.2, -5.5, sunAt(hour).altitude); }
/** How much of a day it is, 0 to 1: by the sun's height, falling through the twilight. */
export function dayOf(hour: number): number { return step(-9, 6, sunAt(hour).altitude); }
