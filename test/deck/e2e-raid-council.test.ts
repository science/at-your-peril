/**
 * The raid's plan settled by the mouse alone, with royalists aboard (docs/design/the-royalists.md, R4; all-on-the-page.md, P7): every thing in it has a button that
 * is seen without scrolling on a small window, and how many of the royalists go is chosen, changed, and put at none. Skipped unless DECK_E2E=1.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { raidLevel } from "../../src/cli/raid-level.ts";
import { RUN } from "./e2e-support.ts";
import { playOnPage, type Played } from "./e2e-play.ts";

interface Mouse { mouse: { click(x: number, y: number): Promise<void> }; setViewportSize(s: { width: number; height: number }): Promise<void> }

describe.skipIf(!RUN)("the raid's plan on the page, by the mouse alone", () => {
  let p: Played;
  const hand = () => p.page as unknown as Mouse, plan = () => p.s.clock.world.council?.plan;
  /** The buttons under Alerts, each with whether it is the thing that is seen at its middle. */
  const buttons = () => p.page.evaluate(() => [...document.querySelectorAll("#alerts button")].map((b) => {
    const r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
    return { words: b.textContent!, x, y, seen: document.elementFromPoint(x, y) === b };
  }));
  /** Pressed where it stands on the screen, and nothing scrolled for it. */
  const press = async (words: RegExp) => {
    const all = await buttons(), b = all.find((x) => words.test(x.words));
    expect(all.filter((x) => !x.seen).map((x) => x.words), "out of sight").toEqual([]);
    expect(b, `${words} among ${all.map((x) => x.words).join(" | ")}`).toBeDefined();
    const before = all.map((x) => x.words).join("|");
    await hand().mouse.click(b!.x, b!.y);
    await p.page.waitForFunction((was) => [...document.querySelectorAll("#alerts button")].map((x) => x.textContent).join("|") !== was, before, { timeout: 30_000 });
  };

  beforeAll(async () => {
    p = await playOnPage("raid", raidLevel(7, { royalists: 60 }), 7);
    await hand().setViewportSize({ width: 1280, height: 720 });
    await p.page.keyboard.press("Escape");
    await p.say("storm the battery");
    await p.page.click('#log-tabs button[data-filter="alerts"]');
  }, 120_000);
  afterAll(() => p?.close());

  it("shows all seven things and the two ways to end it, none of them out of sight", async () => {
    const all = await buttons();
    expect(all.map((b) => b.words.replace(/:.*/, ""))).toEqual(["1. Who leads", "2. How many", "3. Where", "4. The work", "5. When", "6. The royalists", "7. The launch's carronade", "carry on", "belay"]);
    await p.shot("the-plan");
    expect(all.filter((b) => !b.seen).map((b) => b.words)).toEqual([]);
  }, 60_000);

  it("half of them go, then all who may, then none, and then all again", async () => {
    for (const [words, royalists] of [[/twenty-four of them/, 24], [/forty-seven of them/, 47], [/none of them/, undefined], [/forty-seven of them/, 47]] as const) {
      await press(/^6\. The royalists/);
      if (royalists === 24) await p.shot("how-many-royalists");
      await press(words);
      expect(plan()!.royalists).toBe(royalists);
    }
  }, 120_000);

  it("in the words the plan is a list too, a line to a thing", async () => {
    await p.page.click('#log-tabs button[data-filter="all"]');
    const lines = await p.page.evaluate(() => { const said = [...document.querySelectorAll("#words p")].filter((x) => /6\. The royalists/.test(x.textContent!)).at(-1) as HTMLElement; return said.innerText.split("\n").map((l) => l.trim()); });
    expect(lines.filter((l) => /^\d\. /.test(l))).toHaveLength(7);
    await p.shot("the-plan-in-the-words");
    expect(p.errors).toEqual([]);
  }, 60_000);
});
