/**
 * The chart frame (docs/design/the-chart-table.md, model 6): what the chart page is sent, built from
 * the printed marks, the chart's pencil (orders/chart.ts), the captain's orders and how they stand
 * (orders/order-book.ts) and where the captain is. It is paper: nothing in it comes from the truth
 * of the moment, so it changes only at a brief, a glass or a report, and the server sends it only
 * when it has changed.
 *
 * Every point is given in latitude and longitude, as a chart gives it: the printed buoys where they
 * are charted, and the pencil where the ship believed things were. No world coordinates and no
 * origin are sent, so the page cannot place anything the chart does not hold.
 */
import * as Maths from "../core/maths.ts";
import { aimsInHand } from "./aims-in-hand.ts";
import { BOTTOM_LETTERS, type Bottom } from "../coast/coast.ts";
import type { PilotNote } from "../coast/pilot-notes.ts";
import { toLatLon, type LatLon } from "../core/geo.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { POINT } from "../core/angles.ts";
import { FATHOM } from "../ship/ground-tackle.ts";
import { BAY_OF_SAINT_BRIEUC, PLACES } from "../coast/places.ts";
import { stationOf, type Where } from "../orders/cabin.ts";
import { directionsFor, readDirections, sourceWords } from "../coast/directions.ts";
import { chartOf, type PencilBy } from "../orders/chart.ts";
import { reckonedOf } from "../orders/dead-reckoning.ts";
import { beatOf, setKnown, type ChartBeat, type ChartSet } from "./beat-frame.ts";
import { sailingFrame, type SailingFrame } from "./sailing-frame.ts";
import type { PeriodChart } from "../coast/period-chart.ts";
import { writtenOrders, type WrittenOrders } from "./written-orders.ts";
import { orderBookNow, type PartState } from "../orders/order-book.ts";
import { DEFAULT_ORIGIN, ours, type World } from "../orders/world.ts";
import { levelAim, orderedPlace } from "../orders/level-orders.ts";
import { ENTRY, POOL, POOL_ANGLE } from "../orders/channel-entry.ts";
import { halfPointWords } from "../core/angles.ts";
import { ENTRY_BEARINGS } from "../coast/pilots-bay.ts";
import { channelPlan, type Plan } from "../orders/channel-plan.ts";
import { tagShown } from "../orders/known.ts";
import { struckLabel } from "../orders/struck-known.ts";
import { clockTime, describeEvent } from "./text.ts";
import { chartAnchors, type ChartAnchor } from "./chart-anchors.ts";
import { nightChart, type NightChart } from "./night-seen.ts";

const withAnchors = (world: World): { anchors?: ChartAnchor[] } => { const a = chartAnchors(world); return a ? { anchors: a } : {}; };


export const CHART_VERSION = 1;

export interface ChartSheet { south: number; north: number; west: number; east: number }

/** Each mark carries the time written beside it ("08:16"), as a master wrote it. */
export type ChartPencil = { id: string; of: string; name: string; t: number; when: string; seen: number; by: PencilBy; /** Her letter (T150), while she is a stranger. */ tag?: string; /** Her state if she has struck, as known (T154). */ struck?: string } & (
  /** `from`: where the reckoning had her when this fix moved her; the track before ends there (a small cross). */
  | { kind: "position"; lat: number; lon: number; fixed: boolean; from?: LatLon; /** How far out he may be (m), on a coast (T220). */ doubt?: number }
  | { kind: "vessel"; lat: number; lon: number; course: number | null; speedKn: number | null; range: number }
  | { kind: "bearing"; from: LatLon; bearing: number }
);

