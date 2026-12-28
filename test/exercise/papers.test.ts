/**
 * The career page as his papers (the-career-frame.md, CF6): letters, accounts, the people he knows with a line
 * each on how they stand, never a number of standing.
 */
import { describe, expect, it } from "vitest";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { papers } from "../../src/exercise/papers.ts";
import { applyEffects } from "../../src/exercise/scenes.ts";
import { recordOutcome } from "../../src/exercise/standing.ts";

function played(): Career {
  const c = recordOutcome(newCareer("Thomas Hale", "peer"), "first-command", "gazetted", {
    letter: { date: "April 1796", from: "Thomas Hale", to: "Admiral Sir Edmund Carrow", lines: ["Sir, I have the honour to acquaint you that the sloop fell in with a French convoy."] },
  });
  return applyEffects(c, [
    { meet: { id: "brockwell", name: "Mr Elias Brockwell", short: "Mr Brockwell", who: "a contractor to the Victualling Board", regard: -2 } },
    { ledger: { who: "brockwell", kind: "grudge", cause: "you had his beef surveyed and condemned at Plymouth" } },
    { money: { debt: 100, private: 100 } }, { fitting: "a launch" }, { regard: "purser", by: 1 },
  ], "dockyard");
}

describe("his papers", () => {
  const text = papers(played()).join("\n");
  /** The papers with their wrapping undone, for sentences that may break across lines. */
  const flat = text.replace(/\s+/g, " ");

  it("his commission and his name in the service, in words", () => {
    expect(text).toContain("THE PAPERS OF THOMAS HALE, COMMANDER");
    expect(flat).toMatch(/Commander of His Majesty's Sloop the Pelican/);
    expect(text).toMatch(/well born and well connected/);
    expect(text).toMatch(/speaks of you as a sound seaman/); // a gazetted day (T83, S1)
  });

  it("the letters kept, newest first", () => {
    expect(text).toMatch(/LETTERS\n\s+April 1796, from Thomas Hale to Admiral Sir Edmund Carrow:/);
  });

  it("his accounts in pounds: nothing yet condemned, his means and his debts", () => {
    expect(text).toMatch(/nothing yet condemned/);
    expect(text).toMatch(/Your own means: £300/);
    expect(text).toMatch(/Your debts: £100/);
  });

  it("the people he knows, each with a line on how they stand and why", () => {
    expect(flat).toMatch(/Admiral Sir Edmund Carrow, [^:]*: thinks well of you\./);
    expect(flat).toMatch(/Lord Hatherleigh, [^:]*: speaks warmly of you\./);
    expect(flat).toMatch(/Vice-Admiral Sir Rowland Thorpe, [^:]*: has no good word for you\. He has not forgotten that your father took the\s+county's seat/);
    expect(flat).toMatch(/Mr Elias Brockwell, [^:]*: has no good word for you\. He has not forgotten that you had his beef surveyed/);
    expect(flat).toMatch(/Mr Samuel Grigg, purser: serves you willingly\./);
    expect(flat).toMatch(/Mr Josiah Penhallow, master: serves you, but not gladly\./);
  });

  it("the ship and what she has been given", () => {
    expect(text).toMatch(/sixteen 32-pounder carronades/);
    // The sloop has a launch and two cutters of her own: what the yard gave him is a larger launch, or a third cutter, as the dockyard's scene offers it.
    expect(ALBATROSS.boats!.map((b) => b.name)).toEqual(["launch", "first cutter", "second cutter", "jolly boat"]);
    expect(text).toMatch(/Given beyond her establishment: a larger launch\./);
    expect(papers({ ...played(), fittings: ["a second cutter"] }).join("\n")).toMatch(/Given beyond her establishment: a third cutter\./);
  });

  it("never a number of standing: the only figures are pounds and dates", () => {
    const figures = text.replace(/£[\d,]+/g, "").replace(/\b1[78]\d\d\b/g, "").replace(/\b\d{1,2}(st|nd|rd|th)\b/g, "").replace(/\d+-pounder/g, "");
    expect(figures).not.toMatch(/\d/);
  });

  it("an ended career says so", () => {
    const c = recordOutcome(newCareer("Thomas Hale"), "first-command", "dismissed", {});
    expect(papers(c).join("\n")).toMatch(/Your career has ended/);
  });

  it("every line fits a terminal of a hundred characters", () => {
    for (const l of papers(played())) expect(l.length, l).toBeLessThanOrEqual(100);
  });
});
