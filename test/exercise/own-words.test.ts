/** The captain's own words in a scene of the lightbox (T219, the-lightbox.md, "In his own words"): a moment that will hear them, what they are taken to mean, and what is done when nobody can tell. */
import { describe, expect, it } from "vitest";
import type { Ask } from "../../src/core/questions.ts";
import { newCareer } from "../../src/exercise/career.ts";
import { begin, careerAfter, faultsOf, frameOf, hear, play as replay, say, type Book, type Play } from "../../src/exercise/lightbox.ts";
import { aboutOf, meantBy, questionsOf, readIn } from "../../src/exercise/own-words.ts";

const GATE: Book = {
  id: "gate", title: "At the gate", place: "The yard", enter: "Knock", leave: "Go", opens: "gate", gallery: {}, with: "dow", names: { captain: "Darrow", man: "Mr Dow" }, facts: { late: ["no", "yes"] }, trials: [],
  counts: { keys: { from: 0 }, price: { from: 0 } }, first: "gate",
  moments: {
    gate: {
      shows: "gate", lines: [{ words: "\"Well, Captain {captain}?\" says {man}." }],
      says: [{ act: "asks", words: "The keys, {man}." }, { act: "leaves", words: "Another day, then." }],
      own: {
        matter: "{man} keeps the gate. Captain {captain} wants his keys.",
        means: [{ act: "asks", meant: "Asking for the keys.", sure: 0.5 }, { act: "leaves", meant: "Going away without them.", check: { words: "\"You are going, then?\" says {man}." } }, { act: "pays", meant: "Offering money for them.", when: { fact: "late", is: "yes" } }, { act: "swears", meant: "Insulting him." }, { act: "wonders", meant: "Asking why it is shut." }],
        unsure: [{ words: "\"How do you mean?\" says {man}." }, { words: "\"The keys, or not?\"", shows: "frown" }], beside: [{ words: "\"I dare say,\" says {man}." }],
      },
      next: [{ to: "in", when: { count: "keys", least: 1 } }, { to: "out", when: { count: "price", least: 1 } }, { to: "gate", when: { count: "price", most: -1 } }, { to: "out" }],
    },
    in: { shows: "gate", lines: [{ words: "He gives them." }] }, out: { shows: "gate", lines: [{ words: "The gate is shut." }] },
  },
  acts: { wonders: { stays: true, answers: [{ words: "\"Orders,\" says {man}." }], again: { words: "\"Orders, I said.\"" }, effects: [{ effect: { yard: "plymouth", by: -1 } }] }, asks: { answers: [{ words: "\"Here.\"" }], changes: [{ count: "keys", by: 1 }] }, leaves: { answers: [{ words: "He nods." }] }, pays: { answers: [{ words: "\"Thank you.\"" }], changes: [{ count: "keys", by: 1 }] }, swears: { answers: [{ words: "He shuts it." }], effects: [{ effect: { ledger: { who: "plymouth", kind: "grudge", cause: "you swore at {man}" } } }] } },
  goals: [], ends: [{ id: "over", lines: [] }], after: [],
};
const PICTURES = new Set(["gate", "frown"]);
/** Jev's answer, so sure of each; the rest shared out over nothing. */
const answer = (p: Record<string, number>, sense = 0.95) => ({ meant: { choice: Object.entries(p).sort((a, b) => b[1] - a[1])[0]![0], probabilities: p }, sense });

