/**
 * The pilot's bay on the captain's chart, close and from straight above, as Renouf leaves it (T286, part C; the card council-chart): the game's own sheet of the bay as it is printed, with no channel on it,
 * and in pencil four crosses at the pilot's marks (src/coast/pilots-bay.ts), and nothing else: no line, no ring, nothing at the entry or the pool, for the captain is to work those out himself (the user's ruling).
 *   npx tsx tools/scene/pilotsheet.ts <out.png> [across, 3840] [ink]      ink: the print and the pencil on white, for INK= of chart-back.py
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright";
import { PILOTS_MARKS, PILOTS_ORIGIN, pilotsBay } from "../../src/coast/pilots-bay.ts";
import { toLatLon } from "../../src/core/geo.ts";
import { chartCoastOf } from "../../src/present/chart-coast.ts";

const [out = "pilots.png", across = "3840", how = ""] = process.argv.slice(2), here = fileURLToPath(new URL(".", import.meta.url));
/** The picture in the sheet's own units, how many metres a unit is, and the place in the bay at its middle. */
const W = 860, H = W * 9 / 16, METRES = 11.2, MID = { x: 1310, y: 650 };
const code = `import { drawCoast, drawTitle, INK, PAPER } from "../deck/src/chart-paper.ts";
  window.draw = (coast, o) => { const c = document.querySelector("canvas"), g = c.getContext("2d"), k = o.across / o.W; c.width = o.across; c.height = Math.round(o.H * k); g.scale(k, k); g.fillStyle = o.ink ? "#fff" : PAPER; g.fillRect(0, 0, o.W, o.H);
    const at = (p) => ({ px: o.W / 2 + (p.lon - o.mid.lon) * o.perLon, py: o.H / 2 - (p.lat - o.mid.lat) * o.perLat });
    drawCoast(g, coast, at); drawTitle(g, coast, at);
    const edge = at(o.east).px + 3; g.strokeStyle = INK; for (const [x, wide] of [[edge, .8], [edge + 3.5, 1.8]]) { g.lineWidth = wide; g.beginPath(); g.moveTo(x, -5); g.lineTo(x, o.H + 5); g.stroke(); }
    // Pencil: four crosses by a quick hand, no two alike: how far each arm goes from the middle, how it leans and bends, and how hard it was pressed. The same on every run.
    let seed = 7; const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - .5; g.lineCap = "round";
    const flick = (c, [x0, y0, x1, y1, bend, wide, dark]) => { let was = null; const l = Math.hypot(x1 - x0, y1 - y0); for (let t = 0; t <= 1.001; t += .4 / l) { const off = bend * 4 * t * (1 - t) + chance() * .22, p = [c.px + x0 + (x1 - x0) * t - (y1 - y0) / l * off, c.py + y0 + (y1 - y0) * t + (x1 - x0) / l * off];
      if (was) { g.strokeStyle = "rgba(58,55,56," + dark * (1 - .3 * t * t) * (.7 + chance() * .6) + ")"; g.lineWidth = wide * (1.15 - .5 * t) * (.85 + chance() * .4); g.beginPath(); g.moveTo(...was); g.lineTo(...p); g.stroke(); } was = p; } };
    const HAND = [[[-7, -6, 8.5, 7.5, .7, 1.3, .8], [6.5, -8, -5.5, 7, -.5, 1.1, .75]], [[-6, -7.5, 5.5, 6, -.6, 1.2, .75], [8.5, -5, -8, 5.5, .8, 1.3, .8]], [[-5, -5.5, 7, 5, .4, 1.35, .85], [4.5, -7, -6.5, 8.5, .9, 1.05, .7]], [[-8, -4.5, 7, 7.5, -.8, 1.15, .75], [7.5, -6.5, -4.5, 5, .3, 1.35, .85]]];
    o.marks.map(at).forEach((c, n) => HAND[n].forEach(([x0, y0, x1, y1, bend, wide, dark]) => { const f = [x0, y0, x1, y1].map((v) => v * 1.45); flick(c, [...f, bend * 1.6, wide * 1.7, dark]); flick(c, [f[0] + 1, f[1] + .3, f[2] - 2, f[3] - 2.4, bend, wide * 1.2, dark * .7]); }));
    if (o.ink) return;
    // The sheet on the table in lamplight, roughly, for the paint to begin from: the light from the upper left, the paper's edge at the right with its shadow, the dark table beyond.
    const end = edge + 26, light = g.createRadialGradient(o.W * .3, o.H * .3, o.W * .08, o.W * .36, o.H * .42, o.W * .72); light.addColorStop(0, "#fff6e2"); light.addColorStop(.5, "#e6cfa6"); light.addColorStop(1, "#7a5a36");
    g.globalCompositeOperation = "multiply"; g.fillStyle = light; g.fillRect(0, 0, o.W, o.H); g.globalCompositeOperation = "source-over";
    const wood = g.createLinearGradient(end, 0, o.W, 0); wood.addColorStop(0, "#0d0704"); wood.addColorStop(.12, "#2a160b"); wood.addColorStop(1, "#150b06"); g.fillStyle = wood; g.beginPath(); g.moveTo(end, -5); for (let y = -5; y <= o.H + 5; y += 4) g.lineTo(end + Math.sin(y / 70) * 1.6 + Math.sin(y / 17) * .4, y); g.lineTo(o.W + 5, o.H + 5); g.lineTo(o.W + 5, -5); g.fill();
    // His pencil, laid down half on the margin.
    g.save(); g.translate(end + 6, o.H * .77); g.rotate(-1.02); g.fillStyle = "rgba(0,0,0,.45)"; g.fillRect(-44, 3, 92, 6); g.fillStyle = "#8a5630"; g.fillRect(-46, -3, 92, 6.4); g.fillStyle = "#b98a55"; g.beginPath(); g.moveTo(46, -3); g.lineTo(60, .2); g.lineTo(46, 3.4); g.fill(); g.fillStyle = "#26242a"; g.fillRect(55, -.6, 6, 1.6); g.restore(); };`;
const made = await build({ stdin: { contents: code, resolveDir: here, loader: "js" }, bundle: true, write: false, format: "iife" });
const bay = pilotsBay(), ll = (p: { x: number; y: number }) => toLatLon(PILOTS_ORIGIN, p), a = ll(MID), b = ll({ x: MID.x + 1000, y: MID.y + 1000 }), coast = chartCoastOf(bay);
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
await page.setContent("<body style='margin:0'><canvas></canvas>"); await page.addScriptTag({ content: made.outputFiles[0]!.text });
await page.evaluate(([c, o]) => (window as never as { draw(...x: unknown[]): void }).draw(c, o), [{ ...coast, words: coast.words?.filter((w) => !w.pencil) }, {
  W, H, across: Number(across), ink: how === "ink", mid: a, perLon: 1000 / METRES / (b.lon - a.lon), perLat: 1000 / METRES / (b.lat - a.lat),
  marks: ["spire", "tree", "rock", "mill"].map((id) => ll(PILOTS_MARKS.find((m) => m.id === id)!)), east: ll({ x: bay.chart!.x0 + bay.chart!.cols * bay.chart!.cell, y: 0 }) }] as const);
writeFileSync(out, Buffer.from((await page.evaluate(() => document.querySelector("canvas")!.toDataURL("image/png"))).split(",")[1]!, "base64"));
console.log(out); await browser.close(); process.exit(0);
