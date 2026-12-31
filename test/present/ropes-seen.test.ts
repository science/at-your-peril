/** The ropes between two ships as the captain sees them (docs/design/boarding-while-fighting.md, B9): what holds, what is being passed or cut, what was thrown; and nothing of the strain. */
import { describe, expect, it } from "vitest";
import { boardersLevel } from "../../src/cli/boarders-level.ts";
import { stepBoarding } from "../../src/orders/boarding.ts";
import { GRAPNEL, LASHING, type Hold } from "../../src/orders/holds.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { ropesSeen } from "../../src/present/ropes-seen.ts";

const HER = "hermine";
const begun = (): World => { const w = boardersLevel(1); for (const g of w.handToHand!.fight.guns) g.ready = Infinity; w.t += 0.5; stepBoarding(w, 0.5); return w; };
const hold = (w: World, o: Partial<Hold>): Hold => ({ id: 90, kind: "grapnel", a: ours(w).id, b: HER, onA: [0, 4.6], onB: [-10, -4.6], length: 2.345, strength: 30_000, stiffness: 30_000, since: w.t, strain: 12_345, peak: 23_456, ...o });
const only = (w: World, ...l: Hold[]): World => { w.holds!.list = l; w.holds!.work = []; return w; };
/** Night, with no moon to speak of. */
const night = (w: World) => { w.epoch = Date.UTC(1796, 9, 3, 22, 0) - w.t * 1000; return w; };

describe("the ropes between two ships in the captain's frame", () => {
  it("has the two lashings she is held by, each where it is made fast in both ships", () => {
    const w = begun(), l = ropesSeen(w)!.held;
    expect(l).toHaveLength(2);
    for (const r of l) { expect(r).toMatchObject({ kind: "lashing", by: "ours", ship: HER, ours: { on: "rail" }, hers: { on: "rail" } }); expect(r.ours.y).toBeGreaterThan(3); expect(r.hers!.y).toBeLessThan(-3); }
    expect(captainFrame(w).ropes!.held.map((r) => r.id)).toEqual(l.map((r) => r.id));
  });

  it("says nothing when nothing holds them, and nothing of the strain when something does", () => {
    const w = begun(), said = JSON.stringify(ropesSeen(only(w, hold(w, {}))));
    expect(said).not.toMatch(/strain|peak|strength|stiff|1234|2345/);
    expect(ropesSeen(only(w))).toBeNull(); expect(captainFrame(w)).not.toHaveProperty("ropes");
  });

  it("changes nothing in the game", () => {
    const w = begun(), was = JSON.stringify(w.holds); ropesSeen(w); expect(JSON.stringify(w.holds)).toBe(was);
  });

  it("turns a rope of hers about, so that our end is always ours", () => {
    const w = begun(); only(w, hold(w, { a: HER, b: ours(w).id, onA: [-10, -4.6], onB: [0, 4.6] }));
    expect(ropesSeen(w)!.held[0]).toMatchObject({ by: "hers", ours: { x: 0, y: 4.6 }, hers: { x: -10, y: -4.6 } });
  });

  it("has fouled gear by what is foul of what, and no bowsprit that only presses", () => {
    const w = begun(), press = (hooked: boolean) => hold(w, { id: 91, kind: "bowsprit", onA: [18, 0], onB: [2, -4.6], press: { mast: "main", into: [0, 1], hooked, aside: 0.4 } });
    expect(ropesSeen(only(w, press(true)))!.held[0]).toMatchObject({ kind: "bowsprit", ours: { on: "bowsprit" }, hers: { on: "shrouds" } });
    expect(ropesSeen(only(w, press(false)))).toBeNull();
    expect(ropesSeen(only(w, hold(w, { kind: "anchor", mast: "main" })))!.held[0]).toMatchObject({ ours: { on: "anchor" }, hers: { on: "shrouds" } });
    expect(ropesSeen(only(w, hold(w, { kind: "yards" })))!.held[0]).toMatchObject({ ours: { on: "yard" }, hers: { on: "yard" } });
  });

  it("has a lashing from a mast to a bowsprit made fast to those", () => {
    const w = begun(), main = 0; only(w, hold(w, { kind: "lashing", mast: "main", onA: [16, 0], onB: [main, 0] }));
    expect(ropesSeen(w)!.held[0]).toMatchObject({ ours: { on: "bowsprit" }, hers: { on: "mast" } });
  });

  it("shows whose axes are at which rope", () => {
    const w = begun(); only(w, hold(w, {}), hold(w, { id: 92 }));
    w.holds!.work = [{ by: HER, other: ours(w).id, what: "cut", hold: 92, next: w.t + 5, at: [{ x: -10, y: -4.6, place: "quarterdeck", side: "larboard" }] }];
    expect(ropesSeen(w)!.held.map((r) => r.cutting)).toEqual([undefined, "hers"]);
  });

  it("shows a lashing being passed, turn by turn", () => {
    const w = begun(); only(w); const lash = { onA: [2, 4.6] as [number, number], onB: [-8, -4.6] as [number, number], length: 0.4 };
    const at = (left: number) => { w.holds!.work = [{ by: ours(w).id, other: HER, what: "lash", next: w.t + left, lash, at: [{ x: 2, y: 4.6, place: "waist", side: "starboard" }] }]; return ropesSeen(w)?.passing ?? []; };
    expect(at(LASHING.takes)[0]).toMatchObject({ by: "ours", turns: 0, ours: { x: 2 }, hers: { x: -8 } });
    expect(at(LASHING.takes / 2)[0]!.turns).toBeGreaterThan(0);
    expect(at(1)[0]!.turns).toBeGreaterThan(at(LASHING.takes / 2)[0]!.turns);
  });

  it("shows grapnels that fell short, for a moment, and not one that was never thrown", () => {
    const w = begun(), me = ours(w).id; only(w);
    const work = (since: number, out = 0) => { w.holds!.work = [{ by: me, other: HER, what: "grapnels", next: w.t + GRAPNEL.every - since, out, at: [-10, 0, 10].map((x) => ({ x, y: 4.6, place: "waist" as const, side: "starboard" as const })) }]; return ropesSeen(w)?.thrown ?? []; };
    expect(work(1)).toEqual([expect.objectContaining({ by: "ours", ship: HER, ago: 1 })]);
    expect(work(9)).toEqual([]);
    // She was out of reach, and they stood by.
    expect(work(1, 1)).toEqual([]);
    // One of them has caught: that is seen by its rope.
    w.holds!.list = [hold(w, { since: w.t - 1 })]; expect(work(1)).toEqual([]);
  });

  it("does not have the end that he cannot make out, nor who is at it", () => {
    const w = night(begun()), far = hold(w, { onA: [10, 4.6], onB: [12, -4.6] }); only(w, far);
    w.holds!.work = [{ by: HER, other: ours(w).id, what: "cut", hold: 90, next: w.t + 5, at: [{ x: 12, y: -4.6, place: "forecastle", side: "larboard" }] }];
    const r = ropesSeen(w)!.held[0]!;
    expect(r.ours).toMatchObject({ x: 10 }); expect(r).not.toHaveProperty("hers"); expect(r).not.toHaveProperty("long"); expect(r).not.toHaveProperty("cutting");
    const before = JSON.stringify(captainFrame(w)); far.onB = [11, -4.6]; far.length = 5; w.holds!.work = [];
    expect(JSON.stringify(captainFrame(w))).toBe(before);
  });
});
