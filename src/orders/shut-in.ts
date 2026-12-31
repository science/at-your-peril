/**
 * A night shut in among the sands of the pilot's channel (docs/design/the-pilots-channel.md, "The field gun"), lived through and not told: from the hour the tide leaves her
 * till she is out over the bar on the morning's, or is lost.
 *
 * - **The first lieutenant's work,** if he is told to see to it (`readyForSand`): her water started, the bowers carried out over the sand at low water and hove on with the flood, and
 *   the sand dug from about her, whichever of them she wants (channel-sand.ts, `morningTide`).
 * - **The French:** found, looked at by a horseman, and the field-piece brought (field-gun.ts). What is told is what is seen from her deck.
 * - **The day:** on the sand when it breaks, she is seen by the whole of that shore, and the coast is warned of her (`Channel.seen`); and so she is afloat, if she is inside the bar yet (both the user, 2026-12-30).
 * - **Her end:** filled by her leaks; or in the daylight, when the morning's water has gone from the bar, or has fallen so far about her on the sand that nothing will bring her off.
 */
import * as Maths from "../core/maths.ts";
import { depthAt, tideTurns } from "../coast/coast.ts";
import { rangeTo } from "../core/relative.ts";
import { fieldPiece, drawHours, gunPlace, gunsBearing, gunServed, placeGun, FIELD_PIECE, type FieldGun } from "./field-gun.ts";
import { morningTide, onSand, shutIn, type Means } from "./channel-sand.ts";
import { heaveTo, tackleOf, type AnchorState } from "./anchors.ts";
import { barWater, outsideTheBar } from "./channel.ts";
import { soldiersOf } from "./ferry.ts";
import { startWater } from "./lighten.ts";
import { stepBroadside } from "./field-broadside.ts";
import { momentOf } from "./clarity.ts";
import { DAYLIGHT_LUX, luxAt } from "../weather/light.ts";
import { wellFeet } from "./water.ts";
import type { GameEvent } from "./types.ts";
import { ours, type World } from "./world.ts";

export interface ShutNight {
  /** Low water, and the top of the morning's tide (game time, s). */
  low: number;
  high: number;
  /** The first lieutenant is seeing to her, and by what means. */
  readied?: Means[];
  /** The bowers are out and the sand dug; and they are heaving. */
  dug?: true;
  hove?: true;
  /** She has sat there till the sands were bare. */
  sat?: true;
  gun?: FieldGun;
  lost?: "filled" | "daylight";
}

/** The sands are bare from so long before low water (s), and whoever is on them then is seen. ESTIMATE. */
const BARE = 40 * 60;
/** Broad day on the 29th of November (game time, s): seven o'clock. */
const DAY = 23 * 3600;
/** The night is over at midnight, for the light that comes next: the evening's is not the day that she is seen by. And how often it is looked for (s). */
const MIDNIGHT = 16 * 3600, LOOKS = 30;
/** So much water in her (ft), three quarters of her depth of hold, and she is lost. ESTIMATE. */
export const FILLED = 9;
/** The bowers are carried so far out over the sand (m); they heave when she lacks no more than this (m). And the sand dug from about her, how deep (m). ESTIMATES. */
const CARRIED = 90, HEAVES = 0.5;
const DUG = 0.35;
/** No misses are told after so many. */
const MISSES = 2;

/** Not to go tonight: the bar shut on her, or fast on a bank with no more tide to come. */
const caught = (world: World): boolean => { const sand = onSand(world); return !!shutIn(world) || (!!sand && !sand.lifts); };

/** "See to her": what he will do, by where she lies. The captain plays on. */
export function readyForSand(world: World): Means[] {
  const n = nightOf(world), means = morningTide(world).means;
  if (!n) return means;
  n.readied = means;
  if (means.includes("water")) startWater(world, ours(world));
  return means;
}

function nightOf(world: World): ShutNight | null {
  const c = world.channel!;
  if (c.night) return c.night;
  // Fast on the sand with the tide's last few minutes to run, the night is still the one after it: told then to see to her he did nothing, and asked again every minute (T284).
  const turns = tideTurns(world, world.t, 26 * 3600), low = turns.find((x) => x.kind === "low"), high = turns.find((x) => x.kind === "high" && !!low && x.t > low.t);
  return low && high ? (c.night = { low: low.t, high: high.t }) : null;
}

/** The two bowers carried out on men's shoulders to the deep water, and the sand dug from about her. */
function atLowWater(world: World, n: ShutNight): void {
  const v = ours(world), sand = onSand(world);
  n.dug = true;
  if (n.readied!.includes("dig")) (v.lightened ??= {}).dug = { deep: DUG, x: v.ship.x, y: v.ship.y };
  if (!sand || !n.readied!.includes("bowers")) return;
  const b = (sand.clear * Math.PI) / 180, ahead = Math.abs(((sand.clear - v.ship.heading + 540) % 360) - 180) <= 90;
  for (const a of tackleOf(v)) {
    if ((a.id !== "best-bower" && a.id !== "small-bower") || a.where === "down" || a.where === "laying-out" || a.where === "weighing" || a.where === "slipped") continue;
    Object.assign(a, { where: "down", bent: true, at: { x: v.ship.x + CARRIED * Maths.sin(b), y: v.ship.y + CARRIED * Maths.cos(b) }, lead: ahead ? "bow" : "stern", hauls: true, out: CARRIED, bitten: true, dragging: false, letGoAt: world.t, tension: 0, mean: 0, watch: 0, peak: 0, phase: 0 } satisfies Partial<AnchorState>);
    delete a.work; delete a.last;
  }
}

