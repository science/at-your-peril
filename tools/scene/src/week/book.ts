/**
 * The book of charts behind the chart of the bay (docs/design/the-chart-book.md): the same index and the same sheets as in the cabin, drawn by the cabin's own chart page
 * (tools/deck/src/chart-view.ts), to look at and to lay off passages on. The bay's own sheet, with the plan, is its first page and is drawn by sheet.ts as ever: a page
 * that is turned to lies over it, and nothing of it is touched.
 */
import type { WeekAt } from "../../../../src/cli/week-flow.ts";
import type { ChartCoast } from "../../../../src/present/chart-coast.ts";
import type { ChartFrame } from "../../../../src/present/chart-frame.ts";
import { ChartPage } from "../../../deck/src/chart-view.ts";
import type { Passage } from "../../../deck/src/passage.ts";
import { BAY } from "./sheet.ts";

const $ = (id: string) => document.getElementById(id)!;

export class WeekBook {
  readonly page: ChartPage;
  private says = "";

  /** `back`: the chart of the bay lies open again. */
  constructor(back: () => void) {
    this.page = new ChartPage($("chart") as HTMLCanvasElement, $("chart-orders"), $("chart-tools"), $("chart-readout"), $("chart-name") as HTMLFormElement, {
      send: () => {}, named: () => {}, fill: () => {}, ruled: () => {}, plan: () => {}, passages: (list) => void keep(list), left: 0,
      home: {
        name: "The chart of the bay", covers: "Your plan, and every place in the bay that she may go to",
        opened: (page) => { const was = this.open; document.body.classList.toggle("at-book", page !== "close"); if (this.open && !was) requestAnimationFrame(() => this.draw()); else if (was && !this.open) back(); },
      },
    });
  }

  /** A sheet or the index lies over the chart of the bay. */
  get open(): boolean { return document.body.classList.contains("at-book"); }
  set coast(c: ChartCoast) { this.page.setCoast(c); }

  /** As the week stands; null when the chart is put away, and the book with it. */
  show(at: WeekAt | null): void {
    const says = JSON.stringify(at?.sea ?? null);
    if (says === this.says) return;
    this.says = says;
    if (at) { this.page.set(frameOf(at)); return; }
    this.page.close(); this.page.set({ ...EMPTY, sheet: BAY });
  }
  /** The passages as they were kept. */
  async load(): Promise<void> { const r = await fetch("week/passages", { cache: "no-store" }); if (r.ok) this.page.passages.take((await r.json()) as Passage[]); }

  /** A key pressed: whether it was the book's. With a page of it open none is the plan's, which cannot be seen. `reading`: he was last at the words beside the chart, which Page Up and Page Down go through. */
  key(e: KeyboardEvent, reading: boolean): boolean {
    const writing = /^(INPUT|SELECT)$/.test((e.target as HTMLElement).tagName);
    if (!this.open && ((reading && /^Page/.test(e.key)) || this.page.passages.laying && /^(Enter|Backspace|Escape)$/.test(e.key))) return false;
    if (this.page.key(e, writing)) return true;
    if (this.open && !writing && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { if (this.page.bringBack()) e.preventDefault(); return true; }
    return this.open;
  }

  private draw(): void { if (!this.open) return; this.page.draw(); requestAnimationFrame(() => this.draw()); }
}

const EMPTY: ChartFrame = { v: 1, sheet: null, printed: [], pencil: [], course: null, orders: [], captain: { at: "below", to: null } };
/** What the cabin's chart would be told: her place, the wind, and how she sails. */
function frameOf(at: WeekAt): ChartFrame {
  const { here, sailing } = at.sea, { wind } = at.chart;
  return {
    ...EMPTY, sheet: BAY, book: true, sailing, wind: { from: wind.from, force: wind.force, kn: sailing.wind.kn, when: "" },
    pencil: [{ id: "1", of: "ship", name: "", t: 0, when: "", seen: 0, by: "departure", kind: "position", lat: here.lat, lon: here.lon, fixed: true }],
  };
}
async function keep(passages: readonly Passage[]): Promise<void> {
  try { await fetch("week/passages", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ passages }) }); } catch { /* the page has them still, and sends them all with the next */ }
}
