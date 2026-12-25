/** The captain's letter read (T200, W1 and W2): the questions, the cuts, the clerk's wordings and Sir Edmund's answer, with no call to Jev. */
import { describe, expect, it } from "vitest";
import type { Answers, Questions } from "../../src/core/questions.ts";
import { newCareer } from "../../src/exercise/career.ts";
import { bodyOf, cellsOf, clerks, countsTheKilled, CUTS, fairly, guardAsked, letterAsked, namedIn, nearest, readLetter, saidOf, unsendable, wantsIn, type LetterAnswers, type Said } from "../../src/exercise/letter.ts";
import { aboard, answerTo, effectsOf, springOf, mattersOf, printed, wordingsOf, type LetterDay, type LetterReading, type Matter } from "../../src/exercise/letter-words.ts";
import { applyEffects } from "../../src/exercise/scenes.ts";
import { DAY, DAYS } from "../support/letter-days.ts";

const c = newCareer("James Darrow", "parson");
/** A letter in the clerk's words, with some of its matters given by the captain. */
const letter = (d: LetterDay, own: Partial<Record<Matter, string>> = {}, ks: Partial<Record<Matter, number>> = {}): Said[] =>
  mattersOf(d).map((m) => (own[m] !== undefined ? saidOf(m, own[m]!, d, c) : clerks(m, ks[m] ?? 0, d, c)));
/** Jev's answers, made up: each choice as sure as `p`. */
const jev = (o: { chief?: string; p?: number; boast?: number; humble?: number; fault?: string; ask?: string; dead?: number; praise?: Record<string, number> } = {}): LetterAnswers => {
  const sure = (x: string) => ({ choice: x, probabilities: { [x]: o.p ?? 0.95 } });
  return { chief: sure(o.chief ?? "nobody"), boast: o.boast ?? 0, humble: o.humble ?? 0, fault: sure(o.fault ?? "not_said"), ask: sure(o.ask ?? "nothing"), dead: o.dead ?? 0, ...Object.fromEntries(Object.entries(o.praise ?? {}).map(([k, v]) => [`praise_${k}`, v])) } as unknown as LetterAnswers;
};

describe("the clerk's wordings", () => {
  it("need no answers: each carries its own reading, on every kind of day", () => {
    for (const d of Object.values(DAYS)) for (const m of mattersOf(d)) for (const k of [0, 1, 2]) {
      const r = readLetter(letter(d, {}, { [m]: k }), d, c, null), its = wordingsOf(m, d, c)[k]!.reads;
      for (const [row, cell] of Object.entries(its)) if (row !== "praised") expect(r[row as keyof LetterReading], `${m} ${k}`).toBe(cell);
      for (const who of its.praised ?? []) expect(r.praised).toContain(who);
    }
  });
  it("typed out word for word are still the clerk's", () => {
    const w = wordingsOf("credit", DAY, c)[1]!.words;
    expect(saidOf("credit", `  ${w.replace(" ", "   ")} `, DAY, c)).toEqual({ matter: "credit", words: w, clerk: 1 });
    expect(saidOf("credit", `${w} Mostly.`, DAY, c).clerk).toBeUndefined();
  });
});

