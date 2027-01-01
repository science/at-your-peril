/**
 * The pilot's channel with all three boats towed in, played by several captains' orders and looked at after every step (docs/design/berths.md; test/support/three-in-tow.ts): what was wrong, and the hour the
 * last man was up. The suite plays a few of them; this plays them all.
 *
 *   npx tsx scripts/three-in-tow.ts [plan...] [--seeds 1-3] [--minutes N] [-v]
 */
import { soldiers } from "../test/support/pool.ts";
import { clock, playNight, threeInTow } from "../test/support/three-in-tow.ts";
import { answer, PLANS } from "../test/support/three-in-tow-plans.ts";

const args = process.argv.slice(2), after = (flag: string) => { const i = args.indexOf(flag); return i < 0 ? undefined : args[i + 1]; };
const [from, to] = (after("--seeds") ?? "1").split("-").map(Number), minutes = Number(after("--minutes") ?? 240), loud = args.includes("-v");
const named = args.filter((a, i) => !a.startsWith("-") && !["--seeds", "--minutes"].includes(args[i - 1] ?? ""));
for (const name of named.length ? named : Object.keys(PLANS)) {
  for (let seed = from!; seed <= (to ?? from!); seed++) {
    const plan = PLANS[name]!, a = await playNight((plan.start ?? threeInTow)(seed), plan.lines, { minutes, answer: plan.answer ?? answer, ...(loud ? { tell: (l: string) => console.log(l.slice(0, 420)) } : {}) });
    const f = soldiers(a.w).ferried!, up = a.ups.at(-1);
    console.log(`${name}, seed ${seed}: ${f.aboard} aboard, the last up at ${up ?? "no time"}, ended ${clock(a.w)}${a.wrong.length ? `\n  ${a.wrong.join("\n  ")}` : ""}`);
  }
}
