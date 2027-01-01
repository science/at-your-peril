/**
 * The road home with the news (docs/design/level-3-the-news.md), played from the page alone as it is started, `npm start the-news`: the chart book, a passage laid off with the
 * tool and carried out by its button, the scenes and the letters on paper, and what came of it. Run it with ./scripts/test.sh deck e2e-news. DECK_SHOTS=<folder> saves a
 * picture of each page, DECK_LOG=<file> all that was read.
 */
import { appendFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { RUN } from "./e2e-support.ts";
import { onThePageAlone, type Offered, type PageGame } from "./page-only.ts";

type At = { lat: number; lon: number };
type D = { __deck: { chartAt(at: At): { px: number; py: number } | null; chartPassages(): { name: string; of: string; hours: number | null }[]; chartDraws: number } };
const PELICAN = { lat: 48.45, lon: -6 }, GOREY = { lat: 49.192, lon: -1.998 }, SOUTH_OF_GUERNSEY = { lat: 49.35, lon: -2.85 }, WEST_OF_IT = { lat: 49.6, lon: -2.8 }, OFF_THE_START = { lat: 50.1, lon: -3.3 }, ST_HELENS = { lat: 50.5, lon: -1.02 }, PORTSMOUTH = { lat: 50.76, lon: -1.1 }, PLYMOUTH = { lat: 50.33, lon: -4.15 };
const LONG = { timeout: 240_000 };

describe.skipIf(!RUN)("the road home with the news, played from the page alone", () => {
  let g: PageGame;
  let pages = 0;
  afterEach(() => { pages = 0; return g?.end(); });

  /** A passage laid off on a sheet of the book for a vessel, and carried out. */
  const carry = async (sheet: string, points: At[], craft = "ship", shot?: string) => {
    const { page } = g;
    await page.waitForFunction(() => !(document.querySelector("#chart") as HTMLElement).hidden && (window as unknown as D).__deck.chartDraws > 0, undefined, LONG);
    // The book is found open at the sheet of the whole Channel.
    await page.waitForFunction((s) => (window as unknown as { __deck: { chartBook: string } }).__deck.chartBook === s, sheet, LONG);
    await page.click('#chart-tools button[data-tool="passage"]');
    await (page as unknown as { selectOption(sel: string, v: string): Promise<unknown> }).selectOption("#chart-passages select", craft);
    const n = await page.evaluate(() => (window as unknown as D).__deck.chartPassages().length);
    for (const at of points) {
      const p = (await page.evaluate((q) => (window as unknown as D).__deck.chartAt(q), at))!;
      await page.mouse.move(p.px + 2, p.py); await page.mouse.move(p.px, p.py); await page.waitForTimeout(200); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(200);
    }
    await page.keyboard.press("Enter");
    await page.waitForFunction((k) => (window as unknown as D).__deck.chartPassages().length > k, n, LONG);
    if (shot) await g.shot(shot);
    await page.click("#chart-passages .passage:last-of-type .carry");
  };
  /** What is before him read, and answered by the first of these that is offered; else gone on from. */
  const answer = async (likes: RegExp[], until: (o: Offered) => boolean): Promise<string[]> => {
    const titles: string[] = [];
    let was = "";
    for (let i = 0; i < 400; i++) {
      const o = await g.offered(), now = JSON.stringify(o);
      if (o.title && now !== was) {
        titles.push(o.title); was = now;
        await g.shot(`${String(++pages).padStart(2, "0")}-${o.title.toLowerCase().replace(/[^a-z]+/g, "-")}`);
        if (process.env.DECK_LOG) appendFileSync(process.env.DECK_LOG, `\n# ${o.title}\n${o.words}\n${o.choices.join("\n")}\n`);
        if (until(o)) return titles;
        const pick = likes.map((l) => o.choices.find((c) => l.test(c))).find(Boolean) ?? (o.choices.length ? null : o.on);
        if (!pick) throw new Error(`nothing that he would answer: ${now}`);
        await g.page.evaluate((w) => { [...document.querySelectorAll<HTMLElement>("#paper .choice, #paper .foot button")].find((b) => b.textContent!.replace(/\s+/g, " ").trim() === w)!.click(); }, pick);
      }
      if (!o.title && !o.path) await g.page.waitForTimeout(250);
      if (until(o)) return titles;
      await g.page.waitForTimeout(250);
    }
    throw new Error(`not there: ${JSON.stringify(await g.offered())}\n${g.printed().slice(-2000)}`);
  };
  const ORDERS = (o: Offered) => /your orders/i.test(o.title);
  /** On to the chart: what is before him answered, his orders read as they are laid over it, and put away. */
  const toChart = async (likes: RegExp[] = []) => {
    await answer(likes, ORDERS);
    for (let i = 0; i < 20 && (await g.offered()).title; i++) { await g.page.keyboard.press("Escape"); await g.page.waitForTimeout(500); }
  };
  const ended = (o: Offered) => /end of it/i.test(o.title);

  it("whole, straight to Plymouth; and then the level again", async () => {
    g = await onThePageAlone(null, { shots: "news-plymouth", start: ["the-news"] });
    await toChart();
    await carry("channel", [PELICAN, PLYMOUTH], "ship", "laid-off");
    const titles = (await answer([/seven of the line/, /don't know it/], ended)).join("; ");
    expect(titles).toMatch(/passage.*letter.*letter.*Plymouth.*Carrow.*newspaper/i);
    await toChart([/Begin again/]);
    expect(g.errors).toEqual([]);
    expect(await g.unsent()).toEqual([]);
  }, 900_000);

  it("hurt, to Jersey, and a letter sent on from there", async () => {
    g = await onThePageAlone(null, { shots: "news-jersey", start: ["the-news", "--hurt"] });
    await toChart();
    await carry("channel", [PELICAN, GOREY]);
    await toChart([/window/, /to the chart/]);
    await carry("channel", [GOREY, SOUTH_OF_GUERNSEY, WEST_OF_IT, ST_HELENS, PORTSMOUTH], "aristocrat", "the-aristocrat");
    const titles = (await answer([/Let him read/, /Lisle/, /seven of the line/, /don't know it/, /Lie here/], ended)).join("; ");
    expect(titles).toMatch(/Aristocrat.*who is to go.*letter.*away.*Gorey.*Lisle to you, Portsmouth.*Spencer.*newspaper/i);
    expect(g.errors).toEqual([]);
  }, 900_000);

  it("with the corvette taken, sent with one letter while he goes to Plymouth himself", async () => {
    g = await onThePageAlone(null, { shots: "news-hermine", start: ["the-news", "--hurt", "--hermine"] });
    await toChart();
    await carry("channel", [PELICAN, OFF_THE_START, ST_HELENS, PORTSMOUTH], "hermine", "the-hermine");
    await toChart([/Hext/, /seven of the line/, /Copy out/]);
    await carry("channel", [PELICAN, PLYMOUTH]);
    const titles = (await answer([/./], ended)).join("; ");
    expect(titles).toMatch(/passage.*Plymouth.*Hext to you, Portsmouth.*Spencer.*Carrow.*newspaper/i);
    expect(g.errors).toEqual([]);
  }, 900_000);
});
