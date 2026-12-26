/**
 * The chart page (docs/design/the-chart-table.md, model 7): the chart frame drawn on paper, shown
 * while the captain is below. Ink for what is printed (the buoys, the grid, the rose, the scale and
 * the trial's course); pencil for what the ship has plotted, each mark with the time written beside
 * it. Drag to pan, the wheel to zoom. The orders and how they stand are an HTML list beside it.
 *
 * The tools (CT8): the rule (drag, or shift-drag, to lay off a leg; the readout gives its bearing
 * and distance; a leg from her plotted position fills the order line with its order), the eraser
 * (click a pencil mark to rub it out, by a command kept in the log; or one of the page's own legs),
 * and "rub out older than…", which sends the eraser's command.
 */
import { withinWords } from "../../../src/core/words.ts";
import { pencilName } from "./words.ts";
import type { ChartFrame, ChartPencil } from "../../../src/present/chart-frame.ts";
import type { ChartCoast } from "../../../src/present/chart-coast.ts";
import { windArrow } from "./wind.ts";
import { doubtCircle, pressAction, rosePanel, alongBearing, carryView, foldTimes, positionOrder, placeLabel, dotBox, leaderEnd, type LabelBox, castFigure, castsWritten, struckSoundings, notesWritten, trackLegs, fit, printedLines, fromLocal, fromScreen, gridLines, gridStep, hit, latLabel, nearest, legOf, legOrder, local, lonLabel, panBy, readout, regionMiles, scaleBar, toScreen, zoomAt, type ChartView, type LatLon } from "./chart.ts";

/**
 * Her own track and positions are laid down in red ink, heavier than the pencil, as ships' tracks were on the period's
 * charts, so they stand apart from the vessels and bearings pencilled in grey (the user's UAT, 2026-12-18).
 */
const TRACK = "#b02a1e";
/** How far below her cross a position's time is written (px): its baseline 14 px down, as before the times were folded. */
const TIME_DROP = 20;
/** The captain's own ink for his soundings (T103): iron-gall brown, apart from the engraver's black. */
const OWN_INK = "#6b3410";
const PAPER = "#efe4c4", INK = "#2b2118", PENCIL = "#4f4c47", GRID = "rgba(60, 85, 110, 0.32)", WARN = "#8a2b1a";
const SERIF = "Georgia, 'Times New Roman', serif";
/** The orders panel's width and margin (style.css): the sheet is fitted clear of it. */
const ORDERS_WIDTH = 370;
/** A vessel's region of doubt is drawn once she has gone unseen this long (s). */
const REGION_AFTER = 120;

const STATE_MARK: Record<string, string> = { "not begun": "○", "in hand": "◐", done: "✓", failed: "✗", standing: "•" };
const SECTION_TITLE: Record<string, string> = { board: "The Port Admiral's exercises", convoy: "The convoy", aims: "Your aims" };

export type ChartTool = "move" | "rule" | "eraser" | "fix";

/** What the page needs from the deck page: to send a command, and to put a line in the order line. */
export interface ChartHooks { send(line: string): void; fill(line: string): void }

/** A box on the canvas (px): the words written beside a mark. */
interface Box { x0: number; y0: number; x1: number; y1: number }
/** Something the eraser can take: near its point, any line drawn from it (`segs`), or the words beside it (`box`). */
interface Target { kind: "pencil" | "leg"; id: string; px: number; py: number; box?: Box; segs?: [number, number, number, number][] }
/** Where a mark's lines and words were drawn, by its id. */
type Drawn = Map<string, { box?: Box; segs: [number, number, number, number][] }>;
/** The eraser takes the nearest pencil within this of the pointer, in screen pixels at any zoom (the user's UAT). */
const ERASER_MARGIN = 12;
/** The item the eraser would take, drawn over in blue chalk. */
const HOVER = "rgba(30, 110, 210, 0.85)";

export class ChartPage {
  chart: ChartFrame | null = null;
  /** The coast as the chart prints it (the-coast.md, CS9), sent once for each world on a coast. */
  coast: ChartCoast | null = null;
  /** How many times the sheet has been drawn: for the browser test. */
  draws = 0;
  tool: ChartTool = "move";
  /** The captain's own pencilled legs: the page's scratch work, not in the world (decision 7). */
  legs: { a: LatLon; b: LatLon }[] = [];
  private view: ChartView | null = null;
  private moved = false;
  /** Fit the whole sheet in view again (the Fit button). */
  fitSheet(): void {
    this.view = null; this.moved = false; this.dirty = true;
  }
  private now = 0;
  private dirty = true;
  private sheetKey = "";
  private ruling: { a: LatLon; b: LatLon; fromOwn: boolean; toMark: string | null } | null = null;
  /** Where things were drawn last, for the pointer: pencil marks and legs, her latest position, the printed marks. */
  private targets: Target[] = [];
  /** The eraser's item under the pointer ("pencil:3", "leg:0"), highlighted; null when none is within its reach. */
  private hover: string | null = null;
  private ownAt: { px: number; py: number; at: LatLon } | null = null;
  private printedAt: { px: number; py: number; name: string; at: LatLon }[] = [];

