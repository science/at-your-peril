/**
 * The three French vessels of called on deck met from the deck page alone (docs/design/all-on-the-page.md, P6; called-on-deck.md): seed 2, drawn off by the
 * master's counsel, turned upon when one can be had, fought, and let go when they run for their guns. All but two of his orders are buttons. Skipped unless DECK_E2E=1.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { calledOnDeckLevel } from "../../src/cli/called-on-deck-level.ts";
import { RUN } from "./e2e-support.ts";
import { playOnPage, type Played } from "./e2e-play.ts";

describe.skipIf(!RUN)("called on deck, played from the page alone", () => {
  let p: Played;
  beforeAll(async () => { p = await playOnPage("called-on-deck", calledOnDeckLevel(2), 2); }, 120_000);
  afterAll(() => p?.close());
  /** What an officer asks is answered yes, and she is fought when she bears. */
  const fought = async (): Promise<boolean> => {
    const open = await p.alerts(), asked = open.find((a) => a.kind === "question");
    if (asked) { await p.press(asked.answers[0]!); return true; }
    const fire = open.flatMap((a) => a.answers).find((a) => /^fire at .* as they bear$/.test(a));
    if (fire) { await p.press(fire); return true; }
    return false;
  };

  it("his orders lie before him, and two plans with a button for each", async () => {
    await p.page.waitForFunction(() => !(document.querySelector("#paper") as HTMLElement).hidden, undefined, { timeout: 30_000 });
    await p.shot("orders");
    await p.page.keyboard.press("Escape");
    expect(await p.slate()).toMatch(/Aim: Fight them, draw them off/);
    await p.until(/With respect to Mr Penhallow/);
    await p.sees(/Sentinelle/);
    await p.shot("they-come");
    await p.press("steer north-northeast, then set topsails");
  }, 120_000);

  it("they follow, and he turns on them when he is told that one can be had", async () => {
    await p.until(/They've made sail after us/);
    await p.press("look like a slack ship");
    await p.until(/before (she|they) could get under/);
    await p.shot("could-be-had");
    await p.press("make for the Sentinelle");
    await p.say("beat to quarters");
    await p.until(/Our guns are not run out/, 20, fought);
    await fought();
    await p.shot("they-bear");
  }, 180_000);

  it("the day fought out, and its end read on the paper", async () => {
    // How the day goes is the game's: some of them draw off, or have had enough, or run ashore, or the last is driven in.
    await p.until(/They're drawing off, sir|They've had enough, sir|are breaking off, sir|is hard aground, sir|That's the last of them in, sir/, 60, fought);
    await p.say("stand out to sea");
    await p.until(/The level is over/, 30, fought);
    await p.shot("end");
    expect((await p.paper())!.title).toMatch(/day is over/i);
    expect((await p.paper())!.text).toMatch(/night of the sixth/);
    expect((await p.paper())!.foot).toMatch(/Leave the level/);
    expect(p.errors).toEqual([]);
  }, 240_000);
});
