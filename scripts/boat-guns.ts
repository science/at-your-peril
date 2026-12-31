/**
 * What the launch's carronade does in the raids of mission 2's week, which are left to chance (docs/design/boat-guns.md, T292; src/exercise/storming.ts): the same nights with it and without it, over
 * every battery that is taken so. The raid that is played is measured by `scripts/raid-royalists.ts --gun ship,bow`.
 *
 *   npx tsx scripts/boat-guns.ts [--seeds 400] [--royalists 0,47] [--roused 0,0.5]
 */
import { Rng } from "../src/core/rng.ts";
import { comesOf, hisRaid, raidNightOf, SITES, type RaidPlan } from "../src/exercise/storming.ts";

const flag = (n: string, or: string) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]!; };
const seeds = Number(flag("--seeds", "400")), list = (n: string, or: string) => flag(n, or).split(",").map(Number), batteries = Object.keys(SITES);

for (const roused of list("--roused", "0,0.5")) for (const royalists of list("--royalists", "0,47")) for (const stay of ["many", "few"] as const) for (const gun of [undefined, "bow"] as const) {
  const t = { n: 0, destroyed: 0, spiked: 0, beaten: 0, chased: 0, killed: 0, wounded: 0, missing: 0 }, followed = { n: 0, men: 0 };
  for (const battery of batteries) for (let s = 1; s <= seeds; s++) {
    const night = raidNightOf({ battery, day: 1 + (s % 6), weather: { from: 260, force: 2 + (s % 4) }, leaders: ["first-lieutenant", "second-lieutenant"], roused, armed: 0, strength: 1, ...(royalists ? { royalists } : {}) }, new Rng(s));
    const plan: RaidPlan = { ...hisRaid(night), stay, ...(gun ? { gun } : {}) }, c = comesOf(night, plan);
    t.n++; t.killed += c.killed; t.wounded += c.wounded; t.missing += c.missing;
    if (c.state === "destroyed") t.destroyed++; if (c.state === "spiked") t.spiked++; if (c.went === "beaten") t.beaten++;
    if (c.chased) { t.chased++; followed.n++; followed.men += c.killed + c.wounded + c.missing; }
  }
  const pc = (x: number) => `${Math.round((100 * x) / t.n)}`.padStart(3), av = (x: number, n = t.n) => (x / n).toFixed(2).padStart(5);
  console.log(`roused ${roused}, royalists ${String(royalists).padStart(2)}, ${stay === "many" ? "ten with the boats" : "boat-keepers only"}, ${gun ? "carronade" : "swivels  "}: destroyed ${pc(t.destroyed)}, spiked ${pc(t.spiked)}, beaten off ${pc(t.beaten)}, followed ${pc(t.chased)} in 100; ${av(t.killed)} killed ${av(t.wounded)} wounded ${av(t.missing)} taken; where followed ${av(followed.men, followed.n)} men in all (${t.n} raids)`);
}
