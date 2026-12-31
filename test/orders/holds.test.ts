/**
 * What holds two ships together (src/orders/holds.ts; boarding-while-fighting.md, B4), behind `world.boarding`: a bowsprit in shrouds that
 * give, grapnels, lashings, gear that hooks; each a spring that parts; and the cutting of them.
 */
import { describe, expect, it } from "vitest";
import { KNOT, toKnots } from "../../src/core/units.ts";
import { addVessel, cloneWorld, createWorld, ours, stepWorld, type GameEvent, type Vessel, type World } from "../../src/orders/world.ts";
import { cutClear, endsOf, GRAPNEL, holding, holdsOf, lash, LASHING, madeFast, throwGrapnels } from "../../src/orders/holds.ts";
import { across, gapBetween } from "../../src/orders/solids.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { describeEvent } from "../../src/present/text.ts";
import { F5_WEATHERLINESS } from "./support.ts";

/** Two brigs under bare poles in a light air: hers with her stem `off` metres from a place on our side, on this heading. */
function two(o: { at: [number, number]; heading: number; off: number; kn?: number; seed?: number; boarding?: boolean }): World {
  const w = createWorld({ cls: ALBATROSS, name: "Pelican", preset: "bare poles", heading: 0, speedKn: 0, wind: { from: 180, kn: 2 }, seed: o.seed ?? 1, weatherliness: F5_WEATHERLINESS });
  if (o.boarding !== false) w.boarding = true;
  const place = bodyToWorld({ x: 0, y: 0, heading: 0 }, ...o.at), stem = bodyToWorld({ x: 0, y: 0, heading: o.heading }, ALBATROSS.hull.lwl / 2 + o.off, 0);
  addVessel(w, { id: "brig", cls: ALBATROSS, name: "Vigilante", preset: "bare poles", heading: o.heading, speedKn: o.kn ?? 0, x: place.x - stem.x, y: place.y - stem.y, weatherliness: F5_WEATHERLINESS });
  return w;
}
/** Side by side, so far apart rail to rail. */
function abreast(gap: number, seed = 1): World {
  const w = two({ at: [0, 0], heading: 0, off: 0, seed }), h = her(w).ship;
  h.x = ALBATROSS.hull.beam + gap; h.y = 0;
  return w;
}
const her = (w: World): Vessel => w.ships.find((v) => v.id === "brig")!;
function sail(w: World, seconds: number, each?: (w: World) => void): GameEvent[] {
  const out: GameEvent[] = [];
  for (let i = 0; i < seconds * 2; i++) { out.push(...stepWorld(w)); each?.(w); }
  return out;
}
const told = (w: World, es: GameEvent[]) => es.map((e) => describeEvent(e, w)).filter((x): x is string => !!x).join("\n");
const energy = (v: Vessel) => v.ship.u ** 2 + v.ship.v ** 2;

