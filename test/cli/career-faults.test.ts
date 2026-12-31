/**
 * The agent's UAT of the career (docs/review/career-uat-2026-12-16.md; tickets.md, T83): the career's faults C1 to
 * C9 and the standing defaults S1 to S3.
 */
import { describe, expect, it } from "vitest";
import { flowLine, openCareer, type CareerFlow, type FlowResult } from "../../src/cli/career-flow.ts";
import { inspectCareer } from "../../src/cli/career.ts";
import type { CareerStore } from "../../src/cli/saves.ts";
import { BACKGROUNDS, newCareer, type Career } from "../../src/exercise/career.ts";
import { createFirstCommand, firstCommandLetter, firstCommandReport } from "../../src/exercise/first-command.ts";
import { SCENES } from "../../src/exercise/interlude.ts";
import { BOOKS } from "../../src/exercise/books/index.ts";
import { beginIn, frameOf, say } from "../../src/exercise/lightbox.ts";
import type { Outcome } from "../../src/exercise/missions.ts";
import { papers } from "../../src/exercise/papers.ts";
import { applyEffects } from "../../src/exercise/scenes.ts";
import { spiritsOf } from "../../src/exercise/treatment.ts";
import { recordAttempt, recordOutcome, skipMission } from "../../src/exercise/standing.ts";
import { ours } from "../../src/orders/world.ts";

function memory(start: Career | null = null): CareerStore & { now(): Career | null } {
  let kept = start;
  return { where: "(memory)", now: () => kept, load: () => (kept ? structuredClone(kept) : null), save: (c) => { kept = structuredClone(c); } };
}

function type(f: CareerFlow, ...lines: string[]): { text: string; last: FlowResult } {
  const out: string[] = [];
  let last: FlowResult = { lines: [] };
  for (const l of lines) { last = flowLine(f, l); out.push(...last.lines); }
  return { text: out.join("\n"), last };
}

const after = (o: Outcome, bg: Career["background"] = "parson") => recordOutcome(newCareer("Thomas Hale", bg), "first-command", o, {});

