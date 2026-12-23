/**
 * Plays the scene in a browser and keeps a picture of each step, to be looked at:
 *   npx tsx tools/scene/shoot.ts <folder> <costly|clean|unboarded|unboarded-hole> [--size 1600x900] [--only about,how] [--answers "1|1 3|1|2"] [--gpu]
 * With --motion it takes, instead, ten pictures to the second of the page's clock while the head turns, while the lantern
 * swings and while the view goes down to the paper (and to the hole and back, if there is one): for tearing at near edges.
 * The page's clock is run by hand (`?still`), so a step takes no longer than it takes to draw.
 */
import { mkdirSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { chromium } from "playwright";
import { eveningServer } from "../../src/cli/evening.ts";

const [out = "shots", day = "costly", ...rest] = process.argv.slice(2), opt = (n: string, d: string) => (rest.includes(n) ? rest[rest.indexOf(n) + 1]! : d);
const [w, h] = opt("--size", "1600x900").split("x").map(Number) as [number, number], only = opt("--only", "").split(",").filter(Boolean);
const answers = opt("--answers", day === "clean" ? "3|1 2|1" : "1|1 3|1|2").split("|");
mkdirSync(out, { recursive: true });
const server = eveningServer();
await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
const browser = await chromium.launch({ args: ["--use-angle=gl", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: w, height: h } });
const errors: string[] = [];
page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errors.push(m.text().slice(0, 300)); });
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(`http://127.0.0.1:${(server.address() as AddressInfo).port}/?day=${day}&still${rest.includes("--motion") ? "" : "&quick"}`);
await page.waitForSelector("#begin:not([disabled])", { timeout: 30000 });
console.log("card:", await page.evaluate(() => { const g = (document.getElementById("room") as HTMLCanvasElement).getContext("webgl2")!; const e = g.getExtension("WEBGL_debug_renderer_info"); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : "?"; }));
/** Runs the page's clock on for so many seconds, a step at a time. */
const run = (s: number) => page.evaluate((s) => { const g = (window as any).scene; for (let i = 0; i < s * 20; i++) g.draw(0.05); }, s);
let n = 0;
async function snap(name: string): Promise<void> {
  n++;
  if (only.length && !only.some((o) => name.startsWith(o))) return;
  await page.evaluate(() => (window as any).scene.draw(0.001));
  await page.screenshot({ path: `${out}/${day}-${String(n).padStart(2, "0")}-${name}.png` });
}
/** Until the evening is at this beat and asks something. */
async function until(beat: string): Promise<void> {
  for (let i = 0; i < 80; i++) {
    await run(0.5);
    const ok = await page.evaluate((b) => { const s = (window as any).scene; return s.frame.beat === b && s.moved >= 1 && s.done && (!(document.getElementById("on") as HTMLButtonElement).hidden || document.querySelectorAll("#choices button").length > 0); }, beat);
    if (ok) { await run(4); return; }
    await page.waitForTimeout(40);
  }
  throw new Error(`never came to ${beat}; ${errors.join("; ")}`);
}
const mouse = async (x: number, y: number) => { await page.mouse.move(w * x, h * y); await run(3); };
await page.click("#begin");
await until("below"); await snap("below");
const hole = await page.evaluate(() => (window as any).scene.frame.room.hole as boolean);
await page.click("#on"); await until("about");
// `--stove`: as it would be had the loss been light.
if (rest.includes("--stove")) await page.evaluate(() => { (window as any).scene.frame.room.stove = true; });
await mouse(0.5, 0.5); await snap("about");
if (rest.includes("--motion")) {
  const film = async (name: string, frames: number, step = 0.1) => {
    for (let i = 0; i < frames; i++) {
      await page.evaluate((d) => { const g = (window as any).scene; g.draw(d / 2); g.draw(d / 2); }, step);
      await page.screenshot({ path: `${out}/${day}-${name}-${String(i).padStart(2, "0")}.jpg`, type: "jpeg", quality: 92 });
    }
  };
  await page.mouse.move(w * 0.02, h * 0.5); await film("turn", 24);
  await page.mouse.move(w * 0.98, h * 0.6); await film("back", 30);
  await page.mouse.move(w * 0.5, h * 0.5); await run(3); await film("swing", 16, 0.2);
  if (hole) {
    await page.evaluate(() => { void (window as any).scene.look("hole"); }); await film("hole", 32);
    await page.click("#on"); await film("home", 24);
  }
  await run(1); await page.keyboard.press("Enter");
  await page.waitForFunction(() => (window as any).scene.view === "paper"); await film("down", 34);
  if (errors.length) console.log("page said:", [...new Set(errors)].slice(0, 8).join("\n  "));
  await browser.close(); server.close(); process.exit(0);
}
for (const [name, x, y] of [["about-left", 0.03, 0.55], ["about-right", 0.97, 0.55], ["about-down", 0.45, 0.97]] as const) { await mouse(x, y); await snap(name); }
await mouse(0.5, 0.5);
if (hole) {
  await page.evaluate(() => (window as any).scene.look("hole"));
  for (let i = 0; i < 4; i++) { await run(1.5); await page.waitForTimeout(60); }
  await snap("hole");
  await page.click("#on"); await run(3); await page.waitForTimeout(60); await run(2);
}
await page.keyboard.press("Enter");
for (const a of answers) {
  await page.waitForFunction(() => ["how", "whom", "fault", "ask"].includes((window as any).scene.frame.beat));
  const beat = await page.evaluate(() => (window as any).scene.frame.beat);
  await until(beat); await snap(beat);
  for (const k of a.split(" ")) await page.keyboard.press(k);
  if (beat === "whom" && !a.includes("5")) { await page.click("#on"); }
  await page.waitForFunction((b) => (window as any).scene.frame.beat !== b, beat);
}
await until("seal"); await snap("seal");
for (const v of ["fold", "wax", "sealed", "cover"]) {
  await page.click("#on");
  for (let i = 0; i < 150; i++) { await run(0.2); await page.waitForTimeout(25); if (await page.evaluate((v) => { const s = (window as any).scene; return s.view === v && s.ready; }, v)) break; }
  await run(2); await snap(v);
}
await page.click("#on");
for (let i = 0; i < 100; i++) { await run(0.3); await page.waitForTimeout(30); if (await page.evaluate(() => (window as any).scene.frame.beat === "answer")) break; }
await until("answer"); await snap("answer");
await page.click("#on"); await until("done"); await snap("done");
if (errors.length) console.log("page said:", [...new Set(errors)].slice(0, 8).join("\n  "));
await browser.close(); server.close();
