/**
 * Prototypes of quicker trials for the sail tables, measured against the trials the tables are made by now
 * (docs/review/performance-survey.md). It changes nothing in the game and writes no table: it prints what each way
 * costs and how far its answers lie from the present table's and from a long trial's.
 *
 *   npx tsx scripts/sail-table-proto.ts cells <class> [--forces 1,2,5] [--truth]
 *   npx tsx scripts/sail-table-proto.ts ladders <class> [--forces 4,6] [--every 6] [--plans "topsails,all sail"]
 *
 * `cells`: every cell of the table of plans (or the forces named) measured four ways. "As now" is the table's own
 * trial (five minutes from six knots; in forces 1 and 2 two hours from half a knot). "Warm" starts each cell from the
 * settled ship of the point of sail before it and sails in true time until her speed stops changing. "Fast-forward"
 * starts as the table does, and while she settles multiplies each step's change of her speed through the water
 * (ahead and sideways) by a factor it raises while the change keeps its sign and halves when the sign turns; the place
 * where the change is nothing is the same place, reached in fewer steps. "Both" is fast-forward from the neighbour's
 * settled ship. `--truth` adds a four-hour trial of each cell, to say which answers are the settled ones.
 *
 * `ladders`: for a sample of cells (every `--every`th point of sail, with the points beside it), every state of the
 * sails measured as now and by fast-forward, the ladders picked from each, and what the states' data says about
 * pruning: how long the trials run, how many states are thrown away, and whether spilling more ever speeds her.
 */
import { norm180 } from "../src/core/angles.ts";
import { Rng } from "../src/core/rng.ts";
import { knots, toKnots } from "../src/core/units.ts";
import { createHelm, steer } from "../src/crew/helmsman.ts";
import type { SpillTrim } from "../src/crew/speed-keeper.ts";
import { stepShip } from "../src/sailing/step.ts";
import { SHIP_CLASSES } from "../src/ship/classes/index.ts";
import { createShip } from "../src/ship/ship.ts";
import { TRIM_GROUPS, type ShipClass, type ShipState } from "../src/ship/types.ts";
import { TABLE_FORCES, TABLE_TWAS, measurePlan, trialFor, wantsLadder } from "../src/trials/sail-table.ts";
import { measureSteady } from "../src/trials/sea-trials.ts";
import { MOST_HELM, LEAST_KN, encodeLadder, measureSpilled, pickLadder, spillCombos, type Spilled } from "../src/trials/spill.ts";
import { BEAUFORT, probableWaveHeight } from "../src/weather/beaufort.ts";

const DT = 0.5;
const envFor = (twa: number, windKn: number) => ({ wind: { dir: twa, speed: knots(windKn) }, waveHeight: probableWaveHeight(windKn), current: { east: 0, north: 0 } });

// ---- The table of plans: one cell, her head held ----

interface Cell { kn: number; stress: number; steps: number; ship?: ShipState; fellBack?: boolean }

/** Her speed is said to have stopped changing when a step changes it by less than this (m/s), ahead and sideways, ten steps running. */
const STILL = 1e-6;
/**
 * The most the fast-forward multiplies a step's change by, and the most steps it may take to come still. A cell not
 * still by then (her braces hunting, or her speed swinging about nothing) is measured by the table's own trial
 * instead, and the steps of both are counted against the quick way.
 */
const MOST_FACTOR = 64, MOST_STEPS = 600;
/** Once still, her speed and strain are read over this many steps in true time. */
const READ_STEPS = 40;