describe("a moment that hears the captain's own words", () => {
  it("does what they were taken to mean, in his own words, as if it had been one of those written there", () => {
    const p = hear(begin(GATE), { words: "Give me my keys, you rogue", act: "asks" }), f = frameOf(p);
    expect(f.answer!.words).toBe("\"Here.\""); expect(p.at).toBe("in"); expect(p.end).toBe("over"); expect(p.said).toMatchObject([{ moment: "gate", act: "asks", words: "Give me my keys, you rogue", own: true }]);
  });
  it("reaches what is not written there, and only when it may be meant", () => {
    expect(hear(begin(GATE, { late: "yes" }), { words: "Here is a guinea", act: "pays" }).counts.keys).toBe(1);
    const no = hear(begin(GATE), { words: "Here is a guinea", act: "pays" }); expect(no.at).toBe("gate"); expect(no.counts.keys).toBe(0); expect(frameOf(no).answer!.words).toMatch(/How do you mean/);
  });
  it("is asked what he means when nobody can tell, a little differently each time; and nothing is told again, granted or written down", () => {
    let p = hear(begin(GATE), { words: "The fish are high", act: null }); const f = frameOf(p);
    expect(f.answer!.words).toBe("\"How do you mean?\" says Mr Dow."); expect(f.lines).toEqual([]); expect(f.says).toHaveLength(2); expect(p.said).toEqual([]); expect(p.counts).toEqual({ keys: 0, price: 0 });
    p = hear(p, { words: "Eh", act: null }); expect(frameOf(p).answer).toEqual({ words: "\"The keys, or not?\"", shows: ["frown"] }); expect(frameOf(hear(p, { words: "Eh", act: null })).answer!.words).toMatch(/or not/);
    expect(frameOf(say(p, 1)).lines.map((l) => l.words)).toEqual(["He gives them."]);
  });
  it("asks him outright whether he means it, when he seems to have decided and it is not certain; and nothing is done until he has said", () => {
    const p = hear(begin(GATE), { words: "I'll be off, maybe", act: null, seems: "leaves" }); expect(frameOf(p).answer!.words).toBe("\"You are going, then?\" says Mr Dow."); expect(p.said).toEqual([]); expect(p.checked).toBe("leaves");
    expect(aboutOf(p, "Yes").said_to_the_captain).toBe("\"You are going, then?\" says Mr Dow."); expect(aboutOf(p, "Yes").earlier).toMatch(/Well, Captain Darrow/); expect(meantBy(p, answer({ leaves: 0.6 }), 1)).toEqual({ act: "leaves" }); expect(meantBy(p, answer({ asks: 0.45, leaves: 0.4 }), 1).act).toBeNull();
    // It is that one thing that he was asked, and only just now.
    expect(hear(p, { words: "Eh", act: null }).checked).toBeUndefined(); expect(say(p, 1).checked).toBeUndefined();
    // With nothing to ask him outright in, he is asked as if he had not been made out.
    expect(frameOf(hear(begin(GATE), { words: "Swine", act: null, seems: "swears" })).answer!.words).toMatch(/How do you mean/);
  });
  it("answers sense that nobody foresaw for what it was, and grants nothing by it", () => { const p = hear(begin(GATE), { words: "A cold night", act: null, beside: true }); expect(frameOf(p).answer!.words).toBe("\"I dare say,\" says Mr Dow."); expect(p.at).toBe("gate"); });
  it("is played again from what was said, by numbers and in words alike, with nobody asked", () => {
    const p = replay(begin(GATE), [{ words: "Eh", act: null }, { words: "Out with them", act: "asks" }]); expect(p.end).toBe("over"); expect(replay(begin(GATE), [1]).end).toBe("over");
  });
  it("answers a question where he stands, telling nothing over again; and asked the same again, says so and is moved by it no more", () => {
    const once = hear(begin(GATE), { words: "Why is it shut?", act: "wonders" }), f = frameOf(once); expect(f.answer!.words).toBe("\"Orders,\" says Mr Dow."); expect(f.lines).toEqual([]); expect(f.says).toHaveLength(2); expect(f.own).toBe(true); expect(once.said[0]!.effects).toHaveLength(1);
    const twice = hear(once, { words: "But why?", act: "wonders" }); expect(frameOf(twice).answer!.words).toBe("\"Orders, I said.\""); expect(twice.said[1]!.effects).toEqual([]); expect(frameOf(say(twice, 1)).lines).toHaveLength(1);
  });
  it("leaves alone a moment that does not hear them", () => { const p = say(begin(GATE), 1); expect(hear(p, { words: "x", act: "asks" })).toBe(p); });
  it("tells the page that they may be said, where they may", () => { expect(frameOf(begin(GATE)).own).toBe(true); expect(frameOf(say(begin(GATE), 1)).own).toBeUndefined(); });
  it("writes them in the career's log as he said them", () => {
    const c = newCareer("Thomas Hale"), after = careerAfter(hear(begin(GATE), { words: "My keys", act: "asks" }), c); expect(after.log.events.find((e) => e.kind === "said")).toMatchObject({ choice: { moment: "gate", taken: "My keys" }, facts: { act: "asks", own: true } });
  });
  it("is read through with the rest of the book: whatever is written there may be said in other words, and every meaning is answered", () => {
    const wrong = (own: Partial<NonNullable<Book["moments"][string]["own"]>>) => faultsOf({ ...GATE, moments: { ...GATE.moments, gate: { ...GATE.moments.gate!, own: { ...GATE.moments.gate!.own!, ...own } } } }, PICTURES).join("; "), { means } = GATE.moments.gate!.own!;
    expect(wrong({})).toBe(""); expect(wrong({ means: means.slice(1) })).toMatch(/gate: asks is written there, and may not be said in other words/); expect(wrong({ means: [...means, { act: "sings", meant: "Singing." }] })).toMatch(/gate: nothing answers sings/);
    expect(wrong({ unsure: [] })).toMatch(/gate: he has nothing to say to what he cannot make out/); expect(wrong({ beside: [{ words: "x", when: { fact: "late", is: "yes" } }] })).toMatch(/gate: he has nothing to say to what nobody foresaw/); expect(wrong({ means: means.filter((m) => m.act !== "swears") })).toMatch(/swears: nobody does it/);
  });
});

