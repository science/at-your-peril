/** Who wears what in the new view (tools/deck/src/fine/dress.ts, docs/design/the-naval-view.md). */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";
import { shapeOf } from "../../src/ship/shape.ts";
import { broughtAboard, crewPosts } from "../../tools/deck/src/crew.ts";
import { COUNTRYMEN, OTHERS, SEAMEN, muster } from "../../tools/deck/src/fine/dress.ts";

const made = JSON.parse(readFileSync(new URL("../../tools/deck/public/people/people.json", import.meta.url), "utf8")) as { pieces: Record<string, unknown> };
const decked = SHIP_CLASSES.map(shapeOf).filter((s) => !s.hull.open);

describe("the people's clothes", () => {
  it("are all made", () => { for (const d of [...SEAMEN, ...COUNTRYMEN, ...Object.values(OTHERS)]) for (const p of d!) expect(made.pieces, p).toHaveProperty(p); });
  it("are no man's and his neighbour's alike", () => {
    for (const s of decked) { const men = muster(crewPosts(s, 1, true)).filter((m) => m.dress < SEAMEN.length); for (let i = 1; i < men.length; i++) for (const k of [1, 2]) if (men[i - k]) expect(men[i]!.dress).not.toBe(men[i - k]!.dress); }
  });
  it("of the men brought off the beach are a countryman's, no two together alike, and the hands' own are not changed by them", () => {
    const s = decked.find((x) => broughtAboard(x, 20).length > 6)!, with20 = crewPosts(s, 1, false, 20), men = muster(with20), theirs = men.filter((_, i) => with20[i]!.role === "countryman");
    expect(theirs.length).toBeGreaterThan(6);
    for (const [i, m] of theirs.entries()) { expect(COUNTRYMEN).toContain(m.pieces); expect(m.dress).toBeGreaterThanOrEqual(SEAMEN.length + Object.keys(OTHERS).length); if (i) expect(m.dress).not.toBe(theirs[i - 1]!.dress); }
    const plain = crewPosts(s, 1, false), before = muster(plain);
    plain.forEach((p, i) => expect(men[with20.findIndex((x) => x.id === p.id)]).toEqual(before[i]));
  });
  it("stay on him when she goes to quarters and when she tacks", () => {
    for (const s of decked) { const a = crewPosts(s, 1, false), b = crewPosts(s, -1, true), ma = muster(a), mb = muster(b); a.forEach((p, i) => { const j = b.findIndex((x) => x.id === p.id); expect(mb[j]).toEqual(ma[i]); }); }
  });
});
