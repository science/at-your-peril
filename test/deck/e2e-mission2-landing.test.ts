/**
 * Mission 2 on the pages alone, its second part (docs/design/all-on-the-page.md, P7): the night of the landing, played by a captain who knows nothing of the sea and has the page and nothing else: he does what
 * his first lieutenant says, answers what he is asked by its button, lands the passengers, stands out, and comes to the first morning of the week. Slow; skipped unless DECK_E2E=1 (./scripts/test.sh deck mission2).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { careerAtService } from "../../src/cli/career.ts";
import { RUN } from "./e2e-support.ts";
import { careerAt, onThePageAlone, type PageGame } from "./page-only.ts";

describe.skipIf(!RUN)("mission 2 on the pages alone: the night of the landing", () => {
  let g: PageGame;
  beforeAll(async () => { g = await onThePageAlone(careerAt(careerAtService("James Darrow"), "a-particular-service"), { shots: "mission2-landing" }); }, 300_000);
  afterAll(async () => { await g?.end(); });

  it("the passengers landed, the night left by a button, and the chart of the bay come to", async () => {
    await g.pressOn((o) => o.title === "Your orders");
    const over = await g.doAsTold();
    await g.shot("the-night-over");
    expect(over).toMatchObject({ title: "The night is over", on: "Leave the level" });
    expect(over.words).toMatch(/the passengers are ashore/);
    await g.pressOn((o) => o.path === "/scene/week.html");
    await g.page.waitForFunction(() => document.querySelectorAll("#places button").length > 5, undefined, { timeout: 60_000 });
    await g.shot("the-first-morning");
    expect(g.store.load()!.service).toMatchObject({ part: "week", landed: "landed", week: { day: 1 } });
    expect(await g.unsent()).toEqual([]);
    expect(g.errors).toEqual([]);
  }, 900_000);
});
