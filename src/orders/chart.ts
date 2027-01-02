/**
 * The chart's record (docs/design/the-chart-table.md, models 3 and 4): what is pencilled on the
 * captain's chart, when, and by whom. The printed marks (the charted buoys) are ink and are not in
 * it; the page draws them from the chart frame (CT6).
 *
 * - **The deck brief:** each time the captain leaves the deck, everything the ship knows is plotted,
 *   stamped with that moment: her position (fixed by cross bearings if two charted marks serve, else
 *   reckoned), and every vessel in the ship's book, where she was last seen. There is no wait on
 *   deck at the baseline (the user, 2026-12-10); rapport may add one later.
 * - **The master's glass:** at each turn of the half-hour glass he plots her position, below or not.
 * - **Reports sent below:** while the captain is off the deck, a sail sighted, made out, lost or seen
 *   again is plotted as reported.
 * - A vessel reported by the masthead alone, or seen from the deck hull down, is plotted as a
 *   bearing line from where the ship was, since neither gives her distance. A vessel lost from sight
 *   keeps the point where she was last seen.
 * - **Nothing is taken off by the ship.** A new report adds a mark, and her earlier marks stay. A mark
 *   is added only when the ship knows something newer of the thing than the chart has held, so a
 *   mark the captain has rubbed out is not put back unless the thing has been seen since.
 * - **The eraser is the captain's** (model 4): one mark, every mark of one thing, or every mark older
 *   than a time. Nobody aboard knows or cares what he has rubbed out.
 *
 * Every mark is the ship's belief: positions by the master's reckoning, never the truth.
 */
import * as Maths from "../core/maths.ts";
import { seesOut, upTheShrouds } from "./cabin.ts";
import { CABLE } from "../core/units.ts";
import { doubtOf, fixHer, GLASS, reckonedOf, takeFix } from "./dead-reckoning.ts";
import type { LatLon } from "../core/geo.ts";
import { graticuleOf } from "../coast/period-chart.ts";
import { nameOf, type Known } from "./known.ts";
import { judgedRange } from "./clarity.ts";
import type { GameEvent } from "./types.ts";
import { ours, type World } from "./world.ts";

export type PencilBy = "brief" | "glass" | "report" | "departure" | "lead";

/** One pencil mark on the chart. */
export type PencilMark = {
  /** Its number on the chart, from 1: what `erase mark <n>` names. */
  id: string;
  /** What it is of: our ship's id for her positions, a vessel's id. */
  of: string;
  /** The name written beside it, as the ship knew it then. */
  name: string;
  /** When it was pencilled (the time written beside it), and when the thing was seen. */
  t: number;
  seen: number;
  by: PencilBy;
} & (
  /**
   * `from`, on a fix that moved her more than a cable from the reckoning: where the reckoning had her. Her track runs
   * to it and ends there with a small cross, and begins again at the fix; the jump between is not a leg she sailed
   * (J6's UAT, 2026-12-18).
   */
  /** `doubt`, on a coast: how far out he may be, as he judged it when he pencilled it (m; T220): the circle about her place. */
  | { kind: "position"; x: number; y: number; fixed: boolean; from?: { x: number; y: number }; doubt?: number }
  | { kind: "vessel"; x: number; y: number; course: number | null; speedKn: number | null; /** The range she was seen at (m). */ range: number }
  | { kind: "bearing"; from: { x: number; y: number }; bearing: number }
);

export interface ChartRecord {
  marks: PencilMark[];
  /** The latest time each thing was seen that the chart has held, rubbed out or not. */
  held: Record<string, number>;
  /** How many marks have been pencilled: the next mark's number less one. */
  count: number;
  /**
   * Every place pencilled on it, rubbed out or not, in the plane (m): the sheet is cut to hold them, so it grows to
   * take in a new mark and never shrinks when one is rubbed out (the user's UAT of the first command, 2026-12-18).
   */
  reach?: { minX: number; maxX: number; minY: number; maxY: number };
}

/** The chart's reach grown to take in a place pencilled on it: a mark, or a cast of the lead where she was reckoned. */
export function reachTo(world: World, p: { x: number; y: number }): void {
  const c = record(world), r = c.reach;
  c.reach = r
    ? { minX: Math.min(r.minX, p.x), maxX: Math.max(r.maxX, p.x), minY: Math.min(r.minY, p.y), maxY: Math.max(r.maxY, p.y) }
    : { minX: p.x, maxX: p.x, minY: p.y, maxY: p.y };
}

