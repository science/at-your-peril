/**
 * The pilot's marks as the deck sees them (docs/design/the-pilots-channel.md, PC5): where each lies from her, how high its foot
 * and its top stand above the water now, how plain it is through the air, and the bearing last taken of it. None in the dark, when
 * no bearing can be had of them: they stand there still, as shapes with no more to them (`landShapes`; the user's UAT, 2026-12-28).
 * On the white rock a light falls now and again (orders/rock-glimpse.ts; the user, 2026-12-29): it is drawn, and no more is to be had of it than of the others.
 * The things of a harbour looked into go the same way (harbour-look.ts). Undefined in every level that has neither.
 */
import { depthAt, tideHeight } from "../coast/coast.ts";
import type { Landmark } from "../coast/pilots-bay.ts";
import { marksSeen } from "../orders/channel.ts";
import { postOf } from "../orders/cabin.ts";
import { seeing } from "../orders/clarity.ts";
import { rockGlimpse } from "../orders/rock-glimpse.ts";
import { hasName, moreOf, nameNow, thingsSeen, type LookKind } from "../orders/harbour-look.ts";
import { ours, type World } from "../orders/world.ts";

export interface LandmarkSeen {
  id: string;
  name: string;
  kind: Landmark["kind"] | LookKind;
  /** From her (m east, m north). */
  dx: number;
  dy: number;
  /** Its foot and its top above the water as it stands (m). */
  foot: number;
  top: number;
  /** How plain it is through the air (0 to 1), as a ship's is. */
  air: number;
  /** Of a thing in a harbour looked into (harbour-look.ts): a vessel's class; which way it heads or faces (deg true); so many of them. */
  shape?: string;
  heading?: number;
  many?: number;
  /** He has made it out on the shore, with the glass held upon it or by its bearing: it has its name from then on. */
  found?: true;
  /** There is more of it to be made out than he has, and the glass is to be held upon it again: a vessel's hull, where he had her masts. */
  more?: true;
  /** The bearing last taken of it (deg true, whole), and when (game time, s). */
  taken?: { bearing: number; t: number };
  /** The light on the white rock's top in the dark just now: how pale to draw it, through the glass and to the naked eye (0 to 1). */
  glimpse?: { glass: number; eye: number };
}

const hundredth = (x: number) => Math.round(x * 100) / 100;
const tenth = (x: number) => Math.round(x * 10) / 10;

/** What the page is told of a thing that he has not had in his glass: that it is there to be drawn, and no name. */
const UNNAMED = "something ashore";
/** What shows of a harbour looked into, by day, from the post that he is at; each by its name once he has made it out. */
function harbourSeen(world: World): LandmarkSeen[] {
  const l = world.look!, me = ours(world).ship;
  return thingsSeen(world).map((s) => { const { thing: t, foot, top, air } = s, k = l.bearings[t.id], has = hasName(l, t); return {
    id: t.id, name: has ? nameNow(l, t) : UNNAMED, kind: t.kind, dx: tenth(t.x - me.x), dy: tenth(t.y - me.y), foot: tenth(foot), top: tenth(top), air: hundredth(air),
    ...(t.shape ? { shape: t.shape } : {}), ...(t.heading !== undefined ? { heading: t.heading } : {}), ...(t.many !== undefined ? { many: t.many } : {}), ...(has ? { found: true as const } : {}), ...(moreOf(l, s) ? { more: true as const } : {}), ...(k ? { taken: k } : {}),
  }; });
}

export function landmarksSeen(world: World): LandmarkSeen[] | undefined {
  if (world.look) return harbourSeen(world);
  const c = world.channel;
  if (!c) return undefined;
  return marksSeen(world) ? standing(world, c.marks).map((m) => { const k = c.sights?.bearings[m.id]; return k ? { ...m, found: true as const, taken: { bearing: k.bearing, t: k.t } } : c.sights?.found?.includes(m.id) ? { ...m, found: true as const } : m; }) : [];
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
    const s = seeing(world, me, postOf(world), { id: m.id, x: m.x, y: m.y, height: top }, dark);
    if (s.air <= 0) return [];
    return [{ id: m.id, name: m.name, kind: m.kind, dx: tenth(m.x - me.ship.x), dy: tenth(m.y - me.ship.y), foot: tenth(foot), top: tenth(top), air: hundredth(s.air) }];
  });
}
