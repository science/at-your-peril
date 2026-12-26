/** Mr Ashby gone, and who follows him (T216): the captain's choice; each man's history goes with the man and not with the post; and the new man knows nothing of what was before him. */
import { describe, expect, it } from "vitest";
import { acquaintance, newCareer, personIn, type Career } from "../../src/exercise/career.ts";
import { because, faultsIn, happened, knownTo, moveRegard, tell } from "../../src/exercise/career-log.ts";
import { followedBy } from "../../src/exercise/following.ts";
import { BOOKS } from "../../src/exercise/books/index.ts";
import { howCome } from "../../src/exercise/lightbox.ts";
import { SCENES } from "../../src/exercise/interlude.ts";
import { papers } from "../../src/exercise/papers.ts";
import { applyEffects } from "../../src/exercise/scenes.ts";
import { recordOutcome } from "../../src/exercise/standing.ts";

function before(end = "flag"): Career {
  const c = recordOutcome(newCareer("Thomas Hale"), "first-command", "gazetted", {});
  const day = happened(c, { when: "first-command", kind: "escort-struck", facts: { vessel: "Vigilante" } }); tell(c, day, "people", "saw");
  moveRegard(c, "first-lieutenant", 2, day, "saw"); moveRegard(c, "second-lieutenant", 1, day, "saw");
  c.ledger.push({ who: "first-lieutenant", kind: "owes-him", cause: "you spoke for him", when: "inn" }, { who: "second-lieutenant", kind: "he-owes", cause: "a small thing", when: "letters" });
  return { ...c, ashby: end as Career["ashby"] };
}
const kinds = (c: Career, who: string) => knownTo(c, who).map((k) => k.event.kind);
const going = (c: Career) => SCENES.letters(c).beats.find((b) => /Mr Ashby/.test(b.title));

describe("who follows Mr Ashby", () => {
  for (const how of ["up", "over"] as const) it(`${how}: Mr Ashby is ashore with his own regard, causes and debts, and every regard is still the sum of its causes`, () => {
    const from = before(), was = structuredClone(from), c = followedBy(from, how), him = acquaintance(c, "ashby")!;
    expect(from).toEqual(was); expect(faultsIn(c)).toEqual([]);
    expect(him).toMatchObject({ name: "Mr Robert Ashby", regard: personIn(from, "first-lieutenant")!.regard }); expect(him.who).toMatch(/Mediterranean/);
    expect(because(c, "ashby").map((x) => x.event.kind)).toContain("escort-struck"); expect(kinds(c, "ashby")).toContain("escort-struck");
    expect(c.ledger.find((e) => e.cause === "you spoke for him")!.who).toBe("ashby"); expect(c.people).toHaveLength(from.people.length);
  });
  it("Mr Lisle moved up takes his own history with him, and the stranger is second", () => {
    const from = before(), c = followedBy(from, "up"), lisle = personIn(c, "first-lieutenant")!, next = personIn(c, "second-lieutenant")!;
    expect(lisle).toMatchObject({ short: "Mr Lisle", regard: personIn(from, "second-lieutenant")!.regard, french: "fluent", skill: -1 }); expect(because(c, "first-lieutenant").map((x) => x.by)).toEqual(because(from, "second-lieutenant").map((x) => x.by));
    expect(c.ledger.find((e) => e.cause === "a small thing")!.who).toBe("first-lieutenant"); expect(next).toMatchObject({ regard: 0, skill: -1 }); expect(because(c, "second-lieutenant")).toEqual([]);
  });
  it("a stranger over him leaves Mr Lisle where he is, with what is his", () => {
    const c = followedBy(before(), "over"); expect(personIn(c, "second-lieutenant")!.short).toBe("Mr Lisle"); expect(personIn(c, "first-lieutenant")).toMatchObject({ regard: 0, skill: -1 });
    expect(because(c, "first-lieutenant")).toEqual([]); expect(c.ledger.filter((e) => e.who === "first-lieutenant")).toEqual([]);
  });
  it("the stranger knows nothing of what was before him, and sees what comes after like the rest", () => {
    for (const [how, role] of [["up", "second-lieutenant"], ["over", "first-lieutenant"]] as const) {
      const c = followedBy(before(), how); expect(kinds(c, role)).toEqual([]);
      const e = happened(c, { when: "dockyard", kind: "beef" }); tell(c, e, "people", "saw"); expect(kinds(c, role)).toEqual(["beef"]); expect(kinds(c, "ashby")).not.toContain("beef");
    }
  });
});

describe("his going, in November", () => {
  it("is told after the letters, whether the captain spoke for him or not, and as they parted; and asks who is to follow him", () => {
    const warm = going(before("flag"))!, cool = going(before("cool"))!, slipped = going(before("slips"))!, friend = going(before("parts"))!;
    expect(warm.choices).toHaveLength(2); expect(new Set([warm, cool, slipped, friend].map((b) => b.lines.join(" "))).size).toBe(4);
    for (const b of [warm, cool, slipped, friend]) for (const l of [...b.lines, ...b.choices!.flatMap((x) => [x.label, ...x.reply])]) expect(l.length, l).toBeLessThanOrEqual(100);
    expect(SCENES.letters(before("flag")).beats.at(-1)).toEqual(warm);
    expect(going(before("stay"))).toBeUndefined();
  });
  it("chosen, the dockyard and Jersey have the men who are aboard, and the second lieutenant had the cutter", () => {
    for (const n of [0, 1]) {
      const g0 = before(), g = applyEffects(g0, going(g0)!.choices![n]!.effects, "letters", { kind: "choice" }), lost = SCENES["gold-lost"](g).beats.flatMap((b) => b.lines).join(" ");
      expect(lost).toMatch(n ? /before he tells you that Mr Lisle took the cutter in/ : /before he tells you that Mr Sayle took the cutter in/); // the second lieutenant, whoever he is: the first stays with the ship
      const c0 = before(), c = applyEffects(c0, going(c0)!.choices![n]!.effects, "letters", { kind: "choice" }); expect(faultsIn(c)).toEqual([]);
      const told = [JSON.stringify(SCENES.dockyard(c)), ...["castle", "passengers", "council"].map((b) => JSON.stringify(howCome(BOOKS[b]!, c).names))].join("\n");
      expect(told).not.toMatch(/Ashby/); expect(told).toContain(personIn(c, "first-lieutenant")!.short);
      expect(papers(c).join(" ").replace(/\s+/g, " ")).toMatch(/THE PEOPLE YOU KNOW.*Mr Robert Ashby/); expect(going(c)).toBeUndefined();
    }
  });
});
