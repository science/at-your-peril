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
import { BACKGROUNDS, CAREER_VERSION, DEFAULT_NAME, acquaintance, migrateCareer, newCareer, personIn } from "../../src/exercise/career.ts";
import { introPages } from "../../src/exercise/intro.ts";

describe("the surgeon (the user, 2026-12-31, T298)", () => {
  it("is a young man, not long in the service, and good at his work", () => { const r = personIn(newCareer("John Carver"), "surgeon")!; expect(r.character).toMatch(/twenty-eight/); expect(r.character).toMatch(/two years/); expect(r.skill).toBe(1); });
});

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
    expect(c.money).toEqual({ owed: 0, paid: 0, private: 0, debt: 0 });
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

describe("standing in the career save (the-career-frame.md, CF1)", () => {
  it("a parson's son by default: ordinary standing, no means, no patron, no enemy; the admiral knows his name only", () => {
    const c = newCareer("John Carver");
    expect(c.background).toBe("parson");
    expect(c.standing).toEqual({ social: 0, seamanship: 0 });
    expect(c.ashore.map((p) => p.id)).toEqual(["carrow"]);
    expect(acquaintance(c, "carrow")).toMatchObject({ name: "Admiral Sir Edmund Carrow", regard: 0 });
    expect(c.ledger).toEqual([]);
    expect(c.fittings).toEqual([]);
    expect(c.letters).toEqual([]);
    expect(c.missions).toEqual({});
    expect(c.path).toEqual(["first-command"]);
    expect(c.ended).toBeUndefined();
    for (const p of c.people) expect(p.regard, p.role).toBe(0);
  });

  it("a peer's younger son: well born, an allowance, a patron at the Admiralty and his family's enemy", () => {
    const c = newCareer("John Carver", "peer");
    expect(c.standing.social).toBe(2);
    expect(c.money.private).toBeGreaterThan(0);
    expect(acquaintance(c, "hatherleigh")!.regard).toBeGreaterThan(0);
    expect(acquaintance(c, "thorpe")!.regard).toBeLessThan(0);
    const grudge = c.ledger.find((e) => e.who === "thorpe");
    expect(grudge).toMatchObject({ kind: "grudge" });
    expect(grudge!.cause.length).toBeGreaterThan(20);
    // Well-born officers defer to him; the tarpaulin master does not.
    expect(personIn(c, "second-lieutenant")!.regard).toBeGreaterThan(0);
    expect(personIn(c, "master")!.regard).toBeLessThan(0);
  });

  it("a merchant's son: trade, capital, a patron in the City, the prize agent he knows, and his father's rivals", () => {
    const c = newCareer("John Carver", "merchant");
    expect(c.standing.social).toBeLessThan(0);
    expect(c.money.private).toBeGreaterThan(newCareer("x", "peer").money.private);
    expect(acquaintance(c, "fenwick")!.regard).toBeGreaterThan(0);
    expect(acquaintance(c, "pratt")!.regard).toBeGreaterThan(0);
    expect(acquaintance(c, "van-hoorn")!.regard).toBeLessThan(0);
    expect(c.ledger.find((e) => e.who === "van-hoorn")).toMatchObject({ kind: "grudge" });
    expect(personIn(c, "master")!.regard).toBeGreaterThan(0);
    expect(personIn(c, "first-lieutenant")!.regard).toBeLessThan(0);
  });

  it("each background has a title and a line to choose it by", () => {
    expect(BACKGROUNDS.map((b) => b.id)).toEqual(["parson", "peer", "merchant"]);
    for (const b of BACKGROUNDS) {
      expect(b.title.length, b.id).toBeGreaterThan(5);
      expect(b.line.length, b.id).toBeGreaterThan(30);
    }
  });

  it("no person ashore has a name of O'Brian's, or another's in the career", () => {
    const theirs = /aubrey|maturin|pullings|mowett|babbington|bonden|killick|dillon|marshall|stourton|hollom|goodridge|harte|surprise|sophie/i;
    for (const bg of ["parson", "peer", "merchant"] as const) {
      const c = newCareer("", bg);
      const surnames = [...c.people, ...c.ashore].map((p) => p.short.split(" ").at(-1)!);
      expect(new Set(surnames).size, bg).toBe(surnames.length);
      for (const p of c.ashore) expect(`${p.name} ${p.who}`, p.id).not.toMatch(theirs);
    }
  });

  it("a version 1 save is brought up: a parson's son, standing ordinary, the first command counted from what it holds", () => {
    const v1 = {
      version: 1, name: "Thomas Hale", rank: "commander", seniority: "the 25th of June, 1794",
      ship: { name: "Pelican", cls: "albatross", armament: "sixteen 32-pounder carronades and two long 6-pounders" },
      people: newCareer("x").people.map(({ regard: _r, ...p }) => p),
      money: { owed: 0, paid: 0 },
      gazetted: ["The Pelican's action with the Vigilante and the Furet, off the Breton coast, 1796"],
      stains: [], patrons: [],
      record: [{ level: "first-command", t: 3000, who: "captain", what: "Vigilante struck to the Pelican" }],
    };
    const c = migrateCareer(structuredClone(v1));
    expect(c.version).toBe(CAREER_VERSION);
    expect(c.background).toBe("parson");
    expect(c.standing).toEqual({ social: 0, seamanship: 0 });
    expect(c.money).toEqual({ owed: 0, paid: 0, private: 0, debt: 0 });
    expect(acquaintance(c, "carrow")).toBeDefined();
    for (const p of c.people) expect(p.regard, p.role).toBe(0);
    expect(c.missions["first-command"]).toMatchObject({ attempts: 1, honest: true, outcome: "gazetted" });
    expect(c.path).toEqual(["inn", "flagship", "letters", "dockyard", "jersey", "passengers", "council", "a-particular-service"]);
    expect(c.gazetted).toEqual(v1.gazetted);
    expect("patrons" in c).toBe(false);
  });

  it("a version 1 save that never played the first command stands at it", () => {
    const v1 = { ...newCareer("Thomas Hale"), version: 1, money: { owed: 0, paid: 0 }, patrons: [] } as Record<string, unknown>;
    for (const k of ["background", "standing", "ashore", "ledger", "fittings", "letters", "missions", "path"]) delete v1[k];
    const c = migrateCareer(v1);
    expect(c.missions).toEqual({});
    expect(c.path).toEqual(["first-command"]);
  });

  it("a version 1 save dismissed the service is ended", () => {
    const v1 = { ...newCareer("Thomas Hale"), version: 1, money: { owed: 0, paid: 0 }, patrons: [],
      stains: ["lost his ship without a fight; dismissed the service"] } as Record<string, unknown>;
    for (const k of ["background", "standing", "ashore", "ledger", "fittings", "letters", "missions", "path"]) delete v1[k];
    const c = migrateCareer(v1);
    expect(c.missions["first-command"]).toMatchObject({ outcome: "dismissed" });
    expect(c.ended).toMatch(/dismissed/);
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
