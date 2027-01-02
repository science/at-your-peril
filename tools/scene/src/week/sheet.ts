/**
 * The sheet itself (docs/design/the-council.md, C1): the bay from Bréhat to Saint-Cast as the captain's chart prints it, by the drawing of the chart below decks
 * (tools/deck/src/chart-paper.ts), and on it in ink what the chart gives at each place and in pencil what has been learned. Each place has its number where the
 * ship would lie off it, with the master's hours; one she cannot be off today or tomorrow is grey. It is pressed there or at any of its marks.
 * The places that can be chosen are named first, close to their numbers. The names of the shore have what room is left; one that has none is written when the pointer is on its mark.
 */
import type { ChartPlace, WeekChart } from "../../../../src/exercise/week-chart.ts";
import type { Notes } from "../../../../src/exercise/council-notes.ts";
import type { PlanAt } from "../../../../src/cli/plan-flow.ts";
import type { ChartCoast } from "../../../../src/present/chart-coast.ts";
import type { ChartSheet } from "../../../../src/present/chart-frame.ts";
import { ASPECT } from "../lightbox/faces.ts";
import { TALL } from "../lightbox/scrap.ts";
import { blocksFor, lensFor, MOST, type Geometry } from "../lightbox/on-chart.ts";
import { place } from "../../../../src/coast/places.ts";
import { dotBox, fit, labelRoom, leaderEnd, local, placeLabel, toScreen, type LabelBox, type LabelSide, type LatLon } from "../../../deck/src/chart.ts";
import { drawCoast, drawGrid, drawRoseWind, drawScale, INK, PAPER, PENCIL, SERIF, TRACK } from "../../../deck/src/chart-paper.ts";
import { Rose, roseBox, STAR } from "../../../deck/src/rose.ts";
import { captionOf, dayShort, hoursShort, reachShort, soundingsApart, tomorrow, trackNotes } from "./words.ts";

/** Bréhat to Saint-Cast, and north to the offing, with land enough to the west to write on. */
export const BAY: ChartSheet = { south: 48.49, north: 49.12, west: -3.15, east: -2.02 };
/** West of this the land lies to the west of the shore, and the names are written there; elsewhere to the south of it. */
const WEST_SHORE = -2.74;
/** The two capes and the fort stand so close that each has its own side, the same every day. */
const ON_LAND: Readonly<Record<string, LabelSide[]>> = { frehel: ["above-left"], "fort-la-latte": ["right"], "saint-cast": ["below-right"], "cap-erquy": ["above-left"] };
/** And the numbers' names: beside the number, on the side that is clear of the shore's own marks. */
const OFF_IT: Readonly<Record<string, LabelSide[]>> = { "saint-brieuc": ["above-left", "left"], erquy: ["above-left", "left"], frehel: ["above-right", "right", "above-left"], "saint-cast": ["right", "below-right", "above-right"] };
/** How far a name of the shore may stand from its mark, in the rings of `labelRoom`: further off, it is not plain what it is the name of. */
const NEAR = 1;
/** What a line may speak of that has no mark of its own on the sheet, and the mark that it is shown by: the town, by its port. */
const SHOWN_BY: Readonly<Record<string, string>> = { "saint-brieuc": "le-legue" };
/** A place's ring while the officers sit: with no number in it, for what he may say has numbers of its own (the lead, 2027-01-01). */
const RING = 7;
/** How far a point is from a line between two others. */
const fromLine = (p: Px, a: Px, b: Px): number => { const d = { x: b.px - a.px, y: b.py - a.py }, t = Math.max(0, Math.min(1, ((p.px - a.px) * d.x + (p.py - a.py) * d.y) / (d.x * d.x + d.y * d.y || 1))); return Math.hypot(p.px - a.px - t * d.x, p.py - a.py - t * d.y); };
const FAR = "#9b907a", CHOSEN = "#b5651d";
/** The number's circle, and how near a press must be to a place's number or one of its marks (px). */
const CIRCLE = 13, PRESS = 26;
/** A slip of paper with two lines of writing on it. */
function slip(g: CanvasRenderingContext2D, x: number, y: number): void { g.fillStyle = PAPER; g.strokeStyle = PENCIL; g.lineWidth = 1.2; g.beginPath(); g.rect(x, y, 10, 12); g.fill(); g.stroke(); g.beginPath(); for (const d of [4, 7.5]) { g.moveTo(x + 2, y + d); g.lineTo(x + 8, y + d); } g.stroke(); }

