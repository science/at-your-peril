/**
 * The evening after the first command (docs/design/scenes-in-pictures.md): what the cabin may show, and the letter to
 * the admiral composed by choices. Tried on two real days, played by tools/scene/days/play.ts and trimmed.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { newCareer } from "../../src/exercise/career.ts";
import { dayOf, eveningFrame, eveningText, sayEvening, startEvening, type Evening } from "../../src/exercise/evening.ts";
import type { World } from "../../src/orders/world.ts";

const world = (name: string): World => JSON.parse(readFileSync(new URL(`../../tools/scene/days/${name}.json`, import.meta.url), "utf8")).world;
const career = () => newCareer("James Darrow", "parson");
const evening = (name: string) => startEvening(career(), dayOf(world(name))!);
const play = (e: Evening, ...lines: string[]) => lines.reduce((x, l) => sayEvening(x, l), e);
const words = (e: Evening) => eveningFrame(e).sheet.map((p) => p.words).join(" ");

describe("the day as the cabin shows it", () => {
  it("shows a hole only when a ball's line crossed the after bulkhead, where it crossed, and whose it was", () => {
    const d = dayOf(world("costly"))!;
    expect(d.through).toMatchObject({ side: "starboard", by: "Vigilante", pounder: 6 });
    expect(d.through!.off).toBeCloseTo(0.63, 1);
    expect(dayOf(world("clean"))!.through).toBeUndefined();
  });
  it("shows no hole on a costly day whose balls all struck elsewhere", () => {
    const w = world("costly");
    for (const r of w.ships[0]!.rulings!.log) if (r.sweep) r.sweep = { from: { x: 5, y: 4 }, to: { x: 4, y: -4 } };
    expect(dayOf(w)!.through).toBeUndefined();
  });
  it("counts the killed and wounded as the game has them, and says when the loss was heavy", () => {
    expect(dayOf(world("costly"))).toMatchObject({ killed: 15, wounded: 38, heavy: true, struck: ["Vigilante"], boarded: ["Vigilante"], away: ["Furet"] });
    expect(dayOf(world("clean"))).toMatchObject({ killed: 7, wounded: 10, heavy: false, verdict: "par", struck: ["Vigilante", "Furet"], boarded: ["Vigilante"], away: [], merchants: ["Marie-Jeanne"] });
  });
  it("has an ensign and a sword only from an escort a boat took possession of", () => {
    const w = world("costly");
    expect(eveningFrame(evening("costly")).room).toMatchObject({ ensign: true, sword: true, hole: true, stove: false });
    expect(eveningFrame(evening("clean")).room).toMatchObject({ ensign: true, sword: true, hole: false, stove: true });
    w.convoy!.vessels[0]!.state = "struck";
    expect(eveningFrame(startEvening(career(), dayOf(w)!)).room).toMatchObject({ ensign: false, sword: false });
  });
  it("has one sword when both escorts were boarded, as the picture has, and tells of the other", () => {
    const w = world("clean");
    for (const x of w.convoy!.vessels) if (x.role === "escort") x.state = "taken";
    const f = eveningFrame(sayEvening(startEvening(career(), dayOf(w)!), "")), sword = f.things.find((t) => t.id === "sword")!;
    expect(f.room.sword).toBe(true);
    expect(sword.name).toBe("a sword");
    expect(sword.words).toMatch(/Vigilante.*Furet/);
  });
  it("never says which side the hole is on, since the picture has it always to starboard", () => {
    const w = world("costly");
    for (const r of w.ships[0]!.rulings!.log) if (r.sweep) { r.sweep.from.y *= -1; r.sweep.to.y *= -1; }
    expect(dayOf(w)!.through!.side).toBe("larboard");
    for (let e = startEvening(career(), dayOf(w)!); e.beat !== "done"; e = sayEvening(e, eveningFrame(e).choices ? "1" : "")) expect(eveningText(e).join(" ")).not.toMatch(/larboard|starboard/);
  });
  it("is not off Ushant when she had made for port", () => {
    const w = world("clean");
    w.convoy!.ended = "made-port";
    const e = play(startEvening(career(), dayOf(w)!), "", "");
    expect(eveningText(e).join(" ")).not.toContain("Ushant");
    expect(eveningText(play(evening("clean"), "", "")).join(" ")).toContain("Ushant");
  });
  it("has the days when nobody was boarded, with a hole and without", () => {
    expect(eveningFrame(evening("unboarded")).room).toMatchObject({ ensign: false, sword: false, hole: false });
    expect(eveningFrame(evening("unboarded-hole")).room).toMatchObject({ ensign: false, sword: false, hole: true });
  });
  it("is not his cabin any more once the sloop is taken", () => {
    const w = world("costly");
    w.convoy!.ended = "taken";
    expect(dayOf(w)).toBeNull();
  });
});

describe("the letter, by choices", () => {
  it("goes from the ladder to the answer by what a player could type", () => {
    let e = evening("costly");
    const beats = [e.beat];
    for (const l of ["", "", "1", "1 3", "1", "1", "", "", ""]) { e = sayEvening(e, l); if (beats.at(-1) !== e.beat) beats.push(e.beat); }
    expect(beats).toEqual(["below", "about", "how", "whom", "fault", "ask", "seal", "answer", "done"]);
  });
  it("tells that the brig struck and the lugger got away", () => {
    for (const how of ["1", "2", "3"]) {
      const s = words(play(evening("costly"), "", "", how));
      expect(s).toContain("Vigilante");
      expect(s).toMatch(/Furet/);
      expect(s).toContain("fifteen killed and thirty-eight wounded");
    }
  });
  it("tells the same facts differently as he chooses to tell them", () => {
    const told = ["1", "2", "3"].map((h) => words(play(evening("costly"), "", "", h)));
    expect(new Set(told).size).toBe(3);
    expect(told[1]!.length).toBeGreaterThan(told[0]!.length);
  });
  it("names up to two officers and no more, and moves on only for a choice it was offered", () => {
    const at = play(evening("costly"), "", "", "1");
    expect(sayEvening(at, "1 2 3").beat).toBe("whom");
    expect(sayEvening(at, "9").beat).toBe("whom");
    const two = sayEvening(at, "1 3");
    expect(words(two)).toContain("Mr Ashby");
    expect(words(two)).toContain("Mr Penhallow");
  });
  it("asks about the fault only when there was one, and a fault left out is remembered by the man who kept the log", () => {
    expect(play(evening("costly"), "", "", "1", "1").beat).toBe("fault");
    expect(play(evening("clean"), "", "", "1", "1").beat).toBe("ask");
    const out = play(evening("costly"), "", "", "1", "1", "2", "1", "", "", "");
    expect(out.career.ledger.some((x) => x.when === "first-command-evening" && /Furet/.test(x.cause))).toBe(true);
    expect(eveningFrame(play(evening("costly"), "", "", "1", "1", "2", "1", "", "")).answer!.map((p) => p.words).join(" ")).toMatch(/Furet/);
  });
  it("keeps his letter and the answer in his papers", () => {
    const e = play(evening("costly"), "", "", "2", "1 3", "1", "2", "", "", "");
    expect(e.career.letters.map((l) => l.from)).toEqual(["James Darrow", "Admiral Sir Edmund Carrow"]);
    expect(e.career.letters[0]!.lines.join(" ")).toContain("fifteen killed");
  });
  it("raises a named man's regard by one, and the man recommended by two", () => {
    const r = (e: Evening, role: string) => e.career.people.find((p) => p.role === role)!.regard;
    const start = evening("costly"), end = play(start, "", "", "1", "1 3", "1", "2", "", "", "");
    expect(r(end, "first-lieutenant") - r(start, "first-lieutenant")).toBe(2);
    expect(r(end, "master") - r(start, "master")).toBe(1);
  });
  it("speaks of the printer only when the letter is going to be printed", () => {
    const answer = (name: string, ...ls: string[]) => eveningFrame(play(evening(name), ...ls, "")).answer!.map((p) => p.words).join(" ");
    expect(answer("costly", "", "", "2", "1", "1", "1")).not.toMatch(/printer|Gazette/);
    expect(answer("clean", "", "", "2", "1", "1")).toMatch(/printer/);
  });
  it("fits on the sheet, at its longest", () => {
    for (const name of ["costly", "clean"]) expect(words(play(evening(name), "", "", "2", "1 2", "1", "2")).split(/\s+/).length).toBeLessThan(245);
  });
});

describe("what the page is sent", () => {
  const every = (name: string) => {
    const seen: Evening[] = [];
    const go = (e: Evening) => {
      seen.push(e);
      const f = eveningFrame(e);
      if (e.beat === "done") return;
      for (const l of f.choices ? f.choices.map((_, i) => String(i + 1)) : [""]) go(sayEvening(e, l));
    };
    go(evening(name));
    return seen;
  };
  it("carries no regard, standing, spirits, favour or effect, in any frame there can be", () => {
    for (const e of [...every("costly"), ...every("clean")]) {
      const keys: string[] = [];
      JSON.stringify(eveningFrame(e), (k, v) => { keys.push(k); return v; });
      expect(keys.filter((k) => /regard|standing|social|seamanship|spirits|yards|effect|ledger|treatment|career/i.test(k))).toEqual([]);
    }
  });
  it("can be read without the picture: the text has the sheet, the list, the things and the choices", () => {
    const t = eveningText(play(evening("costly"), "", "")).join("\n");
    expect(t).toContain("1. ");
    expect(eveningText(play(evening("costly"), "")).join("\n")).toMatch(/six-pounder/);
    expect(eveningText(play(evening("costly"), "", "", "1", "1", "1", "1", "", "")).join("\n")).toContain("E. Carrow");
  });
});
