/** The morning after the inn (T210): Sir Edmund asks about Mr Ashby by what was settled there, and never as if nothing had been. */
import { describe, expect, it } from "vitest";
import { BOOKS } from "../../src/exercise/books/index.ts";
import { newCareer, personIn, type Career } from "../../src/exercise/career.ts";
import { faultsIn, happened, knownTo } from "../../src/exercise/career-log.ts";
import { beginIn, careerAfter, frameOf, say, sayingsOf } from "../../src/exercise/lightbox.ts";
import type { Outcome } from "../../src/exercise/missions.ts";
import { promise } from "../../src/exercise/promises.ts";
import { recordOutcome } from "../../src/exercise/standing.ts";

const after = (end: string | null, o: Outcome = "gazetted"): Career => { const c = recordOutcome(newCareer("Thomas Hale"), "first-command", o, {}); if (end) happened(c, { when: "inn", kind: "inn", facts: { end, letter: "others" } }); return c; };
/** Played with these acts wherever they are offered, and the first thing otherwise; `n`: which of the same act. */
function visit(c: Career, ...acts: string[]) {
  let p = beginIn(BOOKS.flagship!, c); const told: string[] = [], offered: string[] = [];
  for (;;) {
    const f = frameOf(p); told.push(f.answer?.words ?? "", ...f.lines.map((l) => l.words)); if (p.end) return { told: told.join("\n"), offered: offered.join("\n"), p, c: careerAfter(p, c) };
    offered.push(...f.says.map((s) => s.words)); p = say(p, Math.max(0, sayingsOf(p).findIndex((s) => acts.includes(s.act))) + 1);
  }
}
/** The same, with a letter that blamed him or did not name him, and the captain's word given at the inn to put it right with Sir Edmund. */
const letter = (end: string, facts: Record<string, string[]>, owed = true): Career => { const c = after(end); happened(c, { when: "first-command-evening", kind: "letter-sent", who: ["carrow"], facts }); if (owed) promise(c, { to: "first-lieutenant", what: "amends" }, "inn"); return c; };
const STALE = /do not name your first lieutenant|Do you want another|What kind of officer is he|Is he not a good one/;

describe("Sir Edmund, the morning after", () => {
  for (const end of ["flag", "cool"]) it(`has the place to give, and hears him recommended (${end})`, () => {
    for (const act of ["recommends", "vouches"]) {
      const v = visit(after(end), act); expect(v.told).toMatch(/flag lieutenant/); expect(v.told).toMatch(/he shall have it/i); expect(v.told).not.toMatch(STALE); expect(faultsIn(v.c)).toEqual([]);
      expect(v.c.log.events.some((e) => e.kind === "said" && e.facts?.act === act)).toBe(true);
    }
  });
  it("asks about him whom the captain asked to stay and who would not, and the captain may say so; but not that he gave his word, for he did not", () => {
    const v = visit(after("parts"), "recommends"); expect(v.told).toMatch(/has no flag lieutenant/); expect(v.offered).toMatch(/asked him to stay, sir/); expect(v.offered).not.toMatch(/I said that I would/); expect(v.told).toMatch(/he shall have it/i); expect(v.told).not.toMatch(STALE); expect(faultsIn(v.c)).toEqual([]);
    expect(visit(after("flag")).offered).not.toMatch(/asked him to stay, sir/);
  });
  it("does not offer the captain a way to break his word", () => { expect(visit(after("flag")).offered).not.toMatch(/wants another year|cannot spare/); });
  it("has heard that he stays, and asks what he was promised; and the captain left it to him", () => { const v = visit(after("stay")); expect(v.told).toMatch(/wanted where he is/); expect(v.offered).toMatch(/left it to him/); expect(v.offered).not.toMatch(/asked him whether he would stay/); expect(v.told).not.toMatch(STALE); expect(v.told).not.toMatch(/give him that name/); });
  it("has given him the place on another man's word, when the captain leaned on him to stay; and it is here that the captain learns it", () => {
    const v = visit(after("slips"), "spares"); expect(v.told).toMatch(/Pendarves was here[\s\S]*has your first lieutenant/); expect(v.told).not.toMatch(STALE); expect(faultsIn(v.c)).toEqual([]);
    expect(v.p.counts.opinion).toBeLessThan(visit(after("flag"), "recommends").p.counts.opinion!);
  });
  it("reads a career in which he was refused, of the first build, in the same way", () => { expect(visit(after("hurt")).told).toMatch(/has your first lieutenant/); });
  it("carries a good word said late to Mr Ashby, who thinks a little better of him for it", () => {
    const him = (c: Career) => personIn(c, "first-lieutenant")!.regard; expect(him(visit(after("slips"), "belated").c)).toBe(him(visit(after("slips"), "pleads").c) + 1);
  });
  it("asks it after a day skipped as well, since the inn was played; and as he always did when it was not", () => {
    expect(visit(after("flag", "skipped")).told).toMatch(/flag lieutenant/); expect(visit(after(null, "skipped")).told).not.toMatch(/flag lieutenant|first lieutenant\?/);
    expect(visit(after(null)).told).toMatch(STALE);
  });
});

