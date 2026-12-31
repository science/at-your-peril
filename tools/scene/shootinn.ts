/**
 * Plays the talk at the inn in a browser and keeps pictures of it, to be looked at:
 *   npx tsx tools/scene/shootinn.ts <folder> [--size 1920x1080] [--clean] [--look mix] [hours, as 15.5,17.4] [views, as wide,window] [harbour:seconds, as flagship-sailing:120]
 * With --play named:1213 it goes through the talk after that letter with real keys, by those answers, and keeps a picture of each step; --thorough also
 * tries his own words, the things that can be pointed at, the window and what was said: that is for the live room, with ALSO='&ashby=0'.
 */
import { mkdirSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { chromium } from "playwright";
import { eveningServer } from "../../src/cli/evening.ts";

const args = process.argv.slice(2), take = (n: string) => { const i = args.indexOf(n); return i < 0 ? undefined : args.splice(i, 2)[1]; }, flag = (n: string) => { const i = args.indexOf(n); if (i >= 0) args.splice(i, 1); return i >= 0; };
const [w, h] = (take("--size") ?? "1920x1080").split("x").map(Number) as [number, number], look = take("--look"), dist = take("--dist"), clean = flag("--clean"), thorough = flag("--thorough"), play = take("--play"), [letter, way] = (play ?? "").split(":"), [out = "inn", hours = "15.5,16.6,17.4,19.5", views = "wide", port = "flagship-lying:30"] = args;
mkdirSync(out, { recursive: true });
// Thorough, there is a reader who can make nothing of what he says; otherwise there is none, and he is not asked for his own words.
const server = eveningServer(dist, thorough ? async () => null : null);
await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
const browser = await chromium.launch({ args: ["--use-angle=gl", "--enable-gpu", "--ignore-gpu-blocklist"] }), page = await browser.newPage({ viewport: { width: w, height: h } }), errors: string[] = [];
page.on("console", (m) => { if (!/status of 404/.test(m.text()) && (m.type() === "error" || m.type() === "warning")) errors.push(m.text().slice(0, 300)); });
page.on("pageerror", (e) => errors.push(String(e)));
const t0 = Date.now();
await page.goto(`http://127.0.0.1:${(server.address() as AddressInfo).port}/?talk=${letter || "named"}${play ? "" : "&still&quick&ashby=0"}${look ? `&look=${look}` : ""}${process.env.ALSO ?? ""}`);
await page.waitForSelector("#begin:not([disabled])", { timeout: 40000 }).catch(() => { console.log("it does not open:", [...new Set(errors)].join("\n  ")); process.exit(1); });
console.log(`open in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
await page.click("#begin");
const ready = () => page.waitForFunction(() => (window as any).scene.ready && (window as any).scene.moved >= 1, undefined, { timeout: 30000 });
if (play) {
  let n = 0, bad = 0;
  const snap = async (name: string) => { await page.waitForTimeout(1500); await page.screenshot({ path: `${out}/${String(++n).padStart(2, "0")}-${name}.png` }); };
  const check = (what: string, ok: boolean) => { if (!ok) bad++; console.log(`${ok ? "ok  " : "BAD "} ${what}`); };
  const state = () => page.evaluate(() => { const s = (window as any).scene, f = s.frame; return { said: f.log.filter((l: { who: string }) => l.who === "You").length as number, beat: f.beat as string, end: f.end as string | undefined, choices: (f.choices ?? []) as string[], stop: f.stop as string | undefined, view: s.view as string }; });
  const answer = async (k: string) => { await page.keyboard.press(k); await page.waitForTimeout(500); await ready(); };
  await page.waitForTimeout(3500); await ready(); await snap("begins");
  if (thorough) {
    await page.click(".change >> nth=0"); await page.keyboard.press("End"); await page.keyboard.type(" But I had rather you stayed."); await snap("changing");
    await page.keyboard.press("Enter"); await page.waitForTimeout(600); await ready();
    check("his own words are not lost when nobody can read them", (await state()).said === 0 && !!(await state()).stop && (await page.inputValue("#own")).endsWith("But I had rather you stayed.")); await snap("not-read");
    await page.click("canvas", { position: { x: 20, y: 20 } });
    await page.click("#stand"); await page.waitForTimeout(3200); await snap("at-the-window"); check("he stands at the window", (await state()).view === "window");
    await page.click("#stand"); await page.waitForTimeout(3200); check("and sits down again", (await state()).view === "wide");
  }
  if (!thorough) check("with nobody to read them he is not asked for his own words", (await page.$("#own")) === null && /choose what you say to him/.test((await page.textContent("#notice"))!));
  else {
    const found = new Set<string>();
    for (let y = 0.25; y < 0.98; y += 0.035) for (let x = 0.03; x < 0.64; x += 0.03) { await page.mouse.move(w * x, h * y); await page.waitForTimeout(12); const l = await page.evaluate(() => { const e = document.getElementById("label")!; return e.style.opacity === "1" ? e.textContent! : ""; }); if (l) found.add(l); }
    const things = await page.evaluate(() => (window as any).scene.frame.things.map((t: { name: string }) => t.name) as string[]);
    check(`what can be pointed at: ${[...found].join(", ") || "nothing"}`, things.every((t) => found.has(t) || t === "the settle" || t === "the sheer hulk" || (t === "Mr Ashby's chair" && /ashby=1/.test(process.env.ALSO ?? "")))); /* he is sitting in it */ console.log("     of", things.join(", "));
    await page.mouse.move(w * 0.5, h * 0.4);
  }
  for (const [i, k] of [...way!].entries()) { await answer(k); check(`answer ${i + 1} is taken`, (await state()).said === i + 1); await snap(`after-${i + 1}`); }
  // Some talks go on longer: the first answer, then, until it is over.
  for (let i = way!.length; i < 8 && !(await state()).end; i++) { await answer("1"); await snap(`after-${i + 1}`); }
  check(`it ends: ${(await state()).end}`, !!(await state()).end);
  if (thorough) { await page.click("#read"); await snap("what-was-said"); await page.click("#read"); }
  // His last words, his going, and what came of it: "Go on" is pressed for each as it is offered.
  const over = () => page.evaluate(() => document.body.classList.contains("after"));
  for (let i = 0; i < 40 && !(await over()); i++) { if (await page.isVisible("#on")) { await page.click("#on"); await page.waitForTimeout(4500); if (!(await over())) await snap("he-has-gone"); } else await page.waitForTimeout(400); }
  check("it comes to what followed", await over()); await page.waitForTimeout(7000); await ready(); await snap("after-it");
  if (thorough || (await state()).end === "flag") { await page.waitForTimeout(45000); await snap("a-minute-on"); }
  if (errors.length) { bad++; console.log("page said:", [...new Set(errors)].slice(0, 8).join("\n  ")); }
  console.log(bad ? `${letter} ${way}: ${bad} BAD` : `${letter} ${way}: all well`);
  await browser.close(); server.close(); process.exit(bad ? 1 : 0);
}
if (clean) await page.addStyleTag({ content: "#words,#tools,#label,#card,#stand,#aside{display:none!important}" });
const run = (n: number, dt = 0.05) => page.evaluate(([n, dt]) => { const g = (window as any).scene; for (let i = 0; i < n!; i++) g.draw(dt!); }, [n, dt] as const);
for (let i = 0; i < 60; i++) { await run(10); if (await page.evaluate(() => (window as any).scene.ready)) break; await page.waitForTimeout(40); }
const [word, seconds] = port.split(":") as [string, string];
await page.evaluate(([w, s]) => { const g = (window as any).scene; g.harbour.set(w); g.watch(Number(s)); }, [word, seconds] as const);
for (const v of views.split(",")) {
  await page.evaluate((v) => (window as any).scene.goTo(v, 0.1), v); await run(20);
  for (const hour of hours.split(",")) {
    await page.evaluate((h) => (window as any).scene.goHour(Number(h)), hour); await run(40, 0.02);
    await page.screenshot({ path: `${out}/${v}-${hour}.png` });
  }
}
if (errors.length) console.log("page said:", [...new Set(errors)].slice(0, 8).join("\n  "));
await browser.close(); server.close();
