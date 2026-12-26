/**
 * The speed keeper's bench (docs/design/the-con.md, K0): how the master holds a speed of our own,
 * asked in steps, on one course in the game's own gusty wind. The measure to look at before and
 * after a change to the keeper (src/crew/speed-keeper.ts) or to his tables.
 *
 *   ./scripts/test.sh keeper                    courses 300 and 250 at seeds 1 to 4
 *   ./scripts/test.sh keeper 300 --seeds 1,2    the courses named, at those seeds
 *   ./scripts/test.sh keeper --turns            with an alteration of course of 25 degrees two minutes after each speed is asked
 *   ./scripts/test.sh keeper -v                 what was said, and her speed, trim and rudder every 15 s
 *   ./scripts/test.sh keeper --class albatross  another class, in a bare world with the hoy's wind (the-first-command.md, S6)
 *   ./scripts/test.sh keeper --wind 7           that wind (kn) instead, in the bare world
 *   ./scripts/test.sh keeper --speeds 1,1.4,0.8,1.2,0.6   these five speeds asked instead (light airs, where she
 *                                               cannot make the usual ones; keep the same speeds before and after)
 *
 * The brig in force 5 is `--class albatross --wind 16`, with courses 337 315 293 (the wind forward of the beam) and
 * 113 135 157 (abaft it): where T222's fault showed, her head going from her course on a set of whole sails spilled.
 *
 * She starts in the hoy scenario under topsails. Five speeds are asked five minutes apart: four
 * knots, five, three and a half, four and a half, three. For each it prints when she first came
 * within a quarter knot, how far she ran past it, how well she held it from two and a half minutes
 * on (root mean square, kn), how many times the trim changed (words to the braces), and the most
 * helm she carried while holding. The last line is the whole run. The same code gives the same
 * figures on every run. A speed asked above her best tabled plan on that course and in that wind is
 * said before the run: she cannot reach it, and its figures measure the asking, not the keeper.
 */
import { SCENARIOS } from "../src/cli/scenarios.ts";
import { createSession, execute, tick } from "../src/cli/session.ts";
import { toKnots } from "../src/core/units.ts";
import { estimateWeatherliness } from "../src/orders/orders.ts";
import { createWorld, ours, type World } from "../src/orders/world.ts";
import { SHIP_CLASSES } from "../src/ship/classes/index.ts";
import { WIND_FROM, WIND_KN } from "../src/exercise/trials.ts";
import { runTo } from "../src/time/controller.ts";
import { SAIL_TABLES } from "../src/trials/sail-tables/index.ts";
import { beaufortForce } from "../src/weather/beaufort.ts";

const STEPS: [number, string, number][] = [[300, "make four knots", 4], [600, "make five knots", 5], [900, "make three and a half knots", 3.5], [1200, "make four and a half knots", 4.5], [1500, "make three knots", 3]];
const END = 1800;

/** The five steps asking these speeds instead, at the same times. */
const stepsFor = (speeds: number[]): [number, string, number][] => speeds.map((kn, i) => [300 * (i + 1), `make ${kn} knots`, kn]);

/** Her best tabled plan's speed (kn) on this course in this wind, from the nearest cell of her table, and the plan. */
export function tabledBest(id: string, windKn: number, course: number): { kn: number; plan: string } | null {
  const t = SAIL_TABLES[id];
  if (!t) return null;
  const f = t.forces.indexOf(Math.max(t.forces[0]!, beaufortForce(windKn)));
  const twa = Math.abs(((course - WIND_FROM + 540) % 360) - 180);
  let a = 0;
  t.twas.forEach((x, i) => { if (Math.abs(x - twa) < Math.abs(t.twas[a]! - twa)) a = i; });
  let best = { kn: 0, plan: "" };
  t.presets.forEach((p, i) => { const kn = t.cells[f]![a]![i]![0]; if (kn > best.kn) best = { kn, plan: p }; });
  return best;
}

export interface KeeperTotals { steps: number; never: number; withinS: number; pastKn: number; rmsKn: number; changes: number; helm: number }

