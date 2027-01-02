import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { breakShare, PAR_TEMPER } from "../../src/crew/company.ts";
import { wearCurve } from "../../src/orders/nerve.ts";
import { across, aloft, callDown, contested, createFight, grape, join, menIn, nerveOf, ownLoss, partyBy, recall, send, sideIn, standIn, stepFight, TIRES, type DeckFight, type FightEvent, type Party } from "../../src/orders/deck-fight.ts";

const Q = { deck: "hers", place: "quarterdeck" } as const, W = { deck: "hers", place: "waist" } as const, F = { deck: "hers", place: "forecastle" } as const;
const man = (id: string, side: "ours" | "hers", men: number, place: "forecastle" | "waist" | "quarterdeck", more: Partial<Party> = {}) => ({ id, side, name: id, men, arms: "cutlass" as const, temper: { ...PAR_TEMPER }, at: { deck: side, place }, ...more });
const WAYS = [{ id: "gangway", name: "the gangway", ours: "waist", hers: "quarterdeck", perMin: 25 }, { id: "bowsprit", name: "the bowsprit", ours: "forecastle", hers: "forecastle", perMin: 8 }] as const;
const fight = (parties: ReturnType<typeof man>[], more: Partial<Parameters<typeof createFight>[0]> = {}): DeckFight =>
  createFight({ decks: { ours: { beam: 9.3, company: 121, before: 10 }, hers: { beam: 9.3, company: 121, before: 10 } }, ways: WAYS.map((w) => ({ ...w })), parties, ...more });
const FRESH = { decks: { ours: { beam: 9.3, company: 121, before: 0 }, hers: { beam: 9.3, company: 121, before: 0 } } };
/** Runs on till it is over or the time is up. */
function run(f: DeckFight, seconds: number, seed = 1, rng = new Rng(seed)): FightEvent[] {
  const ev: FightEvent[] = [];
  for (let i = 0; i < seconds && !f.over; i++) ev.push(...stepFight(f, 1, rng));
  return ev;
}