export interface ChartFrame {
  v: typeof CHART_VERSION;
  /** The sheet's edges (deg), whole minutes of arc a mile beyond everything on it; null while it is blank. */
  sheet: ChartSheet | null;
  /** The buoys and boats laid for the level, and the places its orders name (kind "place"), printed in ink. */
  printed: { id: string; name: string; kind: string; lat: number; lon: number; /** Marked by the pilot, with a cross in charcoal, and what he says of it (the user, 2026-12-28). */ note?: string }[];
  pencil: ChartPencil[];
  /** A trial's course: each mark with its side, and whether it has been reported passed. */
  course: { start: [string, string] | null; legs: (({ kind: "mark"; mark: string; side: string } | { kind: "gate"; ends: [string, string] }) & { passed: boolean })[]; finish: [string, string] | null } | null;
  /** The orders and how they stand, with the line that told each part. */
  orders: { key: string; parts: { id: string; words: string; state: PartState; t: number | null; when: string | null; line: string | null; warnings: { t: number; when: string; line: string }[] }[] }[];
  /** The written orders whole, and what they ask of him just now (written-orders.ts): for the Orders tab and the cabin. */
  written?: WrittenOrders & { aim?: string };
  /** The places he has marked for himself (orders/waypoints.ts): `tack`, she is to go about there, on to that tack. None till he marks one. */
  waypoints?: { id: string; name: string; lat: number; lon: number; tack?: "starboard" | "larboard" }[];
  /** Places that he is to work out and mark for himself (channel-entry.ts), by name, less those he has marked: the page offers them as a waypoint's name. */
  toMark?: string[];
  /** What he is to work out on the chart before she sails, how, and what is done (channel-plan.ts). In the pilot's channel alone, till she is in it. */
  plan?: Plan;
  captain: { at: Where; to: Where | null };
  /** The casts of the lead, pencilled where the master reckoned she was, with the depth found (null: no bottom). */
  casts?: { lat: number; lon: number; fathoms: number | null; when: string; bottom: string | null }[];
  /**
   * The captain's own soundings written on the chart (T103, orders/chart-notes.ts): each cast taken while the master was
   * sure of her place, in whole fathoms at low water with the bottom's letters, as the chart prints its own; `deeper`, no
   * bottom at that depth. In the coast's latitude and longitude, where they were written: they do not move with the pencil.
   */
  notes?: { lat: number; lon: number; fathoms: number; deeper?: true; bottom: string | null; when: string }[];
  /** What the pilot aboard has pencilled on it as his (T219; coast/pilot-notes.ts), at a point or along a line; none without him. */
  pilot?: { id: string; kind: PilotNote["kind"]; words: string; at: LatLon[] }[];
  /** Her head by the tell-tale compass in the cabin, to the point (deg true): while he is below and not wounded (T153). */
  heading?: number;
  /** The log as the master last hove it (T153, the user's amendment: sung out, the cabin hears it): knots to a tenth, her drift if so; while he is below. */
  log?: { kn: number; drift?: true; when: string };
  /** The wind as last had on deck (the user's UAT, 2026-12-17): from (deg true), mean speed (kn), force, and when; none before he has been below. */
  wind?: { from: number; kn: number; force: number; when: string };
  /** The set as the master has it, for the tools to name and not to allow for (the user, 2026-12-28); none known, left out. */
  set?: ChartSet;
  /** What he works her to windward by (beat-frame.ts); none while the wind is not known below, or for a captain in the cockpit. */
  beat?: ChartBeat;
  /** Her anchors in use, pencilled by the master's reckoning, with the swinging circle and its least water (A11). */
  anchors?: ChartAnchor[];
  /** Among the French fleet by night (the-false-lights.md): who could be taken in, and from where, for the first lieutenant's shading. In that level alone. */
  night?: NightChart;
  /** There is a book of wider charts about this one (the-chart-book.md): the level lies at a place of its own on the earth. Left out in the trials and the lessons. */
  book?: true;
  /** What a passage laid off in it goes by (sailing-frame.ts): each vessel's sailing, in the wind as he has it. */
  sailing?: SailingFrame;
  /** The sailing directions for this coast, from the book in the cabin (T104): none where it says nothing of the coast. */
  directions?: { title: string; source: string; text: string[] }[];
}

/** Six places of a degree: about ten centimetres, and steady from one build to the next. */
const deg = (x: number) => Math.round(x * 1e6) / 1e6;
export const at = (world: World, p: { x: number; y: number }): LatLon => { const g = toLatLon(world.origin, p); return { lat: deg(g.lat), lon: deg(g.lon) }; };

/** The coast's own named places printed within this (m) of what the level names (J6's UAT, 2026-12-18). */
const COAST_PLACES_WITHIN = 3 * NAUTICAL_MILE;

