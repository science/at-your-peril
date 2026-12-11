/**
 * The damaged-rig report (docs/design/balance-and-spares.md, B1): for each class, each damage case and
 * each point of sail, the ship as she is and under the master's balance rule, side by side.
 *
 *   ./scripts/test.sh balance [class id...] [--wind 9,19] [--twas 55,62,70,90,120]
 */
import { SHIP_CLASSES } from "../src/ship/classes/index.ts";
import { damageCases, measureDamaged } from "../src/trials/damaged.ts";

const args = process.argv.slice(2);
const opt = (name: string, def: string) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1]! : def; };
const winds = opt("--wind", "9,19").split(",").map(Number);
const twas = opt("--twas", "55,62,70,90,120").split(",").map(Number);
const classes = SHIP_CLASSES.filter((c) => !c.boat && (args.length === 0 || args.includes(c.id)));

/** The plan she would carry: plain sail in a moderate breeze, reefed in a fresh one. */
export const planFor = (cls: { presets: Record<string, unknown> }, windKn: number): string => {
  const has = (p: string) => p in cls.presets;
  if (windKn < 14) return has("plain sail") ? "plain sail" : Object.keys(cls.presets)[1]!;
  return has("reefed topsails") ? "reefed topsails" : has("reefed lugs") ? "reefed lugs" : "plain sail";
};

const cell = (r: { held: boolean; speedKn: number; vmgKn: number; leeHelm: number }, twa: number) =>
  `${r.held ? " " : "✗"}${(twa < 85 ? r.vmgKn : r.speedKn).toFixed(2)}${twa < 85 ? "v" : "s"} ${r.leeHelm >= 0 ? "+" : ""}${r.leeHelm.toFixed(0)}`;

for (const cls of classes) for (const windKn of winds) {
  const preset = planFor(cls, windKn);
  console.log(`\n${cls.name}: ${windKn} kn, ${preset}. Each cell: v = VMG or s = speed (kn), then lee helm (+) or weather (-); ✗ = course not held`);
  console.log(`  ${"".padEnd(44)}${twas.map((a) => `${a}°`.padEnd(13)).join("")}`);
  for (const c of [{ name: "undamaged", out: [] as string[] }, ...damageCases(cls)]) {
    const as = twas.map((twa) => measureDamaged(cls, { preset, out: c.out, twa, windKn }));
    const bal = twas.map((twa) => measureDamaged(cls, { preset, out: c.out, twa, windKn, balance: true }));
    console.log(`  ${(c.name + ", as she is").padEnd(44)}${as.map((r, i) => cell(r, twas[i]!).padEnd(13)).join("")}`);
    if (c.out.length) {
      console.log(`  ${"   balanced".padEnd(44)}${bal.map((r, i) => cell(r, twas[i]!).padEnd(13)).join("")}`);
      const taken = [...new Set(bal.flatMap((r) => r.balanced))];
      if (taken.length) console.log(`  ${"".padEnd(4)}took in: ${bal.map((r, i) => `${twas[i]}°: ${r.balanced.join(", ") || "-"}`).join("; ")}`);
    }
  }
}
