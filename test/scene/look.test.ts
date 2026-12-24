import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { letterIsPainted, lookOf } from "../../tools/scene/src/look.ts";

const of = (q: string) => lookOf(new URLSearchParams(q));

describe("which pictures the rooms are shown in", () => {
  it("shows the finished ones unless the plain ones are asked for", () => {
    expect(of("day=costly").finished).toBe(true);
    expect(of("day=costly&look=mix").finished).toBe(true);
    expect(of("day=costly&look=plain").finished).toBe(false);
  });
  it("shows Mr Ashby in his chair only when asked, and only in the finished room", () => {
    expect(of("talk=named").ashby).toBe(false);
    expect(of("talk=named&ashby=1").ashby).toBe(true);
    expect(of("talk=named&look=plain&ashby=1").ashby).toBe(false);
  });
  it("tells a talk in paintings, unless the live room is asked for, and nothing else", () => {
    expect(of("talk=named")).toEqual({ finished: true, ashby: false, stills: true });
    expect(of("talk=named&ashby=3").stills).toBe(true); expect(of("day=costly").stills).toBe(false);
    for (const live of ["0", "1"]) expect(of(`talk=named&ashby=${live}`).stills).toBe(false);
    expect(of("talk=named&look=plain&ashby=3").stills).toBe(false);
  });
  it("has the pictures it shows by default in the repository", () => {
    for (const n of ["evening-costly", "evening-clean", "morning-costly", "morning-clean", "inn-wide", "inn-window", "inn-roofs"]) expect(existsSync(`tools/scene/public/mix/${n}.webp`), n).toBe(true);
    expect(readFileSync(".gitignore", "utf8")).not.toMatch(/tools\/scene\/public\/(mix|plates)/);
  });
  it("tells the letter in paintings on its own page, unless the live room is asked for", () => {
    const at = (q: string) => letterIsPainted(new URLSearchParams(q));
    expect(["", "day=clean", "day=costly&quick"].map(at)).toEqual([true, true, true]); expect(["talk=named", "room=live", "day=clean&room=live", "still", "look=plain", "trial=1"].map(at)).toEqual([false, false, false, false, false, false]);
  });
});
