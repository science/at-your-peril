/**
 * The passages he has laid off (docs/design/the-chart-book.md, 4): the one in hand, the list beside the chart with each one's miles and hours, and two or three set
 * side by side. His own scratch work, like his ruled lines. Nothing here puts one before another or says which to take: they stand in the order he laid them.
 */
import { compassName } from "../../../src/core/angles.ts";
import type { ChartSet } from "../../../src/present/beat-frame.ts";
import type { Craft, SailingFrame } from "../../../src/present/sailing-frame.ts";
import { PAPER, SERIF } from "./chart-paper.ts";
import { dotBox, labelRoom, placeLabel, setWords, type LabelBox, type LatLon } from "./chart.ts";
import { byWords, hoursWords, landWords, layOff, legWords, linesFor, milesWords, nameFor, type Laid, type Passage, type PassageLine } from "./passage.ts";

/** So many at most stand side by side. */
const SIDE_BY_SIDE = 3;
/** The one in hand, in blue chalk as the other tools have theirs. */
const IN_HAND = "rgba(30, 110, 210, 0.85)";
/** A passage's line (px). */
const WIDTH = 2.2;
type Px = { px: number; py: number };

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text?: string, cls?: string): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; };
/** A short piece of a passage's own line, to know it by on the sheet. */
function swatch(l: PassageLine): SVGSVGElement {
  const ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg"), line = document.createElementNS(ns, "line");
  for (const [k, v] of Object.entries({ class: "line", width: 44, height: 10, "aria-hidden": "true" })) svg.setAttribute(k, String(v));
  for (const [k, v] of Object.entries({ x1: 3, y1: 5, x2: 41, y2: 5, stroke: l.ink, "stroke-width": WIDTH, "stroke-linecap": "round", "stroke-dasharray": l.dash.join(" ") })) line.setAttribute(k, String(v));
  svg.append(line);
  return svg;
}
const button = (words: string, title: string, press: () => void): HTMLButtonElement => { const b = el("button", words); b.type = "button"; b.title = title; b.addEventListener("click", press); return b; };

export class PassageDesk {
  list: Passage[] = [];
  /** The one he is laying off now: its points so far. */
  private inHand: { points: LatLon[]; other: boolean[] } | null = null;
  private rubbed: Passage[] = [];
  private chosen = "ship";
  private ticked: string[] = [];
  private sailing: SailingFrame | undefined;
  private drift: ChartSet | undefined;
  private open = false;
  private key = "";

  /** `panel` lies over the captain's aims and orders, at the left, where no sheet is: the list in it, and under that `beside`, those set side by side. `laidDown`: he has done with it. `send`: an order, where a passage may be carried out. */
  constructor(private readonly panel: HTMLElement, private readonly listed: HTMLElement, private readonly beside: HTMLElement, private readonly changed: (list: readonly Passage[]) => void, private readonly redraw: () => void, private readonly laidDown: () => void, private readonly send: (line: string) => void) {
    // While he writes a name the page's keys are not for him.
    panel.addEventListener("keydown", (k) => { if ((k.target as HTMLElement).tagName === "INPUT") { k.stopPropagation(); if (k.key === "Enter" || k.key === "Escape") { k.preventDefault(); (k.target as HTMLElement).blur(); } } });
    panel.addEventListener("focusout", () => setTimeout(() => this.show(), 0));
  }

  /** What is known of each vessel's sailing, as the chart was last sent, and of the set, or that there are `tides` and none of them is told; and whether the tool is taken up. */
  set(sailing: SailingFrame | undefined, drift: ChartSet | undefined, tides = false): void { this.sailing = sailing; this.drift = drift; this.tides = tides; this.show(); }
  /** At the chart of the bay no set is given, for there is no one hour that it would be of. */
  private tides = false;
  private setWords(): string { return this.tides ? "The tides are not allowed for" : setWords(this.drift); }
  use(open: boolean): void { this.open = open; if (!open) this.inHand = null; this.show(); }
  get laying(): boolean { return !!this.inHand; }