/** A cell by settling until still, then reading: in true time (`factor` 1) or fast-forward, from the table's start or from `from`. */
function settledCell(cls: ShipClass, preset: string, twa: number, windKn: number, o: { fast: boolean; from?: ShipState }): Cell {
  const ship = o.from ? structuredClone(o.from) : createShip(cls, { name: "trial", preset, speed: knots(trialFor(windKn).initialKn ?? 6) });
  const env = envFor(twa, windKn), rng = new Rng(1);
  let steps = 0, factor = o.fast ? 4 : 1, lastDu = 0, lastDv = 0, still = 0;
  const step = () => {
    const tel = stepShip(ship, cls, env, DT, rng);
    ship.heading = 0; ship.r = 0; ship.seaYawAmp = 0;
    steps++;
    return tel;
  };
  for (let round = 0; round < 4; round++) {
    for (still = 0; steps < MOST_STEPS && still < 10;) {
      const u0 = ship.u, v0 = ship.v;
      step();
      const du = ship.u - u0, dv = ship.v - v0;
      if (Math.abs(du) < STILL && Math.abs(dv) < STILL) { still++; continue; }
      still = 0;
      if (!o.fast) continue;
      if (du * lastDu < 0 || dv * lastDv < 0) factor = Math.max(1, factor / 2);
      else if (steps % 8 === 0) factor = Math.min(MOST_FACTOR, factor * 1.5);
      ship.u = u0 + factor * du; ship.v = v0 + factor * dv;
      lastDu = du; lastDv = dv;
    }
    // Read in true time; if she drifted while read, settle again.
    const before = ship.u;
    let kn = 0, stress = 0;
    for (let i = 0; i < READ_STEPS; i++) {
      const tel = step();
      kn += tel.speedKn;
      for (const s of Object.values(tel.sectionStress)) stress = Math.max(stress, s);
    }
    if (still >= 10 && Math.abs(toKnots(ship.u - before)) < 0.001) return { kn: kn / READ_STEPS, stress, steps, ship };
    if (steps >= MOST_STEPS) break;
    factor = 1;
  }
  // Not still: the table's own trial, from its own start. The ship handed on is the one that would not settle.
  const [kn, stress] = measurePlan(cls, preset, twa, windKn);
  return { kn, stress, steps: steps + trialFor(windKn).seconds / DT, fellBack: true };
}

