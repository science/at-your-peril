/**
 * Calibrate a ship class's hull and rig coefficients so that steady sea trials match the targets.
 * Nelder–Mead over log-parameters. Run with:  npx tsx src/trials/calibrate.ts [class] [iterations]
 * (the class is `apollo` unless named: any class in `CALIBRATIONS`). Then copy the printed values into the class
 * file (e.g. src/ship/classes/apollo.ts).
 */
import * as Maths from "../core/maths.ts";
import type { ShipClass } from "../ship/types.ts";
import { ALBATROSS } from "../ship/classes/albatross.ts";
import { LUGGER } from "../ship/classes/lugger.ts";
import { CHASSE_MAREE } from "../ship/classes/chasse-maree.ts";
import { wettedSurface } from "../ship/hull.ts";
import { BRIG_CORVETTE } from "../ship/classes/brig-corvette.ts";
import { GUN_BRIG } from "../ship/classes/gun-brig.ts";
import { APOLLO } from "../ship/classes/apollo.ts";
import { CUTTER } from "../ship/classes/cutter.ts";
import { THAMES } from "../ship/classes/thames.ts";
import { measureSteady, type SteadyResult } from "./sea-trials.ts";
import { ALBATROSS_TARGETS, CHASSE_MAREE_TARGETS, BRIG_CORVETTE_TARGETS, GUN_BRIG_TARGETS, CUTTER_TARGETS, FRIGATE_TARGETS, LUGGER_TARGETS, THAMES_TARGETS, type Target } from "./targets.ts";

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

export function evaluate(cls: ShipClass, targets: readonly Target[] = FRIGATE_TARGETS, startKn = CALIBRATION_START_KN): Evaluation {
  const cache = new Map<string, SteadyResult>();
  const rows = targets.map((target) => {
    const key = `${target.preset}|${target.windKn}|${target.twa}|${target.waveHeight ?? ""}`;
    let r = cache.get(key);
    if (!r) {
      r = measureSteady(cls, {
        preset: target.preset, twa: target.twa, windKn: target.windKn, seconds: 900, initialKn: startKn,
        ...(target.waveHeight === undefined ? {} : { waveHeight: target.waveHeight }),
      });
      cache.set(key, r);
    }
    return { target, measured: r[target.metric] };
  });
  const score = rows.reduce((s, { target, measured }) => s + ((measured - target.value) / target.tolerance) ** 2, 0);
  return { score, rows };
}

/**
 * A class's sea trials (docs/design/the-first-command.md, S3): her targets, the figures fitted with
 * their bounds, the speed each trial starts from, and the wind and sail plan her polar is drawn for
 * (`npm run trials -- <class>`). Every class in `SHIP_CLASSES` has one (test/trials/shipyard.test.ts).
 */
export interface CalibrationSpec {
  cls: ShipClass;
  targets: readonly Target[];
  params: Param[];
  startKn: number;
  polar: { windKn: number; preset: string };
}

/**
 * The cutter's fitted figures. Her seaway coefficient starts from the frigate's by the scaling
 * rule (sea/effects.ts) and is then fitted like the rest: her targets are measured in smooth
 * water and in the seas of forces 3, 4 and 5, which tells the sea's resistance from the hull's.
 */
export const CUTTER_PARAMS: Param[] = [
  { name: "rig.efficiency", min: 0.3, max: 1.8, get: (c) => c.rig.efficiency, set: (c, v) => ({ ...c, rig: { ...c.rig, efficiency: v } }) },
  { name: "rig.windageArea", min: 0.5, max: 8, get: (c) => c.rig.windageArea, set: (c, v) => ({ ...c, rig: { ...c.rig, windageArea: v } }) },
  hullParam("resistanceCoeff", 30, 400),
  hullParam("waveCoeff", 1, 3000),
  hullParam("lateralCoeff", 250, 30_000),
  hullParam("inducedDrag", 0.05, 4),
  hullParam("gm", 0.75, 0.95),
  hullParam("seawayCoeff", 3, 150),
  hullParam("crossflowCoeff", 500, 40_000),
];