describe("a bowsprit in the shrouds", () => {
  it("is taken by them as by a spring: the way comes off her over some seconds, and nothing jumps", () => {
    const w = two({ at: [-6, -4.65], heading: 90, off: 14, kn: 1 });
    her(w).ship.sectionsLost.jibboom = true; // the bowsprit alone
    let was = her(w).ship.u, jump = 0, most = 0;
    sail(w, 60, () => { const u = her(w).ship.u; if (gapBetween(ours(w), her(w)) > 1) jump = Math.max(jump, Math.abs(u - was)); was = u; most = Math.max(most, ...holdsOf(w, "brig").map((h) => h.press?.aside ?? 0)); });
    expect(most).toBeGreaterThan(0.2);
    expect(jump).toBeLessThan(0.2);
  });

  it("ends in one of three ways, and at four knots never by the shrouds holding: they part, or the spar goes", () => {
    const w = two({ at: [-6, -4.65], heading: 90, off: 14, kn: 4 }), events = sail(w, 30);
    const what = events.filter((e) => e.type === "BlowHarm").flatMap((e) => (e.data!.items as { what: string }[]).map((i) => i.what));
    expect(what).toContain("jib-boom");
    expect(what.some((x) => x === "shrouds" || x === "bowsprit")).toBe(true);
  });

  it("shrouds that part leave the mast held the worse, and say so", () => {
    for (let seed = 1; seed < 12; seed++) {
      const w = two({ at: [-6, -4.65], heading: 90, off: 14, kn: 4, seed }), events = sail(w, 30), parted = w.solids!.hurt[ours(w).id]?.shrouds;
      if (!parted) continue;
      expect(Object.values(parted)[0]).toBe(2);
      expect(ours(w).rulings!.stays!.map((s) => s.mast)).toContain("main");
      expect(told(w, events)).toMatch(/wo of our larboard main shrouds have parted/);
      return;
    }
    throw new Error("never at four knots, in eleven seeds");
  });

  it("whether her gear hooks is drawn once for a meeting, however often the spar works out of them and in again", () => {
    let seen = 0;
    for (let seed = 1; seed < 9; seed++) {
      const w = two({ at: [-6, -4.65], heading: 90, off: 14, kn: 1, seed }), drawn = new Set<boolean>();
      sail(w, 25, () => { for (const h of holdsOf(w, "brig")) if (h.press) drawn.add(h.press.hooked); });
      if (drawn.size !== 1 || drawn.has(true)) continue; // one that did not hook
      for (let n = 0; n < 6; n++) {
        w.holds!.list = []; her(w).ship.u = 0.5 * KNOT; // drawn out a hand's breadth, and in again
        sail(w, 6, () => { for (const h of holdsOf(w, "brig")) if (h.press) { drawn.add(h.press.hooked); seen++; } });
      }
      expect([...drawn]).toEqual([false]);
    }
    expect(seen).toBeGreaterThan(0);
  });

  it("is told of once while it lies there, though the sea works it out and in", () => {
    for (let seed = 1; seed < 7; seed++) {
      const w = two({ at: [-6, -4.65], heading: 90, off: 14, kn: 1, seed }), events: GameEvent[] = [];
      her(w).ship.sectionsLost.jibboom = true; // the bowsprit alone, so nothing is told of twice for a new spar
      for (let i = 0; i < 180; i++) { w.sea.waveHeight = 1.2; events.push(...stepWorld(w)); }
      const said = events.filter((e) => e.type === "BowspritFoul");
      expect(said.length).toBeGreaterThan(0);
      expect(said.length).toBeLessThanOrEqual(2); // again only if it has been a fathom clear
    }
  });

  it("the push on one is the push on the other: together they gain no momentum by it", () => {
    const w = two({ at: [-6, -4.65], heading: 90, off: 14, kn: 1 });
    let worst = 0;
    sail(w, 40, () => {
      const p = [ours(w), her(w)].map((v) => (v.ship.pulls ?? []).filter((x) => x.from === "hold").reduce((s, x) => [s[0]! + x.fx, s[1]! + x.fy], [0, 0]));
      worst = Math.max(worst, Math.abs(p[0]![0]! + p[1]![0]!), Math.abs(p[0]![1]! + p[1]![1]!));
    });
    expect(worst).toBeLessThan(1e-6);
  });
});

