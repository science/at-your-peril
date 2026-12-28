/** The plan at the end: the beach, the break, the rocks, where she went, and the seas that did something to her. It is how a man sees what he did. */
import { ROCKS, type Run } from "../../../src/exercise/cutter/run.ts";
import { feetHigh, worstBlow } from "../../../src/exercise/cutter/report.ts";

export function drawPlan(canvas: HTMLCanvasElement, r: Run): void {
  const g = canvas.getContext("2d")!, W = canvas.width, H = canvas.height, far = 235, scale = (H - 40) / (far + 16), px = (y: number): number => W / 2 + y * scale, py = (x: number): number => 34 + (x + 16) * scale;
  g.fillStyle = "#10202b"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#4b4433"; g.fillRect(0, 0, W, py(0));
  const inner = g.createLinearGradient(0, py(0), 0, py(r.outer)); inner.addColorStop(0, "rgba(190,210,216,.34)"); inner.addColorStop(1, "rgba(190,210,216,.07)"); g.fillStyle = inner; g.fillRect(0, py(0), W, py(r.outer) - py(0));
  g.strokeStyle = "rgba(210,226,230,.6)"; g.setLineDash([5, 6]); g.beginPath(); g.moveTo(0, py(r.outer)); g.lineTo(W, py(r.outer)); g.stroke(); g.setLineDash([]);
  g.font = "italic 15px Fell, Georgia, serif"; g.fillStyle = "#d9ccb0"; g.fillText("the beach", 10, 22);
  for (const k of ROCKS) { g.fillStyle = "#05080a"; g.beginPath(); g.arc(px(k.y), py(k.x), k.r * scale, 0, 7); g.fill(); g.strokeStyle = "rgba(200,215,220,.35)"; g.stroke(); }
  g.fillStyle = "#c9d6da"; g.shadowColor = "#05080a"; g.shadowBlur = 5; g.fillText("where the big seas break", 10, py(r.outer) + 17); g.shadowBlur = 0;
  g.fillStyle = "#ffb060"; g.beginPath(); g.arc(px(0), py(-13), 4, 0, 7); g.fill();
  const out = r.track.findIndex((p, i) => i > 20 && r.grounded !== null && p.t > r.grounded);
  const line = (from: number, to: number, colour: string): void => { g.strokeStyle = colour; g.lineWidth = 2; g.beginPath(); r.track.slice(from, to).forEach((p, i) => (i ? g.lineTo(px(p.y), py(p.x)) : g.moveTo(px(p.y), py(p.x)))); g.stroke(); };
  line(0, out < 0 ? undefined as never : out + 1, "#f0dfb8"); if (out > 0) line(out, r.track.length, "#8fc6d8");
  // Her keel every five seconds inside the break, so that how she lay to the seas can be seen.
  g.lineWidth = 1.5;
  for (const p of r.track) if (Math.round(p.t) % 5 === 0 && p.x < r.outer + 25) { const c = Math.cos(p.heading) * 6.5, s = Math.sin(p.heading) * 6.5; g.strokeStyle = "rgba(255,245,220,.75)"; g.beginPath(); g.moveTo(px(p.y) - s, py(p.x) + c); g.lineTo(px(p.y) + s, py(p.x) - c); g.stroke(); }
  const worst = worstBlow(r);
  for (const w of r.blows) if (w.heavy && w !== worst && w.x < r.outer + 20) { g.fillStyle = "rgba(200,225,235,.8)"; g.beginPath(); g.arc(px(w.y), py(w.x), 3, 0, 7); g.fill(); }
  if (worst && (r.boat.over || worst.x < r.outer + 20 && (worst.ran > 1 || worst.slew > 35 || worst.water > 260))) {
    const x = px(worst.y), y = py(worst.x), right = x < W * 0.55; g.strokeStyle = "#ff7a55"; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 9, 0, 7); g.stroke(); g.fillStyle = "#ffb49c"; g.textAlign = right ? "left" : "right";
    const say = [`a sea of ${feetHigh(worst.height)}`, worst.ran > 1 ? `she ran with it ${Math.round(worst.ran)} s` : worst.off > 25 ? `${Math.round(worst.off)}° across it` : "it came aboard", ...(worst.slew > 35 && worst.ran > 1 ? [`and slewed ${Math.round(worst.slew)}°`] : [])];
    // The words stand on a dark ground, or the line of the break strikes them out.
    const wide = Math.max(...say.map((w) => g.measureText(w).width)) + 10, tall = say.length * 17 + 6; g.fillStyle = "rgba(10,20,28,.85)"; g.fillRect(x + (right ? 11 : -11 - wide), y - tall / 2, wide, tall); g.fillStyle = "#ffb49c";
    say.forEach((words, i) => g.fillText(words, x + (right ? 15 : -15), y + 5 + (i - (say.length - 1) / 2) * 17)); g.textAlign = "left";
  }
  if (r.boat.over) { const p = r.track.at(-1)!; g.strokeStyle = "#ff7a55"; g.lineWidth = 3; g.beginPath(); g.moveTo(px(p.y) - 7, py(p.x) - 7); g.lineTo(px(p.y) + 7, py(p.x) + 7); g.moveTo(px(p.y) + 7, py(p.x) - 7); g.lineTo(px(p.y) - 7, py(p.x) + 7); g.stroke(); }
}