type Px = { px: number; py: number };

interface Line { words: string; font: string; colour: string; struck?: string }
/** Lines of words one under another, each with the paper showing round it; `right`: set to end there, for words that stand to the left of what they name. */
function inkLines(g: CanvasRenderingContext2D, lines: readonly Line[], left: number, top: number, size: number, right?: number): void {
  g.save(); g.textAlign = "left"; g.textBaseline = "alphabetic"; g.lineJoin = "round";
  lines.forEach((line, i) => {
    const y = top + size * (i + 1), struck = line.struck, from = struck ? line.words.indexOf(struck) : -1; g.font = line.font;
    const x = right === undefined ? left : right - g.measureText(line.words).width; g.strokeStyle = PAPER; g.lineWidth = 3.5; g.strokeText(line.words, x, y); g.fillStyle = line.colour; g.fillText(line.words, x, y);
    if (struck && from >= 0) { const a = x + g.measureText(line.words.slice(0, from)).width; g.strokeStyle = TRACK; g.lineWidth = 1.6; g.beginPath(); g.moveTo(a - 2, y - 3); g.lineTo(a + g.measureText(struck).width + 2, y - 4); g.stroke(); }
  });
  g.restore();
}

/** What the sheet keeps clear while the officers sit over it (docs/design/the-council.md, "On the chart"): a corner for the face of whoever speaks, with the rose moved to the land at the lower right; and at each place room for its notes. */
export interface Sitting { /** The places that may be asked about now. */ asks: ReadonlySet<string>; /** Those that what he points at in the list is about. */ lit: ReadonlySet<string>; /** Those that have something written at them, in the order in which it was. */ noted: readonly string[]; /** Whoever speaks is sketched on a scrap of paper, which is laid on the chart: what it covers of the sea is covered, and no gap is left for it. */ scrap?: boolean }
/** The size of a line of the notes, and the room that is kept for a place's: so many lines of it, and so wide; larger on a large sheet, where the words beside it are larger too. */
const noteSize = (wide: number) => { const k = wide > 1000 ? 1.2 : 1; return { line: Math.round(14 * k), font: `italic ${12.5 * k}px ${SERIF}`, w: Math.round(176 * k), h: MOST * Math.round(14 * k) + 3 }; };

export class Sheet {
  coast: ChartCoast | null = null;
  /** What was written, and where (for the page's own test): no two may lie on one another. */
  labels: { words: string; box: LabelBox }[] = [];
  /** What there was no room for, and where: written while the pointer is on it. */
  leftOut: { words: string; at: Px; draw: () => void }[] = [];
  private under: Px | null = null;
  private chart: WeekChart | null = null;
  private chosen: string | null = null;
  /** In a week by hours, the plan: its line is pencilled on the chart, and the hours at each place are from the end of it. */
  private plan: PlanAt | null = null;
  /** What the officers said of each place: one that they spoke of has a slip of paper pinned to it (T309). */
  private notes: Notes | null = null;
  /** The officers sit over it: how it stands with them, and where everything on it lies, for what is laid over it (lightbox/bay.ts). */
  sitting: Sitting | null = null;
  geometry: Geometry | null = null;
  hand = noteSize(0);
  /** What the room for the notes was last found for. */
  private laidOut = "";
  /** And where the glass lies for each thing that may be spoken of. */
  private lies: { px: number; py: number; r: number; place: string }[] = [];
  /** Room for each place's notes, for the face in its corner, and where the rose is. */
  blocks: Record<string, LabelBox> = {}; face: LabelBox | null = null; roseAt: LabelBox | null = null;
  /** And where the ship is drawn. */
  shipBox: LabelBox | null = null;
  get width(): number { return this.canvas.clientWidth; }
  get height(): number { return this.canvas.clientHeight; }
  get edges(): LabelBox { return this.within; }
  /** The place that is pressed at a point of it. */
  at(p: Px): string | undefined { const d = (h: Px) => Math.hypot(h.px - p.px, h.py - p.py); return this.hot.filter((h) => d(h.at) <= PRESS).sort((a, b) => d(a.at) - d(b.at))[0]?.id ?? Object.entries(this.blocks).find(([, b]) => p.px > b.x0 && p.px < b.x1 && p.py > b.y0 && p.py < b.y1)?.[0]; }
  /** The sheet's own edges, which nothing written runs over. */
  private within: LabelBox = { x0: 0, y0: 0, x1: 0, y1: 0 };
  /** What is drawn over the coast, in its order, once everything has its place. */
  private later: (() => void)[] = [];
  private hot: { id: string; at: Px }[] = [];
  /** Where the name of each of the shore's marks is written. */
  private named: Record<string, LabelBox> = {};

