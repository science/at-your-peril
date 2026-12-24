/**
 * Plays a scene from its book on its page (docs/design/the-lightbox.md), with real keys, and keeps a picture of each step to be looked at:
 *   npx tsx tools/scene/shootscene.ts <folder> <book> [how it was come to, as day=notable&ashby=named] [answers, as 11111] [WxH]
 * With no answers the first is given each time.
 */
import { mkdirSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { chromium } from "playwright";
import { eveningServer } from "../../src/cli/evening.ts";

const [out = "scene", book = "flagship", how = "", answers = "", size = "1920x1080"] = process.argv.slice(2), [w, h] = size.split("x").map(Number); mkdirSync(out, { recursive: true });
const server = eveningServer(undefined, null); await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
const browser = await chromium.launch({ args: ["--use-angle=gl", "--enable-gpu", "--ignore-gpu-blocklist"] }), page = await browser.newPage({ viewport: { width: w!, height: h! } }), said: string[] = []; let n = 0;
page.on("pageerror", (e) => said.push(String(e))); page.on("console", (m) => { if (m.type() === "error") said.push(m.text()); });
const snap = async (name: string) => { await page.screenshot({ path: `${out}/${String(n++).padStart(2, "0")}-${name}.png` }); if (await page.evaluate("(() => { const w = document.getElementById('words'); return w.scrollHeight > w.clientHeight + 2; })()")) said.push(`${name}: the words do not go into the window`); };
await page.goto(`http://127.0.0.1:${(server.address() as AddressInfo).port}/scene.html?book=${book}&${how}`); await page.waitForSelector("#begin:not([disabled])", { timeout: 40000 }); await snap("title"); await page.click("#begin");
const ready = () => page.waitForFunction("document.getElementById('choices').children.length > 0 || !document.getElementById('on').hidden", undefined, { timeout: 90000 });
for (let i = 0; ; i++) { await ready(); await page.waitForTimeout(1200); await snap(String(await page.evaluate("scene.frame.at"))); if (await page.isVisible("#on")) break; await page.keyboard.press(answers[i] ?? "1"); await page.waitForTimeout(200); }
await page.waitForTimeout(6000); await snap("it-ends"); console.log(JSON.stringify(await page.evaluate("({ end: scene.play.end, passed: scene.play.passed, shown: scene.album.had, won: scene.frame.goals.filter((g) => g.won).map((g) => g.id) })")));
await browser.close(); server.close(); console.log(said.length ? `BAD: ${said.slice(0, 5).join("; ")}` : "all well"); process.exit(said.length ? 1 : 0);
