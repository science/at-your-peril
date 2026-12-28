/**
 * Scenes between missions (the-career-frame.md, CF4 and CF5): the effects a choice writes, and the interlude
 * after the first command in its variants by outcome and background.
 */
import { describe, expect, it } from "vitest";
import { acquaintance, newCareer, personIn, type Background, type Career } from "../../src/exercise/career.ts";
import type { Outcome } from "../../src/exercise/missions.ts";
import { applyEffects } from "../../src/exercise/scenes.ts";
import { SCENES } from "../../src/exercise/interlude.ts";
import { BOOKS } from "../../src/exercise/books/index.ts";
import { beginIn, careerAfter, say, sayingsOf } from "../../src/exercise/lightbox.ts";
import { recordOutcome } from "../../src/exercise/standing.ts";

const after = (outcome: Outcome, bg: Background = "parson"): Career => recordOutcome(newCareer("Thomas Hale", bg), "first-command", outcome, {});
const PASSING: Outcome[] = ["distinguished", "gazetted", "driven-off", "prize-hunter", "lost", "skipped"];

describe("a choice's effects", () => {
  it("spend what he has been paid first, then his own means, and are a debt after that", () => {
    const c = newCareer("Thomas Hale"); c.money = { owed: 5, paid: 10, private: 6, debt: 0 };
    expect(applyEffects(c, [{ spent: 21 }], "council").money).toEqual({ owed: 5, paid: 0, private: 0, debt: 5 });
    const owes = applyEffects(c, [{ ledger: { who: "renouf", kind: "he-owes", cause: "x" } }, { ledger: { who: "renouf", kind: "grudge", cause: "y" } }], "council");
    expect(applyEffects(owes, [{ paid: "renouf", pounds: 16 }], "service-close")).toMatchObject({ money: { paid: 0, private: 0, debt: 0 }, ledger: [{ kind: "grudge" }] });
  });
  it("move regard with a person ashore, an officer, or all his people; meet a person once; money, a fitting, the ledger and a letter", () => {
    const c0 = newCareer("Thomas Hale");
    const brock = { id: "brockwell", name: "Mr Elias Brockwell", short: "Mr Brockwell", who: "a contractor", regard: 0 };
    const c = applyEffects(c0, [
      { regard: "carrow", by: 1 }, { regard: "purser", by: -1 }, { regard: "people", by: 1 },
      { meet: brock }, { meet: brock }, { regard: "brockwell", by: -2 },
      { money: { debt: 100, private: 100 } }, { fitting: "a launch" }, { fitting: "a launch" },
      { ledger: { who: "brockwell", kind: "grudge", cause: "you had his beef condemned" } },
      { letter: { date: "May 1796", from: "A", to: "B", lines: ["x"] } },
      { social: 1 }, { seamanship: -1 },
    ], "dockyard");
    expect(acquaintance(c, "carrow")!.regard).toBe(1);
    expect(personIn(c, "purser")!.regard).toBe(0);
    expect(personIn(c, "master")!.regard).toBe(1);
    expect(c.ashore.filter((p) => p.id === "brockwell")).toHaveLength(1);
    expect(acquaintance(c, "brockwell")!.regard).toBe(-2);
    expect(c.money).toMatchObject({ debt: 100, private: 100 });
    expect(c.fittings).toEqual(["a launch"]);
    expect(c.ledger).toEqual([{ who: "brockwell", kind: "grudge", cause: "you had his beef condemned", when: "dockyard" }]);
    expect(c.letters).toHaveLength(1);
    expect(c.standing).toEqual({ social: 1, seamanship: -1 });
    expect(c0).toEqual(newCareer("Thomas Hale"));
  });
});

