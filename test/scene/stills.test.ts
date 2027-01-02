/** Which staged still is shown at each turn of a talk (tools/scene/src/stills.ts, docs/design/the-stills.md). */
import { CLOSING, MEMORIES, PAPERS, ROOMS } from "../../tools/scene/src/letter/memories.ts";
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ENDS as OCTOBER } from "../../src/exercise/inn-words.ts";
import { ANSWERS, ENDS, MOMENTS, type TalkState } from "../../src/exercise/talk-words.ts";
import { ASHBY_ROOMS, ASHBY_STILLS, CARROW_ROOMS, CARROW_STILLS, ashbyStill, fresh, freshHere, glassAt, isHim, roomLeft } from "../../tools/scene/src/stills.ts";

const he: TalkState = { letter: "named", trust: 1, killed: 0, ship: "Pelican" } as TalkState;
const at = (id: keyof typeof MOMENTS, had: string[] = [], s: Partial<TalkState> = {}) => ashbyStill(MOMENTS[id].lines({ ...he, ...s }), had);
const shots = JSON.parse(readFileSync(new URL("../../tools/scene/shots.json", import.meta.url), "utf8")) as Record<string, { man?: string; room: string }>;

describe("the room when he has gone", () => {
  const stills = readdirSync(new URL("../../tools/scene/public/stills/", import.meta.url)), plates = readdirSync(new URL("../../tools/scene/public/plates/", import.meta.url));
  it("is painted for every way that either talk may end, the career's by daylight (T242, P5; T259)", () => {
    const all = [...Object.keys(ENDS).map((e) => roomLeft(e as never, false)), ...Object.keys(OCTOBER).map((e) => roomLeft(e as never, true))];
    expect(all.length).toBeGreaterThan(8);
    for (const r of all) { for (const p of [r.painting, r.after]) if (p) expect(stills).toContain(`${p}.webp`); expect(plates).toContain(`inn-wide-${r.table}`); }
    expect(roomLeft("slips", true)).toEqual({ painting: "inn-hurt", after: "inn-hurt-dusk", table: "hurt" }); // his wine not finished, and his gloves left; and the same table when the night has come
    // There is no dark painting of a table with nothing of his left on it: the day's stays up while the next morning is told, since the flagship does nothing to be watched for.
    for (const end of ["flag", "cool", "stay", "parts"] as const) expect(roomLeft(end, true), end).toEqual({ painting: "inn-flag", after: "inn-flag", table: "flag" });
    expect(roomLeft("flag", false)).toEqual({ painting: "inn-flag", after: null, table: "flag" });
  });
});

