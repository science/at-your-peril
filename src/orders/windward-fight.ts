/**
 * The weatherly escort fights as one (tickets.md, T171; docs/design/the-escorts-together.md, "The weatherly one"; the
 * user, 2026-12-21: "if the brig has struck, the lugger should try to flee or fight a running weatherly upwind battle
 * firing chain").
 *
 * For an escort of the convoy who lies closer to the wind than the sloop (the lugger, never the brig):
 * - **While her consort fights beside her** under the commodore's orders she keeps her part (consort.ts).
 * - **Her consort struck,** her captain chooses. Bold, and she little hurt, he fights a running battle to windward; else
 *   he flees, hauling his wind and clawing off where the sloop cannot follow. Fleeing, he does not turn back.
 * - **Alone with her consort still fighting** (`--escorts as-now`, or he is out of her sight) she fights the running
 *   battle: she does not desert him, and does not stand to fight broadside to broadside.
 * - **The running battle:** out of the sloop's carronades' reach and to windward of her, her broadside kept on the sloop
 *   where she can lie so, chain at her rigging. The sloop closing, she stands on close-hauled; the sloop standing away,
 *   she comes down after her, to a place still to windward. She breaks off, and flees, when it is hopeless.
 * - **Crippled,** or pressing a beaten sloop (press.ts), she fights by the rules as before.
 *
 * It is a state of her captain's (`Captain.windward`), not one of the plans a live provider is asked about (`PLANS`). The
 * choice is coded and draws no dice in the fight; his boldness is drawn with the game (first-command.ts). His orders are
 * given by `runWindward` (routines.ts).
 */
import { bearingTo, rangeTo, windwardOf } from "../core/relative.ts";
import { norm180, norm360 } from "../core/angles.ts";
import { CABLE, toKnots } from "../core/units.ts";
import { GUN_KINDS, printedGraze } from "../ship/guns.ts";
import type { ShipClass } from "../ship/types.ts";
import { captainOf, HEAVY, harmOf, heavyRuling, type Captain, type Look } from "./captain.ts";
import { GREAT_PART } from "./captain-rules.ts";
import { clarity, vesselTarget } from "./clarity.ts";
import { consortOf } from "./consort.ts";
import { spokenName } from "./known.ts";
import { LIGHT_WAY_KN } from "./routines.ts";
import { sightOf } from "./sight.ts";
import { reachOf } from "./tactics.ts";
import type { GameEvent } from "./types.ts";
import { ours, type Vessel, type World } from "./world.ts";

export type WindwardHow = "flee" | "run";

/** What the choice is made on: a plain record, as the other rules read (`RuleFacts`). */
export interface WindwardFacts {
  /** She lies closer to the wind than the sloop, by WEATHERLIER and more. */
  weatherlier: boolean;
  /** She cannot work to windward: a mast or the wheel gone, or CRIPPLED_SHARE of her canvas. */
  crippled: boolean;
  /** She presses a beaten or slack sloop (press.ts). */
  pressing: boolean;
  /** Her consort fights beside her under the commodore's orders, in her sight. */
  supporting: boolean;
  consortBeaten: boolean;
  bold: boolean;
  /** The share of her company out of action, and whether her spars or guns are heavily hurt (captain.ts, `heavyRuling`). */
  menOut: number;
  hurt: boolean;
  /** The sloop's range (m), and how fast she closes (kn). */
  range: number;
  closingKn: number;
  /** What she is doing already, if either. */
  held: WindwardHow | null;
}

/**
 * She lies this much closer to the wind than the sloop, or more (deg), to be the weatherly one: about a quarter of a
 * point, more than two measurements of one rig differ by. ESTIMATE.
 */
export const WEATHERLIER = 3;
/** Her captain is bold at this and over, of a boldness drawn evenly from 0 to 1: half of them. ESTIMATE. */
export const BOLD = 0.5;
/** This share of her canvas shot away and she is crippled. ESTIMATE. */
export const CRIPPLED_SHARE = 1 / 3;
/** The sloop within this and closing, the running battle is hopeless (m): well inside her carronades' reach. ESTIMATE. */
export const HOPELESS_RANGE = 2 * CABLE;

/** Her captain's choice: to flee, to fight the running battle, or null, to fight by the rules as before. */
export function windwardChoice(r: WindwardFacts): WindwardHow | null {
  if (!r.weatherlier || r.crippled || r.pressing) return null;
  if (r.held === "flee") return "flee";
  if (!r.consortBeaten && r.supporting) return null;
  // Begun, it is fought on with harm that would have kept her from beginning it.
  if (r.held === "run") return r.menOut >= GREAT_PART || (r.range <= HOPELESS_RANGE && r.closingKn > 0) ? "flee" : "run";
  if (!r.consortBeaten) return "run";
  return r.bold && r.menOut < HEAVY.men && !r.hurt ? "run" : "flee";
}

const NO_HARM = { men: 0, guns: 0, spars: 0 } as const;

/** Whether she cannot work to windward (`WindwardFacts.crippled`). */
export function crippled(v: Vessel): boolean {
  const r = v.rulings;
  if (r?.wheel || r?.log.some((x) => x.mast && x.away)) return true;
  const area = (gone: boolean) => v.cls.sails.reduce((t, s) => t + (!s.studding && (!gone || v.ship.sails[s.id]?.lost) ? s.area : 0), 0);
  return area(true) >= CRIPPLED_SHARE * area(false);
}

/** The convoy's other escort, with orders from the commodore or without. */
function mateOf(world: World, v: Vessel): Vessel | undefined {
  const id = world.convoy?.vessels.find((x) => x.role === "escort" && x.id !== v.id)?.id;
  return world.ships.find((x) => x.id === id);
}

