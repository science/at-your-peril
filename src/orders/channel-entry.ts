/**
 * The pilot's entry laid off on the chart (docs/design/the-pilots-channel.md, "The entry laid off"; the user, 2026-12-26). No chart
 * has it. The pilot gives what two marks bear from it, so a line is ruled from each mark the other way about, and it is where they
 * cross. The captain marks it, by the point where his lines cross or by the two bearings, or has the master do it. It is then a
 * place in his orders like another, and where he has marked it is where the master takes her, right or wrong.
 */
import * as Maths from "../core/maths.ts";
import { crossBearings } from "./departure.ts";
import { chartToTrue, ruleBearing } from "./chart.ts";
import type { DepartureBy } from "./directive.ts";
import { orderedPlace } from "./level-orders.ts";
import { angleBetween, byTheLine, ENTRY_BEARINGS, onTheLine, PILOTS_ENTRY, PILOTS_POOL } from "../coast/pilots-bay.ts";
import { bearingTo } from "../core/relative.ts";
import { norm180 } from "../core/angles.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { fromLatLon } from "../core/geo.ts";
import type { World } from "./world.ts";

type Pt = { x: number; y: number };

export const ENTRY = "entry", POOL = "pool", BAR = "bar";
/** The master's answer to anything asked of it before then. */
export const ENTRY_NOWHERE = "The entry's on no chart, sir: we must lay it off from the pilot's two bearings. (ask the master for help; or lay off the entry for me)";
/** The marks bear so nearly what the pilot gives (deg), the master makes it the same. ESTIMATE: a cable at their distance. */
const NEAR_ENOUGH = 4;

/** What the pilot gives, and the mark it is given of. */
export const entryMarks = (world: World) => (world.channel?.marks ?? []).flatMap((m) => (m.id === "spire" || m.id === "tree" ? [{ mark: m, bears: ENTRY_BEARINGS[m.id] }] : []));

/** The channel's entry is wanted, and is on the chart nowhere yet. */
export const entryUnlaid = (world: World): boolean => !!world.channel && !orderedPlace(world, ENTRY);

/** Where a captain's words put it: a point on the chart, what one mark bears from it and how far off, or what two bear; null if those two do not cross well. */
export function entryAt(world: World, by: DepartureBy): Pt | null {
  if (by.kind === "position") return fromLatLon(world.origin, chartToTrue(world, { lat: by.lat, lon: by.lon }));
  if (by.kind === "bearing") {
    // A buoy or a mark boat is printed where it is moored.
    const p = orderedPlace(world, by.place) ?? world.objects.find((o) => o.id === by.place && !o.motion), r = (by.bearing * Math.PI) / 180, m = by.nm * NAUTICAL_MILE;
    return p ? { x: p.x - m * Maths.sin(r), y: p.y - m * Maths.cos(r) } : null;
  }
  const a = orderedPlace(world, by.a.place), b = orderedPlace(world, by.b.place);
  return a && b ? crossBearings(a, by.a.bearing, b, by.b.bearing) : null;
}

/** Marked there, in pencil, in place of any mark of it before. */
function markPlace(world: World, place: { id: string; name: string; through?: number }, at: Pt): void {
  const lo = world.levelOrders!;
  lo.places = [...(lo.places ?? []).filter((p) => p.id !== place.id), { ...place, x: at.x, y: at.y, pencilled: true }];
}
export const markEntry = (world: World, at: Pt): void => markPlace(world, { id: ENTRY, name: "the entry", through: world.channel!.line }, at);
export const markPool = (world: World, at: Pt): void => markPlace(world, { id: POOL, name: "the pool" }, at);

/** The entry, the pool or the bar rubbed out of the chart, where he has marked it; false if he has not, or it is neither. */
export function eraseMarked(world: World, id: string): boolean {
  if ((id !== ENTRY && id !== POOL && id !== BAR) || !orderedPlace(world, id)?.pencilled) return false;
  world.levelOrders!.places = world.levelOrders!.places!.filter((p) => p.id !== id);
  return true;
}

/** The angle that finds the entry, the spire from the tree (deg), with the rock and the mill in one. */
export const ENTRY_ANGLE = Math.round(angleBetween("spire", "tree", PILOTS_ENTRY));
/** The angle the pilot gives for the pool, the spire from the mill (deg). */
export const POOL_ANGLE = Math.round(angleBetween("spire", "mill", PILOTS_POOL));
/** So far to the side of the line (m), and with the angle out by so much (deg), it is not the pool. ESTIMATES: its breadth, there. */
const POOL_WIDE = 80, POOL_OUT = 4;
/** What is wrong with a place marked for the pool: how far off the line it lies (m), and what the angle would be there; null if he makes it the same. */
export function poolWrong(at: Pt): { off: number; deg: number } | null {
  const { along, off } = byTheLine(at), deg = angleBetween("spire", "mill", at);
  return Math.abs(off) > POOL_WIDE || Math.abs(deg - POOL_ANGLE) > POOL_OUT || along > 400 ? { off: Math.abs(off) > POOL_WIDE ? off : 0, deg: Math.round(deg) } : null;
}

/** The mark whose bearing from there is farthest from what the pilot gives, and what it would bear; null if both are near enough. */
export function entryWrong(world: World, at: Pt): { name: string; bears: number; given: number }[] {
  return entryMarks(world).map(({ mark, bears }) => ({ name: mark.name, bears: bearingTo(at, mark), given: bears })).filter((m) => Math.abs(norm180(m.bears - m.given)) > NEAR_ENOUGH);
}

/** The master lays it off: both lines ruled from the marks, and the place where they cross. */
export function layOffEntry(world: World): void {
  const [a, b] = entryMarks(world);
  if (!a || !b) return;
  for (const { mark, bears } of [a, b]) ruleBearing(world, mark, bears);
  const at = crossBearings(a.mark, a.bears, b.mark, b.bears);
  if (at) markEntry(world, at);
}

/** The master rules the line in: from the mill, over the white rock, and on out to sea. */
export function layOffLine(world: World): void {
  const mill = world.channel?.marks.find((m) => m.id === "mill");
  if (!mill) return;
  ruleBearing(world, mill, world.channel!.line);
  world.channel!.lineRuled = true;
}

/** The master marks the pool: on that line, where the angle is what the pilot gives. */
export const layOffPool = (world: World): void => markPool(world, PILOTS_POOL);

/** The bar drawn where the pilot has it, across the line in (T280): only at the captain's word, for nobody marks it for him unasked. */
export const layOffBar = (world: World): void => markPlace(world, { id: BAR, name: "the bar" }, onTheLine(world.channel!.bar.along));
