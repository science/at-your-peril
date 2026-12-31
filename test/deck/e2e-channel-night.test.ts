/**
 * The channel's night in the career, on the pages alone (docs/design/the-night-joined.md, J7, "One night"): the 28th, and no other, played by a captain who does what his first lieutenant says and has the page and nothing else.
 * The four are landed, soldiers come off by the boats, and the week opens with them aboard. About three minutes. Slow; skipped unless DECK_E2E=1 (./scripts/test.sh deck test/deck/e2e-channel-night.test.ts).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { careerAtService } from "../../src/cli/career.ts";
import { RUN } from "./e2e-support.ts";
import { careerAt, onThePageAlone, type PageGame } from "./page-only.ts";

describe.skipIf(!RUN)("the channel's night on the pages alone", () => {
  let g: PageGame;
  beforeAll(async () => { g = await onThePageAlone(careerAt(careerAtService("James Darrow", { channel: true }), "a-particular-service"), { shots: "channel-night" }); }, 300_000);
  afterAll(async () => { await g?.end(); });

  it("the four landed by the boats, a load of the soldiers aboard, and the chart of the bay come to", async () => {
    // In his cabin: d'Auvergne's order over the chart, how he stands on the back of it, the chart, and then the deck.
    const brief = (words: string) => g.page.click(`#brief button:text-is("${words}")`, { timeout: 240_000 });
    await g.pressOn((o) => o.path.startsWith("/deck/") && !o.on && !o.choices.length);
    await g.page.waitForFunction(() => /there, in the night of the 28th instant/.test(document.querySelector("#brief")?.textContent ?? ""), undefined, { timeout: 240_000 });
    await g.shot("the-order");
    await brief("Turn over"); expect(await g.page.evaluate(() => document.querySelector("#brief")!.textContent)).not.toMatch(/three nights|tomorrow/);
    await g.shot("how-he-stands");
    await brief("To the chart"); await g.shot("the-chart"); await g.page.click('button:text-is("Go on deck")');
    const over = await g.doAsTold();
    await g.shot("the-night-over");
    expect(over).toMatchObject({ title: "The night is over", on: "Leave the level" });
    expect(over.words).toMatch(/the passengers are ashore, and [a-z -]+ of/);
    // All of the night. The week's morning is asked for no such thing here: since it goes by hours the terminal has a list of the places which the chart's page draws in its own way (found 2026-12-30).
    expect(await g.unsent()).toEqual([]);
    await g.pressOn((o) => o.path === "/scene/week.html");
    await g.page.waitForFunction(() => document.querySelectorAll("#places button").length > 5, undefined, { timeout: 60_000 });
    await g.shot("the-first-morning");
    expect(g.store.load()!.service).toMatchObject({ part: "week", landed: "landed", week: { day: 1 } });
    // The hurt come off first, and were landed at Gorey on the way (the-wounded-first.md).
    const { came, hurt } = g.store.load()!.service!.week!.royalists!; expect(came + hurt!).toBeGreaterThanOrEqual(22); expect(came + hurt!).toBeLessThanOrEqual(180); if (came) expect(hurt).toBe(120);
    expect(g.errors).toEqual([]);
  }, 900_000);
});
