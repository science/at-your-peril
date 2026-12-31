/** Soldiers carried in a ship, in the fight on deck (docs/design/boarding-while-fighting.md, B8; src/orders/deck-fight.ts, boarding.ts). */
import { describe, expect, it } from "vitest";
import { boardersLevel } from "../../src/cli/boarders-level.ts";
import { handToHandLevel, type SoldiersAboard } from "../../src/cli/hand-to-hand-level.ts";
import { Rng } from "../../src/core/rng.ts";
import { PAR_TEMPER } from "../../src/crew/company.ts";
import { boardingCost, callBand, counsel, fighting, lieDown, post, recallAll, sendBand, sendSoldiers, toSend, wholeCost } from "../../src/orders/boarding.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { across, createFight, nerveOf, partyBy, send, stepFight, type DeckFight, type Party } from "../../src/orders/deck-fight.ts";
import { lieutenantFights } from "../../src/orders/laying-on.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { menOut } from "../../src/orders/rulings.ts";
import { fitSoldiers, placeSoldiers, SOLDIERS, THEIR_TROOPS } from "../../src/orders/soldiers.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { expectOneCompany } from "./muster.ts";

const men = (id: string, side: "ours" | "hers", n: number, more: Partial<Party> = {}) => ({ id, side, name: id, men: n, arms: "bayonet" as const, muskets: n, temper: PAR_TEMPER, at: { deck: side, place: "waist" as const }, ...more });
const fight = (parties: ReturnType<typeof men>[], ways = 2): DeckFight => createFight({
  decks: { ours: { beam: 9.3, company: 120, before: 0, captain: false }, hers: { beam: 9.3, company: 120, before: 0 } }, coded: [],
  ways: [{ id: "gangway", name: "", ours: "waist", hers: "waist", perMin: 25 }, { id: "chains", name: "", ours: "forecastle", hers: "forecastle", perMin: 10 }].slice(0, ways) as DeckFight["ways"], parties,
});
const run = (f: DeckFight, secs: number, seed = 1) => { const rng = new Rng(seed); for (let i = 0; i < 2 * secs && !f.over; i++) stepFight(f, 0.5, rng); return f; };

