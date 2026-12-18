/**
 * The page out of date (the user's UAT, 2026-12-18: the god view showed no coast until the page was reloaded):
 * the server says when the page it serves was built; a page built more than a minute before that is stale.
 */
import { describe, expect, it } from "vitest";
import { pageStale } from "../../tools/viz/src/stale.ts";

describe("the page out of date", () => {
  it("is stale when the server serves a page built more than a minute after this one", () => {
    expect(pageStale(10 * 60_000, 0)).toBe(true);
    expect(pageStale(30_000, 0)).toBe(false);
    expect(pageStale(0, 10 * 60_000)).toBe(false);
  });

  it("is not stale when the server does not say, or the page does not know its own build", () => {
    expect(pageStale(undefined, 0)).toBe(false);
    expect(pageStale(10 * 60_000, undefined)).toBe(false);
  });
});
