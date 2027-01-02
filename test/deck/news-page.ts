/** The road home with the news (docs/design/level-3-the-news.md) from the page alone: a passage laid off and carried out, and whatever is laid before him answered. For e2e-news and e2e-level-three. */
import { appendFileSync } from "node:fs";
import type { Offered, PageGame } from "./page-only.ts";

export type At = { lat: number; lon: number };
type D = { __deck: { chartAt(at: At): { px: number; py: number } | null; chartPassages(): { name: string; of: string; hours: number | null }[]; chartDraws: number } };
export const PELICAN = { lat: 48.45, lon: -6 }, GOREY = { lat: 49.192, lon: -1.998 }, SOUTH_OF_GUERNSEY = { lat: 49.35, lon: -2.85 }, WEST_OF_IT = { lat: 49.6, lon: -2.8 }, OFF_THE_START = { lat: 50.1, lon: -3.3 }, ST_HELENS = { lat: 50.5, lon: -1.02 }, PORTSMOUTH = { lat: 50.76, lon: -1.1 }, PLYMOUTH = { lat: 50.33, lon: -4.15 };
const LONG = { timeout: 240_000 };
export const ended = (o: Offered): boolean => /end of it/i.test(o.title);

export function onTheRoad(g: PageGame) {
  let pages = 0;
  /** The paintings that came up, each after the title of the paper it was over, with whether there was room for it there. */
  const painted: string[] = [];
  const painting = () => g.page.evaluate(async () => {
    const img = document.querySelector<HTMLImageElement>("#paper .picture"); if (!img) return null;
    await img.decode().catch(() => {}); await new Promise((r) => setTimeout(r, 100));
    const text = document.querySelector("#paper .text")!, last = [...text.querySelectorAll(".choice")].at(-1);
    if (!img.hidden && last && last.getBoundingClientRect().bottom > text.getBoundingClientRect().bottom + 2) throw new Error(`the painting has pushed his choices out of sight: ${last.textContent}`);
    return `${img.src.split("/").at(-1)!.replace(".webp", "")} ${img.hidden ? "no room" : img.naturalWidth === 1600 ? "a card" : "seen"}`;
  });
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
        const up = await painting(); if (up) painted.push(`${o.title}: ${up}`);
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
  /** Where the ship lies, as it is pencilled on the chart. */
  const place = (): Promise<At> => g.page.evaluate(() => {
    const marks = (window as unknown as { __deck: { chart(): { pencil: { kind: string; t: number; lat: number; lon: number }[] } } }).__deck.chart().pencil.filter((m) => m.kind === "position").sort((a, b) => b.t - a.t);
    return { lat: marks[0]!.lat, lon: marks[0]!.lon };
  });
  return { carry, answer, toChart, place, painted };
}
