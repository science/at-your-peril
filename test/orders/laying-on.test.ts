/** An open-sea fight in which either ship may be laid aboard while she fights (docs/design/boarding-while-fighting.md, B6; src/orders/laying-on.ts). */
import { describe, expect, it } from "vitest";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { tellOffToRepel, waysAsSheLies } from "../../src/orders/laying-on.ts";
import { handToHandLevel } from "../../src/cli/hand-to-hand-level.ts";
import { bandState, callBand, cutClear, fighting, heldFast, HER_WAYS, WAYS } from "../../src/orders/boarding.ts";
import { partyBy } from "../../src/orders/deck-fight.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { menOut } from "../../src/orders/rulings.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import * as Maths from "../../src/core/maths.ts";

/** Two brigs side by side: she lies so far ahead of us (m) and so far to starboard, her head so many degrees off ours. */
const lie = (ahead: number, starboard: number, dh = 0, heading = 40) => {
  const h = (heading * Math.PI) / 180, at = (x: number, y: number, hd: number) => ({ cls: ALBATROSS, ship: { x, y, heading: hd, sectionsLost: {} } }) as never;
  return [at(0, 0, heading), at(ahead * Maths.sin(h) + starboard * Maths.cos(h), ahead * Maths.cos(h) - starboard * Maths.sin(h), (heading + dh + 360) % 360)] as const;
};
const pairs = (ws: readonly { id: string; ours: string; hers: string; perMin: number }[]) => ws.map((w) => `${w.id}: our ${w.ours}, her ${w.hers}, ${w.perMin}`);

describe("the ways across as she lies", () => {
  it("are those of the two boarders levels when she lies as she does there, on either side", () => {
    expect(pairs(waysAsSheLies(...lie(10, 9.5)))).toEqual(pairs(WAYS));
    expect(pairs(waysAsSheLies(...lie(10, -9.5)))).toEqual(pairs(WAYS));
    expect(pairs(waysAsSheLies(...lie(-10, -9.5)))).toEqual(pairs(HER_WAYS));
  });
  it("side by side, are waist to waist by the gangway and forecastle to forecastle by the chains", () => {
    expect(pairs(waysAsSheLies(...lie(0, 9.5))).slice(0, 2)).toEqual(["gangway: our waist, her waist, 25", "chains: our forecastle, her forecastle, 10"]);
  });
  it("there is always one while the ships touch, and none when she is away", () => {
    for (const [a, s, dh] of [[17, 9, 30], [22, 3, 60], [-20, 8, -40], [5, 9.5, 170]] as const) expect(waysAsSheLies(...lie(a, s, dh)).length).toBeGreaterThan(0);
    expect(waysAsSheLies(...lie(0, 60))).toEqual([]);
  });
});

/** Runs on for so many seconds, or till it is so. */
const run = (w: World, s: number, until?: () => boolean): GameEvent[] => {
  const es: GameEvent[] = [];
  for (let i = 0; i < 2 * s && !until?.(); i++) es.push(...stepWorld(w));
  return es;
};
/** She lies to with nobody to command her, and her guns do not fire: what is tried is the laying aboard. */
const meek = (seed = 1): World => {
  const w = handToHandLevel(seed), v = w.ships[1]!;
  issueOrder(w, { kind: "steer", heading: v.ship.heading }, v);
  captainOf(v)!.fighting = false;
  return w;
};

describe("laying her aboard while she fights", () => {
  it("begins at the guns: nobody is fast to anybody, and there is no fight on deck", () => {
    const w = handToHandLevel(1);
    expect(fighting(w)).toBe(false); expect(heldFast(w)).toBe(false);
    run(w, 30);
    expect(w.handToHand!.ended).toBeUndefined(); expect(fighting(w)).toBe(false);
  });
  it("the master lays us alongside her, the grapnels hold, and the fight on deck begins as the ships lie", () => {
    const w = meek();
    issueOrder(w, { kind: "lay-aboard", target: "hermine", name: "the Hermine" });
    run(w, 1800, () => fighting(w));
    expect(fighting(w)).toBe(true); expect(heldFast(w)).toBe(true);
    const b = w.handToHand!;
    expect(b.fight.ways).toEqual(waysAsSheLies(ours(w), w.ships[1]!));
    expect(b.fight.lashings.length).toBeGreaterThan(0);
    expect(b.repels).toBeUndefined();
    // A lashing is passed as soon as the sides are near enough for it.
    run(w, 150, () => w.holds!.list.some((h) => h.kind === "lashing"));
    expect(w.holds!.list.some((h) => h.kind === "lashing")).toBe(true);
  }, 60_000);
});

