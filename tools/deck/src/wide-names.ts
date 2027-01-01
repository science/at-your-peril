/** The names on a wide sheet of the chart book (the-chart-book.md): ports with a dot, headlands and islands by themselves, stretches of water spread over them. */
import type { ChartCoast } from "../../../src/present/chart-coast.ts";
import { drawCoast, drawTitle, INK, PAPER, SERIF } from "./chart-paper.ts";
import { dotBox, labelRoom, type LabelBox, type LatLon } from "./chart.ts";
import type { SheetName, WideSheet } from "./wide-sheets.ts";

/** About the room a title takes, each side of its middle and above and below its first line (px). */
const TITLE = { half: 150, above: 22, below: 66 };
/** The figures of the latitude stand so far in from the sheet's left edge (px). */
const MARGIN_FIGURES = 46;

/** A wide sheet's coast and title, its soundings left out where they would lie under a name, the title or the margin's figures. The names are drawn after it, by `drawNames`. */
export function drawWide(g: CanvasRenderingContext2D, w: WideSheet & { coast: ChartCoast }, at: (p: LatLon) => { px: number; py: number }): void {
  const t = at(w.title), edge = at({ lat: w.sheet.south, lon: w.sheet.west }).px + MARGIN_FIGURES, boxes: LabelBox[] = [{ x0: t.px - TITLE.half, y0: t.py - TITLE.above, x1: t.px + TITLE.half, y1: t.py + TITLE.below }];
  g.save(); g.globalAlpha = 0; drawNames(g, w, at, boxes); g.restore();
  const clear = (p: LatLon) => { const s = at(p); return s.px > edge && !boxes.some((b) => s.px > b.x0 - 8 && s.px < b.x1 + 8 && s.py > b.y0 - 6 && s.py < b.y1 + 6); };
  drawCoast(g, { ...w.coast, soundings: w.coast.soundings.filter(clear) }, at);
  drawTitle(g, w.coast, at);
}

/** Draw them clear of what is `placed`, and add their boxes to it; a name there is no room for is left out. Gives back the ports and headlands that stand on the sheet. */
export function drawNames(g: CanvasRenderingContext2D, sheet: WideSheet, at: (p: LatLon) => { px: number; py: number }, placed: LabelBox[]): SheetName[] {
  const out: SheetName[] = [], names = sheet.names, sw = at({ lat: sheet.sheet.south, lon: sheet.sheet.west }), ne = at({ lat: sheet.sheet.north, lon: sheet.sheet.east }), within = { x0: sw.px + 2, y0: ne.py + 2, x1: ne.px - 2, y1: sw.py - 2 };
  g.save();
  g.fillStyle = INK; g.strokeStyle = PAPER; g.lineWidth = 3.5; g.lineJoin = "round"; g.textAlign = "left";
  placed.push(...names.filter((n) => n.kind === "port").map((n) => dotBox(at(n), 3)));
  const write = (words: string, x: number, y: number) => { g.strokeText(words, x, y); g.fillText(words, x, y); };
  for (const n of names) {
    const s = at(n);
    g.font = n.kind === "port" ? `13px ${SERIF}` : `italic 13px ${SERIF}`;
    const wide = g.measureText(n.name).width;
    if (n.kind === "water") { write(n.name, s.px - wide / 2, s.py); placed.push({ x0: s.px - wide / 2, y0: s.py - 11, x1: s.px + wide / 2, y1: s.py + 3 }); continue; }
    if (n.kind === "port") { g.beginPath(); g.arc(s.px, s.py, 2.6, 0, 2 * Math.PI); g.fill(); }
    out.push(n);
    const own = dotBox(s, 3), room = labelRoom(s, wide, 11, placed.filter((b) => b.x0 !== own.x0 || b.y0 !== own.y0), { rings: 1, within });
    if (!room) continue;
    write(n.name, room.x, room.y); placed.push(room.box);
  }
  g.restore();
  return out;
}
