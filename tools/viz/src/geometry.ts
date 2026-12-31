/**
 * Pure geometry for the dev visualizer: frames of reference, the ship's outline and rig, vector
 * scales, scale bars, and sailing geometry. No drawing here, so it can be unit tested.
 *
 * Conventions (as in the simulation):
 *   world: metres, x east, y north; bearings are compass degrees, clockwise from north.
 *   body:  metres from midships, x forward, y to starboard.
 *   screen: pixels, x right, y down.
 */
import { formatLat, formatLon, fromLatLon, toLatLon, type LatLon } from "../../../src/core/geo.ts";

export interface Pt { x: number; y: number }
export type BodyPt = [number, number];
export interface Pose { x: number; y: number; heading: number }

/** The view: centred on (cx, cy), `scale` pixels per metre, screen-up pointing at `rotation`. */
/** `covered`: the parts of the map under a panel (the HUD, the legend), in screen pixels from its top left (T59). */
export interface Camera { cx: number; cy: number; scale: number; rotation: number; width: number; height: number; covered?: readonly { x: number; y: number; w: number; h: number }[] }

const RAD = Math.PI / 180;
const norm360 = (d: number) => ((d % 360) + 360) % 360;

export const YARD = 0.9144;
export const CABLE = 185.2;
export const MILE = 1852;

/** A world offset (east, north) in screen pixels (right, down), at `scale` px/m. */
function offsetToScreen(rotation: number, e: number, n: number, scale: number): Pt {
  const r = rotation * RAD;
  const right = e * Math.cos(r) - n * Math.sin(r);
  const up = e * Math.sin(r) + n * Math.cos(r);
  return { x: right * scale, y: -up * scale };
}

export function worldToScreen(c: Camera, p: Pt): Pt {
  const o = offsetToScreen(c.rotation, p.x - c.cx, p.y - c.cy, c.scale);
  return { x: c.width / 2 + o.x, y: c.height / 2 + o.y };
}

export function screenToWorld(c: Camera, s: Pt): Pt {
  const r = c.rotation * RAD;
  const right = (s.x - c.width / 2) / c.scale, up = (c.height / 2 - s.y) / c.scale;
  return { x: c.cx + right * Math.cos(r) + up * Math.sin(r), y: c.cy - right * Math.sin(r) + up * Math.cos(r) };
}

/** Unit screen direction of a compass bearing. */
export function compassToScreen(bearing: number, rotation: number): Pt {
  const a = (bearing - rotation) * RAD;
  return { x: Math.sin(a), y: -Math.cos(a) };
}

export type ScaleMode = "auto" | "true" | "symbol";
export const SYMBOL_PX = 48;

/** Pixels per metre to draw the ship at: true scale, or a fixed-size symbol when she'd be a speck. */
export function shipDrawScale(scale: number, lwl: number, mode: ScaleMode): number {
  const symbol = SYMBOL_PX / lwl;
  return mode === "true" ? scale : mode === "symbol" ? symbol : Math.max(scale, symbol);
}

/** The shortest another vessel is ever drawn (px), so that a boat can be found beside a frigate drawn as a symbol. */
export const MIN_VESSEL_PX = 14;

/**
 * Pixels per metre to draw another vessel at: our ship's own draw scale, so a boat keeps her
 * proportion to the frigate, but never shorter than MIN_VESSEL_PX.
 */
export function vesselDrawScale(oursDrawScale: number, lwl: number): number {
  return Math.max(oursDrawScale, MIN_VESSEL_PX / lwl);
}

/**
 * Where to draw a vessel lying alongside our ship. Our hull is drawn `exaggeration` times its
 * true size about its centre when zoomed out; a boat alongside is moved out from that centre by
 * the same factor, so she is drawn beside the hull and not inside it.
 */
export function alongsidePose(ours: Pose, other: Pose, exaggeration: number): Pose {
  return { x: ours.x + (other.x - ours.x) * exaggeration, y: ours.y + (other.y - ours.y) * exaggeration, heading: other.heading };
}

/** A point in the ship's body axes on screen, drawn at `drawScale` round her true position. */
export function shipToScreen(c: Camera, pose: Pose, drawScale: number, bx: number, by: number): Pt {
  const centre = worldToScreen(c, pose);
  const h = pose.heading * RAD;
  const o = offsetToScreen(c.rotation, bx * Math.sin(h) + by * Math.cos(h), bx * Math.cos(h) - by * Math.sin(h), drawScale);
  return { x: centre.x + o.x, y: centre.y + o.y };
}

