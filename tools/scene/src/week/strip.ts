/**
 * The strip of hours under the chart (docs/design/the-weeks-plan-as-built.md; T290, WP3): all the time that is left before she must be back at the cove, ruled off as a master rules a slip of paper beside his chart. The nights are
 * shaded in ink, with the moon and the high waters marked, and each leg of the plan is a block upon it, to scale and with its number, so that a landing by daylight, idle hours and a late return are seen and not worked out.
 */
import type { Block, Strip } from "../../../../src/exercise/week-strip.ts";
import { INK, PAPER, PENCIL, SERIF, TRACK } from "../../../deck/src/chart-paper.ts";

const NIGHT = "#5d5a63", DUSK = "#c3b699", CHOSEN = "#b5651d", LEFT = 16, TOP = 26, BAND = 58, HIGH = 26;
/** What each kind of work is filled with; the boats, which matter most, darkest. */
const FILL: Readonly<Record<Block["work"], string>> = { sail: "#e2d3a8", wait: "#f6efda", seen: "#d9bf85", boats: "#c98d4e", home: "#e2d3a8" };

export class HourStrip {
  /** What was drawn, and where (for the page's own test). */
  boxes: { n: number; x0: number; x1: number }[] = [];
  private strip: Strip | null = null;
  private chosen: number | null = null;
  constructor(private readonly canvas: HTMLCanvasElement, press: (n: number) => void) {
    const at = (e: MouseEvent): number | undefined => { const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return y < TOP || y > TOP + BAND ? undefined : [...this.boxes].reverse().find((b) => x >= b.x0 - 3 && x <= b.x1 + 3)?.n; };
    canvas.addEventListener("pointermove", (e) => { const b = this.strip?.blocks.find((x) => x.n === at(e)); canvas.style.cursor = b ? "pointer" : "default"; canvas.title = b ? `${b.n}. ${b.words}: ${b.hours}` : ""; });
    canvas.addEventListener("click", (e) => { const n = at(e); if (n) press(n); });
  }
  show(strip: Strip | null, chosen: number | null): void { this.strip = strip; this.chosen = chosen; this.draw(); }

