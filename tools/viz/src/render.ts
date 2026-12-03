/**
 * Draws a god-view frame with PixiJS. Everything is computed in screen space through the pure
 * geometry module, then drawn into one Graphics per layer group, cleared and redrawn each frame.
 */
import { Container, Graphics, Text, type Application } from "pixi.js";
import type { Frame, ShipFrame } from "../../../src/inspect/frame.ts";
import {
  chartGrid, compassToScreen, deadAngle, forceLength, foreAftSail, hullOutline, hullHalf, laneEdges, layLines, leewayArc, rangeBearing, rudderBlade,
  scaleBar, shipDrawScale, shipToScreen, windBarbs, worldToScreen, yardEnds, type Camera, type ForceScale, type Pt, type ScaleMode,
} from "./geometry.ts";
import type { PlacedEvent, TrackPoint } from "./store.ts";

export interface Layers {
  grid: boolean; wind: boolean; track: boolean; events: boolean; nav: boolean; deadAngle: boolean;
  hull: boolean; rig: boolean; sailForces: boolean; rudder: boolean; motion: boolean; forces: boolean; intent: boolean; ghost: boolean;
}

export interface View {
  scaleMode: ScaleMode;
  headingUp: boolean;
  follow: boolean;
  forceScale: ForceScale;
  forceGain: number;
  pxPerKnot: number;
  rudderExaggeration: number;
}

export const COLORS = {
  sea: 0x0b2233, grid: 0x2a5370, chart: 0x4f86a8, chartLabel: 0x8fb3c9, hull: 0xb98b52, hullEdge: 0xf1d3a4, lee: 0x3b2410,
  yard: { auto: 0xffffff, hold: 0x6ee7ff, luff: 0xffd166, aback: 0xff6b6b } as Record<string, number>,
  furled: 0x6f7f8a, reefed: 0x9ecbff, lost: 0xa33c3c,
  water: 0x46c7ff, ground: 0x7ae582, current: 0x38d9a9, apparent: 0xffa94d, trueWind: 0xe8f1f5,
  forces: { sails: 0xffffff, windage: 0xb0b0b0, resistance: 0xff6b6b, hullLift: 0x4dabf7, crossflow: 0x9775fa, inducedDrag: 0xf783ac, rudder: 0xffd43b, yawDamping: 0x868e96 } as Record<string, number>,
  target: 0xffd166, mark: 0xff922b, dead: 0xff6b6b, ghost: 0xc0eb75, ruler: 0xffd166,
};

const SIG_COLOR = [0x6c8a9b, 0x9fd3ff, 0xffd166, 0xff6b6b];

export interface Scene {
  app: Application;
  bg: Graphics;
  world: Graphics;
  ship: Graphics;
  overlay: Graphics;
  labels: Container;
  pool: Text[];
  used: number;
}

export function createScene(app: Application): Scene {
  const bg = new Graphics(), world = new Graphics(), ship = new Graphics(), overlay = new Graphics();
  const labels = new Container();
  app.stage.addChild(bg, world, ship, overlay, labels);
  return { app, bg, world, ship, overlay, labels, pool: [], used: 0 };
}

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
}