  private craftFor(id: string): Craft | null { return this.sailing?.craft.find((c) => c.id === id) ?? null; }
  private craft(): Craft | null { return this.craftFor(this.chosen) ?? this.sailing?.craft[0] ?? null; }
  /** A passage as its vessel would sail it now: worked out again only when it, or she, or the wind has changed, since the sheet is drawn at every move of the pointer. */
  laid(p: Passage): Laid | null {
    const c = this.craftFor(p.craft); if (!c || !this.sailing) return null;
    const by = JSON.stringify([c, this.sailing.wind]), was = this.worked.get(p); if (was?.by === by) return was.laid;
    const laid = layOff(p, c, this.sailing.wind); this.worked.set(p, { by, laid }); return laid;
  }
  private readonly worked = new WeakMap<Passage, { by: string; laid: Laid }>();

  /** A click: the next point; on the last point again, the end of it. `name`: what stands there, if the chart names it. */
  click(at: LatLon, other: boolean, again: boolean, name: string | null): void {
    if (!this.sailing) return;
    if (!this.inHand) { this.inHand = { points: [at], other: [] }; this.show(); return; }
    if (again) { this.done(); return; }
    this.inHand.points.push(at); this.inHand.other.push(other); this.endName = name;
    this.show();
  }
  private endName: string | null = null;

  /** Where the last point of the one in hand is, to tell a click on it. */
  get last(): LatLon | null { return this.inHand?.points.at(-1) ?? null; }

  /** It is finished and goes into the list. */
  done(): void {
    const h = this.inHand, c = this.craft();
    this.inHand = null;
    if (h && c && h.points.length > 1) {
      const id = String(Math.max(0, ...[...this.list, ...this.rubbed].map((p) => Number(p.id))) + 1);
      this.list = [...this.list, { id, name: nameFor(this.endName ? `To ${this.endName}` : `Passage ${id}`, this.list), craft: c.id, of: c.name, points: h.points, other: h.other }];
      this.changed(this.list);
    }
    this.endName = null;
    this.show();
  }
  takeBack(): void { const h = this.inHand; if (!h) return; h.points.pop(); h.other.pop(); this.endName = null; if (!h.points.length) this.inHand = null; this.show(); }
  letGo(): void { this.inHand = null; this.show(); }
  /** The passages as the game has kept them. */
  take(list: readonly Passage[]): void { this.list = [...list]; this.rubbed = []; this.ticked = this.ticked.filter((id) => list.some((p) => p.id === id)); this.show(); }
  rubOut(id: string): void { const p = this.list.find((x) => x.id === id); if (!p) return; this.rubbed.push(p); this.list = this.list.filter((x) => x !== p); this.ticked = this.ticked.filter((x) => x !== id); this.changed(this.list); this.show(); }
  bringBack(): boolean { const p = this.rubbed.pop(); if (!p) return false; this.list = [...this.list, p]; this.changed(this.list); this.show(); return true; }

  /** What stands by the pointer while he lays one off. */
  readout(to: LatLon | null, other: boolean): string {
    const c = this.craft(), s = this.sailing;
    if (!s) return "The wind is not known below: go on deck for it first.";
    if (!c) return "";
    const h = this.inHand;
    if (!h) return `A passage for ${c.name}: click where it begins`;
    if (!to) return "";
    const all = layOff({ points: [...h.points, to], other: [...h.other, other] }, c, s.wind), last = this.last!, leg = all.legs.at(-1);
    if (!leg || (to.lat === last.lat && to.lon === last.lon)) return leg ? `Click again to end it here\n${milesWords(all.sailed)}, ${hoursWords(all.hours)}` : "Click the next place it goes by";
    return [...legWords(leg), ...(all.legs.length > 1 ? [`In all ${milesWords(all.sailed)}, ${hoursWords(all.hours)}`] : []), ...overLand(all), this.setWords()].join("\n");
  }

