import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { askJev, askRecorded } from "../../src/command/ask.ts";
import { Recording } from "../../src/command/recorded.ts";
import { askNobody, choice, score, yesNo } from "../../src/core/questions.ts";

const Q = { chief: choice("Who has the credit?", { people: "The crew.", self: "Himself." }), boast: score("How highly?", ["Not at all.", "Very."]), insult: yesNo("It insults him.") };
const RAW = { chief: { choice: "people", probabilities: { people: 0.9, self: 0.1 }, confidence: 0.9 }, boast: { score: 0.25, probabilities: [0.75, 0.25] }, insult: { noul: 0.02 } };
const READ = { chief: { choice: "people", probabilities: { people: 0.9, self: 0.1 } }, boast: 0.25, insult: 0.02 };

describe("asking Jev a set of questions about a text (T200)", () => {
  it("sends the text and the questions once, and gives each answer in its own shape", async () => {
    const sent: unknown[] = [], ask = askJev({ client: { systemOne: async (r) => { sent.push(r); return { answers: RAW }; } } });
    expect(await ask({ letter: "The people did it." }, Q)).toEqual(READ);
    expect(sent).toEqual([{ state: { letter: "The people did it." }, questions: Q }]);
  });
  it("gives null, and says why, when the line fails, the answer is late, or it is not an answer to what was asked", async () => {
    const why: string[] = [], failed = (e: Error) => why.push(e.message);
    expect(await askJev({ client: { systemOne: async () => { throw new Error("down"); } }, failed })({ letter: "x" }, Q)).toBeNull();
    expect(await askJev({ client: { systemOne: () => new Promise(() => undefined) }, waitMs: 5, failed })({ letter: "x" }, Q)).toBeNull();
    expect(await askJev({ client: { systemOne: async () => ({ answers: { ...RAW, chief: { choice: "the cat", probabilities: {} } } }) }, failed })({ letter: "x" }, Q)).toBeNull();
    expect(why).toEqual(["down", "no answer in time", 'Jev gave no choice for "chief"']);
    expect(await askNobody({ letter: "x" }, Q)).toBeNull();
  });
  it("a live run for what is missing asks that alone, and pays for nothing twice", async () => {
    let asked = 0;
    const live = askJev({ client: { systemOne: async () => { asked++; return { answers: RAW }; } } }), rec = new Recording(join(mkdtempSync(join(tmpdir(), "ask-")), "a.json"));
    await askRecorded(rec, live)({ letter: "a" }, Q);
    const ask = askRecorded(rec, live, { missing: true });
    expect(await ask({ letter: "a" }, Q)).toEqual(READ); expect(asked).toBe(1);
    await ask({ letter: "b" }, Q); await ask({ letter: "b" }, Q); expect(asked).toBe(2);
  });
  it("answers from what was recorded, and refuses what was not or has been reworded", async () => {
    const file = join(mkdtempSync(join(tmpdir(), "ask-")), "a.json"), rec = new Recording(file);
    await askRecorded(rec, askJev({ client: { systemOne: async () => ({ answers: RAW }) } }))({ letter: "a" }, Q); rec.save();
    const ask = askRecorded(new Recording(file));
    expect(await ask({ letter: "a" }, Q)).toEqual(READ);
    await expect(ask({ letter: "b" }, Q)).rejects.toThrow(/No recorded answer/);
    await expect(ask({ letter: "a" }, { ...Q, insult: yesNo("Reworded.") })).rejects.toThrow(/No recorded answer/);
  });
});
