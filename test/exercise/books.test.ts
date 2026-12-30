/** The scenes the lightbox plays (docs/design/the-lightbox.md): each read through by every way there is, and the engine they are played by. A new book needs no test of its own. */
import { readdirSync } from "node:fs";
import { followedBy } from "../../src/exercise/following.ts";
import { describe, expect, it } from "vitest";
import { BOOKS } from "../../src/exercise/books/index.ts";
import { newCareer } from "../../src/exercise/career.ts";
import { accountsTo } from "../../src/exercise/career-log.ts";
import { begin, beginIn, careerAfter, faultsOf, frameOf, howCome, say, sayingsOf, type Book, type Play } from "../../src/exercise/lightbox.ts";

const PAINTINGS = new Set(readdirSync("tools/scene/public/stills").map((f) => f.replace(/\.webp$/, "")));
/** Plays it by what each thing said does, and where none of those is offered, the first. */
function play(book: Book, facts: Record<string, string>, acts: readonly string[] = []): { p: Play; told: string } {
  let p = begin(book, facts), told = "";
  for (let i = 0; ; i++) {
    const f = frameOf(p); told += [f.answer?.words ?? "", ...f.lines.map((l) => l.words)].join("\n") + "\n"; if (f.end) return { p, told }; if (i > 60) throw new Error("it does not end");
    const n = sayingsOf(p).findIndex((s) => acts.includes(s.act)); p = say(p, n < 0 ? 1 : n + 1);
  }
}

describe.each(Object.entries(BOOKS))("the book of %s", (id, book) => {
  it("is known by its own name, and has nothing wrong in it, whichever way it is gone through", () => { expect(book.id).toBe(id); expect(faultsOf(book, PAINTINGS)).toEqual([]); });
  it("never shows what is kept count of, nor a name not filled in", () => {
    for (const t of book.trials) for (let n = 1; n <= 4; n++) { let p = begin(book, t.facts), i = 0; while (!p.end && i++ < 60) { const f = frameOf(p); expect(JSON.stringify([f.lines, f.says, f.goals.map((g) => g.words)])).not.toMatch(/\{\w+\}|undefined|opinion of [+-]?\d/); p = say(p, Math.min(n, sayingsOf(p).length)); } }
  });
  it("offers no two things of one kind at once", () => { for (const t of book.trials) { let p = begin(book, t.facts); while (!p.end) { const a = sayingsOf(p).map((s) => s.act); expect(new Set(a).size).toBe(a.length); p = say(p, 1); } } });
});

/** A small scene of nothing in particular, to try the engine by. */
const SMALL: Book = {
  id: "small", title: "At the gate", place: "The yard", enter: "Knock", leave: "Go", opens: "gate", gallery: { cross: ["frown", "gate"] }, with: "dow", names: { man: "Mr Dow" }, facts: { late: ["no", "yes"] }, trials: [{ words: "Late", facts: { late: "yes" } }],
  counts: { temper: { from: [{ is: 0, when: { fact: "late", is: "yes" } }, { is: 1 }], least: -1, most: 2 } }, first: "gate",
  moments: {
    gate: { shows: "gate", lines: [{ words: "\"Well?\" says {man}." }], says: [{ act: "asks", words: "The keys, {man}." }, { act: "bangs", words: "(Bang on it again.)", told: "You bang on it again." }], next: [{ to: "in", when: { count: "temper", least: 1 } }, { to: "gate" }] },
    in: { shows: "gate", lines: [{ words: "He gives them." }] }, out: { shows: "cross", lines: [{ words: "The gate is shut." }] },
  },
  acts: { asks: { answers: [{ words: "\"You are late.\"", when: { fact: "late", is: "yes" }, shows: "cross" }, { words: "\"Here.\"" }], changes: [{ count: "temper", by: 1 }] }, bangs: { answers: [{ words: "He looks at you." }], changes: [{ count: "temper", by: -5 }], effects: [{ effect: { ledger: { who: "plymouth", kind: "grudge", cause: "you banged on {man}'s gate" } } }] } },
  cut: { when: { count: "temper", most: -1 }, to: "out", lines: [{ words: "\"Good night,\" says {man}." }] },
  goals: [{ id: "keys", words: "The keys.", when: { count: "temper", least: 1 } }], ends: [{ id: "had", when: { count: "temper", least: 1 }, lines: [] }, { id: "shut", lines: [] }],
  after: [{ effect: { yard: "plymouth", by: -1 }, when: { count: "temper", most: -1 } }],
};
const PICTURES = new Set(["gate", "frown"]);