describe("how his own words are read", () => {
  const p = begin(GATE), asked = (a: ReturnType<typeof answer> | null, seen: unknown[] = []): Ask => (async (about: unknown, q: unknown) => { seen.push([about, q]); return a; }) as unknown as Ask;
  it("asks which of the meanings of that moment it is, and leaves out what cannot be meant there", () => {
    const q = questionsOf(p)!; expect(Object.keys(q.meant.criteria)).toEqual(["asks", "leaves", "swears", "wonders", "unforeseen", "unclear"]); expect(Object.keys(questionsOf(begin(GATE, { late: "yes" }))!.meant.criteria)).toContain("pays"); expect(questionsOf(say(p, 1))).toBeNull();
  });
  it("sends the matter, what was said to him and what he says, and never the captain's own name from the career", () => {
    const about = aboutOf(begin(GATE, {}, { captain: "Hale", man: "Mr Finn" }), "My keys"); expect(about).toEqual({ the_matter: "Mr Finn keeps the gate. Captain Darrow wants his keys.", said_to_the_captain: "\"Well, Captain Darrow?\" says Mr Finn.", captain_answers: "My keys" });
  });
  it("carries out what was surely meant, and never what was only likely", () => {
    const of = (x: Parameters<typeof answer>[0], sense?: number) => Array.from({ length: 200 }, (_, s) => meantBy(p, answer(x, sense), s));
    expect(of({ asks: 0.9, leaves: 0.1 }).every((r) => r.act === "asks")).toBe(true); expect(of({ asks: 0.45, leaves: 0.35, swears: 0.2 }).every((r) => r.act === null)).toBe(true);
    const torn = of({ asks: 0.6, leaves: 0.4 }).map((r) => r.act); expect(new Set(torn)).toEqual(new Set(["asks", null])); const n = torn.filter((a) => a === "asks").length; expect(n).toBeGreaterThan(90); expect(n).toBeLessThan(150);
    // A question that he only answers may be taken more lightly than what moves anything.
    expect(of({ wonders: 0.6, asks: 0.1 }).every((r) => r.act === null)).toBe(true); expect(meantBy(begin({ ...GATE, acts: { ...GATE.acts, wonders: { stays: true, answers: [{ words: "x" }] } } }), answer({ wonders: 0.6 }), 1).act).toBe("wonders"); expect(of({ leaves: 0.7 }).every((r) => r.act === null && r.seems === "leaves")).toBe(true); expect(of({ leaves: 0.85 }).every((r) => r.act === "leaves")).toBe(true);
    expect(of({ swears: 0.7, asks: 0.1 }).every((r) => r.act === null)).toBe(true); expect(of({ swears: 0.9 }).every((r) => r.act === "swears")).toBe(true);
    expect(of({ unforeseen: 0.9 })[0]).toEqual({ act: null, beside: true }); expect(of({ unforeseen: 0.4, asks: 0.1 })[0]).toEqual({ act: null, beside: true }); expect(of({ unclear: 0.9 })[0]).toEqual({ act: null }); expect(of({ asks: 0.9 }, 0.05)[0]).toEqual({ act: null });
  });
  it("reads the same words the same way in the same career", async () => {
    const torn = asked(answer({ asks: 0.6, leaves: 0.4 })), one = await readIn(p, "  My   keys ", torn, 7); expect(one).toMatchObject({ words: "My keys" }); for (let i = 0; i < 5; i++) expect(await readIn(p, "My keys", torn, 7)).toEqual(one);
  });
  it("is nothing when nobody can be asked, when he says nothing, and where they are not heard", async () => { expect(await readIn(p, "My keys", asked(null), 1)).toBeNull(); expect(await readIn(p, "  ", asked(answer({ asks: 1 })), 1)).toBeNull(); expect(await readIn(say(p, 1), "My keys", asked(answer({ asks: 1 })), 1)).toBeNull(); });
  it("sends no more than he could well say", async () => { const seen: unknown[] = []; await readIn(p, "x".repeat(5000), asked(null, seen), 1); expect((seen[0] as [{ captain_answers: string }])[0].captain_answers.length).toBeLessThanOrEqual(600); });
});
