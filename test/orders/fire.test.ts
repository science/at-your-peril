/**
 * Fire aboard, kept simple (batteries.md, model 6; BA5): a heated ball that lodges in her, or goes through her side, may
 * set her on fire; the fire is found within a few minutes, fought by the firemen at quarters (by the watch otherwise),
 * and put out; unfought, it grows, spreads, and reaches the magazine.
 */
import { describe, expect, it } from "vitest";
import { FIRE_LOST, FIRE_SPREADING, fireGrows, startFire } from "../../src/orders/fire.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { rule } from "../../src/orders/rulings.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { underTheBattery } from "./battery-support.ts";
import { hold } from "./support.ts";

/** A 24-pound ball struck on her larboard side amidships at `speed` m/s, heated or not, as shot.ts would tell it. */
function struck(w: World, speed: number, heated: boolean) {
  const v = ours(w);
  return rule(w, v, {
    by: "battery", gun: "g1", target: v.id, shot: "round", notional: false, speed, from: { x: v.ship.x, y: v.ship.y + 900 },
    part: "hull", face: "side", side: "larboard", u: 0, w: -4, z: 1, dir: { x: 0, y: 1, z: -0.05 }, below: false, raking: false, inc: 5, pellets: 1,
    ...(heated ? { heated: true } : {}),
  });
}

describe("fire aboard (BA5)", () => {
  it("a heated ball that lodges may set her on fire, one through her seldom; a cold one never", () => {
    let lodged = 0, through = 0, cold = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const slow = underTheBattery({ seed, still: true });
      expect(struck(slow, 60, true)!.kind).toBe("lodged");
      lodged += ours(slow).fires?.length ?? 0;
      const fast = underTheBattery({ seed, still: true });
      expect(struck(fast, 300, true)!.kind).toBe("through");
      through += ours(fast).fires?.length ?? 0;
      const c = underTheBattery({ seed, still: true });
      struck(c, 60, false);
      cold += ours(c).fires?.length ?? 0;
    }
    expect(lodged).toBeGreaterThan(3); // 0.15 of 60: about 9
    expect(lodged).toBeLessThan(18);
    expect(through).toBeLessThan(lodged); // 0.03 of 60: about 2
    expect(cold).toBe(0);
  });

  it("found within three minutes, fought by the firemen at quarters, and put out", () => {
    const w = underTheBattery({ still: true });
    beatToQuarters(w);
    startFire(w, ours(w), "forward");
    const events: GameEvent[] = hold(w, 20 * 60);
    const found = events.find((e) => e.type === "FireFound")!;
    expect(found).toBeTruthy();
    expect(found.t).toBeLessThanOrEqual(3 * 60 + 1);
    expect(found.data!.place).toBe("forward");
    const out = events.find((e) => e.type === "FireOut")!;
    expect(out).toBeTruthy();
    expect(out.t - found.t).toBeLessThan(10 * 60);
    expect(ours(w).fires ?? []).toEqual([]);
  });

  it("unfought, a fire grows: spreading in about ten minutes, at the magazine within twenty", () => {
    let size = 1, t = 0, spreading = -1;
    while (size < FIRE_LOST && t < 3600) {
      size = fireGrows(size, 0, 1);
      t += 1;
      if (spreading < 0 && size >= FIRE_SPREADING) spreading = t;
    }
    expect(spreading / 60).toBeLessThan(11);
    expect(t / 60).toBeLessThan(20);
    expect(t / 60).toBeGreaterThan(10);
    // Six men hold a new fire and put it out.
    let fought = 1, s = 0;
    while (fought > 0 && s < 3600) { fought = fireGrows(fought, 6, 1); s++; }
    expect(s / 60).toBeLessThan(10);
  });
});

describe("fire aboard in the world (BA5)", () => {
  it("not at quarters, the hands are turned up to it and it is put out", () => {
    const w = underTheBattery({ still: true });
    startFire(w, ours(w), "aft", true);
    const events = hold(w, 15 * 60);
    expect(events.some((e) => e.type === "FireOut")).toBe(true);
    expect(events.some((e) => e.type === "FireSpreading")).toBe(false);
  });

  it("a fire found too late to hold spreads, and at the magazine the ship is lost", () => {
    const w = underTheBattery({ still: true });
    const f = startFire(w, ours(w), "amidships");
    f.findAt = Infinity; // never found
    const events = hold(w, 20 * 60);
    expect(events.some((e) => e.type === "FireSpreading")).toBe(true);
    expect(events.some((e) => e.type === "FireLost")).toBe(true);
    expect(ours(w).burnt).toBeDefined();
  });
});
