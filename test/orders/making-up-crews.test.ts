/**
 * T19 (the pre-UAT playtest, item 1): "The guns are short-handed: I'm making up the crews from the others."
 * At quarters the first lieutenant makes up a gun crew too few to work its gun, from crews that cannot work
 * theirs and from the hands to spare among the sail trimmers (parties.ts, SURPLUS_SHARE). Each crew made up
 * is filled to its number, those with most men left first, then forward first; one that cannot be brought
 * to half gives its men to the others.
 */
import { describe, expect, it } from "vitest";
import { casualtiesOf } from "../../src/orders/damage.ts";
import { gunPace, gunsOf, manGunsFrom } from "../../src/orders/guns.ts";
import { drawSurplus, GUN_CREWS, idlersLeft, partyOf, strikeMan, surplusLeft } from "../../src/orders/parties.ts";
import { beatRetreat } from "../../src/orders/quarters.ts";
import { billFor } from "../../src/crew/quarter-bill.ts";
import { enforce } from "../../src/orders/rulings.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { gunsInHand } from "../../src/present/guns-state.ts";
import { engaged as engagedWithIdlers, frigateAtSea, idlersElsewhere, sail } from "./support.ts";

/**
 * Engaged, her idlers at other work (T138: they go to the guns first), so that these tests make up the crews from the
 * hands to spare and the rest as T19 and T82 built it.
 */
const engaged = (o: { seed: number }): World => {
  const w = engagedWithIdlers(o);
  idlersElsewhere(w);
  return w;
};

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

describe("the idlers first (T138)", () => {
  it("a crew with every man down is made up from the idlers, then the hands to spare", () => {
    const w = engagedWithIdlers({ seed: 1 });
    expect(idlersLeft(ours(w))).toBe(10);
    down(w, { "upper-5": 10 });
    expect(gunsOf(ours(w)).madeUp?.["upper-5"]).toBe(10);
    expect(workable(w, "upper-5")).toBe(true);
    expect(partyOf(ours(w), GUN_CREWS)!.from).toMatchObject({ idlers: 10, surplus: 0 });
    expect(surplusLeft(ours(w))).toBe(7);
  });
});

describe("the marines and the sail trimmers sent to the guns (T82)", () => {
  it("with no hands to spare, a silent crew stays silent until the captain sends the marines; then it is made up from them", () => {
    const w = engaged({ seed: 1 });
    expect(drawSurplus(w, ours(w), "pumps", 7)).toBe(7);
    down(w, { "upper-5": 10 });
    expect(workable(w, "upper-5")).toBe(false);
    manGunsFrom(ours(w), "marines");
    enforce(w, ours(w));
    expect(workable(w, "upper-5")).toBe(true);
    const p = partyOf(ours(w), GUN_CREWS)!;
    expect(p.from.marines).toBeGreaterThan(0);
    expect(p.from.surplus ?? 0).toBe(0);
  });

  it("the sail trimmers past the hands to spare, at most half of them in all: those drawn are gone from the sails", () => {
    const w = engaged({ seed: 1 });
    expect(drawSurplus(w, ours(w), "pumps", 7)).toBe(7);
    down(w, { "upper-5": 6 }); // four men left of ten: under half, with no hands to spare
    const hands = ours(w).ship.crew.hands;
    manGunsFrom(ours(w), "trimmers");
    enforce(w, ours(w));
    const p = partyOf(ours(w), GUN_CREWS)!;
    expect(p.from["sail-trimmers"]!).toBeGreaterThan(0);
    const trimmers = billFor(ours(w).cls).groups.find((g) => g.id === "sail-trimmers")!.men;
    expect(p.from["sail-trimmers"]!).toBeLessThanOrEqual(Math.floor(trimmers / 2) - Math.floor(trimmers / 3));
    expect(ours(w).ship.crew.hands ?? 1).toBeLessThan(hands ?? 1); // the share of the sail trimmers left at the sails
  });

  it("the hands to spare go first: the marines only for the rest of the crew's number", () => {
    const w = engaged({ seed: 1 });
    manGunsFrom(ours(w), "marines");
    down(w, { "upper-5": 10 });
    const p = partyOf(ours(w), GUN_CREWS)!;
    expect(p.from.surplus).toBe(7);
    expect(p.from.marines).toBe(billFor(ours(w).cls).groups.find((g) => g.id === "upper-5")!.men - 7);
  });

  it("the leave ends with the retreat", () => {
    const w = engaged({ seed: 1 });
    manGunsFrom(ours(w), "both");
    expect(gunsOf(ours(w)).hands).toEqual({ marines: true, trimmers: true });
    beatRetreat(w);
    expect(gunsOf(ours(w)).hands).toBeUndefined();
  });
});

describe("the men drawn to a crew made up", () => {
  it("can be struck there, and the hands struck are not drawn again: the crew is made up from what is left", () => {
    const w = engaged({ seed: 1 });
    down(w, { "upper-5": 10 });
    expect(gunsOf(ours(w)).madeUp?.["upper-5"]).toBe(7);
    // Struck at the gun, they are counted out as hands to spare: her own ten were all she had (T297).
    const struck = (n: number) => { for (let i = 0; i < n; i++) expect(strikeMan(ours(w), ours(w).rulings!.out, "upper-5")).toBe(true); enforce(w, ours(w)); };
    struck(2);
    expect(ours(w).rulings!.out).toMatchObject({ "upper-5": 10, surplus: 2 });
    expect(gunsOf(ours(w)).men?.["upper-5"]).toBe(5);
    expect(surplusLeft(ours(w))).toBe(0);
    struck(1); // one more: four left, under half, and none to draw
    expect(gunsOf(ours(w)).men?.["upper-5"]).toBe(0);
    expect(workable(w, "upper-5")).toBe(false);
  });
});

describe("guns silent for want of men (real damage)", () => {
  const silentWords = (w: World, events: { type: string }[]) =>
    events.filter((e) => e.type === "DamageReported").map((e) => describeEvent(e as never, w)).filter((x) => x && /can't be worked/.test(x));

  it("the first lieutenant names the guns no crew can be made up for, and what would free men", () => {
    const w = engagedWithIdlers({ seed: 1 });
    w.damage = "real";
    down(w, { "upper-5": 10, "upper-6": 10, "upper-7": 9, "upper-8": 10 });
    // Ten idlers, seven to spare and the one man left: the number seven's crew made up to ten, the number five's to
    // eight, two silent.
    const said = silentWords(w, sail(w, 10));
    expect(said).toHaveLength(1);
    expect(said[0]).toMatch(/^First lieutenant: The number six and eight guns can't be worked, sir: I've no more hands to make up their crews\. Only men from the sails or the marines would man them\.$/);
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
