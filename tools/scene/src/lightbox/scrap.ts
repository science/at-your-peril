/**
 * The scrap of paper that a man's sketch is on (docs/design/the-council.md, "On the chart"; T321): ship's paper of the time, of rags and laid on wires, torn off a larger sheet and put down on the chart as if somebody at the table had drawn him
 * there. Each man has his own, always the same one: its shape, which of its sides are torn, how it lies. All of it is drawn by code from his name.
 */
import { rolls } from "../pen.ts";

export type Edge = "torn" | "cut" | "folded";
/** One side of it, from its beginning to its end going round with the clock: how it was parted from the sheet, and how far it stands in from the straight at each step, in shares of the scrap's width. */
export interface Side { edge: Edge; in: readonly number[]; /** How broad the pale fibre of the tear is at each step. */ fibre: readonly number[] }
/** `tilt`: how it lies, in radians with the clock. `lifts`: the corner that does not lie flat (0, the upper left, and so round). `crease`: where it was once folded, a share of its height and below his chin, or none. `shade`: how dark this piece is, 0 to 1. */
export interface Scrap { tilt: number; sides: readonly [Side, Side, Side, Side]; lifts: number; crease: number | null; shade: number; seed: number }

/** So many steps to a side. */
const STEPS = 144;
/** How high it is for its width. */
export const TALL = 1.08;
/** Where the drawing is on it, in shares of the scrap's width and height: clear of the deepest tear. */
export const DRAWN = { x0: 0.08, y0: 0.07, x1: 0.92, y1: 0.955 };

const hash = (s: string): number => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** A tear runs in long sweeps with small ones on them, and smaller on those. */
function ragged(roll: () => number, deep: number): number[] {
  const out = new Array<number>(STEPS + 1).fill(0); let size = deep, each = 24;
  while (each >= 1) { const at = Array.from({ length: STEPS / each + 2 }, () => roll()); for (let i = 0; i <= STEPS; i++) { const k = i / each, j = Math.floor(k), t = k - j; out[i]! += size * mix(at[j]!, at[j + 1]!, t * t * (3 - 2 * t)); } size *= 0.64; each /= 2; }
  return out.map((v) => v / 2.3);
}

/** This man's scrap. */
export function scrapOf(man: string): Scrap {
  // (The number is one that gives seven men scraps that are least like one another.)
  const seed = hash(`scrap 8547 ${man}`), roll = rolls(seed); for (let i = 0; i < 4; i++) roll();
  // One side torn, or two that meet; of the others one may be folded and the rest are cut.
  const first = Math.floor(roll() * 4), two = roll() < 0.6, turn = roll() < 0.5 ? 1 : 3, torn = new Set(two ? [first, (first + turn) % 4] : [first]), whole = [0, 1, 2, 3].filter((i) => !torn.has(i)), folded = roll() < 0.5 ? whole[Math.floor(roll() * whole.length)] : -1;
  let tookLeft = false, tookRight = false;
  const sides = [0, 1, 2, 3].map((i): Side => {
    // A tear wanders as it goes, for the sheet was pulled and not cut, and at one end it ran out early and took the corner with it: an upper corner, where nothing of the man is, or a little of a lower one. The lower side's comes in less, for his coat runs down to it.
    if (torn.has(i)) {
      const low = i === 2, deep = low ? 0.55 : 1, from = roll(), to = roll(), run = ragged(roll, 0.024), rag = ragged(roll, 0.019), early = i === 1 ? true : i === 3 ? false : roll() < 0.5, much = (low ? 0.07 : 0.085) + 0.05 * roll(), far = (low ? 0.2 : i === 0 ? 0.24 : 0.36) * mix(0.8, 1.1, roll()), jag = ragged(roll, 0.5);
      // Two tears that meet at one corner have each taken a part of it.
      const shared = (i === 0 && ((early && torn.has(3)) || (!early && torn.has(1)))) || (i === 1 && torn.has(0) && tookRight) || (i === 3 && torn.has(0) && tookLeft), bite = (k: number) => { const u = Math.max(0, 1 - (early ? k : STEPS - k) / STEPS / far); return (shared ? 0.6 : 1) * (much * u + Math.min(1, 3 * u) * 0.085 * (jag[k]! - 0.27)); };
      if (i === 0) { tookLeft = early; tookRight = !early; }
      return { edge: "torn", in: run.map((v, k) => deep * (0.002 + v + 0.024 * mix(from, to, k / STEPS)) + Math.max(0, bite(k))), fibre: rag.map((v, k) => deep * Math.max(0.0015, v * 1.7 - 0.006) * (1 + 7 * Math.max(0, bite(k)))) };
    }
    const a = roll() * 0.01, b = roll() * 0.01; return { edge: i === folded ? "folded" : "cut", in: Array.from({ length: STEPS + 1 }, (_, k) => mix(a, b, k / STEPS)), fibre: new Array<number>(STEPS + 1).fill(0) };
  }) as unknown as Scrap["sides"];
  const tilt = (roll() < 0.5 ? -1 : 1) * mix(1.3, 3.4, roll()) * (Math.PI / 180);
  return { tilt, sides, lifts: Math.floor(roll() * 4), crease: roll() < 0.4 ? mix(0.7, 0.82, roll()) : null, shade: roll(), seed };
}

