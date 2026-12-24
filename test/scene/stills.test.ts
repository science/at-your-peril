/** Which staged still is shown at each turn of a talk (tools/scene/src/stills.ts, docs/design/the-stills.md). */
import { CLOSING, MEMORIES, ROOMS } from "../../tools/scene/src/letter/memories.ts";
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ANSWERS, MOMENTS, type TalkState } from "../../src/exercise/talk-words.ts";
import { ASHBY_ROOMS, ASHBY_STILLS, CARROW_ROOMS, CARROW_STILLS, ashbyStill, carrowStill, fresh, glassAt, isHim } from "../../tools/scene/src/stills.ts";
import { REPLIES, type Look } from "../../tools/scene/src/flagship/words.ts";

const he: TalkState = { letter: "named", trust: 1, killed: 0, ship: "Pelican" } as TalkState;
const at = (id: keyof typeof MOMENTS, had: string[] = [], s: Partial<TalkState> = {}) => ashbyStill(MOMENTS[id].lines({ ...he, ...s }), had);
const shots = JSON.parse(readFileSync(new URL("../../tools/scene/shots.json", import.meta.url), "utf8")) as Record<string, { man: string }>;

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
  it("shows Sir Edmund turning from the windows first of all, whatever he says, and never again, for he has sat down", () => {
    for (const l of ["up", "no", "plain"] as Look[]) expect(carrowStill(l, [])).toBe("carrow-turning");
    let had = ["carrow-turning"]; for (let i = 0; i < 24; i++) had = [...had, carrowStill((["up", "chart", "no", "dry"] as Look[])[i % 4]!, had)];
    expect(had.filter((n) => n === "carrow-turning")).toHaveLength(1);
  });
  it("shows Sir Edmund over his papers when he is told of as writing, unless he is so already", () => {
    expect(carrowStill("dry", ["carrow-turning"], REPLIES.yard.well.words)).toBe("carrow-reading");
    expect(carrowStill("plain", ["carrow-turning"], REPLIES.credits.civil.words)).toBe("carrow-reading");
    expect(carrowStill("dry", ["carrow-reading"], REPLIES.yard.well.words)).toBe("carrow-close-dry");
    expect(carrowStill("no", ["carrow-turning"], REPLIES.reasons.well.words)).toBe("carrow-close-no");
  });
  it("has him turn from the windows after the painting of the cabin, which is not one of his stills", () => { expect(carrowStill("up", ["carrow-cabin"])).toBe("carrow-turning"); });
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
    expect(Object.keys(shots).sort()).toEqual(all); expect(rooms).toEqual([...ASHBY_ROOMS, ...CARROW_ROOMS].sort());
    // The letter's have their own rules (memories.test.ts).
    expect(readdirSync("tools/scene/public/stills").sort()).toEqual([...all, ...rooms, ...MEMORIES, ...ROOMS, ...CLOSING].map((n) => `${n}.webp`).sort());
    for (const l of ["bent", "up", "plain", "dry", "no", "weighing", "reading", "chart"] as Look[]) { const one = carrowStill(l, []); expect(CARROW_STILLS).toContain(one); expect(carrowStill(l, [one])).not.toBe(one); }
  });
});
