/**
 * The master's reckoning of her own position (docs/design/the-chart-table.md, model 2; requirement
 * CR1 of captains-chart.md; the period practice in docs/references/chart-work.md).
 *
 * - **Dead reckoning,** each step: her heading by the compass, her speed through the water by the
 *   log as last hove, and her leeway as last measured from the wake, summed into a run. He does not
 *   know the current.
 * - **The log is hove** every hour, after a tack or a wear, and whenever her speed has plainly
 *   changed (by more than a knot). The speed is read to a tenth of a knot. The leeway is measured at
 *   each heave, as the angle between her wake and her keel, to a quarter point: what Hutchinson,
 *   Moore and Bowditch say a good officer did, rather than the period rule of thumb by sail carried,
 *   which would put her nearly a mile an hour off her track on this game's hulls.
 * - **A fix** by cross bearings on two charted marks the deck has in sight, the bearings read to the
 *   degree, and only where the lines cross at 30° to 150°. The master takes one at the turn of each
 *   glass (every half hour), and the reckoning starts again from it. The captain's brief takes one
 *   too (CT4).
 * - **Nothing drawn at random.** His error is what he cannot know (the current) and what he cannot
 *   read finer (the log's tenth, the wake's quarter point, the compass's degree). Error by chance
 *   comes with the officers' skill (milestone 3).
 *
 * Only our ship keeps a reckoning. Every other ship's belief still stands on the truth.
 */
import { norm180, POINT } from "../core/angles.ts";
import { KNOT, NAUTICAL_MILE, toKnots } from "../core/units.ts";
import { clockWithSeconds } from "../core/clock.ts";
import { streamByDirections } from "../coast/streams.ts";
import { withinWords } from "../core/words.ts";
import type { GameEvent } from "./types.ts";
import { ours, type Vessel, type World } from "./world.ts";

/** The ship's time is kept by a half-hour glass; the master plots her place at each turn of it. */
export const GLASS = 1800;
/** The log is hove every hour in ships of war (Falconer, Moore, Hutchinson). */
export const LOG_EVERY = 3600;
/** A change of speed the officer of the watch will heave the log for (kn): an ESTIMATE. */
const SPEED_CHANGED_KN = 1;
/** Bearings read to the degree; the two lines must cross at no less than this, and no more than its supplement (deg). */
const FIX_CUT = 30;

export interface Fix {
  t: number;
  x: number;
  y: number;
  /** The two charted marks the bearings were taken of. */
  marks: [string, string];
}

export interface Reckoned {
  /** Where he reckons she is (m, the world's frame: x east, y north). */
  x: number;
  y: number;
  /** The log as last hove: when, her speed (kn, to a tenth) and her leeway measured from the wake (deg, + to starboard, to a quarter point). */
  log: { t: number; kn: number; leeway: number; drift?: true };
  /** The last fix, if any. */
  fix: Fix | null;
  /** Where the reckoning began, and when: her departure, the known point before any fix. */
  departure?: { t: number; x: number; y: number };
  /** His own estimate of how far out he may be, from the last known point (absent: from where he began, with none). */
  doubt?: Doubt;
  /** Whether she lay fast (at anchor or aground) at the last step: the reckoning holds while she does. */
  fast?: boolean;
}

/**
 * The master's doubt of his reckoning (the coordinator's follow-up, 2026-12-17): the bound he would say aloud, "I'd not
 * swear to her within two miles". It is his own estimate, never worked from the truth: what he allowed at the last
 * known point, and more for every mile run by the log and every hour of a set he cannot know.
 */
export interface Doubt {
  /** When the last known point was had, and what he allowed at it (m). */
  t: number;
  base: number;
  /** The distance run by the log since then (m). */
  run: number;
  /** The seconds since then that she lay at anchor or aground, when no set carries her (the anchor is the fix). */
  held?: number;
  /** The point: his own fix by cross bearings, the captain's departure, the land last seen by name, or where he began. */
  by: { kind: "fix" } | { kind: "departure" } | { kind: "land"; name: string } | { kind: "start" };
}

/** Of the distance run, what a good reckoning may be out (a mile in twenty, Moore and Hutchinson's allowance): an ESTIMATE. */
const DOUBT_OF_RUN = 1 / 20;
/** The set of a tide or current he does not know, allowed for every hour (kn): an ESTIMATE for the Channel's coasts. */
const DOUBT_SET_KN = 0.2;
/** What he allows at a fix by cross bearings, or a position given him from the chart (m): a cable. */
export const FIX_DOUBT = NAUTICAL_MILE / 10;

/** His doubt of his reckoning now (m), the bound he would say aloud. */
export function doubtOf(world: World): number {
  const d = world.reckoned?.doubt;
  if (!d) return 0;
  return d.base + DOUBT_OF_RUN * d.run + DOUBT_SET_KN * KNOT * Math.max(0, world.t - d.t - (d.held ?? 0));
}

