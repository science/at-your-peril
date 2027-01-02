/**
 * The compass rose of every chart (T286, T321; the user: "ornate and period looking"): an engraved one of about 1790. The paper charts in the paintings have it large (tools/scene/chartsheet.ts); the charts of the game's pages have it small
 * (`Rose`), and there it is a working thing: the wind and her head are drawn over it. Upright always, for every bearing in the game is true.
 * Thirty-two points: eight great ones, each half in shadow as an engraver cut them, eight between, sixteen small; a fleur-de-lis at north and a cross at east; a ring of degrees, a ring for the quarters' letters.
 */
const INK = "#2b2118";

/** As it is drawn small: the star in washes, light enough for a pencilled arrow over it; `fine`, with the engraver's least lines too. */
export interface Small { fine: boolean }
/** The washes of a small one: the shadowed halves of the great points, the lines of the star, and its hatching. */
const SHADE = "#c6b797", FAINT = "#8d7f67";

/** Drawn about (x, y); `r` is the outermost ring's radius. The fleur-de-lis stands a quarter of that above it. */
export function drawEngravedRose(g: CanvasRenderingContext2D, x: number, y: number, r: number, small?: Small): void {
  const PAPER = "#efe4c4", LINE = small ? FAINT : INK, DARK = small ? SHADE : INK, fine = !small || small.fine, at = (i: number, k: number): [number, number] => [Math.sin((i * Math.PI) / 16) * r * k, -Math.cos((i * Math.PI) / 16) * r * k];
  const path = (...p: [number, number][]) => { g.beginPath(); p.forEach(([a, b], k) => (k ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); };
  const ring = (k: number, w: number) => { g.lineWidth = w * r; g.beginPath(); g.arc(0, 0, r * k, 0, 2 * Math.PI); g.stroke(); };
  g.save(); g.translate(x, y); g.fillStyle = INK; g.strokeStyle = INK; g.lineJoin = "miter";
  // The degrees: a ladder between two rings, each fifth degree longer, each tenth filled by turns.
  if (small) { g.fillStyle = PAPER; g.beginPath(); g.arc(0, 0, r, 0, 2 * Math.PI); g.fill(); g.fillStyle = INK; }
  ring(1, 0.022); ring(0.93, fine ? 0.009 : 0.013); if (fine) ring(0.8, 0.009); g.strokeStyle = LINE; ring(0.775, 0.016); g.strokeStyle = INK;
  for (let d = 0; d < 360; d += fine ? 5 : 10) {
    const a = (d * Math.PI) / 180, k0 = d % 10 ? 0.955 : 0.93; g.lineWidth = 0.009 * r;
    g.beginPath(); g.moveTo(Math.sin(a) * r * k0, -Math.cos(a) * r * k0); g.lineTo(Math.sin(a) * r, -Math.cos(a) * r); g.stroke();
    if (d % 20 === 0) { g.beginPath(); g.arc(0, 0, r * 0.985, a - Math.PI / 2, a - Math.PI / 2 + Math.PI / 18); g.arc(0, 0, r * 0.945, a - Math.PI / 2 + Math.PI / 18, a - Math.PI / 2, true); g.closePath(); g.fill(); }
  }
  g.strokeStyle = LINE;
  // A star's points, the least first: each a kite cut down its middle, the side away from the light (north-west) in shadow.
  const star = (from: number, step: number, tip: number, waist: number, half: number, shade: "solid" | "lines") => {
    for (let i = from; i < 32; i += step) {
      const T = at(i, tip), L = at(i - half, waist), R = at(i + half, waist), O: [number, number] = [0, 0]; g.lineWidth = 0.011 * r;
      path(T, L, O, R); g.fillStyle = PAPER; g.fill(); g.stroke();
      const dark = i >= 14 && i < 30 ? L : R; g.fillStyle = DARK;
      if (shade === "solid") { path(T, dark, O); g.fill(); }
      else if (fine) { g.save(); path(T, dark, O); g.clip(); g.lineWidth = 0.008 * r; for (let k = 0.04; k < 1; k += 0.035) { const [a, b] = at(i, k), [c, d] = at(i + (dark === R ? 5 : -5), k); g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } g.restore(); }
      g.beginPath(); g.moveTo(...T); g.lineTo(0, 0); g.stroke();
    }
  };
  if (fine) star(1, 2, 0.56, 0.2, 1, "lines"); star(2, 4, 0.68, 0.22, 1.6, "lines"); star(4, 8, 0.76, 0.22, 2.4, "solid"); star(0, 8, 0.78, 0.2, 3.4, "solid");
  // The middle: a small boss with a flower in it.
  g.fillStyle = PAPER; g.beginPath(); g.arc(0, 0, r * 0.1, 0, 2 * Math.PI); g.fill(); ring(0.1, 0.014); if (fine) ring(0.07, 0.007); g.fillStyle = DARK;
  if (fine) for (let i = 0; i < 32; i += 4) { const [a, b] = at(i, 0.045); g.beginPath(); g.arc(a, b, r * 0.014, 0, 2 * Math.PI); g.fill(); }
  // The letters of the half points, between the rings; the four great ones are told by the lily, the cross, and S and W.
  g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `bold ${r * (small ? 0.15 : 0.115)}px Georgia, 'Times New Roman', serif`;
  for (const [i, w] of [[4, "NE"], [12, "SE"], [16, "S"], [20, "SW"], [24, "W"], [28, "NW"]] as const) { if (small && i % 8) continue; const [a, b] = at(i, 0.865); g.save(); g.translate(a, b); g.rotate((i * Math.PI) / 16 + (i > 8 && i < 24 ? Math.PI : 0)); g.fillText(w, 0, r * 0.006); g.restore(); }
  { const [a, b] = at(8, 0.865), s = r * 0.055; g.save(); g.translate(a, b); for (let q = 0; q < 4; q++) { g.rotate(Math.PI / 2); path([0, 0], [-s * 0.55, -s], [s * 0.55, -s]); g.fill(); } g.restore(); }      // the cross at east, toward Jerusalem
  // The lily, standing on the outer ring.
  g.translate(0, -r * 1.01); const s = r * 0.27;
  g.beginPath(); g.moveTo(0, -s); g.bezierCurveTo(s * 0.32, -s * 0.62, s * 0.2, -s * 0.42, s * 0.07, -s * 0.24); g.lineTo(-s * 0.07, -s * 0.24); g.bezierCurveTo(-s * 0.2, -s * 0.42, -s * 0.32, -s * 0.62, 0, -s); g.fill();
  for (const m of [1, -1]) {
    g.beginPath(); g.moveTo(m * s * 0.1, -s * 0.24); g.bezierCurveTo(m * s * 0.16, -s * 0.62, m * s * 0.5, -s * 0.8, m * s * 0.56, -s * 0.5); g.bezierCurveTo(m * s * 0.58, -s * 0.38, m * s * 0.44, -s * 0.34, m * s * 0.42, -s * 0.46);
    g.bezierCurveTo(m * s * 0.36, -s * 0.56, m * s * 0.26, -s * 0.42, m * s * 0.18, -s * 0.24); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(m * s * 0.04, -s * 0.15); g.quadraticCurveTo(m * s * 0.12, -s * 0.04, m * s * 0.28, 0); g.lineTo(0, 0); g.lineTo(0, -s * 0.15); g.closePath(); g.fill();
  }
  g.fillRect(-s * 0.27, -s * 0.24, s * 0.54, s * 0.09);
  g.restore();
}

/** How far across it the star goes: the wind's arrow is drawn within that, clear of the letters. */
export const STAR = 0.79;
/** The room that one takes, its lily and all: nothing is to be written in it. */
export const roseBox = (x: number, y: number, r: number) => ({ x0: x - r - 1, y0: y - r * 1.29, x1: x + r + 1, y1: y + r + 1 });
/** Where it stands on the deck's chart, in a page so many pixels across: in the corner under the clock, as large as the room beside the sheet allows. */
export function roseOnPage(w: number): { x: number; y: number; r: number } { const r = w < 1360 ? 57 : 68; return { x: w - 14 - r, y: Math.ceil(70 + r * 1.29), r }; }

/** From so many of the screen's own pixels across its radius there is room for the engraver's least lines. */
const FINE = 100;
/** One chart's rose: drawn once for its size and the screen, kept, and laid down again each time that the chart is drawn. */
export class Rose {
  /** The last two sizes: a sheet seen through a glass is drawn at two (tools/scene/src/lightbox/bay.ts). */
  private kept: { r: number; scale: number; canvas: HTMLCanvasElement }[] = [];
  constructor(private readonly make: (w: number, h: number) => HTMLCanvasElement = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h })) {}
  draw(g: CanvasRenderingContext2D, x: number, y: number, r: number): void {
    const scale = g.getTransform().a || 1, half = Math.ceil(r * 1.3) + 1;
    let it = this.kept.find((k) => k.r === r && k.scale === scale);
    if (!it) {
      const canvas = this.make(Math.ceil(2 * half * scale), Math.ceil(2 * half * scale)), c = canvas.getContext("2d")!; c.scale(scale, scale);
      drawEngravedRose(c, half, half, r, { fine: r * scale >= FINE }); it = { r, scale, canvas }; this.kept = [it, ...this.kept.slice(0, 1)];
    }
    // On the screen's own pixels, so that it is as sharp as it was drawn.
    const px = (v: number) => Math.round((v - half) * scale) / scale, { canvas } = it; g.drawImage(canvas, px(x), px(y), canvas.width / scale, canvas.height / scale);
  }
}
