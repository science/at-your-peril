/**
 * Mission 2 on the pages alone, its third part (docs/design/all-on-the-page.md, P7): the week. The raid on Erquy played by day by a captain who does as his first lieutenant says; a raid on another battery
 * settled with the officers and seen; the officers called to council; days in the offing; and the week's end read before the night of the pickup. Slow; skipped unless DECK_E2E=1 (./scripts/test.sh deck mission2).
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
  const morning = async (day: number) => {
    await g.pressOn((o) => o.path === "/scene/week.html");
    await g.page.waitForFunction((d) => new RegExp(`day ${d} of`).test(document.querySelector("#day")?.textContent ?? ""), day, LONG);
    await everyPlace();
  };
  const told = () => g.page.evaluate(() => document.querySelector("#told")!.textContent!);
  /** A place on the chart, and then what is pressed there, one thing after another. */
  const choose = async (place: string, ...things: string[]) => {
    await g.page.click(`#places button:has-text("${place}")`, LONG);
    for (const t of things) await g.page.click(`#here button.do:has-text("${t}")`, LONG);
  };

  beforeAll(async () => {
    const c = landingEnded(careerAt(careerAtService("James Darrow"), "a-particular-service"), "landed", 3);
    // A moderate breeze on every day: boats can land.
    c.service!.week!.weather = c.service!.week!.weather.map(() => ({ from: 270, force: 3 }));
    g = await onThePageAlone(c, { shots: "mission2-week" });
  }, 300_000);
  afterAll(async () => { await g?.end(); });

  it("the raid on Erquy played, and its evening told on the next morning's chart", async () => {
    await morning(1);
    await choose("Erquy", "Raid", "Play it yourself", "By day");
    await g.pressOn((o) => o.title === "Your orders");
    const over = await g.doAsTold();
    await g.shot("the-raid-over");
    expect(over).toMatchObject({ title: "The raid is over", on: "Leave the level" });
    expect(over.words).toMatch(/Your letter to Captain d'Auvergne/);
    await g.pressOn((o) => o.path === "/scene/week.html");
    await morning(2);
    await g.shot("the-second-morning");
    expect(await told()).toMatch(/Erquy|battery/);
    expect(g.store.load()!.service!.week!.log[0]).toMatchObject({ how: "in-hand" });
    expect(await g.unsent()).toEqual([]);
  }, 900_000);

  it("a raid settled with the officers, and seen from the deck; and the officers called to council", async () => {
    await choose("Saint-Brieuc", "Raid", "Settle with your officers");
    await g.at("/scene/scene.html");
    await morning(3);
    await g.shot("the-third-morning");
    await g.page.click('#apart button:has-text("council")', LONG);
    await g.at("/scene/scene.html");
    await g.pressOn((o) => o.path === "/scene/week.html" || o.path.startsWith("/deck/"));
    await g.shot("after-the-council");
    await everyPlace();
    expect(await g.unsent()).toEqual([]);
  }, 600_000);

  it("the rest of the week in the offing, its end read, and the orders for the pickup", async () => {
    const last = g.store.load()!.service!.week!, days = last.weather.length;
    for (let day = last.day; day < days; day++) { await g.page.click('#apart button:has-text("offing")', LONG); await morning(day + 1); }
    await g.page.click('#apart button:has-text("offing")', LONG);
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
