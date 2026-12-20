/**
 * T107, parts 1 and 2 (the user, 2026-12-18): "switching to fire as a broadside is important, and being notified when
 * all guns are ready to fire is vital". Fire by broadsides is a standing order: each side holds until every working
 * gun of it is loaded and run out, then fires together when they bear, at the moment in the roll; then again when
 * reloaded. "Fire as they bear" switches back. The first lieutenant says when a held broadside is ready, once each
 * time; the auto-pause stops for it only when aggressive.
 */
import { describe, expect, it } from "vitest";
import { fireAsTheyBear, fireByBroadside, setGunTarget } from "../../src/orders/firing.ts";
import { runOut } from "../../src/orders/guns.ts";
import { beatToQuarters, clearingTime } from "../../src/orders/quarters.ts";
import { addVessel, isRoutine, ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { describeEvent } from "../../src/present/text.ts";
import { carryOutDeck } from "../../src/cli/deck.ts";
import { gunOrdersWords } from "../../src/present/gun-answers.ts";
import { interrupts } from "../../src/time/controller.ts";
import { F5_WEATHERLINESS, frigateAtSea } from "./support.ts";
import { billFor } from "../../src/crew/quarter-bill.ts";
import { CABLE } from "../../src/core/units.ts";

/** Our frigate lying heading east at quarters, her starboard guns run out, and a target 400 m south of her. */
function laidOn(): World {
  const w = frigateAtSea({ preset: "bare poles", windKn: 8, speedKn: 0, heading: 90 });
  addVessel(w, { id: "enemy", cls: APOLLO, name: "Furieuse", preset: "bare poles", heading: 90, speedKn: 0, x: 0, y: -400, weatherliness: F5_WEATHERLINESS });
  beatToQuarters(w);
  setGunTarget(w, "enemy");
  run(w, clearingTime(w, ours(w)) + 1);
  runOut(w, "starboard");
  return w;
}

function run(w: World, seconds: number): GameEvent[] {
  const out: GameEvent[] = [];
  for (const end = w.t + seconds; w.t < end - 1e-9;) out.push(...stepWorld(w));
  return out;
}
const volleys = (es: GameEvent[]) => es.filter((e) => e.type === "ShotsFired").map((e) => ({ t: e.t, guns: Number(e.data!.guns), broadside: e.data!.broadside }));
const starboardGuns = (w: World) => (ours(w).cls.armament ?? []).filter((g) => g.side === "starboard" && !ours(w).guns!.state[g.id]!.chase).length;

describe("fire by broadsides (T107, 1)", () => {
  it("the side holds till every gun is ready, fires together, and again when reloaded", () => {
    const w = laidOn();
    expect(fireByBroadside(w)).toMatchObject({ ok: true });
    const fired = volleys(run(w, 600));
    expect(fired.length).toBeGreaterThanOrEqual(2);
    for (const f of fired) {
      expect(f.broadside).toBe(true);
      expect(f.guns).toBeGreaterThanOrEqual(Math.ceil(starboardGuns(w) * 0.75));
    }
    // Between broadsides the whole side reloads: no gun fires alone.
    expect(fired[1]!.t - fired[0]!.t).toBeGreaterThan(30);
  });

  it("the order may name the vessel: 'fire by broadsides at the Furieuse' lays the guns on her (the agent's UAT, 2026-12-19)", () => {
    const w = frigateAtSea({ preset: "bare poles", windKn: 8, speedKn: 0, heading: 90 });
    addVessel(w, { id: "enemy", cls: APOLLO, name: "Furieuse", preset: "bare poles", heading: 90, speedKn: 0, x: 0, y: -400, weatherliness: F5_WEATHERLINESS });
    beatToQuarters(w);
    run(w, clearingTime(w, ours(w)) + 1);
    runOut(w, "starboard");
    const said = carryOutDeck(w, { kind: "fire", how: "by-broadside", target: "enemy" }).join(" ");
    expect(said).toMatch(/^First lieutenant: Fire by broadsides, aye aye, sir/);
    expect(ours(w).guns!.target).toBe("enemy");
    expect(ours(w).guns!.fire).toBe("by-broadside");
  });

  it("fire as they bear switches back: guns fire singly as they are ready", () => {
    const w = laidOn();
    fireByBroadside(w);
    run(w, 200);
    fireAsTheyBear(w);
    const fired = volleys(run(w, 300));
    expect(fired.some((f) => !f.broadside)).toBe(true);
    expect(ours(w).guns!.fire).toBe("as-they-bear");
  });

  it("the officers say how we are firing", () => {
    const w = laidOn();
    fireByBroadside(w);
    expect(gunOrdersWords(w)).toMatch(/^Laid on the Furieuse, firing by broadsides\./);
  });
});

describe("the broadside ready (T107, 2; T130, 2: said of the side that bears, when it waits on her)", () => {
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

  it("ready on the side she lies on, but not bearing yet: said once, and that it goes as she bears; aggressive auto-pause only", () => {
    const w = lying(-15, 3);
    fireByBroadside(w);
    const ready = run(w, 300).filter((e) => e.type === "BroadsideReady");
    expect(ready.map((e) => e.data?.side)).toEqual(["larboard"]);
    expect(describeEvent(ready[0]!, w)).toBe("First lieutenant: Larboard broadside ready, sir: it goes as soon as she bears.");
    expect(isRoutine(ready[0]!)).toBe(true);
    expect(interrupts(ready[0]!, 1, "normal")).toBe(false);
    expect(interrupts(ready[0]!, 1, "aggressive")).toBe(true);
  });

  it("never of the side away from her; a side that bears when it is ready fires, unannounced, and again when reloaded", () => {
    const w = lying(-90, 1);
    fireByBroadside(w);
    const es = run(w, 600);
    expect(es.filter((e) => e.type === "BroadsideReady")).toEqual([]);
    const fired = volleys(es);
    expect(fired.length).toBeGreaterThanOrEqual(2);
    expect(es.filter((e) => e.type === "ShotsFired").every((e) => e.data?.side === "larboard" && e.data?.broadside)).toBe(true);
  });

  it("not said firing as they bear", () => {
    const w = laidOn();
    fireAsTheyBear(w);
    expect(run(w, 400).filter((e) => e.type === "BroadsideReady")).toEqual([]);
  });
});

describe("the engaged side's broadsides kept up (T130, 1: the user's game, the larboard side never fired)", () => {
  /** Heading east, the larboard guns run out, the enemy a cable off on the larboard beam. */
  function abeam(): World {
    const w = frigateAtSea({ preset: "bare poles", windKn: 8, speedKn: 0, heading: 90 });
    addVessel(w, { id: "enemy", cls: APOLLO, name: "Furieuse", preset: "bare poles", heading: 90, speedKn: 0, x: 0, y: CABLE, weatherliness: F5_WEATHERLINESS });
    beatToQuarters(w);
    setGunTarget(w, "enemy");
    run(w, clearingTime(w, ours(w)) + 1);
    runOut(w, "larboard");
    return w;
  }

  it("a gun whose crew is gone does not hold the side's broadside: the rest fire together", () => {
    const w = abeam(), v = ours(w);
    fireAsTheyBear(w);
    expect(volleys(run(w, 30)).length).toBeGreaterThan(0);
    // Fired and reloading, one larboard gun loses most of its crew (killed, wounded, gone below).
    const gun = (v.cls.armament ?? []).find((g) => g.side === "larboard" && !v.guns!.state[g.id]!.chase && !v.guns!.state[g.id]!.loaded)!;
    expect(gun).toBeDefined();
    const crew = billFor(v.cls).crewOf[gun.id]!;
    (v.guns!.men ??= {})[crew] = 1;
    fireByBroadside(w);
    const es = run(w, 300);
    expect(volleys(es).some((f) => f.broadside)).toBe(true);
  });
});
