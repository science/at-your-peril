/**
 * Plays the letter through on its page, and photographs each painting that it calls up (docs/design/the-stills.md, "The letter"):
 *   npx tsx tools/scene/shootletter.ts <folder> <day> <answers, a figure each> [WxH]
 * Its clerk is asked nothing that costs money: nobody reads the captain's own words here.
 */
import { mkdirSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { chromium } from "playwright";
import { askNobody } from "../../src/core/questions.ts";
import { eveningServer } from "../../src/cli/evening.ts";

const [out = "letter", day = "costly", answers = "11111", size = "1920x1080"] = process.argv.slice(2), [w, h] = size.split("x").map(Number); mkdirSync(out, { recursive: true });
/** OWN=words: he writes them himself for the second matter, as he may when there is a reader. Nobody is asked: they are taken as written. */
const OWN = process.env.OWN;
const server = eveningServer(undefined, OWN ? askNobody : null); await new Promise<void>((r) => server.listen(0, "127.0.0.1", r)); const at = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
const browser = await chromium.launch({ args: ["--use-angle=gl", "--enable-gpu", "--ignore-gpu-blocklist"] }), page = await browser.newPage({ viewport: { width: w!, height: h! } }), said: string[] = []; let bad = 0, n = 0;
const check = (what: string, ok: boolean, more = "") => { if (!ok) bad++; console.log(`${ok ? "ok  " : "BAD "} ${what}${more && `: ${more}`}`); };
page.on("pageerror", (e) => said.push(String(e))); page.on("console", (m) => { if (m.type() === "error") said.push(m.text()); });
type Now = { beat: string; up: string | null; on: string; choices: number; fits: boolean };
const now = () => page.evaluate("(() => { const w = document.getElementById('words'), o = document.getElementById('on'); return { beat: scene.frame.beat, up: scene.album.showing, on: o.hidden ? '' : o.textContent, choices: document.getElementById('choices').children.length, fits: w.scrollHeight <= w.clientHeight + 2 }; })()") as Promise<Now>;
const snap = async (name: string) => { await page.screenshot({ path: `${out}/${String(++n).padStart(2, "0")}-${name}.png` }); const s = await now(); if (!s.fits) check(`${name}: the words fit the window`, false); };
/** Watches until something is to be pressed or chosen, and photographs each painting as it comes. */
async function until(done: (s: Now) => boolean, name: string): Promise<Now> {
  let was = (await now()).up; const seen: string[] = [];
  for (let i = 0; i < 200; i++) { const s = await now(); if (s.up !== was) { was = s.up; seen.push(s.up!); await page.waitForTimeout(3300); await snap(s.up!); } if (done(await now())) { const e = await now(); if (e.up === was) { console.log(`     ${name}: ${seen.join(", ") || `still ${e.up}`}`); return e; } } await page.waitForTimeout(150); }
  check(`${name} came to something`, false); return now();
}
await page.goto(`${at}letter.html?day=${day}`); await page.waitForSelector("#begin:not([disabled])", { timeout: 40000 }); await page.click("#begin"); await page.waitForTimeout(2200); await snap("below");
await page.click("#on"); await page.waitForTimeout(700); await snap("about");
{ const names = new Set<string>(); for (let y = 40; y < h!; y += 40) for (let x = 30; x < w! * 0.6; x += 40) { await page.mouse.move(x, y); const o = (await page.evaluate("scene.over")) as string | null; if (o) names.add(o); }
  const all = (await page.evaluate("scene.frame.things.map((t) => t.id)")) as string[]; check("what is in the clear can be pointed at", names.size >= all.length - 3, `${names.size} of ${all.length}: ${[...names].join(", ")}`);
  const told = new Set<string>(); for (let i = 0; i < all.length; i++) { await page.keyboard.press("ArrowRight"); await page.waitForTimeout(60); const o = (await page.evaluate("scene.over")) as string | null; if (o) told.add(o); }
  check("the arrows go to every one of them", told.size === all.length, `${told.size} of ${all.length}`); await page.waitForTimeout(3000); await snap("told"); }
await page.click("#on"); await until((s) => s.choices > 0, "it opens"); await snap("asked");
for (const [i, a] of [...answers].entries()) {
  if ((await now()).beat !== "letter") break;
  if (OWN && i === 1) { await page.keyboard.press("4"); await page.waitForTimeout(200); await page.fill("#own", OWN); await snap("own-words"); await page.keyboard.press("Enter"); } else await page.keyboard.press(a);
  await page.waitForTimeout(300); const s = await until((s) => (s.beat === "letter" ? s.choices > 0 : s.on !== ""), `matter ${i + 1}, answer ${a}`); await snap(`after-${i + 1}`); void s;
}
check("it is all written", (await now()).beat === "whole"); await page.click("#on"); await page.waitForTimeout(2800); await snap("whole");
await page.keyboard.press("1"); await page.waitForTimeout(1500); await snap("fair");
for (let i = 0; i < 6; i++) { const s = await now(); if (s.on === "Send it") break; await page.click("#on"); await until((x) => x.on !== "" && x.on !== s.on, s.on); }
await page.click("#on"); await until((s) => s.on === "Break the seal", "the answer comes"); await snap("morning"); await page.click("#on"); await page.waitForTimeout(900); await snap("answer"); await page.click("#on"); await page.waitForTimeout(900); await snap("done");
check("it is done", (await now()).beat === "done"); check("nothing complained of", !said.length, said.slice(0, 4).join("; "));
await browser.close(); server.close(); console.log(bad ? `${bad} BAD` : `${day} ${answers}: all well`); process.exit(bad ? 1 : 0);
