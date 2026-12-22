import { describe, expect, it } from "vitest";
import { F5_WEATHERLINESS, frigateAtSea, sail } from "./support.ts";
import { addVessel, ours, type World } from "../../src/orders/world.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { LUGGER } from "../../src/ship/classes/lugger.ts";
import { knownOf, nameOf } from "../../src/orders/known.ts";
import { canMakeOut, kindWord, rigWord, stageWords } from "../../src/orders/stages.ts";
import { showColours } from "../../src/orders/colours.ts";
import { EDGE_ON, flagAngle } from "../../src/orders/signals.ts";
import { contextFor } from "../../src/command/context.ts";
import { describeEvent } from "../../src/present/text.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";

const miles = (n: number) => n * NAUTICAL_MILE;

/** A clear day of twenty miles, ours hove to heading north, and a French brig lying still `nm` miles to the east, broadside on. */
function brigOff(nm: number, heading = 0): World {
  const w = frigateAtSea({ preset: "bare poles", speedKn: 0, heading: 0 });
  w.visibility = { clear: miles(20) };
  const me = ours(w).ship;
  const brig = addVessel(w, { id: "brig", cls: ALBATROSS, name: "Sylphe", preset: "bare poles", heading, speedKn: 0, x: me.x + miles(nm), y: me.y, weatherliness: F5_WEATHERLINESS });
  brig.nation = "french";
  return w;
}
const brig = (w: World) => w.ships.find((v) => v.id === "brig")!;

describe("sighting in stages (the-captains-view.md, model 4)", () => {
  it("names a rig as a lookout reads it, and a vessel's kind when her force is made out", () => {
    expect(rigWord(APOLLO)).toBe("ship");
    expect(rigWord(ALBATROSS)).toBe("brig");
    expect(rigWord(LUGGER)).toBe("lugger");
    expect(kindWord(APOLLO)).toBe("frigate");
    expect(stageWords(ALBATROSS, "force")).toBe("a brig-sloop of 18 guns");
    expect(stageWords(ALBATROSS, "colours", "french")).toBe("French colours");
  });

  it("reads a brig's rig from the deck with a glass at five miles broadside on, and not from end-on", () => {
    const w = brigOff(5);
    expect(canMakeOut(w, ours(w), "deck", brig(w), "rig")).toBe(true);
    brig(w).ship.heading = 90; // her stern to us
    expect(canMakeOut(w, ours(w), "deck", brig(w), "rig")).toBe(false);
  });

  it("reads her force with a glass at four miles, not at eight; and never through thick air", () => {
    expect(canMakeOut(brigOff(4), ours(brigOff(4)), "deck", brig(brigOff(4)), "force")).toBe(true);
    const far = brigOff(8);
    expect(canMakeOut(far, ours(far), "deck", brig(far), "force")).toBe(false);
    const hazy = brigOff(4);
    hazy.visibility = { clear: miles(5) };
    expect(canMakeOut(hazy, ours(hazy), "deck", brig(hazy), "force")).toBe(false);
  });

  it("reads her colours only when she shows some", () => {
    const w = brigOff(3);
    expect(canMakeOut(w, ours(w), "deck", brig(w), "colours")).toBe(true); // close enough to read them if hoisted
    const events = sail(w, 300);
    expect(events.filter((e) => e.type === "MadeOut" && e.data?.detail === "colours")).toEqual([]);
  });

  it("edge-on, her colours are read close aboard by the folds of the flag, and not at a mile (T177)", () => {
    // Dead to windward of us her ensign streams straight at us. Found in the ruse at seed 1: the Marie-Jeanne, 174 m to
    // leeward, never read the British ensign our sloop had hoisted over her, and struck only to the Vigilante's signal.
    const w = brigOff(1);
    w.wind.meanDir = 90; w.wind.veer = 0;
    expect(flagAngle(w, brig(w), ours(w))).toBeLessThan(EDGE_ON / 2);
    expect(canMakeOut(w, ours(w), "deck", brig(w), "colours")).toBe(false);
    brig(w).ship.x = ours(w).ship.x + 170;
    expect(flagAngle(w, brig(w), ours(w))).toBeLessThan(EDGE_ON / 2);
    expect(canMakeOut(w, ours(w), "deck", brig(w), "colours")).toBe(true);
  });

  it("reports each stage of a strange sail once, in order, and calls her by what is known", () => {
    const w = brigOff(25);
    sail(w, 30); // the book begun without her: beyond sight from the masthead in twenty-mile air
    const her = brig(w);
    showColours(her, "french");
    her.ship.x = ours(w).ship.x + miles(3);
    const events = sail(w, 600).filter((e) => e.type === "Sighted" || e.type === "MadeOut");
    expect(events.map((e) => e.type === "MadeOut" ? e.data?.detail : e.type)).toEqual(["Sighted", "rig", "colours", "force"]);
    expect(events.map((e) => describeEvent(e, w))).toEqual([
      expect.stringMatching(/sail/i),
      "Officer of the watch: The strange sail is a brig, sir.",
      "Officer of the watch: The brig is showing French colours, sir.",
      "Officer of the watch: The brig is a brig-sloop of 18 guns, sir.",
    ]);
    const k = knownOf(ours(w), "brig")!;
    // Her force made out, she is the brig-sloop to every officer (T27: one name at each stage).
    expect(nameOf(w, k)).toBe("the brig-sloop");
    // The order line knows her as the brig and the brig-sloop, never by her name.
    const mark = contextFor(w).marks.find((m) => m.id === "brig")!;
    expect([mark.name, ...mark.aliases]).toEqual(expect.arrayContaining(["the brig-sloop", "brig", "brig-sloop"]));
    expect(JSON.stringify(mark)).not.toMatch(/Sylphe/);
  });

  it("reports colours changed and hauled down", () => {
    const w = brigOff(25);
    sail(w, 30);
    const her = brig(w);
    showColours(her, "british");
    her.ship.x = ours(w).ship.x + miles(2);
    sail(w, 400);
    showColours(her, "french");
    const changed = sail(w, 60).filter((e) => e.type === "MadeOut").map((e) => describeEvent(e, w));
    expect(changed).toEqual(["Officer of the watch: The brig-sloop has hoisted French colours, sir."]);
    showColours(her, "none");
    const down = sail(w, 120).filter((e) => e.type === "MadeOut").map((e) => describeEvent(e, w));
    expect(down).toEqual(["Officer of the watch: The brig-sloop has hauled down her colours, sir."]);
  });

  it("makes nothing out of a vessel known by name: no level built so far gains a line", () => {
    const w = brigOff(3);
    showColours(brig(w), "french");
    expect(sail(w, 600).filter((e) => e.type === "MadeOut")).toEqual([]);
  });
});
