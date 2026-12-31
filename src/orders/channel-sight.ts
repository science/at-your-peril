/**
 * The pilot's marks as they are seen from the deck (T257; the user, 2026-12-28: "All he should know is what we know: keep the rock and mill lined up from the
 * entry point to the angles marking the pool. Why would he know more than that?"). All that he says of the line comes from here: how far the white rock stands
 * from the mill, as an eye measures it; how far in she is, by the spire's angle; and how fast the marks have been drawing, by watching them. Not from the
 * stream under her, nor from where she truly is: with the light gone there is nothing here but what was seen last, the compass and the log.
 */
import * as Maths from "../core/maths.ts";
import { angleBetween, onTheLine, PILOTS_MARKS } from "../coast/pilots-bay.ts";
import { norm180, norm360 } from "../core/angles.ts";
import { lightNow } from "./clarity.ts";
import { ours, type World } from "./world.ts";

/** The marks are made out on the land down to this light (lux; the sun six degrees down gives about three). ESTIMATE. */
export const MARKS_LUX = 4;
/** The marks on the land can be made out. */
export const marksSeen = (world: World): boolean => lightNow(world) >= MARKS_LUX;
/** The first of these places that is one of the pilot's marks, with no light to see it by: no direction of it is given or taken, nor by account (the user, 2026-12-29). */
export const markInTheDark = <P extends { x: number; y: number }>(world: World, ...at: P[]): P | undefined =>
  !world.channel || marksSeen(world) ? undefined : at.find((p) => world.channel!.marks.some((m) => m.x === p.x && m.y === p.y));

/** The white rock as it is drawn (m broad): the measure he has by him of how far the marks are open. */
const ROCK_BROAD = 36;
/** He reads the spire's angle to a quarter of a degree, by the sextant. */
const READ_TO = 0.25;

export interface MarksSeen {
  /** How far the rock stands from the mill, in its own breadths: to the right of it, with her to the east of the line, and less than nothing to the left. */
  open: number;
  /** How far in she is by the spire's angle from the mill, which he has by heart for each place on the line (m from the pool, less than nothing to seaward). */
  on: number;
  /** That angle (deg), to the whole degree. */
  spire: number;
}

const markOf = (id: string) => PILOTS_MARKS.find((m) => m.id === id)!;
const bears = (m: { x: number; y: number }, p: { x: number; y: number }): number => (Maths.atan2(m.x - p.x, m.y - p.y) * 180) / Math.PI;

/** Where on the line the spire stands at this angle from the mill (m from the pool). */
function placeByAngle(deg: number): number {
  let lo = -8000, hi = 400;
  for (let k = 0; k < 24; k++) { const mid = (lo + hi) / 2; if (angleBetween("spire", "mill", onTheLine(mid)) < deg) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

/** The marks as they stand now from the deck; null with no channel, or no light to see them by. */
export function marksAsSeen(world: World): MarksSeen | null {
  if (!world.channel || !marksSeen(world)) return null;
  const me = ours(world).ship, rock = markOf("rock"), broad = (Maths.atan2(ROCK_BROAD, Maths.hypot(rock.x - me.x, rock.y - me.y)) * 180) / Math.PI;
  const spire = angleBetween("spire", "mill", me);
  return { open: norm180(bears(rock, me) - bears(markOf("mill"), me)) / broad, on: placeByAngle(Math.round(spire / READ_TO) * READ_TO), spire: Math.round(spire) };
}

/** The same, for a ship so far to the side (m) at a place on the line: how a metre there shows on the marks, which grow quicker the nearer she is. In breadths. */
export function showsAs(m: number, on: number): number {
  const near = Math.max(100, 610 - on), far = Math.max(1000, 2250 - on);
  return (m * (1 - near / far)) / ROCK_BROAD;
}

/** What he has watched of the marks (`Channel.watched`): how they stood, by the minute, since when the helm has been as it is, and since when they have been open. */
export interface Watched { stood: { t: number; open: number }[]; helm?: { order: string; since: number }; opened?: number }

/** He judges how they draw over the last of his looks: as long as this, and no less than that (s). ESTIMATES. */
const WATCHES = 45, LEAST = 15;

/** The course she is steered (deg): as ordered, or full and by, which is what the master makes of a course that she can only just lie. Null with neither. */
export function steered(world: World): number | null {
  const h = ours(world).crew.helm.order;
  return h.kind === "course" ? h.heading : h.kind === "wind" && h.full ? norm360(world.wind.meanDir + world.wind.veer - h.twa) : null;
}

/** He looks at them, and at the helm. `open`, by so much that he speaks of it. */
export function watchMarks(world: World, seen: MarksSeen | null, open: boolean): void {
  const c = world.channel!, w: Watched = (c.watched ??= { stood: [] }), o = ours(world).crew.helm.order, order = o.kind === "course" ? `${Math.round(o.heading)}` : o.kind === "wind" ? `by the wind ${Math.sign(o.twa)}` : o.kind;
  // The helm altered, he judges how they draw afresh.
  if (!w.helm || w.helm.order !== order) { w.helm = { order, since: world.t }; w.stood = []; }
  if (!open) delete w.opened;
  else w.opened ??= world.t;
  w.stood = w.stood.filter((s) => world.t - s.t <= WATCHES && s.t < world.t);
  if (seen) w.stood.push({ t: world.t, open: seen.open });
}
/** The course has been ordered since the marks opened, and was to bring them together. */
export const steeredSinceOpen = (world: World): boolean => { const w = world.channel?.watched; return !!w?.helm && w.opened !== undefined && w.helm.since >= w.opened; };
/** The helm has been so this long (s). */
export const steeredFor = (world: World): number => { const h = world.channel?.watched?.helm; return h ? world.t - h.since : 0; };

/** He has watched them long enough, the helm as it is, to tell how they draw. */
export function watched(world: World): boolean {
  const stood = world.channel?.watched?.stood ?? [], first = stood[0], last = stood[stood.length - 1];
  return !!first && !!last && last.t - first.t >= LEAST && world.t - last.t <= LEAST;
}

/**
 * How she goes across the line, by the marks (deg from it, + to the west): from how they have drawn while he watched, and the log; before he has watched long enough,
 * from her head. Nobody aboard sees the stream: this is what shows of it.
 */
export function crossesBy(world: World, seen: MarksSeen): number {
  const me = ours(world).ship, stood = world.channel!.watched?.stood ?? [], first = stood[0]!, last = stood[stood.length - 1]!;
  if (!watched(world)) return norm180(me.heading - world.channel!.line);
  const west = -(last.open - first.open) / (last.t - first.t) / showsAs(1, seen.on);
  return (Maths.asin(Math.max(-1, Math.min(1, west / Math.max(0.5, me.u)))) * 180) / Math.PI;
}