/**
 * The room a prudent master adds to his margins off a danger for his doubt of where she is (J7 4, the coordinator's
 * addition, 2026-12-18): half his doubt, at most a mile (m); none with no reckoning kept. Decided here: half, because
 * his doubt is a bound he would swear to, not his likeliest error; a mile at most, so that a reckoning long without a
 * fix does not keep her from every landing. The lead's own stop is not widened: the lead is not in doubt.
 */
export function doubtMargin(world: World): number {
  return Math.min(doubtOf(world) / 2, NAUTICAL_MILE);
}

/** The last known point is had: he allows `base` (m) from now. */
export function knownPoint(world: World, base: number, by: Doubt["by"]): void {
  beginReckoning(world);
  world.reckoned!.doubt = { t: world.t, base, run: 0, by };
}


/**
 * His doubt as he says it, with what it stands on: "No fix since we lost Jersey, sir: I'd not swear to her within two
 * miles." or "By the fix at 17:42, within a cable or two, sir." Without `sir`, the same without it (after another answer).
 */
export function doubtWords(world: World, sir = true): string {
  const d = world.reckoned?.doubt, within = withinWords(doubtOf(world)), s = sir ? ", sir" : "";
  if (d?.by.kind === "land") return `No fix since we lost ${d.by.name}${s}: I'd not swear to her within ${within}.`;
  const at = clockTime(d?.t ?? 0);
  if (d?.by.kind === "fix") return `By the fix at ${at}, within ${within}${s}.`;
  if (d?.by.kind === "departure") return `By your departure at ${at}, within ${within}${s}.`;
  return `From our departure at ${at}, within ${within}${s}.`;
}

/** "17:42": the game's clock, hours and minutes. */
const clockTime = (t: number) => clockWithSeconds(t).slice(0, 5);

/** Where the master reckons she is: before he has begun, where she is (he knows his departure). */
export function reckonedOf(world: World): { x: number; y: number } {
  const r = world.reckoned;
  if (r) return { x: r.x, y: r.y };
  const s = ours(world).ship;
  return { x: s.x, y: s.y };
}

/** The master begins his reckoning where she is: called before the first step moves her. */
export function beginReckoning(world: World): void {
  if (world.reckoned) return;
  const s = ours(world).ship;
  world.reckoned = { x: s.x, y: s.y, log: heave(world), fix: null, departure: { t: world.t, x: s.x, y: s.y }, doubt: { t: world.t, base: 0, run: 0, by: { kind: "start" } } };
}

/** Heave the log: her speed through the water to a tenth of a knot, and the wake's angle to a quarter point. */
function heave(world: World): Reckoned["log"] {
  const s = ours(world).ship, quarter = POINT / 4;
  // Hove to or with little way, the line streams out on the weather beam: he reads her drift from it, its rate and its
  // angle off the keel, to a tenth of a knot and a quarter point (J7 4). Under way, the log and the wake as before.
  if (s.u < DRIFT_BELOW_KN * KNOT) {
    const kn = Math.round(toKnots(Math.hypot(s.u, s.v)) * 10) / 10, angle = (Math.atan2(s.v, s.u) * 180) / Math.PI;
    return { t: world.t, kn, leeway: Math.round(angle / quarter) * quarter, drift: true };
  }
  const leeway = s.u > 0.2 ? (Math.atan2(s.v, s.u) * 180) / Math.PI : 0;
  return { t: world.t, kn: Math.round(toKnots(s.u) * 10) / 10, leeway: Math.round(leeway / quarter) * quarter };
}

/** Below this speed ahead (kn) the log line reads her drift, not her way. */
const DRIFT_BELOW_KN = 1;
/** Drifting, the line is read again this often (s): her drift changes with the wind and the sea. */
const DRIFT_EVERY = 15 * 60;

/**
 * One step of the master's reckoning, after the world has stepped (`events` are the step's): the
 * run by the log and compass, the log hove when it is due, and a fix at the turn of the glass.
 */
