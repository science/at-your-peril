/** The days after the convoy (T212, the user, 2026-12-24): the fight on 18 October, home on the 21st, Sir Edmund on the 22nd, and only then the yard and Jersey; and he knows no more of the day than he has been told. */
import { describe, expect, it } from "vitest";
import { BOOKS } from "../../src/exercise/books/index.ts";
import { migrateCareer, newCareer, type Career } from "../../src/exercise/career.ts";
import { accountsTo, faultsIn, knownTo } from "../../src/exercise/career-log.ts";
import { withDay } from "../../src/exercise/day-log.ts";
import { SCENES } from "../../src/exercise/interlude.ts";
import { letterSent } from "../../src/exercise/letter-log.ts";
import { answerTo, effectsOf, printed, type LetterDay, type LetterReading } from "../../src/exercise/letter-words.ts";
import { beginIn, careerAfter, frameOf, say, sayingsOf } from "../../src/exercise/lightbox.ts";
import { MISSIONS } from "../../src/exercise/missions.ts";
import { introPages } from "../../src/exercise/intro.ts";
import { recordOutcome } from "../../src/exercise/standing.ts";
import { DAYS } from "../support/letter-days.ts";

const R: LetterReading = { manner: "plain", credit: "people", fault: "owned", dead: "form", asked: "nothing", praised: [], length: 90 };
const HALF: LetterDay = { ...DAYS.costly!, struck: ["Vigilante"], boarded: ["Vigilante"], away: ["Furet"], retaken: [], ran: [], verdict: "below" };
const c0 = newCareer("Thomas Hale");
const come = (fault: LetterReading["fault"], d = HALF): Career => letterSent(recordOutcome(withDay(c0, d), "first-command", "gazetted-below", {}), { ...R, fault }, d, "The Vigilante struck.");
const text = (fault: LetterReading["fault"], d = HALF) => { const a = answerTo({ ...R, fault }, d, c0); return [...a.paragraphs, a.postscript ?? ""].join(" "); };
const away = (c: Career) => c.log.events.find((e) => e.kind === "escort-got-away")!;
const visit = (c: Career, act: string) => { let p = beginIn(BOOKS.flagship!, c), told = ""; for (;;) { const f = frameOf(p); told += [f.answer?.words ?? "", ...f.lines.map((l) => l.words), ...f.says.map((s) => s.words)].join("\n"); if (p.end) return { told, after: careerAfter(p, c) }; p = say(p, Math.max(0, sayingsOf(p).findIndex((s) => s.act === act)) + 1); } };

describe("the days after the convoy", () => {
  it("the admiral comes before the Gazette, the prize agent and the yard; but after the court, for a captain who lost his ship", () => {
    const next = MISSIONS["first-command"].route("gazetted").next;
    expect(next.slice(0, 4)).toEqual(["inn", "flagship", "letters", "dockyard"]);
    expect(MISSIONS["first-command"].route("lost").next.slice(0, 3)).toEqual(["letters", "flagship", "dockyard"]);
  });

  it("an older save that has yet to come to any of them is put in the new order, and one in the middle of them goes on as it was", () => {
    const c = recordOutcome(c0, "first-command", "gazetted", {});
    const old = (path: Career["path"]) => migrateCareer(JSON.parse(JSON.stringify({ ...c, path }))).path;
    expect(old(["letters", "dockyard", "flagship", "jersey"])).toEqual(["inn", "flagship", "letters", "dockyard", "jersey"]);
    expect(old(["dockyard", "flagship", "jersey"])).toEqual(["dockyard", "flagship", "jersey"]);
  });

  it("every answer but a dismissal names the day and the hour, and none of them says 'at your earliest convenience'", () => {
    for (const d of Object.values(DAYS)) {
      const said = text(d.away.length || d.retaken.length || d.ran.length ? "owned" : "clear", d);
      if (d.falseColours) expect(said).not.toMatch(/tomorrow/); else expect(said).toMatch(/tomorrow, Saturday the 22nd of October, at ten in the forenoon/);
      expect(said).not.toMatch(/convenience/);
    }
  });

  it("no month of the old spring is left in the career's words", () => {
    const words = JSON.stringify([introPages(c0), ...(["gazetted", "lost", "skipped"] as const).flatMap((o) => (["flagship", "letters", "dockyard"] as const).map((id) => SCENES[id](recordOutcome(c0, "first-command", o, {}))))]);
    expect(words).not.toMatch(/April|May,? 1796|of May|summer|August/);
    expect(words).toMatch(/October/);
  });

  it("the orders are to refit, and to be at Jersey by the 24th of November", () => {
    const orders = SCENES.flagship(recordOutcome(c0, "first-command", "gazetted", {})).beats.at(-1)!.lines.join(" ");
    expect(orders).toMatch(/hull and rigging/); expect(orders).toMatch(/24th of November/); expect(orders).toMatch(/22nd of October/);
  });
});

describe("what Sir Edmund does not know", () => {
  it("nobody has told him of what the letter left out or denied, and his answer does not speak of it", () => {
    for (const how of ["leftout", "denied"] as const) {
      const c = come(how);
      expect(accountsTo(c, "carrow", away(c).id).map((a) => a.how)).toEqual([how]);
      expect(knownTo(c, "carrow").map((k) => k.event.kind)).not.toContain("escort-got-away");
      expect(text(how)).not.toMatch(/Furet|Phaeton|both|others|drawer/);
      expect(effectsOf({ ...R, fault: how }, HALF).filter((e) => "regard" in e && e.regard === "carrow" && e.by < 0)).toEqual([]);
    }
    expect(text("denied")).toMatch(/great satisfaction/);
    expect(printed({ ...R, fault: "denied" }, HALF)).toBe("whole");
  });

  it("he says that he takes it nothing went amiss, so that the captain knows what he has let stand", () => { expect(text("leftout")).toMatch(/so I take it that nothing did/); });

  it("he asks once, in his cabin, whether the letter wants anything; and does not ask a captain who told him", () => {
    expect(visit(come("leftout"), "").told).toMatch(/anything that ought to be in this, and is not/);
    expect(visit(come("leftout"), "").told).not.toMatch(/What of the other/);
    expect(visit(come("owned"), "").told).not.toMatch(/ought to be in this/);
  });

  it("told then, he knows it, and thinks the better of the captain; a captain who says there is nothing has denied it to his face", () => {
    const told = visit(come("leftout"), "tells").after, lied = visit(come("leftout"), "lies").after, hedged = visit(come("leftout"), "hedges").after;
    const has = (c: Career) => accountsTo(c, "carrow", away(c).id).map((a) => a.how);
    expect(has(told)).toEqual(["leftout", "owned"]); expect(has(lied)).toEqual(["leftout", "denied"]); expect(has(hedged)).toEqual(["leftout"]);
    expect(knownTo(told, "carrow").map((k) => k.event.kind)).toContain("escort-got-away");
    expect(knownTo(lied, "carrow").map((k) => k.event.kind)).not.toContain("escort-got-away");
    for (const c of [told, lied, hedged]) expect(faultsIn(c)).toEqual([]);
  });
});
