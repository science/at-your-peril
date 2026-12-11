/**
 * The merchant masters (docs/design/the-merchant-masters.md, MM1): each French merchant master has a
 * character drawn by the level's seed (timid, ordinary or stubborn, 3 : 5 : 2) and a belief, how sure he
 * is that the sloop is French: about 70% with no colours shown, 90% under French colours, 15 points less
 * for a timid master, nothing under British colours (docs/references/merchant-masters.md). He takes her
 * for French while it is above one half. The god view shows both.
 */
import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { belief, drawMaster, MASTER_KINDS } from "../../src/orders/merchant-master.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { showColours } from "../../src/orders/colours.ts";
import { ours, stepWorld } from "../../src/orders/world.ts";

describe("the merchant masters", () => {
  it("are drawn timid, ordinary or stubborn, about 3 : 5 : 2", () => {
    const rng = new Rng(7);
    const n: Record<string, number> = { timid: 0, ordinary: 0, stubborn: 0 };
    for (let i = 0; i < 2000; i++) n[drawMaster(rng).kind]!++;
    expect(MASTER_KINDS).toEqual(["timid", "ordinary", "stubborn"]);
    expect(n.timid! / 2000).toBeCloseTo(0.3, 1);
    expect(n.ordinary! / 2000).toBeCloseTo(0.5, 1);
    expect(n.stubborn! / 2000).toBeCloseTo(0.2, 1);
  });

  it("every merchant of the convoy has a master, the same for the same seed, and not all alike over seeds", () => {
    const kinds = (seed: number) => createFirstCommand(seed).convoy!.vessels.filter((x) => x.role === "merchant").map((x) => x.master!.kind);
    expect(kinds(1)).toEqual(kinds(1));
    expect(kinds(1)).toHaveLength(4);
    const all = new Set([1, 2, 3, 4, 5, 6].flatMap(kinds));
    expect(all.size).toBeGreaterThan(1);
  });

  it("believes her French by her colours: 90% under French colours, 70% with none, none under British; a timid master 15 points less", () => {
    const w = createFirstCommand(1);
    const us = ours(w);
    const m = { kind: "ordinary" as const, kept: 1 }, t = { kind: "timid" as const, kept: 1 };
    showColours(us, "french");
    expect(belief(w, m)).toBeCloseTo(0.9);
    expect(belief(w, t)).toBeCloseTo(0.75);
    showColours(us, "none");
    expect(belief(w, m)).toBeCloseTo(0.7);
    showColours(us, "own");
    expect(belief(w, m)).toBe(0);
  });

  it("the god view shows each master's character and how sure he is of her", () => {
    const w = createFirstCommand(1);
    showColours(ours(w), "french");
    const f = snapshot(w).ships.find((s) => s.id === "marie-jeanne")!;
    expect(f.convoy?.master).toMatch(/^(timid|ordinary|stubborn)$/);
    expect(f.convoy?.sure).toBeGreaterThan(0.5);
  });
});

describe("gathering at the gun-brig (MM2)", () => {
  /** The level with our sloop taken far out of sight, so nothing alarms the convoy and nothing draws a merchant to her. */
  const alone = (seed: number) => {
    const w = createFirstCommand(seed);
    ours(w).ship.x -= 30 * 1852;
    return w;
  };
  const sail = (w: ReturnType<typeof createFirstCommand>, minutes: number) => { for (let i = 0; i < minutes * 120; i++) stepWorld(w); };
  const merchants = (w: ReturnType<typeof createFirstCommand>) => w.convoy!.vessels.filter((x) => x.role === "merchant");

  it("at his first look, every master with nothing to fear makes for the gun-brig, each to his own place in the line astern of her", () => {
    const w = alone(1);
    sail(w, 0.5);
    for (const cv of merchants(w)) {
      expect(cv.state, cv.id).toBe("gathering");
      const v = w.ships.find((x) => x.id === cv.id)!;
      expect(v.order?.spec, cv.id).toMatchObject({ kind: "keep-station", target: "vigilante" });
    }
    const places = merchants(w).map((cv) => (w.ships.find((x) => x.id === cv.id)!.order!.spec as { at: { range: number } }).at.range);
    expect(new Set(places).size).toBe(places.length);
  });

  it("within two hours every merchant lies within half a mile of the gun-brig", () => {
    for (const seed of [1, 2]) {
      const w = alone(seed);
      sail(w, 120);
      const brig = w.ships.find((x) => x.id === "vigilante")!.ship;
      for (const cv of merchants(w)) {
        const m = w.ships.find((x) => x.id === cv.id)!.ship;
        expect(Math.hypot(m.x - brig.x, m.y - brig.y), `seed ${seed}: ${cv.id}`).toBeLessThan(926);
      }
    }
  }, 120_000);
});