/** The chart's record: empty until the first thing is pencilled. */
export function chartOf(world: World): ChartRecord {
  return world.chart ?? { marks: [], held: {}, count: 0 };
}

function record(world: World): ChartRecord {
  return (world.chart ??= { marks: [], held: {}, count: 0 });
}

/** A mark before it has its id (an Omit for each kind of mark). */
type Unmarked = PencilMark extends infer M ? (M extends unknown ? Omit<M, "id"> : never) : never;

function add(world: World, mark: Unmarked): void {
  const c = record(world);
  c.marks.push({ ...mark, id: String(++c.count) } as PencilMark);
  c.held[mark.of] = Math.max(c.held[mark.of] ?? -Infinity, mark.seen);
  reachTo(world, mark.kind === "bearing" ? mark.from : mark);
  if (mark.kind === "position" && mark.from) reachTo(world, mark.from);
}

/** A fix moved her more than this (m) from the reckoning: her track begins again at it. */
const NEW_TRACK = 185.2;

/** Where the reckoning had her, if a fix at `at` moved her more than a cable from it. */
const movedFrom = (was: { x: number; y: number }, at: { x: number; y: number }) =>
  Maths.hypot(at.x - was.x, at.y - was.y) > NEW_TRACK ? { from: { x: was.x, y: was.y } } : {};

/** How far out he may be now (m, to the ten), on a coast; nothing in the open sea, where what matters is the other ships (the user). */
const doubted = (world: World): { doubt?: number } => (world.coast && doubtOf(world) > 0 ? { doubt: Math.round(doubtOf(world) / 10) * 10 } : {});

/** The captain's departure pencilled as a fix (`was`, the reckoning it replaced). */
export function pencilFix(world: World, at: { x: number; y: number }, was: { x: number; y: number }): void {
  const me = ours(world);
  add(world, { of: me.id, name: me.ship.name ?? me.id, t: world.t, seen: world.t, by: "departure", kind: "position", x: at.x, y: at.y, fixed: true, ...movedFrom(was, at), ...doubted(world) });
}

/** A bearing of a mark on the land that the captain has taken, ruled back from it; the last of each mark alone is kept. */
export function ruleBearing(world: World, m: { id: string; name: string; x: number; y: number }, bearing: number): void {
  const c = record(world), of = `bearing of ${m.id}`;
  c.marks = c.marks.filter((k) => k.of !== of);
  add(world, { of, name: m.name.replace(/^the /, ""), t: world.t, seen: world.t, by: "glass", kind: "bearing", from: { x: m.x, y: m.y }, bearing: (bearing + 180) % 360 });
}

/**
 * A latitude and longitude read off the chart's printed lines, as the true one the master plots it at: the sheet's
 * graticule taken back off (Decided here 14). A click on the paper, or figures read off its margin, fall where read.
 */
export function chartToTrue(world: World, ll: LatLon): LatLon {
  const g = world.coast ? graticuleOf(world.coast) : { dLat: 0, dLon: 0 };
  return { lat: ll.lat - g.dLat, lon: ll.lon - g.dLon };
}

/** Her position, by the master: fixed if two charted marks serve (and his reckoning starts again from it), else reckoned. */
function plotPosition(world: World, by: PencilBy): void {
  const me = ours(world), r = world.reckoned;
  const fix = by === "glass" ? (r?.fix && r.fix.t === world.t ? r.fix : null) : takeFix(world);
  const was = reckonedOf(world);
  if (fix && r && by !== "glass") fixHer(world, fix);
  const at = fix ?? reckonedOf(world);
  // At the glass he pencils nothing if she lies within a cable of her last position still on the chart (at anchor,
  // hove to): the marks would only pile up on one spot. A fix where that was reckoned is pencilled all the same.
  if (by === "glass") {
    const last = chartOf(world).marks.filter((m) => m.of === me.id && m.kind === "position").at(-1);
    if (last?.kind === "position" && Maths.hypot(last.x - at.x, last.y - at.y) < CABLE && (last.fixed || !fix)) return;
  }
  add(world, { of: me.id, name: me.ship.name ?? me.id, t: world.t, seen: world.t, by, kind: "position", x: at.x, y: at.y, fixed: !!fix, ...(fix && by !== "glass" ? movedFrom(was, at) : {}), ...doubted(world) });
}