function cells(cls: ShipClass, forces: number[], truth: boolean): void {
  const presets = Object.keys(cls.presets);
  const ways = ["as now", "warm", "fast-forward", "both"] as const;
  const cost = Object.fromEntries(ways.map((w) => [w, { steps: 0, ms: 0, fellBack: 0, fellBackLight: 0 }])) as Record<(typeof ways)[number], { steps: number; ms: number; fellBack: number; fellBackLight: number }>;
  let light = false;
  const rows: { where: string; force: number; kn: Record<string, number>; stress: Record<string, number>; truth?: number }[] = [];
  const timed = <T,>(way: (typeof ways)[number], f: () => T & { steps: number; fellBack?: boolean }): T => {
    const t0 = performance.now();
    const r = f();
    cost[way].ms += performance.now() - t0; cost[way].steps += r.steps;
    if (r.fellBack) { cost[way].fellBack++; if (light) cost[way].fellBackLight++; }
    return r;
  };
  for (const force of forces) {
    const windKn = BEAUFORT[force]!.maxKn;
    light = force <= 2;
    for (const preset of presets) {
      let warmFrom: ShipState | undefined, bothFrom: ShipState | undefined;
      for (const twa of TABLE_TWAS) {
        const now = timed("as now", () => { const [kn, stress] = measurePlan(cls, preset, twa, windKn); return { kn, stress, steps: trialFor(windKn).seconds / DT }; });
        const warm = timed("warm", () => settledCell(cls, preset, twa, windKn, { fast: false, ...(warmFrom ? { from: warmFrom } : {}) }));
        const fast = timed("fast-forward", () => settledCell(cls, preset, twa, windKn, { fast: true }));
        const both = timed("both", () => settledCell(cls, preset, twa, windKn, { fast: true, ...(bothFrom ? { from: bothFrom } : {}) }));
        warmFrom = warm.ship; bothFrom = both.ship;
        const row = { where: `force ${force}, wind at ${twa.toFixed(1)}, ${preset}`, force, kn: { "as now": now.kn, warm: warm.kn, "fast-forward": fast.kn, both: both.kn }, stress: { "as now": now.stress, warm: warm.stress, "fast-forward": fast.stress, both: both.stress } } as (typeof rows)[number];
        if (truth) row.truth = measureSteady(cls, { preset, twa, windKn, seconds: 14_400, ...(trialFor(windKn).initialKn === undefined ? {} : { initialKn: trialFor(windKn).initialKn! }) }).speedKn;
        rows.push(row);
      }
    }
  }
  console.log(`${cls.id}: ${rows.length} cells, forces ${forces.join(", ")}`);
  for (const w of ways) console.log(`  ${w}: ${cost[w].steps} steps (${(cost[w].steps / rows.length).toFixed(0)} a cell), ${(cost[w].ms / 1000).toFixed(1)} s; ${(cost["as now"].steps / cost[w].steps).toFixed(1)} times fewer steps than as now, ${(cost["as now"].ms / cost[w].ms).toFixed(1)} times quicker; ${cost[w].fellBack} cells would not come still and were measured as now (${cost[w].fellBackLight} of them in forces 1 and 2)`);
  const report = (title: string, pick: (typeof rows), against: (r: (typeof rows)[number]) => number | undefined) => {
    if (!pick.length) return;
    console.log(`  ${title} (${pick.length} cells):`);
    for (const w of ways) {
      const d = pick.map((r) => ({ r, d: Math.abs(r.kn[w]! - (against(r) ?? NaN)) })).filter((x) => !Number.isNaN(x.d)).sort((a, b) => b.d - a.d);
      const mean = d.reduce((s, x) => s + x.d, 0) / Math.max(1, d.length);
      const over = (kn: number) => d.filter((x) => x.d > kn).length;
      console.log(`    ${w}: largest ${(d[0]?.d ?? 0).toFixed(3)} kn, mean ${mean.toFixed(4)} kn, ${over(0.005)} over 0.005 kn, ${over(0.05)} over 0.05 kn, ${over(0.25)} over 0.25 kn${d[0] && d[0].d > 0.05 ? ` (worst: ${d[0].r.where}: ${d[0].r.kn[w]!.toFixed(3)} against ${against(d[0].r)!.toFixed(3)})` : ""}`);
    }
  };
  const lightRows = rows.filter((r) => r.force <= 2), rest = rows.filter((r) => r.force > 2);
  report("against the table's own trial, forces 1 and 2", lightRows, (r) => r.kn["as now"]);
  report("against the table's own trial, force 3 and above", rest, (r) => r.kn["as now"]);
  if (truth) {
    report("against a four-hour trial, forces 1 and 2", lightRows, (r) => r.truth);
    report("against a four-hour trial, force 3 and above", rest, (r) => r.truth);
  }
  // Whether she can carry the plan (a spar past its rating) decides which cells get ladders: count the cells where a way disagrees with as now.
  for (const w of ways.slice(1)) {
    const flips = rows.filter((r) => (r.stress[w]! <= 1) !== (r.stress["as now"]! <= 1)).length;
    const worst = Math.max(...rows.map((r) => Math.abs(r.stress[w]! - r.stress["as now"]!)));
    console.log(`  strain, ${w} against as now: largest difference ${worst.toFixed(3)}; ${flips} cells change between carried and not carried`);
  }
}

// ---- The ladders: one state of the sails, steered ----

interface State extends Spilled { seconds: number }
const BLOCK = 60, LEAST_SECONDS = 240, MOST_SECONDS = 900, SETTLED_KN = 0.03, OFF_COURSE = 5;

