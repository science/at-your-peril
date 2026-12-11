/**
 * Real damage, step 6 (real-damage.md, "Striking by decision"): with no umpire, a French captain strikes from
 * what he has been told of his own harm, moved by his resolve (his temperament, his consort struck). The
 * umpires' thresholds are the starting points. Disabled, by water or unmanageable, he strikes whatever his
 * resolve. Our ship never strikes by rule.
 */
import { describe, expect, it } from "vitest";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { rulingsOf, stepRulings, BEATEN_MEN } from "../../src/orders/rulings.ts";
import { ALONE, RESOLVE, resolveOf, strikesWhy } from "../../src/orders/strike.ts";
import { tonsPerFoot, DISABLED_FEET, DRY_FEET } from "../../src/orders/water.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";

const ship = (w: World, id: string) => w.ships.find((v) => v.id === id)!;
/** Told aboard her: `men` men down, in one report. */
function told(w: World, id: string, men: number): void {
  const r = rulingsOf(ship(w, id));
  (r.told ??= []).push({ t: w.t, items: [{ what: "men", by: "first-lieutenant", after: 0, men }] });
}
function run(w: World, s: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < s * 2; i++) { w.t += 0.5; for (const e of stepRulings(w, []).ours) { const t = describeEvent(e, w); if (t) out.push(t); } }
  return out;
}

describe("striking by decision", () => {
  it("his resolve: the gun-brig's eager captain holds on longer than the lugger's careful one, and less once his consort has struck", () => {
    const w = createFirstCommand(1);
    expect(resolveOf(w, ship(w, "vigilante"))).toBe(RESOLVE.eager);
    expect(resolveOf(w, ship(w, "furet"))).toBe(RESOLVE.careful);
    rulingsOf(ship(w, "furet")).beaten = { t: 0, why: "men" };
    expect(resolveOf(w, ship(w, "vigilante"))).toBeCloseTo(RESOLVE.eager * ALONE);
  });

  it("men struck that he has not been told of do not make him strike; told, past his resolve, he strikes", () => {
    const w = createFirstCommand(1), brig = ship(w, "vigilante"), r = rulingsOf(brig);
    const third = Math.ceil(BEATEN_MEN * brig.cls.complement);
    r.out = { guns: third }; // the truth: a third of her men down, which the umpire would rule beaten
    expect(strikesWhy(w, brig)).toBeNull();
    run(w, 2);
    expect(r.beaten).toBeUndefined(); // nobody rules on the truth
    told(w, "vigilante", third);
    expect(strikesWhy(w, brig)).toBeNull(); // eager: a third is not enough for him
    told(w, "vigilante", Math.ceil(0.1 * brig.cls.complement));
    expect(strikesWhy(w, brig)).toBe("men");
    expect(run(w, 2).some((l) => l.includes("Vigilante has struck her colours, sir! Cease firing!"))).toBe(true);
  });

  it("disabled by the water in her, he strikes whatever his resolve", () => {
    const w = createFirstCommand(1), brig = ship(w, "vigilante");
    rulingsOf(brig);
    brig.ship.water = (DISABLED_FEET - DRY_FEET + 0.1) * tonsPerFoot(brig.cls) * 1000;
    expect(strikesWhy(w, brig)).toBe("water");
  });

  it("our ship never strikes by rule", () => {
    const w = createFirstCommand(1), us = ours(w), r = rulingsOf(us);
    r.out = { guns: us.cls.complement };
    (r.told ??= []).push({ t: 0, items: [{ what: "men", by: "first-lieutenant", after: 0, men: us.cls.complement }] });
    run(w, 2);
    expect(r.beaten).toBeUndefined();
  });
});