/** Fast alongside her, by the master's own work. */
const fast = (seed = 1): World => {
  const w = meek(seed);
  issueOrder(w, { kind: "lay-aboard", target: "hermine", name: "the Hermine" });
  run(w, 1800, () => fighting(w));
  if (!fighting(w)) throw new Error("not fast");
  return w;
};
const told = (es: GameEvent[]) => es.filter((e) => e.type === "DeckFight").map((e) => String(e.data?.what));

describe("parted, and again", () => {
  it("they go back to their guns with those who are left, her captain has his ship, and she can be laid aboard a second time", () => {
    const w = fast(), v = w.ships[1]!;
    expect(captainOf(v)).toBeNull(); // he is not sailing her by the rules of the guns while they are at it on deck
    const d = w.handToHand!.fight.decks; d.ours.down += 9; d.hers.down += 6;
    partyBy(w.handToHand!.fight, "guns")!.men -= 9;
    run(w, 1);
    const f = w.handToHand!.fight, ours9 = f.decks.ours.down, hers6 = f.decks.hers.down;
    cutClear(w);
    const es = told(run(w, 1500, () => !fighting(w)));
    expect(es).toContain("guns"); expect(w.handToHand!.ended).toBeUndefined();
    expect(menOut(ours(w))).toBeGreaterThanOrEqual(ours9); expect(menOut(v)).toBeGreaterThanOrEqual(hers6);
    expect(captainOf(v)).not.toBeNull();
    expect(w.handToHand!.open!.times).toBe(1);
    captainOf(v)!.fighting = false;
    issueOrder(w, { kind: "steer", heading: 90 }, v);
    issueOrder(w, { kind: "lay-aboard", target: "hermine", name: "the Hermine" });
    run(w, 3600, () => fighting(w));
    expect(fighting(w)).toBe(true); expect(w.handToHand!.open!.times).toBe(2);
    // Those who fell the first time are not there the second.
    expect(w.handToHand!.fight.decks.ours.before).toBe(menOut(ours(w)));
  }, 120_000);
  it("the boarders told off before she touches are up as soon as she does", () => {
    const w = meek();
    expect(callBand(w, "first")).toBe("called");
    issueOrder(w, { kind: "lay-aboard", target: "hermine", name: "the Hermine" });
    run(w, 1800, () => fighting(w)); run(w, 1);
    expect(bandState(w.handToHand!, "first")).toBe("ready");
  }, 60_000);
  it("when it was she who came aboard us, ours are where she comes", () => {
    const w = meek(), v = w.ships[1]!;
    tellOffToRepel(w);
    const me = ours(w).ship, h = (me.heading * Math.PI) / 180; // forty metres on our starboard quarter, at our speed
    Object.assign(v.ship, { x: me.x - 45 * Math.sin(h) + 25 * Math.cos(h), y: me.y - 45 * Math.cos(h) - 25 * Math.sin(h), heading: me.heading, u: me.u + 0.5, v: me.v });
    issueOrder(w, { kind: "steer", heading: me.heading });
    issueOrder(w, { kind: "lay-aboard", target: ours(w).id, name: "the Pelican" }, v);
    run(w, 2400, () => fighting(w)); run(w, 1);
    const b = w.handToHand!;
    expect(b.repels).toBe(true); expect(b.closes).toBeUndefined();
    expect(b.posts?.first).toBe(b.fight.ways[0]!.ours);
  }, 120_000);
});
