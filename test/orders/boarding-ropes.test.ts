/** The fight on deck held together by real ropes between ships that are free to move (src/orders/boarding-ropes.ts; docs/design/boarding-while-fighting.md, "B1's lashings joined to B4's holds"). */
import { describe, expect, it } from "vitest";
import { boardersLevel } from "../../src/cli/boarders-level.ts";
import { cutClear, keepFast, sendBand, callBand, CLOSES_S } from "../../src/orders/boarding.ts";
import { placeOn } from "../../src/contact/bowsprit.ts";
import { holdsOf, madeFast } from "../../src/orders/holds.ts";
import { toldByTheFight } from "../../src/orders/boarding-ropes.ts";
import { gapBetween } from "../../src/orders/solids.ts";
import { describeEvent } from "../../src/present/text.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";

const run = (w: World, s: number, till: (es: GameEvent[]) => boolean = () => false): GameEvent[] => {
  const out: GameEvent[] = [];
  for (let i = 0; i < s * 2; i++) { const es = stepWorld(w); out.push(...es); if (till(es)) break; }
  return out;
};
const told = (es: GameEvent[]) => es.filter((e) => e.type === "DeckFight").map((e) => String(e.data?.what));
const hers = (w: World) => w.ships.find((v) => v.id === "hermine")!;
const lashings = (w: World) => holdsOf(w, ours(w).id, hers(w).id).filter((h) => h.kind === "lashing");
/** Nobody fires and nobody cuts: only the ropes, the sails and the sea. */
const still = (w: World) => { const f = w.handToHand!.fight; for (const g of f.guns) g.ready = Infinity; f.cuts = "not"; f.coded = []; return w; };

