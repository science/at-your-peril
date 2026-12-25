/** Which paintings the letter calls up (docs/design/the-stills.md, "The letter"): every wording the clerk can offer has one, and it is of what the words say. */
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DAYS, eveningOf } from "../../src/cli/evening.ts";
import { eveningFrame, sayEvening } from "../../src/exercise/evening.ts";
import { mattersOf, naming, officersOf, OPENING, wordingsOf, type LetterDay, type Matter } from "../../src/exercise/letter-words.ts";
import { newCareer } from "../../src/exercise/career.ts";
import { MEMORIES, memoriesOf, roomOf, thingIn, THINGS } from "../../tools/scene/src/letter/memories.ts";
import { MOVES } from "../../tools/scene/src/stills.ts";

const career = newCareer("James Darrow", "parson"), of = (m: Matter, n: number, d: LetterDay) => { const w = wordingsOf(m, d, career)[n - 1]!; return memoriesOf(w.words || `(${w.gist})`, []); };
const day = (o: Partial<LetterDay> = {}): LetterDay => ({ ship: "Pelican", ended: "done", killed: 3, wounded: 4, heavy: false, struck: ["Vigilante"], boarded: ["Vigilante"], away: [], merchants: [], ran: [], retaken: [], fought: 40, opened: 60, raked: 0, verdict: "par", rigs: { Vigilante: "gun-brig", Furet: "lugger" }, ...o });
const days = () => [day(), day({ killed: 0, wounded: 0 }), day({ struck: [], boarded: [], away: ["Vigilante"], verdict: "nothing" }), day({ struck: [], boarded: [], opened: undefined, fought: undefined }), ...DAYS.map((d) => eveningOf(d, false).day)];

describe("the paintings the letter calls up", () => {
  it("opens on the convoy in the breaking fog", () => expect(memoriesOf(OPENING, [])).toEqual(["mem-daybreak"]));
  it("shows each of the officers he names, at what he did, and nobody else", () => {
    expect(of("credit", 1, day())).toEqual(["mem-ashby-gun", "mem-lisle-boat"]); expect(of("credit", 1, day({ boarded: [] }))).toEqual(["mem-ashby-gun", "mem-lisle-guns"]);
    const each = { "first-lieutenant": "mem-ashby-gun", "second-lieutenant": "mem-lisle-boat", master: "mem-master", surgeon: "mem-surgeon", boatswain: "mem-coombe", gunner: "mem-tilley" } as const;
    for (const o of officersOf(day(), career)) { const w = naming([o.role], day(), career).words; expect(memoriesOf(w, [w]), o.role).toEqual([each[o.role as keyof typeof each]]); }
  });
  it("shows the people running out their gun, and everybody when nobody is named", () => { expect(of("credit", 2, day())[0]).toBe("mem-gun-crew"); expect(of("credit", 3, day())).toEqual(["mem-company"]); });
  it("tells it at length by the fight, and by the raking if she was raked", () => { expect(of("telling", 2, day())).toEqual(["mem-closing", "mem-struck"]); expect(of("telling", 2, day({ raked: 2 }))).toEqual(["mem-closing", "mem-raked"]); });
  it("shows him himself when he takes the day to himself, and never else (the user, 2026-12-24)", () => {
    expect(of("credit", 4, day())).toEqual(["mem-captain"]); for (const d of days()) for (const m of mattersOf(d)) for (const [n, w] of wordingsOf(m, d, career).entries()) if (w.reads.credit !== "self") expect(of(m, n + 1, d), w.words).not.toContain("mem-captain");
    for (const s of ["I take the fault of it to myself.", "It was my own judgment that was wrong, and I am sorry for it.", "I have little to say for myself."]) expect(memoriesOf(s, ["The people stood to their guns."]), s).not.toContain("mem-captain");
  });
  it("shows what went wrong, and the log when he leaves it out", () => {
    for (const [d, name] of [[day({ away: ["Furet"] }), "mem-away"], [day({ boarded: [] }), "mem-unboarded"], [day({ retaken: ["Marie-Jeanne"] }), "mem-retaken"], [day({ ran: ["Marie-Jeanne"] }), "mem-ran"], [day({ falseColours: "French" }), "mem-colours"]] as const) {
      expect(of("fault", 1, d)).toEqual([name]); expect(of("fault", 2, d)).toEqual([name]); expect(of("fault", 3, d)).toEqual(["mem-log"]);
    }
  });
  it("shows the dead as he speaks of them", () => expect([1, 2, 3].map((n) => of("dead", n, day())[0])).toEqual(["mem-surgeon", "mem-dead", "mem-empty"]));
  it("shows what he asks for", () => expect([1, 2, 3].map((n) => of("ask", n, day())[0])).toEqual(["mem-quiet", "mem-families", "mem-yard"]));
  it("never fires a gun on a day without one", () => {
    const none = day({ struck: [], boarded: [], fought: undefined, opened: undefined, killed: 0, wounded: 0, verdict: "nothing" });
    for (const n of [1, 2, 3]) expect(of("telling", n, none)).toEqual(["mem-away"]);
    for (const n of [1, 2, 3, 4]) expect(of("credit", n, none)).not.toContain("mem-captain");
  });
  it("has one for every wording of every kind of day, painted, and with a move", () => {
    for (const d of days()) for (const m of ["telling", "credit", "dead", "ask"] as const) for (const n of [1, 2, 3]) expect(of(m, n, d).length, `${m} ${n}`).toBeGreaterThan(0);
    for (const n of MEMORIES) { expect(MOVES[n], n).toBeDefined(); expect(existsSync(`tools/scene/public/stills/${n}.webp`), n).toBe(true); }
  });
  it("reads his own words by the people in them, and falls back on the clerk's", () => {
    expect(memoriesOf("Mr Penhallow handled her as if she had been a wherry.", [])).toEqual(["mem-master"]);
    expect(memoriesOf("I owe the victory to nobody but myself.", [])).toEqual(["mem-captain"]);
    expect(memoriesOf("I beg something may be done for the widows.", [])).toEqual(["mem-families"]);
    expect(memoriesOf("Xyzzy.", ["The people stood to their guns."])).toEqual(["mem-gun-crew"]);
  });
});

describe("the cabin painted", () => {
  it("has a painting of itself for every day, by evening and by morning", () => {
    for (const hole of [true, false]) for (const ensign of [true, false]) for (const stove of [true, false]) for (const day of [true, false]) { const n = roomOf({ hole, ensign, stove, day }); expect(existsSync(`tools/scene/public/stills/${n}.webp`), n).toBe(true); expect(MOVES[n], n).toBeDefined(); }
  });
  it("knows where everything lies that he may be told of", () => {
    for (const d of DAYS) { const e = sayEvening(eveningOf(d, false), ""), f = eveningFrame(e), room = roomOf(f.room); for (const t of f.things) { const b = THINGS(room)[t.id]; expect(b, `${d} ${t.id}`).toBeDefined(); expect(thingIn(room, f.things, { x: (b![0] + b![2]) / 2, y: (b![1] + b![3]) / 2 }), `${d} ${t.id}`).toBeTruthy(); } }
  });
});