  /** Every passage on the sheet, each in a line of its own with its name once, by its end; and the one in hand as far as the pointer. `placed`: the words there already; `within`: the sheet, as much as he sees of it. */
  draw(g: CanvasRenderingContext2D, at: (p: LatLon) => Px, to: LatLon | null, other: boolean, placed: readonly LabelBox[], within: LabelBox): void {
    const route = (l: Laid): Px[] => l.legs.flatMap((leg, i) => [...(i ? [] : [at(leg.boards[0]!.from)]), ...leg.boards.map((b) => at(b.to))]);
    const run = (pts: readonly Px[]) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p.px, p.py) : g.moveTo(p.px, p.py))); g.stroke(); };
    const seen = (p: Px) => p.px >= within.x0 && p.px <= within.x1 && p.py >= within.y0 && p.py <= within.y1;
    const lines = linesFor(this.list), drawn = this.list.map((p) => { const l = this.laid(p); return { p, l, line: lines.get(p.id)!, pts: l ? route(l) : p.points.map(at) }; }), boxes = [...placed];
    g.save(); g.lineJoin = "round";
    for (const d of drawn) {
      g.strokeStyle = g.fillStyle = d.line.ink; g.lineWidth = WIDTH; g.lineCap = "round"; g.setLineDash([...d.line.dash]); run(d.pts); g.setLineDash([]);
      for (const q of d.p.points) { const s = at(q); g.beginPath(); g.arc(s.px, s.py, 3, 0, 2 * Math.PI); g.fill(); }
      // No name is written along a line.
      d.pts.slice(1).forEach((b, i) => { const a = d.pts[i]!, n = Math.ceil(Math.hypot(b.px - a.px, b.py - a.py) / 12); for (let k = 1; k < n; k++) boxes.push(dotBox({ px: a.px + ((b.px - a.px) * k) / n, py: a.py + ((b.py - a.py) * k) / n }, 3)); });
    }
    for (const d of drawn) {
      const end = [...d.pts].reverse().find(seen);
      if (!end) continue;
      const words = d.l ? `${d.p.name}: ${hoursWords(d.l.hours)}` : d.p.name, mark = 30;
      g.font = `italic bold 13px ${SERIF}`; g.textAlign = "left";
      const width = g.measureText(words).width + mark, room = labelRoom(end, width, 12, boxes, { within }) ?? placeLabel(end, width, 12, [], { within });
      boxes.push(room.box);
      g.fillStyle = PAPER; g.globalAlpha = 0.85; g.fillRect(room.box.x0 - 2, room.box.y0 - 1, width + 4, 17); g.globalAlpha = 1;
      g.strokeStyle = g.fillStyle = d.line.ink; g.lineWidth = WIDTH; g.setLineDash([...d.line.dash]); run([{ px: room.x + 2, py: room.y - 4 }, { px: room.x + mark - 6, py: room.y - 4 }]); g.setLineDash([]);
      g.fillText(words, room.x + mark, room.y);
    }
    const h = this.inHand, c = this.craft();
    if (h && c && this.sailing) {
      g.strokeStyle = g.fillStyle = IN_HAND; g.lineWidth = 2.5;
      run(route(layOff({ points: [...h.points, ...(to ? [to] : [])], other: [...h.other, other] }, c, this.sailing.wind)));
      for (const p of h.points) { const s = at(p); g.beginPath(); g.arc(s.px, s.py, 4, 0, 2 * Math.PI); g.fill(); }
    }
    g.restore();
  }

  /** The list, and what is set side by side: made again only when it says something else, and never under his hand while he writes a name. */
  show(): void {
    this.redraw();
    const key = JSON.stringify([this.open, this.list, this.sailing ?? null, this.chosen, this.ticked, this.inHand?.points.length ?? 0, this.drift ?? null]);
    if (key === this.key || (document.activeElement?.tagName === "INPUT" && this.panel.contains(document.activeElement))) return;
    this.key = key;
    const two = this.sailing ? this.list.filter((p) => this.ticked.includes(p.id)) : [], comparing = two.length > 1, shown = this.open || comparing;
    this.panel.hidden = !shown;
    document.body.classList.toggle("at-passages", shown);
    const away = button("✕", "Put the passages away, and have your orders here again", () => { this.ticked = []; this.laidDown(); this.show(); });
    away.className = "away";
    this.listed.replaceChildren(away, el("h4", "Passages"), ...(this.open ? this.tool() : []), ...this.list.map((p) => this.row(p)), ...(this.list.length && !comparing ? [el("p", "Set and drift are not counted, nor the way lost in going about. Tick two or three to set them side by side.", "note")] : []));
    this.compare(comparing ? two : []);
  }

  private tool(): HTMLElement[] {
    const s = this.sailing;
    if (!s) return [el("p", "The wind is not known below: go on deck for it first.", "note")];
    const label = el("label", "For "), pick = el("select"), c = this.craft()!;
    for (const x of s.craft) { const o = el("option", x.name); o.value = x.id; o.selected = x === c; pick.append(o); }
    pick.addEventListener("change", () => { this.chosen = pick.value; pick.blur(); this.show(); });
    label.append(pick);
    const say = this.inHand
      ? "Click each place it goes by. Enter, or the last place again, ends it. Shift lays the boards the other way round."
      : "Click where it begins: her own place, a port, or anywhere.";
    const press = this.inHand ? [button("Done", "The passage ends at the last place (Enter)", () => this.done()), button("Take back", "The last place taken back (Backspace)", () => this.takeBack())] : [];
    return [label, el("p", byWords(c, s), "note"), el("p", say, "note"), ...press];
  }

  private row(p: Passage): HTMLElement {
    const box = el("div", undefined, "passage"), head = el("div", undefined, "head"), tick = el("input"), name = el("input"), l = this.laid(p);
    box.dataset.passage = p.id;
    tick.type = "checkbox"; tick.checked = this.ticked.includes(p.id); tick.title = "Set it beside the others that are ticked"; tick.setAttribute("aria-label", `Compare ${p.name}`);
    tick.addEventListener("change", () => { this.ticked = tick.checked ? [...this.ticked, p.id].slice(-SIDE_BY_SIDE) : this.ticked.filter((x) => x !== p.id); tick.blur(); this.show(); });
    name.className = "name"; name.value = p.name; name.maxLength = 40; name.title = "Its name: write another over it";
    name.addEventListener("change", () => { const n = name.value.trim(); if (n) { this.list = this.list.map((x) => (x.id === p.id ? { ...x, name: n } : x)); this.changed(this.list); } });
    head.append(tick, swatch(linesFor(this.list).get(p.id)!), name, button("✕", "Rub it out (Ctrl+Z to have it again)", () => this.rubOut(p.id)));
    box.append(head, el("div", `${p.of}${this.craftFor(p.craft)?.hurt ? ", hurt" : ""}: ${l ? totals(l) : "nothing is known of her sailing now"}`), ...(l ? overLand(l).map((w) => el("div", w, "land")) : []));
    // In the one level where a passage laid off is an order (the-news.md): the same button by every one of them.
    if (this.sailing?.carries && l) { const b = button("Carry it out", "Order this passage to be carried out", () => this.send(`carry out passage ${p.craft} ${p.points.map((q) => `${q.lat.toFixed(3)},${q.lon.toFixed(3)}`).join(" ")}`)); b.className = "carry"; box.append(b); }
    return box;
  }

  private compare(two: readonly Passage[]): void {
    const s = this.sailing, lines = linesFor(this.list);
    this.beside.hidden = two.length < 2 || !s;
    if (this.beside.hidden || !s) { this.beside.replaceChildren(); return; }
    const columns = el("div", undefined, "columns"), her = new Set(two.map((p) => p.craft)).size === 1 ? this.craftFor(two[0]!.craft) : null;
    for (const p of two) {
      const col = el("section"), c = this.craftFor(p.craft), l = this.laid(p);
      col.append(swatch(lines.get(p.id)!), el("h4", p.name), el("div", cap(p.of)));
      if (c && l) {
        col.append(el("b", hoursWords(l.hours)), el("div", `${milesWords(l.sailed)} sailed${l.about ? `, ${milesWords(l.miles)} on the chart` : ""}`), el("div", l.about ? `goes about ${l.about === 1 ? "once" : l.about === 2 ? "twice" : `${l.about} times`}` : "no need to tack"), ...overLand(l).map((w) => el("div", w, "land")));
        const legs = el("ol");
        for (const leg of l.legs) { const li = el("li"), [first, ...rest] = legWords(leg); li.append(first!); for (const w of rest) li.append(el("div", w, "board")); legs.append(li); }
        col.append(legs, ...(her ? [] : [el("p", byWords(c, s), "note")]));
      } else col.append(el("p", "Nothing is known of her sailing now.", "note"));
      columns.append(col);
    }
    this.beside.replaceChildren(columns, el("p", `${her ? `${byWords(her, s)}. ` : ""}${this.setWords()}. Nor is the way lost in going about. The wind is taken to hold at ${compassName(s.wind.from)}.`, "note"));
  }
}

/** That it crosses the land, if it does: a line by itself. */
const overLand = (l: Laid): string[] => { const w = landWords(l); return w ? [cap(w)] : []; };
const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
/** A passage in a line: "104 miles, 1 day 9 hours, one tack". */
function totals(l: Laid): string { return `${milesWords(l.sailed)}, ${hoursWords(l.hours)}${l.about ? `, ${l.about} tack${l.about > 1 ? "s" : ""}` : ""}`; }