describe("two ships held by real ropes in the fight on deck", () => {
  it("begins with two lashings on, both ships hove to, and the ordinary guns silent", () => {
    const w = still(boardersLevel(1));
    expect(lashings(w)).toHaveLength(2);
    expect(w.sailedOnly).toBeUndefined();
    const es = run(w, 120);
    expect(es.some((e) => /ShotsFired|MarinesOpen/.test(e.type))).toBe(false);
    // That the sides touch is no news of a ship that is lashed to us.
    expect(es.some((e) => /^Contact/.test(e.type))).toBe(false);
    expect(gapBetween(ours(w), hers(w))).toBeLessThan(1.5);
  });
  it("nobody looks her over for shot holes while her people are fought hand to hand", () => {
    const w = boardersLevel(1), es = run(w, 900, () => w.handToHand!.guns !== undefined);
    expect(es.map((e) => describeEvent(e, w)).join("\n")).not.toMatch(/shows no harm|as she looks/);
  });
  it("stays fast with nobody cutting", () => {
    const w = still(boardersLevel(2)); run(w, 600);
    expect(madeFast(w, ours(w).id, hers(w).id)).toBe(true);
    expect(w.handToHand!.fight.apart).toBeFalsy();
  });
  it("nobody passes a lashing when there is nobody on deck to pass it", () => {
    const w = still(boardersLevel(1)), b = w.handToHand!;
    b.trimmers = 0; for (const p of b.fight.parties) if (p.side === "ours") p.gone = "below";
    expect(keepFast(w)).toBe("no-hands");
  });
  it("her captain does not lie so for ever: after ten minutes with nobody aboard either he sends his people or cuts himself clear", () => {
    for (let seed = 1; seed <= 6; seed++) {
      const w = boardersLevel(seed), es = run(w, 1500, (x) => x.some((e) => ["they-come", "leaves", "ended"].includes(String(e.data?.what))));
      expect(told(es).some((x) => ["they-come", "leaves", "ended"].includes(x))).toBe(true);
    }
  });
  it("cut clear, both fill, and there is water between them, and then the guns", () => {
    const w = still(boardersLevel(1)); run(w, 5);
    expect(cutClear(w).how).toBe("cutting");
    const es = told(run(w, 500, (x) => told(x).includes("guns")));
    expect(es).toContain("apart"); expect(es).toContain("guns");
    expect(gapBetween(ours(w), hers(w))).toBeGreaterThan(29);
  });
  it("passes a new lashing in a minute when one has gone, and leaves off cutting to do it", () => {
    const w = still(boardersLevel(1)); run(w, 5);
    w.holds!.list = w.holds!.list.filter((h) => h !== lashings(w)[0]);
    expect(told(run(w, 1))).toContain("lashing");
    expect(keepFast(w)).toBe("passing"); expect(keepFast(w)).toBe("already");
    expect(told(run(w, 62))).toContain("lashed");
    expect(lashings(w)).toHaveLength(2);
  });
  it("throws grapnels to haul her in again when she has drawn off a little", () => {
    const w = still(boardersLevel(1)), v = hers(w); run(w, 5);
    w.holds!.list = []; const h = (ours(w).ship.heading * Math.PI) / 180; v.ship.x += 4 * Math.cos(h); v.ship.y -= 4 * Math.sin(h); run(w, 0.5);
    expect(keepFast(w)).toBe("grapnels");
    expect(w.holds!.work.some((x) => x.what === "grapnels" && x.by === ours(w).id)).toBe(true);
  });
  it("leaves off throwing grapnels when she is in again and held", () => {
    const w = still(boardersLevel(1)), v = hers(w); run(w, 5);
    w.holds!.list = []; const h = (ours(w).ship.heading * Math.PI) / 180; v.ship.x += 3 * Math.cos(h); v.ship.y -= 3 * Math.sin(h); run(w, 0.5);
    expect(keepFast(w)).toBe("grapnels");
    run(w, 600);
    expect(gapBetween(ours(w), v)).toBeLessThan(1.5);
    expect(w.holds!.work).toEqual([]);
    expect(holdsOf(w, ours(w).id, v.id).filter((x) => x.kind === "grapnel").length).toBeGreaterThan(0);
    // One of them cut: nobody throws another without the captain's word.
    const n = holdsOf(w, ours(w).id, v.id).length; w.holds!.list = w.holds!.list.filter((x) => x.kind !== "grapnel"); run(w, 120);
    expect(holdsOf(w, ours(w).id, v.id).filter((x) => x.kind === "grapnel")).toHaveLength(0); expect(n).toBeGreaterThan(0);
  });
  it("says once that the yards are locked, however often they work clear and lock again", () => {
    const w = still(boardersLevel(1)), e = { type: "HoldFast", data: { kind: "yards" } };
    expect(toldByTheFight(w, e)).toBe(false); expect(toldByTheFight(w, e)).toBe(true);
  });
  it("nobody goes over when there are two metres between them, and they go when the sides touch with nothing made fast", () => {
    const w = still(boardersLevel(1)), v = hers(w); callBand(w, "first"); run(w, 65);
    w.holds!.list = [];
    run(w, 1);
    if (gapBetween(ours(w), v) < 1.5) expect(w.handToHand!.fight.parting).toBeUndefined();
    const h = (ours(w).ship.heading * Math.PI) / 180; v.ship.x += 2.2 * Math.cos(h); v.ship.y -= 2.2 * Math.sin(h);
    run(w, 0.5);
    expect(sendBand(w, "first")).toMatchObject({ ok: false, why: "apart" });
  });
  it("her people who stand by a lashing with none of ours there take axes to it", () => {
    const w = boardersLevel(3), f = w.handToHand!.fight; for (const g of f.guns) g.ready = Infinity;
    const es = run(w, 1500, (x) => told(x).includes("lashing"));
    expect(told(es)).toContain("lashing");
  });
  it("her people send hands to a rope on a part of her deck where nobody stands, and a hand to her wheel, and she gets clear", () => {
    const w = boardersLevel(2), f = w.handToHand!.fight; for (const g of f.guns) g.ready = Infinity;
    for (const p of f.parties) if (p.side === "hers") { p.at = { deck: "hers", place: "waist" }; p.task = { kind: "hold" }; p.guns = false; }
    const es = told(run(w, 5400, (x) => told(x).includes("apart")));
    expect(es).toContain("apart");
  });
  it("and does not while our people hold that part of her", () => {
    const w = boardersLevel(2), f = w.handToHand!.fight; for (const g of f.guns) g.ready = Infinity;
    for (const p of f.parties) if (p.side === "hers") p.gone = "below";
    const m = f.parties.find((p) => p.id === "marines")!, h = f.parties.find((p) => p.id === "their guns' crews")!;
    for (let i = 0; i < 600; i++) { delete h.gone; h.at = { deck: "hers", place: "forecastle" }; h.task = { kind: "hold" }; m.at = { deck: "hers", place: "quarterdeck" }; m.task = { kind: "hold" }; delete f.over; stepWorld(w); }
    const cut = w.holds!.work.find((x) => x.by === "hermine" && x.what === "cut"), hold = cut && w.holds!.list.find((x) => x.id === cut.hold);
    expect(lashings(w).some((x) => placeOn(hers(w).cls, ...(x.a === "hermine" ? x.onA : x.onB)).place === "quarterdeck")).toBe(true);
    if (hold) expect(placeOn(hers(w).cls, ...(hold.a === "hermine" ? hold.onA : hold.onB)).place).not.toBe("quarterdeck");
  });
  it("when she boards us she comes alongside, and is free and made fast from when she touches", () => {
    const w = still(boardersLevel(1, { repel: true })); run(w, CLOSES_S - 2);
    expect(lashings(w)).toHaveLength(0);
    run(w, 5);
    expect(lashings(w)).toHaveLength(2);
    expect(lashings(w)[0]!.a).toBe("hermine");
  });
});
