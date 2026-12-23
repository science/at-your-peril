import { describe, expect, it } from "vitest";
import { hourOf, NOON, on } from "../../tools/slides/src/hours.ts";
import { figureGoes, heldKey, inShort, offers, onPaper, signature, winterAfter } from "../../tools/slides/src/matter.ts";
import { handFor } from "../../tools/slides/src/sheet.ts";
import { nameAt } from "../../tools/slides/src/naming.ts";

const CS = ["One way.", "Another way.", "(Leave it out.)"];

describe("a matter of the letter", () => {
  it("offers the clerk's wordings first, and his own after them by numbers of their own", () => {
    expect(offers(CS, ["Mine."]).map((o) => o.words)).toEqual([...CS, "Mine."]);
    expect(offers(CS, ["Mine."])[3]!.his).toBe(true);
  });
  it("offers nothing twice, and keeps the last of what he wrote", () => {
    expect(offers(CS, ["One  way. ", "a", "b", "a", "c", "d"], 2).slice(3).map((o) => o.words)).toEqual(["c", "d"]);
  });
  it("knows which of them is on the paper", () => {
    const os = offers(CS, ["Mine."]);
    expect([onPaper(os, "Another way."), onPaper(os, " Mine. "), onPaper(os, ""), onPaper(os, "Not there.")]).toEqual([1, 3, -1, -1]);
  });
  it("never puts a figure into a paragraph he has not opened, nor into one he has not begun", () => {
    expect(figureGoes({ open: false, text: "The Marie-Jeanne is taken also." })).toBe("wordings");
    expect(figureGoes({ open: true, text: " " })).toBe("wordings");
    expect(figureGoes({ open: true, text: "She had" })).toBe("paper");
  });
  it("shortens his own words at the end of one of them", () => {
    expect(inShort("Mine.")).toBe("Mine.");
    const s = inShort("We stood for her as soon as she could be made out, and lay by her till she struck", 40);
    expect(s.length).toBeLessThanOrEqual(40); expect(s).toMatch(/\w \.\.\.$/);
  });
});

describe("the signing", () => {
  it("keeps his name off the letter until he signs it", () => {
    const s = signature([{ kind: "salute", words: "Sir," }, { kind: "body", words: "I have." }, { kind: "close", words: "I am." }, { kind: "sign", words: "James Darrow" }]);
    expect(s.letter.map((p) => p.kind)).toEqual(["salute", "body", "close"]);
    expect(s.name).toBe("James Darrow");
  });
});

describe("the afternoon going down", () => {
  it("goes a little with every answer, from the first to the last, and never back", () => {
    const at = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => hourOf({ hour: n > 2 ? "dusk" : n > 1 ? "evening" : "day" }, n).sky);
    expect(at[0]).toBe(0); expect(at.at(-1)).toBe(1);
    for (let i = 1; i < 6; i++) { expect(at[i]!).toBeGreaterThan(at[i - 1]!); expect(at[i]! - at[i - 1]!).toBeLessThan(0.35); }
  });
  it("has the candle lit when the words have it lit, and not before", () => {
    expect(hourOf({ hour: "evening" }, 2).candle).toBe(0);
    expect(hourOf({ hour: "evening" }, 2, true).candle).toBe(1);
    expect(hourOf({ hour: "dusk" }, 3)).toMatchObject({ candle: 1, lamps: 1 });
  });
  it("brings the lamps out after the candle", () => {
    let now = { ...NOON, sky: 0.45 }, candle = 0, lamps = 0;
    for (let t = 0; t < 60; t += 0.1) { now = on(now, { sky: 0.74, candle: 1, lamps: 1 }, 0.1); if (!candle && now.candle > 0.5) candle = t; if (!lamps && now.lamps > 0.5) lamps = t; }
    expect(candle).toBeLessThan(2); expect(lamps).toBeGreaterThan(candle + 3);
    expect(now).toEqual({ sky: 0.74, candle: 1, lamps: 1 });
  });
});