/**
 * A brig-sloop's fitted figures: the frigate's, with bounds for a hull a third the size. Her windage
 * and her resistance can go lower than a frigate's floor, and her stability may be that of a tender
 * vessel (a metacentric height under a metre).
 */
export const SLOOP_PARAMS: Param[] = [
  // No rig.efficiency: her square sails are the frigate's cloth and cut, so she keeps the frigate's 1.5.
  { name: "rig.windageArea", min: 15, max: 300, get: (c) => c.rig.windageArea, set: (c, v) => ({ ...c, rig: { ...c.rig, windageArea: v } }) },
  hullParam("resistanceCoeff", 300, 4000),
  hullParam("waveCoeff", 1, 600),
  hullParam("lateralCoeff", 5_000, 300_000),
  hullParam("inducedDrag", 0.05, 4),
  hullParam("gm", 0.5, 2),
  hullParam("seawayCoeff", 20, 2000),
  hullParam("crossflowCoeff", 5_000, 300_000),
];

/**
 * Hull friction per square metre of wetted surface (`resistanceCoeff` over `wettedSurface`): the two
 * frigates, fitted to the 1828 report, came to 4.35 and 4.40. Skin friction is the water on her bottom,
 * the same for every ship of the period, and it governs her speed in a light air, where she makes no
 * waves to speak of. Every class fitted since is held within a tenth of it (`withFriction`), so that her
 * light-air speed follows from her sail and her hull, not from what a fit to stronger winds left over.
 */
export const FRICTION_PER_M2 = 4.4;

/** `params` with the hull's friction bounded to within a tenth of `FRICTION_PER_M2` on her wetted surface. */
export function withFriction(params: Param[], cls: ShipClass): Param[] {
  const wetted = wettedSurface(cls.hull);
  return params.map((p) => (p.name === "hull.resistanceCoeff" ? hullParam("resistanceCoeff", FRICTION_PER_M2 * 0.92 * wetted, FRICTION_PER_M2 * 1.08 * wetted) : p));
}

/**
 * A decked lug-rigged vessel's fitted figures (the lugger, the chasse-marée): bounds between the
 * cutter's and the brig-sloop's, for hulls of 60 to 120 tonnes.
 */
export const LUG_PARAMS: Param[] = [
  CUTTER_PARAMS[0]!,
  { name: "rig.windageArea", min: 3, max: 60, get: (c) => c.rig.windageArea, set: (c, v) => ({ ...c, rig: { ...c.rig, windageArea: v } }) },
  hullParam("resistanceCoeff", 50, 1500),
  hullParam("waveCoeff", 1, 1000),
  hullParam("lateralCoeff", 5_000, 150_000), // at 2,000 the chasse-marée had a quarter of the cutter's grip per m² and carried 10° of lee helm
  hullParam("inducedDrag", 0.05, 4),
  hullParam("gm", 0.5, 1.5),
  hullParam("seawayCoeff", 10, 600),
  hullParam("crossflowCoeff", 2_000, 150_000),
];

