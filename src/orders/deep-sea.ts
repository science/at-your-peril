/**
 * The deep-sea lead (docs/design/the-coast.md, section 4: "offshore, with the ship hove to"; the pickup at the chart,
 * 2026-12-18): where the hand line finds no bottom, the deep-sea lead, a heavier lead on a line of a hundred fathoms
 * and more, passed aft along the side and let go from forward with her way off, brings up the depth and the bottom.
 * The master offers it when the hand lead finds no bottom where the chart gives soundings (pilotage.ts), and the
 * captain may order it ("get a cast of the deep-sea lead"). She is hove to for it if she has way on.
 *
 * ESTIMATES, as no source read gives them: the line, a hundred fathoms; four minutes from her way coming off to the
 * depth called (the line passed along, the men stationed, the lead let go and the line hauled in to the depth); a
 * fathom's error, one standard deviation, for the stretch and the drift of so long a line.
 */
import * as Maths from "../core/maths.ts";
import { toKnots } from "../core/units.ts";
import { numberWords } from "../core/words.ts";
import { Rng } from "../core/rng.ts";
import { bottomAt, depthAt, type Bottom } from "../coast/coast.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import { reachTo } from "./chart.ts";
import { FATHOM, armingWords, keepCast, type Cast } from "./lead.ts";
import { noteCast } from "./chart-notes.ts";
import { issueOrder, issueOrders } from "./orders.ts";
import type { OrderSpec } from "./types.ts";
import { ours, seedFor, type GameEvent, type Vessel, type World } from "./world.ts";

/** The deep-sea line (fathoms, ESTIMATE). */
export const DEEP_LINE_FATHOMS = 100;
/** From her way coming off to the depth called (s, ESTIMATE). */
const DEEP_CAST_S = 240;
/** Under this through the water (kn) her way is off enough for the deep-sea lead. */
const DEEP_KN = 1;
/** The deep-sea leadsman's error, one standard deviation (fathoms, ESTIMATE). */
const DEEP_ERROR_FM = 1;
/** Her way not off in this long (s), the cast is given up and the captain told. */
const DEEP_GIVE_UP_S = 1200;

/** A cast of the deep-sea lead asked for: when, and once her way was off, when the depth will be called. */
export interface DeepSea { asked: number; due?: number; /** The passage she was hove to on for it, taken up again after (T218). */ stand?: OrderSpec }

const wayOn = (v: Vessel) => toKnots(Maths.hypot(v.ship.u, v.ship.v));

/** "A cast of the deep-sea lead": she is hove to for it if she has way on; the master's answer. */
export function deepSeaLead(world: World, v: Vessel): string {
  if (v.deepSea) return "The deep-sea lead's being got along, sir.";
  v.deepSea = { asked: world.t };
  const hoveTo = v.order?.spec.kind === "heave-to" || v.crew.manoeuvre?.kind === "heave-to";
  if (wayOn(v) >= DEEP_KN && !v.crew.moored && !hoveTo) {
    const was = v === ours(world) && v.order?.status === "active" && v.order.spec.kind === "make-for" ? v.order.spec : null;
    issueOrder(world, { kind: "heave-to" });
    if (was) v.deepSea.stand = was;
    return "Aye aye, sir. I'll heave her to for the deep-sea lead.";
  }
  return "Aye aye, sir: the deep-sea lead.";
}

/** The deep-sea lead each step: the cast falls due once her way is off, or is given up. */
export function stepDeepSea(world: World, v: Vessel): GameEvent[] {
  const d = v.deepSea;
  if (!d) return [];
  if (d.due === undefined) {
    if (wayOn(v) < DEEP_KN) d.due = world.t + DEEP_CAST_S;
    else if (world.t - d.asked > DEEP_GIVE_UP_S) {
      delete v.deepSea;
      return [{ t: world.t, type: "DeepSeaGivenUp", significance: 2, data: {} }];
    }
    return [];
  }
  if (world.t < d.due) return [];
  delete v.deepSea;
  // The passage she was on, taken up again, unless the captain has given an order since.
  const on = d.stand?.kind === "make-for" && v.crew.manoeuvre?.kind === "heave-to" ? d.stand : null;
  v.deepSounded = world.t;
  const at = { x: v.ship.x, y: v.ship.y };
  // His own dice for the cast, drawn from the world's state without moving it, as the hand lead's are.
  const read = depthAt(world, at) / FATHOM + DEEP_ERROR_FM * new Rng(seedFor(world.rng, `${v.id}:deep-sea:${world.t}`)).normal();
  const fathoms = read > DEEP_LINE_FATHOMS ? null : Math.max(0, Math.round(read));
  const bottom: Bottom | undefined = fathoms === null ? undefined : bottomAt(world, at);
  v.sounded = { t: world.t, fathoms, ...(bottom ? { bottom } : {}) };
  const reckoned = v === ours(world) && world.reckoned ? reckonedOf(world) : null;
  const cast: Cast = { t: world.t, x: at.x, y: at.y, fathoms, ...(bottom ? { bottom } : {}), ...(reckoned ? { reckoned } : {}) };
  keepCast(v, cast);
  if (reckoned) { reachTo(world, reckoned); noteCast(world, cast, DEEP_LINE_FATHOMS); }
  if (on) issueOrders(world, [on], v);
  return [{ t: world.t, type: "DeepSounding", significance: 2, data: { fathoms, ...(bottom ? { bottom } : {}), x: at.x, y: at.y, ...(on ? { on: on.name } : {}) } }];
}

/** The depth by the deep-sea lead as the master reports it. */
export function deepSoundingWords(fathoms: number | null, bottom?: Bottom): string {
  if (fathoms === null) return "No bottom with the deep-sea line, sir, at a hundred fathoms.";
  const depth = `By the deep-sea lead, ${numberWords(fathoms)} fathom${fathoms === 1 ? "" : "s"}, sir.`;
  return bottom ? `${depth} ${armingWords(bottom)}` : depth;
}