/** Day breaks as the almanac has it, which is when the watch says so (sky-watch.ts). */
function dayBreaking(world: World): boolean {
  if (world.t < MIDNIGHT || world.t % LOOKS !== 0) return false;
  const day = (back: number) => luxAt(world.origin, momentOf(world) - back * 1000) >= DAYLIGHT_LUX;
  return day(0) && !day(LOOKS);
}

/** One step of it. Nothing is drawn from the world's dice. */
export function stepShutIn(world: World): GameEvent[] {
  const c = world.channel!, v = ours(world), t = world.t, out: GameEvent[] = [];
  if (c.over || c.night?.lost) return out;
  // Lifted for a moment, and not yet called afloat, she is on it still. So high on it that she will be lost there, he says nothing of what the batteries will hear.
  const sits = !!v.ship.aground || v.clearSince !== undefined;
  if (dayBreaking(world) && (sits || !outsideTheBar(world))) {
    c.seen = sits ? true : "afloat";
    if (sits ? (v.ship.aground?.lacking ?? 0) <= HEAVES : !shutIn(world)) out.push({ t, type: "ShutIn", significance: 2, data: { what: "day", ...(sits ? {} : { afloat: true }) } });
  }
  if (!c.night && (t % 30 !== 0 || !caught(world) || !nightOf(world))) return out;
  const n = c.night!, tell = (what: string, significance: 1 | 2, data: Record<string, unknown> = {}) => out.push({ t, type: "ShutIn", significance, data: { what, ...data } });
  if (!n.sat) {
    // Off again, or out after all, before the sands were bare: no night of it.
    if (!v.ship.aground && t % 30 === 0 && !caught(world)) { delete c.night; return out; }
    if (t < n.low - BARE || (!v.ship.aground && !shutIn(world))) return out;
    n.sat = true;
  }
  if (n.readied && !n.dug && t >= n.low) {
    const did = n.readied.filter((m) => m === "bowers" || m === "dig");
    atLowWater(world, n);
    if (did.length) tell("low-water", 1, { means: did });
  }
  if (n.dug && !n.hove && t > n.low && v.ship.aground && v.ship.aground.lacking <= HEAVES && n.readied!.includes("bowers")) {
    n.hove = true;
    // Both cables are brought to; if she does not come he says so once, and not of each.
    tackleOf(v).filter((a) => a.hauls && a.where === "down").forEach((a, i) => { heaveTo(world, v, a.id, 10); if (i && a.work?.kind === "heave") a.work.standTold = true; });
    tell("heaves", 1);
  }
  out.push(...stepGun(world, n), ...stepBroadside(world));
  // Her end.
  if (wellFeet(v) >= FILLED && fieldPiece(world)) n.lost = "filled";
  // Only just on the sand, and with water on the bar yet, she may be hove off and got out: she was given up for lost at seven whatever she lacked (the user, 2026-12-30).
  else if (t >= DAY && t > n.high && t % 30 === 0 && (shutIn(world) || (v.ship.aground && (v.ship.aground.lacking > HEAVES || (barWater(world)?.from ?? 0) > t)))) n.lost = "daylight";
  if (n.lost) tell("lost", 2, { how: n.lost, aground: !!v.ship.aground });
  return out;
}

function stepGun(world: World, n: ShutNight): GameEvent[] {
  const v = ours(world), t = world.t, out: GameEvent[] = [], tell = (what: string, significance: 1 | 2, data: Record<string, unknown> = {}) => out.push({ t, type: "ShutIn", significance, data: { what, ...data } });
  // Beyond the reach of any gun on that beach, nobody brings one: they look at her, and wait for the day.
  if (!n.gun) { if (!n.sat || t > n.low || depthAt(world, v.ship) > 0.1 || !gunPlace(world)) return out; n.gun = drawHours(world, n.low); }
  const g = n.gun, men = soldiersOf(world)?.ferried?.aboard ? { soldiers: true } : {};
  if (g.told === 0 && t >= g.found) { g.told = 1; tell("lanterns", 1); }
  if (g.told === 1 && t >= g.horseman) { g.told = 2; tell("horseman", 2, { ...men, hours: (g.opens - t) / 3600 }); }
  if (g.told === 2 && t >= g.team) {
    g.told = 3;
    const b = placeGun(world, g);
    if (b) tell("team", 2, { bearing: bearing(world), yards: yards(world), bears: gunsBearing(world, b), aground: !!v.ship.aground });
  }
  const b = fieldPiece(world);
  if (!b) return out;
  // Where the first of them went that missed her, as the deck hears it go.
  for (const f of b.missed?.splice(0) ?? []) if ((g.misses ?? 0) < MISSES) { g.misses = (g.misses ?? 0) + 1; tell("miss", 1, { over: f > 0 }); }
  if (!g.clear && b.opened !== undefined && gunServed(world) && rangeTo(b, v.ship) > FIELD_PIECE.field!.reach) { g.clear = true; tell("clear", 1); }
  return out;
}

const bearing = (world: World): number => { const b = fieldPiece(world)!, me = ours(world).ship; return (Maths.atan2(b.x - me.x, b.y - me.y) * 180) / Math.PI; };
const yards = (world: World): number => rangeTo(fieldPiece(world)!, ours(world).ship) / 0.9144;
