/**
 * Tries what the player's hand may do with the paintings of a talk, and how smoothly they go (docs/design/the-stills.md):
 *   npx tsx tools/scene/shootpaintings.ts <folder>
 * It draws one along, comes nearer by the wheel, points at things in the inn, looks through the glass, and measures the slow move.
 */
import { mkdirSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { chromium } from "playwright";
import { eveningServer } from "../../src/cli/evening.ts";

const [out = "paintings"] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const server = eveningServer(undefined, null); await new Promise<void>((r) => server.listen(0, "127.0.0.1", r)); const at = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
const browser = await chromium.launch({ args: ["--use-angle=gl", "--enable-gpu", "--ignore-gpu-blocklist"] }); let bad = 0;
const check = (what: string, ok: boolean, more = "") => { if (!ok) bad++; console.log(`${ok ? "ok  " : "BAD "} ${what}${more && `: ${more}`}`); };
async function open(path: string) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } }), said: string[] = []; page.on("pageerror", (e) => said.push(String(e))); page.on("console", (m) => { if (m.type() === "error" && !/404/.test(m.text())) said.push(m.text()); });
  await page.goto(at + path); await page.waitForSelector("#begin:not([disabled])", { timeout: 40000 }); await page.click("#begin"); await page.waitForTimeout(2500); return { page, said };
}
const view = "(() => { const a = (window.scene ?? window.cabin).album.up; return { ...a.view, name: a.name, hand: !!a.hand }; })()";
type V = { x: number; y: number; z: number; name: string; hand: boolean };
async function hand({ page, said }: Awaited<ReturnType<typeof open>>, name: string) {
  const see = () => page.evaluate(view) as Promise<V>;
  // The slow move: every frame a little on, none back and none missed.
  const xs = (await page.evaluate(`new Promise((ok) => { const v = []; const t0 = performance.now(); const f = (t) => { const a = (window.scene ?? window.cabin).album.up; v.push([t, a.view.x * 1920 * a.view.z]); t - t0 > 3000 ? ok(v) : requestAnimationFrame(f); }; requestAnimationFrame(f); })`)) as [number, number][];
  const steps = xs.slice(2).map((x, i) => x[1] - xs[i + 1]![1]), gaps = xs.slice(1).map((x, i) => x[0] - xs[i]![0]), way = Math.sign(steps.reduce((a, b) => a + b, 0));
  check(`${name}: it moves a part of a pixel at a time, one way`, steps.filter((s) => s * way < -0.01).length === 0 && Math.max(...steps.map(Math.abs)) < 3, `${(steps.reduce((a, b) => a + Math.abs(b), 0) / steps.length).toFixed(2)} px a frame, ${(1000 / (gaps.reduce((a, b) => a + b, 0) / gaps.length)).toFixed(0)} frames a second, the longest ${Math.max(...gaps).toFixed(0)} ms`);
  await page.mouse.move(500, 200); await page.mouse.down(); await page.mouse.move(700, 260, { steps: 12 }); await page.waitForTimeout(150); const a = await see(); await page.screenshot({ path: `${out}/${name}-drawn.png` }); await page.mouse.up(); await page.waitForTimeout(600); const b = await see();
  check(`${name}: it is drawn along by the hand, and stays where it is let go`, a.hand && Math.abs(a.x - b.x) < 0.002);
  for (let i = 0; i < 3; i++) { await page.mouse.down(); await page.mouse.move(100, 260, { steps: 6 }); await page.mouse.up(); await page.mouse.move(1100, 260); } await page.waitForTimeout(900); await page.screenshot({ path: `${out}/${name}-right-edge.png` });
  await page.mouse.wheel(0, -500); await page.waitForTimeout(200); const c = await see(); check(`${name}: the wheel comes nearer`, c.z > b.z); await page.screenshot({ path: `${out}/${name}-nearer.png` });
  check(`${name}: nothing complained of`, !said.length, said.slice(0, 4).join("; "));
}
async function inn() {
  const o = await open("?talk=named"), { page } = o; await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/inn-begins.png` });
  const found = new Map<string, [number, number]>();
  for (let y = 60; y < 1060; y += 34) for (let x = 40; x < 1150; x += 45) { await page.mouse.move(x, y); const l = (await page.evaluate("(() => { const e = document.getElementById('label'); return e.style.opacity === '1' ? e.textContent : ''; })()")) as string; if (l && !found.has(l)) found.set(l, [x, y]); }
  check("what can be pointed at in the inn", ["a spyglass", "the bottle", "his hat", "the candle"].every((n) => found.has(n)), [...found.keys()].join(", "));
  // The glass, where it is now.
  const p = (await page.evaluate("(() => { const a = scene.album.inWindow(0.24, 0.66); return [a.x, a.y]; })()")) as [number, number];
  await page.mouse.move(...p); await page.waitForTimeout(60); await page.screenshot({ path: `${out}/inn-glass-pointed-at.png` }); await page.mouse.click(...p); await page.waitForTimeout(3500);
  check("the glass goes to his eye", (await page.evaluate("scene.spying")) === true); await page.screenshot({ path: `${out}/inn-glass.png` });
  await page.keyboard.press("1"); check("the talk waits while he looks", (await page.evaluate("scene.frame.log.filter((l) => l.who === 'You').length")) === 0);
  await page.keyboard.press("Escape"); await page.waitForTimeout(1600); check("and is put down again", (await page.evaluate("!scene.spying && scene.album.covers && scene.view === 'wide'")) === true); await page.screenshot({ path: `${out}/inn-glass-down.png` });
  await page.keyboard.press("1"); await page.waitForTimeout(4200); check("the talk goes on in stills", ((await page.evaluate(view)) as V).name.startsWith("ashby-"), ((await page.evaluate(view)) as V).name); await hand(o, "inn"); await page.close();
}
async function cabin() { const o = await open("scene.html?book=flagship"); await o.page.screenshot({ path: `${out}/cabin-begins.png` }); await hand(o, "cabin"); await o.page.close(); }
await inn().catch((e) => { bad++; console.log("BAD ", String(e)); }); await cabin().catch((e) => { bad++; console.log("BAD ", String(e)); });
await browser.close(); server.close(); console.log(bad ? `${bad} BAD` : "all well"); process.exit(bad ? 1 : 0);
