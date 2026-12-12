/**
 * T19 (the pre-UAT playtest, item 1): "The guns are short-handed: I'm making up the crews from the others."
 * At quarters the first lieutenant makes up a gun crew too few to work its gun, from crews that cannot work
 * theirs and from the hands to spare among the sail trimmers (parties.ts, SURPLUS_SHARE). Each crew made up
 * is filled to its number, those with most men left first, then forward first; one that cannot be brought
 * to half gives its men to the others.
 */
import { describe, expect, it } from "vitest";
import { casualtiesOf } from "../../src/orders/damage.ts";
import { gunPace, gunsOf } from "../../src/orders/guns.ts";
import { drawSurplus, surplusLeft } from "../../src/orders/parties.ts";
import { enforce } from "../../src/orders/rulings.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { gunsInHand } from "../../src/present/guns-state.ts";
import { engaged, frigateAtSea, sail } from "./support.ts";

const down = (w: World, men: Record<string, number>) => {
  const r = casualtiesOf(ours(w));
  for (const [id, n] of Object.entries(men)) r.out[id] = n;
  enforce(w, ours(w));
};
const workable = (w: World, crew: string) => {
  const v = ours(w), st = gunsOf(v);
  return (v.cls.armament ?? []).filter((g) => `${g.deck}-${g.number}` === crew).every((g) => gunPace(v, st, g) !== null);
};

describe("making up the gun crews", () => {
  it("a crew with every man down is made up from the hands to spare, which are then spent", () => {
    const w = engaged({ seed: 1 });
    expect(surplusLeft(ours(w))).toBe(7);
    down(w, { "upper-5": 10 });
    expect(gunsOf(ours(w)).men?.["upper-5"]).toBe(7);
    expect(workable(w, "upper-5")).toBe(true);
    expect(surplusLeft(ours(w))).toBe(0);
  });

  it("with no hands to spare, two crews under half are made into one, the forward one first", () => {
    const w = engaged({ seed: 1 });
    expect(drawSurplus(w, ours(w), "pumps", 7)).toBe(7);
    down(w, { "upper-5": 10, "upper-6": 7, "upper-7": 7 });
    const men = gunsOf(ours(w)).men!;
    expect([men["upper-5"], men["upper-6"], men["upper-7"]]).toEqual([0, 6, 0]);
    expect(workable(w, "upper-6")).toBe(true);
    expect(workable(w, "upper-7")).toBe(false);
  });

  it("a crew at half or more is left as it is, and the hands to spare go only where a gun would be silent", () => {
    const w = engaged({ seed: 1 });
    down(w, { "upper-2": 5, "upper-3": 9 });
    const men = gunsOf(ours(w)).men!;
    expect(men["upper-2"]).toBe(5);
    expect(men["upper-3"]).toBe(8); // its one man and the seven to spare
    expect(surplusLeft(ours(w))).toBe(0);
  });

  it("goes back as it was when the crews need no making up: the hands to spare are free again", () => {
    const w = engaged({ seed: 1 });
    down(w, { "upper-5": 10 });
    expect(surplusLeft(ours(w))).toBe(0);
    down(w, { "upper-5": 0 });
    expect(gunsOf(ours(w)).men?.["upper-5"]).toBeUndefined();
    expect(surplusLeft(ours(w))).toBe(7);
  });

  it("not at quarters nothing is made up: the watch has no guns to fight", () => {
    const w = frigateAtSea({ seed: 1 });
    down(w, { "upper-5": 10 });
    expect(gunsOf(ours(w)).men?.["upper-5"]).toBe(0);
    expect(surplusLeft(ours(w))).toBe(7);
  });
});

describe("the men drawn to a crew made up", () => {
  it("can be struck there, and the hands struck are not drawn again: the crew is made up from what is left", () => {
    const w = engaged({ seed: 1 });
    down(w, { "upper-5": 10 });
    expect(gunsOf(ours(w)).madeUp?.["upper-5"]).toBe(7);
    down(w, { "upper-5": 12 }); // two of the hands drawn to her struck
    expect(gunsOf(ours(w)).men?.["upper-5"]).toBe(5);
    expect(surplusLeft(ours(w))).toBe(0);
    down(w, { "upper-5": 13 }); // one more: four left, under half, and none to draw
    expect(gunsOf(ours(w)).men?.["upper-5"]).toBe(0);
    expect(workable(w, "upper-5")).toBe(false);
  });
});

describe("guns silent for want of men (real damage)", () => {
  const silentWords = (w: World, events: { type: string }[]) =>
    events.filter((e) => e.type === "DamageReported").map((e) => describeEvent(e as never, w)).filter((x) => x && /can't be worked/.test(x));

  it("the first lieutenant names the guns no crew can be made up for, and what would free men", () => {
    const w = engaged({ seed: 1 });
    w.damage = "real";
    down(w, { "upper-5": 10, "upper-6": 10, "upper-7": 9, "upper-8": 10 });
    // Seven to spare and the one man left: the number seven's crew made up to eight, three silent.
    const said = silentWords(w, sail(w, 10));
    expect(said).toHaveLength(1);
    expect(said[0]).toMatch(/^First lieutenant: The number five, six and eight guns can't be worked, sir: I've no more hands to make up their crews\. Only men from the sails or the marines would man them\.$/);
    expect(silentWords(w, sail(w, 60))).toHaveLength(0); // said once
  });

  it("with men away at the pumps, securing them is what would free men", () => {
    const w = engaged({ seed: 1 });
    w.damage = "real";
    drawSurplus(w, ours(w), "pumps", 7);
    down(w, { "upper-5": 10 });
    const said = silentWords(w, sail(w, 10));
    expect(said[0]).toMatch(/The number five guns can't be worked, sir: I've no more hands to make up their crews\. Securing the pumps would give me seven\./);
  });
});

describe("how are the guns?", () => {
  it("says how many guns cannot be worked for want of men", () => {
    const w = engaged({ seed: 1 });
    drawSurplus(w, ours(w), "pumps", 7);
    down(w, { "upper-5": 10, "upper-6": 10 });
    expect(gunsInHand(w)).toMatch(/Four of our guns can't be worked for want of men\./);
  });
});
