/** A scene's book joined to the career (T213, T214 E4): how it was come to is found in the career, and what is said in it is written there. */
import { describe, expect, it } from "vitest";
import { BOOKS } from "../../src/exercise/books/index.ts";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { because, faultsIn, knownTo } from "../../src/exercise/career-log.ts";
import { withDay } from "../../src/exercise/day-log.ts";
import { letterSent } from "../../src/exercise/letter-log.ts";
import type { LetterDay, LetterReading } from "../../src/exercise/letter-words.ts";
import { beginIn, careerAfter, frameOf, say, sayingsOf, type Play } from "../../src/exercise/lightbox.ts";
import type { Outcome } from "../../src/exercise/missions.ts";
import { recordOutcome } from "../../src/exercise/standing.ts";
import { DAYS } from "../support/letter-days.ts";

const book = BOOKS.flagship!;
const R: LetterReading = { manner: "plain", credit: "people", fault: "owned", dead: "form", asked: "nothing", praised: [], length: 90 };
const HALF: LetterDay = { ...DAYS.costly!, struck: ["Vigilante"], boarded: ["Vigilante"], away: ["Furet"], retaken: [], ran: [], verdict: "below" };
const come = (o: Outcome, r: Partial<LetterReading> | null = {}, d: LetterDay & { struckAt?: Record<string, number> } = HALF, text = "The Vigilante struck.", bg: Career["background"] = "parson"): Career => {
  const c = recordOutcome(r ? withDay(newCareer("Thomas Hale", bg), d) : newCareer("Thomas Hale", bg), "first-command", o, {});
  return r ? letterSent(c, { ...R, ...r }, d, text, { named: /Ashby/.test(text) ? ["first-lieutenant"] : [] }) : c;
};
const facts = (c: Career) => beginIn(book, c).facts;
/** Played by what each saying does, and where none of those is offered, the first; all that was told and said. */
const through = (c: Career, acts: string[] = []): { p: Play; told: string } => {
  let p = beginIn(book, c), told = "";
  for (;;) { const f = frameOf(p); told += [f.answer?.words ?? "", ...f.lines.map((l) => l.words), ...f.says.map((s) => s.words)].join("\n") + "\n"; if (p.end) return { p, told }; p = say(p, Math.max(0, sayingsOf(p).findIndex((s) => acts.includes(s.act))) + 1); }
};

describe("how the visit to Sir Edmund is come to", () => {
  it("is by how the day came out, as far as he has been told of it", () => {
    expect((["distinguished", "gazetted", "gazetted-below", "driven-off", "prize-hunter"] as const).map((o) => facts(come(o)).day)).toEqual(["notable", "creditable", "half", "poor", "prizes"]);
    expect([facts(come("lost", null)).day, facts(come("skipped", null)).day]).toEqual(["lost", "skipped"]);
    expect((["denied", "leftout", "owned"] as const).map((fault) => facts(come("gazetted-below", { fault })))).toMatchObject([{ day: "creditable", hidden: "escort" }, { day: "creditable", hidden: "escort" }, { day: "half", hidden: "nothing" }]);
  });

  it("speaks of the escort that got away only when the letter did", () => {
    expect(through(come("gazetted-below", { fault: "leftout" }), ["lies"]).told.replace("The Furet got away from me", "")).not.toMatch(/Furet|What of the other/);
    const owned = through(come("gazetted-below", { fault: "owned" })).told;
    expect(owned).not.toContain("What of the other?");
    expect(owned).toMatch(/the Furet/);
  });

  it("knows how the letter spoke of the first lieutenant", () => {
    expect(facts(come("gazetted", {}, HALF, "Mr Ashby fought the guns.")).ashby).toBe("named");
    expect(facts(come("gazetted", {}, HALF, "The guns were well fought.")).ashby).toBe("leftout");
    expect(facts(come("gazetted", { scolded: ["first-lieutenant"] }, HALF, "Mr Ashby was slow.")).ashby).toBe("blamed");
  });

  it("states nothing of the day that did not happen", () => {
    for (const o of ["distinguished", "gazetted", "gazetted-below", "driven-off", "prize-hunter", "lost", "skipped"] as const) for (const acts of [["owns"], ["reasons"], ["excuses"]]) {
      const { told } = through(come(o, o === "lost" || o === "skipped" ? null : {}), acts);
      expect(told, o).not.toMatch(/twenty minutes|four men|three o'clock|topmasts an hour|He was in the prize|forty people/);
    }
    const at = { ...HALF, away: [], struck: ["Vigilante", "Furet"], boarded: ["Vigilante"], verdict: "par" as const, struckAt: { Vigilante: 3 * 3600, Furet: 5 * 3600 } };
    expect(through(come("gazetted", {}, at)).told).toMatch(/did not strike until about eleven o'clock/);
    expect(through(come("gazetted", {}, { ...at, struckAt: {} })).told).not.toMatch(/until about|\{/);
  });

  it("keeps what he has to say of the captain's birth, and of prizes to one who is known for them", () => {
    expect(through(come("gazetted", {}, HALF, "", "peer")).told).toMatch(/Lord Hatherleigh has written to me about you/);
    expect(through(come("gazetted", {}, HALF, "", "merchant")).told).toMatch(/your father's house knows the trade/);
    expect(through(come("gazetted")).told).not.toMatch(/Hatherleigh|father's house/);
    expect(through(come("prize-hunter")).told).toMatch(/no prize-taking whatever/);
  });

  it("calls the captain and the ship by their names", () => { expect(through(come("gazetted")).told).toMatch(/Captain Hale/); expect(through(come("gazetted")).told).not.toMatch(/Darrow/); });
});

describe("what is said to Sir Edmund, in the career's log", () => {
  const c = come("gazetted-below", { fault: "leftout" }), { p } = through(c, ["waits", "owns", "tells", "credits", "little", "ship"]), after = careerAfter(p, c);
  const said = after.log.events.filter((e) => e.kind === "said");

  it("is an event for each thing said, with where and what, and Sir Edmund heard it", () => {
    expect(said.map((e) => e.facts!.act)).toEqual(["waits", "owns", "tells", "credits", "little", "ship"]);
    expect(said[1]!.choice).toEqual({ moment: "letter", taken: "I was too slow in closing, sir. It might have been over sooner, and at less cost." });
    const known = knownTo(after, "carrow").map((k) => k.event.id);
    for (const e of said) expect(known).toContain(e.id);
    expect(faultsIn(after)).toEqual([]);
  });

  it("moves a man because of the thing said that moved him", () => {
    const ashby = because(after, "first-lieutenant").at(-1)!;
    expect(ashby.event.facts!.act).toBe("credits");
    expect(after.log.events.filter((e) => e.kind === "talk").at(-1)).toMatchObject({ kind: "talk", facts: { end: p.end } });
  });

  it("is nothing until the scene is over", () => { expect(careerAfter(say(beginIn(book, c), 1), c)).toEqual(c); });
});
