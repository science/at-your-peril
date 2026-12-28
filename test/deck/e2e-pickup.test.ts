/**
 * The pickup on a roused coast played from the deck page alone (docs/design/all-on-the-page.md, P6; the-pickup-watched.md): seed 1 at the ordinary alarm,
 * two rounds on the path one behind another, the boat lying close on the sand while a lantern goes by, and all four brought off. Skipped unless DECK_E2E=1.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { pickupWatchedLevel } from "../../src/cli/pickup-watched-level.ts";
import { RUN } from "./e2e-support.ts";
import { playOnPage, type Played } from "./e2e-play.ts";

describe.skipIf(!RUN)("the pickup on a roused coast, played from the page alone", () => {
  let p: Played;
  beforeAll(async () => { p = await playOnPage("pickup-watched", pickupWatchedLevel(1), 1); }, 120_000);
  afterAll(() => p?.close());

  it("his orders lie before him, and he is told what the week has done to that coast", async () => {
    await p.page.waitForFunction(() => !(document.querySelector("#paper") as HTMLElement).hidden, undefined, { timeout: 30_000 });
    expect((await p.paper())!.text).toMatch(/take off the four persons you landed/);
    await p.shot("orders");
    await p.page.keyboard.press("Escape");
    expect(await p.slate()).toMatch(/Aim: Lie at your anchor, dark/);
    await p.until(/There's nothing to do till their light/);
    await p.press("call me");
    expect(p.all()).toMatch(/new tent on the cliff/);
  }, 60_000);

  it("their light answered and the boat sent, and the lantern on the path seen where the watch have it", async () => {
    await p.until(/Three flashes/);
    await p.lookAt(/light on the shore/i);
    await p.shot("light");
    await p.say("answer with one light");
    await p.say("send the boat for them");
    await p.until(/they'll be over the beach in/);
    expect((await p.alerts()).find((a) => a.kind === "choice")!.answers[0]).toBe("show one light");
    await p.lookAt(/lantern on the cliff/);
    await p.sees(/lantern on the cliff/);
    await p.shot("lantern");
  }, 120_000);

  it("her officer's flashes from the sand are seen as they are told", async () => {
    await p.until(/One flash from the beach/);
    await p.lookAt(/One flash from the beach/);
    await p.sees(/lantern on the cliff, going away/); // the first round, gone by; and the second, still to come
    await p.shot("on-the-sand");
    await p.until(/Two flashes from the beach/);
    await p.sees(/Two flashes from the beach/);
  }, 120_000);

  it("all four aboard, the way out by a button, and what came of it on the last page", async () => {
    await p.until(/The cutter's back/);
    expect(p.all()).toMatch(/the passengers taken off, all four/);
    expect(await p.press("stand out to sea")).toMatch(/The night is over/);
    await p.shot("end");
    expect((await p.paper())!.title).toMatch(/night is over/i);
    expect((await p.paper())!.text).toMatch(/There were two rounds on the path/);
    expect((await p.paper())!.foot).toMatch(/Leave the level/);
    expect(p.errors).toEqual([]);
  }, 120_000);
});
