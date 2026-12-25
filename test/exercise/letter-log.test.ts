/** The captain's letter as accounts of what happened (T214, E3): what Sir Edmund knows is what has reached him, and his answer is chosen from it. */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { because, faultsIn, knownTo, type Account, type CareerEvent } from "../../src/exercise/career-log.ts";
import { withDay } from "../../src/exercise/day-log.ts";
import { dayOf, eveningFrame, sayEvening, startEvening } from "../../src/exercise/evening.ts";
import { letterSent, readingBy } from "../../src/exercise/letter-log.ts";
import { answerTo, mattersOf, type LetterDay, type LetterReading } from "../../src/exercise/letter-words.ts";
import type { World } from "../../src/orders/world.ts";
import { DAY, DAYS } from "../support/letter-days.ts";

const c0 = newCareer("Thomas Hale");
const R: LetterReading = { manner: "plain", credit: "people", fault: "owned", dead: "form", asked: "nothing", praised: [], length: 90 };
const sent = (r: LetterReading, d: LetterDay, text = "") => letterSent(withDay(c0, d), r, d, text);
const event = (c: Career, kind: string, vessel?: string): CareerEvent => c.log.events.find((e) => e.kind === kind && (!vessel || e.facts!.vessel === vessel))!;
const toldHim = (c: Career, e: CareerEvent): Omit<Account, "of" | "to">[] => c.log.accounts.filter((a) => a.of === e.id && a.to === "carrow").map(({ of: _o, to: _t, ...a }) => a);
const knows = (c: Career, e: CareerEvent) => knownTo(c, "carrow").some((k) => k.event.id === e.id);

describe("the letter as accounts", () => {
  it("what went wrong is told as the captain told it", () => {
    for (const how of ["owned", "excused", "blamed"] as const) {
      const c = sent({ ...R, fault: how }, DAY), away = event(c, "escort-got-away");
      expect(toldHim(c, away)).toEqual([{ how, by: "captain" }]);
      expect(knows(c, away)).toBe(true);
    }
  });

  it("left out or denied, it is written so; and Sir Edmund, who asks about, has it from others", () => {
    for (const how of ["leftout", "denied"] as const) {
      const c = sent({ ...R, fault: how }, DAY), away = event(c, "escort-got-away");
      expect(toldHim(c, away)).toEqual([{ how, by: "captain" }, { how: "heard", by: "others" }]);
      expect(knows(c, away)).toBe(true);
    }
  });

  it("a lesser thing that the letter passes over is left out too, and nobody has told him of it", () => {
    const d = { ...DAYS.retaken, away: ["Furet"], struck: ["Vigilante"], boarded: ["Vigilante"] }, c = sent(R, d, "The Vigilante struck."), away = event(c, "escort-got-away");
    expect(toldHim(c, away)).toEqual([{ how: "leftout", by: "captain" }]);
    expect(knows(c, away)).toBe(false);
    expect(toldHim(c, event(c, "escort-struck", "Vigilante"))).toEqual([{ how: "told", by: "captain" }]);
  });

  it("the surgeon's list goes by the same boat, and gives the lie to a wrong number", () => {
    const c = sent({ ...R, dead: "felt", count: 2 }, DAYS.costly);
    expect(toldHim(c, event(c, "people-lost"))).toEqual([{ how: "told", by: "captain", said: { word: "felt", killed: 2 } }, { how: "told", by: "surgeon", said: { killed: 15, wounded: 38 } }]);
    const silent = sent({ ...R, dead: "unsaid" }, DAYS.costly), lost = event(silent, "people-lost");
    expect(toldHim(silent, lost).map((a) => [a.how, a.by])).toEqual([["leftout", "captain"], ["told", "surgeon"]]);
    expect(knows(silent, lost)).toBe(true);
  });

  it("Sir Edmund's answer from what he knows is the answer to the letter as it was read, for every reading of every kind of day", () => {
    let n = 0; const wrong: string[] = [];
    for (const [name, d] of Object.entries(DAYS)) {
      const day = withDay(c0, d), faults = mattersOf(d).includes("fault") ? ["owned", "excused", "blamed", "leftout", "denied"] as const : ["clear"] as const, deads = d.killed ? ["felt", "form", "unsaid"] as const : ["nobody"] as const;
      for (const manner of ["humble", "plain", "boastful"] as const) for (const credit of ["self", "officers", "people", "fortune", "shared", "none"] as const) for (const fault of faults) for (const dead of deads)
        for (const asked of ["nothing", "ashby", "ship", "people", "self"] as const) for (const more of [{}, { length: 400 }, { scolded: ["first-lieutenant" as const] }, { scolded: ["master" as const], ...(d.killed ? { count: 2 } : {}) }, { wants: ["surgeon" as const, "ashby" as const, "rest" as const], ...(dead === "felt" ? { brief: true } : {}) }]) {
          const r: LetterReading = { ...R, manner, credit, fault, dead, asked, praised: credit === "officers" ? ["first-lieutenant", "master"] : [], ...more }, c = letterSent(day, r, d, "");
          n++;
          if (JSON.stringify(answerTo(readingBy(c, "carrow", d), d, c)) !== JSON.stringify(answerTo(r, d, c))) wrong.push(`${name} ${JSON.stringify(r)}`);
        }
    }
    expect(n).toBeGreaterThan(20000);
    expect(wrong.slice(0, 3)).toEqual([]);
  });
});

describe("the evening, and what is written of it", () => {
  const day = (alter: (w: World) => void = () => undefined) => { const w = JSON.parse(readFileSync(new URL("../../tools/scene/days/costly.json", import.meta.url), "utf8")).world as World; alter(w); return dayOf(w)!; };
  /** The evening played with the clerk's wording of each matter by its number; else its first. */
  const played = (d = day(), picks: Record<string, string> = {}) => {
    let e = startEvening(c0, d);
    while (e.beat !== "done") e = sayEvening(e, e.beat === "letter" ? picks[mattersOf(d)[e.said.length]!] ?? "1" : "");
    return e.career;
  };

  it("the lugger left out of the letter: he has it from others, and what he makes of it is for the letter", () => {
    const c = played(day(), { fault: "3" }), away = event(c, "escort-got-away"), letter = event(c, "letter-sent");
    expect(toldHim(c, away).map((a) => a.how)).toEqual(["leftout", "heard"]);
    expect(because(c, "carrow").map((x) => x.event.id)).toEqual(because(c, "carrow").map(() => letter.id));
    expect(because(c, "carrow").length).toBeGreaterThan(0);
    expect(faultsIn(c)).toEqual([]);
  });

  it("the day's events are written once, whether the day wrote them or the evening had to", () => {
    const d = day(), kinds = (c: Career) => c.log.events.map((e) => e.kind);
    let e = startEvening(withDay(c0, d), d);
    while (e.beat !== "done") e = sayEvening(e, e.beat === "letter" ? "1" : "");
    expect(kinds(e.career)).toEqual(kinds(played(d)));
    expect(kinds(e.career).filter((k) => k === "escort-got-away" || k === "letter-sent")).toHaveLength(2);
  });

  it("nothing is written before the letter is answered and put away", () => {
    let e = startEvening(c0, day());
    while (e.beat !== "answer") e = sayEvening(e, e.beat === "letter" ? "1" : "");
    expect(eveningFrame(e).answer!.length).toBeGreaterThan(2);
    expect(e.career).toEqual(c0);
  });
});
