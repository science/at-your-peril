/**
 * Draws a god-view frame with PixiJS. Everything is computed in screen space through the pure
 * geometry module, then drawn into one Graphics per layer group, cleared and redrawn each frame.
 */
import { bodyToWorld, hullPolygon } from "./geometry.ts";
import { Container, Graphics, Sprite, Text, Texture, type Application } from "pixi.js";
import { landPixels, landPlacement, tideKey, type CoastGrid } from "./land.ts";
import type { ExerciseFrame, Frame, ObjectFrame, ShipFrame } from "../../../src/inspect/frame.ts";
import {
  flagParts,
  chartGrid, compassToScreen, objectRadiusPx, roundingArc, deadAngle, forceLength, foreAftSail, hullOutline, hullHalf, laneEdges, layLines, leewayArc, rangeBearing, rudderBlade,
  scaleBar, shipDrawScale, shipToScreen, windBarbs, worldToScreen, yardEnds, studdingSailEnds, type Camera, type ForceScale, type Pt, type ScaleMode,
  vesselDrawScale, alongsidePose, stationSpan } from "./geometry.ts";
import type { Place, PlacedEvent, TrackPoint } from "./store.ts";
import { bearingLabel, markPoints, shipLabel, type BearingMarks } from "./bearings.ts";
import { anchorShare, anchorText, coloursText, herBoatText, holdState, holdText, lowWaterText, offView, shortLines, towards, vesselLines, COLOURS_COLOR } from "./words.ts";
import { errandText, lanternLook, signalMarks, skyText, tideText, SKY_COLOR } from "./night.ts";
import { agroundText, bottomErrorText, coastText, errorLook } from "./coast.ts";
import { arcPoints, batteryText, raidText, BATTERY_COLOR } from "./batteries.ts";
import type { BottomError, ChartError } from "../../../src/inspect/coast-grid.ts";
import { layoutLabels } from "../../../src/core/labels.ts";

export interface Layers {
  /** The land and shoal water from the coast's grid (absent in older saved settings: drawn). */
  land?: boolean;
  /** The coast (CS10): the stream and water under her keel in words, ships aground, the chart's errors and the master's shoals (absent in older saved settings: drawn). */
  coast?: boolean;
  /** The night and the beach: the sky's band, lights, lanterns, the water's edge and the surf (absent in older saved settings: drawn). */
  night?: boolean;
  /** The batteries ashore and the raid (BA9j): each arc to its reach by its state, its words, and the raid's line (absent in older saved settings: drawn). */
  batteries?: boolean;
  grid: boolean; wind: boolean; objects: boolean; course: boolean; track: boolean; events: boolean; nav: boolean; deadAngle: boolean;
  hull: boolean; rig: boolean; sailForces: boolean; rudder: boolean; motion: boolean; forces: boolean; intent: boolean; ghost: boolean;
  /** The master's reckoning (absent in older saved settings: drawn). */
  reckoning?: boolean;
  /** Each gun's port, by its stage (absent in older saved settings: drawn). */
  guns?: boolean;
  /** The shot fired in the last seconds, to where the gunner's table says it grazes (absent in older saved settings: drawn). */
  shots?: boolean;
  flight?: boolean;
  /** Ships that touch, bowsprits across, and what holds them (B4; absent in older saved settings: drawn). */
  close?: boolean;
  /** Working up: each station's place and how it stands (absent in older saved settings: drawn). */
  board?: boolean;
  /** Keeping station: the point the master steers for and his reckoning of her (absent in older saved settings: drawn). */
  station?: boolean;
  /** Signal hoists: each vessel's flags beside her (absent in older saved settings: drawn). */
  signals?: boolean;
  /** The watch on every vessel in sight: where it puts her and her way, or how long until it has a figure (absent in older saved settings: drawn). */
  watch?: boolean;
  /** An opposing captain's mind: his plan, the range he keeps, his reckoning of the ship he fights (absent in older saved settings: drawn). */
  mind?: boolean;
  /** Fog banks, and how far off our ship's horizon lies from her deck and her masthead (absent in older saved settings: drawn). */
  fog?: boolean;
}

export interface View {
  scaleMode: ScaleMode;
  headingUp: boolean;
  follow: boolean;
  forceScale: ForceScale;
  forceGain: number;
  pxPerKnot: number;
  rudderExaggeration: number;
  /** The captain's eye: nothing a player could not know (eye.ts). */
  captainsEye?: boolean;
}

/** The coast layer's own colours (CS10): the truth, the chart's word, a ship held on the ground, and one bilged. */
/** The scale (px a metre) above which the chart's wrong bottoms are drawn: about 15 px a cable. */
const BOTTOMS_FROM_SCALE = 0.08;

const COAST_COLORS = { truth: 0x8ce99a, chart: 0xffa8a8, aground: 0xffa94d, bilged: 0xff3b3b };

export const COLORS = {
  place: 0xffe08a, boardRemaining: 0x9fb8c8, boardInHand: 0xffd166, boardDone: 0x7ae582, boatCourse: 0xf7a8d8,
  sea: 0x0b2233, grid: 0x2a5370, chart: 0x4f86a8, chartLabel: 0x8fb3c9, hull: 0xb98b52, hullEdge: 0xf1d3a4, lee: 0x3b2410,
  yard: { auto: 0xffffff, hold: 0x6ee7ff, amidships: 0x6ee7ff, luff: 0xffd166, aback: 0xff6b6b } as Record<string, number>,
  furled: 0x6f7f8a, reefed: 0x9ecbff, lost: 0xa33c3c, gear: 0xc9b37e, flying: 0xff9f43, split: 0xe8590c,
  water: 0x46c7ff, ground: 0x7ae582, current: 0x38d9a9, apparent: 0xffa94d, trueWind: 0xe8f1f5,
  forces: { sails: 0xffffff, windage: 0xb0b0b0, resistance: 0xff6b6b, hullLift: 0x4dabf7, crossflow: 0x9775fa, inducedDrag: 0xf783ac, rudder: 0xffd43b, yawDamping: 0x868e96 } as Record<string, number>,
  target: 0xffd166, mark: 0xff922b, dead: 0xff6b6b, ghost: 0xc0eb75, ruler: 0xffd166, bearing: 0x66d9e8,
  can: 0xe03131, nun: 0x212529, boat: 0x8d6e4a, raft: 0xd9b26f, hoy: 0xe8a33d, flag: 0xfab005, touch: 0xff3b3b, inquiry: 0x4dabf7, reckoning: 0xb197fc, mind: 0xff6b6b,
  gunLoose: 0xffd166, gunOut: 0xff6b6b, fog: 0xd8dee4, belief: 0xb2f2bb,
  start: 0x51cf66, finish: 0xff8787, gate: 0xfcc419, rounding: 0xff922b, done: 0x5c7c8a, aim: 0xe599f7, station: 0x63e6be,
};

const SIG_COLOR = [0x6c8a9b, 0x9fd3ff, 0xffd166, 0xff6b6b];

export interface Scene {
  app: Application;
  bg: Graphics;
  /** The land, drawn from the coast's grid, and the grid and tide it was last drawn for (NB13). */
  land: Sprite;
  landFor?: { grid: CoastGrid; tide: number };
  world: Graphics;
  ship: Graphics;
  overlay: Graphics;
  labels: Container;
  pool: Text[];
  used: number;
  /** Short words beside a vessel (the watch's figure for her), laid out with the ships' words at the end of the frame (T29). */
  notes: { at: Pt; text: string; color: number }[];
}

export function createScene(app: Application): Scene {
  const bg = new Graphics(), world = new Graphics(), ship = new Graphics(), overlay = new Graphics();
  const land = new Sprite(Texture.EMPTY);
  land.visible = false;
  const labels = new Container();
  app.stage.addChild(bg, land, world, ship, overlay, labels);
  return { app, bg, land, world, ship, overlay, labels, pool: [], used: 0, notes: [] };
}

/** Size of the god view's 10 px words: a character's width and a line's height (px), for laying out labels. */
const CHAR_W = 5.5, LINE_H = 13;

function label(s: Scene, text: string, x: number, y: number, color = 0xd7e3ea, size = 11): void {
  let t = s.pool[s.used];
  if (!t) {
    t = new Text({ text, style: { fontFamily: "system-ui, sans-serif", fontSize: size, fill: color } });
    s.pool.push(t);
    s.labels.addChild(t);
  }
  t.text = text;
  t.style.fill = color;
  t.style.fontSize = size;
  t.position.set(Math.round(x), Math.round(y));
  t.visible = true;
  s.used++;
}

/**
 * The words beside the ships, laid out so that none lies over another (src/core/labels.ts), nearest our
 * ship first (ours, then the others by range on the screen); a block moved from beside its ship has a
 * thin line drawn back to her.
 */
function drawBlocks(s: Scene, c: Camera, home: Pt, blocks: { key: string; at: Pt; x: number; y: number; lines: { text: string; color: number }[] }[]): void {
  if (!blocks.length && !s.notes.length) return;
  const byRange = (a: { at: Pt }, b: { at: Pt }) => Math.hypot(a.at.x - home.x, a.at.y - home.y) - Math.hypot(b.at.x - home.x, b.at.y - home.y);
  // The ships' words first, nearest first; then the notes, each wanted above and right of its place.
  const notes = s.notes.map((n, i) => ({ key: `note:${i}`, at: n.at, x: n.at.x + 12, y: n.at.y - 26, lines: [{ text: n.text, color: n.color }] }));
  // A vessel off the screen keeps a short block at the edge on her side, each line cut and her name
  // led by an arrow toward her (T32); "→ " holds the arrow's room until her block's place is known.
  const order = [...[...blocks].sort(byRange), ...notes.sort(byRange)].map((b) => {
    if (!offView(b.at, c)) return { ...b, off: false };
    const lines = shortLines(b.lines);
    lines[0] = { ...lines[0]!, text: `→ ${lines[0]!.text}` };
    return { ...b, lines, off: true };
  });
  const boxes = order.map((b) => ({ key: b.key, x: b.x, y: b.y, w: Math.max(...b.lines.map((l) => l.text.length)) * CHAR_W, h: b.lines.length * LINE_H }));
  const placed = layoutLabels(boxes, { left: 4, top: 4, right: c.width - 4, bottom: c.height - 4 }, 3);
  order.forEach((b, i) => {
    const p = placed.get(b.key)!, box = boxes[i]!;
    if (b.off) b.lines[0] = { ...b.lines[0]!, text: `${towards({ x: p.x + box.w / 2, y: p.y + box.h / 2 }, b.at)}${b.lines[0]!.text.slice(1)}` };
    else if (Math.hypot(p.x - b.x, p.y - b.y) > 4) {
      const ex = p.x + box.w < b.at.x ? p.x + box.w : p.x > b.at.x ? p.x : p.x + box.w / 2;
      const ey = Math.max(p.y, Math.min(p.y + box.h, b.at.y));
      s.overlay.moveTo(ex, ey).lineTo(b.at.x, b.at.y).stroke({ width: 1, color: COLORS.hullEdge, alpha: 0.45 });
    }
    b.lines.forEach((l, k) => label(s, l.text, p.x, p.y + k * LINE_H, l.color, 10));
  });
}

function arrow(g: Graphics, from: Pt, dir: Pt, len: number, color: number, width = 2, alpha = 1): Pt {
  if (len < 1) return from;
  const to = { x: from.x + dir.x * len, y: from.y + dir.y * len };
  const head = Math.min(9, len * 0.4);
  const bx = -dir.x, by = -dir.y;
  g.moveTo(from.x, from.y).lineTo(to.x, to.y).stroke({ width, color, alpha });
  g.poly([
    to.x, to.y,
    to.x + head * (bx * 0.87 - by * 0.5), to.y + head * (by * 0.87 + bx * 0.5),
    to.x + head * (bx * 0.87 + by * 0.5), to.y + head * (by * 0.87 - bx * 0.5),
  ]).fill({ color, alpha });
  return to;
}

function dashed(g: Graphics, a: Pt, b: Pt, color: number, width = 1, alpha = 0.8, dash = 8, gap = 6): void {
  const d = Math.hypot(b.x - a.x, b.y - a.y);
  if (d < 1) return;
  const ux = (b.x - a.x) / d, uy = (b.y - a.y) / d;
  for (let s = 0; s < d; s += dash + gap) {
    const e = Math.min(d, s + dash);
    g.moveTo(a.x + ux * s, a.y + uy * s).lineTo(a.x + ux * e, a.y + uy * e);
  }
  g.stroke({ width, color, alpha });
}

/** A body-axes vector (x forward, y starboard) as a unit screen direction. */
function bodyDir(c: Camera, heading: number, bx: number, by: number): Pt {
  const len = Math.hypot(bx, by);
  if (len < 1e-9) return { x: 0, y: 0 };
  const bearing = heading + (Math.atan2(by, bx) * 180) / Math.PI;
  return compassToScreen(bearing, c.rotation);
}

