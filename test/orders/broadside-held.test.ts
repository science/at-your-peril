/**
 * T130, 3 (the user's UAT, 2026-12-19: "load for a broadside but hold on captain's orders"): the guns loaded and run
 * out, held for the captain's word. The first lieutenant says when the side she lies on is ready, and when it bears;
 * "fire" (or "fire a broadside") fires it, and the guns load and hold again. "Fire as they bear" or "fire by
 * broadsides" ends it.
 */
import { describe, expect, it } from "vitest";
import { setGunTarget } from "../../src/orders/firing.ts";
import { runOut } from "../../src/orders/guns.ts";
import { beatToQuarters, clearingTime } from "../../src/orders/quarters.ts";
import { addVessel, ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { describeEvent } from "../../src/present/text.ts";
import { carryOutDeck } from "../../src/cli/deck.ts";
import { gunOrdersWords } from "../../src/present/gun-answers.ts";
import { decidesNow } from "../../src/orders/stops.ts";
import { CABLE } from "../../src/core/units.ts";
import { F5_WEATHERLINESS, frigateAtSea } from "./support.ts";

/** Heading east, both sides run out, the enemy `cables` off at `off` degrees off our bow (negative: to larboard). */
function lying(off: number, cables: number): World {
  const w = frigateAtSea({ preset: "bare poles", windKn: 8, speedKn: 0, heading: 90 });
  const r = ((90 + off) * Math.PI) / 180;
  addVessel(w, { id: "enemy", cls: APOLLO, name: "Furieuse", preset: "bare poles", heading: 90, speedKn: 0, x: Math.sin(r) * cables * CABLE, y: Math.cos(r) * cables * CABLE, weatherliness: F5_WEATHERLINESS });
  beatToQuarters(w);
  setGunTarget(w, "enemy");
  run(w, clearingTime(w, ours(w)) + 1);
  runOut(w, "larboard");
  runOut(w, "starboard");
  return w;
}
function run(w: World, seconds: number): GameEvent[] {
  const out: GameEvent[] = [];
  for (const end = w.t + seconds; w.t < end - 1e-9;) out.push(...stepWorld(w));
  return out;
}
const fired = (es: GameEvent[]) => es.filter((e) => e.type === "ShotsFired");
const told = (w: World, es: GameEvent[], type: string) => es.filter((e) => e.type === type).map((e) => describeEvent(e, w));

describe("a broadside held for the captain's word (T130, 3)", () => {
  it("stand by: loaded and run out, nothing fires; he says when the side she lies on is ready and when it bears", () => {
    const w = lying(-90, 1);
    expect(carryOutDeck(w, { kind: "fire", how: "held" }).join(" ")).toBe(
      "First lieutenant: Stand by to fire, aye aye, sir: the guns loaded and run out, and held for your word.",
    );
    expect(ours(w).guns!.fire).toBe("held");
    const es = run(w, 300);
    expect(fired(es)).toEqual([]);
    expect(told(w, es, "BroadsideReady")).toEqual(["First lieutenant: Larboard guns ready, sir: on your word."]);
    const bears = es.filter((e) => e.type === "BroadsideBears");
    expect(bears.map((e) => describeEvent(e, w))).toEqual(["First lieutenant: Larboard guns bear, sir!"]);
    // The moment is the captain's to take: it stops the clock.
    expect(decidesNow(bears[0]!)).toBe(true);
    expect(gunOrdersWords(w)).toMatch(/^Laid on the Furieuse, held for your word\./);
  });

  it("not ready said of the side away from her; ready, not bearing yet, said without the bearing", () => {
    const w = lying(-15, 3);
    carryOutDeck(w, { kind: "fire", how: "held" });
    const es = run(w, 300);
    expect(told(w, es, "BroadsideReady")).toEqual(["First lieutenant: Larboard guns ready, sir: on your word."]);
    expect(es.filter((e) => e.type === "BroadsideBears")).toEqual([]);
  });

  it("'fire a broadside' fires it; the guns load and hold again, and he says so again", () => {
    const w = lying(-90, 1);
    carryOutDeck(w, { kind: "fire", how: "held" });
    run(w, 300);
    expect(carryOutDeck(w, { kind: "fire", how: "broadside" }).join(" ")).toMatch(/Fire a broadside, aye aye, sir!/);
    const es = run(w, 300);
    expect(fired(es).length).toBe(1);
    expect(fired(es)[0]!.data?.broadside).toBe(true);
    expect(ours(w).guns!.fire).toBe("held");
    expect(told(w, es, "BroadsideReady")).toEqual(["First lieutenant: Larboard guns ready, sir: on your word."]);
  });

  it("fire as they bear, or by broadsides, ends it", () => {
    const w = lying(-90, 1);
    carryOutDeck(w, { kind: "fire", how: "held" });
    run(w, 200);
    carryOutDeck(w, { kind: "fire", how: "by-broadside" });
    expect(ours(w).guns!.fire).toBe("by-broadside");
    expect(fired(run(w, 60)).length).toBeGreaterThan(0);
  });
});