describe("the fight on deck", () => {
  it("men cross one after another, at the way's rate, and not all at once", () => {
    const f = fight([man("lisle", "ours", 30, "waist"), man("fore", "hers", 5, "forecastle")], FRESH); // men who have lost nobody: who follows is another test's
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

  it("a hundred are not tired by three: a body wearies by the share of it that fights at once", () => {
    const after = (n: number) => { const f = fight([man("a", "ours", n, "waist", { at: Q, muskets: 0 }), man("b", "hers", 100, "quarterdeck", { muskets: 0 })], { coded: [] }); f.parties[0]!.stands = true; stepFight(f, 1, new Rng(1)); return [partyBy(f, "a")!.tired, partyBy(f, "b")!.tired].map((x) => (60 * x) / TIRES); };
    const [three, hundred] = after(3); expect(three).toBeCloseTo(1); expect(hundred).toBeGreaterThan(0); expect(hundred).toBeLessThan(0.1);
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
    const f = fight([man("lisle", "ours", 20, "waist"), man("fore", "hers", 5, "forecastle")], { coded: [], ...FRESH });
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

  it("a party's own losses are counted from when the guns began, as nerve.ts counts them, and not from when the ships met", () => {
    // The Carnation (30): a third of her down before anybody came aboard, and eight or ten of forty-seven stood.
    const f = fight([man("a", "hers", 47, "waist")], { decks: { ours: { beam: 9.3, company: 100, before: 0 }, hers: { beam: 9.3, company: 117, before: 40 } } });
    expect(partyBy(f, "a")!.lost).toBeCloseTo(40 / 117);
    expect(nerveOf(f, partyBy(f, "a")!)).toBeCloseTo(1 - wearCurve(40 / 117 / breakShare(PAR_TEMPER)));
    expect(standIn(f, "hers", W)).toBeLessThan(10);
  });

  it("men who join a party bring their own past with them", () => {
    const f = fight([man("a", "ours", 10, "waist"), man("b", "ours", 10, "waist")]);
    const a = partyBy(f, "a")!, b = partyBy(f, "b")!;
    a.lost = 0; a.began = 20; b.lost = 0;
    join(a, 10, ownLoss(b));
    expect(a).toMatchObject({ men: 20, began: 20 });
    expect(ownLoss(a)).toBeCloseTo(0.25);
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

  it("the few who went over all lost and the rest hanging back, the rest are on their own deck again, and the way is clear for the next party", () => {
    // Found by the lesson in boarding (T315): Mr Lisle's people stood at the gangway for half an hour, and Mr Coombe's behind them.
    const f = fight([man("lisle", "ours", 21, "waist"), man("coombe", "ours", 13, "waist")]), lisle = partyBy(f, "lisle")!;
    send(lisle, Q); send(partyBy(f, "coombe")!, Q);
    run(f, 1);
    Object.assign(lisle.crossing!, { left: 21, over: 3, stalled: -1 });
    lisle.jolts = 5;
    const ev = run(f, 60);
    expect(lisle).toMatchObject({ men: 21, task: { kind: "hold" } });
    expect(lisle.crossing).toBeUndefined();
    expect(ev).toContainEqual(expect.objectContaining({ type: "over-first", party: "coombe" }));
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

// B5: men in the tops, and picked shots (docs/design/boarding-while-fighting.md, "B5's figures").
describe("when it stands still", () => {
  it("a gun whose own place is empty is trained on the near end of the next, and strikes fewer there", () => {
    const struck = (place: "waist" | "quarterdeck") => { let n = 0; for (let s = 1; s <= 60; s++) { const f = fight([man("guns", "hers", 30, "waist", { guns: true }), man("b", "ours", 40, place)], { coded: [], aim: { hers: { grape: "waist" } }, guns: [{ id: "g", side: "hers", at: "waist", bears: { deck: "ours", place: "waist" }, party: "guns", need: 5, ready: 0 }] }); run(f, 2, s); n += 40 - partyBy(f, "b")!.men; } return n; };
    expect(struck("quarterdeck")).toBeGreaterThan(0);
    expect(struck("quarterdeck")).toBeLessThan(struck("waist") / 2);
  });

  it("with nobody aboard her, her captain strikes when more fall than he will bear, and not while we are aboard, nor on none", () => {
    const at = (more: Partial<DeckFight>, ours = "ours") => { const f = fight([man("after", "hers", 60, "quarterdeck"), man("a", "ours", 5, "waist", ours === "hers" ? { at: Q } : {})], { decks: { ours: { beam: 9.3, company: 121, before: 0 }, hers: { beam: 9.3, company: 100, before: 20 } } }); f.bears = { hers: 0.3 }; Object.assign(f, more); return f; };
    const f = at({}); f.decks.hers.down = 31; run(f, 1);
    expect(f.over).toEqual({ how: "struck", side: "hers" });
    const g = at({}, "hers"); g.decks.hers.down = 31; run(g, 1);
    expect(g.over).toBeUndefined();
    // They are driven off: he has borne so much, and fights on till another falls.
    partyBy(g, "a")!.at = { deck: "ours", place: "waist" }; run(g, 1);
    expect(g.over).toBeUndefined();
    g.decks.hers.down++; run(g, 1);
    expect(g.over).toMatchObject({ how: "struck" });
  });

  it("a shaken crew walks over to a deck with hardly anybody on it, when nobody has fired on it for three minutes, and not to a manned one", () => {
    // The Carnation (30): her attackers had not meant to board, and "took confidence" when they saw nobody ready.
    const shaken = (men: number, more: Partial<DeckFight> = {}) => {
      const f = fight([man("after", "hers", 50, "quarterdeck"), man("few", "ours", men, "waist")], { decks: { ours: { beam: 9.3, company: 121, before: 60 }, hers: { beam: 9.3, company: 121, before: 35 } } });
      Object.assign(f, more); return f;
    };
    const f = shaken(3), ev = run(f, 170);
    expect(nerveOf(f, partyBy(f, "after")!)).toBeLessThan(0.45);
    expect(ev.some((e) => e.type === "over-first")).toBe(false);
    expect(run(f, 120, 2).some((e) => e.type === "over-first" && e.party === "after")).toBe(true);
    expect(run(shaken(30), 600).some((e) => e.type === "over-first")).toBe(false);
    // One part of it empty and forty men about the rest of it is no empty deck.
    const g = fight([man("after", "hers", 50, "quarterdeck"), man("aft", "ours", 40, "quarterdeck")], { decks: { ours: { beam: 9.3, company: 121, before: 60 }, hers: { beam: 9.3, company: 121, before: 35 } } });
    expect(run(g, 600).some((e) => e.type === "over-first")).toBe(false);
    // Hands at the braces are people too.
    expect(run(shaken(3, { hands: { ours: 47 } }), 600).some((e) => e.type === "over-first")).toBe(false);
  });
});

describe("muskets from above, and at her officers", () => {
  const marines = (n = 18) => man("marines", "ours", n, "quarterdeck", { arms: "bayonet", muskets: n });
  const LONG = 600;

  it("up to half the marines, and ten at the most, go up in a minute, and come down in a minute", () => {
    const f = fight([marines(), man("after", "hers", 30, "quarterdeck")]), p = partyBy(f, "marines")!;
    p.lying = true; // nobody fires from the deck meanwhile
    expect(aloft(f, p)).toBe(9);
    expect(p.men).toBe(9); expect(p.muskets).toBe(9);
    run(f, 30); expect(f.tops!.ours!.men).toBe(0);
    run(f, 31); expect(f.tops!.ours!.men).toBeGreaterThan(6);
    const up = f.tops!.ours!.men; expect(aloft(f, p)).toBe(0);
    expect(callDown(f, p)).toBe(up);
    run(f, 61); expect(p.men).toBe(9 + up); expect(f.tops?.ours).toBeUndefined();
  });

  it("they strike men behind a bulwark, and men lying down, better than muskets on deck do", () => {
    const down = (top: boolean, lying: boolean) => {
      let n = 0;
      for (let s = 1; s <= 30; s++) {
        const f = fight([man("m", "ours", 10, "quarterdeck", { muskets: 10, lying: top }), man("after", "hers", 60, "quarterdeck", { lying })]);
        if (top) { f.tops = { ours: { men: 10, from: "m" } }; partyBy(f, "m")!.muskets = 0; }
        run(f, 120, s); n += 60 - partyBy(f, "after")!.men;
      }
      return n / 30;
    };
    expect(down(true, false)).toBeGreaterThan(0.8); // ten men, two minutes, six in the hundred: 1.2
    expect(down(true, false)).toBeLessThan(1.7);
    expect(down(true, true)).toBeGreaterThan(1.4 * down(false, true));
  });

  it("her loose muskets find some of them", () => {
    let lost = 0;
    for (let s = 1; s <= 30; s++) { const f = fight([man("m", "ours", 10, "waist"), man("soldiers", "hers", 30, "quarterdeck", { muskets: 30 })]); f.tops = { ours: { men: 10, from: "m" } }; run(f, LONG, s); lost += 10 - (f.tops.ours?.men ?? 10); }
    expect(lost / 30).toBeGreaterThan(0.4);
    expect(lost / 30).toBeLessThan(3);
  });

  it("come down when the ships are apart", () => {
    const f = fight([marines(), man("after", "hers", 30, "quarterdeck")]); f.tops = { ours: { men: 6, from: "marines" } }; f.apart = true; f.onward = true;
    run(f, 61);
    expect(f.tops.ours).toBeUndefined(); expect(partyBy(f, "marines")!.men).toBeGreaterThan(20);
  });

  it("told to fire at her officers they hit fewer, and her captain sooner", () => {
    const at = (officers: boolean) => {
      let men = 0, captain = 0;
      for (let s = 1; s <= 60; s++) {
        const f = fight([marines(), man("after", "hers", 40, "quarterdeck")]); f.aim.ours = { muskets: "quarterdeck", ...(officers ? { officers: true as const } : {}) };
        const ev = run(f, 300, s); men += 40 - partyBy(f, "after")!.men; if (ev.some((e) => e.type === "captain-down")) captain++;
      }
      return { men: men / 60, captain };
    };
    const picked = at(true), any = at(false);
    expect(picked.men).toBeLessThan(0.55 * any.men);
    expect(picked.captain).toBeGreaterThan(1.5 * any.captain);
  });

  it("grape falls on our own people where they stand among hers, when it is ordered", () => {
    const f = fight([man("lisle", "ours", 20, "waist", { at: Q }), man("after", "hers", 30, "quarterdeck"), man("guns", "ours", 37, "waist", { guns: true })], { guns: [{ id: "g", side: "ours", at: "waist", bears: Q, party: "guns", need: 6, ready: 0 }] });
    f.aim.ours = { grape: "quarterdeck" };
    expect(run(f, 5).some((e) => e.type === "grape")).toBe(false);
    f.aim.ours = { grape: "quarterdeck", regardless: true };
    const g = run(f, 5).find((e) => e.type === "grape")!;
    expect(g).toMatchObject({ own: expect.any(Number) });
    expect((g as { own: number }).own).toBeGreaterThan(0);
  });
});
