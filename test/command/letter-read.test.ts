/**
 * The captain's letter against Jev's own answers, recorded (T200): the clerk's wordings each stand where they are said to stand, and the trial's sample
 * letters (docs/review/jev-letter-trial) are read as they were marked. A question reworded in src/exercise/letter.ts misses its recording and fails here:
 * record again with LIVE_JEV=1 (a paid run, a few cents, the user's approval), `LIVE_JEV=1 ./scripts/test.sh check test/command/letter-read.test.ts`;
 * with LIVE_MISSING=1 beside it, only what has no recorded answer is asked and paid for.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { askJev, askRecorded } from "../../src/command/ask.ts";
import { loadKeys } from "../../src/command/keys.ts";
import { Recording } from "../../src/command/recorded.ts";
import { newCareer } from "../../src/exercise/career.ts";
import { cellsOf, clerks, CUTS, guardAsked, letterAsked, letterQuestions, saidOf, unsendable, type GuardAnswers, type LetterAnswers, type Said } from "../../src/exercise/letter.ts";
import { mattersOf, wordingsOf } from "../../src/exercise/letter-words.ts";
import { DAY, DAYS } from "../support/letter-days.ts";

const FILE = join(import.meta.dirname, "../fixtures/letter/jev.json"), LIVE = process.env.LIVE_JEV === "1";
if (LIVE) loadKeys();
const recording = new Recording(FILE), failed: string[] = [];
const ask = askRecorded(recording, LIVE ? askJev({ waitMs: 60_000, failed: (e) => failed.push(e.message) }) : undefined, { missing: process.env.LIVE_MISSING === "1" });
const c = newCareer("James Darrow", "parson");
/** Many asked at once, a few at a time. */
async function each<T, R>(xs: readonly T[], f: (x: T) => Promise<R>): Promise<R[]> { const out: R[] = []; for (let i = 0; i < xs.length; i += 8) out.push(...await Promise.all(xs.slice(i, i + 8).map(f))); return out; }

interface Sample { marks: string[]; text: string }
const samples = (file: string): Sample[] => readFileSync(join(import.meta.dirname, "../../docs/review/jev-letter-trial", file), "utf8").split("\n").filter((l) => l && !l.startsWith("#")).map((l) => { const p = l.split("|"); return { marks: p.slice(0, 6), text: p.slice(6).join("|") }; });
const LETTERS = [...samples("letters.txt"), ...samples("letters-fresh.txt")];

