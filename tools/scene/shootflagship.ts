/**
 * Plays the talk in the great cabin in a browser and keeps pictures of it, to be looked at:
 *   npx tsx tools/scene/shootflagship.ts <folder> [--size 1920x1080] [--day notable] [--ashby named] [--still] [answers, as 11111]
 * With no answers it keeps one picture of each of his stills, as the page shows it; with them it goes through the talk by those, with real keys, and keeps a picture of each step.
 */
import { mkdirSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { chromium } from "playwright";
import { eveningServer } from "../../src/cli/evening.ts";
import { CARROW_STILLS } from "./src/stills.ts";

const args = process.argv.slice(2), take = (n: string) => { const i = args.indexOf(n); return i < 0 ? undefined : args.splice(i, 2)[1]; }, flag = (n: string) => { const i = args.indexOf(n); if (i >= 0) args.splice(i, 1); return i >= 0; };
const [w, h] = (take("--size") ?? "1920x1080").split("x").map(Number) as [number, number], day = take("--day") ?? "creditable", ashby = take("--ashby") ?? "named", also = take("--also") ?? "", still = flag("--still"), [out, answers] = args as [string, string | undefined];
mkdirSync(out, { recursive: true });
const server = eveningServer(undefined, null); await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
const browser = await chromium.launch({ args: ["--use-angle=gl", "--enable-gpu", "--ignore-gpu-blocklist"] }), page = await browser.newPage({ viewport: { width: w, height: h } }), errors: string[] = [];
page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errors.push(m.text().slice(0, 300)); }); page.on("pageerror", (e) => errors.push(String(e)));
const t0 = Date.now(), end = async (code: number) => { if (errors.length) console.log("page said:", [...new Set(errors)].slice(0, 8).join("\n  ")); await browser.close(); server.close(); process.exit(errors.length ? 1 : code); };
await page.goto(`http://127.0.0.1:${(server.address() as AddressInfo).port}/flagship.html?day=${day}&ashby=${ashby}&quick${still ? "&still" : ""}${also}`);
if (!(await page.waitForFunction(() => (window as any).cabin?.opened, undefined, { timeout: 60000 }).catch(() => null))) { console.log("it does not open:", await page.textContent("#notice")); await end(1); }
console.log(`open in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
await page.screenshot({ path: `${out}/00-card.png` }); await page.click("#begin"); await page.waitForTimeout(2600);
const snap = (n: string) => page.screenshot({ path: `${out}/${n}.png` });
if (!answers) {
  for (const n of CARROW_STILLS) { await page.evaluate((n) => (window as any).cabin.album.show(n), n); await page.waitForTimeout(2200); await snap(n); }
} else {
  await snap("01-begins");
  for (const [i, k] of [...answers].entries()) {
    if (await page.isVisible("#on")) break;
    await page.keyboard.press(k); await page.waitForTimeout(1500); await snap(`0${i + 2}-after-${k}`);
  }
  await page.waitForTimeout(8500); await snap("it-ends");
  const over = await page.evaluate(() => (window as any).cabin.album.showing); if (over !== "carrow-orders") errors.push(`it does not end on the cabin with the orders on the table: ${over}`);
  const t = await page.evaluate(() => { const t = (window as any).cabin.talk; return { stage: t.stage, opinion: t.opinion, patience: t.patience, gifts: t.gifts, ashby: t.ashby }; });
  console.log(JSON.stringify(t)); if (t.stage !== "orders") errors.push("it did not come to the orders");
}
// As a string: what tsx makes of a function in a function does not run in the page.
const fps = (await page.evaluate("new Promise((ok) => { let n = 0; const t = performance.now(); requestAnimationFrame(function f() { n++; if (performance.now() - t > 2000) ok((n * 1000) / (performance.now() - t)); else requestAnimationFrame(f); }); })")) as number;
console.log(`${fps.toFixed(0)} pictures a second`);
await end(0);
