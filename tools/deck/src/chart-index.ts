/** The index of the chart book (the-chart-book.md, 3): a card for each page, with a small picture of it, its name, what it covers, and a mark where she is. */
import type { ChartCoast } from "../../../src/present/chart-coast.ts";
import { INK, PAPER, RECKONED } from "./chart-paper.ts";
import { fit, local, toScreen, type LatLon, type PageSheet } from "./chart.ts";
import { onPage, type PageId } from "./chart-book.ts";

export interface IndexCard { id: PageId; name: string; covers: string; sheet: PageSheet | null; coast: ChartCoast | null }
const W = 234, H = 170;

export function drawIndex(el: HTMLElement, cards: readonly IndexCard[], here: LatLon | null): void {
  const box = document.createElement("div");
  box.className = "cards";
  for (const c of cards) {
    const card = document.createElement("button"), picture = document.createElement("canvas"), name = document.createElement("b"), covers = document.createElement("span");
    card.type = "button"; card.className = "card"; card.dataset.page = c.id;
    name.textContent = c.name; covers.textContent = `${c.covers}.`;
    drawPicture(picture, c, here);
    card.append(picture, name, covers);
    if (here && onPage(c.id, here)) { const i = document.createElement("i"); i.textContent = " She is on this sheet."; card.append(i); }
    box.append(card);
  }
  el.replaceChildren(box);
}

/** The sheet small: its shore, its edge, and a cross where she is. */
function drawPicture(canvas: HTMLCanvasElement, c: IndexCard, here: LatLon | null): void {
  const dpr = window.devicePixelRatio || 1, g = canvas.getContext("2d")!;
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  g.scale(dpr, dpr);
  g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
  if (!c.sheet) return;
  const sheet = c.sheet, v = fit(sheet, W, H, 4), at = (p: LatLon) => toScreen(v, W, H, local(sheet, p));
  const sw = at({ lat: sheet.south, lon: sheet.west }), ne = at({ lat: sheet.north, lon: sheet.east });
  g.strokeStyle = INK; g.lineWidth = 1; g.strokeRect(sw.px, ne.py, ne.px - sw.px, sw.py - ne.py);
  g.beginPath(); g.rect(sw.px, ne.py, ne.px - sw.px, sw.py - ne.py); g.clip();
  g.lineWidth = 0.7; g.beginPath();
  const xs = c.coast?.shore ?? [];
  for (let k = 0; k + 3 < xs.length; k += 4) { const a = at({ lat: xs[k]!, lon: xs[k + 1]! }), b = at({ lat: xs[k + 2]!, lon: xs[k + 3]! }); g.moveTo(a.px, a.py); g.lineTo(b.px, b.py); }
  g.stroke();
  if (here && onPage(c.id, here)) { const s = at(here); g.strokeStyle = RECKONED; g.lineWidth = 2; g.beginPath(); g.moveTo(s.px - 5, s.py - 5); g.lineTo(s.px + 5, s.py + 5); g.moveTo(s.px - 5, s.py + 5); g.lineTo(s.px + 5, s.py - 5); g.stroke(); }
}
