/**
 * The printed chart, drawn: the paper and the inks, the graticule, the coast with its soundings and rocks, the rose with the wind by it, and the scale of miles.
 * Shared by the chart below decks (chart-view.ts) and the sheet of the whole bay (tools/scene/src/week/sheet.ts), so that they are one engraver's work.
 */
import type { ChartFrame, ChartSheet } from "../../../src/present/chart-frame.ts";
import type { ChartCoast } from "../../../src/present/chart-coast.ts";
import { windArrow } from "./wind.ts";
import { gridStep, latLabel, lonLabel, printedLines, scaleBar, struckSoundings, type ChartView, type LatLon } from "./chart.ts";

/**
 * Her own track and positions are laid down in red ink, heavier than the pencil, as ships' tracks were on the period's
 * charts, so they stand apart from the vessels and bearings pencilled in grey (the user's UAT, 2026-12-18).
 */
export const TRACK = "#b02a1e";
/** Where she is by the master's reckoning alone: her crosses, and her place now with its circle (the user, 2026-12-28). A fix is in the track's red. */
export const RECKONED = "#1b4a9c";
export const PAPER = "#efe4c4", INK = "#2b2118", PENCIL = "#4f4c47";
/** The pilot's crosses, and what he has written by them. */
export const CHARCOAL = "#2f2c2a";
const GRID = "rgba(60, 85, 110, 0.32)";
export const SERIF = "Georgia, 'Times New Roman', serif";

/** The graticule as the sheet prints it: on a coast's old chart, off the true by the sheet's error. */
export function drawGrid(g: CanvasRenderingContext2D, sheet: ChartSheet, v: ChartView, h: number, at: (p: LatLon) => { px: number; py: number }, err: { dLat: number; dLon: number }): void {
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
}

/**
 * The coast in ink, as the old chart prints it: the shore, the edge of the drying ground dotted, a sounding about
 * every square mile with the bottom's letter, and the rocks, "*" where one dries, "+" where it is covered, "?" beside
 * a doubtful one.
 */
export function drawCoast(g: CanvasRenderingContext2D, c: ChartCoast, at: (p: LatLon) => { px: number; py: number }, notes: NonNullable<ChartFrame["notes"]> = []): void {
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
  if (c.hills) {
    // The land tinted and its slopes shaded, and the water lined along the shore, as the time's engravers had them.
    g.save(); g.lineWidth = 0.7; g.globalAlpha = 0.62; segments(c.hills); g.restore();
    g.save(); g.lineWidth = 2.4; g.globalAlpha = 0.85; segments(c.shore); g.restore();
  }
  g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "middle";
  // The sands stippled, and the words printed over them (a sheet whose shore is the high-water line).
  for (let k = 0; k + 1 < (c.sands?.length ?? 0); k += 2) { const p = at({ lat: c.sands![k]!, lon: c.sands![k + 1]! }); g.fillRect(p.px - 0.5, p.py - 0.5, 1, 1); }
  for (const w of c.words ?? []) {
    const p = at(w);
    if (w.pencil) { g.font = `italic 13px 'Segoe Script', 'Comic Sans MS', ${SERIF}`; g.fillStyle = CHARCOAL; g.fillText(w.words, p.px, p.py); g.fillStyle = INK; continue; }
    g.font = `italic 12px ${SERIF}`;
    g.fillStyle = PAPER; const wide = g.measureText(w.words).width; g.fillRect(p.px - wide / 2 - 3, p.py - 8, wide + 6, 16);
    g.fillStyle = INK; g.fillText(w.words, p.px, p.py);
  }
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

/** The sheet's title in its corner, in the engraver's capitals and italics, with a rule beneath. */
export function drawTitle(g: CanvasRenderingContext2D, c: ChartCoast, at: (p: LatLon) => { px: number; py: number }): void {
  if (!c.title) return;
  const p = at(c.title), lines = c.title.lines;
  g.save();
  g.fillStyle = INK; g.strokeStyle = INK; g.textAlign = "center"; g.textBaseline = "alphabetic";
  let y = p.py;
  lines.forEach((l, k) => {
    const last = k === lines.length - 1;
    g.font = k === 0 ? `bold 19px ${SERIF}` : last ? `italic 11px ${SERIF}` : `italic 14px ${SERIF}`;
    if (last) { g.lineWidth = 0.8; g.beginPath(); g.moveTo(p.px - 40, y - 6); g.lineTo(p.px + 40, y - 6); g.stroke(); y += 9; }
    g.fillText(l, p.px, y);
    y += k === 0 ? 20 : 17;
  });
  g.restore();
}

/** One of the pilot's crosses: two strokes of charcoal, gone over, and not quite alike from one to the next. */
export function drawCross(g: CanvasRenderingContext2D, s: { px: number; py: number }, seed: number): void {
  const j = (k: number) => (((seed * 37 + k * 101) % 17) / 17 - 0.5) * 3;
  g.save();
  g.strokeStyle = CHARCOAL; g.lineCap = "round";
  for (const [w, a] of [[4.2, 0.28], [2.3, 0.85]] as const) {
    g.lineWidth = w; g.globalAlpha = a;
    g.beginPath(); g.moveTo(s.px - 7 + j(1), s.py - 7 + j(2)); g.quadraticCurveTo(s.px + j(3), s.py + j(4), s.px + 7 + j(5), s.py + 8 + j(6));
    g.moveTo(s.px + 7 + j(7), s.py - 8 + j(8)); g.quadraticCurveTo(s.px + j(9), s.py + j(10), s.px - 7 + j(11), s.py + 7 + j(12)); g.stroke();
  }
  g.restore();
}

/** A plain compass rose of 32 points, north marked. */
export function drawRose(g: CanvasRenderingContext2D, x: number, y: number, r: number): void {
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
export function drawRoseWind(g: CanvasRenderingContext2D, x: number, y: number, r: number, wind: { from: number } | null): void {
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

export function drawScale(g: CanvasRenderingContext2D, ppm: number, x: number, y: number): void {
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
