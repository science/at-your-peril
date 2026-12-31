/**
 * Mission 2 on the pages alone, its third part (docs/design/all-on-the-page.md, P7): the week, by hours (T290). The raid on Erquy laid off on the chart and played by day by a captain who does as his first
 * lieutenant says; a raid on another battery settled with the officers and seen; the officers called to council; and the way back, and the week's end read before the night of the pickup. Slow; skipped unless DECK_E2E=1 (./scripts/test.sh deck mission2).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { careerAtService } from "../../src/cli/career.ts";
import { landingEnded } from "../../src/exercise/service.ts";
import { RUN } from "./e2e-support.ts";
import { careerAt, onThePageAlone, type PageGame } from "./page-only.ts";

describe.skipIf(!RUN)("mission 2 on the pages alone: the week", () => {
  let g: PageGame;
  const LONG = { timeout: 60_000 };
  /** What is known of each place is on the chart, under the place: each looked at. (The deck may have been told of them too, or have been left already.) */
  const everyPlace = async () => {
    for (const place of ["Bréhat", "Saint-Quay", "Saint-Brieuc", "Erquy", "Fréhel", "Saint-Cast"]) {
      await g.page.click(`#places button:has-text("${place}")`, LONG);
      await g.page.waitForSelector(`#here h2:text-is("${place}")`, LONG);
    }
  };
  const legs = (n: number) => g.page.waitForFunction((k) => document.querySelectorAll("#plan .legs li").length === k, n, LONG);
  const press = (words: string, where = "#table") => g.page.click(`${where} button:has-text("${words}")`, LONG);
  /** Carried on until the boats are alongside, and he is asked. */
  const asked = () => g.page.waitForFunction(() => document.querySelectorAll("#plan button").length > 1 && !document.querySelector("#plan .legs"), undefined, LONG);
  const told = () => g.page.evaluate(() => document.querySelector("#told")!.textContent!);
  /** A line typed under the plan. */
  const type = async (line: string) => { await g.page.fill("#order input", line); await g.page.press("#order input", "Enter"); };

  beforeAll(async () => {
    const c = landingEnded(careerAt(careerAtService("James Darrow"), "a-particular-service"), "landed", 3);
    // A moderate breeze on every day: boats can land.
    c.service!.week!.weather = c.service!.week!.weather.map(() => ({ from: 270, force: 3 }));
    g = await onThePageAlone(c, { shots: "mission2-week" });
  }, 300_000);
  afterAll(async () => { await g?.end(); });

  it("the raid on Erquy laid off by day and played, and what came of it told on the chart", async () => {
    await g.pressOn((o) => o.path === "/scene/week.html");
    await everyPlace();
    await press("Erquy", "#places"); await press("Sail to Erquy.", "#here"); await legs(1);
    await press("Land the party", "#here"); await legs(2);
    expect(await g.page.textContent("#leg-2")).toMatch(/broad day/);
    await press("Carry it out."); await asked();
    await press("Play it yourself, by daylight");
    await g.pressOn((o) => o.title === "Your orders");
    const over = await g.doAsTold();
    await g.shot("the-raid-over");
    expect(over).toMatchObject({ title: "The raid is over", on: "Leave the level" });
    expect(over.words).toMatch(/Your letter to Captain d'Auvergne/);
    await g.pressOn((o) => o.path === "/scene/week.html");
    await everyPlace();
    await g.shot("after-the-raid");
    expect(await told()).toMatch(/Erquy|battery/);
    const week = g.store.load()!.service!.week!;
    expect(week.log[0]).toMatchObject({ how: "in-hand" }); expect(week.hours!.legs).toEqual([]);
    expect(await g.unsent()).toEqual([]);
  }, 900_000);

  it("a raid settled with the officers, and seen from the deck; and the officers called to council", async () => {
    await type("sail to saint-brieuc"); await legs(1);
    // The men sleep first: it is the next night.
    await type("wait till daylight"); await legs(2);
    await type("wait till 11 pm"); await legs(3);
    await type("raid saint-brieuc"); await legs(4);
    await press("Carry it out."); await asked();
    await press("Settle with your officers");
    await g.at("/scene/scene.html");
    await g.pressOn((o) => o.path === "/scene/week.html");
    await everyPlace();
    await g.shot("after-the-second-raid");
    // They come to him in the forenoon, when it is light, and it is still night.
    await type("wait till 8 in the morning"); await legs(1); await press("Carry it out.");
    await g.page.click('#apart button:has-text("council")', LONG);
    await g.at("/scene/scene.html");
    await g.pressOn((o) => o.path === "/scene/week.html" || o.path.startsWith("/deck/"));
    await g.shot("after-the-council");
    expect(await g.unsent()).toEqual([]);
  }, 600_000);

  it("back to the cove, the week's end read, and the orders for the pickup", async () => {
    if ((await g.path()) !== "/scene/week.html") await g.pressOn((o) => o.path === "/scene/week.html");
    await type("rub out all"); await legs(0);
    await type("home"); await legs(1);
    await press("Carry it out.");
    await g.at("/deck/");
    await g.page.waitForSelector('#paper .foot button:text-is("Go on deck")', LONG);
    expect((await g.offered()).words).toMatch(/THE WEEK'S END/);
    const o = await g.pressOn((x) => x.title === "Your orders");
    await g.shot("the-pickup");
    expect(o.words).toMatch(/take off/i);
    expect(await g.unsent()).toEqual([]);
    expect(g.errors).toEqual([]);
  }, 600_000);
});
