/**
 * The speed keeper (docs/design/keeping-station.md, K3): the master holds a speed by spilling and
 * backing sails, quickly, and by shortening or making sail, slowly, never more than he judges she
 * can carry and never shivering canvas that would split.
 */
import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { KNOT, knots, toKnots } from "../../src/core/units.ts";
import type { CrewEvent } from "../../src/crew/events.ts";
import { createCrew, stepCrew } from "../../src/crew/master.ts";
import { createKeeper, keepSpeed, type KeepLimits, type SpeedKeeper } from "../../src/crew/speed-keeper.ts";
import { stepShip, type Env, type Telemetry } from "../../src/sailing/step.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { createShip, presetSet } from "../../src/ship/ship.ts";
import type { ShipState } from "../../src/ship/types.ts";

const DT = 0.5;
const env = (kn: number): Env => ({ wind: { dir: 0, speed: knots(kn) }, waveHeight: 0, current: { east: 0, north: 0 } });

interface Run { ship: ShipState; keeper: SpeedKeeper; events: { t: number; e: CrewEvent }[]; speeds: number[]; tels: Telemetry[]; t: number }

/** A frigate heading east, the wind on her beam, under `preset`, settled; then the master told to keep `wantKn` for `seconds`. */
function keep(preset: string, wantKn: number | null, seconds: number, opts: { windKn?: number; limits?: Partial<KeepLimits> } = {}): Run {
  const windKn = opts.windKn ?? 14, e = env(windKn), rng = new Rng(1);
  const ship = createShip(APOLLO, { name: "Test", preset, heading: 90, speed: knots(5) });
  const crew = createCrew({ closeHauledTwa: 62, madeGoodTwa: 68 }, { kind: "course", heading: 90 });
  const keeper = createKeeper();
  const limits: KeepLimits = { ceiling: "all plain sail", floor: "close-reefed topsails", windKn, topKn: windKn * 1.1, ...opts.limits };
  const run: Run = { ship, keeper, events: [], speeds: [], tels: [], t: 0 };
  const step = (keeping: boolean) => {
    if (keeping && wantKn !== null) for (const x of keepSpeed(keeper, crew, ship, APOLLO, e, wantKn * KNOT, DT, limits)) run.events.push({ t: run.t, e: x });
    for (const x of stepCrew(crew, ship, e, DT, rng)) run.events.push({ t: run.t, e: x });
    const tel = stepShip(ship, APOLLO, e, DT, rng);
    run.t += DT;
    return tel;
  };
  for (let t = 0; t < 240; t += DT) step(false);
  for (let t = 0; t < seconds; t += DT) { const tel = step(true); run.speeds.push(toKnots(ship.u)); run.tels.push(tel); }
  return run;
}
const last = (r: Run, seconds: number) => r.speeds.slice(-seconds / DT);
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const free = (preset: string, windKn = 14) => mean(last(keep(preset, null, 120, { windKn }), 60));

describe("the master keeps a speed by spilling and backing sails", () => {
  it("a knot below what her sail gives: he spills, and holds it within a few tenths, the sail plan unchanged", () => {
    const want = free("topsails") - 1;
    const r = keep("topsails", want, 600);
    expect(Math.abs(mean(last(r, 120)) - want)).toBeLessThan(0.3);
    expect(presetSet(r.ship, APOLLO)).toBe("topsails");
    expect(Object.values(r.ship.trim).some((t) => t.mode === "luff" || t.mode === "aback")).toBe(true);
  });

  it("he does not hunt: once settled, her speed stays within half a knot either way", () => {
    const want = free("topsails") - 1;
    const r = keep("topsails", want, 900);
    const s = last(r, 300);
    expect(Math.max(...s) - want).toBeLessThan(0.5);
    expect(want - Math.min(...s)).toBeLessThan(0.5);
  });

  it("a few tenths off is the mizzen topsail's work, not the main's", () => {
    const want = free("topsails") - 0.3;
    const r = keep("topsails", want, 480);
    expect(r.ship.trim.main.mode).toBe("auto");
    expect(r.ship.trim.fore.mode).toBe("auto");
    expect(["luff", "aback"]).toContain(r.ship.trim.mizzen.mode);
  });

  it("the braces are manned before a yard comes round: nothing changes in the first seconds", () => {
    const want = free("topsails") - 1;
    const r = keep("topsails", want, 8);
    expect(Object.values(r.ship.trim).every((t) => t.mode === "auto")).toBe(true);
  });
});

describe("when spilling is not enough, he shortens or makes sail, in the hands' time", () => {
  it("well below what spilling gives: he takes in sail, after the spilling has been tried for a while", () => {
    const r = keep("topsails", 1, 1800); // every sail spilled, under topsails she makes about 1.7 knots
    const planned = r.events.find((x) => x.e.type === "SailPlanSet");
    expect(planned).toBeDefined();
    expect(planned!.t - 240).toBeGreaterThan(120); // not at once
    expect(presetSet(r.ship, APOLLO)).not.toBe("topsails");
    expect(Math.abs(mean(last(r, 120)) - 1)).toBeLessThan(0.5);
  });

  it("wanting more than her sail gives: he makes more sail, but no more than he judges she can carry", () => {
    const r = keep("close-reefed topsails", 9, 1800, { limits: { ceiling: "reefed topsails" } });
    expect(r.events.some((x) => x.e.type === "SailPlanSet")).toBe(true);
    const ladder = APOLLO.sailLadder;
    expect(ladder.indexOf(presetSet(r.ship, APOLLO)!)).toBeGreaterThanOrEqual(ladder.indexOf("reefed topsails"));
  });

  it("she cannot go as fast as wanted under what she can carry: he says so, once", () => {
    const r = keep("topsails", 12, 1800, { limits: { ceiling: "topsails" } });
    const said = r.events.filter((x) => x.e.type === "SpeedBeyond");
    expect(said.length).toBe(1);
    expect(said[0]!.e).toMatchObject({ why: "heels" });
  });

  it("slower than the least sail he will carry with every sail spilled: he says he will overrun", () => {
    const r = keep("close-reefed topsails", 0.3, 1800, { limits: { floor: "close-reefed topsails" } });
    expect(r.events.filter((x) => x.e.type === "SpeedBeyond").map((x) => x.e)).toEqual([{ type: "SpeedBeyond", why: "overrun" }]);
  });
});

describe("he never shivers canvas that would split", () => {
  it("in a near gale he holds a slower speed without shivering a topsail past its limit", () => {
    const want = free("close-reefed topsails", 31) - 1;
    const r = keep("close-reefed topsails", want, 900, { windKn: 31, limits: { topKn: 33 } });
    for (const tel of r.tels) for (const c of Object.values(tel.canvas)) if (c.flogging === "shivering") expect(c.ratio).toBeLessThan(1);
  });
});
