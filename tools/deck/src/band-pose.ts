/**
 * How a man in a fight on deck holds himself in the plain view (docs/design/boarding-while-fighting.md, B9): from what he is about (melee.ts), where his trunk, his
 * legs, his arms and his weapon are. He is made of straight pieces, as the plain view's people are. Three's axes: x forward, y up, z to starboard. Pure
 * (test/deck/band.test.ts).
 */
import { Matrix4, Quaternion, Vector3 } from "three";
import type { Fighter } from "./melee.ts";

/** His hips above the deck, the length of a leg and an arm, and where his shoulders are from his hips (m). */
export const HIP = 0.86, LEG = 0.86, ARM = 0.6, SHOULDER = { y: 0.55, z: 0.23 };
/** How far each weapon reaches along its length, behind the hand and before it (m). */
export const WEAPONS = { cutlass: { from: -0.1, to: 0.72 }, pike: { from: -0.75, to: 1.45 }, musket: { from: -0.4, to: 1.45 }, pistol: { from: -0.06, to: 0.3 }, handspike: { from: -0.35, to: 1.15 }, axe: { from: -0.12, to: 0.68 } } as const;

export interface Limbs { trunk: Matrix4; legs: [Matrix4, Matrix4]; arms: [Matrix4, Matrix4]; weapon: Matrix4 | null }
type V = [number, number, number];
const v = (p: V) => new Vector3(...p), DOWN = new Vector3(0, -1, 0), AHEAD = new Vector3(1, 0, 0), Z = new Vector3(0, 0, 1), Y = new Vector3(0, 1, 0), ONE = new Vector3(1, 1, 1);
const mix = (a: V, b: V, k: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** What he does with himself, in his own axes: his hips' height, how far he leans and has stepped forward, his legs' swing (rad), which way his arms point, and his weapon. */
export interface Hold { hip: number; lean: number; on: number; legs: [number, number]; arms: [V, V]; weapon: V; /** Both hands are on it. */ both?: boolean }

export function hold(f: Fighter, wall: number): Hold {
  const s = f.seed, t = wall + s * 50, long = f.arms === "musket" || f.arms === "pike" || f.arms === "handspike", idle = 0.03 * Math.sin(t * 0.9), hang: [V, V] = [[0.08 + idle, -1, -0.12], [0.08 - idle, -1, 0.12]];
  const carry: V = f.arms === "cutlass" ? [0.75, -0.25, 0.1] : f.arms === "pistol" ? [0.6, 0.5, 0] : [0.12, 1, 0.05];
  switch (f.act) {
    case "run": { const p = (f.gone / 1.45) * Math.PI * 2 + s * 6, w = Math.min(1, f.speed / 2) * 0.55 * Math.sin(p); return { hip: HIP * Math.cos(w) + 0.01, lean: 0.06 + 0.05 * f.speed, on: 0, legs: [w, -w], arms: [[0.15 - w, -0.9, -0.15], long ? [0.45, -0.55, 0.1] : [0.35 + w * 0.6, -0.75, 0.15]], weapon: long ? [0.35, 0.9, 0] : f.arms === "none" ? carry : [0.6, 0.75, 0.1] }; }
    case "gun": { const k = 0.5 + 0.5 * Math.sin(t * 1.7), on = s < 0.5; return { hip: 0.8, lean: on ? 0.42 - 0.2 * k : 0.1, on: on ? 0.1 - 0.16 * k : 0, legs: [0.36, -0.36], arms: on ? [[0.8, -0.45 + 0.2 * k, -0.05], [0.8, -0.45 + 0.2 * k, 0.05]] : [[0.3, -0.8, -0.3], [0.45, -0.7, 0.2]], weapon: carry }; }
    case "guard": { const w = 0.05 * Math.sin(t * 2.3); return { hip: 0.83, lean: 0.1, on: 0, legs: [0.26, -0.26], arms: long ? [[0.85, -0.25, 0.25], [0.45, -0.65, 0.15]] : [[0.4, -0.65, -0.45], [0.75, 0.12 + w, 0.2]], weapon: long ? [0.9, 0.36 + w, 0.05] : [0.5, 0.85, 0.1], both: long }; }
    case "fight": {
      const up = smooth(0, 0.42, f.beat) * (1 - smooth(0.5, 0.64, f.beat)), blow = smooth(0.5, 0.64, f.beat) * (1 - smooth(0.78, 1, f.beat));
      if (f.arms === "pike" || f.arms === "musket") return { hip: 0.82 - 0.03 * blow, lean: 0.12 + 0.18 * blow, on: 0.26 * blow - 0.08 * up, legs: [0.3 + 0.14 * blow, -0.3 - 0.1 * blow], arms: [mix([0.7, -0.35, 0.3], [0.98, 0.05, 0.2], blow), mix([0.15, -0.8, 0.2], [0.8, -0.2, 0.1], blow)], weapon: [0.97, 0.16 - 0.1 * blow, 0.03], both: true };
      const high = f.arms === "handspike"; return { hip: 0.82 - 0.04 * blow, lean: 0.06 - 0.12 * up + 0.3 * blow, on: 0.2 * blow, legs: [0.28 + 0.14 * blow, -0.28 - 0.1 * blow], arms: [high ? mix(mix([0.7, 0, 0.3], [0.2, 0.95, 0.3], up), [0.9, -0.15, 0.25], blow) : [0.3 - 0.3 * blow, -0.55, -0.6], mix(mix([0.75, 0.1, 0.2], [-0.15, 0.95, 0.25], up), [0.92, -0.12, -0.15], blow)], weapon: mix(mix([0.5, 0.85, 0.1], [-0.55, 0.8, 0.1], up), [0.95, high ? 0.05 : -0.12, -0.25], blow) };
    }
    case "aloft": case "aim": return { hip: 0.84, lean: 0.03, on: 0, legs: [0.2, -0.2], arms: f.arms === "pistol" ? [[0.1, -0.9, -0.2], [0.98, 0.12, 0]] : [[0.96, 0.25, 0.36], [0.42, 0.06, -0.06]], weapon: [1, 0.0, -0.02], both: f.arms === "musket" };
    case "load": { const k = 0.5 + 0.5 * Math.sin(t * 4); return { hip: HIP, lean: 0.05, on: 0, legs: [0.12, -0.12], arms: [[0.55, -0.6, 0.2], [0.55, 0.1 + 0.5 * k, -0.2]], weapon: [0.08, 1, -0.03] }; }
    case "kneel": return { hip: 0.5, lean: 0.25, on: 0, legs: [0.95, -0.95], arms: [[0.6, -0.5, -0.1], [0.5, -0.3, 0.2]], weapon: [0.5, 0.85, 0] };
    case "yield": return { hip: HIP, lean: 0.12, on: 0, legs: [0.06, -0.06], arms: [[0.4, -0.7, -0.5], [0.4, -0.7, 0.5]], weapon: carry };
    case "sit": return { hip: 0.17, lean: 0.12, on: 0, legs: [1.42, 1.5], arms: [[0.75, -0.42, -0.12], [0.75, -0.42, 0.12]], weapon: carry };
    case "haul": { const k = Math.sin(f.beat * Math.PI * 2); return { hip: 0.8, lean: -0.1 + 0.25 * k, on: 0.08 * k, legs: [0.36, -0.36], arms: [[0.9, -0.1 - 0.2 * k, 0.1], [0.85, -0.3 + 0.2 * k, -0.1]], weapon: carry }; }
    case "axe": { const up = smooth(0, 0.45, f.beat) * (1 - smooth(0.55, 0.7, f.beat)); return { hip: 0.8, lean: 0.38 - 0.4 * up, on: 0, legs: [0.36, -0.36], arms: [mix([0.8, -0.4, 0.28], [0.1, 1, 0.25], up), mix([0.85, -0.35, -0.1], [0, 1, -0.05], up)], weapon: mix([0.9, -0.15, 0], [-0.5, 0.85, 0], up) }; }
    case "over": return { hip: 0.62, lean: 0.3, on: 0, legs: [0.75, -0.75], arms: [[0.6, -0.4, -0.55], [0.65, 0.35, 0.4]], weapon: long ? [0.7, 0.7, 0] : [0.4, 0.9, 0.2] };
    case "climb": { const k = Math.sin(f.gone * 6 + s * 9); return { hip: 0.72, lean: 0.12, on: 0, legs: [0.55 + 0.25 * k, 0.5 - 0.25 * k], arms: [[0.5, 0.85 + 0.12 * k, -0.15], [0.5, 0.85 - 0.12 * k, 0.15]], weapon: [-0.1, 1, 0] }; }
    // Two men with a hurt one between them, their arms down to him and short steps; one who has another by the waist; and the hurt man, carried on his back or limping along with an arm over his mate's shoulders.
    case "bear": { const w = Math.min(1, f.speed / 1) * 0.28 * Math.sin((f.gone / 0.9) * Math.PI * 2 + s * 6); return { hip: 0.84, lean: 0.3, on: 0, legs: [0.12 + w, 0.12 - w], arms: [[0.38, -0.92, 0.06], [0.38, -0.92, -0.06]], weapon: carry }; }
    case "lend": { const w = Math.min(1, f.speed / 1) * 0.32 * Math.sin((f.gone / 1.1) * Math.PI * 2 + s * 6); return { hip: HIP * Math.cos(w) - 0.01, lean: 0.1, on: 0, legs: [w, -w], arms: [[-0.05, -0.25, -0.95], [0.2 - w, -0.95, 0.12]], weapon: carry }; }
    case "helped": { const w = Math.min(1, f.speed / 1) * 0.24 * Math.sin((f.gone / 1.1) * Math.PI * 2 + s * 6); return { hip: 0.82, lean: 0.3, on: 0, legs: [0.1 + w, -0.12 - 0.3 * w], arms: [[0.5, -0.62, 0.45], [0.05, 0.22, 0.95]], weapon: carry }; }
    case "carried": return { hip: HIP, lean: 0, on: 0, legs: [0.05, 0.12], arms: [[0.35, -0.8, 0.3], [0.3, -0.85, -0.25]], weapon: carry };
    case "lie": case "fallen": return { hip: HIP, lean: 0, on: 0, legs: [0.03, 0.03], arms: s < 0.4 ? [[0.02, 0.8, -0.5], [0.02, -0.75, 0.55]] : [[0.02, -0.85, -0.4], [0.02, 0.5, 0.8]], weapon: carry };
    default: return { hip: HIP, lean: 0.02, on: 0, legs: [0.07, -0.07], arms: f.arms === "none" ? (s < 0.3 ? [[0.45, -0.6, 0.35], [0.45, -0.6, -0.35]] : hang) : [hang[0], long ? [0.35, -0.75, 0.15] : [0.2, -0.95, 0.15]], weapon: carry };
  }
}

/** Down, he goes over about his feet: on his face the way his head lies, or on his back. Where he is and how he is turned, in the ship's axes. */
export function wholeOf(f: Fighter): { at: Vector3; turn: Quaternion } {
  const prone = f.act === "lie" || (f.act === "fallen" && f.seed < 0.5), flat = f.down * (Math.PI / 2), yaw = f.act === "fallen" || f.act === "lie" || f.act === "carried" ? (prone ? f.facing : f.facing + Math.PI) : f.facing;
  return { at: new Vector3(f.x, f.z + 0.17 * f.down, f.y), turn: new Quaternion().setFromAxisAngle(Y, -yaw).multiply(new Quaternion().setFromAxisAngle(Z, prone ? -flat : flat)) };
}
/** Has he his weapon in his hands? Not when he is down, or has given up. */
export const armed = (f: Fighter): boolean => f.arms !== "none" && !["fallen", "lie", "sit", "yield", "bear", "lend", "carried", "helped"].includes(f.act);
/** Which way what he holds points, so that none of it goes through the deck, with his hand at `grip` m above it. */
export function pointed(f: Fighter, weapon: V, grip: number): Vector3 {
  const along = v(weapon).normalize(); if (f.arms === "none") return along;
  const w = WEAPONS[f.arms], low = Math.min(grip + along.y * w.to, grip + along.y * w.from); if (low < 0.05) { along.y += (0.05 - low) / (grip + along.y * w.to < 0.05 ? w.to : w.from); along.normalize(); } return along;
}

const turn = (a: Vector3, b: Vector3) => new Quaternion().setFromUnitVectors(a, b);
/** Where every piece of him is, in the axes of the ship he is aboard: each made with its joint at its origin, the legs and the arms hanging down, the weapon pointing ahead. */
export function limbs(f: Fighter, wall: number): Limbs {
  const h = hold(f, wall), w = wholeOf(f), whole = new Matrix4().compose(w.at, w.turn, ONE);
  const lean = new Quaternion().setFromAxisAngle(Z, -h.lean), hips = new Vector3(h.on, h.hip, 0), trunk = new Matrix4().compose(hips, lean, ONE);
  const leg = (k: 0 | 1): Matrix4 => { const z = k ? 0.1 : -0.1; return new Matrix4().compose(new Vector3(h.on, h.hip, z), new Quaternion().setFromAxisAngle(Z, h.legs[k]), ONE); };
  const shoulder = (k: 0 | 1) => new Vector3(0, SHOULDER.y, k ? SHOULDER.z : -SHOULDER.z).applyQuaternion(lean).add(hips);
  let right = v(h.arms[1]).normalize(), left = v(h.arms[0]).normalize(); const grip = shoulder(1).addScaledVector(right, ARM), along = pointed(f, h.weapon, grip.y);
  let weapon: Matrix4 | null = null;
  if (armed(f)) {
    weapon = new Matrix4().compose(grip, turn(AHEAD, along), ONE);
    if (h.both) left = grip.clone().addScaledVector(along, 0.42).sub(shoulder(0)).normalize();
  }
  const arm = (k: 0 | 1) => new Matrix4().compose(shoulder(k), turn(DOWN, k ? right : left), ONE);
  const out: Limbs = { trunk, legs: [leg(0), leg(1)], arms: [arm(0), arm(1)], weapon };
  for (const m of [out.trunk, ...out.legs, ...out.arms, ...(weapon ? [weapon] : [])]) m.premultiply(whole);
  return out;
}
