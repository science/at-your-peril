/**
 * The passages he has laid off (docs/design/the-chart-book.md, 4): the one in hand, the list beside the chart with each one's miles and hours, and two or three set
 * side by side. His own scratch work, like his ruled lines. Nothing here puts one before another or says which to take: they stand in the order he laid them.
 */
import { compassName } from "../../../src/core/angles.ts";
import type { ChartSet } from "../../../src/present/beat-frame.ts";
import type { Craft, SailingFrame } from "../../../src/present/sailing-frame.ts";
import { INK, PAPER, PENCIL, SERIF } from "./chart-paper.ts";
import { setWords, type LatLon } from "./chart.ts";
import { byWords, hoursWords, layOff, legWords, milesWords, type Laid, type Passage } from "./passage.ts";

/** So many at most stand side by side. */
const SIDE_BY_SIDE = 3;
/** The one in hand, in blue chalk as the other tools have theirs. */
const IN_HAND = "rgba(30, 110, 210, 0.85)";
type Px = { px: number; py: number };

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text?: string, cls?: string): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; };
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

  constructor(private readonly panel: HTMLElement, private readonly beside: HTMLElement, private readonly changed: (list: readonly Passage[]) => void, private readonly redraw: () => void) {
    // While he writes a name the page's keys are not for him.
    for (const e of [panel, beside]) e.addEventListener("keydown", (k) => { if ((k.target as HTMLElement).tagName === "INPUT") { k.stopPropagation(); if (k.key === "Enter" || k.key === "Escape") { k.preventDefault(); (k.target as HTMLElement).blur(); } } });
    panel.addEventListener("focusout", () => setTimeout(() => this.show(), 0));
  }

  /** What is known of each vessel's sailing, as the chart was last sent; and whether the tool is taken up. */
  set(sailing: SailingFrame | undefined, drift: ChartSet | undefined): void { this.sailing = sailing; this.drift = drift; this.show(); }
  use(open: boolean): void { this.open = open; if (!open) this.inHand = null; this.show(); }
  get laying(): boolean { return !!this.inHand; }

  private craftFor(id: string): Craft | null { return this.sailing?.craft.find((c) => c.id === id) ?? null; }
  private craft(): Craft | null { return this.craftFor(this.chosen) ?? this.sailing?.craft[0] ?? null; }
  laid(p: Passage): Laid | null { const c = this.craftFor(p.craft); return c && this.sailing ? layOff(p, c, this.sailing.wind) : null; }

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
      this.list = [...this.list, { id, name: this.endName ? `To ${this.endName}` : `Passage ${id}`, craft: c.id, of: c.name, points: h.points, other: h.other }];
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
    return [...legWords(leg), ...(all.legs.length > 1 ? [`In all ${milesWords(all.sailed)}, ${hoursWords(all.hours)}`] : []), setWords(this.drift)].join("\n");
  }

  /** Every passage pencilled on the sheet, and the one in hand as far as the pointer. */
  draw(g: CanvasRenderingContext2D, at: (p: LatLon) => Px, line: (a: Px, b: Px, id: string) => void, to: LatLon | null, other: boolean): void {
    const path = (l: Laid, each: (a: Px, b: Px, k: number) => void) => { let k = 0; for (const leg of l.legs) for (const b of leg.boards) each(at(b.from), at(b.to), k++); };
    g.save();
    for (const p of this.list) {
      const l = this.laid(p), pts: [Px, Px][] = [];
      if (l) path(l, (a, b) => pts.push([a, b])); else p.points.slice(1).forEach((b, i) => pts.push([at(p.points[i]!), at(b)]));
      g.strokeStyle = g.fillStyle = PENCIL;
      pts.forEach(([a, b], k) => { line(a, b, `passage:${p.id}:${k}`); g.beginPath(); g.arc(b.px, b.py, 3, 0, 2 * Math.PI); g.stroke(); });
      const long = [...pts].sort((x, y) => Math.hypot(y[1].px - y[0].px, y[1].py - y[0].py) - Math.hypot(x[1].px - x[0].px, x[1].py - x[0].py))[0];
      if (!long) continue;
      const x = (long[0].px + long[1].px) / 2, y = (long[0].py + long[1].py) / 2 - 6, words = l ? `${p.name}: ${hoursWords(l.hours)}` : p.name;
      g.font = `italic 12px ${SERIF}`; g.textAlign = "center"; g.lineJoin = "round"; g.strokeStyle = PAPER; g.lineWidth = 3;
      g.strokeText(words, x, y); g.fillText(words, x, y); g.lineWidth = 1.2;
    }
    const h = this.inHand, c = this.craft();
    if (h && c && this.sailing) {
      const points = [...h.points, ...(to ? [to] : [])];
      g.strokeStyle = IN_HAND; g.fillStyle = IN_HAND; g.lineWidth = 2.5;
      path(layOff({ points, other: [...h.other, other] }, c, this.sailing.wind), (a, b) => { g.beginPath(); g.moveTo(a.px, a.py); g.lineTo(b.px, b.py); g.stroke(); });
      for (const p of h.points) { const s = at(p); g.beginPath(); g.arc(s.px, s.py, 4, 0, 2 * Math.PI); g.fill(); }
    }
    g.fillStyle = INK;
    g.restore();
  }

  /** The list, and what is set side by side: made again only when it says something else, and never under his hand while he writes a name. */
  show(): void {
    this.redraw();
    const key = JSON.stringify([this.open, this.list, this.sailing ?? null, this.chosen, this.ticked, this.inHand?.points.length ?? 0, this.drift ?? null]);
    if (key === this.key || (document.activeElement?.tagName === "INPUT" && this.panel.contains(document.activeElement))) return;
    this.key = key;
    this.panel.hidden = !this.open && !this.list.length;
    this.panel.replaceChildren(el("h4", "Passages"), ...(this.open ? this.tool() : []), ...this.list.map((p) => this.row(p)), ...(this.list.length ? [el("p", "Set and drift are not counted, nor the way lost in going about. Tick two or three to set them side by side.", "note")] : []));
    this.compare();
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
    head.append(tick, name, button("✕", "Rub it out (Ctrl+Z to have it again)", () => this.rubOut(p.id)));
    box.append(head, el("div", `${p.of}${this.craftFor(p.craft)?.hurt ? ", hurt" : ""}: ${l ? totals(l) : "nothing is known of her sailing now"}`));
    return box;
  }

  private compare(): void {
    const s = this.sailing, two = this.list.filter((p) => this.ticked.includes(p.id));
    this.beside.hidden = two.length < 2 || !s;
    if (this.beside.hidden || !s) { this.beside.replaceChildren(); return; }
    const columns = el("div", undefined, "columns");
    for (const p of two) {
      const col = el("section"), c = this.craftFor(p.craft), l = this.laid(p);
      col.append(el("h4", p.name), el("div", cap(p.of)));
      if (c && l) {
        col.append(el("b", hoursWords(l.hours)), el("div", `${milesWords(l.sailed)} sailed${l.about ? `, ${milesWords(l.miles)} on the chart` : ""}`), el("div", l.about ? `goes about ${l.about === 1 ? "once" : l.about === 2 ? "twice" : `${l.about} times`}` : "no need to tack"));
        const legs = el("ol");
        for (const leg of l.legs) { const li = el("li"), [first, ...rest] = legWords(leg); li.append(first!); for (const w of rest) li.append(el("div", w, "board")); legs.append(li); }
        col.append(legs, el("p", byWords(c, s), "note"));
      } else col.append(el("p", "Nothing is known of her sailing now.", "note"));
      columns.append(col);
    }
    this.beside.replaceChildren(button("✕", "Put them away", () => { this.ticked = []; this.show(); }), columns, el("p", `${setWords(this.drift)}. Nor is the way lost in going about. The wind is taken to hold at ${compassName(s.wind.from)}.`, "note"));
  }
}

const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
/** A passage in a line: "104 miles, 1 day 9 hours, one tack". */
function totals(l: Laid): string { return `${milesWords(l.sailed)}, ${hoursWords(l.hours)}${l.about ? `, ${l.about} tack${l.about > 1 ? "s" : ""}` : ""}`; }
