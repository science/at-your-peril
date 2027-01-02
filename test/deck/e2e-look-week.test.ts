/**
 * A harbour of mission 2's week looked into by the captain himself, on the pages alone (docs/design/the-captain-aloft.md, 7; T312): he is asked on the chart's page, goes up, has her masts in the glass and no hull, and the week's notes say
 * that and no more. Slow; skipped unless DECK_E2E=1 (./scripts/test.sh deck). DECK_SHOTS=<folder> saves the pictures.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { careerAtService } from "../../src/cli/career.ts";
import { landingEnded } from "../../src/exercise/service.ts";
import { RUN } from "./e2e-support.ts";
import { careerAt, onThePageAlone, type PageGame } from "./page-only.ts";

const LONG = { timeout: 60_000 };
type W = { __deck: { words(): string[]; send(line: string): void; eyeBody: { z: number } } };

describe.skipIf(!RUN)("a look into Bréhat from the week, on the pages alone", () => {
  let g: PageGame;
  const legs = (n: number) => g.page.waitForFunction((k) => document.querySelectorAll("#plan .legs li").length === k, n, LONG);
  const press = (words: string, where = "#table") => g.page.click(`${where} button:has-text("${words}")`, LONG);
  const type = async (line: string) => { await g.page.fill("#order input", line); await g.page.press("#order input", "Enter"); };
  const order = (line: string) => g.type(line);
  const said = (re: string, ms = 120_000) => g.page.waitForFunction((r) => new RegExp(r).test((window as unknown as W).__deck.words().join(" ")), re, { timeout: ms });

  beforeAll(async () => {
    const c = landingEnded(careerAt(careerAtService("James Darrow"), "a-particular-service"), "landed", 3), w = c.service!.week!;
    w.weather = w.weather.map(() => ({ from: 250, force: 3 })); w.temptations = [{ id: "privateer", kind: "privateer", district: "brehat", harbour: "brehat", state: "there" }];
    g = await onThePageAlone(c, { shots: "look-week" });
  }, 300_000);
  afterAll(async () => { await g?.end(); });

  it("is asked of him on the chart, in words that say from where he may go up", async () => {
    await g.pressOn((o) => o.path === "/scene/week.html");
    await type("sail to brehat"); await legs(1); await type("wait till 10 am on thursday"); await legs(2); await type("look into brehat"); await legs(3);
    await press("Carry it out.");
    await g.page.waitForFunction(() => /Will you go up and look for yourself/.test(document.querySelector("#plan")!.textContent!), undefined, LONG);
    expect(await g.page.textContent("#plan")).toMatch(/we lie far enough out from their guns for you to go up.*within a mile and a half of them your place would be on deck/s);
    await g.shot("the-question");
  }, 240_000);

  it("goes up, has two masts over the land in his glass, comes down; and the chart's notes say that her hull was not seen", async () => {
    await press("Go up to the crosstrees", "#plan");
    await g.pressOn((o) => o.title === "Your orders");
    await order("x4"); await order("go aloft"); await said("Lookout: That's Bréhat", 400_000);
    expect(await g.page.evaluate(() => (window as unknown as W).__deck.words().join(" "))).toMatch(/Hold your glass on a thing ashore/);
    // Her hull is open to him from ten o'clock till three minutes past, and again at thirteen past: the land shuts it in between, as she drifts. A quick page was there for the first of it.
    await g.page.waitForFunction(() => /\b10:0[5-9]/.test(document.querySelector("#clock")!.textContent!), undefined, { timeout: 400_000 });
    await order("study masts"); await said("Two masts over the land.*Her hull is not to be seen from here");
    await g.shot("masts-over-the-land");
    await order("come down"); await said("Shall I make sail", 400_000); await order("yes");
    const over = await g.pressOn((o) => o.title === "The look is over"); void over;
    await g.pressOn((o) => o.path === "/scene/week.html");
    const week = g.store.load()!.service!.week!; expect(week.log.at(-1)).toMatchObject({ how: "in-hand", missed: true, masts: expect.stringContaining("Two masts over the land") }); expect(week.temptations[0]!.known).toBeUndefined();
    expect(await g.page.evaluate(() => document.body.textContent!)).not.toMatch(/nothing armed/);
    await g.page.click('#places button:has-text("Bréhat")', LONG); await g.page.waitForSelector('#here h2:text-is("Bréhat")', LONG);
    expect(await g.page.evaluate(() => document.querySelector("#table")!.textContent!)).toMatch(/Her hull was not seen.*on the flood/); expect(await g.page.evaluate(() => document.body.textContent!)).not.toMatch(/privateer lugger at anchor/);
    await g.shot("the-notes"); expect(await g.unsent()).toEqual([]);
  }, 900_000);
});
