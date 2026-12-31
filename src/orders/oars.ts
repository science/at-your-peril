/**
 * A boat of ours under oars (docs/design/our-boats.md, 3; T288). The oars of each side push her ahead or back her, as pulls on her (pulls.ts), and the sailing step does the rest: her
 * hull's resistance, the wind on her, the stream, and her turning.
 *
 * - **What her people can do.** They keep up a long steady pull: three knots in a calm for eight oars or more, two and a half for fewer. Against a wind, a sea or a load they
 *   pull harder to keep it, as hard as they can go on doing (`WATTS` of useful work for each oar, and no more than `PUSH` on it), and past that she goes slower.
 * - **Turning.** With both sides pulling she is turned by one pulling harder. Wanted on a heading far from her own she is given no way ahead till she is on it: one side pulls and the
 *   other backs, and she turns where she lies ("give way port, back starboard": https://www.hmsrichmond.org/oarcmd.htm, https://www.leanderseascouts.co.uk/seamanship/pulling/).
 *
 * ESTIMATES, all of them: the speeds by docs/references/ships-boats.md, "Under oars" (2.5 to 3 knots for an hour); the rest reasoned here. No period source gives a measured figure.
 */
import * as Maths from "../core/maths.ts";
import { norm180, toRad } from "../core/angles.ts";
import { KNOT } from "../core/units.ts";
import { YAW_DAMPING_SPEED_FLOOR } from "../sailing/step.ts";
import { addPull } from "./pulls.ts";
import { DT, ours, type Vessel, type World } from "./world.ts";

/** The speed (kn) her people keep her to in a calm: with eight oars or more, and with fewer. */
const LONG_PULL_KN = [3, 2.5] as const;
/** What each oar gives her, the stroke through (its return too): useful work (W), and push (N) at most. */
const WATTS = 50, PUSH = 80;
/** Backing, a man pushes on his loom, and gives so much of what he can pull. */
const BACKED = 0.6;
/** The middle of the blade from the boat's side (m), measured out. */
const OUTBOARD = 1.5;
/** So far from the heading wanted (deg) she is given no way ahead; and the turn asked for each degree wanting (1/s). */
const ROUND_FIRST = 75, TURN_GAIN = 0.35;
/** A man with what he carries (kg). */
const MAN = 80;

/** What one side's oars are doing. */
export type Stroke = "pull" | "back" | "hold";
export interface Sides { port: Stroke; starboard: Stroke }

const RHO_SEA = 1025;

/** Her oars, all told: her crew less the coxswain, in pairs. */
export function oarsOf(world: World, v: Vessel): number {
  const spec = world.ships.flatMap((s) => s.cls.boats ?? []).find((b) => b.id === v.id), crew = spec?.crew ?? v.cls.complement ?? 10;
  return Math.max(2, Math.floor((crew - 1) / 2) * 2);
}
/** The speed (m/s) at which she is pulled in a calm. */
export const longPull = (world: World, v: Vessel): number => ((ours(world).cls.boats?.find((b) => b.id === v.id)?.crew ?? 10) >= 8 ? LONG_PULL_KN[0] : LONG_PULL_KN[1]) * KNOT;

/**
 * One step's strokes: to bring her head to `heading` and give her `speed` (m/s through the water; less than nothing, astern). `men`, how many she carries beside her crew.
 */
export function row(world: World, v: Vessel, heading: number, speed: number, men = 0): void {
  const s = v.ship, hull = v.cls.hull, rudder = v.cls.rudder, each = oarsOf(world, v) / 2, drawn = v.drawn ?? 1, dh = norm180(heading - s.heading);
  const want = speed <= 0 ? speed : speed * (Math.abs(dh) >= ROUND_FIRST ? 0 : Math.max(0, Maths.cos(toRad(dh))));
  // Her own resistance in smooth water at the speed wanted; and what a load adds to it, for the deeper hull.
  const drags = hull.resistanceCoeff + (s.dragging ?? []).reduce((a, d) => a + 0.5 * RHO_SEA * d.cdA, 0), deeper = Maths.pow(1 + (men * MAN) / (hull.displacement * drawn * drawn), 2 / 3) - 1;
  const load = hull.resistanceCoeff * deeper * s.u * Math.abs(s.u);
  const mass = hull.displacement * (1 + hull.addedMassSurge), push = drags * want * Math.abs(want) + load + (mass * (want - s.u)) / (2 * DT);
  // Her turning: the rate wanted, the hull's resistance to it, and what brings her to it.
  const arm = (hull.beam * drawn) / 2 + OUTBOARD, iz = hull.displacement * hull.yawGyration ** 2, r = toRad(Math.max(-12, Math.min(12, dh * TURN_GAIN)));
  const resists = (rudder.yawDamping * (Math.abs(s.u) + YAW_DAMPING_SPEED_FLOOR) + rudder.yawDampingQuad * Math.abs(r)) * r;
  // A boat drawn smaller than her class is turned as easily as her length has her: the hull's resistance to it goes at least as the cube of that.
  const lighter = Maths.pow(drawn, 3), turn = ((resists + (iz * (r - s.r)) / (2 * DT)) * lighter) / arm;
  const ahead = each * Math.min(PUSH, WATTS / Math.max(0.1, Math.abs(s.u))), astern = -ahead * BACKED;
  const split = Math.max(astern - ahead, Math.min(ahead - astern, turn)) / 2;
  // The turn first, and what is left of their strength for her way.
  const both = Math.max(astern + Math.abs(split), Math.min(ahead - Math.abs(split), push / 2));
  const port = both + split, starboard = both - split;
  const h = toRad(s.heading), along = port + starboard - load;
  addPull(s, { from: "oars", fx: along * Maths.sin(h), fy: along * Maths.cos(h), x: 0, y: 0 });
  // The couple, as a push square to her at a metre before her middle and its fellow at a metre abaft it.
  const couple = ((port - starboard) * arm) / lighter / 2;
  addPull(s, { from: "oars", fx: couple * Maths.cos(h), fy: -couple * Maths.sin(h), x: 1, y: 0 });
  addPull(s, { from: "oars", fx: -couple * Maths.cos(h), fy: couple * Maths.sin(h), x: -1, y: 0 });
  const does = (f: number): Stroke => (f > ahead * 0.03 ? "pull" : f < astern * 0.05 ? "back" : "hold");
  v.strokes = { port: does(port), starboard: does(starboard), at: world.t };
  s.rudder = s.rudderCmd = 0;
}

/** What each side's oars are doing just now; null when she is not being pulled. */
export const strokesOf = (world: World, v: Vessel): Sides | null => (v.strokes && world.t - v.strokes.at <= DT ? { port: v.strokes.port, starboard: v.strokes.starboard } : null);

/** What sets her off her course: the stream, and her own sagging to leeward. */
export const setOf = (s: { heading: number; v: number }, stream: { east: number; north: number }): { east: number; north: number } => {
  const h = toRad(s.heading);
  return { east: stream.east + s.v * Maths.cos(h), north: stream.north - s.v * Maths.sin(h) };
};
