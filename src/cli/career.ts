/**
 * The career's inspect command for UAT (the-career-frame.md, "The inspect command"):
 * `npx tsx src/cli/career.ts show [--save name]` prints the career save whole, with the hidden values
 * the papers tell only in words: his standing, each person's regard, the ledger, the money, the missions
 * and where the career stands. The career lives between levels, outside any world, so the god view has
 * nothing to show it in; this is the UAT's window instead.
 */
import { BACKGROUNDS, type Career } from "../exercise/career.ts";
import { YARDS, yardFavour } from "../exercise/yards.ts";
import { finishedMissions, spiritsOf, TREATMENT_HALVES } from "../exercise/treatment.ts";
import { careerStore } from "./saves.ts";

const signed = (n: number) => (n > 0 ? `+${n}` : String(n));
const col = (label: string, value: string | number, width = 44) => `  ${label.padEnd(width)} ${value}`;

/** The career's lines, numbers and all. */
export function inspectCareer(c: Career): string[] {
  const bg = BACKGROUNDS.find((b) => b.id === c.background);
  const out = [`${c.name}, ${c.rank}: ${(bg?.title ?? c.background).toLowerCase()}. The ${c.ship.name} (${c.ship.cls}).`, ""];
  out.push("Standing (hidden):", col("social status", c.standing.social), col("seamanship stature", c.standing.seamanship),
    col("the company's spirits", `${signed(spiritsOf(c))} (begun at ${signed(c.spirits)})`), "");
  out.push("Yards' favour (hidden; with the grudges of friends there):");
  for (const y of Object.keys(YARDS) as (keyof typeof YARDS)[]) out.push(col(YARDS[y].name, `${signed(yardFavour(c, y))} (its own ${signed(c.yards[y] ?? 0)})`));
  out.push("");
  out.push("Regard (hidden):");
  for (const p of c.ashore) out.push(col(p.name, signed(p.regard)));
  for (const p of c.people) out.push(col(`${p.name} (${p.role.replace("-", " ")})`, `${signed(p.regard)}${p.skill !== undefined ? `, skill ${signed(p.skill)}` : ""}${p.noted ? `, named in the Gazette ${p.noted}` : ""}`));
  out.push("", "Ledger:");
  if (!c.ledger.length) out.push("  (empty)");
  for (const e of c.ledger) out.push(`  ${e.kind.padEnd(8)} ${e.who}: ${e.cause} (${e.when})`);
  out.push("", "The people's treatment (K5; each weighs half as much for each mission finished since):");
  if (!c.treatment?.length) out.push("  (none)");
  for (const e of c.treatment ?? []) {
    const now = e.by * TREATMENT_HALVES ** Math.max(0, finishedMissions(c) - e.at);
    out.push(`  ${e.kind.padEnd(10)} ${signed(e.by)} now ${now.toFixed(2)}: ${e.cause} (after mission ${e.at})`);
  }
  const m = c.money;
  out.push("", `Money: owed ${m.owed}, paid ${m.paid}, private ${m.private}, debt ${m.debt}`);
  out.push(`Fittings: ${c.fittings.join(", ") || "(none)"}`);
  out.push(`Gazetted: ${c.gazetted.join("; ") || "(none)"}`, `Stains: ${c.stains.join("; ") || "(none)"}`);
  out.push(`Letters kept: ${c.letters.length}`, "", "Missions:");
  const missions = Object.entries(c.missions);
  if (!missions.length) out.push("  (none begun)");
  for (const [id, r] of missions) out.push(`  ${id}: ${r.attempts} attempt${r.attempts === 1 ? "" : "s"}${r.honest ? ", honest" : ""}${r.outcome ? `, ${r.outcome}` : ""}${r.skipped && r.outcome !== "skipped" ? ", skipped" : ""}`);
  out.push("", `path: ${c.path.join(" > ") || "(none)"}`);
  if (c.ended) out.push(`ended: ${c.ended}${c.checkpoint ? " (a checkpoint is kept)" : ""}`);
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [cmd, ...rest] = process.argv.slice(2);
  const at = rest.indexOf("--save");
  const save = at >= 0 ? rest[at + 1] : "captain";
  if (cmd !== "show" || !save) {
    console.log("Usage: npx tsx src/cli/career.ts show [--save name]");
    process.exit(1);
  }
  const store = careerStore(save);
  const c = store.load();
  console.log(c ? inspectCareer(c).join("\n") : `No career saved at ${store.where}.`);
}
