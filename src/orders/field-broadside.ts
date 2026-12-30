/**
 * Her broadside turned to the field-piece (docs/design/the-pilots-channel.md, "Her broadside turned to it"; the user, 2026-12-30: "He suggests it"). At anchor in the pool and afloat, with the
 * gun firing into her and few or none of hers bearing on it, the first lieutenant proposes once, after its first shots, to turn her with the sweeps.
 *
 * The men at the sweeps are the after guns' crews: turned, and held so by them, she fires three guns of nine. So the sweeps are laid in as soon as she is round, and the men go back. She rides
 * to her anchor with that side to the beach, or near it. Just afloat and free to swing, she comes round to it by herself in eight or ten minutes, and no later for want of the sweeps than would
 * matter: he lets her, and says nothing. It is with her head held elsewhere by the sweeps that she wants turning.
 */
import { norm180, norm360 } from "../core/angles.ts";
import { bearingTo, rangeTo } from "../core/relative.ts";
import { TO_THE_BAR } from "./channel-sand.ts";
import { barWater } from "./channel.ts";
import { fieldPiece, FIELD_PIECE, gunsBearing, gunServed } from "./field-gun.ts";
import { noticed } from "./findings.ts";
import type { Seen } from "./officers.ts";
import { cannotSweep, inSweeps, sweepsOut, sweepsPulling } from "./sweeps.ts";
import type { GameEvent } from "./types.ts";
import { envOf, ours, type World } from "./world.ts";

/** Its first shots: so long after it opened (s), two in the dark. And with less than this before she may weigh for the bar (s), turning her is not worth the while. ESTIMATES. */
const FIRST_SHOTS = 180, WORTH = 600;
/** Free to swing to her anchor, he gives her so long to do it (s): measured, she wants seven to ten minutes. And her head ordered within this of square (deg), her guns will bear. ESTIMATES. */
const SWINGS = 900, SQUARE = 20;
/** Turned to within this of the heading (deg), and swinging no faster than this (deg/s), she is round: laid in while she swung, she ran on past it till no gun bore. ESTIMATES. */
const ROUND = 8, STEADIED = 0.12;
/** How fast she swings (deg/s, + to starboard). */
const swinging = (world: World): number => (ours(world).ship.r * 180) / Math.PI;

/** The heading that brings a broadside square to it, to the point of the compass: of the two, the one nearer to where she rides, head to wind. */
function heading(world: World): number {
  const v = ours(world), to = bearingTo(v.ship, fieldPiece(world)!), wind = envOf(world, v.ship).wind.dir;
  const h = [to + 90, to - 90].sort((a, b) => Math.abs(norm180(a - wind)) - Math.abs(norm180(b - wind)))[0]!;
  return norm360(Math.round(h / 11.25) * 11.25);
}

/** The bar will have water by the time that she is down to it: from then it is the time to weigh. */
const mayWeigh = (world: World): number => (barWater(world)?.from ?? -Infinity) - TO_THE_BAR;

/** The first lieutenant's: to turn her broadside to it. */
export function broadsideChecks(world: World): Seen[] {
  const v = ours(world), b = fieldPiece(world), left = mayWeigh(world) - world.t;
  if (!b || world.channel?.night?.gun?.broadside || !gunServed(world) || b.opened === undefined || world.t - b.opened < FIRST_SHOTS || rangeTo(b, v.ship) > FIELD_PIECE.field!.reach) return [];
  if (v.ship.aground || !v.crew.moored || !v.quarters || v.anchors?.some((a) => a.work || a.spring) || (!sweepsOut(v) && cannotSweep(world, v)) || !v.cls.sweeps) return [];
  // Nearly time to weigh, it is that he asks; told no to it, she is to lie here longer.
  if (left < WORTH && !(left <= 0 && world.officers.memory["time-to-weigh|morning"])) return [];
  const all = (v.cls.armament ?? []).length / 2, to = heading(world), held = sweepsOut(v), helm = v.crew.helm.order;
  if (gunsBearing(world, b) * 2 >= all || (held && helm.kind === "course" && Math.abs(norm180(helm.heading - to)) < SQUARE)) return [];
  return [noticed("broadside-offered", { grace: held ? 0 : SWINGS, matter: b.id, facts: { heading: String(to), ...(held ? { out: "yes" } : {}), bears: String(gunsBearing(world, b)), side: norm180(bearingTo(v.ship, b) - to) > 0 ? "starboard" : "larboard" }, proposal: { kind: "sweeps", work: "out", turn: to, guns: true } })];
}

/** Turned for her guns, and not yet time to weigh: the master does not ask to have her head turned out again. */
export const heldForGuns = (world: World): boolean => !!world.channel?.night?.gun?.broadside && gunServed(world) && world.t < mayWeigh(world);

/** Each step: she is round, and the sweeps are laid in, that their men may go back to the guns. */
export function stepBroadside(world: World): GameEvent[] {
  const v = ours(world), s = v.sweeps, g = world.channel!.night?.gun, b = fieldPiece(world), helm = v.crew.helm.order;
  if (!s || s.forGuns === undefined || !g || !b) return [];
  // Ordered otherwise since, the sweeps are the captain's.
  if (!sweepsOut(v) || helm.kind !== "course" || Math.abs(norm180(helm.heading - s.forGuns)) > 1) { delete s.forGuns; return []; }
  g.broadside = true;
  if (!sweepsPulling(world, v) || Math.abs(norm180(s.forGuns - v.ship.heading)) > ROUND || Math.abs(swinging(world)) > STEADIED) return [];
  delete s.forGuns;
  inSweeps(world, v);
  return [{ t: world.t, type: "ShutIn", significance: 2, data: { what: "round", bears: gunsBearing(world, b), side: norm180(bearingTo(v.ship, b) - v.ship.heading) > 0 ? "starboard" : "larboard" } }];
}
