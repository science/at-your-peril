/**
 * The enemy's shot and aim, as our deck finds them (T106, the user's request of 2026-12-18): "when the enemy is firing
 * chain or grape, and targeting ... the actual aim point and shot should be noted by the first LT ... only after the
 * first time the other ship fires with new target or projectile, not when the decision is made".
 *
 * So the first lieutenant judges from what arrives, never from her captain's orders or how her guns were laid:
 * - **The shot**, by its sound and effect: grape and canister come as a spray of small balls, chain and bar shot
 *   whirl and howl through the air. Round shot and double-shotted guns are round shot to him.
 * - **The aim**, by the height at which it strikes or passes her: low, about her hull and over her decks, or high,
 *   among her sails, masts and rigging. A shot aimed at the hull strikes her shrouds now and then, and grape aimed
 *   over her bulwarks mostly strikes her side, so no single shot tells it: he goes by the last eight heights, and
 *   changes his mind only when three quarters of them say so (six at least).
 *   Grape and canister coming low are sweeping her decks; anything else low is at her hull. A shot that falls short in
 *   a splash tells him nothing of the aim.
 * - **A change** of shot is judged over a volley, the shot that arrived from her in the last VOLLEY_S: the shot most
 *   of it was (two at least), its aim from the most of its own first heights (two at least, or he waits). A change of
 *   aim with the same shot, over her last shot (above), so that a wild ball or two in the rigging is not taken for one. Round shot at the hull is where every enemy starts, and is never told unless she goes
 *   back to it.
 *
 * Kept on our ship (`Vessel.enemyFire`), by the enemy's id. In the sham fight her powder is blank and nothing
 * arrives: the umpires rule where her notional shot went (rulings.ts), and he passes on their word by the same rule,
 * once a change, after her first ruled broadside of it (the user, 2026-12-18, by the coordinator).
 * The words are `present/text.ts`'s; the finding is `enemyFireChecks`.
 */
import type { ShotKind } from "../ship/guns.ts";
import { noticed } from "./findings.ts";
import { spokenName } from "./known.ts";
import { targetName } from "./firing.ts";
import type { Seen } from "./officers.ts";
import { hullTopOf } from "./rulings.ts";
import type { GameEvent } from "./types.ts";
import { ours, type World } from "./world.ts";

/** The shot as the deck knows it: round shot (and double-shotted guns), grape, canister, chain or bar. */
export type ShotHeard = "round" | "grape" | "canister" | "chain" | "bar";
/** Where her shot is coming: low, at her hull (or, grape, into her decks), or high, at her rigging. */
export type FireAim = "hull" | "rigging";

/** What the deck has found of one enemy's fire. */
export interface EnemyFire {
  /** The shot that arrived in the last VOLLEY_S: when, and what it was. */
  heard: { t: number; shot: ShotHeard }[];
  /** The heights (m) her last HEIGHTS_KEPT shot struck or passed her at, with the shot each was. */
  heights: { z: number; shot: ShotHeard }[];
  /** What she is firing now, as he judges it, and since when (the first volley so). */
  shot: ShotHeard;
  aim: FireAim;
  at: number;
  /** How many times it has changed: each change is a matter of its own, told once. */
  changes: number;
  /** Her shot is blank (the sham fight): what he knows of it is the umpires' ruling. */
  umpires?: true;
}

/** The shot of one volley (s): a broadside, or a side fired as the guns bear, arrives within this. */
export const VOLLEY_S = 20;
/** A shot striking or passing this far above her bulwarks (m) or more was aimed high, at her rigging (ESTIMATE). */
const HIGH_ABOVE = 3;
/**
 * The heights he goes by (the last HEIGHTS_KEPT, at least HEIGHTS_LEAST), and the share of them high (or low) that
 * changes his mind of her aim (ESTIMATES): at a quarter of a mile and more, shot aimed high falls into her hull a
 * third of the time, and shot aimed at the hull flies over her now and then (found in the tests at 400 and 800 m).
 */
const HEIGHTS_KEPT = 8, HEIGHTS_LEAST = 6, CHANGE_SHARE = 0.75;
/**
 * He waits this long (s) before he tells it, so that a question of the same moment goes first: under fire and not at
 * quarters, whether to beat to quarters (the sham fight's golden play).
 */