/** A coast place this near (m) one the level names is that one, named more exactly by the level: not printed twice. */
const SAME_PLACE = 300;

/** The sheet's margin beyond what is on it: a mile on the open sea, two on a coast, for the water off it and the names. */
const MARGIN = NAUTICAL_MILE, COAST_MARGIN = 2 * NAUTICAL_MILE;

function sheetOf(points: LatLon[], marginM = MARGIN): ChartSheet | null {
  if (!points.length) return null;
  const margin = marginM / 1852 / 60; // in degrees of latitude
  const lats = points.map((p) => p.lat), lons = points.map((p) => p.lon);
  const midLat = (Math.min(...lats) + Math.max(...lats)) / 2, lonMargin = margin / Maths.cos((midLat * Math.PI) / 180);
  const down = (x: number) => Math.floor(x * 60) / 60, up = (x: number) => Math.ceil(x * 60) / 60;
  return { south: down(Math.min(...lats) - margin), north: up(Math.max(...lats) + margin), west: down(Math.min(...lons) - lonMargin), east: up(Math.max(...lons) + lonMargin) };
}

/** The sheet of a coast whose chart is cut close (ChartSpec.trim): a little beyond what is on it, and on the land's side no farther than the survey goes. */
function trimmed(world: World, points: LatLon[]): ChartSheet | null {
  const c = world.coast, chart = c?.chart as PeriodChart | undefined;
  if (!c || !chart?.trim || !points.length) return null;
  const sw = toLatLon(c.origin, { x: c.x0, y: c.y0 }), ne = toLatLon(c.origin, { x: c.x0 + c.cols * c.cell, y: c.y0 + c.rows * c.cell }), m = 1500 / NAUTICAL_MILE / 60;
  const lats = points.map((p) => p.lat), lons = points.map((p) => p.lon);
  return { south: Math.max(sw.lat, Math.min(...lats) - m), north: Math.max(...lats) + m, west: Math.min(sw.lon, ...lons), east: Math.max(ne.lon, ...lons) };
}

/** Her departure: where the master's reckoning began, or where she lies before he has begun it. */
const departureOf = (world: World) => world.reckoned?.departure ?? reckonedOf(world);

/** Metres between two latitudes and longitudes, near enough for a sheet. */
const distance = (a: LatLon, b: LatLon) => Maths.hypot((a.lat - b.lat) * 60 * NAUTICAL_MILE, (a.lon - b.lon) * 60 * NAUTICAL_MILE * Maths.cos((a.lat * Math.PI) / 180));

