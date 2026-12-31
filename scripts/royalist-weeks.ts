/**
 * Whole weeks before the pickup, played by the officers' own plans, with no royalist soldiers aboard, with few and with many (docs/design/the-royalists.md, R7): is the number brought off the beach felt
 * in the week, and can a poor one still be won? Everything is left to chance, as a captain leaves it who settles nothing himself.
 * A raid is counted if a party was landed for it, and not when she stood off again for a ship or the sea (since T290).
 * With none aboard it is a week by the user's rule all the same, in which every loss is ours; a week that was never told of any, as the career has it today, is another thing.
 *
 *   npx tsx scripts/royalist-weeks.ts [--seeds 1500] [--came 0,16,50,90,120] [--every-morning | --by-hours]
 *
 * The week goes by three choices of two days each (T260); `--every-morning` plays it as it was before, with a choice on every morning.
 *
 * `--by-hours` (T290): the plan laid off in legs, and the week begun under way from Gorey (docs/design/the-wounded-first.md), or, with `--offing`, in the offing, as it was before; `--came` is then so many sound men. The first two captains lay off what is put to them, each thing at the first hour that suits it. The others ask nobody, and go to the nearest battery that stands: the patient one looks at
 * the landing by daylight from well out, and waits for the late hours of the night; two more do as he does, but the one looks from close in and the other does not look at all; another lands in the first dark hour without a look; another lands at whatever hour he comes there, by daylight too. All of these let the men sleep, and none goes back to a battery that has beaten him; the last, who is reckless, does neither of those things.
 *
 * Three captains: one takes the first plan put to him; the second a plan with a raid in it whenever there is one; the third asks nobody, and raids a battery with every choice that he can. A vessel that she finds by looking in is tried for on the day after. On a coast that has been warned the
 * officers put forward no raids, so that only the first and the third are of any interest there.
 */
import { companyOf } from "../src/exercise/council-facts.ts";
import { legsOf } from "../src/exercise/council-legs.ts";
import { planStands, proposals, settled } from "../src/exercise/council-plans.ts";
import { HURT, oursOf, royalistsOf, soundOf } from "../src/exercise/royalists.ts";
import { giveChoice } from "../src/exercise/week-between.ts";
import { morningChoices, reportDay } from "../src/exercise/week-day.ts";
import { carryOn, sendIn } from "../src/exercise/week-carry.ts";
import { batteryAt, deedOf, isWrong, lay, layAims, reckon } from "../src/exercise/week-legs.ts";
import { RESTED } from "../src/exercise/week-reckless.ts";
import { endOf } from "../src/exercise/week-hours.ts";
import { DISTRICTS } from "../src/exercise/week-bay.ts";
import { nextStep } from "../src/exercise/week-three.ts";
import { createWeek, type Choice, type Week } from "../src/exercise/week.ts";

const flag = (n: string, or: string) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]!; };
const seeds = Number(flag("--seeds", "1500")), numbers = flag("--came", "0,16,50,90,120").split(",").map(Number), three = !process.argv.includes("--every-morning");

const FIRST = "the first plan put to him", RAID = "a raid whenever one is put to him", ALONE = `a raid ${three ? "with every choice" : "on every day"} that he can, whatever they say`;
type Captain = string;
const PATIENT = "the nearest battery, looked at by day, and landed at late in the night", CLOSE = "the nearest battery, looked at from close in, and landed at late in the night", LATE = "the nearest battery, late in the night, with no look", DARK = "the nearest battery, in the first dark hour, with no look", DAY = "the nearest battery at whatever hour he comes to it", RECKLESS = "the nearest battery that stands, in the dark, though it has beaten him already, and the men not let sleep", hours = process.argv.includes("--by-hours");