const GRACE_S = 5;
/** He tells a change within this (s) of it, or not at all: a fight moves on. */
const TELL_WITHIN = 120;

const HEARD: Record<ShotKind, ShotHeard> = { round: "round", double: "round", grape: "grape", canister: "canister", chain: "chain", bar: "bar" };

/** The height at which a shot that arrived struck or passed her (m): null if it struck another or fell in a splash. */
function heightOf(world: World, d: Record<string, unknown>): number | null {
  if (d.kind === "strike") return d.struck === ours(world).id ? Number(d.z ?? 0) : null;
  return d.kind === "passed" ? Number(d.z ?? 0) : null;
}

/** The most of a list, ties to the latest. */
function most<T>(xs: readonly T[]): T | null {
  let best: T | null = null, n = 0;
  const count = new Map<T, number>();
  for (const x of xs) {
    const c = (count.get(x) ?? 0) + 1;
    count.set(x, c);
    if (c >= n) { n = c; best = x; }
  }
  return best;
}

/**
 * Each step, after the shot has flown (world.ts): every enemy shot whose first fall was at our ship is heard, and
 * what she is firing is judged again from her last volley.
 */
export function watchEnemyFire(world: World, shot: readonly GameEvent[]): void {
  const me = ours(world);
  for (const e of shot) {
    const d = e.data;
    if (e.type !== "ShotFell" || !d || d.target !== me.id || d.by === me.id) continue;
    const by = String(d.by);
    const f = ((me.enemyFire ??= {})[by] ??= { heard: [], heights: [], shot: "round", aim: "hull", at: world.t, changes: 0 });
    const heard = HEARD[d.shot as ShotKind] ?? "round", z = heightOf(world, d);
    f.heard.push({ t: world.t, shot: heard });
    if (d.notional) f.umpires = true;
    else delete f.umpires;
    if (z !== null) f.heights = [...f.heights, { z, shot: heard }].slice(-HEIGHTS_KEPT);
  }
  for (const f of Object.values(me.enemyFire ?? {})) {
    f.heard = f.heard.filter((h) => world.t - h.t <= VOLLEY_S + 1e-9);
    if (f.heard.length < 2) continue;
    const shot = most(f.heard.map((h) => h.shot))!, top = hullTopOf(me.cls) + HIGH_ABOVE;
    let aim: FireAim;
    if (shot !== f.shot) {
      // A new shot flies otherwise: the heights of the old say nothing of it. Its aim is the most of its own first
      // heights (two at least: till then he waits to say what she is firing and where).
      const own = f.heights.filter((h) => h.shot === shot);
      if (own.length < 2) continue;
      f.heights = own;
      aim = own.filter((h) => h.z >= top).length * 2 > own.length ? "rigging" : "hull";
    } else {
      const high = f.heights.filter((h) => h.z >= top).length, n = f.heights.length;
      aim = n < HEIGHTS_LEAST ? f.aim : f.aim === "hull" ? (high >= CHANGE_SHARE * n ? "rigging" : "hull") : (n - high >= CHANGE_SHARE * n ? "hull" : "rigging");
    }
    if (shot === f.shot && aim === f.aim) continue;
    Object.assign(f, { shot, aim, at: world.t, changes: f.changes + 1 });
  }
}

/** The first lieutenant's: a change in an enemy's shot or aim, told once, soon after the volley that showed it. */
export function enemyFireChecks(world: World): Seen[] {
  const out: Seen[] = [];
  for (const [id, f] of Object.entries(ours(world).enemyFire ?? {})) {
    if (!f.changes || world.t - f.at > TELL_WITHIN) continue;
    const spoken = spokenName(world, id), name = spoken ? targetName(spoken) : null;
    out.push(noticed("enemy-shot", {
      grace: GRACE_S, matter: `${id}#${f.changes}`, proposal: null,
      facts: { shot: f.shot, aim: f.aim, ...(name ? { name } : {}), ...(f.shot === "round" && f.aim === "hull" ? { back: "yes" } : {}), ...(f.umpires ? { umpires: "yes" } : {}) },
    }));
  }
  return out;
}