export function chartFrame(world: World): ChartFrame {
  // The places the level's orders name are on the chart in ink, as a chart names its coves and points (the landing at
  // the chart, found in play: the sheet held only where she had been, and the cove lay off it).
  const places = (world.levelOrders?.places ?? []).map((p) => ({ id: p.id, name: p.name, kind: p.pencilled ? "marked" : "place", ...at(world, p), ...(world.channel ? pilotsNote(p.id) : {}) }));
  const named = [...world.objects.filter((o) => !o.motion).map((o) => ({ id: o.id, name: o.name, kind: o.kind, ...at(world, o) })), ...places];
  // On a real coast, the coast's own towns, harbours and capes near what the level names are printed too, as a chart of
  // the bay names them (J6's UAT: the raid's sheet held the cape's batteries alone, and Erquy and its bay were off it).
  const near = (p: LatLon) => [...named, at(world, departureOf(world))].some((q) => distance(p, q) < COAST_PLACES_WITHIN);
  const coastPlaces = world.coast?.name === BAY_OF_SAINT_BRIEUC
    ? PLACES.filter((p) => !named.some((n) => n.name === p.name || distance(n, p) < SAME_PLACE) && near(p)).map((p) => ({ id: `coast:${p.id}`, name: p.name, kind: p.kind, lat: p.lat, lon: p.lon }))
    : [];
  const printed = [...named, ...coastPlaces];
  const pencil = chartOf(world).marks.map((m): ChartPencil => {
    const k = ours(world).known?.list[m.of], tag = k ? tagShown(k) : null;
    const her = world.ships.find((v) => v.id === m.of), struck = her ? struckLabel(world, her) : undefined;
    const base = { id: m.id, of: m.of, name: m.name, t: m.t, when: clockTime(m.t), seen: m.seen, by: m.by, ...(tag ? { tag } : {}), ...(struck ? { struck } : {}) };
    if (m.kind === "position") return { ...base, kind: "position", ...at(world, m), fixed: m.fixed, ...(m.from ? { from: at(world, m.from) } : {}), ...(m.doubt ? { doubt: m.doubt } : {}) };
    if (m.kind === "vessel") return { ...base, kind: "vessel", ...at(world, m), course: m.course, speedKn: m.speedKn, range: Math.round(m.range) };
    return { ...base, kind: "bearing", from: at(world, m.from), bearing: m.bearing };
  });
  const waypoints = (world.waypoints ?? []).map((w) => ({ id: w.id, name: w.name, ...at(world, w), ...(w.tack ? { tack: w.tack } : {}) }));
  // A cast written on the chart in ink is no longer pencilled (its note stands where it was written).
  const casts = (ours(world).casts ?? []).flatMap((k) => (k.reckoned && !k.noted ? [{ ...at(world, k.reckoned), fathoms: k.fathoms, when: clockTime(k.t), bottom: k.fathoms !== null && k.bottom ? castBottom(k.bottom) : null }] : []));
  // The sheet is printed paper: cut to hold what is printed, her departure, and every place ever pencilled on it
  // (the chart's reach), so rubbing out the pencil never shrinks it or leaves it blank.
  // Before the master has begun his reckoning, his departure is where she lies (reckonedOf).
  const reach = chartOf(world).reach, departure = departureOf(world);
  const points = [
    ...printed, ...waypoints, ...pencil.map((p) => (p.kind === "bearing" ? p.from : p)), ...casts,
    ...(reach ? [at(world, { x: reach.minX, y: reach.minY }), at(world, { x: reach.maxX, y: reach.maxY })] : []),
    at(world, departure),
  ];
  const book = orderBookNow(world);
  const trial = book.find((s) => s.key.startsWith("trial:"))?.parts ?? [];
  const ex = world.exercise;
  const course = ex?.kind === "course"
    ? {
      start: ex.course.start, finish: ex.course.finish,
      legs: ex.course.legs.map((l, i) => ({ ...(l.kind === "mark" ? { kind: "mark" as const, mark: l.mark, side: l.side } : { kind: "gate" as const, ends: l.ends }), passed: trial.find((p) => p.id === `leg${i}`)?.state === "done" })),
    }
    : null;
  const line = (e: Parameters<typeof describeEvent>[0]) => describeEvent(e, world);
  const orders = book.map((s) => ({
    key: s.key,
    parts: s.parts.map((p) => ({
      id: p.id, words: p.words, state: p.state, t: p.told?.t ?? null, when: p.told ? clockTime(p.told.t) : null, line: p.told ? line(p.told.event) : null,
      warnings: p.warnings.map((w) => ({ t: w.t, when: clockTime(w.t), line: line(w.event) ?? "" })),
    })),
  }));
  // His own orders in hand (T247). How each stands is left to the text game's "orders": the frame is sent whenever it changes.
  const aims = aimsInHand(world);
  if (aims.length) orders.push({ key: "in-hand", parts: aims.map((a) => ({ id: a.id, words: a.words, state: "in hand" as const, t: a.at, when: clockTime(a.at), line: null, warnings: [] })) });
  const c = stationOf(world);
  return {
    v: CHART_VERSION, sheet: trimmed(world, points) ?? sheetOf(points, world.coast ? COAST_MARGIN : MARGIN), printed, pencil, course, orders, captain: { at: c.at, to: c.moving?.to ?? null },
    ...(casts.length ? { casts } : {}),
    ...(waypoints.length ? { waypoints } : {}),
    ...writtenOf(world),
    ...planOf(world),
    ...notesOf(world),
    ...pilotOf(world),
    ...(c.at === "below" && !world.wounded ? { heading: (Math.round(ours(world).ship.heading / POINT) * POINT) % 360 } : {}),
    ...(c.at === "below" && world.reckoned ? { log: { kn: world.reckoned.log.kn, ...(world.reckoned.log.drift ? { drift: true as const } : {}), when: clockTime(world.reckoned.log.t) } } : {}),
    ...(c.wind ? { wind: { from: c.wind.from, kn: c.wind.kn, force: c.wind.force, when: clockTime(c.wind.t) } } : {}),
    ...(world.wounded ? {} : { ...beatKnown(world), ...setOf(world) }),
    ...withAnchors(world),
    ...(hasPlace(world) ? { book: true as const, ...sailingOf(world) } : {}),
    ...withDirections(world),
    ...(world.nightFleet && !world.nightFleet.ended ? { night: nightChart(world)! } : {}),
  };
}

