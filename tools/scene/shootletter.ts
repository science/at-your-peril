/**
 * Plays the letter through on its page, and photographs each painting that it calls up (docs/design/the-stills.md, "The letter"):
 *   npx tsx tools/scene/shootletter.ts <folder> <day> <answers, a figure each, or n: the master and one more named for the day> [WxH]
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
  if (OWN && i === 1) { const up = (await now()).up; await page.keyboard.press("l"); await page.waitForTimeout(1600); await snap("so-far"); check("the letter as far as it is written", (await now()).up === "letter-paper"); await page.keyboard.press("l"); await page.waitForTimeout(1200); check("and the painting again", (await now()).up === up); await page.locator("#choices button", { hasText: "Write it yourself." }).click(); await page.waitForTimeout(200); await page.fill("#own", OWN); await snap("own-words"); await page.keyboard.press("Enter"); await page.waitForTimeout(900); if (await page.evaluate("!!scene.frame.stop")) { await snap("the-clerk-stops"); await page.keyboard.press("Enter"); } } else if (a === "n") { const boxes = page.locator(".officers input"); await boxes.nth(2).check(); await boxes.last().check(); check("no more than two may be named", (await boxes.first().isDisabled())); await snap("officers"); await page.keyboard.press("1"); }
  else await page.keyboard.press(a);
  if (i === 0) await page.waitForTimeout(100);
  await page.waitForTimeout(300); const s = await until((s) => (s.beat === "letter" ? s.choices > 0 : s.on !== ""), `matter ${i + 1}, answer ${a}`); await snap(`after-${i + 1}`); void s;
}
check("it is all written", (await now()).beat === "whole"); await page.click("#on"); await page.waitForTimeout(2800); await snap("whole");
{ // Changed on the paper: pointed at, pressed, and typed in.
  const paragraph = () => page.evaluate("scene.frame.sheet.filter((p) => p.kind === 'body').map((p) => p.words)") as Promise<string[]>, was = await paragraph();
  const at = async (k: number) => (await page.evaluate(`(() => { const p = scene.paper, l = p.lies[${k}], y = (l.from + l.to) / 2 / 1.6, m = p.written.onto(scene.album.showing), S = m; let best = null; for (let a = 0.3; a < 0.72; a += 0.004) for (let b = 0.15; b < 1; b += 0.004) { const w = S[6] * a + S[7] * b + S[8], u = (S[0] * a + S[1] * b + S[2]) / w, v = (S[3] * a + S[4] * b + S[5]) / w, d = Math.hypot(u - 0.5, v - y); if (!best || d < best.d) best = { d, a, b }; } const q = scene.album.inWindow(best.a, best.b); return [q.x, q.y]; })()`)) as [number, number];
  const n = (await page.evaluate("scene.paper.lies.length")) as number; check("each thing he put may be gone back to", n === was.length - 1, `${n}`);
  const [x, y] = await at(1); await page.mouse.move(x, y); await page.waitForTimeout(200); await snap("pointed-at"); await page.mouse.click(x, y); await page.waitForTimeout(700);
  check("pressed, it is open to be changed", (await page.evaluate("scene.paper.changing")) === true); await page.keyboard.press("Control+End"); await page.keyboard.type(" I write this in some haste."); await page.waitForTimeout(300); await snap("changing");
  await page.keyboard.press("Enter"); await page.waitForTimeout(1200); await snap("changed"); const is = await paragraph(); check("it stands as he changed it", is[2] === `${was[2]} I write this in some haste.` && is.length === was.length, is[2]);
  await page.locator("#choices button").nth(2).click(); await page.waitForTimeout(500); await page.locator("#choices button", { hasText: "Leave it as it is." }).click(); await page.waitForTimeout(700); check("let be, it is as it was", JSON.stringify(await paragraph()) === JSON.stringify(is) && (await now()).beat === "whole");
  await page.keyboard.press("p"); await page.waitForTimeout(400); await snap("in-plain-type"); await page.keyboard.press("p"); }
await page.keyboard.press("1"); await page.waitForTimeout(1500); await snap("fair");
for (let i = 0; i < 6; i++) { const s = await now(); if (s.on === "Send it") break; await page.click("#on"); await until((x) => x.on !== "" && x.on !== s.on, s.on); }
await page.click("#on"); await until((s) => s.on === "Break the seal", "the answer comes"); await snap("morning"); await page.click("#on"); await page.waitForTimeout(2200); await snap("answer"); while ((await now()).on === "Turn it over") { await page.click("#on"); await page.waitForTimeout(500); await snap("answer-over"); } await page.click("#on"); await page.waitForTimeout(2200); await snap("done");
check("it is done", (await now()).beat === "done"); check("nothing complained of", !said.length, said.slice(0, 4).join("; "));
await browser.close(); server.close(); console.log(bad ? `${bad} BAD` : `${day} ${answers}: all well`); process.exit(bad ? 1 : 0);
