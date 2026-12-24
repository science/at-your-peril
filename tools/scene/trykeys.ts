/**
 * Plays the scenes as an impatient man does, with real keys, and says where a key does what he did not mean:
 *   npx tsx tools/scene/trykeys.ts <folder for pictures> [--dist <build>] [--look mix]
 * Enter struck twice, a figure pressed while he stands at the window, Escape from everywhere, the room gone round by the arrows, and small and broad windows.
 */
import { mkdirSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { chromium } from "playwright";
import { eveningServer } from "../../src/cli/evening.ts";

const args = process.argv.slice(2), take = (k: string) => { const i = args.indexOf(k); return i < 0 ? "" : args.splice(i, 2)[1]!; }, dist = take("--dist"), look = take("--look"), out = args[0] ?? "keys";
mkdirSync(out, { recursive: true });
const server = eveningServer(dist || undefined); await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
const browser = await chromium.launch({ args: ["--use-angle=gl", "--enable-gpu", "--ignore-gpu-blocklist"] }), page = await browser.newPage({ viewport: { width: 1920, height: 1080 } }), k = page.keyboard;
let bad = 0; const errors: string[] = []; page.on("pageerror", (e) => errors.push(String(e)));
const check = (what: string, got: unknown, want: unknown) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log(`${ok ? "ok  " : "BAD "} ${what}${ok ? "" : `: ${JSON.stringify(got)}, not ${JSON.stringify(want)}`}`); };
const snap = (n: string) => page.screenshot({ path: `${out}/${n}.jpg`, type: "jpeg", quality: 88 });
const see = <T>(f: () => T) => page.evaluate(f), wait = (ms: number) => page.waitForTimeout(ms);
const beat = () => see(() => (window as any).scene.frame.beat as string), on = () => page.textContent("#on"), view = () => see(() => (window as any).scene.view as string), text = () => page.textContent("#lines");
const label = () => see(() => { const l = document.getElementById("label")!; return l.style.opacity === "1" ? l.textContent! : ""; });
const ready = () => page.waitForFunction(() => { const s = (window as any).scene; return s?.ready && s.moved >= 1; }, undefined, { timeout: 60000 });
const open = async (q: string, w = 1920, h = 1080) => { await page.setViewportSize({ width: w, height: h }); await page.goto(`http://127.0.0.1:${(server.address() as AddressInfo).port}/?${q}&room=live${look ? `&look=${look}` : ""}`); await page.waitForSelector("#begin:not([disabled])", { timeout: 60000 }); await k.press("Enter"); };

