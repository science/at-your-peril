/**
 * The people on deck in the captain's view (docs/design/the-deck-drawn.md, model 8): who stands where,
 * and how they step out of the captain's line of sight when he looks one way for a moment. Pure: no
 * Three.js here, so it is unit tested (test/deck/crew.test.ts). Body axes: x forward of midships, y
 * to starboard (m); each post stands on a deck at height z.
 */
import type { ShipShape } from "../../../src/ship/shape.ts";
import { halfBreadthAt } from "../../../src/core/shapes.ts";
import { stationAt } from "./stations.ts";

export type Role = "helmsman" | "master" | "officer" | "midshipman" | "marine" | "hand" | "gunner" | "lookout" | "countryman";

export interface Post {
  id: string;
  role: Role;
  /** Where he stands (body m) and the deck's height there, and the way he faces (deg off the bow, + to starboard). */
  x: number;
  y: number;
  z: number;
  facing: number;
  /** He keeps his place whatever the captain does: the helmsmen at the wheel, the lookouts aloft. */
  fixed: boolean;
  /** He sits on the deck, out of the way of the hands. */
  sits?: true;
  /** A gun's crew: the gun's id in her armament (T142: they stand to work it). */
  gun?: string;
}

/**
 * Whether he steps out of the captain's gaze when it rests on him: not the helmsmen and lookouts, who keep their
 * places, and not the guns' crews at quarters, who stay at their guns (the user's UAT, 2026-12-17). The labels and
 * the edge markers tell what such a man hides. The guns' crews still keep clear of the captain's own room.
 */
export function stepsAside(p: Post): boolean {
  return !p.fixed && p.role !== "gunner";
}

/**
 * Whether a gun's crew crouch by their gun (T142, the user's interview 2026-12-20: at quarters 19 men in the waist and
 * forecastle hid the enemy a cable and a half ahead): in the captain's line of sight, once his eye has rested there as
 * long as the others take to step aside, and not while they work the gun (casting it loose, loading, running it out,
 * laying it), when they stand to it.
 */
export function crouches(shape: ShipShape, p: Post, eyeX: number, eyeY: number, gaze: number, held: number, working: boolean): boolean {
  return p.role === "gunner" && !working && held >= DWELL && asideOf(shape, p, eyeX, eyeY, gaze) !== null;
}

/** So many of the men brought off a beach stay on deck where the captain sees them (T252); the rest are sent below, clear of the working of her. ESTIMATE. */
export const SIT_ON_DECK = 20;

/**
 * Where men brought off a beach sit: by the bulwarks between the guns, in pairs, before the captain's part of the deck, filled from amidships where they
 * come up the side. None at quarters, when the guns are worked.
 */
export function broughtAboard(shape: ShipShape, men: number): Post[] {
  const main = shape.masts.find((m) => m.id === "main") ?? shape.masts[0];
  if (shape.hull.open || !main) return [];
  const spots = [-1, 1].flatMap((side) => {
    const guns = shape.guns.filter((g) => Math.sign(g.y) === side).map((g) => g.x).sort((a, b) => a - b);
    return guns.slice(1).flatMap((x, i) => { const mid = (x + guns[i]!) / 2; return mid > main.x - 3 ? [{ x: mid - 0.32, side }, { x: mid + 0.32, side }] : []; });
  }).sort((a, b) => Math.abs(a.x) - Math.abs(b.x));
  return spots.slice(0, Math.min(men, SIT_ON_DECK)).map((s, i) => ({ id: `soldier-${i}`, role: "countryman" as const, x: s.x, y: s.side * roomAt(shape, s.x), z: shape.hull.deck, facing: -s.side * 90 + ((i * 37) % 50) - 25, fixed: true, sits: true as const }));
}

/** A crouching man's height, a share of his standing height: down on his hams by the carriage. */
export const CROUCH = 0.55;
/** How fast he goes down or comes up (of the whole way, a second): about a third of a second. */
const CROUCH_RATE = 3;

/** How far down a man is (0 standing, 1 crouched), stepped toward what is wanted over `dt` seconds. */
export function crouchStep(low: number, want: boolean, dt: number): number {
  return want ? Math.min(1, low + CROUCH_RATE * dt) : Math.max(0, low - CROUCH_RATE * dt);
}

/** How long the captain's eye must rest on one bearing before the people in his way step aside (s). */
export const DWELL = 1.5;
/** The half-angle of his gaze that people keep out of (deg): about what the eye takes in at a glance. */
export const GAZE_HALF = 9;
/** How fast a man steps aside and back (m/s). */
export const STEP_SPEED = 1.4;
/** A man's half-breadth, which must be clear of the gaze as well (m). */
const BODY = 0.35;

/** The deck at body x: the raised deck where she has one, else the waist. */
export function deckAt(shape: ShipShape, x: number): number {
  const r = shape.hull.raised;
  return r && (x < r.aftOf || x > r.foreOf) ? r.deck : shape.hull.deck;
}

/** The half-breadth a man may stand out to at x (m from the centreline), inside the bulwarks and the guns. */
export function roomAt(shape: ShipShape, x: number): number {
  return Math.max(0.4, halfBreadthAt(shape.hull.outline, x) * 0.98 - 0.9);
}