describe("the engine", () => {
  it("answers by how things stood, and counts what was said, within its bounds", () => {
    const p = say(begin(SMALL, { late: "yes" }), 1), f = frameOf(p); expect(f.answer).toEqual({ words: "\"You are late.\"", shows: ["frown", "gate"] }); expect(p.counts.temper).toBe(1); expect(f.end).toBe("had"); expect(f.goals[0]!.won).toBe(true);
    expect(say(begin(SMALL), 2).counts.temper).toBe(-1);
  });
  it("breaks off when it is to, with what is said then before what is told there", () => { const f = frameOf(say(begin(SMALL), 2)); expect(f.lines.map((l) => l.words)).toEqual(["\"Good night,\" says Mr Dow.", "The gate is shut."]); expect(f.end).toBe("shut"); });
  it("tells what he does as told, and leaves things as they were at a number that is not there", () => { const p = begin(SMALL); expect(frameOf(p).says[1]).toEqual({ words: "(Bang on it again.)", told: "You bang on it again." }); expect(say(p, 3)).toBe(p); expect(say(p, 0)).toBe(p); });
  it("takes a name for itself, and passes over a fact it does not know", () => { const p = begin(SMALL, { late: "perhaps", wind: "east" }, { man: "Mr Finn" }); expect(p.facts).toEqual({ late: "no" }); expect(frameOf(p).lines[0]!.words).toContain("Mr Finn"); });
  it("writes to the career what was said and how it ended, and nothing before then", () => {
    const c = newCareer("James Darrow", "parson"), p = say(begin(SMALL), 2), after = careerAfter(p, c);
    expect(after.ledger.at(-1)).toMatchObject({ cause: "you banged on Mr Dow's gate", when: "small" }); expect(after.yards.plymouth).toBe((c.yards.plymouth ?? 0) - 1); expect(careerAfter(begin(SMALL), c)).toEqual(c);
  });
  it("finds what is wrong with a book", () => {
    const wrong = (o: Partial<Book>) => faultsOf({ ...SMALL, ...o }, PICTURES).join("; "); expect(wrong({})).toBe("");
    expect(wrong({ opens: "door" })).toMatch(/no painting door/); expect(wrong({ names: {} })).toMatch(/nobody is called \{man\}/); expect(wrong({ ends: [...SMALL.ends, { id: "never", lines: [] }] })).toMatch(/never: it never ends so/);
    expect(wrong({ moments: { ...SMALL.moments, attic: { shows: "gate", lines: [{ words: "Dust." }] } } })).toMatch(/attic: nobody comes to it/); expect(wrong({ trials: [{ words: "x", facts: { late: "very" } }] })).toMatch(/late is never very/);
    const round = { ...SMALL.moments, gate: { ...SMALL.moments.gate!, next: [{ to: "gate" }] } }; expect(wrong({ moments: round })).toMatch(/nobody comes to it|never ends/);
    expect(wrong({ acts: { asks: SMALL.acts.asks! } })).toMatch(/nothing answers bangs/); expect(wrong({ acts: { ...SMALL.acts, asks: { ...SMALL.acts.asks!, answers: [SMALL.acts.asks!.answers[0]!] } } })).toMatch(/asks is not answered/);
  });
});

