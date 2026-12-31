/**
 * Things in the sea that are not ships: buoys and mark boats for sea trials, the moored target
 * raft, Broke's cask with its square of canvas for great-gun exercise (docs/design/gunnery.md, D6), and the dockyard hoy that is chased and boarded in working up
 * (docs/design/the-hoy.md), the one that moves (objects/motion.ts). Each has a footprint for collisions: a capsule (a segment
 * along its heading, of half-length `half`, swept by `radius`); a buoy is a circle (half = 0).
 *
 * Buoys of the period were wooden casks or cones moored by a chain to a sinker: a can buoy is
 * flat-topped, a nun buoy a double cone. Dimensions are typical, not from a particular source.
 */
import * as Maths from "../core/maths.ts";
import type { Pt } from "../core/shapes.ts";

export type ObjectKind = "can" | "nun" | "mark-boat" | "target-raft" | "cask" | "hoy";

/**
 * How a vessel among the objects is moving. Moored, she stays put; under way, she holds her
 * course and gathers way toward her speed; lashed alongside the ship, the world moves her with
 * it; let go, she lies to where she is.
 */
export interface Motion {
  state: "moored" | "under way" | "lashed" | "lying to";
  /** The course she steers under way (deg true). */
  course: number;
  /** Her speed through the water now, and the speed she makes under way (m/s). */
  speed: number;
  target: number;
  /** Seconds still to lie where she is after slipping, while her people make sail. */
  wait?: number;
  /** If set, her course is the direction the wind blows from plus this (deg), followed as the wind shifts. */
  offWind?: number;
}

export interface Footprint { half: number; radius: number }

export interface SeaObject {
  id: string;
  name: string;
  kind: ObjectKind;
  /** Position (m, x east, y north) and heading (deg true, the capsule's long axis). */
  x: number;
  y: number;
  heading: number;
  footprint: Footprint;
  /** Height above the water (m), for how far off it can be seen. */
  height: number;
  /** Moored objects keep their position. */
  moored: boolean;
  /** Other names the captain may use for it. */
  aliases: string[];
  /** A vessel's motion; absent for buoys, boats and rafts, which never move. */
  motion?: Motion;
}

export const OBJECT_KINDS: Record<ObjectKind, { footprint: Footprint; height: number; describe: string }> = {
  can: { footprint: { half: 0, radius: 0.75 }, height: 1.2, describe: "a red can buoy" },
  nun: { footprint: { half: 0, radius: 0.75 }, height: 1.5, describe: "a black nun buoy" },
  "mark-boat": { footprint: { half: 2.5, radius: 1 }, height: 6, describe: "a moored boat with a flag" },
  "target-raft": { footprint: { half: 1.5, radius: 1.5 }, height: 3, describe: "a raft of casks with a canvas screen" },
  // Its sizes are the ballistics' (CASK and CANVAS in src/ballistics/strike.ts).
  cask: { footprint: { half: 0, radius: 0.35 }, height: 1.8, describe: "a beef cask moored, with a four-foot square of canvas on a staff" },
  // About 19 m long and 6 m in the beam, her masthead about 18 m above the water (estimates: docs/references/boarding-under-way.md).
  hoy: { footprint: { half: 6.5, radius: 3 }, height: 18, describe: "a dockyard hoy, a single-masted vessel" },
};

export function createObject(kind: ObjectKind, opts: { id: string; name: string; x: number; y: number; heading?: number; aliases?: string[] }): SeaObject {
  const k = OBJECT_KINDS[kind];
  return {
    id: opts.id, name: opts.name, kind, x: opts.x, y: opts.y, heading: opts.heading ?? 0,
    footprint: { ...k.footprint }, height: k.height, moored: true, aliases: opts.aliases ?? [],
    ...(kind === "hoy" ? { motion: { state: "moored" as const, course: opts.heading ?? 0, speed: 0, target: 0 } } : {}),
  };
}

/** The footprint's segment ends (equal for a circle). */
export function footprintSegment(o: Pick<SeaObject, "x" | "y" | "heading" | "footprint">): [Pt, Pt] {
  const h = (o.heading * Math.PI) / 180;
  const dx = o.footprint.half * Maths.sin(h), dy = o.footprint.half * Maths.cos(h);
  return [{ x: o.x - dx, y: o.y - dy }, { x: o.x + dx, y: o.y + dy }];
}

/**
 * "No. 1", "no 1", "number 1" and "1" all name buoy No. 1; "the mark boat" and "mark boat" alike. Accents
 * are folded first (T27): "Jeune Adèle" and "chasse-marée" key as they are typed without them.
 */
const normal = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\b(the|buoy|number)\b/g, "").replace(/\bno\b\.?/g, "").replace(/[^a-z0-9]+/g, "");
/** The form names are compared in: two names with the same key name the same thing. */
export const nameKey = normal;

export function findObject<T extends { id: string; name: string; aliases?: string[] }>(objects: readonly T[], text: string): T | null {
  const want = normal(text);
  if (!want) return null;
  return objects.find((o) => [o.id, o.name, ...(o.aliases ?? [])].some((n) => normal(n) === want)) ?? null;
}
