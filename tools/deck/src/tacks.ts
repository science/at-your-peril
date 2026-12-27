/**
 * Working to windward on the chart (docs/design/the-chart-instruments.md): the two boards to a place that she cannot lie, and where to go
 * about. Pure, in metres east and north of where she starts (test/deck/tacks.test.ts). By what the captain knows and nothing more: the wind as
 * he last had it, the angle she makes good full and by, the speed the master looks for from her, and the set as he is given it. Nothing is allowed for the way lost in stays.
 */
import type { ChartBeat } from "../../../src/present/beat-frame.ts";
import { compassName } from "../../../src/core/angles.ts";
import { distanceWords } from "./chart.ts";

export type Tack = "starboard" | "larboard";
const OTHER: Record<Tack, Tack> = { starboard: "larboard", larboard: "starboard" };
/** What she beats by, as the captain knows it (`ChartFrame.beat`). */
export type Beat = ChartBeat;
export interface Board { tack: Tack; /** Over the ground (deg true). */ bearing: number; miles: number; minutes: number; to: { x: number; y: number } }
/** The ways round, first the one that begins on the tack she is on; none if she can lie it, or if there is none. */
export interface Boards { lies: boolean; ways: Board[][] }

const MILE = 1852, RAD = Math.PI / 180;
const norm = (d: number) => ((d % 360) + 360) % 360;
const vector = (deg: number, kn: number) => ({ x: kn * Math.sin(deg * RAD), y: kn * Math.cos(deg * RAD) });

/** Her way over the ground full and by on a tack (knots east and north): the wind on her right hand on the starboard tack, so she goes to the left of it. */
export function overGround(b: Beat, tack: Tack): { x: number; y: number } {
  const w = vector(b.wind + (tack === "starboard" ? -b.made : b.made), b.kn), s = b.set ? vector(b.set.toward, b.set.kn) : { x: 0, y: 0 };
  return { x: w.x + s.x, y: w.y + s.y };
}

/** Whether some course she can sail, at that speed, comes straight to the place with the set in it. */
function canLie(b: Beat, to: { x: number; y: number }): boolean {
  const d = Math.hypot(to.x, to.y), u = { x: to.x / d, y: to.y / d }, s = b.set ? vector(b.set.toward, b.set.kn) : { x: 0, y: 0 };
  // The set across the way there is to be stemmed by her head: how far she must point off, and whether the wind lets her.
  const across = s.x * u.y - s.y * u.x;
  if (Math.abs(across) >= b.kn) return false;
  const point = Math.atan2(u.x, u.y) / RAD - Math.asin(across / b.kn) / RAD, ahead = Math.sqrt(b.kn ** 2 - across ** 2) + s.x * u.x + s.y * u.y;
  return ahead > 0 && Math.abs(((norm(point - b.wind) + 180) % 360) - 180) >= b.made - 1e-6;
}

/** The boards to a place `to` metres east and north of her. */
export function beatTo(b: Beat, to: { x: number; y: number }): Boards {
  if (canLie(b, to)) return { lies: true, ways: [] };
  const one = overGround(b, b.tack), two = overGround(b, OTHER[b.tack]), det = one.x * two.y - one.y * two.x;
  if (Math.abs(det) < 1e-9) return { lies: false, ways: [] };
  // So many hours on the one and so many on the other come to the place.
  const h1 = (to.x * two.y - to.y * two.x) / det / MILE, h2 = (one.x * to.y - one.y * to.x) / det / MILE;
  if (h1 < 0 || h2 < 0) return { lies: false, ways: [] };
  const board = (tack: Tack, v: { x: number; y: number }, h: number, end: { x: number; y: number }): Board => ({ tack, bearing: norm(Math.atan2(v.x, v.y) / RAD), miles: Math.hypot(v.x, v.y) * h, minutes: h * 60, to: end });
  const end = (v: { x: number; y: number }, h: number) => ({ x: v.x * h * MILE, y: v.y * h * MILE });
  return { lies: false, ways: [
    [board(b.tack, one, h1, end(one, h1)), board(OTHER[b.tack], two, h2, { ...to })],
    [board(OTHER[b.tack], two, h2, end(two, h2)), board(b.tack, one, h1, { ...to })],
  ] };
}

const knots = (kn: number) => { const h = Math.round(kn * 2), whole = Math.floor(h / 2); return `${whole || !(h % 2) ? whole : ""}${h % 2 ? "½" : ""} knot${h <= 2 ? "" : "s"}`; };
const boardWords = (l: Board) => `${l.tack === "starboard" ? "starboard" : "larboard"} tack: ${compassName(l.bearing)}, ${distanceWords(l.miles)}, ${Math.max(1, Math.round(l.minutes))} minutes`;

/** The label by the pointer: the boards of the way chosen, and what they are worked from. */
export function beatWords(b: Beat, r: Boards, way: number): string[] {
  const by = [`the wind at ${compassName(b.wind)}${b.when ? `, ${b.when}` : ""}`, `about ${knots(b.kn)}`, ...(b.set && b.set.kn >= 0.25 ? [`a set of ${knots(b.set.kn)} to the ${compassName(b.set.toward)}`] : [])];
  const from = `By ${by.slice(0, -1).join(", ")}, and ${by.at(-1)}`, w = r.ways[way] ?? r.ways[0];
  if (r.lies) return ["She can lie it: no need to tack", from];
  if (!w) return ["She'll not get there against this set", from];
  const second = boardWords(w[1]!);
  return [`Full and by, ${boardWords(w[0]!)}`, `Go about. ${second.charAt(0).toUpperCase()}${second.slice(1)}`, from];
}
