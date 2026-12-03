/**
 * Calibrate a ship class's hull and rig coefficients so that steady sea trials match the targets.
 * Nelder–Mead over log-parameters. Run with:  npx tsx src/trials/calibrate.ts
 * Then copy the printed values into the class file (e.g. src/ship/classes/apollo.ts).
 */
import type { ShipClass } from "../ship/types.ts";
import { APOLLO } from "../ship/classes/apollo.ts";
import { measureSteady, type SteadyResult } from "./sea-trials.ts";
import { FRIGATE_TARGETS, type Target } from "./targets.ts";

interface Param {
  name: string;
  get: (c: ShipClass) => number;
  set: (c: ShipClass, v: number) => ShipClass;
  min: number;
  max: number;
}

const hullParam = (key: "resistanceCoeff" | "waveCoeff" | "lateralCoeff" | "inducedDrag" | "gm" | "seawayCoeff" | "crossflowCoeff", min: number, max: number): Param => ({
  name: `hull.${key}`, min, max,
  get: (c) => c.hull[key],
  set: (c, v) => ({ ...c, hull: { ...c.hull, [key]: v } }),
});

export const PARAMS: Param[] = [
  { name: "rig.efficiency", min: 0.2, max: 1.5, get: (c) => c.rig.efficiency, set: (c, v) => ({ ...c, rig: { ...c.rig, efficiency: v } }) },
  { name: "rig.windageArea", min: 50, max: 700, get: (c) => c.rig.windageArea, set: (c, v) => ({ ...c, rig: { ...c.rig, windageArea: v } }) },
  hullParam("resistanceCoeff", 800, 8000),
  hullParam("waveCoeff", 1, 600),
  hullParam("lateralCoeff", 10_000, 600_000),
  hullParam("inducedDrag", 0.05, 4),
  hullParam("gm", 1.0, 3),
  hullParam("seawayCoeff", 20, 2000),
  hullParam("crossflowCoeff", 20_000, 600_000),
];

/**
 * Every trial starts from the same speed, with way on. Close-hauled in a gale a ship that has
 * lost her way can settle into a stalled state (hull lift stalled, sagging bodily to leeward);
 * real ships bore away to gather way. Calibration must fit the sailing state, not that one.
 */
export const CALIBRATION_START_KN = 6;

export interface Evaluation {
  score: number;
  rows: { target: Target; measured: number }[];
}

export function evaluate(cls: ShipClass, targets: readonly Target[] = FRIGATE_TARGETS): Evaluation {
  const cache = new Map<string, SteadyResult>();
  const rows = targets.map((target) => {
    const key = `${target.preset}|${target.windKn}|${target.twa}`;
    let r = cache.get(key);
    if (!r) {
      r = measureSteady(cls, { preset: target.preset, twa: target.twa, windKn: target.windKn, seconds: 900, initialKn: CALIBRATION_START_KN });
      cache.set(key, r);
    }
    return { target, measured: r[target.metric] };
  });
  const score = rows.reduce((s, { target, measured }) => s + ((measured - target.value) / target.tolerance) ** 2, 0);
  return { score, rows };
}

function applyVector(base: ShipClass, x: number[]): ShipClass {
  return PARAMS.reduce((c, p, i) => p.set(c, Math.min(p.max, Math.max(p.min, Math.exp(x[i]!)))), base);
}

export function calibrate(base: ShipClass, iterations = 250, log = (s: string) => console.log(s)): ShipClass {
  const f = (x: number[]) => evaluate(applyVector(base, x)).score;
  const n = PARAMS.length;
  const x0 = PARAMS.map((p) => Math.log(p.get(base)));
  let simplex = [x0, ...PARAMS.map((_, i) => x0.map((v, j) => (j === i ? v + 0.3 : v)))];
  let values = simplex.map(f);
  for (let it = 0; it < iterations; it++) {
    const order = values.map((v, i) => [v, i] as const).sort((a, b) => a[0] - b[0]).map(([, i]) => i);
    simplex = order.map((i) => simplex[i]!);
    values = order.map((i) => values[i]!);
    if (it % 10 === 0) log(`iter ${it} score ${values[0]!.toFixed(3)}`);
    if (values[n]! - values[0]! < 1e-4) break;
    const centroid = x0.map((_, j) => simplex.slice(0, n).reduce((s, p) => s + p[j]!, 0) / n);
    const worst = simplex[n]!;
    const along = (t: number) => centroid.map((c, j) => c + t * (worst[j]! - c));
    const xr = along(-1), fr = f(xr);
    if (fr < values[0]!) {
      const xe = along(-2), fe = f(xe);
      [simplex[n], values[n]] = fe < fr ? [xe, fe] : [xr, fr];
    } else if (fr < values[n - 1]!) {
      [simplex[n], values[n]] = [xr, fr];
    } else {
      const xc = along(0.5), fc = f(xc);
      if (fc < values[n]!) [simplex[n], values[n]] = [xc, fc];
      else {
        simplex = simplex.map((p, i) => (i === 0 ? p : p.map((v, j) => simplex[0]![j]! + 0.5 * (v - simplex[0]![j]!))));
        values = simplex.map((p, i) => (i === 0 ? values[0]! : f(p)));
      }
    }
  }
  const bestIdx = values.indexOf(Math.min(...values));
  return applyVector(base, simplex[bestIdx]!);
}

export function report(cls: ShipClass): string {
  const ev = evaluate(cls);
  const lines = ev.rows.map(({ target, measured }) =>
    `${target.label.padEnd(64)} target ${target.value.toFixed(1).padStart(5)} ± ${target.tolerance}  measured ${measured.toFixed(2).padStart(6)}  ${Math.abs(measured - target.value) <= target.tolerance ? "ok" : "MISS"}`);
  return [...lines, `score ${ev.score.toFixed(3)}`, ...PARAMS.map((p) => `${p.name} = ${+p.get(cls).toPrecision(4)}`)].join("\n");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log("Before:\n" + report(APOLLO));
  const tuned = calibrate(APOLLO, Number(process.argv[2] ?? 250));
  console.log("\nAfter:\n" + report(tuned));
}
