/** Which picture is up while a scene from a book is told (the user, 2026-12-31: at the supper, asked of the old gentleman, the nephew was shown, and asked of the nephew, the old gentleman). */
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { passengers } from "../../src/exercise/books/passengers.ts";
import { council } from "../../src/exercise/books/council.ts";
import { begin, frameOf, paintingsAt, play, say, type Play } from "../../src/exercise/lightbox.ts";
import { isCard, opening, picks } from "../../tools/scene/src/lightbox/pictures.ts";
import { BOOKS } from "../../src/exercise/books/index.ts";

/** Whether a picture is a stand-in card: 1600 by 900, which no painting is. */
function cardSized(path: string): boolean {
  const b = readFileSync(path), kind = b.toString("latin1", 12, 16);
  const [w, h] = kind === "VP8X" ? [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)] : kind === "VP8 " ? [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff] : [(b.readUInt32LE(21) & 0x3fff) + 1, ((b.readUInt32LE(21) >> 14) & 0x3fff) + 1];
  return isCard(w!, h!);
}
/** What is told from here, with the picture that is up for each thing of it, as the page has it. */
function told(p: Play, had: string[]): string[] {
  const f = frameOf(p), asked = p.waits ? p.at : p.said.at(-1)?.moment ?? p.at, up = picks(f, { same: asked === p.at, begun: p.said.length > 0, here: paintingsAt(p.book, p.at) }), out: string[] = [];
  for (const u of [...(f.answer ? [up.answer] : []), ...up.lines]) { const name = u(had); if (name && name !== had.at(-1)) had.push(name); out.push(had.at(-1)!); }
  return out;
}
const PEOPLE = [["Are you known", "supper-count"], ["You have been a soldier", "supper-armand"], ["Had you a parish", "supper-abbe"], ["in and out of boats", "supper-corlay"]] as const;
const orders = <T>(all: readonly T[]): T[][] => (all.length < 2 ? [[...all]] : all.flatMap((x, i) => orders(all.filter((_, k) => k !== i)).map((r) => [x, ...r])));

describe("the picture that is up in a scene", () => {
  it("is of whoever is asked, from his answer till another is asked, in whatever order they are", () => {
    for (const order of orders(PEOPLE)) {
      const had = [passengers.opens], said: number[] = []; told(begin(passengers, {}), had); said.push(1); told(play(begin(passengers, {}), said), had);
      for (const [words, face] of order) {
        const f = frameOf(play(begin(passengers, {}), said)), n = f.says.findIndex((s) => s.words.includes(words)) + 1; expect(n, words).toBeGreaterThan(0); said.push(n);
        const seen = told(play(begin(passengers, {}), said), had); expect(seen.length, words).toBeGreaterThan(1); expect(new Set(seen), `${words} (${order.map((o) => o[1]).join(", ")})`).toEqual(new Set([face]));
      }
    }
  });
  it("is of the next moment when that has begun", () => {
    const had = [passengers.opens], said = [1]; told(begin(passengers, {}), had); expect(told(play(begin(passengers, {}), said), had).slice(1).every((n) => n.startsWith("supper"))).toBe(true);
  });
});

describe("the picture a scene opens on, under its title", () => {
  // The user, 2026-12-31: "on the return to Jersey the first image passes by too quickly (or it was shown erroneously)".
  it("is the one its first words are told over, so that none is put away as he goes in", () => {
    const opened: string[] = [];
    for (const book of Object.values(BOOKS)) for (const facts of [{}, ...book.trials.map((t) => t.facts)]) {
      const p = begin(book, facts), f = frameOf(p), o = { same: true, begun: false, here: paintingsAt(book, p.at) }, { first, up } = opening(picks(f, o), !!f.answer), had = [first ?? book.opens];
      expect(up.lines[0]?.(had) ?? null, `${book.id} ${JSON.stringify(facts)}`).toBeNull();
      if (f.lines[0]?.shows) expect(f.lines[0].shows, book.id).toContain(had[0]);
      opened.push(had[0]!);
    }
    expect(opened).toContain("wounded-deck");
  });
  it("is never a card with words on it: no book opens on one if its own first picture is not painted yet", () => {
    for (const book of Object.values(BOOKS)) expect(cardSized(`tools/scene/public/stills/${book.opens}.webp`), `${book.id}: ${book.opens}`).toBe(false);
  });
});

describe("the cards with words that are left", () => {
  it("are only of what is not painted yet: the hurt at the edge of the wood, which the user sent back (2027-01-01)", () => {
    expect(readdirSync("tools/scene/public/stills").filter((f) => f.endsWith(".webp") && cardSized(`tools/scene/public/stills/${f}`))).toEqual(["wounded-wood.webp"]);
  });
});

describe("the finger on the chart of the bay", () => {
  // The user, 2026-12-31: "misplaced in the war council -- it should be shown when the master and pilot are talking before the landing at the cove".
  it("is the pilot's, in the talk before the landing, and is not at the officers' breakfast in the week after it", () => {
    const p = play(begin(council, { night: "channel", pilot: "aboard" }), []), seen: string[] = []; let now = p;
    for (let i = 0; i < 6 && !frameOf(now).end; i++) { seen.push(...frameOf(now).lines.filter((l) => l.words.includes("You put the spire")).flatMap((l) => l.shows ?? [])); now = say(now, 1); }
    expect(seen).toEqual(["breakfast-chart"]);
    for (const src of ["council.ts", "council-words.ts"]) expect(readFileSync(`src/exercise/${src}`, "utf8")).not.toContain("breakfast-chart");
  });
});

describe("the button at the end of a scene", () => {
  it("says where he goes: to the chart from the talk over it, before the pilot's channel, and on deck before the cove", () => {
    expect(frameOf(begin(council, { night: "channel", pilot: "aboard" })).leave).toMatch(/chart/); expect(frameOf(begin(council, { night: "cove", pilot: "aboard" })).leave).toBe("Go on deck");
  });
});