export const CALIBRATIONS: Record<string, CalibrationSpec> = {
  apollo: { cls: APOLLO, targets: FRIGATE_TARGETS, params: PARAMS, startKn: CALIBRATION_START_KN, polar: { windKn: 19, preset: "plain sail" } },
  cutter: { cls: CUTTER, targets: CUTTER_TARGETS, params: CUTTER_PARAMS, startKn: 3, polar: { windKn: 13.5, preset: "both lugs" } },
  thames: { cls: THAMES, targets: THAMES_TARGETS, params: PARAMS, startKn: CALIBRATION_START_KN, polar: { windKn: 19, preset: "plain sail" } },
  // Toward the Cruizer's trial (T97, 2026-12-18): her resistance, grip, seaway, crossflow, stability and windage held
  // at the 2026-12-09 fit that mission 2 was tuned on (free, the grip fell by a quarter and the seaway by half, the
  // crossflow to its floor); her rig's efficiency free to 1.8 in their place.
  albatross: {
    cls: ALBATROSS, targets: ALBATROSS_TARGETS, startKn: 5, polar: { windKn: 19, preset: "plain sail" },
    params: [
      ...SLOOP_PARAMS.filter((p) => !["hull.resistanceCoeff", "hull.crossflowCoeff", "rig.windageArea", "hull.lateralCoeff", "hull.seawayCoeff", "hull.gm"].includes(p.name)),
      { name: "rig.efficiency", min: 1.5, max: 1.8, get: (c) => c.rig.efficiency, set: (c, v) => ({ ...c, rig: { ...c.rig, efficiency: v } }) },
    ],
  },
  // Her induced drag no less than the brig-sloop's: her hull is shallower. Left free it fell to its floor and she
  // outpointed the sloop in light airs.
  "gun-brig": { cls: GUN_BRIG, targets: GUN_BRIG_TARGETS, params: withFriction(SLOOP_PARAMS, GUN_BRIG).map((p) => (p.name === "hull.inducedDrag" ? hullParam("inducedDrag", ALBATROSS.hull.inducedDrag, 4) : p)), startKn: 4.5, polar: { windKn: 19, preset: "plain sail" } },
  // Her stability alone: the rest is the brig-sloop's by her dimensions (the class file says why).
  "brig-corvette": { cls: BRIG_CORVETTE, targets: BRIG_CORVETTE_TARGETS, params: [hullParam("gm", 0.5, 2)], startKn: 5, polar: { windKn: 19, preset: "plain sail" } },
  // Her grip held at a fine keel's (T141 part 2): fitted, it is what the fit trades first for her heel.
  lugger: { cls: LUGGER, targets: LUGGER_TARGETS, params: withFriction(LUG_PARAMS, LUGGER).filter((p) => p.name !== "hull.lateralCoeff"), startKn: 5, polar: { windKn: 13.5, preset: "plain sail" } },
  "chasse-maree": { cls: CHASSE_MAREE, targets: CHASSE_MAREE_TARGETS, params: withFriction(LUG_PARAMS, CHASSE_MAREE), startKn: 4, polar: { windKn: 13.5, preset: "plain sail" } },
};

function applyVector(spec: CalibrationSpec, base: ShipClass, x: number[]): ShipClass {
  return spec.params.reduce((c, p, i) => p.set(c, Math.min(p.max, Math.max(p.min, Maths.exp(x[i]!)))), base);
}

export function calibrate(base: ShipClass, iterations = 250, log = (s: string) => console.log(s), spec: CalibrationSpec = CALIBRATIONS.apollo!): ShipClass {
  const PARAMS = spec.params;
  const f = (x: number[]) => evaluate(applyVector(spec, base, x), spec.targets, spec.startKn).score;
  const n = PARAMS.length;
  const x0 = PARAMS.map((p) => Maths.log(p.get(base)));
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
  return applyVector(spec, base, simplex[bestIdx]!);
}

export function report(cls: ShipClass, spec: CalibrationSpec = CALIBRATIONS[cls.id] ?? CALIBRATIONS.apollo!): string {
  const ev = evaluate(cls, spec.targets, spec.startKn);
  const lines = ev.rows.map(({ target, measured }) =>
    `${target.label.padEnd(64)} target ${target.value.toFixed(1).padStart(5)} ± ${target.tolerance}  measured ${measured.toFixed(2).padStart(6)}  ${Math.abs(measured - target.value) <= target.tolerance ? "ok" : "MISS"}`);
  return [...lines, `score ${ev.score.toFixed(3)}`, ...spec.params.map((p) => `${p.name} = ${+p.get(cls).toPrecision(4)}`)].join("\n");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const spec = CALIBRATIONS[args[0] ?? ""] ? CALIBRATIONS[args.shift()!]! : CALIBRATIONS.apollo!;
  console.log(`${spec.cls.name}\nBefore:\n` + report(spec.cls, spec));
  const tuned = calibrate(spec.cls, Number(args[0] ?? 250), undefined, spec);
  console.log("\nAfter:\n" + report(tuned, spec));
}
