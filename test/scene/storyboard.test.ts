/** A scene's storyboard, drawn from its book (tools/scene/storyboard.ts; T219). */
import { describe, expect, it } from "vitest";
import { BOOKS } from "../../src/exercise/books/index.ts";
import { bookNamed } from "../../src/exercise/council-trials.ts";
import { effectWords, inOrder, storyboard, whenWords, type Pictures } from "../../tools/scene/storyboard.ts";

const pics: Pictures = { cards: { "castle-room": { title: "The room at the top", who: ["dauvergne"], seen: "The whole room from the door." } }, people: { dauvergne: "Captain Philippe d'Auvergne, 42" }, painted: (n) => (n === "dauvergne-cool" ? "data:image/webp;base64,AAAA" : null) };
const bare = (s: string) => s.replace(/&amp;/g, "&").replace(/[\u201c\u201d]/g, "\"").replace(/\u2019/g, "'");

describe("a storyboard", () => {
  it("has every moment of any book there is, everything told and answered in it, and nothing from anywhere else", () => {
    for (const b of Object.values(BOOKS)) {
      const html = bare(storyboard(b, pics)), has = (words: string) => expect(html, `${b.id}: ${words.slice(0, 60)}`).toContain(words.replace(/\{(\w+)\}/g, (all, n: string) => b.names[n] ?? all));
      for (const [id, m] of Object.entries(b.moments)) { expect(html).toContain(`id="${id}"`); for (const l of m.lines) has(l.words); for (const s of m.says ?? []) { has(s.words); for (const l of b.acts[s.act]!.answers) has(l.words); } for (const x of m.own?.means ?? []) for (const l of b.acts[x.act]!.answers) has(l.words); }
      expect(html).not.toMatch(/undefined|\[object|https?:|\{(ship|captain|ashby|master)\}/); expect([...inOrder(b)].sort()).toEqual(Object.keys(b.moments).sort());
    }
  });
  it("shows the painting where there is one, and what is to be seen where there is not", () => { const html = storyboard(BOOKS.castle!, pics); expect(html.split("data:image/webp;base64,AAAA")).toHaveLength(2); expect(html).toContain("role=\"img\" aria-label=\"dauvergne-cool\""); expect(html).toContain("The whole room from the door."); expect(html).toContain("In it: Captain Philippe d\u2019Auvergne."); });
  it("says what a thing does, and when it may be said, in words", () => {
    expect(effectWords({ regard: "dauvergne", by: -1 })).toBe("Captain d'Auvergne thinks worse of him (-1)"); expect(effectWords({ service: { hour: "middle-watch" } })).toBe("For the service: hour, middle watch"); expect(effectWords({ spent: 21 })).toBe("He is 21 pounds the poorer");
    expect(whenWords(BOOKS.castle!, { fact: "word", is: ["half", "prizes"] })).toBe("with one of them let go, or with a name for prizes"); expect(whenWords(BOOKS.passengers!, { count: "corlay", least: 1 })).toMatch(/^once he has said \u201cYou have been in and out/);
    expect(whenWords(BOOKS.castle!, { count: "asked", most: 0 })).toBe("with \u201casked\u201d at 0"); expect(bare(storyboard(BOOKS.castle!, pics))).toMatch(/And if the gold should be lost, sir\?<\/p><p class="when">Once only/);
  });
});

describe("the boats, which are made for the night", () => {
  it("are drawn from their book, each night by its name", () => {
    for (const m of ["road", "sand", "corvette"]) { const b = bookNamed("cutting-out", { morning: m })!, sheet = bare(storyboard(b, pics)); expect(sheet).toMatch(/Sir Sidney Smith/); expect(sheet).not.toMatch(/undefined|\[object/); expect([...inOrder(b)].sort()).toEqual(Object.keys(b.moments).sort()); }
    expect(bookNamed("cutting-out", { morning: "sand" })!.title).toBe("The boats at Le L\u00e9gu\u00e9"); expect(Object.keys(bookNamed("cutting-out", { morning: "corvette" })!.moments)).toContain("guarded");
  });
  it("and so is a battery, each by its name", () => {
    for (const m of ["brehat", "sands", "castle", "houses"]) { const b = bookNamed("battery", { morning: m })!, sheet = bare(storyboard(b, pics)); expect(sheet).toMatch(m === "castle" ? /drawbridge/ : /fifty to|Fifty to/); expect(sheet).not.toMatch(/undefined|\[object/); expect([...inOrder(b)].sort()).toEqual(Object.keys(b.moments).sort()); }
    expect(bookNamed("battery", { morning: "castle" })!.title).toBe("The guns of Fort-la-Latte");
  });
});

describe("the officers' council, which is made each morning", () => {
  it("is drawn from its book like the rest, with what he has said in place of the numbers it goes by", () => {
    const b = bookNamed("breakfast", { morning: "wounded" })!, sheet = bare(storyboard(b, pics)); expect(sheet).toMatch(/after "What of Br\u00e9hat\?"/); expect(sheet).not.toMatch(/with "to" at/); expect(sheet).toMatch(/Or in his own words/);
  });
});