describe("the career's pages (T83, C2 to C6)", () => {
  it("C2: play it again goes to sea, not through the intro's pages again", () => {
    const { flow } = openCareer(memory(recordAttempt(newCareer("Thomas Hale"), "first-command")));
    const again = type(flow, "1");
    expect(again.text).not.toContain("(1 of 4)");
    expect(again.last.then).toEqual({ level: "first-command" });
  });

  it("C2: so does playing the day again after the career has ended", () => {
    const { flow } = openCareer(memory({ ...after("superseded"), checkpoint: newCareer("Thomas Hale") }));
    const again = type(flow, "1");
    expect(again.text).not.toContain("(1 of 4)");
    expect(again.last.then).toEqual({ level: "first-command" });
  });

  it("C3: twice and three times, not 2 times", () => {
    const twice = recordAttempt(recordAttempt(newCareer("Thomas Hale"), "first-command"), "first-command");
    expect(openCareer(memory(twice)).lines.join("\n")).toMatch(/tried twice, and not yet done/);
    expect(openCareer(memory(recordAttempt(twice, "first-command"))).lines.join("\n")).toMatch(/tried three times, and not yet done/);
  });

  it("C4: an empty day says why it does not count", () => {
    const text = openCareer(memory(after("empty"))).lines.join("\n");
    expect(text).toMatch(/nothing was struck or taken/);
    // A day quit before its end says nothing of the kind.
    expect(openCareer(memory(recordAttempt(newCareer("Thomas Hale"), "first-command"))).lines.join("\n")).not.toMatch(/nothing was struck/);
  });

  it("C5: the letters that end a career say what the page then offers", () => {
    const w = createFirstCommand(1);
    w.convoy!.firedUnderFalseColours = true;
    w.convoy!.firedUnder = "french";
    w.convoy!.ended = "fog";
    const text = firstCommandReport(w).join("\n");
    expect(text).not.toMatch(/a new one may be begun/);
    expect(text).toMatch(/play the day again from where it began, skip it, or begin a new career/);
  });

  it("C6: the birth's line has one colon", () => {
    const { lines } = openCareer(memory());
    for (const b of BACKGROUNDS) {
      const line = lines.join(" ").replace(/\s+/g, " ");
      const at = line.indexOf(b.title);
      expect(line.slice(at).split(/ \d\. |\(Choose/)[0]!.match(/:/g)).toHaveLength(1);
    }
    expect(papers(newCareer("Thomas Hale")).join(" ")).not.toMatch(/son: the son of/);
  });
});

describe("the letters and the papers (T83, C1, C7 to C9)", () => {
  it("C1: after the sloop is lost the prize agent offers credit, not money that is not there", () => {
    const agent = SCENES.letters(after("lost")).beats.find((b) => b.choices)!;
    const labels = agent.choices!.map((x) => x.label).join(" | ");
    expect(labels).not.toMatch(/until the court pays|against it/);
    const loan = agent.choices!.find((x) => /lend|loan/i.test(x.label))!;
    const d = applyEffects(after("lost"), loan.effects, "letters");
    expect(d.money.debt).toBe(100);
    expect(d.ledger.at(-1)!.cause).not.toMatch(/prize money/);
  });

  it("C7: the letter kept in his papers is the letter, without the game's framing line", () => {
    const w = createFirstCommand(1);
    w.convoy!.ended = "fog";
    const letter = firstCommandLetter(newCareer("Thomas Hale"), w);
    expect(letter.lines[0]).toMatch(/^ *Sir, I have the honour/);
    expect(letter.lines.join(" ")).not.toMatch(/Your letter to Admiral|as your clerk wrote/);
    w.convoy!.ended = "taken";
    w.convoy!.takenBy = "Vigilante";
    const prison = firstCommandLetter(newCareer("Thomas Hale"), w);
    expect(prison.lines[0]).toMatch(/^ *Sir, it is with the deepest regret/);
    expect(prison.lines.join(" ")).not.toMatch(/The French are aboard|written from a French prison:/);
    // His own letter, and it stops where he signed it: the court martial is not in it, nor the game's bracket (mission-1-newcomer.md).
    expect(prison.lines.at(-1)).toMatch(/humble servant\.$/);
    expect(prison.lines.join(" ")).not.toMatch(/court martial|The career/);
    expect(ours(w)).toBeTruthy();
  });

  it("C8: career inspect says skipped once", () => {
    const c = skipMission(recordAttempt(newCareer("Thomas Hale"), "first-command"), "first-command");
    expect(inspectCareer(c).join("\n")).toMatch(/first-command: 1 attempt, honest, skipped$/m);
  });

  it("C9: the Admiral does not say Mr Penhallow knows the coast of Brittany (the user's T74 decision)", () => {
    for (const bg of ["parson", "peer", "merchant"] as const) {
      let p = beginIn(BOOKS.flagship!, after("gazetted", bg)), text = "";
      while (!p.end) { p = say(p, 1); text += frameOf(p).lines.map((l) => l.words).join(" "); }
      expect(text).not.toMatch(/knows the coast of Brittany/);
      expect(text).toMatch(/knows his charts/);
    }
  });
});

describe("standing (T83, the defaults S1 to S3)", () => {
  it("S1: a gazetted day and the skip raise seamanship stature by one; distinguished by two", () => {
    expect(after("gazetted").standing.seamanship).toBe(1);
    expect(after("distinguished").standing.seamanship).toBe(2);
    expect(skipMission(recordAttempt(newCareer("Thomas Hale"), "first-command"), "first-command").standing.seamanship).toBe(1);
  });

  it("S2: paying the people from his own purse raises the company's spirits as well as their regard", () => {
    const c = after("gazetted", "merchant");
    const pay = SCENES.letters(c).beats.find((b) => b.choices)!.choices!.find((x) => /your people their share/.test(x.label))!;
    expect(spiritsOf(applyEffects(c, pay.effects, "letters"))).toBe(spiritsOf(c) + 1);
  });

  it("S3: losing the sloop lowers the company's spirits", () => {
    expect(spiritsOf(after("lost"))).toBe(-1); // the treatment ledger's view (K5a)
  });
});
