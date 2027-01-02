/**
 * The chart page (docs/design/the-chart-table.md, model 7): the chart frame drawn on paper, shown
 * while the captain is below. Ink for what is printed (the buoys, the grid, the rose, the scale and
 * the trial's course); pencil for what the ship has plotted, each mark with the time written beside
 * it. Drag to pan, the wheel to zoom. The orders and how they stand are an HTML list beside it.
 *
 * The tools (CT8, T228): the rule from the ship (one end held to her latest pencilled place; a click pencils the leg),
 * the rule between two points (drag, or shift-drag under any tool), each with its bearing and distance read out and both its ends named, the
 * protractor (two lines clicked, or a drag from one to the other: the four angles where they cross), and a leg
 * from her place putting its order in the order line; the eraser (click a pencil mark to rub it out, by a command kept in
 * the log; or one of the page's own legs); and "rub out older than…", which sends the eraser's command. Under every tool
 * what is under the pointer is lit, a click of the right button rubs it out, and a drag with it moves the sheet.
 */
import { angleAt, layOver, pointAt } from "./station.ts";
import { anglesAt, crossingOf, crossings, lineAt, type Line, type Seg } from "./protractor.ts";
import { beatTo, beatWords, layBy, overGround, type Board, type Boards } from "./tacks.ts";
import { folded, foldedOrders, ordersList, planList } from "./orders-panel.ts";
import { believedAt, inLineOf, marksTogether } from "./night-signals.ts";
import { bearingWordsAt, withPlace, isClick, openAfter, pencilGrain, seedOf, WEIGHTS, type GrainPiece } from "./chart.ts";
import { withinWords } from "../../../src/core/words.ts";
import { pencilName } from "./words.ts";
import { clockWithSeconds } from "../../../src/core/clock.ts";
import type { ByAccount } from "../../../src/present/by-account.ts";
import type { ChartFrame, ChartPencil } from "../../../src/present/chart-frame.ts";
import type { ChartCoast } from "../../../src/present/chart-coast.ts";
import { drawCoast, drawCross, drawTitle, CHARCOAL, drawGrid, drawRoseWind, drawScale, INK, PAPER, PENCIL, RECKONED, SERIF, TRACK } from "./chart-paper.ts";
import { Rose, roseOnPage, STAR } from "./rose.ts";
import { pagesFor, turned, wideOf, type PageId } from "./chart-book.ts";
import { drawIndex, type IndexCard } from "./chart-index.ts";
import { drawNames, drawWide } from "./wide-names.ts";
import { PassageDesk } from "./passage-view.ts";
import type { Passage } from "./passage.ts";
import { advance, offset, sailing, type PageSheet } from "./chart.ts";
import { accountWords, setWords, timeWords, type Speed, distanceWords, endWords, wordsOnLeg, type Leg, positionWords, ruleWords, type ChartTool, doubtCircle, pressAction, rosePanel, alongBearing, carryView, foldTimes, positionOrder, placeLabel, dotBox, leaderEnd, type LabelBox, castFigure, castsWritten, notesWritten, pilotWordsAt, trackLegs, fit, fromLocal, fromScreen, hit, nearest, legOrder, local, panBy, readout, regionMiles, toScreen, zoomAt, type ChartView, type LatLon } from "./chart.ts";

/** How far below her cross a position's time is written (px): its baseline 14 px down, as before the times were folded. */
const TIME_DROP = 20;
/** The captain's own ink for his soundings (T103): iron-gall brown, apart from the engraver's black. */
const OWN_INK = "#6b3410";
const WARN = "#8a2b1a";
/** The orders panel's width and margin (style.css): the sheet is fitted clear of it. */
const ORDERS_WIDTH = 370;
/** The sheet is fitted this far from the window's head and foot (px): the longitudes are written under it, and the order line lies under them. */
const SHEET_PAD = 68;
/** A vessel's region of doubt is drawn once she has gone unseen this long (s). */
const REGION_AFTER = 120;

/** What the page needs from the deck page: to send a command, and to put a line in the order line. */
export interface ChartHooks { send(line: string): void; /** The name is written, or left as it was: the keyboard is the order line's again. */ named(): void; fill(line: string): void; /** His own lines have changed: for the game to keep (viz-server.ts). */ ruled(legs: readonly RuledLeg[]): void; /** And his passages. */ passages(list: readonly Passage[]): void; /** A button of the list of what he is to work out before she sails. */ plan(what: "read" | "help" | "sail"): void;
  /** On a page whose first sheet is drawn by somebody else (the chart of the bay, tools/scene/src/week/book.ts): what the index says of it, and to be told of each page that he turns to. Nothing is pencilled there but passages. */
  home?: { name: string; covers: string; opened(page: PageId): void };
  /** What the sheet is kept clear of at the left (px); if it is not said, his aims and orders. */
  left?: number }

/** A box on the canvas (px): the words written beside a mark. */
interface Box { x0: number; y0: number; x1: number; y1: number }
/** Something the eraser can take: near its point, any line drawn from it (`segs`), or the words beside it (`box`). */
interface Target { kind: "pencil" | "leg" | "waypoint"; id: string; px: number; py: number; box?: Box; segs?: [number, number, number, number][] }
/** Where a mark's lines and words were drawn, by its id. */
type Drawn = Map<string, { box?: Box; segs: [number, number, number, number][] }>;
/** The eraser takes the nearest pencil within this of the pointer, in screen pixels at any zoom (the user's UAT). */
const ERASER_MARGIN = 12;
/** The item the eraser would take, drawn over in blue chalk. */
const HOVER = "rgba(30, 110, 210, 0.85)";

/** A leg the captain has ruled: the page's own, with a number of its own so that its pencil's grain stays its own. */
export interface RuledLeg { id: string; a: LatLon; b: LatLon }
/** A waypoint as the captain sees it on the sheet: his own, or the entry, which is printed among the places once it is marked. */
type Waypoint = NonNullable<ChartFrame["waypoints"]>[number];
/** Within this of a crossing of his lines (px), a click puts a waypoint there. */
const CROSSING_REACH = 12;
/** How a waypoint is spoken of in an order: "waypoint P", or his own name for it (`waypointName` in src/orders/waypoints.ts). */
const spoken = (name: string) => (name.length === 1 ? `waypoint ${name}` : name);
/** The sheet's own measure is the nautical mile (m). */
const METRES = 1852;
/** A wide sheet is drawn no smaller than this (px to the mile), and carries the level's own places and soundings once it is brought as near as this. */
const WIDE_LEAST = 1.5, WIDE_NEAR = 30;

export class ChartPage {
  chart: ChartFrame | null = null;
  /** The coast as the chart prints it (the-coast.md, CS9), sent once for each world on a coast. */
  coast: ChartCoast | null = null;
  /** How many times the sheet has been drawn: for the browser test. */
  draws = 0;
  tool: ChartTool = "move";
  /** The captain's own pencilled legs: the page's scratch work, not in the world (decision 7). */
  legs: RuledLeg[] = [];
  /** His legs rubbed out, the last at the end, for Ctrl+Z (T228). The master's marks are the game's, and stay rubbed out. */
  private rubbed: RuledLeg[] = [];
  private legsRuled = 0;
  /** The line this page last put in the order line: Ctrl+Z is the chart's while it stands there unchanged. */
  filled = "";
  private view: ChartView | null = null;
  private moved = false;
  /** The page of the book that lies open (the-chart-book.md), and where each of the others was left. The close chart opens first. */
  page: PageId = "close";
  private views = new Map<PageId, ChartView>();
  /** On the road home with the news the book is found open at the Channel (level-3-the-news.md): done once, and then he turns it as he likes. */
  private turnedTo = false;
  private get wide() { return wideOf(this.page); }
  private get left(): number { return this.hooks.left ?? ORDERS_WIDTH; }
  /** The sheet of the page that lies open; none at the index, or while the close chart is blank. */
  private get sheet(): PageSheet | null { return this.page === "index" ? null : this.wide?.sheet ?? this.chart?.sheet ?? null; }
  /** The level has a book: it is laid somewhere on the earth, and not on a trial's open water. */
  get bound(): boolean { return !!this.chart?.book; }
  private readonly bar = document.getElementById("chart-book")!;
  private readonly index = document.getElementById("chart-index")!;
  private indexKey = "";
  /** The names and words written on the sheet when it was last drawn. */
  private written: LabelBox[] = [];
  /** The passages he has laid off (passage-view.ts). */
  readonly passages: PassageDesk;

  /** Turn to a page: the one he leaves keeps its view, and a line half ruled is let go. */
  open(page: PageId): void {
    if (!this.bound && page !== "close") return;
    if (page === this.page) { this.showBook(); return; }
    if (this.view) this.views.set(this.page, this.view); else this.views.delete(this.page);
    this.page = page; this.view = this.views.get(page) ?? null;
    // A passage in hand goes on from sheet to sheet; the other tools are laid down and taken up again.
    this.closeNaming(); this.ruling = null; if (this.tool !== "passage") this.setTool(this.tool);
    this.hover = null; this.targets = []; this.printedAt = []; this.crossAt = []; this.ownAt = null;
    this.showBook();
  }
  /** The book shut: another game begins at its close chart, every page as it was printed. */
  close(): void { this.turnedTo = false; this.open("close"); this.views.clear(); this.indexKey = ""; }
  /** A page on, or back. */
  turn(by: number): void { this.open(turned(this.page, by, this.herPlace())); }

  /** The book's own keys: Page Up and Page Down, Alt+I; and for a passage in hand, unless he is writing, Enter, Backspace and Escape. Whether it was one of them. */
  key(e: KeyboardEvent, writing: boolean): boolean {
    if (!this.bound) return false;
    const hand = this.passages.laying && !writing && { Enter: () => this.passages.done(), Backspace: () => this.passages.takeBack(), Escape: () => this.passages.letGo() }[e.key];
    if (hand) hand();
    else if (e.key === "PageUp" || e.key === "PageDown") this.turn(e.key === "PageDown" ? 1 : -1);
    else if (e.altKey && e.code === "KeyI") this.open(this.page === "index" ? "close" : "index");
    else return false;
    e.preventDefault();
    return true;
  }

  /** The bar under the tools, and the index when it lies open. */
  private showBook(): void {
    this.bar.hidden = !this.bound;
    this.tools.querySelector<HTMLElement>('[data-tool="passage"]')!.hidden = !this.bound;
    if (!this.bound && this.tool === "passage") this.setTool("move");
    const pages = pagesFor(this.herPlace()), k = pages.indexOf(this.page);
    this.bar.querySelector("span")!.textContent = this.page === "index" ? "The index" : this.wide?.name ?? this.hooks.home?.name ?? "The close chart";
    for (const b of this.bar.querySelectorAll("button")) { const by = Number(b.dataset.turn); b.disabled = !!by && (k + by < 0 || k + by >= pages.length); b.classList.toggle("on", !by && this.page === "index"); }
    this.index.hidden = this.page !== "index";
    this.canvas.style.visibility = this.page === "index" ? "hidden" : "";
    this.dirty = true;
    this.hooks.home?.opened(this.page);
  }