  constructor(private readonly canvas: HTMLCanvasElement, private readonly panel: HTMLElement, private readonly tools: HTMLElement,
    private readonly readoutEl: HTMLElement, private readonly hooks: ChartHooks) {
    let drag: { x: number; y: number } | null = null;
    const local = (e: PointerEvent | WheelEvent) => { const r = canvas.getBoundingClientRect(); return { px: e.clientX - r.left, py: e.clientY - r.top }; };
    // The browser's menu is kept off the chart: the right button pans it (T166).
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    canvas.addEventListener("pointerdown", (e) => {
      const p = local(e), act = pressAction(e.button, this.tool, e.shiftKey);
      if (act === "none") return;
      if (act === "erase") { this.eraseAt(p); return; }
      // The order line keeps the focus it is given: the press's own default would take it back to the page.
      if (act === "fix") { e.preventDefault(); this.fixAt(p); return; }
      if (e.button !== 0) e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      if (act === "rule") { this.startRule(p); return; }
      drag = { x: e.clientX, y: e.clientY };
    });
    canvas.addEventListener("pointermove", (e) => {
      if (this.ruling) { this.moveRule(local(e)); return; }
      // Panning, by any button: the eraser's hover and cursor are left as they were.
      if (drag && this.view) {
        this.view = panBy(this.view, e.clientX - drag.x, e.clientY - drag.y);
        drag = { x: e.clientX, y: e.clientY };
        this.moved = true; this.dirty = true;
        return;
      }
      if (this.tool === "eraser") {
        const t = nearest(this.targets, local(e), ERASER_MARGIN), key = t ? `${t.kind}:${t.id}` : null;
        if (key !== this.hover) { this.hover = key; this.dirty = true; canvas.style.cursor = t ? "pointer" : "cell"; }
        return;
      }
    });
    canvas.addEventListener("pointerup", () => { drag = null; if (this.ruling) this.endRule(); });
    canvas.addEventListener("wheel", (e) => {
      if (!this.view) return;
      e.preventDefault();
      const r = canvas.getBoundingClientRect();
      this.view = zoomAt(this.view, r.width, r.height, Math.pow(1.15, -e.deltaY / 100), e.clientX - r.left, e.clientY - r.top);
      this.moved = true; this.dirty = true;
    }, { passive: false });
    tools.addEventListener("click", (e) => {
      const b = (e.target as HTMLElement).closest("button");
      if (b?.dataset.action === "fit") { this.fitSheet(); return; }
      const t = b?.dataset.tool as ChartTool | undefined;
      if (t) this.setTool(t);
    });
    tools.querySelector("select")?.addEventListener("change", (e) => {
      const sel = e.target as HTMLSelectElement;
      if (sel.value === "legs") { this.legs = []; this.dirty = true; }
      else if (sel.value) hooks.send(sel.value);
      sel.value = "";
    });
  }

  setTool(t: ChartTool): void {
    this.tool = t;
    if (this.hover) { this.hover = null; this.dirty = true; }
    for (const b of this.tools.querySelectorAll("button")) b.classList.toggle("on", b.dataset.tool === t);
    this.canvas.style.cursor = t === "rule" || t === "fix" ? "crosshair" : t === "eraser" ? "cell" : "grab";
  }

  /** Where a pencil mark or printed mark was last drawn (the browser test). */
  screenOf(id: string): { px: number; py: number } | null {
    const t = this.targets.find((x) => x.kind === "pencil" && x.id === id) ?? this.printedAt.find((x) => x.name === id);
    return t ? { px: t.px, py: t.py } : null;
  }

  /** The Fix tool: her position where the captain clicks, read off the printed lines, put in the order line to send. */
  private fixAt(p: { px: number; py: number }): void {
    const at = this.sheetPoint(p);
    if (at) this.hooks.fill(positionOrder(at, this.coast?.graticule ?? { dLat: 0, dLon: 0 }));
  }

  private sheetPoint(p: { px: number; py: number }): LatLon | null {
    const sheet = this.chart?.sheet, c = this.canvas;
    if (!sheet || !this.view) return null;
    return fromLocal(sheet, fromScreen(this.view, c.clientWidth, c.clientHeight, p));
  }

  private startRule(p: { px: number; py: number }): void {
    const own = this.ownAt && hit([this.ownAt], p, 12) === 0 ? this.ownAt.at : null;
    const mark = this.printedAt[hit(this.printedAt, p, 12)];
    const a = own ?? mark?.at ?? this.sheetPoint(p);
    if (!a) return;
    this.ruling = { a, b: a, fromOwn: !!own, toMark: null };
  }

  private moveRule(p: { px: number; py: number }): void {
    const r = this.ruling!, mark = this.printedAt[hit(this.printedAt, p, 12)];
    const b = mark?.at ?? this.sheetPoint(p);
    if (!b) return;
    r.b = b; r.toMark = mark?.name ?? null;
    this.readoutEl.hidden = false;
    this.readoutEl.textContent = readout(this.legOf(r.a, r.b));
    this.readoutEl.style.left = `${p.px + 14}px`;
    this.readoutEl.style.top = `${p.py + 14}px`;
    this.dirty = true;
  }

  private endRule(): void {
    const r = this.ruling!;
    this.ruling = null;
    this.readoutEl.hidden = true;
    const leg = this.legOf(r.a, r.b);
    if (leg.miles < 0.02) { this.dirty = true; return; }
    this.legs.push({ a: r.a, b: r.b });
    // A leg from her plotted position offers its order; the captain sends it or changes it.
    if (r.fromOwn) this.hooks.fill(legOrder(leg, r.toMark));
    this.dirty = true;
  }

