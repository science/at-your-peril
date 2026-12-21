/**
 * What another vessel last fired, as our people could tell it (T161, the user's UAT, 2026-12-20: ""what do you make of
 * the vigilante" (or warship) should include what shot she has last fired and where she was aiming").
 *
 * Kept on our ship (`Vessel.herFire`) by the vessel's id, from each first fall of her shot (shot.ts), one volley at a
 * time: the falls within VOLLEY_S of each other. Only what could be told:
 * - **The guns** by the smoke, if she was in sight: a side's broadside (fired together), a side's guns, or a chaser.
 * - **The shot** by its sound and what it did, where it was seen to land or came aboard us: grape and canister a spray
 *   of small balls, chain and bar whirring through the rigging, the rest round shot (as enemy-fire.ts hears them).
 * - **Her aim** by where it went: our rigging (high) or our hull (low; grape low, our decks); short or over; or the
 *   vessel it fell about, if not us.
 * A fall nobody saw tells nothing but that she fired: the words then say so.
 */
import type { GunSide } from "../ship/guns.ts";
import type { ShotKind } from "../ship/guns.ts";
import type { ChasePort } from "./chasers.ts";
import { clarity, shipSees, vesselTarget } from "./clarity.ts";
import { VOLLEY_S, type ShotHeard } from "./enemy-fire.ts";
import { gunsOf } from "./guns.ts";
import { hullTopOf } from "./rulings.ts";
import type { GameEvent } from "./types.ts";
import { ours, type Vessel, type World } from "./world.ts";

/** Where a shot went, as seen: high into our rigging, low at our hull or into our decks, short, over, or striking her mark. */
export type FireWhere = "rigging" | "hull" | "decks" | "short" | "over" | "hit";

/** One fall of her shot as our people saw it: null where they could not tell. */
export interface FireFall { shot: ShotHeard | null; at: string | null; where: FireWhere | null }

/** Her last volley as our people could tell it. */
export interface HerFire {
  /** Its first fall and its last (s): about when she fired. */
  start: number;
  t: number;
  /** The guns it came from, if her smoke was seen: a side, together (a broadside) or as they bore, or a chaser. */
  from: { side: GunSide; broadside: boolean } | { chase: ChasePort } | null;
  falls: FireFall[];
}

const HEARD: Record<ShotKind, ShotHeard> = { round: "round", double: "round", grape: "grape", canister: "canister", chain: "chain", bar: "bar" };
/** A shot passing this far above our bulwarks (m) or more was aimed high (as enemy-fire.ts judges it). */
const HIGH_ABOVE = 3;

/** Where one fall went, as seen. */
function whereOf(me: Vessel, d: Record<string, unknown>, shot: ShotHeard): FireWhere {
  const atUs = d.target === me.id;
  if (d.kind === "strike") {
    if (d.struck !== me.id) return d.struck === d.target ? "hit" : "over";
    if (d.part === "rigging" || d.part === "sail" || d.part === "mast") return "rigging";
    return shot === "grape" || shot === "canister" ? "decks" : "hull";
  }
  if (d.kind === "passed") return atUs && Number(d.z ?? 0) < hullTopOf(me.cls) + HIGH_ABOVE ? "hull" : atUs ? "rigging" : "over";
  return Number(d.along ?? 0) < 0 ? "short" : "over";
}

/** Each step, after the shot has flown (world.ts): every first fall of another vessel's shot, as our deck saw it. */
export function watchHerFire(world: World, shot: readonly GameEvent[]): void {
  const me = ours(world);
  for (const e of shot) {
    const d = e.data;
    if (e.type !== "ShotFell" || !d || d.by === me.id) continue;
    const v = world.ships.find((x) => x.id === d.by);
    if (!v) continue;
    const atUs = d.target === me.id || d.struck === me.id;
    const seen = atUs || clarity(world, me, "deck", { id: "", x: Number(d.x), y: Number(d.y), height: 3 }) > 0;
    const heard = HEARD[d.shot as ShotKind] ?? "round";
    const fall: FireFall = seen ? { shot: heard, at: String(d.target), where: whereOf(me, d, heard) } : { shot: null, at: null, where: null };
    const book = (me.herFire ??= {});
    const last = book[v.id];
    if (last && world.t - last.t <= VOLLEY_S) {
      last.t = world.t;
      last.falls.push(fall);
      continue;
    }
    const chase = gunsOf(v).state[String(d.gun)]?.chase;
    const smoke = shipSees(world, me, vesselTarget(v));
    const from = !smoke ? null : chase ? { chase } : { side: d.side as GunSide, broadside: d.salvo !== undefined };
    book[v.id] = { start: world.t, t: world.t, from, falls: [fall] };
  }
}

/** The most of a list (nulls left out), ties to the first; null if none. */
export function mostOf<T>(xs: readonly (T | null)[]): T | null {
  const count = new Map<T, number>();
  let best: T | null = null, n = 0;
  for (const x of xs) {
    if (x === null) continue;
    const c = (count.get(x) ?? 0) + 1;
    count.set(x, c);
    if (c > n) { n = c; best = x; }
  }
  return best;
}
