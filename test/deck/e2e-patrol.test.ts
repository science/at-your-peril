/**
 * A night with the patrol lugger played from the deck page alone (docs/design/all-on-the-page.md, P6; the-patrol-lugger.md): seed 13 from the middle berth,
 * square in her road. She is put where she must come to look (as in test/cli/patrol-demo.test.ts: left to herself she goes by on one night and not on
 * another), challenges with a light, is brought within hail by two lights, and takes the answer of the count, who is still aboard to give it. Skipped unless
 * DECK_E2E=1 (./scripts/test.sh deck).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { patrolLevel } from "../../src/cli/patrol-level.ts";
import { patrolOf, patrolVessel } from "../../src/orders/patrol.ts";
import { ours } from "../../src/orders/world.ts";
import { RUN } from "./e2e-support.ts";
import { playOnPage, type Played } from "./e2e-play.ts";

describe.skipIf(!RUN)("the patrol lugger, played from the page alone", () => {
  let p: Played;
  beforeAll(async () => { p = await playOnPage("landing-patrol", patrolLevel(13), 13); }, 120_000);
  afterAll(() => p?.close());

  it("his orders lie before him, and the three berths with a button for each", async () => {
    await p.page.waitForFunction(() => !(document.querySelector("#paper") as HTMLElement).hidden, undefined, { timeout: 30_000 });
    expect((await p.paper())!.text).toMatch(/lugger/);
    await p.shot("orders");
    await p.page.keyboard.press("Escape");
    expect(await p.slate()).toMatch(/Aim: Choose where she is to lie/);
    await p.until(/There are three berths on the chart/);
    await p.press("make for the middle berth");
    await p.until(/We're at the middle berth/);
    if (!/Shall I let go the anchor/.test(p.all())) await p.until(/Shall I let go the anchor/);
    await p.press("yes");
  }, 120_000);

  it("the lugger is on the picture as the watch have her", async () => {
    // "Next" does not run past their light unanswered (2026-12-29): he will see what the lugger does first, and says so.
    await p.until(/we've not answered it/); await p.say("no");
    await p.until(/That will be the lugger/);
    await p.lookAt(/the lugger/);
    await p.sees(/The lugger/);
    await p.shot("lugger");
    await p.glass(true); await p.shot("lugger-in-the-glass"); await p.glass(false);
  }, 120_000);

  it("the light answered; her challenge is seen, and answered by a button; and then the boat sent", async () => {
    if (!/Three flashes/.test(p.all())) await p.until(/Three flashes/);
    await p.say("answer with one light");
    const w = p.s.clock.world, me = ours(w).ship, v = patrolVessel(w)!;
    Object.assign(v.ship, { x: me.x - 900, y: me.y + 500, heading: 90 });
    Object.assign(patrolOf(v)!, { phase: "beat", nextLook: 0, leg: { side: 1, to: 5000, off: 1200, lookIn: false } });
    w.lanterns = [];
    await p.say("show lights");
    await p.until(/once and twice and once again/);
    await p.shot("challenge");
    await p.press("show two lights");
    await p.until(/She's hailing us in French/);
    await p.shot("hail");
    await p.press("hail her in French");
    if (!/She has taken it, sir/.test(p.all())) await p.until(/She has taken it, sir/);
    await p.say("darken ship"); await p.say("land the passengers at the cove");
  }, 180_000);

  it("the passengers landed, and the night's end read on the paper", async () => {
    await p.until(/The night's work is done/, 60, async () => { if (!(await p.alerts()).some((a) => a.answers.includes("show one light"))) return false; await p.press("show one light"); return true; });
    await p.press("stand out to sea");
    await p.shot("end");
    expect((await p.paper())!.title).toMatch(/night is over/i);
    expect((await p.paper())!.foot).toMatch(/Leave the level/);
    expect(p.errors).toEqual([]);
  }, 180_000);
});
