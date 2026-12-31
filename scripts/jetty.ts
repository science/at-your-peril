/**
 * What the fishermen's jetty at Saint-Quay is worth (docs/design/the-weeks-plan-as-built.md, "The jetty"; T290, WP7): the same raids, over so many nights, by each of the landing places; by the jetty with a man who keeps his word and with one who has sold us; and by the jetty as it comes, for what he
 * was paid, gone straight in to or looked at first. The guns are to be burst, ten men are left with the boats, and nothing is done from the deck. It ends in well under a minute.
 *
 *   npx tsx scripts/jetty.ts [--seeds 4000] [--sound 0,50] [--at 19]
 */
import { Rng } from "../src/core/rng.ts";
import { comesOf, raidNightOf, seenAtJetty, type RaidNight, type RaidPlan } from "../src/exercise/storming.ts";
import { SELLS, SHOWS, type Louis } from "../src/exercise/week-jetty.ts";

const flag = (n: string, or: string) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]!; };
const seeds = Number(flag("--seeds", "4000")), sound = flag("--sound", "0,50").split(",").map(Number), at = Number(flag("--at", "19"));
type Jetty = NonNullable<RaidNight["jetty"]>;
const PLAN: RaidPlan = { beach: "near", hour: "early", stay: "many", work: "burst", then: "wait" };

/** One way of doing it: the jetty as it is that night, by two dice in a hundred, and the plan he goes by. */
interface Way { name: string; jetty?: (sells: number, shows: number) => Jetty; plan: (n: RaidNight) => RaidPlan }
const sold = (s: number, t: number, louis: Louis): Jetty => ({ water: true, ...(s <= SELLS[louis] ? { sold: true as const, ...(t <= SHOWS ? { tells: true as const } : {}) } : {}) });
const straight = (): RaidPlan => ({ ...PLAN, beach: "jetty" }), looked = (or: "strand" | "off") => (n: RaidNight): RaidPlan => ({ ...PLAN, beach: "jetty", look: seenAtJetty(n) === "wrong" ? or : "on" });
const WAYS: Way[] = [
  { name: "the strand, no jetty arranged", plan: () => PLAN }, { name: "the northern cove, no jetty arranged", plan: () => ({ ...PLAN, beach: "far" }) },
  { name: "the jetty, he keeps his word", jetty: () => ({ water: true }), plan: straight }, { name: "the jetty, he has sold us", jetty: () => ({ water: true, sold: true }), plan: straight },
  { name: "sold, seen from a boat first, the strand instead", jetty: () => ({ water: true, sold: true, tells: true }), plan: looked("strand") },
  ...([5, 25] as const).flatMap((l): Way[] => [{ name: `the jetty for ${l} louis, straight in`, jetty: (s, t) => sold(s, t, l), plan: straight }, { name: `the jetty for ${l} louis, looked at, else the strand`, jetty: (s, t) => sold(s, t, l), plan: looked("strand") }, { name: `the jetty for ${l} louis, looked at, else come away`, jetty: (s, t) => sold(s, t, l), plan: looked("off") }]),
];

for (const royalists of sound) {
  console.log(`\nSaint-Quay, an ordinary coast, landing at ${at}:00, ${royalists ? `${royalists} sound royalist soldiers aboard` : "none but our own people"}, over ${seeds} nights:`);
  for (const { name, jetty, plan } of WAYS) {
    let down = 0, seen = 0, killed = 0, wounded = 0;
    for (let s = 1; s <= seeds; s++) {
      const j = new Rng(s * 31 + 7), dice = [1 + Math.floor(j.next() * 100), 1 + Math.floor(j.next() * 100)] as const;
      const n = raidNightOf({ battery: "saint-quay", day: 3, first: 30, weather: { from: 260, force: 3 }, leaders: ["first-lieutenant", "second-lieutenant"], roused: 0, armed: 0, strength: 1, royalists, known: "far", by: { at, day: 0, first: 30.3 }, ...(jetty ? { jetty: jetty(...dice) } : {}) }, new Rng(s)), c = comesOf(n, plan(n));
      if (c.state === "destroyed") down++; if (c.seen) seen++; killed += c.killed + c.missing; wounded += c.wounded;
    }
    console.log(`  ${name.padEnd(50)} destroyed ${String(Math.round((100 * down) / seeds)).padStart(2)} in 100; seen ${String(Math.round((100 * seen) / seeds)).padStart(3)}; killed or left ${(killed / seeds).toFixed(1).padStart(4)}, wounded ${(wounded / seeds).toFixed(1).padStart(4)}`);
  }
}
