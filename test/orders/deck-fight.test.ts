import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { PAR_TEMPER } from "../../src/crew/company.ts";
import { across, contested, createFight, grape, menIn, nerveOf, partyBy, recall, send, sideIn, standIn, stepFight, type DeckFight, type FightEvent, type Party } from "../../src/orders/deck-fight.ts";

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
    const broke = Array.from({ length: 40 }, (_, s) => {
      const f = fight([man("lisle", "ours", 40, "waist", { temper: { ...PAR_TEMPER, quality: -2 } }), man("after", "hers", 50, "quarterdeck")]);
      send(partyBy(f, "lisle")!, Q);
      return run(f, 300, s + 1).find((e) => e.type === "broke");
    }).filter((e) => e);
    expect(broke.length).toBeGreaterThan(5);
    for (const e of broke) expect(e).toMatchObject({ party: "lisle", at: Q });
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

  it("men still coming over press on those before them: thirty behind the first five are felt by both sides", () => {
    // The Phipps and the Wasp (cases 33 and 45): a rush was not beaten because only its first men were over.
    const held = (men: number) => { let n = 0; for (let s = 1; s <= 60; s++) { const f = fight([man("lisle", "ours", men, "waist"), man("after", "hers", 14, "quarterdeck")]); send(partyBy(f, "lisle")!, Q); if (!run(f, 45, s).some((e) => e.type === "broke" && e.party === "lisle")) n++; } return n; };
    expect(held(40)).toBeGreaterThanOrEqual(55);
  });

  it("men who will not go stay on their own deck, and it is said once", () => {
    const f = fight([man("lisle", "ours", 30, "waist"), man("after", "hers", 30, "quarterdeck")], { decks: { ours: { beam: 9.3, company: 121, before: 110 }, hers: { beam: 9.3, company: 121, before: 0 } } });
    send(partyBy(f, "lisle")!, Q);
    partyBy(f, "lisle")!.jolts = 0.4;
    const ev = run(f, 60);
    expect(ev.filter((e) => e.type === "hang-back")).toHaveLength(1);
    expect(partyBy(f, "lisle")!).toMatchObject({ men: 30, task: { kind: "hold" } });
  });

  it("a crew at its guns, not called, may run at the first man over; a crew formed to meet them does not", () => {
    const ran = (more: Partial<Party>) => { let n = 0; for (let s = 1; s <= 100; s++) { const f = fight([man("lisle", "ours", 30, "waist"), man("after", "hers", 20, "quarterdeck", more)]); send(partyBy(f, "lisle")!, Q); if (run(f, 8, s).some((e) => e.type === "fell-back")) n++; } return n; };
    expect(ran({ arms: "tools", guns: true })).toBeGreaterThan(10);
    expect(ran({})).toBeLessThan(5);
  });

  it("a party driven from its place falls back on friends who are still fighting, and does not go below while there are any", () => {
    let back = 0, below = 0;
    for (let s = 1; s <= 60; s++) {
      const f = fight([man("a", "ours", 30, "waist", { at: Q }), man("b", "ours", 10, "waist", { at: W }), man("after", "hers", 12, "quarterdeck"), man("mid", "hers", 40, "waist")]);
      const e = run(f, 400, s).find((x) => x.type === "fell-back" && x.party === "after");
      if (e?.type === "fell-back") { if (e.to) back++; else below++; }
    }
    expect(back).toBeGreaterThan(20);
    expect(below).toBeLessThan(back / 5); // those few whose friends were driven out before them
  });

  it("two bodies of equal men fight for minutes, not for one", () => {
    const t: number[] = [];
    for (let s = 1; s <= 41; s++) { let n = 0; const g = fight([man("a", "ours", 30, "waist", { at: Q }), man("b", "hers", 30, "quarterdeck")], { coded: [] }), r = new Rng(s); while (contested(g, Q) && n < 2400) { stepFight(g, 1, r); n++; } t.push(n); }
    const mid = t.sort((a, b) => a - b)[20]!;
    expect(mid).toBeGreaterThan(90);
    expect(mid).toBeLessThan(900);
  });

  it("men whose nerve has gone hang back on their own deck as they would at the rail: a shaken crew does not cut down as many as a steady one", () => {
    // The Carnation (30): of 45 or 50 on deck eight or ten stood.
    const met = (shaken: number) => { const f = fight([man("a", "ours", 30, "waist", { at: Q }), man("b", "hers", 30, "quarterdeck")], { coded: [] }); partyBy(f, "b")!.jolts = shaken; return f; };
    const lost = (shaken: number) => { let n = 0; for (let s = 1; s <= 60; s++) { const f = met(shaken); run(f, 30, s); n += 30 - partyBy(f, "a")!.men; } return n / 60; };
    expect(standIn(met(0.7), "hers", Q)).toBeLessThan(15);
    expect(lost(0.7)).toBeLessThan(0.75 * lost(0));
  });

  it("those who fall on her deck lie there: a party that comes home in order brings them, and one that breaks does not", () => {
    const f = fight([man("lisle", "ours", 30, "waist", { at: Q }), man("after", "hers", 30, "quarterdeck"), man("fore", "hers", 5, "forecastle")], { coded: [] }), p = partyBy(f, "lisle")!;
    run(f, 60);
    expect(p.fallen).toBe(30 - p.men);
    const g = structuredClone(f), q = partyBy(g, "lisle")!;
    partyBy(f, "after")!.men = 0; recall(p); run(f, 200);
    expect([p.at.deck, p.fallen]).toEqual(["ours", 0]);
    q.broken = true; partyBy(g, "after")!.men = 0; recall(q); run(g, 200);
    expect(q.at.deck).toBe("ours");
    expect(q.fallen).toBeGreaterThan(0);
  });

  it("a party half cut to pieces gives way: it does not fight to the last man", () => {
    // The Aimable-Nelly (31) lost ten men in all, and the Tactique (37) went off with most of hers.
    const left: number[] = [];
    for (let s = 1; s <= 41; s++) { const f = fight([man("lisle", "ours", 30, "waist"), man("after", "hers", 60, "quarterdeck")]), p = partyBy(f, "lisle")!; send(p, Q); run(f, 900, s); left.push(p.men); }
    expect(left.sort((a, b) => a - b)[20]!).toBeGreaterThan(5);
  });

  it("a gun's crew not called to arms fights with what it has in its hands for half a minute", () => {
    const f = fight([man("a", "ours", 12, "waist", { at: Q }), man("b", "hers", 12, "quarterdeck", { arms: "tools" })]);
    run(f, 10);
    expect(partyBy(f, "b")!.arms).toBe("tools");
    run(f, 30, 2);
    expect(partyBy(f, "b")!.arms).toBe("cutlass");
  });

  it("nobody fights in a place that one side alone holds", () => {
    const f = fight([man("a", "hers", 20, "waist"), man("b", "ours", 20, "waist")]);
    expect(contested(f, W)).toBe(false);
    run(f, 60);
    expect(partyBy(f, "a")!.men).toBe(20);
  });
});