describe("the talk with Sir Edmund", () => {
  const { flagship } = BOOKS as { flagship: Book }, DAYS = flagship.facts.day!;
  it("comes to the packet on the table by every way, once, and he goes back to his windows", () => {
    for (const day of DAYS) for (const a of [["waits"], ["sits", "excuses"], ["owns", "ship"]]) { const { p, told } = play(flagship, { day }, a); expect(p.at).toBe("orders"); expect(told.match(/He takes a packet/g)).toHaveLength(1); expect(told).toMatch(/gone back to the windows/); }
  });
  it("gives a captain he thinks well of what he asks for the ship, and one he does not, nothing; and never more than two things", () => {
    const good = play(flagship, { day: "notable" }, ["waits", "owns", "credits", "little", "ship"]).p, bad = play(flagship, { day: "poor" }, ["sits", "excuses", "curious", "himself"]).p;
    expect(good.end).toBe("well"); expect(good.counts.marines).toBe(1); expect(bad.end).toBe("want"); expect(bad.counts.gifts).toBe(0);
    for (const day of DAYS) for (const a of [["owns", "credits", "yard", "ship"], ["yard", "nothing"]]) expect(play(flagship, { day }, a).p.counts.gifts).toBeLessThanOrEqual(2);
  });
  it("does not ask after Mr Ashby when there is no letter to name him in, and keeps a letter that was not true", () => {
    expect(play(flagship, { day: "skipped" }).told).not.toMatch(/first lieutenant\?|name your first lieutenant/); expect(play(flagship, { day: "notable" }).p.passed).toContain("ashby");
    for (const day of DAYS) expect(play(flagship, { day }, ["sits", "excuses"]).told.includes("I shall keep your letter"), day).toBe(day === "false");
  });
  it("has him turn from the windows once, and over his papers when he is told of as writing", () => {
    const shown = (a: string[]) => { let p = begin(flagship, { day: "notable" }); const out: string[][] = []; while (!p.end) { p = say(p, Math.max(0, sayingsOf(p).findIndex((s) => a.includes(s.act))) + 1); out.push([...(frameOf(p).answer?.shows ?? [])]); } return out; };
    for (const a of [["waits"], ["speaks"], ["sits"]]) { const s = shown(a); expect(s[0]).toEqual(["carrow-turning"]); expect(s.slice(1).flat()).not.toContain("carrow-turning"); } expect(shown(["yard"]).at(-2)![0]).toBe("carrow-reading");
  });
  it("lends the marines, and the career has them, and what is owed for them", () => {
    const c = newCareer("James Darrow", "parson"), after = careerAfter(play(flagship, { day: "notable" }, ["waits", "owns", "credits", "little", "ship"]).p, c), was = c.ashore.find((a) => a.id === "carrow"), now = after.ashore.find((a) => a.id === "carrow");
    expect(after.fittings.join()).toMatch(/marines/); expect(after.ledger.some((l) => l.who === "carrow" && l.kind === "he-owes")).toBe(true); expect(after.people.find((p) => p.role === "first-lieutenant")!.regard).toBe(c.people.find((p) => p.role === "first-lieutenant")!.regard + 1);
    if (was) expect(now!.regard).toBe(was.regard + 1);
  });
});

describe("how a scene is come to, from mission 2 on (T219)", () => {
  const c = { ...newCareer("James Darrow", "parson"), service: { pilot: "smuggler" as const } };
  const book: Book = { ...SMALL, facts: { ...SMALL.facts, pilot: ["none", "aboard"] }, names: { man: "Mr Dow", first: "Mr Brown" }, known: { pilot: [{ is: "aboard", when: { service: "pilot", is: "smuggler" } }] }, called: { first: { post: "first-lieutenant" } } };
  it("reads what was arranged for the service, and names a man by the post he holds", () => {
    const { facts, names } = howCome(book, c); expect(facts.pilot).toBe("aboard"); expect(names.first).toBe(c.people.find((p) => p.role === "first-lieutenant")!.short);
    expect(howCome(book, newCareer("James Darrow", "parson")).facts.pilot).toBeUndefined();
  });
  it("what is said to somebody else is heard by him, and not by whom the scene is with", () => {
    const aside: Book = { ...SMALL, acts: { ...SMALL.acts, bangs: { ...SMALL.acts.bangs!, with: "first-lieutenant" } } }, after = careerAfter(say(begin(aside), 2), newCareer("James Darrow", "parson")), said = after.log.events.find((e) => e.kind === "said")!;
    expect(said.who).toEqual(["first-lieutenant"]); expect(accountsTo(after, "first-lieutenant", said.id)).toHaveLength(1); expect(accountsTo(after, "dow", said.id)).toHaveLength(0);
  });
});

