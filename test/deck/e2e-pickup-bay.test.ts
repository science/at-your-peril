/**
 * The pickup in the pilot's bay played from the deck page alone (docs/design/the-pilots-channel.md, "The pickup in the same bay"): seed 1 on the 6th, by what
 * the page offers, to its last page. Skipped unless DECK_E2E=1.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { pickupBayLevel } from "../../src/cli/pickup-bay-level.ts";
import { RUN } from "./e2e-support.ts";
import { playOnPage, type Played } from "./e2e-play.ts";

describe.skipIf(!RUN)("the pickup in the pilot's bay, played from the page alone", () => {
  let p: Played;
  beforeAll(async () => { p = await playOnPage("pickup-bay", pickupBayLevel(1), 1); }, 120_000);
  afterAll(() => p?.close());
  /** What the officers ask on the way, the anchor among it, is answered yes: left unanswered, she drifts upon the sands while the boat is away. */
  const yes = async () => { if (!(await p.alerts()).some((a) => a.answers.includes("yes"))) return false; await p.press("yes"); return true; };

  it("his orders lie before him, with the tide after them, and the master offers to take her in", async () => {
    await p.page.waitForFunction(() => !(document.querySelector("#paper") as HTMLElement).hidden, undefined, { timeout: 30_000 });
    expect((await p.paper())!.text).toMatch(/You are not to take the Sloop in/);
    await p.shot("orders");
    await p.page.keyboard.press("Escape");
    expect(await p.slate()).toMatch(/Aim: Close the cove, darkened, by half past seven/);
    await p.say("darken ship");
    await p.until(/Shall I make for the cove\?/);
    await p.press("yes");
  }, 90_000);

  it("their light answered, and the boat sent for them", async () => {
    await p.until(/Three flashes/, 40, yes);
    await p.shot("light");
    await p.say("answer with one light");
    await p.say("send the boat for them");
    expect(p.all()).toMatch(/Take off the passengers from the cove, aye aye/);
  }, 240_000);

  it("all four aboard, and the last page", async () => {
    await p.until(/The passengers are aboard, sir, and the boat is back/, 40, yes);
    expect(p.s.clock.world.ships[0]!.ship.aground).toBeFalsy();
    expect(await p.say("stand out to sea")).toMatch(/The night is over/);
    await p.shot("end");
    expect((await p.paper())!.text).toMatch(/The four passengers are in your cabin/);
    expect((await p.paper())!.foot).toMatch(/Leave the level/);
    expect(p.errors).toEqual([]);
  }, 240_000);
});