  /** Fit the whole sheet in view again (the Fit button). */
  fitSheet(): void {
    this.view = null; this.moved = false; this.dirty = true;
  }
  /** The chart out of his sight: laid before him again, it shows her latest place. */
  private away = false;
  putAway(): void { this.away = true; }
  private now = 0;
  private dirty = true;
  private account: ByAccount | null = null;
  private kn: number | null = null;
  private sheetKey = "";
  private ruling: { a: LatLon; b: LatLon; fromOwn: boolean; fromMark: string | null; toMark: string | null; over?: string } | null = null;
  /** The protractor laid on one line, and then on another: by their keys, so that it stays with them as the sheet moves. */
  private angle: { first: string; second: string | null } | null = null;
  private measuring = false;
  /** The station pointer's two arms, on the marks he clicked; the angle it is set to, if he has set one; and where its point stood when last drawn. */
  private arms: { name: string; at: LatLon }[] = [];
  private setTo: number | null = null;
  private stood: { at: LatLon; deg: number; on: boolean } | null = null;
  /** Which of the three tasks he has opened or shut himself. */
  private stepsOpen = new Map<string, boolean>();
  /** His own lines and the bearings pencilled, as last drawn. */
  private lineSegs: Seg[] = [];
  /** The Tacks tool pressed on open paper: the boards are laid from there, and not from her place, till the button is let go. */
  private beatFrom: LatLon | null = null;
  /** Shift held: the other way round. */
  private otherWay = false;
  /** Where his lines cross: the rule and the mark go to the place itself when the pointer is near it. */
  private crossAt: { px: number; py: number; at: LatLon }[] = [];
  /** Where things were drawn last, for the pointer: pencil marks and legs, her latest position, the printed marks. */
  private targets: Target[] = [];
  /** Where the pointer is on the canvas, or null when it is off it; and whether a button is held on the sheet. */
  private pointer: { px: number; py: number } | null = null;
  private busy = false;
  /** The left button down under the rule from the ship: the leg is laid where it is let go. */
  private laying = false;
  /** The set of sailing directions lying open, by its title (T228), and what the panel was last made from. */
  private openSet: string | null = null;
  private panelKey = "";
  /** The line or mark under the pointer ("pencil:3", "leg:1"), lit under every tool; null when none is within reach. */
  private hover: string | null = null;
  private readonly rose = new Rose();
  private ownAt: { px: number; py: number; at: LatLon; when: string } | null = null;
  private printedAt: { px: number; py: number; name: string; at: LatLon; far?: true }[] = [];
  /** A crossing under the pointer where a click would put a waypoint, and nothing is yet. */
  private offered: { px: number; py: number; at: LatLon } | null = null;
  /** The waypoints there were when he marked one, till the server sends it back: then its name is asked for. */
  private marking: Set<string> | null = null;
  /** The waypoint whose name he is writing. */
  private naming: Waypoint | null = null;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly panel: HTMLElement, private readonly tools: HTMLElement,
    private readonly readoutEl: HTMLElement, private readonly nameEl: HTMLFormElement, private readonly hooks: ChartHooks) {
    this.passages = new PassageDesk(document.getElementById("chart-passages")!, document.querySelector("#chart-passages .list")!, document.getElementById("chart-compare")!, (list) => this.hooks.passages(list), () => { this.dirty = true; }, () => { if (this.tool === "passage") this.setTool("move"); }, (line) => this.hooks.send(line));
    this.wireNaming();
    this.bar.addEventListener("click", (e) => { const b = (e.target as HTMLElement).closest("button"); if (!b) return; if (b.dataset.turn === "0") this.open(this.page === "index" ? "close" : "index"); else this.turn(Number(b.dataset.turn)); });
    this.index.addEventListener("click", (e) => { const c = (e.target as HTMLElement).closest<HTMLElement>("[data-page]"); if (c) this.open(c.dataset.page as PageId); });
    // A pan in hand: where the pointer was last, how far it has strayed from the press, and what a right click there would rub out.
    let drag: { x: number; y: number; fromX: number; fromY: number; strayed: number; rubs: string | null; marks?: boolean } | null = null;
    const local = (e: PointerEvent | WheelEvent) => { const r = canvas.getBoundingClientRect(); return { px: e.clientX - r.left, py: e.clientY - r.top }; };
    const pan = (e: PointerEvent, rubs: string | null) => ({ x: e.clientX, y: e.clientY, fromX: e.clientX, fromY: e.clientY, strayed: 0, rubs });
    const point = (e: PointerEvent) => { this.pointer = local(e); this.light(); };
    canvas.addEventListener("pointerdown", (e) => {
      const p = local(e), act = pressAction(e.button, this.tool, e.shiftKey && !this.hooks.home);
      if (act === "none") return;
      point(e);
      if (act === "erase") { this.eraseLit(p); return; }
      // The order line keeps the focus it is given: the press's own default would take it back to the page.
      if (act === "fix") { e.preventDefault(); this.fixAt(p); return; }
      if (act === "mark") { e.preventDefault(); this.waypointAt(p); return; }
      if (act === "tacks") { e.preventDefault(); canvas.setPointerCapture(e.pointerId); this.pressTacks(p); return; }
      if (act === "station") { e.preventDefault(); this.pressStation(p); return; }
      if (act === "passage") { e.preventDefault(); this.pressPassage(p, e.shiftKey); return; }
      if (act === "angle") { e.preventDefault(); canvas.setPointerCapture(e.pointerId); this.layProtractor(p); return; }
      if (e.button !== 0 || act === "rule-ship") e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      this.busy = true;
      if (act === "rule") { this.startRule(p); return; }
      if (act === "rule-ship") { this.laying = true; return; }
      drag = { ...pan(e, e.button === 2 ? this.hover : null), marks: e.button === 0 };
    });
    // The right button on what lies over the sheet (the orders, the tools, the clock) moves the sheet too, and at the chart
    // the browser's menu is kept off all the page but the order line (T228): it opened there, and the drag did nothing.
    const over = (e: Event) => canvas.clientWidth > 0 && e.target !== canvas && !(e.target as HTMLElement).closest?.("input, textarea");
    window.addEventListener("pointerdown", (e) => {
      if (e.button !== 2 || !over(e)) return;
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      this.busy = true;
      drag = pan(e, null);
    });
    window.addEventListener("contextmenu", (e) => { if (e.target === canvas || over(e)) e.preventDefault(); });
    canvas.addEventListener("pointermove", (e) => {
      if (this.ruling) { this.pointer = local(e); this.moveRule(this.pointer); return; }
      // Panning, by any button: held still until the pointer has strayed too far for a click.
      if (drag && this.view) {
        drag.strayed = Math.max(drag.strayed, Math.hypot(e.clientX - drag.fromX, e.clientY - drag.fromY));
        if (isClick(drag.strayed)) return;
        this.view = panBy(this.view, e.clientX - drag.x, e.clientY - drag.y);
        drag.x = e.clientX; drag.y = e.clientY;
        this.pointer = local(e); this.hover = null;
        this.moved = true; this.dirty = true;
        return;
      }
      point(e);
      this.otherWay = e.shiftKey;
      if (this.tool !== "eraser" && this.tool !== "fix") this.dirty = true;
    });
    window.addEventListener("keydown", (e) => { if (e.key === "Shift" && !this.otherWay) { this.otherWay = true; this.dirty = true; } });
    window.addEventListener("keyup", (e) => { if (e.key === "Shift" && this.otherWay) { this.otherWay = false; this.dirty = true; } });
    const done = (e: PointerEvent, kept: boolean) => {
      if (this.pressedAt) { const from = this.pressedAt; this.pressedAt = null; this.pointer = local(e); if (kept) this.layTacks(Math.hypot(this.pointer.px - from.px, this.pointer.py - from.py) >= 12); else this.beatFrom = null; this.dirty = true; return; }
      if (this.measuring) { this.measuring = false; if (kept) this.turnProtractor(local(e)); return; }
      const was = drag, laying = this.laying;
      drag = null; this.laying = false; this.busy = false;
      if (this.ruling) { if (kept) this.endRule(local(e)); else { this.ruling = null; this.readoutEl.hidden = true; } }
      else if (kept && laying) { this.pointer = local(e); this.layFromShip(); }
      else if (kept && was?.rubs && isClick(was.strayed)) this.rubOut(was.rubs);
      else if (kept && was?.marks && isClick(was.strayed)) this.markCrossing(local(e));
      this.light();
      this.dirty = true;
    };
    canvas.addEventListener("pointerup", (e) => done(e, true));
    canvas.addEventListener("pointercancel", (e) => done(e, false));
    canvas.addEventListener("pointerleave", () => { if (this.busy) return; this.pointer = null; this.light(); if (this.offered || this.tool === "rule-ship" || this.tool === "protractor" || this.tool === "tacks" || this.tool === "station" || this.tool === "passage") { this.readoutEl.hidden = true; this.offered = null; this.dirty = true; } });
    canvas.addEventListener("wheel", (e) => {
      if (!this.view) return;
      e.preventDefault();
      const r = canvas.getBoundingClientRect();
      this.view = zoomAt(this.view, r.width, r.height, Math.pow(1.15, -e.deltaY / 100), e.clientX - r.left, e.clientY - r.top, this.wide ? WIDE_LEAST : undefined);
      this.moved = true; this.dirty = true;
    }, { passive: false });
    tools.addEventListener("click", (e) => {
      const b = (e.target as HTMLElement).closest("button");
      if (b?.dataset.action === "fit") { this.fitSheet(); return; }
      const t = b?.dataset.tool as ChartTool | undefined;
      if (t) this.setTool(t);
    });
    const set = tools.querySelector<HTMLInputElement>("#station-angle input");
    set?.addEventListener("input", () => { const d = Number(set.value); this.setTo = set.value.trim() && d > 0 && d < 180 ? d : null; this.dirty = true; });
    set?.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); set.blur(); } });
    tools.querySelector("select")?.addEventListener("change", (e) => {
      const sel = e.target as HTMLSelectElement;
      if (sel.value === "legs") { this.rubbed.push(...this.legs); this.legs = []; this.keepLegs(); }
      else if (sel.value) hooks.send(sel.value);
      sel.value = "";
    });
  }

  setTool(t: ChartTool): void {
    this.tool = t; this.passages.use(t === "passage");
    this.angle = null; this.measuring = false; this.asked = null; this.beatFrom = null; this.pressedAt = null;
    this.arms = []; this.stood = null;
    const set = this.tools.querySelector<HTMLElement>("#station-angle");
    if (set) set.hidden = t !== "station";
    this.readoutEl.hidden = true; this.offered = null;
    this.dirty = true;
    for (const b of this.tools.querySelectorAll("button")) b.classList.toggle("on", b.dataset.tool === t);
    this.canvas.style.cursor = t === "rule" || t === "rule-ship" || t === "fix" || t === "mark" || t === "protractor" || t === "tacks" || t === "station" || t === "passage" ? "crosshair" : t === "eraser" ? "cell" : "grab";
  }

  /** Where a pencil mark or printed mark was last drawn (the browser test). */
  screenOf(id: string): { px: number; py: number } | null {
    if (id === "her place") return this.ownAt && { px: this.ownAt.px, py: this.ownAt.py };
    const t = this.targets.find((x) => x.kind === "pencil" && x.id === id) ?? this.printedAt.find((x) => x.name === id);
    return t ? { px: t.px, py: t.py } : null;
  }

  /** The Fix tool: her position where the captain clicks, read off the printed lines, put in the order line to send. */
  private fixAt(p: { px: number; py: number }): void {
    const at = this.sheetPoint(p);
    if (at) this.fill(positionOrder(at, this.coast?.graticule ?? { dLat: 0, dLon: 0 }));
  }

  /**
   * The Waypoint tool (T244): marked where he clicks, or where two of his lines cross beside it, at once and with the next letter for its name, which
   * he may then write over. On a waypoint he has, its name is taken up again.
   */
  private waypointAt(p: { px: number; py: number }): void {
    const had = this.waypointUnder(p);
    if (had) { this.askName(had); return; }
    const at = this.crossAt[hit(this.crossAt, p, CROSSING_REACH)]?.at ?? this.sheetPoint(p);
    if (at) this.sendWaypoint(at);
  }

  /** A click, under Move or the rule, where two of his lines cross: a waypoint there, without the tool (the user, 2026-12-26). */
  private markCrossing(p: { px: number; py: number }): void {
    const c = this.freeCrossing(p);
    if (c) this.sendWaypoint(c.at);
  }

  private sendWaypoint(at: LatLon): void {
    this.closeNaming();
    this.marking = new Set((this.chart?.waypoints ?? []).map((w) => w.id));
    this.hooks.send(`mark a waypoint at ${this.words(at)}`);
  }

  private words(at: LatLon): string { return positionWords(at, this.coast?.graticule ?? { dLat: 0, dLon: 0 }); }

  private waypointUnder(p: { px: number; py: number }): Waypoint | null {
    const list = this.chart?.waypoints ?? [], i = hit(list.map((w) => this.screenAt(w)!), p, 9);
    return list[i] ?? null;
  }

  /** A crossing beside the pointer with nothing marked there: no waypoint, no printed place, and not her own, where his lines only begin together. */
  private freeCrossing(p: { px: number; py: number }): { px: number; py: number; at: LatLon } | null {
    const c = this.crossAt[hit(this.crossAt, p, CROSSING_REACH)];
    return c && hit([...this.printedAt, ...(this.ownAt ? [this.ownAt] : [])], c, 8) < 0 ? c : null;
  }

  private offersCrossing(): boolean { return this.tool === "move" || this.tool === "rule" || this.tool === "mark"; }

  /** The ring at such a crossing, and what a click does there: under Move, the rule and the Waypoint tool. The other tools' clicks have work of their own. */
  private offerCrossing(g: CanvasRenderingContext2D): void {
    const offers = this.offersCrossing();
    const c = offers && this.pointer && !this.busy && !this.naming ? this.freeCrossing(this.pointer) : null;
    if (c) {
      g.save(); g.strokeStyle = HOVER; g.lineWidth = 2; g.beginPath(); g.arc(c.px, c.py, 10, 0, 2 * Math.PI); g.stroke(); g.restore();
      this.showReadout(c, "Click to add a waypoint");
    } else if (this.offered && !this.ruling) this.readoutEl.hidden = true;
    if (offers) this.canvas.style.cursor = c ? "pointer" : this.tool === "move" ? "grab" : "crosshair";
    this.offered = c;
  }

  /** The little box for a waypoint's name: Enter, or leaving it, keeps what he wrote; Escape leaves the name as it was. */
  private wireNaming(): void {
    const f = this.nameEl, input = f.querySelector("input")!;
    f.addEventListener("submit", (e) => { e.preventDefault(); this.keepName(input.value); this.hooks.named(); });
    // The page's own keys are not for him while he writes.
    f.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Escape") { e.preventDefault(); this.closeNaming(); this.hooks.named(); } });
    f.addEventListener("focusout", (e) => { if (!f.contains(e.relatedTarget as Node | null)) this.keepName(input.value); });
  }

  private askName(w: Waypoint): void {
    const input = this.nameEl.querySelector("input")!, offers = this.nameEl.querySelector("span")!;
    this.naming = w; this.readoutEl.hidden = true; this.offered = null;
    // What the pilot gives and he has not yet marked: a button for each.
    offers.replaceChildren(...(this.chart?.toMark ?? []).map((name) => { const b = document.createElement("button"); b.type = "button"; b.textContent = name; b.addEventListener("click", () => { this.keepName(name); this.hooks.named(); }); return b; }));
    this.nameEl.hidden = false;
    input.value = w.name;
    this.placeNaming();
    input.focus(); input.select();
    this.dirty = true;
  }

  private placeNaming(): void {
    const at = this.naming && this.screenAt(this.naming);
    if (!at) return;
    this.nameEl.style.left = `${Math.min(at.px + 14, this.canvas.clientWidth - this.nameEl.offsetWidth - 8)}px`;
    this.nameEl.style.top = `${Math.min(at.py + 14, this.canvas.clientHeight - this.nameEl.offsetHeight - 8)}px`;
  }

  private closeNaming(): void {
    if (!this.naming) return;
    this.naming = null; this.nameEl.hidden = true; this.dirty = true;
  }

  private keepName(written: string): void {
    const w = this.naming, name = written.replace(/[^a-z0-9' ]/gi, " ").replace(/\s+/g, " ").trim();
    this.closeNaming();
    if (w && name && name !== w.name) this.hooks.send(w.name.length === 1 ? `call waypoint ${w.name} ${name}` : `rename waypoint ${w.name} to ${name}`);
  }

  private pressedAt: { px: number; py: number } | null = null;

  /** A press with the Tacks tool: a click is the place wanted, from her own; a drag is from the one point to the other. */
  private pressTacks(p: { px: number; py: number }): void {
    this.pressedAt = p;
    this.beatFrom = this.placeAt(p);
    this.dirty = true;
  }

  /** The place under the pointer, for every tool alike: a printed mark, her own place, a crossing of two lines, or the open paper. */
  private placeAt(p: { px: number; py: number }): LatLon | null {
    return this.printedAt[hit(this.printedAt, p, 12)]?.at ?? (this.ownAt && hit([this.ownAt], p, 12) === 0 ? this.ownAt.at : null) ?? this.crossAt[hit(this.crossAt, p, 12)]?.at ?? this.sheetPoint(p);
  }

  /** The boards as they stand: from her place, or from where the button went down, to the pointer. */
  private boards(): { from: LatLon; to: LatLon; out: Boards; way: Board[] | undefined } | null {
    const p = this.pointer, beat = this.chart?.beat, sheet = this.sheet;
    if (!p || !beat || !sheet) return null;
    const dragged = this.pressedAt && Math.hypot(p.px - this.pressedAt.px, p.py - this.pressedAt.py) >= 12;
    const from = (this.pressedAt && !dragged ? null : this.beatFrom) ?? this.ownAt?.at, to = this.placeAt(p);
    if (!from || !to) return null;
    const o = offset(sheet, from, to), d = { x: o.e * METRES, y: o.n * METRES };
    if (Math.hypot(d.x, d.y) < 40) return null;
    const out = beatTo(layBy(beat, this.speed()), d);
    return { from, to, out, way: out.ways[this.otherWay ? 1 : 0] };
  }

  /** The button let go: both boards pencilled; from her own place, the first of them put in the order line. */
  private layTacks(dragged: boolean): void {
    const own = !dragged;
    if (own) this.beatFrom = null;
    const b = this.boards(), sheet = this.sheet;
    this.beatFrom = null;
    if (!b || !sheet || (!b.way && !b.out.lies)) return;
    const put = (m: { x: number; y: number }) => advance(sheet, b.from, { e: m.x / METRES, n: m.y / METRES });
    const turn = b.way ? put(b.way[0]!.to) : null;
    for (const [x, y] of turn ? [[b.from, turn], [turn, b.to]] as const : [[b.from, b.to]] as const) this.rule(x, y);
    // Where to go about is a waypoint, and the master calls it when she is there.
    if (b.way && turn) this.hooks.send(`mark a waypoint at ${this.words(turn)} to go about on to the ${b.way[1]!.tack} tack`);
    if (own) this.fill(b.way ? `full and by on the ${b.way[0]!.tack} tack` : legOrder(this.legOf(b.from, b.to), null));
  }

  /** For the browser test: the boards now shown. */
  tacksShown(): Board[] { return this.tool === "tacks" ? this.boards()?.way ?? [] : []; }

  /** The Tacks tool: the wedge she cannot make good, and the two boards to the pointer with where to go about, the other way round faint. */
  private drawTacks(g: CanvasRenderingContext2D, sheet: PageSheet, at: (p: LatLon) => { px: number; py: number }): void {
    if (this.tool !== "tacks") return;
    const beat = this.chart?.beat, p = this.pointer;
    if (!p) { this.readoutEl.hidden = true; return; }
    if (!beat) { this.showReadout(p, "The wind is not known below: go on deck for it first."); return; }
    if (!this.ownAt && !this.beatFrom) { this.showReadout(p, "Her place is not pencilled on the chart."); return; }
    const b = this.boards(), start = at(b?.from ?? this.beatFrom ?? this.ownAt!.at), rad = (d: number) => ((d - 90) * Math.PI) / 180;
    const edge = (tack: "starboard" | "larboard") => { const o = overGround(layBy(beat, this.speed()), tack); return (Math.atan2(o.x, o.y) * 180) / Math.PI; }, r = 90;
    g.save();
    g.fillStyle = "rgba(214, 178, 94, 0.28)"; g.strokeStyle = "rgba(140, 104, 32, 0.8)"; g.lineWidth = 1;
    g.beginPath(); g.moveTo(start.px, start.py); g.arc(start.px, start.py, r, rad(edge("starboard")), rad(edge("larboard"))); g.closePath(); g.fill(); g.stroke();
    drawWindArrow(g, start, beat.wind, r);
    if (b) {
      const put = (m: { x: number; y: number }) => at(advance(sheet, b.from, { e: m.x / METRES, n: m.y / METRES })), end = at(b.to);
      for (const w of [...b.out.ways].sort((x) => (x === b.way ? 1 : -1))) {
        const turn = put(w[0]!.to), mine = w === b.way;
        g.strokeStyle = HOVER; g.globalAlpha = mine ? 1 : 0.35; g.lineWidth = mine ? 2.5 : 1.5; g.setLineDash(mine ? [] : [6, 5]);
        g.beginPath(); g.moveTo(start.px, start.py); g.lineTo(turn.px, turn.py); g.lineTo(end.px, end.py); g.stroke();
        g.setLineDash([]); g.beginPath(); g.arc(turn.px, turn.py, 6, 0, 2 * Math.PI); g.stroke();
      }
      g.globalAlpha = 1;
      if (b.out.lies) { g.strokeStyle = HOVER; g.lineWidth = 2.5; g.beginPath(); g.moveTo(start.px, start.py); g.lineTo(end.px, end.py); g.stroke(); }
      this.showReadout(p, beatWords(beat, b.out, this.otherWay ? 1 : 0, { speed: this.speed(), set: this.chart?.set, miles: this.legOf(b.from, b.to).miles, ...(b.from === this.ownAt?.at ? { placed: this.ownAt.when } : {}) }).join("\n"));
    } else this.readoutEl.hidden = true;
    g.restore();
  }

  /** The Passage tool's click: where it begins, each place it goes by, and the last again to end it. */
  private pressPassage(p: { px: number; py: number }, other: boolean): void {
    const at = this.placeAt(p), last = this.passages.last && this.screenAt(this.passages.last), named = this.printedAt[hit(this.printedAt, p, 12)];
    if (at) this.passages.click(at, other, !!last && Math.hypot(last.px - p.px, last.py - p.py) < 8, named?.name ?? null);
  }

  /** The passages on the sheet, and the one in hand with its words by the pointer. */
  private drawPassages(g: CanvasRenderingContext2D, at: (p: LatLon) => { px: number; py: number }): void {
    const p = this.tool === "passage" ? this.pointer : null, to = p && !this.busy ? this.placeAt(p) : null;
    const sheet = this.sheet!, sw = at({ lat: sheet.south, lon: sheet.west }), ne = at({ lat: sheet.north, lon: sheet.east });
    g.save(); g.beginPath(); g.rect(sw.px, ne.py, ne.px - sw.px, sw.py - ne.py); g.clip(); // a passage may run off the sheet
    const inside = { x0: Math.max(sw.px, this.left) + 2, y0: Math.max(ne.py, 0) + 2, x1: Math.min(ne.px, this.canvas.clientWidth) - 2, y1: Math.min(sw.py, this.canvas.clientHeight) - 2 };
    this.passages.draw(g, at, to, this.otherWay, this.written, inside);
    g.restore();
    if (this.tool !== "passage") return;
    const words = p ? this.passages.readout(to, this.otherWay) : "";
    if (words) this.showReadout(p!, words); else this.readoutEl.hidden = true;
  }

  /** The station pointer's click: on a mark, an arm laid on it, the first and then the second; with both laid, the place where its point stands is marked. */
  private pressStation(p: { px: number; py: number }): void {
    const m = this.printedAt[hit(this.printedAt, p, 12)];
    if (this.arms.length === 2 && !m) { if (this.stood) this.sendWaypoint(this.stood.at); return; }
    if (!m) return;
    if (this.arms.length === 2) this.arms = [];
    if (this.arms[0]?.name !== m.name) this.arms.push({ name: m.name, at: m.at });
    this.dirty = true;
  }

  /** For the browser test: the angle at the station pointer's point, and whether it is on a line of his. */
  stationShown(): { deg: number; on: boolean } | null { return this.tool === "station" ? this.stood : null; }

  /** The station pointer: its two arms from the marks to its point, and the angle between them. */
  private drawStation(g: CanvasRenderingContext2D, sheet: PageSheet, at: (p: LatLon) => { px: number; py: number }): void {
    this.stood = null;
    if (this.tool !== "station") return;
    const p = this.pointer, [first, second] = this.arms.map((m) => ({ ...m, ...at(m.at) })), c = this.canvas;
    const under = p && this.printedAt[hit(this.printedAt, p, 12)];
    g.save();
    g.strokeStyle = HOVER; g.lineWidth = 2; g.lineCap = "round";
    const ring = (q: { px: number; py: number }) => { g.beginPath(); g.arc(q.px, q.py, 9, 0, 2 * Math.PI); g.stroke(); };
    if (under && !(first && second)) ring(under);
    if (first) ring(first);
    if (second) ring(second);
    if (first && p) {
      const q = second ? pointAt(p, first, second, this.setTo, this.lineSegs) : { ...p, on: false };
      if (!q) this.showReadout(p, `There is no place near here where they are ${this.setTo}° apart`);
      else {
        g.beginPath(); g.moveTo(first.px, first.py); g.lineTo(q.px, q.py); if (second) g.lineTo(second.px, second.py); g.stroke();
        if (second) {
          const deg = angleAt(q, first, second);
          this.stood = { at: fromLocal(sheet, fromScreen(this.view!, c.clientWidth, c.clientHeight, q)), deg, on: q.on };
          if (q.on) ring(q);
          this.showReadout(p, `${cap(first.name)} ${deg.toFixed(deg % 1 && this.setTo === null ? 1 : 0)}° from ${second.name}${q.on ? this.setTo === null ? "\nOn your line" : "\nWhere your line meets it" : ""}\nClick to mark the place`);
        } else this.showReadout(p, "Now the other mark");
      }
    } else if (p) this.showReadout(p, "Click a mark, then another: the angle between them");
    g.restore();
  }

  /** The protractor's press: on the first line, or on the second when the first was clicked before; off every line it is taken up. */
  private layProtractor(p: { px: number; py: number }): void {
    const line = lineAt(this.targets, p, ERASER_MARGIN), a = this.angle;
    if (!line) this.angle = null;
    else if (a && !a.second && a.first !== line.key) a.second = line.key;
    else { this.angle = { first: line.key, second: null }; this.measuring = true; }
    this.dirty = true;
  }

  /** The button let go: on another line, that is the second; on the first still, it was a click, and the next click is the second. */
  private turnProtractor(p: { px: number; py: number }): void {
    const line = lineAt(this.targets, p, ERASER_MARGIN);
    if (this.angle && line && line.key !== this.angle.first) this.angle.second = line.key;
    this.dirty = true;
  }

  /** For the browser test: the angles the protractor shows, to the degree. */
  measured(): number[] { return this.shownAngles; }
  private shownAngles: number[] = [];

  /** Where on the sheet a place given by latitude and longitude lies on the canvas (the browser test). */
  screenAt(at: LatLon): { px: number; py: number } | null {
    const sheet = this.sheet, c = this.canvas;
    return sheet && this.view ? toScreen(this.view, c.clientWidth, c.clientHeight, local(sheet, at)) : null;
  }

  private sheetPoint(p: { px: number; py: number }): LatLon | null {
    const sheet = this.sheet, c = this.canvas;
    if (!sheet || !this.view) return null;
    return fromLocal(sheet, fromScreen(this.view, c.clientWidth, c.clientHeight, p));
  }

  private fill(line: string): void { this.filled = line; this.hooks.fill(line); }

  /** Light what is under the pointer, whatever the tool (T228): what the eraser, or a click of the right button, would take. */
  private light(): void {
    if (this.busy) return;
    // Where a click would put a waypoint nothing is lit: the ring is there, and the line beneath is to be had anywhere else along it.
    const t = this.pointer && !(this.offersCrossing() && this.freeCrossing(this.pointer)) && nearest(this.tool === "eraser" ? this.targets : this.targets.filter((x) => !this.inInk(x)), this.pointer, ERASER_MARGIN) || null, key = t ? `${t.kind}:${t.id}` : null;
    if (key === this.hover) return;
    this.hover = key; this.dirty = true;
    if (this.asked && this.asked !== key) this.unask();
    if (this.tool === "eraser") this.canvas.style.cursor = t ? "pointer" : "cell";
  }

  /** Her own plotted places and the track between them, in the master's red (the user's UAT, 2026-12-26): only the eraser takes one, and it asks first. */
  private inInk(t: { kind: string; id: string }): boolean { return t.kind === "pencil" && this.chart?.pencil.find((m) => m.id === t.id)?.kind === "position"; }

  /** The red mark the eraser has been put to once, and which a second click rubs out. */
  private asked: string | null = null;
  private unask(): void { this.asked = null; if (this.tool === "eraser") this.readoutEl.hidden = true; }

  /** The rule held to her latest pencilled place: the leg from there to the pointer, or to a printed mark near it. */
  private fromShip(): { a: LatLon; b: LatLon; when: string; toMark: string | null } | null {
    const own = this.ownAt, p = this.pointer;
    if (!own || !p) return null;
    const mark = this.printedAt[hit(this.printedAt, p, 12)], b = mark?.at ?? this.crossAt[hit(this.crossAt, p, 12)]?.at ?? this.sheetPoint(p);
    return b && { a: own.at, b, when: own.when, toMark: mark && !mark.far ? mark.name : null };
  }

  /** The leg from the ship pencilled where the button was let go: laid off from her place as it is pencilled now, and it stays there. */
  private layFromShip(): void {
    const r = this.fromShip();
    if (!r) return;
    const leg = this.legOf(r.a, r.b);
    if (leg.miles < 0.02) return;
    this.rule(r.a, r.b);
    this.fill(legOrder(leg, r.toMark));
  }

  private showReadout(p: { px: number; py: number }, words: string): void {
    this.readoutEl.hidden = false;
    this.readoutEl.textContent = words;
    this.readoutEl.style.left = `${p.px + 14}px`;
    this.readoutEl.style.top = `${p.py + 14}px`;
  }

  private startRule(p: { px: number; py: number }): void {
    const own = this.ownAt && hit([this.ownAt], p, 12) === 0 ? this.ownAt.at : null;
    const mark = this.printedAt[hit(this.printedAt, p, 12)];
    const a = own ?? mark?.at ?? this.crossAt[hit(this.crossAt, p, 12)]?.at ?? this.sheetPoint(p);
    if (!a) return;
    this.ruling = { a, b: a, fromOwn: !!own, fromMark: own ? null : mark?.name ?? null, toMark: null };
  }

  private moveRule(p: { px: number; py: number }): void {
    const r = this.ruling!, mark = this.printedAt[hit(this.printedAt, p, 12)], sheet = this.sheet, from = r.fromMark ? this.screenAt(r.a) : null;
    // Laid from one mark close by another, the rule lies against both.
    const over = !mark && from && sheet ? layOver(from, p, this.printedAt.filter((m) => m.name !== r.fromMark)) : null;
    const b = mark?.at ?? (over && fromLocal(sheet!, fromScreen(this.view!, this.canvas.clientWidth, this.canvas.clientHeight, over))) ?? this.crossAt[hit(this.crossAt, p, 12)]?.at ?? this.sheetPoint(p);
    if (!b) return;
    r.b = b; r.toMark = mark && !mark.far ? mark.name : null;
    if (over) r.over = over.name; else delete r.over;
    this.showReadout(p, [...ruleWords(this.legOf(r.a, r.b), r.fromMark), ...(over ? [`Laid over ${over.name}`] : []), ...(r.fromOwn ? this.timeLines(this.legOf(r.a, r.b).miles) : [])].join("\n"));
    this.dirty = true;
  }

  private endRule(p: { px: number; py: number }): void {
    const r = this.ruling!, from = this.screenAt(r.a);
    this.ruling = null;
    this.readoutEl.hidden = true;
    const leg = this.legOf(r.a, r.b);
    if (leg.miles < 0.02 || !from || Math.hypot(p.px - from.px, p.py - from.py) <= CROSSING_REACH) { this.dirty = true; if (leg.miles < 0.02) this.markCrossing(p); return; }
    this.rule(r.a, r.b);
    // A leg from her plotted position offers its order; the captain sends it or changes it.
    if (r.fromOwn) this.fill(legOrder(leg, r.toMark));
    this.dirty = true;
  }

  private legOf(a: LatLon, b: LatLon) {
    return sailing(this.sheet!, a, b);
  }

  /** The eraser, on what is lit: the mark, any line drawn from it, or its words (the user's UAT, 2026-12-18). */
  private eraseLit(p: { px: number; py: number }): void {
    const key = this.hover, t = key && this.targets.find((x) => `${x.kind}:${x.id}` === key);
    if (!key || !t) { this.unask(); return; }
    if (this.inInk(t) && this.asked !== key) { this.asked = key; this.showReadout(p, "Delete location fix?\nClick again to delete it"); return; }
    this.unask();
    this.rubOut(key);
  }

  /** A line of his own ruled from one place to another. */
  private rule(a: LatLon, b: LatLon): void { this.legs.push({ id: String(++this.legsRuled), a, b }); this.keepLegs(); }
  private keepLegs(): void { this.dirty = true; this.hooks.ruled(this.legs); }
  /** His lines as the game has kept them: when the page is loaded again, or another page has ruled one; none, in a new game. */
  setLegs(legs: readonly RuledLeg[]): void {
    this.legs = [...legs]; this.rubbed = [];
    this.legsRuled = Math.max(0, ...legs.map((l) => Number(l.id)));
    this.dirty = true;
  }

  /** Rub one thing out: a pencil mark in the world (a command, kept in the log); a leg of the page's own, here. */
  private rubOut(key: string): void {
    const t = this.targets.find((x) => `${x.kind}:${x.id}` === key);
    this.hover = null; this.dirty = true;
    if (!t) return;
    if (t.kind === "pencil") { this.hooks.send(`erase mark ${t.id}`); return; }
    if (t.kind === "waypoint") { this.hooks.send(`erase ${t.id}`); return; }
    const k = this.legs.findIndex((l) => l.id === t.id);
    if (k >= 0) { this.rubbed.push(...this.legs.splice(k, 1)); this.keepLegs(); }
  }

  /** Ctrl+Z: the last of his own legs rubbed out, ruled again; false when there is none. */
  bringBack(): boolean {
    const leg = this.rubbed.pop();
    if (!leg) return this.passages.bringBack();
    this.legs.push(leg); this.keepLegs();
    return true;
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
      // The close chart grows, whether it lies open or another page does.
      const open = this.page === "close", view = open ? this.view : this.views.get("close"), now = view && was && chart.sheet ? carryView(was, chart.sheet, view) : null;
      if (open) this.view = now; else if (now) this.views.set("close", now); else this.views.delete("close");
    }
    if (!this.bound && this.page !== "close") this.open("close");
    if (this.bar.hidden === this.bound) this.showBook();
    if (chart.sailing?.carries && !this.turnedTo) { this.turnedTo = true; this.open("channel"); }
    // The panel is made again only when what it says has changed, and then with the set he was reading open at the same place.
    // The waypoint he has just marked is come back from the server: its name is asked for, unless he marks where to go about.
    const fresh = this.marking && chart.waypoints?.find((w) => !this.marking!.has(w.id) && !w.tack);
    if (fresh) { this.marking = null; this.askName(fresh); }
    if (this.naming && !chart.waypoints?.some((w) => w.id === this.naming!.id)) this.closeNaming();
    this.showPanel();
    this.passages.set(chart.sailing, chart.set, !!this.hooks.home);
    this.dirty = true;
  }

  /** The line in ruled at the page: a leg of his own lying over both the marks it goes by, within a ship's breadth or two. */
  private lineRuled(): boolean {
    const chart = this.chart, sheet = chart?.sheet, two = chart?.plan?.line.map((id) => chart.printed.find((m) => m.id === id));
    if (!sheet || !two?.[0] || !two[1]) return false;
    return this.legs.some((l) => {
      const a = local(sheet, l.a), b = local(sheet, l.b), dx = b.e - a.e, dy = b.n - a.n, len = Math.hypot(dx, dy);
      return len > 0 && two.every((m) => { const q = local(sheet, m!), k = ((q.e - a.e) * dx + (q.n - a.n) * dy) / (len * len); return k > -0.02 && k < 1.02 && Math.abs((q.e - a.e) * dy - (q.n - a.n) * dx) / len < 0.015; });
    });
  }

  private showPanel(): void {
    const chart = this.chart!, ruled = this.lineRuled(), says = JSON.stringify([chart.plan ?? null, ruled, chart.orders, chart.directions ?? null, chart.written?.from ?? null, chart.written?.parts ?? null]);
    if (says !== this.panelKey) {
      this.panelKey = says;
      const top = this.panel.scrollTop;
      const toggled = (title: string, open: boolean) => {
        const was = this.openSet;
        this.openSet = openAfter(was, title, open);
        this.showOpen();
        if (this.openSet && this.openSet !== was) [...this.panel.querySelectorAll<HTMLDetailsElement>("details[data-title]")].find((d) => d.open)?.querySelector("summary")?.scrollIntoView({ block: "nearest" });
      };
      this.panel.replaceChildren(...planList(chart, ruled, this.hooks.plan, this.stepsOpen), ...ordersList(chart), ...foldedOrders(chart, toggled), ...directionsList(chart, toggled));
      this.showOpen();
      this.panel.scrollTop = top;
    }
  }

  /** Every set of directions shut but the open one. */
  private showOpen(): void {
    for (const d of this.panel.querySelectorAll<HTMLDetailsElement>("details[data-title]")) { const open = d.dataset.title === this.openSet; if (d.open !== open) d.open = open; }
  }

  /** The chart's coast from the server, or none on the open sea. */
  setCoast(coast: ChartCoast | null): void {
    this.coast = coast;
    this.dirty = true;
  }

  /** The sheet moved, if need be, till her latest pencilled place is clear of the tools, the panel and the page's edges. */
  private showHer(w: number, h: number): void {
    const sheet = this.sheet, own = this.herPlace();
    if (sheet && own && this.view) this.view = withPlace(this.view, w, h, local(sheet, own), { left: this.left + 40, top: 110, right: 40, bottom: 90 });
  }

  /** Her place by account as she runs on from the last one pencilled (by-account.ts), or none. */
  setAccount(a: ByAccount | null): void {
    if (JSON.stringify(a) !== JSON.stringify(this.account)) { this.account = a; this.dirty = true; }
  }

  /** The way she has on her, by the log on deck; below, the log as last hove goes before it (`speed`). */
  setSpeed(kn: number): void {
    if (kn !== this.kn) { this.kn = kn; this.dirty = true; }
  }

  private speed(): Speed | null {
    const log = this.chart?.log;
    return log ? { kn: log.drift ? 0 : log.kn, last: log.when } : this.kn === null ? null : { kn: this.kn };
  }

  /** The time to the end of a line at her speed now, and the set beside it, which is in neither the course nor the time (the user, 2026-12-28). */
  private timeLines(miles: number): string[] { return [timeWords(miles, this.speed()), setWords(this.chart?.set)]; }

  get shownAccount(): ByAccount | null { return this.account; }

  /** Where she is, as the chart has it: by account while that is shown, else the latest place pencilled. */
  private herPlace(): { lat: number; lon: number; when: string } | null {
    return this.account ? { lat: this.account.lat, lon: this.account.lon, when: clock(this.now) } : (this.chart ? latestPlace(this.chart.pencil) ?? null : null);
  }

  /** The game's time, so the regions of doubt grow: redrawn each game second at most. */
  setTime(t: number): void {
    if (Math.floor(t) !== Math.floor(this.now)) { this.now = t; this.dirty = true; }
  }

  draw(): void {
    const c = this.canvas, dpr = window.devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight;
    if (!w || !h) return;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); this.dirty = true; }
    if (!this.dirty && !this.away) return;
    this.dirty = false;
    if (this.away) { this.away = false; this.showHer(w, h); }
    if (this.chart?.plan) this.showPanel(); // a line he has ruled, or rubbed out, is ticked or not
    this.draws++;
    const g = c.getContext("2d")!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = PAPER;
    g.fillRect(0, 0, w, h);
    const chart = this.chart, sheet = this.sheet, wide = this.wide;
    if (this.page === "index") { this.layIndex(); return; }
    if (!chart || !sheet) {
      g.fillStyle = INK; g.font = `italic 18px ${SERIF}`; g.textAlign = "center";
      g.fillText("The chart is blank.", w / 2, h / 2);
      return;
    }
    const v = (this.view ??= fit(sheet, w, h, SHEET_PAD, this.left, wide ? w - roseOnPage(w).x + roseOnPage(w).r + 2 : 0));
    const at = (p: LatLon) => toScreen(v, w, h, local(sheet, p));
    drawGrid(g, sheet, wide ? { ...v, pxPerMile: v.pxPerMile * 0.66 } : v, h, at, this.coast?.graticule ?? { dLat: 0, dLon: 0 });
    // On a wide sheet the places of the level would lie in a heap: they are on it once it is brought near.
    const near1 = !wide || v.pxPerMile >= WIDE_NEAR, places = near1 ? chart.printed : chart.printed.filter((m) => m.kind === "marked");
    // What is drawn on the sheet stays within its neat line.
    const sw = at({ lat: sheet.south, lon: sheet.west }), ne = at({ lat: sheet.north, lon: sheet.east });
    g.save();
    g.beginPath(); g.rect(sw.px, ne.py, ne.px - sw.px, sw.py - ne.py); g.clip();
    if (wide) drawWide(g, wide, at);
    else if (this.coast) { drawCoast(g, this.coast, at, chart.notes ?? []); drawTitle(g, this.coast, at); }
    if (near1) {
      drawNotes(g, chart.notes ?? [], at);
      drawPilot(g, chart.pilot ?? [], at);
      drawCourse(g, chart, at);
    }
    if (chart.night && !wide) drawNightChart(g, chart, chart.night, at, sheet, v.pxPerMile);
    const names: LabelBox[] = [];
    // Every printed dot first, so that no name is written over another place's dot.
    names.push(...places.map((m) => dotBox(at(m))));
    const ports = wide ? drawNames(g, wide, at, names) : [];
    const along = this.legs.flatMap((l) => alongLine(at(l.a), at(l.b))), points = coursePoints(chart).map(at), course = !near1 ? [] : points.slice(1).flatMap((p, i) => alongLine(points[i]!, p));
    for (const m of places) names.push(drawPrinted(g, m, at(m), [...names, ...(m.kind === "marked" ? along : course)]));
    // His own waypoints, their names clear of the lines that meet at them and of the words along those.
    const waypoints = chart.waypoints ?? [], waypointBoxes = new Map<string, LabelBox>();
    names.push(...waypoints.map((m) => dotBox(at(m), 8)));
    for (const m of waypoints) { const box = drawPrinted(g, { ...m, name: m.tack ? `${m.name}: go about` : m.name, kind: "marked" }, at(m), [...names.filter((b) => !within(b, at(m))), ...along]); names.push(box); waypointBoxes.set(m.id, box); }
    if (near1) { drawCasts(g, chart.casts ?? [], at); drawAnchors(g, chart.anchors ?? [], at, v.pxPerMile); }
    const drawn = drawPencil(g, chart.pencil, at, v.pxPerMile, this.now, names, this.account && { ...this.account, when: clock(this.now) });
    // Her latest pencilled place, and the rule held to it: laid out afresh each time, so it moves with her as she is plotted on.
    const own = this.herPlace();
    this.ownAt = own ? { ...at(own), at: { lat: own.lat, lon: own.lon }, when: own.when } : null;
    this.printedAt = [...places, ...waypoints].map((m) => ({ ...at(m), name: spoken(m.name), at: { lat: m.lat, lon: m.lon } }));
    // The sheet's own ports and headlands the tools go to as well; no order names them, since the level knows nothing of them.
    for (const m of ports) this.printedAt.push({ ...at(m), name: m.name, at: { lat: m.lat, lon: m.lon }, far: true });
    const held = this.tool === "rule-ship" && this.pointer && !this.ruling && (!this.busy || this.laying) ? this.fromShip() : null;
    if (held) this.showReadout(this.pointer!, [`${readout(this.legOf(held.a, held.b))}, from her place at ${held.when}`, ...this.timeLines(this.legOf(held.a, held.b).miles)].join("\n"));
    else if (this.tool === "rule-ship" && this.pointer && !own) this.showReadout(this.pointer, "Her place is not pencilled on the chart.");
    else if (this.tool === "rule-ship" && !this.ruling) this.readoutEl.hidden = true;
    const ruling = this.ruling ?? held;
    for (const l of [...this.legs, ...(ruling ? [{ id: "ruling", ...ruling }] : [])]) names.push(...drawLeg(g, at(l.a), at(l.b), this.legOf(l.a, l.b), `leg:${l.id}`, names));
    this.crossAt = this.lineCrossings(sheet, drawn, at);
    const near = this.pointer && (this.tool === "tacks" || this.tool === "rule-ship" || this.tool === "passage" || this.ruling) ? this.crossAt[hit(this.crossAt, this.pointer, 12)] : undefined;
    if (near) { g.save(); g.strokeStyle = HOVER; g.lineWidth = 2; g.beginPath(); g.arc(near.px, near.py, 9, 0, 2 * Math.PI); g.stroke(); g.restore(); }
    this.offerCrossing(g);
    this.placeNaming();
    g.restore();
    const rose = roseOnPage(w);
    this.rose.draw(g, rose.x, rose.y, rose.r);
    drawRoseWind(g, rose.x, rose.y, rose.r * STAR, chart.wind ?? null);
    drawRoseHead(g, rose.x, rose.y, rose.r, chart.heading);
    if (!this.hooks.home) drawRosePanel(g, rosePanel(chart), w - 12, rose.y + rose.r + 18);
    drawScale(g, v.pxPerMile, 20, h - 74);
    if (chart.night && !wide) drawNightWords(g, chart, chart.night, sheet, h);
    // Where things were drawn, for the pointer.
    this.targets = [
      ...chart.pencil.map((m): Target => ({ kind: "pencil", id: m.id, ...at(m.kind === "bearing" ? m.from : m), ...drawn.get(m.id) })),
      ...this.legs.map((l): Target => { const a = at(l.a), b = at(l.b); return { kind: "leg", id: l.id, px: (a.px + b.px) / 2, py: (a.py + b.py) / 2, segs: [[a.px, a.py, b.px, b.py]] }; }),
      ...waypoints.map((m): Target => ({ kind: "waypoint", id: spoken(m.name), ...at(m), box: waypointBoxes.get(m.id)! })),
      ...places.filter((m) => m.kind === "marked").map((m): Target => ({ kind: "waypoint", id: m.name, ...at(m) })),
    ];
    this.drawProtractor(g);
    this.drawTacks(g, sheet, at);
    this.drawStation(g, sheet, at);
    this.written = names;
    this.drawPassages(g, at);
    // The sheet may have moved under the pointer, or a mark gone: what is under it now.
    this.light(); this.dirty = false;
    // The item under the pointer, drawn over in blue chalk: its lines, a ring at its point, and its words.
    const lit = this.hover ? this.targets.find((t) => `${t.kind}:${t.id}` === this.hover) : undefined;
    if (lit) drawHover(g, lit);
  }

  /** The index: a small picture of each page, its name, what it covers, and whether she is on it. Made again when it says something else. */
  private layIndex(): void {
    const here = this.herPlace(), sheet = this.chart?.sheet ?? null;
    const cards: IndexCard[] = pagesFor(here).filter((p) => p !== "index").map((id) => { const w = wideOf(id); return w ? { id, name: w.name, covers: w.covers, sheet: w.sheet, coast: w.coast } : { id, name: this.hooks.home?.name ?? "The close chart", covers: this.hooks.home?.covers ?? "The water about her, with all that is pencilled", sheet, coast: this.coast }; });
    const key = JSON.stringify([cards.map((c) => c.id), sheet, here && [here.lat.toFixed(2), here.lon.toFixed(2)], !!this.coast]);
    if (key === this.indexKey) return;
    this.indexKey = key;
    drawIndex(this.index, cards, here);
  }

  /** Where his own lines and the bearings pencilled cross one another. */
  private lineCrossings(sheet: PageSheet, drawn: Drawn, at: (p: LatLon) => { px: number; py: number }): { px: number; py: number; at: LatLon }[] {
    const c = this.canvas, segs: Seg[] = this.lineSegs = this.legs.map((l) => { const a = at(l.a), b = at(l.b); return [a.px, a.py, b.px, b.py] as const; });
    for (const m of this.chart?.pencil ?? []) if (m.kind === "bearing") segs.push(...(drawn.get(m.id)?.segs ?? []));
    return crossings(segs).map((p) => ({ ...p, at: fromLocal(sheet, fromScreen(this.view!, c.clientWidth, c.clientHeight, p)) }));
  }

  /** The protractor: a little one by the pointer, the lines it is laid on drawn over, and the four angles where they cross. */
  private drawProtractor(g: CanvasRenderingContext2D): void {
    this.shownAngles = [];
    if (this.tool !== "protractor") return;
    const p = this.pointer, find = (key: string | null): Line | null => {
      if (!key) return null;
      for (const t of this.targets) { const i = (t.segs ?? []).findIndex((_, k) => `${t.kind}:${t.id}:${k}` === key); if (i >= 0) return { key, seg: t.segs![i]! }; }
      return null;
    };
    const first = find(this.angle?.first ?? null);
    if (this.angle && !first) this.angle = null; // rubbed out
    const under = p ? lineAt(this.targets, p, ERASER_MARGIN) : null, second = find(this.angle?.second ?? null) ?? (first && under && under.key !== first.key ? under : null);
    g.save();
    g.strokeStyle = HOVER; g.lineWidth = 2.5; g.lineCap = "round";
    for (const l of [first, second]) if (l) { g.beginPath(); g.moveTo(l.seg[0], l.seg[1]); g.lineTo(l.seg[2], l.seg[3]); g.stroke(); }
    let words = first ? "Now the other line" : "Click a line, then another; or drag from one to the other";
    if (first && second) {
      const at = crossingOf(first.seg, second.seg), angles = anglesAt(first.seg, second.seg).map((a) => ({ ...a, deg: Math.round(a.deg) }));
      if (!at) words = "They run the same way: no angle between them";
      else {
        this.shownAngles = angles.map((a) => a.deg);
        const [a, b] = [Math.min(...this.shownAngles), Math.max(...this.shownAngles)];
        words = a === b ? "Square: 90° on every side" : `${a}° and ${b}°`;
        drawAngles(g, at, [first.seg, second.seg], angles);
      }
    }
    if (p) { drawLittleProtractor(g, p.px, p.py - 16); this.showReadout(p, words); }
    g.restore();
  }
}