/**
 * Who stands where on a decked ship. `weather` is the weather side (+1 starboard, −1 larboard): the
 * officer of the watch keeps it; `quarters` puts the guns' crews at their guns; `brought`, men brought off a beach, sit about the deck; `fight`, whose ship this is of two that are fighting on deck. Open boats carry none.
 */
export function crewPosts(shape: ShipShape, weather: 1 | -1, quarters: boolean, brought = 0, fight?: "ours" | "hers"): Post[] {
  // With a fight on deck her people are where it has them (melee.ts): of ours only the helmsmen, the officers and the lookouts are here, and of hers the lookouts.
  if (fight) return crewPosts(shape, weather, false).filter((p) => p.role === "lookout" || (fight === "ours" && p.role !== "hand" && p.role !== "marine" && p.role !== "gunner"));
  const h = shape.hull, L = h.lwl, out: Post[] = [];
  if (h.open) return out;
  const add = (id: string, role: Role, x: number, y: number, facing: number, fixed = false, z?: number, gun?: string) => {
    const room = roomAt(shape, x);
    out.push({ id, role, x, y: Math.max(-room, Math.min(room, y)), z: z ?? deckAt(shape, x), facing, fixed, ...(gun ? { gun } : {}) });
  };
  const mizzen = shape.masts.find((m) => m.id === "mizzen" && m.tops.length >= 3);
  const wheelX = mizzen ? mizzen.x - 2.6 : -0.36 * L;
  // Two men at the wheel, abaft it, facing forward; the quartermaster conning beside them.
  add("helm-1", "helmsman", wheelX - 0.75, -0.45, 0, true);
  add("helm-2", "helmsman", wheelX - 0.75, 0.45, 0, true);
  add("master", "master", wheelX + 1.9, -weather * 0.9, 0);
  // The officer of the watch on the weather side, a little forward of the captain and inboard of him,
  // so as not to stand in his gaze ahead (T29: in a brig he stood dead ahead of him); a midshipman by him.
  const captain = stationAt(shape, weather > 0 ? 1 : 0, 0);
  add("officer", "officer", captain.x + 3.2, captain.y - weather * 1.5, weather * 70);
  add("mid", "midshipman", captain.x + 4.4, captain.y - weather * 2.6, weather * 40);
  // Marines along the quarterdeck's nettings, a frigate's only.
  const r = h.raised;
  if (r) {
    for (let k = 0; k < 4; k++) {
      const x = r.aftOf - 2 - k * 2.4;
      for (const side of [-1, 1]) add(`marine-${side > 0 ? "s" : "l"}${k}`, "marine", x, side * (roomAt(shape, x) - 0.1), side * 90);
    }
  }
  // The watch on deck in the waist and on the forecastle.
  const fore = shape.masts.find((m) => m.id === "fore"), main = shape.masts.find((m) => m.id === "main");
  if (fore && main) {
    const spots: [number, number, number][] = [
      [0.35, -0.55, 30], [0.5, 0.6, -60], [0.62, -0.3, 150], [0.2, 0.25, 100], [0.8, 0.5, -20], [0.45, 0.05, 180],
    ];
    spots.forEach(([s, w, face], i) => {
      const x = main.x + s * (fore.x - main.x);
      add(`hand-${i}`, "hand", x, w * roomAt(shape, x), face);
    });
    for (let i = 0; i < 3; i++) {
      const x = fore.x + 2 + i * 1.6;
      if (x < 0.42 * L) add(`fo-${i}`, "hand", x, (i - 1) * 1.2, i === 1 ? 0 : (i - 1) * 90);
    }
  }
  // A lookout at the fore and main crosstrees: they stay aloft.
  for (const m of [fore, main]) {
    if (!m || m.tops.length < 3) continue;
    const [cap, topCap] = m.tops as [number, number, number];
    const heel = -0.85 * h.draught, top = cap - 0.139 * (cap - heel), cross = topCap - 0.111 * (topCap - top);
    add(`lookout-${m.id}`, "lookout", m.x - (cross - h.deck) * Math.tan((m.rake * Math.PI) / 180) - 0.3, 0.6, 0, true, cross + 0.1);
  }
  if (brought > 0 && !quarters) out.push(...broughtAboard(shape, brought));
  // At quarters, a crew at each gun's breech on the deck the captain can see (the waist's under the gangways are hidden).
  if (quarters) {
    shape.guns.forEach((g, i) => {
      const inboard = -Math.sign(g.y);
      add(`gun-${i}-a`, "gunner", g.x + 0.45, g.y + inboard * (g.length * 0.6 + 0.3), Math.sign(g.y) * 90, false, g.deck, g.id);
      add(`gun-${i}-b`, "gunner", g.x - 0.45, g.y + inboard * (g.length * 0.6 + 0.1), Math.sign(g.y) * 90, false, g.deck, g.id);
    });
  }
  return out;
}

/**
 * The room kept clear about the captain (m): the weather side of the quarterdeck is his, and no man
 * stands at his elbow (T29: in a brig at quarters the after guns' crews stood a metre from his eye and
 * filled a third of the picture).
 */