describe("the still for a moment", () => {
  it("shows what is being told: his doubt as he turns the glass, his face at the window as he speaks of the flagship, the room when he is thinking", () => {
    expect(at("doubt")).toBe("ashby-close-amused");
    expect(at("offer")).toBe("ashby-harbour");
    expect(at("caught")).toBe("ashby-close-hurt");
    expect(at("opinion")).toBe("ashby-close-resolved");
    expect(at("word")).toBe("ashby-close-abashed");
    expect(at("time")).toBe("ashby-wide");
  });
  it("is never the one that is up already, and not the one before it if there is another", () => {
    for (const id of Object.keys(MOMENTS) as (keyof typeof MOMENTS)[]) { const one = at(id), two = at(id, [one]), three = at(id, [one, two]); expect(two, id).not.toBe(one); expect(three, id).not.toBe(two); expect(three, id).not.toBe(one); }
    for (const a of Object.values(ANSWERS)) { const one = ashbyStill([a(he)], []); expect(ashbyStill([a(he)], [one])).not.toBe(one); }
    expect(fresh(["a", "b"], ["a", "b"], ["a", "b", "c"])).toBe("c");
  });
  it("in a scene with several places, takes another of the same place before one of anywhere else, and else keeps the one that is up (T219)", () => {
    expect(freshHere(["count", "table"], ["table", "count"], ["table", "count", "abbe"])).toBe("abbe");
    expect(freshHere(["count"], ["table", "count"], ["table", "count"])).toBe("count");
    expect(freshHere(["count", "table"], ["table", "count"], ["table", "count"])).toBe("table");
    expect(freshHere(["count"], ["gangway", "lantern"], ["count"])).toBe("count");
  });
  it("has the inn without him for every way that the talk may end, and at dusk for those after which nothing is seen from the window", () => {
    for (const end of ["flag", "stay", "step", "hurt"]) expect(ASHBY_ROOMS).toContain(`inn-${end}`);
    for (const end of ["step", "hurt"]) expect(ASHBY_ROOMS).toContain(`inn-${end}-dusk`);
  });
  it("knows the landlord's glass in the stills that show it, and Mr Ashby in the painting of the room", () => {
    expect(glassAt("ashby-wide", { x: 0.2, y: 0.77 })).toBe(true); expect(glassAt("ashby-wide", { x: 0.5, y: 0.77 })).toBe(false); expect(glassAt("ashby-close-plain", { x: 0.2, y: 0.77 })).toBe(false);
    expect(isHim({ x: 0.52, y: 0.5 })).toBe(true); expect(isHim({ x: 0.55, y: 0.8 })).toBe(true); expect(isHim({ x: 0.25, y: 0.66 })).toBe(false);
  });
  it("has no picture of hands (the user, 2026-12-24: \"stay away from hands entirely in our shots\")", () => {
    expect([...ASHBY_STILLS, ...CARROW_STILLS, ...Object.keys(shots)].filter((n) => /hand/.test(n))).toEqual([]);
  });
  it("is always one that is staged, of the right man", () => {
    for (const n of ASHBY_STILLS) expect(shots[n]?.man, n).toBe("Ashby");
    for (const n of CARROW_STILLS) expect(shots[n]?.man, n).toBe("Carrow");
    // And each has its picture, and no picture is kept of one that is not.
    const rooms = Object.keys((JSON.parse(readFileSync("tools/scene/openings.json", "utf8")) as { pictures: object }).pictures).sort(), all = [...ASHBY_STILLS, ...CARROW_STILLS].sort();
    // Those of mission 2's opening are photographed and wait for the user's word before they are painted (T274): each is one of its cards.
    const opening = ["castle", "castlenight", "study", "deck", "supper", "council", "surgeon", "stair"], waiting = Object.keys(shots).filter((n) => opening.includes(shots[n]!.room)), both = JSON.parse(readFileSync("tools/scene/cards.json", "utf8")) as { pictures: object; planned: object; sketches: object }, cards = Object.keys(both.pictures), sketches = Object.keys(both.sketches), planned = Object.keys(both.planned);      // and one that no scene asks for yet has its card among the planned (T293)
    for (const n of waiting) expect([...cards, ...planned], n).toContain(n.replace(/-lisle$/, ""));
    // A card with Mr Ashby in it has a second picture for when he has sailed (T283): the same in all but the man.
    for (const n of waiting.filter((n) => n.endsWith("-lisle"))) expect(JSON.stringify(shots[n]).replaceAll("Lisle", "Ashby"), n).toBe(JSON.stringify(shots[n.replace(/-lisle$/, "")]));
    expect(Object.keys(shots).filter((n) => !waiting.includes(n)).sort()).toEqual(all); expect(rooms).toEqual([...ASHBY_ROOMS, ...CARROW_ROOMS].sort());
    // The letter's have their own rules (memories.test.ts), and mission 2's opening its own list (cards.test.ts), and so have the officers' sketches (scrap.test.ts).
    expect(readdirSync("tools/scene/public/stills").sort()).toEqual([...all, ...rooms, ...MEMORIES, ...ROOMS, ...CLOSING, ...PAPERS, ...cards, ...sketches].map((n) => `${n}.webp`).sort());
  });
});