  draw(): void {
    const c = this.canvas, s = this.strip, dpr = devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight, g = c.getContext("2d")!; if (!w) return;
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = PAPER; g.fillRect(0, 0, w, h); this.boxes = []; if (!s) return;
    const px = (w - 2 * LEFT) / (s.to - s.from), x = (t: number) => LEFT + (Math.max(s.from, Math.min(s.to, t)) - s.from) * px, bottom = TOP + BAND;
    const text = (words: string, at: number, y: number, o: { font?: string; colour?: string; align?: CanvasTextAlign } = {}) => { g.font = o.font ?? `italic 12px ${SERIF}`; g.fillStyle = o.colour ?? INK; g.textAlign = o.align ?? "center"; g.textBaseline = "alphabetic"; g.fillText(words, at, y); };
    // The light and the dark.
    for (const n of s.nights) {
      for (const [a, b, from, to] of [[n.sunset, n.dark, DUSK, NIGHT], [n.first, n.sunrise, NIGHT, DUSK]] as const) if (b > s.from && a < s.to) { const grad = g.createLinearGradient(x(a), 0, Math.max(x(a) + 1, x(b)), 0); grad.addColorStop(0, from); grad.addColorStop(1, to); g.fillStyle = grad; g.fillRect(x(a), TOP, x(b) - x(a), BAND); }
      g.fillStyle = NIGHT; g.fillRect(x(n.dark), TOP, x(n.first) - x(n.dark), BAND);
    }
    // The moon, a pale line along the top of the night with its shape at the beginning.
    for (const m of s.moons) { g.strokeStyle = "#f3e7bd"; g.lineWidth = 2; g.beginPath(); g.moveTo(x(m.from), TOP + 8); g.lineTo(x(m.to), TOP + 8); g.stroke(); moon(g, (x(m.from) + x(m.to)) / 2, TOP + 8); }
    // Every sixth hour ruled, the days named at the noon of each.
    g.strokeStyle = PENCIL; g.lineWidth = 1; g.strokeRect(LEFT, TOP, w - 2 * LEFT, BAND);
    for (let t = Math.ceil(s.from / 6) * 6; t <= s.to; t += 6) { const midnight = t % 24 === 0, y = midnight ? TOP - 16 : bottom; g.globalAlpha = midnight ? 1 : 0.7; g.beginPath(); g.moveTo(x(t), y); g.lineTo(x(t), bottom + (midnight ? 12 : t % 12 ? 4 : 7)); g.stroke(); g.globalAlpha = 1; if (px * 24 > 90 && t % 24 === 12 && x(t) > LEFT + 50 && x(t) < w - LEFT - 120) text("noon", x(t), bottom + 18, { font: `italic 11px ${SERIF}`, colour: PENCIL }); }
    s.days.forEach((d, i) => { const a = x(d.at), b = x(s.days[i + 1]?.at ?? s.to), room = b - a; g.font = `italic 13px ${SERIF}`; const words = g.measureText(d.name).width < room - 6 ? d.name : d.short; if (g.measureText(words).width < room - 2) text(words, (a + b) / 2, TOP - 8, { font: `italic 13px ${SERIF}` }); });
    // High water.
    for (const t of s.highs) { const at = x(t); g.strokeStyle = "#2f5d73"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(at - 6, bottom - 5); g.quadraticCurveTo(at - 3, bottom - 11, at, bottom - 5); g.quadraticCurveTo(at + 3, bottom - 11, at + 6, bottom - 5); g.stroke(); }
    // The legs.
    const y = TOP + 17, box = (from: number, to: number) => ({ x0: x(from), x1: Math.max(x(from) + 3, x(to)) });
    if (s.home) { const b = box(s.home.from, s.home.to); g.setLineDash([4, 3]); g.strokeStyle = s.home.late ? TRACK : PAPER; g.lineWidth = 1.6; g.strokeRect(b.x0, y + 4, b.x1 - b.x0, HIGH - 8); g.setLineDash([]); }
    for (const b of s.blocks) {
      const { x0, x1 } = box(b.from, b.to), wide = x1 - x0; this.boxes.push({ n: b.n, x0, x1 });
      g.fillStyle = FILL[b.work]; g.fillRect(x0, y, wide, HIGH); g.strokeStyle = b.n === this.chosen ? CHOSEN : b.wrong ? TRACK : INK; g.lineWidth = b.n === this.chosen || b.wrong ? 2.2 : 1; if (b.guessed) g.setLineDash([5, 3]); g.strokeRect(x0, y, wide, HIGH); g.setLineDash([]);
      // What is wrong is struck through as well as red, for whoever does not see red.
      if (b.wrong) { g.beginPath(); g.moveTo(x0, y + HIGH); g.lineTo(x1, y); g.stroke(); }
      g.font = `12px ${SERIF}`; const both = `${b.n} ${b.words}`; if (g.measureText(both).width < wide - 4) text(both, (x0 + x1) / 2, y + 17, { font: `12px ${SERIF}` }); else if (wide > 9) text(String(b.n), (x0 + x1) / 2, y + 17, { font: `bold 12px ${SERIF}` });
    }
    // Now, and the hour at which she is wanted.
    g.fillStyle = TRACK; for (const [at, to] of [[s.from, 1], [Math.min(s.to, s.home?.late ? s.home.to : s.to), -1]] as const) { g.beginPath(); g.moveTo(x(at), bottom + 1); g.lineTo(x(at) + 7 * to, bottom + 12); g.lineTo(x(at), bottom + 12); g.fill(); }
    text("now", x(s.from) + 9, bottom + 14, { align: "left", colour: TRACK }); text("back at the cove", w - LEFT - 9, bottom + 14, { align: "right", colour: TRACK });
    // What the marks are.
    const k = h - 7, small = `italic 11px ${SERIF}`; let at = LEFT; const key = (draw: (cx: number) => void, words: string) => { draw(at + 8); g.font = small; text(words, at + 20, k, { font: small, colour: PENCIL, align: "left" }); at += 34 + g.measureText(words).width; };
    key((cx) => { g.fillStyle = NIGHT; g.fillRect(cx - 7, k - 9, 14, 10); }, "dark"); key((cx) => { g.fillStyle = NIGHT; g.fillRect(cx - 7, k - 9, 14, 10); moon(g, cx, k - 4); }, "the moon up");
    key((cx) => { g.strokeStyle = "#2f5d73"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx - 6, k - 1); g.quadraticCurveTo(cx - 3, k - 8, cx, k - 1); g.quadraticCurveTo(cx + 3, k - 8, cx + 6, k - 1); g.stroke(); }, "high water");
    if (s.home) key((cx) => { g.setLineDash([4, 3]); g.strokeStyle = PENCIL; g.lineWidth = 1.4; g.strokeRect(cx - 7, k - 9, 14, 10); g.setLineDash([]); }, "the way back from there");
    if (s.blocks.some((b) => b.guessed)) key((cx) => { g.setLineDash([5, 3]); g.strokeStyle = INK; g.lineWidth = 1; g.fillStyle = FILL.sail; g.fillRect(cx - 7, k - 9, 14, 10); g.strokeRect(cx - 7, k - 9, 14, 10); g.setLineDash([]); }, "by today's wind");
  }
}
function moon(g: CanvasRenderingContext2D, x: number, y: number): void { g.save(); g.fillStyle = "#f3e7bd"; g.beginPath(); g.arc(x, y, 4.5, -Math.PI / 2, Math.PI / 2); g.quadraticCurveTo(x + 2.5, y, x, y - 4.5); g.fill(); g.restore(); }
