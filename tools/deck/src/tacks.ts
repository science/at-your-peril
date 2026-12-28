/**
 * Working to windward on the chart (docs/design/the-chart-instruments.md): the two boards to a place that she cannot lie, and where to go
 * about. Pure, in metres east and north of where she starts (test/deck/tacks.test.ts). By what the captain knows and nothing more: the wind as
 * he last had it, the angle she makes good full and by, the speed the master looks for from her, and the set as he is given it. Nothing is allowed for the way lost in stays.
 */
import type { ChartBeat } from "../../../src/present/beat-frame.ts";
import { compassName } from "../../../src/core/angles.ts";
import { distanceWords } from "./chart.ts";

import type { Board, Boards } from "../../../src/core/beating.ts";
export { beatTo, overGround, type Board, type Boards, type Tack } from "../../../src/core/beating.ts";
/** What she beats by, as the captain knows it (`ChartFrame.beat`). */
export type Beat = ChartBeat;

const knots = (kn: number) => { const h = Math.round(kn * 2), whole = Math.floor(h / 2); return `${whole || !(h % 2) ? whole : ""}${h % 2 ? "½" : ""} knot${h <= 2 ? "" : "s"}`; };
const boardWords = (l: Board) => `${l.tack === "starboard" ? "starboard" : "larboard"} tack: ${compassName(l.bearing)}, ${distanceWords(l.miles)}, ${Math.max(1, Math.round(l.minutes))} minutes`;

/** The label by the pointer: the boards of the way chosen, and what they are worked from. */
export function beatWords(b: Beat, r: Boards, way: number, placed?: string): string[] {
  const by = [`the wind at ${compassName(b.wind)}${b.when ? `, ${b.when}` : ""}`, `about ${knots(b.kn)}`, ...(b.set && b.set.kn >= 0.25 ? [`a set of ${knots(b.set.kn)} to the ${compassName(b.set.toward)}`] : [])];
  const from = `${placed ? `From her place at ${placed}, by` : "By"} ${by.slice(0, -1).join(", ")}, and ${by.at(-1)}`, w = r.ways[way] ?? r.ways[0];
  if (r.lies) return ["She can lie it: no need to tack", from];
  if (!w) return ["She'll not get there against this set", from];
  const second = boardWords(w[1]!);
  return [`Full and by, ${boardWords(w[0]!)}`, `Go about. ${second.charAt(0).toUpperCase()}${second.slice(1)}`, from];
}