const speedColor = (kn: number) => {
  const f = Math.max(0, Math.min(1, kn / 10));
  const r = Math.round(70 + 185 * f), g = Math.round(150 + 60 * f), b = Math.round(255 - 200 * f);
  return (r << 16) | (g << 8) | b;
};

export interface DrawInput {
  frame: Frame;
  camera: Camera;
  layers: Layers;
  view: View;
  track: TrackPoint[];
  events: PlacedEvent[];
  ghost: { x: number; y: number; heading: number }[] | null;
  ruler: { a: Pt; b: Pt } | null;
  /** Bearing marks (absent: none). */
  bearings?: BearingMarks;
  /** The coast's grid, sent once with the hello (absent: no coast). */
  coastGrid?: CoastGrid | null;
  /** The chart's errors over the truth, sent once with the hello (absent: no period chart; CS10). */
  chartErrors?: ChartError[] | null;
  bottomErrors?: BottomError[] | null;
  /** The level's places named in its written orders, sent with the hello (absent: none; T93). */
  places?: Place[] | null;
}

export function draw(s: Scene, d: DrawInput): void {
  const { frame, camera: c, layers: L, view } = d;
  s.bg.clear(); s.world.clear(); s.ship.clear(); s.overlay.clear();
  for (const t of s.pool) t.visible = false;
  s.used = 0;
  s.notes = [];
  const ship = frame.ships[0]!;

  // Recordings made before the chart origin was added have no grid.
  if (L.grid && frame.chart?.origin) drawChartGrid(s, c, frame.chart.origin);
  drawLand(s, c, L.land !== false ? d.coastGrid ?? null : null, frame.coast?.tide.height ?? 0);
  if (L.coast !== false && frame.coast) drawCoast(s, c, frame, d.chartErrors ?? null, d.bottomErrors ?? null);
  if (L.wind) windGrid(s.bg, c, frame.wind.dir, frame.wind.speed);
  if (L.wind && frame.current && Math.hypot(frame.current.east, frame.current.north) > 0.05) currentGrid(s.bg, c, frame.current);
  if (L.fog !== false && frame.visibility) drawVisibility(s, c, frame.visibility, ship.pose);
  if (L.fog !== false && frame.belief) drawBelief(s, c, frame.belief, ship.pose);
  if (L.fog !== false && frame.reckoned) drawReckoned(s, c, frame.reckoned, ship.pose);
  // Recordings made before trials were added have no exercise or objects.
  if (L.board !== false && frame.board) drawBoard(s, c, frame.board);
  if (L.course && frame.exercise) drawCourse(s, c, frame.exercise);
  if (L.course && frame.exercise?.leading) drawLeading(s, c, frame.exercise.leading, frame.ships?.find((v) => v.id === frame.exercise!.leading!.boat)?.pose ?? null);
  if (L.course && frame.exercise?.mark) drawMark(s, c, frame.exercise.mark, ship.pose);
  if (L.nav && ship.nav.aim) drawAim(s, c, ship.nav.aim);
  if (L.objects && frame.objects?.length) for (const o of frame.objects) drawObject(s, c, o);
  if (L.track) drawTrack(s.world, c, d.track);
  if (L.nav && ship.nav.mark) drawNav(s, c, ship, frame.wind.dir);
  if (L.deadAngle) drawDeadAngle(s.world, c, ship, frame.wind.dir);
  if (L.ghost && d.ghost?.length) drawGhost(s, c, ship, d.ghost, view);
  if (L.reckoning !== false && frame.officers?.reckoning) drawReckoning(s, c, frame.officers.reckoning, frame.t);
  if (L.mind !== false) for (const v of frame.ships) if (v.mind) drawMind(s, c, v, frame);
  for (const v of frame.ships) if (v.wrecks) drawWrecks(s, c, v, frame);
  if (L.station !== false && ship.station) drawStation(s, c, ship, ship.station, view);
  // Steering her course: his reckoning of her, unless the station kept on the same vessel has drawn it.
  if (L.station !== false && ship.herCourse?.estimate && ship.station?.vessel !== ship.herCourse.vessel) drawEstimate(s, c, ship.herCourse.name, ship.herCourse.estimate, view);
  // The watch on every vessel in sight: its figure for her beside her true place, unless an order about her has drawn it.
  if (L.watch !== false) for (const v of ship.watch ?? []) {
    const drawn = L.station !== false && (ship.station?.vessel === v.vessel || ship.herCourse?.vessel === v.vessel);
    if (v.estimate) { if (!drawn) drawEstimate(s, c, v.name, v.estimate, view, "watch"); continue; }
    const her = frame.objects?.find((o) => o.id === v.vessel)?.pose ?? frame.ships.find((o) => o.id === v.vessel)?.pose;
    if (her) s.notes.push({ at: worldToScreen(c, her), text: `watch: a figure in ${Math.ceil(v.wait)} s`, color: COLORS.station });
  }
  if (L.events) drawEvents(s.world, c, d.events);
  if (L.night !== false) drawBeaches(s, c, frame);
  if (L.night !== false) drawLanterns(s, c, frame);
  if (L.night !== false && frame.nightSignals) drawNightSignals(s, c, frame.nightSignals);
  drawHerBoats(s, c, frame);
  if (frame.fleet) drawFleet(s, c, frame.fleet);
  if (L.batteries !== false) drawBatteries(s, c, frame);
  if (L.course) drawPlaces(s, c, d.places ?? []);
  if (L.night !== false) for (const v of frame.ships) if (v.lit) { const p = worldToScreen(c, v.pose); s.overlay.circle(p.x, p.y, 3).fill(0xffd36a); }

  const ds = shipDrawScale(c.scale, ship.dims.lwl, view.scaleMode);
  const P = (bx: number, by: number) => shipToScreen(c, ship.pose, ds, bx, by);
  // The words beside each ship, laid out together at the end so that none lies over another (T29).
  const blocks: { key: string; at: Pt; x: number; y: number; lines: { text: string; color: number }[] }[] = [];
  const ours = coloursText(ship);
  if (ours) { const q = P(-ship.dims.lwl * 0.6, 0); blocks.push({ key: ship.id, at: q, x: q.x - ours.length * 2.8, y: q.y + 4, lines: [{ text: ours, color: COLOURS_COLOR[ship.colours!] ?? COLORS.hullEdge }] }); }
  if (L.hull) {
    drawHull(s.ship, ship, P);
    if (Math.abs(ship.pose.heel) >= 0.5) {
      // Beside the quarter on the side she heels to, clear of the hull.
      const q = P(-ship.dims.lwl * 0.3, 0), side = P(-ship.dims.lwl * 0.3, Math.sign(ship.pose.heel));
      const ux = side.x - q.x, uy = side.y - q.y, ul = Math.hypot(ux, uy) || 1;
      const off = (ship.dims.beam / 2) * ds + 16;
      const text = `heel ${Math.abs(ship.pose.heel).toFixed(0)}°${ship.pose.roll !== undefined ? ` roll ${ship.pose.roll >= 0 ? "+" : "−"}${Math.abs(ship.pose.roll).toFixed(0)}°` : ""}`;
      const x = q.x + (ux / ul) * off, y = q.y + (uy / ul) * off;
      label(s, text, ux < 0 ? x - text.length * 5.6 : x, y - 6, COLORS.hullEdge, 10);
    }
  }
  if (L.rig) drawRig(s.ship, ship, P);
  if (L.guns !== false) drawGuns(s.ship, ship, P);
  if (L.flight !== false) drawSweeps(s.ship, ship, P);
  if (L.sailForces) drawSailForces(s.ship, c, ship, P, view);
  if (L.rudder) drawRudder(s.ship, ship, P, view.rudderExaggeration);
  if (L.intent) drawIntent(s, c, ship);
  if (L.motion) drawMotion(s, c, frame, ship, view, (ship.dims.lwl / 2) * ds);
  if (L.forces) drawForces(s.overlay, c, ship, P, view);
  if (L.shots !== false) drawShots(s, c, ship);
  if (L.flight !== false) drawFlight(s, c, frame);
  drawTows(s, c, frame);
  drawAnchors(s, c, frame);
  if (L.close !== false) drawClose(s, c, frame);

  // Every other vessel (a boat hoisted out): her hull and rig at our ship's scale, and her name.
  for (const other of frame.ships.slice(1)) {
    const alongside = ship.boats?.some((b) => b.id === other.id && b.alongside) ?? false;
    const dso = vesselDrawScale(ds, other.dims.lwl);
    const pose = alongside ? { ...other.pose, ...alongsidePose(ship.pose, other.pose, ds / c.scale) } : other.pose;
    const Q = (bx: number, by: number) => shipToScreen(c, pose, dso, bx, by);
    if (L.hull) drawHull(s.ship, other, Q);
    if (L.rig) drawRig(s.ship, other, Q);
    if (L.guns !== false) drawGuns(s.ship, other, Q);
    if (L.flight !== false) drawSweeps(s.ship, other, Q);
    // Her name, colours, mind and orders on the side away from our ship, so that they are not written
    // across our hull; laid out with the others' below.
    const at = worldToScreen(c, pose), from = worldToScreen(c, ship.pose);
    const off = (other.dims.lwl / 2) * dso + 6, left = at.x < from.x;
    const lines = vesselLines(other);
    lines[0]!.color = COLORS.hullEdge;
    if (other.errand) lines.push({ text: errandText(other.errand), color: 0xd8c08a });
    const wide = Math.max(...lines.map((l) => l.text.length)) * CHAR_W;
    blocks.push({ key: other.id, at, x: left ? at.x - off - wide : at.x + off, y: at.y - 6, lines });
    // Her guns holding for a friend in the line (the-convoy-and-the-summons.md, 7): the fouled line drawn to him.
    if (other.holding) {
      const f = frame.ships.find((x) => x.id === other.holding!.vessel);
      if (f) {
        const to = worldToScreen(c, f.pose);
        s.overlay.moveTo(at.x, at.y).lineTo(to.x, to.y).stroke({ width: 1, color: 0xe0b04f, alpha: 0.7 });
      }
    }
    if (L.nav && other.officer) drawBoatOfficer(s, c, other, other.officer);
    if (L.signals !== false && other.sight) drawSight(s, worldToScreen(c, ship.pose), worldToScreen(c, pose), other.sight);
    if (L.signals !== false && other.hoists) drawHoists(s, worldToScreen(c, pose), (other.dims.lwl / 2) * dso, other.hoists);
  }
  if (L.signals !== false && ship.hoists) drawHoists(s, worldToScreen(c, ship.pose), (ship.dims.lwl / 2) * ds, ship.hoists);
  drawBlocks(s, c, worldToScreen(c, ship.pose), blocks);

  if (d.bearings) drawBearings(s, c, ship, d.bearings);
  drawScaleBar(s, c, ds !== c.scale);
  drawNorth(s, c);
  // The sky's band with the night layer; the tide's words with either, and the stream and her keel's water with the coast's (CS10).
  if (L.night !== false || L.coast !== false) drawSky(s, c, L.night !== false ? frame : { ...frame, sky: undefined }, L.coast !== false);
  if (d.ruler) {
    const a = worldToScreen(c, d.ruler.a), b = worldToScreen(c, d.ruler.b);
    s.overlay.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 2, color: COLORS.ruler });
    s.overlay.circle(a.x, a.y, 3).fill(COLORS.ruler);
    label(s, rangeBearing(d.ruler.a, d.ruler.b).label, b.x + 8, b.y - 8, COLORS.ruler, 12);
  }
}

/** The sky's band across the top of the page, with the sky and the tide in words beneath it (NB9). */
function drawSky(s: Scene, c: Camera, frame: Frame, coastWords = true): void {
  if (!frame.sky && !frame.coast) return;
  // A band across the top, edged so that the dark of night shows against the page; the words at the top right,
  // left of the north arrow and clear of the panel at the top left.
  if (frame.sky) {
    s.overlay.rect(0, 0, c.width, 8).fill(SKY_COLOR[frame.sky.band]);
    s.overlay.moveTo(0, 8).lineTo(c.width, 8).stroke({ width: 1, color: 0x8899aa, alpha: 0.6 });
  }
  // With the coast layer, the tide's line is followed by the stream and the water under her keel (CS10).
  const tide = frame.coast ? (coastWords ? coastText(frame.coast) : [tideText(frame.coast)]) : [];
  const words = [...(frame.sky ? [skyText(frame.sky)] : []), ...tide];
  words.forEach((w, i) => label(s, w, c.width - 60 - w.length * CHAR_W, 14 + i * LINE_H, 0xd7e3ea, 11));
}

