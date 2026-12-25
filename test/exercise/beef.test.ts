/**
 * The contractor's beef as a trade-off (T76; the-career-frame.md, "The beef"): condemned, the people's regard and
 * the company's spirits rise and the yard at Plymouth is slower for him while Mr Brockwell's grudge stands; let
 * pass, the yard is easier for him and the people think the less of him. Each written with its cause, and told
 * in words by the papers.
 */
import { describe, expect, it } from "vitest";
import { spiritsOf } from "../../src/exercise/treatment.ts";
import { CAREER_VERSION, acquaintance, migrateCareer, newCareer, personIn, type Career } from "../../src/exercise/career.ts";
import { SCENES } from "../../src/exercise/interlude.ts";
import { papers } from "../../src/exercise/papers.ts";
import { applyEffects } from "../../src/exercise/scenes.ts";
import { recordOutcome } from "../../src/exercise/standing.ts";
import { refitDays, requestChance, yardFavour } from "../../src/exercise/yards.ts";

const atDockyard = (): Career => recordOutcome(newCareer("Thomas Hale"), "first-command", "gazetted", {});

function beef(choice: 0 | 1): Career {
  const c = atDockyard();
  const b = SCENES.dockyard(c).beats.find((x) => x.title === "The beef")!;
  return applyEffects(c, b.choices![choice]!.effects, "dockyard");
}

const flat = (c: Career) => papers(c).join("\n").replace(/\s+/g, " ");
const summons = (c: Career) => SCENES.jersey(c).beats[0]!.lines.join(" ").replace(/\s+/g, " ");

describe("the beef condemned", () => {
  const c = beef(0);

  it("raises the people's regard and the company's spirits", () => {
    const before = atDockyard();
    for (const p of c.people) {
      const was = personIn(before, p.role)!.regard;
      expect(p.regard, p.role).toBe(p.role === "purser" ? was : was + 1); // the purser: +1 with the people, -1 for the quarrel
    }
    expect(spiritsOf(c)).toBe(spiritsOf(before) + 1);
  });

  it("makes Mr Brockwell an enemy with friends in the yard, so Plymouth is slower for him while the grudge stands", () => {
    expect(acquaintance(c, "brockwell")).toMatchObject({ friendsAt: ["plymouth"] });
    expect(c.ledger.at(-1)).toMatchObject({ who: "brockwell", kind: "grudge", cause: "you had his beef surveyed and condemned at Plymouth" });
    expect(yardFavour(c, "plymouth")).toBe(-1);
    const forgiven = { ...c, ledger: c.ledger.filter((e) => e.who !== "brockwell") };
    expect(yardFavour(forgiven, "plymouth")).toBe(0);
  });

  it("the papers say it in words: the people in good heart, the yard slow, and why", () => {
    const t = flat(c);
    expect(t).toMatch(/Your people are in good heart\./);
    expect(t).toMatch(/The yard at Plymouth Dock: is slow with all you ask of it\. Mr Brockwell has friends there\./);
    expect(papers(c).join("\n").replace(/£[\d,]+|\b1[78]\d\d\b|\b\d{1,2}(st|nd|rd|th)\b|\d+-pounder/g, "")).not.toMatch(/\d/);
  });

  it("the passage to Jersey opens with the yard slow with the sloop", () => {
    expect(summons(c)).toMatch(/The yard has been slow with the Pelican\. Mr Brockwell has friends in it/);
  });
});

describe("the beef let pass", () => {
  const c = beef(1);

  it("the yard's goodwill, with its cause; the people think the less of him, and their spirits fall (T77)", () => {
    const before = atDockyard();
    expect(yardFavour(c, "plymouth")).toBe(1);
    expect(c.ledger).toContainEqual(expect.objectContaining({ who: "plymouth", kind: "owes-him", cause: "you let Mr Brockwell's beef pass without a survey, and made the yard no trouble" }));
    expect(personIn(c, "master")!.regard).toBe(personIn(before, "master")!.regard - 1);
    expect(personIn(c, "purser")!.regard).toBe(personIn(before, "purser")!.regard + 1);
    expect(spiritsOf(c)).toBe(spiritsOf(before) - 1);
    expect(acquaintance(c, "brockwell")).toBeUndefined();
  });

  it("the papers say it in words", () => {
    const t = flat(c);
    expect(t).toMatch(/The yard at Plymouth Dock: is ready to oblige you\. It remembers that you let Mr Brockwell's beef pass without a survey/);
    expect(t).toMatch(/Your people are sullen\./);
  });

  it("the passage to Jersey opens with the yard quick", () => {
    expect(summons(c)).toMatch(/The yard has been quick with the Pelican/);
  });
});

describe("the yard's favour", () => {
  it("is nothing either way in a new career, and the papers have no yard to speak of", () => {
    const c = newCareer("Thomas Hale");
    expect(c.spirits).toBe(0);
    expect(yardFavour(c, "plymouth")).toBe(0);
    expect(flat(c)).not.toMatch(/The yard at Plymouth Dock/);
    expect(summons(atDockyard())).not.toMatch(/The yard has been/);
  });

  it("makes a refit there slower or quicker, and a request granted less or more often", () => {
    const slow = beef(0), quick = beef(1), plain = atDockyard();
    expect(refitDays(plain, "plymouth", 20)).toBe(20);
    expect(refitDays(slow, "plymouth", 20)).toBeGreaterThan(20);
    expect(refitDays(quick, "plymouth", 20)).toBeLessThan(20);
    expect(requestChance(plain, "plymouth", 0.5)).toBe(0.5);
    expect(requestChance(slow, "plymouth", 0.5)).toBeLessThan(0.5);
    expect(requestChance(quick, "plymouth", 0.5)).toBeGreaterThan(0.5);
    expect(requestChance(quick, "plymouth", 0.99)).toBeLessThan(1);
    expect(requestChance(slow, "plymouth", 0.01)).toBeGreaterThan(0);
  });
});

describe("the career save, from version 2", () => {
  it("a version 2 save is brought up with the spirits ordinary and no yard's favour, its checkpoint too", () => {
    const { spirits: _s, yards: _y, ...rest } = atDockyard();
    const v2 = { ...rest, version: 2, checkpoint: (({ spirits: _a, yards: _b, ...r }) => ({ ...r, version: 2 }))(newCareer("Thomas Hale")) };
    const c = migrateCareer(structuredClone(v2));
    expect(c.version).toBe(CAREER_VERSION);
    expect(c.spirits).toBe(0);
    expect(c.yards).toEqual({});
    expect(c.checkpoint).toMatchObject({ version: CAREER_VERSION, spirits: 0, yards: {} });
    expect(c.path).toEqual(rest.path);
  });
});