/** A vessel from the ship's book, if the book has her newer than the chart does. */
function plotVessel(world: World, k: Known, by: PencilBy): void {
  if (k.kind !== "vessel" || k.id === ours(world).id) return;
  const held = chartOf(world).held[k.id];
  if (held !== undefined && k.last.t <= held + 1e-9) return;
  const base = { of: k.id, name: nameOf(world, k), t: world.t, seen: k.last.t, by };
  // A bearing with no range: from the masthead, or from the deck while she is hull down and her
  // distance cannot be judged (the rule the officers' answers use, clarity.ts).
  const unjudged = k.last.by === "masthead" || (k.deck && judgedRange(world, ours(world), k.id) === null);
  if (unjudged) {
    const b = (k.last.bearing * Math.PI) / 180;
    add(world, { ...base, kind: "bearing", from: { x: k.last.x - Maths.sin(b) * k.last.range, y: k.last.y - Maths.cos(b) * k.last.range }, bearing: k.last.bearing });
  } else {
    add(world, { ...base, kind: "vessel", x: k.last.x, y: k.last.y, course: k.figure?.course ?? null, speedKn: k.figure?.speedKn ?? null, range: k.last.range });
  }
}

/** The deck brief: as the captain leaves the deck, everything the ship knows is plotted. */
export function plotBrief(world: World): void {
  plotPosition(world, "brief");
  for (const k of Object.values(ours(world).known?.list ?? {})) plotVessel(world, k, "brief");
}

/** Reports that are sent below: what the lookouts and the officer of the watch report of a vessel. */
const SENT_BELOW = new Set(["Sighted", "SightedAgain", "LostToSight", "MadeOut"]);

/** Each step, after the master's reckoning: his glass, and the reports sent below while the captain is off the deck. */
export function keepChart(world: World, events: GameEvent[], dt: number): void {
  if (Math.floor(world.t / GLASS) !== Math.floor((world.t - dt) / GLASS)) plotPosition(world, "glass");
  // Moved by the lead (21's pickup at seed 3: the casts moved, the track and her place did not): pencilled where he now
  // has her, a fix if a line fixed her, the track begun again from where he had her.
  for (const e of events) {
    if ((e.type !== "ReckonedByLead" && e.type !== "PlacedByBearing") || (!e.data?.dx && !e.data?.dy)) continue;
    const me = ours(world), at = reckonedOf(world), was = { x: at.x - Number(e.data.dx), y: at.y - Number(e.data.dy) };
    add(world, { of: me.id, name: me.ship.name ?? me.id, t: world.t, seen: world.t, by: "lead", kind: "position", x: at.x, y: at.y, fixed: e.type === "ReckonedByLead" && !e.data.nearest, ...movedFrom(was, at), ...doubted(world) });
  }
  if (seesOut(world) || upTheShrouds(world) > 0) return;
  const book = ours(world).known?.list ?? {};
  for (const e of events) {
    if (!SENT_BELOW.has(e.type)) continue;
    const k = book[String(e.data?.id)];
    if (k) plotVessel(world, k, "report");
  }
}

/** Rub out one mark. False if there is no such mark. */
export function eraseMark(world: World, id: string): boolean {
  const c = world.chart;
  const i = c ? c.marks.findIndex((m) => m.id === id) : -1;
  if (i < 0) return false;
  c!.marks.splice(i, 1);
  return true;
}

/** Rub out every mark of one thing (a vessel, or her own positions); how many. */
export function eraseOf(world: World, of: string): number {
  const c = world.chart;
  if (!c) return 0;
  const n = c.marks.length;
  c.marks = c.marks.filter((m) => m.of !== of);
  return n - c.marks.length;
}

/** Rub out every pencil mark; how many. */
export function eraseAll(world: World): number {
  const n = world.chart?.marks.length ?? 0;
  if (world.chart) world.chart.marks = [];
  return n;
}

/** Rub out every mark pencilled more than `seconds` ago; how many. */
export function eraseOlderThan(world: World, seconds: number): number {
  const c = world.chart;
  if (!c) return 0;
  const n = c.marks.length;
  c.marks = c.marks.filter((m) => world.t - m.t <= seconds);
  return n - c.marks.length;
}