/**
 * The coast layer (the-coast.md, section 7; CS10): the chart's errors over the truth, each rock's true place (a ring)
 * joined to where the chart puts it (a cross) for one moved or doubled, and a doubtful or left-off one named; the
 * shoals the master has spoken of, as dashed rings a cable across; the stream at our ship as an arrow; and each ship
 * on the ground ringed and named, red if she has bilged.
 */
function drawCoast(s: Scene, c: Camera, frame: Frame, errors: ChartError[] | null, bottoms: BottomError[] | null): void {
  const near = (p: Pt) => p.x > -40 && p.y > -40 && p.x < c.width + 40 && p.y < c.height + 40;
  // The chart's wrong bottoms at its soundings, close in only: a dot where the sounding is, the chart's letters and the
  // truth's (the bottom on the chart, CB4). Coarser, the bay's thousands of soundings would cover the sea.
  if (c.scale > BOTTOMS_FROM_SCALE) for (const e of bottoms ?? []) {
    const p = worldToScreen(c, e);
    if (!near(p)) continue;
    s.world.circle(p.x, p.y, 1.5).fill({ color: COAST_COLORS.chart, alpha: 0.9 });
    label(s, bottomErrorText(e), p.x + 4, p.y - 5, COAST_COLORS.chart, 9);
  }
  const words = c.scale > 0.05; // a few pixels a cable before the errors are named
  for (const e of errors ?? []) {
    const p = worldToScreen(c, e), look = errorLook(e.fate);
    const q = e.to ? worldToScreen(c, e.to) : null;
    if (!near(p) && !(q && near(q))) continue;
    s.world.circle(p.x, p.y, 3).stroke({ width: 1, color: COAST_COLORS.truth, alpha: 0.9 });
    if (look.join && q) {
      s.world.moveTo(p.x, p.y).lineTo(q.x, q.y).stroke({ width: 1, color: COAST_COLORS.chart, alpha: 0.7 });
      s.world.moveTo(q.x - 3, q.y - 3).lineTo(q.x + 3, q.y + 3).moveTo(q.x - 3, q.y + 3).lineTo(q.x + 3, q.y - 3).stroke({ width: 1.2, color: COAST_COLORS.chart });
    }
    if (words) label(s, `chart: ${look.label}`, (q ?? p).x + 5, (q ?? p).y - 6, COAST_COLORS.chart, 9);
  }
  const radius = 0.5 * 185.2 * c.scale;
  for (const b of frame.coast?.believed ?? []) {
    const p = worldToScreen(c, b);
    if (!near(p)) continue;
    for (let k = 0; k < 16; k += 2) s.world.arc(p.x, p.y, Math.max(6, radius), (k * Math.PI) / 8, ((k + 1) * Math.PI) / 8).stroke({ width: 1.4, color: COLORS.reckoning, alpha: 0.9 });
    label(s, "master: shoal", p.x + Math.max(6, radius) + 4, p.y - 6, COLORS.reckoning, 10);
  }
  const ours = frame.ships[0]!, st = frame.coast?.stream;
  if (st) {
    const p = worldToScreen(c, ours.pose), len = Math.min(90, 30 * st.kn), r = ((st.dir - c.rotation) * Math.PI) / 180;
    const q = { x: p.x + Math.sin(r) * len, y: p.y - Math.cos(r) * len };
    s.overlay.moveTo(p.x, p.y).lineTo(q.x, q.y).stroke({ width: 2, color: COLORS.current, alpha: 0.9 });
    const back = (a: number) => ({ x: q.x - Math.sin(r + a) * 8, y: q.y + Math.cos(r + a) * 8 });
    const l = back(0.45), rr = back(-0.45);
    s.overlay.moveTo(l.x, l.y).lineTo(q.x, q.y).lineTo(rr.x, rr.y).stroke({ width: 2, color: COLORS.current, alpha: 0.9 });
  }
  for (const v of frame.ships) {
    if (!v.aground) continue;
    const p = worldToScreen(c, v.pose), color = v.aground.bilged ? COAST_COLORS.bilged : COAST_COLORS.aground;
    const r = Math.max(10, (v.dims.lwl / 2) * c.scale + 6);
    s.overlay.circle(p.x, p.y, r).stroke({ width: 2, color, alpha: 0.95 });
    label(s, agroundText(v.aground), p.x + r + 4, p.y + 4, color, 10);
  }
}

/** Each landing place's beach: the water's edge in sand, the surf line in white where the sea breaks (NB9). */
/**
 * The land (NB13): the coast's grid as an image, one pixel to a cell, drawn again only when the grid or the tide (to
 * the tenth of a metre) changes, and placed, scaled and turned with the camera each frame. Under everything else.
 */
function drawLand(s: Scene, c: Camera, grid: CoastGrid | null, tide: number): void {
  if (!grid) { s.land.visible = false; return; }
  if (s.landFor?.grid !== grid || tideKey(s.landFor.tide) !== tideKey(tide)) {
    const canvas = document.createElement("canvas");
    canvas.width = grid.cols;
    canvas.height = grid.rows;
    canvas.getContext("2d")!.putImageData(new ImageData(landPixels(grid, tide), grid.cols, grid.rows), 0, 0);
    const old = s.land.texture;
    s.land.texture = Texture.from(canvas);
    s.land.texture.source.scaleMode = "nearest";
    if (old !== Texture.EMPTY) old.destroy(true);
    s.landFor = { grid, tide };
  }
  const p = landPlacement(grid, c);
  s.land.position.set(p.x, p.y);
  s.land.scale.set(p.scale);
  s.land.rotation = p.rotation;
  s.land.visible = true;
}

function drawBeaches(s: Scene, c: Camera, frame: Frame): void {
  for (const b of frame.beaches ?? []) {
    polyline(s.world, c, b.edge, 0xd8c08a, 2);
    if (b.surf) polyline(s.world, c, b.surf, 0xffffff, 1.5);
  }
}

function polyline(g: Graphics, c: Camera, pts: Pt[], color: number, width: number): void {
  if (pts.length < 2) return;
  const a = worldToScreen(c, pts[0]!);
  g.moveTo(a.x, a.y);
  for (const p of pts.slice(1)) { const q = worldToScreen(c, p); g.lineTo(q.x, q.y); }
  g.stroke({ width, color, alpha: 0.9 });
}

/** The level's places (T93): a diamond and the place's name, as the written orders call it. */
function drawPlaces(s: Scene, c: Camera, places: Place[]): void {
  for (const pl of places) {
    const p = worldToScreen(c, pl), r = 7;
    s.overlay.moveTo(p.x, p.y - r).lineTo(p.x + r, p.y).lineTo(p.x, p.y + r).lineTo(p.x - r, p.y).closePath().stroke({ width: 2, color: COLORS.place });
    label(s, pl.name, p.x + r + 4, p.y + 4, COLORS.place, 12);
  }
}

/** A struck vessel's own boat coming across and back (T168): a small boat's outline along her heading, and her words. */
function drawHerBoats(s: Scene, c: Camera, frame: Frame): void {
  for (const b of frame.herBoats ?? []) {
    const p = worldToScreen(c, b), h = (b.heading * Math.PI) / 180;
    // At least a few pixels long, as a boat at any scale: 7 m by 2 m, her bow toward her heading.
    const len = Math.max(8, 7 * c.scale) / 2, half = Math.max(2.5, 1 * c.scale);
    // Her heading on the screen, as the camera turns the world.
    const ahead = worldToScreen(c, { x: b.x + Math.sin(h), y: b.y + Math.cos(h) }), n = Math.hypot(ahead.x - p.x, ahead.y - p.y) || 1;
    const fx = (ahead.x - p.x) / n, fy = (ahead.y - p.y) / n, sx = -fy, sy = fx;
    s.overlay.moveTo(p.x + fx * len, p.y + fy * len).lineTo(p.x - fx * len * 0.6 + sx * half, p.y - fy * len * 0.6 + sy * half)
      .lineTo(p.x - fx * len + sx * half * 0.7, p.y - fy * len + sy * half * 0.7).lineTo(p.x - fx * len - sx * half * 0.7, p.y - fy * len - sy * half * 0.7)
      .lineTo(p.x - fx * len * 0.6 - sx * half, p.y - fy * len * 0.6 - sy * half).closePath().fill(COLORS.hullEdge);
    label(s, herBoatText(b), p.x + 10, p.y - 6, COLORS.hullEdge, 10);
  }
}

/** A fleet that no engine sails (T324): each ship of it along her heading, and over the leader what the captain has been told. */
function drawFleet(s: Scene, c: Camera, f: NonNullable<Frame["fleet"]>): void {
  f.ships.forEach((x, i) => {
    const h = (x.heading * Math.PI) / 180, long = Math.max(5 / c.scale, x.line ? 27 : 19), on = (k: number) => worldToScreen(c, { x: x.x + k * long * Math.sin(h), y: x.y + k * long * Math.cos(h) }), a = on(1), b = on(-1);
    s.overlay.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: x.line ? 4 : 2, color: COLORS.hullEdge });
    if (!i) label(s, `her fleet (${f.known === null ? "not seen" : f.known === "sails" ? "told: sails" : f.known === "ships" ? "told: large ships" : "told: of the line, counted"})`, a.x + 10, a.y - 8, COLORS.hullEdge, 11);
  });
}

/** The false lights: each ship's signal of the last minute as one mark and its words, fading as it ages; and our casks. */
function drawNightSignals(s: Scene, c: Camera, n: NonNullable<Frame["nightSignals"]>): void {
  for (const g of signalMarks(n.flashes)) {
    const p = worldToScreen(c, g);
    s.overlay.circle(p.x, p.y, 16).stroke({ width: 2.5, color: g.color, alpha: g.alpha }).circle(p.x, p.y, 4).fill({ color: g.color, alpha: g.alpha });
    label(s, g.words, p.x + 20, p.y - 20, g.color, 11);
  }
  for (const k of n.casks) { const p = worldToScreen(c, k); s.overlay.rect(p.x - 4, p.y - 4, 8, 8).fill(0xffd36a); label(s, "our cask", p.x + 8, p.y - 6, 0xffd36a, 10); }
}

/** The lanterns ashore: a filled point while one shows, a ring between its flashes; green once answered (NB9). */
function drawLanterns(s: Scene, c: Camera, frame: Frame): void {
  for (const l of frame.lanterns ?? []) {
    const p = worldToScreen(c, l), look = lanternLook(l);
    if (look.fill) s.overlay.circle(p.x, p.y, 5).fill(look.color);
    else s.overlay.circle(p.x, p.y, 5).stroke({ width: 1.5, color: look.color });
    label(s, l.name, p.x + 8, p.y - 6, look.color, 10);
  }
}

/** The batteries (BA9j): each one's arc out to its reach, faintly filled in its state's colour, its words, and the raid against it. */
function drawBatteries(s: Scene, c: Camera, frame: Frame): void {
  for (const b of frame.batteries ?? []) {
    const color = BATTERY_COLOR[b.state];
    const pts = arcPoints(b).flatMap((q) => { const p = worldToScreen(c, q); return [p.x, p.y]; });
    s.overlay.poly(pts).fill({ color, alpha: 0.06 }).stroke({ width: 1, color, alpha: 0.6 });
    const p = worldToScreen(c, b);
    s.overlay.rect(p.x - 4, p.y - 4, 8, 8).fill(color);
    label(s, batteryText(b), p.x + 8, p.y + 4, color, 10);
    if (frame.raid?.battery === b.id) label(s, raidText(frame.raid), p.x + 8, p.y + 4 + LINE_H, 0xe8f1f5, 10);
  }
}

/** Parallels and meridians, fixed to the earth: the ship's motion over the ground shows against them. */
function drawChartGrid(s: Scene, c: Camera, origin: Frame["chart"]["origin"]): void {
  const g = chartGrid(c, origin, 140);
  for (const l of [...g.parallels, ...g.meridians]) s.bg.moveTo(l.a.x, l.a.y).lineTo(l.b.x, l.b.y);
  s.bg.stroke({ width: 1, color: COLORS.chart, alpha: 0.55 });
  // Latitudes at the right-hand edge, clear of the north arrow and the legend; longitudes on
  // their meridians above the legend and scale bar, which sit along the foot of the view.
  for (const l of g.parallels) {
    const end = l.a.x > l.b.x ? l.a : l.b;
    if (end.y < 64 || end.y > c.height - 110) continue;
    label(s, l.label, end.x - l.label.length * 6 - 4, end.y - 15, COLORS.chartLabel, 10);
  }
  for (const l of g.meridians) {
    const end = l.a.y > l.b.y ? l.a : l.b;
    label(s, l.label, end.x + 4, end.y - 96, COLORS.chartLabel, 10);
  }
}