describe("the name of a thing", () => {
  const words = { x: 100, y: 500, w: 1080, h: 200 }, size = { w: 120, h: 30 };
  const off = (a: { x: number; y: number; w: number; h: number }, b: typeof a) => a.x >= b.x + b.w || b.x >= a.x + a.w || a.y >= b.y + b.h || b.y >= a.y + a.h;
  it("is beside it, in the window, and clear of the words, wherever it lies", () => {
    for (let x = 0; x < 1200; x += 60) for (let y = 0; y < 440; y += 40) for (const [w, h] of [[40, 40], [200, 60], [600, 300]] as const) {
      const t = { x, y, w: Math.min(w, 1280 - x), h: Math.min(h, 495 - y) }, n = nameAt(t, size, 1280, 720, words);
      expect(n.x >= 0 && n.y >= 0 && n.x + n.w <= 1280 && n.y + n.h <= 720).toBe(true);
      expect(off(n, t), JSON.stringify(t)).toBe(true); expect(off(n, words), JSON.stringify(t)).toBe(true);
    }
  });
});

describe("the name of a thing among others", () => {
  it("is not laid over what lies under it, if there is room at its side", () => {
    const shot = { x: 300, y: 300, w: 60, h: 60 }, list = { x: 260, y: 340, w: 150, h: 120 }, words = { x: 100, y: 500, w: 1080, h: 200 }, dish = { x: 250, y: 200, w: 120, h: 96 };
    const n = nameAt(shot, { w: 100, h: 30 }, 1280, 720, words, [list, dish]);
    expect(n.x >= 360 || n.x + 100 <= 300).toBe(true);
  });
});

describe("the size of his hand", () => {
  const ABOVE = [{ kind: "head" as const, words: "His Majesty's Sloop Pelican, off Ushant, April 1796." }, { kind: "salute" as const, words: "Sir," }, { kind: "body" as const, words: "I have the honour to acquaint you that at daybreak this morning, the fog breaking, His Majesty's sloop under my command fell in with a French convoy scattered by the late gale." }];
  const BELOW = [{ kind: "close" as const, words: "I have the honour to be, Sir, your most obedient humble servant," }], RATIO = 1.01;
  const long = (n: number) => "and she would not strike though we lay so near her that the wads came aboard ".repeat(99).slice(0, n);
  const full = handFor(ABOVE, "We took her.", BELOW, 5, RATIO)!;
  it("is his own size, and stays so, while there is room for this passage and for those to come", () => {
    expect(handFor(ABOVE, long(300), BELOW, 5, RATIO)).toBe(full);
  });
  it("comes down once, far enough, for a long passage, and never goes up again", () => {
    const less = handFor(ABOVE, long(1200), BELOW, 5, RATIO)!;
    expect(less).toBeLessThan(full);
    expect(less).toBeGreaterThanOrEqual(0.7 * full - 1e-9);
    expect(handFor(ABOVE, "We took her.", BELOW, 5, RATIO, less)).toBe(less);
  });
  it("is nothing when there is no room even so, and then only as small as it must be if he will have it stand", () => {
    const much = [...ABOVE, ...[1, 2, 3].map(() => ({ kind: "body" as const, words: long(1200) }))];
    expect(handFor(much, long(1200), BELOW, 2, RATIO)).toBeNull();
    expect(handFor(much, long(1200), BELOW, 2, RATIO, full, true)).toBeGreaterThan(0.3 * full);
  });
});

describe("what he types before the paper is open", () => {
  const type = (s: string, since = 100) => [...s].reduce((h, k) => heldKey(h, k, since) ?? h, "");
  it("is held, with its spaces and figures", () => { expect(type("We had 3 men hurt.")).toBe("We had 3 men hurt."); });
  it("never begins with a figure or a space, which have other work to do", () => { expect([heldKey("", "3", 100), heldKey("", " ", 100), heldKey("", "Enter", 100)]).toEqual([null, null, null]); });
  it("leaves a figure struck some while after to choose", () => { expect(heldKey("x", "2", 2000)).toBeNull(); });
  it("loses its last letter by Backspace, and starts again after a long while", () => { expect([heldKey("Wea", "Backspace", 100), heldKey("x", "W", 9000)]).toEqual(["We", "W"]); });
});

describe("the winter after", () => {
  const here = "http://10.0.0.4:5183/?day=costly&then=rooms";
  it("goes to the rooms on the same machine, with the letter's word", () => expect(winterAfter("rooms", "leftout", here)).toBe("http://10.0.0.4:5190/?look=mix&talk=leftout&from=letter"));
  it("puts the word on the end of any other address", () => expect(winterAfter("/?talk=", "named", here)).toBe("http://10.0.0.4:5183/?talk=named&from=letter"));
  it("goes nowhere without an address, or a word, or to what is not a page", () => {
    expect([winterAfter(null, "named", here), winterAfter("rooms", undefined, here), winterAfter("javascript:alert(1)//", "named", here)]).toEqual([null, null, null]);
  });
});
