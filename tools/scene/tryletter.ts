/**
 * Writes on the sheet in a browser as a person would, with real keys and a real mouse, checks what comes of it, and keeps a picture of each step:
 *   npx tsx tools/scene/tryletter.ts <folder> [--size 1600x900]
 * The page runs by its own clock. It ends by saying how long a letter typed takes to lay out and draw.
 */
import { mkdirSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { chromium } from "playwright";
import { eveningServer } from "../../src/cli/evening.ts";

const [out = "letter", ...rest] = process.argv.slice(2), opt = (n: string, d: string) => (rest.includes(n) ? rest[rest.indexOf(n) + 1]! : d);
const [w, h] = opt("--size", "1600x900").split("x").map(Number) as [number, number];
mkdirSync(out, { recursive: true });
const server = eveningServer();
await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
const browser = await chromium.launch({ args: ["--use-angle=gl", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: w, height: h } }), errors: string[] = [];
page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errors.push(m.text().slice(0, 300)); });
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(`http://127.0.0.1:${(server.address() as AddressInfo).port}/?trial=letter`);
await page.waitForSelector("#begin:not([disabled])", { timeout: 60000 });

let n = 0, bad = 0;
const text = () => page.evaluate(() => (window as any).scene.desk.editing.text as string);
const caret = () => page.evaluate(() => { const f = document.getElementById("field") as HTMLTextAreaElement; return [f.selectionStart, f.selectionEnd] as const; });
const written = async () => { await page.waitForFunction(() => !(window as any).scene.desk.editing.writing, undefined, { timeout: 15000 }); await page.waitForTimeout(250); };
const snap = async (name: string) => { await written(); await page.waitForTimeout(900); await page.screenshot({ path: `${out}/${String(++n).padStart(2, "0")}-${name}.png` }); };
const check = (what: string, got: unknown, want: unknown) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log(`${ok ? "ok  " : "BAD "} ${what}${ok ? "" : `\n     got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`}`); };
/** Where on the window a place in the text is. */
const where = (o: number) => page.evaluate((o) => (window as any).scene.placeOf(o) as { x: number; y: number }, o);

await page.click("#begin");
await page.waitForSelector("#choices button");
await page.waitForTimeout(2200);
await snap("asked");
await page.keyboard.press("1");
await snap("taken");
const S = "That the Furet is not in my hands also is my own fault. I make no excuse for it.";
check("the clerk's wording is on the sheet", await text(), S);

// The common case: a word or two changed in a line already written.
let p = await where(S.indexOf("also") + 1);
await page.mouse.dblclick(p.x, p.y);
check("two presses take the word", await caret(), [S.indexOf("also"), S.indexOf("also") + 4]);
await snap("word-taken");
await page.keyboard.press("Backspace"); await page.keyboard.press("Backspace");
p = await where(S.indexOf("my hands"));
await page.mouse.click(p.x, p.y);
check("a press puts the caret before the letter pressed", await caret(), [S.indexOf("my hands"), S.indexOf("my hands")]);
await page.keyboard.type("Admiral ", { delay: 40 });
for (let i = 0; i < 8; i++) await page.keyboard.press("Backspace");
check("one word taken out", await text(), S.replace(" also", ""));
await page.keyboard.press("Control+z");
await page.keyboard.press("End");
await snap("word-changed");

// By the lines on the sheet.
await page.keyboard.press("Control+Home"); await page.keyboard.press("ArrowDown"); await page.keyboard.press("Home");
const row = await page.evaluate(() => { const e = (window as any).scene.desk.editing, f = document.getElementById("field") as HTMLTextAreaElement; return e.lineOf(f.selectionStart); });
check("the arrow goes down a line of the sheet", row, 1);
await page.keyboard.press("Shift+ArrowDown");
const [a, b] = await caret();
check("and with shift it selects", b > a, true);

// The hard case: a long rewrite, the letter below moving down to make room.
await page.keyboard.press("Control+a");
const LONG = "The Furet escaped me. When the Vigilante struck I had fifteen dead on the deck and the wheel shot away, and I chose to keep by the prize and not to follow a lugger that could lie two points nearer the wind. I believed it right. I have thought of little else since, and I am no longer sure.";
await page.keyboard.type(LONG, { delay: 22 });
check("a long rewrite", await text(), LONG);
await snap("rewritten");

// Until the paper is full.
await page.keyboard.type(" I could say a great deal more of it.".repeat(30), { delay: 0 });
await snap("full");
const full = await text();
check("the sheet fills, and takes no more", full.length < LONG.length + 30 * 37 && full.startsWith(LONG), true);
console.log(`     room for ${full.length} letters in this matter, with the rest of the letter as it is`);
check("nothing runs off the foot", await page.evaluate(() => (window as any).scene.desk.editing.bottom < 1.6), true);
await page.keyboard.press("Control+a"); await page.keyboard.type("Of the Furet I can tell you nothing.");
await page.keyboard.press("Enter");
await snap("stands");
check("Enter lets it stand", await page.textContent("#on"), "Change it again");
await page.click("#on"); await page.keyboard.type(" ");
check("and it can be taken up again", (await text()).endsWith("nothing. "), true);
await page.keyboard.press("3");
check("a number typed is a number written", (await text()).endsWith(" 3"), true);

// How long a letter takes, with the paragraph long.
await page.keyboard.press("Control+a"); await page.keyboard.type(LONG);
const took: number[] = [], frames: number[] = [];
await page.keyboard.press("Control+Home");
for (let i = 0; i < 60; i++) {
  const t = await page.evaluate(() => { const t0 = performance.now(); return new Promise<[number, number]>((r) => { document.getElementById("field")!.addEventListener("input", () => { const done = (window as any).scene.desk.editing.took; requestAnimationFrame(() => requestAnimationFrame(() => r([done, performance.now() - t0]))); }, { once: true }); document.execCommand("insertText", false, "abc def "[Math.floor(Math.random() * 8)]!); }); });
  took.push(t[0]); frames.push(t[1]);
}
const mid = (xs: number[]) => [...xs].sort((a, b) => a - b)[xs.length >> 1]!, most = (xs: number[]) => Math.max(...xs);
console.log(`a letter put in at the head of a long paragraph: laid out and drawn in ${mid(took).toFixed(1)} ms (most ${most(took).toFixed(1)}), on the screen in ${mid(frames).toFixed(0)} ms (most ${most(frames).toFixed(0)})`);
if (errors.length) { bad++; console.log("page said:", [...new Set(errors)].slice(0, 8).join("\n  ")); }
console.log(bad ? `${bad} BAD` : "all well");
await browser.close(); server.close();
process.exitCode = bad ? 1 : 0;
