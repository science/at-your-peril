/**
 * The chart of the bay on its page (docs/design/the-council.md, C1), served as the game serves it and played with real presses, a picture kept of each step to be looked at:
 *   npx tsx tools/scene/shootweek.ts <folder> [seed] [WxH] [royalists]      (after npm run scene:build; with a number of royalists, the cove is the pilot's bay)
 * It says BAD if anything written on the sheet lies over anything else, if the page fails, or if the game and the page part company.
 */
import { mkdirSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { chromium } from "playwright";
import { sceneHandler } from "../../src/cli/scene-server.ts";
import { councilAt } from "../../src/cli/council-flow.ts";
import { openWeek, weekLine, weekOpen } from "../../src/cli/week-flow.ts";
import { royalistsOf } from "../../src/exercise/royalists.ts";
import { loadCoast } from "../../src/cli/coast-file.ts";
import { chartCoastOf } from "../../src/present/chart-coast.ts";
import { CHART, SCENE } from "../../src/present/place.ts";

const [out = "week", seed = "1", size = "1280x800", men] = process.argv.slice(2), [width, height] = size.split("x").map(Number); mkdirSync(out, { recursive: true });
const { flow } = openWeek(Number(seed), men === undefined ? {} : { royalists: royalistsOf(Number(men)) }), bad: string[] = [];
const handle = sceneHandler({ dir: join(import.meta.dirname, "dist"), at: () => councilAt(flow), say: async (k) => { weekLine(flow, String(k)); }, week: { at: () => weekOpen(flow), say: async (line) => { weekLine(flow, line); }, coast: () => chartCoastOf(loadCoast()) }, where: () => (councilAt(flow) ? SCENE : CHART) });
const http = createServer((req, res) => { if (!handle(req, res)) { res.statusCode = 404; res.end(); } }); await new Promise<void>((ok) => http.listen(0, "127.0.0.1", ok)); const server = { url: `http://127.0.0.1:${(http.address() as AddressInfo).port}/`, close: () => { http.closeAllConnections(); http.close(); } };
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: width!, height: height! } });
page.on("pageerror", (e) => bad.push(String(e))); page.on("console", (m) => { if (m.type() === "error") bad.push(m.text()); });
let n = 0;
const snap = async (name: string) => {
  await page.waitForTimeout(150); await page.screenshot({ path: `${out}/${n++}-${name}.png` });
  bad.push(...(await page.evaluate(`(() => { const ls = week.sheet.labels, r = document.getElementById("sheet").getBoundingClientRect(), out = [];
    ls.forEach((a, i) => { if (a.box.x0 < 14 || a.box.x1 > r.width - 14 || a.box.y0 < 14 || a.box.y1 > r.height - 14) out.push(a.words + " runs off the sheet");
      ls.slice(i + 1).forEach((b) => { if (a.box.x0 < b.box.x1 && b.box.x0 < a.box.x1 && a.box.y0 < b.box.y1 && b.box.y0 < a.box.y1) out.push(a.words + " lies over " + b.words); }); }); return out; })()`) as string[]).map((b) => `${name}: ${b}`));
};
const snapScene = async (name: string) => { await page.screenshot({ path: `${out}/${n++}-${name}.png` }); };
const day = (d: number) => page.waitForFunction(`week.at && week.at.chart.day === ${d}`, undefined, { timeout: 10000 });
await page.goto(`${server.url}scene/`); await page.waitForFunction("window.week && week.at"); await snap("morning");
// The officers called from the chart: their scene on its own page, and back to the chart, with what was settled on it.
await page.click("#apart .do:has-text('Call the officers')"); await page.waitForSelector("#begin:not([disabled])", { timeout: 40000 }); await snapScene("council"); await page.click("#begin");
for (const press of ["2", "4", "1"]) { await page.waitForFunction("document.getElementById('choices').children.length > 0", undefined, { timeout: 90000 }); await page.waitForTimeout(1200); await snapScene("council-sits"); await page.keyboard.press(press); await page.waitForTimeout(300); }
await page.waitForSelector("#on", { state: "visible", timeout: 90000 }); await snapScene("council-over"); await page.click("#on"); await page.waitForFunction("window.week && week.at"); await snap("settled");
if (!flow.week.plan || !(await page.locator("#here .do:has-text('Go on with what was settled')").count())) bad.push("nothing was settled");
const p = await page.evaluate("week.sheet.numberAt('erquy')") as { px: number; py: number }, box = (await page.locator("#sheet").boundingBox())!;
await page.mouse.click(box.x + p.px, box.y + p.py); await snap("erquy");
await page.click("#here .do:has-text('Raid the battery')"); await page.waitForFunction("week.at && !!week.at.question"); await snap("how-the-raid-is-done"); await page.click("#here .do:has-text('Back to the chart')"); await page.waitForFunction("week.at && !week.at.question");
await page.click("#here .do:has-text('Look into Erquy')"); await page.waitForFunction("week.at && week.at.chart.day > 1");
if (flow.week.day === 2) { await page.waitForFunction("!!week.at.question"); await snap("a-vessel-found"); await page.click("#here .do:has-text('Let her be')"); } // something lay there: she may be had tonight
await day(3); await snap("day-3");
if (flow.week.log.length !== 2) bad.push("the game did not take what was pressed, or the day after it did not pass");
// Too far for today: ordered now, and asked about tomorrow, with nothing else to choose (T260).
flow.week.station = "saint-cast"; flow.week.weather[2] = { from: 270, force: 3 }; flow.week.weather[3] = { from: 270, force: 3 };
await page.waitForFunction("week.at && week.at.chart.places[0].reach === false"); await page.click("#places button:nth-child(1)"); await snap("not-until-tomorrow");
await page.click("#here .do:has-text('Raid the battery')"); await day(4); await page.waitForFunction("!!week.at.question"); await snap("the-second-day"); if (await page.locator("#apart .do").count()) bad.push("something else is offered on the second day");
await page.click("#here .do:has-text('Call it off')"); await day(5);
flow.week.weather[4] = { from: 0, force: 5 }; await page.waitForFunction("week.at.chart.places.every((p) => !p.things.length || p.things[0].note)"); await page.click("#places button:nth-child(2)"); await snap("a-wind-on-the-land");
weekLine(flow, "raid erquy"); await page.waitForFunction("week.at && week.at.chart.day === 6 && !!week.at.question"); await snap("typed-at-the-terminal"); // and the page comes up to it
bad.push(...(await page.evaluate("document.fonts.check('16px Fell') ? [] : ['the type is not the page\\'s own']") as string[]));
weekLine(flow, "back"); if (weekOpen(flow)) bad.push("the week is not over");
await browser.close(); server.close(); console.log(bad.length ? `BAD: ${bad.join("; ")}` : "all well"); process.exit(bad.length ? 1 : 0);