describe("the scenes of mission 2, with a man in Mr Ashby's place (the newcomer's play, 2026-12-28)", () => {
  const without = () => { const c = newCareer("James Darrow", "parson"); return { ...c, people: c.people.map((p) => (p.role === "first-lieutenant" ? { ...p, name: "Mr William Sayle", short: "Mr Sayle" } : p)) }; };
  const shown = (c: ReturnType<typeof without>, book: Book, last: string) => { let p = beginIn(book, c), all: unknown[] = []; while (!p.end) { const says = sayingsOf(p), n = says.findIndex((s) => s.act === last); all.push(frameOf(p)); p = say(p, n < 0 ? says.length : n + 1); } return JSON.stringify([...all, frameOf(p)]); };
  it("no picture of Mr Ashby is up on the passengers' evening, nor has the new man sailed two years with the boatswain", () => {
    const ashby = shown(newCareer("James Darrow", "parson"), BOOKS.passengers!, "tellsNone"), sayle = shown(without(), BOOKS.passengers!, "tellsNone");
    expect(ashby).toMatch(/ashby-evening/); expect(ashby).toMatch(/sailed with him for two years/);
    expect(sayle).toMatch(/Mr Sayle waits until/); expect(sayle).not.toMatch(/ashby-|Mr Ashby|two years/);
  });
  it("Mr Lisle, moved up, is seen in his own pictures at the gangway and at supper; and where a stranger has the place, nobody is seen in it (T286)", () => {
    const c = newCareer("James Darrow", "parson"), all = (x: typeof c) => shown(x, BOOKS.passengers!, "goodnight") + shown(x, BOOKS.passengers!, "tellsNone");
    const ashby = all(c), lisle = all(followedBy(c, "up")), sayle = all(followedBy(c, "over"));
    expect(ashby).toMatch(/"gangway-lantern"/); expect(ashby).toMatch(/"supper-table"/); expect(ashby).not.toMatch(/-lisle"/);
    expect(lisle).toMatch(/"gangway-lantern-lisle"/); expect(lisle).toMatch(/"supper-table-lisle"/); expect(lisle).not.toMatch(/"(gangway-lantern|supper-table)"/);
    expect(sayle).not.toMatch(/"(gangway-lantern|supper-table)(-lisle)?"/); expect(sayle).toMatch(/"gangway-count"/); expect(sayle).toMatch(/"supper-count"/);
  });
  it("Sir Edmund does not tell a man to sit down who is in the chair", () => {
    const c = newCareer("James Darrow", "parson");
    for (const [facts, act] of [[{}, "sits"], [{ day: "poor" }, "sits"]] as const) {
      const p = begin(BOOKS.flagship!, { ...howCome(BOOKS.flagship!, c).facts, ...facts }), f = frameOf(say(p, sayingsOf(p).findIndex((s) => s.act === act) + 1));
      expect(f.lines.map((l) => l.words).join(" ")).not.toMatch(/Sit down/);
      expect(f.lines[0]!.words).toMatch(/^["A-Z]/);
    }
    const p = begin(BOOKS.flagship!, {}), f = frameOf(say(p, 1));
    expect(f.lines.map((l) => l.words).join(" ")).toMatch(/Sit down/);
  });
});