  private legOf(a: LatLon, b: LatLon) {
    const sheet = this.chart!.sheet!;
    return legOf(local(sheet, a), local(sheet, b));
  }

  /** The eraser: a pencil mark is rubbed out in the world (a command, kept in the log); a leg of the page's own, here. */
  private eraseAt(p: { px: number; py: number }): void {
    // The mark, any line drawn from it, or its words (the user's UAT, 2026-12-18): what the hover showed.
    const t = nearest(this.targets, p, ERASER_MARGIN);
    this.hover = null;
    if (!t) return;
    if (t.kind === "pencil") this.hooks.send(`erase mark ${t.id}`);
    else { this.legs.splice(Number(t.id), 1); this.dirty = true; }
  }

  /**
   * A new chart from the server. The view is fitted to the first sheet; when the sheet grows it is carried across
   * unchanged, every mark where it was on the screen (75's play of the anchorage), until the captain asks for a fit.
   */
  set(chart: ChartFrame): void {
    const was = this.chart?.sheet;
    this.chart = chart;
    const key = JSON.stringify(chart.sheet);
    if (key !== this.sheetKey) {
      this.sheetKey = key;
      if (this.view && was && chart.sheet) this.view = carryView(was, chart.sheet, this.view);
      else this.view = null;
    }
    this.panel.replaceChildren(...ordersList(chart), ...directionsList(chart));
    this.dirty = true;
  }

  /** The chart's coast from the server, or none on the open sea. */
  setCoast(coast: ChartCoast | null): void {
    this.coast = coast;
    this.dirty = true;
  }

  /** The game's time, so the regions of doubt grow: redrawn each game second at most. */
  setTime(t: number): void {
    if (Math.floor(t) !== Math.floor(this.now)) { this.now = t; this.dirty = true; }
  }

  draw(): void {
    const c = this.canvas, dpr = window.devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight;
    if (!w || !h) return;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); this.dirty = true; }
    if (!this.dirty) return;
    this.dirty = false;
    this.draws++;
    const g = c.getContext("2d")!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = PAPER;
    g.fillRect(0, 0, w, h);
    const chart = this.chart, sheet = chart?.sheet;
    if (!chart || !sheet) {
      g.fillStyle = INK; g.font = `italic 18px ${SERIF}`; g.textAlign = "center";
      g.fillText("The chart is blank.", w / 2, h / 2);
      return;
    }
    const v = (this.view ??= fit(sheet, w, h, 60, ORDERS_WIDTH));
    const at = (p: LatLon) => toScreen(v, w, h, local(sheet, p));
    drawGrid(g, sheet, v, w, h, at, this.coast?.graticule ?? { dLat: 0, dLon: 0 });
    // What is drawn on the sheet stays within its neat line.
    const sw = at({ lat: sheet.south, lon: sheet.west }), ne = at({ lat: sheet.north, lon: sheet.east });
    g.save();
    g.beginPath(); g.rect(sw.px, ne.py, ne.px - sw.px, sw.py - ne.py); g.clip();
    if (this.coast) drawCoast(g, this.coast, at, chart.notes ?? []);
    drawNotes(g, chart.notes ?? [], at);
    drawCourse(g, chart, at);
    const names: LabelBox[] = [];
    // Every printed dot first, so that no name is written over another place's dot.
    names.push(...chart.printed.map((m) => dotBox(at(m))));
    for (const m of chart.printed) names.push(drawPrinted(g, m, at(m), names));
    drawCasts(g, chart.casts ?? [], at);
    drawAnchors(g, chart.anchors ?? [], at, v.pxPerMile);
    const drawn = drawPencil(g, chart.pencil, at, v.pxPerMile, this.now, names);
    const legs = this.ruling ? [...this.legs, this.ruling] : this.legs;
    legs.forEach((l) => drawLeg(g, at(l.a), at(l.b), readout(this.legOf(l.a, l.b))));
    g.restore();
    drawRose(g, w - 80, 150, 48);
    drawRoseWind(g, w - 80, 150, 48, chart.wind ?? null);
    drawRoseHead(g, w - 80, 150, 48, chart.heading);
    drawRosePanel(g, rosePanel(chart), w - 12, 150 + 48 + 18);
    drawScale(g, v.pxPerMile, 20, h - 74);
    // Where things were drawn, for the pointer.
    this.targets = [
      ...chart.pencil.map((m): Target => ({ kind: "pencil", id: m.id, ...at(m.kind === "bearing" ? m.from : m), ...drawn.get(m.id) })),
      ...this.legs.map((l, i): Target => { const a = at(l.a), b = at(l.b); return { kind: "leg", id: String(i), px: (a.px + b.px) / 2, py: (a.py + b.py) / 2, segs: [[a.px, a.py, b.px, b.py]] }; }),
    ];
    // The eraser's item under the pointer, drawn over in blue chalk: its lines, a ring at its point, and its words.
    const lit = this.hover ? this.targets.find((t) => `${t.kind}:${t.id}` === this.hover) : undefined;
    if (lit) drawHover(g, lit);
    const own = chart.pencil.filter((m): m is Extract<ChartPencil, { kind: "position" }> => m.kind === "position").sort((a, b) => b.t - a.t)[0];
    this.ownAt = own ? { ...at(own), at: { lat: own.lat, lon: own.lon } } : null;
    this.printedAt = chart.printed.map((m) => ({ ...at(m), name: m.name, at: { lat: m.lat, lon: m.lon } }));
  }
}

