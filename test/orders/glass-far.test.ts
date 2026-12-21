/**
 * The glass far off (T133, docs/design/the-glass-far-off.md): her character read as a stage between her rig and her
 * force, as a supposition that may be wrong; looked at again as she closes, and corrected aloud; her ports counted
 * make it a statement, "after all" when it differs.
 */
import { describe, expect, it } from "vitest";
import { F5_WEATHERLINESS, frigateAtSea, sail } from "./support.ts";
import { addVessel, ours, type World } from "../../src/orders/world.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { GUN_BRIG } from "../../src/ship/classes/gun-brig.ts";
import { knownOf, nameOf } from "../../src/orders/known.ts";
import { judgeHer } from "../../src/orders/stages.ts";
import { showColours } from "../../src/orders/colours.ts";
import { describeEvent } from "../../src/present/text.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { Rng } from "../../src/core/rng.ts";
import type { GameEvent } from "../../src/orders/world.ts";

const miles = (n: number) => n * NAUTICAL_MILE;

/** A clear day of twenty miles, ours hove to heading north, the book begun without her; then a French brig `nm` miles east, broadside on. */
function brigOff(nm: number, heading = 0, cls = ALBATROSS): World {
  const w = frigateAtSea({ preset: "bare poles", speedKn: 0, heading: 0 });
  w.visibility = { clear: miles(20) };
  const me = ours(w).ship;
  const brig = addVessel(w, { id: "brig", cls, name: "Sylphe", preset: "bare poles", heading, speedKn: 0, x: me.x + miles(40), y: me.y, weatherliness: F5_WEATHERLINESS });
  brig.nation = "french";
  sail(w, 30);
  brig.ship.x = me.x + miles(nm);
  return w;
}
const brig = (w: World) => w.ships.find((v) => v.id === "brig")!;
const made = (events: GameEvent[]) => events.filter((e) => e.type === "Sighted" || e.type === "MadeOut");

describe("her character, the stage between her rig and her force (T133)", () => {
  it("is read at nine miles, hull down, after her rig, as a supposition with his reason", () => {
    const w = brigOff(9);
    const events = made(sail(w, 600));
    expect(events.map((e) => e.type === "MadeOut" ? e.data?.detail : e.type)).toEqual(["Sighted", "rig", "character"]);
    const said = describeEvent(events[2]!, w)!;
    expect(said).toMatch(/^Officer of the watch: The brig looks like (a man-of-war|a merchant brig), sir, by [^.]+\./);
    // Far off it is guess-work, and said so.
    expect(said).toMatch(/It's guess-work yet\.$/);
    // A supposition does not rename her: she is still the brig.
    expect(nameOf(w, knownOf(ours(w), "brig")!)).toBe("the brig");
  });

  it("is not reported once her ports are counted: her force says what she is", () => {
    const w = brigOff(3);
    const details = made(sail(w, 600)).map((e) => e.type === "MadeOut" ? e.data?.detail : e.type);
    expect(details).toEqual(["Sighted", "rig", "force"]);
  });

  it("is looked at again as she closes, and corrected aloud when his opinion changes", () => {
    const w = brigOff(9);
    sail(w, 600);
    const k = knownOf(ours(w), "brig")!;
    // He took her for a merchant brig far off.
    k.judged = { t: w.t, band: 0, character: "merchantman", cls: "merchant brig", reason: "by her short yards and her patched canvas" };
    // She closes to three miles, end-on, so her ports cannot be counted.
    const her = brig(w);
    her.ship.x = ours(w).ship.x + miles(3);
    her.ship.heading = 270;
    showColours(her, "french");
    const said = made(sail(w, 120)).filter((e) => e.data?.detail === "character").map((e) => describeEvent(e, w));
    expect(said).toEqual([expect.stringMatching(/^Officer of the watch: The brig is no merchant brig, sir, I think: she looks like a man-of-war now, by her pendant/)]);
    expect(knownOf(ours(w), "brig")!.judged!.band).toBe(2);
  });

  it("gives his opinion of her build within four miles, against the colours she shows", () => {
    // A French-built gun-brig under British colours.
    const w = brigOff(9, 0, GUN_BRIG);
    sail(w, 600);
    const her = brig(w);
    showColours(her, "british");
    her.ship.x = ours(w).ship.x + miles(3);
    her.ship.heading = 270;
    const said = made(sail(w, 120)).filter((e) => e.data?.detail === "character").map((e) => describeEvent(e, w)).join(" ");
    // His opinion is drawn, and may be wrong: a Frenchman against her colours, or English-built and nothing to remark.
    expect(said).toMatch(/(a Frenchman by the cut of her sails, sir, though she shows British colours|A Frenchman by the cut of her sails, though she shows British colours|English-built by the cut of her sails(, sir)?)\.$/);
    // Over many vessels he is right more often than not, even against her colours (seven in ten at a mile and a half).
    let french = 0;
    for (let i = 0; i < 40; i++) {
      const v = brigOff(9, 0, GUN_BRIG);
      v.rng = new Rng(100 + i);
      sail(v, 600);
      const h = brig(v);
      showColours(h, "british");
      h.ship.x = ours(v).ship.x + miles(1.5);
      sail(v, 90); // a fresh look of a minute; her ports would be counted in two
      if (knownOf(ours(v), "brig")!.judged!.build === "french") french++;
    }
    expect(french).toBeGreaterThan(20);
  });

  it("says 'after all' when her ports counted show she is not what he supposed", () => {
    const w = brigOff(9);
    sail(w, 600);
    const k = knownOf(ours(w), "brig")!;
    k.judged = { t: w.t, band: 2, character: "man-of-war", cls: "gun-brig", reason: "by her pendant" };
    brig(w).ship.x = ours(w).ship.x + miles(3);
    const force = made(sail(w, 300)).filter((e) => e.data?.detail === "force").map((e) => describeEvent(e, w));
    expect(force).toEqual(["Officer of the watch: She's no gun-brig after all, sir: the brig is a brig-sloop of 18 guns."]);
  });

  it("is judged on its own dice: the world's stream is not drawn from", () => {
    const w = brigOff(9);
    const before = [...w.rng.getState()];
    const j = judgeHer(w, ours(w), brig(w));
    expect(j.band).toBe(0);
    expect([...w.rng.getState()]).toEqual(before);
    expect(w.umpires?.["judge:brig"]).toBeDefined();
  });
});
