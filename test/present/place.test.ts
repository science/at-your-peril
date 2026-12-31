/** The deck page's address, kept while he is on another page (docs/design/all-on-the-page.md, P4). */
import { expect, it } from "vitest";
import { deckAddress, inWords, onSite } from "../../src/present/place.ts";

it("the deck is come back to as it was opened, and may be asked for in words", () => {
  expect(deckAddress("")).toBe("/deck/");
  expect(deckAddress("?view=old")).toBe("/deck/?view=old");
  expect(deckAddress("?view=old", true)).toBe("/deck/?view=old&words");
  expect(deckAddress("?view=new&quality=low&words")).toBe("/deck/?view=new&quality=low");
  expect(inWords("?words")).toBe(true);
  expect(inWords(deckAddress("?view=old", true).slice("/deck/".length))).toBe(true);
  expect(inWords("?view=old")).toBe(false);
});

it("an address of the game's is found wherever its pages are put: at the root of a host, or in a folder of one", () => {
  for (const page of ["/deck/", "/deck/index.html", "/scene/scene.html", "/scene/week.html"]) {
    expect(onSite("/scene/scene.html?career", page)).toBe("/scene/scene.html?career");
    expect(onSite("/scene/scene.html?career", `/at-your-peril${page}`)).toBe("/at-your-peril/scene/scene.html?career");
  }
  expect(onSite("/deck/?view=old", "/a/b/deck/")).toBe("/a/b/deck/?view=old");
  // A page that stands nowhere the game knows of: as if at the root.
  expect(onSite("/deck/", "/")).toBe("/deck/");
});
