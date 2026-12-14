/**
 * T49: the officers named in their lines. The first time an officer speaks in a game, his name and his post
 * in full; after that his name and his post as the period wrote it short; the call to answer him by name.
 * Officers with no name, and levels with none, keep the post alone.
 */
import { describe, expect, it } from "vitest";
import { PELICAN_PEOPLE } from "../../src/exercise/career.ts";
import { answering, attributed, castOf, named, naming, speakerOf, unnamed } from "../../src/present/speaker.ts";

const pelican = () => naming(castOf(PELICAN_PEOPLE));

describe("the officers named in their lines (T49)", () => {
  it("names an officer in full the first time he speaks, then short with his post as the period wrote it", () => {
    const n = pelican();
    expect(named(n, "First lieutenant: The cutter's away, sir.")).toBe("Mr Robert Ashby, first lieutenant: The cutter's away, sir.");
    expect(named(n, "First lieutenant: She's alongside, sir.")).toBe("Mr Ashby (1st Lieut.): She's alongside, sir.");
    expect(named(n, "[08:02] Master: Steady, sir: north.")).toBe("[08:02] Mr Josiah Penhallow, master: Steady, sir: north.");
    expect(named(n, "[08:03] Master: She has steerage way, sir.")).toBe("[08:03] Mr Penhallow (Master): She has steerage way, sir.");
    expect(named(n, "Surgeon: Two killed, sir.")).toBe("Mr Alexander Rennie, surgeon: Two killed, sir.");
    expect(named(n, "Boatswain: The wreck's saved, sir.")).toBe("Mr Abel Coombe, boatswain: The wreck's saved, sir.");
  });

  it("names him in the call to answer him, and in a question flagged for an answer", () => {
    const n = pelican();
    expect(named(n, "⚑ Master: Shall I heave to, sir? (yes; no; or a new order)")).toBe("⚑ Mr Josiah Penhallow, master: Shall I heave to, sir? (yes; no; or a new order)");
    expect(named(n, "⚑ Answer the first lieutenant: yes; no; or a new order")).toBe("⚑ Answer Mr Ashby: yes; no; or a new order");
    expect(named(n, "⚑ Answer the master: yes; no; or a new order")).toBe("⚑ Answer Mr Penhallow: yes; no; or a new order");
  });

  it("leaves the officers with no name, a line already named and a line no one speaks as they are", () => {
    const n = pelican();
    for (const l of ["Officer of the watch: Sail ho, sir.", "Lookout: Deck there!", "Signal midshipman: Number 71, sir.", "Carpenter: Two feet in the well.",
      "⚑ Officer of the watch: Your orders, sir? (resume to stay the course; belay; or a new order)", "The convoy: no prizes.", "", "> heave to"]) {
      expect(named(n, l)).toBe(l);
    }
    const once = named(n, "First lieutenant: Aye aye, sir.");
    expect(named(n, once)).toBe(once);
  });

  it("keeps the post alone in a level with no names", () => {
    const n = naming({});
    expect(named(n, "First lieutenant: Aye aye, sir.")).toBe("First lieutenant: Aye aye, sir.");
    expect(named(null, "Master: Steady, sir.")).toBe("Master: Steady, sir.");
  });

  it("reads who speaks a line, named or not, and takes the names out again", () => {
    const n = pelican();
    const lines = ["First lieutenant: Aye aye, sir.", "[08:10] First lieutenant: The guns are run out, sir.", "⚑ Answer the first lieutenant: yes; no; or a new order", "Master: Steady, sir."];
    const said = lines.map((l) => named(n, l));
    expect(said.map(speakerOf)).toEqual(["first-lieutenant", "first-lieutenant", null, "master"]);
    expect(said.map((l) => attributed(l.replace(/^⚑ /, "")) || answering(l.replace(/^⚑ /, "")))).toEqual([true, true, true, true]);
    expect(said.map((l) => unnamed(n.cast, l))).toEqual(lines);
  });
});
