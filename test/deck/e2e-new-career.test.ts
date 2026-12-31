/**
 * A new career on the players' page (docs/player/career.md, "A new career"): begun from the foot of the levels with the old one put by, the old one taken up again, and from it the day in
 * which the sloop was lost played again. Slow; skipped unless DECK_E2E=1 (./scripts/test.sh deck). DECK_SHOTS=<folder> saves a picture of each paper.
 */
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { beginCareerDay, careerStore } from "../../src/cli/saves.ts";
import { newCareer } from "../../src/exercise/career.ts";
import { recordOutcome } from "../../src/exercise/standing.ts";
import { deckBrowser, RUN, SHOTS, type Browser, type Page } from "./e2e-support.ts";

describe.skipIf(!RUN)("a new career, on the players' page", () => {
  let browser: Browser, game: ChildProcessWithoutNullStreams, page: Page, said = "", base = "";
  const errors: string[] = [], LONG = { timeout: 120_000 };
  const saves = mkdtempSync(join(tmpdir(), "deck-new-career-")), store = careerStore("captain", saves);
  const shot = async (name: string) => { if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `new-career-${name}.png`) }); } };
  const titled = (re: RegExp) => page.waitForFunction((r) => { const p = document.querySelector("#paper") as HTMLElement | null; return !!p && !p.hidden && new RegExp(r, "i").test(p.querySelector("h3")?.textContent ?? ""); }, re.source, LONG);
  const press = (words: string) => page.click(`#paper button:has-text("${words}")`, LONG);
  const paper = () => page.evaluate(() => (document.querySelector("#paper") as HTMLElement).innerText.replace(/\s+/g, " "));

  beforeAll(async () => {
    store.save(newCareer("Jack Hazard", "peer"));
    beginCareerDay(store);
    store.save(recordOutcome(store.load()!, "first-command", "lost", {}));
    game = spawn("npx", ["tsx", join(import.meta.dirname, "../../src/cli/main.ts"), "--players", "--seed", "1", "--viz", "0", "--offline", "--no-journal"], { env: { ...process.env, AYP_SAVES: saves } });
    game.stdout.on("data", (b: Buffer) => { said += b.toString(); });
    game.stderr.on("data", (b: Buffer) => { said += b.toString(); });
    for (let i = 0; i < 1200 && !/Play: \S+/.test(said); i++) await new Promise((ok) => setTimeout(ok, 100));
    base = /Play: (\S+)\/deck\//.exec(said)![1]!;
    browser = await deckBrowser();
    page = await browser.newPage({ viewport: { width: 1280, height: 760 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(`${base}/deck/?view=old`);
  }, 180_000);
  afterAll(async () => { await browser?.close(); if (game && game.exitCode === null) game.kill(); });

  it("is begun from the foot of the levels, asked of once more, and the old one put by", async () => {
    await titled(/^At Your Peril$/);
    await shot("1-levels");
    await press("Begin a new career"); await titled(/^A new career$/);
    expect(await paper()).toMatch(/You are Jack Hazard.*taken up again from the same place/);
    await shot("2-asked");
    await press("Go back to the levels"); await titled(/^At Your Peril$/);
    expect(store.load()!.name).toBe("Jack Hazard");
    await press("Begin a new career"); await titled(/^A new career$/);
    await press("Begin a new career");
    await page.waitForFunction(() => /How were you born/.test(document.querySelector("#paper")!.textContent!), undefined, LONG);
    await press("merchant"); await titled(/^Your name$/);
    await page.fill("#paper form input", "Edward Marlow"); await press("That is my name");
    await titled(/commission/);
    expect(store.load()!.name).toBe("Edward Marlow");
    expect(store.shelf!.list().map((x) => x.career.name)).toEqual(["Jack Hazard"]);
  });

  it("and the old one is taken up again, where the day may be played again", async () => {
    // To sea and out of it: the levels again.
    await press("Go to sea");
    await page.waitForFunction(() => /fog/i.test(document.querySelector("#words")!.textContent!) && !document.querySelector("#paper .level"), undefined, LONG);
    await page.evaluate(() => (window as unknown as { __deck: { send(l: string): void } }).__deck.send("quit"));
    await titled(/^At Your Peril$/);
    await shot("3-levels-with-one-put-by");
    await press("Careers put by"); await titled(/^Careers put by$/);
    expect(await paper()).toMatch(/Edward Marlow, which stands now, is put by in its turn.*Jack Hazard, commander: the first command is behind him/);
    await shot("4-put-by");
    await press("Jack Hazard"); await titled(/^The loss of the Pelican$/);
    await shot("5-lost");
    await press("Play the day again");
    await expect.poll(() => store.load()!.path[0], { timeout: 60_000 }).toBe("first-command");
    expect(store.load()).toMatchObject({ name: "Jack Hazard", stains: [], letters: [] });
    expect(store.shelf!.list().map((x) => x.career.name)).toEqual(["Edward Marlow"]);
    expect(errors).toEqual([]);
  });
});