await open("day=unboarded-hole");
await page.waitForSelector("#on:not([hidden])"); await k.press("Enter"); await k.press("Enter"); await wait(300);
check("Enter struck as the first words come up does not pass them by", await beat(), "below");
await snap("below"); await wait(900); await k.press("Enter"); await ready(); await wait(3200);
check("and once they have been seen, it goes on", await beat(), "about"); await snap("about");
const things: string[] = [];
for (let i = 0; i < 14; i++) { await k.press("ArrowRight"); await wait(90); const l = await label(); if (things.includes(l)) break; things.push(l); }
console.log("     the arrows find:", things.join(", ")); check("the arrows go round the things in the room", things.length > 4, true);
while ((await label()) !== "the surgeon's list") { await k.press("ArrowRight"); await wait(90); }
await snap("picked"); await k.press("Enter"); await wait(3200); check("and Enter takes it up to be read", [await view(), await on(), /Rennie/.test((await text())!)], ["paper", "Put it back", true]); await snap("list");
await k.press("Escape"); await wait(6000); check("and Escape puts it back, and the pen is offered again", [await view(), await on()], ["wide", "Take up the pen"]);
while ((await label()) !== "the shot hole") { await k.press("ArrowLeft"); await wait(90); }
await k.press("Enter"); await wait(3600); check("he goes to the hole", await view(), "hole"); await k.press("Escape"); await wait(2800); check("and Escape brings him back", await view(), "wide");
// What the view turns to under a still pointer answers.
for (const name of ["your hat", "the log"]) {
  await page.mouse.move(30, 540); await wait(1500);
  const p = await see(() => { const s = (window as any).scene; return s.placesOf(); }) as Record<string, { x: number; y: number }>, at = p[name]!;
  await page.mouse.move(at.x, at.y); await wait(1200); const l = await label(); await page.mouse.down(); await page.mouse.up(); await wait(150);
  check(`pressing what is named "${l}" tells of it`, l === "" || (await text()) === await see(() => { const s = (window as any).scene, l = document.getElementById("label")!.textContent; return s.frame.things.find((t: any) => t.name === l)?.words.replace(/'/g, "’"); }), true);
}
await k.press("Enter"); await page.waitForSelector("#choices button"); await wait(300);
await k.press("ArrowDown"); await k.press("ArrowDown"); check("the arrows go down the clerk's wordings", await see(() => document.activeElement?.textContent?.slice(0, 2)), "2.");
await k.press("Escape"); check("Escape at the first asking leaves him where he is", await beat(), "letter");
for (let i = 0; i < 9 && (await beat()) === "letter"; i++) { await k.press("1"); await wait(300); if ((await beat()) === "letter") { await k.press("Enter"); await ready(); await wait(200); } }
await k.press("Enter"); await ready(); check("the letter is whole", await beat(), "whole");
check("and the sheet can be moved, which is said", /wheel or the arrows/.test((await page.textContent("#hint"))!), true);
const was = await see(() => (window as any).scene.frame.sheet.map((p: any) => p.words).join("|"));
await k.press("3"); await ready(); await wait(200); await snap("mending"); check("a matter gone back to may be left as it is", /Leave it as it is/.test((await page.textContent("#choices"))!), true);
await k.press("Escape"); await page.waitForFunction(() => (window as any).scene.frame.beat === "whole"); await ready();
check("by Escape too, and the letter is what it was", await see(() => (window as any).scene.frame.sheet.map((p: any) => p.words).join("|")), was);
await k.press("1"); await page.waitForSelector("#on:not([hidden])", { timeout: 30000 }); await k.press("Enter"); await wait(100);
check("the fair copy is not signed by a key struck too soon", await on(), "Put your name to it");
await wait(900); for (let i = 0; i < 40 && (await on()) !== "Break the seal"; i++) { await k.press("Enter"); await wait(700); }
await wait(800); await snap("answer-comes"); await page.setViewportSize({ width: 3440, height: 1440 }); await wait(1500); await snap("answer-comes-broad"); await page.setViewportSize({ width: 1280, height: 720 }); await wait(800); await snap("answer-comes-small"); await k.press("Enter"); await wait(2500); await ready(); await wait(1200); await snap("answer-small");
for (let i = 0; i < 6 && (await beat()) !== "done"; i++) { await k.press("Enter"); await wait(1100); }
await page.waitForSelector("#on:not([hidden])"); await k.press("Enter"); await wait(300); check("nor the ending wiped by one", await beat(), "done"); await wait(1500); await snap("done-small");

await open("talk=blamed", 1280, 720); await ready(); await wait(600); await snap("talk-small");
const clear = await see(() => { const a = document.getElementById("place")!.getBoundingClientRect(), t = document.getElementById("tools")!.getBoundingClientRect(), w = document.getElementById("words")!, s = document.getElementById("stand")!.getBoundingClientRect(); return [a.bottom <= t.top || a.top >= t.bottom || a.right <= t.left, w.scrollHeight <= w.clientHeight + 1, s.bottom <= innerHeight]; });
check("on a small screen the talk's place, words and buttons are all in sight", clear, [true, true, true]);
await page.click("#stand"); await page.waitForFunction(() => (window as any).scene.view === "window" && (window as any).scene.moved >= 1); await wait(200);
const said = () => see(() => (window as any).scene.frame.log?.length ?? 0), before = await said();
for (const key of ["1", "3", "Tab", "ArrowDown"]) { await k.press(key); await wait(200); }
check("no key answers Mr Ashby from the window", await said(), before); await snap("window");
// The landlord's glass: taken up, turned from ship to ship, and put down, and none of it answers Mr Ashby.
const field = () => see(() => document.body.classList.contains("spying")), aside = () => page.textContent("#aside"), ship = async (n: RegExp) => { for (let i = 0; i < 4; i++) { await k.press("ArrowRight"); await wait(1900); if (n.test(await label())) return true; } return false; };
await k.press("g"); await wait(1500); check("the glass is taken up at the window", await field(), true);
check("and finds the flagship", await ship(/Ramillies/), true); check("and the sloop", await ship(/Pelican/), true); await wait(900); check("and tells of her", /topmasts|smaller from here/.test((await aside())!), true); await snap("glass"); check("and the sheer hulk", await ship(/sheer hulk/), true);
await k.press("Enter"); await k.press("1"); await wait(300); check("no key answers him through the glass", [await said(), await field()], [before, true]);
await k.press("Escape"); await wait(1200); check("Escape puts it down, and leaves him at the window", [await field(), await view()], [false, "window"]);
await see(() => (document.activeElement as HTMLElement)?.blur()); await k.press("Escape"); await page.waitForFunction(() => (window as any).scene.view === "wide" && (window as any).scene.moved >= 1); check("and Escape sits him down", await said(), before);
await k.press("t"); await wait(200); await k.press("1"); await wait(300); check("nor while he reads what was said", await said(), before); await k.press("Escape"); check("and Escape puts that away", await see(() => document.getElementById("plain")!.hidden), true);
await k.press("ArrowRight"); await wait(150); console.log("     at the inn the arrows begin with:", await label());
await page.setViewportSize({ width: 3440, height: 1440 }); await wait(1500); await snap("talk-broad"); await k.press("2"); await wait(1500); check("and at the table a figure answers him", (await said()) > before, true);
if (errors.length) { bad++; console.log("page said:", [...new Set(errors)].join("\n  ")); }
console.log(bad ? `${bad} BAD` : "all well"); await browser.close(); server.close(); process.exitCode = bad ? 1 : 0;