/** A leg laid off with the rule: a pencil line with its bearing and distance written along it. */
function drawLeg(g: CanvasRenderingContext2D, a: { px: number; py: number }, b: { px: number; py: number }, words: string): void {
  g.save();
  g.strokeStyle = PENCIL; g.lineWidth = 1; g.fillStyle = PENCIL; g.font = `italic 12px ${SERIF}`;
  g.beginPath(); g.moveTo(a.px, a.py); g.lineTo(b.px, b.py); g.stroke();
  g.textAlign = "center";
  g.fillText(words, (a.px + b.px) / 2, (a.py + b.py) / 2 - 6);
  g.restore();
}

/** The graticule as the sheet prints it: on a coast's old chart, off the true by the sheet's error. */
function drawGrid(g: CanvasRenderingContext2D, sheet: NonNullable<ChartFrame["sheet"]>, v: ChartView, w: number, h: number, at: (p: LatLon) => { px: number; py: number }, err: { dLat: number; dLon: number }): void {
  const lines = printedLines(sheet, gridStep(v.pxPerMile), err);
  g.strokeStyle = GRID; g.lineWidth = 1; g.fillStyle = INK; g.font = `11px ${SERIF}`;
  const sw = at({ lat: sheet.south, lon: sheet.west }), ne = at({ lat: sheet.north, lon: sheet.east });
  for (const l of lines.lats) {
    const y = at({ lat: l.at, lon: sheet.west }).py;
    g.beginPath(); g.moveTo(sw.px, y); g.lineTo(ne.px, y); g.stroke();
    g.textAlign = "left"; g.fillText(latLabel(l.label), Math.max(4, sw.px + 3), y - 3);
  }
  for (const l of lines.lons) {
    const x = at({ lat: sheet.south, lon: l.at }).px;
    g.beginPath(); g.moveTo(x, sw.py); g.lineTo(x, ne.py); g.stroke();
    g.textAlign = "center"; g.fillText(lonLabel(l.label), x, Math.min(h - 4, sw.py + 13));
  }
  // The neat line round the sheet.
  g.strokeStyle = INK; g.lineWidth = 1.5;
  g.strokeRect(sw.px, ne.py, ne.px - sw.px, sw.py - ne.py);
  void w;
}

/**
 * The coast in ink, as the old chart prints it: the shore, the edge of the drying ground dotted, a sounding about
 * every square mile with the bottom's letter, and the rocks, "*" where one dries, "+" where it is covered, "?" beside
 * a doubtful one.
 */
function drawCoast(g: CanvasRenderingContext2D, c: ChartCoast, at: (p: LatLon) => { px: number; py: number }, notes: NonNullable<ChartFrame["notes"]> = []): void {
  const segments = (xs: number[]) => {
    g.beginPath();
    for (let k = 0; k + 3 < xs.length; k += 4) {
      const a = at({ lat: xs[k]!, lon: xs[k + 1]! }), b = at({ lat: xs[k + 2]!, lon: xs[k + 3]! });
      g.moveTo(a.px, a.py); g.lineTo(b.px, b.py);
    }
    g.stroke();
  };
  g.save();
  g.strokeStyle = INK; g.lineWidth = 0.8; g.setLineDash([1.5, 3]);
  segments(c.drying);
  g.setLineDash([]); g.lineWidth = 1.4;
  segments(c.shore);
  g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "middle";
  // A printed sounding the captain's own corrects is struck through (T103).
  const struck = struckSoundings(c.soundings, notes);
  c.soundings.forEach((s, k) => {
    const p = at(s);
    g.font = `italic 10px ${SERIF}`;
    g.fillText(String(s.fathoms), p.px, p.py);
    if (s.bottom) { g.font = `italic 7px ${SERIF}`; g.fillText(s.bottom, p.px + 8, p.py + 5); }
    if (struck[k]) { g.lineWidth = 0.8; g.beginPath(); g.moveTo(p.px - 7, p.py + 4); g.lineTo(p.px + 7, p.py - 4); g.stroke(); }
  });
  for (const r of c.rocks) {
    const p = at(r);
    g.font = `${r.dries ? 13 : 12}px ${SERIF}`;
    g.fillText(r.dries ? "*" : "+", p.px, p.py + (r.dries ? 3 : 0));
    if (r.doubtful) { g.font = `italic 9px ${SERIF}`; g.fillText("?", p.px + 7, p.py - 5); }
  }
  g.restore();
}

/**
 * The captain's own soundings, written on the chart in ink where the master was sure of her place (T103): upright, in
 * the brown of iron-gall ink, apart from the engraver's italic, in whole fathoms with the bottom's letters; no bottom at
 * a depth, the figure with a bar over it (the convention of modern charts, Admiralty Chart 5011; Decided here).
 */
function drawNotes(g: CanvasRenderingContext2D, notes: NonNullable<ChartFrame["notes"]>, at: (p: LatLon) => { px: number; py: number }): void {
  if (!notes.length) return;
  g.save();
  g.fillStyle = g.strokeStyle = OWN_INK; g.textAlign = "center"; g.textBaseline = "middle";
  const points = notes.map((n) => at(n)), written = notesWritten(notes, points);
  notes.forEach((n, k) => {
    if (!written[k]) return;
    const p = points[k]!, figure = String(n.fathoms);
    g.font = `10px ${SERIF}`;
    g.fillText(figure, p.px, p.py);
    if (n.deeper) {
      const half = g.measureText(figure).width / 2;
      g.lineWidth = 0.8; g.beginPath(); g.moveTo(p.px - half, p.py - 6); g.lineTo(p.px + half, p.py - 6); g.stroke();
    }
    if (n.bottom) { g.font = `7px ${SERIF}`; g.fillText(n.bottom, p.px + 8, p.py + 5); }
  });
  g.restore();
}

