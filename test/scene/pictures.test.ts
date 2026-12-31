/** Which picture is up while a scene from a book is told (the user, 2026-12-31: at the supper, asked of the old gentleman, the nephew was shown, and asked of the nephew, the old gentleman). */
import { describe, expect, it } from "vitest";
import { passengers } from "../../src/exercise/books/passengers.ts";
import { council } from "../../src/exercise/books/council.ts";
import { begin, frameOf, paintingsAt, play, type Play } from "../../src/exercise/lightbox.ts";
import { picks } from "../../tools/scene/src/lightbox/pictures.ts";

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

describe("the button at the end of a scene", () => {
  it("says where he goes: to the chart from the talk over it, before the pilot's channel, and on deck before the cove", () => {
    expect(frameOf(begin(council, { night: "channel", pilot: "aboard" })).leave).toMatch(/chart/); expect(frameOf(begin(council, { night: "cove", pilot: "aboard" })).leave).toBe("Go on deck");
  });
});
