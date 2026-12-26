/** The stand-in cards of pictures not yet painted (T219; tools/scene/cards.json, cards.py): one list for the cards and for whoever paints them. */
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BOOKS } from "../../src/exercise/books/index.ts";
import { paintingsAt } from "../../src/exercise/lightbox.ts";

interface Cards { people: Record<string, string>; places: Record<string, string>; pictures: Record<string, { title: string; place: string; who: string[]; seen: string; size: string }> }
const cards = JSON.parse(readFileSync("tools/scene/cards.json", "utf8")) as Cards, there = new Set(readdirSync("tools/scene/public/stills"));

describe("the pictures of mission 2's opening", () => {
  it("are each in the list, with people and a place that are described, and each has its card or its painting", () => {
    for (const [name, p] of Object.entries(cards.pictures)) { expect(there.has(`${name}.webp`), name).toBe(true); expect(cards.places[p.place], name).toBeTruthy(); for (const w of p.who) expect(cards.people[w], `${name}: ${w}`).toBeTruthy(); }
  });
  it("are all that the three scenes show, and none that no scene shows", () => {
    const shown = new Set(["castle", "passengers", "council"].flatMap((b) => [BOOKS[b]!.opens, ...Object.values(BOOKS[b]!.gallery).flat(), ...Object.keys(BOOKS[b]!.moments).flatMap((m) => paintingsAt(BOOKS[b]!, m))]));
    expect([...shown].sort()).toEqual(Object.keys(cards.pictures).sort());
  });
});
