/**
 * The enemy's nerve (the-ships-company-plan.md, K4): with nerve on, a French captain reads his people's nerve as well
 * as his tallies. The men gone below with their groups, but for each group's core, are lost to him as surely as men
 * struck down: they count with the men he has been told are down, and if they tip him past his resolve he strikes. His
 * temperament moves how many: an eager captain holds on with more of them below.
 */
import { describe, expect, it } from "vitest";
import { CORE, NERVE_KINDS, type NerveStateName } from "../../src/crew/company.ts";
import { billFor } from "../../src/crew/quarter-bill.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { BEATEN_MEN, rulingsOf, stepRulings } from "../../src/orders/rulings.ts";
import { RESOLVE, menBelow, strikesWhy } from "../../src/orders/strike.ts";
import type { Vessel, World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";

const ship = (w: World, id: string) => w.ships.find((v) => v.id === id)!;

/** Her groups at quarters, the first `share` of her men (by the bill's order) in `state`, the rest holding. */
function nerveOf(w: World, v: Vessel, share: number, state: NerveStateName): void {
  const groups = billFor(v.cls).groups.filter((g) => NERVE_KINDS.includes(g.kind));
  const all = groups.reduce((n, g) => n + g.men, 0);
  let gone = 0;
  v.nerve = { groups: {}, shocks: [] };
  for (const g of groups) {
    const s = gone + g.men <= share * all + 1e-9 ? state : "holding";
    if (s !== "holding") gone += g.men;
    v.nerve.groups[g.id] = { nerve: s === "holding" ? 1 : 0, state: s, since: w.t };
  }
}

function realWithNerve(): World {
  const w = createFirstCommand(1);
  w.damage = "real";
  w.nerve = true;
  return w;
}

/** The least share of her people gone below (in steps of a twentieth) at which she strikes; Infinity if none. */
function strikesAt(w: World, v: Vessel, state: NerveStateName = "broken"): number {
  for (let i = 0; i <= 20; i++) { nerveOf(w, v, i / 20, state); if (strikesWhy(w, v)) return i / 20; }
  return Infinity;
}

describe("striking when her people have gone below (K4)", () => {
  it("men gone below are counted but for each group's core, and only with nerve on", () => {
    const w = realWithNerve(), brig = ship(w, "vigilante");
    const gun = billFor(brig.cls).groups.find((g) => g.kind === "gun-crew")!;
    nerveOf(w, brig, 0, "holding");
    expect(menBelow(w, brig)).toBe(0);
    brig.nerve!.groups[gun.id]!.state = "breaking";
    expect(menBelow(w, brig)).toBeCloseTo(gun.men * (1 - CORE), 6);
    brig.nerve!.groups[gun.id]!.state = "flagging";
    expect(menBelow(w, brig)).toBe(0);
    brig.nerve!.groups[gun.id]!.state = "broken";
    delete w.nerve;
    expect(menBelow(w, brig)).toBe(0);
  });

  it("a group going below tips him past his resolve, with the men he is told are down", () => {
    const w = realWithNerve(), brig = ship(w, "vigilante"), r = rulingsOf(brig);
    const most = BEATEN_MEN * RESOLVE.eager * brig.cls.complement;
    (r.told ??= []).push({ t: w.t, items: [{ what: "men", by: "first-lieutenant", after: 0, men: Math.floor(most) - 1 }] });
    nerveOf(w, brig, 0, "holding");
    expect(strikesWhy(w, brig)).toBeNull();
    nerveOf(w, brig, 0.2, "broken");
    expect(strikesWhy(w, brig)).toBe("nerve");
    delete w.nerve;
    expect(strikesWhy(w, brig)).toBeNull();
  });

  it("with no man down, most of her people below make her strike; an eager captain holds on with more of them below", () => {
    const w = realWithNerve(), brig = ship(w, "vigilante"), lugger = ship(w, "furet");
    rulingsOf(brig);
    rulingsOf(lugger);
    const careful = strikesAt(w, lugger), eager = strikesAt(w, brig);
    expect(careful).toBeGreaterThan(0.3);
    expect(careful).toBeLessThan(0.7);
    expect(eager).toBeLessThan(1);
    // The brig's careful twin, to compare by temperament alone.
    const w2 = realWithNerve(), twin = ship(w2, "vigilante");
    rulingsOf(twin);
    Object.assign(twin.officer!, { temperament: "careful" });
    expect(strikesAt(w2, twin)).toBeLessThan(eager);
  });

  it("breaking counts as gone below, as broken does", () => {
    const w = realWithNerve(), lugger = ship(w, "furet");
    rulingsOf(lugger);
    expect(strikesAt(w, lugger, "breaking")).toBe(strikesAt(w, lugger, "broken"));
  });

  it("she strikes, and it is told as any strike is", () => {
    const w = realWithNerve(), brig = ship(w, "vigilante");
    rulingsOf(brig);
    nerveOf(w, brig, 1, "broken");
    const said: string[] = [];
    for (let i = 0; i < 4; i++) { w.t += 0.5; for (const e of stepRulings(w, []).ours) { const t = describeEvent(e, w); if (t) said.push(t); } }
    expect(rulingsOf(brig).beaten?.why).toBe("nerve");
    expect(said.some((l) => l.includes("Vigilante has struck her colours, sir!"))).toBe(true);
  });
});