/** The facts of the choice, from his look; null for any ship but an escort of a convoy. */
export function windwardFacts(l: Look): WindwardFacts | null {
  const { world, v, c, f } = l, cv = world.convoy;
  if (!cv || cv.stranger || !cv.vessels.some((x) => x.id === v.id && x.role === "escort")) return null;
  const mate = mateOf(world, v), fighting = consortOf(l), seen = fighting ? sightOf(world, v, fighting) : null;
  return {
    weatherlier: l.enemy.crew.weatherliness.closeHauledTwa - v.crew.weatherliness.closeHauledTwa >= WEATHERLIER,
    crippled: crippled(v), pressing: !!c.pressing, supporting: !!seen && seen.lost === undefined, consortBeaten: !!mate?.rulings?.beaten,
    bold: c.temperament === "eager" || (c.bold ?? 0) >= BOLD, menOut: harmOf(v).men / v.cls.complement, hurt: heavyRuling(v, NO_HARM),
    range: f.range, closingKn: f.closingKn, held: c.windward?.how ?? null,
  };
}

/** How far her chain carries with aim (m): the long guns' first graze at two degrees, as `gunReach` for round shot. */
export function chainReach(cls: ShipClass): number {
  return Math.max(0, ...[...new Set((cls.armament ?? []).map((g) => g.kind))].map((k) => GUN_KINDS[k]!).filter((k) => !k.carronade).map((k) => printedGraze(k, "chain", 2, 0)));
}

/** She keeps this much further off than the sloop's carronades reach (a share of it). ESTIMATE. */
const CLEAR_OF_CARRONADES = 1.1;
/** The other tack must take her this much more directly away from the sloop (cosines) before she goes about for it. ESTIMATE. */
const TACK_GAIN = 0.3;
/** Nearer than this to losing the weather gauge (m), she hauls her wind. ESTIMATE. */
const GAUGE_KEPT = CABLE;

/** The nearest and the furthest she means to fight the running battle at (m). */
export function runningRange(mine: ShipClass, hers: ShipClass): { near: number; far: number } {
  const r = reachOf(hers), far = chainReach(mine);
  return { near: Math.min(CLEAR_OF_CARRONADES * (r.carronade || r.long / 2), 0.9 * far), far };
}

/**
 * The course she wants (deg): close-hauled on the tack that takes her from the sloop, fleeing, or in the running battle
 * with the sloop near or the weather gauge in doubt; the sloop beyond her chain, down to a place to windward of the sloop
 * where she will be; between the two, the sloop abeam. `close` is the nearest she can steer to the wind.
 */
export function windwardCourse(l: Look, how: WindwardHow, close: number): number {
  const { me, her, f } = l, from = f.wind.from;
  const cos = (a: number, b: number) => Math.cos((norm180(a - b) * Math.PI) / 180);
  const now = norm180(me.heading - from) >= 0 ? 1 : -1, away = bearingTo(her, me);
  // With too little way to go about smartly she stands on, as the other captains do in light airs (routines.ts).
  const way = toKnots(Math.hypot(me.east, me.north)) >= LIGHT_WAY_KN;
  const tack = way && cos(from - now * close, away) - cos(from + now * close, away) > TACK_GAIN ? -now : now;
  const hauled = norm360(from + tack * close);
  if (how === "flee") return hauled;
  const { near, far } = runningRange(l.v.cls, l.enemy.cls), up = windwardOf(me, her, from);
  if (f.range < near || up < GAUGE_KEPT) return hauled;
  const mid = (near + far) / 2, r = (from * Math.PI) / 180;
  if (f.range > far) {
    // Where she will be when I could be up with her, ten minutes on at most.
    const s = Math.min(600, (f.range - mid) / Math.max(2, Math.hypot(me.east, me.north)));
    return bearingTo(me, { x: her.x + her.east * s + mid * Math.sin(r), y: her.y + her.north * s + mid * Math.cos(r) });
  }
  const to = bearingTo(me, her), a = norm360(to - 90), b = norm360(to + 90);
  return Math.abs(norm180(a - me.heading)) <= Math.abs(norm180(b - me.heading)) ? a : b;
}

/** Heading within this of close-hauled (deg), anyone can see she has hauled her wind. ESTIMATE. */
const HAULED = 12;

/**
 * The first lieutenant sees an escort haul her wind to keep the weather gauge (T171, 4): once for each spell of it, when
 * she lies close-hauled in sight from our deck. He tells what she does; whether she means to flee or fight on from there
 * he cannot know.
 */
export function watchWindward(world: World): GameEvent[] {
  const out: GameEvent[] = [], us = ours(world);
  for (const v of world.ships) {
    const w = captainOf(v)?.windward;
    if (!w || w.told || v.rulings?.beaten || rangeTo(us.ship, v.ship) === 0) continue;
    if (Math.abs(norm180(world.wind.meanDir - v.ship.heading)) > v.crew.weatherliness.closeHauledTwa + HAULED) continue;
    if (spokenName(world, v.id) === null || clarity(world, us, "deck", vesselTarget(v)) <= 0) continue;
    w.told = true;
    out.push({ t: world.t, type: "EscortHaulsWind", significance: 2, data: { vessel: v.id, name: v.ship.name } });
  }
  return out;
}

/** The god view's words for her (T171, 4), or null when she fights by the rules as before. */
export function windwardWords(world: World, v: Vessel, c: Captain): string | null {
  if (!c.windward) return null;
  const mate = mateOf(world, v), struck = mate?.rulings?.beaten ? `: the ${mate.ship.name} has struck` : "";
  return `${c.windward.how === "flee" ? "flees to windward" : "fights to windward, firing at her rigging"}${struck}`;
}