function windGrid(g: Graphics, c: Camera, dir: number, speed: number): void {
  const step = 110;
  const down = compassToScreen(dir + 180, c.rotation);
  const len = 10 + Math.min(30, speed * 1.2);
  for (let x = step / 2; x < c.width; x += step) {
    for (let y = step / 2; y < c.height; y += step) {
      arrow(g, { x: x - (down.x * len) / 2, y: y - (down.y * len) / 2 }, down, len, COLORS.grid, 1.5, 0.7);
    }
  }
}

function drawTrack(g: Graphics, c: Camera, track: TrackPoint[]): void {
  let prev: Pt | null = null;
  let lastMinute = -1;
  for (const p of track) {
    const sp = worldToScreen(c, p);
    if (prev && Math.hypot(sp.x - prev.x, sp.y - prev.y) > 0.5) {
      g.moveTo(prev.x, prev.y).lineTo(sp.x, sp.y).stroke({ width: 2, color: speedColor(p.speedKn), alpha: 0.85 });
    }
    const minute = Math.floor(p.t / 60);
    if (minute !== lastMinute) {
      g.circle(sp.x, sp.y, 1.6).fill({ color: 0xffffff, alpha: 0.5 });
      lastMinute = minute;
    }
    prev = sp;
  }
}

function drawEvents(g: Graphics, c: Camera, events: PlacedEvent[]): void {
  for (const e of events) {
    // Where the hull touched: a cross at the point of contact.
    if (e.type === "ContactStarted" && typeof e.data?.x === "number") {
      const p = worldToScreen(c, { x: e.data.x, y: Number(e.data.y) });
      g.moveTo(p.x - 5, p.y - 5).lineTo(p.x + 5, p.y + 5).moveTo(p.x + 5, p.y - 5).lineTo(p.x - 5, p.y + 5).stroke({ width: 2, color: COLORS.touch });
    }
    if (e.significance < 1 && e.type !== "ManoeuvrePhase") continue;
    const p = worldToScreen(c, e);
    const col = e.type === "Inquiry" ? COLORS.inquiry : SIG_COLOR[e.significance] ?? 0xffffff;
    g.moveTo(p.x, p.y).lineTo(p.x, p.y - 12).stroke({ width: 1.2, color: col });
    g.poly([p.x, p.y - 12, p.x + 7, p.y - 9, p.x, p.y - 6]).fill(col);
  }
}

function drawNav(s: Scene, c: Camera, ship: ShipFrame, windDir: number): void {
  const m = ship.nav.mark!;
  const mp = worldToScreen(c, m);
  const reach = Math.max(4000, Math.hypot(ship.pose.x - m.x, ship.pose.y - m.y) * 1.5);
  for (const end of layLines(m, windDir, ship.nav.madeGoodTwa, reach)) dashed(s.world, mp, worldToScreen(c, end), COLORS.mark, 1.2, 0.7);
  for (const [a, b] of laneEdges(m, windDir, m.lane, reach)) dashed(s.world, worldToScreen(c, a), worldToScreen(c, b), 0x5c7c8a, 1, 0.6, 3, 5);
  s.world.circle(mp.x, mp.y, Math.max(5, m.arrival * c.scale)).stroke({ width: 1.5, color: COLORS.mark });
  s.world.circle(mp.x, mp.y, 3).fill(COLORS.mark);
  label(s, "mark", mp.x + 8, mp.y - 6, COLORS.mark);
}

/** The ebb or flood: small teal arrows down the stream, between the wind arrows. */
function currentGrid(g: Graphics, c: Camera, cur: { east: number; north: number }): void {
  const step = 110, kn = Math.hypot(cur.east, cur.north) / (1852 / 3600);
  const set = (Math.atan2(cur.east, cur.north) * 180) / Math.PI;
  const dir = compassToScreen(set, c.rotation), len = 8 + Math.min(24, kn * 8);
  for (let x = step; x < c.width; x += step) {
    for (let y = step; y < c.height; y += step) arrow(g, { x: x - (dir.x * len) / 2, y: y - (dir.y * len) / 2 }, dir, len, COLORS.current, 1.5, 0.6);
  }
}

/** A buoy or boat: its true footprint when the view is close, a symbol of its kind when not. */
/**
 * The weather's visibility (the-captains-view.md, CV3): each fog bank as a grey disc, its heart
 * darker than its edge; and round our ship, how far off her horizon lies from her deck (solid) and
 * her masthead (faint).
 */
function drawVisibility(s: Scene, c: Camera, vis: NonNullable<Frame["visibility"]>, at: Pt): void {
  const fog = vis.fog;
  for (const b of fog?.banks ?? []) {
    const p = worldToScreen(c, b), inner = Math.max(0, b.radius - fog!.edge);
    s.bg.circle(p.x, p.y, b.radius * c.scale).fill({ color: COLORS.fog, alpha: 0.16 });
    if (inner > 0) s.bg.circle(p.x, p.y, inner * c.scale).fill({ color: COLORS.fog, alpha: 0.28 });
  }
  const p = worldToScreen(c, at);
  s.bg.circle(p.x, p.y, vis.horizon.deck * c.scale).stroke({ width: 1, color: COLORS.fog, alpha: 0.45 });
  s.bg.circle(p.x, p.y, vis.horizon.masthead * c.scale).stroke({ width: 1, color: COLORS.fog, alpha: 0.2 });
}

/**
 * What our ship believes and her deck cannot see (the-captains-view.md, CV4): a thing lost in fog as a
 * dashed ring where it was last seen, with how long ago; a thing the masthead reports, with a faint
 * line of bearing from the ship.
 */
function drawBelief(s: Scene, c: Camera, belief: NonNullable<Frame["belief"]>, at: Pt): void {
  const from = worldToScreen(c, at);
  for (const b of belief) {
    const p = worldToScreen(c, b), r = 9;
    if (b.masthead) {
      dashed(s.world, from, p, COLORS.belief, 1, 0.45);
      label(s, `${b.name}: masthead`, p.x + 12, p.y - 10, COLORS.belief, 10);
    } else {
      for (let i = 0; i < 12; i += 2) s.world.arc(p.x, p.y, r, (i * Math.PI) / 6, ((i + 1) * Math.PI) / 6).stroke({ width: 1.5, color: COLORS.belief, alpha: 0.9 });
      label(s, `${b.name}: lost ${Math.round(b.ago / 60)} min`, p.x + 12, p.y - 10, COLORS.belief, 10);
    }
  }
}

/**
 * The master's reckoning of her position (the-chart-table.md, CT3): a pencil cross where he reckons
 * she is, a faint line to where she truly is, and the distance between when it is worth showing.
 */
function drawReckoned(s: Scene, c: Camera, r: NonNullable<Frame["reckoned"]>, at: Pt): void {
  const p = worldToScreen(c, r), q = worldToScreen(c, at), k = 6;
  s.world.moveTo(p.x - k, p.y - k).lineTo(p.x + k, p.y + k).moveTo(p.x - k, p.y + k).lineTo(p.x + k, p.y - k).stroke({ width: 1.5, color: COLORS.belief, alpha: 0.95 });
  const off = Math.hypot(r.x - at.x, r.y - at.y);
  if (off < 20) return;
  dashed(s.world, p, q, COLORS.belief, 1, 0.5);
  label(s, `reckoned, ${off < 1852 ? `${Math.round(off)} m` : `${(off / 1852).toFixed(1)} nmi`} out`, p.x + 10, p.y + 4, COLORS.belief, 10);
}

function drawObject(s: Scene, c: Camera, o: ObjectFrame): void {
  const p = worldToScreen(c, o.pose), g = s.world;
  const r = objectRadiusPx(o.footprint, c.scale);
  if (o.kind === "can") g.rect(p.x - r * 0.8, p.y - r * 0.8, r * 1.6, r * 1.6).fill(COLORS.can).stroke({ width: 1, color: 0xffffff, alpha: 0.7 });
  else if (o.kind === "nun") g.poly([p.x, p.y - r * 1.1, p.x + r, p.y + r * 0.8, p.x - r, p.y + r * 0.8]).fill(COLORS.nun).stroke({ width: 1.2, color: 0xffffff, alpha: 0.85 });
  else if (o.kind === "target-raft") g.rect(p.x - r * 0.75, p.y - r * 0.75, r * 1.5, r * 1.5).fill(COLORS.raft).stroke({ width: 1, color: 0xffffff, alpha: 0.6 });
  else if (o.kind === "cask") {
    // Broke's mark: the cask, and its canvas square drawn across the way it faces.
    const along = compassToScreen(o.pose.heading, c.rotation), w = Math.max(5, 0.61 * c.scale);
    g.circle(p.x, p.y, Math.max(2.5, r)).fill(COLORS.boat).stroke({ width: 1, color: 0xffffff, alpha: 0.7 });
    g.moveTo(p.x + along.y * w, p.y - along.x * w).lineTo(p.x - along.y * w, p.y + along.x * w).stroke({ width: 2, color: 0xffffff, alpha: 0.95 });
  }
  else if (o.kind === "hoy") {
    // The dockyard hoy: a hull pointed along her heading, her mast, and under way an arrow of a minute's run.
    const along = compassToScreen(o.pose.heading, c.rotation), across = { x: -along.y, y: along.x };
    const L = Math.max(7, o.footprint.half * c.scale + o.footprint.radius * c.scale), B = Math.max(3, o.footprint.radius * c.scale);
    const at = (f: number, s: number) => [p.x + along.x * L * f + across.x * B * s, p.y + along.y * L * f + across.y * B * s];
    g.poly([...at(1, 0), ...at(0.4, 1), ...at(-1, 0.75), ...at(-1, -0.75), ...at(0.4, -1)]).fill(COLORS.hoy).stroke({ width: 1, color: 0xffffff, alpha: 0.8 });
    g.circle(p.x + along.x * L * 0.2, p.y + along.y * L * 0.2, 1.8).fill(0xffffff);
    const m = o.motion;
    if (m && m.state === "under way" && m.speed > 0.05) {
      const run = m.speed * 60 * c.scale, tip = { x: p.x + along.x * (L + run), y: p.y + along.y * (L + run) };
      g.moveTo(p.x + along.x * L, p.y + along.y * L).lineTo(tip.x, tip.y).stroke({ width: 1.5, color: COLORS.hoy, alpha: 0.9 });
    }
    if (m) label(s, `${m.state}${m.state === "under way" ? `, ${(m.speed / 0.514444).toFixed(1)} kn` : ""}`, p.x + r + 5, p.y + 14, COLORS.hoy, 10);
  }
  else {
    // A boat lying head to wind on her mooring, with a flag.
    const along = compassToScreen(o.pose.heading, c.rotation), w = Math.max(2.5, o.footprint.radius * c.scale);
    const a = { x: p.x + along.x * r, y: p.y + along.y * r }, b = { x: p.x - along.x * r, y: p.y - along.y * r };
    g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 2 * w, color: COLORS.boat, cap: "round" });
    g.moveTo(p.x, p.y).lineTo(p.x, p.y - 14).stroke({ width: 1.2, color: 0xffffff });
    g.poly([p.x, p.y - 14, p.x + 9, p.y - 11, p.x, p.y - 8]).fill(COLORS.flag);
  }
  if (o.touching) g.circle(p.x, p.y, r + 6).stroke({ width: 2, color: COLORS.touch });
  label(s, o.name, p.x + r + 5, p.y + 2, 0xc9d6de, 10);
}

/** Working up: a ring and a label at each station (green when done today, amber in hand), and the rendezvous. */
function drawBoard(s: Scene, c: Camera, b: NonNullable<Frame["board"]>): void {
  const g = s.bg;
  for (const st of b.stations) {
    const p = worldToScreen(c, st.at);
    const done = st.state === "done today" || st.state === "done";
    const color = done ? COLORS.boardDone : st.state === "in hand" ? COLORS.boardInHand : COLORS.boardRemaining;
    g.circle(p.x, p.y, 22).stroke({ width: 1.5, color, alpha: st.state === "done" ? 0.5 : 0.8 });
    const mark = done ? ` ✓ ${st.grade}${st.state === "done" ? " (before)" : ""}` : st.state === "in hand" ? " (in hand)" : "";
    label(s, `${st.title}${mark}`, p.x + 26, p.y - 24, color, 12);
  }
  const r = worldToScreen(c, b.rendezvous);
  g.circle(r.x, r.y, 16).stroke({ width: 1.5, color: COLORS.boardRemaining, alpha: 0.6 });
  label(s, `rendezvous · day ${b.day}`, r.x + 20, r.y - 20, COLORS.boardRemaining, 11);
}

/**
 * Following the boat: her wake while she leads, the ship's station on it (the part of the wake 1.5 to 2.5
 * cables behind her, drawn as wide as the station: green when the ship is in it, red when she is out), and
 * each point where she turned, ringed at the station's width and ticked once the ship has passed inside it.
 */