/**
 * The casts of the lead in pencil, where the master reckoned she was, each with its depth: the newest first, and one
 * that would fall on another left out, as at anchor where every cast is in one place.
 */
function drawCasts(g: CanvasRenderingContext2D, casts: NonNullable<ChartFrame["casts"]>, at: (p: LatLon) => { px: number; py: number }): void {
  g.save();
  g.fillStyle = PENCIL; g.font = `italic 10px ${SERIF}`; g.textAlign = "left"; g.textBaseline = "middle";
  // Every cast a dot; words where they do not crowd, a depth before "no bottom" (castsWritten), rimmed in paper so
  // that they read over the printed soundings, as the pencil's words are.
  const points = casts.map((c) => at(c)), words = castsWritten(casts, points);
  for (const p of points) { g.beginPath(); g.arc(p.px, p.py, 1.2, 0, 2 * Math.PI); g.fill(); }
  g.strokeStyle = PAPER; g.lineWidth = 3; g.lineJoin = "round";
  words.forEach((w, k) => { if (w) { g.strokeText(w, points[k]!.px + 4, points[k]!.py); g.fillText(w, points[k]!.px + 4, points[k]!.py); } });
  g.restore();
}

function drawCourse(g: CanvasRenderingContext2D, chart: ChartFrame, at: (p: LatLon) => { px: number; py: number }): void {
  const c = chart.course;
  if (!c) return;
  const mark = (id: string) => chart.printed.find((p) => p.id === id);
  const mid = (ends: readonly [string, string] | null) => {
    const a = ends && mark(ends[0]), b = ends && mark(ends[1]);
    return a && b ? { lat: (a.lat + b.lat) / 2, lon: (a.lon + b.lon) / 2 } : null;
  };
  const points = [mid(c.start), ...c.legs.map((l) => (l.kind === "mark" ? mark(l.mark) ?? null : mid(l.ends))), mid(c.finish)].filter((p): p is LatLon => !!p);
  g.save();
  g.strokeStyle = INK; g.lineWidth = 1; g.setLineDash([6, 5]);
  g.beginPath();
  points.forEach((p, i) => { const s = at(p); if (i) g.lineTo(s.px, s.py); else g.moveTo(s.px, s.py); });
  g.stroke();
  g.restore();
  g.font = `italic 12px ${SERIF}`; g.textAlign = "left";
  for (const l of c.legs) {
    if (l.kind !== "mark") continue;
    const m = mark(l.mark);
    if (!m) continue;
    const s = at(m);
    g.fillStyle = l.passed ? INK : WARN;
    g.fillText(`${l.passed ? "✓ " : ""}to ${l.side}`, s.px + 10, s.py + 16);
  }
}

function drawPrinted(g: CanvasRenderingContext2D, m: ChartFrame["printed"][number], s: { px: number; py: number }, placed: readonly LabelBox[]): LabelBox {
  g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = 1.5;
  g.beginPath();
  if (m.kind === "can") g.rect(s.px - 4, s.py - 4, 8, 8);
  else if (m.kind === "nun") { g.moveTo(s.px, s.py - 6); g.lineTo(s.px + 5, s.py + 4); g.lineTo(s.px - 5, s.py + 4); g.closePath(); }
  else g.arc(s.px, s.py, 4, 0, 2 * Math.PI);
  g.fill();
  g.font = `italic 13px ${SERIF}`; g.textAlign = "left";
  // Its own dot is in `placed` too (the caller's dotBox): left out here, as the name sits beside it.
  const own = dotBox(s);
  const l = placeLabel(s, g.measureText(m.name).width, 11, placed.filter((b) => b.x0 !== own.x0 || b.y0 !== own.y0));
  if (l.leader) {
    const e = leaderEnd(s, l.box);
    g.save(); g.lineWidth = 0.7; g.beginPath(); g.moveTo(s.px, s.py); g.lineTo(e.px, e.py); g.stroke(); g.restore();
  }
  g.fillText(m.name, l.x, l.y);
  return l.box;
}

/**
 * The pencil: her track and positions, vessels and bearings. Returns where each mark's lines and words were drawn, for
 * the eraser: a track's segment belongs to the later of its two positions, a vessel's course line to the vessel.
 */
