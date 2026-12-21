/**
 * Two sail tables of one class compared cell by cell (docs/review/performance-survey.md): for trying a quicker way of
 * regenerating a table against the table the slow way made.
 *
 *   npx tsx scripts/sail-table-diff.ts <table a .ts> <table b .ts> [--worst 10]
 *
 * It reads each file's `TABLE` and prints: how many cells' speeds and strains differ and by how much (the largest, the
 * mean, and how many by more than 0.05 kn and 0.1 kn), the worst cells named, how many cells' ladders differ at all,
 * and of those how many differ in their steps (which sails are spilled) and not only in a speed or a helm.
 */
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import type { SailTable } from "../src/trials/sail-table.ts";

const args = process.argv.slice(2);
const worstAt = args.indexOf("--worst");
const worstN = worstAt >= 0 ? Number(args[worstAt + 1]) : 10;
const files = args.filter((a, i) => !a.startsWith("--") && (worstAt < 0 || i !== worstAt + 1));
if (files.length !== 2) throw new Error("usage: npx tsx scripts/sail-table-diff.ts <table a .ts> <table b .ts> [--worst 10]");
const load = async (f: string): Promise<SailTable> => (await import(pathToFileURL(resolve(f)).href)).TABLE;
const [a, b] = [await load(files[0]!), await load(files[1]!)];
if (a.cls !== b.cls) throw new Error(`different classes: ${a.cls} and ${b.cls}`);
if (JSON.stringify([a.presets, a.forces, a.twas]) !== JSON.stringify([b.presets, b.forces, b.twas])) throw new Error("the tables' axes differ");

interface Diff { where: string; kn: number; a: number; b: number }
const speeds: Diff[] = [];
let cells = 0, strain = 0, worstStrain = 0, carried = 0;
let ladders = 0, laddersDiffer = 0, stepsDiffer = 0, worstLadderKn = 0, worstHelm = 0;
const byForce = new Map<number, number>();
const steps = (text: string) => text.split(" ").map((w) => w.slice(0, 6)).join(" ");
a.forces.forEach((force, f) => a.twas.forEach((twa, t) => a.presets.forEach((preset, p) => {
  const [ka, sa] = a.cells[f]![t]![p]!, [kb, sb] = b.cells[f]![t]![p]!;
  const where = `force ${force}, wind at ${twa.toFixed(1)}, ${preset}`;
  cells++;
  if (ka !== kb) speeds.push({ where, kn: Math.abs(ka - kb), a: ka, b: kb });
  if (sa !== sb) { strain++; worstStrain = Math.max(worstStrain, Math.abs(sa - sb)); }
  if ((sa <= 1) !== (sb <= 1)) carried++;
  const la = a.ladders[f]?.[t]?.[p] ?? "", lb = b.ladders[f]?.[t]?.[p] ?? "";
  if (la || lb) ladders++;
  if (la === lb) return;
  laddersDiffer++;
  byForce.set(force, (byForce.get(force) ?? 0) + 1);
  if (steps(la) !== steps(lb)) { stepsDiffer++; return; }
  const wa = la.split(" "), wb = lb.split(" ");
  wa.forEach((w, i) => {
    const [k1, h1] = w.slice(6).split("/").map(Number), [k2, h2] = wb[i]!.slice(6).split("/").map(Number);
    worstLadderKn = Math.max(worstLadderKn, Math.abs(k1! - k2!));
    worstHelm = Math.max(worstHelm, Math.abs(h1! - h2!));
  });
})));
speeds.sort((x, y) => y.kn - x.kn);
const over = (kn: number) => speeds.filter((d) => d.kn > kn).length;
const mean = speeds.reduce((s, d) => s + d.kn, 0) / Math.max(1, cells);
console.log(`${a.cls}: ${cells} cells`);
console.log(`  speeds: ${speeds.length} differ; the largest ${(speeds[0]?.kn ?? 0).toFixed(3)} kn, the mean over all cells ${mean.toFixed(4)} kn; ${over(0.05)} by more than 0.05 kn, ${over(0.1)} by more than 0.1 kn`);
console.log(`  strains: ${strain} differ; the largest ${worstStrain.toFixed(3)}; ${carried} cells change between carried and not carried (a spar past its rating)`);
console.log(`  ladders: ${ladders} cells have one; ${laddersDiffer} differ, ${stepsDiffer} of them in which sails are spilled; among the rest the largest difference is ${worstLadderKn.toFixed(2)} kn and ${worstHelm} degrees of helm`);
if (laddersDiffer) console.log(`  ladders that differ, by force: ${[...byForce.entries()].map(([f, n]) => `force ${f}: ${n}`).join(", ")}`);
for (const d of speeds.slice(0, worstN)) console.log(`  ${d.kn.toFixed(3)} kn: ${d.where}: ${d.a} against ${d.b}`);
