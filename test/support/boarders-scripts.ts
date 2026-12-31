/**
 * Fights of `npm start boarders` as a captain plays them: his orders, and the words he waits for before the next. One source for two readers: test/deck/e2e-boarders.test.ts plays them
 * from the deck page in a browser, which staging never does, and test/cli/boarders-played.test.ts on the session alone, which it does. So a landing that changes how a fight goes is
 * told of it at once. Each is on a seed at which the thing it is about happens; when a fight is changed on purpose and it no longer does, find another seed.
 */
export interface Captain {
  /** A line typed. */
  say(line: string): Promise<string>;
  /** An answer laid before him under Alerts, taken; it is a fault if it is not there. */
  press(answer: string): Promise<string>;
  /** All the answers laid before him now. */
  answers(): Promise<string[]>;
  /** On by "next" until these words are said, at most so many times; `meanwhile` sees to what is asked on the way, and gives true when it has. It is a fault if they are not said. */
  until(words: RegExp, most?: number, meanwhile?: () => Promise<boolean>): Promise<string>;
  /** A moment worth a picture, where there is a page; `toward`: he looks that way first. */
  moment(name: string, toward?: RegExp): Promise<void>;
}
export interface Script { it: string; seed: number; repel?: true; play(c: Captain): Promise<void> }

const OVER = /The level is over/;
/** He keeps her fast, and shifts the grape when he is told that nobody is where it goes. */
export const keepFast = (c: Pick<Captain, "answers" | "press">) => async (): Promise<boolean> => {
  const b = await c.answers(), said = ["keep her fast", "clear her waist with grape"].find((x) => b.includes(x) && (x === "keep her fast" || b.length === 1));
  if (!said) return false;
  await c.press(said); return true;
};
/** The first answer laid before him that begins so, taken; false when there is none. */
export const takes = (c: Pick<Captain, "answers" | "press">, ...starts: string[]) => async (): Promise<boolean> => {
  const b = await c.answers(), one = starts.map((s) => b.find((x) => x.startsWith(s))).find(Boolean);
  if (!one) return false;
  await c.press(one); return true;
};

/** B5: the marines in the tops, and her officers looked for, before anybody goes over. */
export const TOPS: Script = {
  it: "with the marines in the tops", seed: 2,
  async play(c) {
    const keep = keepFast(c), thinned = /hardly a man standing there|dozen down|their captain/;
    await c.until(/She's fast, sir/, 2);
    for (const line of ["marines into the tops", "clear her quarterdeck with grape", "stand by to board", "boarders lie down", "fire at her officers"]) await c.say(line);
    // The first grape may have cleared the place before the marines are up, and that is not said twice.
    const said = await c.until(/marines are in the tops/, 10, keep);
    await c.moment("tops", /Hermine/);
    if (!thinned.test(said)) await c.until(thinned, 20, keep);
    await c.say("boarders away");
    await c.until(/over her rail/, 10, keep);
    await c.until(OVER, 90, keep);
  },
};

/** After a beaten rush ("After a beaten rush" in the plan). Not every one leaves a second to be made: with nobody aboard her she may strike to the guns meanwhile, as at seed 1. */
export const RALLIED: Script = {
  it: "thrown back, rallied, and over again", seed: 8,
  async play(c) {
    const keep = keepFast(c);
    await c.until(/She's fast, sir/, 2);
    await c.press("stand by to board");
    await c.until(/in the waist, sir/, 10, keep);
    await c.press("boarders away");
    await c.until(/are back aboard, sir/, 20, keep);
    await c.press("rally the boarders");
    await c.say("clear her quarterdeck with grape");
    await c.say("boarders lie down");
    await c.until(/together in the waist, sir/, 10, keep);
    await c.say("boarders away");
    await c.moment("rallied");
    await c.until(OVER, 90, keep);
  },
};

/** She boards us, and nothing is done till she has. A captain whose people have suffered enough at the guns may never come, and cut himself clear, as at seed 6. */
export const LATE: Script = {
  it: "nothing done until they are aboard", seed: 4, repel: true,
  async play(c) {
    await c.until(/She means to board/, 2);
    await c.until(/They're coming/, 10);
    await c.moment("repel-late");
    await c.until(OVER, 90, takes(c, "second party to the", "marines to the", "first party to the"));
  },
};
export const SCRIPTS: readonly Script[] = [TOPS, RALLIED, LATE];
