/**
 * A place's bearing and distance in words, as an officer gives them (tickets.md T93): "south by east, about two
 * miles". Distances to the half cable under a mile, to the half mile from a mile up.
 */
import * as Maths from "../core/maths.ts";
import { compassWords } from "../core/angles.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import type { Pt } from "../core/relative.ts";
import { byEye } from "../core/distance.ts";
import type { World } from "./world.ts";

const NUMBERS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve",
  "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];

/** A count by the half in words, of a unit: "a mile and a half", "two and a half cables", "three miles". */
function halves(n: number, unit: string): string {
  const whole = Math.floor(n), half = n - whole >= 0.5;
  if (whole === 0) return `half a ${unit}`;
  if (whole === 1) return half ? `a ${unit} and a half` : `a ${unit}`;
  const w = NUMBERS[whole] ?? String(whole);
  return `${w}${half ? " and a half" : ""} ${unit}s`;
}

/**
 * Where `to` lies from `from`: the compass point in words, and the distance as an officer would say it, rounded as the
 * master rounds it (`byEye`: the half cable inside five cables, the cable inside two miles, the half mile inside five,
 * the mile beyond), so that he and the first lieutenant give one figure (J6's UAT, finding 8). `from` is the master's
 * reckoning when it is our ship (`reckonedOf`).
 */
export function bearingWords(_world: World, from: Pt, to: Pt): string {
  const dx = to.x - from.x, dy = to.y - from.y;
  const nm = byEye(Maths.hypot(dx, dy) / NAUTICAL_MILE), deg = (Maths.atan2(dx, dy) * 180) / Math.PI;
  const far = nm < 2 ? halves(Math.round(nm * 20) / 2, "cable") : halves(nm, "mile");
  return `${compassWords(deg)}, about ${far}`;
}

/** A distance as the captain ordered it: cables by the half under a mile, miles by the half from a mile ("a mile and a half"). */
export function orderedDistanceWords(nm: number): string {
  return nm < 1 ? halves(Math.round(nm * 20) / 2, "cable") : halves(Math.round(nm * 2) / 2, "mile");
}

/** A point given from a place, in words: "a mile north", "two cables east" (the place's name follows, "of the cove"). */
export function offWords(off: { bearing: number; nm: number }): string {
  return `${orderedDistanceWords(off.nm)} ${compassWords(off.bearing)}`;
}
