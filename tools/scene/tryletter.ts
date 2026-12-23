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
const server = eveningServer(opt("--dist", "") || undefined);
await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
const browser = await chromium.launch({ args: ["--use-angle=gl", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: w, height: h } }), errors: string[] = [];
page.on("console", (m) => { if ((m.type() === "error" || m.type() === "warning") && !m.text().includes("willReadFrequently")) errors.push(m.text().slice(0, 300)); });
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

const beat = (b: string) => page.waitForFunction((b) => { const g = (window as any).scene; return g.frame.beat === b && g.moved >= 1 && g.ready; }, b, { timeout: 30000 });
const question = async (q: string) => { await page.waitForFunction((q) => document.getElementById("question")!.textContent!.includes(q) && document.querySelectorAll("#choices button").length > 2, q, { timeout: 30000 }); await page.waitForTimeout(300); };
const inked = () => page.evaluate(() => { const g = (window as any).scene, all = g.inks(); return all.map((c: HTMLCanvasElement) => { const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]! > 60) n++; return n; }).reduce((a: number, b: number) => a + b, 0); });
await page.click("#begin");
await beat("about"); await page.waitForTimeout(1000); await page.keyboard.press("Enter");
await question("Furet");
await page.waitForTimeout(1500);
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
// Nothing of his is lost by looking at the clerk's wordings again, nor by trying one.
await page.click("#choices button"); await page.waitForTimeout(400);
await page.click("#choices button >> nth=3"); check("what is on the paper is kept when he goes on with it", await text(), LONG);
await page.click("#choices button"); await page.waitForTimeout(400); await page.click("#choices button >> nth=1"); await written();
check("another wording is put in its place", (await text()) !== LONG, true);
await page.keyboard.press("Control+z"); check("and his own can be had back", await text(), LONG);
await page.keyboard.press("End"); await page.keyboard.press("Control+End"); await page.keyboard.type(" Not at all.", { delay: 20 });
await page.keyboard.press("Control+z"); check("undoing goes back by the word", await text(), `${LONG} Not at `);
await page.keyboard.press("Control+Shift+z"); check("and on again", await text(), `${LONG} Not at all.`);
for (let i = 0; i < 3; i++) await page.keyboard.press("Control+z");
check("and back to where it was", (await text()).trimEnd(), LONG);

// Until the paper is full.
await page.keyboard.type(" I could say a great deal more of it.".repeat(60), { delay: 0 });
await snap("full");
const full = await text();
await page.keyboard.type("nd."); check("nor any odd letter that would have gone in", await text(), full);
check("the sheet fills, and takes no more", full.length < LONG.length + 60 * 37 - 40 && full.startsWith(LONG), true);
console.log(`     room for ${full.length} letters in this matter, with the rest of the letter as it is`);
check("nothing runs off the foot", await page.evaluate(() => (window as any).scene.desk.editing.bottom < 1.6), true);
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

// He lets it stand: it goes as his own words, and lies in the letter in the very shapes he wrote it in.
await page.keyboard.press("Control+a"); await page.keyboard.type("Of the Furet I can tell you nothing."); await written();
const before = await inked();
await page.keyboard.press("Enter");
await question("owing");
check("his own words go marked as his own", await page.evaluate(() => (window as any).scene.desk.last), "=Of the Furet I can tell you nothing.");
const after = await inked();
check("and lie in the letter as they were written", Math.abs(after - before) < before * 0.004, true);
await snap("second-asked");
// A wording left as it was goes by its number.
await page.keyboard.press("2"); await written(); await page.keyboard.press("Enter");
await question("dead");
check("a wording unchanged goes as its number", await page.evaluate(() => (window as any).scene.desk.last), "2");
await page.keyboard.press("4"); await page.keyboard.type("The dead be damned."); await page.keyboard.press("Enter");
await page.waitForFunction(() => document.getElementById("lines")!.textContent!.includes("cannot put that")); await snap("stopped");
check("stopped, it stays on the sheet to be mended", await text(), "The dead be damned.");
await page.keyboard.press("Control+a"); await page.keyboard.type("Eight men are dead who were alive this morning."); await page.keyboard.press("Enter");
await question("Will it do"); await snap("read-over");
// He goes back to the first matter: its words are there, and the rest of the letter keeps its place about it.
await page.keyboard.press("2"); await question("Furet"); await snap("back-to-the-first");
await page.keyboard.press("4"); check("come back to, it has the words it had", await text(), "Of the Furet I can tell you nothing.");
await page.keyboard.press("End"); await page.keyboard.press("Backspace"); await page.keyboard.type(", and that is my fault."); await snap("changed-between"); await page.keyboard.press("Enter");
await question("Will it do"); await snap("read-again");
await page.keyboard.press("1"); await beat("seal"); await page.waitForTimeout(1200); await snap("fair-copy");
check("the clerk's copy is the whole letter", await page.evaluate(() => (window as any).scene.frame.sheet.length), 8);
if (errors.length) { bad++; console.log("page said:", [...new Set(errors)].slice(0, 8).join("\n  ")); }
console.log(bad ? `${bad} BAD` : "all well");
await browser.close(); server.close();
process.exitCode = bad ? 1 : 0;