/** As `measureSpilled` (src/trials/spill.ts), line for line, with the simulated seconds counted. */
function stateAsNow(cls: ShipClass, trial: { preset: string; twa: number; windKn: number; trim: SpillTrim; initialKn: number }): State {
  const env = envFor(trial.twa, trial.windKn);
  const ship = createShip(cls, { name: "trial", preset: trial.preset, heading: 0, speed: knots(trial.initialKn) });
  for (const g of TRIM_GROUPS) ship.trim[g].mode = trial.trim[g] ?? "auto";
  const helm = createHelm({ kind: "course", heading: 0 });
  const rng = new Rng(1);
  let last = NaN, speed = 0, rudder = 0, off = 0, seconds = 0;
  for (let t = 0; t < MOST_SECONDS; t += BLOCK) {
    let n = 0, sp = 0, rud = 0, err = 0;
    for (let s = 0; s < BLOCK; s += DT) {
      steer(helm, ship, env, DT, rng);
      stepShip(ship, cls, env, DT, rng);
      n++; sp += toKnots(ship.u); rud += ship.rudder; err += Math.abs(norm180(ship.heading));
    }
    seconds += BLOCK;
    speed = sp / n; rudder = rud / n; off = err / n;
    if (t + BLOCK >= LEAST_SECONDS && Math.abs(speed - last) < SETTLED_KN) break;
    last = speed;
  }
  const offCourse = off > OFF_COURSE || Math.abs(norm180(ship.heading)) > OFF_COURSE;
  return { trim: { ...trial.trim }, speedKn: speed, helm: rudder, ...(offCourse ? { offCourse: true } : {}), seconds };
}

/**
 * The same state by fast-forward: ten-second blocks in which she is steered in true time, and after each her change of
 * speed over the block is multiplied (the factor raised while the change keeps its sign, halved when it turns); when
 * the factor is back to one, or the change is small twice running, one minute is read in true time, and a second if
 * the two halves of the first differ by more than the table's 0.03 kn.
 */
function stateFast(cls: ShipClass, trial: { preset: string; twa: number; windKn: number; trim: SpillTrim; initialKn: number }): State {
  const env = envFor(trial.twa, trial.windKn);
  const ship = createShip(cls, { name: "trial", preset: trial.preset, heading: 0, speed: knots(trial.initialKn) });
  for (const g of TRIM_GROUPS) ship.trim[g].mode = trial.trim[g] ?? "auto";
  const helm = createHelm({ kind: "course", heading: 0 });
  const rng = new Rng(1);
  let seconds = 0;
  const sail = (s: number) => {
    let n = 0, sp = 0, rud = 0, err = 0;
    for (let t = 0; t < s; t += DT) {
      steer(helm, ship, env, DT, rng);
      stepShip(ship, cls, env, DT, rng);
      n++; sp += toKnots(ship.u); rud += ship.rudder; err += Math.abs(norm180(ship.heading));
    }
    seconds += s;
    return { speed: sp / n, rudder: rud / n, off: err / n };
  };
  let factor = 4, lastDu = 0, small = 0, turns = 0;
  for (let b = 0; b < 60 && small < 2 && turns < 3; b++) {
    const u0 = ship.u, v0 = ship.v;
    sail(10);
    const du = ship.u - u0, dv = ship.v - v0;
    small = Math.abs(toKnots(du)) < 0.01 ? small + 1 : 0;
    if (du * lastDu < 0) { factor = Math.max(1, factor / 2); turns++; } else factor = Math.min(16, factor * 1.5);
    ship.u += (factor - 1) * du; ship.v += (factor - 1) * dv;
    lastDu = du;
  }
  let a = sail(30), b = sail(30);
  for (let i = 0; i < 10 && Math.abs(a.speed - b.speed) >= SETTLED_KN; i++) { a = b; b = sail(30); }
  const speed = (a.speed + b.speed) / 2, rudder = (a.rudder + b.rudder) / 2, off = (a.off + b.off) / 2;
  const offCourse = off > OFF_COURSE || Math.abs(norm180(ship.heading)) > OFF_COURSE;
  return { trim: { ...trial.trim }, speedKn: speed, helm: rudder, ...(offCourse ? { offCourse: true } : {}), seconds };
}

