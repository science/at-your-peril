/**
 * The fleet that the corvette was the lookout of (docs/design/level-3-the-fight.md, "The fleet, and running down to it"; T324): a place, a course and a speed, and what our people can see
 * of it from where the ship is, by the one rule of sight (clarity.ts) and the rule for every strange sail (stages.ts). The ships are not sailed by the engine: they keep their order
 * and their course, and nothing that is done near them moves them. Nobody of ours knows that they are there before somebody has seen them.
 */
import * as Maths from "../core/maths.ts";
import { norm180, norm360 } from "../core/angles.ts";
import { rangeTo, type Pt } from "../core/relative.ts";
import { CABLE, KNOT, NAUTICAL_MILE } from "../core/units.ts";
import { heightsOf } from "../ship/heights.ts";
import { THAMES } from "../ship/classes/thames.ts";
import { seeing, type Post } from "./clarity.ts";
import { GLASS } from "./signals.ts";
import { ours, type World } from "./world.ts";

/** What has been made out of it, in the order in which it can be: sails and more than one; great ships of three masts, and a great number of them; ships of the line, and how many. */
export type FleetKnown = "sails" | "ships" | "line";
export interface PicketFleet {
  /** Where the leading ship was, when, and how they sail: their course (deg true) and speed (m/s). */
  t: number; x: number; y: number; course: number; speed: number;
  /** Since when each thing has been in sight, while it is being read; and when it was told. */
  reading: Partial<Record<FleetKnown, number>>;
  told: Partial<Record<FleetKnown | "near", number>>;
  /** How many of the line were counted. */
  count?: number;
}
export interface FleetShip extends Pt { id: string; heading: number; height: number; line: boolean }

/** Seven of the line, which is how many of Bouvet's nobody has written down that morning (the plan), in one line two cables apart; and two frigates, a mile to leeward of it. ESTIMATES. */
export const OF_THE_LINE = 7;
const APART = 2 * CABLE, FRIGATES = [{ astern: 3 * CABLE, lee: NAUTICAL_MILE }, { astern: 10 * CABLE, lee: NAUTICAL_MILE }];
/** They wait for ships that they have lost, under topsails (kn); and a ship of the line lies no nearer the wind than this (deg). ESTIMATES. */
const WAITING = 4, CLOSE = 67;
/** A ship of 74 guns: her truck above the water, the gap between her foremost mast and her mizzen, the sills of her lower ports, and a port (m). ESTIMATES, by Steel's proportions. */
const TWO_DECKER = { truck: 56, masts: 32, sill: 1.7, port: 1.5 };
/** What each thing needs: an arc (minutes) and a share of contrast left by the air, as in stages.ts; and how long it is looked at (s). */
const RIG = { arc: 4, contrast: 0.1 }, PORTS = { arc: 3, contrast: 0.2 }, READ_S: Record<FleetKnown, number> = { sails: 60, ships: 60, line: 120 };
/** So many of them with three masts to be made out, and it is a great number. */
const MANY = 5;
/** Mr Hext is up at the masthead with his glass so long after the first hail (s). */
const GLASS_UP_S = 120;

/** A fleet whose leading ship is at `at` now, standing to the westward, or as near to that as it can lie. */
export function placeFleet(at: Pt, t: number, windFrom: number): PicketFleet {
  const off = norm180(270 - windFrom);
  return { t, x: at.x, y: at.y, course: Math.round(Math.abs(off) >= CLOSE ? 270 : norm360(windFrom + (off < 0 ? -CLOSE : CLOSE))), speed: WAITING * KNOT, reading: {}, told: {} };
}

/** Every ship of it, where she is now. None in a world with no fleet. */
export function fleetShips(world: World): FleetShip[] {
  const f = world.picket?.fleet;
  if (!f) return [];
  const h = (f.course * Math.PI) / 180, on = Maths.sin(h), up = Maths.cos(h), run = f.speed * (world.t - f.t), side = norm180(world.wind.meanDir - f.course) >= 0 ? -1 : 1;
  const at = (id: string, astern: number, lee: number, line: boolean): FleetShip => {
    const d = run - astern, out = side * lee;
    return { id, x: f.x + d * on + out * up, y: f.y + d * up - out * on, heading: f.course, height: line ? TWO_DECKER.truck : heightsOf(THAMES).truck, line };
  };
  return [...Array.from({ length: OF_THE_LINE }, (_, i) => at(`fleet-${i + 1}`, i * APART, 0, true)), ...FRIGATES.map((x, i) => at(`fleet-f${i + 1}`, x.astern, x.lee, false))];
}
/** The middle of the line. */
export const fleetMiddle = (world: World): FleetShip | null => fleetShips(world)[(OF_THE_LINE - 1) / 2] ?? null;