/** Boxes along a line he has ruled (px), wide enough for the words beside it, near its ends, where a name might be written. */
function alongLine(a: { px: number; py: number }, b: { px: number; py: number }): LabelBox[] {
  const d = Math.hypot(b.px - a.px, b.py - a.py), out: LabelBox[] = [];
  for (let s = 16; s < d - 8; s += 14) if (s < 170 || d - s < 170) out.push(dotBox({ px: a.px + ((b.px - a.px) * s) / d, py: a.py + ((b.py - a.py) * s) / d }, 7));
  return out;
}
const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
const within = (b: LabelBox, p: { px: number; py: number }) => p.px >= b.x0 && p.px <= b.x1 && p.py >= b.y0 && p.py <= b.y1;

/** The wind blowing down the middle of the wedge onto the place she starts from. */
function drawWindArrow(g: CanvasRenderingContext2D, s: { px: number; py: number }, from: number, r: number): void {
  const a = (from * Math.PI) / 180, u = { x: Math.sin(a), y: -Math.cos(a) }, far = { x: s.px + u.x * (r - 8), y: s.py + u.y * (r - 8) }, tip = { x: s.px + u.x * r * 0.4, y: s.py + u.y * r * 0.4 };
  g.save();
  g.strokeStyle = g.fillStyle = "rgba(110, 80, 20, 0.95)"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(far.x, far.y); g.lineTo(tip.x, tip.y); g.stroke();
  g.beginPath(); g.moveTo(tip.x, tip.y); g.lineTo(tip.x + u.x * 10 - u.y * 5, tip.y + u.y * 10 + u.x * 5); g.lineTo(tip.x + u.x * 10 + u.y * 5, tip.y + u.y * 10 - u.x * 5); g.closePath(); g.fill();
  g.restore();
}

