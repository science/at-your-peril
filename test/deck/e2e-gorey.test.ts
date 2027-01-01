/**
 * Jersey on the 29th, on the pages alone (docs/design/the-wounded-first.md): after the night in the pilot's channel the passage there (books/hurt.ts) and the day are played, each on its own page, and the week is come to on the chart, with her under way from Gorey.
 * Slow; skipped unless DECK_E2E=1 (./scripts/test.sh deck e2e-gorey). DECK_SHOTS=<folder> saves a picture of each thing that he is offered.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { careerAtService } from "../../src/cli/career.ts";
import { channelNightEnded } from "../../src/exercise/service.ts";
import { RUN } from "./e2e-support.ts";
import { careerAt, onThePageAlone, type PageGame } from "./page-only.ts";

describe.skipIf(!RUN)("the day at Jersey, on the pages alone", () => {
  let g: PageGame;
  beforeAll(async () => { g = await onThePageAlone(channelNightEnded(careerAt(careerAtService("James Darrow", { channel: true }), "a-particular-service"), { landed: true, brought: 158, hurt: 120 }, 3), { shots: "gorey" }); }, 300_000);
  afterAll(async () => { await g?.end(); });

  it("what was seen upon the beach is told, and that one of them died, and then whom he brought, and he sails, and the chart has her to the south of Jersey", async () => {
    let words = "";
    const o = await g.pressOn((x) => { words += ` ${x.words} ${x.choices.join(" ")}`; return x.path === "/scene/week.html"; });
    expect(o.path).toBe("/scene/week.html"); expect(words).toMatch(/He came back with another of them upon his back/); expect(words).toMatch(/One of them has died, sir/); expect(words.indexOf("has died")).toBeLessThan(words.indexOf("lets go her anchor")); expect(words).toMatch(/the hundred and nineteen is on shore/); expect(words).toMatch(/I shall lie here until the 6th/); expect(words).toMatch(/thirty-eight can march/);
    await g.page.waitForFunction(() => /Gorey/.test(document.querySelector("#day")?.textContent ?? ""), undefined, { timeout: 60_000 });
    await g.shot("the-chart");
    expect(g.store.load()!.service).toMatchObject({ jersey: "sailed", part: "week" });
    // What the terminal says besides as the week opens (that she weighed from Gorey, and who is aboard) the scene has told him already, and the chart tells him.
    expect(g.errors).toEqual([]);
  }, 600_000);
});

describe.skipIf(!RUN)("the same, the captain having refused the hurt (T313)", () => {
  let g: PageGame;
  beforeAll(async () => { g = await onThePageAlone(channelNightEnded(careerAt(careerAtService("James Darrow", { channel: true }), "a-particular-service"), { landed: true, brought: 0, hurt: 0, refused: true }, 3), { shots: "gorey-refused" }); }, 300_000);
  afterAll(async () => { await g?.end(); });

  it("the passage goes from the deck to the morning with nothing of the empty lower deck, and Captain d'Auvergne says what he thinks of it, and the week is come to", async () => {
    let words = "";
    const o = await g.pressOn((x) => { words += ` ${x.words} ${x.choices.join(" ")}`; return x.path === "/scene/week.html"; });
    expect(o.path).toBe("/scene/week.html"); expect(words).toMatch(/when we took them back to it, sir/); expect(words).not.toMatch(/mess tables|follow him below|Go on deck again/); expect(words.indexOf("until Jersey is in sight")).toBeLessThan(words.indexOf("straw brought up"));
    expect(words).toMatch(/Neither the sea nor the French kept them from me/); expect(words).toMatch(/rings for the corporal/); expect(words).not.toMatch(/gives you his hand/); expect(g.errors).toEqual([]);
  }, 600_000);
});