describe("soldiers in the fight on deck", () => {
  it("their fallen are counted apart from the ship's own, and wear on everybody's nerve like any other", () => {
    const f = fight([men(SOLDIERS, "ours", 60, { embarked: true }), men("seamen", "ours", 20, { at: { deck: "ours", place: "forecastle" } }), men("theirs", "hers", 60)]), d = f.decks.ours;
    d.troops = 60; d.troopsDown = 0;
    const before = nerveOf(f, partyBy(f, "seamen")!);
    run(f, 300);
    expect(60 - partyBy(f, SOLDIERS)!.men).toBe(d.troopsDown); expect(d.troopsDown).toBeGreaterThan(3);
    const fell = 20 - partyBy(f, "seamen")!.men; expect(d.down).toBe(fell);
    expect(nerveOf(f, { ...partyBy(f, "seamen")!, men: 20 })).toBeLessThan(before);
  });
  it("line the rail as far as the ships lie together: twenty muskets to each part of it, where marines in one place are sixteen", () => {
    const fell = (more: Partial<Party>, ways: number) => { let n = 0; for (let s = 1; s <= 20; s++) n += 60 - partyBy(run(fight([men("a", "ours", 60, more), men("b", "hers", 60, { muskets: 0 })], ways), 60, s), "b")!.men; return n / 20; };
    const marines = fell({}, 2), one = fell({ embarked: true }, 1), two = fell({ embarked: true }, 2);
    expect(one).toBeGreaterThan(marines); expect(two / one).toBeGreaterThan(1.5); expect(two / one).toBeLessThan(2.5);
  });
  it("those who expect no quarter flag and go on; ordinary men break", () => {
    const broke = (more: Partial<Party>) => { let n = 0; for (let s = 1; s <= 20; s++) { const f = fight([men(SOLDIERS, "ours", 20, { embarked: true, ...more }), men("theirs", "hers", 60, { muskets: 0 })]); send(partyBy(f, SOLDIERS)!, { deck: "hers", place: "waist" }); const rng = new Rng(s); for (let i = 0; i < 1200; i++) if (stepFight(f, 0.5, rng).some((e) => e.type === "broke")) { n++; break; } } return n; };
    expect(broke({ stands: true })).toBe(0); expect(broke({})).toBeGreaterThan(5);
  });
  it("a hundred men are not tired by three: a body wearies by the share of it that fights", () => {
    const after = (n: number) => { const f = fight([men(SOLDIERS, "ours", n, { embarked: true, stands: true, muskets: 0, at: { deck: "hers", place: "quarterdeck" } }), men("theirs", "hers", 100, { muskets: 0, at: { deck: "hers", place: "quarterdeck" } })]); run(f, 40); return partyBy(f, "theirs")!.tired; };
    expect(after(5)).toBeGreaterThan(0); expect(after(5)).toBeLessThan(0.1 * (0.04 * 40) / 60);
  });
  it("go over more slowly than seamen in a sea, and more of them fall between the ships", () => {
    const over = (more: Partial<Party>) => { let n = 0, lost = 0; for (let s = 1; s <= 30; s++) { const f = fight([men("a", "ours", 60, more), men("b", "hers", 1, { at: { deck: "hers", place: "quarterdeck" }, muskets: 0 })]); send(partyBy(f, "a")!, { deck: "hers", place: "waist" }); run(f, 60, s); n += across(partyBy(f, "a")!); lost += 60 - partyBy(f, "a")!.men; } return { n: n / 30, lost: lost / 30 }; };
    const seamen = over({}), soldiers = over({ embarked: true, legs: 0.8 });
    expect(soldiers.n / seamen.n).toBeGreaterThan(0.65); expect(soldiers.n / seamen.n).toBeLessThan(0.9); expect(soldiers.lost).toBeGreaterThan(seamen.lost);
  });
});

/** Fast alongside her, she lying to with nobody to command her till then. */
const fast = (o: SoldiersAboard, before: (w: World) => void = () => {}, seed = 1): World => {
  const w = handToHandLevel(seed, o), v = w.ships[1]!;
  issueOrder(w, { kind: "steer", heading: v.ship.heading }, v); captainOf(v)!.fighting = false; delete captainOf(v)!.mind;
  before(w);
  issueOrder(w, { kind: "lay-aboard", target: v.id, name: "the Hermine" });
  for (let i = 0; i < 3600 && !fighting(w); i++) stepWorld(w);
  expect(fighting(w)).toBe(true);
  return w;
};
const on = (w: World, secs: number, each: () => void = () => {}) => { for (let i = 0; i < 2 * secs && fighting(w); i++) { each(); stepWorld(w); } };
const total = (w: World, i = 0) => { const s = w.ships[i]!.soldiers!; return fitSoldiers(w.ships[i]!) + s.killed + s.wounded + s.taken; };

