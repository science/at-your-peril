import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { lookOf } from "../../tools/scene/src/look.ts";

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
  it("tells the talk in stills, with him seen from behind in the live room, only when asked, and only in the finished room", () => {
    expect(of("talk=named&ashby=3")).toEqual({ finished: true, ashby: true, stills: true });
    expect(of("talk=named&ashby=1").stills).toBe(false);
    expect(of("talk=named&look=plain&ashby=3").stills).toBe(false);
  });
  it("has the pictures it shows by default in the repository", () => {
    for (const n of ["evening-costly", "evening-clean", "morning-costly", "morning-clean", "inn-wide", "inn-window", "inn-roofs"]) expect(existsSync(`tools/scene/public/mix/${n}.webp`), n).toBe(true);
    expect(readFileSync(".gitignore", "utf8")).not.toMatch(/tools\/scene\/public\/(mix|plates)/);
  });
});
