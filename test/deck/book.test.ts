/** The book beside a lesson, on the page: how long its words stay when what is best done has changed (tools/deck/src/book.ts). */
import { describe, expect, it } from "vitest";
import { keptTill } from "../../tools/deck/src/book.ts";
import type { BookFrame } from "../../src/learn/types.ts";

const page = (line?: string, more: Partial<BookFrame> = {}): BookFrame => ({ title: "Boarding her", lesson: "boarding", todo: "", aims: [], say: line ? "Do this." : "Wait.", ...(line ? { line } : {}), ...more });

describe("words in the book that are wanted no longer", () => {
  it("stay till he has had time to read and press them; then they go", () => {
    expect(keptTill(page("keep her fast"), page(), 10_000, 11_000, 0)).toBe(14_000);
    expect(keptTill(page("keep her fast"), page("second party after him"), 10_000, 13_999, 0)).toBe(14_000);
    expect(keptTill(page("keep her fast"), page(), 10_000, 14_001, 0)).toBe(0);
  });
  it("do not go from under his hand, however long they have stood; a pointer left lying on them keeps them no longer", () => {
    expect(keptTill(page("yes"), page(), 0, 60_000, 62_500)).toBe(62_500);
    expect(keptTill(page("yes"), page(), 0, 63_000, 62_500)).toBe(0);
  });
  it("go at once if there were none, if they are the same, or if the lesson is over or another is begun", () => {
    expect(keptTill(page(), page("yes"), 10_000, 10_100, 0)).toBe(0);
    expect(keptTill(page("yes"), page("yes", { amiss: "They did not follow." }), 10_000, 10_100, 12_000)).toBe(0);
    expect(keptTill(page("yes"), page(undefined, { over: true }), 10_000, 10_100, 12_000)).toBe(0);
    expect(keptTill(page("yes"), page("x5", { title: "Another" }), 10_000, 10_100, 12_000)).toBe(0);
    expect(keptTill(page("yes"), null, 10_000, 10_100, 12_000)).toBe(0);
    expect(keptTill(null, page("yes"), 0, 10_100, 0)).toBe(0);
  });
});
