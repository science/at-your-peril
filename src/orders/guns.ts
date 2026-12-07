/**
 * Working the great guns (docs/design/gunnery.md, models 1 and 3; D2), in the words of command
 * Falconer gives: "cast loose your guns", "run out your guns", "house" and "secure your guns".
 *
 * - **Each gun is secured, cast loose or run out.** An order says what the captain wants of a side's
 *   guns (or both sides'), and each gun's crew works toward it a stage at a time: cast loose, then run
 *   out; or run in and secure. Every gun of a side works at once. The times are ESTIMATES for an
 *   average crew, shortened by training: no period source times them.
 * - **Cleared for action first.** Casting loose and running out need the ship cleared for action
 *   (quarters.md: "when gunnery comes, casting loose the guns will need it too"). Beating the retreat
 *   secures them.
 * - **Ports awash.** A port whose sill goes under at the bottom of her roll on its side cannot be
 *   opened, and a gun run out through one is run in and the port shut. The captain is told once, when
 *   it begins, and the gun runs out again of its own accord when its port is clear.
 *
 * Loading, laying and firing come in D3 and D4.
 */
import { handlingModifiers } from "../sailing/modifiers.ts";
import { rollAt } from "../sailing/roll.ts";
import { portSillAt, type GunSide, type GunSpec } from "../ship/guns.ts";
import { atQuarters, clearedForAction, clearingLeft } from "./quarters.ts";
import type { GameEvent } from "./types.ts";
// world.ts imports this module too; each uses the other only inside functions, so the cycle is safe.
import { envOf, ours, type Vessel, type World } from "./world.ts";

export type GunStage = "secured" | "cast-loose" | "run-out";

/** ESTIMATES, seconds for an average crew: casting loose, running out, running in and securing. */
export const CAST_LOOSE_S = 60;
export const RUN_OUT_S = 30;
export const SECURE_S = 90;

export interface GunState {
  stage: GunStage;
  /** What the captain wants of it. */
  want: GunStage;
  /** The stage its crew is working toward now, and when they will have it. */
  busy: { to: GunStage; until: number } | null;
}

export interface GunsState {
  /** Every gun's state, by its id in her class's armament. */
  state: Record<string, GunState>;
  /** Guns held in because their ports are awash, by side, as last told to the captain. */
  awash: Record<GunSide, number>;
}

export type GunsAnswer =
  | { ok: true; seconds: number }
  | { ok: false; why: "no guns" | "not at quarters" | "done already" }
  | { ok: false; why: "clearing"; seconds: number };

const ORDER: Record<GunStage, number> = { secured: 0, "cast-loose": 1, "run-out": 2 };

/** Her guns' states; all secured if she has never worked them (nothing is stored until she does). */
export function gunsOf(v: Vessel): GunsState {
  return v.guns ?? freshGuns(v);
}

function freshGuns(v: Vessel): GunsState {
  const state: Record<string, GunState> = {};
  for (const g of v.cls.armament ?? []) state[g.id] = { stage: "secured", want: "secured", busy: null };
  return { state, awash: { larboard: 0, starboard: 0 } };
}

function ensureGuns(v: Vessel): GunsState {
  return (v.guns ??= freshGuns(v));
}

const onSide = (g: GunSpec, side?: GunSide) => !side || g.side === side;
const pace = (v: Vessel) => 1 / handlingModifiers(v.ship.crew).handling;

/** Seconds from a stage to the one wanted, for an average crew. */
function secondsBetween(from: GunStage, to: GunStage): number {
  if (ORDER[to] < ORDER[from]) return SECURE_S;
  return (ORDER[from] < 1 && ORDER[to] >= 1 ? CAST_LOOSE_S : 0) + (ORDER[from] < 2 && ORDER[to] >= 2 ? RUN_OUT_S : 0);
}

