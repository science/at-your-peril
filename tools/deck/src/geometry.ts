/**
 * The deck page's pure geometry (docs/design/the-captains-view.md, "The page"). No Three.js here,
 * so it is unit tested (test/deck/geometry.test.ts).
 *
 * The scene's axes: x east, y up, z south (so north is −z), in metres, with the captain's own ship
 * at the origin. A ship's body axes, as `src/ship/shape.ts` gives her: x forward, y to starboard,
 * z up.
 */
import { curvatureDrop, HORIZON_K } from "../../../src/core/horizon.ts";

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

/**
 * How far below level the sea's horizon lies from an eye `eye` metres above her waterline (deg).
 * The picture lowers the sea by `curvatureDrop`, so the line of sight that grazes it touches at the
 * rule of sight's horizon distance, K√h, and dips 2√h / K below level: about a twentieth of a degree
 * from the quarterdeck.
 */
export function horizonDip(eye: number): number {
  return ((2 * Math.sqrt(Math.max(0, eye))) / HORIZON_K) / RAD;
}

/** Where the captain looks (deg): `yaw` from the bow, to starboard; `pitch` above level; the eye's own pitch kept while the glass is up. */
export interface Gaze { yaw: number; pitch: number; glass: boolean; eyePitch: number }

/** The glass raised: on the bearing the eye was looking, level on the horizon from an eye `eye` m up; the eye's pitch kept for lowering it. */
export function raiseGlass<G extends Gaze>(g: G, eye: number): G {
  return { ...g, glass: true, eyePitch: g.pitch, pitch: -horizonDip(eye) };
}


/**
 * Where the glass will centre when raised (Tab), on the picture now (px from the top left), or null
 * when that is out of the picture: the bearing the eye looks along, level on the horizon, as
 * `raiseGlass` raises it. The picture has no roll, so it lies on the picture's middle line, above or
 * below the centre by the eye's pitch. `fov` is the picture's height in degrees.
 */
export function glassAim<G extends Gaze>(g: G, eye: number, fov: number, w: number, h: number): { x: number; y: number } | null {
  const off = (raiseGlass(g, eye).pitch - g.pitch) * RAD;
  if (Math.abs(off) >= Math.PI / 2) return null;
  const y = h / 2 - (h / 2) * (Math.tan(off) / Math.tan((fov * RAD) / 2));
  return y < 0 || y > h ? null : { x: w / 2, y };
}

/** The glass lowered: the eye back where it was looking above or below level, on the bearing the glass was last turned to. */
export function lowerGlass<G extends Gaze>(g: G): G {
  return { ...g, glass: false, pitch: g.eyePitch };
}

/**
 * The pitch steadied (T4, the user 2026-12-11): the deck view pitches her under the captain's eye as
 * the game pitches her; a setting shows it whole, eased to a third, or not at all. Only the picture
 * changes: her pitch in the game is the same.
 */
export type PitchSetting = "full" | "eased" | "steady";
const PITCH_SHARE: Record<PitchSetting, number> = { full: 1, eased: 1 / 3, steady: 0 };
const PITCH_NEXT: Record<PitchSetting, PitchSetting> = { full: "eased", eased: "steady", steady: "full" };

/** Her pitch as the deck view shows it under the setting (degrees). */
export function pitchShown(pitch: number, setting: PitchSetting): number {
  return pitch * PITCH_SHARE[setting];
}

/** The setting after this one, round the three in turn. */
export function nextPitchSetting(setting: PitchSetting): PitchSetting {
  return PITCH_NEXT[setting];
}

/**
 * The glass held steady (the user, 2026-12-10): with the left button held, the captain braces and
 * steadies the glass. Its sway settles to a small share over `settle` seconds and stays there while
 * the effort lasts (`hold` seconds of holding in all), then the arms tire and it sways as before
 * over `tire` seconds, though the button is still held. Effort comes back with rest, `recover`
 * seconds of it for each second at rest, so a quick press and press again does not reset it.
 */
export const STEADY = { settle: 2, hold: 10, tire: 2, least: 0.15, recover: 2 };

/** How long the button has been held this time (0: not held), and the effort spent, less what rest has given back (s). */
export interface Steadying { heldFor: number; effort: number }

/** The steadying `dt` seconds on, the button held or not. */
export function steadyStep(s: Steadying, held: boolean, dt: number): Steadying {
  return held ? { heldFor: s.heldFor + dt, effort: s.effort + dt } : { heldFor: 0, effort: Math.max(0, s.effort - STEADY.recover * dt) };
}

/** What the glass's sway is multiplied by: 1 swaying freely, `STEADY.least` held steady. */
export function swayFactor(s: Steadying): number {
  if (s.heldFor <= 0) return 1;
  const smooth = (x: number) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };
  const settling = 1 - (1 - STEADY.least) * smooth(s.heldFor / STEADY.settle);
  const tiring = STEADY.least + (1 - STEADY.least) * smooth((s.effort - STEADY.hold) / STEADY.tire);
  return Math.max(settling, tiring);
}

/**
 * A ship's waterline plan made smooth (Catmull–Rom through its points), `per` points between each
 * pair, its transom kept straight: the plan as `hullOutline` gives it, the bow first, the starboard
 * side to the transom, then the larboard side back to the bow.
 */
export function smoothOutline(outline: readonly (readonly [number, number])[], per: number): [number, number][] {
  const n = outline.length, half = Math.floor(n / 2);
  // The starboard side runs from the bow (0) to the transom's starboard corner (half); the larboard from there round to the bow.
  const side = (pts: readonly (readonly [number, number])[]): [number, number][] => {
    const out: [number, number][] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)]!, p1 = pts[i]!, p2 = pts[i + 1]!, p3 = pts[Math.min(pts.length - 1, i + 2)]!;
      for (let k = 0; k < per; k++) {
        const t = k / per, t2 = t * t, t3 = t2 * t;
        const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
      }
    }
    out.push([pts.at(-1)![0], pts.at(-1)![1]]);
    return out;
  };
  const stbd = side(outline.slice(0, half + 1));
  const larb = side([...outline.slice(half + 1), outline[0]!].map((p) => p));
  // The larboard side from the transom's larboard corner round to the bow, the bow not repeated.
  return [...stbd, ...larb.slice(0, -1)];
}

/** A sail as the captain's frame gives it (`OwnSail`): what the page needs of it. */
export interface SailSeen { stage: "furled" | "gear" | "set" | "flying"; reef: number; lost: boolean; split: boolean; flogging: boolean }

/**
 * How a sail looks: set (or flying) shows its cloth, in its gear a fold under its yard, furled
 * nothing but the roll on the yard. A split sail hangs from its yard in rags, flogging, whatever
 * its stage; a sail lost is gone.
 */
export function sailLook(s: SailSeen): { shown: boolean; reef: number; gear: boolean; flogging: boolean; torn: boolean } {
  if (s.lost) return { shown: false, reef: 0, gear: false, flogging: false, torn: false };
  if (s.split) return { shown: false, reef: 0, gear: false, flogging: true, torn: true };
  return { shown: s.stage === "set" || s.stage === "flying", reef: s.reef, gear: s.stage === "gear", flogging: s.flogging, torn: false };
}

