/**
 * What a second raid in one week is worth, by what was done between it and the first (docs/design/the-week-in-three.md, "The feint"; T278): nothing; two quiet days; the ship shown at a third place; or shown at the very place that is raided next. Beside each, the same
 * raid in a week in which there was no other. Everything is left to chance, and before the second raid her people are made whole again, so that only the coast's watch is measured and not the first raid's losses.
 *
 *   npx tsx scripts/feint.ts [--seeds 3000] [--came none,0,120] [--alarmed]
 *
 * "none" is a week that was never told of any royalists, which has the old and lighter losses.
 */
import { giveChoice } from "../src/exercise/week-between.ts";
import { morningChoices } from "../src/exercise/week-day.ts";
import { DISTRICTS, type DistrictId } from "../src/exercise/week-bay.ts";
import { goneOf } from "../src/exercise/lost-men.ts";
import { oursOf, royalistsOf } from "../src/exercise/royalists.ts";
import { createWeek, type Choice, type Week } from "../src/exercise/week.ts";

const flag = (n: string, or: string) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]!; };
const seeds = Number(flag("--seeds", "3000")), numbers = flag("--came", "none,0,120").split(","), alarmed = process.argv.includes("--alarmed");

const raid = (battery: string): Choice => ({ kind: "raid", district: DISTRICTS.find((d) => d.batteries.includes(battery))!.id, battery }), show = (district: DistrictId): Choice => ({ kind: "show", district }), OFFING: Choice = { kind: "offing" };
/** The first place, the second, and a third to be shown off. */
const PLACES: readonly [string, string, DistrictId][] = [["brehat", "saint-quay", "saint-cast"], ["saint-quay", "brehat", "saint-cast"], ["brehat", "roselier", "saint-cast"], ["roselier", "saint-quay", "frehel"], ["saint-quay", "erquy", "saint-cast"]];
type Tally = { n: number; down: number; killed: number; wounded: number };

function second(week: Week, before: readonly Choice[], last: Choice, t: Tally): void {
  const came = week.royalists?.came;
  for (const c of before) { if (!morningChoices(week).some((x) => JSON.stringify(x) === JSON.stringify(c))) return; giveChoice(week, c, { marines: 12 }); }
  // The first must have been a raid that somebody heard, or it is not the case that is asked about.
  if (before.some((c, i) => c.kind === "raid" && !week.log.some((l) => JSON.stringify(l.choice) === JSON.stringify(before[i]) && ["destroyed", "spiked", "beaten-off"].includes(l.outcome)))) return;
  week.killed = week.wounded = 0; delete week.officers; if (came !== undefined) week.royalists = royalistsOf(came);
  delete week.corvette; delete week.frigate;
  if (!morningChoices(week).some((x) => JSON.stringify(x) === JSON.stringify(last))) return;
  giveChoice(week, last, { marines: 12 });
  const l = [...week.log].reverse().find((x) => x.choice.kind === "raid")!; if (!["destroyed", "spiked", "beaten-off"].includes(l.outcome) && !l.raid) return;
  t.n++; if (l.outcome === "destroyed") t.down++;
  if (l.lost) { const o = oursOf(l.lost), r = l.lost.royalists; t.killed += goneOf(o) + (r ? goneOf(r) : 0); t.wounded += o.wounded + (r?.wounded ?? 0); }
}

for (const came of numbers) {
  const cases = ["no other raid", "raid, then raid", "raid, two quiet days, raid", "raid, shown at a third place, raid", "raid, shown where the second is to be, raid"] as const, all = cases.map((): Tally => ({ n: 0, down: 0, killed: 0, wounded: 0 }));
  for (const [a, b, c] of PLACES) for (let seed = 1; seed <= seeds; seed++) {
    const to = raid(b), at = (to as { district: DistrictId }).district, plans: Choice[][] = [[OFFING, OFFING], [raid(a)], [raid(a), OFFING], [raid(a), show(c)], [raid(a), show(at)]];
    plans.forEach((before, i) => second(createWeek(seed, 28, { three: true, ...(came === "none" ? {} : { royalists: royalistsOf(Number(came)) }), ...(alarmed ? { alarmed } : {}) }), before, to, all[i]!));
  }
  const [alone] = all as [Tally, ...Tally[]], per = (t: Tally, k: "down" | "killed" | "wounded") => t[k] / t.n;
  console.log(`\n${came === "none" ? "Never told of any royalists" : `${came} royalists aboard`}${alarmed ? ", on a coast that was warned" : ""}:`);
  all.forEach((t, i) => console.log(`  ${cases[i]}: destroyed ${(100 * per(t, "down")).toFixed(1)} in a hundred (${(per(t, "down") / per(alone, "down")).toFixed(2)} of the first line), ${per(t, "killed").toFixed(2)} killed or missing (${(per(t, "killed") / per(alone, "killed")).toFixed(2)}), ${per(t, "wounded").toFixed(2)} wounded (${(per(t, "wounded") / per(alone, "wounded")).toFixed(2)}); ${t.n} raids`));
}

/** Three whole weeks beside each other, each as it goes: the losses of one raid are felt in the next, and a wind that will not serve spends a choice. */
console.log(`\nWhole weeks${alarmed ? " on a coast that was warned" : ""}, each choice taken if the morning offers it:`);
for (const came of numbers) for (const [name, plan] of [["raid, shown at a third place, raid", [raid("brehat"), show("saint-cast"), raid("saint-quay")]], ["raid, raid, and then quiet", [raid("brehat"), raid("saint-quay"), OFFING]], ["three raids, the last near the cove", [raid("brehat"), raid("saint-quay"), raid("roselier")]]] as [string, Choice[]][]) {
  let down = 0, both = 0, killed = 0, wounded = 0;
  for (let seed = 1; seed <= seeds; seed++) {
    const week = createWeek(seed, 28, { three: true, ...(came === "none" ? {} : { royalists: royalistsOf(Number(came)) }), ...(alarmed ? { alarmed } : {}) });
    for (const c of plan) giveChoice(week, morningChoices(week).some((x) => JSON.stringify(x) === JSON.stringify(c)) ? c : OFFING, { marines: 12 });
    const n = Object.values(week.targets).filter((t) => t === "destroyed").length; down += n; if (n > 1) both++;
    for (const l of week.log) if (l.lost) { const o = oursOf(l.lost), r = l.lost.royalists; killed += goneOf(o) + (r ? goneOf(r) : 0); wounded += o.wounded + (r?.wounded ?? 0); }
  }
  console.log(`  ${came === "none" ? "never told of royalists" : `${came} royalists`}; ${name}: ${(down / seeds).toFixed(2)} batteries destroyed, two or more in ${((100 * both) / seeds).toFixed(0)} weeks of a hundred; ${(killed / seeds).toFixed(1)} killed or missing, ${(wounded / seeds).toFixed(1)} wounded`);
}
