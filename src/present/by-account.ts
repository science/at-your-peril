/**
 * Her place by account, as it goes on the chart between one plotted position and the next (the user's UAT, 2026-12-28): where the master
 * reckons she is now, and how far out he may be. After a fix it is not shown till the reckoning has carried her out of the fix's own circle,
 * for till then the fix is as good; after a place that was itself only reckoned, as soon as she is clear of the mark. The chart frame is paper
 * and changes only when something is written on it, so this goes beside the captain's frame, which holds no place on the earth.
 */
import * as Maths from "../core/maths.ts";
import { CABLE } from "../core/units.ts";
import { chartOf } from "../orders/chart.ts";
import { doubtOf, reckonedOf } from "../orders/dead-reckoning.ts";
import type { World } from "../orders/world.ts";
import { ours } from "../orders/world.ts";
import { at } from "./chart-frame.ts";

/** `doubt`: how far out he may be (m, to the ten). */
export interface ByAccount { lat: number; lon: number; doubt: number }

/** Clear of a cross already there (m): two on one spot are one mark. */
const CLEAR = CABLE / 2;

export function byAccount(world: World): ByAccount | null {
  if (!world.reckoned) return null;
  const me = ours(world).id, p = reckonedOf(world), last = chartOf(world).marks.filter((m) => m.of === me && m.kind === "position").at(-1);
  if (last?.kind === "position" && Maths.hypot(p.x - last.x, p.y - last.y) <= (last.fixed ? Math.max(CABLE, last.doubt ?? 0) : CLEAR)) return null;
  return { ...at(world, p), doubt: Math.round(doubtOf(world) / 10) * 10 };
}
