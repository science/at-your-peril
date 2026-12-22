import { describe, expect, it } from "vitest";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { canonicalSails, sailsNamed, sailWorkWords } from "../../src/ship/groups.ts";

/** Sails named singly or in groups (docs/design/working-the-sails.md, section 5). */
describe("naming sails", () => {
  const ids = (words: string) => sailsNamed(APOLLO, words)?.ids;

  it("names a kind of sail on every mast", () => {
    expect(ids("topgallants")).toEqual(["fore-topgallant", "main-topgallant", "mizzen-topgallant"]);
    expect(ids("the royals")).toEqual(["fore-royal", "main-royal"]);
    expect(ids("topsails")).toEqual(["fore-topsail", "main-topsail", "mizzen-topsail"]);
    expect(ids("the courses")).toEqual(["fore-course", "main-course"]);
    expect(ids("headsails")).toEqual(["jib", "fore-topmast-staysail"]);
    expect(ids("staysails")).toEqual(["fore-topmast-staysail", "main-staysail", "main-topmast-staysail", "mizzen-staysail"]);
    expect(ids("studding sails")).toHaveLength(5);
  });

  it("names a sail by its name, with or without 'sail', and by the period's own words", () => {
    expect(ids("the fore topgallant")).toEqual(["fore-topgallant"]);
    expect(ids("main topgallant sail")).toEqual(["main-topgallant"]);
    expect(ids("the mainsail")).toEqual(["main-course"]);
    expect(ids("foresail")).toEqual(["fore-course"]);
    expect(ids("the spanker")).toEqual(["spanker"]);
    expect(ids("the jib")).toEqual(["jib"]);
    expect(ids("mizzen topsail")).toEqual(["mizzen-topsail"]);
    expect(ids("top-gallants")).toEqual(["fore-topgallant", "main-topgallant", "mizzen-topgallant"]);
  });

  it("names every sail she has, studding sails apart", () => {
    const all = ids("everything")!;
    expect(all).toContain("spanker");
    expect(all).not.toContain("fore-lower-studding");
    expect(ids("all the sails")).toEqual(all);
    expect(ids("the sails")).toEqual(all);
  });

  it("gives the words to say them back in", () => {
    expect(sailsNamed(APOLLO, "topgallants")!.name).toBe("the topgallants");
    expect(sailsNamed(APOLLO, "the mainsail")!.name).toBe("the main course");
    expect(sailsNamed(APOLLO, "everything")!.name).toBe("every sail");
    expect(sailsNamed(APOLLO, "courses")!.plural).toBe(true);
    expect(sailsNamed(APOLLO, "the jib")!.plural).toBe(false);
  });

  it("names nothing it does not know", () => {
    expect(sailsNamed(APOLLO, "the guns")).toBeNull();
    expect(sailsNamed(APOLLO, "topsails and courses")).toBeNull();
    expect(sailsNamed(APOLLO, "")).toBeNull();
  });
});

describe("the canonical words for sails, whatever the class", () => {
  it("one word for each kind, and each single sail by its name", () => {
    expect(canonicalSails("the top-gallants")).toBe("topgallants");
    expect(canonicalSails("t'gallant sails")).toBe("topgallants");
    expect(canonicalSails("all the sails")).toBe("everything");
    expect(canonicalSails("the mainsail")).toBe("main course");
    expect(canonicalSails("main topgallant sail")).toBe("main topgallant");
    expect(canonicalSails("the mizzen royal")).toBe("mizzen royal"); // a sail the Apollo does not carry
    expect(canonicalSails("the guns")).toBeNull();
  });

  it("names the same sails in the class as the words did", () => {
    for (const w of ["topgallants", "the mainsail", "main topgallant sail", "everything", "headsails"]) {
      expect(sailsNamed(APOLLO, canonicalSails(w)!)!.ids).toEqual(sailsNamed(APOLLO, w)!.ids);
    }
    expect(sailsNamed(APOLLO, "mizzen royal")).toBeNull();
  });
});

describe("a brig's boom mainsail (found in T136: no order could name it)", () => {
  it("is the sail in the spanker's place, by its own name or the frigate's; her mainsail is still the main course", () => {
    expect(canonicalSails("the boom mainsail")).toBe("spanker");
    expect(sailsNamed(ALBATROSS, "spanker")).toEqual({ ids: ["spanker"], name: "the boom mainsail", plural: false });
    expect(sailsNamed(ALBATROSS, "the boom mainsail")!.ids).toEqual(["spanker"]);
    expect(sailsNamed(ALBATROSS, "mainsail")!.ids).toEqual(["main-course"]);
    expect(sailsNamed(APOLLO, "spanker")!.name).toBe("the spanker");
  });

  it("is brailed up, not clewed up", () => {
    expect(sailWorkWords("clew-up", "the boom mainsail")).toEqual({ order: "brail up the boom mainsail", done: "brailed up" });
  });
});
