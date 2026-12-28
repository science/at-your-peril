/** The deck page's address, kept while he is on another page (docs/design/all-on-the-page.md, P4). */
import { expect, it } from "vitest";
import { deckAddress, inWords } from "../../src/present/place.ts";

it("the deck is come back to as it was opened, and may be asked for in words", () => {
  expect(deckAddress("")).toBe("/deck/");
  expect(deckAddress("?view=old")).toBe("/deck/?view=old");
  expect(deckAddress("?view=old", true)).toBe("/deck/?view=old&words");
  expect(deckAddress("?view=new&quality=low&words")).toBe("/deck/?view=new&quality=low");
  expect(inWords("?words")).toBe(true);
  expect(inWords(deckAddress("?view=old", true).slice("/deck/".length))).toBe(true);
  expect(inWords("?view=old")).toBe(false);
});