/** Want `to` of the guns on a side (or both): how long it will take, or why not. */
function order(world: World, v: Vessel, to: GunStage, side?: GunSide): GunsAnswer {
  const guns = (v.cls.armament ?? []).filter((g) => onSide(g, side));
  if (!guns.length) return { ok: false, why: "no guns" };
  if (to !== "secured") {
    if (!atQuarters(world)) return { ok: false, why: "not at quarters" };
    if (!clearedForAction(world)) return { ok: false, why: "clearing", seconds: clearingLeft(world) };
  }
  const st = ensureGuns(v);
  if (guns.every((g) => { const s = st.state[g.id]!; return s.stage === to && s.want === to && !s.busy; })) return { ok: false, why: "done already" };
  let seconds = 0;
  for (const g of guns) {
    const s = st.state[g.id]!;
    s.want = to;
    const working = s.busy ? Math.max(0, s.busy.until - world.t) : 0;
    seconds = Math.max(seconds, working + secondsBetween(s.busy?.to ?? s.stage, to));
  }
  return { ok: true, seconds: seconds * pace(v) };
}

/** "Cast loose your guns." */
export function castLoose(world: World, side?: GunSide): GunsAnswer {
  const v = ours(world);
  const guns = (v.cls.armament ?? []).filter((g) => onSide(g, side));
  if (guns.length && guns.every((g) => ORDER[gunsOf(v).state[g.id]!.want] >= 1 && ORDER[gunsOf(v).state[g.id]!.stage] >= 1)) return { ok: false, why: "done already" };
  // Guns already run out stay out.
  const r = order(world, v, "cast-loose", side);
  if (r.ok) for (const g of guns) { const s = v.guns!.state[g.id]!; if (s.stage === "run-out") s.want = "run-out"; }
  return r;
}

/** "Run out your guns": cast loose first, if they are not. */
export function runOut(world: World, side?: GunSide): GunsAnswer {
  return order(world, ours(world), "run-out", side);
}

/** "Secure your guns" ("house your guns"). */
export function secureGuns(world: World, side?: GunSide): GunsAnswer {
  return order(world, ours(world), "secured", side);
}

/** Whether a gun's port goes under at the bottom of her roll on its side. */
export function portAwash(world: World, v: Vessel, g: GunSpec): boolean {
  const roll = rollAt(world.t, v.cls, v.ship, envOf(world), v.id);
  const worst = v.ship.heel + (g.side === "starboard" ? roll.amplitude : -roll.amplitude);
  return portSillAt(g, worst, v.cls.hull.beam) <= 0;
}

/** Each gun's crew works toward what is wanted of it; ports that go under are shut. */
export function stepGuns(world: World): GameEvent[] {
  const v = ours(world);
  const st = v.guns;
  if (!st) return [];
  const t = world.t;
  if (!atQuarters(world)) for (const s of Object.values(st.state)) s.want = "secured";
  const reached: Record<GunStage, GunSpec[]> = { secured: [], "cast-loose": [], "run-out": [] };
  const held: Record<GunSide, number> = { larboard: 0, starboard: 0 };
  for (const g of v.cls.armament ?? []) {
    const s = st.state[g.id]!;
    if (s.busy && t >= s.busy.until - 1e-9) {
      s.stage = s.busy.to;
      s.busy = null;
      if (s.stage === s.want) reached[s.stage].push(g);
    }
    if (s.stage === "run-out" && portAwash(world, v, g)) s.stage = "cast-loose"; // run in, the port shut
    if (s.busy || s.stage === s.want) continue;
    const next: GunStage = ORDER[s.want] < ORDER[s.stage] ? "secured" : s.stage === "secured" ? "cast-loose" : "run-out";
    if (next === "run-out" && portAwash(world, v, g)) { held[g.side]++; continue; }
    const seconds = next === "secured" ? SECURE_S : next === "cast-loose" ? CAST_LOOSE_S : RUN_OUT_S;
    s.busy = { to: next, until: t + seconds * pace(v) };
  }
  const events: GameEvent[] = [];
  const TYPE: Record<GunStage, string> = { secured: "GunsSecured", "cast-loose": "GunsCastLoose", "run-out": "GunsRunOut" };
  for (const stage of ["cast-loose", "run-out", "secured"] as const) {
    const guns = reached[stage];
    if (!guns.length) continue;
    const sides = new Set(guns.map((g) => g.side));
    events.push({ t, type: TYPE[stage], significance: 1, data: { side: sides.size > 1 ? "both" : [...sides][0]!, guns: guns.length } });
  }
  for (const side of ["larboard", "starboard"] as const) {
    if (held[side] && !st.awash[side]) events.push({ t, type: "PortsAwash", significance: 2, data: { side, guns: held[side] } });
    st.awash[side] = held[side];
  }
  return events;
}
