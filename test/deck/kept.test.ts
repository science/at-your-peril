/** What the pages keep in the browser between visits: by names of our own, since every site of one host shares one store (docs/design/the-public-site.md). */
import { expect, it } from "vitest";
import { keep, kept } from "../../tools/deck/src/kept.ts";

function store(first: Record<string, string> = {}) {
  const m = new Map(Object.entries(first));
  return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
}

it("each name has ours before it", () => {
  const s = store();
  keep("deck.pitch", "eased", s);
  expect([...s.m]).toEqual([["at-your-peril:deck.pitch", "eased"]]);
  expect(kept("deck.pitch", s)).toBe("eased");
});
it("what was kept before by the bare name is still read", () => {
  const s = store({ "deck.pitch": "steady" });
  expect(kept("deck.pitch", s)).toBe("steady");
  keep("deck.pitch", "full", s);
  expect(kept("deck.pitch", s)).toBe("full");
});
it("a browser that keeps nothing is no fault", () => {
  const no = () => { throw new Error("denied"); }, s = { getItem: no, setItem: no };
  expect(kept("x", s)).toBeNull();
  expect(() => keep("x", "1", s)).not.toThrow();
});
