/**
 * The pilot's marks as the deck sees them (docs/design/the-pilots-channel.md, PC5): where each lies from her, how high its foot
 * and its top stand above the water now, how plain it is through the air, and the bearing last taken of it. None in the dark, when
 * no bearing can be had of them: they stand there still, as shapes with no more to them (`landShapes`; the user's UAT, 2026-12-28).
 * Undefined in every level that has no such marks.
 */
import { depthAt, tideHeight } from "../coast/coast.ts";
import type { Landmark } from "../coast/pilots-bay.ts";
import { marksSeen } from "../orders/channel.ts";
import { seeing } from "../orders/clarity.ts";
import { ours, type World } from "../orders/world.ts";

export interface LandmarkSeen {
  id: string;
  name: string;
  kind: Landmark["kind"];
  /** From her (m east, m north). */
  dx: number;
  dy: number;
  /** Its foot and its top above the water as it stands (m). */
  foot: number;
  top: number;
  /** How plain it is through the air (0 to 1), as a ship's is. */
  air: number;
  /** The bearing last taken of it (deg true, whole), and when (game time, s). */
  taken?: { bearing: number; t: number };
}

const tenth = (x: number) => Math.round(x * 10) / 10;

export function landmarksSeen(world: World): LandmarkSeen[] | undefined {
  const c = world.channel;
  if (!c) return undefined;
  return marksSeen(world) ? standing(world, c.marks).map((m) => { const k = c.sights?.bearings[m.id]; return k ? { ...m, taken: { bearing: k.bearing, t: k.t } } : m; }) : [];
}

/** The light gone, the same marks for the page to draw in what light there is: not to be named, found with the glass or measured. Undefined by day. */
export function landShapes(world: World): LandmarkSeen[] | undefined {
  return world.channel && !marksSeen(world) ? standing(world, world.channel.marks, false) : undefined;
}

/** `dark` false: through the air alone, for the page has the night in its own light. */
function standing(world: World, marks: readonly Landmark[], dark = true): LandmarkSeen[] {
  const me = ours(world);
  return marks.flatMap((m): LandmarkSeen[] => {
    const tide = tideHeight(world, world.t, m), foot = Math.max(0, -depthAt(world, m)), top = Math.max(foot + 5, m.top - tide);
    const s = seeing(world, me, "deck", { id: m.id, x: m.x, y: m.y, height: top }, dark);
    if (s.air <= 0) return [];
    return [{ id: m.id, name: m.name, kind: m.kind, dx: tenth(m.x - me.ship.x), dy: tenth(m.y - me.ship.y), foot: tenth(foot), top: tenth(top), air: Math.round(s.air * 100) / 100 }];
  });
}
