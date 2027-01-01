/**
 * The officers at the guns (gunnery.md, section 8; D10): what is reported to our captain of his guns
 * and of the ship he fights, without being asked.
 *
 * - The lieutenant of the main deck: "Starboard guns bear, sir", as she comes into a battery's arc
 *   within what its guns carry at their full elevation (`carry`): the guns fired as they bear reach
 *   her from there, though few shot strike at such a range. If that side is not run out he says so,
 *   and which side is.
 * - The first lieutenant: "She'll bear on the starboard side in two minutes, sir", from dead reckoning
 *   of both ships on their present courses and speeds.
 * - The lieutenant of the deck: what the heel does to his guns as they fire: laid at the carriage's
 *   limit, the weather guns fire over her and the lee guns fall short.
 * - The officer of the watch: what can be seen of her: her sails flying loose, their sheets let fly by
 *   the umpire's ruling, and her fire slackening.
 *
 * The master's warnings (a rake coming, the heel against the side engaged) are findings he asks the
 * captain about: lieutenant.ts. Everything here is for our ship alone, and none of it draws from the RNG.
 */
import { norm180 } from "../core/angles.ts";
import { rangeTo, relativeBearing } from "../core/relative.ts";
import type { Pt } from "../core/shapes.ts";
import { groundVelocity } from "../sailing/apparent.ts";
import { GUN_KINDS, printedGraze, type GunSide } from "../ship/guns.ts";
import { nameOfSails } from "../ship/groups.ts";
import type { ShipClass } from "../ship/types.ts";
import { bears, broadsideReady, broadsideWithin, targetName } from "./firing.ts";
import { gunsOf } from "./guns.ts";
import { fireToldLately } from "./seen.ts";
import { clearedForAction, engaged } from "./quarters.ts";
import { DT, ours, type GameEvent, type Vessel, type World } from "./world.ts";
import { streamAt } from "../coast/streams.ts";
import { knownOf, spokenName } from "./known.ts";

/** What has been told, so each thing is told once. Kept with our guns, so it is cloned with the world. */
export interface GunReports {
  /** Since when she has borne on each side (s), as last seen. */
  bore: Partial<Record<GunSide, number>>;
  /** When she last ceased to bear on each side. */
  gone: Partial<Record<GunSide, number>>;
  /** When the first lieutenant last said she would bear. */
  willBear?: number;
  /** When it was last said that she would bear on each side. Not again for that side till she has borne on the other, or for SAID_AGAIN: two ships circling, it was said twenty-five times in a fight. */
  saidOf?: Partial<Record<GunSide, number>>;
  /**
   * His last forecast that she will bear: the side, when he said she would (s), and how far ahead that was. Told once
   * for each time she comes to that side (ticket T30); again only when she has borne on it since, when the time she
   * will bear moves by more than half the lead, or when she was lost and found (the play of seed 27205).
   */
  forecast?: { side: GunSide; at: number; lead: number; slipped?: true; minutes?: number };
  /** The ship these reports are of: another enemy, and they begin again (T127). */
  of?: string;
  /** The ship last said to bear: another is named when she bears (T127, the agent's UAT: "Larboard guns bear" twice, the second the Furet). */
  lastBore?: string;
  /** When each side's firing over or short was last told, by "side how". */
  laidOff?: Record<string, number>;
  /** Her sails seen flying loose. */
  letFly?: string[];
  /** Her fire, counted in windows of SLACK_WINDOW: this window's shot and seconds she bore on us, and the last window's. */
  fire?: { since: number; shots: number; bore: number; prev: { shots: number; bore: number } | null; slack: boolean };
}

/** So long before he says again that she will bear on a side, she not having borne on the other since (s). ESTIMATE. */
const SAID_AGAIN = 900;
/** She must have ceased to bear this long (s) before her bearing again is told: no repeats as she hangs on the edge of the arc. */
export const REBEAR = 60;
/** The first lieutenant looks this far ahead (s), in these steps, and speaks when she will bear within WILL_BEAR_TELL. */
export const WILL_BEAR_LOOK = 180;
const WILL_BEAR_STEP = 10;
export const WILL_BEAR_TELL = 120;
/** Under this tilt of the deck (deg) a gun laid to its limit is at the edge of its reach, and the heel goes unnamed: ESTIMATE (ticket T30). */
export const SMALL_HEEL = 4;
/** Turning faster than this (rad/s), we are mid-turn: the reckoning holds our head fixed, and he says nothing. */
const TURNING = (0.5 * Math.PI) / 180;
/** Firing over or short is told again for a side after this long (s). */
export const LAID_OFF_AGAIN = 300;
/** Her fire is weighed over windows this long (s): slackening when a window's shot falls to half the last one's, she bearing on us through most of both. */
export const SLACK_WINDOW = 180;
const SLACK_MIN_SHOTS = 6;
const SLACK_BORE = 0.8;

