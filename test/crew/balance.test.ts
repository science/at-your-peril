/**
 * Keeping a damaged ship balanced (docs/design/balance-and-spares.md, B2): the master's steps come from
 * where her sails stand, and on every class, damage case and point of sail they hold her on courses she
 * holds as she is, and on some she cannot.
 */
import { describe, expect, it } from "vitest";
import { createBalance, damageAloft, nextStep, stepBalance } from "../../src/crew/balance.ts";
import { createSailHandling } from "../../src/crew/sail-handling.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { LUGGER } from "../../src/ship/classes/lugger.ts";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";
import { createShip } from "../../src/ship/ship.ts";
import type { ShipClass } from "../../src/ship/types.ts";
import { damageCases, measureDamaged, outOfAction } from "../../src/trials/damaged.ts";
import { knots } from "../../src/core/units.ts";

/** Every step he would take on one side, in order, from a ship under this plan. */
function ladder(cls: ShipClass, preset: string, side: "fore" | "aft"): string[] {
  const ship = createShip(cls, { name: "t", preset });
  const out: string[] = [];
  for (let step = nextStep(cls, ship, side); step; step = nextStep(cls, ship, side)) {
    out.push(step.kind === "reef" ? `${step.sail}~${step.reef}` : step.sail);
    const s = ship.sails[step.sail]!;
    if (step.kind === "reef") s.reef = step.reef!;
    else s.stage = "furled";
  }
  return out;
}

describe("the steps, from where the sails stand", () => {
  it("the brig: head sails from the outermost, then her fore royal and topgallant; never a course or topsail", () => {
    expect(ladder(ALBATROSS, "all plain sail", "fore")).toEqual(["flying-jib", "jib", "fore-topmast-staysail", "fore-royal", "fore-topgallant"]);
  });

  it("the brig with weather helm: her boom mainsail reefed band by band, then handed; nothing of her main mast's square sails", () => {
    expect(ladder(ALBATROSS, "all plain sail", "aft")).toEqual(["spanker~1", "spanker~2", "spanker~3", "spanker"]);
  });

  it("the frigate with weather helm: the spanker, the mizzen staysail, then her mizzen sails from the top", () => {
    const steps = ladder(APOLLO, "all plain sail", "aft");
    expect(steps[0]).toMatch(/^spanker/);
    expect(steps.filter((id) => !id.startsWith("spanker"))).toEqual(["mizzen-staysail", "mizzen-topgallant", "mizzen-topsail"]);
  });

  it("the lugger: never her fore or main lug, which are her drive", () => {
    const fore = ladder(LUGGER, "plain sail", "fore"), aft = ladder(LUGGER, "plain sail", "aft");
    expect([...fore, ...aft].some((id) => id === "fore-lug" || id === "main-lug")).toBe(false);
    expect(fore[0]).toBe("jib");
    expect(aft[0]).toMatch(/^mizzen-lug/);
  });

  it("a sail split counts as gone: the next sail on that side is the step", () => {
    const ship = createShip(ALBATROSS, { name: "t", preset: "all plain sail" });
    outOfAction(ship, ["flying-jib"]);
    expect(nextStep(ALBATROSS, ship, "fore")?.sail).toBe("jib");
  });

  it("damage aloft is the sails split or carried away and the spars lost; a sound ship has none", () => {
    const ship = createShip(ALBATROSS, { name: "t", preset: "all plain sail" });
    expect(damageAloft(ship)).toBe("");
    outOfAction(ship, ["jib"]);
    expect(damageAloft(ship)).toBe("jib");
  });
});