/** A level laid somewhere on the earth, and not at the place the trials and the lessons are given for want of any. */
const hasPlace = (world: World): boolean => world.origin.lat !== DEFAULT_ORIGIN.lat || world.origin.lon !== DEFAULT_ORIGIN.lon;

/** What the pilot has written beside each of his crosses. */
function pilotsNote(id: string): { note?: string } {
  const { spire, tree } = ENTRY_BEARINGS;
  const note = { spire: `${halfPointWords(spire)} from the entry`, tree: `${halfPointWords(tree)} from the entry`, rock: "in line with the mill, the way in", mill: `${POOL_ANGLE}° from the spire, at the pool` }[id];
  return note ? { note } : {};
}

function planOf(world: World): Pick<ChartFrame, "plan" | "toMark"> {
  const plan = channelPlan(world), toMark = world.channel ? [ENTRY, POOL].filter((id) => !orderedPlace(world, id)).map((id) => `the ${id}`) : [];
  return { ...(toMark.length ? { toMark } : {}), ...(plan ? { plan } : {}) };
}

function sailingOf(world: World): Pick<ChartFrame, "sailing"> { const sailing = sailingFrame(world); return sailing ? { sailing } : {}; }
function setOf(world: World): Pick<ChartFrame, "set"> { const set = setKnown(world); return set ? { set } : {}; }
function beatKnown(world: World): Pick<ChartFrame, "beat"> { const beat = beatOf(world); return beat ? { beat } : {}; }

function writtenOf(world: World): Pick<ChartFrame, "written"> {
  const w = writtenOrders(world), aim = levelAim(world);
  return w ? { written: { ...w, ...(aim ? { aim } : {}) } } : {};
}

/** The book's sets for the coast she is on, as the captain reads them (T104). */
function withDirections(world: World): Pick<ChartFrame, "directions"> {
  const sets = world.coast ? directionsFor(world.coast.name) : [];
  return sets.length ? { directions: sets.map((d) => ({ title: d.title, source: sourceWords(d), text: readDirections(d) })) } : {};
}

/** The pilot's pencil on the chart, from the coast's origin. */
function pilotOf(world: World): Pick<ChartFrame, "pilot"> {
  const coast = world.coast, notes = world.pilot?.notes ?? [];
  if (!coast || !notes.length) return {};
  return { pilot: notes.map((n) => ({ id: n.id, kind: n.kind, words: n.words, at: n.at.map((p) => { const g = toLatLon(coast.origin, p); return { lat: deg(g.lat), lon: deg(g.lon) }; }) })) };
}

/** The captain's own soundings on the chart, from the coast's origin: none where nothing has been written. */
function notesOf(world: World): Pick<ChartFrame, "notes"> {
  const coast = world.coast, notes = world.chartNotes ?? [];
  if (!coast || !notes.length) return {};
  return {
    notes: notes.map((n) => {
      const g = toLatLon(coast.origin, n);
      // Whole fathoms toward the shallow side, as the chart's own soundings are printed.
      return { lat: deg(g.lat), lon: deg(g.lon), fathoms: Math.max(0, Math.floor(n.depth / FATHOM + 1e-6)), ...(n.deeper ? { deeper: true as const } : {}), bottom: n.bottom ? castBottom(n.bottom) : null, when: clockTime(n.t) };
    }),
  };
}

/**
 * A cast's bottom as the chart notes it beside a sounding, "9 s": the period's letters, from the one table the chart's
 * own soundings use (`BOTTOM_LETTERS`, 21's), so the two cannot drift apart. Not made out, nothing.
 */
function castBottom(b: Bottom): string | null {
  return BOTTOM_LETTERS[b] ?? null;
}
