/**
 * A night of lanterns on the cliff path played from the deck page alone (docs/design/all-on-the-page.md, P6; the-cliff-path.md): seed 3, three lanterns that
 * come quickly and go out four cables from the beach as the boat takes the sand; she is called off. Skipped unless DECK_E2E=1 (./scripts/test.sh deck).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cliffLevel } from "../../src/cli/cliff-level.ts";
import { RUN } from "./e2e-support.ts";
import { playOnPage, type Played } from "./e2e-play.ts";

describe.skipIf(!RUN)("lanterns on the cliff path, played from the page alone", () => {
  let p: Played;
  beforeAll(async () => { p = await playOnPage("cliff-path", cliffLevel(3), 3); }, 120_000);
  afterAll(() => p?.close());

  it("his orders lie before him, and his aim is on the slate", async () => {
    await p.page.waitForFunction(() => !(document.querySelector("#paper") as HTMLElement).hidden, undefined, { timeout: 30_000 });
    expect((await p.paper())!.text).toMatch(/A path runs along the top of the cliff.*at your peril/);
    await p.shot("orders");
    await p.page.keyboard.press("Escape");
    expect(await p.paper()).toBeNull();
    expect(await p.slate()).toMatch(/Aim: Lie off the cove, darkened/);
  }, 60_000);

  it("the light answered, the boat sent, and the lanterns seen on the picture", async () => {
    await p.until(/There's nothing to do till their light/);
    expect(await p.press("call me")).toMatch(/A light on the shore/);
    await p.shot("light");
    await p.say("answer with one light"); await p.say("land the passengers at the cove");
    await p.until(/Three lanterns together on the cliff/);
    await p.lookAt(/^Three lanterns on the cliff/);
    await p.sees(/Three lanterns on the cliff/); // in the picture before him, and not at its edge
    await p.shot("lanterns");
    await p.glass(true); await p.shot("lanterns-in-the-glass"); await p.glass(false);
  }, 120_000);

  it("what may be done is laid before him with a button for each, and she is called off by one", async () => {
    await p.until(/The light on the cliff has gone out/);
    await p.shot("dark");
    const choice = (await p.alerts()).find((a) => a.kind === "choice")!;
    expect(choice.answers).toEqual(["show one light", "draw them off", "leave her to it"]);
    await p.press("show one light");
    await p.until(/The cutter's back/);
    await p.shot("back");
  }, 180_000);

  it("the night over, the way out of it under Alerts, and its end read on the paper", async () => {
    // How many were out of her when she was called off goes by the sea that night, and moves with any change to it: nobody, or some and the rest brought back.
    expect(p.all()).toMatch(/Nobody was landed: he has brought them all back|(?:One|Two|Three) of them (?:is|are) ashore, sir, and (?:one|two|three) still with us/);
    if (/Nobody was landed/.test(p.all())) { await p.until(/I'd give it up/); expect(await p.press("come back tomorrow")).toMatch(/The night is over/); }
    else { await p.until(/Shall we stand out to sea\?/); await p.say("stand out to sea"); if (!/The night is over/.test(p.all())) await p.until(/The night is over/); }
    await p.shot("end");
    expect((await p.paper())!.title).toMatch(/night is over/i);
    expect((await p.paper())!.foot).toMatch(/Leave the level/);
    expect(p.errors).toEqual([]);
  }, 180_000);
});