/**
 * At the mark: her firing station, a dashed line from it to the cask, the ring within which shot is not
 * counted, and the frigate's outline set on the cask broadside on to her (the-mark-scored.md, K1: not
 * shown to the player), within which a ball is close enough to be called effective.
 */
function drawMark(s: Scene, c: Camera, m: NonNullable<ExerciseFrame["mark"]>, from: { x: number; y: number }): void {
  const g = s.world, at = worldToScreen(c, m.at), st = worldToScreen(c, m.station);
  const d = Math.hypot(m.at.x - from.x, m.at.y - from.y);
  if (d > 1) {
    const ax = (m.at.y - from.y) / d * m.outline.half, ay = -(m.at.x - from.x) / d * m.outline.half;
    const e1 = worldToScreen(c, { x: m.at.x + ax, y: m.at.y + ay }), e2 = worldToScreen(c, { x: m.at.x - ax, y: m.at.y - ay });
    dashed(g, e1, e2, COLORS.done, 2, 0.8);
  }
  g.circle(at.x, at.y, Math.max(4, m.nearest * c.scale)).stroke({ width: 1, color: COLORS.flag, alpha: 0.5 });
  dashed(g, st, at, COLORS.flag, 1, 0.6);
  g.circle(st.x, st.y, 5).stroke({ width: 1.5, color: COLORS.flag, alpha: 0.9 });
  label(s, "firing station", st.x + 8, st.y - 6, COLORS.flag, 10);
}

function drawLeading(s: Scene, c: Camera, l: NonNullable<ExerciseFrame["leading"]>, boat: { x: number; y: number } | null): void {
  const g = s.world, P = (p: { x: number; y: number }) => worldToScreen(c, p);
  if (l.wake.length > 1) {
    l.wake.forEach((q, i) => { const p = P(q); if (i === 0) g.moveTo(p.x, p.y); else g.lineTo(p.x, p.y); });
    g.stroke({ width: 1, color: COLORS.boatCourse, alpha: 0.6 });
  }
  const end = boat ?? l.wake[l.wake.length - 1];
  const span = end ? stationSpan(l.wake, end, l.station.min, l.station.max) : [];
  if (span.length > 1) {
    const color = l.onStation ? COLORS.start : COLORS.dead;
    span.forEach((q, i) => { const p = P(q); if (i === 0) g.moveTo(p.x, p.y); else g.lineTo(p.x, p.y); });
    g.stroke({ width: Math.max(3, 2 * l.station.width * c.scale), color, alpha: 0.13, cap: "round", join: "round" });
    span.forEach((q, i) => { const p = P(q); if (i === 0) g.moveTo(p.x, p.y); else g.lineTo(p.x, p.y); });
    g.stroke({ width: 2.5, color, alpha: 0.9 });
    const mid = P(span[Math.floor(span.length / 2)]!);
    label(s, l.onStation ? "station: in it" : "station: out of it", mid.x + 10, mid.y + 10, color, 11);
  }
  l.turns.forEach((turn, i) => {
    const p = P(turn), made = turn.nearest <= l.station.width;
    g.circle(p.x, p.y, Math.max(4, l.station.width * c.scale)).stroke({ width: 1, color: made ? COLORS.done : COLORS.rounding, alpha: 0.5 });
    g.circle(p.x, p.y, 3).fill({ color: made ? COLORS.done : COLORS.rounding });
    label(s, `turn ${i + 1}${made ? " ✓" : `: ${Math.round(turn.nearest)} m off`}`, p.x + 8, p.y - 16, made ? COLORS.done : COLORS.rounding, 11);
  });
}

/** The course: start and finish lines, gates, rounding arrows round each mark, and the path between. */
function drawCourse(s: Scene, c: Camera, ex: ExerciseFrame): void {
  const g = s.world, P = (p: { x: number; y: number }) => worldToScreen(c, p);
  const pr = ex.progress;
  // The path from the start through each leg to the finish; legs done are dimmed.
  for (let i = 0; i + 1 < ex.path.length; i++) {
    const done = pr.started && i < pr.leg, now = pr.started ? i === pr.leg : i === 0;
    dashed(g, P(ex.path[i]!), P(ex.path[i + 1]!), done ? COLORS.done : COLORS.rounding, now ? 1.6 : 1, now ? 0.9 : 0.45, 10, 8);
  }
  const line = (ends: [{ x: number; y: number }, { x: number; y: number }], color: number, text: string) => {
    const a = P(ends[0]), b = P(ends[1]);
    g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 2, color, alpha: 0.9 });
    label(s, text, (a.x + b.x) / 2 + 6, (a.y + b.y) / 2 + 6, color, 11);
  };
  if (ex.start && !ex.finish) line(ex.start, pr.started ? COLORS.done : COLORS.start, "start");
  if (ex.start && ex.finish) {
    const same = ex.start.every((p, i) => p.x === ex.finish![i]!.x && p.y === ex.finish![i]!.y);
    if (same) line(ex.start, pr.started ? COLORS.finish : COLORS.start, pr.started ? "finish" : "start / finish");
    else { line(ex.start, pr.started ? COLORS.done : COLORS.start, "start"); line(ex.finish, COLORS.finish, "finish"); }
  }
  ex.legs.forEach((l, i) => {
    const done = pr.started && i < pr.leg, now = !pr.finished && i === pr.leg;
    const color = done ? COLORS.done : now ? COLORS.rounding : COLORS.gate;
    if (l.kind === "gate") { line(l.ends, done ? COLORS.done : COLORS.gate, `gate${done ? " ✓" : ""}`); return; }
    const arc = roundingArc(l.at, l.side, l.ray, Math.max(ex.clearance, 18 / c.scale)).map(P);
    arc.forEach((q, k) => (k === 0 ? g.moveTo(q.x, q.y) : g.lineTo(q.x, q.y)));
    g.stroke({ width: now ? 2.2 : 1.4, color, alpha: now ? 1 : 0.7 });
    const end = arc.at(-1)!, before = arc.at(-2)!;
    const d = Math.hypot(end.x - before.x, end.y - before.y) || 1;
    arrow(g, before, { x: (end.x - before.x) / d, y: (end.y - before.y) / d }, Math.min(12, d + 8), color, now ? 2.2 : 1.4, now ? 1 : 0.7);
    // The rounding ray: crossing it the right way round counts the mark rounded.
    const m = P(l.at), rd = compassToScreen(l.ray, c.rotation);
    const far = Math.max(ex.clearance * 2.5 * c.scale, 40);
    dashed(g, m, { x: m.x + rd.x * far, y: m.y + rd.y * far }, color, 1, 0.5, 3, 4);
    label(s, `${i + 1}: leave to ${l.side}${done ? " ✓" : ""}`, m.x + 10, m.y - 18, color, 11);
  });
  if (ex.station) {
    const m = P(ex.station.at);
    g.circle(m.x, m.y, Math.max(6, ex.station.within * c.scale)).stroke({ width: 1.5, color: pr.finished ? COLORS.done : COLORS.rounding, alpha: 0.9 });
    label(s, ex.berth ? `${ex.berth}: brought up within ${Math.round(ex.station.within)} m` : `station: within ${Math.round(ex.station.within)} m, ${ex.station.hold} s`, m.x + 10, m.y - 22, COLORS.rounding, 11);
  }
}

/** Bearing marks: live from the ship to each point clicked, and fixed between points (q); a circle on every point. */
function drawBearings(s: Scene, c: Camera, ship: ShipFrame, m: BearingMarks): void {
  const g = s.overlay, col = COLORS.bearing, sp = worldToScreen(c, ship.pose);
  for (const pin of m.pins) {
    const p = worldToScreen(c, pin);
    dashed(g, sp, p, col, 1.5, 0.9, 7, 5);
    label(s, shipLabel(ship.pose, pin), p.x + 8, p.y - 7, col, 12);
  }
  for (const l of m.legs) {
    const a = worldToScreen(c, l.a), b = worldToScreen(c, l.b);
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    if (d >= 1) arrow(g, a, { x: (b.x - a.x) / d, y: (b.y - a.y) / d }, d, col, 1.8, 0.95);
    label(s, bearingLabel(l.a, l.b), (a.x + b.x) / 2 + 8, (a.y + b.y) / 2 - 7, col, 12);
  }
  // Every point's circle: a click on it deletes the point (red under the pointer).
  for (const pt of markPoints(m)) {
    const p = worldToScreen(c, pt), hot = m.hover !== null && m.hover.x === pt.x && m.hover.y === pt.y;
    g.circle(p.x, p.y, hot ? 6 : 4).stroke({ width: 2, color: hot ? COLORS.dead : col });
    if (hot) label(s, "click to delete", p.x + 8, p.y + 8, COLORS.dead, 11);
  }
  if (m.armed && m.last) {
    const p = worldToScreen(c, m.last);
    g.circle(p.x, p.y, 8).stroke({ width: 1.5, color: col, alpha: 0.8 });
    label(s, "q: click the far point (Esc cancels)", p.x + 12, p.y + 8, col, 11);
  }
}

/** Where the master is steering for on a route. */
function drawAim(s: Scene, c: Camera, aim: { x: number; y: number }): void {
  const p = worldToScreen(c, aim);
  s.world.circle(p.x, p.y, 5).stroke({ width: 1.5, color: COLORS.aim });
  s.world.moveTo(p.x - 9, p.y).lineTo(p.x + 9, p.y).moveTo(p.x, p.y - 9).lineTo(p.x, p.y + 9).stroke({ width: 1, color: COLORS.aim });
  label(s, "aim", p.x + 8, p.y + 4, COLORS.aim, 10);
}

function drawDeadAngle(g: Graphics, c: Camera, ship: ShipFrame, windDir: number): void {
  const p = worldToScreen(c, ship.pose);
  const { from } = deadAngle(windDir, ship.nav.closeHauledTwa);
  const r = 150, pts = [p.x, p.y];
  const span = 2 * ship.nav.closeHauledTwa;
  for (let a = 0; a <= span; a += 4) {
    const v = compassToScreen(from + a, c.rotation);
    pts.push(p.x + v.x * r, p.y + v.y * r);
  }
  g.poly(pts).fill({ color: COLORS.dead, alpha: 0.08 });
  for (const b of [from, from + span]) {
    const v = compassToScreen(b, c.rotation);
    dashed(g, p, { x: p.x + v.x * r, y: p.y + v.y * r }, COLORS.dead, 1, 0.55, 5, 4);
  }
}

function drawGhost(s: Scene, c: Camera, ship: ShipFrame, ghost: { x: number; y: number; heading: number }[], view: View): void {
  let prev: Pt | null = null;
  for (const p of ghost) {
    const sp = worldToScreen(c, p);
    if (prev) s.world.moveTo(prev.x, prev.y).lineTo(sp.x, sp.y);
    prev = sp;
  }
  s.world.stroke({ width: 1.5, color: COLORS.ghost, alpha: 0.8 });
  const end = ghost.at(-1)!;
  const ds = shipDrawScale(c.scale, ship.dims.lwl, view.scaleMode);
  const pts = hullOutline(ship.dims.lwl, ship.dims.beam).flatMap(([bx, by]) => { const q = shipToScreen(c, end, ds, bx, by); return [q.x, q.y]; });
  s.world.poly(pts).stroke({ width: 1.2, color: COLORS.ghost, alpha: 0.9 });
  const q = worldToScreen(c, end);
  label(s, `in ${Math.round((ghost.length - 1) * 2)} s`, q.x + 10, q.y + 6, COLORS.ghost, 10);
}

/**
 * Keeping station: a dashed line from her to the point the master steers for, marked with a ring;
 * and his reckoning of the vessel, a ring where he puts her and an arrow for the way he gives her,
 * to compare with her true place and the true way drawn on her.
 */
/**
 * What a boat's officer means to do, which the captain is not told: the course he was given (the
 * legs still to sail dashed from the boat, the turning points numbered, those passed dimmed), and
 * recalled, the gate he makes for and the run in from it to his place under the ship's lee.
 */
function drawBoatOfficer(s: Scene, c: Camera, boat: ShipFrame, o: NonNullable<ShipFrame["officer"]>): void {
  const col = COLORS.boatCourse, g = s.world;
  const pts = o.course.map((p) => worldToScreen(c, p));
  if (o.duty === "leading") {
    let from = worldToScreen(c, boat.pose);
    for (let i = o.leg; i < pts.length; i++) { dashed(g, from, pts[i]!, col, 1.2, 0.8); from = pts[i]!; }
  }
  pts.forEach((p, i) => {
    const passed = i < o.leg || o.duty !== "leading";
    g.circle(p.x, p.y, 4).stroke({ width: 1.5, color: col, alpha: passed ? 0.35 : 0.95 });
    label(s, String(i + 1), p.x + 6, p.y - 12, col, 10);
  });
  if (o.marks) {
    const gate = worldToScreen(c, o.marks.gate), place = worldToScreen(c, o.marks.place);
    dashed(g, gate, place, col, 1.2, o.marks.runIn ? 0.95 : 0.5);
    g.poly([gate.x, gate.y - 5, gate.x + 5, gate.y, gate.x, gate.y + 5, gate.x - 5, gate.y]).stroke({ width: 1.5, color: col, alpha: o.marks.runIn ? 0.4 : 0.95 });
    g.circle(place.x, place.y, 3).stroke({ width: 1.5, color: col });
    label(s, o.marks.runIn ? "running in" : "gate", gate.x + 8, gate.y - 5, col, 10);
  }
}