describe("soldiers with a ship fast alongside, in the world", () => {
  it("who lay on deck are there as she touches, where the widest way is, lying down till they are told", () => {
    const w = fast({ soldiers: 60 }, (x) => placeSoldiers(x, ours(x), "lying")), b = w.handToHand!, p = partyBy(b.fight, SOLDIERS)!;
    expect(p).toMatchObject({ men: 60, embarked: true, stands: true, lying: true, at: { deck: "ours", place: b.fight.ways[0]!.ours } });
    lieDown(w, false); expect(p.lying).toBe(false); lieDown(w, true); expect(p.lying).toBe(true);
    expect(sendSoldiers(w).ok).toBe(true); expect(p.lying).toBe(false);
  }, 60_000);
  it("who are below come up when they are called, and are a minute about it", () => {
    const w = fast({ soldiers: 60 }), b = w.handToHand!;
    expect(partyBy(b.fight, SOLDIERS)).toBeUndefined();
    placeSoldiers(w, ours(w), "rail"); on(w, 58); expect(partyBy(b.fight, SOLDIERS)).toBeUndefined();
    on(w, 4); expect(partyBy(b.fight, SOLDIERS)!.men).toBeGreaterThan(40); expect(partyBy(b.fight, SOLDIERS)!.lying).toBeFalsy();
  }, 60_000);
  it("sent after the first party they follow it over the same way, and are called home with it", () => {
    const w = fast({ soldiers: 60 }, (x) => placeSoldiers(x, ours(x), "lying")), b = w.handToHand!;
    callBand(w, "first"); on(w, 61); sendBand(w, "first"); on(w, 10); sendSoldiers(w); on(w, 20);
    const one = partyBy(b.fight, "first")!, s = partyBy(b.fight, SOLDIERS)!;
    expect(across(one)).toBeGreaterThan(3); expect(across(s)).toBe(0);
    on(w, 400, () => { if (across(s) > 5) recallAll(w); });
    expect(s.fallen === undefined || s.gone !== undefined || s.at.deck === "ours").toBe(true);
  }, 60_000);
  it("may be posted on our own deck, and are the first to be named when help is wanted", () => {
    const w = fast({ soldiers: 60 }, (x) => placeSoldiers(x, ours(x), "lying"));
    expect(toSend(w.handToHand!, "quarterdeck")[0]).toBe("soldiers"); expect(post(w, "soldiers", "quarterdeck")).toBe("going");
  }, 60_000);
  it("whatever comes of it every man is in one place, and theirs are told apart from ours", () => {
    for (const seed of [2, 3]) {
      const w = fast({ soldiers: 60, herSoldiers: 30 }, (x) => { placeSoldiers(x, ours(x), "lying"); placeSoldiers(x, x.ships[1]!, "rail"); }, seed), b = w.handToHand!;
      expect(partyBy(b.fight, THEIR_TROOPS)!.at.place).toBe(b.fight.ways[0]!.hers);
      on(w, 1500, () => lieutenantFights(w, b, () => {}));
      expect(total(w)).toBe(60); expect(total(w, 1)).toBe(30);
      expect(fitSoldiers(ours(w))).toBeLessThan(60);
      const down = b.fight.decks.ours.down - b.fight.decks.ours.before; expect(boardingCost(b).killed + boardingCost(b).wounded).toBe(down);
      if (w.handToHand !== b) expectOneCompany(w);
      expect(wholeCost(w, w.handToHand!).killed + wholeCost(w, w.handToHand!).wounded).toBeLessThanOrEqual(Math.max(menOut(ours(w)), down));
    }
  }, 240_000);
  it("the first lieutenant thinks sooner of going with sixty of them than with none, and sends them after the first party", () => {
    const said = (n: number) => { const w = fast({ soldiers: n }, (x) => placeSoldiers(x, ours(x), "lying")); w.handToHand!.guess = 0.95; callBand(w, "first"); on(w, 62); return counsel(w.handToHand!); };
    expect(said(0)).toBe("soon"); expect(said(60)).toBe("go");
  }, 60_000);
  it("hers follow her boarders when it is she who boards", () => {
    const w = boardersLevel(1, { repel: true, herSoldiers: 30 }), b = w.handToHand!;
    expect(b.attack!.waves.map((x) => x.party)).toContain(THEIR_TROOPS); expect(partyBy(b.fight, THEIR_TROOPS)!.men).toBe(30);
    let most = 0; for (let i = 0; i < 1000 && !b.ended; i++) { stepWorld(w); most = Math.max(most, across(partyBy(b.fight, THEIR_TROOPS)!)); }
    expect(most).toBeGreaterThan(5);
  }, 60_000);
});
