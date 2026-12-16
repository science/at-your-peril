/**
 * Scenes between missions (the-career-frame.md, CF4 and CF5): the effects a choice writes, and the interlude
 * after the first command in its variants by outcome and background.
 */
import { describe, expect, it } from "vitest";
import { acquaintance, newCareer, personIn, type Background, type Career } from "../../src/exercise/career.ts";
import type { Outcome } from "../../src/exercise/missions.ts";
import { applyEffects } from "../../src/exercise/scenes.ts";
import { SCENES } from "../../src/exercise/interlude.ts";
import { recordOutcome } from "../../src/exercise/standing.ts";

const after = (outcome: Outcome, bg: Background = "parson"): Career => recordOutcome(newCareer("Thomas Hale", bg), "first-command", outcome, {});
const PASSING: Outcome[] = ["distinguished", "gazetted", "driven-off", "prize-hunter", "lost", "skipped"];

describe("a choice's effects", () => {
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
        expect(s.beats.some((b) => b.choices?.length), `${id} ${o} ${bg}`).toBe(true);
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
    expect(text("gazetted")).toMatch(/Gazette of the 10th of May prints your letter/);
    expect(text("skipped")).toMatch(/Gazette of the 10th of May prints your letter/);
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
    expect(boat!.choices!.map((x) => x.effects.find((e) => "fitting" in e))).toEqual([{ fitting: "a second cutter" }, { fitting: "a launch" }]);
    const d = applyEffects(c, beef!.choices![0]!.effects, "dockyard");
    expect(acquaintance(d, "brockwell")!.regard).toBeLessThan(0);
    expect(d.ledger.at(-1)).toMatchObject({ who: "brockwell", kind: "grudge", cause: "you had his beef surveyed and condemned at Plymouth" });
    expect(personIn(d, "master")!.regard).toBe(1);
  });

  it("the flagship: the admiral's greeting by outcome, and the Admiralty's orders for Jersey at the end", () => {
    const text = (o: Outcome, bg: Background = "parson") => SCENES.flagship(after(o, bg)).beats.map((b) => b.lines.join(" ")).join(" ");
    expect(text("gazetted")).toMatch(/A glass of wine/);
    expect(text("skipped")).toMatch(/A glass of wine/);
    expect(text("driven-off")).toMatch(/what you left undone/);
    expect(text("prize-hunter")).toMatch(/no prize-taking whatever/);
    expect(text("lost")).toMatch(/You have your sloop back/);
    expect(text("gazetted", "peer")).toMatch(/Lord Hatherleigh has written/);
    const last = SCENES.flagship(after("gazetted")).beats.at(-1)!.lines.join(" ");
    expect(last).toMatch(/proceed .* to Jersey/);
    expect(last).toMatch(/d'Auvergne/);
  });

  it("the flagship: asking for marines is granted on a warm footing and written as an obligation; refused on a cool one", () => {
    const ask = (c: Career) => SCENES.flagship(c).beats.find((b) => b.choices)!.choices!.find((x) => /marines/.test(x.label))!;
    const warm = after("gazetted");
    const granted = applyEffects(warm, ask(warm).effects, "flagship");
    expect(granted.fittings.some((f) => /marines/.test(f))).toBe(true);
    expect(granted.ledger.at(-1)).toMatchObject({ who: "carrow", kind: "he-owes" });
    const cool = after("prize-hunter");
    const refused = applyEffects(cool, ask(cool).effects, "flagship");
    expect(refused.fittings).toEqual([]);
    expect(acquaintance(refused, "carrow")!.regard).toBe(acquaintance(cool, "carrow")!.regard - 1);
  });

  it("every flagship choice keeps the Admiralty's orders in his papers", () => {
    const c = after("gazetted");
    for (const ch of SCENES.flagship(c).beats.find((b) => b.choices)!.choices!) {
      const d = applyEffects(c, ch.effects, "flagship");
      expect(d.letters.at(-1)!.from).toBe("the Admiralty");
    }
  });
});