function drawPencil(g: CanvasRenderingContext2D, pencil: ChartPencil[], at: (p: LatLon) => { px: number; py: number }, ppm: number, now: number, names: readonly LabelBox[] = []): Drawn {
  const drawn: Drawn = new Map();
  const of = (id: string) => { let d = drawn.get(id); if (!d) drawn.set(id, (d = { segs: [] })); return d; };
  /** Write words with their baseline's left end at (x, y), and keep where they lie (12 px type). */
  const placed: LabelBox[] = [...names];
  const write = (id: string, text: string, x: number, y: number) => {
    // Over the printed soundings, a thin rim of the paper's colour first, as the pencil's words clear the print.
    g.save(); g.strokeStyle = PAPER; g.lineWidth = 3; g.lineJoin = "round"; g.strokeText(text, x, y); g.restore();
    g.fillText(text, x, y);
    const box = { x0: x - 2, y0: y - 13, x1: x + g.measureText(text).width + 2, y1: y + 4 };
    of(id).box = box;
    placed.push(box);
    return box;
  };
  const line = (id: string, a: { px: number; py: number }, b: { px: number; py: number }) => of(id).segs.push([a.px, a.py, b.px, b.py]);
  g.strokeStyle = PENCIL; g.fillStyle = PENCIL; g.lineWidth = 1.2; g.font = `12px ${SERIF}`;
  // How far out the master may be of her last position (T220): she is somewhere in the circle. Under the track, in its red, thin and
  // broken; the place within it is his best guess and no more. Of the last alone, or the coast would be all circles.
  const latest = pencil.filter((m): m is Extract<ChartPencil, { kind: "position" }> => m.kind === "position").sort((a, b) => a.t - b.t).at(-1);
  const circle = latest?.doubt ? doubtCircle(latest.doubt, ppm) : null;
  if (latest && circle) {
    const s = at(latest); g.save(); g.strokeStyle = TRACK; g.fillStyle = TRACK; g.lineWidth = 1.3; g.setLineDash([7, 5]);
    g.beginPath(); g.arc(s.px, s.py, circle, 0, 2 * Math.PI); g.globalAlpha = 0.05; g.fill(); g.globalAlpha = 0.8; g.stroke(); g.restore();
  }
  // Her track, through her plotted positions in the order they were plotted.
  const own = pencil.filter((m): m is Extract<ChartPencil, { kind: "position" }> => m.kind === "position");
  const track = trackLegs(own);
  if (track.legs.length) {
    g.save(); g.strokeStyle = TRACK; g.lineWidth = 2.2;
    g.beginPath();
    for (const l of track.legs) { const a = at(l.a), b = at(l.b); g.moveTo(a.px, a.py); g.lineTo(b.px, b.py); line(l.id, a, b); }
    // Where the reckoning had her when a fix moved her: a small cross, the old track's end.
    g.lineWidth = 1.4;
    for (const e of track.ends) { const s = at(e); g.moveTo(s.px - 3, s.py - 3); g.lineTo(s.px + 3, s.py + 3); g.moveTo(s.px - 3, s.py + 3); g.lineTo(s.px + 3, s.py - 3); }
    g.stroke();
    g.restore();
  }
  for (const m of pencil) {
    g.textAlign = "left";
    if (m.kind === "position") {
      // A fix by bearings, a circle with a dot; a position by reckoning, a cross: both in her track's red ink.
      const s = at(m);
      g.save(); g.strokeStyle = TRACK; g.fillStyle = TRACK; g.lineWidth = 2;
      g.beginPath();
      if (m.fixed) { g.arc(s.px, s.py, 5.5, 0, 2 * Math.PI); g.stroke(); g.beginPath(); g.arc(s.px, s.py, 1.8, 0, 2 * Math.PI); g.fill(); }
      else { g.moveTo(s.px - 5, s.py - 5); g.lineTo(s.px + 5, s.py + 5); g.moveTo(s.px - 5, s.py + 5); g.lineTo(s.px + 5, s.py - 5); g.stroke(); }
      g.restore();
    } else if (m.kind === "vessel") {
      const s = at(m), ago = now - m.seen;
      if (ago > REGION_AFTER) {
        g.save(); g.setLineDash([3, 4]); g.globalAlpha = 0.6;
        g.beginPath(); g.arc(s.px, s.py, regionMiles(m.range, ago, m.speedKn) * ppm, 0, 2 * Math.PI); g.stroke();
        g.restore();
      }
      g.beginPath(); g.arc(s.px, s.py, 3.5, 0, 2 * Math.PI); g.fill();
      if (m.course !== null) {
        const b = (m.course * Math.PI) / 180, len = 26, end = { px: s.px + Math.sin(b) * len, py: s.py - Math.cos(b) * len };
        g.beginPath(); g.moveTo(s.px, s.py); g.lineTo(end.px, end.py); g.stroke();
        line(m.id, s, end);
      }
      write(m.id, `${pencilName(m)}, ${m.when}`, s.px + 8, s.py - 6);
    } else {
      const a = at(m.from), b = at(alongBearing(m.from, m.bearing, 12));
      g.save(); g.setLineDash([8, 4]);
      g.beginPath(); g.moveTo(a.px, a.py); g.lineTo(b.px, b.py); g.stroke();
      g.restore();
      line(m.id, a, b);
      const t = at(alongBearing(m.from, m.bearing, Math.min(12, 160 / ppm)));
      write(m.id, `${m.name}, ${String(Math.round(m.bearing) % 360).padStart(3, "0")}°, ${m.when}`, t.px + 6, t.py - 6);
    }
  }
  // Her positions' times, last: folded where they bunch (foldTimes), each placed clear of the words already written.
  // A time goes below right of its cross, as it always has (a vessel's words go above right): placeLabel's first
  // place, above right, is taken from a point TIME_DROP below the cross.
  g.save(); g.fillStyle = TRACK; g.textAlign = "left";
  for (const f of foldTimes(own.map((m) => ({ id: m.id, t: m.t, when: m.when, ...at(m) })))) {
    const text = latest?.doubt && f.ids.includes(latest.id) ? `${f.text}, within ${withinWords(latest.doubt)}` : f.text;
    const l = placeLabel({ px: f.px, py: f.py + TIME_DROP }, g.measureText(text).width, 11, placed);
    if (l.leader) {
      const e = leaderEnd(f, l.box);
      g.save(); g.strokeStyle = TRACK; g.lineWidth = 0.7; g.beginPath(); g.moveTo(f.px, f.py); g.lineTo(e.px, e.py); g.stroke(); g.restore();
    }
    const box = write(f.latest, text, l.x, l.y);
    // A folded position with no leg of its own is erased by the words too.
    for (const id of f.ids) if (id !== f.latest && !drawn.get(id)?.segs.length) of(id).box = box;
  }
  g.restore();
  return drawn;
}