const usable = (s: Spilled) => !s.offCourse && Math.abs(s.helm) <= MOST_HELM && s.speedKn >= LEAST_KN;
const key = (t: SpillTrim) => TRIM_GROUPS.map((g) => (t[g] === "luff" ? "l" : t[g] === "aback" ? "b" : "a")).join("");

function ladders(cls: ShipClass, forces: number[], every: number, plans: string[] | null): void {
  const presets = Object.keys(cls.presets).filter((p) => (!plans || plans.includes(p)) && spillCombos(cls, p).length > 1);
  let checked = false;
  const cost = { now: { ms: 0, seconds: 0, states: 0 }, fast: { ms: 0, seconds: 0, states: 0 } };
  const lengths = new Map<number, number>();
  let rejected = 0, sameUse = 0, both = 0, worstKn = 0, sumKn = 0, worstHelm = 0, sumHelm = 0;
  let cellsPicked = 0, sameLadder = 0, sameSteps = 0;
  let pairs = 0, faster = 0, fasterBy = 0, under = 0, underSupers = 0, underSupersUsable = 0;
  for (const force of forces) {
    const windKn = BEAUFORT[force]!.maxKn;
    for (const preset of presets) for (let a = 1; a < TABLE_TWAS.length - 1; a += every) {
      const lists = { now: [] as State[][], fast: [] as State[][] };
      let carried = true;
      for (const b of [a, a - 1, a + 1]) {
        const twa = TABLE_TWAS[b]!;
        const [fullKn, stress] = measurePlan(cls, preset, twa, windKn);
        if (!wantsLadder(cls, preset, stress)) { if (b === a) carried = false; continue; }
        const initialKn = Math.max(1, 0.75 * fullKn);
        const combos = spillCombos(cls, preset);
        let t0 = performance.now();
        const now = combos.map((trim) => stateAsNow(cls, { preset, twa, windKn, trim, initialKn }));
        cost.now.ms += performance.now() - t0;
        t0 = performance.now();
        const fast = combos.map((trim) => stateFast(cls, { preset, twa, windKn, trim, initialKn }));
        cost.fast.ms += performance.now() - t0;
        if (!checked) {
          // The copy here must be the table's own trial: the first cell's states are measured by both and compared.
          const real = combos.map((trim) => measureSpilled(cls, { preset, twa, windKn, trim, initialKn }));
          if (JSON.stringify(real) !== JSON.stringify(now.map(({ seconds: _, ...s }) => s))) throw new Error("stateAsNow no longer matches measureSpilled");
          checked = true;
        }
        lists.now.push(now); lists.fast.push(fast);
        now.forEach((s, i) => {
          const f = fast[i]!;
          cost.now.seconds += s.seconds; cost.now.states++; cost.fast.seconds += f.seconds; cost.fast.states++;
          lengths.set(s.seconds, (lengths.get(s.seconds) ?? 0) + 1);
          if (!usable(s)) rejected++;
          if (usable(s) === usable(f)) sameUse++;
          if (usable(s) && usable(f)) {
            both++;
            const dk = Math.abs(s.speedKn - f.speedKn), dh = Math.abs(s.helm - f.helm);
            worstKn = Math.max(worstKn, dk); sumKn += dk; worstHelm = Math.max(worstHelm, dh); sumHelm += dh;
          }
        });
        // Pruning: does spilling one more group ever speed her, and would "under a knot, so every state with more spilled is too" be safe?
        const by = new Map(now.map((s) => [key(s.trim), s]));
        for (const s of now) for (const g of TRIM_GROUPS) {
          if (s.trim[g]) continue;
          for (const m of ["luff", "aback"] as const) {
            const more = by.get(key({ ...s.trim, [g]: m }));
            if (!more || s.offCourse || more.offCourse) continue;
            pairs++;
            if (more.speedKn > s.speedKn + 0.05) { faster++; fasterBy = Math.max(fasterBy, more.speedKn - s.speedKn); }
          }
        }
        for (const s of now) {
          if (s.offCourse || s.speedKn >= LEAST_KN) continue;
          under++;
        }
        const slow = now.filter((s) => !s.offCourse && s.speedKn < LEAST_KN);
        for (const s of now) {
          const sup = slow.some((x) => x !== s && TRIM_GROUPS.every((g) => !x.trim[g] || s.trim[g] === x.trim[g] || (x.trim[g] === "luff" && s.trim[g] === "aback")));
          if (sup) { underSupers++; if (usable(s)) underSupersUsable++; }
        }
      }
      if (!carried || !lists.now.length) continue;
      cellsPicked++;
      const strip = (l: State[]) => l.map(({ seconds: _, ...s }) => s as Spilled);
      const ln = encodeLadder(pickLadder(strip(lists.now[0]!), lists.now.slice(1).map(strip)));
      const lf = encodeLadder(pickLadder(strip(lists.fast[0]!), lists.fast.slice(1).map(strip)));
      if (ln === lf) sameLadder++;
      if (ln.split(" ").map((w) => w.slice(0, 6)).join(" ") === lf.split(" ").map((w) => w.slice(0, 6)).join(" ")) sameSteps++;
    }
  }
  const n = cost.now.states;
  console.log(`${cls.id}: ${n} states of the sails in ${cellsPicked} ladders with the cells beside them, forces ${forces.join(", ")}`);
  console.log(`  as now: ${(cost.now.seconds / n).toFixed(0)} simulated seconds a state, ${(cost.now.ms / n).toFixed(1)} ms a state`);
  console.log(`    how long the trials ran: ${[...lengths.entries()].sort((x, y) => x[0] - y[0]).map(([s, c]) => `${s} s ${Math.round(100 * c / n)}%`).join(", ")}`);
  console.log(`  fast-forward: ${(cost.fast.seconds / n).toFixed(0)} simulated seconds a state, ${(cost.fast.ms / n).toFixed(1)} ms a state: ${(cost.now.ms / cost.fast.ms).toFixed(1)} times quicker`);
  console.log(`  states no ladder can use (off her course, over ${MOST_HELM} degrees of helm, or under ${LEAST_KN} kn): ${Math.round(100 * rejected / n)}%`);
  console.log(`  fast-forward agrees with as now on which states are usable for ${(100 * sameUse / n).toFixed(1)}% of states; of the ${both} usable by both, the speeds differ by ${(sumKn / Math.max(1, both)).toFixed(3)} kn on average (largest ${worstKn.toFixed(2)}), the helm by ${(sumHelm / Math.max(1, both)).toFixed(2)} degrees (largest ${worstHelm.toFixed(1)})`);
  console.log(`  ladders: ${sameLadder} of ${cellsPicked} identical; ${sameSteps} of ${cellsPicked} spill the same sails in the same order`);
  console.log(`  pruning: of ${pairs} pairs of states that differ by one more group spilled, the one with more spilled is faster by over 0.05 kn in ${faster} (${(100 * faster / Math.max(1, pairs)).toFixed(1)}%), by ${fasterBy.toFixed(2)} kn at most`);
  console.log(`  pruning: ${under} states are under ${LEAST_KN} kn; ${underSupers} states have all that one of those spills and more (${Math.round(100 * underSupers / n)}% of all), and ${underSupersUsable} of them are usable all the same`);
}

const args = process.argv.slice(2);
const opt = (name: string): string | undefined => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const cls = SHIP_CLASSES.find((c) => c.id === args[1]);
if (!cls || !["cells", "ladders"].includes(args[0] ?? "")) throw new Error(`usage: npx tsx scripts/sail-table-proto.ts cells|ladders <class> ...   (classes: ${SHIP_CLASSES.map((c) => c.id).join(", ")})`);
const forces = (opt("--forces") ?? (args[0] === "cells" ? TABLE_FORCES.join(",") : "4,6")).split(",").map(Number);
if (args[0] === "cells") cells(cls, forces, args.includes("--truth"));
else ladders(cls, forces, Number(opt("--every") ?? 6), opt("--plans")?.split(",") ?? null);
