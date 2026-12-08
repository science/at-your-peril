/**
 * One speed order after another (docs/design/the-watch-on-vessels.md, V4): the master's sail work
 * passes from the one to the next. The sails stay spilled as he has them, and he judges the speed
 * newly asked at once, without waiting out the pause after his last change of sail.
 */
import { describe, expect, it } from "vitest";
import { HANDS_TO_BRACES } from "../../src/crew/speed-keeper.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import type { OrderSpec } from "../../src/orders/types.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { frigateAtSea, hoyUnderWay, sail } from "./support.ts";

/** The frigate under topsails steering east at five knots, wind on the beam; the hoy 150 m to the south of her, abeam, steering east at four. */
function abeam(): World {
  const w = frigateAtSea({ preset: "topsails", windKn: 14, speedKn: 5 });
  hoyUnderWay(w, { x: 0, y: -150, course: 90, kn: 4 });
  hoyUnderWay(w, { x: 0, y: 300, course: 90, kn: 4, id: "other" });
  issueOrder(w, { kind: "steer", heading: 90 });
  return w;
}
const match = (target = "hoy"): OrderSpec => ({ kind: "keep-station", target, name: "the hoy", mode: "match" });
const speed = (kn: number): OrderSpec => ({ kind: "keep-speed", kn });
const spilled = (w: World) => Object.entries(ours(w).ship.trim).filter(([, t]) => t.mode !== "auto").map(([g, t]) => `${g}:${t.mode}`);

describe("one speed order after another", () => {
  it("matching her speed after a speed of our own: the sails stay spilled as he has them", () => {
    const w = abeam(), me = ours(w);
    issueOrder(w, speed(4.5));
    sail(w, 420);
    const keeper = me.crew.speed!.keeper, before = spilled(w);
    expect(keeper.rung).toBeGreaterThan(0);
    const o = issueOrder(w, match());
    expect(me.crew.speed).toBeNull();
    expect(me.crew.station!.keeper).toBe(keeper);
    expect(spilled(w)).toEqual(before);
    expect(me.sailOrder).toBe(o);
  });

  it("a speed of our own after matching her speed: the same", () => {
    const w = abeam(), me = ours(w);
    issueOrder(w, match());
    sail(w, 420);
    const keeper = me.crew.station!.keeper, before = spilled(w);
    expect(keeper.rung).toBeGreaterThan(0);
    const o = issueOrder(w, speed(4.5));
    expect(me.crew.station).toBeNull();
    expect(me.crew.speed!.keeper).toBe(keeper);
    expect(spilled(w)).toEqual(before);
    expect(me.sailOrder).toBe(o);
  });

  it("another speed of our own, and matching another vessel: the same", () => {
    const w = abeam(), me = ours(w);
    issueOrder(w, speed(4.5));
    sail(w, 420);
    const keeper = me.crew.speed!.keeper, before = spilled(w);
    issueOrder(w, speed(4));
    expect(me.crew.speed!.keeper).toBe(keeper);
    expect(me.crew.speed!.kn).toBe(4);
    expect(spilled(w)).toEqual(before);
    issueOrder(w, match());
    issueOrder(w, match("other"));
    expect(me.crew.station!.vessel).toBe("other");
    expect(me.crew.station!.keeper).toBe(keeper);
    expect(spilled(w)).toEqual(before);
  });

  it("the speed newly asked is judged at once: the next change of sail is given without waiting out the last one's pause", () => {
    const w = abeam(), me = ours(w);
    issueOrder(w, speed(5));
    sail(w, 300);
    const keeper = me.crew.speed!.keeper, rung = keeper.rung;
    // He has this moment changed a sail, and would let her answer for half a minute before judging again.
    keeper.changedAt = keeper.t;
    sail(w, 2);
    expect(keeper.pending).toBeNull(); // (waiting, as he does)
    // A knot less is asked: more than the next sail spilled is known to take off, so there is a change to make.
    issueOrder(w, speed(3.9));
    sail(w, 1);
    expect(keeper.pending).not.toBeNull(); // the word is given at once
    sail(w, HANDS_TO_BRACES);
    expect(keeper.rung).toBeGreaterThan(rung); // and is at the braces in the hands' ten seconds, not after thirty more
  });

  it("the captain's own sail order still takes the sails back: every sail he spilled is filled", () => {
    const w = abeam(), me = ours(w);
    issueOrder(w, speed(4.5));
    sail(w, 420);
    expect(spilled(w).length).toBeGreaterThan(0);
    issueOrder(w, { kind: "make-sail", preset: "topsails" });
    expect(me.crew.speed).toBeNull();
    expect(spilled(w)).toEqual([]);
  });
});