/**
 * The line of sight from our quarterdeck to a boat's flags: green where the signal midshipman could read
 * a hoist with his glass, red where he could not, with the reason; and the angle her flags make with it.
 */
function drawSight(s: Scene, from: Pt, to: Pt, sight: NonNullable<ShipFrame["sight"]>): void {
  const ok = !sight.why, col = ok ? 0x51cf66 : 0xff6b6b;
  dashed(s.world, from, to, col, 1, ok ? 0.45 : 0.85, 4, 5);
  const mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  const why = sight.why === "edge-on" ? "edge-on" : sight.why === "too-far" ? "too far" : sight.why ?? "";
  const blind = sight.blindFor !== undefined ? `, blind ${Math.round(sight.blindFor)} s` : "";
  label(s, ok ? `flags ${Math.round(sight.angle)}\u00b0` : `${why} (${Math.round(sight.angle)}\u00b0)${blind}`, mid.x + 6, mid.y - 6, col, 10);
}

/** The colours of the signal flags. */
const FLAG_COLORS: Record<string, number> = { red: 0xd62828, white: 0xf4f4f0, blue: 0x2a5caa, yellow: 0xf2c14e, black: 0x15181c };
const FLAG_W = 13, FLAG_H = 9;

/**
 * A vessel's hoists, above her on the screen whichever way she heads: one column a hoist, its flags from
 * the top down, a tag beneath (the number, "ans" for the answering pendant, "recall"). A hoist the hands
 * are still bending on is drawn faint; one that has been answered has a tick by its tag; one the signal
 * midshipman has looked at and cannot read says so in red.
 */
function drawHoists(s: Scene, at: Pt, clear: number, hoists: NonNullable<ShipFrame["hoists"]>): void {
  const g = s.overlay;
  hoists.forEach((h, i) => {
    const alpha = h.bendingOn !== undefined ? 0.35 : 1;
    const x = at.x + 4 + i * (2 * FLAG_W + 8), foot = at.y - clear - 22;
    const top = foot - h.flags.length * (FLAG_H + 2);
    g.moveTo(x, foot + 2).lineTo(x, top - 2).stroke({ width: 1, color: COLORS.hullEdge, alpha: 0.7 });
    h.flags.forEach((f, k) => {
      const y = top + k * (FLAG_H + 2);
      for (const part of flagParts(f, FLAG_W, FLAG_H)) {
        g.poly(part.poly.map((v, j) => (j % 2 === 0 ? x + v : y + v))).fill({ color: FLAG_COLORS[part.color] ?? 0xffffff, alpha });
      }
      g.poly(flagParts({ colors: ["white"], pattern: "plain", pendant: f.pendant }, FLAG_W, FLAG_H)[0]!.poly.map((v, j) => (j % 2 === 0 ? x + v : y + v)))
        .stroke({ width: 0.6, color: 0x0b1620, alpha: alpha * 0.8 });
    });
    const tag = h.kind === "signal" ? h.meaning.split(":")[0]! : h.kind === "answer" ? "ans" : h.kind === "recall" ? "recall" : h.kind === "possess" ? "prize" : h.kind === "private" ? "private" : h.kind === "muddle" ? "muddle" : "?";
    const unread = h.state === "unread";
    label(s, `${tag}${h.answered ? " \u2713" : ""}${unread ? " unread" : ""}`, x, foot + 3, unread ? 0xff6b6b : COLORS.hullEdge, 10);
  });
}

function drawStation(s: Scene, c: Camera, ship: ShipFrame, st: NonNullable<ShipFrame["station"]>, view: View): void {
  const col = COLORS.station;
  if (st.point) {
    const p = worldToScreen(c, st.point);
    dashed(s.world, worldToScreen(c, ship.pose), p, col, 1.2, 0.8);
    s.world.circle(p.x, p.y, 6).stroke({ width: 2, color: col, alpha: st.onStation ? 1 : 0.7 });
    label(s, `station${st.onStation ? " (on)" : ""}`, p.x + 9, p.y + 4, col, 10);
  }
  if (st.estimate) drawEstimate(s, c, st.name, st.estimate, view);
}

/** The reckoning of a vessel (the master's, when an order is about her; otherwise the watch's): a ring where it puts her, and her way as it makes it. */
function drawEstimate(s: Scene, c: Camera, name: string, est: NonNullable<NonNullable<ShipFrame["station"]>["estimate"]>, view: View, whose = "master"): void {
  const col = COLORS.station, e = worldToScreen(c, est);
  s.world.circle(e.x, e.y, 10).stroke({ width: 1.2, color: col, alpha: 0.6 });
  arrow(s.world, e, compassToScreen(est.course, c.rotation), est.speedKn * view.pxPerKnot, col, 1.5, 0.7);
  s.notes.push({ at: e, text: `${whose}: ${name} ${est.speedKn.toFixed(1)} kn`, color: col });
}

/**
 * An opposing captain's mind (the-opposing-captain.md, P6): his dead reckoning of the ship he fights,
 * dashed, three minutes ahead; a ring round her at the range his plan keeps; and beside his own ship
 * his plan, how it goes, and the decision he is thinking over. With her lost in fog, a cross where he
 * searches for her and his line to it.
 */
function drawMind(s: Scene, c: Camera, v: ShipFrame, frame: Frame): void {
  const m = v.mind!;
  const pts = m.reckoning.map((p) => worldToScreen(c, p));
  for (let i = 1; i < pts.length; i++) dashed(s.world, pts[i - 1]!, pts[i]!, COLORS.mind, 1.4, 0.85);
  for (const p of pts.slice(1)) s.world.circle(p.x, p.y, 2.5).fill({ color: COLORS.mind, alpha: 0.85 });
  const her = frame.ships.find((x) => x.id === m.enemy);
  if (her && m.plan?.range) {
    const at = worldToScreen(c, her.pose), r = m.plan.range * c.scale;
    if (r > 4) s.world.circle(at.x, at.y, r).stroke({ width: 1, color: COLORS.mind, alpha: 0.45 });
  }
  const me = worldToScreen(c, v.pose);
  if (m.search) {
    // She is lost to sight: a cross where he guesses she will be, and his course for it.
    const at = worldToScreen(c, m.search);
    dashed(s.world, me, at, COLORS.mind, 1, 0.5);
    s.world.moveTo(at.x - 6, at.y - 6).lineTo(at.x + 6, at.y + 6).moveTo(at.x - 6, at.y + 6).lineTo(at.x + 6, at.y - 6).stroke({ width: 1.5, color: COLORS.mind, alpha: 0.9 });
  }
  const plan = m.search ? `searching for her, ${Math.round((frame.t - m.search.since) / 60)} min` : m.plan ? `${m.plan.kind}${m.plan.status ? ` (${m.plan.status})` : ""}` : m.fighting ? "no plan" : "not fighting";
  const thinking = m.pending ? `; thinking: ${m.pending.why}, due in ${Math.max(0, Math.round(m.pending.due - frame.t))} s` : "";
  label(s, `${v.name}'s captain: ${plan}${thinking}`, me.x + 14, me.y + 14, COLORS.mind, 10);
}

/** The wreck of a fallen mast over her side (the-wreck.md): a heavy brown line in the water along her side, and how long until it is cut away. */
function drawWrecks(s: Scene, c: Camera, v: ShipFrame, frame: Frame): void {
  for (const w of v.wrecks!) {
    const off = w.side === "starboard" ? 1 : w.side === "larboard" ? -1 : 0;
    const beam = 6 * off;
    const a = worldToScreen(c, bodyToWorld(v.pose, w.side === "ahead" ? w.aft : w.aft, beam + 2 * off));
    const b = worldToScreen(c, bodyToWorld(v.pose, w.fore, beam + 2 * off));
    s.world.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 4, color: 0x8d6e4a, alpha: 0.9 });
    label(s, `wreck: the ${w.mast}, clear in ${Math.max(0, Math.round((w.clearAt - frame.t) / 60))} min`, b.x + 6, b.y + 6, 0xd9b26f, 9);
  }
}

/**
 * Tow lines (towing.md): from the tower's stern to the tow's bow, green while easy, amber past half
 * its strength, red past four fifths; dashed while it is being passed. The tension in the label.
 */
function drawTows(s: Scene, c: Camera, frame: Frame): void {
  // Our boats astern, each on her painter from our stern to her bow (T289).
  const ends = (x: ShipFrame, sign: 1 | -1) => { const a = (x.pose.heading * Math.PI) / 180, half = (sign * x.dims.lwl) / 2; return { x: x.pose.x + Math.sin(a) * half, y: x.pose.y + Math.cos(a) * half }; };
  for (const own of frame.ships) for (const b of own.boats ?? []) {
    const boat = b.towed && frame.ships.find((x) => x.id === b.id);
    if (!boat) continue;
    const a = worldToScreen(c, ends(own, -1)), z = worldToScreen(c, ends(boat, 1));
    s.world.moveTo(a.x, a.y).lineTo(z.x, z.y).stroke({ width: 1, color: 0xd9c7a0, alpha: 0.8 });
  }
  for (const t of frame.tows ?? []) {
    const a = worldToScreen(c, t.from), b = worldToScreen(c, t.to), share = t.tension / t.strength;
    const color = t.passing ? 0xadb5bd : share > 0.8 ? 0xff6b6b : share > 0.5 ? 0xffa94d : 0x8ce99a;
    s.world.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: t.passing ? 1 : 2, color, alpha: 0.9 });
    const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    label(s, t.passing ? "tow: passing the hawser" : `tow: ${Math.round(t.tension / 1000)} of ${Math.round(t.strength / 1000)} kN`, m.x + 8, m.y + 8, color, 9);
  }
}

/**
 * Ships that touch and what holds them (B4), at their true places and true size, whatever size the ships are drawn: the outlines of two that touch,
 * a ring where they do; a bowsprit's line from her stem to its end, thick where men could cross by it, with a dot where it comes in over
 * the rail; each hold from end to end, coloured by its strain as the tow line is; and the men at the ropes as small open squares.
 */
function drawClose(s: Scene, c: Camera, frame: Frame): void {
  const k = frame.close;
  if (!k) return;
  const close = new Set([...k.touching.flatMap((t) => [t.a, t.b]), ...k.holds.flatMap((h) => [h.by, h.other])]), touch = new Set(k.touching.flatMap((t) => [t.a, t.b]));
  for (const v of frame.ships) if (close.has(v.id)) {
    const o = hullPolygon(v.dims.lwl, v.dims.beam, v.pose).map((p) => worldToScreen(c, p));
    s.overlay.poly(o).stroke({ width: 1.5, color: touch.has(v.id) ? 0xff8787 : 0x74c0fc, alpha: 0.9 });
  }
  for (const t of k.touching) { const p = worldToScreen(c, t.at); s.overlay.circle(p.x, p.y, 6).stroke({ width: 2, color: 0xff6b6b }); }
  for (const b of k.bowsprits) {
    const a = worldToScreen(c, b.from), z = worldToScreen(c, b.to), e = worldToScreen(c, b.enters);
    s.overlay.moveTo(a.x, a.y).lineTo(z.x, z.y).stroke({ width: b.bridge ? 4 : 2, color: 0xffd43b, alpha: 0.9 });
    s.overlay.circle(e.x, e.y, 3).fill({ color: 0xffd43b });
  }
  k.holds.forEach((h) => {
    const a = worldToScreen(c, h.from), b = worldToScreen(c, h.to), color = HOLD_COLORS[holdState(h)];
    s.overlay.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: h.kind === "lashing" ? 4 : 2, color, alpha: 0.95 });
    for (const p of [a, b]) s.overlay.circle(p.x, p.y, 2.5).fill({ color });
  });
  // Their words in a column to the right of all of it, the hardest strained first; a bowsprit that presses nothing is in the panel only.
  if (c.scale > 1.5) {
    const said = k.holds.filter((h) => h.strain > 0 || h.kind !== "bowsprit").sort((a, b) => b.strain / (b.strength ?? Infinity) - a.strain / (a.strength ?? Infinity));
    const at = k.holds.flatMap((h) => [worldToScreen(c, h.from), worldToScreen(c, h.to)]), x = Math.max(...at.map((p) => p.x)) + 6 * c.scale, y = Math.min(...at.map((p) => p.y));
    said.forEach((h, i) => label(s, holdText(h), x, y + i * 13, HOLD_COLORS[holdState(h)], 10));
  }
  for (const w of k.work) for (const at of w.at) { const p = worldToScreen(c, at); s.overlay.rect(p.x - 4, p.y - 4, 8, 8).stroke({ width: 1.5, color: 0xffffff, alpha: 0.9 }); }
}
const HOLD_COLORS = { easy: 0x8ce99a, hard: 0xffa94d, parting: 0xff6b6b, pressing: 0xadb5bd } as const;