/** The eraser's item, drawn over in blue chalk: its lines, a ring at its point, a box round its words. Never the ink. */
function drawHover(g: CanvasRenderingContext2D, t: Target): void {
  g.save();
  g.strokeStyle = HOVER; g.lineWidth = 3.5; g.lineCap = "round";
  for (const [ax, ay, bx, by] of t.segs ?? []) { g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); }
  g.lineWidth = 2;
  g.beginPath(); g.arc(t.px, t.py, 8, 0, 2 * Math.PI); g.stroke();
  if (t.box) g.strokeRect(t.box.x0, t.box.y0, t.box.x1 - t.box.x0, t.box.y1 - t.box.y0);
  g.restore();
}

/** A plain compass rose of 32 points, north marked. */
function drawRose(g: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  g.save();
  g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 1;
  g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI); g.stroke();
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16, k = i % 8 === 0 ? 0.55 : i % 4 === 0 ? 0.75 : 0.88;
    g.beginPath(); g.moveTo(x + Math.sin(a) * r * k, y - Math.cos(a) * r * k); g.lineTo(x + Math.sin(a) * r, y - Math.cos(a) * r); g.stroke();
  }
  g.beginPath(); g.moveTo(x, y - r * 0.95); g.lineTo(x + 6, y); g.lineTo(x - 6, y); g.closePath(); g.fill();
  g.font = `bold 12px ${SERIF}`; g.textAlign = "center";
  g.fillText("N", x, y - r - 5);
  g.restore();
}

/**
 * The wind by the rose (the user's UAT, 2026-12-17), as the cabin knows it: as last seen on deck, in
 * pencil, an arrow flying in from the point it blew from, and under the rose its point, knots and
 * force, and the time. Below, he cannot see it.
 */
function drawRoseWind(g: CanvasRenderingContext2D, x: number, y: number, r: number, wind: ChartFrame["wind"] | null): void {
  if (!wind) return;
  const a = windArrow(wind.from, 0, r - 2), tx = x + a.tail.x, ty = y + a.tail.y, hx = x + a.head.x, hy = y + a.head.y;
  const ang = Math.atan2(hy - ty, hx - tx);
  g.save();
  g.strokeStyle = PENCIL; g.fillStyle = PENCIL; g.lineWidth = 2;
  g.setLineDash([5, 3]);
  g.beginPath(); g.moveTo(tx, ty); g.lineTo(hx, hy); g.stroke();
  g.setLineDash([]);
  g.beginPath(); g.moveTo(hx + 8 * Math.cos(ang), hy + 8 * Math.sin(ang));
  g.lineTo(hx + 8 * Math.cos(ang + 2.6), hy + 8 * Math.sin(ang + 2.6)); g.lineTo(hx + 8 * Math.cos(ang - 2.6), hy + 8 * Math.sin(ang - 2.6));
  g.closePath(); g.fill();
  g.restore();
}

/** Her head by the tell-tale compass (T153): an ink arrow from the rose's centre, north up. */
function drawRoseHead(g: CanvasRenderingContext2D, x: number, y: number, r: number, heading: number | undefined): void {
  if (heading === undefined) return;
  const a = (heading * Math.PI) / 180, dx = Math.sin(a), dy = -Math.cos(a), len = r * 0.8, hx = x + dx * len, hy = y + dy * len;
  g.save();
  g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 3;
  g.beginPath(); g.moveTo(x, y); g.lineTo(hx, hy); g.stroke();
  g.beginPath(); g.moveTo(hx + dx * 9, hy + dy * 9);
  g.lineTo(hx - dy * 6, hy + dx * 6); g.lineTo(hx + dy * 6, hy - dx * 6); g.closePath(); g.fill();
  g.beginPath(); g.arc(x, y, 3, 0, 2 * Math.PI); g.fill();
  g.restore();
}

/** Under the rose, one panel (T153): her head, the log as last hove, the wind as last seen on deck. */
function drawRosePanel(g: CanvasRenderingContext2D, lines: readonly string[], right: number, top: number): void {
  g.save();
  g.fillStyle = INK; g.font = `italic 12px ${SERIF}`; g.textAlign = "right";
  lines.forEach((l, i) => g.fillText(l, right, top + i * 15));
  g.restore();
}

function drawScale(g: CanvasRenderingContext2D, ppm: number, x: number, y: number): void {
  const s = scaleBar(ppm), parts = 4;
  g.save();
  g.strokeStyle = INK; g.lineWidth = 1;
  for (let i = 0; i < parts; i++) {
    g.fillStyle = i % 2 ? PAPER : INK;
    g.fillRect(x + (i * s.px) / parts, y, s.px / parts, 5);
  }
  g.strokeRect(x, y, s.px, 5);
  g.fillStyle = INK; g.font = `12px ${SERIF}`; g.textAlign = "left";
  g.fillText(s.label, x, y - 4);
  g.restore();
}

