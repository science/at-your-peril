import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { PAR_TEMPER } from "../../src/crew/company.ts";
import { across, contested, createFight, grape, menIn, nerveOf, partyBy, recall, send, sideIn, stepFight, type DeckFight, type FightEvent, type Party } from "../../src/orders/deck-fight.ts";

const Q = { deck: "hers", place: "quarterdeck" } as const, W = { deck: "hers", place: "waist" } as const, F = { deck: "hers", place: "forecastle" } as const;
const man = (id: string, side: "ours" | "hers", men: number, place: "forecastle" | "waist" | "quarterdeck", more: Partial<Party> = {}) => ({ id, side, name: id, men, arms: "cutlass" as const, temper: { ...PAR_TEMPER }, at: { deck: side, place }, ...more });
const WAYS = [{ id: "gangway", name: "the gangway", ours: "waist", hers: "quarterdeck", perMin: 25 }, { id: "bowsprit", name: "the bowsprit", ours: "forecastle", hers: "forecastle", perMin: 8 }] as const;
const fight = (parties: ReturnType<typeof man>[], more: Partial<Parameters<typeof createFight>[0]> = {}): DeckFight =>
  createFight({ decks: { ours: { beam: 9.3, company: 121, before: 10 }, hers: { beam: 9.3, company: 121, before: 10 } }, ways: WAYS.map((w) => ({ ...w })), parties, ...more });
/** Runs on till it is over or the time is up. */
function run(f: DeckFight, seconds: number, seed = 1, rng = new Rng(seed)): FightEvent[] {
  const ev: FightEvent[] = [];
  for (let i = 0; i < seconds && !f.over; i++) ev.push(...stepFight(f, 1, rng));
  return ev;
}

describe("the fight on deck", () => {
  it("men cross one after another, at the way's rate, and not all at once", () => {
    const f = fight([man("lisle", "ours", 30, "waist"), man("fore", "hers", 5, "forecastle")]);
    send(partyBy(f, "lisle")!, Q);
    run(f, 24);
    const over = across(partyBy(f, "lisle")!);
    expect(over).toBeGreaterThan(6);
    expect(over).toBeLessThan(13);
  });

  it("a place held by nobody is held by the first to come, and a party told to take the ship goes on to the next", () => {
    const f = fight([man("lisle", "ours", 30, "waist"), man("fore", "hers", 5, "forecastle")], { coded: [] });
    send(partyBy(f, "lisle")!, Q, { on: true });
    run(f, 150);
    expect(partyBy(f, "lisle")!.at.place).not.toBe("quarterdeck");
  });

  it("only so many fight abreast: a hundred do not cut down ten times as fast as ten", () => {
    const lost = (theirs: number) => { let n = 0; for (let s = 1; s <= 40; s++) { const f = fight([man("a", "ours", 40, "waist", { at: Q }), man("b", "hers", theirs, "quarterdeck")]); run(f, 30, s); n += 40 - partyBy(f, "a")!.men; } return n; };
    expect(lost(100)).toBeLessThan(1.6 * lost(10));
  });

  it("she is carried when no party of hers holds a place on her deck: fifty against two, nearly always", () => {
    let carried = 0;
    for (let s = 1; s <= 40; s++) {
      const f = fight([man("lisle", "ours", 50, "waist"), man("left", "hers", 2, "quarterdeck")]);
      send(partyBy(f, "lisle")!, Q, { on: true });
      run(f, 600, s);
      if (f.over?.how === "carried" && f.over.side === "hers") carried++;
    }
    expect(carried).toBeGreaterThanOrEqual(34);
  });

  it("a party that breaks while it is still going over breaks where it was fighting", () => {
    const f = fight([man("lisle", "ours", 40, "waist"), man("after", "hers", 50, "quarterdeck")]);
    send(partyBy(f, "lisle")!, Q);
    expect(run(f, 300).find((e) => e.type === "broke")).toMatchObject({ party: "lisle", at: Q });
  });

  it("men called back come home by the way they went, and are counted", () => {
    const f = fight([man("lisle", "ours", 20, "waist"), man("fore", "hers", 5, "forecastle")], { coded: [] });
    const p = partyBy(f, "lisle")!;
    send(p, Q);
    run(f, 70);
    expect(across(p)).toBe(p.men);
    recall(p);
    const ev = run(f, 90, 2);
    expect(across(p)).toBe(0);
    expect(ev.find((e) => e.type === "home")).toMatchObject({ party: "lisle", men: p.men });
  });

  it("grape strikes men who stand crowded, and mostly spares men who lie down", () => {
    const struck = (lying: boolean) => { let n = 0; for (let s = 1; s <= 60; s++) { const f = fight([man("b", "ours", 40, "waist", { lying })]); n += grape(f, "hers", { deck: "ours", place: "waist" }, new Rng(s), []); } return n / 60; };
    expect(struck(false)).toBeGreaterThan(4 * struck(true));
    expect(struck(false)).toBeLessThanOrEqual(24);
  });

  it("losses before the ships met weigh on nerve", () => {
    const f = fight([man("a", "hers", 20, "waist")]), g = fight([man("a", "hers", 20, "waist")], { decks: { ours: { beam: 9.3, company: 121, before: 0 }, hers: { beam: 9.3, company: 121, before: 50 } } });
    expect(nerveOf(g, partyBy(g, "a")!)).toBeLessThan(nerveOf(f, partyBy(f, "a")!) - 0.2);
  });

  it("with the lashings gone the ships part, and the men across are cut off", () => {
    const f = fight([man("lisle", "ours", 30, "waist"), man("fore", "hers", 40, "forecastle")], { lashings: ["after"], coded: [] });
    send(partyBy(f, "lisle")!, Q);
    run(f, 40);
    f.lashings = []; f.parting = 1;
    const ev = run(f, 3);
    expect(f.apart).toBe(true);
    expect(ev.find((e) => e.type === "cut-off")).toBeTruthy();
    expect(partyBy(f, "lisle:home")!.men).toBeGreaterThan(0);
  });

  it("another party of hers goes to help the one attacked, after a time", () => {
    const f = fight([man("lisle", "ours", 20, "waist"), man("after", "hers", 30, "quarterdeck"), man("mid", "hers", 20, "waist"), man("fore", "hers", 10, "forecastle")]);
    send(partyBy(f, "lisle")!, Q);
    run(f, 15);
    expect(menIn(partyBy(f, "mid")!, W)).toBe(20);
    run(f, 45, 2);
    expect(menIn(partyBy(f, "mid")!, W)).toBe(0);
    expect(sideIn(f, "hers", F)).toBe(10);
  });

  it("nobody fights in a place that one side alone holds", () => {
    const f = fight([man("a", "hers", 20, "waist"), man("b", "ours", 20, "waist")]);
    expect(contested(f, W)).toBe(false);
    run(f, 60);
    expect(partyBy(f, "a")!.men).toBe(20);
  });
});
