/**
 * Photographs moments of a recorded fight from chosen places, by the game's own naval view: what the paintings of the letter are made from, so that their ships, guns
 * and rigging are ours (docs/design/the-stills.md, "The letter").
 *   npx tsx tools/scene/moments.ts <folder> [name,name]
 * The fight is tools/deck/fine/record-fight.ts's, which is kept out of git: run that first where there is none. `npm run deck:build` before it.
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { play } from "../deck/fine/serve.ts";
import { MOMENTS } from "./moments-list.ts";

const [out = "moments", some] = process.argv.slice(2), only = some?.split(","), names = Object.keys(MOMENTS).filter((n) => !only || only.includes(n)); mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chromium", args: ["--use-angle=gl", "--ignore-gpu-blocklist", "--enable-gpu", "--mute-audio"] });
const server = await play("fight", { paused: true, at: 60 }), page = await browser.newPage({ viewport: { width: 1920, height: 1080 } }), told = new Set<string>();
page.on("pageerror", (e) => { if (!told.has(e.message)) { told.add(e.message); console.log("page error:", e.message); } });
await page.goto(`${server.url}?view=new`);
await page.waitForFunction(() => (window as never as { __deck: { renders: number; latest(): unknown } }).__deck?.latest() && (window as never as { __deck: { renders: number } }).__deck.renders > 5, null, { timeout: 60000 });
await page.addStyleTag({ content: "body > *:not(#view):not(canvas):not(script) { visibility: hidden !important }" });
for (const n of names) {
  const v = MOMENTS[n]!;
  // Run up to it at its own pace, so that the smoke and the wake are what they would be.
  server.at(v.at - 5, false);
  const aimed = () => page.evaluate((v) => {
    const d = (window as never as { __deck: { look: Record<string, unknown>; eyeOff: unknown; latest(): { own: { heading: number }; things: { id: string; dx: number; dy: number }[] } } }).__deck, f = d.latest(), h = f.things.find((t) => t.id === v.aim);
    let yaw = v.yaw + (h ? ((Math.atan2(h.dx, h.dy) * 180) / Math.PI - f.own.heading + 540) % 360 - 180 : 0);
    d.eyeOff = null;
    if (v.out) { const [way, far, up] = v.out, b = ((f.own.heading + way) * Math.PI) / 180; d.eyeOff = [Math.sin(b) * far, up, -Math.cos(b) * far]; yaw = v.yaw + ((way + 360) % 360) - 180; }
    Object.assign(d.look, { yaw, pitch: v.pitch, eyePitch: v.pitch, glass: !!v.glass, station: v.station ?? 0 });
  }, v);
  // She moves while the smoke is drawn: looked for again just before the moment.
  await aimed(); await page.waitForTimeout(3200); await aimed();
  await page.waitForFunction(`!window.__deck.fine || window.__deck.fine.now >= ${server.begins + v.at}`, null, { timeout: 9000, polling: 30 }).catch(() => console.log(n, "never came to its moment"));
  await page.screenshot({ path: `${out}/${n}.png` });
}
await browser.close(); server.close(); process.exit(0);