/** The orders and how they stand, as a list beside the chart. */
function ordersList(chart: ChartFrame): HTMLElement[] {
  if (!chart.orders.length) { const p = document.createElement("p"); p.className = "none"; p.textContent = "No written orders."; return [p]; }
  return chart.orders.map((s) => {
    const box = document.createElement("section");
    const head = document.createElement("h4");
    head.textContent = SECTION_TITLE[s.key] ?? "Your orders";
    const list = document.createElement("ul");
    for (const p of s.parts) {
      const li = document.createElement("li");
      li.className = p.state.replace(" ", "-");
      li.dataset.part = p.id;
      const top = document.createElement("div");
      top.textContent = `${STATE_MARK[p.state] ?? ""} ${p.words}${p.state === "standing" ? "" : `: ${p.state}`}${p.when ? `, ${p.when}` : ""}`;
      li.append(top);
      if (p.line) { const d = document.createElement("div"); d.className = "told"; d.textContent = p.line; li.append(d); }
      for (const w of p.warnings) { const d = document.createElement("div"); d.className = "warning"; d.textContent = `${w.when}: ${w.line}`; li.append(d); }
      list.append(li);
    }
    box.append(head, list);
    return box;
  });
}

/** The sailing directions for this coast (T104), under the orders: each set folded, its title and source showing. */
function directionsList(chart: ChartFrame): HTMLElement[] {
  if (!chart.directions?.length) return [];
  const box = document.createElement("section");
  box.className = "directions";
  const head = document.createElement("h4");
  head.textContent = "Sailing directions";
  box.append(head);
  for (const d of chart.directions) {
    const set = document.createElement("details");
    const summary = document.createElement("summary");
    summary.textContent = `${d.title} (${d.source})`;
    set.append(summary, ...d.text.map((t) => { const p = document.createElement("p"); p.textContent = t; return p; }));
    box.append(set);
  }
  return [box];
}

/**
 * Her anchors as the master pencilled them (anchoring.md, A11): an anchor drawn at each, the swinging circle dashed
 * round one she rides to, and the least water in it at low water written at the shoalest spot. In pencil, never red
 * (her own track is red), and not the eraser's: they are the master's marks, not the captain's.
 */
function drawAnchors(g: CanvasRenderingContext2D, anchors: NonNullable<ChartFrame["anchors"]>, at: (p: LatLon) => { px: number; py: number }, pxPerMile: number): void {
  if (!anchors.length) return;
  const perMetre = pxPerMile / 1852;
  g.save();
  g.strokeStyle = PENCIL; g.fillStyle = PENCIL; g.lineWidth = 1.2; g.font = `italic 11px ${SERIF}`; g.textBaseline = "middle";
  // Anchors that lie within a few pixels of each other share one label: their names, and the least water of all.
  const groups: { p: { px: number; py: number }; list: typeof anchors }[] = [];
  for (const a of anchors) {
    const p = at(a), near = groups.find((x) => Math.hypot(x.p.px - p.px, x.p.py - p.py) < 24);
    if (near) near.list.push(a); else groups.push({ p, list: [a] });
  }
  for (const a of anchors) {
    const p = at(a);
    if (a.radius !== undefined) {
      g.save(); g.setLineDash([4, 4]); g.lineWidth = 1;
      g.beginPath(); g.arc(p.px, p.py, a.radius * perMetre, 0, 2 * Math.PI); g.stroke();
      g.restore();
    }
    g.save(); g.globalAlpha = a.state === "laying-out" || a.state === "slipped" ? 0.55 : 1; anchorGlyph(g, p.px, p.py, 7); g.restore();
  }
  // Their words to the left: her own position's time is written to the right of her mark, which lies near.
  g.textAlign = "right";
  for (const { p, list } of groups) {
    const names = list.map((a) => (a.state === "slipped" ? `${a.name}, slipped` : a.state === "laying-out" ? `${a.name}, to be laid out` : a.name));
    g.fillText(names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]!, p.px - 10, p.py - 8);
    const shoalest = list.filter((a) => a.least !== undefined && a.shoal).sort((a, b) => a.least! - b.least!)[0];
    if (shoalest) {
      const s = at(shoalest.shoal!);
      g.beginPath(); g.arc(s.px, s.py, 1.4, 0, 2 * Math.PI); g.fill();
      g.fillText(`least ${castFigure(shoalest.least!)} at low water, ${shoalest.lowWhen}`, Math.min(s.px, p.px) - 10, p.py + 8);
    }
  }
  g.restore();
}

/** An anchor drawn small: ring, shank, stock, and the arms with their flukes. */
function anchorGlyph(g: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  g.beginPath(); g.arc(x, y - r, r * 0.22, 0, 2 * Math.PI); g.stroke();
  g.beginPath(); g.moveTo(x, y - r * 0.78); g.lineTo(x, y + r); g.stroke();
  g.beginPath(); g.moveTo(x - r * 0.55, y - r * 0.55); g.lineTo(x + r * 0.55, y - r * 0.55); g.stroke();
  g.beginPath(); g.arc(x, y + r * 0.2, r * 0.8, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
}
