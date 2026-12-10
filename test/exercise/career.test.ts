/**
 * The career save and the intro (the-first-command.md, K and "The narrative intro"): the player's
 * name, rank, ship and people, kept as facts; the chain of letters and scenes that opens his first
 * command and ends at "a sail, three miles to the north-east".
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { careerStore } from "../../src/cli/saves.ts";
import { CAREER_VERSION, DEFAULT_NAME, migrateCareer, newCareer, personIn } from "../../src/exercise/career.ts";
import { introPages } from "../../src/exercise/intro.ts";

describe("the career", () => {
  it("a new career: a commander of 1794 in the brig-sloop Pelican, with her people named", () => {
    const c = newCareer("John Carver");
    expect(c.version).toBe(CAREER_VERSION);
    expect(c.name).toBe("John Carver");
    expect(c.rank).toBe("commander");
    expect(c.seniority).toMatch(/1794/);
    expect(c.ship).toMatchObject({ name: "Pelican", cls: "albatross" });
    for (const role of ["first-lieutenant", "second-lieutenant", "master", "surgeon", "purser", "boatswain", "gunner", "coxswain"] as const) {
      const p = personIn(c, role);
      expect(p, role).toBeDefined();
      expect(p!.name.length, role).toBeGreaterThan(3);
      expect(p!.character.length, role).toBeGreaterThan(20);
    }
    // The coxswain is the man who may follow him from ship to ship.
    expect(personIn(c, "coxswain")!.follows).toBe(true);
    expect(c.money).toEqual({ owed: 0, paid: 0 });
    expect(c.gazetted).toEqual([]);
    expect(c.stains).toEqual([]);
    expect(c.record).toEqual([]);
  });

  it("an empty name takes the default", () => {
    expect(newCareer("  ").name).toBe(DEFAULT_NAME);
  });

  it("no name of O'Brian's is among her people", () => {
    const theirs = /aubrey|maturin|pullings|mowett|babbington|bonden|killick|dillon|marshall|stourton|hollom|goodridge|harte|surprise|sophie/i;
    const c = newCareer("");
    for (const p of c.people) expect(`${p.name} ${p.character}`, p.role).not.toMatch(theirs);
  });

  it("is kept in saves/<name>.career.json and read back as it was", () => {
    const dir = mkdtempSync(join(tmpdir(), "career-"));
    const store = careerStore("test", dir);
    expect(store.load()).toBeNull();
    const c = newCareer("John Carver");
    store.save(c);
    expect(store.where).toBe(join(dir, "test.career.json"));
    expect(store.load()).toEqual(c);
  });

  it("refuses a save it does not understand", () => {
    expect(() => migrateCareer({ version: 99 })).toThrow();
    expect(() => migrateCareer("nonsense")).toThrow();
  });
});

describe("the intro", () => {
  const pages = introPages(newCareer("John Carver"));
  const text = pages.map((p) => [p.title, ...p.lines].join("\n"));

  it("is four pages: the commission, joining her, the orders, the gale and the fog", () => {
    expect(pages.map((p) => p.title)).toEqual(["The commission", "Joining her", "Your orders", "The gale, the calm and the fog"]);
  });

  it("the commission names him and his sloop, and closes with the formula the game is named for", () => {
    expect(text[0]).toContain("John Carver");
    expect(text[0]).toContain("Pelican");
    expect(text[0]).toContain("Hereof nor you nor any of you may fail as you will answer the contrary at your peril");
  });

  it("joining her names each officer with a line of character, and the coxswain makes himself known", () => {
    const c = newCareer("John Carver");
    for (const p of c.people) expect(text[1], p.role).toContain(p.name);
    expect(text[1]).toMatch(/32-pounder|two-and-thirty/);
  });

  it("the orders are the commander-in-chief's: the Breton coast, take, sink, burn or destroy", () => {
    expect(text[2]).toMatch(/Commander-in-Chief/);
    expect(text[2]).toMatch(/take, sink, burn or otherwise destroy/);
    expect(text[2]).toMatch(/coast/);
  });

  it("the orders close with the same warning, and 'this shall be your order', before his hand and date", () => {
    const close = "Hereof you are not to fail, as you will answer the contrary at your peril. For which this shall be your order.";
    const page = text[2]!.replace(/\s+/g, " ");
    expect(page).toContain(close);
    expect(page.indexOf(close)).toBeLessThan(page.indexOf("Given under my hand"));
  });

  it("ends at daybreak with a sail three miles to the north-east", () => {
    expect(text[3]).toMatch(/south-east/);
    expect(text[3]).toMatch(/jib-boom/);
    expect(pages[3]!.lines.at(-1)).toMatch(/A sail.*three miles.*north-east/i);
  });

  it("every line fits a terminal of a hundred characters", () => {
    for (const p of pages) for (const l of p.lines) expect(l.length, l).toBeLessThanOrEqual(100);
  });
});
