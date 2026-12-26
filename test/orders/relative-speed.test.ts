/**
 * A speed relative to a vessel's, and a speed of our own (docs/design/alongside-by-hand.md, A10):
 * sail orders on the engine that matches her speed. The helm stays the captain's.
 */
import { describe, expect, it } from "vitest";
import { toKnots } from "../../src/core/units.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { belayables, belayThing } from "../../src/orders/belay.ts";
import { compileDirective } from "../../src/orders/compile.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import type { OrderSpec } from "../../src/orders/types.ts";
import { isRoutine, meantVessels, ours, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { describeOrder } from "../../src/present/view.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { frigateAtSea, hoyUnderWay, sail } from "./support.ts";

/** The frigate under topsails steering east at five knots, wind on the beam; the hoy 150 m to the south of her, abeam, steering east at four. */
function abeam(): World {
  const w = frigateAtSea({ preset: "topsails", windKn: 14, speedKn: 5 });
  hoyUnderWay(w, { x: 0, y: -150, course: 90, kn: 4 });
  issueOrder(w, { kind: "steer", heading: 90 });
  return w;
}
const gain = (gainKn: number): OrderSpec => ({ kind: "keep-station", target: "hoy", name: "the hoy", mode: "match", gainKn });
const ahead = (w: World) => ours(w).ship.x - w.objects.find((o) => o.id === "hoy")!.x; // how far we lead her
/** Her gain on the hoy (kn) over `seconds`, after `settle` seconds for the master to judge her and the ship to answer. */
function rate(w: World, settle: number, seconds: number): number {
  sail(w, settle);
  const from = ahead(w);
  sail(w, seconds);
  return toKnots((ahead(w) - from) / seconds);
}

describe("a knot on the hoy: her speed and a knot over, no distance held", () => {
  it("is a sail order beside the captain's helm order, standing until another sail order", () => {
    const w = abeam();
    const helm = ours(w).order;
    const o = issueOrder(w, gain(1));
    expect(ours(w).sailOrder).toBe(o);
    expect(ours(w).order).toBe(helm);
    expect(meantVessels(w)).toContain("hoy");
    sail(w, 600);
    expect(o.status).toBe("active");
  });

  it("she gains on her at about a knot, and goes on gaining", () => {
    const w = abeam();
    issueOrder(w, gain(1));
    expect(rate(w, 240, 300)).toBeGreaterThan(0.7);
    expect(rate(w, 0, 300)).toBeGreaterThan(0.7);
    expect(rate(w, 0, 300)).toBeLessThan(1.3);
  });

  it("half a knot under her speed: she drops back at about half a knot", () => {
    const w = abeam();
    issueOrder(w, gain(-0.5));
    const r = rate(w, 300, 420);
    expect(r).toBeLessThan(-0.25);
    expect(r).toBeGreaterThan(-0.8);
  });

  it("match her speed after it: she runs on less than a cable while the knot comes off, and from then the distance changes little", () => {
    const w = abeam();
    issueOrder(w, gain(1));
    sail(w, 420);
    issueOrder(w, { kind: "keep-station", target: "hoy", name: "the hoy", mode: "match" });
    const reached = ahead(w);
    sail(w, 600);
    const settled = ahead(w);
    expect(Math.abs(settled - reached)).toBeLessThan(185);
    // No distance is held (the-con.md, K1): what is checked is that her speed is the hoy's, a quarter knot or less
    // between them over four minutes.
    const kept = [0, 1, 2, 3].map(() => { sail(w, 60); return ahead(w); });
    for (const at of kept) expect(Math.abs(at - settled)).toBeLessThan(30);
  });

  it("a change of the speed asked of the same vessel goes on from the sails as they are: she does not surge", () => {
    const w = abeam(), me = ours(w);
    const kn = () => toKnots(Math.hypot(me.ship.u, me.ship.v));
    issueOrder(w, gain(0.5));
    sail(w, 420);
    const keeper = me.crew.station!.keeper;
    expect(keeper.rung).toBeGreaterThan(0); // he has sail spilled to hold four and a half knots
    const before = kn();
    const order = issueOrder(w, { kind: "keep-station", target: "hoy", name: "the hoy", mode: "match" });
    expect(me.crew.station!.keeper).toBe(keeper); // the same work, not begun again with every sail filled
    expect(me.crew.station!.gainKn).toBeUndefined();
    expect(me.sailOrder).toBe(order);
    let most = 0;
    for (let i = 0; i < 120; i++) { sail(w, 1); most = Math.max(most, kn()); }
    expect(most).toBeLessThan(before + 0.2);
    // And back to a speed over hers: the same again.
    issueOrder(w, gain(1));
    expect(me.crew.station!.keeper).toBe(keeper);
    expect(me.crew.station!.gainKn).toBe(1);
  });

  it("is said back as it was understood, by the order and by status", () => {
    expect(describeOrder(gain(1))).toBe("a knot over the hoy's speed");
    expect(describeOrder(gain(-0.5))).toBe("half a knot under the hoy's speed");
    expect(describeOrder(gain(1.5))).toBe("1.5 knots over the hoy's speed");
    const world = abeam();
    sail(world, 60); // the watch has her figure, and the master says it with the first order about her
    const s = createSession(world, { autoPause: "off" });
    expect(execute(s, "give us a knot on the hoy")).toEqual(["Master: A knot over the hoy's speed, aye aye, sir. I have the sails, sir. I make her four knots, steering E."]);
    expect(execute(s, "status").find((l) => l.startsWith("Orders:"))).toMatch(/^Orders: (steer E; )?a knot over the hoy's speed/);
    expect(execute(s, "half a knot slower than her")).toEqual(["Master: Half a knot under the hoy's speed, aye aye, sir."]);
    expect(execute(s, "match her speed")).toEqual(["Master: Match the hoy's speed, aye aye, sir."]);
  });

  it("compiles from the intent, and only when matching her speed", () => {
    const w = abeam();
    expect(compileDirective(w, { intent: { kind: "keep-station", target: "hoy", mode: "match", gainKn: -1 } })).toEqual({ specs: [gain(-1)] });
    expect(compileDirective(w, { intent: { kind: "keep-speed", kn: 4 } })).toEqual({ specs: [{ kind: "keep-speed", kn: 4 }] });
  });

  it("the god view's station line carries the amount", () => {
    const w = abeam();
    issueOrder(w, gain(1));
    expect(snapshot(w).ships[0]!.station).toMatchObject({ mode: "match", gainKn: 1 });
    const plain = abeam();
    issueOrder(plain, { kind: "keep-station", target: "hoy", name: "the hoy", mode: "match" });
    expect(snapshot(plain).ships[0]!.station).not.toHaveProperty("gainKn");
  });
});

describe("a speed of our own: make four knots", () => {
  const own = (kn: number): OrderSpec => ({ kind: "keep-speed", kn });
  const alone = (preset = "topsails") => {
    const w = frigateAtSea({ preset, windKn: 14, speedKn: 5 });
    issueOrder(w, { kind: "steer", heading: 90 });
    return w;
  };
  const speed = (w: World, seconds: number) => { let sum = 0; for (let i = 0; i < seconds; i++) { sail(w, 1); sum += toKnots(ours(w).ship.u); } return sum / seconds; };

  it("is a sail order beside the helm order; he spills sail and holds it within a few tenths", () => {
    const w = alone();
    const helm = ours(w).order;
    const o = issueOrder(w, own(4));
    expect(ours(w).sailOrder).toBe(o);
    expect(ours(w).order).toBe(helm);
    sail(w, 480);
    expect(Math.abs(speed(w, 180) - 4)).toBeLessThan(0.4);
    expect(o.status).toBe("active");
  });

  it("more than her sail gives: he makes the sail his table gives for it, and says so in a routine report", () => {
    const w = alone();
    issueOrder(w, own(8));
    const es = sail(w, 60);
    const said = es.find((e) => e.type === "SailForSpeed")!;
    expect(said).toBeDefined();
    expect(describeEvent(said, w)).toMatch(/^Master: I must make sail to make the speed, sir: /);
    expect(isRoutine(said)).toBe(true);
    sail(w, 600);
    expect(speed(w, 120)).toBeGreaterThan(7);
  });

  it("more than she can make under all she will bear: he says so at once", () => {
    const w = alone();
    issueOrder(w, own(13));
    const said = sail(w, 30).find((e) => e.type === "SpeedBeyond")!;
    expect(describeEvent(said, w)).toBe("Master: She'll not make 13 knots, sir, under all the sail she'll bear.");
  });

  it("another sail order ends it and fills the sails he spilled; a helm order leaves it", () => {
    const w = alone();
    issueOrder(w, own(4));
    sail(w, 300);
    expect(Object.values(ours(w).ship.trim).some((t) => t.mode !== "auto")).toBe(true);
    issueOrder(w, { kind: "steer", heading: 100 });
    expect(ours(w).crew.speed).not.toBeNull();
    issueOrder(w, { kind: "make-sail", preset: "topsails" });
    expect(ours(w).crew.speed).toBeNull();
    expect(Object.values(ours(w).ship.trim).every((t) => t.mode === "auto")).toBe(true);
  });

  it("matching a vessel's speed, laying her aboard and heaving to end it; it ends matching a vessel's speed", () => {
    for (const spec of [{ kind: "keep-station", target: "hoy", name: "the hoy", mode: "match" }, { kind: "lay-aboard", target: "hoy", name: "the hoy" }, { kind: "heave-to" }] as OrderSpec[]) {
      const w = abeam();
      issueOrder(w, own(4));
      issueOrder(w, spec);
      expect(ours(w).crew.speed, spec.kind).toBeNull();
      expect(ours(w).sailOrder?.spec.kind, spec.kind).not.toBe("keep-speed");
    }
    const w = abeam();
    issueOrder(w, { kind: "keep-station", target: "hoy", name: "the hoy", mode: "match" });
    issueOrder(w, own(4));
    expect(ours(w).crew.station).toBeNull();
    expect(ours(w).sailOrder?.spec).toEqual(own(4));
  });

  it("can be belayed, as a sail order", () => {
    const w = alone();
    issueOrder(w, own(4));
    expect(belayables(w).map((b) => b.label)).toContain("keeping the speed");
    belayThing(w, "sail");
    expect(ours(w).crew.speed).toBeNull();
    expect(ours(w).sailOrder).toBeNull();
  });

  it("is said back as it was understood, and an order that ends it says so", () => {
    expect(describeOrder(own(4))).toBe("make four knots");
    expect(describeOrder(own(3.5))).toBe("make three and a half knots");
    const s = createSession(alone(), { autoPause: "off" });
    expect(execute(s, "make four knots")).toEqual(["Master: Make four knots, aye aye, sir. I have the sails, sir. She'll be a few minutes losing her way: I'll tell you when she's down to it."]);
    expect(execute(s, "status").find((l) => l.startsWith("Orders:"))).toMatch(/^Orders: steer E; make four knots/);
    expect(execute(s, "heave to")).toEqual(["Master: Heave to, aye aye, sir. I leave off keeping the speed: the sails are yours, sir."]);
  });

  it("given while he matches a vessel's speed, it says that he leaves that off", () => {
    const s = createSession(abeam(), { autoPause: "off" });
    execute(s, "match speed with the hoy");
    expect(execute(s, "make four knots")).toEqual(["Master: Make four knots, aye aye, sir. She'll be a few minutes losing her way: I'll tell you when she's down to it. I leave off matching the hoy's speed."]);
  });

  it("while he holds it the master says nothing of the sail she could carry", () => {
    const quiet = alone("close-reefed topsails"), told = alone("close-reefed topsails");
    issueOrder(quiet, own(3));
    const sailFindings = (w: World) => sail(w, 900).filter((e) => e.type === "Inquiry" && /more sail/.test(describeEvent(e, w) ?? ""));
    expect(sailFindings(told).length).toBeGreaterThan(0);
    expect(sailFindings(quiet)).toEqual([]);
  });

  it("the god view's frame has the speed wanted and his spill ladder", () => {
    const w = alone();
    expect(snapshot(w).ships[0]!).not.toHaveProperty("speedKept");
    issueOrder(w, own(4));
    sail(w, 120);
    // By his table (the-con.md, K5): the sails spilled in words, the step, the speed and helm his table gives, his number.
    const kept = snapshot(w).ships[0]!.speedKept!;
    expect(kept).toMatchObject({ kn: 4, spill: { rung: expect.any(Number), of: expect.any(Number), pending: expect.any(Boolean), sails: expect.any(String), tabledKn: expect.any(Number), helm: expect.any(Number), rho: expect.any(Number) } });
    expect(kept.spill.of).toBeGreaterThan(3);
    expect(Math.abs(kept.spill.helm!)).toBeLessThanOrEqual(10);
    expect(kept.spill.rho!).toBeGreaterThan(0.6);
    expect(kept.spill.rho!).toBeLessThan(1.5);
  });
});
