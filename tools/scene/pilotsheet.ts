/**
 * The pilot's bay on the captain's chart, close and from straight above, as Renouf leaves it (T286, part C; the card council-chart): the game's own sheet of the bay as it is printed, with no channel on it,
 * and in pencil the four marks, the two bearings that meet at the entry, and the line in to the pool with a ring about its end, each where the game has it (src/coast/pilots-bay.ts).
 *   npx tsx tools/scene/pilotsheet.ts <out.png> [across, 3840] [ink]      ink: the print and the pencil on white, for INK= of chart-back.py
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright";
import { PILOTS_ENTRY, PILOTS_MARKS, PILOTS_ORIGIN, PILOTS_POOL, pilotsBay } from "../../src/coast/pilots-bay.ts";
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
    // Pencil: grey, soft, gone over once or twice by a hand that is not in a hurry; every stroke the same on every run.
    let seed = 7; const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - .5;
    const stroke = (a, b, wide, dark, times = 2) => { for (let n = 0; n < times; n++) { const l = Math.hypot(b.px - a.px, b.py - a.py), ux = (b.px - a.px) / l, uy = (b.py - a.py) / l, lean = chance() * .7; let was = null;
      for (let s = -2 * n; s <= l + 3 * n; s += .55) { const off = lean + Math.sin(s / 60 + n) * .25 + chance() * .18, p = [a.px + ux * s - uy * off, a.py + uy * s + ux * off]; if (was) { g.strokeStyle = "rgba(52,50,52," + dark * (.78 + chance() * .5) + ")"; g.lineWidth = wide * (.85 + chance() * .4); g.beginPath(); g.moveTo(...was); g.lineTo(...p); g.stroke(); } was = p; } } };
    g.lineCap = "round"; const m = o.marks.map(at), e = at(o.entry), pool = at(o.pool), past = (a, b, d) => { const l = Math.hypot(b.px - a.px, b.py - a.py); return { px: b.px + (b.px - a.px) / l * d, py: b.py + (b.py - a.py) / l * d }; };
    for (const p of m) { const r = 6.5; stroke({ px: p.px - r, py: p.py - r }, { px: p.px + r, py: p.py + r }, 1.15, .8); stroke({ px: p.px + r, py: p.py - r + .6 }, { px: p.px - r + .5, py: p.py + r }, 1.15, .8); }
    stroke(m[0], past(m[0], e, 16), .8, .6); stroke(m[1], past(m[1], e, 16), .8, .6); stroke(past(m[2], e, 5), m[2], 1.05, .8);
    for (let n = 0; n < 2; n++) { let was = null; for (let t = -.4; t < 6.5; t += .06) { const r = 10.5 + n * .6 + Math.sin(t * 2 + n) * .5, p = { px: pool.px + Math.cos(t) * r * 1.06, py: pool.py + Math.sin(t) * r }; if (was) stroke(was, p, 1, .5, 1); was = p; } }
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
  marks: ["spire", "tree", "rock", "mill"].map((id) => ll(PILOTS_MARKS.find((m) => m.id === id)!)), entry: ll(PILOTS_ENTRY), pool: ll(PILOTS_POOL), east: ll({ x: bay.chart!.x0 + bay.chart!.cols * bay.chart!.cell, y: 0 }) }] as const);
writeFileSync(out, Buffer.from((await page.evaluate(() => document.querySelector("canvas")!.toDataURL("image/png"))).split(",")[1]!, "base64"));
console.log(out); await browser.close(); process.exit(0);