/** The four angles about a crossing: each arc with its figure, and the lines produced to it where they stop short. */
function drawAngles(g: CanvasRenderingContext2D, at: { px: number; py: number; on: boolean }, segs: readonly Seg[], angles: readonly { deg: number; towards: number }[]): void {
  const rad = (d: number) => ((d - 90) * Math.PI) / 180;
  g.save();
  if (!at.on) {
    g.lineWidth = 1; g.setLineDash([5, 5]);
    for (const s of segs) { const end = Math.hypot(s[0] - at.px, s[1] - at.py) < Math.hypot(s[2] - at.px, s[3] - at.py) ? [s[0], s[1]] as const : [s[2], s[3]] as const; g.beginPath(); g.moveTo(end[0], end[1]); g.lineTo(at.px, at.py); g.stroke(); }
    g.setLineDash([]);
  }
  g.font = `bold 13px ${SERIF}`; g.textAlign = "center"; g.textBaseline = "middle";
  angles.forEach((a, i) => {
    const r = i % 2 ? 26 : 32, half = a.deg / 2, out = r + 18 + (a.deg < 40 ? 16 : 0), mid = rad(a.towards);
    g.strokeStyle = HOVER; g.lineWidth = 1.5;
    g.beginPath(); g.arc(at.px, at.py, r, rad(a.towards - half), rad(a.towards + half)); g.stroke();
    const x = at.px + Math.cos(mid) * out, y = at.py + Math.sin(mid) * out;
    g.strokeStyle = PAPER; g.lineWidth = 4; g.lineJoin = "round"; g.strokeText(`${a.deg}°`, x, y);
    g.fillStyle = INK; g.fillText(`${a.deg}°`, x, y);
  });
  g.restore();
}