export function keepReckoning(world: World, events: GameEvent[], dt = 0): void {
  const s = ours(world).ship;
  beginReckoning(world);
  const r = world.reckoned!;
  // At anchor or aground the anchor (or the ground) is the fix: the reckoning holds still and his doubt does not grow
  // (the deck worker's play, 2026-12-18). Coming to lie fast with charted marks in sight, he fixes her by them.
  const fast = lyingFastHere(ours(world));
  if (fast && !r.fast) {
    const fix = takeFix(world);
    if (fix) { r.x = fix.x; r.y = fix.y; r.fix = fix; r.doubt = { t: world.t, base: FIX_DOUBT, run: 0, by: { kind: "fix" } }; }
    r.log = { t: world.t, kn: 0, leeway: 0 };
  }
  r.fast = fast;
  if (fast) {
    if (dt > 0 && r.doubt) r.doubt.held = (r.doubt.held ?? 0) + dt;
    return;
  }
  if (dt > 0) {
    // Drifting, she goes at the line's rate along its angle; under way, by the log ahead and the leeway across.
    const lw = (r.log.leeway * Math.PI) / 180;
    const u = r.log.drift ? r.log.kn * KNOT * Math.cos(lw) : r.log.kn * KNOT, v = r.log.drift ? r.log.kn * KNOT * Math.sin(lw) : u * Math.tan(lw);
    const h = (s.heading * Math.PI) / 180;
    r.x += (u * Math.sin(h) + v * Math.cos(h)) * dt;
    r.y += (u * Math.cos(h) - v * Math.sin(h)) * dt;
    if (r.doubt) r.doubt.run += Math.hypot(u, v) * dt;
    // The stream as the sailing directions give it, where he reckons her (J7 4): none on a coast without them.
    if (world.coast) { const c = streamByDirections(world, r, world.t); r.x += c.east * dt; r.y += c.north * dt; }
  }
  const turned = events.some((e) => e.type === "ManoeuvreCompleted" && (e.data?.kind === "tack" || e.data?.kind === "wear"));
  const drifting = s.u < DRIFT_BELOW_KN * KNOT, every = drifting ? DRIFT_EVERY : LOG_EVERY;
  if (turned || world.t - r.log.t >= every - 1e-9 || drifting !== !!r.log.drift || Math.abs(toKnots(drifting ? Math.hypot(s.u, s.v) : s.u) - r.log.kn) > SPEED_CHANGED_KN
    // Drifting, the line's angle is watched: a point's change and it is read again.
    || (drifting && Math.abs(norm180((Math.atan2(s.v, s.u) * 180) / Math.PI - r.log.leeway)) > POINT)) r.log = heave(world);
  if (dt > 0 && Math.floor(world.t / GLASS) !== Math.floor((world.t - dt) / GLASS)) {
    const fix = takeFix(world);
    if (fix) { r.x = fix.x; r.y = fix.y; r.fix = fix; r.doubt = { t: world.t, base: FIX_DOUBT, run: 0, by: { kind: "fix" } }; }
  }
}

/** At anchor (an anchor down and not merely leading) or aground: she does not move over the ground. */
function lyingFastHere(v: Vessel): boolean {
  return !!v.ship.aground || (v.anchors ?? []).some((a) => a.where === "down" && !a.lead);
}

/**
 * A fix by cross bearings: of the charted marks the deck has in sight, the pair whose bearing lines
 * cross most nearly square, if they cross at 30° to 150°. Each bearing is read to the degree; she
 * lies where the two lines drawn back from the marks meet. Null if no pair will serve.
 */
export function takeFix(world: World): Fix | null {
  const me = ours(world), s = me.ship, list = me.known?.list ?? {};
  const marks = world.objects.filter((o) => !o.motion && list[o.id]?.deck);
  const bearings = marks.map((o) => ({ o, b: Math.round((Math.atan2(o.x - s.x, o.y - s.y) * 180) / Math.PI) }));
  let best: { a: (typeof bearings)[number]; b: (typeof bearings)[number]; square: number } | null = null;
  for (let i = 0; i < bearings.length; i++) {
    for (let j = i + 1; j < bearings.length; j++) {
      const cut = Math.abs(norm180(bearings[i]!.b - bearings[j]!.b));
      if (cut < FIX_CUT || cut > 180 - FIX_CUT) continue;
      const square = Math.sin((cut * Math.PI) / 180);
      if (!best || square > best.square) best = { a: bearings[i]!, b: bearings[j]!, square };
    }
  }
  if (!best) return null;
  const at = crossing(best.a.o, best.a.b, best.b.o, best.b.b);
  return { t: world.t, x: at.x, y: at.y, marks: [best.a.o.id, best.b.o.id] };
}

/** Where the lines drawn back from two marks, each on the bearing it was seen at, meet. */
function crossing(m1: { x: number; y: number }, b1: number, m2: { x: number; y: number }, b2: number): { x: number; y: number } {
  const d1 = { x: Math.sin((b1 * Math.PI) / 180), y: Math.cos((b1 * Math.PI) / 180) };
  const d2 = { x: Math.sin((b2 * Math.PI) / 180), y: Math.cos((b2 * Math.PI) / 180) };
  // She is at m1 − r1·d1 = m2 − r2·d2: solve r1·d1 − r2·d2 = m1 − m2.
  const ex = m1.x - m2.x, ey = m1.y - m2.y;
  const det = -d1.x * d2.y + d2.x * d1.y;
  const r1 = (-ex * d2.y + d2.x * ey) / det;
  return { x: m1.x - r1 * d1.x, y: m1.y - r1 * d1.y };
}