/**
 * Anchors (anchoring.md, A11): the anchor at its point, its cable from her hawse (or stern port) coloured by strain
 * as the tow line is, the faint circle she may swing in, a spring from her quarter, a boat's run to lay one out
 * (dashed), and the buoy of one slipped or cut. The label says the cable, its strain and how it holds.
 */
function drawAnchors(s: Scene, c: Camera, frame: Frame): void {
  for (const v of frame.ships) for (const a of v.anchors ?? []) {
    const share = anchorShare(a);
    const color = !a.bitten && a.where === "down" ? 0xadb5bd : a.dragging ? 0xffa94d : share > 0.8 ? 0xff6b6b : share > 0.5 ? 0xffa94d : 0x8ce99a;
    if (a.at) {
      const p = worldToScreen(c, a.at);
      if (a.radius) s.world.circle(p.x, p.y, a.radius * c.scale).stroke({ width: 1, color: 0x5c7c8a, alpha: 0.45 });
      // The least water in the circle at low water: a small cross where it is, red where she would touch.
      if (a.low) {
        const q = worldToScreen(c, a.low.at), lc = a.low.touches ? 0xff6b6b : 0x74c0fc;
        s.world.moveTo(q.x - 3, q.y - 3).lineTo(q.x + 3, q.y + 3).moveTo(q.x + 3, q.y - 3).lineTo(q.x - 3, q.y + 3).stroke({ width: 1.5, color: lc, alpha: 0.9 });
        label(s, lowWaterText(a.low), q.x + 6, q.y - 12, lc, 9);
      }
      // Dragging: the track it has ploughed along the ground since it last held, from where it lay.
      if (a.dragFrom) { const d = worldToScreen(c, a.dragFrom); dashed(s.world, d, p, 0xffa94d, 1.5, 0.8); s.world.circle(d.x, d.y, 2).fill({ color: 0xffa94d, alpha: 0.8 }); }
      if (a.from) { const f = worldToScreen(c, a.from); s.world.moveTo(f.x, f.y).lineTo(p.x, p.y).stroke({ width: 2, color, alpha: 0.9 }); }
      if (a.spring) { const q = worldToScreen(c, a.spring.from); if (a.spring.rigging) dashed(s.world, q, p, 0xd0bfff, 1, 0.7); else s.world.moveTo(q.x, q.y).lineTo(p.x, p.y).stroke({ width: 1, color: 0xd0bfff, alpha: 0.8 }); }
      s.world.circle(p.x, p.y, 4).stroke({ width: 1.5, color });
      s.world.moveTo(p.x, p.y - 4).lineTo(p.x, p.y + 5).stroke({ width: 1.5, color });
      label(s, anchorText(a), p.x + 8, p.y + 8, color, 9);
    }
    if (a.to) {
      const t = worldToScreen(c, a.to), home = worldToScreen(c, v.pose);
      dashed(s.world, home, t, 0xadb5bd, 1, 0.7);
      s.world.circle(t.x, t.y, 4).stroke({ width: 1, color: 0xadb5bd });
      label(s, anchorText(a), t.x + 8, t.y + 8, 0xadb5bd, 9);
    }
    if (a.buoy) {
      const b = worldToScreen(c, a.buoy);
      s.world.circle(b.x, b.y, 4).fill({ color: 0xff922b, alpha: 0.9 });
      if (!a.at) label(s, anchorText(a), b.x + 8, b.y + 8, 0xff922b, 9);
    }
  }
}

/** The master's reckoning: a dashed track (his guess at the gusts, not the truth), and a ring where it puts her very close aboard something. */
function drawReckoning(s: Scene, c: Camera, r: NonNullable<NonNullable<Frame["officers"]>["reckoning"]>, t: number): void {
  for (let i = 1; i < r.track.length; i += 2) {
    const a = worldToScreen(c, r.track[i - 1]!), b = worldToScreen(c, r.track[i]!);
    s.world.moveTo(a.x, a.y).lineTo(b.x, b.y);
  }
  s.world.stroke({ width: 1.2, color: COLORS.reckoning, alpha: 0.75 });
  if (r.danger) {
    const p = worldToScreen(c, r.danger);
    s.world.circle(p.x, p.y, 9).stroke({ width: 2, color: COLORS.reckoning, alpha: 0.95 });
    const secs = Math.max(0, Math.round(r.danger.t - t));
    label(s, `master: close aboard ${r.danger.name} in ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`, p.x + 12, p.y - 6, COLORS.reckoning, 10);
  }
}

function drawHull(g: Graphics, ship: ShipFrame, P: (bx: number, by: number) => Pt): void {
  const outline = hullOutline(ship.dims.lwl, ship.dims.beam);
  const pts = outline.flatMap(([bx, by]) => { const p = P(bx, by); return [p.x, p.y]; });
  g.poly(pts).fill({ color: COLORS.hull }).stroke({ width: 1.2, color: COLORS.hullEdge });
  // Heel: shade the side she is heeled to.
  const heel = ship.pose.heel;
  if (Math.abs(heel) > 0.5) {
    const half = hullHalf(ship.dims.lwl, ship.dims.beam, heel > 0 ? 1 : -1);
    g.poly(half.flatMap(([bx, by]) => { const p = P(bx, by); return [p.x, p.y]; })).fill({ color: COLORS.lee, alpha: Math.min(0.6, Math.abs(heel) / 25) });
  }
  // Centreline and bowsprit.
  const bow = P(ship.dims.lwl / 2, 0), stern = P(-ship.dims.lwl / 2, 0);
  g.moveTo(bow.x, bow.y).lineTo(stern.x, stern.y).stroke({ width: 0.8, color: COLORS.hullEdge, alpha: 0.4 });
  const sprit = ship.sections.find((x) => x.id === "bowsprit"), boom = ship.sections.find((x) => x.id === "jibboom");
  const reach = !sprit || sprit.lost ? 0 : boom?.lost ? 9 : 16; // a boat has none
  if (reach) { const tip = P(ship.dims.lwl / 2 + reach, 0); g.moveTo(bow.x, bow.y).lineTo(tip.x, tip.y).stroke({ width: 2, color: COLORS.hullEdge }); }
}

function sailColor(ship: ShipFrame, sail: ShipFrame["sails"][number]): { color: number; width: number; alpha: number } {
  if (sail.lost) return { color: COLORS.lost, width: 1.5, alpha: 0.8 };
  if (sail.split) return { color: COLORS.split, width: sail.stage === "furled" ? 1.5 : 2, alpha: 0.9 };
  if (sail.stage === "flying") return { color: COLORS.flying, width: 2.5, alpha: 1 };
  if (sail.stage === "gear") return { color: COLORS.gear, width: 2, alpha: 0.9 };
  if (!sail.set) return { color: COLORS.furled, width: 1.5, alpha: 0.9 };
  const mode = ship.trim[sail.trim].mode;
  if (sail.reef > 0 && mode === "auto") return { color: COLORS.reefed, width: 3, alpha: 1 };
  return { color: COLORS.yard[mode] ?? 0xffffff, width: 3, alpha: 1 };
}

function drawRig(g: Graphics, ship: ShipFrame, P: (bx: number, by: number) => Pt): void {
  const yardLength = (area: number) => Math.sqrt(area) * 1.15;
  const square = ship.sails.filter((x) => x.kind === "square" && !x.studding).sort((a, b) => b.area - a.area);
  for (const sail of square) {
    const mast = ship.masts.find((m) => m.id === sail.mast)!;
    const [a, b] = yardEnds(mast.x, ship.trim[sail.trim].brace, yardLength(sail.area));
    const st = sailColor(ship, sail);
    const pa = P(a[0], a[1]), pb = P(b[0], b[1]);
    g.moveTo(pa.x, pa.y).lineTo(pb.x, pb.y).stroke(st);
  }
  // Studding sails, beyond the yardarms of the largest plain sail on their section; furled ones are not drawn.
  for (const sail of ship.sails.filter((x) => x.studding && (x.set || x.lost))) {
    const yard = square.find((x) => x.section === sail.section);
    if (!yard) continue;
    const mast = ship.masts.find((m) => m.id === sail.mast)!;
    const st = sailColor(ship, sail);
    for (const [a, b] of studdingSailEnds(mast.x, ship.trim[sail.trim].brace, yardLength(yard.area), Math.sqrt(sail.area / 2) * 0.9)) {
      const pa = P(a[0], a[1]), pb = P(b[0], b[1]);
      g.moveTo(pa.x, pa.y).lineTo(pb.x, pb.y).stroke({ ...st, width: st.width - 1 });
    }
  }
  for (const sail of ship.sails.filter((x) => x.kind === "fore-aft")) {
    const { luff, clew } = foreAftSail(sail.ceX, ship.trim[sail.trim].brace, Math.sqrt(sail.area) * 1.1);
    const st = sailColor(ship, sail);
    const pa = P(luff[0], luff[1]), pb = P(clew[0], clew[1]);
    g.moveTo(pa.x, pa.y).lineTo(pb.x, pb.y).stroke({ ...st, width: st.width - 1 });
  }
  for (const m of ship.masts.filter((x) => x.id !== "bowsprit")) {
    const lost = ship.sections.find((x) => x.mast === m.id && x.level === 0)?.lost;
    const p = P(m.x, 0);
    g.circle(p.x, p.y, 3).fill(lost ? COLORS.lost : 0x3b2a18).stroke({ width: 1, color: COLORS.hullEdge });
  }
}

function drawSailForces(g: Graphics, c: Camera, ship: ShipFrame, P: (bx: number, by: number) => Pt, view: View): void {
  for (const sail of ship.sails) {
    if (!sail.force) continue;
    const mast = ship.masts.find((m) => m.id === sail.mast)!;
    const at = P(sail.kind === "square" ? mast.x : sail.ceX, 0);
    const f = Math.hypot(sail.force.x, sail.force.y);
    const aback = sail.force.x < 0;
    arrow(g, at, bodyDir(c, ship.pose.heading, sail.force.x, sail.force.y), forceLength(f, view.forceScale, view.forceGain * 0.35), aback ? 0xff6b6b : 0xc3fae8, 1.2, 0.8);
  }
}

/**
 * Her guns at their ports (gunnery.md, D2): a dot for a gun cast loose, a muzzle out past the side for
 * one run out, a ring for one whose crew is at work, blue for a port awash. Nothing while all are secured.
 */
function drawGuns(g: Graphics, ship: ShipFrame, P: (bx: number, by: number) => Pt): void {
  for (const gun of ship.guns ?? []) {
    if (gun.stage === "secured" && !gun.to && !gun.shifting) continue;
    const side = gun.side === "starboard" ? 1 : -1, y = (ship.dims.beam / 2) * side;
    const color = gun.awash ? COLORS.water : gun.stage === "run-out" ? COLORS.gunOut : COLORS.gunLoose;
    // A chase gun stands at the bow or the stern and points along her (chasers.md).
    const half = ship.dims.lwl / 2, ahead = gun.chase === "bow" ? 1 : -1;
    const at = gun.chase ? { x: ahead * (gun.chase === "bow" ? half - 1 : half - 0.5), y: (gun.chase === "bow" ? 0.8 : 1.2) * side } : { x: gun.x, y };
    const port = P(at.x, at.y);
    if (gun.stage === "run-out") {
      const muzzle = gun.chase ? P(at.x + 1.6 * ahead, at.y) : P(gun.x, y + 1.6 * side);
      g.moveTo(port.x, port.y).lineTo(muzzle.x, muzzle.y).stroke({ width: 2.5, color });
    }
    // A ring while its crew is at work (loading or shifting included); else a dot, filled if loaded, hollow if empty.
    if (gun.to || gun.loading || gun.shifting) g.circle(port.x, port.y, 3).stroke({ width: 1, color });
    else if (gun.loaded) g.circle(port.x, port.y, 1.8).fill({ color });
    else g.circle(port.x, port.y, 1.8).stroke({ width: 1, color });
  }
}

/**
 * Each ball through her in the last seconds (raking-fire.md, R6): its sweep along her deck, a line on
 * her hull from where it came in to where it left or stopped, fading as it ages; deep red for a rake.
 */
