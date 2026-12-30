/**
 * The pilot's marks as the deck sees them (docs/design/the-pilots-channel.md, PC5): where each lies from her, how high its foot
 * and its top stand above the water now, how plain it is through the air, and the bearing last taken of it. None in the dark, when
 * no bearing can be had of them: they stand there still, as shapes with no more to them (`landShapes`; the user's UAT, 2026-12-28).
 * But for the white rock, by moments (orders/rock-glimpse.ts; the user, 2026-12-29): while it shows it is one that he can hold in the glass.
 * Undefined in every level that has no such marks.
 */
import { depthAt, tideHeight } from "../coast/coast.ts";
import type { Landmark } from "../coast/pilots-bay.ts";
import { marksSeen } from "../orders/channel.ts";
import { seeing } from "../orders/clarity.ts";
import { rockGlimpse, rockSeen } from "../orders/rock-glimpse.ts";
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
  /** The white rock showing in the dark just now: how pale to draw it, through the glass and to the naked eye (0 to 1). */
  glimpse?: { glass: number; eye: number };
}

const hundredth = (x: number) => Math.round(x * 100) / 100;
const tenth = (x: number) => Math.round(x * 10) / 10;

export function landmarksSeen(world: World): LandmarkSeen[] | undefined {
  const c = world.channel;
  if (!c) return undefined;
  const day = marksSeen(world), glimpse = day ? null : rockGlimpse(world);
  if (!day && !rockSeen(world)) return [];
  // In the dark only what he has found of it since it began to show: a name over it for a bearing taken by day would tell him that it is there.
  const from = glimpse?.since ?? -Infinity;
  return standing(world, glimpse ? c.marks.filter((m) => m.kind === "rock") : c.marks, day).map((m) => { const k = c.sights?.bearings[m.id]; return k && k.t >= from ? { ...m, taken: { bearing: k.bearing, t: k.t } } : m; });
}

/** The light gone, the same marks for the page to draw in what light there is: not to be named, found with the glass or measured. Undefined by day. */
export function landShapes(world: World): LandmarkSeen[] | undefined {
  if (!world.channel || marksSeen(world)) return undefined;
  const g = rockGlimpse(world);
  return standing(world, world.channel.marks, false).map((m) => (g && m.kind === "rock" ? { ...m, glimpse: { glass: hundredth(g.glass), eye: hundredth(g.eye) } } : m));
}

/** `dark` false: through the air alone, for the page has the night in its own light. */
function standing(world: World, marks: readonly Landmark[], dark = true): LandmarkSeen[] {
  const me = ours(world);
  return marks.flatMap((m): LandmarkSeen[] => {
    const tide = tideHeight(world, world.t, m), foot = Math.max(0, -depthAt(world, m)), top = Math.max(foot + 5, m.top - tide);
    const s = seeing(world, me, "deck", { id: m.id, x: m.x, y: m.y, height: top }, dark);
    if (s.air <= 0) return [];
    return [{ id: m.id, name: m.name, kind: m.kind, dx: tenth(m.x - me.ship.x), dy: tenth(m.y - me.ship.y), foot: tenth(foot), top: tenth(top), air: hundredth(s.air) }];
  });
}