/** How near the nearest ship of it is, and the nearest of the line (m). */
export function offFleet(world: World): { any: number; line: number } {
  const me = ours(world).ship, all = fleetShips(world), least = (xs: FleetShip[]) => Math.min(Infinity, ...xs.map((s) => rangeTo(me, s)));
  return { any: least(all), line: least(all.filter((s) => s.line)) };
}
/** So near them (m) they could have a frigate after us before we were clear; and within long gunshot of a ship of the line, a mile and a quarter. ESTIMATES. */
export const TOO_NEAR = 3 * NAUTICAL_MILE, GUNSHOT = 1.25 * NAUTICAL_MILE;

/** How many of them can be seen now from the deck or the masthead at all; have their three masts made out; and, of the line, have two rows of ports made out with a glass. */
export function makesOut(world: World): Record<FleetKnown, number> {
  const me = ours(world), out = { sails: 0, ships: 0, line: 0 }, far = fleetMiddle(world);
  if (!far || rangeTo(me.ship, far) > (world.visibility?.clear ?? 4 * NAUTICAL_MILE) + 2 * NAUTICAL_MILE) return out;
  const fills = (size: number, arc: number, range: number, gain: number): boolean => size / range >= ((arc / 60) * Math.PI) / 180 / gain;
  for (const s of fleetShips(world)) {
    const range = Math.max(1, rangeTo(me.ship, s)), seen = (["masthead", "deck"] as Post[]).map((p) => seeing(world, me, p, s)).filter((x) => x.clarity > 0);
    if (!seen.length) continue;
    out.sails++;
    const contrast = 0.02 + 0.98 * seen[0]!.air, bow = Math.abs(norm180((Maths.atan2(me.ship.x - s.x, me.ship.y - s.y) * 180) / Math.PI - s.heading));
    if (contrast >= RIG.contrast && seen.some((x) => x.hidden <= s.height / 2) && fills(TWO_DECKER.masts, RIG.arc, range, 1) && bow >= 20 && bow <= 160) out.ships++;
    if (s.line && contrast >= PORTS.contrast && seen.some((x) => x.hidden <= TWO_DECKER.sill) && fills(TWO_DECKER.port, PORTS.arc, range, GLASS) && Math.abs(90 - bow) <= 60) out.line++;
  }
  return out;
}

/** The most that the captain has been told of it; null for nothing. */
export function fleetKnown(world: World): FleetKnown | null {
  const t = world.picket?.fleet?.told;
  return !t ? null : t.line !== undefined ? "line" : t.ships !== undefined ? "ships" : t.sails !== undefined ? "sails" : null;
}

/** One look for it: what is newly made out, and how many; null with nothing to tell. `wait`: somebody nearer is to be told of first. */
export function watchFleet(world: World, wait: boolean): { what: FleetKnown; count: number } | null {
  const f = world.picket?.fleet;
  if (!f) return null;
  const n = makesOut(world), first = Math.min(f.told.sails ?? Infinity, f.told.ships ?? Infinity);
  const plain: Record<FleetKnown, boolean> = { sails: n.sails > 1, ships: n.ships >= MANY, line: n.line === OF_THE_LINE && world.t - first >= GLASS_UP_S };
  for (const k of ["sails", "ships", "line"] as const) if (plain[k]) f.reading[k] ??= world.t; else delete f.reading[k];
  if (wait) return null;
  const what = (["line", "ships", "sails"] as const).find((k) => f.told[k] === undefined && f.reading[k] !== undefined && world.t - f.reading[k]! >= READ_S[k]);
  if (!what || (what === "sails" && first < Infinity) || (what === "ships" && f.told.line !== undefined)) return null;
  f.told[what] = world.t;
  if (what === "line") f.count = n.line;
  return { what, count: n[what] };
}