// The hull's outline is defined once, in the ship model, because collisions use it too.
export { bodyToWorld, hullOutline, hullHalf, hullPolygon } from "../../../src/ship/outline.ts";

/** A square yard: the line across the mast at the brace angle (90 = square). */
export function yardEnds(mastX: number, brace: number, length: number): [BodyPt, BodyPt] {
  const dx = (length / 2) * Math.cos(brace * RAD), dy = (length / 2) * Math.sin(brace * RAD);
  return [[mastX - dx, -dy], [mastX + dx, dy]];
}

/** A pair of studding sails: from each yardarm of a yard `yardLength` long, `out` further along it. */
export function studdingSailEnds(mastX: number, brace: number, yardLength: number, out: number): [[BodyPt, BodyPt], [BodyPt, BodyPt]] {
  const [a, b] = yardEnds(mastX, brace, yardLength);
  const [c, d] = yardEnds(mastX, brace, yardLength + 2 * out);
  return [[c, a], [b, d]];
}

/** A fore-and-aft sail's foot, luff forward, sheeted to larboard for + brace. */
export function foreAftSail(ceX: number, brace: number, length: number): { luff: BodyPt; clew: BodyPt } {
  const dx = (length / 2) * Math.cos(brace * RAD), dy = (length / 2) * Math.sin(brace * RAD);
  return { luff: [ceX + dx, dy], clew: [ceX - dx, -dy] };
}

/** The rudder blade: hung on the sternpost; + angle swings the trailing edge to starboard. */
export function rudderBlade(lwl: number, angle: number, length: number): { pivot: BodyPt; tip: BodyPt } {
  const x = -lwl / 2;
  return { pivot: [x, 0], tip: [x - length * Math.cos(angle * RAD), length * Math.sin(angle * RAD)] };
}

/** Barbs for a wind speed in knots, rounded to 5 kn, as on a weather chart: pennant 50, full 10, half 5. */
export function windBarbs(knots: number): ("pennant" | "full" | "half")[] {
  let n = Math.round(knots / 5) * 5;
  const out: ("pennant" | "full" | "half")[] = [];
  for (; n >= 50; n -= 50) out.push("pennant");
  for (; n >= 10; n -= 10) out.push("full");
  if (n >= 5) out.push("half");
  return out;
}

/** The arc from her heading to her track through the water (deg), or null with no way on her. */
export function leewayArc(heading: number, u: number, v: number): { from: number; to: number } | null {
  if (Math.hypot(u, v) < 0.3) return null;
  return { from: heading, to: heading + Math.atan2(v, u) / RAD };
}

export type ForceScale = "log" | "linear";

/** Arrow length (px) for a force (N): logarithmic by default, since sail force and cross-flow differ by orders of magnitude. */
export function forceLength(newtons: number, mode: ForceScale, gain: number): number {
  const f = Math.abs(newtons);
  return mode === "log" ? gain * Math.log10(1 + f / 1000) : (gain * f) / 10_000;
}

const BARS: [number, string][] = [
  [10 * YARD, "10 yd"], [20 * YARD, "20 yd"], [50 * YARD, "50 yd"], [100 * YARD, "100 yd"], [200 * YARD, "200 yd"],
  [CABLE, "1 cable"], [2 * CABLE, "2 cables"], [5 * CABLE, "5 cables"],
  [MILE, "1 mi"], [2 * MILE, "2 mi"], [5 * MILE, "5 mi"], [10 * MILE, "10 mi"], [20 * MILE, "20 mi"], [50 * MILE, "50 mi"],
];

/** The longest round distance that fits in `maxPx`. */
export function scaleBar(scale: number, maxPx: number): { metres: number; px: number; label: string } {
  let best = BARS[0]!;
  for (const b of BARS) if (b[0] * scale <= maxPx) best = b;
  return { metres: best[0], px: best[0] * scale, label: best[1] };
}

export function formatDistance(m: number): string {
  if (m < CABLE) return `${Math.round(m / YARD)} yd`;
  if (m < MILE) return `${(m / CABLE).toFixed(1)} cables`;
  return `${(m / MILE).toFixed(2)} mi`;
}

export function rangeBearing(a: Pt, b: Pt): { metres: number; bearing: number; label: string } {
  const dx = b.x - a.x, dy = b.y - a.y;
  const metres = Math.hypot(dx, dy);
  const bearing = norm360(Math.atan2(dx, dy) / RAD);
  return { metres, bearing, label: `${formatDistance(metres)}, bearing ${String(Math.round(bearing) % 360).padStart(3, "0")}°` };
}

