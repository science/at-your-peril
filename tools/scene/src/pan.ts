/**
 * How a painting is looked at (docs/design/the-stills.md): a window on it, which goes slowly from one place to another, or where the player's hand draws it.
 * Pure sums, tested (test/scene/pan.test.ts); stills.ts draws them.
 */
/** The place in the picture (0 to 1 across and down) that is at the middle of what can be seen of it, and how near it is: at 1 it just fills the window. */
export interface View { x: number; y: number; z: number }
export interface Move { from: View; to: View; seconds: number; /** It sets off from rest, and not under way. */ soft?: boolean }
/** The window, and how much of its breadth, at the right, is dark behind the words. */
export interface Screen { w: number; h: number; covered: number }
/** What part of the picture the window has, in breadths and heights of the picture. */
export interface Frame { left: number; top: number; w: number; h: number }

/** The least that a move may be, in pixels a second at its quickest corner: slower, and it looks like a fault and not like a move. */
export const SLOWEST = 6;
const clamp = (x: number, a: number, b: number) => (b < a ? (a + b) / 2 : Math.min(b, Math.max(a, x)));

const size = (z: number, picture: number, s: Screen) => { const r = s.w / s.h; return r > picture ? { w: 1 / z, h: picture / r / z } : { w: r / picture / z, h: 1 / z }; };
export function frameOn(v: View, picture: number, s: Screen): Frame {
  const { w, h } = size(v.z, picture, s); return { left: v.x - (w * (1 - s.covered)) / 2, top: v.y - h / 2, w, h };
}
/** The nearest view to this one that shows nothing past the picture's edges, but behind the words. */
export function held(v: View, picture: number, s: Screen): View {
  const { w, h } = size(v.z, picture, s), half = (w * (1 - s.covered)) / 2; return { x: clamp(v.x, half, 1 - half), y: clamp(v.y, h / 2, 1 - h / 2), z: v.z };
}
/** The view that has all of one thing in the clear part of the window, as near as it can be had: left, top, right, bottom. No nearer than the whole painting, if the window is too low for it. */
export function fitting(box: readonly [number, number, number, number], picture: number, s: Screen): View {
  const one = size(1, picture, s), z = Math.max(1, Math.min((one.w * (1 - s.covered)) / (box[2] - box[0]), one.h / (box[3] - box[1]))); return held({ x: (box[0] + box[2]) / 2, y: (box[1] + box[3]) / 2, z }, picture, s);
}
export function inPicture(v: View, picture: number, s: Screen, x: number, y: number): { x: number; y: number } { const f = frameOn(v, picture, s); return { x: f.left + (x / s.w) * f.w, y: f.top + (y / s.h) * f.h }; }
export function inWindow(v: View, picture: number, s: Screen, x: number, y: number): { x: number; y: number } { const f = frameOn(v, picture, s); return { x: ((x - f.left) / f.w) * s.w, y: ((y - f.top) / f.h) * s.h }; }

/** Where a move has come to after so long: under way already when it comes up, and coming gently to rest. */
export function along(m: Move, t: number): View {
  const u = clamp(t / m.seconds, 0, 1), k = m.soft ? u * u * (3 - 2 * u) : Math.sin((u * Math.PI) / 2); if (u === 0) return { ...m.from };
  // The size goes by like steps of nearness, and the middle with the breadth of what is seen, so that nothing seems to swing.
  const a = 1 / m.from.z, b = 1 / m.to.z, w = a + (b - a) * k; return { x: m.from.x + (m.to.x - m.from.x) * k, y: m.from.y + (m.to.y - m.from.y) * k, z: 1 / w };
}