/** One course at one seed; prints each step and returns the sums. */
export function benchKeeper(course: number, seed: number, opts: { turns?: boolean; verbose?: boolean; log?: (s: string) => void; cls?: string; windKn?: number; speeds?: number[] } = {}): KeeperTotals {
  const say = opts.log ?? console.log;
  const steps = opts.speeds ? stepsFor(opts.speeds) : STEPS;
  const s = createSession(opts.cls || opts.windKn ? bare(opts.cls ?? "apollo", opts.windKn ?? WIND_KN, course, seed) : SCENARIOS.hoy!.create(seed, { par: false }), { autoPause: "off" });
  const w = s.clock.world, me = ours(w);
  execute(s, "set topsails");
  execute(s, `set course ${course}`);
  const said: string[] = [];
  const log: { t: number; u: number; trims: string; rudder: number }[] = [];
  const run = (t: number) => {
    while (w.t < t) {
      runTo(s.clock, Math.min(t, w.t + 1));
      for (const l of tick(s, 0)) said.push(`[${w.t}] ${l}`);
      log.push({ t: w.t, u: toKnots(me.ship.u), trims: Object.values(me.ship.trim).map((x) => x.mode[0]).join(""), rudder: me.ship.rudder });
    }
  };
  let off = false;
  for (const [t, line] of steps) {
    run(t);
    execute(s, line);
    if (opts.turns) { run(t + 120); off = !off; execute(s, `set course ${off ? course - 25 : course}`); }
  }
  run(END);
  const tot: KeeperTotals = { steps: 0, never: 0, withinS: 0, pastKn: 0, rmsKn: 0, changes: 0, helm: 0 };
  say(`${opts.cls ? `${opts.cls}, ` : ""}seed ${seed}, course ${course}${opts.windKn ? `, wind ${opts.windKn} kn` : ""}${opts.turns ? ", with turns" : ""}:`);
  steps.forEach(([t0, line, want], i) => {
    const t1 = steps[i + 1]?.[0] ?? END, from = log.find((x) => x.t >= t0)!.u, seg = log.filter((x) => x.t > t0 && x.t <= t1);
    const first = seg.find((x) => Math.abs(x.u - want) <= 0.25);
    const after = first ? seg.filter((x) => x.t >= first.t) : [];
    const dir = Math.sign(want - from);
    const past = after.length ? Math.max(0, ...after.map((x) => dir * (x.u - want))) : NaN;
    const hold = seg.filter((x) => x.t >= t0 + 150);
    const rms = Math.sqrt(hold.reduce((a, x) => a + (x.u - want) ** 2, 0) / hold.length);
    let changes = 0;
    for (let j = 1; j < seg.length; j++) if (seg[j]!.trims !== seg[j - 1]!.trims) changes++;
    const helm = Math.max(...hold.map((x) => Math.abs(x.rudder)));
    say(`  ${line.padEnd(28)} from ${from.toFixed(2)} kn: within a quarter knot ${first ? `in ${(first.t - t0).toFixed(0)} s` : "never"}; past it by ${past.toFixed(2)} kn; held to ${rms.toFixed(2)} kn rms; ${changes} changes at the braces; most helm ${helm.toFixed(0)} deg`);
    tot.steps++;
    if (first) { tot.withinS += first.t - t0; tot.pastKn += past; } else tot.never++;
    tot.rmsKn += rms;
    tot.changes += changes;
    tot.helm = Math.max(tot.helm, helm);
  });
  if (opts.verbose) {
    for (const l of said) say("     " + l);
    for (const x of log.filter((x) => x.t % 15 === 0)) say(`     ${x.t} ${x.u.toFixed(2)} ${x.trims} rudder ${x.rudder.toFixed(0)}`);
  }
  return tot;
}

/** A class alone on the sea under topsails (a lugger under the second plan of her ladder), in the trials' wind or the one named. */
function bare(id: string, windKn: number, course: number, seed: number): World {
  const cls = SHIP_CLASSES.find((c) => c.id === id);
  if (!cls) throw new Error(`no class ${id}: ${SHIP_CLASSES.map((c) => c.id).join(", ")}`);
  const preset = cls.presets.topsails ? "topsails" : cls.sailLadder[1] ?? cls.sailLadder[0]!;
  return createWorld({ cls, name: cls.name, preset, heading: course, speedKn: 4, wind: { from: WIND_FROM, kn: windKn }, seed, weatherliness: estimateWeatherliness(cls, "plain sail", windKn) });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const flag = (name: string) => args.includes(name);
  const value = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
  const at = args.indexOf("--seeds");
  const seeds = at >= 0 ? args[at + 1]!.split(",").map(Number) : [1, 2, 3, 4];
  const cls = value("--class"), windKn = value("--wind") === undefined ? undefined : Number(value("--wind"));
  const speeds = value("--speeds")?.split(",").map(Number);
  if (speeds && speeds.length !== 5) throw new Error("--speeds takes five speeds");
  const taken = new Set(["--seeds", "--class", "--wind", "--speeds"].map((n) => args.indexOf(n) + 1).filter((i) => i > 0));
  const named = args.filter((a, i) => /^\d+$/.test(a) && !taken.has(i)).map(Number);
  const all: KeeperTotals = { steps: 0, never: 0, withinS: 0, pastKn: 0, rmsKn: 0, changes: 0, helm: 0 };
  for (const course of named.length ? named : [300, 250]) {
    const best = tabledBest(cls ?? "apollo", windKn ?? WIND_KN, course);
    const asked = (speeds ?? STEPS.map((s) => s[2])).filter((kn) => best && kn > best.kn);
    if (best && asked.length) console.log(`course ${course}: ${asked.join(", ")} kn asked above her best tabled plan, ${best.plan} at ${best.kn.toFixed(2)} kn: she cannot reach them`);
    for (const seed of seeds) {
      const t = benchKeeper(course, seed, { turns: flag("--turns"), verbose: flag("-v"), cls, windKn, speeds });
      all.steps += t.steps; all.never += t.never; all.withinS += t.withinS; all.pastKn += t.pastKn; all.rmsKn += t.rmsKn; all.changes += t.changes;
      all.helm = Math.max(all.helm, t.helm);
    }
  }
  const reached = all.steps - all.never;
  console.log(`ALL: within a quarter knot in ${(all.withinS / Math.max(1, reached)).toFixed(0)} s on average (${all.never} of ${all.steps} never); past it by ${(all.pastKn / Math.max(1, reached)).toFixed(2)} kn; held to ${(all.rmsKn / all.steps).toFixed(2)} kn rms; ${(all.changes / all.steps).toFixed(1)} changes a step; most helm ${all.helm.toFixed(0)} deg`);
}
