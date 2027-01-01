/**
 * How she lies on the ground, as the hands in the chains find it (the user's UAT, 2026-12-28): the water at her sides and her ends, which side the bank
 * is, and whether the wind would take her off it or drive her on. The ground itself is ground.ts.
 *
 * And the master's offer that follows from it, in every level: with the wind off the bank, sail presses her off it, over the ground and by heeling
 * her, so that her keel draws less; with the wind on to it, sail drives her further on, and he would have it off her.
 */
import * as Maths from "../core/maths.ts";
import { depthAt } from "../coast/coast.ts";
import { norm180 } from "../core/angles.ts";
import { toKnots } from "../core/units.ts";
import { easySail, isSet, presetArea, planSailArea } from "../ship/ship.ts";
import { noticed } from "./findings.ts";
import type { Seen } from "./officers.ts";
import type { OrderSpec } from "./types.ts";
import type { Vessel, World } from "./world.ts";

/** The lead is dropped so far outside her side or her end (m), and a difference under this (m) is no side at all. ESTIMATES. */
const OUTSIDE = 3, NO_SIDE = 0.15;
const rad = (d: number) => (d * Math.PI) / 180;

/** The water by the lead at a boat's reach from either side of her and either end (m). */
export function waterAbout(world: World, v: Vessel): Record<"larboard" | "starboard" | "ahead" | "astern", number> {
  const { x, y, heading } = v.ship, { lwl, beam } = v.cls.hull;
  const at = (deg: number, m: number) => Math.max(0, depthAt(world, { x: x + m * Maths.sin(rad(heading + deg)), y: y + m * Maths.cos(rad(heading + deg)) }));
  return { larboard: at(-90, beam / 2 + OUTSIDE), starboard: at(90, beam / 2 + OUTSIDE), ahead: at(0, lwl / 2 + OUTSIDE), astern: at(180, lwl / 2 + OUTSIDE) };
}

/** Which side of her the ground rises; null where it is much the same on both. */
export function bankSide(world: World, v: Vessel): "larboard" | "starboard" | null {
  const w = waterAbout(world, v), more = w.larboard - w.starboard;
  return Math.abs(more) < NO_SIDE ? null : more > 0 ? "starboard" : "larboard";
}

/** Whole feet, for the captain (the lead is in fathoms, and her draught in feet). */
export const inFeet = (m: number): number => Math.round(m / 0.3048);

/** The wind so nearly along the bank sets her neither off nor on (the cosine). ESTIMATE. */
const ALONG = 0.3;
/** The wind's part in it: off the bank, on to it, or null where it is neither, or there is no bank to one side. */
export function windOnBank(world: World, v: Vessel): "off" | "on" | null {
  const side = bankSide(world, v);
  if (!side) return null;
  // The way to the deep water, and the way the wind blows.
  const deep = v.ship.heading + (side === "starboard" ? -90 : 90), c = Maths.cos(rad(world.wind.meanDir + 180 - deep));
  return Math.abs(c) < ALONG ? null : c > 0 ? "off" : "on";
}

/** He looks at how she lies so long first (s), and while his offer stands the first lieutenant keeps the stream anchor back so long (s). ESTIMATES. */
const LOOKS = 20;
export const PRESSING_FIRST = 300;
/** Sails draw with the wind between these (deg off the bow). Under this wind (kn) he makes all plain sail, up to the next topsails, and in more than that none. ESTIMATES. */
const DRAWS = { from: 50, to: 150 }, ALL_PLAIN = 16, TOPSAILS = 27;

/** The master's offer to press her off with sail; or to have the sail off her, where it drives her on. */
export function pressChecks(world: World, v: Vessel): Seen[] {
  const a = v.ship.aground;
  if (!a || a.bilged !== undefined || v.anchors?.some((x) => x.where === "down")) return [];
  const wind = windOnBank(world, v), set = v.cls.sails.filter((s) => isSet(v.ship.sails[s.id]!));
  const offer = (matter: string, preset: string, facts: Record<string, string>) => {
    const proposal: OrderSpec = { kind: "make-sail", preset };
    return [noticed("press-off", { grace: LOOKS, matter: `${matter}|${Math.round(a.since)}`, facts: { ...facts, proposed: preset }, proposal })];
  };
  // Ordered off her already, and the hands at it, there is nothing to ask (a night's play, 2027-01-01).
  const ordered = v.crew.sails.plan, comingOff = !!ordered && v.cls.sails.every((s) => ordered[s.id]?.stage !== "set");
  if (wind === "on" && set.length) return comingOff ? [] : offer("on", "bare poles", { on: "yes" });
  if (wind !== "off") return [];
  const kn = toKnots(world.wind.meanSpeed), awa = Math.abs(norm180(world.wind.meanDir - v.ship.heading));
  if (awa < DRAWS.from || awa > DRAWS.to || kn > TOPSAILS) return [];
  const preset = kn <= ALL_PLAIN ? "plain sail" : easySail(v.cls);
  const plan = v.crew.sails.plan, carried = plan ? v.cls.sails.reduce((n, s) => n + planSailArea(s, { set: plan[s.id]!.stage === "set", reef: plan[s.id]!.reef }), 0) : set.reduce((n, s) => n + s.area, 0);
  return carried < 0.9 * presetArea(v.cls, preset) ? offer("off", preset, { side: bankSide(world, v)! }) : [];
}