describe("the letter put right with him to his face, as the captain promised at the inn (a player's evening, 2026-12-28)", () => {
  const BLAMED = { scolded: ["first-lieutenant"] }, UNNAMED = { named: ["master"] };
  it("may be said to Sir Edmund by a captain who gave his word for it, however it ended, and by no other", () => {
    for (const end of ["flag", "cool", "parts", "stay", "slips"]) {
      expect(visit(letter(end, BLAMED)).offered, end).toMatch(/was not just, sir/); expect(visit(letter(end, UNNAMED)).offered, end).toMatch(/no word of him in that letter, sir/);
      for (const facts of [BLAMED, UNNAMED]) expect(visit(letter(end, facts, false)).offered, end).not.toMatch(/say so to your face/);
    }
  });
  it("is answered, and leaves him still to be recommended; and is not offered twice", () => {
    for (const facts of [BLAMED, UNNAMED]) {
      const v = visit(letter("flag", facts), "amends", "recommends"); expect(v.p.said.filter((s) => s.moment === "ashby").map((s) => s.act)).toEqual(["amends", "recommends"]);
      expect(v.told).toMatch(/(?:he hears of it|that you said it|reading of it)[\s\S]*he shall have it/i); expect(v.offered.match(/say so to your face/g)).toHaveLength(1); expect(faultsIn(v.c)).toEqual([]);
    }
  });
  it("is in the log as a promise kept, and he hears of it; or else as one broken, and he does not", () => {
    const what = (c: Career, kind: string) => c.log.events.filter((e) => e.kind === kind && e.facts?.what === "amends"), knows = (c: Career, id: string) => knownTo(c, "first-lieutenant").some((k) => k.event.id === id);
    const kept = visit(letter("flag", BLAMED), "amends", "recommends").c, broken = visit(letter("flag", BLAMED), "recommends").c;
    expect(what(kept, "promise-kept")).toHaveLength(1); expect(what(kept, "promise-broken")).toEqual([]); expect(knows(kept, what(kept, "promise-kept")[0]!.id)).toBe(true); expect(personIn(kept, "first-lieutenant")!.regard).toBe(personIn(broken, "first-lieutenant")!.regard + 1);
    expect(what(broken, "promise-kept")).toEqual([]); expect(what(broken, "promise-broken")).toHaveLength(1); expect(knows(broken, what(broken, "promise-broken")[0]!.id)).toBe(false);
  });
  it("is come to by Sir Edmund himself, who has read the letter: he does not ask about a man blamed in it as if he had been praised", () => {
    expect(visit(letter("flag", BLAMED)).told).toMatch(/You do not seem to, in this/); expect(visit(letter("flag", UNNAMED)).told).not.toMatch(/You do not seem to/);
  });
});

describe("what the captain pleads to Sir Edmund", () => {
  it("is not against what the day and the calendar say", () => {
    for (const o of ["distinguished", "gazetted", "gazetted-below", "driven-off", "prize-hunter", "lost", "skipped"] as Outcome[]) expect(visit(after("flag", o)).offered, o).not.toMatch(/the light going|more than a week together|disappointed of the last/);
  });
});