describe("reading what the captain wrote", () => {
  it("cuts each scale where the trial put the cut", () => {
    const at = (o: Parameters<typeof jev>[0]) => cellsOf(jev(o), "", DAY);
    expect([0, CUTS.boast - 0.01, CUTS.boast].map((boast) => at({ boast }).manner)).toEqual(["plain", "plain", "boastful"]);
    expect(at({ humble: 0.8 }).manner).toBe("humble");
    expect(at({ chief: "self", p: 0.61 }).credit).toBe("self");
    expect(["not_said", "own_fault", "reason", "other", "denied"].map((fault) => at({ fault }).fault)).toEqual(["leftout", "owned", "excused", "blamed", "denied"]);
    expect([0, 1, 1.9].map((dead) => at({ dead }).dead)).toEqual(["unsaid", "form", "felt"]);
  });
  it("finds the count of the killed itself, in figures and in words, and not in a time or in the enemy's", () => {
    expect(countsTheKilled("Killed four, wounded nine.", 4)).toBe(true);
    expect(countsTheKilled("4 dead 9 wounded.", 4)).toBe(true);
    expect(countsTheKilled("Our loss is twenty-one killed.", 21)).toBe(true);
    expect(countsTheKilled("She struck after four broadsides. We lost no one I would name.", 4)).toBe(false);
  });
  it("takes his word where he wrote, and the clerk's where he did not", () => {
    const r = readLetter(letter(DAY, { credit: "I did it." }, { fault: 0, dead: 1 }), DAY, c, jev({ chief: "self", fault: "own_fault", dead: 1 }));
    expect(r).toMatchObject({ credit: "self", fault: "owned", dead: "felt", asked: "nothing" });
  });
  it("lets what he wrote elsewhere overturn the clerk's silence only when it is plain", () => {
    const own = letter(DAY, { telling: "Both of the escort struck to me." }, { fault: 2 });
    expect(readLetter(own, DAY, c, jev({ fault: "denied" })).fault).toBe("denied");
    expect(readLetter(own, DAY, c, jev({ fault: "denied", p: 0.7 })).fault).toBe("leftout");
  });
  it("praises the officers he praises, and not those he only names", () => {
    const own = letter(DAY, { credit: "Ashby laid the guns. The master was slow, and so was Mr Penhallow's mate." });
    expect(namedIn(bodyOf(own).join(" "), c)).toEqual(["first-lieutenant", "master"]);
    expect(readLetter(own, DAY, c, jev({ praise: { "first-lieutenant": 0.9, master: 0.1 } })).praised).toEqual(["first-lieutenant"]);
  });
  it("with no answer, reads his words by the clerk's wording nearest to them", () => {
    const words = "The people stood to their guns as if they had been years together, God bless them.";
    expect(nearest(saidOf("credit", words, DAY, c), DAY, c).reads.credit).toBe("people");
    expect(readLetter(letter(DAY, { credit: words }), DAY, c, null).credit).toBe("people");
  });
  it("asks only about what this day has: no dead where none was killed, no fault where nothing went wrong", () => {
    const asked = (d: LetterDay) => Object.keys(letterAsked(letter(d), d, c).questions);
    expect(asked(DAYS.costly)).toEqual(expect.arrayContaining(["chief", "boast", "fault", "dead", "praise_first-lieutenant"]));
    expect(asked(DAYS.perfect)).not.toContain("fault"); expect(asked(DAYS.perfect)).not.toContain("dead");
    expect(Object.keys(guardAsked(letter(DAY)).questions)).toEqual(["insult", "threat", "nonsense"]);
    expect(Object.keys(guardAsked(letter(DAY), c, "Mr Lisle was slow.").questions)).toContain("scold_second-lieutenant");
    const ofAshby = [saidOf("credit", "Mr Ashby was slow.", DAY, c)];
    expect(Object.keys(guardAsked(ofAshby, c).questions)).toEqual(["insult", "threat", "nonsense", "scold_first-lieutenant"]);
  });
  it("is stopped by an insult, a threat or nonsense, and by nothing a good letter scored", () => {
    const guard = (o: object) => unsendable({ insult: 0, threat: 0, nonsense: 0, ...o } as Answers<Questions> as never);
    expect(guard({ insult: 0.77 })).toBe(true); expect(guard({ nonsense: 0.99 })).toBe(true); expect(guard({ nonsense: 0.9 })).toBe(false); expect(guard({ insult: 0.59 })).toBe(false);
  });
});

const ROWS = { manner: ["humble", "plain", "boastful"], credit: ["self", "officers", "people", "fortune", "shared", "none"], fault: ["owned", "excused", "blamed", "leftout", "denied"], dead: ["felt", "form", "unsaid"], asked: ["nothing", "ashby", "ship", "people", "self"] } as const;
/** Every reading a day's letter can have. */
function* readings(d: LetterDay): Generator<LetterReading> {
  const fault = mattersOf(d).includes("fault") ? ROWS.fault : ["clear" as const], dead = d.killed ? ROWS.dead : ["nobody" as const];
  for (const manner of ROWS.manner) for (const credit of ROWS.credit) for (const f of fault) for (const x of dead) for (const asked of ROWS.asked) for (const length of [90, 400])
    yield { manner, credit, fault: f, dead: x, asked, praised: credit === "officers" ? ["first-lieutenant"] : [], length };
}

