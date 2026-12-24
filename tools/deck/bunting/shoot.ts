/**
 * Pictures of the flags from her own quarterdeck, to be looked at: our ensign astern, and the nearest two vessels' through the glass, in the first command.
 *   npx tsx tools/deck/bunting/shoot.ts <folder> [new|old] [wind in m/s ...]      (build the page first: npm run deck:build)
 */
import { chromium } from "playwright";
import { join } from "node:path";
import { startLevel } from "../../../src/cli/game.ts";
import { takeTheMarieJeanne } from "../../../test/cli/ruse.ts";
import { startVizServer } from "../../../src/cli/viz-server.ts";

const [out, which = "new", ...winds] = process.argv.slice(2) as [string, string?, ...string[]];
const level = startLevel("first-command", { seed: 4, autoPause: "off", station: null, save: null, replay: null });
if ("error" in level) throw new Error(level.error);
const session = level.session;
takeTheMarieJeanne({ s: session, log: [] }); // the merchant under our lee, and our own colours up
const server = await startVizServer(session, { port: 0, deckDir: join(import.meta.dirname, "../dist"), liveHz: 5 });
const browser = await chromium.launch({ args: ["--use-angle=vulkan", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
page.on("pageerror", (e) => console.log("page error:", String(e))); page.on("console", (m) => { if (m.type() !== "log" && m.type() !== "info") console.log(m.type(), m.text().slice(0, 200)); });
await page.goto(`${server.url}deck/${which === "new" ? "?view=new" : ""}`);
await page.waitForFunction("window.__deck && window.__deck.connected && window.__deck.framesIn > 0 && window.__deck.renders > 5", undefined, { timeout: 60_000 });
console.log(await page.evaluate("(() => { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(e.UNMASKED_RENDERER_WEBGL); })()"));
await page.addStyleTag({ content: "body > *:not(canvas):not(:has(canvas)) { visibility: hidden !important; }" });
for (const w of winds.length ? winds : ["as it is"]) {
  await page.evaluate(`window.__deck.flagWind = ${Number(w) || "null"}`);
  const f = await page.evaluate("(() => { const f = window.__deck.latest(), v = f.things.filter((t) => t.kind === 'vessel'); return { heading: f.own.heading, colours: f.own.colours, v: v.map((t) => ({ id: t.id, dx: t.dx, dy: t.dy, colours: t.colours })) }; })()") as { heading: number; colours: string; v: { id: string; dx: number; dy: number; colours: string | null }[] };
  const near = f.v.sort((a, b) => Math.hypot(a.dx, a.dy) - Math.hypot(b.dx, b.dy)).slice(0, 2);
  const way = (t: { dx: number; dy: number }) => (((Math.atan2(t.dx, t.dy) * 180) / Math.PI - f.heading + 540) % 360) - 180;
  console.log(f.colours, near.map((t) => `${t.id} ${t.colours} ${Math.round(Math.hypot(t.dx, t.dy))} m`).join("; "));
  // From the water off her quarter, on the side her ensign blows to, and a little aft of her.
  const from = (off: number, astern: number, up: number) => { const h = (f.heading * Math.PI) / 180, side = h - Math.PI / 2, a = h + Math.PI; return [off * Math.sin(side) + astern * Math.sin(a), up, -off * Math.cos(side) - astern * Math.cos(a)]; };
  for (const [name, look, eye] of [["ensign", "{ glass: false, yaw: 62, pitch: 13 }", from(19, 17, 5)], ["whole", "{ glass: false, yaw: 66, pitch: 7 }", from(52, 30, 5)], ...near.slice(0, 1).map((v) => [v.id, `{ glass: true, yaw: ${way(v)}, pitch: 1.5 }`, null])] as [string, string, number[] | null][]) {
    await page.evaluate(`window.__deck.eyeOff = ${JSON.stringify(eye)}`);
    await page.evaluate(`Object.assign(window.__deck.look, ${look})`);
    await page.waitForTimeout(3200);
    await page.screenshot({ path: `${out}/${which}-${name}-${w.replaceAll(" ", "")}.png` });
  }
}
await browser.close(); await server.close(); process.exit(0);