export interface Pt { x: number; y: number }
/** Its outline, going round with the clock from the upper left, for a scrap so wide and high; `fibre`: the edge of the face of the paper, within the pale edge of the tear. */
export function outline(s: Scrap, w: number, h: number, fibre = false): Pt[] {
  return s.sides.flatMap((side, i) => side.in.slice(0, -1).map((v, k): Pt => {
    const t = k / STEPS, d = (v + (fibre ? side.fibre[k]! : 0)) * w, next = s.sides[(i + 1) % 4]!, last = s.sides[(i + 3) % 4]!, from = (last.in[STEPS]! + (fibre ? last.fibre[STEPS]! : 0)) * w, to = (next.in[0]! + (fibre ? next.fibre[0]! : 0)) * w;
    const along = (long: number) => mix(from, long - to, t);
    return i === 0 ? { x: along(w), y: d } : i === 1 ? { x: w - d, y: along(h) } : i === 2 ? { x: w - along(w), y: h - d } : { x: d, y: h - along(h) };
  }));
}

/** The paper: a shade colder and paler than the chart's, which is old and has been handled. */
const PAPER = [[243, 237, 222], [233, 226, 208]] as const, FIBRE = "#fdfaf0";
/** Room about it on its canvas, for its shadow. */
export const ROUND = 20;