/** The headings she cannot lie: within `closeHauledTwa` of the wind either side. */
export function deadAngle(windDir: number, closeHauledTwa: number): { from: number; to: number } {
  return { from: norm360(windDir - closeHauledTwa), to: norm360(windDir + closeHauledTwa) };
}

const along = (p: Pt, bearing: number, d: number): Pt => ({ x: p.x + d * Math.sin(bearing * RAD), y: p.y + d * Math.cos(bearing * RAD) });

/** The far ends of the lay lines (starboard tack, larboard tack), running downwind from the mark. */
export function layLines(mark: Pt, windDir: number, madeGoodTwa: number, length: number): [Pt, Pt] {
  return [along(mark, windDir + 180 - madeGoodTwa, length), along(mark, windDir + 180 + madeGoodTwa, length)];
}

/** The edges of the master's lane: lines `lane` either side of the wind's line through the mark. */
export function laneEdges(mark: Pt, windDir: number, lane: number, length: number): [[Pt, Pt], [Pt, Pt]] {
  const left = along(mark, windDir - 90, lane), right = along(mark, windDir + 90, lane);
  return [[left, along(left, windDir + 180, length)], [right, along(right, windDir + 180, length)]];
}

// ── The latitude and longitude grid ──────────────────────────────────────────────────────────

/** Grid spacings, in minutes of arc: round numbers as on a chart. */
const GRID_STEPS = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600];

export interface GridLine {
  /** Latitude (a parallel) or longitude (a meridian), in degrees. */
  value: number;
  label: string;
  /** The visible part of the line, in screen pixels. */
  a: Pt;
  b: Pt;
}

export interface ChartGrid { stepMinutes: number; parallels: GridLine[]; meridians: GridLine[] }

/** Clip the segment a→b to the view (Liang–Barsky), or null if it misses it. */
function clipToView(a: Pt, b: Pt, w: number, h: number): [Pt, Pt] | null {
  const dx = b.x - a.x, dy = b.y - a.y;
  let t0 = 0, t1 = 1;
  for (const [p, q] of [[-dx, a.x], [dx, w - a.x], [-dy, a.y], [dy, h - a.y]] as const) {
    if (p === 0) { if (q < 0) return null; continue; }
    const r = q / p;
    if (p < 0) { if (r > t1) return null; if (r > t0) t0 = r; } else { if (r < t0) return null; if (r < t1) t1 = r; }
  }
  return [{ x: a.x + t0 * dx, y: a.y + t0 * dy }, { x: a.x + t1 * dx, y: a.y + t1 * dy }];
}

/**
 * The parallels and meridians in view, at the finest round spacing that keeps them at least
 * `minPx` apart. The chart is a plane chart (see src/core/geo.ts), so they are straight lines.
 */
export function chartGrid(c: Camera, origin: LatLon, minPx: number): ChartGrid {
  // Screen pixels per minute of arc, north-south and east-west, from the projection itself.
  const oneMinute = fromLatLon(origin, { lat: origin.lat + 1 / 60, lon: origin.lon + 1 / 60 });
  const pxPerMinute = Math.min(oneMinute.x, oneMinute.y) * c.scale;
  const stepMinutes = GRID_STEPS.find((s) => s * pxPerMinute >= minPx) ?? GRID_STEPS.at(-1)!;
  const decimals = stepMinutes < 0.1 ? 2 : stepMinutes < 1 ? 1 : 0;
  // The world rectangle that covers the view, whatever its rotation, in metres and in degrees.
  const corners = [{ x: 0, y: 0 }, { x: c.width, y: 0 }, { x: 0, y: c.height }, { x: c.width, y: c.height }].map((p) => screenToWorld(c, p));
  const minX = Math.min(...corners.map((p) => p.x)), maxX = Math.max(...corners.map((p) => p.x));
  const minY = Math.min(...corners.map((p) => p.y)), maxY = Math.max(...corners.map((p) => p.y));
  const sw = toLatLon(origin, { x: minX, y: minY }), ne = toLatLon(origin, { x: maxX, y: maxY });

  const lines = (from: number, to: number, ends: (deg: number) => [Pt, Pt], label: (deg: number) => string): GridLine[] => {
    const out: GridLine[] = [];
    const first = Math.ceil((from * 60) / stepMinutes), last = Math.floor((to * 60) / stepMinutes);
    if (last - first > 500) return out;
    for (let i = first; i <= last; i++) {
      const value = (i * stepMinutes) / 60;
      const [wa, wb] = ends(value);
      const seg = clipToView(worldToScreen(c, wa), worldToScreen(c, wb), c.width, c.height);
      if (seg) out.push({ value, label: label(value), a: seg[0], b: seg[1] });
    }
    return out;
  };
  return {
    stepMinutes,
    parallels: lines(sw.lat, ne.lat, (lat) => {
      const y = fromLatLon(origin, { lat, lon: origin.lon }).y;
      return [{ x: minX, y }, { x: maxX, y }];
    }, (v) => formatLat(v, decimals)),
    meridians: lines(sw.lon, ne.lon, (lon) => {
      const x = fromLatLon(origin, { lat: origin.lat, lon }).x;
      return [{ x, y: minY }, { x, y: maxY }];
    }, (v) => formatLon(v, decimals)),
  };
}

