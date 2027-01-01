/**
 * Making for a ship under way, and intercepting her (docs/design/make-for-and-intercept.md).
 */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { bearingTo, rangeTo } from "../../src/core/relative.ts";
import { CABLE, NAUTICAL_MILE, toKnots } from "../../src/core/units.ts";
import { chaseLeg, meetingPoint } from "../../src/orders/chase.ts";
import { bestMadeGoodKn } from "../../src/orders/objectives.ts";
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
  it("a ship just sighted dead to windward: he holds the tack he is on till the watch has her course, and does not go about for where she lay", () => {
    const { w } = quarry({ south: -6500, east: 2500, course: 255, preset: "topsails", speedKn: 8 }), me = ours(w);
    issueOrder(w, { kind: "steer", heading: 290 }); sail(w, 240);
    me.crew.watch.on["chase"]!.est.ready = false; // only now made out
    issueOrder(w, { kind: "chase", target: "chase", name: "Chase", how: "intercept" });
    let about = 0, was = false;
    for (let t = 0; t < 600; t++) { sail(w, 1); const now = me.crew.manoeuvre?.kind === "tack"; if (now && !was) about++; was = now; }
    expect(about).toBe(0);
  });
  it("where they will meet is reckoned by the speed he can make to that place, and not by what he would make beating up to where she is now", () => {
    const { w } = quarry(), me = ours(w).ship, d = 3.5 * NAUTICAL_MILE, rad = Math.PI / 180;
    // To windward of us and coming down across our road at nine knots, to pass to the westward.
    const q = { x: me.x + d * Math.sin(25 * rad), y: me.y + d * Math.cos(25 * rad), east: 4.6 * Math.sin(250 * rad), north: 4.6 * Math.cos(250 * rad), figured: true };
    me.u = 1.5; // under easy sail, with little way on
    const at = meetingPoint(w, q); expect(at).not.toBeNull();
    const t = Math.hypot(at!.x - q.x, at!.y - q.y) / 4.6, kn = toKnots(rangeTo(me, at!) / t), off = bearingTo(me, at!);
    expect(Math.abs(kn - bestMadeGoodKn(w, off)!)).toBeLessThan(0.2);
    // And one that goes straight away from us faster than we sail is not to be met.
    expect(meetingPoint(w, { x: me.x, y: me.y - d, east: 0, north: -8, figured: true })).toBeNull();
  });
  it("she being a little too fast to be met, he steers for where he will come nearest to her, and not for where she lies", () => {
    const { w } = quarry(), v = ours(w), me = v.ship, rad = Math.PI / 180, spec = { kind: "chase", target: "chase", name: "Chase", how: "intercept" } as const;
    me.u = 2; me.v = 0;
    // To windward, and reaching across our road to the westward at twelve knots.
    const q = { x: me.x + 1400, y: me.y + 3800, east: 6.2 * Math.sin(255 * rad), north: 6.2 * Math.cos(255 * rad), figured: true };
    expect(meetingPoint(w, q)).toBeNull();
    const to = chaseLeg(w, v, spec, q).point; expect(to.x).toBeLessThan(me.x - 1000);
    // And one that runs straight away from us is followed.
    const away = { x: me.x, y: me.y - 3000, east: 0, north: -8, figured: true };
    expect(rangeTo(chaseLeg(w, v, spec, away).point, away)).toBeLessThan(300);
  });
  it("one that reaches down upon us to run by is met upon her own course, and not crossed on the opposite one", () => {
    // On our weather bow, we close-hauled toward her. Crossed, she was by in half a minute, and in a quarter of an hour 27 cables off; or he tacked in her road, and lay stopped while she went by.
    for (const wide of [-300, 0, 300]) {
      const { w, her } = quarry({ south: -1700 - wide, east: 2000 - wide, course: 230, preset: "all plain sail", speedKn: 9 }), v = ours(w), me = v.ship;
      issueOrder(w, { kind: "steer", heading: 70 }); sail(w, 20); issueOrder(w, { kind: "chase", target: "chase", name: "Chase", how: "intercept" });
      let least = Infinity, across = 0, tacked = false;
      for (let t = 0; t < 600 && v.order?.status === "active"; t++) {
        sail(w, 1); tacked ||= v.crew.manoeuvre?.kind === "tack";
        const r = rangeTo(me, her.ship); if (r < least) { least = r; across = Math.abs(norm180(me.heading - her.ship.heading)); }
      }
      // Never about in her road, nor across her by more than he edges in; and ten minutes after he began she is not by: he is ahead of her or beside her, and within five cables.
      const ahead = Math.abs(norm180(bearingTo(her.ship, me) - her.ship.heading));
      expect(tacked, `${wide}`).toBe(false); expect(across, `${wide}`).toBeLessThan(50); expect(ahead, `${wide}`).toBeLessThan(100); expect(rangeTo(me, her.ship), `${wide}`).toBeLessThan(5 * CABLE);
    }
  });
});