const SIDES = ["starboard", "larboard"] as const;

/** The mark out of every run-out gun's arc this long (s), with rounds in the guns, before the first lieutenant says so. */
export const MARK_GONE = 60;

/** The ship our guns are to fight: their target if it is a ship, else the one engaged at quarters. */
export function enemyOf(world: World): Vessel | null {
  const me = ours(world), id = gunsOf(me).target ?? engaged(world);
  return world.ships.find((v) => v !== me && v.id === id) ?? null;
}

/** How far her guns carry at their full elevation (m): the farthest of their first grazes. */
export function carry(v: Vessel): number {
  let reach = CARRY.get(v.cls);
  if (reach === undefined) {
    reach = Math.max(0, ...(v.cls.armament ?? []).map((g) => { const k = GUN_KINDS[g.kind]!; return printedGraze(k, "round", k.elevation.up, g.sill ?? 0); }));
    CARRY.set(v.cls, reach);
  }
  return reach;
}

/** Each class's carry: asked every step, and the same for every ship of the class (T16). */
const CARRY = new WeakMap<ShipClass, number>();

/** The widest arc (deg off the beam) of each side's guns still mounted. */
function arcs(v: Vessel): Partial<Record<GunSide, number>> {
  const st = gunsOf(v), out: Partial<Record<GunSide, number>> = {};
  for (const g of v.cls.armament ?? []) {
    if (st.state[g.id]?.dismounted) continue;
    out[g.side] = Math.max(out[g.side] ?? 0, GUN_KINDS[g.kind]!.train);
  }
  return out;
}

/** The side whose arc holds `at`, seen from a ship at this pose; or null. */
function sideIn(pose: Pt & { heading: number }, at: Pt, arc: Partial<Record<GunSide, number>>): GunSide | null {
  const rel = relativeBearing(pose, at);
  for (const side of SIDES) {
    const a = arc[side];
    if (a !== undefined && Math.abs(norm180(rel - (side === "starboard" ? 90 : -90))) <= a) return side;
  }
  return null;
}

/** The sides she is run out (or running out) on. */
function runOut(v: Vessel): Set<GunSide> {
  const st = gunsOf(v);
  return new Set((v.cls.armament ?? []).filter((g) => !st.state[g.id]?.dismounted && st.state[g.id]?.want === "run-out").map((g) => g.side));
}

/** Dead reckoning: the first time within the look ahead that she comes into an arc within reach, and the side; or null. */
function willBear(world: World, me: Vessel, her: Vessel, arc: Partial<Record<GunSide, number>>, reach: number): { side: GunSide; inSeconds: number } | null {
  const a = groundVelocity(me.ship, streamAt(world, me.ship)), b = groundVelocity(her.ship, streamAt(world, her.ship));
  for (let s = WILL_BEAR_STEP; s <= WILL_BEAR_LOOK; s += WILL_BEAR_STEP) {
    const mine = { x: me.ship.x + a.east * s, y: me.ship.y + a.north * s, heading: me.ship.heading };
    const hers = { x: her.ship.x + b.east * s, y: her.ship.y + b.north * s };
    if (rangeTo(mine, hers) > reach) continue;
    const side = sideIn(mine, hers, arc);
    if (side) return { side, inSeconds: s };
  }
  return null;
}

/**
 * Firing as they bear at the mark of a gunnery exercise, she may drift until it lies out of every gun's
 * arc, and the guns wait with a round in each. A minute after it went out of the arcs of the guns run
 * out the first lieutenant says so, once, until it bears again (the-mark-scored.md, K6).
 */
