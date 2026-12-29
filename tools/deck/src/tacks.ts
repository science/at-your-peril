/**
 * Working to windward on the chart (docs/design/the-chart-instruments.md): the two boards to a place that she cannot lie, and where to go
 * about. Pure, in metres east and north of where she starts (test/deck/tacks.test.ts). By what the captain knows and nothing more: the wind as
 * he last had it, the angle she makes good full and by, and the way she has on her now. The set is named beside it and not allowed for, nor the way lost in stays.
 */
import type { ChartBeat, ChartSet } from "../../../src/present/beat-frame.ts";
import { compassName } from "../../../src/core/angles.ts";
import { distanceWords, hasWay, setWords, timeWords, type Speed } from "./chart.ts";

import type { Board, Boards } from "../../../src/core/beating.ts";
export { beatTo, overGround, type Board, type Boards, type Tack } from "../../../src/core/beating.ts";
/** What she beats by, as the captain knows it (`ChartFrame.beat`). */
export type Beat = ChartBeat;

const boardWords = (l: Board, timed: boolean) => `${l.tack === "starboard" ? "starboard" : "larboard"} tack: ${compassName(l.bearing)}, ${distanceWords(l.miles)}${timed ? `, ${Math.max(1, Math.round(l.minutes))} minutes` : ""}`;

/** What the tool lays the boards by (the user, 2026-12-28): the wind, and the way she has on her now; the set is named and not allowed for. With no way on her the boards are as long, and no time is given. */
export function layBy(b: Beat, speed: Speed | null): Beat {
  const { set: _set, ...rest } = b;
  return { ...rest, kn: hasWay(speed) ? speed.kn : b.kn };
}

/** The label by the pointer: the boards of the way chosen, the time in all at her speed now, what they are worked from, and the set. */
export function beatWords(b: Beat, r: Boards, way: number, o: { speed: Speed | null; set?: ChartSet; miles: number; placed?: string }): string[] {
  const from = `${o.placed ? `From her place at ${o.placed}, by` : "By"} the wind at ${compassName(b.wind)}${b.when ? `, ${b.when}` : ""}`, w = r.ways[way] ?? r.ways[0], timed = hasWay(o.speed);
  if (r.lies || !w) return ["She can lie it: no need to tack", timeWords(o.miles, o.speed), setWords(o.set), from];
  const second = boardWords(w[1]!, timed);
  return [`Full and by, ${boardWords(w[0]!, timed)}`, `Go about. ${second.charAt(0).toUpperCase()}${second.slice(1)}`, `${timed ? "In all " : ""}${timeWords(w[0]!.miles + w[1]!.miles, o.speed)}`, setWords(o.set), from];
}
