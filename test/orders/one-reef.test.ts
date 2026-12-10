/**
 * "Shorten sail" under sails that are no plan on the ladder takes one reef in the topsails and
 * nothing else (docs/design/alongside-by-hand.md, A9). Under topsails it used to go to
 * close-reefed topsails: three reefs, and the headsails and spanker handed.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute } from "../../src/cli/session.ts";
import { createKeeper, keepSpeed, type KeepLimits } from "../../src/crew/speed-keeper.ts";
import { KNOT } from "../../src/core/units.ts";
import { compileDirective } from "../../src/orders/compile.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import type { OrderSpec } from "../../src/orders/types.ts";
import { envOf, ours, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { reefStep, type SailMap } from "../../src/ship/plans.ts";
import { resolvePreset } from "../../src/ship/ship.ts";
import { frigateAtSea, sail } from "./support.ts";

const TOPSAILS = ["fore-topsail", "main-topsail", "mizzen-topsail"];
const reefs = (w: World) => TOPSAILS.map((id) => ours(w).ship.sails[id]!.reef);
const set = (w: World) => Object.entries(ours(w).ship.sails).filter(([, s]) => s.stage === "set").map(([id]) => id).sort();
const shift = (w: World, by: "less" | "more") => compileDirective(w, { intent: { kind: "shift-sail", by } });
const order = (w: World, by: "less" | "more") => {
  const c = shift(w, by);
  if (!("specs" in c)) throw new Error(JSON.stringify(c));
  return issueOrder(w, c.specs[0]!);
};
const withReef = (m: SailMap, reef: number): SailMap => ({ ...m, ...Object.fromEntries(TOPSAILS.map((id) => [id, { set: true, reef }])) });

describe("the step itself: the topsails' reef, by one", () => {
  const topsails = resolvePreset(APOLLO, "topsails");
  it("under topsails, less is a reef in every topsail; there is none to shake out", () => {
    expect(reefStep(APOLLO, topsails, "less")).toEqual({ sails: TOPSAILS, by: 1 });
    expect(reefStep(APOLLO, topsails, "more")).toBeNull();
  });
  it("with a reef in, either way", () => {
    expect(reefStep(APOLLO, withReef(topsails, 1), "less")).toEqual({ sails: TOPSAILS, by: 1 });
    expect(reefStep(APOLLO, withReef(topsails, 1), "more")).toEqual({ sails: TOPSAILS, by: -1 });
  });
  it("close-reefed, there is no further reef; and each topsail goes by its own reef", () => {
    expect(reefStep(APOLLO, withReef(topsails, 3), "less")).toBeNull();
    const uneven = { ...withReef(topsails, 3), "fore-topsail": { set: true, reef: 2 } };
    expect(reefStep(APOLLO, uneven, "less")).toEqual({ sails: ["fore-topsail"], by: 1 });
  });
  it("a plan on the ladder is left to the ladder, and so are sails with no topsail set", () => {
    for (const plan of APOLLO.sailLadder) expect(reefStep(APOLLO, resolvePreset(APOLLO, plan), "less"), plan).toBeNull();
    const staysails = { ...resolvePreset(APOLLO, "storm staysails"), spanker: { set: true, reef: 0 } };
    expect(reefStep(APOLLO, staysails, "less")).toBeNull();
  });
});

describe("shorten sail and make more sail, under topsails", () => {
  it("shorten sail is a reef in the topsails, said as that", () => {
    const w = frigateAtSea({ preset: "topsails" });
    const reef: OrderSpec = { kind: "handle-sail", work: "reef", sails: TOPSAILS, name: "the topsails" };
    expect(shift(w, "less")).toEqual({ specs: [reef] });
    const s = createSession(w, { autoPause: "off" });
    expect(execute(s, "shorten sail")).toEqual(["Master: Take a reef in the topsails, aye aye, sir."]);
  });

  it("the topsails are reefed once, and every other sail stays as it was", () => {
    const w = frigateAtSea({ preset: "topsails" });
    const before = set(w);
    const o = order(w, "less");
    const es = sail(w, 1200);
    expect(reefs(w)).toEqual([1, 1, 1]);
    expect(set(w)).toEqual(before);
    expect(o.status).toBe("completed");
    expect(es.filter((e) => e.type === "OrderCompleted").map((e) => describeEvent(e, w))).toContain("Master: Topsails reefed, sir.");
  });

  it("again takes the second reef; make more sail shakes one out, and says so", () => {
    const w = frigateAtSea({ preset: "topsails" });
    order(w, "less");
    sail(w, 1200);
    order(w, "less");
    sail(w, 1200);
    expect(reefs(w)).toEqual([2, 2, 2]);
    expect(shift(w, "more")).toEqual({ specs: [{ kind: "handle-sail", work: "shake-out", sails: TOPSAILS, name: "the topsails" }] });
    const s = createSession(w, { autoPause: "off" });
    expect(execute(s, "make more sail")).toEqual(["Master: Shake a reef out of the topsails, aye aye, sir."]);
    const es = sail(w, 1200);
    expect(reefs(w)).toEqual([1, 1, 1]);
    expect(es.filter((e) => e.type === "OrderCompleted").map((e) => describeEvent(e, w))).toContain("Master: A reef shaken out of the topsails, sir.");
  });

  it("given twice running, the second reef is counted from the work in hand", () => {
    const w = frigateAtSea({ preset: "topsails" });
    order(w, "less");
    sail(w, 30);
    order(w, "less");
    sail(w, 2400);
    expect(reefs(w)).toEqual([2, 2, 2]);
  });

  it("with no reef to shake out, make more sail goes by canvas as before; close-reefed, shorten sail does", () => {
    expect(shift(frigateAtSea({ preset: "topsails" }), "more")).toEqual({ specs: [{ kind: "make-sail", preset: "plain sail" }] });
    const w = frigateAtSea({ preset: "close-reefed topsails" });
    issueOrder(w, { kind: "handle-sail", work: "set", sails: ["spanker"], name: "the spanker" });
    sail(w, 600);
    expect(shift(w, "less")).toEqual({ specs: [{ kind: "make-sail", preset: "close-reefed topsails" }] });
  });

  it("a plan on the ladder still steps along the ladder", () => {
    expect(shift(frigateAtSea({ preset: "plain sail" }), "less")).toEqual({ specs: [{ kind: "make-sail", preset: "reefed topsails and topgallants" }] });
  });
});

describe("the master holding a speed, with no table to go by", () => {
  const limits: KeepLimits = { ceiling: "plain sail", floor: "bare poles", windKn: 14, topKn: 16 };
  /** Under topsails with a reef in them, jib and spanker: no plan on the ladder. */
  const reefed = () => {
    const w = frigateAtSea({ preset: "topsails", windKn: 14, speedKn: 4 });
    for (const id of TOPSAILS) ours(w).ship.sails[id]!.reef = 1;
    return w;
  };
  const hold = (w: World, kn: number, seconds: number) => {
    const me = ours(w), k = createKeeper([]);
    for (let t = 0; t < seconds; t += 0.5) {
      keepSpeed(k, me.crew, me.ship, me.cls, envOf(w), kn * KNOT, 0.5, limits);
      sail(w, 0.5);
    }
    return me;
  };

  it("too slow, he shakes one reef out of the topsails, and sets nothing else", () => {
    const me = hold(reefed(), 9, 400);
    const plan = me.crew.sails.plan;
    expect(TOPSAILS.map((id) => plan?.[id]?.reef ?? me.ship.sails[id]!.reef)).toEqual([0, 0, 0]);
    expect(plan?.["main-course"]?.stage ?? me.ship.sails["main-course"]!.stage).toBe("furled");
  });

  it("too fast with every sail spilled, he goes by whole plans as before: a reef in a shivering topsail slows her little", () => {
    const me = hold(reefed(), 0.5, 400);
    expect(me.crew.sails.target).toBe("close-reefed topsails");
  });
});