describe("the interlude after the first command", () => {
  it("every scene, for every outcome that passes and every background, asks a choice that writes something, in lines that fit the terminal", () => {
    const theirs = /aubrey|maturin|pullings|mowett|babbington|bonden|killick|dillon|sophie|surprise/i;
    for (const o of PASSING) for (const bg of ["parson", "peer", "merchant"] as const) {
      const c = after(o, bg);
      for (const id of ["letters", "dockyard", "flagship"] as const) {
        const s = SCENES[id](c);
        expect(s.beats.some((b) => b.choices?.length || b.book), `${id} ${o} ${bg}`).toBe(true);
        for (const b of s.beats) {
          for (const l of [...b.lines, ...(b.choices ?? []).flatMap((x) => [x.label, ...x.reply])]) {
            expect(l.length, l).toBeLessThanOrEqual(100);
            expect(l, `${id} ${o} ${bg}`).not.toMatch(/undefined|NaN|\[object/);
            expect(l).not.toMatch(theirs);
          }
          for (const ch of b.choices ?? []) expect(ch.effects.length, `${id} ${o} ${bg}: ${ch.label}`).toBeGreaterThan(0);
        }
      }
    }
  });

  it("the letters: the Gazette prints a par day and a skipped one; not one driven off; the prize-hunter is talked of", () => {
    const text = (o: Outcome) => SCENES.letters(after(o)).beats.map((b) => b.lines.join(" ")).join(" ");
    expect(text("gazetted")).toMatch(/Gazette of the 1st of November prints your letter/);
    expect(text("skipped")).toMatch(/Gazette of the 1st of November prints your letter/);
    expect(text("distinguished")).toMatch(/highest credit/);
    expect(text("driven-off")).toMatch(/prints nothing/);
    expect(text("prize-hunter")).toMatch(/sharp eye for a prize/);
    expect(text("lost")).toMatch(/acquits you honourably.*retaken/);
  });

  it("the letters: an advance from the agent is a debt and an obligation; with the sloop lost there is no share to advance", () => {
    const c = after("gazetted");
    const agent = SCENES.letters(c).beats.find((b) => b.choices)!;
    const advance = agent.choices!.find((x) => /advance of/.test(x.label))!;
    const d = applyEffects(c, advance.effects, "letters");
    expect(d.money.debt).toBe(100);
    expect(d.ledger.at(-1)).toMatchObject({ who: "pratt", kind: "he-owes" });
    expect(SCENES.letters(after("lost")).beats.find((b) => b.choices)!.choices!.some((x) => /your people their share/.test(x.label))).toBe(false);
  });

  it("the dockyard: a second cutter or a launch; the beef condemned makes Mr Brockwell an enemy, with its cause", () => {
    const c = after("gazetted");
    const [boat, beef] = SCENES.dockyard(c).beats.filter((b) => b.choices);
    // She has two cutters and a launch already; and who wants which is told with what he is (the newcomer's play, 2026-12-28).
    expect(boat!.lines.join(" ").replace(/\s+/g, " ")).toMatch(/Mr Coombe, your boatswain, wants a third cutter, .* wants a larger launch than the one she has,/);
    expect(beef!.lines.join(" ").replace(/\s+/g, " ")).toMatch(/^Mr Grigg, your purser, comes to the cabin/);
    expect(boat!.choices!.map((x) => x.effects.find((e) => "fitting" in e))).toEqual([{ fitting: "a second cutter" }, { fitting: "a launch" }]);
    const d = applyEffects(c, beef!.choices![0]!.effects, "dockyard");
    expect(acquaintance(d, "brockwell")!.regard).toBeLessThan(0);
    expect(d.ledger.at(-1)).toMatchObject({ who: "brockwell", kind: "grudge", cause: "you had his beef surveyed and condemned at Plymouth" });
    expect(personIn(d, "master")!.regard).toBe(1);
  });

  it("the flagship: the summons, then the talk from its book (books.test.ts, book-career.test.ts), then his orders for Jersey, kept in his papers", () => {
    const { beats } = SCENES.flagship(after("gazetted"));
    expect(beats.map((b) => b.book ?? b.title)).toEqual(["The summons", "flagship", "Your orders"]);
    const last = beats.at(-1)!.lines.join(" ");
    expect(last).toMatch(/proceed .* to Jersey/);
    expect(last).toMatch(/d'Auvergne/);
    expect(applyEffects(after("gazetted"), beats[1]!.effects!, "flagship").letters.at(-1)!.from).toBe("Admiral Sir Edmund Carrow");
  });

  it("the flagship: marines are lent on a warm footing and written as an obligation, and refused on a cool one", () => {
    const asked = (o: Outcome, first: string) => {
      const c = after(o); let p = beginIn(BOOKS.flagship!, c);
      while (!p.end) p = say(p, Math.max(0, sayingsOf(p).findIndex((s) => [first, "ship"].includes(s.act))) + 1);
      return { was: c, now: careerAfter(p, c) };
    };
    const warm = asked("gazetted", "waits").now, cool = asked("prize-hunter", "excuses");
    expect(warm.fittings.some((f) => /marines/.test(f))).toBe(true);
    expect(warm.ledger.some((e) => e.who === "carrow" && e.kind === "he-owes")).toBe(true);
    expect(cool.now.fittings).toEqual([]);
    expect(acquaintance(cool.now, "carrow")!.regard).toBe(acquaintance(cool.was, "carrow")!.regard - 1);
  });
});
