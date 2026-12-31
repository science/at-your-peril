/**
 * Making for a ship under way, and intercepting her (docs/design/make-for-and-intercept.md).
 */
import { describe, expect, it } from "vitest";
import { rangeTo } from "../../src/core/relative.ts";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { CANNOT_INTERCEPT, compileDirective } from "../../src/orders/compile.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { addVessel, ours, type Vessel, type World } from "../../src/orders/world.ts";
import type { OrderSpec } from "../../src/orders/types.ts";
import { describeEvent } from "../../src/present/text.ts";
import { F5_WEATHERLINESS, frigateAtSea, sail } from "./support.ts";

/**
 * Our frigate heading east at 8 knots in a force 5 from the north; a ship `south` m to her south
 * and `east` m east, steering `course` under `preset`. Books cleared, so each ship knows what is in
 * sight from the next look, as in a level.
 */
function quarry(opts: { south?: number; east?: number; course?: number; preset?: string; speedKn?: number } = {}): { w: World; her: Vessel } {
  const w = frigateAtSea({ heading: 90, speedKn: 8 });
  const me = ours(w).ship;
  const her = addVessel(w, {
    id: "chase", cls: APOLLO, name: "Chase", preset: opts.preset ?? "close-reefed topsails", heading: opts.course ?? 90, speedKn: opts.speedKn ?? 6,
    x: me.x + (opts.east ?? 0), y: me.y - (opts.south ?? 4000), weatherliness: F5_WEATHERLINESS,
  });
  for (const v of w.ships) delete v.known;
  sail(w, 6); // the first look
  return { w, her };
}

/** Sail until the order is done or `minutes` pass; the time it took (s), or null. */
function untilUp(w: World, minutes: number): number | null {
  const start = w.t;
  const events = sail(w, minutes * 60, (types) => types.includes("OrderCompleted"));
  return events.some((e) => e.type === "OrderCompleted" && (e.data as { kind?: string })?.kind === "chase") ? w.t - start : null;
}

describe("making for a ship, and intercepting her: compiled", () => {
  it('"make for" a ship under way is a chase, steering for her', () => {
    const { w } = quarry();
    expect(compileDirective(w, { intent: { kind: "make-for", target: "chase" } })).toEqual({
      specs: [{ kind: "chase", target: "chase", name: "Chase", how: "pursue" }],
    });
  });
  it('"intercept" a ship is a chase steering for where they will meet', () => {
    const { w } = quarry();
    expect(compileDirective(w, { intent: { kind: "intercept", target: "chase" } })).toEqual({
      specs: [{ kind: "chase", target: "chase", name: "Chase", how: "intercept" }],
    });
  });
  it("until the watch has her course and speed, intercepting steers for her as she lies", () => {
    const { w } = quarry();
    expect(ours(w).crew.watch.on["chase"]!.est.ready).toBe(false);
    expect(compileDirective(w, { intent: { kind: "intercept", target: "chase" } })).toEqual({
      specs: [{ kind: "chase", target: "chase", name: "Chase", how: "intercept" }],
    });
  });
  it("a ship running from her faster than she can follow cannot be intercepted, and he says so", () => {
    // Dead to leeward, and the watch makes her fifteen knots running south: no meeting point at our best speed.
    const { w } = quarry({ south: 3000, course: 180, preset: "plain sail" });
    const est = ours(w).crew.watch.on["chase"]!.est;
    Object.assign(est, { ready: true, east: 0, north: -15 * 1852 / 3600 });
    expect(compileDirective(w, { intent: { kind: "intercept", target: "chase" } })).toEqual({ error: CANNOT_INTERCEPT });
  });
});

describe("stopping beside a ship (docs/review/lessons-stranger.md: the order for a struck vessel printed a fault of the program)", () => {
  const compiled = (w: World) => compileDirective(w, { intent: { kind: "bring-to", target: "chase" } });
  it("one that lies stopped: brought to a little to windward of her", () => {
    const { w, her } = quarry({ south: 1500, east: 1500, preset: "bare poles", speedKn: 0 });
    her.ship.u = 0; her.ship.v = 0;
    const c = compiled(w);
    expect(c).toEqual({ specs: [{ kind: "bring-to", target: "chase", name: "Chase" }] });
    issueOrder(w, (c as { specs: OrderSpec[] }).specs[0]!);
    const leg = ours(w).crew.route!.legs[0]!;
    expect(leg.kind === "heave-to" && rangeTo(her.ship, leg.point)).toBeLessThan(CABLE);
  });
  it("one that is sailing has no place to stop beside: she is closed to a cable", () => {
    expect(compiled(quarry().w)).toEqual({ specs: [{ kind: "keep-station", target: "chase", name: "Chase", mode: "close" }] });
  });
});

describe("making for a ship, and intercepting her: sailed", () => {
  it("making for her, he comes up with her and says so", () => {
    const { w, her } = quarry();
    const spec: OrderSpec = { kind: "chase", target: "chase", name: "Chase", how: "pursue" };
    issueOrder(w, spec);
    const took = untilUp(w, 40);
    expect(took).not.toBeNull();
    expect(rangeTo(ours(w).ship, her.ship)).toBeLessThan(CABLE * 1.5);
  });
  it("against a ship crossing ahead, intercepting comes up with her sooner than making for her", () => {
    // She lies two miles to the south, steering west at six knots: making for her curves round astern of her; intercepting leads her.
    const opts = { south: 2 * NAUTICAL_MILE, east: 0, course: 270 };
    const a = quarry(opts), b = quarry(opts);
    issueOrder(a.w, { kind: "chase", target: "chase", name: "Chase", how: "pursue" });
    issueOrder(b.w, { kind: "chase", target: "chase", name: "Chase", how: "intercept" });
    const pursued = untilUp(a.w, 60), intercepted = untilUp(b.w, 60);
    expect(pursued).not.toBeNull();
    expect(intercepted).not.toBeNull();
    expect(intercepted!).toBeLessThan(pursued! - 60);
  });
  it("the chase is worked from what the ship knows: lost in fog, he says so once and stands on for where she would be", () => {
    const { w, her } = quarry();
    issueOrder(w, { kind: "chase", target: "chase", name: "Chase", how: "pursue" });
    sail(w, 60);
    // Fog over her alone; she turns away east-south-east unseen.
    w.visibility = { clear: 8 * NAUTICAL_MILE, fog: { banks: [{ x: her.ship.x, y: her.ship.y, radius: 1500 }], thick: 50, edge: 50, drift: { east: 0, north: 0 } } };
    const events = sail(w, 120);
    const lost = events.filter((e) => e.type === "ChaseLost");
    expect(lost).toHaveLength(1);
    expect(describeEvent(lost[0]!, w)).toMatch(/lost sight of Chase/);
    // He steers for her reckoned place, not her truth: the leg is not where she is.
    const leg = ours(w).crew.route!.legs[0]!;
    expect(leg.kind).toBe("reach");
  });
});