/**
 * A rounding arrow round a mark (world coordinates), centred on its rounding ray and running
 * the way she must go round: anticlockwise (bearings falling) when the mark is left to larboard.
 */
export function roundingArc(mark: Pt, side: "larboard" | "starboard", ray: number, radius: number, span = 120, n = 13): Pt[] {
  const sign = side === "larboard" ? -1 : 1;
  return Array.from({ length: n }, (_, i) => {
    const b = ((ray - (sign * span) / 2 + (sign * span * i) / (n - 1)) * Math.PI) / 180;
    return { x: mark.x + radius * Math.sin(b), y: mark.y + radius * Math.cos(b) };
  });
}

/** An object's drawn half-size (px): its true extent at this scale, but never under 4 px. */
export function objectRadiusPx(footprint: { half: number; radius: number }, scale: number): number {
  return Math.max(4, (footprint.half + footprint.radius) * scale);
}

/** The usual close view (px per m), and the closest a fit will zoom. */
export const CLOSE_SCALE = 1.4;

/** How far from her the view's fit looks (m): three sea miles, about her horizon from the deck (T90). */
export const FIT_REACH = 3 * 1852;

/** How far beyond a level's place, away from her, the opening view reaches: enough to see the shore round it (m). */
export const PLACE_MARGIN = 800;

/**
 * What the opening view fits (T93: the landing opened at the 100-yard scale with the cove 3.5 miles off): what lies
 * within reach of her, and the level's places however far, each with a point beyond it away from her.
 */
export function openingPoints(center: Pt, near: Pt[], places: Pt[]): Pt[] {
  const beyond = places.map((p) => {
    const d = Math.hypot(p.x - center.x, p.y - center.y) || 1;
    return { x: p.x + ((p.x - center.x) / d) * PLACE_MARGIN, y: p.y + ((p.y - center.y) / d) * PLACE_MARGIN };
  });
  return [...fitPoints(center, near), ...places, ...beyond];
}

/** The points within FIT_REACH of `center`: a sail far off is not fitted, so what lies about her stays in view. */
export function fitPoints(center: Pt, points: Pt[], reach = FIT_REACH): Pt[] {
  return points.filter((p) => Math.hypot(p.x - center.x, p.y - center.y) <= reach);
}

/**
 * The scale (px per m) at which every point lies on screen round `center`, inside a margin. With
 * the view turned (heading up) any direction may point up, so the shorter side governs all round.
 */
export function fitScale(center: Pt, points: Pt[], width: number, height: number, rotated = false, margin = 0.1): number {
  let fit = CLOSE_SCALE;
  for (const p of points) {
    const dx = Math.abs(p.x - center.x), dy = Math.abs(p.y - center.y);
    if (rotated) {
      const r = Math.hypot(dx, dy);
      if (r > 0) fit = Math.min(fit, (Math.min(width, height) / 2) * (1 - margin) / r);
    } else {
      if (dx > 0) fit = Math.min(fit, (width / 2) * (1 - margin) / dx);
      if (dy > 0) fit = Math.min(fit, (height / 2) * (1 - margin) / dy);
    }
  }
  return fit;
}

/** One piece of a signal flag: a polygon (x from the hoist, y from the head, in the flag's own units) and its colour's name. */
export interface FlagPart { color: string; poly: number[] }

/**
 * A signal flag `w` by `h` as coloured polygons, the later laid over the earlier. A pendant is twice
 * as long and tapers to a point at the fly. A flag "stopped" (the weft) is gathered in the middle.
 */