/** The brass protractor held over the pointer: a half circle with its divisions. */
function drawLittleProtractor(g: CanvasRenderingContext2D, x: number, y: number): void {
  const r = 13;
  g.save();
  g.strokeStyle = INK; g.fillStyle = "rgba(214, 178, 94, 0.55)"; g.lineWidth = 1.2; g.setLineDash([]);
  g.beginPath(); g.arc(x, y, r, Math.PI, 2 * Math.PI); g.closePath(); g.fill(); g.stroke();
  g.lineWidth = 0.8; g.beginPath();
  for (let d = 30; d < 180; d += 30) { const a = Math.PI + (d * Math.PI) / 180; g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4)); }
  g.stroke();
  g.restore();
}

/** How heavy each weight of lead lies: its share of the line's darkness, and of its width. */
const LEAD: readonly (readonly [number, number])[] = [[0.4, 0.75], [0.6, 0.95], [0.78, 1.15], [0.92, 1.35]];
/** A leg is written at both ends when it is longer than this, the words so far in from each end (px). */
const ENDS_FROM = 110, END_IN = 46;
/** A pencil line's width (px), and how far to each side its rough edge lies. */
const LEAD_WIDTH = 1.6, EDGE = 0.95;

/**
 * A line in soft pencil (T228): the grain of `pencilGrain`, the same each frame for the same `id`, over a faint smudge, with
 * crumbs of lead along both its edges. `dash`, in pieces of the grain, drawn and left out. All of it keeps to the ruled line,
 * so a bearing is read true.
 */
