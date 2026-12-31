/**
 * The brig boarded from the deck page alone (docs/design/boarding-while-fighting.md, B1), four ways: at once upon a standing crew; after grape; by both ends, the second party over
 * her forecastle; and called back too late. How each ends is the fight's: what is held here is that each can be played so from the page, and is told to its end. Skipped unless DECK_E2E=1.
 */
import { afterEach, describe, expect, it } from "vitest";
import { boardersLevel } from "../../src/cli/boarders-level.ts";
import { RUN, type DeckHandle } from "./e2e-support.ts";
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
  /** He keeps her fast, and shifts the grape when he is told that nobody is where it goes. */
  const keepFast = async () => {
    const b = (await p.alerts()).flatMap((a) => a.answers), said = ["keep her fast", "clear her waist with grape"].find((x) => b.includes(x) && (x === "keep her fast" || b.length === 1));
    if (!said) return false;
    await p.press(said); return true;
  };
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

  // B9: what is told is also seen. The men are the frame's (melee.test.ts holds where each stands); here, that the page has them.
  it("with the people of both ships seen at it", async () => {
    await begin(1);
    type Men = NonNullable<ReturnType<DeckHandle["fray"]>>;
    const seen = async (ok: (m: Men) => boolean, what: string): Promise<Men> => { for (let k = 0; k < 40; k++) { const m = await p.page.evaluate(() => (window as unknown as { __deck: DeckHandle }).__deck.fray()); if (m && ok(m)) return m; await p.page.waitForTimeout(500); } throw new Error(`never seen: ${what}`); };
    const first = await seen((m) => m.hers.length > 40 && m.ours.length > 80, "the people of both ships");
    expect(first.ours.every((x) => x.side === "ours")).toBe(true); expect(first.hers.every((x) => x.side === "hers")).toBe(true);
    // The two lashings that hold her: four turns each, and more than one piece to a turn.
    expect(await p.page.evaluate(() => (window as unknown as { __deck: DeckHandle }).__deck.tackle())).toBeGreaterThan(40);
    await p.press("stand by to board");
    await p.until(/in the waist, sir/, 10, keepFast);
    await p.press("boarders away");
    await p.until(/over her rail/);
    await p.say("wait 1");
    await seen((m) => m.hers.some((x) => x.side === "ours"), "one of ours on her deck");
    await seen((m) => [...m.ours, ...m.hers].some((x) => x.act === "fallen"), "a man down");
    await p.shot("seen");
    expect(p.errors).toEqual([]);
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

  // B5: the marines in the tops, and her officers looked for, before anybody goes over.
  it("with the marines in the tops", async () => {
    await begin(2);
    await p.say("marines into the tops");
    await p.say("clear her quarterdeck with grape");
    await p.say("stand by to board");
    await p.say("boarders lie down");
    await p.say("fire at her officers");
    // The first grape may have cleared the place before the marines are up, and that is not said twice.
    const thinned = /hardly a man standing there|dozen down|their captain/, said = await p.until(/marines are in the tops/, 10, keepFast);
    await p.lookAt(/Hermine/);
    await p.shot("tops");
    if (!thinned.test(said)) await p.until(thinned, 20, keepFast);
    await p.say("boarders away");
    await p.until(/over her rail/, 10, keepFast);
    await end("tops");
  }, 400_000);

  // After a beaten rush: the two roads ("After a beaten rush" in the plan).
  // Not every beaten rush leaves a second to be made: with nobody aboard her she may strike to the guns while they are being made up again (as at seed 1).
  it("thrown back, rallied, and over again", async () => {
    await begin(8);
    await p.press("stand by to board");
    await p.until(/in the waist, sir/, 10, keepFast);
    await p.press("boarders away");
    await p.until(/are back aboard, sir/, 20, keepFast);
    await p.press("rally the boarders");
    await p.say("clear her quarterdeck with grape");
    await p.say("boarders lie down");
    await p.until(/together in the waist, sir/, 10, keepFast);
    await p.say("boarders away");
    await p.shot("rallied");
    await end("rallied");
  }, 400_000);

  it("thrown back, cut clear, and fought with the guns", async () => {
    await begin(3);
    await p.press("stand by to board");
    await p.until(/in the waist, sir/, 10, keepFast);
    await p.press("boarders away");
    await p.until(/are back aboard, sir/, 20, keepFast);
    if (/lying hurt|stay there/.test(await p.say("cut her clear"))) await p.say("cut her clear");
    await p.until(/the guns bear/, 20);
    await p.press("fire at the Hermine as they bear");
    await p.say("yes");
    await p.until(/fired|firing|opened fire/i, 10);
    await p.shot("at-the-guns");
    await p.until(/The level is over/, 120, async () => { const b = (await p.alerts()).flatMap((a) => a.answers); if (!b.includes("yes")) return false; await p.press("yes"); return true; });
    await p.shot("at-the-guns-end");
    expect(p.errors).toEqual([]);
  }, 600_000);
});

describe.skipIf(!RUN)("a brig that boards us, played from the page alone", () => {
  let p: Played;
  afterEach(() => p?.close());
  const begin = async (seed: number) => {
    p = await playOnPage("boarders-repel", boardersLevel(seed, { repel: true }), seed);
    await p.page.waitForFunction(() => !(document.querySelector("#paper") as HTMLElement).hidden, undefined, { timeout: 30_000 });
    await p.page.keyboard.press("Escape");
    await p.until(/She means to board/, 2);
  };
  /** The first answer the officers offer that begins so; false when there is none. */
  const press = async (...starts: string[]) => { const b = (await p.alerts()).flatMap((a) => a.answers), one = starts.map((s) => b.find((x) => x.startsWith(s))).find(Boolean); if (!one) return false; await p.press(one); return true; };
  const help = () => press("second party to the", "marines to the", "first party to the");
  const end = async (name: string, step: () => Promise<boolean>) => {
    await p.until(/The level is over/, 90, step);
    await p.shot(`${name}-end`);
    expect((await p.paper())!.text).toMatch(/killed/);
    expect(p.errors).toEqual([]);
  };

  it("met standing at the rail", async () => {
    await begin(8);
    await p.shot("repel-coming");
    await p.press("repel boarders");
    await p.until(/She's into us/, 10);
    await p.shot("repel-touches");
    await end("repel-standing", help);
  }, 400_000);

  it("met lying down, with grape held for her, and let go", async () => {
    await begin(2);
    await p.press("repel boarders");
    await p.say("load with grape and hold it");
    await p.say("boarders lie down");
    await p.until(/She's into us/, 10);
    await end("repel-grape", () => press("second party to the", "marines to the", "first party to the", "cut her clear"));
  }, 400_000);

  it("met where they gather, and followed back", async () => {
    await begin(5);
    await p.until(/thick|crowd in her waist|make out where/, 5);
    await p.press("first party to the waist");
    await p.say("second party to the quarterdeck");
    await p.say("clear her forecastle with grape");
    await p.say("boarders lie down");
    await p.until(/She's into us/, 10);
    await end("repel-followed", () => press("second party to the", "marines to the", "first party to the", "boarders away", "keep her fast"));
  }, 400_000);

  // A captain whose people have suffered enough at the guns may lie alongside, never come, and cut himself clear (as at seed 6).
  it("nothing done until they are aboard", async () => {
    await begin(4);
    await p.until(/They're coming/, 10);
    await p.shot("repel-late");
    await end("repel-late", help);
  }, 400_000);
});