export function flagParts(design: { colors: string[]; pattern: string; pendant?: boolean }, w: number, h: number): FlagPart[] {
  const c0 = design.colors[0] ?? "white", c1 = design.colors[1] ?? c0;
  const rect = (x0: number, y0: number, x1: number, y1: number) => [x0, y0, x1, y0, x1, y1, x0, y1];
  if (design.pendant) {
    if (design.colors.length < 2) return [{ color: c0, poly: [0, 0, 2 * w, h / 2, 0, h] }];
    return [
      { color: c0, poly: [0, 0, w, h / 4, w, (3 * h) / 4, 0, h] },
      { color: c1, poly: [w, h / 4, 2 * w, h / 2, w, (3 * h) / 4] },
    ];
  }
  const field: FlagPart = { color: c0, poly: rect(0, 0, w, h) };
  const t = Math.min(w, h) / 4; // the breadth of a cross, a stripe or a border
  switch (design.pattern) {
    // The ensign hoisted union down (T44): its canton at the lower corner by the staff.
    case "ensign-inverted": return [field, { color: c1, poly: rect(0, h / 2, w / 2, h) }];
    case "stopped": return [{ color: c0, poly: [0, 0, w / 2, h / 2, 0, h] }, { color: c0, poly: [w, 0, w / 2, h / 2, w, h] }];
    case "vertical-halves": return [{ color: c0, poly: rect(0, 0, w / 2, h) }, { color: c1, poly: rect(w / 2, 0, w, h) }];
    case "quartered": return [
      { color: c0, poly: rect(0, 0, w / 2, h / 2) }, { color: c1, poly: rect(w / 2, 0, w, h / 2) },
      { color: c1, poly: rect(0, h / 2, w / 2, h) }, { color: c0, poly: rect(w / 2, h / 2, w, h) },
    ];
    case "horizontal-stripes": {
      const n = design.colors.length;
      return design.colors.map((color, i) => ({ color, poly: rect(0, (i * h) / n, w, ((i + 1) * h) / n) }));
    }
    case "cross": return [field, { color: c1, poly: rect((w - t) / 2, 0, (w + t) / 2, h) }, { color: c1, poly: rect(0, (h - t) / 2, w, (h + t) / 2) }];
    case "vertical-stripe": return [field, { color: c1, poly: rect(w / 3, 0, (2 * w) / 3, h) }];
    case "centre": return [field, { color: c1, poly: rect(w / 3, h / 3, (2 * w) / 3, (2 * h) / 3) }];
    case "border": return [{ color: c1, poly: rect(0, 0, w, h) }, { color: c0, poly: rect(t, t, w - t, h - t) }];
    case "diagonal": return [field, { color: c1, poly: [w, 0, w, h, 0, h] }];
    case "saltire": return [
      field,
      { color: c1, poly: [0, 0, t, 0, w, h - t, w, h, w - t, h, 0, t] },
      { color: c1, poly: [w, 0, w, t, t, h, 0, h, 0, h - t, w - t, 0] },
    ];
    default: return [field];
  }
}

/**
 * Following the boat: the part of her wake where the ship's station lies, between `min` and `max`
 * metres behind the boat measured along the wake (oldest point first; the boat is at its end).
 * Empty while the wake is shorter than `min`.
 */
export function stationSpan(wake: Pt[], boat: Pt, min: number, max: number): Pt[] {
  const out: Pt[] = [];
  let behind = 0, ahead = boat;
  for (let i = wake.length - 1; i >= 0 && behind <= max; i--) {
    behind += Math.hypot(ahead.x - wake[i]!.x, ahead.y - wake[i]!.y);
    ahead = wake[i]!;
    if (behind >= min && behind <= max) out.unshift(ahead);
  }
  return out;
}

/**
 * The speed keeper's line in the officers' panel (the-con.md, K5): the sails he has spilled, the
 * step of his ladder that is and of how many, and when he works by his table the speed it gives
 * for those sails, the helm it says they cost, and his own number (how she compares with his
 * table: over 1, she is faster than it says). Older recordings carry the step alone.
 */
export function spillLine(sp: { rung: number; of: number; pending: boolean; sails?: string; tabledKn?: number; helm?: number; rho?: number }): string {
  const sails = sp.rung > 0 ? `${sp.sails ?? "spilled"} (step ${sp.rung} of ${sp.of})` : "every sail drawing";
  const table = sp.tabledKn === undefined ? "" : `; his table: ${sp.tabledKn.toFixed(1)} kn, ${Math.abs(sp.helm ?? 0)}° of helm; his number ${(sp.rho ?? 1).toFixed(2)}`;
  return `${sails}${table}${sp.pending ? "; hands going to the braces" : ""}`;
}