function pencilLine(g: CanvasRenderingContext2D, a: { px: number; py: number }, b: { px: number; py: number }, id: string, dash?: readonly [number, number]): void {
  const seed = seedOf(id), w = g.canvas.clientWidth, h = g.canvas.clientHeight, faint = g.globalAlpha, len = Math.hypot(b.px - a.px, b.py - a.py) || 1;
  const nx = (-(b.py - a.py) / len) * EDGE, ny = ((b.px - a.px) / len) * EDGE;
  const body = pencilGrain(a, b, seed, w, h, dash), crumbs = pencilGrain(a, b, seed ^ 0x3c6ef372, w, h, dash);
  const lay = (pieces: readonly GrainPiece[], dark: number, wide: number, dx = 0, dy = 0) => {
    g.globalAlpha = faint * dark; g.lineWidth = wide;
    g.beginPath();
    for (const p of pieces) { g.moveTo(p.x0 + dx, p.y0 + dy); g.lineTo(p.x1 + dx, p.y1 + dy); }
    g.stroke();
  };
  g.save();
  g.setLineDash([]);
  lay(body, 0.13, LEAD_WIDTH * 2.6);
  for (let k = 0; k < WEIGHTS; k++) lay(body.filter((p) => p.weight === k), LEAD[k]![0], LEAD_WIDTH * LEAD[k]![1]);
  lay(crumbs.filter((p) => p.weight === 0), 0.5, 0.8, nx, ny);
  lay(crumbs.filter((p) => p.weight === WEIGHTS - 1), 0.5, 0.8, -nx, -ny);
  g.restore();
}

