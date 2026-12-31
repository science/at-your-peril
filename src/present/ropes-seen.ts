/**
 * The ropes between our ship and one that lies close aboard, as the captain sees them from his own quarterdeck (docs/design/boarding-while-fighting.md, B9): what holds the
 * two together (holds.ts), a lashing half passed, a grapnel that has just fallen short, and whose axes are at which rope. For the page to draw (`PovFrame.ropes`);
 * nothing in the game reads it.
 *
 * Our own end of a rope he always has before him. Hers, with who is at it, only when he can make out that part of her deck, by the same rule as her people (deck-seen.ts).
 * What strain is on a rope is not here: he sees whether it is taut or hangs slack, by how long it is between its ends.
 */
import { placeOn } from "../contact/bowsprit.ts";
import { holding, GRAPNEL, LASHING, nearestSide, type Hold } from "../orders/holds.ts";
import { ours, type Vessel, type World } from "../orders/world.ts";
import type { Side } from "../orders/deck-fight.ts";
import { bodyToWorld } from "../ship/outline.ts";
import { roundsSeen, sightOf } from "./deck-seen.ts";

/** What an end is made fast to, or foul of: over the rail to a cleat, a mast, the bowsprit, the shrouds, an anchor at the cathead, a yard. */
export type FastTo = "rail" | "mast" | "bowsprit" | "shrouds" | "anchor" | "yard";
/** A place in that ship's own axes (m forward of midships, m to starboard). */
export interface RopeEnd { x: number; y: number; on: FastTo }
export interface RopeSeen {
  id: number;
  /** The other ship, by her id among the things in sight. */
  ship: string;
  kind: Hold["kind"];
  /** Whose people threw it or passed it; of fouled gear, whose gear it is. */
  by: Side;
  ours: RopeEnd;
  /** Absent: he cannot make out where it goes. */
  hers?: RopeEnd;
  /** Its length between the two (m), so that it hangs slack or is taut. */
  long?: number;
  /** Whose axes are at it. */
  cutting?: Side;
}
export interface RopesSeen {
  held: RopeSeen[];
  /** A lashing being passed: so many turns of it are on. */
  passing: { ship: string; by: Side; ours: RopeEnd; hers?: RopeEnd; turns: number }[];
  /** A grapnel thrown in the last seconds that did not catch: from where on whose side, how far off the other was (m), and how long ago (s). */
  thrown: { ship: string; by: Side; from: { x: number; y: number }; far: number; ago: number }[];
}

/** A lashing is of so many turns; and a throw that fell short is told of for so long (s). */
const TURNS = 4, THROWN_S = 4;
const tenth = (n: number): number => Math.round(n * 10) / 10;

/** What each end of a hold is on: the ship whose gear it is (`a`) first. */
function fastTo(h: Pick<Hold, "kind"> & { mast?: string }, a: readonly [number, number], b: readonly [number, number]): [FastTo, FastTo] {
  switch (h.kind) {
    case "bowsprit": return ["bowsprit", "shrouds"];
    case "anchor": return ["anchor", "shrouds"];
    case "yards": return ["yard", "yard"];
    // A lashing to a mast has its other end on the bowsprit that lies over the rail, which is forward of any mast.
    case "lashing": return h.mast ? (a[0] > b[0] ? ["bowsprit", "mast"] : ["mast", "bowsprit"]) : ["rail", "rail"];
    default: return ["rail", "rail"];
  }
}

/** Null when there is no rope between us and anybody. */
export function ropesSeen(world: World): RopesSeen | null {
  const hs = world.holds, me = ours(world), out: RopesSeen = { held: [], passing: [], thrown: [] };
  if (!hs || (!hs.list.length && !hs.work.length)) return null;
  const sights = new Map<string, ReturnType<typeof sightOf>>();
  const made = (v: Vessel, x: number, y: number): boolean => {
    let s = sights.get(v.id); if (!s) sights.set(v.id, (s = sightOf(world, me, v, roundsSeen(world))));
    return s({ deck: "hers", place: placeOn(v.cls, x, y).place }) !== "none";
  };
  const other = (a: string, b: string): Vessel | undefined => (a === me.id || b === me.id ? world.ships.find((v) => v.id === (a === me.id ? b : a)) : undefined);
  const ends = (v: Vessel, ownFirst: boolean, on: [FastTo, FastTo], a: readonly [number, number], b: readonly [number, number]): { ours: RopeEnd; hers?: RopeEnd } => {
    const p: RopeEnd = { x: a[0], y: a[1], on: on[0] }, q: RopeEnd = { x: b[0], y: b[1], on: on[1] }, [mine, its] = ownFirst ? [p, q] : [q, p];
    return { ours: mine, ...(made(v, its.x, its.y) ? { hers: its } : {}) };
  };
  for (const h of hs.list) {
    const v = other(h.a, h.b); if (!v || !holding(h)) continue;
    const mine = h.a === me.id, e = ends(v, mine, fastTo(h, h.onA, h.onB), h.onA, h.onB), at = hs.work.filter((w) => w.what === "cut" && w.hold === h.id).map((w): Side => (w.by === me.id ? "ours" : "hers")).filter((s) => s === "ours" || e.hers);
    out.held.push({ id: h.id, ship: v.id, kind: h.kind, by: mine ? "ours" : "hers", ...e, ...(e.hers ? { long: tenth(h.length) } : {}), ...(at.length ? { cutting: at.includes("ours") ? "ours" : "hers" } : {}) });
  }
  for (const w of hs.work) {
    const v = other(w.by, w.other); if (!v) continue;
    const mine = w.by === me.id, by: Side = mine ? "ours" : "hers";
    if (w.what === "lash" && w.lash) {
      const done = 1 - (w.next - world.t) / LASHING.takes;
      out.passing.push({ ship: v.id, by, ...ends(v, mine, fastTo({ kind: "lashing", ...(w.lash.mast ? { mast: w.lash.mast } : {}) }, w.lash.onA, w.lash.onB), w.lash.onA, w.lash.onB), turns: Math.max(0, Math.min(TURNS - 1, Math.floor(done * TURNS))) });
    } else if (w.what === "grapnels" && !w.out) {
      // They throw at every so many seconds: so when they last did is known. One that caught has its rope to show for it.
      const ago = GRAPNEL.every - (w.next - world.t), mineHold = hs.list.filter((h) => h.kind === "grapnel" && h.a === w.by && h.b === w.other);
      if (ago < 0 || ago >= THROWN_S || mineHold.length >= GRAPNEL.most || mineHold.some((h) => world.t - h.since <= ago + 0.6)) continue;
      const by_ = mine ? me : v, to = mine ? v : me, from = w.at.map((p) => ({ x: p.x, y: p.y, far: nearestSide(to, bodyToWorld(by_.ship, p.x, p.y)).far })).sort((p, q) => p.far - q.far)[0];
      if (from && (mine || made(v, from.x, from.y))) out.thrown.push({ ship: v.id, by, from: { x: from.x, y: from.y }, far: tenth(from.far), ago });
    }
  }
  return out.held.length || out.passing.length || out.thrown.length ? out : null;
}
