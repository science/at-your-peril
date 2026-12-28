/**
 * Whole weeks before the pickup, played by the officers' own plans, with no royalist soldiers aboard, with few and with many (docs/design/the-royalists.md, R7): is the number brought off the beach felt
 * in the week, and can a poor one still be won? Everything is left to chance, as a captain leaves it who settles nothing himself.
 * With none aboard it is a week by the user's rule all the same, in which every loss is ours; a week that was never told of any, as the career has it today, is another thing.
 *
 *   npx tsx scripts/royalist-weeks.ts [--seeds 1500] [--came 0,16,50,90,120] [--every-morning]
 *
 * The week goes by three choices of two days each (T260); `--every-morning` plays it as it was before, with a choice on every morning.
 *
 * Three captains: one takes the first plan put to him; the second a plan with a raid in it whenever there is one; the third asks nobody, and raids a battery with every choice that he can. A vessel that she finds by looking in is tried for on the day after. On a coast that has been warned the
 * officers put forward no raids, so that only the first and the third are of any interest there.
 */
import { companyOf } from "../src/exercise/council-facts.ts";
import { planStands, proposals, settled } from "../src/exercise/council-plans.ts";
import { oursOf, royalistsOf } from "../src/exercise/royalists.ts";
import { giveChoice } from "../src/exercise/week-between.ts";
import { morningChoices } from "../src/exercise/week-day.ts";
import { nextStep } from "../src/exercise/week-three.ts";
import { createWeek, type Choice } from "../src/exercise/week.ts";

const flag = (n: string, or: string) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]!; };
const seeds = Number(flag("--seeds", "1500")), numbers = flag("--came", "0,16,50,90,120").split(",").map(Number), three = !process.argv.includes("--every-morning");

const FIRST = "the first plan put to him", RAID = "a raid whenever one is put to him", ALONE = `a raid ${three ? "with every choice" : "on every day"} that he can, whatever they say`;
type Captain = string;

function week(seed: number, came: number, captain: Captain, alarmed: boolean) {
  const w = createWeek(seed, 29, { royalists: royalistsOf(came), alarmed, three }), n = { raids: 0, down: 0, latte: 0, killed: 0, hurt: 0, missing: 0, theirs: 0, theirsHurt: 0 };
  while (nextStep(w).do === "choose") {
    let stands = planStands(w);
    if (!stands || stands.state === "done" || stands.state === "broken") {
      const plans = proposals(w, companyOf(null, w)), plan = (captain === FIRST ? undefined : plans.find((p) => p.aims.some((a) => a.kind === "raid"))) ?? plans[0];
      if (plan) { settled(w, plan, []); stands = planStands(w); }
    }
    const raid = captain === ALONE ? morningChoices(w).find((c) => c.kind === "raid") : undefined, choice: Choice = raid ?? stands?.today ?? { kind: "offing" };
    giveChoice(w, choice, { found: true, marines: 12 });
  }
  for (const l of w.log) {
    if (l.choice.kind === "raid") { n.raids++; if (l.outcome === "destroyed") { n.down++; if (l.choice.battery === "la-latte") n.latte++; } }
    if (!l.lost) continue;
    const o = oursOf(l.lost); n.killed += o.killed; n.hurt += o.wounded; n.missing += o.missing; n.theirs += (l.lost.royalists?.killed ?? 0) + (l.lost.royalists?.missing ?? 0); n.theirsHurt += l.lost.royalists?.wounded ?? 0;
  }
  return n;
}

for (const [alarmed, captain] of [[false, FIRST], [false, RAID], [true, FIRST], [true, ALONE]] as const) {
  console.log(`\n${alarmed ? "A coast that was warned" : "An ordinary coast"}; the captain takes ${captain}. For each week, over ${seeds}:`);
  for (const came of numbers) {
    const all = Array.from({ length: seeds }, (_, i) => week(i + 1, came, captain, alarmed)), of = (k: keyof (typeof all)[number]) => (all.reduce((t, x) => t + x[k], 0) / seeds).toFixed(2), share = (f: (x: (typeof all)[number]) => boolean) => `${Math.round((100 * all.filter(f).length) / seeds)}%`;
    console.log(`  ${String(came).padStart(3)} aboard: ${of("raids")} raids, ${of("down")} batteries destroyed (Fort-la-Latte ${of("latte")}); none in ${share((x) => !x.down)} of weeks, two or more in ${share((x) => x.down > 1)}. Ours: ${of("killed")} killed, ${of("hurt")} wounded, ${of("missing")} missing. Theirs: ${of("theirs")} dead or missing, ${of("theirsHurt")} wounded.`);
  }
}