/** Draws it, `w` wide and lying straight, with its upper left corner at (ROUND, ROUND). `k`: pixels of the canvas to one of the page. */
export function drawScrap(g: CanvasRenderingContext2D, s: Scrap, w: number, k: number): void {
  const h = w * TALL, roll = rolls(s.seed ^ 0x5bd1e995), edge = outline(s, w, h), face = outline(s, w, h, true), path = (pts: readonly Pt[], dx = 0, dy = 0) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p.x + dx, p.y + dy) : g.moveTo(p.x + dx, p.y + dy))); g.closePath(); };
  g.save(); g.scale(k, k); g.translate(ROUND, ROUND); g.lineJoin = "round";
  // Its shadow: close under it where it lies on the chart, and wider and softer under the corner that stands off it. Cast by a shape that is itself off the canvas.
  const off = 4000, corner = [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }][s.lifts]!, high = (p: Pt) => Math.max(0, 1 - Math.hypot(p.x - corner.x, p.y - corner.y) / (w * 0.75)) ** 2;
  g.fillStyle = "#000"; g.shadowOffsetX = off * k;
  g.shadowColor = "rgba(58, 38, 14, .30)"; g.shadowBlur = 9 * k; g.shadowOffsetY = 0; path(edge.map((p) => ({ x: p.x + 2 + 5 * high(p), y: p.y + 3 + 7 * high(p) })), -off); g.fill();
  g.shadowColor = "rgba(50, 32, 12, .42)"; g.shadowBlur = 2.5 * k; path(edge.map((p) => ({ x: p.x + 0.8, y: p.y + 1.1 })), -off); g.fill();
  g.shadowColor = "transparent"; g.shadowBlur = 0; g.shadowOffsetX = 0;
  // The pale rag inside, seen where it was torn; hairs of it stand out of the tear.
  path(edge); g.fillStyle = FIBRE; g.fill(); g.strokeStyle = "rgba(253, 250, 240, .8)"; g.lineWidth = 0.5;
  s.sides.forEach((side, i) => { if (side.edge !== "torn") return; for (let n = 0; n < 70; n++) { const p = edge[i * STEPS + Math.floor(roll() * STEPS)]!, a = roll() * 2 * Math.PI, l = 0.8 + roll() * 2.2; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + Math.cos(a) * l, p.y + Math.sin(a) * l); g.stroke(); } });
  const tone = (t: number) => `rgb(${PAPER[0].map((v, i) => Math.round(mix(v, PAPER[1][i]!, t))).join(",")})`, low = s.shade * 0.45;
  const across = g.createLinearGradient(0, 0, w, h); across.addColorStop(0, tone(low)); across.addColorStop(0.5, tone(low + 0.12)); across.addColorStop(1, tone(low + 0.4)); path(face); g.fillStyle = across; g.fill();
  g.save(); path(face); g.clip();
  // Laid: the close wires of the mould along it, and the chains across them, an inch apart.
  g.strokeStyle = "rgba(120, 98, 62, .075)"; g.lineWidth = 0.6; for (let y = 1; y < h; y += 2.5) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.strokeStyle = "rgba(120, 98, 62, .14)"; g.lineWidth = 0.9; for (let x = w * (0.06 + 0.08 * roll()); x < w; x += w * 0.155) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  // Specks and threads of the rag, and the soil of hands about the edges.
  for (let n = 0; n < 150; n++) { const x = roll() * w, y = roll() * h, a = roll() * Math.PI, l = 0.5 + roll() * 2.6; g.strokeStyle = roll() < 0.5 ? "rgba(110, 86, 48, .16)" : "rgba(255, 253, 244, .4)"; g.lineWidth = 0.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (let n = 0; n < 5; n++) { const i = Math.floor(roll() * face.length), p = face[i]!, r = w * (0.1 + 0.16 * roll()), b = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); b.addColorStop(0, "rgba(150, 118, 66, .13)"); b.addColorStop(1, "rgba(150, 118, 66, 0)"); g.fillStyle = b; g.fillRect(p.x - r, p.y - r, 2 * r, 2 * r); }
  // Where it was once folded: a line that takes the light on the one side and loses it on the other.
  if (s.crease !== null) { const y = h * s.crease, lean = (roll() - 0.5) * 0.02 * h; for (const [d, c] of [[-0.6, "rgba(255, 253, 245, .75)"], [0.5, "rgba(104, 80, 44, .22)"]] as const) { g.strokeStyle = c; g.lineWidth = 0.9; g.beginPath(); g.moveTo(0, y + d); g.lineTo(w, y + lean + d); g.stroke(); } }
  g.restore();
  // A fold shows a soft round edge, and a cut one a hard thin one.
  s.sides.forEach((side, i) => { if (side.edge === "torn") return; const run = [...edge.slice(i * STEPS, (i + 1) * STEPS), edge[((i + 1) % 4) * STEPS]!]; g.beginPath(); run.forEach((p, n) => (n ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.strokeStyle = side.edge === "folded" ? "rgba(112, 88, 50, .22)" : "rgba(96, 74, 40, .38)"; g.lineWidth = side.edge === "folded" ? 2.2 : 0.6; g.stroke(); });
  g.restore();
}
