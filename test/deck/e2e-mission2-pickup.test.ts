/**
 * Mission 2 on the pages alone, its last part (docs/design/all-on-the-page.md, P7): the night of the pickup, played by a captain who does as his first lieutenant says; and all that is told after it, to the
 * last page that the career has, and the menu. In the old cove, and in the pilot's bay for a career that has his channel (the-night-joined.md, J4). Slow; skipped unless DECK_E2E=1 (./scripts/test.sh deck mission2).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { careerAtService } from "../../src/cli/career.ts";
import { channelNightEnded, landingEnded, weekDone } from "../../src/exercise/service.ts";
import { weekDays } from "../../src/exercise/week.ts";
import { RUN } from "./e2e-support.ts";
import { careerAt, onThePageAlone, type PageGame } from "./page-only.ts";

describe.skipIf(!RUN).each([{ where: "the old cove", channel: false }, { where: "the pilot's bay", channel: true }])("mission 2 on the pages alone: the night of the pickup in $where, to the end", ({ channel }) => {
  let g: PageGame;
  beforeAll(async () => {
    const from = careerAt(careerAtService("James Darrow", channel ? { channel } : undefined), "a-particular-service");
    const c = channel ? channelNightEnded(from, { landed: true, brought: 54 }, 3) : landingEnded(from, "landed", 3), week = c.service!.week!;
    // A quiet week, and a gentle westerly on the last night.
    week.weather = week.weather.map(() => ({ from: 270, force: 3 }));
    week.day = weekDays(week) + 1;
    g = await onThePageAlone(weekDone(c), { shots: channel ? "mission2-pickup-bay" : "mission2-pickup" });
  }, 300_000);
  afterAll(async () => { await g?.end(); });

  it("the passengers taken off, the night left by a button, and each page after it to the last", async () => {
    const orders = await g.pressOn((o) => o.title === "Your orders"); await g.shot("the-orders");
    if (channel) expect(orders.words).toMatch(/royalists are still in the ship/);
    const over = await g.doAsTold();
    await g.shot("the-night-over");
    expect(over).toMatchObject({ title: "The night is over", on: "Leave the level" });
    expect(over.words).toMatch(/the passengers are aboard/);
    const told: string[] = [];
    await g.pressOn((o) => { if (o.words) told.push(o.words); return o.title === "The levels"; });
    await g.shot("the-menu");
    expect(g.store.load()!.missions["a-particular-service"]).toMatchObject({ outcome: expect.any(String) });
    expect(told.join("\n")).toMatch(/d'Auvergne/); if (process.env.TOLD) console.log(told.join("\n\n"));
    expect(await g.unsent()).toEqual([]);
    expect(g.errors).toEqual([]);
  }, 1_200_000);
});