export function stepMarkBearing(world: World): GameEvent[] {
  const me = ours(world), st = me.guns, ex = world.exercise;
  if (!st) return [];
  const firing = ex?.kind === "mark" && !ex.progress.finished && st.fire === "as-they-bear" && st.target === ex.mark.target && clearedForAction(world, me);
  const mark = firing ? world.objects.find((o) => o.id === st.target) : undefined;
  if (!mark) { delete st.markGone; return []; }
  const out = (me.cls.armament ?? []).filter((g) => !st.state[g.id]?.dismounted && st.state[g.id]?.want === "run-out");
  if (out.some((g) => bears(me, g, mark))) { delete st.markGone; return []; }
  const gone = (st.markGone ??= { since: world.t, told: false });
  if (gone.told || world.t - gone.since < MARK_GONE) return [];
  const guns = Object.values(st.state).filter((s) => s.fired && (s.loaded || s.busy?.load)).length; // the rounds the exercise waits for
  if (!guns) return [];
  gone.told = true;
  return [{ t: world.t, type: "MarkNoLongerBears", significance: 2, data: { name: targetName(mark.name), guns } }];
}

/**
 * One step of the reports: `mine` are the events aboard our ship this step, `hers` those aboard the
 * ship we fight. Nothing unless we are cleared for action against a ship.
 */