function drawSweeps(g: Graphics, ship: ShipFrame, P: (bx: number, by: number) => Pt): void {
  for (const sw of ship.damage?.sweeps ?? []) {
    const a = P(sw.from.x, sw.from.y), b = P(sw.to.x, sw.to.y), alpha = Math.max(0.15, 1 - sw.age / 10);
    const color = sw.raking ? 0xc92a2a : 0xff8787;
    g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: sw.raking ? 2.5 : 1.5, color, alpha });
    g.circle(a.x, a.y, 2).fill({ color, alpha });
  }
}

/**
 * The shot fired in the last seconds (gunnery.md, D4): a line from each muzzle along its line of fire to
 * where its gun captain's table says it grazes, with a ring there, fading as it ages. Red for a gun that
 * reached as laid, amber when the heel left it short, violet when it flew over; faint for blank. Once it
 * has fallen, a thin line joins the ring to where it first fell (fall-of-shot.md): his miss, which he
 * corrects from.
 */
function drawShots(s: Scene, c: Camera, ship: ShipFrame): void {
  for (const shot of ship.shots ?? []) {
    const alpha = Math.max(0.1, 1 - shot.age / 20) * (shot.blank ? 0.5 : 1);
    const color = shot.laid === "short" ? 0xffa94d : shot.laid === "over" ? 0xb197fc : COLORS.gunOut;
    const a = worldToScreen(c, shot), az = (shot.azimuth * Math.PI) / 180;
    const b = worldToScreen(c, { x: shot.x + shot.reach * Math.sin(az), y: shot.y + shot.reach * Math.cos(az) });
    s.overlay.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 1, color, alpha });
    s.overlay.circle(b.x, b.y, 3).stroke({ width: 1, color, alpha });
    if (shot.fell) {
      const f = worldToScreen(c, shot.fell);
      s.overlay.moveTo(b.x, b.y).lineTo(f.x, f.y).stroke({ width: 1, color: 0xffffff, alpha: alpha * 0.6 });
    }
  }
}

/** What a strike struck, by colour: her hull red, a sail amber, a mast yellow. */
/** A strike: red on her hull, amber in a sail, yellow on a mast; at a mark, white through the canvas, red in the cask. */
const STRIKE_COLOR = { hull: 0xff6b6b, sail: 0xffa94d, mast: 0xffd43b, rigging: 0xc0a080, canvas: 0xffffff, cask: 0xff6b6b, parapet: 0xb08d57, gun: 0xff6b6b, men: 0xff8787, deck: 0xff8787 } as const;

/**
 * The shot in flight and where it fell (gunnery.md, D5): each ball a dot with a tail along its path
 * (the last twentieth of a second, drawn ten times long), faint for blank; a graze a small blue ring, a
 * splash where it sank a white ring, a strike a cross coloured by what it struck. All fade over ten seconds.
 */
function drawFlight(s: Scene, c: Camera, frame: Frame): void {
  for (const p of frame.projectiles ?? []) {
    const a = worldToScreen(c, p), b = worldToScreen(c, { x: p.x - p.east * 0.5, y: p.y - p.north * 0.5 });
    const alpha = p.notional ? 0.55 : 1;
    s.overlay.moveTo(b.x, b.y).lineTo(a.x, a.y).stroke({ width: 1, color: 0xffffff, alpha: alpha * 0.5 });
    s.overlay.circle(a.x, a.y, p.pellets > 2 ? 3 : 2).fill({ color: 0xffffff, alpha });
  }
  for (const e of frame.effects ?? []) {
    const a = worldToScreen(c, e), alpha = Math.max(0.1, 1 - e.age / 10);
    if (e.kind === "strike") {
      const color = STRIKE_COLOR[e.part ?? "hull"], r = 4;
      s.overlay.moveTo(a.x - r, a.y - r).lineTo(a.x + r, a.y + r).moveTo(a.x - r, a.y + r).lineTo(a.x + r, a.y - r).stroke({ width: 2, color, alpha });
    } else {
      s.overlay.circle(a.x, a.y, e.kind === "graze" ? 2.5 : 3 + e.age).stroke({ width: 1, color: e.kind === "graze" ? 0x74c0fc : 0xffffff, alpha });
    }
  }
}

function drawRudder(g: Graphics, ship: ShipFrame, P: (bx: number, by: number) => Pt, exaggeration: number): void {
  const len = 5 * Math.max(1, exaggeration);
  const blade = rudderBlade(ship.dims.lwl, ship.rudder.angle * exaggeration, len);
  const cmd = rudderBlade(ship.dims.lwl, ship.rudder.cmd * exaggeration, len);
  const a = P(...blade.pivot), b = P(...blade.tip), cc = P(...cmd.tip);
  g.moveTo(a.x, a.y).lineTo(cc.x, cc.y).stroke({ width: 1, color: COLORS.target, alpha: 0.6 });
  g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 3.5, color: 0xffd43b });
}

function drawIntent(s: Scene, c: Camera, ship: ShipFrame): void {
  const p = worldToScreen(c, ship.pose);
  if (ship.crew.targetHeading !== null) {
    const v = compassToScreen(ship.crew.targetHeading, c.rotation);
    dashed(s.ship, p, { x: p.x + v.x * 180, y: p.y + v.y * 180 }, COLORS.target, 1.5, 0.9);
  }
  const words = [ship.crew.manoeuvre ? `${ship.crew.manoeuvre.kind}: ${ship.crew.manoeuvre.phase}` : null, ship.crew.order].filter(Boolean);
  if (words.length) label(s, words.join(" · "), p.x + 34, p.y + 22, COLORS.target, 12);
}

function drawMotion(s: Scene, c: Camera, frame: Frame, ship: ShipFrame, view: View, halfLengthPx: number): void {
  const p = worldToScreen(c, ship.pose);
  const kn = 1852 / 3600;
  arrow(s.overlay, p, bodyDir(c, ship.pose.heading, ship.motion.u, ship.motion.v), (Math.hypot(ship.motion.u, ship.motion.v) / kn) * view.pxPerKnot, COLORS.water, 2.5);
  arrow(s.overlay, p, compassToScreen(ship.motion.cogDeg, c.rotation), ship.motion.sogKn * view.pxPerKnot, COLORS.ground, 1.5, 0.8);
  // Apparent wind at the deck, blowing toward her from its quarter; and the true wind.
  const aFrom = ship.pose.heading + ship.apparent.awa;
  const aLen = (ship.apparent.aws / kn) * view.pxPerKnot * 0.6;
  const aDir = compassToScreen(aFrom + 180, c.rotation);
  arrow(s.overlay, { x: p.x - aDir.x * (aLen + 18), y: p.y - aDir.y * (aLen + 18) }, aDir, aLen, COLORS.apparent, 2);
  const tDir = compassToScreen(frame.wind.dir + 180, c.rotation);
  const tLen = (frame.wind.speed / kn) * view.pxPerKnot * 0.6;
  const tail = { x: p.x - tDir.x * (tLen + 30), y: p.y - tDir.y * (tLen + 30) };
  arrow(s.overlay, tail, tDir, tLen, COLORS.trueWind, 1.5, 0.7);
  barbs(s.overlay, tail, tDir, frame.wind.speed / kn, COLORS.trueWind);
  // Leeway: the arc from her head to her track through the water.
  const arc = leewayArc(ship.pose.heading, ship.motion.u, ship.motion.v);
  if (arc && Math.abs(arc.to - arc.from) >= 0.5) {
    const r = Math.max(46, halfLengthPx + 16), n = 12, pts: number[] = [];
    for (let i = 0; i <= n; i++) {
      const d = compassToScreen(arc.from + ((arc.to - arc.from) * i) / n, c.rotation);
      pts.push(p.x + d.x * r, p.y + d.y * r);
    }
    s.overlay.moveTo(pts[0]!, pts[1]!);
    for (let i = 2; i < pts.length; i += 2) s.overlay.lineTo(pts[i]!, pts[i + 1]!);
    s.overlay.stroke({ width: 1.5, color: COLORS.water, alpha: 0.9 });
    label(s, `${Math.abs(arc.to - arc.from).toFixed(1)}°`, pts.at(-2)! + 4, pts.at(-1)! - 6, COLORS.water, 10);
  }
  // The current, from her position, at the same knots scale.
  const set = Math.hypot(frame.current.east, frame.current.north);
  if (set > 0.01) {
    const bearing = (Math.atan2(frame.current.east, frame.current.north) * 180) / Math.PI;
    arrow(s.overlay, p, compassToScreen(bearing, c.rotation), (set / kn) * view.pxPerKnot, COLORS.current, 2, 0.9);
  }
}

/** Beaufort-style barbs at the upwind end of a wind arrow (`dir` is the way the wind blows). */
function barbs(g: Graphics, tail: Pt, dir: Pt, knots: number, color: number): void {
  const side = { x: -dir.y, y: dir.x };
  let at = 0;
  for (const b of windBarbs(knots)) {
    const base = { x: tail.x + dir.x * at, y: tail.y + dir.y * at };
    if (b === "pennant") {
      const next = { x: base.x + dir.x * 6, y: base.y + dir.y * 6 };
      g.poly([base.x, base.y, base.x + side.x * 11 - dir.x * 3, base.y + side.y * 11 - dir.y * 3, next.x, next.y]).fill({ color, alpha: 0.8 });
      at += 8;
    } else {
      const len = b === "full" ? 11 : 6;
      g.moveTo(base.x, base.y).lineTo(base.x + side.x * len - dir.x * 4, base.y + side.y * len - dir.y * 4).stroke({ width: 1.5, color, alpha: 0.8 });
      at += 4;
    }
  }
}

function drawForces(g: Graphics, c: Camera, ship: ShipFrame, P: (bx: number, by: number) => Pt, view: View): void {
  const f = ship.forces;
  const L = ship.dims.lwl;
  const ceX = Math.abs(f.sails.y) > 1 ? Math.max(-L / 2, Math.min(L / 2, f.sails.n / f.sails.y)) : 0;
  const at: Record<string, number> = { sails: ceX, windage: 0, resistance: 0, hullLift: ship.motion.u < 0 ? -ship.dims.clrX : ship.dims.clrX, crossflow: 0, inducedDrag: 0 };
  for (const [k, x] of Object.entries(at)) {
    const v = f[k as keyof typeof f];
    const mag = Math.hypot(v.x, v.y);
    if (mag < 1) continue;
    arrow(g, P(x, 0), bodyDir(c, ship.pose.heading, v.x, v.y), forceLength(mag, view.forceScale, view.forceGain), COLORS.forces[k]!, 2.2, 0.9);
  }
  // The rudder's side force, from its yaw moment about midships.
  const ry = f.rudder.n / (-L / 2);
  if (Math.abs(ry) > 1) arrow(g, P(-L / 2, 0), bodyDir(c, ship.pose.heading, 0, ry), forceLength(Math.abs(ry), view.forceScale, view.forceGain), COLORS.forces.rudder!, 2.2);
  // Net yaw moment: an arc at the bow, the way she is being turned.
  const n = f.total.n;
  if (Math.abs(n) > 1000) {
    const bow = P(L / 2 + 4, 0);
    const r = 10 + Math.min(14, Math.log10(Math.abs(n) / 1000 + 1) * 6);
    const start = (compassToScreen(ship.pose.heading - c.rotation - 90, 0));
    const a0 = Math.atan2(start.y, start.x), sweep = Math.sign(n) * 1.6;
    const pts: number[] = [];
    for (let i = 0; i <= 12; i++) { const a = a0 + (sweep * i) / 12; pts.push(bow.x + r * Math.cos(a), bow.y + r * Math.sin(a)); }
    g.poly(pts, false).stroke({ width: 2, color: 0xffffff, alpha: 0.8 });
  }
}

function drawScaleBar(s: Scene, c: Camera, symbol: boolean): void {
  const bar = scaleBar(c.scale, 160);
  const x = 14, y = c.height - 18;
  s.overlay.moveTo(x, y).lineTo(x + bar.px, y).stroke({ width: 2, color: 0xffffff });
  s.overlay.moveTo(x, y - 5).lineTo(x, y + 2).moveTo(x + bar.px, y - 5).lineTo(x + bar.px, y + 2).stroke({ width: 2, color: 0xffffff });
  label(s, `${bar.label}${symbol ? "   ship drawn as a symbol" : "   true scale"}`, x, y - 18, 0xd7e3ea, 11);
}

function drawNorth(s: Scene, c: Camera): void {
  const p = { x: c.width - 28, y: 34 };
  const n = compassToScreen(0, c.rotation);
  arrow(s.overlay, { x: p.x - n.x * 12, y: p.y - n.y * 12 }, n, 24, 0xffffff, 2);
  label(s, "N", p.x + n.x * 18 - 4, p.y + n.y * 18 - 7, 0xffffff, 12);
}
