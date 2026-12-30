/** In what order the pages are told a thing and sent on (src/cli/tell-pages.ts): the deck's page, sent to the chart before the morning's words had come to it, left without them (seen in the play of mission 2 on the pages alone, 2026-12-29). */
import { describe, expect, it } from "vitest";
import { tellPages, type Pages } from "../../src/cli/tell-pages.ts";
import { CHART, DECK } from "../../src/present/place.ts";

const heard = () => { const got: string[] = []; const pages: Pages = { place: (to, read) => { got.push(`go ${to}${read ? " after reading" : ""}`); }, log: (lines) => { got.push(`say ${lines.join("/")}`); } }; return { got, pages }; };

describe("telling the pages between levels", () => {
  it("a page that is to go elsewhere at once has the words first", () => { const { got, pages } = heard(); tellPages(pages, CHART, undefined, () => pages.log(["Good morning, sir."])); expect(got).toEqual(["say Good morning, sir.", `go ${CHART}`]); });
  it("with something to read before it goes, that is laid first and the words come under it", () => { const { got, pages } = heard(); tellPages(pages, CHART, { title: "The night", lines: ["Over."] }, () => pages.log(["Morning."])); expect(got).toEqual([`go ${CHART} after reading`, "say Morning."]); });
  it("sent to the deck, the page is there before the words are laid on it", () => { const { got, pages } = heard(); tellPages(pages, DECK, undefined, () => pages.log(["The levels."])); expect(got).toEqual([`go ${DECK}`, "say The levels."]); });
});