/** A leg laid off with the rule: a pencil line with its distance along it and the bearing of each end from the other written there; on a short one, the bearing out alone. Clear of the words `placed` already; its own are given back. */
function drawLeg(g: CanvasRenderingContext2D, a: { px: number; py: number }, b: { px: number; py: number }, leg: Leg, id: string, placed: readonly LabelBox[]): LabelBox[] {
  g.save();
  g.strokeStyle = PENCIL; g.fillStyle = PENCIL; g.font = `italic 12px ${SERIF}`;
  pencilLine(g, a, b, id);
  g.textAlign = "center";
  const len = Math.hypot(b.px - a.px, b.py - a.py), both = len > ENDS_FROM, rimmed = (words: string, x: number, y: number) => { g.save(); g.strokeStyle = PAPER; g.lineWidth = 3; g.lineJoin = "round"; g.strokeText(words, x, y); g.restore(); g.fillText(words, x, y); };
  const boxes: LabelBox[] = [];
  if (!both) rimmed(readout(leg), (a.px + b.px) / 2, (a.py + b.py) / 2 - 6);
  else {
    const ends = endWords(leg.bearing), u = { x: (b.px - a.px) / len, y: (b.py - a.py) / len };
    const inward = Math.min(END_IN, len * 0.2);
    const write = (words: string, end: { px: number; py: number }, way: { x: number; y: number }, from: number) => {
      const l = wordsOnLeg(end, way, from, from + len * 0.25, g.measureText(words).width, 11, [...placed, ...boxes]);
      boxes.push(l.box); rimmed(words, l.x, l.y);
    };
    write(ends.from, a, u, inward); write(ends.to, b, { x: -u.x, y: -u.y }, inward); write(distanceWords(leg.miles), a, u, len / 2);
  }
  g.restore();
  return boxes;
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
 * What the pilot has put in, in pencil and in his own upright hand (T219): a cross for a rock, one struck out where the print
 * has a rock that is not there, a line for a ledge, broken for the edge of the drying ground and the clear water in.
 */
function drawPilot(g: CanvasRenderingContext2D, notes: NonNullable<ChartFrame["pilot"]>, at: (p: LatLon) => { px: number; py: number }): void {
  if (!notes.length) return;
  g.save();
  g.strokeStyle = g.fillStyle = PENCIL; g.font = `11px ${SERIF}`; g.textAlign = "left"; g.textBaseline = "middle";
  const points = notes.map((n) => n.at.map(at)), words = pilotWordsAt(notes, points);
  notes.forEach((n, k) => {
    const [a, b] = points[k]!, w = words[k];
    if (b) pencilLine(g, a!, b, `pilot:${n.id}`, n.kind === "ledge" ? undefined : [2, 2]);
    else {
      const r = n.kind === "no-rock" ? 6 : 3.5, turn = n.kind === "no-rock" ? 1 : 0; // struck through, or a plain cross
      const arm = (dx: number, dy: number) => pencilLine(g, { px: a!.px - dx, py: a!.py - dy }, { px: a!.px + dx, py: a!.py + dy }, `pilot:${n.id}:${dx}:${dy}`);
      if (turn) { arm(r, r); arm(r, -r); } else { arm(r, 0); arm(0, r); }
    }
    if (!w) return;
    g.lineWidth = 3; g.strokeStyle = PAPER; g.strokeText(n.words, w.px, w.py); // rimmed in paper, to read over the print
    g.strokeStyle = PENCIL; g.fillText(n.words, w.px, w.py);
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

/**
 * Among the French fleet by night (the-false-lights.md, "On the pages"): the first lieutenant's shading. From each ship that cannot
 * tell her admiral's lanterns, the wedge about the line to him, and on past him, in which a light of ours would pass for his: the more of them
 * lie over one another, the darker, and there is the place to signal from. Worked from the pencil, and as old as it is.
 */
function drawNightChart(g: CanvasRenderingContext2D, chart: ChartFrame, night: NonNullable<ChartFrame["night"]>, at: (p: LatLon) => { px: number; py: number }, sheet: NonNullable<ChartFrame["sheet"]>, ppm: number): void {
  const miles: Record<string, { x: number; y: number }> = {}, points: Record<string, { px: number; py: number }> = {};
  for (const m of marksTogether(chart.pencil, night.admiral)) { const p = local(sheet, m); miles[m.of] = { x: p.e, y: p.n }; points[m.of] = at(m); }
  const him = points[night.admiral];
  if (!him) return;
  g.save();
  const rad = (d: number) => ((d - 90) * Math.PI) / 180;
  for (const w of believedAt(night, miles)) {
    const s = points[w.id]!;
    g.fillStyle = "rgba(38, 92, 70, 0.11)";
    g.beginPath(); g.arc(s.px, s.py, w.to * ppm, rad(w.bearing - w.half), rad(w.bearing + w.half)); g.arc(s.px, s.py, w.from * ppm, rad(w.bearing + w.half), rad(w.bearing - w.half), true); g.closePath(); g.fill();
    g.strokeStyle = "rgba(38, 92, 70, 0.55)"; g.lineWidth = 0.8; g.setLineDash([5, 4]);
    g.beginPath(); g.moveTo(s.px, s.py); g.lineTo(him.px, him.py); g.stroke();
  }
  g.setLineDash([]); g.strokeStyle = PENCIL; g.lineWidth = 1.2;
  g.beginPath(); g.arc(him.px, him.py, 8, 0, 2 * Math.PI); g.stroke();
  g.fillStyle = PENCIL; g.font = `italic 12px ${SERIF}`; g.textAlign = "left";
  if (night.place) {
    const p = { px: him.px + (night.place.east / 1852) * ppm, py: him.py - (night.place.north / 1852) * ppm };
    g.setLineDash([3, 3]); g.beginPath(); g.arc(p.px, p.py, 9, 0, 2 * Math.PI); g.stroke(); g.setLineDash([]);
    g.fillText("where the master is taking her", p.px + 13, p.py + 15);
  }
  g.restore();
}

/** What the shading is, and who would be taken in from our own place, written off the sheet at the table's edge. */
function drawNightWords(g: CanvasRenderingContext2D, chart: ChartFrame, night: NonNullable<ChartFrame["night"]>, sheet: NonNullable<ChartFrame["sheet"]>, h: number): void {
  const miles: Record<string, { x: number; y: number }> = {};
  for (const m of marksTogether(chart.pencil, night.admiral)) { const p = local(sheet, m); miles[m.of] = { x: p.e, y: p.n }; }
  if (!miles[night.admiral]) return;
  g.save(); g.fillStyle = PENCIL; g.font = `italic 13px ${SERIF}`; g.textAlign = "left"; g.lineJoin = "round";
  const own = chart.pencil.filter((m): m is Extract<ChartPencil, { kind: "position" }> => m.kind === "position").sort((a, b) => a.t - b.t).at(-1), here = own ? local(sheet, own) : null;
  const n = here ? inLineOf(night, miles, { x: here.e, y: here.n }).map((id) => chart.pencil.find((m) => m.of === id)?.name.replace(/^the /, "") ?? id) : [];
  const words = ["Shaded: there, a light of ours would pass with some of them for", "their admiral's, beyond him as well as between. The darker, the more.", n.length ? `As pencilled, from our place: ${n.join(", ")}.` : "As pencilled, from our place: none of them."];
  g.strokeStyle = PAPER; g.lineWidth = 3; words.forEach((l, i) => { g.strokeText(l, 20, h - 150 + 16 * i); g.fillText(l, 20, h - 150 + 16 * i); });
  g.restore();
}

function coursePoints(chart: ChartFrame): LatLon[] {
  const c = chart.course, mark = (id: string) => chart.printed.find((p) => p.id === id);
  if (!c) return [];
  const mid = (ends: readonly [string, string] | null) => {
    const a = ends && mark(ends[0]), b = ends && mark(ends[1]);
    return a && b ? { lat: (a.lat + b.lat) / 2, lon: (a.lon + b.lon) / 2 } : null;
  };
  return [mid(c.start), ...c.legs.map((l) => (l.kind === "mark" ? mark(l.mark) ?? null : mid(l.ends))), mid(c.finish)].filter((p): p is LatLon => !!p);
}
function drawCourse(g: CanvasRenderingContext2D, chart: ChartFrame, at: (p: LatLon) => { px: number; py: number }): void {
  const c = chart.course;
  if (!c) return;
  const mark = (id: string) => chart.printed.find((p) => p.id === id), points = coursePoints(chart);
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
  // A place he has marked for himself is in pencil: a ring with a dot in it, where his lines cross.
  if (m.note) {
    // The pilot's: a cross, and beside it the name and what he says of it.
    drawCross(g, s, m.name.length);
    g.fillStyle = CHARCOAL; g.textAlign = "left"; g.font = `italic 13px ${SERIF}`;
    const wide = Math.max(g.measureText(m.name).width, g.measureText(m.note).width * 0.9), mine = dotBox(s), l = placeLabel(s, wide, 25, placed.filter((b) => b.x0 !== mine.x0 || b.y0 !== mine.y0));
    if (l.leader) { const e = leaderEnd(s, l.box); g.save(); g.strokeStyle = CHARCOAL; g.lineWidth = 0.7; g.beginPath(); g.moveTo(s.px, s.py); g.lineTo(e.px, e.py); g.stroke(); g.restore(); }
    g.fillText(m.name, l.x, l.y - 13); g.font = `italic 11.5px ${SERIF}`; g.fillText(m.note, l.x, l.y);
    return l.box;
  }
  const own1 = m.kind === "marked", lead = own1 ? PENCIL : INK;
  g.fillStyle = lead; g.strokeStyle = lead; g.lineWidth = 1.5;
  if (own1) { g.beginPath(); g.arc(s.px, s.py, 7, 0, 2 * Math.PI); g.stroke(); }
  g.beginPath();
  if (own1) g.arc(s.px, s.py, 2, 0, 2 * Math.PI); else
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
function drawPencil(g: CanvasRenderingContext2D, pencil: ChartPencil[], at: (p: LatLon) => { px: number; py: number }, ppm: number, now: number, names: readonly LabelBox[] = [], account: (ByAccount & { when: string }) | null = null): Drawn {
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
  const ring = (p: LatLon, doubt: number | undefined, ink: string) => {
    const r = doubt ? doubtCircle(doubt, ppm) : null;
    if (!r) return;
    const s = at(p); g.save(); g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 1.3; g.setLineDash([7, 5]);
    g.beginPath(); g.arc(s.px, s.py, r, 0, 2 * Math.PI); g.globalAlpha = 0.05; g.fill(); g.globalAlpha = 0.8; g.stroke(); g.restore();
  };
  // Run on from it by account, the circle goes with her: that of a fix stays to show what the reckoning began from; that of a place only reckoned is done with.
  if (latest && (latest.fixed || !account)) ring(latest, latest.doubt, latest.fixed ? TRACK : RECKONED);
  if (account) ring(account, account.doubt, RECKONED);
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
      // A fix by bearings, a circle with a dot in her track's red ink; a position by reckoning, a cross in blue.
      const s = at(m);
      g.save(); g.strokeStyle = g.fillStyle = m.fixed ? TRACK : RECKONED; g.lineWidth = 2;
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
        pencilLine(g, s, end, m.id);
        line(m.id, s, end);
      }
      write(m.id, `${pencilName(m)}, ${m.when}`, s.px + 8, s.py - 6);
    } else {
      const a = at(m.from), b = at(alongBearing(m.from, m.bearing, 12));
      pencilLine(g, a, b, m.id, [4, 2]);
      line(m.id, a, b);
      // A mark on the land he took the bearing of: its line runs back from it to the ship, and the figure is the one he read.
      const read = m.by === "glass" ? m.bearing + 180 : m.bearing;
      const said = `${m.name}, ${String(Math.round(read) % 360).padStart(3, "0")}°, ${m.when}`, far = Math.hypot(b.px - a.px, b.py - a.py) || 1, out = Math.min(far, 160);
      const t = bearingWordsAt(a, { x: (b.px - a.px) / far, y: (b.py - a.py) / far }, out, Math.min(far, 400), g.measureText(said).width, 12, placed);
      write(m.id, said, t.x, t.y);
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
    g.fillStyle = own.find((m) => m.id === f.latest)?.fixed ? TRACK : RECKONED;
    const box = write(f.latest, text, l.x, l.y);
    // A folded position with no leg of its own is erased by the words too.
    for (const id of f.ids) if (id !== f.latest && !drawn.get(id)?.segs.length) of(id).box = box;
  }
  // Her place now by account: a cross, the run from the last place pencilled to it broken, and the time by it. It is no mark to be rubbed out: it is not written yet.
  if (account) {
    const s = at(account), from = latest && at(latest);
    g.strokeStyle = g.fillStyle = RECKONED;
    if (from) { g.save(); g.lineWidth = 1.4; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(from.px, from.py); g.lineTo(s.px, s.py); g.stroke(); g.restore(); }
    g.lineWidth = 2.4; g.beginPath(); g.moveTo(s.px - 6, s.py - 6); g.lineTo(s.px + 6, s.py + 6); g.moveTo(s.px - 6, s.py + 6); g.lineTo(s.px + 6, s.py - 6); g.stroke();
    const text = accountWords(account), l = placeLabel({ px: s.px, py: s.py + TIME_DROP }, g.measureText(text).width, 11, placed);
    write("account", text, l.x, l.y);
  }
  g.restore();
  return drawn;
}

/** What the eraser or the right button would take, drawn over in blue chalk: its lines, a ring at its point, a box round its words. Never the ink. */
function drawHover(g: CanvasRenderingContext2D, t: Target): void {
  g.save();
  g.strokeStyle = HOVER; g.lineWidth = 3.5; g.lineCap = "round";
  for (const [ax, ay, bx, by] of t.segs ?? []) { g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); }
  g.lineWidth = 2;
  g.beginPath(); g.arc(t.px, t.py, 8, 0, 2 * Math.PI); g.stroke();
  if (t.box) g.strokeRect(t.box.x0, t.box.y0, t.box.x1 - t.box.x0, t.box.y1 - t.box.y0);
  g.restore();
}

/** Her head by the tell-tale compass (T153): an ink arrow from the rose's centre, north up. */
function drawRoseHead(g: CanvasRenderingContext2D, x: number, y: number, r: number, heading: number | undefined): void {
  if (heading === undefined) return;
  const a = (heading * Math.PI) / 180, dx = Math.sin(a), dy = -Math.cos(a), len = r * 0.86 - 9, hx = x + dx * len, hy = y + dy * len;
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

/** The sailing directions for this coast (T104), under the orders: each set folded, its title and source showing. `toggled` is told of each opened or shut. */
function directionsList(chart: ChartFrame, toggled: (title: string, open: boolean) => void): HTMLElement[] {
  if (!chart.directions?.length) return [];
  const box = document.createElement("section");
  box.className = "directions";
  const head = document.createElement("h4");
  head.textContent = "Sailing directions";
  box.append(head);
  for (const d of chart.directions) box.append(folded(d.title, `${d.title} (${d.source})`, d.text, toggled));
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

/** The last of her places pencilled on the chart. */
const clock = (t: number): string => clockWithSeconds(t).slice(0, 5);

function latestPlace(pencil: ChartPencil[]): Extract<ChartPencil, { kind: "position" }> | undefined {
  return pencil.filter((m): m is Extract<ChartPencil, { kind: "position" }> => m.kind === "position").sort((a, b) => b.t - a.t)[0];
}