/** What he lays off next, if there is time for it before she must be home. */
function laid(w: Week, captain: Captain): boolean {
  const h = w.hours!, fits = (): boolean => { const p = reckon(w); return p.home.spare >= 0 && !p.legs.some((r) => r.why.some((x) => isWrong(x) && x !== "daylight" && x !== "sea" && !(captain === RECKLESS && (x === "spent" || x === "again")))); };
  if (captain === FIRST || captain === RAID) {
    const plans = proposals(w, companyOf(null, w)), plan = (captain === FIRST ? undefined : plans.find((p) => p.aims.some((a) => a.kind === "raid"))) ?? plans[0]; if (!plan) return false;
    h.legs = legsOf(w, plan); settled(w, plan, []); return h.legs.length > 0;
  }
  const near = DISTRICTS.filter((d) => batteryAt(w, d.id) && d.id !== "erquy" && d.id !== "frehel").sort((a, b) => reckon(w, [{ kind: "sail", to: a.id }]).ends.at - reckon(w, [{ kind: "sail", to: b.id }]).ends.at);
  for (const d of near) {
    const land = { kind: "raid" as const, district: d.id, battery: batteryAt(w, d.id)! }; h.legs = [];
    if (captain === DAY) lay(w, { kind: "land", district: d.id, battery: land.battery }); else if (captain === PATIENT || captain === CLOSE) layAims(w, [{ kind: "beach", district: d.id, from: captain === CLOSE ? "near" : "far" }, land]); else if (captain === LATE) layAims(w, [land]); else { lay(w, { kind: "sail", to: d.id }); lay(w, { kind: "wait", until: "dark" }); lay(w, { kind: "land", district: d.id, battery: land.battery }); }
    if (fits()) return true;
  }
  return false;
}
function byHours(w: Week, captain: Captain): void {
  const h = w.hours!, does = (c: Choice) => reportDay(w, c, undefined, null, 12);
  for (let i = 0; i < 200 && !h.back; i++) {
    // The men are let sleep before anything else is laid off; and when nothing that he would do fits, he stands off until the next morning and looks again, so long as there is a day and a half left.
    if (!h.legs.length) { const slept = Math.max(0, ...w.log.filter((l) => l.led || l.raid || l.night).map((l) => l.until! + RESTED)); if ((captain === DARK || captain === DAY) && slept > h.at + 0.1) h.legs = [{ kind: "wait", until: { at: slept } }]; else if (!laid(w, captain)) h.legs = endOf(w) - h.at > 36 ? [{ kind: "wait", until: { at: 24 * w.day + 8 } }] : [{ kind: "home" }]; }
    const s = carryOn(w, does); if (s.why === "dark" || s.why === "wind") h.legs = [];
    if (s.why !== "ask") continue; const why = reckon(w).legs[0]!.why;
    // Too much sea to land: he waits for the next morning's weather. Nobody left to land, or nothing to land for: he thinks again.
    if (why.includes("sea")) h.legs.unshift({ kind: "wait", until: { at: 24 * w.day + 8 } }, ...(captain === DAY ? [] : [{ kind: "wait" as const, until: "dark" as const }])); else if (why.includes("hands") || why.includes("down") || (captain !== RECKLESS && why.includes("spent"))) h.legs = []; else sendIn(w, () => does(deedOf(s.leg)!));
  }
}

function week(seed: number, came: number, captain: Captain, alarmed: boolean) {
  const w = createWeek(seed, 29, { royalists: hours ? soundOf(HURT + came, HURT) : royalistsOf(came), alarmed, three, ...(hours ? { hours: true as const, gorey: !process.argv.includes("--offing") } : {}) }), n = { raids: 0, down: 0, latte: 0, killed: 0, hurt: 0, missing: 0, theirs: 0, theirsHurt: 0 };
  if (hours) byHours(w, captain); else while (nextStep(w).do === "choose") {
    let stands = planStands(w);
    if (!stands || stands.state === "done" || stands.state === "broken") {
      const plans = proposals(w, companyOf(null, w)), plan = (captain === FIRST ? undefined : plans.find((p) => p.aims.some((a) => a.kind === "raid"))) ?? plans[0];
      if (plan) { settled(w, plan, []); stands = planStands(w); }
    }
    const raid = captain === ALONE ? morningChoices(w).find((c) => c.kind === "raid") : undefined, choice: Choice = raid ?? stands?.today ?? { kind: "offing" };
    giveChoice(w, choice, { found: true, marines: 12 });
  }
  for (const l of w.log) {
    if (l.choice.kind === "raid" && (l.led || l.raid)) { n.raids++; if (l.outcome === "destroyed") { n.down++; if (l.choice.battery === "la-latte") n.latte++; } }
    if (!l.lost) continue;
    const o = oursOf(l.lost); n.killed += o.killed; n.hurt += o.wounded; n.missing += o.missing; n.theirs += (l.lost.royalists?.killed ?? 0) + (l.lost.royalists?.missing ?? 0); n.theirsHurt += l.lost.royalists?.wounded ?? 0;
  }
  return n;
}

const PLAYED: [boolean, Captain][] = hours ? [[false, FIRST], [false, RAID], [false, PATIENT], [false, CLOSE], [false, LATE], [false, DARK], [false, DAY], [false, RECKLESS], [true, FIRST], [true, PATIENT], [true, DARK]] : [[false, FIRST], [false, RAID], [true, FIRST], [true, ALONE]];
for (const [alarmed, captain] of PLAYED) {
  console.log(`\n${alarmed ? "A coast that was warned" : "An ordinary coast"}; the captain takes ${captain}. For each week, over ${seeds}:`);
  for (const came of numbers) {
    const all = Array.from({ length: seeds }, (_, i) => week(i + 1, came, captain, alarmed)), of = (k: keyof (typeof all)[number]) => (all.reduce((t, x) => t + x[k], 0) / seeds).toFixed(2), share = (f: (x: (typeof all)[number]) => boolean) => `${Math.round((100 * all.filter(f).length) / seeds)}%`;
    console.log(`  ${String(came).padStart(3)} aboard: ${of("raids")} raids, ${of("down")} batteries destroyed (Fort-la-Latte ${of("latte")}); none in ${share((x) => !x.down)} of weeks, two or more in ${share((x) => x.down > 1)}. Ours: ${of("killed")} killed, ${of("hurt")} wounded, ${of("missing")} missing. Theirs: ${of("theirs")} dead or missing, ${of("theirsHurt")} wounded.`);
  }
}
