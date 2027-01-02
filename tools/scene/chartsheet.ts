/**
 * The chart of the bay of Saint-Brieuc as one large picture, for the paper on the tables of the photographed rooms (docs/design/the-jersey-scenes.md): the game's own chart, by the
 * drawing of the page's chart, with no ship and nothing learned on it.
 *   npx tsx tools/scene/chartsheet.ts <out.png> [across, 4096] [bare]      bare: with no rose. The rose is the engraved one that every chart has (tools/deck/src/rose.ts, T286)
 */
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright";
import { loadCoast } from "../../src/cli/coast-file.ts";
import { chartCoastOf } from "../../src/present/chart-coast.ts";

const [out = "chart.png", across = "4096", bare = ""] = process.argv.slice(2), here = fileURLToPath(new URL(".", import.meta.url));
const code = `import { fit, local, toScreen } from "../deck/src/chart.ts"; import { drawCoast, drawGrid, drawScale, INK, PAPER, SERIF } from "../deck/src/chart-paper.ts"; import { drawEngravedRose } from "../deck/src/rose.ts";
  window.draw = (coast, BAY, w, h, scale, rose) => { const c = document.querySelector("canvas"), g = c.getContext("2d"); c.width = w * scale; c.height = h * scale; g.scale(scale, scale); g.fillStyle = PAPER; g.fillRect(0, 0, w, h);
    const v = fit(BAY, w, h, 22), at = (p) => toScreen(v, w, h, local(BAY, p)), sw = at({ lat: BAY.south, lon: BAY.west }), ne = at({ lat: BAY.north, lon: BAY.east });
    drawGrid(g, BAY, v, h, at, coast.graticule ?? { dLat: 0, dLon: 0 }); g.save(); g.beginPath(); g.rect(sw.px, ne.py, ne.px - sw.px, sw.py - ne.py); g.clip(); drawCoast(g, coast, at); g.restore();
    if (rose) drawEngravedRose(g, ne.px - 76, sw.py - 63, 54); g.fillStyle = INK; g.font = "italic 26px " + SERIF; g.textAlign = "left"; g.fillText("The Bay of Saint-Brieuc", sw.px + 46, sw.py - 70); drawScale(g, v.pxPerMile, sw.px + 46, sw.py - 48); };`;
const made = await build({ stdin: { contents: code, resolveDir: here, loader: "ts" }, bundle: true, write: false, format: "iife" });
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
await page.setContent("<body style='margin:0'><canvas></canvas>"); await page.addScriptTag({ content: made.outputFiles[0]!.text });
/** Bréhat to Cape Frehel, as far north as the game has its soundings. */
const BAY = { south: 48.49, north: 48.955, west: -3.075, east: -2.235 }, w = 1180, h = 1000;
await page.evaluate(([coast, bay, w, h, s, rose]) => (window as never as { draw(...a: unknown[]): void }).draw(coast, bay, w, h, s, rose), [chartCoastOf(loadCoast()), BAY, w, h, Number(across) / w, bare !== "bare"] as const);
mkdirSync(dirname(resolve(out)), { recursive: true });
const { writeFileSync } = await import("node:fs");
writeFileSync(out, Buffer.from((await page.evaluate(() => document.querySelector("canvas")!.toDataURL("image/png"))).split(",")[1]!, "base64"));
console.log(out); await browser.close(); process.exit(0);