  constructor(private readonly canvas: HTMLCanvasElement, press: (id: string) => void, private readonly rose = new Rose()) {
    const near = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect(), d = (h: Px) => Math.hypot(h.px - (e.clientX - r.left), h.py - (e.clientY - r.top));
      return this.hot.filter((h) => d(h.at) <= PRESS).sort((a, b) => d(a.at) - d(b.at))[0]?.id;
    };
    canvas.addEventListener("pointermove", (e) => { canvas.style.cursor = near(e) ? "pointer" : "default"; this.point({ px: e.clientX - canvas.getBoundingClientRect().left, py: e.clientY - canvas.getBoundingClientRect().top }); });
    canvas.addEventListener("pointerleave", () => this.point(null));
    canvas.addEventListener("click", (e) => { const id = near(e as PointerEvent); if (id) press(id); });
  }

  /** The pointer moved: the sheet is drawn again if it came upon something that is not named, or left it. */
  private point(p: Px | null): void {
    const was = this.pointed(this.under)?.words, now = this.pointed(p)?.words;
    this.under = p; if (was !== now) this.draw();
  }
  private pointed(p: Px | null) {
    const far = (o: { at: Px }) => Math.hypot(o.at.px - p!.px, o.at.py - p!.py);
    return p ? this.leftOut.filter((o) => far(o) <= PRESS / 2).sort((a, b) => far(a) - far(b))[0] : undefined;
  }

  /** Where a place's number is drawn (the page's own test). */
  numberAt(id: string): Px | undefined { return this.hot.find((h) => h.id === id)?.at; }

  show(chart: WeekChart | null, chosen: string | null, plan: PlanAt | null = null, notes: Notes | null = null): void {
    // She may be between one place and the next, and is drawn where she is.
    const moved = !!plan && !!chart && (plan.line.ship.lat !== chart.ship.at.lat || plan.line.ship.lon !== chart.ship.at.lon);
    this.chart = chart && plan ? { ...chart, ship: { at: plan.line.ship, station: moved ? "offing" : chart.ship.station, words: moved ? "here" : chart.ship.words } } : chart; this.plan = plan; this.chosen = chosen; this.notes = notes; this.draw();
  }

  draw(): void {
    this.paint(this.canvas, this.canvas.clientWidth, this.canvas.clientHeight, globalThis.devicePixelRatio || 1);
  }
  /** The same sheet on another canvas, `scale` pixels to each of the page's: for what is seen of it through a glass. */
  drawOn(c: HTMLCanvasElement, scale: number): void { this.paint(c, this.canvas.clientWidth, this.canvas.clientHeight, scale); }
  private paint(c: HTMLCanvasElement, w: number, h: number, scale: number): void {
    const g = c.getContext("2d")!; c.width = Math.round(w * scale); c.height = Math.round(h * scale); g.setTransform(scale, 0, 0, scale, 0, 0);
    g.fillStyle = PAPER; g.fillRect(0, 0, w, h);
    this.hot = []; this.labels = []; this.later = []; this.leftOut = []; this.named = {};
    const chart = this.chart;
    if (!chart) return;
    const v = fit(BAY, w, h, 22), at = (p: LatLon): Px => toScreen(v, w, h, local(BAY, p)), sw = at({ lat: BAY.south, lon: BAY.west }), ne = at({ lat: BAY.north, lon: BAY.east });
    drawGrid(g, BAY, v, h, at, this.coast?.graticule ?? { dLat: 0, dLon: 0 });
    g.save(); g.beginPath(); g.rect(sw.px, ne.py, ne.px - sw.px, sw.py - ne.py); g.clip();
    this.within = { x0: sw.px + 42, y0: ne.py + 4, x1: ne.px - 4, y1: sw.py - 16 };
    // The rose in its corner, the wind's words under it, and nothing written over either.
    const wide = ne.px - sw.px, sits = this.sitting, r = sits ? Math.max(40, Math.min(60, Math.round(wide * 0.055))) : Math.max(50, Math.min(72, Math.round(wide * 0.07))), rose = { x: ne.px - r - 14, y: sits ? sw.py - r - 30 : ne.py + Math.ceil(r * 1.29) + 8 };
    const windWords = `Wind ${chart.wind.words}`, windFont = `italic 12px ${SERIF}`; g.font = windFont;
    const fw = Math.max(190, Math.min(300, Math.round(wide * 0.27)));
    // In the upper corner, whoever speaks; a scrap of paper is larger than the man on it, and lies a little over the chart's own border.
    const sc = Math.round(fw * 1.12); this.face = !sits ? null : sits.scrap ? { x0: ne.px + 6 - sc, y0: ne.py - 10, x1: ne.px + 6, y1: ne.py - 10 + Math.round(sc * TALL) } : { x0: ne.px - fw - 6, y0: ne.py + 5, x1: ne.px - 6, y1: ne.py + 5 + Math.round(fw / ASPECT) };
    const corner: LabelBox[] = this.face ? [sits!.scrap ? { x0: this.face.x0 - 9, y0: this.face.y0, x1: ne.px, y1: this.face.y1 + 9 } : { ...this.face, x1: ne.px }] : []; this.roseAt = { ...roseBox(rose.x, rose.y, r), y1: rose.y + r + 24 };
    // Every dot, number and the ship first, so that nothing is written over them.
    this.shipBox = dotBox(shipAt(chart, at), 13);
    const placed: LabelBox[] = [...chart.places.flatMap((p) => p.marks.map((m) => dotBox(at(m.at)))), ...chart.places.map((p) => dotBox(at(p.off), (this.sitting ? RING + 4 : CIRCLE) + 1)), dotBox(at(chart.cove.at)), this.shipBox,
      { x0: sw.px, y0: ne.py, x1: sw.px + 270, y1: ne.py + 104 }, ...(sits ? [{ x0: ne.px - 2 * r - 18, y0: this.roseAt.y0 - 3, x1: ne.px, y1: sw.py }, { x0: ne.px - 12 - g.measureText(windWords).width, y0: rose.y + r + 7, x1: ne.px, y1: sw.py }] : [{ x0: ne.px - Math.max(200, 2 * r + 16), y0: ne.py, x1: ne.px, y1: rose.y + r + 28 }]), ...corner]; // the title and the rose
    // The places that he may choose are named first, then the cove and the ship; what the shore has besides takes the room that is left.
    for (const p of chart.places) this.number(g, p, at(p.off), placed);
    this.cove(g, chart, at(chart.cove.at), placed);
    this.write(g, `She lies ${chart.ship.words}`, shipAt(chart, at), placed, { font: `italic 13px ${SERIF}`, colour: TRACK, off: 8, near: 2 });
    for (const p of chart.places) for (const m of p.marks) this.mark(g, p, m, at(m.at), placed);
    this.track(g, chart, at, placed);
    if (this.plan) this.pencil(g, this.plan, chart, at, placed);
    this.later.push(() => drawShip(g, shipAt(chart, at)));
    // Room for what is written at each place, found when the first word of it is, for there is not room near them all: what was there before stays where it is. It is kept, for the sheet is drawn again for whatever he points at.
    const led: [Px, Px][] = [];
    if (!sits) { this.blocks = {}; this.geometry = null; } else {
      const rings = Object.fromEntries(chart.places.map((p) => [p.id, at(p.off)])), key = [w, h, chart.ship.at.lat, chart.ship.at.lon, ...this.labels.map((l) => `${l.words}${Math.round(l.box.x0)},${Math.round(l.box.y0)}`), this.coast?.shore.length].join("|");
      if (key !== this.laidOut) this.blocks = {};
      const fresh = Object.fromEntries(sits.noted.filter((id) => rings[id] && !this.blocks[id]).map((id) => [id, rings[id]!]));
      if (key !== this.laidOut || Object.keys(fresh).length) {
        const geo: Geometry = this.geometry = { size: { w, h }, r: Math.max(56, Math.min(88, Math.round(wide * 0.084))), ring: RING + 4, rest: { px: sw.px + 78, py: sw.py - 92 }, numbers: rings, names: this.named,
          spots: { ...Object.fromEntries(chart.places.flatMap((p) => p.marks.map((m) => [m.id, at(m.at)]))), cove: at(chart.cove.at) } };
        for (const [id, by] of Object.entries(SHOWN_BY)) if (geo.spots[by]) { (geo.spots as Record<string, Px>)[id] = geo.spots[by]!; if (this.named[by]) this.named[id] = this.named[by]!; }
        const shore = Array.from({ length: (this.coast?.shore.length ?? 0) / 2 }, (_, i) => at({ lat: this.coast!.shore[2 * i]!, lon: this.coast!.shore[2 * i + 1]! })).filter((p) => p.px > sw.px && p.px < ne.px && p.py > ne.py && p.py < sw.py);
        // Where the glass will lie when a place is spoken of its own notes are to be read beside it, and another's if they can be.
        const room = (this.hand = noteSize(wide)); if (key !== this.laidOut) this.lies = chart.places.flatMap((p) => [{ place: p.id }, ...p.marks.map((m) => m.id).map((spot) => ({ place: p.id, spot }))].flatMap((on) => { const l = lensFor(on, geo); return l ? [{ ...l, r: l.r * 1.12, place: p.id }] : []; }));
        const find = (of: Record<string, Px>, there: readonly LabelBox[]) => blocksFor(of, { w: room.w, h: room.h, placed: [...placed, ...there], within: { x0: sw.px + 46, y0: ne.py + 6, x1: ne.px - 6, y1: sw.py - 6 }, shore, lenses: (id) => this.lies.map((l) => ({ ...l, cost: l.place === id ? 170 : 8 })) }), found = find(fresh, Object.values(this.blocks));
        // If what is there leaves no room for it, and only then, they are all moved up for it.
        this.blocks = Object.keys(found).length === Object.keys(fresh).length ? { ...this.blocks, ...found } : find(Object.fromEntries(sits.noted.flatMap((id) => (rings[id] ? [[id, rings[id]!]] : []))), []); this.laidOut = key;
      }
      // The line from each to its ring has the soundings out of its way too, whether there is one note or five.
      for (const [id, b] of Object.entries(this.blocks)) { placed.push(b); for (const box of [b, b.y1 <= rings[id]!.py ? { ...b, y0: b.y1 - this.hand.line } : { ...b, y1: b.y0 + this.hand.line }]) led.push([rings[id]!, leaderEnd(rings[id]!, box)]); }
    }
    // The coast under it all, without the soundings that words would lie over.
    if (this.coast) {
      const clear = this.coast.soundings.filter((s) => { const p = at(s); return !led.some(([a, b]) => fromLine(p, a, b) < 13) && !placed.some((b) => !(sits?.scrap && b === corner[0]) && p.px > b.x0 - 8 && p.px < b.x1 + 8 && p.py > b.y0 - 6 && p.py < b.y1 + 6); });
      drawCoast(g, { ...this.coast, soundings: soundingsApart(clear, clear.map(at)), rocks: this.coast.rocks.filter((r) => !r.dries || v.pxPerMile > 60) }, at);
    }
    for (const ink of this.later) ink();
    this.pointed(this.under)?.draw();
    g.restore();
    this.rose.draw(g, rose.x, rose.y, r); drawRoseWind(g, rose.x, rose.y, r * STAR, chart.wind);
    g.fillStyle = PENCIL; g.font = windFont; g.textAlign = "right"; g.fillText(windWords, sits ? ne.px - 8 : ne.px - 10, rose.y + r + 20);
    g.fillStyle = INK; g.textAlign = "left"; g.font = `italic 22px ${SERIF}`; g.fillText("The Bay of Saint-Brieuc", sw.px + 46, ne.py + 34);
    g.font = `italic 12px ${SERIF}`; const ends = !!this.plan?.legs.length; g.fillText(`The hours are the master's, from where`, sw.px + 46, ne.py + 52); g.fillText(`${ends ? "the plan ends" : "she lies"}, in ${this.plan ? "today" : "this morning"}'s wind.`, sw.px + 46, ne.py + 66);
    drawScale(g, v.pxPerMile, sw.px + 46, ne.py + 92);
  }

  /**
   * Words beside a point, clear of all that is written already, with a thin line to it if they had to go far. `near`: no further off than so many rings, and with no room there they are left out, the lines under them first.
   * `own`: the point's own circle, which the words may stand close beside.
   */
  private write(g: CanvasRenderingContext2D, words: string, at: Px, placed: LabelBox[], o: { font: string; colour: string; off?: number; first?: LabelSide[]; near?: number; own?: LabelBox; under?: Line[] }): void {
    const all: Line[] = [{ words, font: o.font, colour: o.colour }, ...(o.under ?? [])], size = 13, off = o.off ?? 0, others = o.own ? placed.filter((b) => b.x0 !== o.own!.x0 || b.y0 !== o.own!.y0) : placed;
    const width = (lines: Line[]) => Math.max(...lines.map((l) => { g.font = l.font; return g.measureText(l.words).width; })) + off;
    const how = { ...(o.first ? { first: o.first } : {}), within: this.within };
    let lines = all, l = labelRoom(at, width(lines), size * lines.length, others, { ...how, ...(o.near === undefined ? {} : { rings: o.near }) });
    if (!l && o.near !== undefined && all.length > 1) { lines = all.slice(0, 1); l = labelRoom(at, width(lines), size, others, { ...how, rings: o.near }); }
    if (!l && o.near !== undefined) { this.leftOut.push({ words, at, draw: () => this.slip(g, all, at, width(all) - off) }); return; }
    l ??= placeLabel(at, width(lines), size * lines.length, others, how);
    placed.push(l.box); this.labels.push({ words: lines.map((x) => x.words).join(" / "), box: l.box });
    const { leader, box, y } = l, x = l.x + (l.x > at.px ? off : 0);
    this.later.push(() => {
      if (leader) { const e = leaderEnd(at, box); g.save(); g.strokeStyle = o.colour; g.lineWidth = 0.7; g.beginPath(); g.moveTo(at.px, at.py); g.lineTo(e.px, e.py); g.stroke(); g.restore(); }
      inkLines(g, lines, x, y - size * lines.length, size, box.x1 <= at.px ? box.x1 - off : undefined);
    });
    // The name alone was written: what stands under it is to be had as well.
    if (lines.length < all.length) this.leftOut.push({ words: all[1]!.words, at, draw: () => this.slip(g, all, at, width(all) - off) });
  }

  /** What is not written, on a slip of its own over the chart. */
  private slip(g: CanvasRenderingContext2D, lines: Line[], at: Px, width: number): void {
    const h = 13 * lines.length + 10, x = Math.min(at.px + 12, this.within.x1 - width - 14), y = Math.max(at.py - h - 8, this.within.y0);
    g.save(); g.fillStyle = PAPER; g.strokeStyle = INK; g.lineWidth = 1; g.fillRect(x, y, width + 14, h); g.strokeRect(x, y, width + 14, h); g.restore();
    inkLines(g, lines, x + 7, y + 2, 13);
  }

  /** The place's number off the shore, its name and the hours to it. */
  private number(g: CanvasRenderingContext2D, p: ChartPlace, at: Px, placed: LabelBox[]): void {
    const ring = this.sitting ? RING : CIRCLE, away = this.plan?.places[p.id], colour = away || p.reach || tomorrow(p) ? INK : FAR, chosen = p.id === this.chosen || !!this.sitting?.lit.has(p.id), asks = !!this.sitting?.asks.has(p.id);
    this.hot.push({ id: p.id, at });
    this.later.push(() => {
      g.save();
      g.beginPath(); g.arc(at.px, at.py, ring, 0, 2 * Math.PI); g.fillStyle = chosen ? CHOSEN : PAPER; g.fill(); g.strokeStyle = chosen ? CHOSEN : colour; g.lineWidth = 1.6; g.stroke();
      if (asks && !chosen) { g.strokeStyle = CHOSEN; g.lineWidth = 1.4; g.beginPath(); g.arc(at.px, at.py, ring + 3.5, 0, 2 * Math.PI); g.stroke(); }
      g.fillStyle = chosen ? PAPER : colour; g.font = `bold 15px ${SERIF}`; g.textAlign = "center"; g.textBaseline = "middle"; if (!this.sitting) g.fillText(String(p.n), at.px, at.py + 1);
      if (this.notes?.places[p.id]) slip(g, at.px - 5, at.py - CIRCLE - 14);
      g.restore();
    });
    const n = this.labels.length, news = p.known.filter((f) => f.from !== "chart" && f.from !== "seen").at(-1);
    this.write(g, p.name.toUpperCase(), at, placed, { font: `bold 13px ${SERIF}`, colour, off: 8, own: dotBox(at, ring + 1), ...(OFF_IT[p.id] ? { first: OFF_IT[p.id]! } : {}), under: [
      { words: away ? hoursShort(away.hours).replace("she is here", this.plan!.legs.length ? "there already" : "she is here") : reachShort(p), font: `italic 12px ${SERIF}`, colour },
      ...(news ? [{ words: `soldiers, by a fisherman, ${dayShort(news.date!)}`, font: `italic 11px ${SERIF}`, colour: PENCIL }] : []),
    ] });
    if (this.labels.length > n) this.named[`the place ${p.id}`] = this.labels[n]!.box;
  }

  /** What the chart prints at a spot, its name and what is there; and in pencil what was seen in it, and when. */
  private mark(g: CanvasRenderingContext2D, p: ChartPlace, m: ChartPlace["marks"][number], at: Px, placed: LabelBox[]): void {
    this.hot.push({ id: p.id, at });
    this.later.push(() => {
      g.save(); g.fillStyle = INK; g.beginPath();
      if (m.battery) g.rect(at.px - 4, at.py - 4, 8, 8); else g.arc(at.px, at.py, 3.5, 0, 2 * Math.PI);
      g.fill();
      if (m.destroyed) { g.strokeStyle = TRACK; g.lineWidth = 2; g.beginPath(); g.moveTo(at.px - 8, at.py + 8); g.lineTo(at.px + 8, at.py - 8); g.stroke(); }
      g.restore();
    });
    const n = this.labels.length;
    this.write(g, m.name.replace(/^the /, ""), at, placed, { font: `italic 13px ${SERIF}`, colour: INK, near: NEAR, own: dotBox(at), first: ON_LAND[m.id] ?? (m.at.lon < WEST_SHORE ? ["above-left", "below-left"] : ["below-right", "below-left"]), under: [
      { words: captionOf(m), font: `11px ${SERIF}`, colour: INK, ...(m.destroyed ? { struck: "battery" } : {}) },
      ...(m.seen ? [{ words: `${m.seen.words}, ${dayShort(m.seen.date)}`, font: `italic 11px ${SERIF}`, colour: PENCIL }] : []),
    ] });
    if (this.labels.length > n) this.named[m.id] = this.labels[n]!.box;
  }

  private cove(g: CanvasRenderingContext2D, chart: WeekChart, at: Px, placed: LabelBox[]): void {
    this.later.push(() => {
      g.save(); g.strokeStyle = TRACK; g.lineWidth = 2; g.beginPath();
      g.moveTo(at.px - 5, at.py - 5); g.lineTo(at.px + 5, at.py + 5); g.moveTo(at.px - 5, at.py + 5); g.lineTo(at.px + 5, at.py - 5); g.stroke(); g.restore();
    });
    const n = this.labels.length;
    this.write(g, "The cove", at, placed, { font: `italic bold 13px ${SERIF}`, colour: TRACK, first: ["below-left"], under: [{ words: chart.cove.pickup.replace(/^the /, ""), font: `italic 11px ${SERIF}`, colour: TRACK }] });
    // Its name, without the night that is written under it, which is longer.
    const b = this.labels.length > n ? this.labels[n]!.box : undefined; if (b) this.named.cove = { ...b, ...(b.x0 > at.px ? { x1: Math.min(b.x1, b.x0 + 62) } : { x0: Math.max(b.x0, b.x1 - 62) }), y1: Math.min(b.y1, b.y0 + 16) };
  }

  /** The plan pencilled on the chart: a line from where she is to each place in its order, with the number of the leg on it; broken, where it is reckoned by a wind that may have changed by then; and dotted, the way back to the cove. */
  private pencil(g: CanvasRenderingContext2D, plan: PlanAt, chart: WeekChart, at: (p: LatLon) => Px, placed: LabelBox[]): void {
    let from = shipAt(chart, at); const legs: { a: Px; b: Px; n?: number; dash: number[] }[] = [];
    for (const t of plan.line.to) { const b = at(t.at); if (Math.hypot(b.px - from.px, b.py - from.py) > 40) legs.push({ a: from, b, n: t.n, dash: t.guessed ? [9, 5] : [] }); from = b; }
    if (plan.legs.length && plan.line.home) legs.push({ a: from, b: at(plan.line.home), dash: [2, 5] });
    const tags = legs.flatMap((l) => { if (!l.n) return []; for (const k of [0.5, 0.38, 0.62, 0.28, 0.72]) { const p = { px: l.a.px + (l.b.px - l.a.px) * k, py: l.a.py + (l.b.py - l.a.py) * k }, box = dotBox(p, 10); if (k === 0.72 || !placed.some((b) => box.x0 < b.x1 && box.x1 > b.x0 && box.y0 < b.y1 && box.y1 > b.y0)) { placed.push(box); return [{ p, n: l.n }]; } } return []; });
    this.later.unshift(() => {
      g.save(); g.strokeStyle = PENCIL; g.lineWidth = 2;
      for (const { a, b, dash } of legs) { const d = Math.hypot(b.px - a.px, b.py - a.py), u = { x: (b.px - a.px) / d, y: (b.py - a.py) / d }, end = { px: b.px - u.x * (CIRCLE + 3), py: b.py - u.y * (CIRCLE + 3) }; if (d < CIRCLE * 2) continue; g.setLineDash(dash); g.beginPath(); g.moveTo(a.px, a.py); g.lineTo(end.px, end.py); g.stroke(); g.setLineDash([]); g.beginPath(); g.moveTo(end.px - u.x * 9 - u.y * 5, end.py - u.y * 9 + u.x * 5); g.lineTo(end.px, end.py); g.lineTo(end.px - u.x * 9 + u.y * 5, end.py - u.y * 9 - u.x * 5); g.stroke(); }
      g.restore();
    });
    for (const t of tags) this.later.push(() => { g.save(); g.fillStyle = PAPER; g.strokeStyle = PENCIL; g.lineWidth = 1; g.fillRect(t.p.px - 8, t.p.py - 9, 16, 17); g.strokeRect(t.p.px - 8, t.p.py - 9, 16, 17); g.fillStyle = PENCIL; g.font = `bold 13px ${SERIF}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(t.n), t.p.px, t.p.py + 0.5); g.restore(); });
  }

  /** Where she has lain each night, joined by a line, with the days. */
  private track(g: CanvasRenderingContext2D, chart: WeekChart, at: (p: LatLon) => Px, placed: LabelBox[]): void {
    if (!chart.track.length) return;
    // Under the numbers, so first of all that is drawn over the coast.
    this.later.unshift(() => {
      g.save(); g.strokeStyle = TRACK; g.lineWidth = 1.4; g.setLineDash([6, 5]); g.beginPath();
      [chart.offing, ...chart.track.map((t) => t.at)].forEach((p, i) => { const s = at(p); if (i) g.lineTo(s.px, s.py); else g.moveTo(s.px, s.py); });
      g.stroke(); g.restore();
    });
    for (const t of trackNotes(chart.track)) this.write(g, t.words, at(t.at), placed, { font: `italic 11px ${SERIF}`, colour: TRACK, off: 8, near: 2 });
  }
}

/** She is drawn beside the number of the place she lies off, to seaward of it. */
function shipAt(chart: WeekChart, at: (p: LatLon) => Px): Px { const p = at(chart.ship.at); return chart.ship.station === "offing" ? p : { px: p.px, py: p.py - 30 }; }

/** A small ship under sail, in her track's red. */
function drawShip(g: CanvasRenderingContext2D, at: Px): void {
  g.save(); g.translate(at.px, at.py); g.strokeStyle = TRACK; g.fillStyle = TRACK; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(-11, 4); g.lineTo(11, 4); g.lineTo(8, 9); g.lineTo(-8, 9); g.closePath(); g.fill();
  for (const x of [-4.5, 3.5]) { g.beginPath(); g.moveTo(x, 4); g.lineTo(x, -11); g.stroke(); for (const [y, w] of [[-2, 4], [-7, 3]] as const) g.fillRect(x - w, y - 2, 2 * w, 4); }
  g.beginPath(); g.moveTo(8, 3); g.lineTo(14, 0); g.stroke();
  g.restore();
}
