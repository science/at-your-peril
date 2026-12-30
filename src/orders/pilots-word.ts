/**
 * What the pilot has called for by the marks, as it stands now (T284, docs/review/mission-2-newcomer-2.md): "do as the pilot says", "what do I do now?" and the master's advice all go
 * by it, so that nobody has another course for her than his. Told to do as the pilot had just said, the master gave a course of his own, and she went on the sand by it.
 */
import { compassWords, norm180 } from "../core/angles.ts";
import { ridesToAny, knownInPool, marksSeen, mustGoRound } from "./channel.ts";
import { standOff, standingOff } from "./channel-aims.ts";
import type { Finding } from "./officers.ts";
import { ours, type World } from "./world.ts";

/** The last course he called (`PilotAboard.called`), or his word to put her about (`late`). */
export interface Called { t: number; kind: string; go?: string; heading?: number; by?: "starboard" | "larboard"; late?: true }

/** What it comes to. */
export type PilotsWord =
  /** To be done: the order, as the parser reads it. */
  | { now: "order"; order: string; heading?: number; by?: "starboard" | "larboard"; /** To put her about, and not a course by the marks. */ about?: true }
  /** She is steered so already. */
  | { now: "steered"; order: string }
  /** He called one, and it is past: she has run on since, and it is no guide to where she lies. */
  | { now: "past"; order: string; at: number }
  /** The marks gone with the light, and nothing called for this long while. */
  | { now: "dark" }
  | { now: "none" };

/** What he calls for by the marks: his course for her, or to put her about. */
const calls = (kind: string): boolean => kind === "off-the-line" || kind === "coming-in-one";

/** Kept as he says it. */
export function noteCall(world: World, f: Pick<Finding, "kind" | "facts">): void {
  if (!world.pilot || !calls(f.kind)) return;
  world.pilot.called = calledBy(world.t, f);
}
function calledBy(t: number, { kind, facts }: Pick<Finding, "kind" | "facts">): Called {
  return { t, kind, ...(facts.go ? { go: facts.go } : {}), ...(facts.late ? { late: true } : { heading: Number(facts.steer) }), ...(facts.by ? { by: facts.by as "starboard" | "larboard" } : {}) };
}

const orderOf = (world: World, c: Called): string => c.late ? standOff(world) : c.by ? `full and by on the ${c.by} tack` : `steer ${compassWords(c.heading!)}`;

/** So long after it (s) his call stands, though he sees no need to call again: she had begun to close the line on her way to his course, and was told that it was past (a newcomer's play, 2026-12-30). Come to the line, he calls another. */
const STANDS = 180;
/** So long after it (s), in the dark, he is not spoken of as having called for it: "south by west, at half past four in the afternoon" was told at half past seven. */
const LONG_AGO = 1800;
/** Within this of it (deg), she steers his course. */
const STEERS_SO = 3;
/** Her helm is ordered so; or, by the wind, as near to his course as she will lie. */
function steersSo(world: World, c: Called): boolean {
  if (ours(world).ship.aground) return false; // fast on the sand she is not steered at all, whatever her helm was last ordered
  const h = ours(world).crew.helm.order, wind = world.wind.meanDir + world.wind.veer;
  if (c.late) return standingOff(world, orderOf(world, c));
  if (h.kind === "course") return !c.by && Math.abs(norm180(h.heading - c.heading!)) < STEERS_SO;
  if (h.kind !== "wind" || !h.full) return false;
  const off = norm180(wind - c.heading!);
  return Math.abs(off) < Math.abs(h.twa) + STEERS_SO && off * h.twa > 0;
}

export function pilotsWord(world: World): PilotsWord {
  const last = world.pilot?.called, v = ours(world);
  if (!world.channel || !world.pilot) return { now: "none" };
  const f = marksSeen(world) && !knownInPool(world) ? world.pilot.seen?.found.find((x) => calls(x.kind) && (x.facts.steer !== undefined || x.facts.late)) : undefined;
  // What he sees now is what he would say now; the course as he called it, while he would have her go that way yet.
  let c = f ? calledBy(world.t, f) : null;
  if (c && last && !c.late && !last.late && last.kind === c.kind && last.go === c.go && Math.abs(norm180(last.heading! - c.heading!)) < STEERS_SO) c = last;
  if (!c && mustGoRound(world)) c = { t: world.channel.tooLate!, kind: "off-the-line", late: true };
  if (c) return steersSo(world, c) ? { now: "steered", order: orderOf(world, c) } : { now: "order", order: orderOf(world, c), ...(c.heading !== undefined ? { heading: c.heading } : { about: true as const }), ...(c.by ? { by: c.by } : {}) };
  // The marks gone with the light: the course he gave her by the compass.
  if (!marksSeen(world) && world.channel.dark !== undefined && !knownInPool(world)) {
    const dark: Called = { t: world.t, kind: "off-the-line", heading: world.channel.dark };
    return steersSo(world, dark) ? { now: "steered", order: orderOf(world, dark) } : { now: "order", order: orderOf(world, dark), heading: world.channel.dark };
  }
  if (!last) return { now: "none" };
  if (!marksSeen(world) && world.t - last.t > LONG_AGO) return { now: "dark" };
  if (!last.late && last.heading !== undefined && world.t - last.t <= STANDS && !ridesToAny(v) && marksSeen(world) && !knownInPool(world) && !steersSo(world, last)) return { now: "order", order: orderOf(world, last), heading: last.heading, ...(last.by ? { by: last.by } : {}) };
  return steersSo(world, last) && !v.crew.moored && !v.ship.aground && marksSeen(world) && !knownInPool(world) ? { now: "steered", order: orderOf(world, last) } : { now: "past", order: orderOf(world, last), at: last.t };
}