export const CAPTAIN_ROOM = 2.5;

/**
 * Where a man stands, kept out of the captain's room: a man inside it steps straight away from him to
 * its edge, inside the bulwarks; if the bulwark stops him he goes fore or aft along it instead, and
 * never off her deck. A man already clear stays where he is.
 */
export function clearOfCaptain(shape: ShipShape, p: { x: number; y: number }, eyeX: number, eyeY: number, room = CAPTAIN_ROOM): { x: number; y: number } {
  const dx = p.x - eyeX, dy = p.y - eyeY, d = Math.hypot(dx, dy);
  if (d >= room) return { x: p.x, y: p.y };
  // Her deck's ends, a metre in from the outline's.
  const xs = shape.hull.outline.map((q) => q[0]), aft = Math.min(...xs) + 1, fore = Math.max(...xs) - 1;
  const off = (x: number) => x < aft || x > fore;
  // Fore or aft: the way he already stands from the captain, unless that takes him off her deck.
  let ahead = dx >= 0 ? 1 : -1;
  const ux = d > 1e-6 ? dx / d : 1, uy = d > 1e-6 ? dy / d : 0;
  let x = eyeX + ux * room, y = eyeY + uy * room;
  if (off(x)) { ahead = -ahead; x = eyeX + ahead * Math.abs(ux) * room; }
  // Stopped by the bulwark: along it, fore or aft, to the room's edge; again where she narrows there.
  for (let k = 0; k < 6 && Math.abs(y) > roomAt(shape, x) + 1e-9; k++) {
    y = Math.sign(y) * roomAt(shape, x);
    const along = Math.sqrt(Math.max(0, room * room - (y - eyeY) ** 2)) + 1e-6;
    x = eyeX + ahead * along;
    if (off(x)) { ahead = -ahead; x = eyeX + ahead * along; }
  }
  return { x, y };
}

/** The angle (deg) between the captain's gaze and a man, as seen from the eye (body x, y); and how far off he stands. */
export function offGaze(eyeX: number, eyeY: number, gaze: number, x: number, y: number): { angle: number; dist: number } {
  const dx = x - eyeX, dy = y - eyeY, dist = Math.hypot(dx, dy);
  const bearing = (Math.atan2(dy, dx) * 180) / Math.PI;
  const angle = Math.abs(((((bearing - gaze) % 360) + 540) % 360) - 180);
  return { angle, dist };
}

/**
 * Where a man would stand to be clear of the gaze: moved square across it, to the nearer side, until
 * he and his breadth are outside its half-angle; kept inside the bulwarks. Null if he is not in the way
 * (behind the eye, beyond `reach` m, or already clear).
 */
export function asideOf(shape: ShipShape, p: Post, eyeX: number, eyeY: number, gaze: number, reach = 40): { x: number; y: number } | null {
  const { angle, dist } = offGaze(eyeX, eyeY, gaze, p.x, p.y);
  if (dist < 0.6 || dist > reach) return null;
  const clearAngle = GAZE_HALF + (Math.atan2(BODY, dist) * 180) / Math.PI;
  if (angle >= clearAngle) return null;
  // Along and across the gaze.
  const gx = Math.cos((gaze * Math.PI) / 180), gy = Math.sin((gaze * Math.PI) / 180);
  const dx = p.x - eyeX, dy = p.y - eyeY;
  const along = dx * gx + dy * gy;
  if (along <= 0) return null;
  const across = -dx * gy + dy * gx;
  const need = along * Math.tan((GAZE_HALF * Math.PI) / 180) + BODY + 0.2;
  const room = roomAt(shape, p.x);
  // The nearer side first; the other if the bulwark is in the way.
  for (const s of across >= 0 ? [1, -1] : [-1, 1]) {
    const x = eyeX + along * gx - s * need * gy, y = eyeY + along * gy + s * need * gx;
    if (Math.abs(y) <= room) return { x, y };
  }
  // No room either side: as far as the bulwark allows on the nearer side.
  const s = across >= 0 ? 1 : -1;
  return { x: p.x, y: Math.sign(s * gx || s) * room };
}

/** Where each man is now: walking toward where he would be, at `STEP_SPEED`, over `dt` seconds. */
export function walk(from: { x: number; y: number }, to: { x: number; y: number }, dt: number): { x: number; y: number; moving: boolean } {
  const dx = to.x - from.x, dy = to.y - from.y, d = Math.hypot(dx, dy), step = STEP_SPEED * dt;
  if (d <= step || d < 1e-6) return { x: to.x, y: to.y, moving: false };
  return { x: from.x + (dx / d) * step, y: from.y + (dy / d) * step, moving: true };
}

/** The captain's gaze held: how long (s) it has rested within a few degrees of one bearing. */
export function dwellStep(state: { gaze: number; held: number }, gaze: number, dt: number): { gaze: number; held: number } {
  const moved = Math.abs(((((gaze - state.gaze) % 360) + 540) % 360) - 180);
  return moved < 3 ? { gaze: state.gaze, held: state.held + dt } : { gaze, held: 0 };
}