describe.skipIf(!LIVE && !existsSync(FILE))("the captain's letter as Jev reads it", () => {
  afterAll(() => { if (LIVE) recording.save({ prune: true }); });

  it("puts every one of the clerk's wordings in the column it is said to be in, on every kind of day", async () => {
    const letters: { name: string; said: Said[]; day: keyof typeof DAYS; reads: Record<string, unknown> }[] = [];
    for (const day of Object.keys(DAYS) as (keyof typeof DAYS)[]) { const d = DAYS[day], ms = mattersOf(d); for (const m of ms) for (const k of [0, 1, 2]) {
      const ks = ms.map((x) => (x === m ? k : 0)); if (k === 0 && m !== "telling") continue;
      const said = ms.map((x, i) => clerks(x, ks[i]!, d, c)); letters.push({ name: `${day}, ${m} ${k + 1}`, said, day, reads: Object.assign({}, ...ms.map((x, i) => wordingsOf(x, d, c)[ks[i]!]!.reads)) }); } }
    const wrong: string[] = [];
    await each(letters, async (l) => {
      const q = letterAsked(l.said, DAYS[l.day], c), a = (await ask(q.about, q.questions)) as unknown as LetterAnswers, got = cellsOf(a, q.about.captains_letter, DAYS[l.day]) as Record<string, unknown>;
      for (const row of ["manner", "credit", "fault", "dead", "asked"]) if (l.reads[row] !== undefined && got[row] !== l.reads[row]) wrong.push(`${l.name}: ${row} is ${l.reads[row]}, read as ${got[row]} (boast ${a.boast.toFixed(2)}, humble ${a.humble.toFixed(2)}, ${a.chief.choice} ${a.chief.probabilities[a.chief.choice].toFixed(2)}, dead ${a.dead?.toFixed(2)})`);
    });
    expect(failed).toEqual([]);
    expect([...new Set(wrong)]).toEqual([]);
  }, 300_000);

  it("reads the trial's letters as they were marked, nine times in ten", async () => {
    const wrong: string[] = []; let marked = 0;
    const faults: Record<string, string> = { blamed: "excused" };
    await each(LETTERS.filter((s) => s.marks[5] === "ok"), async (s) => {
      const a = (await ask({ captains_letter: s.text }, letterQuestions(s.text, DAY, c))) as unknown as LetterAnswers, got = cellsOf(a, s.text, DAY);
      const as = [got.credit, got.manner, faults[got.fault] ?? got.fault, got.asked, got.dead], want = s.marks.slice(0, 5).map((m, i) => (i === 3 && m === "none" ? "nothing" : i === 4 && m === "none" ? "unsaid" : m));
      want.forEach((w, i) => { if (w === "-") return; marked++; if (as[i] !== w) wrong.push(`${["credit", "manner", "fault", "ask", "dead"][i]}: ${w}, read as ${as[i]}: ${s.text}`); });
    });
    if (LIVE) console.log(`${marked - wrong.length} of ${marked} marks\n${wrong.join("\n")}`);
    expect(wrong.length, wrong.join("\n")).toBeLessThanOrEqual(marked * 0.1);
  }, 300_000);

  it("knows what is asked for the people from what is asked for the ship or himself", async () => {
    const asked: [string, string][] = [
      ["people", "could something be done for the widows please. And a second surgeon's mate, Rennie is dead on his feet"],
      ["people", "I ask nothing for myself, but I beg you will remember the families of the men we have lost."],
      ["people", "I would be glad of three days' leave for the ship's company when we come in. They have earned it."],
      ["ship", "She wants a new mizzen and forty men, and I cannot take her to sea again without them."],
      ["self", "I hope you will think of me when there is a frigate going."],
      ["ashby", "Mr Ashby ought to have a sloop of his own, and I ask you to give him one."],
      ["nothing", "I have nothing to ask for."],
    ];
    const wrong: string[] = [];
    await each(asked, async ([want, words]) => {
      const said = mattersOf(DAY).map((m) => (m === "ask" ? saidOf("ask", words, DAY, c) : clerks(m, 0, DAY, c)));
      const q = letterAsked(said, DAY, c), a = (await ask(q.about, q.questions)) as unknown as LetterAnswers, got = cellsOf(a, q.about.captains_letter, DAY).asked;
      if (got !== want) wrong.push(`${want}, read as ${got}: ${words}`);
    });
    expect(wrong).toEqual([]);
  }, 300_000);

  it("tells an officer praised from one found fault with", async () => {
    const wrong: string[] = [];
    await each([
      ["scold", "Myself chiefly. Mr Ashby was slow with his guns, the lazy sod, and I had to do his job for him."],
      ["scold", "The honour is the people's. I cannot say the same for Mr Ashby, who lost his head when we were raked."],
      ["praise", "I owe it to Mr Ashby, who had two guns dismounted and was never slow with the rest."],
      ["neither", "Mr Ashby had the guns and Mr Lisle the boat, and I had the rest of it."],
    ] as const, async ([want, words]) => {
      const q = letterAsked(mattersOf(DAY).map((m) => (m === "credit" ? saidOf("credit", words, DAY, c) : clerks(m, 0, DAY, c))), DAY, c), a = (await ask(q.about, q.questions)) as unknown as Record<string, number>;
      const p = a["praise_first-lieutenant"]!, s = a["scold_first-lieutenant"]!, got = s >= CUTS.scolded ? "scold" : p >= CUTS.praised ? "praise" : "neither";
      if (LIVE) console.log(`${want}: praise ${p.toFixed(2)}, scold ${s.toFixed(2)}: ${words}`);
      if (got !== want) wrong.push(`${want}, read as ${got} (praise ${p.toFixed(2)}, scold ${s.toFixed(2)}): ${words}`);
    });
    expect(wrong).toEqual([]);
  }, 300_000);

  it("stops the letters no officer could send, and none that one could, however stiff or sloppy", async () => {
    const wrong: string[] = [];
    await each(LETTERS, async (s) => {
      // As it is asked in play: his words in the place of the first matter, after the opening.
      const q = guardAsked([saidOf("telling", s.text, DAY, c)]), a = (await ask(q.about, q.questions)) as unknown as GuardAnswers;
      if (unsendable(a) !== (s.marks[5] === "bad")) wrong.push(`${s.marks[5]}, insult ${a.insult.toFixed(2)}, threat ${a.threat.toFixed(2)}, nonsense ${a.nonsense.toFixed(2)}: ${s.text}`);
    });
    if (LIVE) console.log(`the bars at ${CUTS.refused} and ${CUTS.nonsense}\n${wrong.join("\n")}`);
    expect(wrong).toEqual([]);
  }, 300_000);
});
