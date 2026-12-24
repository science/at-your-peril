/** Which staged still is shown at each turn of a talk (tools/scene/src/stills.ts, docs/design/the-stills.md). */
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ANSWERS, MOMENTS, type TalkState } from "../../src/exercise/talk-words.ts";
import { ASHBY_STILLS, CARROW_STILLS, ashbyStill, carrowStill, fresh } from "../../tools/scene/src/stills.ts";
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
  it("has no picture of hands (the user, 2026-12-24: \"stay away from hands entirely in our shots\")", () => {
    expect([...ASHBY_STILLS, ...CARROW_STILLS, ...Object.keys(shots)].filter((n) => /hand/.test(n))).toEqual([]);
  });
  it("is always one that is staged, of the right man", () => {
    for (const n of ASHBY_STILLS) expect(shots[n]?.man, n).toBe("Ashby");
    for (const n of CARROW_STILLS) expect(shots[n]?.man, n).toBe("Carrow");
    // And each has its picture, and no picture is kept of one that is not.
    const all = [...ASHBY_STILLS, ...CARROW_STILLS].map((n) => `${n}.webp`).sort();
    expect(readdirSync("tools/scene/public/stills").sort()).toEqual(all); expect(Object.keys(shots).map((n) => `${n}.webp`).sort()).toEqual(all);
    for (const l of ["bent", "up", "plain", "dry", "no", "weighing", "reading", "chart"] as Look[]) { const one = carrowStill(l, []); expect(CARROW_STILLS).toContain(one); expect(carrowStill(l, [one])).not.toBe(one); }
  });
});