describe("when he acts", () => {
  const brig = () => {
    const ship = createShip(ALBATROSS, { name: "t", preset: "all plain sail", speed: knots(4) });
    return { ship, sails: createSailHandling(), state: createBalance(), env: { wind: { dir: 62, speed: knots(9) }, waveHeight: 0.5, current: { east: 0, north: 0 } } };
  };

  it("a sound ship carrying much helm is left as her plan has her", () => {
    const b = brig();
    b.ship.rudder = 20;
    for (let t = 0; t < 300; t += 0.5) expect(stepBalance(b.state, { ...b, cls: ALBATROSS, dt: 0.5, t, steady: true })).toBeNull();
  });

  it("damaged, with lee helm held a minute, he hauls down the flying jib", () => {
    const b = brig();
    outOfAction(b.ship, ["spanker"]);
    b.ship.rudder = 20; // lee helm with the wind to starboard: the rudder turning her toward it
    let took = null;
    for (let t = 0; t < 120 && !took; t += 0.5) took = stepBalance(b.state, { ...b, cls: ALBATROSS, dt: 0.5, t, steady: true });
    expect(took?.sail).toBe("flying-jib");
    expect(b.sails.plan?.["flying-jib"]?.stage).toBe("furled");
  });

  it("with the helm hard over he acts within seconds", () => {
    const b = brig();
    outOfAction(b.ship, ["jib", "flying-jib", "fore-topmast-staysail"]);
    b.ship.rudder = -33; // weather helm, hard over: she is flying up
    let took = null, at = 0;
    for (let t = 0; t < 60 && !took; t += 0.5) { took = stepBalance(b.state, { ...b, cls: ALBATROSS, dt: 0.5, t, steady: true }); at = t; }
    expect(took).toMatchObject({ kind: "brail", sail: "spanker" });
    expect(at).toBeLessThan(10);
  });

  it("brailed up hard over, then paying off with lee helm: the sail is set again close-reefed, not whole, and he judges on", () => {
    const b = brig();
    outOfAction(b.ship, ["jib", "flying-jib", "fore-topmast-staysail"]);
    b.ship.rudder = -33;
    let took = null, t = 0;
    for (; t < 60 && !took; t += 0.5) took = stepBalance(b.state, { ...b, cls: ALBATROSS, dt: 0.5, t, steady: true });
    expect(took).toMatchObject({ kind: "brail", sail: "spanker" });
    b.ship.sails.spanker!.stage = "gear"; b.sails.plan = null; // the hands have brailed it up
    b.ship.rudder = 22; // brailed, she pays off
    for (const end = t + 300; t < end; t += 0.5) stepBalance(b.state, { ...b, cls: ALBATROSS, dt: 0.5, t, steady: true });
    const bands = ALBATROSS.sails.find((s) => s.id === "spanker")!.reefFactors.length - 1;
    expect((b.sails as { plan: Record<string, unknown> | null }).plan?.spanker).toEqual({ stage: "set", reef: bands });
    expect(b.state.taken.at(-1)).toMatchObject({ kind: "reef", sail: "spanker", reef: bands });
  });

  it("asked first (the captain's sails), the step is left pending and nothing is done", () => {
    const b = brig();
    outOfAction(b.ship, ["spanker"]);
    b.ship.rudder = 20;
    for (let t = 0; t < 120; t += 0.5) expect(stepBalance(b.state, { ...b, cls: ALBATROSS, dt: 0.5, t, steady: true, ask: true })).toBeNull();
    expect(b.state.pending?.sail).toBe("flying-jib");
    expect(b.sails.plan).toBeNull();
  });

  it("when the damage changes, what he took in is set again", () => {
    const b = brig();
    outOfAction(b.ship, ["spanker"]);
    b.ship.rudder = 20;
    for (let t = 0; t < 120; t += 0.5) stepBalance(b.state, { ...b, cls: ALBATROSS, dt: 0.5, t, steady: true });
    b.ship.sails["flying-jib"]!.stage = "furled";
    b.sails.plan = null;
    b.sails.lanes = {};
    b.ship.sails.spanker = { ...b.ship.sails.spanker!, split: false, stage: "set" }; // a new boom mainsail bent and set
    stepBalance(b.state, { ...b, cls: ALBATROSS, dt: 0.5, t: 200, steady: true });
    expect(b.state.taken).toEqual([]);
    expect(b.sails.plan!["flying-jib"]!.stage).toBe("set");
  });
});

describe("the Pelican's day: her courses and boom mainsail split, force 3", () => {
  const PELICAN = ["fore-course", "main-course", "spanker"];
  it("as she is she cannot hold 55 degrees; balanced she holds it with little helm", () => {
    const as = measureDamaged(ALBATROSS, { preset: "all plain sail", out: PELICAN, twa: 55, windKn: 9 });
    const bal = measureDamaged(ALBATROSS, { preset: "all plain sail", out: PELICAN, twa: 55, windKn: 9, balance: true });
    expect(as.held).toBe(false);
    expect(bal.held).toBe(true);
    expect(Math.abs(bal.leeHelm)).toBeLessThan(15);
    expect(bal.balanced.slice(0, 2)).toEqual(["flying jib", "jib"]);
  });
});

/**
 * The matrix: every class but the boats, every damage case, a moderate and a fresh breeze, on the wind
 * to the wind on the quarter. A course held as she is is held balanced; her helm is no worse; and her
 * VMG (on the wind) or speed is at least seven tenths of what it is as she is. (The engine charges
 * nothing for helm carried, so a ship held on her course with her helm nearly hard over can make more
 * ground than balanced: decisions.md, 2026-12-11.)
 */
describe("on every class and point of sail", () => {
  const plans: Record<number, (cls: ShipClass) => string> = {
    9: (cls) => ("plain sail" in cls.presets ? "plain sail" : Object.keys(cls.presets)[1]!),
    19: (cls) => ("reefed topsails" in cls.presets ? "reefed topsails" : "reefed lugs" in cls.presets ? "reefed lugs" : "plain sail"),
  };
  for (const cls of SHIP_CLASSES.filter((c) => !c.boat)) {
    it(cls.name, () => {
      const failures: string[] = [];
      let rescued = 0;
      for (const windKn of [9, 19]) for (const c of damageCases(cls)) for (const twa of [62, 75, 100]) {
        const preset = plans[windKn]!(cls);
        const as = measureDamaged(cls, { preset, out: c.out, twa, windKn });
        const bal = measureDamaged(cls, { preset, out: c.out, twa, windKn, balance: true });
        const at = `${windKn} kn, ${c.name}, ${twa}°`;
        if (as.held && !bal.held) failures.push(`${at}: held as she is, not balanced`);
        if (!as.held && bal.held) rescued++;
        if (as.held && bal.held && Math.abs(bal.leeHelm) > Math.abs(as.leeHelm) + 3) failures.push(`${at}: helm ${bal.leeHelm.toFixed(0)} against ${as.leeHelm.toFixed(0)}`);
        const fig = (r: typeof as) => (twa < 65 ? r.vmgKn : r.speedKn);
        if (as.held && bal.held && fig(bal) < 0.7 * fig(as)) failures.push(`${at}: ${fig(bal).toFixed(2)} kn against ${fig(as).toFixed(2)}`);
      }
      expect(failures).toEqual([]);
      if (cls.sails.some((s) => s.kind === "square")) expect(rescued).toBeGreaterThan(0);
    });
  }
});