describe("the clerk's fair copy", () => {
  it("puts right the capitals and the last stop, as any clerk would, and leaves the words alone", () => {
    expect(fairly("he was slow, the lazy sod, damn him")).toBe("He was slow, the lazy s\u2014d, d\u2014n him.");
    expect(fairly("nothing for me. shoes for the boys, if i may ask")).toBe("Nothing for me. Shoes for the boys, if I may ask.");
    expect(fairly("I lost her!")).toBe("I lost her!");
    expect(fairly("I lost four men,")).toBe("I lost four men.");
    expect(fairly("We took 4 guns and 1.5 tons of powder. they were wet")).toBe("We took 4 guns and 1.5 tons of powder. They were wet.");
    for (const d of Object.values(DAYS)) for (const m of mattersOf(d)) for (const w of wordingsOf(m, d, c)) expect(fairly(w.words)).toBe(w.words);
  });
});

describe("Sir Edmund's answer", () => {
  it("does not call a day little on which a ship was taken, and does not run the dead and the yard together", () => {
    const r: LetterReading = { manner: "plain", credit: "officers", fault: "excused", dead: "felt", asked: "ship", praised: ["first-lieutenant"], length: 90 }, a = answerTo(r, DAYS.costly, c).paragraphs;
    expect(a.join(" ")).not.toContain("little was done"); expect(answerTo(r, DAYS.none, c).paragraphs.join(" ")).toContain("little was done");
    expect(a.at(-2)).toMatch(/^The yard/);
  });
  it("is whole for every reading of every kind of day: no gap, no broken word, and effects the career takes", () => {
    const bad: string[] = [];
    for (const [name, d] of Object.entries(DAYS)) for (const r of readings(d)) {
      const a = answerTo(r, d, c), text = [...a.paragraphs, a.postscript ?? ""].join("\n");
      if (!a.paragraphs.length || a.paragraphs.some((p) => !p.trim()) || /undefined|NaN|\bnull\b|\[object| {2}|\.\.| \./.test(text)) bad.push(`${name}: ${text}`);
      applyEffects(c, effectsOf(r, d), "test");
    }
    expect(bad.slice(0, 3)).toEqual([]);
  });
  it("differs with every row: no cell reads like its neighbour, on a good day", () => {
    const base: LetterReading = { manner: "plain", credit: "none", fault: "excused", dead: "form", asked: "ship", praised: [], length: 90 };
    for (const [row, cells] of Object.entries(ROWS)) {
      const said = cells.map((x) => JSON.stringify(answerTo({ ...base, [row]: x }, DAY, c)));
      expect(new Set(said).size, row).toBe(cells.length);
    }
  });
  it("finds what is asked for by name", () => {
    expect(wantsIn("Please send us a second surgeon if you can spare one, and some weeks in port so the wounded can go ashore. And give Mr Ashby a ship of his own one day.")).toEqual(["ashby", "surgeon", "wounded", "rest"]);
    expect(wantsIn("I'd like fresh food for the wounded, please, and a chance to go back out and finish the job.")).toEqual(["wounded", "cruise"]);
    expect(wantsIn("I beg that the widows may be looked to.")).toEqual(["families"]);
    expect(wantsIn("Nothing, sir, but a new foretopmast.")).toEqual([]);
  });
  it("shares the credit only when it is given away, if nobody is likely enough", () => {
    const credit = (p: Record<string, number>, scold = 0) => cellsOf({ ...jev(), chief: { choice: Object.keys(p)[0], probabilities: { nobody: 0, everyone: 0, people: 0, officers: 0, self: 0, fortune: 0, ...p } }, "scold_first-lieutenant": scold } as unknown as LetterAnswers, "", DAY).credit;
    expect(credit({ officers: 0.35, people: 0.28, nobody: 0.17 })).toBe("shared");
    expect(credit({ self: 0.5, officers: 0.43 })).toBe("self");
    expect(credit({ officers: 0.32, nobody: 0.3, people: 0.11 }, 0.9)).toBe("none");
  });
  it("answers a captain who finds fault with his first lieutenant, whose log it is, and lets the man hear of it", () => {
    const r: LetterReading = { manner: "boastful", credit: "self", fault: "owned", dead: "form", asked: "nothing", praised: [], scolded: ["first-lieutenant"], length: 90 };
    expect(answerTo(r, DAYS.costly, c).paragraphs.join(" ")).toMatch(/I have your opinion of him\. He has not been asked for his/);
    expect(answerTo({ ...r, fault: "blamed" }, DAYS.costly, c).paragraphs.join(" ")).not.toMatch(/your opinion of him/);
    expect(aboard(r, DAYS.costly, c).join(" ")).toMatch(/careful since to call you sir/);
    expect(effectsOf(r, DAYS.costly)).toContainEqual({ regard: "first-lieutenant", by: -2 });
  });
  it("sends Mr Ashby's name up, or will not, and tells which to whoever comes after", () => {
    const r: LetterReading = { manner: "plain", credit: "people", fault: "clear", dead: "nobody", asked: "ashby", praised: [], length: 60 };
    const good = { ...DAYS.costly, verdict: "par" as const }, poor = { ...DAYS.costly, verdict: "nothing" as const };
    expect(answerTo(r, good, c).paragraphs.join(" ")).toMatch(/a ship of your own since the beginning of the month/); expect(answerTo(r, good, c).paragraphs.join(" ")).not.toMatch(/their Lordships with mine|before the new year/);
    // The clerk does not offer it, and nothing comes of it but the refusal (the user, 2026-12-23 and 24).
    expect(wordingsOf("ask", good, c).map((w) => w.gist).join(" ")).not.toMatch(/Ashby/); expect(wordingsOf("ask", good, c).map((w) => w.reads.asked)).toEqual(["nothing", "people", "ship"]); expect(JSON.stringify(effectsOf(r, good))).not.toMatch(/asked a step/);
    expect([springOf(r, good), springOf(r, poor), springOf({ ...r, asked: "ship" }, good)]).toEqual(["refused", "refused", undefined]);
    // Asked for with other things, the admiral answers two, and no more.
    expect([springOf({ ...r, asked: "people", wants: ["surgeon", "ashby"] }, good), springOf({ ...r, wants: ["surgeon", "wounded", "ashby"] }, good)]).toEqual(["refused", undefined]);
  });
  it("can be reached in every cell from what Jev may answer", () => {
    const got = new Set<string>(), own = letter(DAY, Object.fromEntries(mattersOf(DAY).map((m) => [m, "In my own words."])));
    for (const boast of [0, 2]) for (const humble of [0, 1]) for (const chief of ["nobody", "everyone", "people", "officers", "self", "fortune"]) for (const fault of ["not_said", "own_fault", "reason", "other", "denied"]) for (const ask of ["nothing", "officer", "ship", "people", "self"]) for (const dead of [0, 1, 2]) {
      const r = readLetter(own, DAY, c, jev({ boast, humble, chief, fault, ask, dead }));
      for (const row of Object.keys(ROWS)) got.add(`${row} ${r[row as keyof typeof ROWS]}`);
    }
    for (const [row, cells] of Object.entries(ROWS)) for (const x of cells) expect(got, `${row} ${x}`).toContain(`${row} ${x}`);
  });
  it("prints what was plain, cuts down what was loud or long, and prints what was denied as if it were so", () => {
    const r: LetterReading = { manner: "plain", credit: "people", fault: "owned", dead: "form", asked: "nothing", praised: [], length: 90 };
    expect([printed(r, DAY), printed({ ...r, manner: "boastful" }, DAY), printed({ ...r, fault: "denied" }, DAY)]).toEqual(["whole", "cut", "whole"]);
  });
});
