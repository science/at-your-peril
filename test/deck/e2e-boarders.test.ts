/**
 * The brig boarded from the deck page alone (docs/design/boarding-while-fighting.md, B1), four ways: at once upon a standing crew; after grape; by both ends, the second party over
 * her forecastle; and called back too late. How each ends is the fight's: what is held here is that each can be played so from the page, and is told to its end. Skipped unless DECK_E2E=1.
 */
import { afterEach, describe, expect, it } from "vitest";
import { boardersLevel } from "../../src/cli/boarders-level.ts";
import { RUN } from "./e2e-support.ts";
import { playOnPage, type Played } from "./e2e-play.ts";

describe.skipIf(!RUN)("a brig boarded, played from the page alone", () => {
  let p: Played;
  afterEach(() => p?.close());
  const begin = async (seed: number) => {
    p = await playOnPage("boarders", boardersLevel(seed), seed);
    await p.page.waitForFunction(() => !(document.querySelector("#paper") as HTMLElement).hidden, undefined, { timeout: 30_000 });
    await p.page.keyboard.press("Escape");
    await p.until(/She's fast, sir/, 2);
  };
  /** What keeps the ships together is always seen to; nothing else is done but wait. */
  const keepFast = async () => { const b = (await p.alerts()).flatMap((a) => a.answers); if (!b.includes("keep her fast")) return false; await p.press("keep her fast"); return true; };
  const end = async (name: string) => {
    await p.until(/The level is over/, 90, keepFast);
    await p.shot(`${name}-end`);
    expect((await p.paper())!.text).toMatch(/killed/);
    expect(p.errors).toEqual([]);
  };

  it("at once, on a crew that stands", async () => {
    await begin(1);
    await p.lookAt(/Hermine/);
    await p.shot("fast");
    await p.press("stand by to board");
    await p.until(/in the waist, sir/, 10, keepFast);
    await p.press("boarders away");
    await p.until(/over her rail/);
    await p.shot("at-once");
    await end("at-once");
  }, 400_000);

  it("after grape", async () => {
    await begin(3);
    await p.press("clear her quarterdeck with grape");
    await p.say("marines, fire at her quarterdeck");
    await p.until(/hardly a man standing there|dozen down/, 20, keepFast);
    await p.say("stand by to board");
    await p.say("boarders lie down");
    await p.until(/in the waist, sir/, 10, keepFast);
    await p.say("boarders away");
    await p.until(/over her rail/, 10, keepFast);
    await p.shot("after-grape");
    await end("after-grape");
  }, 400_000);

  it("by both ends, with a second party", async () => {
    await begin(4);
    await p.press("clear her quarterdeck with grape");
    await p.say("stand by to board");
    await p.say("call the second party");
    await p.say("boarders lie down");
    await p.until(/hardly a man standing there|dozen down/, 20, keepFast);
    await p.say("boarders away");
    await p.say("take her forecastle with the second party");
    await p.until(/out along the bowsprit/, 10, keepFast);
    await p.shot("both-ends");
    await end("both-ends");
  }, 400_000);

  it("called back too late", async () => {
    await begin(2);
    await p.press("stand by to board");
    await p.until(/in the waist, sir/, 10, keepFast);
    await p.say("boarders away");
    await p.until(/over her rail/, 10, keepFast);
    await p.until(/giving|breaking|down, sir|leaving their guns/, 10);
    await p.say("recall the boarders");
    await p.until(/back aboard/, 20);
    await p.shot("called-back");
    await end("called-back");
  }, 400_000);
});
