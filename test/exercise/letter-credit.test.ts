/** To whom the day is owing (the user, 2026-12-24): one or two officers named from a list of what each did, or the captain himself. */
import { describe, expect, it } from "vitest";
import { newCareer } from "../../src/exercise/career.ts";
import { dayOf, eveningFrame, sayEvening, startEvening, typed, type Evening } from "../../src/exercise/evening.ts";
import { clerks, readLetter, saidOf } from "../../src/exercise/letter.ts";
import { aboard, answerTo, CREDIT_PARTS, effectsOf, mattersOf, naming, officersOf, wordingsOf, type LetterDay } from "../../src/exercise/letter-words.ts";
import { applyEffects } from "../../src/exercise/scenes.ts";
import { DAY, DAYS } from "../support/letter-days.ts";

const c = newCareer("James Darrow", "parson"), of = (id: string, by: number) => ({ regard: id, by });
const evening = (d: LetterDay = DAY): Evening => startEvening(c, d as Evening["day"]);
const at = (...lines: string[]) => ["", "", "1", ...lines].reduce(sayEvening, evening());
const credited = (e: Evening) => e.said.find((s) => s.matter === "credit");

describe("the officers he may name", () => {
  it("are listed with what each did that day, and nobody twice", () => {
    for (const d of Object.values(DAYS)) {
      const all = officersOf(d, c); expect(new Set(all.map((o) => o.role)).size).toBe(all.length); expect(all.map((o) => o.role).slice(0, 3)).toEqual(["first-lieutenant", "second-lieutenant", "master"]);
      for (const o of all) expect(o.did, o.role).toMatch(/^[A-Z].*\.$/);
      expect(all.some((o) => o.role === "surgeon")).toBe(d.wounded > 0);
    }
    const lisle = (d: LetterDay) => officersOf(d, c)[1]!.did; expect(lisle({ ...DAY, boarded: DAY.struck })).toMatch(/boat/); expect(lisle({ ...DAY, boarded: [] })).toMatch(/guns/);
  });
  it("are put on the paper by name, one or two of them, in the order of their rank", () => {
    expect(naming(["master"], DAY, c).words).toMatch(/^I owe the day to Mr Penhallow, the master, who [^.]*\.$/);
    expect(naming(["master", "first-lieutenant"], DAY, c).words).toMatch(/^I owe the day to Mr Ashby, my first lieutenant, whose guns decided it, and to Mr Penhallow, the master, who [^.]*\.$/);
    expect(naming(["first-lieutenant", "second-lieutenant"], DAY, c).words).toBe(wordingsOf("credit", DAY, c)[0]!.words);
    const none = { ...DAY, struck: [], boarded: [] }; expect(naming(["master"], none, c).words).toBe("Mr Penhallow did all that an officer could do with such a morning.");
  });
  it("are named by a line of the clerk's first wording and who they are; and no more than two", () => {
    expect(credited(at("1 master first-lieutenant"))).toMatchObject({ clerk: 0, named: ["first-lieutenant", "master"], words: expect.stringMatching(/Ashby.*Penhallow/) });
    expect(credited(at("1 penhallow"))!.named).toEqual(["master"]); expect(credited(at("1"))!.words).toMatch(/Ashby.*Lisle/);
    for (const bad of ["1 master surgeon ashby", "1 nobody", "1 purser", "2 master"]) expect(credited(at(bad)), bad).toBeUndefined();
    expect(typed(at(), "1 penhallow rennie")).toBe("1 penhallow rennie"); expect(typed(at(), "1 for the men")).toBe("=1 for the men");
  });
  it("are offered to the page with the wording that names them", () => {
    const f = eveningFrame(at()); expect(f.officers!.map((o) => o.name)).toContain("Mr Penhallow"); expect(f.choices).toHaveLength(4); expect(eveningFrame(at("1")).officers).toBeUndefined();
  });
  it("have the credit of it, each of them, and nobody else: his regard, and his name in print", () => {
    const said = mattersOf(DAY).map((m) => (m === "credit" ? { matter: m, clerk: 0, named: ["master", "surgeon"] as const, words: naming(["master", "surgeon"], DAY, c).words } : clerks(m, 0, DAY, c))) as Parameters<typeof readLetter>[0];
    const r = readLetter(said, DAY, c, null); expect(r).toMatchObject({ credit: "officers", praised: ["master", "surgeon"] });
    const e = effectsOf(r, DAYS.perfect), after = applyEffects(c, e, "test"), who = (role: string) => after.people.find((p) => p.role === role)!;
    expect(e).toEqual(expect.arrayContaining([of("master", 1), of("surgeon", 1)])); expect([who("master").noted, who("surgeon").noted, who("first-lieutenant").noted]).toEqual([1, 1, undefined]);
    // A letter that is not printed is read by nobody but Sir Edmund.
    expect(effectsOf(r, { ...DAY, verdict: "some" }).some((x) => "noted" in x)).toBe(false);
    expect(CREDIT_PARTS.officers(DAYS.perfect, c, r)).toMatch(/gives his officers the day.*the names/); expect(CREDIT_PARTS.officers(DAYS.perfect, c, { ...r, praised: ["master"] })).toMatch(/written the name down/);
  });
  it("are known by their names in his own words, when there is nobody to read them", () => {
    const r = readLetter([clerks("telling", 0, DAY, c), saidOf("credit", "Mr Penhallow laid us alongside her twice, and I never saw it better done.", DAY, c)], DAY, c, null);
    expect(r).toMatchObject({ credit: "officers", praised: ["master"] });
  });
});

describe("the captain's own claim", () => {
  const own = (d: LetterDay) => readLetter(mattersOf(d).map((m) => clerks(m, m === "credit" ? 3 : 0, d, c)), d, c, null);
  it("is offered by the clerk, last, on every kind of day", () => {
    for (const d of Object.values(DAYS)) { const w = wordingsOf("credit", d, c); expect(w).toHaveLength(4); expect(w[3]!.reads).toEqual({ credit: "self" }); expect(w[3]!.words).toMatch(/\bmy(self)?\b/); }
  });
  it("is no matter to Sir Edmund, who expects more of him; and his officers and the people do not like it", () => {
    for (const d of [DAYS.perfect!, DAYS.costly!]) {
      const r = own(d), e = effectsOf(r, d);
      expect(answerTo(r, d, c).paragraphs.join(" ")).toMatch(/confidence/);
      for (const who of ["first-lieutenant", "second-lieutenant", "master"]) expect(e).toContainEqual(of(who, -1));
      expect(e.some((x) => "treatment" in x && x.treatment.by < 0)).toBe(true);
      // Neither for him nor against him with the admiral: what is left is by the rest of the letter, as it is for one that shares it.
      const regard = (k: number) => effectsOf(readLetter(mattersOf(d).map((m) => clerks(m, m === "credit" ? k : 0, d, c)), d, c, null), d).filter((x) => "regard" in x && x.regard === "carrow");
      expect(regard(3)).toEqual(regard(2));
    }
    expect(aboard(own(DAYS.perfect!), DAYS.perfect!, c).join(" ")).toMatch(/Penhallow/);
  });
});