export function stepGunReports(world: World, mine: readonly GameEvent[], hers: readonly GameEvent[]): GameEvent[] {
  const me = ours(world), st = me.guns;
  if (!st) return [];
  const her = enemyOf(world);
  if (!her || !clearedForAction(world, me)) { delete st.reports; return []; }
  const r = (st.reports ??= { bore: {}, gone: {} });
  // Another enemy: where the last one bore, and his forecast of her, are nothing to this one.
  if (r.of !== her.id) { r.bore = {}; r.gone = {}; delete r.forecast; delete r.saidOf; r.of = her.id; }
  const t = world.t, events: GameEvent[] = [], name = spokenName(world, her.id) ?? her.ship.name; // as our people call her (T184)
  const arc = arcs(me), reach = carry(me);
  const range = rangeTo(me.ship, her.ship);
  const bearing = range <= reach ? sideIn(me.ship, her.ship, arc) : null;
  const out = runOut(me);
  // Lost from sight, his forecast goes with her: found, she is a new coming (the play of seed 27205).
  if (knownOf(me, her.id)?.lostAt !== undefined) { delete r.forecast; delete r.saidOf; }

  // The lieutenant of the main deck: she bears.
  for (const side of SIDES) {
    if (bearing === side) {
      if (r.bore[side] !== undefined) continue;
      // Firing by broadsides or held, a side run out bears when its broadside would go, not by the longest gun (T147, 1).
      const broadside = (st.fire === "by-broadside" || st.fire === "held") && out.has(side);
      if (broadside && !broadsideWithin(me, side, her.ship, t)) continue;
      const lately = r.gone[side] !== undefined && t - r.gone[side]! < REBEAR;
      r.bore[side] = t;
      delete r.saidOf?.[side === "starboard" ? "larboard" : "starboard"];
      // Her coming to this side is over: the next is another.
      if (r.forecast?.side === side) delete r.forecast;
      delete r.gone[side];
      // Firing as they bear on a side run out, the guns themselves say it.
      if (lately || (st.fire === "as-they-bear" && out.has(side))) continue;
      // A ready broadside goes at once, or, held, says itself that it bears (firing.ts, tellReady): no word from him.
      if (broadside && broadsideReady(st, me, side, t)) continue;
      const other = side === "starboard" ? "larboard" : "starboard";
      const ready = out.has(side) ? "out" : out.has(other) ? "other" : "in";
      // In a yaw the captain ordered she is turned to bear: said, and the game runs on (the coordinator's default 4, 2026-12-19).
      const named = r.lastBore !== undefined && r.lastBore !== her.id;
      r.lastBore = her.id;
      events.push({ t, type: "GunsBear", significance: 2, data: { side, name, ready, ...(ready === "other" ? { other } : {}), ...(me.yaw ? { yawing: true } : {}), ...(named ? { named: true } : {}) } });
    } else if (r.bore[side] !== undefined) {
      delete r.bore[side];
      r.gone[side] = t;
    }
  }

  // The first lieutenant: she will bear, by dead reckoning. Not as she hangs on the edge of the arc,
  // and not again until his last forecast is long past.
  const lately = SIDES.some((s) => r.gone[s] !== undefined && t - r.gone[s]! < REBEAR);
  // Not again for the same coming (ticket T30), nor while we are turning, when the reckoning says nothing true.
  if (!bearing && !lately && Math.abs(me.ship.r) < TURNING) {
    const soon = willBear(world, me, her, arc, reach), f = r.forecast;
    const at = soon ? t + soon.inSeconds : 0;
    // Sooner by more than half his lead, he says it again; later (she is not coming as he reckoned), once for her coming.
    // Not in the same words again (21's nerve playtest, 2026-12-19: "in a minute" twice in one minute).
    const minutes = soon ? Math.max(1, Math.round(soon.inSeconds / 60)) : 0, same = !!f && f.side === soon?.side && f.minutes === minutes;
    // Nor later in the same words (T127, the agent's UAT: "in two minutes" at 09:02 and again at 09:03).
    // Nor sooner again within the minute that he said it would be later: to and fro, he waits to see (mission-1-newcomer.md).
    const wavers = !!f?.slipped && r.willBear !== undefined && t - r.willBear < REBEAR;
    const sooner = f?.side === soon?.side && !!f && f.at - at > f.lead / 2 && !same && !wavers, later = f?.side === soon?.side && !!f && at - f.at > f.lead / 2 && !f.slipped && !same;
    if (soon && soon.inSeconds <= WILL_BEAR_TELL && (((!f || f.side !== soon.side) && t - (r.saidOf?.[soon.side] ?? -Infinity) >= SAID_AGAIN) || sooner || later)) {
      (r.saidOf ??= {})[soon.side] = t;
      r.willBear = t;
      r.forecast = { side: soon.side, at, lead: soon.inSeconds, minutes, ...(later || f?.slipped && f.side === soon.side ? { slipped: true as const } : {}) };
      events.push({ t, type: "WillBear", significance: 1, data: { side: soon.side, name, minutes, ready: out.has(soon.side) } });
    }
  }

  // The lieutenant of the deck: the heel holds his guns from laying on her.
  for (const e of mine) {
    if (e.type !== "ShotsFired") continue;
    const side = String(e.data!.side);
    for (const how of ["over", "short"] as const) {
      const n = Number(e.data![how] ?? 0), key = `${side} ${how}`;
      if (!n) continue;
      r.laidOff ??= {};
      if (r.laidOff[key] !== undefined && t - r.laidOff[key]! < LAID_OFF_AGAIN) continue;
      r.laidOff[key] = t;
      // The most the deck tilted against the guns so laid (deg): under SMALL_HEEL the heel is not worth naming (ticket T30).
      const shots = ((e.data!.shots as { laid?: string; carriage?: number; elevation?: number }[] | undefined) ?? []).filter((x) => x.laid === how && x.carriage !== undefined && x.elevation !== undefined);
      const heel = shots.length ? Math.max(...shots.map((x) => Math.abs(x.elevation! - x.carriage!))) : undefined;
      events.push({ t, type: "LaidOff", significance: 1, data: { side, how, guns: n, name, ...(heel !== undefined ? { heel } : {}) } });
    }
  }

  // The officer of the watch: her sails flying loose.
  const loose = her.cls.sails.filter((s) => her.ship.sails[s.id]?.letFly && !her.ship.sails[s.id]?.lost).map((s) => s.id);
  const fresh = loose.filter((id) => !(r.letFly ?? []).includes(id));
  r.letFly = loose;
  if (fresh.length) {
    const n = nameOfSails(her.cls, fresh);
    events.push({ t, type: "HerSailsLetFly", significance: 1, data: { name, sails: n.name, plural: n.plural } });
  }

  // The officer of the watch: her fire slackening, weighed while she bore on us.
  const f = (r.fire ??= { since: t, shots: 0, bore: 0, prev: null, slack: false });
  for (const e of hers) if (e.type === "ShotsFired") f.shots += Number(e.data!.guns ?? 0);
  if (range <= carry(her) && sideIn(her.ship, me.ship, arcs(her))) f.bore += DT;
  if (t - f.since >= SLACK_WINDOW) {
    const span = t - f.since, p = f.prev;
    const steady = p && p.bore >= SLACK_BORE * SLACK_WINDOW && f.bore >= SLACK_BORE * span;
    if (steady && p.shots >= SLACK_MIN_SHOTS && f.shots <= p.shots / 2 && !f.slack) {
      f.slack = true;
      // Not said again if the first lieutenant has just said it (T81, 7); the time kept on what our officers have seen of her.
      const seen = her.rulings ? (her.rulings.seenFromUs ??= { upTo: 0, fire: 0, low: false, next: 0 }) : undefined;
      if (!fireToldLately(world, seen)) {
        events.push({ t, type: "HerFireSlackens", significance: 1, data: { name, shots: f.shots, before: p.shots } });
        if (seen) seen.fireAt = t;
      }
    } else if (steady && f.shots > p.shots) f.slack = false;
    f.prev = { shots: f.shots, bore: f.bore };
    f.since = t;
    f.shots = 0;
    f.bore = 0;
  }
  return events;
}
