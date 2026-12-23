/**
 * Plays the slideshow in a browser and keeps a picture of each beat, to be looked at, with the contrast of its words measured:
 *   npx tsx tools/slides/shoot.ts <folder> <day=costly|talk=named> [--size 1920x1080] [--answers "1|2|=his own words"] [--only seal,answer]
 */
import { mkdirSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { chromium } from "playwright";
import type { TalkReader } from "../../src/exercise/talk.ts";
import type { Ask } from "../../src/core/questions.ts";
import { standIn } from "./stand-in.ts";

const [out = "shots", which = "day=costly", ...rest] = process.argv.slice(2), opt = (n: string, d: string) => (rest.includes(n) ? rest[rest.indexOf(n) + 1]! : d);
const [w, h] = opt("--size", "1920x1080").split("x").map(Number) as [number, number], answers = opt("--answers", "1|1|1|2|2").split("|"), only = opt("--only", "").split(",").filter(Boolean);
mkdirSync(out, { recursive: true });
/** His own words read by a few plain rules, so that every turn of the scenes can be looked at. Nothing is sent anywhere. */
const plainly: TalkReader = async (_t, w) => (w === "?" ? null : { sure: w.split(" ").length > 2, reading: { act: /\?$/.test(w) ? "asks" : /sorry/i.test(w) ? "owns" : /my word|I will/i.test(w) ? "promises" : "advises", push: /\bstay\b/i.test(w) ? "stay" : /flagship/i.test(w) ? "flag" : /sloop/i.test(w) ? "step" : "none", about: "other" } });
const swears = (async (about: Record<string, string>, qs: object) => ("insult" in qs ? { insult: /damn/i.test(about.captains_letter!) ? 1 : 0, threat: 0, nonsense: 0 } : null)) as unknown as Ask;
const server = standIn(undefined, { letter: swears, talk: plainly });
await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
const browser = await chromium.launch({ args: ["--use-angle=gl", "--enable-gpu", "--ignore-gpu-blocklist"] }), page = await browser.newPage({ viewport: { width: w, height: h } });
// tsx names the functions it is given, and the browser has not heard of it.
await page.addInitScript("globalThis.__name = (f) => f");
const errors: string[] = [];
page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errors.push(m.text().slice(0, 300)); });
page.on("pageerror", (e) => errors.push(String(e)));
let n = 0;
const settled = () => page.waitForFunction(() => { const s = (window as any).slides; return s?.frame && !s.writing && !document.getElementById("title") && document.querySelector("#mine button, #mine textarea") ; }, undefined, { timeout: 25000 });

