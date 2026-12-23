/** How his head and the lantern move. Pure sums, tested; main.ts gives them the time and the pointer. */

export interface Gaze { yaw: number; pitch: number; fov: number }
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const ease = (t: number) => { const x = clamp(t, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); };

/** The upright angle of view that shows no more than a picture has, whatever the window's shape: `up` and `across` are what it has (degrees). */
export function fitted(up: number, across: number, aspect: number): number {
  const byAcross = (2 * Math.atan(Math.tan((across * Math.PI) / 360) / aspect) * 180) / Math.PI;
  return Math.min(up, byAcross);
}

/** How far he may turn, so that the corners of the window stay on the picture: a band of the sphere in degrees. */
export function held(g: Gaze, aspect: number, band: readonly [number, number, number, number]): Gaze {
  const v = g.fov / 2, h = (Math.atan(Math.tan((v * Math.PI) / 180) * aspect) * 180) / Math.PI;
  const pitch = clamp(g.pitch, band[2] + v + 1, band[3] - v - 1);
  // A corner lies further round the sphere than the middle of an edge, the more so the further the head is bent.
  const c = Math.cos((Math.min(80, Math.abs(pitch) + v) * Math.PI) / 180), wide = (Math.atan(Math.tan((h * Math.PI) / 180) / Math.max(0.35, c / Math.cos((v * Math.PI) / 180))) * 180) / Math.PI;
  const most = Math.max(0, band[1] - Math.min(band[1], wide) - 1);
  return { yaw: clamp(g.yaw, -most, most), pitch, fov: g.fov };
}

/**
 * The picture that shows a view of the room as it is that day (tools/scene/blender/all.sh makes them). "Costly" and "clean" are the days they were first made
 * for: with the ball's hole, and without. The ensign and the sword are seen only in the wide view, and only in the evening.
 */
export function pictureOf(view: string, room: { day: boolean; hole: boolean; ensign: boolean }): string {
  const wide = view === "wide";
  return `${room.day ? "morning" : "evening"}-${wide ? "" : `${view}-`}${room.hole ? "costly" : "clean"}${wide && !room.day && !room.ensign ? "-none" : ""}`;
}

/** Her roll (radians), a long slow one after a gale: two swells that come in and out of step. */
export const roll = (t: number) => 0.030 * Math.sin((2 * Math.PI * t) / 7.3) + 0.014 * Math.sin((2 * Math.PI * t) / 5.1 + 1.3);

/** What hangs follows the roll, a little late and a little over. */
export const plumb = (t: number) => 1.18 * roll(t - 0.35) + 0.006 * Math.sin((2 * Math.PI * t) / 1.02) * Math.sin(t * 0.23);

/** A candle's strength about 1: steady, breathing, now and then caught by a draught. Never more than three changes of light a second that could be called a flash. */
export function flicker(t: number, seed = 0): number {
  const s = (a: number, b: number) => Math.sin(t * a + b + seed);
  const draught = Math.max(0, s(0.31, 0.4) * s(0.173, 2.1) - 0.45) * 1.8;
  return 1 + 0.018 * s(2.1, 0) + 0.014 * s(3.7, 1.9) + 0.010 * s(6.3, 4.2) - draught * (0.10 + 0.06 * s(9.1, 0.7));
}
