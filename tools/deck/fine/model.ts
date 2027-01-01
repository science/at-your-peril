/**
 * A photograph of one ship by herself, as the deck page draws her, to be the first picture that a painting of her is made from
 * (docs/design/how-a-picture-is-made.md, "A ship"): any class, any heading and wind, any light, seen from where one likes.
 *
 *   npx tsx tools/deck/fine/model.ts <out.png> --ship brig-corvette --heading 150 --wind 40 --from 196 --off 44 [--up 1] [--look 0,15]
 *     [--sails fore-topsail,main-topsail,...] [--colours french|british] [--sun 127,-1] [--lux 250] [--sea 1.2] [--size 3840x2160]
 *
 * --from: on what bearing from her the camera stands (deg true), --off how far off (m), --up how high above the captain's own eye (m);
 * --look: so far to the right of her (deg), and so far up. --sun: its bearing and height (deg). Needs the built page (npm run deck:build).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync, gzipSync } from "node:zlib";
import { chromium } from "playwright";
import { play } from "./serve.ts";

const a = process.argv.slice(2), out = a[0]!, HERE = fileURLToPath(new URL(".", import.meta.url));
const opt = (n: string, or: string) => { const i = a.indexOf(`--${n}`); return i < 0 ? or : a[i + 1]!; };
const num = (n: string, or: string) => opt(n, or).split(",").map(Number);
const [heading] = num("heading", "150"), [wind] = num("wind", "40"), [from] = num("from", "196"), [off] = num("off", "44"), [up] = num("up", "0"), look = num("look", "0,12"), sun = num("sun", "127,10"), [lux] = num("lux", "6000"), [sea] = num("sea", "1.2"), size = opt("size", "3840x2160").split("x").map(Number);

// The yards: square across the keel at 90, braced round by half of what the wind is off right aft; the fore-and-aft sails out to leeward.
const rel = ((wind! - heading! + 540) % 360) - 180, side = rel < 0 ? 1 : -1, yards = 90 + (side * (180 - Math.abs(rel))) / 2, sheet = -side * (85 - (180 - Math.abs(rel)) * 0.45), DIST = 600;
const day = JSON.parse(gunzipSync(readFileSync(join(HERE, "days", "dusk.json.gz"))).toString()) as { frames: Record<string, any>[] };
for (const f of day.frames) {
  f.things = [{ ...f.things[0], shape: opt("ship", "brig-corvette"), dx: 0, dy: DIST, heading, set: opt("sails", "fore-topsail,main-topsail,fore-topmast-staysail,spanker").split(","), clarity: 1, air: 1, colours: opt("colours", "french"), heel: -3 * side, trim: { fore: yards, main: yards, mizzen: yards, head: sheet, stay: sheet, spanker: sheet } }];
  f.shot = []; f.falls = []; Object.assign(f.wind, { from: wind, speed: 7, kn: 14, force: 4 }); Object.assign(f.sea, { from: wind, waveHeight: sea }); Object.assign(f.sky, { lux, sun: { bearing: sun[0], altitude: sun[1] } }); f.sky.moon.altitude = -30;
}
mkdirSync(join(HERE, "raw", "days"), { recursive: true }); writeFileSync(join(HERE, "raw", "days", "model.json.gz"), gzipSync(JSON.stringify(day)));

const browser = await chromium.launch({ channel: "chromium", args: ["--use-angle=gl", "--ignore-gpu-blocklist", "--enable-gpu", "--mute-audio"] });
const server = await play("model", { paused: true, at: 20 }), page = await browser.newPage({ viewport: { width: size[0]!, height: size[1]! } });
page.on("pageerror", (e) => console.log("page error:", e.message));
await page.goto(server.url + "?view=new");
await page.waitForFunction("window.__deck && window.__deck.latest() && window.__deck.renders > 5", null, { timeout: 60000 });
await page.addStyleTag({ content: "body > *:not(#view):not(canvas):not(script) { visibility: hidden !important }" });
server.at(14, false);
const r = (from! * Math.PI) / 180;
await page.evaluate((v) => {
  const d = (window as any).__deck; d.eyeOff = v.off;
  Object.assign(d.look, { yaw: ((v.along - d.latest().own.heading + 540) % 360) - 180, pitch: v.pitch, eyePitch: v.pitch, glass: false, station: 0 });
}, { off: [off! * Math.sin(r), up!, -(DIST + off! * Math.cos(r))], along: from! + 180 + look[0]!, pitch: look[1]! });
await page.waitForTimeout(6500);
mkdirSync(dirname(out), { recursive: true }); await page.screenshot({ path: out });
await browser.close(); server.close(); console.log(out); process.exit(0);
