/**
 * The channel's night in the career, on the pages alone (docs/design/the-night-joined.md, J7): the first of the three nights, on which she goes into the pool, and the last, on which she cannot be taken in, each played by a captain who does what his first
 * lieutenant says and has the page and nothing else. The four are landed, soldiers come off (many from the pool, one load from outside), and the week opens with them aboard. About three minutes each. Slow; skipped unless DECK_E2E=1 (./scripts/test.sh deck channel-night).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { careerAtService } from "../../src/cli/career.ts";
import { RUN } from "./e2e-support.ts";
import { careerAt, onThePageAlone, type PageGame } from "./page-only.ts";

const NIGHTS = [
  { night: "the first of the three", landingNight: undefined, shots: "channel-first", least: 50, most: 120 },
  { night: "the last of the three", landingNight: 30, shots: "channel-night", least: 22, most: 22 },
] as const;

describe.skipIf(!RUN).each(NIGHTS)("the channel's night on the pages alone: $night", ({ landingNight, shots, least, most }) => {
  let g: PageGame;
  beforeAll(async () => { g = await onThePageAlone(careerAt(careerAtService("James Darrow", { channel: true, ...(landingNight ? { landingNight } : {}) }), "a-particular-service"), { shots }); }, 300_000);
  afterAll(async () => { await g?.end(); });

  it("the four landed by the boats, a load of the soldiers aboard, and the chart of the bay come to", async () => {
    // In his cabin: d'Auvergne's order over the chart, how he stands on the back of it, the chart, and then the deck.
    const brief = (words: string) => g.page.click(`#brief button:text-is("${words}")`, { timeout: 240_000 });
    await g.pressOn((o) => o.path.startsWith("/deck/") && !o.on && !o.choices.length);
    await g.page.waitForFunction(() => /Whereas four persons/.test(document.querySelector("#brief")?.textContent ?? ""), undefined, { timeout: 240_000 });
    await g.shot("the-order");
    await brief("Turn over"); if (landingNight) expect(await g.page.evaluate(() => document.querySelector("#brief")!.textContent)).toMatch(/last night of the three/);
    await g.shot("how-he-stands");
    await brief("To the chart"); await g.shot("the-chart"); await g.page.click('button:text-is("Go on deck")');
    const over = await g.doAsTold();
    await g.shot("the-night-over");
    expect(over).toMatchObject({ title: "The night is over", on: "Leave the level" });
    expect(over.words).toMatch(/the passengers are ashore, and [a-z-]+ of/);
    await g.pressOn((o) => o.path === "/scene/week.html");
    await g.page.waitForFunction(() => document.querySelectorAll("#places button").length > 5, undefined, { timeout: 60_000 });
    await g.shot("the-first-morning");
    expect(g.store.load()!.service).toMatchObject({ part: "week", landed: "landed", week: { day: 1 } });
    const came = g.store.load()!.service!.week!.royalists!.came; expect(came).toBeGreaterThanOrEqual(least); expect(came).toBeLessThanOrEqual(most);
    expect(await g.unsent()).toEqual([]);
    expect(g.errors).toEqual([]);
  }, 900_000);
});