export function draw(s: Scene, d: DrawInput): void {
  const { frame, camera: c, layers: L, view } = d;
  s.bg.clear(); s.world.clear(); s.ship.clear(); s.overlay.clear();
  for (const t of s.pool) t.visible = false;
  s.used = 0;
  const ship = frame.ships[0]!;

  // Recordings made before the chart origin was added have no grid.
  if (L.grid && frame.chart?.origin) drawChartGrid(s, c, frame.chart.origin);
  if (L.wind) windGrid(s.bg, c, frame.wind.dir, frame.wind.speed);
  if (L.track) drawTrack(s.world, c, d.track);
  if (L.nav && ship.nav.mark) drawNav(s, c, ship, frame.wind.dir);
  if (L.deadAngle) drawDeadAngle(s.world, c, ship, frame.wind.dir);
  if (L.ghost && d.ghost?.length) drawGhost(s, c, ship, d.ghost, view);
  if (L.events) drawEvents(s.world, c, d.events);

  const ds = shipDrawScale(c.scale, ship.dims.lwl, view.scaleMode);
  const P = (bx: number, by: number) => shipToScreen(c, ship.pose, ds, bx, by);
  if (L.hull) {
    drawHull(s.ship, ship, P);
    if (Math.abs(ship.pose.heel) >= 0.5) {
      // Beside the quarter on the side she heels to, clear of the hull.
      const q = P(-ship.dims.lwl * 0.3, 0), side = P(-ship.dims.lwl * 0.3, Math.sign(ship.pose.heel));
      const ux = side.x - q.x, uy = side.y - q.y, ul = Math.hypot(ux, uy) || 1;
      const off = (ship.dims.beam / 2) * ds + 16;
      const text = `heel ${Math.abs(ship.pose.heel).toFixed(0)}°`;
      const x = q.x + (ux / ul) * off, y = q.y + (uy / ul) * off;
      label(s, text, ux < 0 ? x - text.length * 5.6 : x, y - 6, COLORS.hullEdge, 10);
    }
  }
  if (L.rig) drawRig(s.ship, ship, P);
  if (L.sailForces) drawSailForces(s.ship, c, ship, P, view);
  if (L.rudder) drawRudder(s.ship, ship, P, view.rudderExaggeration);
  if (L.intent) drawIntent(s, c, ship);
  if (L.motion) drawMotion(s, c, frame, ship, view, (ship.dims.lwl / 2) * ds);
  if (L.forces) drawForces(s.overlay, c, ship, P, view);

  drawScaleBar(s, c, ds !== c.scale);
  drawNorth(s, c);
  if (d.ruler) {
    const a = worldToScreen(c, d.ruler.a), b = worldToScreen(c, d.ruler.b);
    s.overlay.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 2, color: COLORS.ruler });
    s.overlay.circle(a.x, a.y, 3).fill(COLORS.ruler);
    label(s, rangeBearing(d.ruler.a, d.ruler.b).label, b.x + 8, b.y - 8, COLORS.ruler, 12);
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
    if (e.significance < 1 && e.type !== "ManoeuvrePhase") continue;
    const p = worldToScreen(c, e);
    const col = SIG_COLOR[e.significance] ?? 0xffffff;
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
  const reach = sprit?.lost ? 0 : boom?.lost ? 9 : 16;
  if (reach) { const tip = P(ship.dims.lwl / 2 + reach, 0); g.moveTo(bow.x, bow.y).lineTo(tip.x, tip.y).stroke({ width: 2, color: COLORS.hullEdge }); }
}

function sailColor(ship: ShipFrame, sail: ShipFrame["sails"][number]): { color: number; width: number; alpha: number } {
  if (sail.lost) return { color: COLORS.lost, width: 1.5, alpha: 0.8 };
  if (!sail.set) return { color: COLORS.furled, width: 1.5, alpha: 0.9 };
  const mode = ship.trim[sail.trim].mode;
  if (sail.reef > 0 && mode === "auto") return { color: COLORS.reefed, width: 3, alpha: 1 };
  return { color: COLORS.yard[mode] ?? 0xffffff, width: 3, alpha: 1 };
}

function drawRig(g: Graphics, ship: ShipFrame, P: (bx: number, by: number) => Pt): void {
  const square = ship.sails.filter((x) => x.kind === "square").sort((a, b) => b.area - a.area);
  for (const sail of square) {
    const mast = ship.masts.find((m) => m.id === sail.mast)!;
    const [a, b] = yardEnds(mast.x, ship.trim[sail.trim].brace, Math.sqrt(sail.area) * 1.15);
    const st = sailColor(ship, sail);
    const pa = P(a[0], a[1]), pb = P(b[0], b[1]);
    g.moveTo(pa.x, pa.y).lineTo(pb.x, pb.y).stroke(st);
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