describe("grapnels", () => {
  it("thrown at a ship close alongside, some hold, and she is hauled in to us", () => {
    const w = abreast(4), before = gapBetween(ours(w), her(w));
    expect(throwGrapnels(w, ours(w), her(w))).toMatchObject({ ok: true });
    const events = sail(w, 180);
    expect(madeFast(w, ours(w).id, "brig")).toBe(true);
    expect(gapBetween(ours(w), her(w))).toBeLessThan(before - 1);
    expect(told(w, events)).toMatch(/grapnel's fast in the Vigilante/);
    expect(holdsOf(w, "brig").filter((h) => h.kind === "grapnel").length).toBeLessThanOrEqual(GRAPNEL.most);
  });

  it("too far off, the men are not sent; near but out of reach they stand by, and throw as she comes into it", () => {
    const w = abreast(200);
    expect(throwGrapnels(w, ours(w), her(w))).toEqual({ ok: false, why: "too far" });
    const n = abreast(20);
    throwGrapnels(n, ours(n), her(n));
    sail(n, 30);
    expect(holdsOf(n, "brig")).toHaveLength(0);
    her(n).ship.x = ALBATROSS.hull.beam + 2;
    sail(n, 90);
    expect(holdsOf(n, "brig").length).toBeGreaterThan(0);
  });

  it("one alone parts when the ships draw apart at two knots, and stops them at a quarter", () => {
    const apart = (kn: number) => {
      const w = abreast(1);
      throwGrapnels(w, ours(w), her(w));
      for (let i = 0; i < 400 && !holdsOf(w, "brig").length; i++) stepWorld(w);
      w.holds!.work = []; w.holds!.list = w.holds!.list.slice(0, 1);
      her(w).ship.v = kn * KNOT; ours(w).ship.v = 0;
      const events = sail(w, 40);
      return { fast: madeFast(w, ours(w).id, "brig"), parted: events.some((e) => e.type === "HoldParted") };
    };
    expect(apart(2.5)).toEqual({ fast: false, parted: true });
    expect(apart(0.25)).toEqual({ fast: true, parted: false });
  });
});

describe("a lashing", () => {
  it("passed round her bowsprit and our mainmast in a minute, holds against what would part a grapnel, and stands still", () => {
    const w = two({ at: [-9, -4.3], heading: 60, off: 0.1 });
    expect(across(w)[0]!.bridge).toBe(true);
    expect(lash(w, ours(w), her(w), { what: "bowsprit", mast: "main" })).toMatchObject({ ok: true });
    expect(holdsOf(w, "brig").some((h) => h.kind === "lashing")).toBe(false);
    const events = sail(w, LASHING.takes + 2);
    expect(holdsOf(w, "brig").some((h) => h.kind === "lashing")).toBe(true);
    expect(told(w, events)).toMatch(/Her bowsprit is lashed to our mainmast, sir/);
    her(w).ship.u = -1.5 * KNOT;
    sail(w, 40);
    expect(holdsOf(w, "brig").some((h) => h.kind === "lashing")).toBe(true);
    expect(toKnots(Math.hypot(her(w).ship.u - ours(w).ship.u, 0))).toBeLessThan(1);
  });

  it("needs a bowsprit over the rail, or sides that touch", () => {
    const w = abreast(4);
    expect(lash(w, ours(w), her(w))).toEqual({ ok: false, why: "not touching" });
    expect(lash(w, ours(w), her(w), { what: "bowsprit" })).toEqual({ ok: false, why: "no bowsprit" });
    const n = abreast(0.3);
    expect(lash(n, ours(n), her(n))).toMatchObject({ ok: true });
  });

  it("never gives the ships energy, stiff as it is", () => {
    const w = abreast(0.3);
    lash(w, ours(w), her(w)); sail(w, LASHING.takes + 1);
    her(w).ship.v = 1 * KNOT;
    const from = energy(ours(w)) + energy(her(w));
    let most = 0;
    sail(w, 60, () => { most = Math.max(most, energy(ours(w)) + energy(her(w))); });
    expect(most).toBeLessThan(from * 1.02);
  });
});

describe("cutting", () => {
  it("goes hold by hold, the quickest first, and says when all is cut; either ship may do it", () => {
    for (const who of ["ours", "hers"] as const) {
      const w = abreast(0.3);
      throwGrapnels(w, ours(w), her(w)); lash(w, ours(w), her(w));
      sail(w, 100);
      const n = holdsOf(w, "brig").filter(holding).length;
      expect(n).toBeGreaterThan(1);
      expect(cutClear(w, who === "ours" ? ours(w) : her(w))).toEqual({ ok: true });
      if (who === "hers") w.holds!.work = w.holds!.work.filter((x) => x.what === "cut");
      sail(w, 12);
      expect(holdsOf(w, "brig").filter(holding).length).toBe(n - 1);
      const events = sail(w, 150);
      expect(madeFast(w, ours(w).id, "brig")).toBe(false);
      expect(told(w, events)).toMatch(who === "ours" ? /All's cut, sir/ : /Vigilante's people have cut everything/);
    }
  });
  it("with nothing holding, there is nothing to cut", () => { const w = abreast(3); expect(cutClear(w, ours(w))).toEqual({ ok: false, why: "nothing holds" }); });
});

describe("the game about them", () => {
  it("goes on alike in a copy, dice and all; and a forecast parts nothing", () => {
    const w = abreast(1);
    throwGrapnels(w, ours(w), her(w)); sail(w, 60);
    const c = cloneWorld(w);
    sail(w, 60); sail(c, 60);
    expect(c.holds).toEqual(w.holds);
    const f = cloneWorld(w), n = holdsOf(f, "brig").length;
    f.forecast = true; her(f).ship.v = 3 * KNOT;
    sail(f, 20);
    expect(holdsOf(f, "brig").length).toBe(n);
  });
  it("where the ends of a hold are, for whoever draws it", () => {
    const w = abreast(1);
    throwGrapnels(w, ours(w), her(w)); sail(w, 90);
    const [p, q] = endsOf(w, holdsOf(w, "brig")[0]!)!;
    expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeLessThan(4);
  });
  it("with the option off nothing of it is kept", () => { const w = two({ at: [-6, -4.65], heading: 90, off: 5, kn: 2, boarding: false }); sail(w, 20); expect(w.holds).toBeUndefined(); });
});

describe("the sea", () => {
  /** The most a hold bears in two minutes, side by side in this sea. */
  const worst = (sea: number, kind: "grapnel" | "lashing") => {
    const w = abreast(0.3);
    if (kind === "grapnel") throwGrapnels(w, ours(w), her(w)); else lash(w, ours(w), her(w));
    for (let i = 0; i < 400 && !holdsOf(w, "brig").some((h) => h.kind === kind); i++) stepWorld(w);
    w.holds!.work = []; w.holds!.list = w.holds!.list.filter((h) => h.kind === kind).slice(0, 1);
    const h = w.holds!.list[0]!; h.peak = 0;
    for (let i = 0; i < 240; i++) { w.sea.waveHeight = sea; stepWorld(w); }
    return { peak: h.peak, held: w.holds!.list.includes(h) };
  };
  it("works at what holds them: next to nothing in a smooth, and hard in a seaway", () => {
    expect(worst(0.05, "lashing").peak).toBeLessThan(0.2 * worst(1.5, "lashing").peak);
    expect(worst(1.5, "lashing").peak).toBeLessThan(LASHING.strength * 1.5);
  });
});
