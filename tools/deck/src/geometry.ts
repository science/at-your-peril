/**
 * The deck page's pure geometry (docs/design/the-captains-view.md, "The page"). No Three.js here,
 * so it is unit tested (test/deck/geometry.test.ts).
 *
 * The scene's axes: x east, y up, z south (so north is −z), in metres, with the captain's own ship
 * at the origin. A ship's body axes, as `src/ship/shape.ts` gives her: x forward, y to starboard,
 * z up.
 */
import { curvatureDrop } from "../../../src/core/horizon.ts";

export type P3 = [number, number, number];
const RAD = Math.PI / 180;

/** A thing `dx` m east and `dy` m north of the ship, in the scene: lowered by the curve of the sea, as the rule of sight reckons it. */
export function offsetToScene(dx: number, dy: number): P3 {
  return [dx, -curvatureDrop(Math.hypot(dx, dy)), -dy];
}

/** The turn about the scene's vertical that brings a ship's bow from east to her heading (rad). */
export function yawOf(heading: number): number {
  return (90 - heading) * RAD;
}

/** A body point (x forward, y starboard, z up) of a ship turned by `yaw`, in the scene's axes (no heel). */
export function bodyToScene(bx: number, by: number, bz: number, yaw: number): P3 {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  // Three's turn about y: x → (cos, 0, −sin), z → (sin, 0, cos); body forward is the local x, starboard the local z.
  return [bx * c + by * s, bz, -bx * s + by * c];
}

/** A square sail's points (given square across, brace 90°) swung about its mast at `pivot` to `brace` (deg). */
export function swingSquare(points: readonly P3[], pivot: number, brace: number): P3[] {
  const c = Math.cos(brace * RAD), s = Math.sin(brace * RAD);
  return points.map(([x, y, z]) => [pivot + (x - pivot) + y * c, y * s, z]);
}

/** A fore-and-aft sail's points (given in the centreline, brace 0°) swung about its tack (its first point) to `brace` (deg): + sheets it to larboard. */
export function swingForeAft(points: readonly P3[], brace: number): P3[] {
  const x0 = points[0]![0], c = Math.cos(brace * RAD), s = Math.sin(brace * RAD);
  return points.map(([x, , z]) => [x0 + (x - x0) * c, (x - x0) * s, z]);
}

/** A sail with `reef` reefs taken in: its head brought down, a sixth of its height a reef (estimate). */
export function reefSail(points: readonly P3[], reef: number): P3[] {
  if (reef <= 0) return points.map((p) => [...p] as P3);
  const zs = points.map((p) => p[2]), lo = Math.min(...zs), hi = Math.max(...zs);
  const k = Math.max(0.25, 1 - reef / 6);
  return points.map(([x, y, z]) => [x, y, lo + (z - lo) * k]);
}

/** The part of a plan outline (x, y) between `xMin` and `xMax` (Sutherland–Hodgman against two vertical lines). */
export function clipOutline(outline: readonly [number, number][], xMin: number, xMax: number): [number, number][] {
  const clip = (pts: [number, number][], keep: (x: number) => boolean, edge: number): [number, number][] => {
    const out: [number, number][] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i]!, b = pts[(i + 1) % pts.length]!;
      const ina = keep(a[0]), inb = keep(b[0]);
      if (ina) out.push(a);
      if (ina !== inb) {
        const t = (edge - a[0]) / (b[0] - a[0]);
        out.push([edge, a[1] + t * (b[1] - a[1])]);
      }
    }
    return out;
  };
  let pts = outline.map((p) => [p[0], p[1]] as [number, number]);
  if (Number.isFinite(xMax)) pts = clip(pts, (x) => x <= xMax, xMax);
  if (Number.isFinite(xMin)) pts = clip(pts, (x) => x >= xMin, xMin);
  return pts;
}

/** The density of Three's squared-exponential fog that leaves 2% of contrast at `visible` metres (Koschmieder's threshold, as the rule of sight uses). */
export function fogDensity(visible: number): number {
  return Math.sqrt(Math.log(50)) / Math.max(1, visible);
}

/** An angle (deg) a share `s` of the short way from `a` to `b`. */
export function lerpAngle(a: number, b: number, s: number): number {
  const d = ((((b - a) % 360) + 540) % 360) - 180;
  return (((a + d * s) % 360) + 360) % 360;
}

/** A thing's bearing off the bow (deg, + to starboard, −180 to 180) from its offset east and north and the ship's heading. */
export function relativeBearing(dx: number, dy: number, heading: number): number {
  const true_ = Math.atan2(dx, dy) / RAD;
  return ((((true_ - heading) % 360) + 540) % 360) - 180;
}

/** A true bearing (deg, 0 to 360) of an offset east and north. */
export function trueBearing(dx: number, dy: number): number {
  return ((Math.atan2(dx, dy) / RAD) + 360) % 360;
}

/** How far one sees on `bearing` (deg true), blended between the frame's evenly spaced bearings from north (`seeTo`). */
export function wallRadius(seeTo: readonly number[], bearing: number): number {
  const n = seeTo.length, step = 360 / n, b = ((bearing % 360) + 360) % 360;
  const i = Math.floor(b / step), s = b / step - i;
  return seeTo[i % n]! * (1 - s) + seeTo[(i + 1) % n]! * s;
}