/** The least contrast of any line of words against the brightest twentieth of what is behind it. */
async function contrast(): Promise<string> {
  const lines = await page.evaluate(() => {
    const out: { x: number; y: number; width: number; height: number; rgb: number[]; text: string }[] = [];
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const t = walk.currentNode, el = t.parentElement!, st = getComputedStyle(el);
      if (!t.textContent!.trim() || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || el.closest("script, style")) continue;
      const r = document.createRange(); r.selectNodeContents(t);
      for (const b of r.getClientRects()) if (b.width > 4) out.push({ x: b.x, y: b.y, width: b.width, height: b.height, rgb: st.color.match(/[\d.]+/g)!.slice(0, 3).map(Number), text: t.textContent!.trim().slice(0, 30) });
    }
    return out;
  });
  await page.addStyleTag({ content: "body.bare * { color: transparent !important; text-shadow: none !important; }" });
  await page.evaluate(() => document.body.classList.add("bare"));
  const shot = (await page.screenshot({ type: "png" })).toString("base64");
  const worst = await page.evaluate(async ({ shot, lines }) => {
    const im = new Image(); im.src = `data:image/png;base64,${shot}`; await im.decode();
    const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const g = c.getContext("2d", { willReadFrequently: true })!; g.drawImage(im, 0, 0);
    const lum = (r: number, gr: number, b: number) => { const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * f(r) + 0.7152 * f(gr) + 0.0722 * f(b); };
    let low = { ratio: 99, text: "" };
    for (const l of lines) {
      const x = Math.max(0, l.x | 0), y = Math.max(0, l.y | 0), ww = Math.min(im.width - x, l.width | 0), hh = Math.min(im.height - y, l.height | 0);
      if (ww < 2 || hh < 2) continue;
      const d = g.getImageData(x, y, ww, hh).data, ls: number[] = [];
      for (let i = 0; i < d.length; i += 4 * 3) ls.push(lum(d[i]!, d[i + 1]!, d[i + 2]!));
      ls.sort((a, b) => a - b);
      const bg = ls[Math.floor(ls.length * 0.95)]!, fg = lum(l.rgb[0]!, l.rgb[1]!, l.rgb[2]!), ratio = (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
      if (ratio < low.ratio) low = { ratio, text: l.text };
    }
    return low;
  }, { shot, lines });
  await page.evaluate(() => document.body.classList.remove("bare"));
  return `${worst.ratio.toFixed(1)} (${worst.text})`;
}
async function snap(name: string): Promise<void> {
  n++;
  if (only.length && !only.some((o) => name.startsWith(o))) return;
  await page.waitForTimeout(350);
  await page.screenshot({ path: `${out}/${which.replace("=", "-")}-${w}x${h}-${String(n).padStart(2, "0")}-${name}.png` });
  const spill = await page.evaluate(() => { const w = document.getElementById("words")!.getBoundingClientRect(); return [...document.querySelectorAll("#his > *, #mine > *")].map((e) => e.getBoundingClientRect()).reduce((m, b) => Math.max(m, b.bottom - w.bottom, w.top - b.top), 0); });
  console.log(`${name.padEnd(18)} least contrast ${await contrast()}${spill > 3 ? `   SPILLS ${spill.toFixed(0)} px` : ""}`);
}
const beat = () => page.evaluate(() => (window as any).slides.frame.beat as string);
/** Turns the page over until something is asked or the frame changes. */
await page.goto(`http://127.0.0.1:${(server.address() as AddressInfo).port}/?${which}&quick`);
await page.waitForFunction(() => document.querySelector("#title .do")); await page.waitForTimeout(900);
await snap("title"); await page.keyboard.press("Enter"); await page.waitForFunction(() => !document.getElementById("title"));
for (let turns = 0; turns < 60; turns++) {
  try { await settled(); } catch { console.log("stuck;", errors.join("; ")); await page.screenshot({ path: `${out}/stuck.png` }); break; }
  const b = await beat(), ask = await page.evaluate(() => !!document.querySelector("#mine ol"));
  await snap(b);
  if (b === "done" && await page.evaluate(() => /From the beginning/.test(document.getElementById("mine")!.textContent!))) break;
  if (b === "about") { await page.keyboard.press("Tab"); await page.keyboard.press("Tab"); await page.keyboard.press("Enter"); await page.waitForTimeout(500); await snap("about-look"); await page.keyboard.press("Escape"); await page.evaluate(() => (document.activeElement as HTMLElement)?.blur()); }
  if (!ask && await page.evaluate(() => !!(window as any).slides.sheet?.open?.active)) { await page.keyboard.press("End"); await snap(`${b}-stop`); await page.keyboard.press("Enter"); await page.waitForTimeout(1300); continue; }
  if (!ask) { const text = await page.evaluate(() => document.getElementById("words")!.textContent); await page.keyboard.press("Enter"); await page.waitForFunction((x) => document.getElementById("words")!.textContent !== x, text, { timeout: 8000 }).catch(() => {}); continue; }
  const a = answers.shift() ?? "1", was = await page.evaluate(() => JSON.stringify((window as any).slides.frame));
  if (a[0] === "=") { await page.keyboard.press("Enter"); await page.keyboard.type(a.slice(1)); await snap(`${b}-own`); await page.keyboard.press("Enter"); }
  else if (a[0] === "~") { await page.keyboard.press(a[1]!); await page.waitForTimeout(300); await page.keyboard.press("Tab"); await page.keyboard.press("End"); await page.keyboard.type(a.slice(2)); await snap(`${b}-changed`); await page.keyboard.press("Enter"); }
  else { await page.keyboard.press(a); await page.waitForTimeout(300); if (await page.evaluate((x) => JSON.stringify((window as any).slides.frame) === x, was)) { await settled(); await snap(`${b}-taken`); await page.keyboard.press("Enter"); } }
  await page.waitForFunction((x) => JSON.stringify((window as any).slides.frame) !== x, was, { timeout: 8000 }).catch(() => console.log("no change after", a));
}
if (errors.length) console.log("page said:", [...new Set(errors)].slice(0, 8).join("\n  "));
await browser.close(); server.close(); process.exit(0);
