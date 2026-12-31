/** What the book reads off the world: each a plain question with one answer, so that the lessons' rules are short to read. */
import { norm180 } from "../core/angles.ts";
import { bearingTo, rangeTo, relativeBearing, type Pt } from "../core/relative.ts";
import { KNOT, NAUTICAL_MILE } from "../core/units.ts";
import { TRIM_GROUPS } from "../ship/types.ts";
import { objectiveInHand } from "../orders/orders.ts";
import { sailPlanDone } from "../crew/sail-handling.ts";
import { presetArea, setSailArea } from "../ship/ship.ts";
import type { SeaObject } from "../objects/objects.ts";
import { ours, type World } from "../orders/world.ts";
import type { Eye, Page } from "./types.ts";

export const CABLE = 185.2;
export const MILE = NAUTICAL_MILE;
export const me = (w: World) => ours(w);
export const speedKn = (w: World): number => ours(w).ship.u / KNOT;
export const mark = (w: World, id: string): SeaObject => w.objects.find((o) => o.id === id)!;
export const away = (w: World, to: Pt): number => rangeTo(ours(w).ship, to);
export const bearing = (w: World, to: Pt): number => bearingTo(ours(w).ship, to);
/** Off the bow (deg): to starboard, or, less than nothing, to larboard. */
export const offBow = (w: World, to: Pt): number => relativeBearing(ours(w).ship, to);
/** Off the wind (deg, 0 to 180), going that way. */
export const offWind = (w: World, course: number): number => Math.abs(norm180(course - w.wind.meanDir));
/** Which side the wind comes over. */
export const tack = (w: World): "starboard" | "larboard" => (norm180(w.wind.meanDir - ours(w).ship.heading) >= 0 ? "starboard" : "larboard");
/** She lies hove to, or is coming to it. */
export const hoveTo = (w: World): boolean => ours(w).crew.manoeuvre?.kind === "heave-to";
/** Turning through the wind, or before it. */
export const goingAbout = (w: World): boolean => ["tack", "wear"].includes(ours(w).crew.manoeuvre?.kind ?? "");
/** Her sails shivered, spilled or clewed up to take the way off her, and none told to fill them. */
export const spilled = (w: World): boolean => !!ours(w).stopping || (!hoveTo(w) && TRIM_GROUPS.every((g) => ours(w).ship.trim[g].mode === "luff"));
/** No sail set on her, and none being set. */
export const bare = (w: World): boolean => { const v = ours(w), to = v.crew.sails.target; return to ? presetArea(v.cls, to) <= 0 : setSailArea(v.ship, v.cls) <= 0; };
/** People are aloft, setting or taking in sail. */
export const sailWork = (w: World): boolean => !sailPlanDone(ours(w).crew.sails);
/** Something is in hand that comes to an end of itself. */
export const inHand = (w: World): boolean => !!objectiveInHand(w) || goingAbout(w) || !!ours(w).crew.underWay || sailWork(w);
/** The order in force for the helm. */
export const helmOrder = (w: World) => (ours(w).order?.status === "active" ? ours(w).order!.spec : null);
/** He has given her something to do: any line that was read, and neither a question nor an answer nor the clock's. */
export const ordered = (e: Eye): boolean => e.heard.some((h) => h.read && !h.asked && !CLOCK.test(h.line));
const CLOCK = /^\s*(?:next|n|wait|resume|go|go on|pause|status|st|help|\?|x ?\d+)\b/i;
/** He has made the time run, or run on. */
export const ranOn = (e: Eye): boolean => e.rate > 1 || e.heard.some((h) => /^\s*(?:next|n|wait|x ?\d+)\b/i.test(h.line));

/** Wait for what they are about: the clock made to run, or let run. */
export function waitFor(e: Eye, say: string, more?: string): Page {
  if (!e.paused && e.rate >= 5) return { say: `${say} Nothing more is wanted of you till it is done.`, ...(more ? { more } : {}) };
  // The first time, what it is: he has not been told, and it looks like nothing that one says to an officer.
  const told = ranOn(e) || e.heard.some((h) => /^\s*x ?\d+/i.test(h.line));
  return { say: told ? say : `${say} x20 makes twenty seconds of hers go by in one of yours.`, line: "x20", more: more ?? "Time runs at the pace of a watch on deck unless you say otherwise. x20 is twenty seconds to the second, and the clock stops of itself when you are wanted; next runs straight on until something is done, or somebody wants you.", topic: "time" };
}

/** She is being taken to the thing `id`, or will be when what is in hand is done. */
export function making(w: World, id: string): boolean {
  const v = ours(w), about = [v.order?.status === "active" ? v.order.spec : null, ...(v.queue?.specs ?? [])];
  return about.some((s) => !!s && ("target" in s ? s.target === id : "mark" in s && s.mark === id));
}
/** Steered for it by a course of his own, near enough to come to it. */
export const pointedAt = (w: World, to: Pt): boolean => { const h = ours(w).crew.helm.order; return h.kind === "course" && !hoveTo(w) && !spilled(w) && Math.abs(norm180(h.heading - bearing(w, to))) <= 10; };
const COUNT = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen"];
/** How far off a thing is, in words. */
export function far(w: World, to: Pt): string {
  const m = away(w, to), c = Math.round(m / CABLE);
  return m > 1.75 * MILE ? `${COUNT[Math.round(m / MILE)] ?? "many"} miles` : c >= 9 && c <= 11 ? "a mile" : c <= 0 ? "less than a cable" : c === 1 ? "a cable" : `${COUNT[c] ?? c} cables`;
}
