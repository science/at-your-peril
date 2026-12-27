/**
 * The pilot's entry laid off on the chart (docs/design/the-pilots-channel.md, "The entry laid off"; the user, 2026-12-26). No chart
 * has it. The pilot gives what two marks bear from it, so a line is ruled from each mark the other way about, and it is where they
 * cross. The captain marks it, by the point where his lines cross or by the two bearings, or has the master do it. It is then a
 * place in his orders like another, and where he has marked it is where the master takes her, right or wrong.
 */
import { crossBearings } from "./departure.ts";
import { chartToTrue, ruleBearing } from "./chart.ts";
import type { DepartureBy } from "./directive.ts";
import { orderedPlace } from "./level-orders.ts";
import { ENTRY_BEARINGS } from "../coast/pilots-bay.ts";
import { bearingTo } from "../core/relative.ts";
import { norm180 } from "../core/angles.ts";
import { fromLatLon } from "../core/geo.ts";
import type { World } from "./world.ts";

type Pt = { x: number; y: number };

export const ENTRY = "entry";
/** The master's answer to anything asked of it before then. */
export const ENTRY_NOWHERE = "The entry's on no chart, sir: we must lay it off from the pilot's two bearings. (ask the master for help; or lay off the entry for me)";
/** The marks bear so nearly what the pilot gives (deg), the master makes it the same. ESTIMATE: a cable at their distance. */
const NEAR_ENOUGH = 4;

/** What the pilot gives, and the mark it is given of. */
export const entryMarks = (world: World) => (world.channel?.marks ?? []).flatMap((m) => (m.id === "spire" || m.id === "tree" ? [{ mark: m, bears: ENTRY_BEARINGS[m.id] }] : []));

/** The channel's entry is wanted, and is on the chart nowhere yet. */
export const entryUnlaid = (world: World): boolean => !!world.channel && !orderedPlace(world, ENTRY);

/** Where a captain's words put it: a point on the chart, or what two marks bear from it; null if those two do not cross well. */
export function entryAt(world: World, by: DepartureBy): Pt | null {
  if (by.kind === "position") return fromLatLon(world.origin, chartToTrue(world, { lat: by.lat, lon: by.lon }));
  if (by.kind !== "cross") return null;
  const a = orderedPlace(world, by.a.place), b = orderedPlace(world, by.b.place);
  return a && b ? crossBearings(a, by.a.bearing, b, by.b.bearing) : null;
}

/** Marked there, in pencil, in place of any mark of it before. */
export function markEntry(world: World, at: Pt): void {
  const lo = world.levelOrders!;
  lo.places = [...(lo.places ?? []).filter((p) => p.id !== ENTRY), { id: ENTRY, name: "the entry", x: at.x, y: at.y, through: world.channel!.line, pencilled: true }];
}

/** Rubbed out of the chart, where he has marked it; false if he has not. */
export function eraseEntry(world: World): boolean {
  if (!orderedPlace(world, ENTRY)?.pencilled) return false;
  world.levelOrders!.places = world.levelOrders!.places!.filter((p) => p.id !== ENTRY);
  return true;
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
