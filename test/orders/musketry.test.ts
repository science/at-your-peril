/** The marines' muskets between ships that are not yet fast (docs/design/boarding-while-fighting.md, B5): with --boarding only, within half a musket shot, once the great guns have spoken. */
import { describe, expect, it } from "vitest";
import { fireAsTheyBear, setGunTarget } from "../../src/orders/firing.ts";
import { ensureGuns, runOut } from "../../src/orders/guns.ts";
import { Rng } from "../../src/core/rng.ts";
import { hitAtRopes, hitShare, MUSKET_REACH, stepMusketry } from "../../src/orders/musketry.ts";
import { estimateWeatherliness } from "../../src/orders/orders.ts";
import { beatToQuarters, clearingTime } from "../../src/orders/quarters.ts";
import { menOut } from "../../src/orders/rulings.ts";
import { addVessel, createWorld, ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";

const B = ALBATROSS.hull.beam, lie = estimateWeatherliness(ALBATROSS, ALBATROSS.sailLadder[0]!, 12);
/** Two brigs held side by side for so long (s), so far apart (m), with no powder to the great guns; ours told to fire or not. */
function lying(gap: number, seconds: number, o: { boarding?: boolean; fire?: boolean; seed?: number } = {}): { w: World; said: GameEvent[]; hers: number } {
  const w = createWorld({ cls: ALBATROSS, name: "Pelican", preset: "topsails", heading: 20, speedKn: 0, wind: { from: 300, kn: 12 }, seed: o.seed ?? 1, weatherliness: lie });
  const v = addVessel(w, { id: "hermine", cls: ALBATROSS, name: "Hermine", preset: "topsails", heading: 20, speedKn: 0, x: 0, y: 0, weatherliness: lie });
  v.nation = "french"; w.officers.enabled = false; w.damage = "real";
  if (o.boarding !== false) w.boarding = true;
  beatToQuarters(w); setGunTarget(w, "hermine");
  const said: GameEvent[] = [];
  for (let t = 0, from = Math.ceil(2 * clearingTime(w, ours(w))) - 90; t < 2 * seconds; t++) {
    const me = ours(w).ship, h = (me.heading * Math.PI) / 180;
    v.ship.heading = me.heading; v.ship.x = me.x + (B + gap) * Math.cos(h); v.ship.y = me.y - (B + gap) * Math.sin(h);
    // The word given, with the guns out on the side away from her: none bears, and what falls is the muskets' doing.
    if (t === from + 100) runOut(w, "larboard");
    if (t === from + 101 && o.fire !== false) expect(fireAsTheyBear(w).ok).toBe(true);
    said.push(...stepWorld(w));
  }
  return { w, said, hers: Object.values(v.rulings?.out ?? {}).reduce((n, x) => n + x, 0) };
}

describe("musketry between ships", () => {
  it("puts back men who stand up at a rope or an axe ten seconds for each of them it hits, and one hit in four is among them", () => {
    const { w } = lying(20, 1), v = w.ships[1]!;
    w.holds = { list: [], work: [{ by: v.id, other: ours(w).id, what: "cut", next: 100, at: [] }], next: 1, met: {}, phase: {} };
    const dice = new Rng(5); for (let i = 0; i < 400; i++) hitAtRopes(w, v, dice);
    const back = w.holds.work[0]!.next - 100;
    expect(back % 10).toBe(0); expect(back).toBeGreaterThan(700); expect(back).toBeLessThan(1300);
    hitAtRopes(w, ours(w), dice); expect(w.holds.work[0]!.next - 100).toBe(back);
  });

  it("hits three in the hundred at ten metres, half that at pistol shot, and next to nothing at half a musket shot", () => {
    expect(hitShare(5)).toBe(0.03); expect(hitShare(10)).toBe(0.03); expect(hitShare(45)).toBeCloseTo(0.015); expect(hitShare(MUSKET_REACH)).toBeCloseTo(0.005); expect(hitShare(MUSKET_REACH + 1)).toBe(0);
  });

  it("puts down a man in two minutes at pistol shot, on the open deck, and says once that they have opened", () => {
    const runs = Array.from({ length: 6 }, (_, i) => lying(45, 1000, { seed: i + 1 })), mean = runs.reduce((n, r) => n + r.hers, 0) / runs.length;
    expect(mean).toBeGreaterThan(2); expect(mean).toBeLessThan(8);
    const opened = runs[0]!.said.filter((e) => e.type === "MarinesOpen");
    expect(opened).toHaveLength(1);
    expect(describeEvent(opened[0]!, runs[0]!.w)).toMatch(/marines have opened on her/i);
    const v = runs[0]!.w.ships[1]!; expect((v.rulings!.killed ?? 0) + (v.rulings!.wounded ?? 0)).toBe(runs[0]!.hers);
  });

  it("is answered: another ship's marines fire on ours as ours do on her, a man in two minutes at pistol shot, once her guns have spoken", () => {
    const ours0 = (fired: boolean) => [1, 2, 3, 4, 5, 6].map((seed) => {
      const { w } = lying(45, 60, { seed }), me = ours(w), v = w.ships[1]!;
      beatToQuarters(w, v); v.quarters!.readyAt = w.t;
      if (fired) for (let t = 0; t < 2000; t++) { w.t += 0.5; ensureGuns(v).lastFired = w.t; stepMusketry(w, 0.5); }
      return menOut(me);
    }).reduce((n, x) => n + x, 0) / 6;
    expect(ours0(false)).toBe(0); const minutes = (1000 / 60) / ours0(true); expect(minutes).toBeGreaterThan(1.3); expect(minutes).toBeLessThan(3);
  });

  it("is silent till the captain has given the word to fire, beyond half a musket shot, and without --boarding", () => {
    expect(lying(45, 600, { fire: false }).hers).toBe(0);
    expect(lying(120, 600).hers).toBe(0);
    expect(lying(45, 600, { boarding: false }).hers).toBe(0);
  });
});
